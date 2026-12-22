// playtest_action.js — WHAT A FIGHT'S BUSY MINUTES COST (2026-12-22, the master plan's job 03). Repo-only dev tooling.
// A VS CPU match in which the game's own AI plays both seats, for SECS, on WebGPU with the passes empty (every line of JS still runs). It lists:
// the timers and the frames that held the page 60 ms+ (and on what, from a CPU profile), the pipelines made in the frame against those made off it
// (by the look they were for), the canvas pictures alive on the card at the end by the code that drew them, and the shapes made and let go by owner.
//   EW_PROBE_GL=webgpu node playtest_action.js   MAP=<map id> · SECS=<150> · Q=<address flags> · PRE=<js before the match> · RACES=<P1 race[:gender],…/P2 …> · CENSUS=1 (every single draw by pass and owner) · PROFILE=<file> (the CPU profile) · EVAL=<js once the fight runs> · READ=<js at its end, printed>. Needs npm start.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright');
const MAP = process.env.MAP || 'prebuilt_training', SECS = +(process.env.SECS || 150);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = () => {
  window.EW_SOFT_CANVAS = true;
  const P = window.GPURenderPassEncoder && GPURenderPassEncoder.prototype;
  if (P) ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach(k => { P[k] = function () {}; });
  const A = window.__A = { on: false, timers: [], frames: [], pipes: { sync: {}, async: {} }, syncMs: 0 };
  const st = (n) => String(new Error().stack).split('\n').slice(3).map(x => (/at (?:new )?([\w.$<>]+) \(.*?([\w-]+\.js)[^:]*:(\d+)/.exec(x) || []).slice(1)).filter(x => x.length && !/^(three|w)\b.*module/.test(x[1])).slice(0, n).map(x => x[0].split('.').pop() + ':' + x[2]).join(' < ');
  const rst = window.setTimeout;
  window.setTimeout = function (f, ms, ...a) { if (typeof f !== 'function') return rst.call(window, f, ms, ...a);
    return rst.call(window, function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - t; if (A.on && d > 25) A.timers.push([Math.round(d), Math.round(t), f.name || String(f).replace(/\s+/g, ' ').slice(0, 90)]); } }, ms, ...a); };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = cb => raf(function (t) { const s = performance.now(); try { return cb(t); } finally { const d = performance.now() - s; if (A.on && d > 60) A.frames.push([Math.round(d), Math.round(s), cb.name]); } });
  const D = window.GPUDevice && GPUDevice.prototype;
  if (D) ['createRenderPipeline', 'createRenderPipelineAsync', 'createShaderModule'].forEach(k => { const f = D[k]; D[k] = function (o) { const t = performance.now(); try { return f.apply(this, arguments); } finally { if (A.on && k !== 'createShaderModule') { const b = k === 'createRenderPipeline' ? A.pipes.sync : A.pipes.async, n = (o && o.label || '?') + '  ' + st(5); b[n] = (b[n] || 0) + 1; A.syncMs += performance.now() - t; } } }; });
  const ce = document.createElement;
  document.createElement = function (n) { const e = ce.apply(document, arguments); if (String(n).toLowerCase() === 'canvas') { e.__st = st(5); } return e; };
};
const HOOK = () => { const R = ThreeRenderer.hq.dev.renderer(), B = R.backend, A = window.__A, live = A.live = new Map();
  const c = B.createTexture, d = B.destroyTexture;
  B.createTexture = function (t) { const im = t.image; live.set(t, (im && im.__st) || (im && im.data ? 'data ' : im ? 'pic ' : 'target ') + (t.name || '')); return c.apply(this, arguments); };
  B.destroyTexture = function (t) { live.delete(t); return d.apply(this, arguments); };
  const G = R._geometries, ig = G.initGeometry, own = A.geo = {};
  if (ig) G.initGeometry = function (ro) { if (A.on) { let q = ro.object, n = ''; for (let i = 0; q && i < 6 && !n; i++, q = q.parent) n = q.name || ''; const k = (n || ro.object.type) + ' · ' + ro.geometry.type; own[k] = (own[k] || 0) + 1; } return ig.apply(this, arguments); };
  const gid = CanvasRenderingContext2D.prototype.getImageData; A.cv = {};
  CanvasRenderingContext2D.prototype.getImageData = function (x, y, w, h) { const t = performance.now(); try { return gid.apply(this, arguments); } finally { if (A.on) { const k = (this.canvas.__st || '?') + ' ' + this.canvas.width + 'x' + this.canvas.height, e = A.cv[k] || (A.cv[k] = [0, 0, 0]); const d = performance.now() - t; e[0]++; e[1] += d; if (d > e[2]) e[2] = d; } } };
  try { A.rayRead = ThreeRenderer.bvhWhy || (ThreeRenderer.hq.dev.bvhWhy); if (A.rayRead) A.rayRead(true); } catch (e) {}
  /* CENSUS=1: every draw the page asks for one by one, by pass, owner and look */
  A.cen = {}; A.pic = 0; const dr = B.draw, rs = R._renderScene; let pass = '';
  R._renderScene = function (sc, cam) { const was = pass; pass = sc.isQuadMesh ? 'post' : this._ew_sideRender ? 'mask L' + cam.layers.mask : sc.overrideMaterial ? 'shadow' : 'scene'; if (pass === 'scene') A.pic++; try { return rs.apply(this, arguments); } finally { pass = was; } };
  B.draw = function (ro) { if (A.on && A.census) { const o = ro.object; let q = o, n = ''; for (let i = 0; q && i < 9; i++, q = q.parent) { if (q.name && !/^(mesh|node|Object|Scene$)/.test(q.name)) n = n ? (n + ' < ' + q.name) : q.name; }
    if (!n) n = '-'; const ks = Object.keys(o).filter(x => /^_ew|^_hq|^_occ/.test(x)).slice(0, 5).join(','), pn = o.parent ? o.parent.type + '#' + o.parent.children.length : '';
    const k = (R._currentRenderBundle ? 'REC ' : '') + pass + ' | ' + n.slice(0, 80) + (o._ew_silhouette ? ' TWIN' : '') + (/^(ew scene|-)$/.test(n) ? ' {' + ks + '} in ' + pn + ' ' + (o.geometry.type || '') + ' lay' + o.layers.mask + ' ro' + o.renderOrder : '') + ' | ' + ro.material.type.replace('NodeMaterial', '') + (ro.material.transparent ? ' tr' : '') + (o.isInstancedMesh ? ' x' + o.count : o.isPoints ? ' pts' : '');
    A.cen[k] = (A.cen[k] || 0) + 1; } return dr.apply(this, arguments); };
  A.on = true; return [typeof c, typeof d, typeof ig].join(); };
