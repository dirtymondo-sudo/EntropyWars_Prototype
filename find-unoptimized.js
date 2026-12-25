#!/usr/bin/env node
// find-unoptimized.js — THE OPTIMIZE CHECK (2026-11-29, mondo: "make sure any new unit models or props or meshy models for
// their spells get their optimized versions"). Repo-only dev tooling, never uploaded to R2.
//
//   node find-unoptimized.js                 # list every GLB on R2 the game names that has NO optimized copy (exit 1 if any)
//   node find-unoptimized.js --since 2026-11-20   # only files uploaded on/after that day
//   node find-unoptimized.js --all           # also the GLBs no game script names (old versions, raw Meshy exports)
//   node find-unoptimized.js --fix [--jobs 3]    # and MAKE them: download, optimize-assets.js, upload, manifest rows
//   node find-unoptimized.js --fix --keys <bucket key> [...]  # only these files
//   node find-unoptimized.js --fix --redo --keys <key> [...]  # a file RE-BAKED in place: make its copy again
//
// "Optimized" = what the game's asset store (three-renderer.js _asResolve) picks up: ASSET_MANIFEST.json lists a
// `<name>.opt.glb` sibling or an `alt` row (the flat copies in Assets/opt/), OR the file is in OPTIMIZE_KEPT.json (the
// optimizer looked at it and kept the original: already meshopt-compressed in place, or under 5 % gain), OR its own
// JSON says it is already EXT_meshopt_compression (checked on --fix).
//
// --fix runs the pipeline every earlier pass used (docs/notes/models-assets.md "THE OPTIMIZE CHECK"):
//   - creator files (Assets/characters/creator/: wear, hair, mpfb data) → `optimize-assets.js --lossless` (their custom
//     attributes / vertex ranges / CPU-read masks must stay byte-exact; THE LOSSLESS PASS 11-14)
//   - everything else (units, props, spell props, gear, packs) → `optimize-assets.js --ktx2` (R3: meshopt + KTX2 textures,
//     the original is the fallback on a browser that can't transcode)
//   both with `--check` (the game's own three r128 loader compares copy vs original; a bad copy is never written) and
//   `--flat Assets/opt`. Each copy goes up with `sync-zip.js --put`; then ASSET_MANIFEST.json gets the copy's row
//   ([bytes, sha1:12, 1 if KTX2]), the original's row and the `alt` row. Commit ASSET_MANIFEST.json + OPTIMIZE_KEPT.json,
//   bump the ?v= token (RULE #1b) and `node sync-zip.js --upload` as usual.
//   Textures are compressed, never repainted (mondo's rule): no resize beyond the optimizer's cap, no rebake.
//
// Needs once: npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer
//             sharp three@0.128.0 ktx2-encoder@0.6
// Bucket listing: the Cloudflare REST API (the env's Network secret adds the token, as for sync-zip.js).

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');

const ROOT = __dirname;
const CDN = 'https://cdn.entropywars.net/';
const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || 'b2608d464c04fdeec48ba91f04b8aeb7';
const R2_BUCKET = process.env.EW_R2_BUCKET || 'ewmusicsfx';
const LIST_API = `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/r2/buckets/${R2_BUCKET}/objects`;
const MAN_FILE = path.join(ROOT, 'ASSET_MANIFEST.json');
const KEPT_FILE = path.join(ROOT, 'OPTIMIZE_KEPT.json');
/* the scripts the game loads (index.html + the ones three-renderer pulls in); a GLB "the game names" appears in one of them */
const GAME_JS = ['ai.js', 'audio.js', 'battle.js', 'data.js', 'editor.js', 'hud.js', 'map.js', 'match-select.js', 'online.js',
    'party-builder.js', 'profile.js', 'sprites.js', 'state.js', 'three-camera.js', 'three-lightning.js', 'three-post.js',
    'three-renderer.js', 'three-vfx-effects.js', 'three-vfx.js', 'ui.js', 'creator-render.js', 'character-rig.js', 'webgpu.js'];
