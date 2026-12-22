#!/usr/bin/env node
/* bake-creator-thumbs.js — THE PICK PICTURES (repo tooling, 2026-12-21).
   mondo: "can we make preview images of all the stuff like the hair and the eyes? otherwise im just playing a complete guessing game
   and clicking through them one at a time".

   Every pick of the character creator (hair, eyes, brows, lashes, skins, face presets, facial hair, every pack / Blender piece of
   clothing, the coded layers, capes, wings, the base bodies) is stood on the default MPFB body in a real browser (the game's own
   stage, EWCharViewer), photographed (EWCharViewer.snapshot, framed on what the pick changes) and packed into picture sheets:
     <out>/cells/<key>.jpg          one photo a pick (kept, so a rerun only shoots what is missing; --force reshoots)
     <out>/sheets/ccp_<stamp>_<shape><n>.webp   the sheets the game loads (8 x 8 cells; shapes: sq 224 x 224, eye 320 x 120, tall 192 x 256)
     <out>/sheets/ccp_<stamp>.json  the index: { stamp, shapes: { sq: [w, h, cols, rows] ... }, sheets: [file ...], picks: { key: [sheet, cell] } }
   A key is "<kind>:<id>" or "<kind>:<id>@f" / "@m" (the picture on the female / male body, where both were shot).

   Needs the local server (npm start, a FRESH checkout: RULE #1d) and playwright.
     node bake-creator-thumbs.js --out shots/ccp [--only hair,mhEyes,wear,...] [--match <regex on the key>] [--shard 0/3] [--reverse] [--restart 90] [--force] [--limit N]
     node bake-creator-thumbs.js --out shots/ccp --pack            pack the cells into sheets + the index, set party-builder.js CC_PICS_INDEX
     node bake-creator-thumbs.js --out shots/ccp --list            print the job list (no browser shots)
     node bake-creator-thumbs.js --out shots/ccp --pack --add      only the NEW cells are here (a fresh machine: shoot with --match <the new keys>): they join the live index
   Then upload: node sync-zip.js --put shots/ccp/sheets/<file> Assets/ui/creator-picks/<file> ...  (the tool prints the line).
   A NEW pick (a new hair, a new piece of clothing) gets its picture in the same PR: run the tool (it shoots only the missing
   cells), --pack, upload. Notes: docs/notes/character-creator.md "THE PICK PICTURES". */
'use strict';
const path = require('path'), fs = require('fs');
const REPO = __dirname;
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !/^--/.test(process.argv[i + 1]) ? process.argv[i + 1] : true); };
const OUT = path.resolve(arg('out', 'shots/ccp')), CELLS = path.join(OUT, 'cells'), SHEETS = path.join(OUT, 'sheets');
const ONLY = arg('only', '') === true ? [] : String(arg('only', '')).split(',').filter(Boolean);
const MATCH = arg('match', '') && arg('match', '') !== true ? new RegExp(arg('match')) : null;
const SHARD = String(arg('shard', '0/1')).split('/').map(Number), FORCE = !!arg('force', false), LIMIT = +arg('limit', 0) || 0;
const PORT = +(process.env.PORT || 3000);
const SHAPES = { sq: [224, 224], eye: [320, 120], tall: [192, 256] }, COLS = 8, ROWS = 8;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileOf = key => key.replace(/[^a-zA-Z0-9_.@-]/g, c => '%' + c.charCodeAt(0).toString(16)) + '.jpg';
fs.mkdirSync(CELLS, { recursive: true }); fs.mkdirSync(SHEETS, { recursive: true });

/* THE JOBS (runs in the page: the lists are the game's own, read live, so a new pick is a new job by itself).
   job = { key, body: 'f' | 'm', patch (the look's changes), view, shape } */