(async () => {
  const browser = await require(REPO + '/probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/EW BUILD|device lost|not compatible/i.test(t)) console.log('CON', t.slice(0, 200)); });
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=webgpu' + (process.env.Q ? '&' + process.env.Q : ''), { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} }); await sleep(2000);
  if (process.env.PRE) await page.evaluate(process.env.PRE);
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(2000);
  const PICK = () => page.evaluate((id) => { let mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi < 0) mi = MS_MAP_LIST.findIndex(x => String(x.modeId || x.id) === id + '_delta'); if (mi < 0) throw new Error('no such map: ' + id); _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  await PICK();
  /* the arena's own room is surveyed first and the confirm calls itself back; started before that, the match plays the bare block board, not his fight */
  { let g = null; for (let i = 0; i < 60; i++) { await sleep(1000); g = await page.evaluate((id) => { const a = hqArenaOf(id) || hqArenaOf(id + '_delta'); return { map: activeGameMode, ready: a ? !!a.ready : 'no room', failed: !!(a && a.failed) }; }, MAP); if ((g.map === MAP || g.map === MAP + '_delta') && g.ready) break; if (i % 12 === 11) await PICK(); } console.log('arena', JSON.stringify(g)); }
  await sleep(2500);
  const RACES = (process.env.RACES || '').split('/').map(t => t.split(',').map(x => x.trim()).filter(Boolean));   // both parties: race[:gender],… / race[:gender],…
  const START = (P) => { const pm = GAME.state.partyMeta; P.forEach((L, s) => { if (L.length) { pm[s + 1] = pm[s + 1] || []; L.forEach((r, i) => { const q = r.split(':'); pm[s + 1][i] = Object.assign({}, pm[s + 1][i], { race: q[0], gender: q[1] || 'male' }); delete pm[s + 1][i].customSpells; delete pm[s + 1][i].appearance; }); } }); try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START, RACES));
  { let ok = 0; for (let i = 0; i < 150 && ok < 4; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START, RACES); } } }
  /* the loading card covers a plain board: the arena's own room stands only once the card has gone, and a count made before that is of another fight */
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis); };
  { const at = Date.now(); let i = 0; for (; i < 240; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; await sleep(1000); }
    console.log('card gone after', Math.round((Date.now() - at) / 1000) + ' s', await page.evaluate(() => { let n = 0; ThreeRenderer.hq.dev.scene().traverse(() => n++); const m = ThreeRenderer.terrainMergeStats(); return JSON.stringify({ map: activeGameMode, objects: n, tiles: m.tiles, folded: m.folded, out: m.out, wantedMap: MS_MAP_LIST[_msSelectedMap] && MS_MAP_LIST[_msSelectedMap].modeId }); })); }
  await sleep(6000);
  const cdp = await ctx.newCDPSession(page);
  console.log('hook', await page.evaluate(HOOK));
  await page.evaluate(() => { GAME.state.controllers = { 1: CTRL.AI, 2: CTRL.AI }; try { maybeTriggerComputerTurn(); } catch (e) {} });
  if (process.env.EVAL) console.log('eval', await page.evaluate(process.env.EVAL));
  if (process.env.CENSUS) await page.evaluate(() => { __A.census = true; });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); 
  const tP = await page.evaluate(() => performance.now()); await cdp.send('Profiler.start');
  for (let i = 0, was = null; i < SECS; i += 10) { await sleep(10000); if (!process.env.CENSUS) continue;
    const c = await page.evaluate(() => { const o = {}; for (const k in __A.cen) { const p = k.split(' | ')[0]; o[p] = (o[p] || 0) + __A.cen[k]; } return [__A.pic, o]; }); const n = c[0] - (was ? was[0] : 0);
    console.log('at ' + (i + 10) + ' s, ' + n + ' pictures, draws a picture: ' + Object.entries(c[1]).map(x => x[0] + ' ' + ((x[1] - (was && was[1][x[0]] || 0)) / Math.max(1, n)).toFixed(0)).join(' · ')); was = c;
    if (i + 20 >= SECS && i + 10 < SECS) { await page.evaluate(() => { __A.cen = {}; __A.pic = 0; }); was = null; } }   // (the lists below: the last ten seconds)
  const prof = (await cdp.send('Profiler.stop')).profile;
  if (process.env.PROFILE) require('fs').writeFileSync(process.env.PROFILE, JSON.stringify(prof));
  if (process.env.READ) console.log('READ', await page.evaluate(process.env.READ));
  const R = await page.evaluate(() => { const A = window.__A; A.on = false; const m = {}; A.live.forEach(v => { m[v] = (m[v] || 0) + 1; }); const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
    return { round: GAME.state.round, units: GAME.state.units.filter(u => u.hp > 0).length, winner: GAME.state.winner, timers: A.timers.sort((a, b) => b[0] - a[0]).slice(0, 30), nT: A.timers.length, frames: A.frames.sort((a, b) => b[0] - a[0]).slice(0, 25), nF: A.frames.length, sync: top(A.pipes.sync, 25), async: top(A.pipes.async, 25), live: top(m, 30), cv: Object.entries(A.cv).map(x => [x[0], x[1][0], Math.round(x[1][1]), Math.round(x[1][2])]).sort((a, b) => b[2] - a[2]).slice(0, 20), ray: A.rayRead ? A.rayRead() : null, geo: top(A.geo, 25) }; });
  const list = (h, L) => { console.log('== ' + h); L.forEach(x => console.log('  ' + JSON.stringify(x))); };
  if (process.env.CENSUS) { const c = await page.evaluate(() => [__A.cen, __A.pic, GAME.state.units.map(u => u.race).join()]), P = {}; console.log('pictures', c[1], c[2]); const L = Object.entries(c[0]); L.forEach(([k, n]) => { const p = k.split(' | ')[0]; P[p] = (P[p] || 0) + n; });
    console.log('== draws a picture by pass'); Object.entries(P).sort((a, b) => b[1] - a[1]).forEach(x => console.log('  ' + (x[1] / c[1]).toFixed(1) + '  ' + x[0])); console.log('== the most'); L.sort((a, b) => b[1] - a[1]).slice(0, +(process.env.CENSUS_N || 70)).forEach(x => console.log('  ' + (x[1] / c[1]).toFixed(2) + '  ' + x[0])); }
  console.log('round', R.round, 'alive', R.units, 'winner', R.winner);
  list('timers 25 ms+ (' + R.nT + ')', R.timers); list('frames 60 ms+ (' + R.nF + ')', R.frames); list('pipelines made IN the frame', R.sync); list('pipelines made off the frame', R.async); list('pictures alive, made since the hook', R.live); list('canvases read back [who, times, ms, worst]', R.cv); if (R.ray) { console.log('rays', JSON.stringify(R.ray.stat)); list('what the sight rays walked', R.ray.rows.slice(0, 25)); }
  list('shapes sent to the card', R.geo);
  /* what the long frames and timers were spent on: whole time by function inside each */
  const byId = new Map(prof.nodes.map(n => [n.id, n])), par = new Map(); prof.nodes.forEach(n => (n.children || []).forEach(c => par.set(c, n.id)));
  const nm = n => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + (n.callFrame.lineNumber + 1);
  let t = tP; const at = prof.samples.map((s, i) => { t += prof.timeDeltas[i] / 1000; return t; });
  for (const [ms, t0, what] of R.frames.slice(0, 10).concat(R.timers.slice(0, 8))) { const w = {}; let n = 0; at.forEach((x, i) => { if (x < t0 || x > t0 + ms) return; const d = prof.timeDeltas[i] / 1000; n += d; const seen = new Set(); for (let q = prof.samples[i]; q !== undefined; q = par.get(q)) { const k = nm(byId.get(q)); if (!seen.has(k)) { seen.add(k); w[k] = (w[k] || 0) + d; } } });
    console.log('LONG ' + ms + ' ms ' + what + '\n     ' + Object.entries(w).filter(x => x[1] > ms * 0.12).sort((a, b) => b[1] - a[1]).slice(2, 22).map(x => x[0] + ' ' + Math.round(x[1])).join(' > ')); }
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
