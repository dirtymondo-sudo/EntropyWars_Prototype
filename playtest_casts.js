// playtest_casts.js — THE CAST CLIP probe (2026-12-04, spell polish thread 10 'the strong spells' casts'; playtest_beasts.js with its pictures timed
// off the caster's own clip; repo-only dev tooling, never uploaded to R2).
//   RACE=luchador/male,mime/female ACTS=luchador:goSuplex,mime:nrShhh TAG=b1 node playtest_casts.js
//   -> shots/casts/<TAG>_<spell>.jpg (two pictures: half way into the clip, and on its strike frame) + a CLIP line a spell:
//      `CLIP <spell> OK <clip> strike@<s>` or `CLIP <spell> MISSING` (the row's clip never played) + SNAP (the kind as the guest's snapshot carries it).
// A real VS CPU board on the flat Training Room; Player 1's first unit is RACE, set on flat ground with two foes and a friend.
// Each spell in ACTS is cast through the real doSpell on a PAUSED page clock (Playwright clock) stepped STEP ms at a time, so the
// clip, the look and the hit keep their true timing on a machine that draws a frame a second. At each MARKS ms after the cast a
// picture is drawn from the probe's own camera at the pair's side (not the battle camera, which moves).
//   RACE=gladiator ACTS=nrNetToss,nrShieldBash MARKS=300,600,900,1300,1800 TAG=after node playtest_beasts.js
//   -> shots/fighters/<TAG>_<spell>_<ms>.png, <TAG>_<spell>.jpg (the strip) and <TAG>.json (the caster's clip at each picture, the log)
// PORT (3000) · QUERY ('?ew_gpu=webgpu') · GENDER · CAMYAW (deg round the pair, 90 = side on) · CAMDIST · FLAGS=window flags
// WebGPU: EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu QUERY='?ew_gpu=webgpu' xvfb-run -a node playtest_beasts.js
process.env.EW_PROBE_NO_HOLD = '1';   // the clock is paused for every picture: no frame to hold
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const REPO = __dirname;
const OUT = process.env.OUT || path.join(REPO, 'shots', 'casts'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'ft', MAP = process.env.MAP || 'prebuilt_training', RG = (process.env.RACE || 'werewolf').split(',').map(x => x.split('/')), RACES = RG.map(x => x[0]), GENDERS = RG.map(x => x[1] || process.env.GENDER || 'male'), RACE = RACES[0], GENDER = GENDERS[0];
const PORT = process.env.PORT || 3000;
const ACTS = (process.env.ACTS || '').split(',').filter(Boolean);
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const MARKS = (process.env.MARKS || '300,600,900,1300,1800').split(',').map(Number);
const STEP = +(process.env.STEP || 100), CAMYAW = +(process.env.CAMYAW || 62), CAMDIST = +(process.env.CAMDIST || 1) * 1;   // the centaur is a horse's length: stand back
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* who a spell is cast at, and how far the first foe stands: [target, gap] (default: the foe, at the spell's range, 3 at most) */
const PLAN = {
  raceHowl: ['self', 1], raceApexRoar: ['self', 1], raceChestPound: ['self', 1], raceApeFury: ['self', 1],
  raceNimbleDodge: ['tile', 1, -3], raceCorpseCrawl: ['tile', 1, -3], raceMistForm: ['tile', 1, -3],
  sharedSmokeScreen: ['tile', 3, 2], raceBatSwarm: ['foe', 3], raceOutbreak: ['foe', 3], racePounce: ['foe', 3], raceBloodFrenzy: ['foe', 3],
  raceZombieRush: ['foe', 3], raceApexCharge: ['foe', 3], raceFeralDive: ['foe', 2], raceCarToss: ['foe', 3], raceAtomicBreath: ['foe', 3],
  raceDragonBreath: ['foe', 2], raceDragonfire: ['foe', 3], raceFormicAcid: ['foe', 3],
};
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'].concat(String(PORT) !== '3000' ? ['--disable-web-security'] : []) });   // off port 3000 the CDN's CORS refuses every asset
  const ctx = await browser.newContext({ viewport: { width: +(process.env.VW || 800), height: +(process.env.VH || 450) }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { const t = m.text(); if (/\[VFX\]/.test(t) || (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_/.test(t))) { console.log('CON', t.slice(0, 300)); errs.push(t.slice(0, 200)); } });
  page.on('pageerror', e => { console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)); errs.push('PAGEERR ' + e.message.slice(0, 200)); });
  const SLOW = +process.env.SLOW || 0;   // SLOW=0.1: no Playwright clock (WebGPU never presents on it); the page's own clock runs at a tenth and frames are held for the picture
  if (!SLOW) await page.clock.install();
  else { const ck = { install: async () => {}, resume: async () => {}, pauseAt: async () => {}, runFor: async (ms) => sleep(ms / SLOW), fastForward: async (ms) => sleep(ms / SLOW) }; Object.defineProperty(page, 'clock', { value: ck }); }
  await page.goto('http://localhost:' + PORT + '/' + (process.env.QUERY || ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  console.log('renderer', await page.evaluate(() => { try { const r = ThreeRenderer.hq.dev.renderer(); return (r && (r.isWebGPURenderer ? 'webgpu' : 'webgl')) + ' ' + (window.EW_GPU || ''); } catch (e) { return 'n/a'; } }));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  const LAUNCH = (id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1; if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  };
  console.log('launch', await page.evaluate(LAUNCH, MAP));
  await sleep(2500);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    window.__ftRaces.forEach((r, i) => { st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i], { race: r, gender: window.__ftGenders[i] }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; });
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  await page.evaluate(([r, g, rs, gs]) => { window.__ftRace = r; window.__ftGender = g; window.__ftRaces = rs; window.__ftGenders = gs; }, [RACE, GENDER, RACES, GENDERS]);
  console.log('start', await page.evaluate(START));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); console.log('relaunch', await page.evaluate(LAUNCH, MAP).catch(e => e.message)); await sleep(2000); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(), best = { x: 1, y: bh >> 1 };
    window.__ftSpot = best || { x: bw >> 1, y: bh >> 1 }; return JSON.stringify(window.__ftSpot) + ' of ' + bw + 'x' + bh;
  }));
  /* the caster at the spot, a foe `gap` squares east, a second foe behind it, a friend two squares north, the rest in a corner */
  const STAGE = ([gap]) => { const st = GAME.state, P = window.__ftSpot, pg = st.units.find(u => u.player === 1 && u.race === window.__ftRace); if (!pg) return 'no ' + window.__ftRace + ': ' + st.units.map(u => u.race).join(',');
    window.__ftId = pg.id;
    const foes = st.units.filter(u => u.player === 2), pal = st.units.find(u => u.player === 1 && u !== pg), put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = {}; u._stHold = {}; u.mp = u.maxMp = Math.max(u.maxMp || 0, 400); });
    try { (st.deployables || []).length = 0; } catch (e) {}
    try { if (st._activeZones) st._activeZones.length = 0; } catch (e) {}
    put(pg, P.x, P.y); put(foes[0], P.x + gap, P.y); if (foes[1]) put(foes[1], P.x + gap + 1, P.y); if (pal) { put(pal, P.x + 1, P.y - 2); pal.hp = Math.round(pal.maxHp * 0.6); }
    window.__ftFoe = foes[0].id; window.__ftPal = pal ? pal.id : null;
    let k = 0; st.units.forEach(u => { if (u !== pg && u !== foes[0] && u !== foes[1] && u !== pal) put(u, u.player === 1 ? 0 : GAME.bw() - 1, k++ % 4); });
    pg.facing = 'right'; st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    try { if (pg.favor != null || pg.race === 'gladiator') pg.favor = 3; if (pg.race === 'monk') pg.stillness = 3; } catch (e) {}
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    clearInterval(window.__ftCam);
    window.__ftCam = setInterval(() => { try { const c = camera; c.x = c._tx = P.x + Math.min(gap, 2) * 0.5; c.y = c._ty = P.y; c.zoom = c._tz = +(window.__ftZoom || 5.5); } catch (e) {} }, 30);
    return 'staged ' + pg.id + ' at ' + pg.x + ',' + pg.y + ' foe ' + foes[0].race + ' pal ' + (pal && pal.race); };
  /* the probe's own camera: at the side of the caster -> foe line, CAMYAW round from the line, looking at their middle */
  const VIEW = ([yaw, dist, gap, mid]) => { try {
      const r = ThreeRenderer.hq.dev.renderer(), sc = ThreeRenderer.hq.dev.scene(); if (!r || !sc) return 'no renderer';
      const a = [0, 0, 0], b = [0, 0, 0]; const ts = CONFIG.tileSize, P = window.__ftSpot;
      /* a body whose group is hidden this frame (the centaur's) has no place: read it off the foe, `foe.x - spot.x` squares west */
      if (!ThreeRenderer.getUnitWorldPos(window.__ftId, a)) { const fo = GAME.state.units.find(u => u.id === window.__ftFoe); if (fo && ThreeRenderer.getUnitWorldPos(fo.id, b)) { a[0] = b[0] - ts * (fo.x - P.x); a[1] = b[1]; a[2] = b[2] - ts * (fo.y - P.y); } else if (window.__ftA0) { a[0] = window.__ftA0.x; a[1] = window.__ftA0.y; a[2] = window.__ftA0.z; } }
      const W = (x, y) => { try { const o = [0, 0, 0]; return null; } catch (e) { return null; } };
      const A = new THREE.Vector3(a[0], a[1], a[2]);
      if (!window.__ftA0 || window.__ftA0k !== P.x + ',' + P.y + ',' + gap) { window.__ftA0 = A.clone(); window.__ftA0k = P.x + ',' + P.y + ',' + gap; }
      const A0 = window.__ftA0, H = ts * 0.55;
      /* the board's +x in world: from two units' positions is not reliable mid-move, so use the staged caster spot and the tile size */
      const f = new THREE.Vector3(1, 0, 0), rt = new THREE.Vector3(0, 0, 1);
      const c = A0.clone().addScaledVector(f, ts * gap * (mid != null ? mid : 0.5)); c.y += H * 0.9;
      const D = ts * (2.3 + gap * 0.75) * dist, an = yaw * Math.PI / 180;
      const cam = window.__ftCamObj || (window.__ftCamObj = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, ts * 0.05, ts * 400));
      if (!window.__ftCamHook && typeof ThreeCamera !== 'undefined' && ThreeCamera.getCamera) { window.__ftCamHook = 1; const g0 = ThreeCamera.getCamera; window.__ftCam0 = g0; ThreeCamera.getCamera = function () { return window.__ftUseProbeCam ? window.__ftCamObj : g0.apply(this, arguments); }; }
      window.__ftUseProbeCam = !mid || mid !== -1;
      cam.position.copy(c).addScaledVector(f, -Math.cos(an) * D * 0.55).addScaledVector(rt, Math.sin(an) * D); cam.position.y += D * 0.42; cam.lookAt(c); cam.updateMatrixWorld(true);
      if (r.setRenderTarget) r.setRenderTarget(null);
      if (typeof r.renderAsync === 'function' && r.isWebGPURenderer) return r.renderAsync(sc, cam).then(() => 'gpu ok');
      r.render(sc, cam); return 'ok';
    } catch (e) { return 'view err ' + e.message; } };
  const READ = () => { const u = GAME.state.units.find(x => x.id === window.__ftId); if (!u) return { err: 'no unit' };
    const out = { x: u.x, y: u.y, t: Math.round(performance.now() - (window.__ftT0 || 0)) };
    try { const E = ThreeRenderer.devUnitAnim ? ThreeRenderer.devUnitAnim(u.id) : null; if (E) out.anim = [E.cur, E.at != null ? +(+E.at).toFixed(2) : null, E.shot, E.lib]; } catch (e) {}
    try { const f = GAME.state.units.find(x => x.id === window.__ftFoe); out.foeHp = f.hp; out.foe = [f.x, f.y]; } catch (e) {}
    return out; };
  console.log(await page.evaluate(STAGE, [1]));
  await sleep(14000);   // the round banner goes
  const hideUi = () => page.evaluate(() => { [...document.body.children].forEach(e => { if (e.tagName !== 'CANVAS' && !e.querySelector('canvas') && e.id !== 'ft-keep') e.style.visibility = 'hidden'; }); [...document.querySelectorAll('div,section,aside')].filter(e => !e.querySelector('canvas') && e.getBoundingClientRect().width > 0 && getComputedStyle(e).position === 'fixed').forEach(e => { e.style.visibility = 'hidden'; }); });
  /* THE FIGHTERS' SPELL POLISH: every prop of the pass streamed before the first cast (a first cast with a file still on its way draws nothing) */
  /* pause the page clock a moment ahead of ITS own time (a clock that ran fast is ahead of node's; Playwright refuses the past) */
  const PAUSE = async () => { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000 * k * k)); return; } catch (e) { if (k === 12) console.log('  pause failed', String(e.message).slice(0, 80)); } } };
  const rows = [], sum = [], T00 = Date.now();
  for (const act0 of ACTS) {
    const act = act0.includes(':') ? act0.split(':')[1] : act0;
    if (act0.includes(':')) await page.evaluate((r) => { window.__ftRace = r; }, act0.split(':')[0]);
    const sp0 = await page.evaluate((a) => { const s = SPELL_BY_ID[a]; return s ? { range: s.range || 0, name: s.name, type: s.type, self: !!s.aoeOriginSelf || !(s.range > 0), clip: s.animClip || null, verb: s.animVerb || null } : null; }, act);
    if (!sp0) { console.log('no spell', act); continue; }
    const gap = Math.max(1, Math.min(3, sp0.range || 1));
    const order = sp0.self ? ['self', 'foe', 'pal'] : (sp0.type === 'heal' || sp0.type === 'buff') ? ['pal', 'self', 'foe'] : ['foe', 'pal', 'self'];
    await page.clock.resume();
    await page.evaluate(STAGE, [gap]); await sleep(2200);
    await page.evaluate(VIEW, [CAMYAW, CAMDIST, gap, 0.5]).catch(() => {});
    await PAUSE();
    try { await page.clock.runFor(100); } catch (e) {}
    const r = await page.evaluate(([act, order]) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__ftId), foe = st.units.find(u => u.id === window.__ftFoe), pal = st.units.find(u => u.id === window.__ftPal);
      const arm = () => { pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false; };
      try { const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[act])); pg.spells = [sp]; pg._spellSlots = [act]; st.actionMode = 'spell'; st.selectedTool = sp.name;
        window.__ftT0 = performance.now();
        for (const w of order) { const t = w === 'self' ? pg : w === 'pal' ? pal : foe; if (!t) continue; arm(); const r0 = GAME.doSpell(pg, t.x, t.y, t.z); if (r0) return 'spell ' + r0 + ' on ' + w; }
        for (const [dx, dy] of [[2, 1], [1, 1], [1, -1], [2, -1], [0, 1], [3, 1], [-1, 0]]) { const X = pg.x + dx, Y = pg.y + dy; if (!GAME.isInside(X, Y) || st.units.some(u => !u.dead && u.x === X && u.y === Y)) continue; arm(); const r0 = GAME.doSpell(pg, X, Y, getHeightAt(X, Y)); if (r0) return 'spell ' + r0 + ' on tile ' + dx + ',' + dy; }
        return 'spell 0'; } catch (e) { return 'threw ' + e.message; } }, [act, order]);
    console.log('ACT', act, r, 'T+' + Math.round((Date.now() - T00) / 1000) + 's');
    /* the kind as the guest's snapshot carries it (state._castAnimKind rides state-sync; the guest's renderer resolves the same slot) */
    const snap = await page.evaluate(() => { try { const st = GAME.state, k = (st._castAnimKind || {})[window.__ftId]; const rt = JSON.parse(JSON.stringify({ k: st._castAnimKind || {} })).k[window.__ftId]; return k + (rt === k ? ' (rides the snapshot)' : ' (LOST in the snapshot)'); } catch (e) { return 'err ' + e.message; } });
    console.log('SNAP', act, snap);
    const want = sp0.clip ? 'clip:' + sp0.clip.name : null, files = [], seen = {}; let got = null, half = false, strikeT = null, now = 0;
    const pic = async (tagm) => { const v = await page.evaluate(VIEW, [CAMYAW, CAMDIST, gap, 0.5]).catch(e => 'view threw ' + e.message); await hideUi(); await page.evaluate(() => { let st = document.getElementById('ft-hide'); if (!st) { st = document.createElement('style'); st.id = 'ft-hide'; document.head.appendChild(st); } st.textContent = '* { visibility: hidden !important } canvas { visibility: visible !important }'; }); const f = `${OUT}/${TAG}_${act}_${tagm}.png`; if (!pic.said) { pic.said = 1; console.log('VIEW', v); }
      if (SLOW) await page.evaluate(() => { window.__ewHold = true; });
      try { await page.screenshot({ path: f, timeout: 30000 }); files.push(f); } catch (e) { console.log('  shot fail', String(e.message).slice(0, 80)); }
      if (SLOW) await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
      await page.evaluate(() => { const st = document.getElementById('ft-hide'); if (st) st.textContent = ''; }); };
    const t0s = sp0.clip && sp0.clip.trim ? sp0.clip.trim[0] : 0, sAt = sp0.clip && sp0.clip.strikeAt != null ? sp0.clip.strikeAt : t0s + 0.6;
    let first = null, tr = [];
    while (now < 5200) {
      try { await (SLOW ? page.clock.runFor(STEP) : page.clock.fastForward(STEP)); } catch (e) {} now += STEP;
      const info = await page.evaluate(READ).catch(e => ({ err: e.message })); const an = info.anim || [];
      const nm = an[2] || an[0]; if (nm) seen[nm] = (seen[nm] || 0) + 1;
      if (want && (an[2] === want || an[0] === want) && an[1] != null) { if (first == null) first = an[1]; tr.push(an[1]); got = want;
        const rel = an[1] - first, need = (sAt - t0s);   /* the action's clock: source seconds from where the clip starts */
        if (!half && rel >= need * 0.5) { half = true; await pic('1half'); }
        if (strikeT == null && rel >= need - 0.03) { strikeT = now; await pic('2strike'); break; } }
      else if (got && strikeT == null && tr.length) { /* the clip ended before its strike frame */ break; }
    }
    if (!files.length) await pic('0none'); else if (files.length < 2 && strikeT == null) await pic('2end');
    if (!want && sp0.verb) { /* a verb row: the kind string must be the verb and the body must leave its idle */
      const moved = Object.keys(seen).filter(k => k !== 'idle' && k !== 'run' && k !== 'walk'); const okv = String(snap).indexOf(sp0.verb) === 0 && moved.length;
      console.log('CLIP', act, (okv ? 'OK ' : 'MISSING ') + 'verb:' + sp0.verb, 'seen=' + JSON.stringify(seen)); sum.push([act0, okv ? 'OK' : 'MISSING', 'verb:' + sp0.verb, null, snap, r]); try { await page.clock.runFor(100); } catch (e) {} for (let i = 0; i < 14; i++) { try { await page.clock.fastForward(250); } catch (e) {} } continue; }
    console.log('CLIP', act, got ? (strikeT != null ? 'OK ' : 'SHORT ') + want + ' strike@' + strikeT + 'ms first=' + first + ' last=' + tr[tr.length - 1] : 'MISSING want=' + want, 'seen=' + JSON.stringify(seen));
    sum.push([act0, got ? (strikeT != null ? 'OK' : 'SHORT') : 'MISSING', want, strikeT, snap, r]);
    for (let i = 0; i < 14; i++) { try { await (SLOW ? page.clock.runFor(250) : page.clock.fastForward(250)); } catch (e) {} }
    try { cp.execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f).convert("RGB").resize((640,360)) for f in fs]\ns=Image.new("RGB",(640*len(ims),360))\n[s.paste(im,(i*640,0)) for i,im in enumerate(ims)]\ns.save(sys.argv[1],quality=82)', `${OUT}/${TAG}_${act}.jpg`, ...files]); } catch (e) { console.log('strip fail', String(e.message).slice(0, 120)); }
    for (const f of files) { try { fs.unlinkSync(f); } catch (e) {} }
    rows.push([act0, sum[sum.length - 1]]);
  }
  console.log('SUMMARY ' + JSON.stringify(sum));
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify({ rows, errs }, null, 1));
  console.log('ERRORS', errs.length, JSON.stringify(errs.slice(0, 8)));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
