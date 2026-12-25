#!/usr/bin/env node
// bake-sheet-copies.js — THE SHEET COPIES (2026-12-16, the streamed world). Repo-only dev tooling.
//
// A loose ground / wall sheet (a .png the game loads by itself, not inside a model file) sits on the graphics card
// UNCOMPRESSED: 5.3 MB a 1024 px sheet. This writes a GPU-compressed twin of the SAME picture (KTX2, UASTC: the sharp
// setting, with its own smaller levels) that the game sends to the card in place of the raw pixels (BC7 on a desktop
// card: 1.3 MB). The .png is never changed and is still loaded: everything that reads pixels reads the original.
//
//   node bake-sheet-copies.js <out dir> [--only <substring>] [--keys <bucket key,...>] [--list]
//
// Default set: every 1024 px sheet of data.js CALM_TERRAIN under Assets/world/terrain/calm/ + DOOR HQ's 1024 px sheets.
// A sheet is taken only when both sides are whole 4 px blocks (a block-compressed picture cannot be any other size, and
// a picture is never resized here). Each copy is written the file's own way up: the walk decodes a sheet flipped, three
// flips it back as it sends it and flips the read in the shader, so what sits on the card is the file as it is (the
// game sends no copy for a sheet whose card picture would be the flipped one: an <img> with flipY).
// It prints the `node sync-zip.js --put` line that uploads the copies and writes their ASSET_MANIFEST.json rows; the
// game finds a copy by its name alone (three-renderer.js THE SHEET COPIES, `_scKey`).
// Needs: sharp, ktx2-encoder (npm i --no-save ktx2-encoder@0.6).
'use strict';
const fs = require('fs'), path = require('path');
const BASE = 'https://cdn.entropywars.net/';
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : (args[i + 1] || ''); };
const OUT = args[0] && args[0].indexOf('--') !== 0 ? args[0] : null;

/* the copy's bucket key: the same rule as three-renderer.js `_scKey` */
function copyKey(key) { return 'Assets/opt/sheets/' + key.replace(/^Assets\//, '').replace(/\.(png|jpe?g|webp)$/i, '').replace(/[^A-Za-z0-9._-]+/g, '__') + '.ktx2'; }

function defaultKeys() {
    const L = require('./load-data.js'), sb = L.loadGameData(), out = new Set();
    const C = sb.CALM_TERRAIN;
    Object.keys(C.sheets).forEach((k) => { const f = C.sheets[k][0]; const u = /^https?:/.test(f) ? f : C.base + f; if (u.indexOf(BASE + 'Assets/world/terrain/calm/') === 0) out.add(u.slice(BASE.length)); });
    const D = sb.DOOR_HQ;
    if (D && D.textures && D.assets && D.assets.textures) Object.values(D.textures).forEach((f) => { const u = D.assets.textures + f; if (u.indexOf(BASE) === 0) out.add(u.slice(BASE.length)); });
    return [...out].sort();
}

(async () => {
    let keys = flag('--keys') ? flag('--keys').split(',').filter(Boolean) : defaultKeys();
    if (flag('--only')) keys = keys.filter((k) => k.indexOf(flag('--only')) >= 0);
    if (!OUT && !args.includes('--list')) { console.error('usage: node bake-sheet-copies.js <out dir> [--only <substring>] [--keys <bucket key,...>] [--list]'); process.exit(1); }
    const sharp = require('sharp');
    const ktx = args.includes('--list') ? null : await import('ktx2-encoder');
    if (OUT) fs.mkdirSync(OUT, { recursive: true });
    const put = []; let n = 0, skip = 0, inB = 0, outB = 0;
    for (const key of keys) {
        const r = await fetch(BASE + key.split('/').map(encodeURIComponent).join('/') + '?cb=' + Date.now());
        if (!r.ok) { console.log('  MISSING ' + r.status + ' ' + key); skip++; continue; }
        const png = Buffer.from(await r.arrayBuffer());
        const meta = await sharp(png).metadata(), w = meta.width, h = meta.height;
        if (Math.max(w, h) < 1024 || (w % 4) || (h % 4)) { console.log('  left as it is (' + w + ' x ' + h + ') ' + key); skip++; continue; }
        if (args.includes('--list')) { console.log('  ' + w + ' x ' + h + (meta.hasAlpha ? ' alpha ' : ' ') + key + ' -> ' + copyKey(key)); n++; continue; }
        const raw = await sharp(png).ensureAlpha().raw().toBuffer();
        const out = await ktx.encodeToKTX2(new Uint8Array(png), {
            isUASTC: true, generateMipmap: true, enableDebug: false, isPerceptual: true, isSetKTX2SRGBTransferFunc: true, isNormalMap: false,
            needSupercompression: true, uastcLDRQualityLevel: 2,
            imageDecoder: async () => ({ data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength), width: w, height: h })
        });
        const ck = copyKey(key), file = path.join(OUT, path.basename(ck));
        fs.writeFileSync(file, Buffer.from(out));
        put.push(file, ck); n++; inB += png.length; outB += out.byteLength;
        console.log('  ' + w + ' x ' + h + '  png ' + (png.length / 1048576).toFixed(2) + ' MB -> ktx2 ' + (out.byteLength / 1048576).toFixed(2) + ' MB  ' + key);
    }
    console.log('sheet copies: ' + n + ' written, ' + skip + ' left as they are' + (n && OUT ? ' · png ' + (inB / 1048576).toFixed(1) + ' MB, copies ' + (outB / 1048576).toFixed(1) + ' MB' : ''));
    if (put.length) { fs.writeFileSync(path.join(OUT, '_put.txt'), put.join('\n') + '\n'); console.log('upload: node sync-zip.js --put $(cat ' + path.join(OUT, '_put.txt') + ' | tr "\\n" " ")'); }
})().catch((e) => { console.error(e); process.exit(1); });
