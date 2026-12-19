// playtest_meter.js — THE FRAME METER's probe (2026-12-15, master plan job 01). Repo-only dev tooling.
// Checks that the FPS counter, F3, the dip history and THE PERF BEACON all read ONE count of drawn pictures
// (three-renderer.js THE FRAME METER), against a count the probe keeps by itself.
//
//   node playtest_meter.js --clock
//       The isolated clock check (no browser, no GPU): the meter's own code, cut out of three-renderer.js, run on a mock clock
//       behind the battle's cap gate. 10 s at 120 Hz / 60 Hz x cap 30 / 60 / off (120 Hz + cap 30 must read 300 pictures,
//       1,200 callbacks, 900 cap skips), a whole-millisecond clock (the limiter's 50 / 17 / 33 beat must SHOW, as "late"),
//       a 3.5 s visible stall (kept, listed), the same pause with the tab hidden (left out, counted), the walk's load-card hold.
//   node playtest_meter.js [--secs=10] [--map=prebuilt_training] [--caps=0,60,30]          (needs `npm start`)
//       A VS CPU match standing still: for each cap, F3 closed then open, a window of --secs: the screen's refreshes and the
//       pictures the probe counted itself (its own rAF chain; a refresh in which the game's main draw ran) beside the meter's
//       callbacks / pictures / cap skips, the Video counter's text, F3's FPS and THE PERF BEACON's line. Then a 3.5 s freeze
//       with the tab showing and a 3.5 s pause with the tab hidden.
//   node playtest_meter.js --walk[=<room>] [--secs=10]                                    (needs `npm start`)
//       A walked room: the load (held callbacks, the 'load' phase), then windows with the cap saved at 30 and off.
//       Add --pace (job 02): the draw swapped for nothing so the callbacks come at the screen's rate, W held 3 s at each cap:
//       the same distance at off / 60 / 30, and at 30 half the callbacks are cap skips.
//   EW_PROBE_GL=webgpu|firefox as in probe-fast.js. The cloud's frame RATE says nothing; the COUNTS agreeing is the check.
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, sleep = ms => new Promise(r => setTimeout(r, ms));
const flags = process.argv.slice(2).filter(a => a.startsWith('--'));
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };

