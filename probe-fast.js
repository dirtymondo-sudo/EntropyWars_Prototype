// probe-fast.js — ONE browser launch for every probe / playtest harness (2026-11-16, "the probes run slow").
// Repo-only dev tooling (never uploaded to R2). What was slow, measured in the cloud container on the Disaster City:
//   1. THE RASTERISER. Chromium's SwiftShader drew a big room (7,000-9,000 draw calls, 1-2 M triangles) at 0.3-0.5
//      frames a second. Mesa's llvmpipe (already installed with Xvfb) draws the same room 2-4x faster. `launch`
//      starts its own Xvfb and runs the browser on llvmpipe; no llvmpipe / Xvfb = SwiftShader with the flags this
//      Chromium accepts (`--use-gl=swiftshader` is refused by Chromium 130+: the GPU process died three times on
//      every launch before falling back).
//   2. THE SCREENSHOT. page.screenshot makes ~10 round trips to a page whose main thread is inside a 2-3 s frame:
//      20-35 s per picture. The game loop is now HELD (requestAnimationFrame parked) for the capture: 0.2-0.5 s.
//   3. THE FIXED WAITS. A probe slept 45-150 s hoping the room had loaded. `roomReady` returns the moment the HQ
//      load gate says the room stands and the network has gone quiet.
// Use:   const fast = require('./probe-fast.js');
//        const browser = await fast.launch(chromium, { ...the usual launch options });
//        await fast.roomReady(page, { timeout: 240000 });     // after _hqEnter
//   4. THE WRONG CODE. Every context answers cdn.entropywars.net's game scripts from this checkout, so no harness
//      plays on the red CODE MISMATCH page (RULE #1d).
// Env:   EW_PROBE_GL=swiftshader|llvmpipe|webgpu|firefox (default: llvmpipe when it is there; webgpu = Chromium WebGPU, headless,
//        draws; firefox = Firefox WebGPU on lavapipe, mondo's browser: PLAYTEST_NOTES "THE WEBGPU RECIPE") · EW_PROBE_NO_HOLD=1 (screenshots
//        without the hold) · EW_PROBE_DRAW_LOAD=1 (draw the room while it loads, as a player's machine does) ·
//        EW_PROBE_QUIET=1 (no [PROBE] lines).
const fs = require('fs'), path = require('path'), cp = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = (...a) => { if (!process.env.EW_PROBE_QUIET) console.log('[PROBE]', ...a); };
const which = (bin) => { try { return cp.execSync('command -v ' + bin, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } };
const EXE = [process.env.PW_CHROMIUM, '/opt/pw-browsers/chromium', '/opt/pw-browsers/chromium-1194/chrome-linux/chrome'].find(p => p && fs.existsSync(p));

/* Mesa's software GL (llvmpipe) lives in libgallium / swrast_dri; it needs an X display, so an Xvfb */
function hasLlvmpipe() {
  if (process.platform !== 'linux' || !which('Xvfb')) return false;
  const dirs = ['/usr/lib/x86_64-linux-gnu', '/usr/lib/aarch64-linux-gnu', '/usr/lib64', '/usr/lib'];
  return dirs.some(d => { try { return fs.existsSync(d + '/dri/swrast_dri.so') || fs.readdirSync(d).some(f => /^libgallium/.test(f)); } catch (e) { return false; } });
}
async function startXvfb() {
  for (let n = 0; n < 20; n++) {
    const num = 200 + ((process.pid + n * 7) % 700), sock = '/tmp/.X11-unix/X' + num;
    if (fs.existsSync(sock) || fs.existsSync('/tmp/.X' + num + '-lock')) continue;
    const x = cp.spawn('Xvfb', [':' + num, '-screen', '0', '2560x1600x24', '-nolisten', 'tcp', '-ac'], { stdio: 'ignore' });
    let dead = false; x.on('exit', () => { dead = true; }); x.on('error', () => { dead = true; });
    for (let i = 0; i < 50 && !dead && !fs.existsSync(sock); i++) await sleep(100);
    if (!dead && fs.existsSync(sock)) { const kill = () => { try { x.kill('SIGKILL'); } catch (e) {} }; process.on('exit', kill); return { display: ':' + num, kill }; }
    try { x.kill('SIGKILL'); } catch (e) {}
  }
  return null;
}

/* THE HOLD: every requestAnimationFrame callback goes through here; while window.__ewHold is set the callbacks are
   parked (the game stops drawing, the last frame stays on the canvas) and __ewRelease hands them back. */
const HOLD_INIT = () => {
  if (window.__ewHoldInstalled) return; window.__ewHoldInstalled = true;
  const raw = window.requestAnimationFrame.bind(window); let parked = [];
  window.__ewHold = false; window.__ewRawRaf = raw;
  window.requestAnimationFrame = function (cb) { return raw(function (t) { if (window.__ewHold) parked.push(cb); else cb(t); }); };
  window.__ewRelease = function () { window.__ewHold = false; const p = parked; parked = []; p.forEach(function (cb) { raw(cb); }); };
};
function patchPage(page) {
  if (!page || page.__ewFast) return page; page.__ewFast = true;
  if (process.env.EW_PROBE_NO_HOLD) return page;
  const shot = page.screenshot.bind(page);
  page.screenshot = async (o) => {
    let held = false;
    /* park the loop, then two bare frames: the frame in flight ends and reaches the screen before the capture */
    try { held = await page.evaluate(() => { if (!window.__ewRawRaf) return false; window.__ewHold = true; return new Promise(r => window.__ewRawRaf(() => window.__ewRawRaf(() => r(true)))); }); } catch (e) {}
    try { return await shot(o); }
    finally { if (held) { try { await page.evaluate(() => { if (window.__ewRelease) window.__ewRelease(); }); } catch (e) {} } }
  };
  return page;
}
const _npmDirs = {};
function npmPackage(name, ver) {   // the unpacked package's folder (kept in node_modules/.ew-cdn), or null when npm has no answer
  const id = name + '@' + ver; if (id in _npmDirs) return _npmDirs[id];
  const dir = path.join(__dirname, 'node_modules', '.ew-cdn', id.replace(/[\/]/g, '+')), root = path.join(dir, 'package');
  try {
    if (!fs.existsSync(path.join(root, 'package.json'))) {
      fs.mkdirSync(dir, { recursive: true });
      const cp = require('child_process');
      const tgz = cp.execFileSync('npm', ['pack', id, '--silent', '--ignore-scripts', '--pack-destination', dir], { encoding: 'utf8', timeout: 90000 }).trim().split('\n').pop();
      cp.execFileSync('tar', ['-xzf', path.join(dir, tgz), '-C', dir]);
    }
    return (_npmDirs[id] = root);
  } catch (e) { return (_npmDirs[id] = null); }
}
function patchContext(context) {
  if (!context || context.__ewFast) return context; context.__ewFast = true;
  context.on('page', patchPage);
  /* THE CHECKOUT'S OWN SCRIPTS: a game script asked from cdn.entropywars.net is answered from this checkout (RULE #1d: a
     harness that let the live R2 copy through played minutes on the red CODE MISMATCH page). A harness's own routes are
     added later, so they still go first; this is the answer for a harness that has none. */
  context.route(/^https?:\/\/cdn\.entropywars\.net\/[^\/?#]+\.(js|css)(\?|#|$)/, (route) => {
    try {
      const base = decodeURIComponent(new URL(route.request().url()).pathname.slice(1)), abs = path.join(__dirname, base);
      if (fs.existsSync(abs)) return route.fulfill({ status: 200, contentType: /\.css$/.test(base) ? 'text/css' : 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(abs) });
    } catch (e) {}
    return route.fallback();
  }).catch(() => {});
  /* THE LIBRARIES FROM NPM (2026-12-27): cdn.jsdelivr.net answers a headless browser with a bot challenge (403) now and
     then, and the game stands without three.js. The same published packages come from the npm registry instead, once. */
  context.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\//, (route) => {
    try {
      const m = decodeURIComponent(new URL(route.request().url()).pathname).match(/^\/npm\/((?:@[\w.-]+\/)?[\w.-]+)@(\d[\w.-]*)\/(.+)$/);
      const root = m && npmPackage(m[1], m[2]), abs = root && path.join(root, m[3]);
      if (abs && abs.startsWith(root + path.sep) && fs.existsSync(abs)) return route.fulfill({ status: 200, contentType: /\.m?js$/.test(abs) ? 'application/javascript' : 'font/woff', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(abs) });
    } catch (e) {}
    return route.fallback();
  }).catch(() => {});
  /* EW_PROBE_SWAP="<regex>=><local file>;..." (2026-12-01): answer a model URL (and its optimized copy) from a local file, to look at a fixed GLB in the game before it is uploaded. */
  for (const pair of String(process.env.EW_PROBE_SWAP || '').split(';').filter(Boolean)) {
    const [re, file] = pair.split('=>');
    context.route(new RegExp(re), (route) => route.fulfill({ status: 200, contentType: 'model/gltf-binary', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) })).catch(() => {});
  }
  const np = context.newPage.bind(context);
  context.newPage = async (...a) => { if (!context.__ewInit) { context.__ewInit = true; await context.addInitScript(HOLD_INIT); } return patchPage(await np(...a)); };
  return context;
}
function patchBrowser(browser) {
  const nc = browser.newContext.bind(browser);
  browser.newContext = async (...a) => patchContext(await nc(...a));
  const np = browser.newPage.bind(browser);
  browser.newPage = async (...a) => { const ctx = await browser.newContext(...a); return ctx.newPage(); };
  return browser;
}

