// playtest_marks.js — THE MARKS IN ONE PIECE + THE LIT SQUARES IN ONE PIECE, the proof (2026-12-22, the master plan's job 03). Repo-only dev tooling.
// A VS CPU fight with the clock held still, then the SAME frame drawn: A the new way · B the old way (every square and edge its own piece) · C the new way
// again (the noise floor). Scenes: zones (heal, damage, web, a delayed blast, a trap's rim) · move (the acting unit's reach) · aim (a spell's reach + its area) ·
// glow (a cast's lit squares) · ring (the line round a hit's squares). A picture and the draws of each.
//   EW_PROBE_GL=firefox node playtest_marks.js   then   python3 -I playtest_onetwin_diff.py shots/marks
//   SCENES=zones,move,aim,glow,ring · MAP=<map id> · OUT=<dir> · SETTLE=<ms>. Needs npm start.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright'), fs = require('fs');
const OUT = process.env.OUT || REPO + '/shots/marks'; fs.mkdirSync(OUT, { recursive: true });
const MAP = process.env.MAP || 'prebuilt_training', SCENES = (process.env.SCENES || 'zones,move,aim,glow,ring').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(REPO + '/probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {}
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
    window.__hold = null; window.__realNow = now;
    performance.now = function () { return window.__hold != null ? window.__hold : now(); };
    window.requestAnimationFrame = function (cb) { return raf(function (t) { return cb(window.__hold != null ? window.__hold : t); }); };
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/EW BUILD|device lost|validation|not compatible|could not be joined/i.test(t)) console.log('CON', t.slice(0, 300)); });
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu' + (process.env.Q ? '&' + process.env.Q : ''), { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} });
  await sleep(2500);
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2500);
  await page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  for (let i = 0; i < 60; i++) { await sleep(1000); if (await page.evaluate((id) => { const a = hqArenaOf(id) || hqArenaOf(id + '_delta'); return !a || a.ready || a.failed; }, MAP)) break; }   // (the arena's own room is read first)
  await sleep(2500);
  const START = () => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START); } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis); };
  for (let i = 0; i < 240; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; await sleep(1000); }
  await sleep(Number(process.env.SETTLE || 15000));
  const frames = (n) => page.evaluate((n) => new Promise(r => { let k = 0; const t = () => { if (++k >= n) r(k); else requestAnimationFrame(t); }; requestAnimationFrame(t); }), n);
  const COUNT = () => new Promise((res) => { const B = ThreeRenderer.hq.dev.renderer().backend, d0 = B.draw; let n = 0, f = 0; B.draw = function () { n++; return d0.apply(this, arguments); };
    const t = () => { if (f++ >= 5) { B.draw = d0; res(+(n / 5).toFixed(1)); } else requestAnimationFrame(t); }; requestAnimationFrame(t); });
  /* the old way, live: pieces apart, the lit squares' sheets drawn twice again */
  const OLD = (on) => { window.EW_MARKS_APART = !!on; ThreeRenderer.hq.dev.scene().traverse(o => { const m = o.material; if (m && m.uniforms && m.uniforms.uEdgeGlow) { m.forceSinglePass = !on; m.needsUpdate = true; } });
    if (window.__relay) window.__relay(); return JSON.stringify(window._ewMarksStat); };
  /* what each scene puts on the board, round the middle of player 1's units; __relay lays it again after a switch of ways */
  const LAY = (S) => { const st = GAME.state, us = st.units.filter(u => u.player === 1 && u.hp > 0), u = us[0], W = bw(), H = bh(), cx = W >> 1, cy = H >> 1, R = ThreeRenderer;
    const sq = (x, y, r) => { const o = []; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (x + i >= 0 && y + j >= 0 && x + i < W && y + j < H) o.push({ x: x + i, y: y + j }); return o; };
    clearInterval(window.__cam); window.__cam = setInterval(() => { try { camera.x = camera._tx = cx; camera.y = camera._ty = cy; camera.zoom = camera._tz = 1.6; } catch (e) {} }, 30);
    st._activeZones = []; st._delayedSpells = []; st.actionMode = null; R.clearAllOverlays(); window.__relay = null;
    if (S === 'zones') { const z = (n, t, x, y, r, p, d) => ({ spellName: n, type: t, x, y, radius: r, ownerPlayer: p, tickDamage: d || 0, turnsLeft: 9, duration: 9, roundsLeft: 9 });
      st._activeZones = [z('Sanctuary', 'heal', cx - 3, cy - 1, 1, 1), z('Probe Cloud', 'debuff', cx + 1, cy - 2, 2, 2, 20), z('Web Snare', 'debuff', cx + 2, cy + 3, 1, 2)];
      st._delayedSpells = [{ spellName: 'Probe Blast', x: cx - 2, y: cy + 3, aoeRadius: 1, roundsLeft: 2, sourcePlayer: 2 }]; }
    if (S === 'move') { st.activePlayer = 1; st.selectedUnitId = u.id; u.ap = Math.max(2, u.ap || 0); st.actionMode = 'move'; try { window.render(); } catch (e) {} }
    if (S === 'aim') window.__relay = () => { R.setOverlay('spellRange', sq(cx, cy, 3), 0xffa040, 0.5); R.setOverlay('aoe', sq(cx + 1, cy, 1).map((t, i) => Object.assign(t, { cursor: i === 4 })), 0xff2a2a, 0.8); };
    if (S === 'glow') window.__relay = () => { R.actionGlowKillAll(); const h = window.__hold; window.__hold = h - 400; R.actionGlowStart('probe', { tiles: sq(cx, cy, 2), hostile: true, holdMs: 700 }); window.__hold = h; };
    if (S === 'ring') window.__relay = () => { R.actionGlowKillAll(); const h = window.__hold; window.__hold = h - 5000; R.actionGlowStart('probe', { tiles: sq(cx, cy, 2), hostile: true, holdMs: 700, autoEndMs: 9e6 }); window.__hold = h - 120; R.actionGlowBurst('probe', { edge: 0xff8a3a, ew: 2 }); window.__hold = h; };
    if (window.__hold != null && window.__relay) window.__relay();
    return S + ' at ' + cx + ',' + cy; };
  for (const S of SCENES) {
    await page.evaluate(() => { window.__hold = null; }); console.log(await page.evaluate(LAY, S)); await sleep(5000);
    await page.evaluate(() => { clearInterval(window.__cam); window.__hold = window.__realNow(); }); await frames(3);
    for (const [tag, old] of [['A', false], ['B', true], ['C', false]]) {
      await page.evaluate(OLD, old); await frames(4); await sleep(800); await frames(3); const st = await page.evaluate(() => JSON.stringify(window._ewMarksStat));
      console.log(S + ' ' + tag + (old ? ' old way' : ' new way') + ' · draws a picture ' + await page.evaluate(COUNT) + ' · ' + st);
      await page.screenshot({ path: OUT + '/' + S + '_' + tag + '.png' });
    }
  }
  console.log('status', await page.evaluate(() => { try { return String(ThreeRenderer.gpuStatus && ThreeRenderer.gpuStatus()).slice(0, 300); } catch (e) { return String(e); } }));
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