/* ── the isolated clock check ─────────────────────────────────────────────────────────────────────────── */
function clock() {
  const src = fs.readFileSync(path.join(REPO, 'three-renderer.js'), 'utf8');
  const blk = src.slice(src.indexOf('/*EW-FM-BEGIN*/'), src.indexOf('/*EW-FM-END*/'));
  if (blk.length < 500) { console.log('THE FRAME METER block was not found in three-renderer.js'); process.exit(1); }
  const pace = src.slice(src.indexOf('/*EW-FP-BEGIN*/'), src.indexOf('/*EW-FP-END*/'));
  if (pace.length < 300) { console.log('THE PACE block was not found in three-renderer.js'); process.exit(1); }
  function world() {
    const W = { now: 1000, vis: 'visible', lis: null, room: 'r1', loading: false };
    const ctx = { performance: { now: () => W.now }, document: { addEventListener: (t, f) => { W.lis = f; }, get visibilityState() { return W.vis; } },
      MessageChannel: function () { this.port1 = {}; this.port2 = { postMessage() {} }; }, Date, Math, Array, Float32Array, Float64Array, Uint8Array,
      _fmRoom: (l) => l === 'walk' ? W.room : '', _fmLoading: () => W.loading, _fmReadyAt: () => 0 };
    vm.createContext(ctx);
    vm.runInContext(blk + '\n' + pace + '\nthis.api = { _fm, _fmBegin, _fmSkip, _fmPicture, _fmFail, _fmEnd, _fmHz, _fmTarget, _fmSnap, _fmStats, _fp, _fpGate, _fpReset };', ctx);
    W.m = ctx.api; return W;
  }
  /* THE PACE (job 02): the game's own gate, cut out of three-renderer.js (`_fpGate`), the fight's and the walk's. `--old` runs the
     limiter it replaced (the fight's only), to show the before. */
  const OLD = flag('old', false);
  const oldGate = (G, now, cap) => { if (cap > 0) { if (now < G.due) return false; G.due += 1000 / cap; if (now - G.due > 250) G.due = now + 1000 / cap; } return true; };
  function run(W, o) {
    const m = W.m, G = { due: 0 }, step = 1000 / o.hz, t00 = W.now, n = Math.round(o.secs * o.hz);
    for (let k = 0; k < n; k++) {
      let t = t00 + k * step;
      if (o.stallAt != null && k * step >= o.stallAt) t += o.stallMs;
      if (o.hideAt != null && k * step >= o.hideAt) { if (!W.hid) { W.hid = 1; W.now = t00 + o.hideAt; W.vis = 'hidden'; W.lis(); W.now += o.hideMs; W.vis = 'visible'; W.lis(); } t += o.hideMs; }
      if (o.hitchAt != null && k * step >= o.hitchAt) t += o.hitchMs;   // one long frame: every later refresh is on the screen's grid again
      if (o.jit) t += o.jit * Math.sin(k * 12.9898) ;                    // a callback's time off the refresh by up to +-jit ms
      if (o.round) t = Math.round(t);
      const cap = o.capAt != null && k * step >= o.capAt ? o.cap2 : o.cap;
      W.now = t; m._fmBegin(t, o.loop || 'battle');
      let drew = true;
      if (o.loop === 'walk') {
        if (o.holdTo != null && k * step < o.holdTo) { m._fpReset(); if ((k % o.hz) !== 0) { m._fmSkip('hold'); drew = false; } }   // (the card is up: the load is never capped)
        else if (!OLD && !m._fpGate('walk', t, cap)) { m._fmSkip('cap'); drew = false; }
      }
      else if (OLD ? !oldGate(G, t, cap) : !m._fpGate('battle', t, cap)) { m._fmSkip('cap'); drew = false; }
      if (drew) { m._fmPicture(); if (o.gaps) { if (o.gaps.last) o.gaps.push(t - o.gaps.last); o.gaps.last = t; } }
      m._fmEnd(false);
    }
    W.now = t00 + n * step + (o.stallMs || 0) + (o.hideMs || 0);
  }
  const report = (name, W, loop, cap) => {
    const m = W.m, M = m._fm, hz = m._fmHz(), tgt = m._fmTarget(loop, cap, hz), S = m._fmStats(W.t, tgt), so = S.iv.slice().sort((a, b) => a - b), n = so.length, s1 = m._fmSnap(), d = i => s1[i] - W.base[i];
    const r = { cb: d(0), pic: d(1), cap: d(2), hold: d(3), worst: n ? Math.round(so[n - 1]) : 0, mid: n ? so[n >> 1] : 0, late: S.miss, hidN: M.hidN, hidMs: Math.round(M.hidMs), stalls: M.stalls.map(x => x.ms + ' ms ' + x.ph + (x.holds ? ' (' + x.holds + ' held)' : '')) };
    console.log(name.padEnd(44) + ' refreshes ' + String(r.cb).padStart(4) + ' · pictures ' + String(r.pic).padStart(4) + ' · cap skips ' + String(r.cap).padStart(3) + ' · held ' + String(r.hold).padStart(3) + ' · screen ~' + hz + ' Hz · target ' + tgt.toFixed(1) + ' ms · settled gaps ' + n + ', middle ' + r.mid.toFixed(1) + ', worst ' + r.worst + ' ms · late ' + r.late + ' · load pictures ' + S.ph[1][0] + ' · hidden ' + r.hidN + 'x ' + r.hidMs + ' ms' + (r.stalls.length ? ' · long gaps: ' + r.stalls.join(', ') : ''));
    return r;
  };
  let bad = 0; const want = (c, msg) => { if (!c) { bad++; console.log('   FAIL: ' + msg); } };
  const fresh = (hz, cap, loop) => { const w = world(); run(w, { hz, cap, secs: 8, loop }); w.base = w.m._fmSnap(); w.t = w.now; return w; };   // 8 s of play first: the window is settled
  let W, r;
  for (const [hz, cap, pics] of [[120, 30, 300], [120, 60, 600], [120, 0, 1200], [60, 30, 300], [60, 60, 600], [60, 0, 600]]) {
    W = fresh(hz, cap); run(W, { hz, cap, secs: 10 }); r = report(hz + ' Hz, cap ' + (cap || 'off') + ', 10 s', W, 'battle', cap);
    want(r.cb === hz * 10 && r.pic === pics && r.cap === hz * 10 - pics, 'wanted ' + hz * 10 + ' refreshes, ' + pics + ' pictures, ' + (hz * 10 - pics) + ' skips');
  }
  /* THE PACE: 300 pictures in 10 s at a 30 cap, 33 to 34 ms apart, none late: on an exact clock, a whole-millisecond clock, 60 and 120 Hz, a jittery callback */
  const span = (g) => { let lo = 1e9, hi = 0; for (const v of g) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
  for (const [hz, name, extra] of [[60, '60 Hz on a whole-ms clock, cap 30', { round: true }], [120, '120 Hz on a whole-ms clock, cap 30', { round: true }], [60, '60 Hz, callbacks +-2 ms off, cap 30', { jit: 2 }], [59.94, '59.94 Hz screen, cap 30', {}]]) {
    W = fresh(hz, 30); const g = []; run(W, Object.assign({ hz, cap: 30, secs: 10, gaps: g }, extra)); r = report(name, W, 'battle', 30); const sp = span(g);
    if (OLD) continue;
    want(Math.abs(r.pic - 300) <= 1 && r.late === 0 && sp[0] >= (extra.jit ? 29 : 32.9) && sp[1] <= (extra.jit ? 38 : 34.1), 'wanted 300 pictures 33 to 34 ms apart, none late; got ' + r.pic + ', gaps ' + sp[0].toFixed(1) + ' to ' + sp[1].toFixed(1) + ' ms, late ' + r.late);
  }
  if (!OLD) {
    /* the six exact cases above must also have no late picture and no gap off the cap's */
    for (const [hz, cap] of [[120, 30], [60, 30], [120, 60]]) { W = fresh(hz, cap); const g = []; run(W, { hz, cap, secs: 10, gaps: g }); const sp = span(g), P = 1000 / cap; want(sp[0] > P - 0.5 && sp[1] < P + 0.5, hz + ' Hz cap ' + cap + ': every gap ' + P.toFixed(1) + ' ms, got ' + sp[0].toFixed(1) + ' to ' + sp[1].toFixed(1)); }
    /* a cap at the screen's rate skips nothing, even when the screen is a hair faster or slower than the cap */
    for (const hz of [59.94, 60.05]) { W = fresh(hz, 60); run(W, { hz, cap: 60, secs: 10 }); r = report(hz + ' Hz screen, cap 60', W, 'battle', 60); want(r.cap === 0 && r.late === 0, 'a 60 cap on a ' + hz + ' Hz screen must skip nothing'); }
    /* a rate the cap does not divide: 144 Hz, cap 60 = 600 pictures in 10 s, two or three refreshes apart */
    { W = fresh(144, 60); const g = []; run(W, { hz: 144, cap: 60, secs: 10, gaps: g }); r = report('144 Hz, cap 60', W, 'battle', 60); const sp = span(g); want(Math.abs(r.pic - 600) <= 2 && sp[0] > 13.5 && sp[1] < 21.5, '144 Hz cap 60: 600 pictures 13.9 or 20.8 ms apart; got ' + r.pic + ', ' + sp[0].toFixed(1) + ' to ' + sp[1].toFixed(1)); }
    /* A 100 MS HITCH: the long gap, then full gaps again; never a short one (the old limiter drew the next two refreshes 17 ms apart) */
    for (const hz of [60, 120]) { W = fresh(hz, 30); const g = []; run(W, { hz, cap: 30, secs: 10, gaps: g, round: true, hitchAt: 5000, hitchMs: 100 }); r = report(hz + ' Hz, cap 30, one 100 ms hitch', W, 'battle', 30); const sp = span(g), longs = g.filter(v => v > 42).length;
      want(sp[0] >= 32.9 && longs === 1 && sp[1] >= 100 && sp[1] < 140, 'after a hitch: one long gap, no gap under 33 ms; got shortest ' + sp[0].toFixed(1) + ', ' + longs + ' long, longest ' + sp[1].toFixed(1)); }
    /* a cap change in the middle (30 -> 60): the next callback draws, then the new cap's gaps */
    { W = fresh(60, 30); const g = []; run(W, { hz: 60, cap: 30, cap2: 60, capAt: 5000, secs: 10, gaps: g }); r = report('60 Hz, cap 30 then 60 at 5 s', W, 'battle', 60); const sp = span(g); want(r.pic === 450 && sp[0] > 16 && sp[1] < 34, 'cap 30 -> 60: 150 + 300 pictures, no gap over 33.4 ms; got ' + r.pic + ', ' + sp[0].toFixed(1) + ' to ' + sp[1].toFixed(1)); }
    /* back from a hidden tab at a 30 cap: the first callback draws, then full gaps */
    { W = fresh(60, 30); const g = []; run(W, { hz: 60, cap: 30, secs: 10, gaps: g, hideAt: 5000, hideMs: 3500 }); r = report('60 Hz, cap 30, 3.5 s hidden', W, 'battle', 30); const short = g.filter(v => v < 32.9).length; want(r.late === 0 && short === 0 && r.hidN === 1, 'after a hidden tab: no late picture, no short gap; got late ' + r.late + ', short ' + short); }
  }
  W = fresh(60, 0); run(W, { hz: 60, cap: 0, secs: 10, stallAt: 5000, stallMs: 3500 }); r = report('60 Hz, cap off, a 3.5 s freeze (tab showing)', W, 'battle', 0);
  want(r.worst >= 3500 && r.worst < 3530 && r.stalls.length === 1 && r.hidN === 0, 'the freeze must be the worst gap and be listed');
  W = fresh(60, 0); run(W, { hz: 60, cap: 0, secs: 10, hideAt: 5000, hideMs: 3500 }); r = report('60 Hz, cap off, 3.5 s with the tab hidden', W, 'battle', 0);
  want(r.worst < 20 && r.hidN === 1 && r.hidMs === 3500 && !r.stalls.length, 'the hidden pause must be left out and counted');
  /* Firefox does not park a hidden tab's loop: it runs it 1 s apart, then 2, 4 ... 512 s (12-18, mondo's F3: "worst 482347 ms") */
  W = fresh(60, 0, 'walk'); W.vis = 'hidden'; W.lis();
  { const m = W.m, h0 = W.now; let d = 1000; while (d <= 512000) { W.now += d; m._fmBegin(W.now, 'walk'); m._fmPicture(); m._fmEnd(false); d *= 2; } W.now += 2000; W.vis = 'visible'; W.lis(); W.hidSpan = W.now - h0; }
  run(W, { hz: 60, cap: 0, secs: 10, loop: 'walk' }); r = report('17 min hidden, Firefox still calls 10 times', W, 'walk', 0);
  want(r.worst < 20 && r.pic === 600 && r.cb === 610 && r.hidN === 1 && r.hidMs === W.hidSpan && !r.stalls.length && W.m._fm.skHid === 10, 'a callback behind a hidden tab is no picture and leaves no gap');
  /* a page too slow for the screen is only given its own rate: the screen is still the fastest rate it was ever given */
  W = fresh(60, 0, 'walk'); run(W, { hz: 4, cap: 0, secs: 80, loop: 'walk' }); W.t = W.now - 60000; r = report('60 Hz screen, the page down to 4 a second', W, 'walk', 0);
  want(W.m._fmHz() === 60 && r.late === 240 && r.mid === 250, 'the screen stays 60 Hz and every 250 ms picture is late');
  W = fresh(60, 30, 'walk'); W.loading = true; run(W, { hz: 60, cap: 30, secs: 4, loop: 'walk', holdTo: 4000 }); W.loading = false; run(W, { hz: 60, cap: 30, secs: 6, loop: 'walk' });
  r = report('walk, cap 30, 4 s card hold + 6 s', W, 'walk', 30);
  if (OLD) want(r.cap === 0 && r.hold === 236 && r.worst < 20, 'the old walk has no cap skips');
  else want(r.cap === 180 && r.pic === 184 && r.hold === 236 && r.late === 0 && r.worst < 34, 'THE PACE: the walk obeys the cap once its card is down (180 pictures, 180 skips in 6 s), never under the card (4 pictures, 236 held)');
  console.log(bad ? bad + ' CHECK(S) FAILED' : 'CLOCK CHECK: ALL PASSED');
  process.exit(bad ? 1 : 0);
}
if (flag('clock', false)) clock();

/* ── the browser checks ───────────────────────────────────────────────────────────────────────────────── */
const SECS = Number(flag('secs', 10)), MAP = String(flag('map', 'prebuilt_training'));
/* the probe's OWN count: a rAF chain of its own = the screen's refreshes; a refresh in which the game's main draw was called = a picture */
const OWN = () => {
  const O = window.__mt = { cb: 0, pic: 0, drew: false, on: true };
  const raf = window.__ewRawRaf || window.requestAnimationFrame.bind(window);
  const wrap = (obj, k) => { const f = obj && obj[k]; if (typeof f !== 'function' || f.__mt) return; const g = function () { O.drew = true; return f.apply(this, arguments); }; g.__mt = true; obj[k] = g; };
  try { wrap(ThreePost, 'render'); wrap(ThreePost, 'renderScene'); } catch (e) {}
  try { const r = ThreeRenderer.hq.dev.renderer(); const f = r.render; if (!f.__mt) { const g = function (sc) { if (sc && sc.isScene && (sc === O.main || sc === O.main2)) O.drew = true; return f.apply(this, arguments); }; g.__mt = true; r.render = g; } } catch (e) {}
  try { O.main = ThreeRenderer.hq.dev.scene(); } catch (e) {} try { O.main2 = ThreeRenderer.hq.dev.hqScene(); } catch (e) {}
  const tick = () => { if (!O.on) return; O.cb++; if (O.drew) { O.pic++; O.drew = false; } raf(tick); };
  raf(tick);
};
const READ = (ms) => { const m = ThreeRenderer.frameMeter(ms), O = window.__mt, c = document.getElementById('ewFpsCounter'), L = ThreeRenderer.perfLens.isOpen() ? ThreeRenderer.perfLens.snapshot() : null;
  return { own: [O.cb, O.pic], m: [m.callbacks, m.pictures, m.capSkips, m.holds, m.lab, m.noPicture, m.failed], hz: m.hz, tgt: m.targetMs, mode: m.mode, win: m.window || null, counter: c ? c.textContent : '', f3: L ? [L.fps, L.frameMs, L.fm] : null, stalls: m.stalls, hid: [m.hidden, m.hiddenMs] }; };
const row = (label, a, b) => {
  const d = (x, i) => b[x][i] - a[x][i], w = b.win || {};
  const s = label.padEnd(26) + ' probe: ' + String(d('own', 0)).padStart(4) + ' refreshes, ' + String(d('own', 1)).padStart(4) + ' pictures | meter: ' + String(d('m', 0)).padStart(4) + ' callbacks, ' + String(d('m', 1)).padStart(4) + ' pictures, cap skips ' + d('m', 2) + ', held ' + d('m', 3) + ', other ' + (d('m', 4) + d('m', 5)) + ', failed ' + d('m', 6)
    + ' | settled ' + (w.settled | 0) + ' gaps, ' + (w.fps || 0).toFixed(1) + ' FPS, middle ' + (w.mid || 0).toFixed(1) + ' ms, worst ' + Math.round(w.worst || 0) + ' ms, late ' + (w.late | 0) + ' | counter "' + b.counter + '"' + (b.f3 ? ' | F3 FPS ' + b.f3[0].toFixed(1) + ', gap ' + b.f3[1].toFixed(1) + ' ms' : '') + ' | ' + b.mode + ', ~' + b.hz + ' Hz, target ' + (b.tgt || 0).toFixed(1) + ' ms';
  console.log(s);
  return { ownPic: d('own', 1), pic: d('m', 1), ownCb: d('own', 0), cb: d('m', 0) };
};
(async () => {
  const pw = require(path.join(REPO, 'node_modules/playwright')), fast = require('./probe-fast.js');
  const browser = await fast.launch(pw.chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: Number(flag('w', 640)), height: Number(flag('h', 360)) }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ew_cinematicActionCam', '0'); localStorage.setItem('ew_fpsCounter', '1'); } catch (e) {} });
  const page = await ctx.newPage(), posts = [];
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 200)));
  page.on('request', (rq) => { try { if (rq.url().indexOf('/api/perf') >= 0) posts.push(String(rq.postData() || '')); } catch (e) {} });
  page.on('console', m => { const t = m.text(); if (/EW BUILD|STALE|MISMATCH/.test(t)) console.log('CON', t.slice(0, 200)); });
  const GPUQ = process.env.EW_PROBE_GL === 'webgpu' || process.env.EW_PROBE_GL === 'firefox' ? 'ew_gpu=webgpu' : '';
  const WALK = flag('walk', false);
  let bad = 0; const want = (c, msg) => { if (!c) { bad++; console.log('   FAIL: ' + msg); } };
  const window10 = async (label) => { await sleep(1500); const a = await page.evaluate(READ, 0); await sleep(SECS * 1000); const b = await page.evaluate(READ, SECS * 1000); const r = row(label, a, b);
    want(Math.abs(r.ownPic - r.pic) <= 1, 'the meter\'s pictures (' + r.pic + ') are not the probe\'s (' + r.ownPic + ')'); want(Math.abs(r.ownCb - r.cb) <= 2, 'the meter\'s callbacks (' + r.cb + ') are not the screen\'s refreshes (' + r.ownCb + ')'); return b; };
  if (WALK) {
    const room = WALK === true ? 'central_egress' : String(WALK);
    await page.goto('http://localhost:3000/?hq&nomenu3d' + (GPUQ ? '&' + GPUQ : ''), { waitUntil: 'commit', timeout: 60000 });
    for (let i = 0; i < 150; i++) { if (await page.evaluate(() => typeof window._hqEnter === 'function' && typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq).catch(() => false)) break; await sleep(800); }
    await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
    const rdy = await fast.roomReady(page, { timeout: Number(flag('wait', 300000)) });
    const ld = await page.evaluate(() => ThreeRenderer.frameMeter(600000));
    console.log('THE LOAD of ' + room + (rdy.ok ? '' : ' (ROOM NOT READY)') + ': ' + ld.callbacks + ' callbacks, ' + ld.pictures + ' pictures, held ' + ld.holds + ', other ' + ld.noPicture + ', failed ' + ld.failed + ' · phases ' + JSON.stringify(ld.window.phases) + ' · long gaps ' + JSON.stringify(ld.stalls.map(x => [x.ms, x.ph, x.holds])));
    await page.evaluate(() => { for (const id of ['hqLoad', 'hqPrompt', 'hqStrip', 'hqToast']) { const h = document.getElementById(id); if (h) h.style.display = 'none'; } });
    await sleep(4000); await page.evaluate(OWN);
    for (const cap of [30, 0]) { await page.evaluate((c) => ThreeRenderer.setFpsCap(c), cap); await window10('walk, cap ' + (cap || 'off') + ' saved'); }
    const m = await page.evaluate(() => ThreeRenderer.frameMeter());
    console.log('THE WALK OBEYS THE CAP since THE PACE (job 02): cap skips ' + m.capSkips + ' (the cloud draws under 30 a second, so 0 here is right: see --pace)');
    if (flag('pace', false)) {
      /* THE PACE in a real browser: the cloud's software GPU is the 2 FPS, the frame's own work is not, so the probe swaps the draw for
         nothing and the walk's callbacks come at the screen's rate. Then: W held for 3 s from the same spot at each cap. The distance must
         be the same (the walker moves by the clock, not by the picture), and at a 30 cap half the callbacks are cap skips. */
      await page.evaluate(() => { const r = ThreeRenderer.hq.dev.renderer(); r.render = function () {}; if (r.renderAsync) r.renderAsync = async function () {}; for (const k of ['render', 'renderScene']) if (typeof ThreePost !== 'undefined' && typeof ThreePost[k] === 'function') ThreePost[k] = function () {}; });
      const p0 = await page.evaluate(() => { const R = ThreeRenderer.hq.dev.rideRaw(); return { x: R.pl.x, z: R.pl.z, y: R.pl.y }; }), sp = {};
      for (const cap of [0, 60, 30, 0, 30, 60]) {
        await page.evaluate(([c, p]) => { ThreeRenderer.setFpsCap(c); const R = ThreeRenderer.hq.dev.rideRaw(); R.pl.x = p.x; R.pl.z = p.z; R.pl.y = p.y; R.pl.vy = 0; }, [cap, p0]); await sleep(1200);
        const r = await page.evaluate(() => new Promise(res => { const R = ThreeRenderer.hq.dev.rideRaw(), a = ThreeRenderer.frameMeter(), x0 = R.pl.x, z0 = R.pl.z, t0 = performance.now(); R.keys.w = true;
          setTimeout(() => { const t1 = performance.now(); R.keys.w = false; const b = ThreeRenderer.frameMeter(3000), w = b.window || {}; res({ ms: t1 - t0, d: Math.hypot(R.pl.x - x0, R.pl.z - z0), cb: b.callbacks - a.callbacks, pic: b.pictures - a.pictures, skip: b.capSkips - a.capSkips, mid: w.mid || 0, worst: w.worst || 0, late: w.late | 0 }); }, 3000); }));
        const v = r.d / r.ms * 1000; (sp[cap] = sp[cap] || []).push(v);
        console.log('walk, cap ' + String(cap || 'off').padStart(3) + ' · W held ' + Math.round(r.ms) + ' ms: ' + r.d.toFixed(2) + ' squares = ' + v.toFixed(3) + ' a second · callbacks ' + r.cb + ', pictures ' + r.pic + ', cap skips ' + r.skip + ' · middle gap ' + r.mid.toFixed(1) + ' ms, worst ' + Math.round(r.worst) + ' ms, late ' + r.late);
        if (cap === 30) want(r.cb > 150 ? Math.abs(r.pic - 90) <= 3 && r.skip >= 80 : true, 'at a 30 cap on a 60 Hz loop: 90 pictures in 3 s, the rest cap skips');
      }
      const all = [].concat(sp[0], sp[60], sp[30]), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
      console.log('WALKING SPEED at off / 60 / 30: ' + lo.toFixed(3) + ' to ' + hi.toFixed(3) + ' squares a second'); want(lo > 0.5 && (hi - lo) / hi < 0.04, 'the walking speed must not change with the cap');
    }
  } else {
    await page.goto('http://localhost:3000/?nomenu3d' + (GPUQ ? '&' + GPUQ : ''), { waitUntil: 'load', timeout: 180000 });
    for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
    await sleep(4000);
    await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(2500);
    await page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
    await sleep(2500);
    for (let i = 0; i < 90; i++) { const aw = await page.evaluate((id) => { try { const a = (typeof window.hqArenaOf === 'function') ? window.hqArenaOf(id) : null; return !a ? 'none' : a.ready ? 'ready' : a.failed ? 'failed' : 'wait'; } catch (e) { return 'err'; } }, MAP); if (aw !== 'wait') break; await sleep(1000); }
    const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
    console.log('start', await page.evaluate(START));
    { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START); } } }
    const mode0 = await page.evaluate(() => ThreeRenderer.frameMeter().mode);
    await page.evaluate(() => { window.__ctl = Object.assign({}, GAME.state.controllers); });
    const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
    for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; await sleep(1000); }
    await sleep(Number(flag('settle', 12000)));
    console.log('MATCH ON · mode at the start "' + mode0 + '" · build ' + JSON.stringify(await page.evaluate(() => window.EW_BUILD || null)).slice(0, 160));
    want(mode0 === 'battle cpu', 'a VS CPU match must read "battle cpu", read "' + mode0 + '"');
    const st0 = await page.evaluate(() => ThreeRenderer.frameMeter(600000));
    console.log('THE MATCH\'S START: phases ' + JSON.stringify(st0.window.phases) + ' · long gaps ' + JSON.stringify(st0.stalls.map(x => [x.ms, x.ph, x.loop])));
    /* --pace (job 02): the draw swapped for nothing, so the fight's callbacks come at the screen's rate and the cap has something to skip */
    if (flag('pace', false)) await page.evaluate(() => { const r = ThreeRenderer.hq.dev.renderer(); r.render = function () {}; if (r.renderAsync) r.renderAsync = async function () {}; for (const k of ['render', 'renderScene']) if (typeof ThreePost !== 'undefined' && typeof ThreePost[k] === 'function') ThreePost[k] = function () {}; });
    await page.evaluate(OWN);
    for (const cap of String(flag('caps', '0,60,30')).split(',').map(Number)) for (const f3 of [false, true]) {
      await page.evaluate(([c, f]) => { ThreeRenderer.setFpsCap(c); ThreeRenderer.setFpsCounter(true); ThreeRenderer.perfLens.toggle(f); }, [cap, f3]);
      await window10('cap ' + (cap || 'off') + ', F3 ' + (f3 ? 'open' : 'closed'));
    }
    /* F3's own text + the beacon's line, cap 30, F3 open */
    const txt = await page.evaluate(() => ThreeRenderer.perfLens.text());
    console.log('F3 TEXT (the lines the meter feeds):\n' + txt.split('\n').filter(l => /^(PERF LENS|FPS |Pictures|Target|Steadiness|  worst gap|Kept out|Long gaps|Left out|Dips this session)/.test(l)).map(l => '   ' + l.slice(0, 420)).join('\n'));
    const bc = await page.evaluate(() => ThreeRenderer.perfBeacon(true));
    console.log('THE BEACON\'S LINE: ' + (bc ? JSON.stringify({ mode: bc.mode, tok: bc.tok, secs: bc.secs, frames: bc.frames, fps: bc.fps, fpsAll: bc.fpsAll, mid: bc.mid, p99: bc.p99, worst: bc.worst, cpu: bc.cpu, fm: bc.fm, cap: bc.cap, capOn: bc.capOn, hz: bc.hz, tgt: bc.tgt, late: bc.late, ph: bc.ph, st: bc.st, hid: bc.hid }) : 'none sent') + ' · posts to /api/perf: ' + posts.length + (posts.length ? ', ' + posts[posts.length - 1].length + ' B' : ''));
    if (bc) want(bc.fm[1] >= bc.frames && bc.fm[0] >= bc.fm[1], 'the beacon\'s callbacks / pictures / frames do not nest');
    try { fs.mkdirSync(path.join(REPO, 'shots/meter'), { recursive: true }); await page.setViewportSize({ width: 1280, height: 720 }); await sleep(2500); await page.screenshot({ path: path.join(REPO, 'shots/meter/f3.png') }); console.log('picture: shots/meter/f3.png'); } catch (e) {}
    /* a 3.5 s freeze with the tab showing, then 3.5 s with the tab hidden (the page told so, its loop parked) */
    await page.evaluate(() => { ThreeRenderer.setFpsCap(0); ThreeRenderer.perfLens.toggle(false); }); await sleep(4000);
    const s0 = await page.evaluate(() => ThreeRenderer.frameMeter());
    await page.evaluate(() => { const t = performance.now(); while (performance.now() - t < 3500) {} }); await sleep(3000);
    const s1 = await page.evaluate(() => ThreeRenderer.frameMeter(8000)), ns = s1.stalls.filter(x => !s0.stalls.some(y => y.t === x.t));
    console.log('A 3.5 s FREEZE, TAB SHOWING: new long gaps ' + JSON.stringify(ns.map(x => [x.ms, x.ph, x.loop])) + ' · worst settled gap of the last 8 s ' + Math.round(s1.window.worst) + ' ms · hidden ' + s1.hidden);
    want(ns.some(x => x.ms >= 3400) && s1.hidden === s0.hidden, 'the visible freeze was not kept');
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); if (window.__ewRawRaf) window.__ewHold = true; document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(3500);
    await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); if (window.__ewRelease) window.__ewRelease(); });
    await sleep(3000);
    const s2 = await page.evaluate(() => ThreeRenderer.frameMeter(5000)), nh = s2.stalls.filter(x => !s1.stalls.some(y => y.t === x.t));
    console.log('3.5 s WITH THE TAB HIDDEN: hidden ' + s0.hidden + ' -> ' + s2.hidden + ' (' + s2.hiddenMs + ' ms) · new long gaps ' + JSON.stringify(nh.map(x => [x.ms, x.ph])) + ' · worst settled gap of the last 5 s ' + Math.round(s2.window.worst) + ' ms');
    want(s2.hidden === s1.hidden + 1 && s2.hiddenMs >= 3300 && !nh.some(x => x.ms >= 3000), 'the hidden pause was not left out');
    console.log('DIP LINES after both:\n' + (await page.evaluate(() => { ThreeRenderer.perfLens.toggle(true); return new Promise(r => setTimeout(() => r(ThreeRenderer.perfLens.text()), 1500)); })).split('\n').filter(l => /^(Long gaps|Left out|Dips this session|  \d\d:\d\d:\d\dZ)/.test(l)).map(l => '   ' + l.slice(0, 330)).join('\n'));
  }
  console.log(bad ? bad + ' CHECK(S) FAILED' : 'BROWSER CHECK: ALL PASSED');
  await browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
