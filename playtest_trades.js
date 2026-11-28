// playtest_trades.js — THE TRADES' SPELL PROBE (2026-11-28, spell polish thread 1; from playtest_octo.js; repo-only dev tooling,
// never uploaded to R2). A real VS CPU board with the Mechanic, Janitor, Trucker, Farmer and Cameraman on Player 1. Each spell is
// set up the way its rule needs (Parts, a mess to clean, a grown plant, faces On Camera, an ally to heal), cast through the real
// doSpell and pictured at MARKS ms after the cast, the probe's own close camera on the pair. Needs the server (npm start).
//   TAG=before SLOW=0.2 node playtest_trades.js                      -> shots/trades/<TAG>_<spell>_<ms>.png + <TAG>.json
//   ACTS=nrMopSwing,nrBleach MARKS=300,700,1100 TAG=x node playtest_trades.js
//   WebGPU: EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu GPU=webgpu SLOW=0.03 xvfb-run -a node playtest_trades.js
//   SLOW=0.2: the page's clock runs at a fifth and stops while a frame is held (the cloud draws 1-2 frames a second).
// Notes: docs/notes/spells-vfx.md "THE TRADES".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', 'trades'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', MAP = process.env.MAP || 'prebuilt_training';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const ZOOM = +(process.env.ZOOM || 5), SLOW = +process.env.SLOW || 1;
const KIT = { mechanic: ['nrWrenchThrow', 'nrOilChange', 'nrLaborFee', 'nrPatchJob', 'nrJuryRig'], janitor: ['nrMopSwing', 'nrBleach', 'nrWetFloorSign', 'nrMopUp', 'nrCleanupAisle4'],
  trucker: ['nrAirHorn', 'nrJackknife', 'nrUnload', 'nrBreakerBreaker'], farmer: ['nrPitchforkJab', 'nrSowField', 'nrHayBale', 'nrGetOffMyLand', 'nrHarvestMoon'],
  cameraman: ['nrZoomIn', 'nrTiltShift', 'nrPhotographicEvidence', 'nrMoneyShot', 'nrSayCheese'] };
