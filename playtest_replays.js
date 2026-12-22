// playtest_replays.js — THE EMPTY RECORDINGS + THE MOVERS OFF THE SCREEN + ONE DRAW AN ANIMAL, the proof (2026-12-22, the master plan's job 03).
// Repo-only dev tooling. A VS CPU fight with the clock held still, then the SAME frame drawn: A the new way, B the old way, C the new
// way again (the noise floor), with the draws + the replays of each, and a check that no moving piece of the room that was skipped had a corner in the picture.
//   EW_PROBE_GL=firefox node playtest_replays.js   then   python3 -I playtest_onetwin_diff.py shots/replays/<side>
//   SIDE=0|1|2 (a quarter turn or so each; one side a run, so three can run side by side) · TIME=1 (no pictures: the page's own JS a picture, both ways,
//   with the passes empty; run it alone, EW_PROBE_GL=webgpu) · MAP=<map id> (the Atlantis arena) · OUT=<dir> · SETTLE=<ms>. Needs npm start.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright'), fs = require('fs');
const OUT = process.env.OUT || REPO + '/shots/replays', MAP = process.env.MAP || 'prebuilt_atlantis_delta', SIDE = +(process.env.SIDE || 0), TIME = !!process.env.TIME;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(REPO + '/probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {}
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
    window.__hold = null; window.__realNow = now;
    performance.now = function () { return window.__hold != null ? window.__hold : now(); };
    window.requestAnimationFrame = function (cb) { return raf(function (t) { const a = now(); try { return cb(window.__hold != null ? window.__hold : t); } finally { window.__js = (window.__js || 0) + now() - a; } }); };
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/EW BUILD|device lost|validation|not compatible|GROUP GUARD/i.test(t)) console.log('CON', t.slice(0, 300)); });
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu', { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} }); await sleep(2000);
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(2000);
  const PICK = () => page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi < 0) throw new Error('no such map: ' + id); _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  await PICK();   // (an arena is surveyed first: started before it is ready, the match plays the bare block board)
  for (let i = 0; i < 60; i++) { await sleep(1000); const g = await page.evaluate((id) => { const a = hqArenaOf(id); return !a || !!a.ready || !!a.failed; }, MAP); if (g) break; }
  await sleep(2500);
  const START = () => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 4; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START); } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  for (let i = 0; i < 240; i++) { if (!(await page.evaluate(() => [...document.querySelectorAll('.ls-status, .ls-hint')].some(e => e.offsetParent && getComputedStyle(e).opacity > 0.1)).catch(() => true))) break; await sleep(1000); }
  await sleep(+(process.env.SETTLE || 6000));
  const frames = (n) => page.evaluate((n) => new Promise(r => { let k = 0; const t = () => { if (++k >= n) r(k); else requestAnimationFrame(t); }; requestAnimationFrame(t); }), n);
  const OLD = (on) => { ['EW_BUN_KEEP_EMPTY', 'EW_BUN_KEEP_MOVERS', 'EW_MASK_EACH_LOOK'].forEach(k => { window[k] = !!on; }); };
  const COUNT = () => new Promise((res) => { const B = ThreeRenderer.hq.dev.renderer().backend, d0 = B.draw, a0 = B.addBundle; let n = 0, b = 0, f = 0;
    B.draw = function () { n++; return d0.apply(this, arguments); }; B.addBundle = function () { b++; return a0.apply(this, arguments); };
    const t = () => { if (f++ >= 5) { B.draw = d0; B.addBundle = a0; res('draws ' + (n / 5).toFixed(1) + ' · replays ' + (b / 5).toFixed(1)); } else requestAnimationFrame(t); }; requestAnimationFrame(t); });
  /* every skipped moving group, corner by corner as it is posed right now (skinned pieces through their bones), against the picture */
  const AUDIT = () => new Promise(res => { const R = ThreeRenderer.hq.dev.renderer(), sc = ThreeRenderer.hq.dev.scene(), r0 = R.render;
    R.render = function (s, c) { const out = r0.apply(this, arguments); if (s === sc && c === ThreeCamera.getCamera() && !s.overrideMaterial && !this._ew_sideRender) { R.render = r0; res(window.__audit()); } return out; }; });   // (asked as the picture itself is made: its own camera, its own poses; the mask's renders come before it, under the last picture's view)
  const AUDIT1 = () => { const cam = ThreeCamera.getCamera(), L = ThreeRenderer.bunIdle(cam).out, v = new THREE.Vector3(), bad = []; let pts = 0;
    L.forEach(g => g.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; const n = o.geometry.attributes.position.count;
      for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 400))) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).project(cam); pts++; if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z > -1 && v.z < 1) { const b = o.skeleton && o.skeleton.bones[0], w = o.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(o.matrixWorld), bp = b && new THREE.Vector3().setFromMatrixPosition(b.matrixWorld);
        bad.push((o.name || o.type) + ' ndc ' + v.toArray().map(x => x.toFixed(2)) + (b ? ' corner to bone ' + w.distanceTo(bp).toFixed(1) + ' of ball ' + (o._ew_mkBall && (o._ew_mkBall.r * b.matrixWorld.getMaxScaleOnAxis()).toFixed(1)) + ' · bones ' + o.skeleton.bones.length + ' farthest ' + Math.max(...o.skeleton.bones.map(q => new THREE.Vector3().setFromMatrixPosition(q.matrixWorld).distanceTo(bp))).toFixed(1) + ' mesh to bone ' + new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).distanceTo(bp).toFixed(1) + ' mode ' + o.bindMode : '')); return; } } }));
    return 'moving groups skipped ' + L.length + ' · corners asked ' + pts + ' · IN THE PICTURE ' + bad.length + ' ' + bad.slice(0, 5); };
  await page.evaluate('window.__audit = ' + AUDIT1.toString());
  { const k = SIDE;
    if (k) { await page.evaluate((k) => { camera.yaw = camera._tyaw = (camera.yaw || 0) + Math.PI * 0.55 * k; }, k); await sleep(300); }
    for (let j = 0; j < 12; j++) { console.log('side ' + k + ' · ' + await page.evaluate(AUDIT)); await sleep(500); }
    await page.evaluate(() => { window.__hold = window.__realNow(); }); await frames(4);
    fs.mkdirSync(OUT + '/' + k, { recursive: true });
    if (!TIME) for (const [tag, old] of [['A', false], ['B', true], ['C', false]]) {
      await page.evaluate(OLD, old); await frames(4); await sleep(800); await frames(3);
      console.log('side ' + k + ' ' + tag + (old ? ' old way' : ' new way') + ' · ' + await page.evaluate(COUNT));
      await page.screenshot({ path: OUT + '/' + k + '/side' + k + '_' + tag + '.png' });
    }
    /* the page's own time a picture, the two ways turn about on the same held frame */
    if (TIME) await page.evaluate(() => { const P = GPURenderPassEncoder.prototype; ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { P[k] = function () {}; }); });
    const ms = { new: [], old: [] };
    for (let q = 0; TIME && q < 7; q++) for (const w of q & 1 ? ['old', 'new'] : ['new', 'old']) { await page.evaluate(OLD, w === 'old'); await frames(4); await page.evaluate(() => { window.__js = 0; }); await frames(40); ms[w].push(await page.evaluate(() => window.__js / 40)); }
    await page.evaluate(OLD, false);
    const md = L => L.slice().sort((a, b) => a - b)[L.length >> 1].toFixed(2);
    if (TIME) console.log('side ' + k + ' · JS a picture: new ' + md(ms.new) + ' ms · old ' + md(ms.old) + ' ms   [' + ms.new.map(x => x.toFixed(1)) + ' | ' + ms.old.map(x => x.toFixed(1)) + ']');
  }
  console.log('counts', await page.evaluate(() => JSON.stringify([ThreeRenderer.bunIdle(), ThreeRenderer.maskAnimals()])));
  console.log('status', await page.evaluate(() => { try { return String(ThreeRenderer.gpuStatus && ThreeRenderer.gpuStatus()).slice(0, 300); } catch (e) { return String(e); } }));
  await browser.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
