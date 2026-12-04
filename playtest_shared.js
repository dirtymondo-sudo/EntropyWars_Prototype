// playtest_shared.js — THE SHARED SPELLS + THE CODE SHAPES probe (2026-12-04, spell polish thread 8; playtest_beasts.js with a plan file: PLANF=<json {spellId: [target, gap, dx]}>; repo-only dev tooling, never uploaded to R2).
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
const OUT = process.env.OUT || path.join(REPO, 'shots', 'shared'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'ft', MAP = process.env.MAP || 'prebuilt_training', RACES = (process.env.RACE || 'werewolf').split(','), RACE = RACES[0], GENDER = process.env.GENDER || 'male';
const PORT = process.env.PORT || 3000;
const ACTS = (process.env.ACTS || '').split(',').filter(Boolean);
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const MARKS = (process.env.MARKS || '300,600,900,1300,1800').split(',').map(Number);
const STEP = +(process.env.STEP || 50), CAMYAW = +(process.env.CAMYAW || 62), CAMDIST = +(process.env.CAMDIST || 1) * 1;   // the centaur is a horse's length: stand back
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* who a spell is cast at, and how far the first foe stands: [target, gap] (default: the foe, at the spell's range, 3 at most) */
const PLAN = { ...(process.env.PLANF ? JSON.parse(fs.readFileSync(process.env.PLANF, 'utf8')) : {}),
  raceHowl: ['self', 1], raceApexRoar: ['self', 1], raceChestPound: ['self', 1], raceApeFury: ['self', 1],
  raceNimbleDodge: ['tile', 1, -3], raceCorpseCrawl: ['tile', 1, -3], raceMistForm: ['tile', 1, -3],
  sharedSmokeScreen: ['tile', 3, 2], raceBatSwarm: ['foe', 3], raceOutbreak: ['foe', 3], racePounce: ['foe', 3], raceBloodFrenzy: ['foe', 3],
  raceZombieRush: ['foe', 3], raceApexCharge: ['foe', 3], raceFeralDive: ['foe', 2], raceCarToss: ['foe', 3], raceAtomicBreath: ['foe', 3],
  raceDragonBreath: ['foe', 2], raceDragonfire: ['foe', 3], raceFormicAcid: ['foe', 3],
};
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'].concat(String(PORT) !== '3000' ? ['--disable-web-security'] : []) });   // off port 3000 the CDN's CORS refuses every asset
  const ctx = await browser.newContext({ viewport: { width: +(process.env.VW || 960), height: +(process.env.VH || 540) }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { const t = m.text(); if (/\[VFX\]/.test(t) || (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_/.test(t))) { console.log('CON', t.slice(0, 300)); errs.push(t.slice(0, 200)); } });
  page.on('pageerror', e => { console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)); errs.push('PAGEERR ' + e.message.slice(0, 200)); });
  const SLOW = +process.env.SLOW || 0;   // SLOW=0.1: no Playwright clock (WebGPU never presents on it); the page's own clock runs at a tenth and frames are held for the picture
  if (!SLOW) await page.clock.install();
  else { const ck = { install: async () => {}, resume: async () => {}, pauseAt: async () => {}, runFor: async (ms) => sleep(ms / SLOW) }; Object.defineProperty(page, 'clock', { value: ck }); }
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
    window.__ftRaces.forEach((r, i) => { st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i], { race: r, gender: window.__ftGender }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; });
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  await page.evaluate(([r, g, rs]) => { window.__ftRace = r; window.__ftGender = g; window.__ftRaces = rs; }, [RACE, GENDER, RACES]);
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
    window.__ftCam = setInterval(() => { try { const c = camera; c.x = c._tx = P.x + gap / 2; c.y = c._ty = P.y; c.zoom = c._tz = 3.2; } catch (e) {} }, 30);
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
      window.__ftDraw = 1; try { if (!(typeof r.renderAsync === 'function' && r.isWebGPURenderer)) { r.render(sc, cam); return 'ok'; } } finally { window.__ftDraw = 0; }
      if (typeof r.renderAsync === 'function' && r.isWebGPURenderer) return r.renderAsync(sc, cam).then(() => 'gpu ok');
      r.render(sc, cam); return 'ok';
    } catch (e) { return 'view err ' + e.message; } };
  const READ = () => { const u = GAME.state.units.find(x => x.id === window.__ftId); if (!u) return { err: 'no unit' };
    const out = { x: u.x, y: u.y, t: Math.round(performance.now() - (window.__ftT0 || 0)) };
    try { const E = ThreeRenderer.devUnitAnim ? ThreeRenderer.devUnitAnim(u.id) : null; if (E) out.anim = [E.cur, E.at != null ? +(+E.at).toFixed(2) : null]; } catch (e) {}
    try { const f = GAME.state.units.find(x => x.id === window.__ftFoe); out.foeHp = f.hp; out.foe = [f.x, f.y]; } catch (e) {}
    return out; };
  console.log(await page.evaluate(STAGE, [1]));
  await sleep(14000);   // the round banner goes
  const hideUi = () => page.evaluate(() => { [...document.body.children].forEach(e => { if (e.tagName !== 'CANVAS' && !e.querySelector('canvas') && e.id !== 'ft-keep') e.style.visibility = 'hidden'; }); [...document.querySelectorAll('div,section,aside')].filter(e => !e.querySelector('canvas') && e.getBoundingClientRect().width > 0 && getComputedStyle(e).position === 'fixed').forEach(e => { e.style.visibility = 'hidden'; }); });
  /* THE FIGHTERS' SPELL POLISH: every prop of the pass streamed before the first cast (a first cast with a file still on its way draws nothing) */
  for (let i = 0; i < 90; i++) { const w = await page.evaluate(() => typeof window.EW_SH_WARM === 'function' ? window.EW_SH_WARM() : true).catch(() => false); if (w) { console.log('props ready after', i, 's'); break; } await sleep(1000); if (i === 89) console.log('props NOT ready'); }
  /* pause the page clock a moment ahead of ITS own time (a clock that ran fast is ahead of node's; Playwright refuses the past) */
  const PAUSE = async () => { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000 * k * k)); return; } catch (e) { if (k === 12) console.log('  pause failed', String(e.message).slice(0, 80)); } } };
  /* THE SKIPPED DRAW (12-04): between pictures the game's own frames are not drawn (the logic, the clips and the looks still tick);
     only the probe's camera draws, at each picture. A software rasteriser spent nine tenths of a run on frames nobody saw. DRAW=1 = draw them. */
  if (!process.env.DRAW && !SLOW) console.log('nodraw', await page.evaluate(() => { try { const r = ThreeRenderer.hq.dev.renderer(); if (!r || r.__ftNoDraw) return 'n/a'; r.__ftNoDraw = 1; const o = r.render; r.render = function () { if (window.__ftDraw) return o.apply(this, arguments); }; return 'on'; } catch (e) { return 'err ' + e.message; } }));
  /* PROPS=key,key: THE PROP SHEET: each prop of the pass stood on a square with its axes (red +X, blue +Z, green up), one picture each */
  if (process.env.PROPS) {
    const keys = process.env.PROPS === 'all' ? await page.evaluate(() => Object.keys(window.__shKeys ? window.__shKeys() : {})) : process.env.PROPS.split(',');
    await page.evaluate(STAGE, [1]); await sleep(1500);
    await page.evaluate(() => { const st = GAME.state; st.units.forEach((u, i) => { u.x = i % 8; u.y = 7; }); try { ThreeRenderer.invalidateUnits(); } catch (e) {} });
    await sleep(1500); await PAUSE(); try { await page.clock.runFor(200); } catch (e) {}
    const fl = [];
    for (const k of keys) {
      let d = null; for (let i = 0; i < 40 && !d; i++) { d = await page.evaluate((k) => window.EW_SH_SHOW(k, window.__ftSpot.x + 1, window.__ftSpot.y), k).catch(() => null); if (!d) { await page.clock.resume(); await sleep(500); await PAUSE(); } }
      try { await page.clock.runFor(100); } catch (e) {}
      await page.evaluate(() => { const p = new THREE.Vector3(); window.__shShown.getWorldPosition(p); window.__ftA0 = p; window.__ftA0k = window.__ftSpot.x + ',' + window.__ftSpot.y + ',0'; });
      await page.evaluate(VIEW, [+(process.env.CAMYAW || 62), 1.5, 0, 0]).catch(() => {});
      await hideUi(); const f = `${OUT}/prop_${k}.png`; try { await page.screenshot({ path: f }); fl.push(f); } catch (e) {}
      console.log('PROP', k, JSON.stringify(d && d.map(v => +v.toFixed(2))));
    }
    await browser.close(); return;
  }
  const rows = [];
  for (const act0 of ACTS) {
    const act = act0.includes(':') ? act0.split(':')[1] : act0;
    if (act0.includes(':')) await page.evaluate((r) => { window.__ftRace = r; }, act0.split(':')[0]);
    const sp0 = await page.evaluate((a) => { const s = SPELL_BY_ID[a]; return s ? { range: s.range || 0, name: s.name } : null; }, act);
    if (!sp0) { console.log('no spell', act); continue; }
    const plan = PLAN[act] || ['foe', Math.max(1, Math.min(3, sp0.range))], gap = plan[1];
    await page.clock.resume();
    console.log(await page.evaluate(STAGE, [gap])); await sleep(3500);
    if (act === 'raceFeralDive') await page.evaluate(() => { const u = GAME.state.units.find(q => q.id === window.__ftId); u.z = (u.z || 0) + 2; try { ThreeRenderer.invalidateUnits(); } catch (e) {} });
    const L0 = await page.evaluate(() => GAME.state.logEntries.length);
    if (SLOW) await page.evaluate((k) => { if (window.__ftSlow) return; window.__ftSlow = 1; const raw = performance.now.bind(performance); let lr = raw(), v = lr; performance.now = function () { const r = raw(); if (!window.__ewHold) v += (r - lr) * k; lr = r; return v; }; }, SLOW);
    await page.evaluate(VIEW, [CAMYAW, CAMDIST, plan[0] === 'self' ? 1.8 : gap, plan[0] === 'self' ? 0.1 : 0.5]).catch(() => {});
    await PAUSE();
    try { await page.clock.runFor(100); } catch (e) {}
    /* GUEST=1: record what fire() is handed during the cast, cut to the keys online.js relays (the guest's copy) */
    if (process.env.GUEST) await page.evaluate(() => { if (!window.__ftWrap) { window.__ftWrap = 1; const o = VFX3D.fire; const K = ['tx', 'ty', 'tz', 'sx', 'sy', 'fromX', 'fromY', 'dx', 'dy', 'range', 'spellType', 'casterX', 'casterY', 'aoeRadius', 'cx', 'cy', 'toX', 'toY', 'fromZ', 'toZ', 'flyMs', 'headGlow', 'hideGunRig', 'ax', 'ay', 'staggerMs', 'includePrimary', 'weight', 'archetype', 'dimMs', 'holdMs', 'fx', 'anchor', 'scale', 'tint', 'durMs', 'glowKey', 'glowHostile', 'glowStagger', 'mark', 'uid', 'owner'];
      VFX3D.fire = function (ph, id, p) { if (window.__ftRec && !window.__ftReplaying) { const q = {}; K.forEach(k => { if (p && p[k] !== undefined) q[k] = p[k]; }); if (p && p.tiles) q.tiles = p.tiles.map(t => ({ x: t.x, y: t.y })); window.__ftRec.push([performance.now() - window.__ftT0, ph, id, q]); } return o.apply(this, arguments); }; } window.__ftRec = []; });
    const r = await page.evaluate(([act, plan]) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__ftId), foe = st.units.find(u => u.id === window.__ftFoe), pal = st.units.find(u => u.id === window.__ftPal);
      pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
      try { const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[act])); pg.spells = [sp]; pg._spellSlots = [act]; st.actionMode = 'spell'; st.selectedTool = sp.name;
        const t = plan[0] === 'self' ? pg : plan[0] === 'pal' ? pal : plan[0] === 'tile' ? { x: pg.x + plan[2], y: pg.y, z: getHeightAt(pg.x + plan[2], pg.y), race: 'tile' } : foe;
        window.__ftT0 = performance.now();
        return 'spell ' + GAME.doSpell(pg, t.x, t.y, t.z) + ' on ' + t.race; } catch (e) { return 'threw ' + e.message; } }, [act, plan]);
    let r2 = r; if (act === 'sigFiftyTimes') r2 = await page.evaluate(() => { const st = GAME.state, pg = st.units.find(u => u.id === window.__ftId), foe = st.units.find(u => u.id === window.__ftFoe); try { return 'spell ' + GAME.doSpell(pg, foe.x + 1, foe.y, foe.z); } catch (e) { return 'threw ' + e.message; } });
    console.log('ACT', act, r, r2 !== r ? r2 : '');
    let now = 0; const files = [];
    /* MARKSX={"pgSlamDunk":[...]} = a spell's own picture times (a long charge, a late hit) */
    const MX = (() => { try { return JSON.parse(process.env.MARKSX || '{}'); } catch (e) { return {}; } })();
    /* MARKS=auto: eight pictures round the hit, read off the cast's own length (a short self cast fires at once) */
    const dur = +(String(r2).match(/spell (\d+)/) || [0, 0])[1], hit = dur - 1150;
    const AUTO = dur < 1300 ? [150, 400, 700, 1000, 1400, 1900] : [hit - 900, hit - 450, hit - 120, hit + 90, hit + 260, hit + 500, hit + 900, hit + 1400].map(v => Math.max(100, Math.round(v / 10) * 10));
    const MK = MX[act] || (process.env.MARKS === 'auto' ? AUTO : MARKS);
    for (const m of MK) {
      while (now < m) { const d = Math.min(STEP, m - now); try { await page.clock.runFor(d); } catch (e) { console.log('  timer threw', String(e.message).split('\n')[0].slice(0, 200)); } now += d; }
      const info = await page.evaluate(READ).catch(e => ({ err: e.message }));
      const v = await page.evaluate(VIEW, [CAMYAW, CAMDIST, plan[0] === 'self' ? 1.8 : gap, plan[0] === 'self' ? 0.1 : 0.5]).catch(e => 'view threw ' + e.message);
      await hideUi(); const f = `${OUT}/${TAG}_${act}_${String(m).padStart(4, '0')}.png`;
      if (SLOW) await page.evaluate(() => { window.__ewHold = true; });
      try { await page.screenshot({ path: f, timeout: 30000 }); files.push(f); } catch (e) { console.log('  shot fail', String(e.message).slice(0, 80)); }
      if (SLOW) await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
      console.log('SHOT', act, m, v, JSON.stringify(info)); rows.push([act, m, info]);
    }
    for (let i = 0; i < 6; i++) { try { await page.clock.runFor(500); } catch (e) {} }
    const logs = await page.evaluate((n) => GAME.state.logEntries.slice(n).map(e => typeof e === 'string' ? e : e.m).slice(0, 10), L0);
    console.log('LOG', act, JSON.stringify(logs)); rows.push([act, 'log', logs, r]);
    /* GUEST=1: the guest's screen: the board re-staged, no spell cast, only the recorded beats replayed on their own clock */
    if (process.env.GUEST) {
      const rec = await page.evaluate(() => (window.__ftRec || []).filter(e => e[2] === window.__ftAct || true));
      const mine = rec.filter(e => e[2] === act);
      console.log('GUEST beats', act, JSON.stringify(mine.map(e => [Math.round(e[0]), e[1]])));
      await page.clock.resume(); console.log(await page.evaluate(STAGE, [gap])); await sleep(2500);
      await PAUSE(); try { await page.clock.runFor(100); } catch (e) {}
      await page.evaluate((m) => { window.__ftT0 = performance.now(); window.__ftReplaying = 1; m.forEach(e => setTimeout(() => { try { VFX3D.fire(e[1], e[2], e[3]); } catch (x) {} }, e[0])); }, mine);
      let gn = 0; const gfiles = [];
      for (const m of MK) {
        while (gn < m) { const d = Math.min(STEP, m - gn); try { await page.clock.runFor(d); } catch (e) {} gn += d; }
        await page.evaluate(VIEW, [CAMYAW, CAMDIST, plan[0] === 'self' ? 1.8 : gap, plan[0] === 'self' ? 0.1 : 0.5]).catch(() => {});
        await hideUi(); const f = `${OUT}/${TAG}_guest_${act}_${String(m).padStart(4, '0')}.png`;
        try { await page.screenshot({ path: f, timeout: 30000 }); gfiles.push(f); } catch (e) {}
      }
      await page.evaluate(() => { window.__ftReplaying = 0; });
      for (let i = 0; i < 30; i++) { try { await page.clock.runFor(100); } catch (e) {} }
      try { cp.execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f).convert("RGB").resize((512,288)) for f in fs]\ns=Image.new("RGB",(512*len(ims),288))\n[s.paste(im,(i*512,0)) for i,im in enumerate(ims)]\ns.save(sys.argv[1],quality=82)', `${OUT}/${TAG}_guest_${act}.jpg`].concat(gfiles)); } catch (e) {}
    }
    /* the strip: the spell's pictures side by side */
    try { cp.execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfs=sys.argv[2:]\nims=[Image.open(f).convert("RGB").resize((512,288)) for f in fs]\ns=Image.new("RGB",(512*len(ims),288))\n[s.paste(im,(i*512,0)) for i,im in enumerate(ims)]\ns.save(sys.argv[1],quality=82)', `${OUT}/${TAG}_${act}.jpg`, ...files]); } catch (e) { console.log('strip fail', String(e.message).slice(0, 120)); }
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify({ rows, errs }, null, 1));
  console.log('ERRORS', errs.length, JSON.stringify(errs.slice(0, 8)));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
