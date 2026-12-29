// playtest_handover.js — THE HAND-OVER PROBE (2026-11-16): walks a room, starts a fight in it (a strike), wins it, presses
// BACK TO THE ROOM and comes back, with a picture and counts at each step. Built on playtest_city.js (same routing, probe-fast.js).
//   npm start   (server on :3000)
//   node playtest_handover.js [room] [--flags=EW_HQ_NO_PARK] [--merge=<ms>] [--fight=<ms>]
//   -> shots/fight/1_walk_before.png ... 7_back_teleported.png ; prints WALK / FIGHT / BACK after N s / DIAG / CAM / HQLOGS / ERRORS.
// The fight is ended from the probe (the enemy's hp set to 0, checkWin()); the strike lands 3.5 m in front of the spawn.
// Notes: docs/notes/rendering-loading-perf.md "THE PARKED ROOM".
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
const OUT = path.join(REPO, 'shots/city'); fs.mkdirSync(OUT, { recursive: true });
const fast = require('./probe-fast.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now(), lap = (l) => console.log('TIME ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s  ' + l);
const NPM_MIRROR = [
  [/\/three\.js\/r128\/three\.min\.js$/, 'three/build/three.min.js'], [/\/three@0\.128\.0\/(examples\/js\/.+)$/, 'three/$1'],
  [/\/socket\.io\.min\.js$/, 'socket.io/client-dist/socket.io.min.js'], [/\/react\.production\.min\.js$/, 'react/umd/react.production.min.js'],
  [/\/react-dom\.production\.min\.js$/, 'react-dom/umd/react-dom.production.min.js'], [/\/THREE\.MeshLine\.js$/, 'three.meshline/src/THREE.MeshLine.js'],
];
const CT = { '.js': 'application/javascript', '.css': 'text/css' };
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), flags = process.argv.slice(2).filter(a => a.startsWith('--'));
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };   // (2026-11-27: the value keeps its own '=' signs, as in playtest_city.js: a --pre script has them)
const room = args[0] || 'site_prebuilt_downtown_streets'; const views = JSON.parse(args[1] || '[]'); const noGltf = !!flag('nogltf', false); const WAIT = Number(flag('wait', 22000));
const RACE = String(flag('race', 'dinosaur'));
const ONLY_GLB = flag('onlyglb', '') ? new RegExp(String(flag('onlyglb', '')), 'i') : null;
const EXE = fast.EXE;
const run = async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const browser = await fast.launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, executablePath: EXE, proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'] });   // probe-fast.js: llvmpipe when it is there, the held screenshot
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: Number(flag('w', 1280)), height: Number(flag('h', 800)) } });
  const cnt = { mirror: 0, local: 0, urban: 0, cdn: 0, cache: 0, fail: 0 };
  const CACHE = process.env.EW_CDN_CACHE || path.join(REPO, 'shots/.cdn-cache'); fs.mkdirSync(CACHE, { recursive: true });
  /* FOUR FILES AT A TIME (2026-12-24): a fight asks for 300+ files in one go; all of them down the browser's pipe at once closed it ("Target page, context or browser has been closed") */
  let busy = 0; const line = []; const turn = async (fn) => { if (busy >= 4) await new Promise(r => line.push(r)); busy++; try { return await fn(); } finally { busy--; const n = line.shift(); if (n) n(); } };
  await context.route('**/*', (route) => turn(async () => {
    const url = route.request().url(); let u; try { u = new URL(url); } catch (e) { return route.continue(); }
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return route.continue();
    const base = path.basename(u.pathname), ext = path.extname(base).toLowerCase();
    if (process.env.EW_ROUTE_LOG && new RegExp(process.env.EW_ROUTE_LOG).test(url)) console.log('ROUTE', Date.now() % 10000000, url.slice(0, 200));
    for (const [re, target] of NPM_MIRROR) { const m = re.exec(u.pathname); if (m) { const abs = path.join(REPO, 'node_modules', target.replace(/\$(\d)/g, (_, i) => m[Number(i)])); if (fs.existsSync(abs)) { cnt.mirror++; return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(abs) }); } } }
    if (ONLY_GLB && ext === '.glb' && !ONLY_GLB.test(base)) return route.fulfill({ status: 404, body: '' });   // --onlyglb=<regex>: only these models load (the whole city with every model runs the cloud browser out of memory)
    if ((ext === '.js' || ext === '.css') && fs.existsSync(path.join(REPO, base))) { cnt.local++; return route.fulfill({ status: 200, contentType: CT[ext], body: fs.readFileSync(path.join(REPO, base)) }); }
    if (/\/terrain\/urban\//.test(u.pathname) && ext === '.png') { const b2 = decodeURIComponent(base); for (const c of [path.join(REPO, 'textures', b2), path.join(REPO, b2)]) if (fs.existsSync(c)) { cnt.urban++; return route.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(c) }); } }
    /* the CDN through the egress proxy: fetched here and re-served WITH a CORS header (the proxy strips it and WebGL then
       refuses every image as cross-origin — the whole city rendered black), cached on disk so a second run is fast */
    if (/^https?:/.test(url)) {
      const key = (u.hostname + u.pathname).replace(/[^a-zA-Z0-9._-]/g, '_'), cf = path.join(CACHE, key), cm = cf + '.meta';
      if (fs.existsSync(cf) && fs.existsSync(cm)) { cnt.cache++; return route.fulfill({ status: 200, contentType: fs.readFileSync(cm, 'utf8'), headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(cf) }); }
      try {
        const resp = await route.fetch(); const body = await resp.body(); const ctype = resp.headers()['content-type'] || 'application/octet-stream';
        if (resp.status() === 200 && body.length) { try { fs.writeFileSync(cf, body); fs.writeFileSync(cm, ctype); } catch (e) {} }
        cnt.cdn++; return route.fulfill({ status: resp.status(), contentType: ctype, headers: { 'access-control-allow-origin': '*' }, body });
      } catch (e) { cnt.fail++; return route.fulfill({ status: 404, body: '' }); }
    }
    return route.continue();
  }));
  const page = await context.newPage(); const errs = [], logs = [];
  page.on('crash', () => { console.log('PAGE CRASHED — last logs:', JSON.stringify(logs.slice(-6))); });
  if (flag('flags', '')) await page.addInitScript((fl) => { fl.split(',').forEach(k => { if (k) window[k] = true; }); }, String(flag('flags', '')));
  page.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 240)));
  page.on('console', m => { const t = m.text(); if (process.env.EW_LIVE_LOG && /\[HQ\]/.test(t)) console.log('LIVE', t.slice(0, 200)); if (/\[HQ\]|failed|error|diner|warn/i.test(t) && !/tabletop .* has nothing under it/.test(t)) logs.push(t.slice(0, Number(flag('loglen', 240)))); });
  await page.goto('http://localhost:' + (process.env.EW_PORT || 3000) + '/?hq&nomenu3d' + (flag('gpu', false) ? '&ew_gpu=webgpu' : ''),   // --gpu (with EW_PROBE_GL=webgpu): the node renderer, counts only (the picture is black in the cloud)
     { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < 120000) { try { const st = await page.evaluate(() => [document.readyState, typeof window._hqEnter, typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq]); if (st[1] === 'function' && st[2]) { ok = true; break; } } catch (e) {} await sleep(800); }
  if (!ok) { console.log('page never ready', errs.slice(0, 5)); await browser.close(); process.exit(1); }
  await page.evaluate((noGltf) => { window.EW_HQ_NO_POST = !!window.EW_CITY_POST ? false : true; window.EW_HQ_DEBUG = true; window.EW_DISABLE_CAST = true; window.EW_HQ_VARIANT = 'none'; if (noGltf) { THREE.GLTFLoader = undefined; } }, noGltf);
  if (flag('post', false)) await page.evaluate(() => { window.EW_HQ_NO_POST = false; });
  if (flag('pre', false)) await page.evaluate((js) => { try { eval(js); } catch (e) { console.log('[HQ] PROBE pre failed ' + e.message); } }, String(flag('pre', '')));   // --pre=<js>: run in the page before the room is entered (2026-11-15: switch a part of a room off to find what breaks)
  await page.evaluate((room) => { const go = window._hqEnter; window._hqEnter = function (o) { if (o && o.fromUrl) return; return go.apply(this, arguments); }; go({ from: 'play', room }); }, room);   // the page's own ?hq entry must not walk over ours (playtest_city.js, 2026-12-24): the fight stood in the Lobby
  /* THE WAIT (2026-11-16): no fixed sleep. The probe goes on the moment the room's load gate is ready and the network is
     quiet; --wait is now the LONGEST it waits (default 240 s), --sleep=<ms> adds a fixed pause after it (the old way). */
  try { await page.mouse.move(Number(flag('w', 1280)) / 2, Number(flag('h', 800)) / 2); } catch (e) {}   // (the mouse at 0,0 is an edge pan: state._userPanning held true for the whole fight)
  lap('entering ' + room);
  const rdy = await fast.roomReady(page, { timeout: Math.max(WAIT, 240000) });
  if (!rdy.ok) console.log('ROOM NOT READY — the pictures below may show a half-loaded room');
  const OUT = process.env.EW_SHOTS || path.join(REPO, 'shots/fight'); fs.mkdirSync(OUT, { recursive: true });
  const shot = async (n) => { try { await page.screenshot({ path: path.join(OUT, n + '.png') }); lap('shot ' + n); } catch (e) { console.log('shot failed', n, String(e.message).slice(0, 120)); } };
  const ev = async (js) => { try { return await page.evaluate(js); } catch (e) { return 'ERR ' + String(e.message).slice(0, 200); } };
  const stat = () => ev(`(function(){ var H = ThreeRenderer.hq.dev.scene && null; var t = ''; try { var b = ThreeRenderer.hq.dev.stack && ThreeRenderer.hq.dev.stack(); } catch (e) {}
    var g = null; try { g = ThreeRenderer.hq.gate(); } catch (e) {}
    var pl = null; try { var pg = ThreeRenderer.hq.dev.playerGroup(); pl = pg ? [Math.round(pg.position.x / 73), Math.round(pg.position.z / 73)] : null; } catch (e) {}
    return { gate: g ? { ready: g.ready, landed: g.landed, done: g.done, total: g.total } : null, player: pl, chars: (function(){ try { return ThreeRenderer.hq.dev.chars().length; } catch (e) { return -1; } })(), phase: (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.phase : null, hqScene: !!(ThreeRenderer.hq.dev.hqScene && ThreeRenderer.hq.dev.hqScene()), frameErr: window._ewHqFrameErrors || 0 }; })()`);

  const diag = () => ev(`(function(){ var sc = ThreeRenderer.hq.dev.hqScene(); if (!sc) return null; var L = [], ck = [0, 0], vis = 0, tot = 0, held = 0; var r = ThreeRenderer.hq.dev.renderer();
    sc.traverse(function (o) { if (o.isLight) L.push(o.type.replace('Light','') + ':' + (+o.intensity).toFixed(2) + ':' + o.color.getHexString() + (o.groundColor ? '/' + o.groundColor.getHexString() : '') + (o.visible ? '' : ':HIDDEN') + ':L' + o.layers.mask + (o.parent === sc ? '' : ':nested')); if (o._ew_ckFar != null) { ck[0]++; if (o.visible) ck[1]++; } if (o.isMesh) { tot++; if (o._ew_bRec) held++; } });
    var top = sc.children.map(function (c) { return (c.name || c.type) + (c.visible ? '' : '(hidden)') + ':' + c.children.length; }).join(' | ').slice(0, 500);
    return { lights: L.length, lightList: L.slice(0, 14), chunks: ck, meshes: tot, held: held, exposure: r.toneMappingExposure, toneMapping: r.toneMapping, fog: sc.fog ? [sc.fog.density, sc.fog.color.getHexString()] : null, bg: sc.background && sc.background.getHexString ? sc.background.getHexString() : String(sc.background), info: [r.info.render.calls, r.info.render.triangles], shadow: [r.shadowMap.enabled, r.shadowMap.autoUpdate], top: top, cam: (function(){ var c = ThreeRenderer.hq.dev.scene && null; return null; })(), hfog: (typeof _EW_HFOG !== 'undefined') ? [_EW_HFOG.x, _EW_HFOG.y, _EW_HFOG.z, _EW_HFOG.w] : 'n/a', cycle: document.body.dataset.cycle, clear: r.getClearAlpha ? r.getClearAlpha() : null }; })()`);

  const camd = () => ev(`(function(){ var sc = ThreeRenderer.hq.dev.hqScene(); var pg = ThreeRenderer.hq.dev.playerGroup(); var cam = null; sc.traverse(function (o) { if (o.isCamera) cam = o; });
    var st = ThreeRenderer.hq.dev.still ? null : null; var dbg = ThreeRenderer.hq.dev.camera ? ThreeRenderer.hq.dev.camera() : null;
    var ov = [].slice.call(document.querySelectorAll('body *')).filter(function (e) { var cs = getComputedStyle(e); return (cs.position === 'fixed' || cs.position === 'absolute') && e.offsetWidth > 900 && e.offsetHeight > 500 && cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05; }).map(function (e) { var cs = getComputedStyle(e); return (e.id || e.className || e.tagName).toString().slice(0, 30) + ' z' + cs.zIndex + ' o' + cs.opacity + ' bg' + cs.backgroundColor; }).slice(0, 12);
    var cv = document.querySelector('canvas'); 
    return { player: pg ? [pg.position.x / 73, pg.position.y / 73, pg.position.z / 73, pg.visible, pg.children.length] : null, camInScene: !!cam, dbg: dbg, overlays: ov, canvases: [].slice.call(document.querySelectorAll('canvas')).map(function (c) { var cs = getComputedStyle(c); return (c.id || c.className) + ' ' + c.width + 'x' + c.height + ' ' + cs.display + ' o' + cs.opacity + ' p:' + (c.parentNode && (c.parentNode.id || c.parentNode.className)); }) }; })()`);
  /* --at=x,z[,y]: stand the walker there first (a fight on a named square, e.g. a trail plot of a route room); --race=<unit>: who is struck (default dinosaur) */
  if (flag('at', false)) { const q = String(flag('at', '')).split(',').map(Number); await ev(`ThreeRenderer.hq.dev.teleport({ x: ${q[0]}, z: ${q[1]}, y: ${q[2] || 0}, ground: ${!!flag('ground', false)}, face: ${Number(flag('face', 180))}, fp: false, dist: 6, pitch: -0.25 }), 1`); }
  if (flag('hour', false)) { console.log('HOUR', JSON.stringify(await ev(`(hqClockSet(${Number(flag('hour', 9))}), window._hqClockHour())`))); await sleep(1500); }   // --hour=<0..24>: the exploration clock (a fight at night, at dusk)
  await fast.settle(page, 0, 6);
  console.log('WALK', JSON.stringify(await stat()));
  await shot('1_walk_before');
  // let the merge run a while (WebGL: batch + chunks)
  await sleep(Number(flag('merge', 8000)));
  console.log('WALK2', JSON.stringify(await ev(`(function(){ var sc = ThreeRenderer.hq.dev.hqScene(), n = 0, b = 0, cells = 0, sk = 0; sc.traverse(function (o) { if (o.isMesh) n++; if (o.isSkinnedMesh) sk++; if (o._ew_hqBatch) b++; if (o._ew_sCell) cells++; }); return { meshes: n, batchMeshes: b, squares: cells, skinned: sk, chars: (function () { try { return ThreeRenderer.hq.dev.chars().length; } catch (e) { return -1; } })() }; })()`)));
  console.log('CAM-BEFORE', JSON.stringify(await camd()));
  console.log('DIAG-BEFORE', JSON.stringify(await diag()));
  await shot('2_walk_merged');
  /* --top: the walk seen from over the walker, as the fight's camera sees its board (the same ground in both pictures) */
  if (flag('top', false)) { await ev(`(function(){ var g = ThreeRenderer.hq.dev.playerGroup().position; ThreeRenderer.hq.dev.teleport({ x: g.x / 73, z: g.z / 73, ground: true, face: 0, fp: false, dist: ${Number(flag('topdist', 16))}, pitch: ${Number(flag('toppitch', -1.1))} }); return 1; })()`); await fast.settle(page, 0, 6); await shot('2b_walk_top'); }
  if (process.env.EW_PROBE_EVAL) console.log('EVAL-WALK', JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL, 'utf8'))));
  /* --fprofile: a CPU profile of the fight's first seconds (the strike to the end of --fight), three.js included (2026-11-22, THE FIGHT IN THE WALKED ROOM) */
  const profPrint = (profile, label, all) => {
    const byId = new Map(), parent = new Map(); profile.nodes.forEach(n => { byId.set(n.id, n); (n.children || []).forEach(c => parent.set(c, n.id)); });
    const nameOf = n => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + n.callFrame.lineNumber;
    const self = new Map(), inc = new Map(), dt = profile.timeDeltas || []; let tot = 0;
    profile.samples.forEach((id, i) => { const d = dt[i] || 0; tot += d; const n0 = byId.get(id); self.set(nameOf(n0), (self.get(nameOf(n0)) || 0) + d); const seen = new Set(); for (let q = id; q != null; q = parent.get(q)) { const n = byId.get(q); if (!n.callFrame.url) continue; const k = nameOf(n); if (seen.has(k)) continue; seen.add(k); inc.set(k, (inc.get(k) || 0) + d); } });
    const fmt = (m, n) => [...m.entries()].filter(([k]) => all || !/three\.(core|webgpu|module|min)\.js| :-1$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => (v / 1000).toFixed(0) + ' ms  ' + k);
    console.log(label + ' total ' + (tot / 1000).toFixed(0) + ' ms\nSELF\n' + fmt(self, 30).join('\n') + '\nINCLUSIVE\n' + fmt(inc, 50).join('\n') + (all ? '\nOWN CODE, INCLUSIVE\n' + [...inc.entries()].filter(([k]) => !/three\.(core|webgpu|module|min)\.js| :-1$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 90).map(([k, v]) => (v / 1000).toFixed(0) + ' ms  ' + k).join('\n') : ''));
  };
  let fcdp = null; if (flag('fprofile', false)) { try { fcdp = await context.newCDPSession(page); await fcdp.send('Profiler.enable'); await fcdp.send('Profiler.setSamplingInterval', { interval: 500 }); await fcdp.send('Profiler.start'); } catch (e) { fcdp = null; } }
  const replLoop = async () => {
    const R = String(flag('repl', false) || '/tmp/repl'); fs.mkdirSync(R, { recursive: true }); const tR = Date.now(); let nR = 0;
    console.log('REPL ready ' + R);
    while (Date.now() - tR < 2400000 && !fs.existsSync(path.join(R, 'stop'))) {
      const f = path.join(R, 'in-' + nR + '.js');
      if (fs.existsSync(f)) { await sleep(300); const out = await ev(fs.readFileSync(f, 'utf8')); fs.writeFileSync(path.join(R, 'out-' + nR + '.json'), JSON.stringify(out, null, 0)); try { await sleep(1500); await page.screenshot({ path: path.join(R, 'shot-' + nR + '.png') }); } catch (e) {} fs.writeFileSync(path.join(R, 'done-' + nR), '1'); nR++; }
      else await sleep(700);
    }
    await browser.close(); return;
  };
  /* --replwalk (2026-12-29, perf plan job 10): the same loop, from the walk, before any strike (the scripts strike themselves) */
  if (flag('replwalk', false)) { await replLoop(); return; }
  // the strike
  console.log('STRIKE', JSON.stringify(await ev(`(function(){ var g = ThreeRenderer.hq.dev.playerGroup().position; var x = g.x / 73, z = g.z / 73 + 3.5, y = g.y / 73; return window._hqEncounterFire({ target: { kind: 'npc', id: 'probe-1', race: '${RACE}', x: x, z: z, y: y }, x: x, z: z, y: y, gesture: 'attack' }); })()`)));
  let t1 = Date.now(), told = false;   // the strike's own answer (false = the game refused it: a panel, the pause menu, a party that is down); 20 s with no fight = a picture and the state once
  while (Date.now() - t1 < 180000) { if (!told && Date.now() - t1 > 20000) { told = true; console.log('NO FIGHT AFTER 20 s', JSON.stringify(await ev(`(function () { var H = ThreeRenderer.hq.dev, o = { gs: GAME.state.gameState, phase: GAME.state.phase, run: !!window._hqEncounterRun, focus: document.hasFocus(), vis: document.visibilityState, txt: document.body.innerText.slice(0, 500) }; try { var p = H.playerGroup().position; o.at = [p.x / 73, p.y / 73, p.z / 73]; } catch (e) { o.at = String(e.message); } return o; })()`))); await shot('no_fight'); } try { await page.mouse.move(Number(flag('w', 1280)) / 2 + (Date.now() % 7), Number(flag('h', 800)) / 2); } catch (e) {} const s2 = await stat(); if (s2 && s2.phase === 'battle') break; await sleep(1500); }
  lap('battle phase'); if (flag('early', false)) { await shot('3_fight_first'); console.log('EARLY', JSON.stringify(await ev(`({ dissolve: !!document.querySelector('.hq-dissolve'), late: (function () { try { return ThreeRenderer.shaderCache().late; } catch (e) { return String(e.message); } })() })`))); }   // --early: a picture the moment the fight's phase begins (is a held snapshot over it?)
  /* --openshot=<ms> (2026-12-05, THE CLEAR OPENING): a picture of the view the fight opens on, <ms> after the battle phase, with
     EW_PROBE_EVAL2=<file.js> run there (a wall-cover read); --turnshots=<n>: then each of P1's first n units' turn-start frame */
  if (flag('openshot', false)) {
    await sleep(Number(flag('openshot', 4000))); await fast.settle(page, 0, 4); await shot('3a_open');
    if (process.env.EW_PROBE_EVAL2) console.log('EVAL-OPEN', JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL2, 'utf8'))));
    for (let k = 0; k < Number(flag('turnshots', 0)); k++) {
      console.log('TURN', k, JSON.stringify(await ev(`(function(){ var us = GAME.state.units.filter(function (x) { return !x.dead && x.player === 1; }); var u = us[${k}]; if (!u) return null; window._ewTurnStartCamera(u); return u.id + '@' + u.x + ',' + u.y; })()`)));
      await sleep(2500); await fast.settle(page, 0, 4); await shot('3b_turn' + k);
      if (process.env.EW_PROBE_EVAL2) console.log('EVAL-TURN', k, JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL2, 'utf8'))));
    }
  }
  /* --repl=<dir> (2026-12-05): hold the fight open; each <dir>/in-N.js is run in the page (its result to out-N.json) and a
     picture shot-N.png taken, until <dir>/stop exists or 40 minutes pass */
  if (flag('repl', false)) { await replLoop(); return; }
  await sleep(Number(flag('fight', 12000)));
  if (fcdp) { try { const { profile } = await fcdp.send('Profiler.stop'); profPrint(profile, 'FIGHT PROFILE', true); await fcdp.detach(); } catch (e) { console.log('fight profile failed', String(e.message).slice(0, 200)); } }
  /* the fight's camera onto P1's unit (the encounter's seed pose can leave a slow probe's camera short of the board) */
  console.log('FOCUS', JSON.stringify(await ev(`(function(){ try { var u = GAME.state.units.filter(function (x) { return String(x.id).indexOf('1-') === 0; })[0]; _softResetCameraToUnit(u); return u.id + '@' + u.x + ',' + u.y; } catch (e) { return 'ERR ' + e.message; } })()`))); await sleep(Number(flag('focus', 5000)));
  console.log('FIGHT', JSON.stringify(await stat()));
  /* DIAG-FIGHT (2026-11-22, THE FIGHT WEARS THE WALK'S LIGHT): the battle scene's lights, exposure, fog and sky, to set beside DIAG-BEFORE */
  console.log('DIAG-FIGHT', JSON.stringify(await ev(`(function(){ var sc = ThreeRenderer.hq.dev.scene(); if (!sc) return null; var L = []; var r = ThreeRenderer.hq.dev.renderer();
    sc.traverse(function (o) { if (o.isLight && o.intensity > 0) { var v = o.visible; for (var q = o.parent; q; q = q.parent) if (!q.visible) v = false; L.push(o.type.replace('Light','') + ':' + (+o.intensity).toFixed(2) + ':' + o.color.getHexString() + (o.groundColor ? '/' + o.groundColor.getHexString() : '') + (v ? '' : ':HIDDEN') + (o.name ? ':' + o.name : '')); } });
    return { lights: L.length, lightList: L.slice(0, 30), exposure: r.toneMappingExposure, toneMapping: r.toneMapping, fog: sc.fog ? [sc.fog.density, sc.fog.color.getHexString()] : null, bg: sc.background && sc.background.getHexString ? sc.background.getHexString() : String(sc.background && sc.background.type), field: (typeof ThreePost !== 'undefined' && ThreePost.getFieldLight) ? ThreePost.getFieldLight() : null }; })()`)));
  if (process.env.EW_PROBE_EVAL) console.log('EVAL-FIGHT', JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL, 'utf8'))));   // EW_PROBE_EVAL=<file.js>: run in the page on the walk and in the fight (a like-for-like readout)
  await shot('3_fight');
  /* --steps=<file.json> (2026-12-05, THE WINDOWED BLOCKERS): after the fight's picture, a list of { eval: <js, may return a promise>, wait: <ms>, shot: <name> } in order (an A/B in one page) */
  if (flag('steps', false)) { const ST = JSON.parse(fs.readFileSync(String(flag('steps', '')), 'utf8')); for (const st of ST) { if (st.eval) console.log('STEP', st.name || '', JSON.stringify(await ev(st.eval))); if (st.wait) await sleep(st.wait); if (st.shot) await shot(st.shot); } }
  /* --gw (2026-12-05, THE GROUND WINDOW): turn the fight's camera round P1's lead (12 headings x the --gwtilts) and find where the
     room's GROUND hides its body (real rays against the terrain field only); at the worst pose, a picture with the window and one
     with window.EW_NO_GROUND_WINDOW (the old look: the hologram). --gwtilts=60,72,80 */
  if (flag('gw', false)) {
    const tilts = String(flag('gwtilts', '62,72,80')).split(',').map(Number);
    await ev(`(function(){ window.__gwP = { rc: new THREE.Raycaster(), meshes: null }; return 1; })()`);
    const meas = () => ev(`(function(){ var P = window.__gwP, sc = ThreeRenderer.hq.dev.scene(), fh = ThreeRenderer.hq.dev.fwHolder && ThreeRenderer.hq.dev.fwHolder(); if (fh) { sc = fh; while (sc.parent) sc = sc.parent; } var cam = ThreeCamera.getCamera(); if (!sc || !cam) return null;
      if (!P.meshes) { P.meshes = []; sc.traverse(function (o) { if (!o.isMesh) return; var m = o.material; if (Array.isArray(m)) m = m[0]; if (m && m._ew_gw) P.meshes.push(o); }); }
      var u = GAME.state.units.filter(function (x) { return String(x.id).indexOf('1-') === 0 && !x.dead; })[0]; if (!u) return null;
      var a = [0, 0, 0]; if (!ThreeRenderer.getUnitWorldPos(u.id, a)) return null; var h = ThreeRenderer.getUnitVisualHeight(u.id) || 100;
      var e = new THREE.Vector3(); cam.getWorldPosition(e); var hit = 0, n = 0;
      [0.1, 0.3, 0.5, 0.7, 0.9].forEach(function (f) { var t = new THREE.Vector3(a[0], a[1] + h * f, a[2]); var d = t.clone().sub(e); var L = d.length(); d.normalize(); P.rc.set(e, d); P.rc.near = 1; P.rc.far = L - 20; n++; var hs = []; for (var mi = 0; mi < P.meshes.length; mi++) { var mo = P.meshes[mi]; if (!mo.visible) continue; THREE.Mesh.prototype.raycast.call(mo, P.rc, hs); if (hs.length) break; } if (hs.length) hit++; });
      return { hid: hit / n, terrainMeshes: P.meshes.length, tilt: camera.tilt, yaw: camera.yaw, gw: ThreeRenderer.groundWindow() };
    })()`);
    /* the camera is turned the way a hand turns it (real right-drags: 0.4 degrees a px across, 0.3 up and down), as playtest_handcam.js does */
    const VW = Number(flag('w', 1280)), VH = Number(flag('h', 800)), cx = Math.round(VW * 0.6), cy = Math.round(VH * 0.4);
    const drag = async (dx, dy, steps) => { await page.mouse.move(cx, cy); await page.mouse.down({ button: 'right' }); for (let i = 1; i <= steps; i++) { await page.mouse.move(cx + dx * i / steps, cy + dy * i / steps); await sleep(60); } await page.mouse.up({ button: 'right' }); };
    const tiltNow = async () => Number(await ev(`GAME.state.dioramaTiltDeg`));
    const pitchTo = async (t) => { for (let i = 0; i < 6; i++) { const need = t - await tiltNow(); if (Math.abs(need) < 1.5) break; await drag(0, Math.max(-300, Math.min(300, need / 0.3)), 8); await sleep(350); } };
    const pose = async (t, k) => { await pitchTo(t); for (let i = 0; i < k; i++) { await drag(75, 0, 6); await sleep(300); } };
    console.log('GW-CAM', JSON.stringify(await ev(`(function(){ var st = GAME.state; st.controllers = { 1: 'local', 2: 'local' }; st.autoPlayers = {}; return { cine: camera._cineShotId, menu: !!camera._menuShot, tps: !!camera._tpsHold, ho: ThreeCamera.handOrbitState ? ThreeCamera.handOrbitState() : null, yaw: camera.yaw, sY: camera._smoothYaw, dY: st.dioramaYawDeg, cineOn: st.cinematicActionCam }; })()`)));
    /* stand P1's lead on a board square at the foot of a rise (the room's real ground 2-3 squares off is 2.5-8 m higher) */
    if (!flag('gwstage', false)) console.log('GW-SPOT', JSON.stringify(await ev(`(function(){ var st = GAME.state, W = GAME.bw(), H = GAME.bh(), ts = CONFIG.tileSize, M = 73.14, best = null;
      var g = function (x, y) { return ThreeRenderer.roomGroundAt(x * ts + ts / 2, y * ts + ts / 2); };
      for (var x = 1; x < W - 1; x++) for (var y = 1; y < H - 1; y++) {
        var h0 = g(x, y); if (!isFinite(h0)) continue; var flat = [g(x + 1, y), g(x - 1, y), g(x, y + 1), g(x, y - 1)].filter(function (v) { return isFinite(v) && v < h0 + 0.6 * M; }).length; if (flat < 3) continue;
        try { if (typeof isWalkable === 'function' && !isWalkable(x, y)) continue; } catch (e) {}
        if (st.units.some(function (o) { return o.x === x && o.y === y; })) continue;
        for (var a = 0; a < 8; a++) { var dx = Math.round(Math.cos(a * Math.PI / 4)), dy = Math.round(Math.sin(a * Math.PI / 4));
          for (var r = 2; r <= 3; r++) { var hr = g(x + dx * r, y + dy * r); var rise = (hr - h0) / M; if (rise > 2.5 && rise < 8) { var sc = rise - 0.15 * Math.hypot(x - W / 2, y - H / 2); if (!best || sc > best.sc) best = { x: x, y: y, rise: +rise.toFixed(1), dir: a * 45, sc: sc }; } } }
      }
      if (!best) return 'no spot';
      var u = st.units.find(function (o) { return o.id === (st._blitzActiveUnitId || st.selectedUnitId); }) || st.units.find(function (o) { return o.player === 1 && !o.dead; });
      u.x = best.x; u.y = best.y; try { u.z = getHeightAt(best.x, best.y); } catch (e) { u.z = 0; } st._blitzActiveUnitId = u.id; st.selectedUnitId = u.id;
      try { ThreeRenderer.invalidateUnits && ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {} try { camera.snap({ _force: true, x: u.x, y: u.y }); } catch (e) {}
      return best; })()`)));
    await sleep(3000);
    await drag(150, 0, 6); await sleep(1500);
    console.log('GW-CAM2', JSON.stringify(await ev(`(function(){ var e = new THREE.Vector3(); ThreeCamera.getCamera().getWorldPosition(e); return { yaw: camera.yaw, sY: camera._smoothYaw, dY: GAME.state.dioramaYawDeg, eye: e.toArray().map(Math.round), cine: camera._cineShotId }; })()`)));
    /* --gwhide: keep the lens where it stands and put P1's lead on the board square whose body the room's ground hides most from it,
       legs first (real rays from the lens to five heights of a body standing there) */
    if (flag('gwhide', false)) {
      await pitchTo(Number(flag('gwhide', 80)) || 80); await sleep(1500);
      const hideAt = (move) => ev(`(function(){ var MOVE = ${move ? 1 : 0}; var P = window.__gwP, st = GAME.state, W = GAME.bw(), H = GAME.bh(), ts = CONFIG.tileSize, cam = ThreeCamera.getCamera(), e0 = new THREE.Vector3(); cam.getWorldPosition(e0);
        var fw = ThreeCamera.getFocalWorld(), F = new THREE.Vector3(fw.x, fw.y, fw.z), OFF = e0.clone().sub(F), FOFF = F.y - ThreeRenderer.roomGroundAt(F.x, F.z); if (!isFinite(FOFF)) FOFF = 0;
        var fh = ThreeRenderer.hq.dev.fwHolder(), sc = fh; while (sc.parent) sc = sc.parent; var ms = []; sc.traverse(function (o) { if (!o.isMesh || !o._ew_hqBatch && !o._ew_hqTerrain && !o._ew_hqOuter) return; for (var q = o; q; q = q.parent) if (!q.visible) return; var m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m._ew_gw) ms.push(o); });
        var u = st.units.find(function (o) { return o.id === (st._blitzActiveUnitId || st.selectedUnitId); }) || st.units.find(function (o) { return o.player === 1 && !o.dead; });
        var h = ThreeRenderer.getUnitVisualHeight(u.id) || 68, best = null, n = 0;
        for (var x = 0; x < W; x++) for (var y = 0; y < H; y++) {
          if (st.units.some(function (o) { return o !== u && o.x === x && o.y === y; })) continue;
          var gy = ThreeRenderer.roomGroundAt(x * ts + ts / 2, y * ts + ts / 2); if (!isFinite(gy)) continue;
          var hid = [], e = new THREE.Vector3(x * ts + ts / 2, gy + FOFF, y * ts + ts / 2).add(OFF);   // the plain orbit: the lens keeps its offset from the focal
          [0.1, 0.3, 0.5, 0.7, 0.95].forEach(function (f) { var t = new THREE.Vector3(x * ts + ts / 2, gy + h * f, y * ts + ts / 2), d = t.clone().sub(e), L = d.length(); d.normalize(); P.rc.set(e, d); P.rc.near = 1; P.rc.far = L - ts * 0.3; var hs = []; for (var i = 0; i < ms.length && !hs.length; i++) THREE.Mesh.prototype.raycast.call(ms[i], P.rc, hs); hid.push(hs.length ? 1 : 0); });
          n++;
          var sc2 = hid[0] + hid[1] + hid[2] - 2 * hid[4];   // legs hidden, head seen: the case he sent
          if (x < 2 || y < 2 || x > W - 3 || y > H - 3) continue;   // off the board's rim
          if (!best || sc2 > best.sc) best = { x: x, y: y, sc: sc2, hid: hid.join('') };
        }
        if (!best || best.sc <= 0) return { none: true, tested: n, meshes: ms.length }; if (!MOVE) return best;
        u.x = best.x; u.y = best.y; try { u.z = getHeightAt(best.x, best.y); } catch (er) { u.z = 0; } st._blitzActiveUnitId = u.id; st.selectedUnitId = u.id;
        try { ThreeRenderer.invalidateUnits && ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (er) {}
        try { camera.x = camera._tx = best.x; camera.y = camera._ty = best.y; camera._smoothInited = false; ThreeCamera.snapImmediate && ThreeCamera.snapImmediate(); camera._apply(); } catch (er) {}
        best.tested = n; return best; })()`);
      const zin = Number(flag('gwzoom', 0)); for (let i = 0; i < Math.abs(zin); i++) { await page.mouse.move(cx, cy); await page.mouse.wheel(0, zin > 0 ? -100 : 100); await sleep(120); } if (zin) { await sleep(1200); console.log('GW-ZOOM', JSON.stringify(await ev(`({ zoom: camera.zoom, tilt: camera.tilt })`))); }
      let hb = null; for (let k = 0; k < 12; k++) { if (k) { await drag(75, 0, 6); await sleep(900); } const r = await hideAt(false); console.log('GW-HIDE-YAW', k, JSON.stringify(r)); if (r && !r.none && (!hb || r.sc > hb.r.sc)) hb = { k, r }; }
      if (hb) { const more = (hb.k + 1) % 12; for (let k = 0; k < more; k++) { await drag(75, 0, 6); await sleep(500); } }   // the loop ends on heading 11
      await sleep(1200); console.log('GW-HIDE', JSON.stringify(await hideAt(true)));
      await sleep(2500);
      console.log('GW-BLOCK', JSON.stringify(await ev(`(function(){ var cam = ThreeCamera.getCamera(), e = new THREE.Vector3(); cam.getWorldPosition(e); var u = GAME.state.units.find(function (o) { return o.id === (GAME.state._blitzActiveUnitId || GAME.state.selectedUnitId); }); var a = [0, 0, 0]; ThreeRenderer.getUnitWorldPos(u.id, a); var h = ThreeRenderer.getUnitVisualHeight(u.id);
        var sc = ThreeRenderer.hq.dev.fwHolder(); while (sc.parent) sc = sc.parent; var rc = new THREE.Raycaster(), out = [];
        [0.15, 0.5, 0.85].forEach(function (f) { var t = new THREE.Vector3(a[0], a[1] + h * f, a[2]), d = t.clone().sub(e), L = d.length(); d.normalize(); rc.set(e, d); rc.near = 1; rc.far = L - 20; var hs = [];
          sc.traverse(function (o) { if (!o.isMesh || !o.geometry) return; for (var q = o; q; q = q.parent) if (!q.visible) return; try { THREE.Mesh.prototype.raycast.call(o, rc, hs); } catch (er) {} });
          hs.sort(function (p, q) { return p.distance - q.distance; });
          out.push({ f: f, L: Math.round(L), hits: hs.slice(0, 3).map(function (x) { var o = x.object, m = Array.isArray(o.material) ? o.material[(x.face && x.face.materialIndex) || 0] : o.material; return { d: Math.round(x.distance), n: o.name || o.type, fl: Object.keys(o).filter(function (k) { return /^_ew_/.test(k) && o[k]; }).slice(0, 8).join(','), mt: m && m.type, mid: m && m.id, gw: !!(m && m._ew_gw), tr: !!(m && m.transparent), op: m && m.opacity, node: m && m._ewNode && m._ewNode.k, y: Math.round(x.point.y) }; }) }); });
        var bodyVis = null; try { var g = null; ThreeRenderer.hq.dev.scene(); } catch (er) {} return { eye: e.toArray().map(Math.round), unit: a.map(Math.round), h: Math.round(h), rays: out }; })()`)));

      console.log('GW-SANITY', JSON.stringify(await ev(`(function(){ var P = window.__gwP, cam = ThreeCamera.getCamera(), e = new THREE.Vector3(), d = new THREE.Vector3(); cam.getWorldPosition(e); cam.getWorldDirection(d); var fh = ThreeRenderer.hq.dev.fwHolder(), sc = fh; while (sc.parent) sc = sc.parent; var ms = []; sc.traverse(function (o) { if (!o.isMesh) return; var m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m._ew_gw && o.visible) ms.push(o); }); P.rc.set(e, d); P.rc.near = 1; P.rc.far = 1e7; var hs = []; ms.forEach(function (o) { THREE.Mesh.prototype.raycast.call(o, P.rc, hs); }); hs.sort(function (a, b) { return a.distance - b.distance; }); return { meshes: ms.length, hits: hs.length, first: hs[0] ? [Math.round(hs[0].distance), hs[0].point.toArray().map(Math.round)] : null, eye: e.toArray().map(Math.round) }; })()`)));
      console.log('GW-WHAT', JSON.stringify(await ev(`(function(){ var cam = ThreeCamera.getCamera(), e = new THREE.Vector3(), rc = new THREE.Raycaster(); cam.getWorldPosition(e); var out = [];
        [[0, 0], [0, -0.4], [0.3, -0.6]].forEach(function (q) { rc.setFromCamera(new THREE.Vector2(q[0], q[1]), cam); rc.near = 1; rc.far = 1e7; var root = cam; var sc = ThreeRenderer.hq.dev.fwHolder(); while (sc.parent) sc = sc.parent; var hs = [];
          sc.traverse(function (o) { if (!o.isMesh || !o.geometry) return; for (var a = o; a; a = a.parent) if (!a.visible) return; try { THREE.Mesh.prototype.raycast.call(o, rc, hs); } catch (er) {} });
          hs.sort(function (a, b) { return a.distance - b.distance; });
          out.push(hs.slice(0, 3).map(function (x) { var o = x.object, m = Array.isArray(o.material) ? o.material[(x.face && x.face.materialIndex) || 0] : o.material; return { d: Math.round(x.distance), n: o.name || o.type, fl: Object.keys(o).filter(function (k) { return /^_ew_/.test(k) && o[k]; }).slice(0, 10).join(','), mt: m && m.type, mid: m && m.id, gw: !!(m && m._ew_gw), node: m && m._ewNode && m._ewNode.k, par: o.parent && (o.parent.name || o.parent.type), pfl: o.parent && Object.keys(o.parent).filter(function (k) { return /^_ew_/.test(k) && o.parent[k]; }).slice(0, 6).join(',') }; }));
        }); return out; })()`)));
      /* the shader alone: a probe body set just under the ground at the screen's centre must open a window there */
      if (flag('gwforce', false)) { console.log('GW-FORCE', JSON.stringify(await ev(`(function(){ var cam = ThreeCamera.getCamera(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0.25, 0.1), cam); var sc = ThreeRenderer.hq.dev.fwHolder(); while (sc.parent) sc = sc.parent; var hs = [];
        sc.traverse(function (o) { if (!o.isMesh || !o._ew_hqBatch) return; var m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !m._ew_gw) return; THREE.Mesh.prototype.raycast.call(o, rc, hs); }); hs.sort(function (a, b) { return a.distance - b.distance; }); if (!hs.length) return 'no ground';
        var p = hs[0].point; window.EW_GW_EXTRA = [[p.x, p.z, p.y - 260, p.y - 20]]; return window.EW_GW_EXTRA; })()`))); }
      await sleep(4000); await fast.settle(page, 0, 6);
      await shot('gw_1_window_on'); console.log('GW-ON', JSON.stringify(await meas()));
      await ev(`(window.EW_NO_GROUND_WINDOW = true, 1)`); await sleep(1500); await fast.settle(page, 0, 6);
      await shot('gw_2_window_off'); console.log('GW-OFF', JSON.stringify(await ev(`ThreeRenderer.groundWindow()`)));
      await ev(`(window.EW_NO_GROUND_WINDOW = false, 1)`);
    }
    /* --gwstage: a LOW LENS behind a rise (the hand camera rides over the ground, so it rarely sits low enough by itself): P1's lead
       is stood at the foot of a rise, the lens is set just over the crest looking at its chest, and the frame is drawn by hand with
       the loop held, once with the window and once without (the same lens, the same frame) */
    if (flag('gwstage', false)) {
      const st = await ev(`(function(){ var st = GAME.state, ts = CONFIG.tileSize, best = null;
        var sc0 = ThreeRenderer.hq.dev.fwHolder(); while (sc0.parent) sc0 = sc0.parent; var ms = []; sc0.traverse(function (o) { if (!o.isMesh) return; for (var q = o; q; q = q.parent) if (!q.visible) return; var m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m._ew_gw && ((m._ewNode && m._ewNode.k === 'terrain') || o._ew_fieldStrata)) ms.push(o); });   // the ground only (the merged scenery wears the window too)
        var rc = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0);
        var G = window.__gwGround = function (wx, wz) { rc.set(new THREE.Vector3(wx, 1e6, wz), dn); rc.near = 0; rc.far = 2e6; var hs = []; for (var i = 0; i < ms.length; i++) THREE.Mesh.prototype.raycast.call(ms[i], rc, hs); var t = -Infinity; hs.forEach(function (h) { if (h.point.y > t) t = h.point.y; }); return t; };   // the DRAWN ground (its top)
        var under = {}; st.units.forEach(function (u) { if (u.dead) return;
        var a = [0, 0, 0]; if (!ThreeRenderer.getUnitWorldPos(u.id, a)) return; var h = ThreeRenderer.getUnitVisualHeight(u.id) || 64, feet = a[1]; under[u.id] = Math.round(G(a[0], a[2]));
        /* a heading where the drawn ground 1-6 squares off rises over the knees but under the head, and a lens 2 squares past that crest at chest height stands clear of its own ground */
        for (var k = 0; k < 48; k++) { var an = k * Math.PI / 24, cx = Math.cos(an), cz = Math.sin(an);
          var top = -Infinity, at = 0; for (var r = 0.6; r <= 6; r += 0.2) { var gy = G(a[0] + cx * r * ts, a[2] + cz * r * ts); if (gy > top) { top = gy; at = r; } }
          if (!(top > feet + h * 0.35 && top < feet + h * 0.85)) continue;
          var lr = at + 2.2, lx = a[0] + cx * lr * ts, lz = a[2] + cz * lr * ts, ly = top + h * 0.25, lg = G(lx, lz);
          if (!(lg < ly - 8)) continue;
          var sc = -Math.abs((top - feet) / h - 0.6) - 0.02 * at; if (!best || sc > best.sc) best = { uid: u.id, k: k, at: +at.toFixed(1), crest: Math.round(top), feet: Math.round(feet), eye: [lx, ly, lz], sc: sc }; }
        });
        window.__gwStage = best; return best || { none: true, under: under }; })()`);
      console.log('GW-STAGE', JSON.stringify(st));
      if (st && !st.none) {
        await sleep(3000); await fast.settle(page, 0, 6);
        const draw = (on) => ev(`(function(){ var b = window.__gwStage, ts = CONFIG.tileSize, cam = ThreeCamera.getCamera(), st = GAME.state, u = st.units.find(function (o) { return o.id === b.uid; });
          var a = [0, 0, 0]; ThreeRenderer.getUnitWorldPos(u.id, a); var h = ThreeRenderer.getUnitVisualHeight(u.id), ex = b.eye[0], ey = b.eye[1], ez = b.eye[2], cy = b.crest, G = window.__gwGround;
          cam.position.set(ex, ey, ez); cam.lookAt(a[0], a[1] + h * 0.5, a[2]); cam.updateMatrixWorld(true);
          window.EW_NO_GROUND_WINDOW = ${on ? 'false' : 'true'}; var gw = ThreeRenderer.gwTickNow(cam);
          var sc = ThreeRenderer.hq.dev.fwHolder(); while (sc.parent) sc = sc.parent; var R = ThreeRenderer.hq.dev.renderer(); R.render(sc, cam);
          return { eye: [ex, ey, ez].map(Math.round), crest: Math.round(cy), under: Math.round(G(a[0], a[2])), feet: Math.round(a[1]), top: Math.round(a[1] + h), gw: gw }; })()`);
        await ev(`new Promise(function (r) { window.__ewHold = true; window.__ewRawRaf(function () { window.__ewRawRaf(function () { r(1); }); }); })`);
        console.log('GW-STAGE-ON', JSON.stringify(await draw(true))); await sleep(400); await page.screenshot({ path: path.join(OUT, 'gw_3_stage_on.png') });
        await ev(`new Promise(function (r) { window.__ewHold = true; window.__ewRawRaf(function () { window.__ewRawRaf(function () { r(1); }); }); })`);
        console.log('GW-STAGE-OFF', JSON.stringify(await draw(false))); await sleep(400); await page.screenshot({ path: path.join(OUT, 'gw_4_stage_off.png') });
        await ev(`(window.EW_NO_GROUND_WINDOW = false, window.__ewRelease && window.__ewRelease(), 1)`);
      }
    }
    if (!flag('gwhide', false) && !flag('gwstage', false)) {
    let best = null; const rows = [];
    for (const t of tilts) { await pitchTo(t); for (let k = 0; k < 12; k++) {
      if (k) await drag(75, 0, 6); await sleep(1000); const m = await meas(); rows.push([t, k, m && m.hid, m && Math.round(m.yaw)]);
      if (m && (!best || m.hid > best.hid)) best = Object.assign({ t, k }, m);
    } }
    console.log('GW-SWEEP', JSON.stringify(rows)); console.log('GW-BEST', JSON.stringify(best));
    if (best) {
      await pitchTo(best.t); for (let i = 0; i < 24; i++) { const m = await meas(); if (m && Math.abs((((m.yaw - best.yaw) % 360) + 540) % 360 - 180) < 16) break; await drag(75, 0, 6); await sleep(500); } await sleep(2500); await fast.settle(page, 0, 6);
      await shot('gw_1_window_on'); console.log('GW-ON', JSON.stringify(await meas()));
      await ev(`(window.EW_NO_GROUND_WINDOW = true, 1)`); await sleep(1500); await fast.settle(page, 0, 6);
      await shot('gw_2_window_off'); console.log('GW-OFF', JSON.stringify(await ev(`ThreeRenderer.groundWindow()`)));
      await ev(`(window.EW_NO_GROUND_WINDOW = false, 1)`);
    }
    }
  }
  if (process.env.EW_PROBE_EVAL2) { console.log('EVAL-FIGHT2', JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL2, 'utf8')))); await shot('3b_fight_after_eval2'); }   // EW_PROBE_EVAL2=<file.js>: a second readout after the first picture (it may act: arm Move, then read)
  if (flag('stop', false)) { console.log('HQLOGS', JSON.stringify(logs.filter(l => /\[HQ\]|HQ→battle/i.test(l)).slice(-30))); console.log('ERRORS', JSON.stringify(errs.slice(0, 12))); await browser.close(); return; }   // --stop: end after the fight's picture (no win, no way back)
  /* --flip: the round turns (day <-> night) in the fight, a picture once the light has eased (THE FIGHT IN THE WALKED ROOM, 2026-11-22) */
  if (flag('flip', false)) { console.log('FLIP', JSON.stringify(await ev(`(function(){ var a = getCurrentCyclePhase(); GAME.state.round = (GAME.state.round | 0) + 1; return a + ' -> ' + getCurrentCyclePhase(); })()`))); await sleep(Number(flag('flip', 1)) > 1 ? Number(flag('flip', 1)) : 9000); await fast.settle(page, 0, 6); await shot('3_fight_flipped'); try { console.log('FW-FLIP', JSON.stringify(await ev(`ThreeRenderer.hq.dev.fw()`)).slice(0, 900)); } catch (e) {} }
  /* --movelead=dx,dy (2026-11-23, THE END SPOT): P1's lead steps dx, dy squares on the board before the win, so the way back can be
     checked against where the fight ENDED, not where it started (CAM-AFTER's player vs END's lead row) */
  if (flag('movelead', false)) { const q = String(flag('movelead', '0,0')).split(',').map(Number); console.log('MOVELEAD', JSON.stringify(await ev(`(function(){ var st = GAME.state; var u = st.units.filter(function (x) { return String(x.id).indexOf('1-') === 0 && !x.dead; })[0]; if (!u) return 'no unit'; var from = [u.x, u.y]; u.x += ${q[0] | 0}; u.y += ${q[1] | 0}; try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.syncUnits) ThreeRenderer.syncUnits(); } catch (e) {} return { id: u.id, from: from, to: [u.x, u.y] }; })()`))); await sleep(1500); await shot('3b_fight_moved'); }
  /* --leadonto=wall|hazard: P1's lead is put on the nearest wall / rock ('#') or hazard ('!') square of the fight's raster before the win
     (THE END SPOT's safety: the way back must stand on the nearest square the walk can stand on, never in the wall) */
  if (flag('leadonto', false)) { const want = String(flag('leadonto', 'wall')) === 'hazard' ? '!' : '#'; console.log('LEADONTO', JSON.stringify(await ev(`(function(){ var st = GAME.state, er = window._hqEncounterRun, fe = er && er.fieldId && PREBUILT_MAPS[er.fieldId], F = fe && fe.field; if (!F) return 'no field'; var u = st.units.filter(function (x) { return String(x.id).indexOf('1-') === 0 && !x.dead; })[0]; var best = null; F.cells.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row.charAt(x) === '${want}') { var d = (x - u.x) * (x - u.x) + (y - u.y) * (y - u.y); if (!best || d < best.d) best = { x: x, y: y, d: d }; } }); if (!best) return 'none'; var from = [u.x, u.y]; u.x = best.x; u.y = best.y; return { from: from, to: [u.x, u.y], ch: '${want}' }; })()`))); }
  // win
  console.log('WIN', JSON.stringify(await ev(`(function(){ var st = GAME.state; var u = st.units.filter(function (x) { return String(x.id).indexOf('2-') === 0; }); u.forEach(function (x) { x.hp = 0; x.alive = false; x.dead = true; }); try { checkWin(); } catch (e) { return 'ERR ' + e.message; } return u.length; })()`)));
  t1 = Date.now(); let btn = false;
  while (Date.now() - t1 < 120000) { btn = await ev(`!!(document.getElementById('encReturnBtn') && document.getElementById('encReturnBtn').offsetParent)`); if (btn === true) break; await sleep(1500); }
  lap('return button ' + btn);
  await shot('4_debrief');
  console.log('END', JSON.stringify(await ev(`(function(){ var r = window._hqEncounterResult; var er = window._hqEncounterRun; return r ? { won: r.won, room: r.room, walker: r.walker, end: r.end } : null; })()`)));
  const tBack = Date.now();
  /* --profile: a CPU profile of the first seconds back in the room (what the resumed walk's ticks cost) */
  let cdp = null; if (flag('profile', false)) { try { cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); await cdp.send('Profiler.start'); } catch (e) { cdp = null; } }
  await ev(`document.getElementById('encReturnBtn').click(), 1`);
  t1 = Date.now(); let back = null;
  while (Date.now() - t1 < 240000) { back = await stat(); if (back && back.hqScene && back.gate && back.gate.ready && back.phase !== 'battle') break; await sleep(1000); }
  console.log('BACK after ' + ((Date.now() - tBack) / 1000).toFixed(1) + ' s', JSON.stringify(back));
  await fast.settle(page, 0, 6);
  await shot('5_back');
  await sleep(8000);
  console.log('BACK2', JSON.stringify(await stat()), JSON.stringify(await ev(`(function(){ var sc = ThreeRenderer.hq.dev.hqScene(), n = 0, b = 0, cells = 0, sk = 0; sc.traverse(function (o) { if (o.isMesh) n++; if (o.isSkinnedMesh) sk++; if (o._ew_hqBatch) b++; if (o._ew_sCell) cells++; }); return { meshes: n, batchMeshes: b, squares: cells, skinned: sk, chars: (function () { try { return ThreeRenderer.hq.dev.chars().length; } catch (e) { return -1; } })() }; })()`)));
  console.log('CAM-AFTER', JSON.stringify(await camd()));
  console.log('DIAG-AFTER', JSON.stringify(await diag()));
  if (cdp) { try {
    await sleep(Number(flag('profile', 1)) > 1 ? Number(flag('profile', 1)) : 15000);
    const { profile } = await cdp.send('Profiler.stop'); const byId = new Map(), parent = new Map(); profile.nodes.forEach(n => { byId.set(n.id, n); (n.children || []).forEach(c => parent.set(c, n.id)); });
    const nameOf = n => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + n.callFrame.lineNumber;
    const self = new Map(), inc = new Map(), dt = profile.timeDeltas || []; let tot = 0;
    profile.samples.forEach((id, i) => { const d = dt[i] || 0; tot += d; const n0 = byId.get(id); self.set(nameOf(n0), (self.get(nameOf(n0)) || 0) + d); const seen = new Set(); for (let q = id; q != null; q = parent.get(q)) { const n = byId.get(q); if (!n.callFrame.url) continue; const k = nameOf(n); if (seen.has(k)) continue; seen.add(k); inc.set(k, (inc.get(k) || 0) + d); } });
    const fmt = (m, n) => [...m.entries()].filter(([k]) => !/three\.(core|webgpu|module|min)\.js| :-1$/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => (v / 1000).toFixed(0) + ' ms  ' + k);
    console.log('PROFILE total ' + (tot / 1000).toFixed(0) + ' ms\nSELF\n' + fmt(self, 25).join('\n') + '\nINCLUSIVE\n' + fmt(inc, 45).join('\n'));
  } catch (e) { console.log('profile failed', String(e.message).slice(0, 200)); } }
  await shot('6_back_later');
  /* --again: a second fight from where the walker came back, then back again (the walked room is used twice) */
  if (flag('again', false)) {
  console.log('STRIKE2', JSON.stringify(await ev(`(function(){ var g = ThreeRenderer.hq.dev.playerGroup().position; var x = g.x / 73, z = g.z / 73 + 3.5, y = g.y / 73; window._hqEncounterFire({ target: { kind: 'npc', id: 'probe-1', race: '${RACE}', x: x, z: z, y: y }, x: x, z: z, y: y, gesture: 'attack' }); return 1; })()`)));
    const tA = Date.now(); while (Date.now() - tA < 240000) { const st2 = await stat(); if (st2 && st2.phase === 'battle') break; await sleep(500); }
    await sleep(Number(flag('fight', 12000))); await fast.settle(page, 0, 6); await shot('8_fight2');
    console.log('FIGHT2', JSON.stringify(await stat())); try { console.log('FW-FIGHT2', JSON.stringify(await ev(`ThreeRenderer.hq.dev.fw()`)).slice(0, 1200)); } catch (e) {}
    await ev(`(function(){ GAME.state.units.forEach(function (u) { if (String(u.id).indexOf('2-') === 0) { u.hp = 0; u.alive = false; u.dead = true; } }); checkWin(); return 1; })()`); await sleep(6000);
    { const tC = Date.now(); while (Date.now() - tC < 120000) { if (await ev(`!!(document.getElementById('encReturnBtn') && document.getElementById('encReturnBtn').offsetParent)`) === true) break; await sleep(300); } await ev(`document.getElementById('encReturnBtn').click(), 1`); }
    const tB = Date.now(); while (Date.now() - tB < 240000) { const b2 = await stat(); if (b2 && b2.hqScene && b2.gate && b2.gate.ready && b2.phase !== 'battle') break; await sleep(1000); }
    await sleep(6000); await fast.settle(page, 0, 6); await shot('9_back2'); console.log('BACK-2ND', JSON.stringify(await stat()));
  }
  await ev(`ThreeRenderer.hq.dev.teleport({ x: 113.75, z: 22.75, face: 270, fp: false, dist: 4, pitch: -0.2 }), 1`); await fast.settle(page, 0, 6); await shot('7_back_teleported');
  console.log('HQLOGS', JSON.stringify(logs.filter(l => /\[HQ\]|HQ→battle|parked|resumed/i.test(l)).slice(-40)));
  console.log('ERRORS', JSON.stringify(errs.slice(0, 12)));
  await browser.close();
};
run().catch(e => { console.error('PROBE FAIL', e); process.exit(1); });