function buildJobs() {
  const W = window, jobs = [];
  const B = { f: 'mpfb_female', m: 'mpfb_male' };
  /* THE PLAIN UNDERWEAR: a piece of clothing is shown on a body in plain sport underwear, never on a bare one (a piece of underwear
     itself is shown with only the other half on) */
  const UW = { top: 'mhw_punkduck_sport_bra', bottom: 'mhw_punkduck_sport_briefs' };
  const under = (body, id, g) => {
    const lab = String(id || '').replace(/^mhw_[a-z0-9]+_/, '');
    if (g !== 'underwear') return body === 'f' ? [UW.top, UW.bottom] : [UW.bottom];
    if (body !== 'f') return [];
    if (/slip|panty|panties|thong|briefs|bottom|string|shorts|suspender/.test(lab)) return [UW.top];
    if (/bra\b|_bra|top|camisole|bandeau/.test(lab)) return [UW.bottom];
    return [];
  };
  const add = (key, body, patch, view, shape) => {
    const kind = key.split(':')[0];
    if (kind === 'outer' || kind === 'feet' || kind === 'cape' || kind === 'wings' || kind === 'gloves' || kind === 'belt' || kind === 'neckwear' || kind === 'outfit' || kind === 'bottoms')
      patch = Object.assign({}, patch, { wear: under(body, null, null) });
    jobs.push({ key, body, patch, view, shape: shape || 'sq' });
  };
  const both = (key, patch, view, shape) => { add(key + '@f', 'f', patch, view, shape); add(key + '@m', 'm', patch, view, shape); };
  const V = {
    hair: { frame: 0.27, drop: 0.022, yaw: 0.42 }, face: { frame: 0.215, drop: 0.004 }, head: { frame: 0.30, drop: -0.012, yaw: 0.42 },
    eyes: { frame: 0.062, drop: -0.004, zoom: 1.45 }, mouth: { frame: 0.12, drop: 0.05 },
    full: { span: [-0.03, 1.05] }, torso: { span: [0.44, 0.92] }, arms: { span: [0.36, 0.92] }, neck: { span: [0.68, 0.96] }, waist: { span: [0.36, 0.72] },
    legs: { span: [-0.03, 0.66] }, feet: { span: [-0.02, 0.30] }, back: { span: [0.30, 1.05], yaw: Math.PI },
  };
  // hair: every style on both bodies (a 3/4 head, room for long hair)
  both('hair:bald', { hair: 'bald' }, V.hair);
  // in a chestnut brown: the looks' own near-black hair is lost on the dark backdrop
  (W.EW_HAIR_STYLES || []).forEach(s => both('hair:' + s.id, { hair: s.id, hairColor: '#9a6a3c' }, V.hair));
  (W.EW_MH_HAIR_MATS || []).forEach(r => add('hairMat:' + r[0], 'f', { hair: r[2], hairMat: r[0] }, V.hair));
  // the looks: eyes, brows, lashes (an eye close-up), skins (a face, on the body the skin is named for)
  const L = W.EW_MH_LOOKS || {};
  add('mhEyes:own', 'f', { mhEyes: 'own' }, V.eyes, 'eye');
  (L.eyes || []).concat(W.EW_MH_EYE_PACK || []).forEach(r => add('mhEyes:' + r[0], 'f', { mhEyes: r[0] }, V.eyes, 'eye'));
  (L.brows || []).forEach(r => add('mhBrows:' + r[0], 'f', { mhBrows: r[0] }, V.eyes, 'eye'));
  (L.lashes || []).forEach(r => add('mhLashes:' + r[0], 'f', { mhLashes: r[0] }, V.eyes, 'eye'));
  const side = (label) => / (female|woman|women)/i.test(' ' + label) ? 'f' : /\bmale/i.test(label) ? 'm' : null;
  (L.skins || []).forEach(r => { const s = side(r[1]); if (s) add('mhSkin:' + r[0], s, { mhSkin: r[0], hair: 'bald' }, V.face); else both('mhSkin:' + r[0], { mhSkin: r[0], hair: 'bald' }, V.face); });
  // face presets (each on its own gender's body), the base bodies (whole body, dressed as a new look is)
  /* THE GAME FACE is what a new female look wears: every other head / face is shown without it and its own skin, brows, eyes, lashes */
  const plain = { gameFace: 0, mhSkin: 'own', mhBrows: 'own', browTint: 'own', mhEyes: 'own', mhLashes: 'own' };
  const zero = Object.fromEntries((W.EW_FACE_RESET_KEYS || W.EW_MPFB_FACE_KEYS || []).map(k => [k, 0]));
  (W.EW_MPFB_FACE_PRESETS || []).forEach(p => add('facePreset:' + p.id, p.gender === 'female' ? 'f' : 'm', Object.assign({}, zero, plain, p.face || {}, p.look ? Object.assign({ hair: 'bald' }, p.look) : null), V.face));
  (W.EW_MPFB_BODIES || []).forEach(b => jobs.push({ key: 'body:' + b.id, body: b.gender === 'female' ? 'f' : 'm', bodyId: b.id, patch: {}, view: V.full, shape: 'tall', dressed: true }));
  // the shaped heads + ears (a reshape of the body's own head)
  (W.EW_SHAPE_HEADS || []).forEach(r => both('shape:' + r[0], r[0] === 'gameFace' ? { gameFace: 1 } : Object.assign({}, plain, { [r[0]]: 1 }), V.head));
  (W.EW_SHAPE_EARS || []).forEach(r => both('shape:' + r[0], { [r[0]]: 1, hair: 'bald' }, V.head));
  // the coded layers (tops, bottoms, outer, feet, gloves, belt, neckwear, glasses), capes, wings
  const retired = W.EW_RETIRED_CLOTHES || {};
  const layer = (kind, list, key, view, shape, extra) => (list || []).forEach(o => { if (!o || o.id === 'none' || (retired[kind] || {})[o.id]) return;
    both(kind + ':' + o.id, Object.assign({ [key]: o.id }, o.look ? { [key + 'Color']: o.look.color } : {}, extra || {}), view, shape); });
  layer('outfit', W.EW_OUTFIT_STYLES, 'outfit', V.torso, 'sq');
  layer('bottoms', W.EW_BOTTOM_STYLES, 'bottoms', V.legs, 'tall');
  (W.EW_OUTER_STYLES || []).forEach(o => { if (o.id === 'none' || (retired.outer || {})[o.id]) return;
    both('outer:' + o.id, Object.assign({ outer: o.id }, o.look ? { outerColor: o.look.color, outerFabric: o.look.fabric, outerPattern: 'solid' } : {}), V.full, 'tall'); });
  layer('feet', W.EW_FEET_STYLES, 'feet', V.feet, 'sq');
  layer('gloves', W.EW_GLOVE_STYLES, 'gloves', V.arms, 'sq');
  layer('belt', W.EW_BELT_STYLES, 'belt', V.waist, 'sq');
  layer('neckwear', W.EW_NECKWEAR_STYLES, 'neckwear', V.neck, 'sq');
  layer('glasses', W.EW_GLASSES_STYLES, 'glasses', V.face, 'sq');
  (W.EW_CAPE_STYLES || []).forEach(c => { if (c.id !== 'none') both('cape:' + c.id, { cape: c.id }, V.back, 'tall'); });
  (W.EW_WINGS_STYLES || []).forEach(c => { if (c.id !== 'none') both('wings:' + c.id, { wings: c.id }, V.back, 'tall'); });
  // every pack / Blender piece, on the body it is made for (a piece for anyone: both), framed on its body part
  const slotView = { head: [V.head, 'sq'], face: [V.face, 'sq'], neck: [V.neck, 'sq'], torso: [V.torso, 'sq'], back: [V.back, 'tall'], larm: [V.arms, 'sq'], rarm: [V.arms, 'sq'],
    arms: [V.arms, 'sq'], waist: [V.waist, 'sq'], legs: [V.legs, 'tall'], feet: [V.feet, 'sq'] };
  const groupView = { dresses: [V.full, 'tall'], suits: [V.full, 'tall'], coats: [V.full, 'tall'], tails: [V.back, 'tall'], socks: [V.legs, 'tall'], held: [V.full, 'tall'], rgear: [V.full, 'tall'], lgear: [V.full, 'tall'],
    pendants: [V.neck, 'sq'], nails: [V.arms, 'sq'], toenails: [V.feet, 'sq'], hooves: [V.feet, 'sq'], horns: [V.head, 'sq'], ears: [V.head, 'sq'], heads: [V.head, 'sq'], hats: [V.head, 'sq'], headgear: [V.head, 'sq'] };
  const facial = new Set(W.EW_MH_FACIAL_HAIR || []);
  (W.EW_MH_WEAR || []).forEach(r => {
    const id = r[0], g = W.wearGroupOf ? W.wearGroupOf(id) : null, slot = W.wearSlotOfGroup && g ? W.wearSlotOfGroup(g) : null;
    let vw = facial.has(id) ? [V.face, 'sq'] : (groupView[g] || slotView[slot] || [V.full, 'tall']);
    const bald = (slot === 'head' && g !== 'horns' && g !== 'ears') || g === 'masks';
    const patchOf = (b) => Object.assign({ wear: under(b, id, g).filter(x => x !== id).concat([id]) }, bald ? { hair: 'bald' } : {});
    const mf = facial.has(id) ? 'male' : (W.wearMadeFor ? W.wearMadeFor(id) : 'both');
    if (mf !== 'male') add('wear:' + id + (mf === 'female' ? '' : '@f'), 'f', patchOf('f'), vw[0], vw[1]);
    if (mf !== 'female') add('wear:' + id + (mf === 'male' ? '' : '@m'), 'm', patchOf('m'), vw[0], vw[1]);
  });
  return jobs;
}

