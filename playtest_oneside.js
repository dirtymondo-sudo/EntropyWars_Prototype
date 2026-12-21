// playtest_oneside.js — THE RAIN IN ONE DRAW + THE ONE SIDE, the proof (2026-12-21, the master plan's job 03). Repo-only dev tooling.
// A VS CPU fight under a storm with the clock held still, then the SAME frame drawn: A the new way · B the old way (every drop its own two-sided
// piece, every see-through two-sided piece drawn twice) · C the new way again (the noise floor). A picture and the draws of each.
//   EW_PROBE_GL=firefox node playtest_oneside.js   then   python3 -I playtest_onetwin_diff.py shots/oneside
//   STORM=thunderstorm|hurricane|bloodRain|tesseractStorm|blizzard|none · MAP=<map id> · OUT=<dir> · SETTLE=<ms>. Needs npm start.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright'), fs = require('fs');
const OUT = process.env.OUT || REPO + '/shots/oneside'; fs.mkdirSync(OUT, { recursive: true });
const MAP = process.env.MAP || 'prebuilt_training', STORMS = (process.env.STORM || 'thunderstorm').split(',');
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
  page.on('console', m => { const t = m.text(); if (/EW BUILD|device lost|validation|not compatible/i.test(t)) console.log('CON', t.slice(0, 300)); });
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu' + (process.env.Q ? '&' + process.env.Q : ''), { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} });
  await sleep(2500);
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2500);
  await page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; try { _msRenderMapList(); } catch (e) {} try { window._msConfirmLaunch(); } catch (e) {} }, MAP);
  await sleep(2500);
  const START = () => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START); } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  await sleep(Number(process.env.SETTLE || 30000));
  const frames = (n) => page.evaluate((n) => new Promise(r => { let k = 0; const t = () => { if (++k >= n) r(k); else requestAnimationFrame(t); }; requestAnimationFrame(t); }), n);
  const COUNT = () => new Promise((res) => { const B = ThreeRenderer.hq.dev.renderer().backend, d0 = B.draw; let n = 0, f = 0; B.draw = function () { n++; return d0.apply(this, arguments); };
    const t = () => { if (f++ >= 5) { B.draw = d0; res(+(n / 5).toFixed(1)); } else requestAnimationFrame(t); }; requestAnimationFrame(t); });
  /* the old way of the same frame: a Mesh of its own a drop (the material the rain had), the batches two-sided again */
  const OLD = (on) => { const sc = ThreeRenderer.hq.dev.scene(); window.EW_TWO_SIDES = !!on; let made = 0;
    (window.__old || []).forEach(m => { sc.remove(m); m.material.dispose(); }); window.__old = [];
    sc.children.slice().forEach(c => {
      if (/^fxRain/.test(c.name)) { c.layers.mask = on ? 0 : 1; if (!on || !c.visible) return;
        for (let i = 0; i < c.count; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: c.material.map, transparent: true, depthWrite: false, depthTest: true, blending: c.material.blending, alphaTest: 0.01, opacity: c.geometry.attributes.aEwOp.array[i], side: THREE.DoubleSide }));
          m.material.color.fromArray(c.instanceColor.array, i * 3); m.matrixAutoUpdate = false; m.matrix.fromArray(c.instanceMatrix.array, i * 16); m.matrixWorldNeedsUpdate = true; m.frustumCulled = false; m.renderOrder = 103; sc.add(m); window.__old.push(m); made++; } }
      else if (c._ew_fxBatch) { c.material.forceSinglePass = !on; c.material.needsUpdate = true; } });
    return made; };
  for (const S of STORMS) {
    await page.evaluate(() => { window.__hold = null; });
    if (S !== 'none') await page.evaluate((t) => { GAME.state.activeWeather = [{ id: 'probe_' + t, type: t, tiles: [{ x: 5, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }], duration: 99, turnsLeft: 99, player: 1 }]; }, S);
    await sleep(6000);
    await page.evaluate(() => { window.__hold = window.__realNow(); }); await frames(4);
    for (const [tag, old] of [['A', false], ['B', true], ['C', false]]) {
      const made = await page.evaluate(OLD, old); await frames(4); await sleep(1200); await frames(3);
      console.log(S + ' ' + tag + (old ? ' old way (' + made + ' drops)' : ' new way') + ' · draws a picture ' + await page.evaluate(COUNT) + ' · rain groups ' + await page.evaluate(() => ThreeRenderer.hq.dev.scene().children.filter(c => /^fxRain/.test(c.name) && c.visible).map(c => c.count).join('+')));
      await page.screenshot({ path: OUT + '/' + S + '_' + tag + '.png' });
    }
  }
  console.log('status', await page.evaluate(() => { try { return String(ThreeRenderer.gpuStatus && ThreeRenderer.gpuStatus()).slice(0, 300); } catch (e) { return String(e); } }));
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
