// playtest_orientation.js — THE ORIENTATION PROBE (2026-12-29, perf plan job 09): a fresh profile in the real game, held open so
// each step of the first quest can be driven and read. Built on playtest_city.js' routing + probe-fast.js.
//   npm start   (server on :3000)
//   node playtest_orientation.js <dir> [--flags=EW_NO_INTRO,...]
//   then write <dir>/in-1.js, in-2.js ...: each is run in the page (its result -> out-N.json, a picture -> shot-N.png; a first line
//   `//NOSHOT` skips the picture). <dir>/stop ends it. The page gets window.OP: follow(ms) = walk by THE GOLD DIAMOND ONLY (the walk's
//   own keys + camera heading, nothing teleported) and note every second where it points; tap(key); state().
// Notes: docs/notes/story-party-progression.md "ORIENTATION, PLAYED THROUGH".
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
const fast = require('./probe-fast.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DIR = process.argv[2] || '/tmp/op'; fs.mkdirSync(DIR, { recursive: true });
const FLAGS = ((process.argv.find(a => a.startsWith('--flags=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const CT = { '.js': 'application/javascript', '.css': 'text/css' };
const T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', ...a);
const OP = () => {
  const H = () => ThreeRenderer.hq, key = (code, k, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: k, bubbles: true, cancelable: true }));
  const OP = window.OP = { log: [], marks: [], music: [], key };
  OP.tap = (code, k) => { const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body; t.dispatchEvent(new KeyboardEvent('keydown', { code, key: k, bubbles: true, cancelable: true })); setTimeout(() => t.dispatchEvent(new KeyboardEvent('keyup', { code, key: k, bubbles: true, cancelable: true })), 80); };
  OP.mark = () => { const el = document.getElementById('hqQuestMark'); return el && el.style.display !== 'none' ? (el.classList.contains('edge') ? 'EDGE ' : '') + el.lastChild.textContent : null; };
  OP.state = () => { const s = GAME.state, q = window.Quests && Quests.state(), w = (() => { try { return H().dev.walk(); } catch (e) { return null; } })(); const vis = e => e && e.offsetParent !== null || (e && getComputedStyle(e).position === 'fixed' && getComputedStyle(e).display !== 'none');
    return { gs: s.gameState, phase: s.phase, round: s.round, act: s._blitzActiveUnitId, room: (() => { try { return ThreeRenderer.hq.pos().room; } catch (e) { return null; } })(), walk: w && { x: +w.x.toFixed(1), z: +w.z.toFixed(1), paused: w.paused }, stage: q && q.tracker && q.tracker.stage, objective: q && q.tracker && q.tracker.objective, mark: OP.mark(), music: s.currentMusic, scene: window.EWScene && EWScene.state && EWScene.state(),
      tut: window.Tutorial && Tutorial.active() ? Tutorial.state() : null, coach: (document.getElementById('tutCoach') || {}).innerText, prompt: (() => { try { const t = H().target(); return t && t.kind + ':' + (t.id || '') + ' ' + (t.label || ''); } catch (e) { return null; } })() }; };
  /* walk by the diamond alone: the plate's own target (hq.questMark, wrapped) turns the camera, W walks */
  /* the drawing off / on (a software GPU draws the hall once a second; the walk, the doors and the marker run without it) */
  OP.draw = (on) => { const r = H().dev.renderer(); if (!r) return 'no renderer'; if (!on && !r.__opRender) { r.__opRender = r.render; r.render = function (sc, cam) { if (cam && cam.updateMatrixWorld) { cam.updateMatrixWorld(); if (cam.matrixWorldInverse) cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } }; } else if (on && r.__opRender) { r.render = r.__opRender; r.__opRender = null; } return !!on; };
  OP.lastMark = null;
  /* one hand on the keys: every 60 ms the camera turns toward the diamond where it is DRAWN (behind = turn back), W held; stuck = a step round */
  OP.follow = (ms, stopAt) => new Promise(done => {
    const t0 = performance.now(), trace = []; let last = null, stuck = 0, side = 0, round = 0, tick = 0, flips = 0, wasFront = null;
    const end = (why) => { clearInterval(iv); try { ['w', 'a', 'd'].forEach(k => H().dev.press(k, false)); } catch (e) {} done({ why, sec: Math.round((performance.now() - t0) / 1000), flips, trace }); };
    const iv = setInterval(() => { try {
      const now = performance.now(), s = OP.state(); if (now - t0 > ms) return end('time');
      if (s.gs !== 'hq') return end('left the building: ' + s.gs + '/' + s.phase);
      if (document.body.classList.contains('ew-scene')) return end('scene');
      if (stopAt && stopAt(s)) return end('there');
      const M = OP.lastMark, w = H().dev.walk(), raw = H().dev.rideRaw(); if (!w || !raw) return;
      const live = M && now - M.at < 900;
      if (live && !w.paused) { if (wasFront !== null && wasFront !== M.front) { flips++; } wasFront = M.front; const e = M.front ? Math.max(-1, Math.min(1, (M.sx - 0.5) * 2)) : (M.sx < 0.5 ? 1 : -1) * 1.5; raw.cam.yaw += e * 0.12; }
      H().dev.press('w', !!live);
      if (!last || w.x === undefined || Math.hypot(w.x - last.x, w.z - last.z) > 0.6 || w.paused) { last = { x: w.x, z: w.z, t: now }; if (stuck && now > round) stuck = 0; }
      else if (now - last.t > 1200 && now > round) { stuck++; if (stuck > 3) { side = -(side || 1); stuck = 1; } side = side || 1; round = now + 1600; last.t = now; }
      H().dev.press('d', now < round && side > 0); H().dev.press('a', now < round && side < 0); if (now < round) { H().dev.press('w', false); }   // something solid in the way: a sidestep
      if (tick++ % 16 === 0) trace.push([Math.round((now - t0) / 1000), w.x.toFixed(1) + ',' + w.z.toFixed(1), s.room, live ? (M.front ? '' : 'BEHIND ') + M.label + ' ' + M.d.toFixed(1) : 'NO MARK', s.prompt].join(' | '));
    } catch (e) { end('ERR ' + e.message); } }, 60);
  });
  const hook = () => { try { const h = H(); if (!h || !h.questMark || h.questMark._op) return; const f = h.questMark; const g = function (t) { const r = f.apply(this, arguments); OP.lastMark = r ? { at: performance.now(), t: JSON.stringify(t), d: r.dist, sx: r.x, front: r.front, label: r.label } : null; return r; }; g._op = true; h.questMark = g; } catch (e) {} };
  setInterval(hook, 500);
  setInterval(() => { try { const m = GAME.state.currentMusic; const l = OP.music[OP.music.length - 1]; if (!l || l.m !== m) OP.music.push({ t: Math.round(performance.now()), m, gs: GAME.state.gameState, phase: GAME.state.phase }); } catch (e) {} }, 100);
};
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const browser = await fast.launch(chromium, { headless: true, executablePath: fast.EXE, proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors', '--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) } });
  const CACHE = path.join(REPO, 'shots/.cdn-cache'); fs.mkdirSync(CACHE, { recursive: true });
  let busy = 0; const line = []; const turn = async (fn) => { if (busy >= 6) await new Promise(r => line.push(r)); busy++; try { return await fn(); } finally { busy--; const n = line.shift(); if (n) n(); } };
  await context.route('**/*', (route) => turn(async () => {
    const url = route.request().url(); let u; try { u = new URL(url); } catch (e) { return route.continue(); }
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return route.continue();
    const base = path.basename(u.pathname), ext = path.extname(base).toLowerCase();
    if ((ext === '.js' || ext === '.css') && fs.existsSync(path.join(REPO, base))) return route.fulfill({ status: 200, contentType: CT[ext], body: fs.readFileSync(path.join(REPO, base)) });
    if (!/^https?:/.test(url)) return route.continue();
    const key = (u.hostname + u.pathname).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-200), cf = path.join(CACHE, key), cm = cf + '.meta';
    if (fs.existsSync(cf) && fs.existsSync(cm)) return route.fulfill({ status: 200, contentType: fs.readFileSync(cm, 'utf8'), headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(cf) });
    try {
      const resp = await route.fetch(); const body = await resp.body(); const ct = resp.headers()['content-type'] || 'application/octet-stream';
      if (resp.status() === 200 && body.length) { try { fs.writeFileSync(cf, body); fs.writeFileSync(cm, ct); } catch (e) {} }
      return route.fulfill({ status: resp.status(), contentType: ct, headers: { 'access-control-allow-origin': '*' }, body });
    } catch (e) { return route.fulfill({ status: 404, body: '' }); }
  }));
  const page = await context.newPage(); const logs = fs.createWriteStream(path.join(DIR, 'console.log'));
  page.on('console', m => logs.write(((Date.now() - T0) / 1000).toFixed(1) + ' ' + m.type() + ' ' + m.text().slice(0, 600) + '\n'));
  page.on('pageerror', e => { logs.write('PAGEERROR ' + (e && e.stack || e) + '\n'); say('PAGEERROR', String(e && e.message || e).slice(0, 200)); });
  page.on('crash', () => say('PAGE CRASHED'));
  await page.addInitScript((fl) => fl.forEach(k => { window[k] = true; }), FLAGS);
  await page.goto('http://localhost:3000/?nomenu3d' + (/webgpu|firefox/i.test(process.env.EW_PROBE_GL || '') ? '&ew_gpu=webgpu' : ''), { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 240; i++) { try { if (await page.evaluate(() => typeof window._hqEnter === 'function' && typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq)) break; } catch (e) {} await sleep(500); }
  await page.evaluate(OP); await page.mouse.move(640, 360);
  say('READY', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)).catch(() => ''));
  for (let n = 1; !fs.existsSync(path.join(DIR, 'stop'));) {
    const f = path.join(DIR, 'in-' + n + '.js'); if (!fs.existsSync(f)) { await sleep(300); continue; }
    await sleep(100); const src = fs.readFileSync(f, 'utf8'); let out;
    try {
      if (src.startsWith('//NODE')) out = await (new (Object.getPrototypeOf(async function () {}).constructor)('page', 'fast', 'sleep', 'say', src))(page, fast, sleep, say);
      else out = await page.evaluate(src);
    } catch (e) { out = 'ERR ' + String(e && e.message || e).slice(0, 600); }
    if (!/^\/\/(NODE )?NOSHOT/.test(src)) await page.screenshot({ path: path.join(DIR, 'shot-' + n + '.png') }).catch(e => say('shot failed', String(e.message).slice(0, 100)));
    fs.writeFileSync(path.join(DIR, 'out-' + n + '.json'), JSON.stringify(out === undefined ? null : out, null, 1)); say('done', n); n++;
  }
  await browser.close(); process.exit(0);
})();