/* THE BOOT LOCK: a browser takes about 6 GB while the game boots and its first body loads, 3-4 GB after. Two shards fit in the
   cloud box's 14 GB only when they never boot together: a shard holds this lock from its browser's launch to its first picture. */
const LOCK = path.join(require('os').tmpdir(), 'ew-creator-thumbs.lock');
let lockHeld = false;
async function lockTake() { for (;;) { try { fs.mkdirSync(LOCK); lockHeld = true; return; } catch (e) { try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 240000) fs.rmdirSync(LOCK); } catch (e2) {} await sleep(1500); } } }
function lockDrop() { if (lockHeld) { lockHeld = false; try { fs.rmdirSync(LOCK); } catch (e) {} } }
process.on('exit', lockDrop);
async function openPage() {
  await lockTake();
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const fast = require(path.join(REPO, 'probe-fast.js'));
  const browser = await fast.launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 640, height: 640 } });
  // the creator's files from the checkout where it has them (the same bytes R2 serves)
  await context.route('https://cdn.entropywars.net/Assets/characters/creator/**', async (route) => {
    const u = new URL(route.request().url());
    const f = path.join(REPO, 'charactercreation', decodeURIComponent(u.pathname.replace('/Assets/characters/creator/', '')));
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } });
    return route.continue();
  });
  const page = await context.newPage();
  const net = { open: 0, last: Date.now() };
  page.on('request', () => { net.open++; net.last = Date.now(); });
  const done = () => { net.open = Math.max(0, net.open - 1); net.last = Date.now(); };
  page.on('requestfinished', done); page.on('requestfailed', done);
  page.on('pageerror', e => console.log('  pageerror', String(e && e.message || e).slice(0, 200)));
  await page.addInitScript(() => { window.EW_NO_OPT_ASSETS = true; window.EW_DISABLE_DOOR_IDENT = true; window.EW_DISABLE_INTRO_CINE = true; window.EW_DISABLE_JIGGLE = true; window.EW_NO_TITLE_WARM = true; window.EW_NO_PARTY_WARM = true; window.EW_NO_WEAPON_WARM = true; window.EW_NO_MENU_SCENE = true;
    try { localStorage.setItem('ew_hq', 'off'); localStorage.setItem('ew_menu3d', 'off'); } catch (e) {} });
  await page.goto('http://localhost:' + PORT + '/?nohq&nomenu3d', { waitUntil: 'commit', timeout: 90000 });
  const t0 = Date.now();
  for (;;) { const ok = await page.evaluate(() => document.readyState === 'complete' && !!window.EWCharViewer && !!window.normalizeCharacterAppearance && !!window.EW_MH_LOOKS).catch(() => false); if (ok) break; if (Date.now() - t0 > 240000) throw new Error('the game did not boot'); await sleep(1000); }
  console.log('[thumbs] booted', await page.evaluate(() => window.EW_BUILD && window.EW_BUILD.head));
  await page.evaluate(() => { const h = document.createElement('div'); h.id = 'ccpHost'; h.style.cssText = 'position:fixed;left:0;top:0;width:640px;height:640px;z-index:2147483647;background:#14110d'; document.body.appendChild(h); });
  return { browser, page, net };
}

