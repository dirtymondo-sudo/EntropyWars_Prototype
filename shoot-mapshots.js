// shoot-mapshots.js — THE MAP SELECT PICTURES, retaken from a real VS CPU match (2026-12-25; repo-only tooling, never uploaded).
// For each site: starts the cut the desk opens on (5v5: the 11 x 11, else the site's own 5v5 size), waits for its room, hides the page
// layers, puts the camera on player 1's units and writes <out>/<site>.jpg, 1600 x 900. It also lists every stone sheet of the scene that
// is still one of the cracked "crazy paving" sheets mondo does not want (calm_cobble, calm_paving and their twins).
//   EW_ALLOW_STALE=1 npm start &                                    (server on :3000)
//   node shoot-mapshots.js --out shots/mapshots [site…] [--jobs 2] [--zoom 1.7] [--mode <map id>]     (no site = every PvP site)
//     [--yaw 45] [--tilt 42] [--pull 0.3 (0 = on the units, 1 = on the board's middle)] [--views name:yaw,tilt,zoom,pull;…] (several pictures of one match: <site>_<name>.jpg)
//   EW_PROBE_GL=firefox --query '&ew_gpu=webgpu' = the WebGPU picture, the one with every coloured lamp lit (his browser)
// Then: node sync-zip.js --put <out>/<site>.jpg Assets/ui/mapshots/<site>.jpg …  Notes: docs/notes/ui-menus-audio.md "THE RETAKE, 12-25".
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node22/lib/node_modules/playwright'); }
const fast = require('./probe-fast.js');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('out', 'shots/mapshots')), JOBS = +opt('jobs', 1), ZOOM = +opt('zoom', 1.5), MODE = opt('mode', null), YAW = +opt('yaw', 45), TILT = +opt('tilt', 42), PULL = +opt('pull', 0.3), QUERY = opt('query', ''),
  VIEWS = opt('views', '').split(';').filter(Boolean).map(v => { const [n, c] = v.split(':'), k = c.split(',').map(Number); return { n: '_' + n, yaw: k[0], tilt: k[1], zoom: k[2] || ZOOM, pull: k[3] == null ? PULL : k[3] }; }), PORT = process.env.PORT || 3000;