const RACE_OF = {}; Object.keys(KIT).forEach(r => KIT[r].forEach(s => { RACE_OF[s] = r; }));
const ACTS = (process.env.ACTS || Object.values(KIT).flat().join(',')).split(',').filter(Boolean);
const MARKS = (process.env.MARKS || '250,550,850,1200,1700,2400').split(',').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  for (const pair of (process.env.LOCAL || '').split(',').filter(Boolean)) { const [u, f] = pair.split('='); await page.route(u + '*', r => r.fulfill({ path: f, contentType: 'model/gltf-binary', headers: { 'Access-Control-Allow-Origin': '*' } })); }
  page.on('console', m => { const t = m.text(); if (/\[VFX\]|SIG3D|trades/i.test(t) || (m.type() === 'error' && !/Raycaster/.test(t) && !/Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/' + (process.env.GPU ? '?ew_gpu=' + process.env.GPU : ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1; if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  const RACES = [...new Set(ACTS.map(a => RACE_OF[a]).filter(Boolean))]; while (RACES.length < 2) RACES.push('homosapien');
  const START = (RACES) => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    RACES.forEach((r, i) => { st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i] || st.partyMeta[1][0], { race: r, gender: 'male' }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; });
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started ' + JSON.stringify(st.partyMeta[1].map(p => p.race)); };
  console.log('start', await page.evaluate(START, RACES));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START, RACES); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  console.log('units', await page.evaluate(() => GAME.state.units.map(u => u.player + ':' + u.race).join(' ')));
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 3; y < bh - 3; y++) for (let x = 5; x < bw - 5; x++) {
      let hs = [], bad = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -5; dx <= 5; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3;
      if (s < bs) { bs = s; best = { x, y }; }
    }
    window.__pgSpot = best || { x: bw >> 1, y: bh >> 1 }; return JSON.stringify(window.__pgSpot) + ' of ' + bw + 'x' + bh;
  }));
  /* the caster at the spot facing east; the spell's own set-up; everybody else in a corner. -> { tx, ty, mid } */
  const STAGE = ([zoom, race, act]) => { const st = GAME.state, P = window.__pgSpot, pg = st.units.find(u => u.player === 1 && u.race === race); if (!pg) return 'no ' + race + ': ' + st.units.map(u => u.race).join(',');
    const sp = SPELL_BY_ID[act] || {}, foes = st.units.filter(u => u.player === 2), pal = st.units.find(u => u.player === 1 && u !== pg), put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 6000); u.hp = u.maxHp; u.status = Array.isArray(u.status) ? [] : {}; u.statuses = Array.isArray(u.statuses) ? [] : u.statuses; u.shield = 0; });
    st._deployedObjects = []; st.turrets = (st.turrets || []).filter(t => !t.plant); st.plantedSeeds = []; (st._timedTerrain || []).forEach(e => { e.expiresRound = 0; }); try { window._tickTimedTerrain(); } catch (e) {}
    let k = 0; st.units.forEach(u => { if (u !== pg) put(u, u.player === 1 ? 0 : 1, k++ % 6); });
    const cx = P.x - 1, cy = P.y; put(pg, cx, cy); pg.facing = 'right'; pg._parts = 3; pg._reels = 3; pg.mp = pg.maxMp = 999;
    let T = { tx: cx + 2, ty: cy, mid: 1 }, d = Math.max(1, Math.min(3, sp.range || 1));
    const foeAt = (i, x, y) => { if (foes[i]) put(foes[i], x, y); };
    if (act === 'nrOilChange' || act === 'nrPatchJob') { const g = act === 'nrOilChange' ? 1 : 2; put(pal, cx + g, cy); pal.hp = Math.round(pal.maxHp * 0.5); T = { tx: cx + g, ty: cy, mid: g / 2 }; }
    else if (act === 'nrJuryRig' || act === 'nrHayBale' || act === 'nrWetFloorSign' || act === 'nrSowField') { T = { tx: cx + 2, ty: cy, mid: 1 }; foeAt(0, cx + 4, cy); }
    else if (act === 'nrMopUp') { for (let dx = -1; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) try { window._paintTimedTerrain(cx + dx, cy + dy, { terrain: (dx + dy) & 1 ? 'oil' : 'sludge', radius: 0, rounds: 3 }, foes[0], null); } catch (e) {} T = { tx: cx, ty: cy, mid: 0, self: true }; foeAt(0, cx + 3, cy); }
    else if (act === 'nrHarvestMoon') { [[1, 0], [0, 1], [-1, -1]].forEach((o, i) => st.turrets.push({ id: 'plant_heal_probe_' + i, x: cx + o[0] + (o[0] > 0 ? 1 : 0), y: cy + o[1] * 2, owner: pg.player, casterUnitId: pg.id, spellId: null, spellName: 'Healing Flower', plant: 'heal', hp: 100, maxHp: 100, dmg: 0, range: 1, pollen: 1 })); foeAt(0, cx + 3, cy); put(pal, cx, cy + 1); pal.hp = Math.round(pal.maxHp * 0.5); T = { tx: cx, ty: cy, mid: 0.5, self: true }; try { st._treeTick = (st._treeTick || 0) + 1; } catch (e) {} }
    else if (act === 'nrSayCheese') { foeAt(0, cx + 2, cy); foeAt(1, cx + 1, cy - 2); foeAt(2, cx + 3, cy + 1); foes.slice(0, 3).forEach(f => { try { applyStatusPayload(f, { id: 'onCamera', duration: 2 }, '', pg); } catch (e) {} }); T = { tx: cx, ty: cy, mid: 1, self: true }; }
    else if (act === 'nrUnload') { foeAt(0, cx - 2, cy); T = { tx: cx, ty: cy, mid: -1, self: true }; }
    else if (act === 'nrBreakerBreaker') { put(pal, cx + 1, cy + 1); foeAt(0, cx + 4, cy); T = { tx: cx, ty: cy, mid: 0.5, self: true }; }
    else if (act === 'nrJackknife') { foeAt(0, cx + 2, cy + 1); foeAt(1, cx + 3, cy - 1); T = { tx: cx + 3, ty: cy, mid: 1.5 }; }
    else if (sp.kind === 'aoe') { foeAt(0, cx + 3, cy); foeAt(1, cx + 3, cy + 1); foeAt(2, cx + 2, cy - 1); T = { tx: cx + 3, ty: cy, mid: 1.5 }; }
    else if (sp.kind === 'line' || sp.kind === 'linePush') { foeAt(0, cx + 1, cy); foeAt(1, cx + 2, cy); T = { tx: cx + 1, ty: cy, mid: 1 }; }
    else { foeAt(0, cx + d, cy); T = { tx: cx + d, ty: cy, mid: d / 2 }; }
    st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    try { st._terrainVersion = (st._terrainVersion || 0) + 1; ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    clearInterval(window.__pgCam); window.__trId = pg.id; window.__trT = T; try { st.cinematicActionCam = false; } catch (e) {}
    if (zoom > 0) window.__pgCam = setInterval(() => { try { camera.snap({ _force: true, x: cx + T.mid, y: cy }); camera.snap(Object.assign({ _force: true, zoom: zoom }, window.__wrCam || {})); } catch (e) {} }, 120);
    return 'staged ' + race + ' ' + act + ' -> ' + JSON.stringify(T); };
  await page.evaluate((c) => { window.__wrCam = c; }, process.env.TILT ? { tilt: +process.env.TILT, yaw: +(process.env.YAW || 30) } : null);
  await sleep(8000);
  const hideMenu = () => page.evaluate(() => { [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6).forEach(e => { e.style.visibility = 'hidden'; }); });
  const shot = async (name, waitMs) => {
    await page.evaluate((ms) => { window.__pgHeld = 0; setTimeout(() => { window.__ewHold = true; window.__pgHeld = performance.now(); }, ms); }, waitMs);
    for (let i = 0; i < 2400; i++) { if (await page.evaluate(() => window.__pgHeld > 0).catch(() => false)) break; await sleep(25); }
    const info = await page.evaluate(() => { try { return { kind: GAME.state._castAnimKind, anim: ThreeRenderer.debugUnitAnim ? ThreeRenderer.debugUnitAnim(window.__trId) : undefined }; } catch (e) { return { err: e.message }; } }).catch(e => ({ err: e.message }));
    await hideMenu(); await page.screenshot({ path: `${OUT}/${TAG}_${name}.png` });
    await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); else window.__ewHold = false; });
    console.log('SHOT', name, JSON.stringify(info).slice(0, 260)); return info;
  };
  const rows = [];
  for (const act of ACTS) {
    const race = RACE_OF[act]; if (!race) { console.log('unknown', act); continue; }
    console.log(await page.evaluate(STAGE, [ZOOM, race, act])); await sleep(3000);
    if (SLOW < 1) await page.evaluate((k) => { if (window.__ocClock) return; window.__ocClock = 1; const raw = performance.now.bind(performance); let lr = raw(), v = lr; performance.now = function () { const r = raw(); if (!window.__ewHold) v += (r - lr) * k; lr = r; return v; }; }, SLOW);
    const L0 = await page.evaluate(() => GAME.state.logEntries.length);
    const r = await page.evaluate((act) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__trId), T = window.__trT;
      pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
      try { const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[act])); pg.spells = [sp]; pg._spellSlots = [act]; st.actionMode = 'spell'; st.selectedTool = sp.name;
        return 'spell ' + GAME.doSpell(pg, T.tx, T.ty, getHeightAt(T.tx, T.ty)); } catch (e) { return 'threw ' + e.message; } }, act);
    console.log('ACT', act, r);
    let last = 0; for (const m of MARKS) { rows.push([act, m, await shot(act + '_' + m, (m - last) / SLOW)]); last = m; }
    await sleep(3500 / Math.max(SLOW, 0.25));
    console.log('LOG', act, JSON.stringify(await page.evaluate((n) => GAME.state.logEntries.slice(n).map(e => String(e.text || e.msg || e).replace(/<[^>]+>/g, '').slice(0, 110)), L0)).slice(0, 700));
    try { console.log('DBG', JSON.stringify(await page.evaluate(() => window.__tdDbg && window.__tdDbg()))); } catch (e) {}
  }
  fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(rows, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