/* files whose names the game BUILDS (no literal anywhere): the Retro Foliage seasons/colours, every creator data file */
const BUILT_NAMES = [/\/rf_[^/]+\.glb$/i, /^Assets\/characters\/creator\//];
/* never: the copies themselves, the drop-off folders, archives */
const NEVER = [/\.(opt|lod\d)\.glb$/i, /^Assets\/opt\//, /^inbox\//, /^Assets\/archive\//, /^archive\//, /^project-files\//];

const args = process.argv.slice(2);
const flag = n => args.includes(n);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const SINCE = val('--since', '');
const ALL = flag('--all'), FIX = flag('--fix');
/* THE GPU GAIN (2026-12-02): --gpu --keys <...> re-does files OPTIMIZE_KEPT.json lists (kept for download size: "already
   compressed in place" = meshopt + WebP, or "under 5 % gain") as KTX2 copies, because a WebP / PNG sheet unpacks to full RGBA on the
   graphics card (22 MB a 2048 x 2048 sheet). Only the keys named; their KEPT rows go when a copy is made. */
const GPU = flag('--gpu');
/* THE RE-BAKE (2026-12-14, Fantasy Mansion hand-off item 4): --redo --keys <...> makes the copy AGAIN for files that already have one
   (a creator file re-baked in place: mpfb_shapes.glb after bake-custom-shape.js). The game loads the copy, so without this the
   re-bake never showed. The copy keeps its flat name; its manifest row gets the new sha. */
const REDO = flag('--redo');
const JOBS = Math.max(1, parseInt(val('--jobs', '3'), 10) || 3);
const ONLY = (() => { const i = args.indexOf('--keys'); if (i < 0) return null; const o = []; for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) o.push(args[j]); return o; })();

function listBucket(prefix) {
    const out = []; let cursor = '';
    for (let page = 0; page < 200; page++) {
        const url = LIST_API + '?per_page=1000' + (prefix ? '&prefix=' + encodeURIComponent(prefix) : '') + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
        const r = JSON.parse(execFileSync('curl', ['-sS', '--max-time', '120', url], { maxBuffer: 1 << 28 }).toString());
        if (!r.success) throw new Error('bucket listing refused: ' + JSON.stringify(r.errors || r).slice(0, 300));
        for (const o of r.result) out.push({ key: o.key, size: o.size, at: o.last_modified || '' });
        const ri = r.result_info || {};
        if (!ri.is_truncated || !ri.cursor) break;
        cursor = ri.cursor;
    }
    return out;
}
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const sha12 = buf => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 12);

function gameText() { return GAME_JS.map(f => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch (e) { return ''; } }).join('\n'); }
function named(key, text) {
    if (BUILT_NAMES.some(r => r.test(key))) return true;
    const base = key.split('/').pop(), stem = base.replace(/\.glb$/i, '');
    if (text.includes(base) || text.includes(stem)) return true;
    /* a Meshy file the game names by its prefix (sprites.js _mkUAL(folder, prefix)) */
    const pre = stem.replace(/_(Character_output|withSkin|Animation_.*|rigged|texture|generate.*)$/i, '');
    return pre.length > 6 && pre !== stem && text.includes(pre);
}

function gap() {
    const man = readJson(MAN_FILE, null);
    if (!man || !man.files) throw new Error('no ASSET_MANIFEST.json at the repo root');
    const kept = readJson(KEPT_FILE, {});
    /* --keys: list only their folders (a whole-bucket listing can stop short of a file uploaded minutes ago; 12-05) */
    const objs0 = ONLY ? [...new Set(ONLY.map(k => k.replace(/[^/]*$/, '')))].flatMap(d => listBucket(d)) : listBucket(), keys = new Set(objs0.map(o => o.key));
    const objs = ONLY ? [...new Map(objs0.map(o => [o.key, o])).values()] : objs0;   // a folder and its sub-folder both named: each object once (12-15)
    const text = gameText();
    const rows = [];
    for (const o of objs) {
        const k = o.key;
        if (!/\.glb$/i.test(k) || NEVER.some(r => r.test(k))) continue;
        if (ONLY && !ONLY.includes(k)) continue;
        if (SINCE && o.at.slice(0, 10) < SINCE) continue;
        if (!(REDO && ONLY) && ((man.alt && man.alt[k]) || man.files[k.replace(/\.glb$/i, '.opt.glb')] || keys.has(k.replace(/\.glb$/i, '.opt.glb')))) continue;
        if (kept[k] && kept[k].size === o.size && !(GPU && ONLY)) continue;
        const isNamed = named(k, text);
        if (!isNamed && !ALL && !ONLY) continue;
        rows.push({ key: k, size: o.size, at: o.at, named: isNamed });
    }
    return { man, kept, rows, total: objs.length };
}