const want = A.filter((a, i) => !a.startsWith('--') && !(i && A[i - 1].startsWith('--')));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CACHE = path.join(__dirname, '.asset-cache'); fs.mkdirSync(CACHE, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const HOSTS = new Set(['cdn.entropywars.net', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'cdn.socket.io']);
const CT = { '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm' };
async function route(r) {
  const url = r.request().url(); let u; try { u = new URL(url); } catch (e) { return r.continue(); }
  if (u.hostname === 'localhost') return r.continue();
  if (!HOSTS.has(u.host)) return r.abort();
  const base = path.basename(u.pathname), ct = CT[path.extname(base).toLowerCase()] || 'application/octet-stream', head = { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
  if (u.host === 'cdn.entropywars.net' && /^\/[^/]+\.(js|css|json)$/.test(u.pathname) && fs.existsSync(path.join(__dirname, base))) return r.fulfill({ status: 200, contentType: ct, headers: head, body: fs.readFileSync(path.join(__dirname, base)) });
  const file = path.join(CACHE, crypto.createHash('md5').update(u.origin + u.pathname + (u.searchParams.get('h') || '')).digest('hex').slice(0, 12) + '_' + base);
  try {
    if (!fs.existsSync(file)) { const q = await fetch(url); if (!q.ok) return r.fulfill({ status: q.status, body: '' }); const tmp = file + '.' + process.pid + Math.random(); fs.writeFileSync(tmp, Buffer.from(await q.arrayBuffer())); fs.renameSync(tmp, file); }
    return r.fulfill({ status: 200, contentType: ct, headers: head, body: fs.readFileSync(file) });
  } catch (e) { return r.abort().catch(() => {}); }
}
async function shoot(site) {
  const browser = await fast.launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist', '--proxy-server=direct://', '--proxy-bypass-list=*'] });
  const errs = [], T0 = Date.now(), tm = []; const lap = (n) => { tm.push(n + ' ' + Math.round((Date.now() - T0) / 1000)); if (process.env.V) console.log(tm[tm.length - 1]); };
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 640, height: 360 } });   // small while it loads (the software renderer), 1600 x 900 for the picture
    await ctx.route('**/*', route);
    /* the loading card always runs to its 90 s cap on the software renderer: here the cap is 40 s (the pictures are looked at by eye anyway) */
    await ctx.addInitScript(() => { const st = window.setTimeout; window.setTimeout = function (f, ms, ...a) { return st.call(window, f, (ms === 90000 || ms === 88500) ? ms - 50000 : ms, ...a); }; });
    const page = await ctx.newPage(); page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 160)));
    await page.goto('http://localhost:' + PORT + '/?nohq' + QUERY, { waitUntil: 'commit', timeout: 70000 });
    for (let i = 0; i < 240; i++) { if (await page.evaluate(() => document.readyState === 'complete' && typeof _goToVsCpu === 'function' && !!window.GAME && typeof hqArenaSizesOf === 'function').catch(() => false)) break; await sleep(1000); }
    lap('page');
    const mode = MODE || await page.evaluate((s) => { const row = EW_MAP_META.find(m => m.id === s) && EW_MAP_META.find(m => m.id === s).isDelta ? s : s + '_delta';
      const z = hqArenaSizesOf(row).filter(q => q.team === 5); const p = z.find(q => q.S === 11) || z[z.length - 1]; return p ? p.id : row; }, site);
    await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(2500);
    const via = await page.evaluate((id) => { const i = MS_MAP_LIST.findIndex(x => x.modeId === id); if (i < 0) return 'no row ' + id; _msSelectedMap = i; const g = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (g >= 0) _msSelectedGM = g; window._msConfirm(); return 'ok'; }, mode);
    if (via !== 'ok') throw new Error(via);
    await sleep(2500);
    const phase = () => page.evaluate(() => window.GAME.state.phase).catch(() => null);
    for (let i = 0; i < 2 && await phase() !== 'battle'; i++) { await page.evaluate(() => { const b = document.querySelector('.pb-btn-primary'); if (b) b.click(); }); await sleep(1500); }
    if (await phase() !== 'battle') await page.evaluate(() => { const st = GAME.state; try { applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { startMatch(); } catch (e) {} });
    let ar = null;
    for (let i = 0; i < 240; i++) { ar = await page.evaluate(() => { const a = hqArenaOf(activeGameMode); return { m: activeGameMode, ph: GAME.state.phase, ready: !!(a && a.ready), failed: a && a.failed }; }).catch(() => null); if (ar && ar.ph === 'battle' && (ar.ready || ar.failed)) break;
      /* the desk sometimes misses the first start (the page still counting its files): the room stands, the match never begins. Ask again */
      if (ar && ar.ph === 'setup' && i % 12 === 11) await page.evaluate(() => { try { applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { startMatch(); } catch (e) {} }).catch(() => {});
      await sleep(1000); }
    lap('arena');
    for (let i = 0, clear = 0; i < 90 && clear < 3; i++) { if (process.env.V) console.log(JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('.ls-active, .ls-ready, .vs-active, .vs-skip-hint')].map(e => e.id + '|' + e.className + '|' + getComputedStyle(e).opacity + '|' + e.textContent.slice(0, 80))).catch(e => e.message.slice(0, 60))), Math.round((Date.now() - T0) / 1000)); const n = await page.evaluate(() => { let n = 0; document.querySelectorAll('.ls-active, .ls-ready, .vs-active').forEach(e => { if (getComputedStyle(e).display === 'none' || +getComputedStyle(e).opacity < 0.02) return; n++; e.click(); }); const h = document.querySelector('.vs-skip-hint'); if (h) { n++; h.click(); if (h.parentNode) h.parentNode.click(); } return n; }).catch(() => 1); clear = n ? 0 : clear + 1; await sleep(900); }
    await sleep(6000);
    lap('board');
    /* the board alone, 1600 x 900: every page layer hidden, the canvas's parents opened to the whole window */
    await page.addStyleTag({ content: 'body *{visibility:hidden!important} #threeCanvas{visibility:visible!important;opacity:1!important}' });
    await page.setViewportSize({ width: 1600, height: 900 }); await sleep(1500);
    const units = await page.evaluate(() => { const st = GAME.state; const u = st.units.filter(q => q.owner === 1 || q.team === 1 || q.player === 1).filter(q => q.x != null); return { n: u.length, x: u.reduce((s, q) => s + q.x, 0) / (u.length || 1), y: u.reduce((s, q) => s + q.y, 0) / (u.length || 1), S: ((typeof PREBUILT_MAPS !== 'undefined' && PREBUILT_MAPS[activeGameMode]) || {}).w || 12 }; });
    const mid = (units.S - 1) / 2; let box = null;
    for (const w of VIEWS.length ? VIEWS : [{ n: '', yaw: YAW, tilt: TILT, zoom: ZOOM, pull: PULL }]) {
    const cam = { x: units.x + (mid - units.x) * w.pull, y: units.y + (mid - units.y) * w.pull, zoom: w.zoom, tilt: w.tilt, yaw: w.yaw };
    for (let k = 0; k < 8; k++) { await page.evaluate((c) => { camera.snap(Object.assign({ _force: true, _allowZoomChange: true, _bypassCap: true }, c)); camera._smoothX = c.x; camera._smoothY = c.y; camera._smoothZoom = c.zoom; camera._smoothTilt = c.tilt; camera._smoothYaw = c.yaw; }, cam); await sleep(2000); }
    lap('camera');
    box = await page.evaluate(() => { const r = document.getElementById('threeCanvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); });
    await page.screenshot({ path: path.join(OUT, site + w.n + '.jpg'), type: 'jpeg', quality: 88, timeout: 90000 }); }
    const left = await page.evaluate(() => { const o = {}, FAM = /calm_(cobble|paving|rock|darkrock|cavefloor|obsidian)_\d/; let sc = null; try { sc = ThreeRenderer.hq.dev.scene(); } catch (e) {} if (!sc) return 'no scene';
      sc.traverse(q => { [].concat(q.material || []).forEach(m => { for (const k in m) { const t = m[k]; if (t && t.isTexture) { const im = t.image || (t.source && t.source.data), s = [t.name, im && im.src, t.userData && t.userData.url, t._ewUrl, t._url].filter(Boolean).join(' '); const h = s.match(FAM); if (h) { const n = h[0] + ' ' + (q.name || (q.parent && q.parent.name) || q.type); o[n] = (o[n] || 0) + 1; } } } }); }); return o; }).catch(e => String(e.message));
    console.log(site, mode, JSON.stringify({ ar, units, box, left, tm, errs: errs.slice(0, 3) }));
  } catch (e) { console.log(site, 'FAILED', String(e.message || e).split('\n')[0], JSON.stringify(errs.slice(0, 3))); }
  await browser.close().catch(() => {});
}
(async () => {
  const L = require('./load-data.js').loadGameData();
  const all = JSON.parse(require('vm').runInContext('JSON.stringify([...new Set(hqArenaPvpPool().map(hqSiteId))])', L));
  const q = want.length ? want.slice() : all; console.log(q.length + ' sites');
  await Promise.all(Array.from({ length: JOBS }, async (_, i) => { await sleep(i * 4000); while (q.length) await shoot(q.shift()); }));
  process.exit(0);
})();