async function shoot() {
  let { browser, page, net } = await openPage();
  let jobs = await page.evaluate(buildJobs);
  if (ONLY.length) jobs = jobs.filter(j => ONLY.includes(j.key.split(':')[0]));
  if (MATCH) jobs = jobs.filter(j => MATCH.test(j.key));
  if (arg('list', false)) { const n = {}; jobs.forEach(j => { const k = j.key.split(':')[0]; n[k] = (n[k] || 0) + 1; }); console.log(jobs.length, 'pictures', JSON.stringify(n)); await browser.close(); return; }
  jobs.sort((a, b) => (a.bodyId || a.body).localeCompare(b.bodyId || b.body));   // one body after the other (a body swap is the slow part)
  jobs = jobs.filter((j, i) => i % SHARD[1] === SHARD[0]);
  if (!FORCE) jobs = jobs.filter(j => !fs.existsSync(path.join(CELLS, fileOf(j.key))));
  if (arg('reverse', false)) jobs.reverse();   // a second browser on the same shard works from the far end (each skips what the other shot)
  if (LIMIT) jobs = jobs.slice(0, LIMIT);
  console.log('[thumbs] shard', SHARD.join('/'), jobs.length, 'to shoot');
  const quiet = async (ms, cap) => { const t = Date.now(); while (Date.now() - t < cap) { if (net.open === 0 && Date.now() - net.last >= ms) return true; await sleep(120); } return false; };
  /* a browser holds every model it loaded: a fresh one every RESTART pictures keeps its memory flat (three at once ran the box out) */
  const RESTART = +arg('restart', 90) || 90;
  let n = 0, fails = 0, since = 0; const t0 = Date.now(); let lastBody = null; const tries = {};
  /* THE WATCHDOG: a browser that stops answering (seen after a reopen) ends the run with exit 3; run the tool again, it shoots
     only what is missing */
  let beat = Date.now();
  setInterval(() => { if (Date.now() - beat > 300000) { console.log('[thumbs] no picture for 5 minutes: exit 3 (run it again, it shoots only what is missing)'); process.exit(3); } }, 5000).unref();
  const reopen = async () => { lockDrop(); try { await browser.close(); } catch (e) {} ({ browser, page, net } = await openPage()); since = 0; lastBody = null; };
  for (let ji = 0; ji < jobs.length; ji++) {
    const j = jobs[ji];
    beat = Date.now();
    if (!FORCE && fs.existsSync(path.join(CELLS, fileOf(j.key)))) continue;
    if (since >= RESTART) await reopen();
    try {
      const bodyId = j.bodyId || (j.body === 'f' ? 'mpfb_female' : 'mpfb_male');
      await page.evaluate(([j, bodyId]) => {
        const bare = j.dressed ? {} : { outfit: 'none', bottoms: 'none', outer: 'none', feet: 'none' };
        const base = Object.assign({ model: 'creator', version: 2, body: bodyId, idle: 'Idle_11', mhChest: 'smooth' }, bare, window.mpfbFacePatch(null, bodyId, true));
        const a = window.normalizeCharacterAppearance(Object.assign(base, j.patch));
        const h = document.getElementById('ccpHost');
        return window.EWCharViewer.mount(h, 'homosapien', j.body === 'f' ? 'female' : 'male', { appearance: a });
      }, [j, bodyId]);
      const t = Date.now(); while (Date.now() - t < 90000) { if (/ew-cv-ready/.test(await page.evaluate(() => document.getElementById('ccpHost').className))) break; await sleep(200); }
      await sleep(lastBody === bodyId ? 500 : 2500); lastBody = bodyId;
      await quiet(500, 30000);            // the piece's model + pictures are in
      await sleep(+(process.env.CCP_SETTLE || 1400));   // the fit passes + the full bake (CC_SETTLE_MS after the change)
      await quiet(300, 15000);
      const [w, h] = SHAPES[j.shape];
      /* view.zoom: the camera cannot come closer than the face (it would be inside the head), so a close-up is shot larger and its
         middle is cut out */
      const url = await page.evaluate(async ([v, w, h]) => {
        const z = v.zoom > 1 ? v.zoom : 1;
        // the lips at the game's rest (no blink, glance or smile in a picture; without the face morphs the body's own parted mouth showed)
        try { const st = window.EWCharViewer.dev.state(); st.model.traverse(o => { const d = o.morphTargetDictionary; if (d && d.jawOpen != null) { o.morphTargetInfluences.fill(0); o.morphTargetInfluences[d.jawOpen] = -0.22; } }); } catch (e) {}
        const u = window.EWCharViewer.snapshot(Object.assign({ w: Math.round(w * 2 * z), h: Math.round(h * 2 * z), quality: 0.95, bg: 0x16130f }, v));
        if (z === 1 || !u) return u;
        const im = new Image(); im.src = u; await im.decode();
        const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2;
        c.getContext('2d').drawImage(im, (im.width - w * 2) / 2, (im.height - h * 2) / 2, w * 2, h * 2, 0, 0, w * 2, h * 2);
        return c.toDataURL('image/jpeg', 0.95);
      }, [j.view, w, h]);
      if (!url) throw new Error('no snapshot');
      fs.writeFileSync(path.join(CELLS, fileOf(j.key)), Buffer.from(url.split(',')[1], 'base64'));
      n++; since++; lockDrop();
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/crash|closed|Target/i.test(msg) && (tries[j.key] = (tries[j.key] || 0) + 1) <= 2) { console.log('  browser lost at', j.key, '- a fresh one'); await sleep(3000); await reopen(); ji--; continue; }
      fails++; console.log('  FAILED', j.key, msg.slice(0, 160));
    }
    if (n && n % 20 === 0) console.log('[thumbs]', n + '/' + jobs.length, ((Date.now() - t0) / n / 1000).toFixed(1) + ' s a picture', fails ? fails + ' failed' : '');
  }
  console.log('[thumbs] done', n, 'shot,', fails, 'failed,', ((Date.now() - t0) / 60000).toFixed(1), 'min');
  await browser.close();
}

