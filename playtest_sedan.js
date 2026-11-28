// playtest_sedan.js — THE SEDAN PROBE (2026-11-28, repo-only dev tooling, never uploaded to R2). Two sedans on P1 in a VS CPU
// fight, side by side: each idle (EW_SEDAN_IDLE) held part-way (EW_SEDAN_IDLE_AT) and photographed, then a drive (the wheels
// roll, the idle shuts). The log prints each sedan's plate. Needs the server (npm start). Never run two probes at once.
//   TAG=a ZOOM=5 YAW=200 KINDS=hood:0.47,trunk:0.47,doors:0.6,steer:0.25,rev:0.5 node playtest_sedan.js  -> shots/sedan/<TAG>_*.png
// WebGPU: EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu xvfb-run -a node playtest_sedan.js (FLAGS=... as playtest_jelly.js).
// Notes: docs/notes/door-gun-skate-vehicles.md "THE SEDAN'S IDLES + THE PLATES".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'sedan'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', ZOOM = +(process.env.ZOOM || 5), YAW = +(process.env.YAW || 200), TILT = +(process.env.TILT || 55), WAITMS = +(process.env.WAITMS || 6000);
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const KINDS = (process.env.KINDS || 'hood:0.47,trunk:0.47,doors:0.6,steer:0.25,rev:0.5').split(',').map(s => s.split(':'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(__dirname, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/sedan|\[3D\]/.test(t) || (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/' + (process.env.QUERY || ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)), 'renderer', await page.evaluate(() => { try { return (ThreeRenderer.backend && ThreeRenderer.backend()) || (window.EW_WEBGPU_ON ? 'webgpu' : '?'); } catch (e) { return '?'; } }));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2500);
  await page.evaluate(() => { try { const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); } catch (e) {} });
  await sleep(2500);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    for (const i of [0, 1]) { st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i], { race: 'honda civic', gender: 'male' }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; }
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  const STAGE = (o) => { const st = GAME.state, cars = st.units.filter(u => u.player === 1 && u.race === 'honda civic'); if (cars.length < 2) return 'sedans: ' + cars.length + ' of ' + st.units.map(u => u.race).join(',');
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 2; y < bh - 3; y++) for (let x = 3; x < bw - 3; x++) { let hs = [], bad = 0; for (let dy = -2; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3; if (s < bs) { bs = s; best = { x, y }; } }
    const P = window.__sdSpot = window.__sdSpot || best, put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    st.units.forEach(u => { u.dead = false; u.maxHp = Math.max(u.maxHp, 6000); u.hp = u.maxHp; u.status = []; });
    put(cars[0], P.x, P.y); put(cars[1], P.x, P.y + 2); let k = 0; st.units.forEach(u => { if (cars.indexOf(u) < 0) put(u, u.player === 1 ? 0 : bw - 1, k++ % bh); });
    cars.forEach(c => { c.facing = 'right'; c.ap = 9; }); st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = cars[0].id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); } catch (e) {}
    clearInterval(window.__sdCam);
    window.__sdCam = setInterval(() => { try { const c = camera; c.x = c._tx = P.x + (window.__sdDx || 0); c.y = c._ty = P.y + 1 + (window.__sdDy || 0); c.zoom = c._tz = o.zoom; c.tilt = c._tt = o.tilt; c.yaw = c._tyaw = (window.__sdYaw != null ? window.__sdYaw : o.yaw); } catch (e) {} }, 30);
    return 'staged ' + cars.map(c => c.id + ' plate ' + (ThreeRenderer.hq.dev.sedanPlate ? ThreeRenderer.hq.dev.sedanPlate(c) : '?')).join(' · '); };
  console.log(await page.evaluate(STAGE, { zoom: ZOOM, yaw: YAW, tilt: TILT }));
  await sleep(14000 + (+process.env.PREWAIT || 0));   // (PREWAIT: a slow renderer's models are still landing)
  console.log(await page.evaluate(STAGE, { zoom: ZOOM, yaw: YAW, tilt: TILT }));
  await sleep(3000);
  const hide = () => page.evaluate(() => { [...document.querySelectorAll('div,section,aside')].filter(e => e.childElementCount > 2 && /END TURN/.test(e.textContent || '') && e.getBoundingClientRect().width < innerWidth * 0.6).forEach(e => { e.style.visibility = 'hidden'; }); });
  const shot = async (name) => { await hide(); await page.screenshot({ path: `${OUT}/${TAG}_${name}.png` }); console.log('SHOT', name, await page.evaluate(() => JSON.stringify(ThreeRenderer.hq.dev.sedanIdle ? ThreeRenderer.hq.dev.sedanIdle() : null))); };
  await shot('still');
  for (const [kind, at] of KINDS) {
    await page.evaluate((a) => { window.EW_SEDAN_IDLE = a[0]; window.EW_SEDAN_IDLE_AT = +a[1]; ThreeRenderer.hq.dev.sedanIdle('reset'); }, [kind, at]);
    await sleep(WAITMS); await shot(kind);
    if (process.env.YAW2) { await page.evaluate((y) => { window.__sdYaw = y; }, +process.env.YAW2); await sleep(1500); await shot(kind + '_b'); await page.evaluate(() => { window.__sdYaw = null; }); }
  }
  /* the drive: the first sedan moves three squares; a picture on the way (its idle shut, its wheels rolling) */
  await page.evaluate(() => { window.EW_SEDAN_IDLE_AT = null; const st = GAME.state, c = st.units.find(u => u.player === 1 && u.race === 'honda civic'); c.ap = 9; c.movesLeft = 9; c.hasMoved = false; st.actionMode = 'move'; try { (GAME.doMove || window.doMove)(c, c.x + 3, c.y, c.z); } catch (e) { console.log('sedan move threw ' + e.message); } });
  await sleep(700); await shot('drive');
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
