// playtest_near.js — THE NEAR SHEETS' PROOF (2026-12-16). Repo-only dev tooling.
// A big room on WebGPU, drawn: at each spot a picture with the near sheets ON, then the same spots with them OFF (every sheet whole),
// and the video memory both ways. The two pictures of a spot should be the same picture.
//   EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu xvfb-run -a node playtest_near.js [room] [--out=shots/near] [--w=1280 --h=720] [--frames=5]
//   --q='&ew_vram_mb=1500' adds to the page's address (a lower budget, ?ew_share=0)
//   then the old way in a page of its own (switching in one page runs the cloud out of memory): add --off --spots=shots/near/spots.json
// Needs npm start. Notes: docs/notes/rendering-loading-perf.md "THE NEAR SHEETS".
const REPO = __dirname, fs = require('fs'), path = require('path');
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
const fast = require('./probe-fast.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), flags = process.argv.slice(2).filter(a => a.startsWith('--'));
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };
const room = args[0] || 'site_prebuilt_downtown_streets', OUT = String(flag('out', path.join(REPO, 'shots/near')));
const W = Number(flag('w', 1280)), Hh = Number(flag('h', 720)), FR = Number(flag('frames', 5));
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now(), lap = l => console.log('TIME ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s  ' + l);
(async () => {
  const browser = await fast.launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, executablePath: fast.EXE, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: Hh }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(() => { window.EW_HQ_NO_SURVEY = true; window.EW_HQ_NO_ENCOUNTER = true; window.EW_SOFT_CANVAS = true; window.EW_NS_TRACE = true; });
  if (flag('init', false)) await ctx.addInitScript({ content: fs.readFileSync(String(flag('init', '')), 'utf8') });   // --init=<file.js>: a script before the page's own (a trace on the GPU device)
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(String(e.message).split('\n')[0].slice(0, 160)));
  page.on('console', m => { const t = m.text(); if (/near sheets|stack's twins|EW BUILD|Out of Memory|destroyed|device lost|STALE|take its sheet/i.test(t)) { console.log('CON', t.slice(0, 900)); if (/a destroyed sheet was drawn/.test(t)) page.evaluate(() => ThreeRenderer.nearSheets('dead').filter(x => / 512x512 bc7/.test(x)).slice(-25)).then(l => console.log('DEAD ' + l.join('\nDEAD ')), () => {}); } });
  await page.goto('http://localhost:3000/?hq&nomenu3d&ew_gpu=webgpu' + (flag('off', false) ? '&ew_near=0' : '') + (flag('q', false) ? String(flag('q', '')) : ''), { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 150; i++) { try { if (await page.evaluate(() => typeof window._hqEnter === 'function' && typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq)) break; } catch (e) {} await sleep(800); }
  await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
  for (let tr = 0; tr < 3; tr++) {   // (the entry sometimes lands in DOOR HQ: asked again until the room is the one named)
    await sleep(8000);
    const at = await page.evaluate(() => { try { return ThreeRenderer.hq.room(); } catch (e) { return null; } });
    if (at === room) break;
    console.log('ENTRY landed in ' + at + ', asking for ' + room + ' again');
    await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
  }
  const rr = await fast.roomReady(page, { timeout: 900000 });
  lap('room ' + (rr.ok ? 'ready' : 'NOT READY'));
  const frames = (n) => page.evaluate((n) => new Promise(r => { let i = 0; const f = () => { if (++i >= n) r(i); else requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(() => r(i), 240000); }), n);
  const read = (label) => page.evaluate(() => { const V = ThreeRenderer.vram(6), N = ThreeRenderer.nearSheets(), G = String(ThreeRenderer.gpuStatus ? ThreeRenderer.gpuStatus() : ''); return { vram: V && [V.texMB, V.bufMB, V.peakMB, V.formats], buffers: V && { n: V.buf, cardMB: V.bufCardMB }, geo: ThreeRenderer.geoSlabs ? ThreeRenderer.geoSlabs() : null, near: N, gpuErrors: (G.match(/GPU errors?[^·]*/i) || [''])[0], build: window.EW_BUILD && window.EW_BUILD.head }; }).then(x => { console.log('READ ' + label + ' ' + JSON.stringify(x)); return x; });
  await frames(FR * 2);
  await read('on, arrival');
  const OFF = !!flag('off', false);   // --off --spots=<SPOTS json of an earlier run>: the old way's pictures of the same spots, in a page of its own (?ew_near=0)
  const sp = (OFF || flag('spots', false)) ? JSON.parse(fs.readFileSync(String(flag('spots', '')), 'utf8')) : await page.evaluate(() => ThreeRenderer.nearSheets('spots'));
  if (!OFF && !flag('spots', false)) fs.writeFileSync(path.join(OUT, 'spots.json'), JSON.stringify(sp));
  console.log('SPOTS ' + JSON.stringify(sp));
  const at0 = await page.evaluate(() => { const g = ThreeRenderer.hq.dev.playerGroup().position; return { x: g.x / 73, z: g.z / 73 }; });
  const far = sp.find(s => !s.room) || sp[0], views = [{ name: 'arrival', v: { x: at0.x, z: at0.z, ground: true, y: 0.1, face: 180, pitch: -0.12, fp: false, dist: 4.2 } }];
  if (far) { views.push({ name: 'prop_far', v: { x: far.x + far.r + 45, z: far.z, ground: true, y: 0.1, face: 270, pitch: -0.12, fp: false, dist: 4.2 } }); views.push({ name: 'prop_near', v: { x: far.x + Math.min(far.r, 6) + 3, z: far.z, ground: true, y: 0.1, face: 270, pitch: -0.12, fp: false, dist: 4.2 } }); }
  const inn = sp.find(s => s.room); if (inn) views.push({ name: 'inside', v: { x: inn.x, z: inn.z, ground: true, y: 0.1, face: 0, pitch: -0.15, fp: false, dist: 3 } });
  if (flag('only', false)) { const on = String(flag('only', '')).split(','); for (let i = views.length - 1; i >= 0; i--) if (on.indexOf(views[i].name) < 0) views.splice(i, 1); }   // --only=prop_near,inside
  const go = async (vw, tag) => { if (vw.v) await page.evaluate((v) => { try { if (window._hqPauseDrop) window._hqPauseDrop(); if (window._hqResume) window._hqResume(); } catch (e) {} ThreeRenderer.hq.dev.teleport(v); }, vw.v); await frames(FR); await sleep(1500); await frames(FR); await page.screenshot({ path: path.join(OUT, vw.name + '_' + tag + '.png') }); lap('shot ' + vw.name + '_' + tag); };
  if (OFF) { for (const vw of views) { await go(vw, 'whole'); await read('off, ' + vw.name); } console.log('ERRORS ' + JSON.stringify(errs.slice(0, 10))); await browser.close(); process.exit(0); }
  for (const vw of views) { await go(vw, 'near'); await read('on, ' + vw.name); const low = await page.evaluate(() => ThreeRenderer.nearSheets('here')); console.log('LOW NEAR THE CAMERA at ' + vw.name + ': ' + low.length + (low.length ? '\n  ' + low.slice(0, 30).join('\n  ') : ' (every sheet within 12 m is whole)')); }
  if (flag('back', false)) { await sleep(Number(flag('back', 20000))); if (flag('eval', false)) { try { console.log('HELD ' + await page.evaluate(fs.readFileSync(String(flag('eval', '')), 'utf8'))); } catch (e) {} } await go(views[0], 'back'); await read('back, ' + views[0].name); }   // --back=<ms>: the last view held that long, then the first view once more (what left the card must be back)
  if (flag('eval', false)) { try { console.log('EVAL ' + await page.evaluate(fs.readFileSync(String(flag('eval', '')), 'utf8'))); } catch (e) { console.log('EVAL failed ' + e.message); } await sleep(1500); await page.screenshot({ path: path.join(OUT, 'soon.png') }); await sleep(Number(flag('later', 8000))); await page.screenshot({ path: path.join(OUT, 'later.png') }); try { console.log('AFTER ' + await page.evaluate(() => JSON.stringify({ geo: ThreeRenderer.geoSlabs ? ThreeRenderer.geoSlabs() : null, gpu: String(ThreeRenderer.gpuStatus()).slice(-200) }))); } catch (e) {} }   // --eval=<file.js>: an expression read in the page after the views, then one more picture 8 s on
  if (!flag('switch', false)) { console.log('ERRORS ' + JSON.stringify(errs.slice(0, 10))); await browser.close(); process.exit(0); }   // (--switch: the old way in the same page too; the cloud page often dies of it)
  console.log('SWITCH ' + JSON.stringify(await page.evaluate(() => ThreeRenderer.nearSheets(false).on)));
  await frames(FR * 2);
  for (const vw of views.slice().reverse()) { await go(vw, 'whole'); }
  await read('off, every sheet whole');
  console.log('ERRORS ' + JSON.stringify(errs.slice(0, 10)));
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
