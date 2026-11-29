// playtest_planetfight.js — THE PLANET FIGHT PROBE (2026-11-29, from playtest_handover.js): steps off the ship onto a round world, looks
// at the ground from a few views, starts a fight there and takes a picture at each step. Built on probe-fast.js.
//   npm start   (server on :3000)
//   node playtest_planetfight.js [room] --at=<x,z> [--tgt=<dx,dz>] [--race=grey] [--gpu=webgl|webgl2] [--walksteps=<file.json>] [--walkonly]
//        [--steps=<file.json>] [--flags=EW_NO_UFO_HUNT]        (a steps file = [{ name, eval, ms }], a picture after each)
//   EW_SHOTS=<dir> = where the pictures go; EW_PROBE_EVAL=<file.js> = a readout printed as EVAL-WALK / EVAL-FIGHT.
// Notes: docs/notes/areas-complexes.md "OUTER SPACE, A FIGHT STAYS ON ITS OWN SIDE OF THE SEAM".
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
const room = args[0] || 'site_prebuilt_moon_plots'; const views = JSON.parse(args[1] || '[]'); const noGltf = !!flag('nogltf', false); const WAIT = Number(flag('wait', 22000));
const RACE = String(flag('race', 'dinosaur'));
const EXE = fast.EXE;
const run = async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const browser = await fast.launch(chromium, { headless: true, executablePath: EXE, proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'] });   // probe-fast.js: llvmpipe when it is there, the held screenshot
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: Number(flag('w', 1280)), height: Number(flag('h', 800)) } });
  const cnt = { mirror: 0, local: 0, urban: 0, cdn: 0, cache: 0, fail: 0 };
  const CACHE = process.env.EW_CDN_CACHE || path.join(REPO, 'shots/.cdn-cache'); fs.mkdirSync(CACHE, { recursive: true });
  await context.route('**/*', async (route) => {
    const url = route.request().url(); let u; try { u = new URL(url); } catch (e) { return route.continue(); }
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return route.continue();
    const base = path.basename(u.pathname), ext = path.extname(base).toLowerCase();
    if (process.env.EW_ROUTE_LOG && new RegExp(process.env.EW_ROUTE_LOG).test(url)) console.log('ROUTE', Date.now() % 10000000, url.slice(0, 200));
    for (const [re, target] of NPM_MIRROR) { const m = re.exec(u.pathname); if (m) { const abs = path.join(REPO, 'node_modules', target.replace(/\$(\d)/g, (_, i) => m[Number(i)])); if (fs.existsSync(abs)) { cnt.mirror++; return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(abs) }); } } }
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
  });
  const page = await context.newPage(); const errs = [], logs = [];
  page.on('crash', () => { console.log('PAGE CRASHED — last logs:', JSON.stringify(logs.slice(-6))); });
  if (flag('flags', '')) await page.addInitScript((fl) => { fl.split(',').forEach(k => { if (k) window[k] = true; }); }, String(flag('flags', '')));
  page.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 240)));
  page.on('console', m => { const t = m.text(); if (process.env.EW_LIVE_LOG && /\[HQ\]/.test(t)) console.log('LIVE', t.slice(0, 200)); if (/\[HQ\]|failed|error|diner|warn|THREE|shader|GLSL|TSL/i.test(t) && !/tabletop .* has nothing under it/.test(t)) logs.push(t.slice(0, Number(flag('loglen', 240)))); });
  await page.goto('http://localhost:3000/?hq&nomenu3d' + (flag('gpu', false) ? '&ew_gpu=' + (flag('gpu', false) === true ? 'webgpu' : flag('gpu', false)) : '&ew_gpu=webgl'),   // --gpu (with EW_PROBE_GL=webgpu): the node renderer, counts only (the picture is black in the cloud)
     { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < 120000) { try { const st = await page.evaluate(() => [document.readyState, typeof window._hqEnter, typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq]); if (st[1] === 'function' && st[2]) { ok = true; break; } } catch (e) {} await sleep(800); }
  if (!ok) { console.log('page never ready', errs.slice(0, 5)); await browser.close(); process.exit(1); }
  await page.evaluate((noGltf) => { window.EW_HQ_NO_POST = !!window.EW_CITY_POST ? false : true; window.EW_HQ_DEBUG = true; window.EW_DISABLE_CAST = true; window.EW_HQ_VARIANT = 'none'; if (noGltf) { THREE.GLTFLoader = undefined; } }, noGltf);
  if (flag('post', false)) await page.evaluate(() => { window.EW_HQ_NO_POST = false; });
  if (flag('pre', false)) await page.evaluate((js) => { try { eval(js); } catch (e) { console.log('[HQ] PROBE pre failed ' + e.message); } }, String(flag('pre', '')));   // --pre=<js>: run in the page before the room is entered (2026-11-15: switch a part of a room off to find what breaks)
  await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
  /* THE WAIT (2026-11-16): no fixed sleep. The probe goes on the moment the room's load gate is ready and the network is
     quiet; --wait is now the LONGEST it waits (default 240 s), --sleep=<ms> adds a fixed pause after it (the old way). */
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

  /* THE PLANET FIGHT PROBE: off the ship onto a round world at --at=x,z (flat net metres), a strike --tgt=dx,dz off, then pictures of the fight
     from --views (yaw steps of the battle camera) and the EW_PROBE_EVAL file's readout */
  const q = String(flag('at', '750,147')).split(',').map(Number), tg = String(flag('tgt', '0,3.5')).split(',').map(Number);
  { const tA = Date.now(); while (Date.now() - tA < 30000) { if (await ev(`!!ThreeRenderer.hq.dev.ship({})`) === true) break; await sleep(700); } }   // the Bridge's stick has you aboard a moment after the room is ready
  console.log('ABOARD', JSON.stringify(await ev(`(function(){ var H = ThreeRenderer.hq, s = H.dev.ship({}); if (!s) return 'on foot';
    var R = H.dev.round().round, p = null, x = ${q[0]}, z = ${q[1]}; for (var i = 0; i < R.length; i++) { var r = R[i]; if (x >= r.x0 && x < r.x0 + 3 * r.L && z >= r.z0 && z < r.z0 + 2 * r.L) p = r; } if (!p) return 'no world at the spot';
    var F = [[[-1,0,0],[0,0,1],[0,-1,0]],[[0,0,1],[1,0,0],[0,-1,0]],[[1,0,0],[0,0,-1],[0,-1,0]],[[0,0,-1],[-1,0,0],[0,-1,0]],[[0,-1,0],[1,0,0],[0,0,-1]],[[0,1,0],[1,0,0],[0,0,1]]];
    var c = Math.floor((x - p.x0) / p.L), rr = Math.floor((z - p.z0) / p.L), f = F[rr * 3 + c], a = (x - p.x0 - c * p.L) / p.L * 2 - 1, b = (z - p.z0 - rr * p.L) / p.L * 2 - 1, ta = Math.tan(a * Math.PI / 4), tb = Math.tan(b * Math.PI / 4);
    var d = [f[0][0] + f[1][0] * ta + f[2][0] * tb, f[0][1] + f[1][1] * ta + f[2][1] * tb, f[0][2] + f[1][2] * ta + f[2][2] * tb], l = Math.hypot(d[0], d[1], d[2]), h = p.R + (p.top || 0) + 6;
    H.dev.ship({ x: p.c[0] + d[0] / l * h, y: p.c[1] + d[1] / l * h, z: p.c[2] + d[2] / l * h, v: 0 }); var r2 = H.disembark(); return { face: rr * 3 + c, off: r2 }; })()`)));
  await sleep(2500);
  await ev(`ThreeRenderer.hq.dev.teleport({ x: ${q[0]}, z: ${q[1]}, ground: true, face: 180, fp: false, dist: 9, pitch: -0.35 }), 1`);
  await sleep(1500); await fast.settle(page, 0, 6);
  console.log('WALK', JSON.stringify(await stat()), JSON.stringify(await ev(`(function(){ var r = ThreeRenderer.hq.dev.round(); return { face: r.face, anchor: !!r.anchor, ship: ThreeRenderer.hq.dev.ship({}) }; })()`)));
  await shot('1_walk');
  const stepsOf = async (list, tag) => { for (const s of list) { if (s.eval) console.log('STEP ' + s.name, JSON.stringify(await ev(s.eval))); await sleep(s.ms || 3000); await fast.settle(page, 0, 6); await shot(tag + s.name); } };
  await stepsOf(JSON.parse(flag('walksteps', false) ? fs.readFileSync(String(flag('walksteps', '')), 'utf8') : '[]'), '1_');   // --walksteps=<file.json>: { name, eval, ms } on the walk, a picture after each
  if (flag('walkonly', false)) { console.log('ERRORS', JSON.stringify(errs.slice(0, 12))); await browser.close(); return; }
  console.log('STRIKE', JSON.stringify(await ev(`(function(){ var g = ThreeRenderer.hq.dev.playerGroup().position; var x = ${q[0]}, z = ${q[1]}, y = g.y / 73; return window._hqEncounterFire({ target: { kind: 'npc', id: 'probe-1', race: '${RACE}', x: x + ${tg[0]}, z: z + ${tg[1]}, y: y }, x: x, z: z, y: y, gesture: 'attack' }); })()`)));
  let t1 = Date.now();
  while (Date.now() - t1 < 240000) { const s2 = await stat(); if (s2 && s2.phase === 'battle') break; await sleep(1500); }
  lap('battle phase');
  /* --cpuprofile: where the fight's time goes (self + inclusive time by function, over the wait and the readout below) */
  let cdp = null; if (flag('cpuprofile', false)) { try { cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); await cdp.send('Profiler.start'); } catch (e) { console.log('cpuprofile failed', e.message); cdp = null; } }
  const profDump = async (tag) => { if (!cdp) return; try { const { profile } = await cdp.send('Profiler.stop'); const by = {}, kids = {}, self = {}; let tot = 0;
      for (const n of profile.nodes) { kids[n.id] = n.children || []; self[n.id] = n.hitCount || 0; tot += n.hitCount || 0; by[n.id] = n; }
      const inc = {}; const walk = (id) => { let t = self[id]; for (const c of kids[id]) t += walk(c); inc[id] = t; return t; }; walk(profile.nodes[0].id);
      const name = (n) => (n.callFrame.functionName || '(anon)') + ' ' + path.basename(n.callFrame.url || '') + ':' + (n.callFrame.lineNumber + 1);
      const aggS = {}, aggI = {}; for (const n of profile.nodes) { const k = name(n); aggS[k] = (aggS[k] || 0) + self[n.id]; }
      const seenI = (id, stack) => { const k = name(by[id]); const fresh = !stack.has(k); if (fresh) { aggI[k] = (aggI[k] || 0) + inc[id]; stack.add(k); } for (const c of kids[id]) seenI(c, stack); if (fresh) stack.delete(k); }; seenI(profile.nodes[0].id, new Set());
      const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => (v / tot * 100).toFixed(1) + '% ' + k);
      console.log('PROFILE-' + tag + ' SELF\n  ' + top(aggS, 28).join('\n  ')); console.log('PROFILE-' + tag + ' INCLUSIVE\n  ' + top(aggI, 45).join('\n  '));
      const rules = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => /(battle|ai|map|state|hud|ui|data|online)\.js/.test(k))); console.log('PROFILE-' + tag + ' RULES SELF\n  ' + top(rules(aggS), 30).join('\n  ')); console.log('PROFILE-' + tag + ' RULES INCLUSIVE\n  ' + top(rules(aggI), 40).join('\n  '));
      await cdp.send('Profiler.start'); } catch (e) { console.log('cpuprofile dump failed', e.message); } };
  await sleep(Number(flag('fight', 14000)));
  console.log('FOCUS', JSON.stringify(await ev(`(function(){ try { var u = GAME.state.units.filter(function (x) { return String(x.id).indexOf('1-') === 0; })[0]; _softResetCameraToUnit(u); return u.id + '@' + u.x + ',' + u.y; } catch (e) { return 'ERR ' + e.message; } })()`))); await sleep(Number(flag('focus', 5000)));
  console.log('FIGHT', JSON.stringify(await stat()));
  const readout = async (tag) => { if (process.env.EW_PROBE_EVAL) console.log('EVAL-' + tag, JSON.stringify(await ev(fs.readFileSync(process.env.EW_PROBE_EVAL, 'utf8')))); };
  await readout('FIGHT'); await profDump('FIGHT'); await fast.settle(page, 0, 6); await shot('2_fight');
  /* steps: a JSON list of { name, eval, ms } run in the fight, a picture after each */
  const steps = JSON.parse(flag('steps', false) ? fs.readFileSync(String(flag('steps', '')), 'utf8') : '[]');   // --steps=<file.json>
  for (const s of steps) { if (s.eval) console.log('STEP ' + s.name, JSON.stringify(await ev(s.eval))); await sleep(s.ms || 3000); await fast.settle(page, 0, 6); await readout(s.name); if (s.profile) await profDump(s.name); await shot('3_' + s.name); }
  console.log('HQLOGS', JSON.stringify(logs.filter(l => !/surveyed/.test(l)).slice(-60)));
  console.log('ERRORS', JSON.stringify(errs.slice(0, 12)));
  await browser.close();
};
run().catch(e => { console.error('PROBE FAIL', e); process.exit(1); });