async function pack() {
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox'] });
  const page = await (await browser.newContext()).newPage();
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
  const files = fs.readdirSync(CELLS).filter(f => /\.jpg$/.test(f)).sort();
  const keyOf = f => decodeURIComponent(f.replace(/\.jpg$/, ''));
  // the shape of a cell is read off its size (2x the cell)
  const dims = f => { const b = fs.readFileSync(path.join(CELLS, f)); for (let i = 2; i < b.length;) { if (b[i] !== 0xff) break; const m = b[i + 1], len = b.readUInt16BE(i + 2); if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + len; } return [0, 0]; };
  const by = { sq: [], eye: [], tall: [] };
  for (const f of files) { const [w, h] = dims(f); const sh = Object.keys(SHAPES).find(k => SHAPES[k][0] * 2 === w && SHAPES[k][1] * 2 === h); if (!sh) { console.log('  odd size, left out', f, w, h); continue; } by[sh].push(f); }
  for (const f of fs.readdirSync(SHEETS)) fs.unlinkSync(path.join(SHEETS, f));
  const index = { stamp, cols: COLS, rows: ROWS, big: 4, shapes: SHAPES, sheets: [], picks: {} };
  for (const sh of Object.keys(by)) {
    const [w, h] = SHAPES[sh], per = COLS * ROWS;
    for (let s = 0; s * per < by[sh].length; s++) {
      const part = by[sh].slice(s * per, (s + 1) * per), rows = Math.ceil(part.length / COLS);
      const name = 'ccp_' + stamp + '_' + sh + s + '.webp';
      const data = part.map(f => 'data:image/jpeg;base64,' + fs.readFileSync(path.join(CELLS, f)).toString('base64'));
      const url = await page.evaluate(async ([data, w, h, cols, rows]) => {
        const c = document.createElement('canvas'); c.width = w * cols; c.height = h * rows; const x = c.getContext('2d'); x.fillStyle = '#16130f'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
        for (let i = 0; i < data.length; i++) { const im = new Image(); im.src = data[i]; await im.decode(); x.drawImage(im, (i % cols) * w, Math.floor(i / cols) * h, w, h); }
        return c.toDataURL('image/webp', 0.84);
      }, [data, w, h, COLS, rows]);
      fs.writeFileSync(path.join(SHEETS, name), Buffer.from(url.split(',')[1], 'base64'));
      /* THE LARGE PHOTOS (the hover picture): the same cells at twice the size, four files a sheet (4 x 4 cells each, <sheet>_L0..3),
         fetched only when a tile of that corner is hovered */
      for (let q = 0; q < 4; q++) {
        const qc = (q & 1) * 4, qr = (q >> 1) * 4, cells = [];
        for (let i = 0; i < part.length; i++) { const c = i % COLS, r = Math.floor(i / COLS); if (c >= qc && c < qc + 4 && r >= qr && r < qr + 4) cells.push([data[i], c - qc, r - qr]); }
        if (!cells.length) continue;
        const qrows = Math.min(4, rows - qr);
        const big = await page.evaluate(async ([cells, w, h, qrows]) => {
          const c = document.createElement('canvas'); c.width = w * 4; c.height = h * qrows; const x = c.getContext('2d'); x.fillStyle = '#16130f'; x.fillRect(0, 0, c.width, c.height);
          for (const [u, cx, cy] of cells) { const im = new Image(); im.src = u; await im.decode(); x.drawImage(im, cx * w, cy * h, w, h); }
          return c.toDataURL('image/webp', 0.82);
        }, [cells, w * 2, h * 2, qrows]);
        fs.writeFileSync(path.join(SHEETS, name.replace('.webp', '_L' + q + '.webp')), Buffer.from(big.split(',')[1], 'base64'));
      }
      const si = index.sheets.length; index.sheets.push([name, sh, rows]);
      part.forEach((f, i) => { index.picks[keyOf(f)] = [si, i]; });
    }
  }
  /* THE HAIR ORDER (short to long): each style's photo against the bald head's, same frame: how much hair hangs below the eye line. The creator lists the hair in this order (index.hairOrder). */
  const cell = k => { const f = path.join(CELLS, fileOf(k)); return fs.existsSync(f) ? 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64') : null; };
  const bald = cell('hair:bald@f');
  if (bald) {
    const ids = Object.keys(index.picks).filter(k => /^hair:.*@f$/.test(k) && k !== 'hair:bald@f').map(k => k.slice(5, -2));
    const scores = await page.evaluate(async ([bald, list]) => {
      const N = 96, px = async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.drawImage(im, 0, 0, N, N); return x.getImageData(0, 0, N, N).data; };
      const b = await px(bald), out = [];
      // a hair pixel counts by how far below the eye line it hangs (a fringe counts for nothing, a mane to the chest for a lot)
      for (const [id, u] of list) { const d = await px(u); let score = 0;
        for (let y = 0; y < N; y++) { let row = 0; for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (Math.abs(d[i] - b[i]) + Math.abs(d[i + 1] - b[i + 1]) + Math.abs(d[i + 2] - b[i + 2]) > 60) row++; } score += row * Math.max(0, y - N * 0.31); }
        out.push([id, score]); }
      return out;
    }, [bald, ids.map(id => [id, cell('hair:' + id + '@f')])]);
    scores.sort((a, b) => a[1] - b[1]);
    index.hairOrder = scores.map(x => x[0]);
  }
  await browser.close();
  /* --add: this machine holds only the NEW cells. They go on their own sheet(s) after the live index's, so nothing else is shot again. */
  if (arg('add', false)) {
    const cur = (fs.readFileSync(path.join(REPO, 'party-builder.js'), 'utf8').match(/const CC_PICS_INDEX = '([^']*)';/) || [])[1];
    const live = JSON.parse(require('child_process').execFileSync('curl', ['-sSf', '--compressed', 'https://cdn.entropywars.net/Assets/ui/creator-picks/' + cur], { maxBuffer: 1 << 26 }).toString());
    const off = live.sheets.length;
    index.sheets = live.sheets.concat(index.sheets);
    for (const k of Object.keys(index.picks)) { const [s, c] = index.picks[k]; index.picks[k] = [s + off, c]; }
    const added = Object.keys(index.picks).filter(k => /^hair:.*@f$/.test(k)).map(k => k.slice(5, -2));
    index.picks = Object.assign({}, live.picks, index.picks);
    // a new hair stands at the end of the short-to-long list: move it by hand in the written index if it is a short one
    index.hairOrder = (live.hairOrder || []).concat(added.filter(id => id !== 'bald' && !(live.hairOrder || []).includes(id)));
  }
  const iname = 'ccp_' + stamp + '.json';
  fs.writeFileSync(path.join(SHEETS, iname), JSON.stringify(index));
  const pb = path.join(REPO, 'party-builder.js'); let src = fs.readFileSync(pb, 'utf8');
  if (/const CC_PICS_INDEX = '[^']*';/.test(src)) { src = src.replace(/const CC_PICS_INDEX = '[^']*';/, "const CC_PICS_INDEX = '" + iname + "';"); fs.writeFileSync(pb, src); console.log('[thumbs] party-builder.js CC_PICS_INDEX =', iname); }
  const total = fs.readdirSync(SHEETS).reduce((a, f) => a + fs.statSync(path.join(SHEETS, f)).size, 0);
  console.log('[thumbs] packed', Object.keys(index.picks).length, 'pictures in', index.sheets.length, 'sheets,', (total / 1048576).toFixed(1), 'MB');
  console.log('upload:\n  node sync-zip.js --put ' + fs.readdirSync(SHEETS).map(f => path.relative(REPO, path.join(SHEETS, f)) + ' Assets/ui/creator-picks/' + f).join(' '));
}

(arg('pack', false) ? pack() : shoot()).catch(e => { console.error(e); process.exit(1); });