function download(key, dst) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    const q = 'dl=' + crypto.randomBytes(5).toString('hex');
    execFileSync('curl', ['-sS', '-f', '--compressed', '--max-time', '600', '-o', dst, CDN + key.split('/').map(encodeURIComponent).join('/') + '?' + q]);
}
function glbJson(buf) {
    if (buf.readUInt32LE(0) !== 0x46546c67) return null;
    const n = buf.readUInt32LE(12);
    try { return JSON.parse(buf.slice(20, 20 + n).toString('utf8')); } catch (e) { return null; }
}
function run(cmd, argv) {
    return new Promise(ok => {
        const p = spawn(cmd, argv, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
        p.on('close', code => ok({ code, out }));
    });
}

async function fix(g) {
    const mirror = fs.mkdtempSync(path.join(os.tmpdir(), 'ew-opt-'));
    const flat = path.join(mirror, 'Assets', 'opt');
    console.log(`fix: ${g.rows.length} file(s) → ${mirror}`);
    const srcs = { lossless: [], ktx2: [] }, already = [];
    for (const r of g.rows) {
        const dst = path.join(mirror, r.key);
        try { download(r.key, dst); } catch (e) { console.log(`  DOWNLOAD FAILED  ${r.key}`); continue; }
        const j = glbJson(fs.readFileSync(dst));
        if (j && (j.extensionsUsed || []).includes('EXT_meshopt_compression') && (!(j.images || []).length || (j.extensionsUsed || []).some(e => GPU ? /basisu/i.test(e) : /basisu|webp/i.test(e)))) {
            already.push(r); continue;   // already compressed in place (the interior-pass Meshy props, the decor)
        }
        (/^Assets\/characters\/creator\//.test(r.key) ? srcs.lossless : srcs.ktx2).push(dst);
    }
    /* the optimizer in JOBS shards (the KTX2 encoder is one core each) */
    const tasks = [];
    const shard = (list, mode) => { for (let i = 0; i < JOBS; i++) { const part = list.filter((_, n) => n % JOBS === i); if (part.length) tasks.push([...part, ...[].concat(mode), '--check', '--flat', flat, '--root', mirror]); } };
    shard(srcs.ktx2, GPU ? ['--ktx2', '--gpu'] : '--ktx2'); if (srcs.lossless.length) tasks.push([...srcs.lossless, '--lossless', '--check', '--flat', flat, '--root', mirror]);
    const logs = await Promise.all(tasks.map(t => run(process.execPath, [path.join(ROOT, 'optimize-assets.js'), ...t])));
    let log = logs.map(l => l.out).join('\n');
    /* a KTX2 copy the check refused (the retro foliage trees: the round trip moved their leaf cards) gets the LOSSLESS repack */
    const retry = srcs.ktx2.filter(s => new RegExp('(FAIL|BAD)\\s+' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(log));
    if (retry.length) {
        console.log(`fix: ${retry.length} file(s) failed the KTX2 check: trying the lossless repack`);
        const r2 = await run(process.execPath, [path.join(ROOT, 'optimize-assets.js'), ...retry, '--lossless', '--check', '--flat', flat, '--root', mirror]);
        log = log.split('\n').filter(l => !retry.some(s => l.includes(s) && /(FAIL|BAD)/.test(l))).join('\n') + '\n' + r2.out;
    }
    fs.writeFileSync(path.join(mirror, 'optimize.log'), log);
    /* the optimizer never ran: without this every file was written down as "kept" (12-25) */
    if (/missing tools|needs the Basis encoder/.test(log)) { console.error(log.trim().split('\n').slice(0, 4).join('\n')); process.exit(1); }
    const alt = readJson(path.join(flat, 'alt.json'), {});
    const man = readJson(MAN_FILE, null), kept = readJson(KEPT_FILE, {});
    let up = 0, bad = 0;
    for (const r of g.rows) {
        const ak = alt[r.key];
        const src = path.join(mirror, r.key);
        if (!ak) {
            if (!fs.existsSync(src)) continue;
            const failed = new RegExp('(FAIL|BAD)\\s+' + src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(log);
            if (failed) { bad++; console.log(`  NOT MADE (failed the check: see ${path.join(mirror, 'optimize.log')})  ${r.key}`); continue; }
            kept[r.key] = { size: r.size, why: already.includes(r) ? 'already compressed in place' : 'optimizer kept the original (under 5 % gain)' };
            continue;
        }
        const copy = fs.readFileSync(path.join(mirror, ak));
        const put = await run(process.execPath, [path.join(ROOT, 'sync-zip.js'), '--put', path.join(mirror, ak), ak]);
        if (!/uploaded \+ live/.test(put.out)) { bad++; console.log(`  UPLOAD FAILED  ${ak}\n${put.out.slice(0, 400)}`); continue; }
        const cj = glbJson(copy) || {};
        const isKtx = (cj.extensionsUsed || []).includes('KHR_texture_basisu');
        man.files[ak] = isKtx ? [copy.length, sha12(copy), 1] : [copy.length, sha12(copy)];
        if (!man.files[r.key]) man.files[r.key] = [r.size, sha12(fs.readFileSync(src))];
        man.alt = man.alt || {}; man.alt[r.key] = ak;
        delete kept[r.key];   // (THE GPU GAIN: a kept file that now has its copy)
        up++;
        console.log(`  ${(r.size / 1048576).toFixed(2).padStart(7)} MB → ${(copy.length / 1048576).toFixed(2).padStart(6)} MB${isKtx ? ' KTX2' : '     '}  ${r.key}`);
    }
    for (const r of already) kept[r.key] = { size: r.size, why: 'already compressed in place' };
    man.made = new Date().toISOString();
    fs.writeFileSync(MAN_FILE, JSON.stringify(man) + '\n');
    const sortedKept = {}; Object.keys(kept).sort().forEach(k => { sortedKept[k] = kept[k]; });
    fs.writeFileSync(KEPT_FILE, JSON.stringify(sortedKept, null, 1) + '\n');
    console.log(`fix: ${up} copies uploaded + in ASSET_MANIFEST.json, ${Object.keys(kept).length} in OPTIMIZE_KEPT.json, ${bad} problem(s). Log: ${path.join(mirror, 'optimize.log')}`);
    console.log('next: commit ASSET_MANIFEST.json + OPTIMIZE_KEPT.json, bump the ?v= token in index.html, merge, node sync-zip.js --upload');
    return bad;
}

(async function main() {
    const g = gap();
    const mb = g.rows.reduce((s, r) => s + r.size, 0) / 1048576;
    console.log(`find-unoptimized: ${g.total} objects on R2 · ${g.rows.length} GLB${ALL ? '' : ' the game names'} with no optimized copy${SINCE ? ' since ' + SINCE : ''} (${mb.toFixed(0)} MB)`);
    if (!FIX) {
        for (const r of g.rows) console.log(`  ${(r.size / 1048576).toFixed(2).padStart(7)} MB  ${r.at.slice(0, 10)}  ${r.key}${r.named ? '' : '  (no game script names it)'}`);
        if (g.rows.length) console.log('make them: node find-unoptimized.js --fix' + (SINCE ? ' --since ' + SINCE : ''));
        process.exit(g.rows.length ? 1 : 0);
    }
    if (!g.rows.length) return;
    process.exit(await fix(g) ? 1 : 0);
})().catch(e => { console.error('find-unoptimized: ' + (e && e.message || e)); process.exit(2); });