const GL_FLAG = /^--(use-gl|use-angle|enable-unsafe-swiftshader|disable-gpu)(=|$)/;
async function launch(chromium, opts) {
  opts = Object.assign({}, opts || {});
  const base = (opts.args || []).filter(a => !GL_FLAG.test(a));
  if (!opts.executablePath || !fs.existsSync(opts.executablePath)) { if (EXE) opts.executablePath = EXE; else delete opts.executablePath; }
  const want = String(process.env.EW_PROBE_GL || '').toLowerCase();
  /* EW_PROBE_GL=webgpu (2026-11-18, the 60 FPS thread): WebGPU on SwiftShader, the flags that keep the device alive in
     this headless Chromium (plain --use-webgpu-adapter=swiftshader loses it at boot). The picture is BLACK here: read
     counts (the perf lens, ThreeRenderer.perfLens.text()), never pixels. Open the page with ?ew_gpu=webgpu. */
  /* EW_PROBE_GL=firefox (2026-12-05, the WebGPU-in-the-cloud thread): Firefox with WebGPU on Mesa's lavapipe (software
     Vulkan) under its own Xvfb, the browser mondo plays on. The harness's `chromium` is swapped for Playwright's firefox;
     Chromium-only args are dropped. Needs `npx playwright@<same version> install firefox` and `apt-get install
     mesa-vulkan-drivers` once per container (PLAYTEST_NOTES "THE WEBGPU RECIPE"). Headless Firefox refuses WebGPU
     (blocklist): it always runs headful on the Xvfb. Open the page with ?ew_gpu=webgpu. */
  if (want === 'firefox') {
    const ff = require('playwright').firefox;
    /* the one-time set-up, done here when missing (about 30 s): Mesa's lavapipe + Playwright's own Firefox build */
    if (!fs.existsSync('/usr/share/vulkan/icd.d/lvp_icd.json')) { say('installing mesa-vulkan-drivers (lavapipe)'); try { cp.execSync('(apt-get update -qq || true) && apt-get install -y -qq mesa-vulkan-drivers', { stdio: 'ignore', timeout: 300000 }); } catch (e) { say('lavapipe install failed: ' + String(e.message).slice(0, 120)); } }
    if (!fs.existsSync(ff.executablePath())) { say('installing Playwright Firefox'); cp.execSync('npx playwright install firefox', { cwd: __dirname, stdio: 'ignore', timeout: 300000 }); }
    const x = await startXvfb();
    if (!x) throw new Error('EW_PROBE_GL=firefox needs Xvfb');
    const fo = Object.assign({}, opts, { headless: false, args: [], executablePath: undefined,
      env: Object.assign({}, process.env, opts.env || {}, { DISPLAY: x.display, MOZ_WEBRENDER: '1' }),
      firefoxUserPrefs: Object.assign({ 'dom.webgpu.enabled': true, 'gfx.webgpu.ignore-blocklist': true, 'gfx.webgpu.force-enabled': true, 'dom.webgpu.workers.enabled': true, 'gfx.webrender.all': true, 'webgl.force-enabled': true, 'dom.min_background_timeout_value': 4, 'widget.windows.window_occlusion_tracking.enabled': false }, opts.firefoxUserPrefs || {}) });
    delete fo.executablePath; delete fo.chromiumSandbox;
    const browser = await ff.launch(fo);
    browser.on('disconnected', x.kill);
    say('renderer: Firefox WebGPU on Mesa lavapipe, Xvfb ' + x.display);
    browser.__ewGL = 'firefox';
    return patchBrowser(browser);
  }
  if (want === 'webgpu') {
    const browser = await chromium.launch(Object.assign({}, opts, { args: base.concat(['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--use-vulkan=swiftshader', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']) }));
    say('renderer: WebGPU on SwiftShader Vulkan (ANGLE on Vulkan: the picture draws)');
    browser.__ewGL = 'webgpu';
    return patchBrowser(browser);
  }
  if (want !== 'swiftshader' && hasLlvmpipe()) {
    const x = await startXvfb();
    if (x) {
      try {
        const browser = await chromium.launch(Object.assign({}, opts, {
          headless: false,
          env: Object.assign({}, process.env, opts.env || {}, { DISPLAY: x.display, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }),
          args: base.concat(['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-accelerated-2d-canvas', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding']),
        }));
        browser.on('disconnected', x.kill);
        say('renderer: Mesa llvmpipe on Xvfb ' + x.display);
        browser.__ewGL = 'llvmpipe';
        return patchBrowser(browser);
      } catch (e) { x.kill(); say('llvmpipe launch failed (' + String(e && e.message).split('\n')[0].slice(0, 120) + ') — SwiftShader'); }
    }
  }
  const browser = await chromium.launch(Object.assign({}, opts, { args: base.concat(['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-accelerated-2d-canvas']) }));
  say('renderer: SwiftShader');
  browser.__ewGL = 'swiftshader';
  return patchBrowser(browser);
}

/* THE ROOM STANDS: the HQ load gate reports ready (every file of the room is in and the card is going) and no request
   has been in flight for `quiet` ms (the props that stream in after the card). Returns { ok, ms, gate }. */
async function roomReady(page, o) {
  o = Object.assign({ timeout: 240000, quiet: 2500, poll: 500, log: true, draw: !!process.env.EW_PROBE_DRAW_LOAD }, o || {});
  let live = 0, lastNet = Date.now();
  const open = new Set(); let lastUrl = '';
  const up = r => { live++; open.add(lastUrl = r.url()); lastNet = Date.now(); }, down = r => { live = Math.max(0, live - 1); open.delete(r.url()); lastNet = Date.now(); };
  page.on('request', up); page.on('requestfinished', down); page.on('requestfailed', down);
  const t0 = Date.now(); let g = null, lastSay = 0, readyAt = 0;
  try {
    while (Date.now() - t0 < o.timeout) {
      try {
        g = await page.evaluate((noDraw) => {
          try {
            const g = ThreeRenderer.hq.gate(); if (!g) return null;
            /* THE LOAD WITHOUT THE DRAWING: under the load card the game still draws the whole room; on a software GPU
               that is 2-4 s a frame and the files (which land between frames) starve: the Disaster City sat at 4 / 719
               files after 70 s. Until every file has landed the renderer's render is a no-op; it is handed back for the
               room's settle (the shaders, the sheets), so the picture is drawn the normal way. */
            const r = ThreeRenderer.hq.dev && ThreeRenderer.hq.dev.renderer && ThreeRenderer.hq.dev.renderer();
            if (r) {
              const loading = noDraw && g.total > 0 && !g.ready;
              if (loading && !r.__ewRender) { r.__ewRender = r.render; r.render = function () {}; }
              else if (!loading && r.__ewRender) { r.render = r.__ewRender; r.__ewRender = null; }
            }
            return { done: g.done, total: g.total, pending: g.pending, landed: !!g.landed, ready: !!g.ready, settle: g.settle || '' };
          } catch (e) { return null; }
        }, !o.draw);
      } catch (e) { g = null; }
      if (g && g.ready) {
        if (!readyAt) readyAt = Date.now();
        if (live === 0 && Date.now() - lastNet >= o.quiet) { if (o.log) say('room ready in ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s (' + g.done + ' / ' + g.total + ' files)'); return { ok: true, ms: Date.now() - t0, gate: g }; }
        /* THE ROOM STANDS, THE NEIGHBOUR STREAMS (2026-12-24): the game fetches the next room's files behind the walker without a pause, so the network never rests: 20 s after the room stood is enough */
        if (Date.now() - readyAt > 20000) { if (o.log) say('room ready (files of the next room still arriving)'); return { ok: true, ms: Date.now() - t0, gate: g }; }
        if (Date.now() - readyAt > 60000 && Date.now() - lastNet >= o.quiet) break;   // a request that never settles must not hold the probe
      } else readyAt = 0;
      if (o.log && Date.now() - lastSay > 15000) { lastSay = Date.now(); if (g && g.ready) say('the room stands; still on the pipe: ' + live + ' ' + [...open].slice(0, 4).join(' ') + ' · last asked: ' + lastUrl); if (g) say('loading ' + g.done + ' / ' + g.total + ' files' + (g.landed ? ' · setting the room' + (g.settle ? ' (' + g.settle + ')' : '') : '')); }
      await sleep(o.poll);
    }
  } finally { try { await page.evaluate(() => { const r = ThreeRenderer.hq.dev.renderer(); if (r && r.__ewRender) { r.render = r.__ewRender; r.__ewRender = null; } }); } catch (e) {} page.off('request', up); page.off('requestfinished', down); page.off('requestfailed', down); }
  const ok = !!(g && g.ready);
  if (o.log) say((ok ? 'room ready (the network never went quiet) after ' : 'ROOM NOT READY after ') + ((Date.now() - t0) / 1000).toFixed(1) + ' s' + (g ? ' (' + g.done + ' / ' + g.total + ' files)' : ''));
  return { ok, ms: Date.now() - t0, gate: g };
}

/* THE VIEW SETTLES: after a teleport, wait for `frames` drawn frames of the new view (the far props swap LOD, the sky
   turns) plus any request it set off; `ms` (a number) = a fixed pause, the old way. */
async function settle(page, ms, frames) {
  if (typeof ms === 'number' && ms > 0) return sleep(ms);
  try { await page.evaluate((n) => new Promise(r => { let i = 0; const f = () => { if (++i >= n) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(r, 20000); }), frames || 3); } catch (e) {}
}

module.exports = { settle,  launch, roomReady, patchPage, patchContext, EXE, hasLlvmpipe };
