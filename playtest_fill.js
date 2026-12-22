// playtest_fill.js — WHAT A FIGHT'S PICTURE COSTS THE CARD (2026-12-21, the master plan's job 03). Repo-only dev tooling.
// A standing VS CPU fight with the clock held, timed on the cloud's software GPU (its time follows pixels and shader work): as it is, at half size,
// then without the grass / the units / the overlays / the room, then every piece in one flat look. The SHARES are what is read, never the FPS.
//   EW_PROBE_GL=webgpu node playtest_fill.js   MAP=<map id> · SETS=<name regex> · SHOT=1 · SETTLE=<ms>. Needs npm start.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright'), fs = require('fs');
const OUT = process.env.OUT || REPO + '/shots/fill'; fs.mkdirSync(OUT, { recursive: true });
const MAP = process.env.MAP || 'prebuilt_training', _ = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(REPO + '/probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) }, ignoreHTTPSErrors: true });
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
  const PICK = () => page.evaluate((id) => { let mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi < 0) mi = MS_MAP_LIST.findIndex(x => String(x.modeId || x.id) === id + '_delta'); if (mi < 0) throw new Error('no such map: ' + id); _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  await PICK();
  /* the arena's own room is surveyed first and the confirm calls itself back; started before that, the match plays the bare block board, not his fight */
  { let g = null; for (let i = 0; i < 60; i++) { await sleep(1000); g = await page.evaluate((id) => { const a = hqArenaOf(id) || hqArenaOf(id + '_delta'); return { map: activeGameMode, ready: a ? !!a.ready : 'no room', failed: !!(a && a.failed) }; }, MAP); if ((g.map === MAP || g.map === MAP + '_delta') && g.ready) break; if (i % 12 === 11) await PICK(); } console.log('arena', JSON.stringify(g)); }
  await sleep(2500);
  const START = () => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START); } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  await sleep(Number(process.env.SETTLE || 30000));
  const frames = (n) => page.evaluate((n) => new Promise(r => { let k = 0; const t = () => { if (++k >= n) r(k); else requestAnimationFrame(t); }; requestAnimationFrame(t); }), n);
  const COUNT = () => new Promise((res) => { const B = ThreeRenderer.hq.dev.renderer().backend, d0 = B.draw; let n = 0, f = 0; B.draw = function () { n++; return d0.apply(this, arguments); };
    const t = () => { if (f++ >= 5) { B.draw = d0; res(+(n / 5).toFixed(1)); } else requestAnimationFrame(t); }; requestAnimationFrame(t); });
  for (let i = 0, was = -1, same = 0; i < 20 && same < 3; i++) { const d = await page.evaluate(COUNT); same = Math.abs(d - was) < 4 ? same + 1 : 0; was = d; await sleep(2500); }   // the room has landed
  await page.evaluate(() => { window.__hold = window.__realNow(); }); await frames(4);
  if (process.env.SHOT) await page.screenshot({ path: OUT + '/fill_' + MAP + '.png' });
  /* what the scene holds: the timing of one set-up = the middle gap of N frames, the page's own clock */
  const TIME = (n) => page.evaluate((n) => new Promise(res => { const g = []; let last = 0, k = 0; const q = ThreeRenderer.hq.dev.renderer().backend.device.queue;
    const t = () => { q.onSubmittedWorkDone().then(() => { const w = window.__realNow(); if (last) g.push(w - last); last = w; if (++k > n) { g.sort((a, b) => a - b); res(Math.round(g[g.length >> 1])); } else requestAnimationFrame(t); }); }; requestAnimationFrame(t); }), n);
  const VIS = `(function(re,on){const sc=ThreeRenderer.hq.dev.scene();let n=0;sc.traverse(o=>{if(re.test(o.name||'')){if(!on){o.__lm=o.__lm||[];o.traverse(q=>{if(q.__m0===undefined){q.__m0=q.layers.mask;q.layers.mask=0;n++;}});}else o.traverse(q=>{if(q.__m0!==undefined){q.layers.mask=q.__m0;delete q.__m0;}});}});return n;})`;
  const SETS = [
    ['as it is', '0', '0'],
    ['half size', 'ThreePost.setPixelRatio(0.5,false)', 'ThreePost.setPixelRatio(1,false)'],
    ['no grass', VIS + '(/^ew_grass_field/,0)', VIS + '(/^ew_grass_field/,1)'],
    ['no twins', VIS.replace('re.test(o.name||"")','o._ew_silhouette').replace('re.test(o.name||'+"''"+')','o._ew_silhouette') + '(0,0)', VIS.replace('re.test(o.name||'+"''"+')','o._ew_silhouette') + '(0,1)'],
    ['no units', VIS + '(/^unit_/,0)', VIS + '(/^unit_/,1)'],
    ['no overlays', VIS + '(/^(sanctuaryWalls|spawnZoneOverlays|nexus_plate|ew_plates)/,0)', VIS + '(/^(sanctuaryWalls|spawnZoneOverlays|nexus_plate|ew_plates)/,1)'],
    ['no room', 'window.__hz=[];ThreeRenderer.hq.dev.scene().traverse(o=>{if(o.name==="horizonScenery"&&o.visible)window.__hz.push(o)});window.__hz.forEach(o=>o.visible=false);window.__hz.length', 'window.__hz.forEach(o=>o.visible=true)'],
    ['one flat look', 'ThreeRenderer.hq.dev.scene().overrideMaterial=window.__om||(window.__om=new THREE.MeshBasicMaterial({color:0x888888}));1', 'ThreeRenderer.hq.dev.scene().overrideMaterial=null'],
    ['as it is again', '0', '0'],
  ].filter(x => !process.env.SETS || new RegExp(process.env.SETS).test(x[0]));
  for (const [nm, on, off] of SETS) { const r = await page.evaluate((js) => { try { return String(eval(js)).slice(0, 60); } catch (e) { return 'err ' + e.message; } }, on); await frames(3); const ms = await TIME(7); const d = await page.evaluate(COUNT); if (process.env.SHOT) await page.screenshot({ path: OUT + '/' + MAP + '_' + nm.replace(/ /g, '_') + '.png' }); await page.evaluate((js) => { try { eval(js); } catch (e) {} }, off); await frames(2); console.log(nm.padEnd(18) + ms + ' ms a picture · ' + d + ' draws · ' + r); }
  console.log('status', await page.evaluate(() => { try { return String(ThreeRenderer.gpuStatus && ThreeRenderer.gpuStatus()).slice(0, 300); } catch (e) { return String(e); } }));
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
