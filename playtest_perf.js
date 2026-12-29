// playtest_perf.js — THE PERF PROBE (2026-12-04, the steady 60 FPS thread). Repo-only dev tooling.
// A walked room on the renderer mondo plays on (WebGPU), a real key held for N seconds under a CPU profile, then:
//   the game's own perf lens text, the profile's top functions (self + whole), the WebGPU calls a frame by kind
//   (what Firefox pays an IPC message for), and the frame gaps (middle, p95, worst).
//   node playtest_perf.js <room> [--at=x,z] [--face=deg] [--secs=20] [--keys=w,Shift] [--gpu=webgpu|webgl2|webgl]
//        [--flags=EW_A,EW_B] [--pre=<js>] [--eval=<js run after the teleport>] [--evalend=<js | @file.js: read at the end, printed as JSON>] [--shotend=<png>: the page's picture at the end] [--loadprofile[=<file>]: the load's own profile, entry to the card's drop] [--post] [--gpucount] [--top=40]
//        [--profile=<file.cpuprofile>] [--label=<name>] [--turn=<px of mouse a second>] [--onlyglb=<regex>]
//        [--nodraw] (the pass draws nothing, the JS all runs: the way to a settled profile on a software GPU)
//        [--gpucanvas] (canvases go to the GPU Chromium's way; default: as bytes, the way mondo's Firefox sends them)
//        [--tree=_hqFrame,renderScene[:depth]] (the profile under a function, by child)
//        [--alloc] [--grassab=x,z;x,z] (the grass field grown in slices and whole at each spot: the same field? each build's time)
//        [--fight[=race]] [--fightsecs=12] [--fight2] (a strike under the profile: how long the page stood still, and on what)
//        [--fightsteady=<secs>] (with --fight: a frame of the walk against a frame of each fight, standing, nothing happening)
//        [--fightsteps=<file.js>] (with --fightsteady: steps in the first fight, each measured: what the fight costs outside the game's JS)
//        (a step = { label, js, nosteady, wait: <ms after the js>, shot: <png path> }; without --fightsteady the steps only answer, wait and take their picture)
//        [--walksteps=<file.js> --steady=<secs>] (the walk mode: steps evaluated and each measured standing: an old-way flag against the new way in one page)
//        [--spells[=combos,strikes,casts]] [--map=prebuilt_training] [--only=<name regex>] [--idle=8] [--idlewait=0] (THE SPELLS: every dual tech, Entropy Strike and
//                   the party's own spells fired twice in a VS CPU match; a line an action + what its worst frames were made of)
//   EW_PROBE_GL=webgpu (probe-fast.js) runs WebGPU on SwiftShader: the picture is black, the numbers are real JS.
// The cloud's frame RATE says nothing (a software GPU); read ms of JS a frame and counts. See PLAYTEST_NOTES "THE PERF PROBE".
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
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
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };
const room = args[0] || 'site_prebuilt_downtown_streets';
const SECS = Number(flag('secs', 20)), TOP = Number(flag('top', 40)), GPU = String(flag('gpu', 'webgpu'));
const AT = String(flag('at', '')).split(',').map(Number), KEYS = String(flag('keys', 'w,Shift')).split(',').filter(Boolean);
const LABEL = String(flag('label', 'run'));
const ONLY_GLB = flag('onlyglb', '') ? new RegExp(String(flag('onlyglb', '')), 'i') : null;

/* --nodraw: the render pass draws nothing (its draw calls and its bundle replays return at once), every line of JS still runs.
   A software GPU takes seconds to draw the city (6.8M triangles a frame), so its frames never settle and the profile is all
   warm-up; with the pass empty the page runs at the speed of its own JS, which is the thing a profile is read for. */
/* MASK CHECK: what a whole read of the scene would find against what the mask's kept lists hold (three-post.js maskScanCheck; all zeros = nothing left behind) */
const maskCheck = async (page, label) => { try { console.log('MASK CHECK ' + label + ' ' + JSON.stringify(await page.evaluate(() => { const out = {}; try { const a = ThreeRenderer.hq.dev.hqScene && ThreeRenderer.hq.dev.hqScene(); if (a) out.walk = ThreePost.maskScanCheck(a); } catch (e) { out.walk = 'ERR ' + e.message; } try { const b = ThreeRenderer.hq.dev.scene && ThreeRenderer.hq.dev.scene(); if (b) out.battle = ThreePost.maskScanCheck(b); } catch (e) { out.battle = 'ERR ' + e.message; } try { out.last = ThreePost.maskScanCheck(); } catch (e) { out.last = 'ERR ' + e.message; } out.stats = ThreePost.maskScanStats(); return out; }))); } catch (e) { console.log('MASK CHECK ' + label + ' failed ' + String(e.message).slice(0, 200)); } };
/* --tree: the profile under one function, by child (merged over every place the function appears) */
function tree(P, frames, fn, depth) {
  const byId = new Map(); P.nodes.forEach(n => byId.set(n.id, n));
  const self = new Map(); for (let i = 0; i < P.samples.length; i++) self.set(P.samples[i], (self.get(P.samples[i]) || 0) + P.timeDeltas[i] / 1000);
  const whole = new Map(); const calc = (n) => { let w = self.get(n.id) || 0; (n.children || []).forEach(c => { w += calc(byId.get(c)); }); whole.set(n.id, w); return w; }; calc(P.nodes[0]);
  const nm = (n) => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + (n.callFrame.lineNumber + 1);
  const f = Math.max(1, frames), min = Number(flag('treemin', 0.15));
  const hits = P.nodes.filter(n => (n.callFrame.functionName || '(anon)') === fn);
  console.log('TREE ' + fn + ': ' + (hits.reduce((s, n) => s + whole.get(n.id), 0) / f).toFixed(2) + ' ms/frame');
  const merge = (nodes, d, ind) => { const m = new Map(); let ss = 0;
    nodes.forEach(n => { ss += self.get(n.id) || 0; (n.children || []).forEach(c => { const cn = byId.get(c), k = nm(cn), e = m.get(k) || { w: 0, nodes: [] }; e.w += whole.get(c); e.nodes.push(cn); m.set(k, e); }); });
    if (ss / f >= min) console.log(ind + (ss / f).toFixed(2).padStart(9) + '  (self)');
    [...m.entries()].sort((a, b) => b[1].w - a[1].w).forEach(([k, e]) => { if (e.w / f < min) return; console.log(ind + (e.w / f).toFixed(2).padStart(9) + '  ' + k); if (d > 1) merge(e.nodes, d - 1, ind + '    '); }); };
  merge(hits, depth, '  ');
}
const GPU_NODRAW = () => {
  const P = window.GPURenderPassEncoder && window.GPURenderPassEncoder.prototype; if (!P) return;
  ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'].forEach((k) => { if (typeof P[k] === 'function') P[k] = function () {}; });
  window.__ewNoDraw = true;
};
/* the WebGPU calls, counted by kind (an init script: before three makes its device) */
const GPU_COUNT = () => {
  const C = window.__ewGpuCalls = {}; window.__ewGpuBytes = 0;
  const wrap = (proto, cls) => { if (!proto) return; Object.getOwnPropertyNames(proto).forEach((k) => { let d; try { d = Object.getOwnPropertyDescriptor(proto, k); } catch (e) { return; } if (!d || typeof d.value !== 'function' || k === 'constructor') return; const f = d.value, nm = cls + '.' + k;
    proto[k] = function () { C[nm] = (C[nm] || 0) + 1; if (k === 'writeBuffer') { const a = arguments[2], n = arguments[4]; window.__ewGpuBytes += (n != null ? n * (a && a.BYTES_PER_ELEMENT || 1) : (a && a.byteLength) || 0); } return f.apply(this, arguments); }; }); };
  ['GPUDevice', 'GPUQueue', 'GPUCommandEncoder', 'GPURenderPassEncoder', 'GPURenderBundleEncoder', 'GPUComputePassEncoder', 'GPUBuffer', 'GPUTexture'].forEach((n) => { if (window[n]) wrap(window[n].prototype, n.replace(/^GPU/, '')); });
};

/* the JS of every frame + every long task (an init script: before the game takes requestAnimationFrame) */
const RAF_TIME = () => {
  const raf = window.requestAnimationFrame.bind(window), B = window.__ewBusy = [];
  window.requestAnimationFrame = function (cb) { return raf(function (t) { const t0 = performance.now(); try { return cb(t); } finally { B.push(t, t0, performance.now() - t0); if (B.length > 600000) B.splice(0, 300000); } }); };
  try { const L = window.__ewLong = []; new PerformanceObserver((l) => { l.getEntries().forEach((e) => { L.push(e.startTime, e.duration); }); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
};
/* a profile's busy stretches over minMs, longest first: what each was made of (self time by function) */
function busySegs(P, minMs, top, max) {
  const byId = new Map(); P.nodes.forEach(n => byId.set(n.id, n));
  const nm = (n) => (n.callFrame.functionName || '(anon)') + ' ' + (n.callFrame.url || '').split('/').pop().split('?')[0].replace(/\.js$/, '') + ':' + (n.callFrame.lineNumber + 1);
  let t = 0, cur = null; const segs = [];
  for (let i = 0; i < P.samples.length; i++) { const dt = P.timeDeltas[i] || 0; t += dt; const n = byId.get(P.samples[i]);
    if (n.callFrame.functionName === '(idle)') { if (cur && dt > 300) { segs.push(cur); cur = null; } continue; }
    if (!cur) cur = { t0: t, ms: 0, self: new Map() }; cur.ms += dt / 1000; const k = nm(n); cur.self.set(k, (cur.self.get(k) || 0) + dt / 1000); }
  if (cur) segs.push(cur);
  return segs.filter(s => s.ms >= minMs).sort((a, b) => b.ms - a.ms).slice(0, max).map(s => '      @' + (s.t0 / 1e6).toFixed(2) + ' s  ' + s.ms.toFixed(0) + ' ms: ' + [...s.self.entries()].sort((a, b) => b[1] - a[1]).slice(0, top).map(e => e[0] + ' ' + e[1].toFixed(0)).join(' | ')).join('\n');
}

/* THE SPLIT SCREEN, the old way against the new (--panes): see the --spells block; --fight --panes shows it in the walked room's fight too */
const panesPhase = async (page, context, gpuSnap, gpuLine) => {
    const nP = Math.max(2, Math.min(4, Number(flag('panes', 4)) || 4)), secs = Number(flag('panesecs', 6));
    const pn = { atlas: 0, 'in the pass': 0 };
    /* --panewarm=<max secs>: a DRAWN cloud frame takes seconds and THE LATE LOOK builds a look a frame, so the bodies of a fresh
       fight come in over minutes there (in the standing picture too). Wait until it has held nothing back for 12 s before the panes. */
    if (flag('panewarm', false)) { const max = Number(flag('panewarm', 240)) || 240, t0w = Date.now(); let last = -1, same = 0, lateW = null, lastFr = 0;
      while (Date.now() - t0w < max * 1000) { lateW = await page.evaluate(() => { try { const c = ThreeRenderer.shaderCache && ThreeRenderer.shaderCache(); return c && c.late ? { held: c.late.held, builds: c.late.lateBuilds, compiling: c.late.compiling, whole: c.late.wholeHeld, fr: ((window.__ewBusy || []).length / 3) | 0 } : null; } catch (e) { return null; } });
        if (!lateW) break; const sig = lateW.held + lateW.whole; if (sig === last && !lateW.compiling) { if (lateW.fr - lastFr >= 2 && ++same >= 3) break; } else same = 0;   /* (a poll counts only when two frames or more were drawn since the last: a frame can take 10 s there) */
        if (lateW.fr - lastFr >= 2 || sig !== last) lastFr = lateW.fr; last = sig; await sleep(4000); }
      console.log('THE WARM-UP BEFORE THE PANES: ' + ((Date.now() - t0w) / 1000).toFixed(0) + ' s, the late look ' + JSON.stringify(lateW)); }
    for (const wayFull of (flag('paneways') === 'pass' ? ['in the pass', 'in the pass'] : ['atlas', 'in the pass', 'atlas', 'in the pass'])) {   /* --paneways=pass = the new way alone, twice */
      const way = wayFull;
      pn[wayFull] = pn[wayFull] || 0; const nth2 = ++pn[wayFull];
      const cdp2 = await context.newCDPSession(page); await cdp2.send('Profiler.enable'); await cdp2.send('Profiler.setSamplingInterval', { interval: 250 });
      /* (the late look's why-log starts a little before the panes, so the frames before them are in it as the reference: --panewhy) */
      if (flag('panewhy', false)) { await page.evaluate(() => { window.EW_LATE_WHY = []; window.EW_LATE_WHY_ALL = true; }); await sleep(Number(flag('panewhy', 4)) * 1000 || 4000); }
      const g0 = await gpuSnap();
      const at2 = await page.evaluate(([n, atlas]) => { window.EW_PANES_ATLAS = !!atlas; const all = GAME.state.units.filter(u => !u.dead), actU = all.find(u => u.id === GAME.state._blitzActiveUnitId), mine = actU ? actU.player : 1, ids = all.filter(u => u.player === mine).concat(all.filter(u => u.player !== mine)).slice(0, n).map(u => u.id);   /* the side whose turn it is first (the other side stands in the fog), then the other side's when it has fewer than n */
        /* every single draw of the hold, by the render it is in (a pane, the mask, a shadow) and by what the piece belongs to; the recordings replayed */
        try { const R = ThreeRenderer.hq.dev.renderer(), B = R.backend, D = window.__pd = { d0: B.draw, a0: B.addBundle, B, by: {}, pass: {}, n: 0, bun: 0, frames: 0, on: true, spr: [], sprP: new Set() };
          B.draw = function (ro) { try { D.n++; const o = ro.object, m = ro.material, c = ro.context, t = c && c.renderTarget; let top = '', q = o; for (let d = 0; q && d < 40; d++, q = q.parent) { if (q._ew_unitId != null) { top = 'a unit'; break; } if (q.name && q.parent && q.parent.isScene) top = q.name; }
              const kind = (m && m.isShadowPassMaterial) ? 'shadow' : R._ew_paneIn ? 'pane (in the pass)' : R._ew_paneRender ? 'pane (atlas)' : R._ew_sideRender ? 'mask / side' : 'other';
              const pk = kind + (t ? ' ' + t.width + 'x' + t.height : ' screen'); D.pass[pk] = (D.pass[pk] || 0) + 1;
              let who = String(top || o.name || o.type); if (!top && !o.name) { const ch = []; for (let q2 = o.parent, d2 = 0; q2 && d2 < 5; d2++, q2 = q2.parent) ch.push(q2.name || q2.type); who = o.type + ' < ' + ch.join(' < ') + ((o.isSprite && m && m.map) ? ' [' + (m.map.name || (m.map.image && (m.map.image.width + 'x' + m.map.image.height)) || '') + (m.sizeAttenuation === false ? ' px' : '') + ']' : ''); } else if (top === 'a unit') { let nm = ''; for (let q3 = o, d3 = 0; q3 && d3 < 6 && !nm; d3++, q3 = q3.parent) nm = q3.name || ''; who = 'a unit: ' + (nm || o.type); }
              if (o.isSprite && !top && !o.name && D.spr.length < 4 && o.parent && !D.sprP.has(o.parent)) { D.sprP.add(o.parent); const sc0 = R._ew_probeScene || (function () { let q9 = o; while (q9.parent) q9 = q9.parent; return q9; })(), ui = sc0.children.findIndex(c => c.children.some(x => x._ew_unitId != null));
                D.spr.push({ groupAt: sc0.children.indexOf(o.parent) - ui, unitGroupAt: ui, inGroup: o.parent.children.length, sprites: o.parent.children.filter(x => x.isSprite).length, own: Object.keys(o).filter(x => /^_ew/.test(x)), ud: JSON.stringify(o.userData).slice(0, 160), scale: [o.scale.x, o.scale.y].map(v => +v.toFixed(2)), ro: o.renderOrder, culled: o.frustumCulled, map: m && m.map ? ((m.map.image && (m.map.image.src || m.map.image.currentSrc || (m.map.image.width + 'x' + m.map.image.height))) || '').slice(-80) : '', mat: { blend: m.blending, dt: m.depthTest, op: +m.opacity.toFixed(2), att: m.sizeAttenuation, col: m.color && m.color.getHexString() }, pos: [o.position.x, o.position.y, o.position.z].map(v => +v.toFixed(1)), pOwn: Object.keys(o.parent).filter(x => /^_ew/.test(x)) }); }
              const k = kind + ' | ' + who.replace(/[0-9]+/g, '#').slice(0, 70) + ' | ' + (o.isSkinnedMesh ? 'skinned' : o.isInstancedMesh ? 'batch' : o.isSprite ? 'sprite' : o.isPoints ? 'points' : o.isLine ? 'line' : 'mesh') + ' ' + (m ? m.type.replace('Material', '') : '?'); D.by[k] = (D.by[k] || 0) + 1; } catch (e) {} return D.d0.apply(this, arguments); };
          if (typeof B.addBundle === 'function') B.addBundle = function () { D.bun++; return D.a0.apply(this, arguments); };
          const tick = () => { if (!D.on) return; D.frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick); } catch (e) { window.__pd = null; }
        if (!window.EW_LATE_WHY_ALL) window.EW_LATE_WHY = []; window.EW_PANE_DBG = true;
        const at = performance.now(); ThreeRenderer.showSplitscreen(ids, { durationMs: 600000 }); return at; }, [nP, way === 'atlas']);
      await cdp2.send('Profiler.start'); await sleep(secs * 1000);
      if (flag('shots', false)) { try { await page.screenshot({ path: String(flag('shots', '')) + '/' + LABEL + '-panes-' + wayFull.replace(/[ +]/g, '_') + '-' + nth2 + '.png' }); } catch (e) { console.log('    (no pane picture: ' + e.message.slice(0, 80) + ')'); } }
      /* --paneraw: the scene pass's own picture too, before the chain (is a difference in the scene's draw or in the chain?) */
      if (flag('shots', false) && flag('paneraw', false)) { try { const url = await page.evaluate(async () => { const R = ThreeRenderer.hq.dev.renderer(), rt = ThreePost.paneDebug().rt; if (!rt) return null; const w = rt.width, h = rt.height, buf = await R.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
            const u16 = new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength >> 1), stride = Math.ceil(w * 8 / 256) * 256 / 2, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
            const hf = (v) => { const s = (v & 0x8000) ? -1 : 1, e = (v >> 10) & 31, f = v & 1023; return e === 0 ? s * f * 5.9604644775390625e-8 : e === 31 ? (f ? 0 : s * 65504) : s * Math.pow(2, e - 15) * (1 + f / 1024); };
            for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * stride + x * 4, q = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[q + k] = Math.max(0, Math.min(255, Math.round(255 * Math.pow(Math.max(0, hf(u16[o + k])), 1 / 2.2)))); d[q + 3] = 255; }
            cx.putImageData(im, 0, 0); return cv.toDataURL('image/png'); });
          if (url) fs.writeFileSync(String(flag('shots', '')) + '/' + LABEL + '-raw-' + wayFull.replace(/[ +]/g, '_') + '-' + nth2 + '.png', Buffer.from(url.split(',')[1], 'base64')); } catch (e) { console.log('    (no raw picture: ' + e.message.slice(0, 120) + ')'); } }
      const { profile: prof2 } = await cdp2.send('Profiler.stop'); await cdp2.detach(); const g1 = await gpuSnap();
      const m2 = await page.evaluate((at) => { const B = window.__ewBusy || [], fr = new Map(); for (let i = B.length - 3; i >= 0; i -= 3) { if (B[i + 1] < at) break; fr.set(B[i], (fr.get(B[i]) || 0) + B[i + 2]); } const js = [...fr.values()].sort((x, y) => x - y); const cnt = {}; ((window.__ewUp || {}).pipes || []).forEach((x) => { if (x[0] >= at) cnt[x[1]] = (cnt[x[1]] || 0) + 1; });
        let bun = null; try { const b = ThreeRenderer.bundles ? ThreeRenderer.bundles() : null; bun = b ? { groups: b.groups, recs: b.recs, replayed: b.replayed } : null; } catch (e) {}
        ThreeRenderer.hideSplitscreen(); window.EW_PANES_ATLAS = false;
        let lw = null; try { const W = window.EW_LATE_WHY || [], m9 = {}; W.forEach(x => { const k = window.EW_LATE_WHY_ALL ? (x[0] + ' | ' + x[1] + ' | ' + x[2] + ' | ' + x[3] + ' | ctx ' + x[4]) : (x[0] + ' | ' + String(x[1]).replace(/[0-9]+/g, '#') + ' | ' + String(x[2]).replace(/[0-9]+/g, '#') + ' | ' + String(x[3]).replace(/ I.*$/, '') + ' | ctx ' + x[4]); m9[k] = (m9[k] || 0) + 1; }); lw = { n: W.length, frames: new Set(W.map(x => x[5])).size, rows: window.EW_LATE_WHY_ALL ? Object.entries(m9).filter(e => /skinned/.test(e[0])).slice(0, 60) : Object.entries(m9).sort((x, y) => y[1] - x[1]).slice(0, 40) }; window.EW_LATE_WHY = null; window.EW_LATE_WHY_ALL = false; } catch (e) {}
        let pu = null; try { pu = { u: ThreeRenderer.paneUnits && ThreeRenderer.paneUnits(), p: ThreePost.paneStats && ThreePost.paneStats(), dbg: window.EW_PANE_DBG === true ? null : window.EW_PANE_DBG }; window.EW_PANE_DBG = false; } catch (e) {}
        let pd = null; try { const D = window.__pd; if (D) { D.on = false; D.B.draw = D.d0; if (D.a0) D.B.addBundle = D.a0; pd = { n: D.n, bun: D.bun, frames: D.frames, by: D.by, pass: D.pass, spr: D.spr }; window.__pd = null; } } catch (e) {}
        return { pd, pu, lw, n: js.length, mid: js.length ? js[js.length >> 1] : 0, p95: js.length ? js[Math.floor(js.length * 0.95)] : 0, worst: js.length ? js[js.length - 1] : 0, cnt, bun }; }, at2);
      console.log('THE SPLIT SCREEN, ' + nP + ' panes, ' + wayFull + ' #' + nth2 + ': ' + m2.n + ' frames · frame JS middle ' + m2.mid.toFixed(1) + ' / p95 ' + m2.p95.toFixed(1) + ' / worst ' + m2.worst.toFixed(0) + ' ms · device asks ' + JSON.stringify(m2.cnt) + (m2.bun ? ' · bundles ' + JSON.stringify(m2.bun) : '') + gpuLine(g0, g1, m2.n));
      if (m2.pd) { const f2 = Math.max(1, m2.pd.frames), top2 = (mm, k) => Object.entries(mm).sort((x, y) => y[1] - x[1]).slice(0, k).map(e => '      ' + (e[1] / f2).toFixed(1).padStart(7) + ' a frame  ' + e[0]).join('\n');
        console.log('    single draws ' + (m2.pd.n / f2).toFixed(0) + ' a frame, recordings replayed ' + (m2.pd.bun / f2).toFixed(0) + ' a frame (' + m2.pd.frames + ' frames)\n    BY RENDER\n' + top2(m2.pd.pass, 10) + '\n    BY PIECE\n' + top2(m2.pd.by, way === 'in the pass' ? 60 : 12)); }
      if (m2.pu) console.log('    the panes: ' + JSON.stringify(m2.pu));
      if (m2.lw && m2.lw.n) console.log('    THE LATE LOOK built or held ' + m2.lw.n + ' times in ' + m2.lw.frames + ' frames:\n' + m2.lw.rows.map(r => '      ' + String(r[1]).padStart(5) + 'x  ' + r[0]).join('\n'));
      if (m2.pd && m2.pd.spr && m2.pd.spr.length) console.log('    LOOSE SPRITES (a sample a group): ' + JSON.stringify(m2.pd.spr));
      analyze(prof2, m2.n);
      await sleep(1500);
    }
};
function analyze(profile, frames) {
  const nodes = new Map(); profile.nodes.forEach(n => nodes.set(n.id, n));
  const parent = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  const self = new Map(); let total = 0;
  const dts = profile.timeDeltas || [];
  profile.samples.forEach((id, i) => { const dt = (dts[i] || 0) / 1000; self.set(id, (self.get(id) || 0) + dt); total += dt; });
  const key = (n) => { const cf = n.callFrame, u = (cf.url || '').split('/').pop().split('?')[0]; return (cf.functionName || '(anon)') + ' ' + u + ':' + (cf.lineNumber + 1); };
  const bySelf = new Map(), byIncl = new Map();
  let idle = 0, gc = 0, program = 0;
  self.forEach((ms, id) => {
    const n = nodes.get(id), fn = n.callFrame.functionName;
    if (fn === '(idle)') { idle += ms; return; } if (fn === '(garbage collector)') gc += ms; if (fn === '(program)') program += ms;
    const k = key(n); bySelf.set(k, (bySelf.get(k) || 0) + ms);
    const seen = new Set(); for (let q = id; q != null; q = parent.get(q)) { const kk = key(nodes.get(q)); if (seen.has(kk)) continue; seen.add(kk); byIncl.set(kk, (byIncl.get(kk) || 0) + ms); }
  });
  const f = Math.max(1, frames), row = (a) => a.map(([k, ms]) => '  ' + (ms / f).toFixed(2).padStart(7) + ' ms/frame  ' + (100 * ms / (total - idle)).toFixed(1).padStart(5) + ' %  ' + k).join('\n');
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  console.log('PROFILE ' + LABEL + ': ' + total.toFixed(0) + ' ms sampled, idle ' + idle.toFixed(0) + ', busy ' + (total - idle).toFixed(0) + ' (' + ((total - idle) / f).toFixed(1) + ' ms a frame over ' + frames + ' frames), GC ' + (gc / f).toFixed(2) + ' ms/frame, (program) ' + (program / f).toFixed(2) + ' ms/frame');
  console.log('TOP SELF (' + TOP + ')\n' + row(top(bySelf, TOP)));
  console.log('TOP WHOLE (' + (TOP + 30) + ')\n' + row(top(byIncl, TOP + 30)));
}

const run = async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const browser = await fast.launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, executablePath: fast.EXE, proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'] });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: Number(flag('w', 1280)), height: Number(flag('h', 800)) }, deviceScaleFactor: Number(flag('dpr', 1)) });
  const CACHE = process.env.EW_CDN_CACHE || path.join(REPO, 'shots/.cdn-cache'); fs.mkdirSync(CACHE, { recursive: true });
  await context.route('**/*', async (route) => {
    const url = route.request().url(); let u; try { u = new URL(url); } catch (e) { return route.continue(); }
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return route.continue();
    const base = path.basename(u.pathname), ext = path.extname(base).toLowerCase();
    if (ONLY_GLB && ext === '.glb' && !ONLY_GLB.test(base) && !/\/characters\//i.test(u.pathname)) return route.fulfill({ status: 404, body: '' });   // --onlyglb=<regex>: the whole city with every model runs the cloud browser out of memory (characters always load: a fight needs its units)
    for (const [re, target] of NPM_MIRROR) { const m = re.exec(u.pathname); if (m) { const abs = path.join(REPO, 'node_modules', target.replace(/\$(\d)/g, (_, i) => m[Number(i)])); if (fs.existsSync(abs)) return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(abs) }); } }
    if (base === 'ASSET_MANIFEST.json' && fs.existsSync(path.join(REPO, base))) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(REPO, base)) });
    if ((ext === '.js' || ext === '.css') && fs.existsSync(path.join(REPO, base))) return route.fulfill({ status: 200, contentType: CT[ext], body: fs.readFileSync(path.join(REPO, base)) });
    if (/\/terrain\/urban\//.test(u.pathname) && ext === '.png') { const b2 = decodeURIComponent(base); for (const c of [path.join(REPO, 'textures', b2), path.join(REPO, b2)]) if (fs.existsSync(c)) return route.fulfill({ status: 200, contentType: 'image/png', body: fs.readFileSync(c) }); }
    if (/^https?:/.test(url)) {
      const key = (u.hostname + u.pathname).replace(/[^a-zA-Z0-9._-]/g, '_'), cf = path.join(CACHE, key), cm = cf + '.meta';
      if (fs.existsSync(cf) && fs.existsSync(cm)) return route.fulfill({ status: 200, contentType: fs.readFileSync(cm, 'utf8'), headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(cf) });
      try {
        const resp = await route.fetch(); const body = await resp.body(); const ctype = resp.headers()['content-type'] || 'application/octet-stream';
        if (resp.status() === 200 && body.length) { try { fs.writeFileSync(cf, body); fs.writeFileSync(cm, ctype); } catch (e) {} }
        return route.fulfill({ status: resp.status(), contentType: ctype, headers: { 'access-control-allow-origin': '*' }, body });
      } catch (e) { return route.fulfill({ status: 404, body: '' }); }
    }
    return route.continue();
  });
  const page = await context.newPage(); const errs = [], logs = [];
  page.on('crash', () => { console.log('PAGE CRASHED — last logs:', JSON.stringify(logs.slice(-6))); });
  if (flag('flags', '')) await page.addInitScript((fl) => { fl.split(',').forEach(k => { if (k) window[k] = true; }); }, String(flag('flags', '')));
  /* MONDO'S OWN UPLOAD PATH (2026-12-04): on his Firefox a canvas goes to the GPU as bytes (three-renderer.js THE SOFT CANVASES, 0.17 ms each on
     his F3); this Chromium sent it with copyExternalImageToTexture, which waits for the software GPU: a quarter of a spell run's busy time
     (12-15 s of 55) was that wait, a cost his machine does not have. The probe now asks for his path. --gpucanvas = Chromium's own. */
  if (!flag('gpucanvas', false)) await page.addInitScript(() => { window.EW_SOFT_CANVAS = true; });
  /* --lsload=<file.json> / --lsdump=<file.json>[:key,key]  A SECOND VISIT: the page's localStorage is written to a file at the run's end (all of it, or the
     keys named) and set from a file before the game boots, so a run can start with what an earlier run kept (the shader cache's recipes: `ew_shaderCache_v1`). */
  if (flag('lsload', false)) { const kv = JSON.parse(fs.readFileSync(String(flag('lsload', '')), 'utf8')); await page.addInitScript((kv) => { try { for (const k in kv) localStorage.setItem(k, kv[k]); } catch (e) {} }, kv); console.log('[PROBE] localStorage set from ' + flag('lsload', '') + ': ' + Object.keys(kv).map(k => k + ' ' + String(kv[k]).length + ' B').join(', ')); }
  const lsDump = async () => { if (!flag('lsdump', false)) return; try { const [file, keys] = String(flag('lsdump', '')).split(':'); const want = keys ? keys.split(',') : null;
      const kv = await page.evaluate((want) => { try { window.dispatchEvent(new Event('pagehide')); } catch (e) {} const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!want || want.indexOf(k) >= 0) o[k] = localStorage.getItem(k); } return o; }, want);
      fs.writeFileSync(file, JSON.stringify(kv)); console.log('[PROBE] localStorage written to ' + file + ': ' + Object.keys(kv).map(k => k + ' ' + String(kv[k]).length + ' B').join(', ')); } catch (e) { console.log('[PROBE] --lsdump failed ' + e.message); } };
  if (flag('nodraw', false)) await page.addInitScript(GPU_NODRAW);
  if (flag('init', false)) await page.addInitScript({ content: fs.readFileSync(String(flag('init', '')).replace(/^@/, ''), 'utf8') });   // --init=<file.js>: a script run before the page's own (a hook on the GPU device, 12-16)
  if (flag('gpucount', false)) await page.addInitScript(GPU_COUNT);
  if (flag('spells', false) || flag('steady', false) || (flag('fight', false) && (flag('panes', false) || flag('fightsteady', false)))) await page.addInitScript(RAF_TIME);
  page.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 300)));
  const perfPosts = []; page.on('request', (rq) => { try { if (rq.url().indexOf('/api/perf') >= 0) perfPosts.push(String(rq.postData() || '')); } catch (e) {} });   // THE PERF BEACON's own posts
  const freezeLog = [];   // (THE FREEZE's own console lines: what was frozen, every mover found late)
  page.on('console', m => { const t = m.text(); if (process.env.EW_LIVE_LOG && /\[HQ\]|\[EW/.test(t)) console.log('LIVE', t.slice(0, 300)); if (/\[HQ\] PROBE|device was lost|GPU device/i.test(t)) logs.push(t.slice(0, 400)); if (/^\[FREEZE\]/.test(t)) freezeLog.push(t.slice(0, 300)); });
  /* THE UPLOAD LOG: every picture the GPU is sent from here on (which sheet, its size, first time or again, how long) and every
     pipeline made; a strike prints what its seconds asked for */
  const upInstall = () => page.evaluate(() => { try {
    if (window.__ewUp && !window.__ewUp.err) return;
    const R = ThreeRenderer.hq.dev.renderer(), B = R.backend, U = window.__ewUp = { rows: [], pipes: [] };
    const desc = (tx) => { try { const im = tx.image, src = (im && typeof im.src === 'string') ? (im.src.slice(0, 5) === 'data:' ? 'data-url' : im.src.split('?')[0].split('/').slice(-2).join('/')) : '';
      const kind = !im ? 'none' : (im instanceof HTMLCanvasElement) ? 'canvas' : (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap) ? 'bitmap' : (im instanceof HTMLImageElement) ? 'img' : im.data ? 'data' : 'other';
      return (tx.name ? '"' + String(tx.name).slice(0, 40) + '" ' : '') + (src ? src.slice(-50) + ' ' : '') + (im && im.width ? im.width + 'x' + im.height + ' ' : '') + kind + (tx.isCompressedTexture ? ' compressed' : '') + (tx.generateMipmaps ? ' +mips' : '') + (tx.isRenderTargetTexture ? ' RT' : ''); } catch (e) { return '?'; } };
    ['updateTexture', 'generateMipmaps', 'createTexture'].forEach((k) => { const f = B[k]; if (typeof f !== 'function') return;
      B[k] = function (tx) { let again = null; try { const td = R._textures && R._textures.get(tx); again = !!(td && td.initialized === true); } catch (e) {}
        try { if (tx && tx.uuid && k === 'updateTexture') (U.tex || (U.tex = {}))[tx.uuid] = tx; } catch (e) {}
        const t0 = performance.now(); try { return f.apply(this, arguments); } finally { U.rows.push([t0, performance.now() - t0, k, again, tx && tx.uuid, tx && tx.version, desc(tx), tx ? (tx.__ewDi ? 'disposed before' : tx.__ewCl ? 'a clone' : 'made new') : '?', (tx && tx.__ewNU) || '']); } }; });
    const sig = (skip, n) => String(new Error().stack).split('\n').slice(skip, skip + n).map(l => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^)\s]*\/([^\/)?\s]+?)(\?[^:)\s]*)?:(\d+):\d+\)?/, '$1:$3')).join(' < ');
    U.clones = {}; U.disp = {}; U.bgs = {}; U.bufs = {};
    const TP = THREE.Texture.prototype, c0 = TP.clone, d0 = TP.dispose;
    TP.clone = function () { const t = c0.apply(this, arguments); try { const g = sig(3, 7); t.__ewCl = g; U.clones[g] = (U.clones[g] || 0) + 1; } catch (e) {} return t; };
    TP.dispose = function () { try { const g = sig(3, 7); this.__ewDi = g; U.disp[g] = (U.disp[g] || 0) + 1; } catch (e) {} return d0.apply(this, arguments); };
    try { const nd = Object.getOwnPropertyDescriptor(TP, 'needsUpdate'); if (nd && nd.set) Object.defineProperty(TP, 'needsUpdate', { configurable: true, set: function (v) { if (v === true) { try { const im = this.image; if (im && typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) this.__ewNU = sig(3, 6); } catch (e) {} } nd.set.call(this, v); } }); } catch (e) {}   // who asked for a canvas's upload
    /* every shader build: which pass (context), camera, scene and target it was for, and whether its keys were met before */
    try { const dbg = R.debug, nb0 = dbg.onNodeBuilderCreated; U.nb = []; U.seen = { mk: new Set(), dk: new Set(), pair: new Set(), ctx: new Set() };
      dbg.onNodeBuilderCreated = function (b, ro) { try { const o = ro.object, m = ro.material, c = ro.context, t = c && c.renderTarget, cam = ro.camera; let nm = ''; for (let q = o, d = 0; q && d < 5 && !nm; d++, q = q.parent) nm = q.name || '';
          const mk = ro.getMaterialCacheKey(), dk = ro.getDynamicCacheKey(), S = U.seen, cid = c ? c.id : -1;
          const why = S.pair.has(mk + '/' + dk) ? 'SAME KEYS AGAIN' : (!S.ctx.has(cid) ? 'new pass' : (!S.mk.has(mk) ? 'new material key' : '') + (!S.dk.has(dk) ? ' new scene/lights key' : '')) || 'new pair';
          /* a NEW material key on a look that was surely met before (the same spell, cast again): which of the key's parts moved?
             three's own key, part by part (RenderObject.getMaterialCacheKey), against the nearest key seen for that material type */
          let dif = '';
          try { if (why.indexOf('new material key') >= 0) { const P = [], put = (k, v) => P.push([k, String(v)]);
              try { const ck = String(m.customProgramCacheKey()); let h = 0; for (let i = 0; i < ck.length; i++) h = (h * 31 + ck.charCodeAt(i)) | 0; put('custom', ck.length + ':' + h); } catch (e) {}
              const keys = Object.keys(m); for (let pr = Object.getPrototypeOf(m); pr; pr = Object.getPrototypeOf(pr)) { const ds = Object.getOwnPropertyDescriptors(pr); for (const k in ds) if (ds[k] && typeof ds[k].get === 'function') keys.push(k); }
              for (const pk of keys) { if (/^(is[A-Z]|_)|^(visible|version|uuid|name|opacity|userData)$/.test(pk)) continue; const v = m[pk]; let vk; if (v !== null) { const t = typeof v; if (t === 'number') vk = pk === 'side' ? String(v) : (v !== 0 ? '1' : '0'); else if (t === 'object') { vk = '{'; if (v && v.isTexture) vk += [v.mapping, v.magFilter, v.minFilter, v.wrapS, v.wrapT, v.wrapR].join('.'); vk += '}'; } else vk = String(v).slice(0, 60); } else vk = 'null'; put(pk, vk); }
              put('clip', ro.clippingContextCacheKey); if (o.geometry) put('geometry', ro.getGeometryCacheKey()); if (o.skeleton) put('bones', o.skeleton.bones.length); if (o.isInstancedMesh || o.count > 1) put('instance uuid', 'a new one each mesh'); put('pass', cid); put('receiveShadow', o.receiveShadow);
              const seen = (S.parts || (S.parts = {}))[m.type] || (S.parts[m.type] = []); let best = null, bestN = 1e9;
              for (const Q of seen) { const A = new Map(Q), B2 = new Map(P); let nd = 0; const d = []; new Set([...A.keys(), ...B2.keys()]).forEach((k) => { if (A.get(k) !== B2.get(k)) { nd++; if (d.length < 5) d.push(k + ' ' + (A.has(k) ? A.get(k) : '(none)') + ' -> ' + (B2.has(k) ? B2.get(k) : '(none)')); } }); if (nd < bestN) { bestN = nd; best = d; } }
              dif = !seen.length ? 'first of its type' : bestN === 0 ? 'EVERY PART EQUAL to a seen one (the order of the parts moved?)' : bestN + ' parts off the nearest seen: ' + best.join(' · ');
              if (seen.length < 400) seen.push(P); } } catch (e) { dif = 'parts not read: ' + String(e.message).slice(0, 60); }
          S.mk.add(mk); S.dk.add(dk); S.pair.add(mk + '/' + dk); S.ctx.add(cid);
          U.nb.push([performance.now(), m.type.replace('Material', '') + (m.name ? ' "' + String(m.name).slice(0, 14) + '"' : '') + (m.transparent ? ' see-through' : '') + ' on ' + (o.isSkinnedMesh ? 'skinned ' : o.isInstancedMesh ? 'batch ' : o.isSprite ? 'sprite ' : '') + String(nm || o.type).slice(0, 20), 'pass ' + cid + ' cam ' + (cam ? cam.id + (cam.name ? ' ' + String(cam.name).slice(0, 12) : '') : '?') + ' scene ' + (ro.scene ? String(ro.scene.name || ro.scene.id).slice(0, 12) : '?') + ' target ' + (t ? t.width + 'x' + t.height + '#' + (t.texture && t.texture.id) : 'screen'), why + (dif ? ' (' + dif + ')' : '')]); } catch (e) {}
        if (nb0) return nb0.apply(this, arguments); }; } catch (e) {}
    /* every NEW draw record three makes (RenderObjects.createRenderObject): is the piece the walked room's or the fight's own, in which pass */
    try { const RO = R._objects, cr0 = RO.createRenderObject; U.ros = [];
      RO.createRenderObject = function (nodes, geos, rend, object, material, scene, camera, lightsNode, renderContext, clip, passId) {
        try { let room = 0, nm = ''; for (let q = object, d = 0; q && d < 60; d++, q = q.parent) { if (q._ew_fwRoot) room = 1; if (!nm && q.name) nm = q.name; }
          U.ros.push([performance.now(), room, String(nm || object.type).slice(0, 22), (renderContext ? renderContext.id : -1) + '/' + String(passId || 'default') + ' depth ' + rend._callDepth + ' cam ' + (camera ? camera.id : '?') + ' lights ' + (lightsNode ? lightsNode.id : '?') + ' scene ' + (scene ? scene.id : '?'), material ? material.type.replace('Material', '') : '?',
            /* what the piece had BEFORE the strike (U.snap: every draw record alive then, by piece): made after it, never drawn, or drawn in which passes */
            !U.snap ? '' : object.id > U.idAt ? 'made after the strike' : U.snap.has(object.id) ? 'had ' + [...U.snap.get(object.id)].sort().join(' + ') : 'stood there, never drawn']); } catch (e) {}
        return cr0.apply(this, arguments); }; } catch (e) { U.rosErr = String(e.message); }
    const D = B.device; ['createRenderPipeline', 'createRenderPipelineAsync', 'createShaderModule', 'createBindGroup', 'createBuffer', 'createTexture'].forEach((k) => { const f = D[k]; if (typeof f !== 'function') return; U[k] = 0;
      D[k] = function () { U[k]++; U.pipes.push([performance.now(), k]); if ((k === 'createBindGroup' && U[k] % 40 === 0) || (k === 'createBuffer' && U[k] % 8 === 0)) { try { const g = sig(3, 9), M = k === 'createBuffer' ? U.bufs : U.bgs; M[g] = (M[g] || 0) + 1; } catch (e) {} } return f.apply(this, arguments); }; });
  } catch (e) { window.__ewUp = { err: String(e.message) }; } });
  const upLog = async (label, at) => { try { const r = await page.evaluate((at) => { const U = window.__ewUp; if (!U || U.err) return { err: U && U.err }; const rows = U.rows.filter(x => x[0] >= at), pipes = U.pipes.filter(x => x[0] >= at); const cnt = {}; pipes.forEach(x => cnt[x[1]] = (cnt[x[1]] || 0) + 1); const out = { rows, cnt, pipesT: pipes.map(x => [x[0] - at, x[1]]), clones: U.clones, disp: U.disp, bgs: U.bgs, bufs: U.bufs, ros: (U.ros || []).filter(x => x[0] >= at).map(x => [Math.round(x[0] - at), x[1], x[2], x[3], x[4], x[5] || '']), rosErr: U.rosErr || '', ctxs: (() => { try { const C = ThreeRenderer.hq.dev.renderer()._renderContexts._renderContexts; return Object.keys(C).map(k => C[k].id + ' = ' + k); } catch (e) { return ['not read: ' + e.message]; } })() }; U.clones = {}; U.disp = {}; U.bgs = {}; U.bufs = {}; return out; }, at);
    if (r.err) { console.log('UPLOADS ' + label + ' failed ' + r.err); return; }
    const by = {}; r.rows.forEach((x) => { const k = x[2] + (x[3] ? ' AGAIN' : ' first'); const e = by[k] || (by[k] = [0, 0]); e[0]++; e[1] += x[1]; });
    console.log('UPLOADS ' + label + ': ' + Object.entries(by).map(([k, e]) => k + ' ' + e[0] + 'x ' + e[1].toFixed(0) + ' ms').join(' · ') + ' · device calls ' + JSON.stringify(r.cnt));
    const tex = {}; r.rows.forEach((x) => { const k = x[6] + (x[3] ? ' AGAIN' : ''); const e = tex[k] || (tex[k] = [0, 0, x[0] - at]); e[0]++; e[1] += x[1]; });
    console.log(Object.entries(tex).sort((a, b) => b[1][1] - a[1][1]).slice(0, 40).map(([k, e]) => '  ' + e[1].toFixed(0).padStart(6) + ' ms  ' + e[0] + 'x  +' + Math.round(e[2]) + ' ms  ' + k).join('\n'));
    const org = {}; r.rows.forEach((x) => { if (x[2] !== 'updateTexture') return; const e = org[x[7]] || (org[x[7]] = [0, 0]); e[0]++; e[1] += x[1]; });
    console.log('  WHERE THE SHEETS CAME FROM: ' + Object.entries(org).map(([k, e]) => k + ' ' + e[0] + 'x ' + e[1].toFixed(0) + ' ms').join(' · '));
    /* the canvas pictures sent for the first time: what draws each (both scenes read once), and the pictures themselves as files */
    try { const who = await page.evaluate((at) => { const U = window.__ewUp, T = U.tex || {}, want = {}; U.rows.forEach((x) => { if (x[0] >= at && x[2] === 'updateTexture' && !x[3] && /canvas/.test(x[6]) && T[x[4]]) want[x[4]] = x[6]; });
        const use = {}, pic = {}; const scs = []; try { scs.push(ThreeRenderer.hq.dev.scene()); scs.push(ThreeRenderer.hq.dev.hqScene()); } catch (e) {}
        scs.forEach((sc) => { if (!sc) return; sc.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { ['map', 'alphaMap', 'emissiveMap'].forEach((k) => { const t = m && m[k]; if (!t || !want[t.uuid]) return;
          let path = ''; for (let q = o, d = 0; q && d < 5; d++, q = q.parent) path += (path ? ' < ' : '') + (q.name || q.type); const key = want[t.uuid] + ' | ' + o.type + ' ' + m.type.replace('Material', '') + ' order ' + o.renderOrder + ' | ' + path; use[key] = (use[key] || 0) + 1;
          if (Object.keys(pic).length < 8 && !pic[t.uuid]) { try { pic[t.uuid] = t.image.toDataURL('image/png'); } catch (e) {} } }); }); }); });
        return { use, pic, n: Object.keys(want).length }; }, at);
      console.log('  WHAT DRAWS THE NEW CANVAS PICTURES (' + who.n + ' pictures):\n' + Object.entries(who.use).sort((a, b) => b[1] - a[1]).slice(0, 24).map(e => '    ' + String(e[1]).padStart(4) + 'x  ' + e[0]).join('\n'));
      let pi = 0; for (const u in who.pic) { try { const fp = require('path').join(process.env.EW_PROBE_PICS || require('os').tmpdir(), 'ewpic-' + label + '-' + (pi++) + '.png'); fs.writeFileSync(fp, Buffer.from(who.pic[u].split(',')[1], 'base64')); console.log('    picture saved: ' + fp); } catch (e) {} }
    } catch (e) { console.log('  the new canvas pictures were not read: ' + String(e.message).slice(0, 120)); }
    if (r.rosErr) console.log('  NEW DRAW RECORDS not read: ' + r.rosErr);
    else { const ro = r.ros || [], room = ro.filter(x => x[1]).length, grp = (rows, f) => { const m = {}; rows.forEach((x) => { const k = f(x); m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
      console.log('  NEW DRAW RECORDS: ' + ro.length + ' (the walked room\'s pieces ' + room + ', the fight\'s own ' + (ro.length - room) + ') · by second: ' + grp(ro, x => Math.floor(x[0] / 1000) + 's').sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(e => e[0] + ':' + e[1]).join(' '));
      console.log('    by pass:\n' + grp(ro, x => (x[1] ? 'ROOM ' : 'own  ') + x[3]).slice(0, 14).map(e => '      ' + String(e[1]).padStart(5) + 'x  ' + e[0]).join('\n'));
      console.log('    the room\'s, by piece: ' + grp(ro.filter(x => x[1]), x => x[2] + ' (' + x[4] + ')').slice(0, 14).map(e => e[1] + 'x ' + e[0]).join(' · '));
      console.log('    the fight\'s own, by piece: ' + grp(ro.filter(x => !x[1]), x => x[2] + ' (' + x[4] + ')').slice(0, 22).map(e => e[1] + 'x ' + e[0]).join(' · '));
      /* WHAT THE PIECE HAD BEFORE: a room piece that "had" a record in a pass of the same kind (another depth) was prepared twice; one "never drawn" was out of every camera until the fight */
      console.log('    the room\'s, by what the piece had before the strike -> the pass of its new record:\n' + grp(ro.filter(x => x[1]), x => x[5] + '  ->  ' + String(x[3]).replace(/ cam .*$/, '')).slice(0, 16).map(e => '      ' + String(e[1]).padStart(5) + 'x  ' + e[0]).join('\n'));
      console.log('    the room\'s never drawn or made after, by piece: ' + grp(ro.filter(x => x[1] && !/^had /.test(x[5])), x => x[2] + ' (' + x[4] + ') ' + x[5].split(' ')[0]).slice(0, 16).map(e => e[1] + 'x ' + e[0]).join(' · '));
      console.log('    THE PASSES (id = target\'s kind - mrt - call depth): ' + (r.ctxs || []).join(' | ')); }
    try { console.log('  SHADER CACHE ' + label + ': ' + JSON.stringify(await page.evaluate(() => { const c = ThreeRenderer.shaderCache(); return { on: c.on, recipes: c.recipes, noted: c.noted, fwNoted: c.fwNoted, proven: c.proven, again: c.again, proofWaits: c.proofWaits, warmed: c.warmed, failed: c.failed, left: c.left, warmMs: c.warmMs, refused: c.refused, late: c.late }; }))); } catch (e) {}
    const asked = {}; r.rows.forEach((x) => { if (x[2] !== 'updateTexture' || !x[8]) return; asked[x[8]] = (asked[x[8]] || 0) + 1; });
    if (Object.keys(asked).length) console.log('  WHO ASKED FOR A CANVAS UPLOAD:\n' + Object.entries(asked).sort((a, b) => b[1] - a[1]).slice(0, 8).map(e => '    ' + String(e[1]).padStart(5) + 'x  ' + e[0]).join('\n'));
    const perSec = {}; r.pipesT.forEach((x) => { if (x[1] !== 'createBindGroup') return; const k = Math.floor(x[0] / 1000); perSec[k] = (perSec[k] || 0) + 1; });
    console.log('  BIND GROUPS by second after the strike: ' + Object.keys(perSec).sort((a, b) => a - b).map(k => k + 's:' + perSec[k]).join(' '));
    const top = (m, n) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => '    ' + String(e[1]).padStart(5) + 'x  ' + e[0]).join('\n');
    console.log('  TEXTURE CLONES since the last print (by stack):\n' + top(r.clones, 8) + '\n  TEXTURE DISPOSES (by stack):\n' + top(r.disp, 8) + '\n  BIND GROUP stacks (1 in 40):\n' + top(r.bgs, 8) + '\n  BUFFER stacks (1 in 8):\n' + top(r.bufs, 6));
  } catch (e) { console.log('UPLOADS ' + label + ' failed ' + String(e.message).slice(0, 200)); } };
  await page.goto('http://localhost:' + (process.env.EW_PORT || 3000) + '/?' + (flag('spells', false) && !flag('fight', false) ? '' : 'hq&') + 'nomenu3d&ew_gpu=' + GPU + (flag('q', '') ? '&' + String(flag('q', '')) : ''), { waitUntil: 'commit', timeout: 60000 });   // --q=<more of the address, e.g. twins=off>
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < 120000) { try { const st = await page.evaluate(() => [document.readyState, typeof window._hqEnter, typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq]); if (st[1] === 'function' && st[2]) { ok = true; break; } } catch (e) {} await sleep(800); }
  if (!ok) { console.log('page never ready', errs.slice(0, 5)); await browser.close(); process.exit(1); }
  /* --spells[=combos,strikes,casts]  THE SPELLS: a VS CPU match (--map, the flat Training Room) on the node renderer. Every dual tech
     (data.js COMBO_REGISTRY), every Entropy Strike type and every spell the party's own units carry is fired TWICE through the real
     engine call (the first use, then again), each under its own CPU profile. A line an action: its frames, the JS a frame took
     (middle / worst), every task over 50 ms, what it asked the GPU for (shader builds by name with --flags=EW_BUILD_COUNT, pictures,
     bind groups, buffers, pipelines), then what its busy stretches over 40 ms were made of. --only=<regex> on the action's name. */
  if (flag('spells', false) && !flag('fight', false)) {
    const MAP = String(flag('map', 'prebuilt_training')), WANT = flag('spells', true) === true ? 'combos,strikes,casts' : String(flag('spells', '')), ONLY = flag('only', '') ? new RegExp(String(flag('only', '')), 'i') : null;
    await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; try { localStorage.setItem('ew_cinematicActionCam', '1'); } catch (e) {} });
    for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
    await sleep(4000);
    if (flag('pre', false)) await page.evaluate((js) => { try { eval(js); } catch (e) { console.log('[HQ] PROBE pre failed ' + e.message); } }, String(flag('pre', '')));   // --pre in the spell mode too (a sampler set before the match)
    await page.evaluate(() => window._goToVsCpu()); await sleep(2500);
    console.log('launch', await page.evaluate((id) => { try { const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1; if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; } } catch (e) { return 'err:' + e.message; } return 'none'; }, MAP));
    await sleep(2500);
    /* THE ROOM IS READ FIRST (12-04): _msConfirm waits for the arena's room survey (map.js _msArenaGate) and starts again by itself; this
       probe started the match 2.5 s later whatever the survey said, so about every second run fought on the baked voxel board and not in
       the room (two different frames: compare the status line's "bundles"). Wait for the arena; `--voxel` asks for the voxel board. */
    if (flag('voxel', false)) await page.evaluate(() => { window.EW_HQ_NO_ROOM_IN_BATTLE = true; });
    else { let aw = 'none'; for (let i = 0; i < 90; i++) { aw = await page.evaluate((id) => { try { const a = (typeof window.hqArenaOf === 'function') ? window.hqArenaOf(id) : null; return !a ? 'none' : a.ready ? 'ready' : a.failed ? 'failed' : 'wait'; } catch (e) { return 'err'; } }, MAP); if (aw !== 'wait') break; await sleep(1000); } console.log('arena room ' + aw); await sleep(1500); }
    const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {} st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
    console.log('start', await page.evaluate(START));
    { let ok = 0; for (let i = 0; i < 120 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
    await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
    const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
    for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
    await sleep(Number(flag('settle', 20000)));
    lap('match on; status ' + JSON.stringify(await page.evaluate(() => { try { return ThreeRenderer.gpuStatus ? ThreeRenderer.gpuStatus() : null; } catch (e) { return String(e); } })).slice(0, 200));
    await upInstall();
    console.log('spot', await page.evaluate(() => {
      const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
      for (let y = 2; y < bh - 2; y++) for (let x = 4; x < bw - 2; x++) {
        let hs = [], bad = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
        const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x - bw / 2, y - bh / 2) * 0.3;
        if (s < bs) { bs = s; best = { x, y }; }
      }
      if (!best) best = { x: bw >> 1, y: bh >> 1 };
      best.far = { x: 0, y: 0 }; window.__cbSpot = best; return JSON.stringify([bw, bh, best, bs]);
    }));
    /* the list */
    const LIST = await page.evaluate((want) => { const out = [], st = GAME.state, W = want.split(',');
      if (W.indexOf('moves') >= 0) { out.push({ kind: 'move', name: 'Walk a square north', dx: 0, dy: -1 }); out.push({ kind: 'move', name: 'Walk a square west', dx: -1, dy: 0 }); }
      if (W.indexOf('combos') >= 0) Object.values(window.COMBO_REGISTRY || COMBO_REGISTRY).forEach(c => out.push({ kind: 'combo', name: c.name }));
      if (W.indexOf('strikes') >= 0) (typeof ENTROPY_STRIKE_TYPE_ORDER !== 'undefined' ? ENTROPY_STRIKE_TYPE_ORDER : ['human']).forEach(t => out.push({ kind: 'strike', name: 'Entropy Strike ' + t, type: t }));
      if (W.indexOf('casts') >= 0) st.units.filter(u => u.player === 1).forEach((u) => { (u.spells || []).forEach((sp, i) => { if (sp && sp.name) out.push({ kind: 'cast', name: (u.race || u.name || 'unit') + ': ' + sp.name, uid: u.id, slot: i }); }); });
      return out; }, WANT);
    const acts = LIST.filter(a => !ONLY || ONLY.test(a.name));
    console.log('SPELLS: ' + acts.length + ' actions (' + ['move', 'combo', 'strike', 'cast'].map(k => acts.filter(a => a.kind === k).length + ' ' + k).join(', ') + '), each twice');
    const FIRE = (a) => {
      const st = GAME.state, p1 = st.units.filter(u => u.player === 1), foe = st.units.find(u => u.player === 2); if (p1.length < 2 || !foe) return { err: 'units' };
      st.controllers = { 1: 'local', 2: 'local' };
      st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = []; u.statuses && (u.statuses.length = 0); u._lastComboRound = -99; u._spellCooldowns = {}; u._spellsUsedThisTurn = {}; });
      const P = window.__cbSpot, put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
      let A = p1[0], B = p1[1];
      if (a.kind === 'cast') { A = st.units.find(u => u.id === a.uid) || A; B = p1.find(u => u !== A); }
      put(foe, P.x, P.y); put(A, P.x - 2, P.y); put(B, P.x - 2, P.y + 1);
      { let k = 0; st.units.forEach(u => { if (u !== A && u !== B && u !== foe) put(u, P.far.x + (u.player === 1 ? 0 : 1), P.far.y + (k++ % 3)); }); }
      A.ap = 9; B.ap = 9; A.movesLeft = 9; A.hasMoved = false; A.hasAttacked = false; st._blitzActiveUnitId = A.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false; st.winner = null;
      try { setUnitFacing(A, 1, 0); setUnitFacing(B, 1, -1); } catch (e) {}
      try { if (window.__ewFireWhole) ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}   // (the set-up moves the units: the roster rebuilds what moved, as a walk would)
      const b = window.EW_BUILD_COUNT; window.__ewBC0 = (b && b !== true) ? Object.assign({}, b) : {};
      const t0 = performance.now(); let r = 0;
      try {
        if (a.kind === 'move') { if (A.__ty) A.types = A.__ty; st.selectedUnitId = A.id; st.actionMode = 'move'; const X = A.x + a.dx, Y = A.y + a.dy; r = GAME.doMove(A, X, Y, getHeightAt(X, Y)); if (r === undefined) r = 1; }
        else if (a.kind === 'combo') { const R = window.COMBO_REGISTRY || COMBO_REGISTRY, key = Object.keys(R).find(k => R[k].name === a.name); if (!key) return { err: 'no combo' }; const tt = key.split('|'); A.__ty = A.__ty || A.types; B.__ty = B.__ty || B.types; A.types = [tt[0]]; B.types = [tt[1]]; r = GAME.doComboAttack(A, B, foe.x, foe.y, foe.z); }
        else if (a.kind === 'strike') { if (A.__ty) A.types = A.__ty; if (B.__ty) B.types = B.__ty; st.entropyGauge = st.entropyGauge || {}; st.entropyGauge[1] = window.ENTROPY_GAUGE_MAX || 100; r = window.doEntropyStrike(A, a.type); }
        else { if (A.__ty) A.types = A.__ty; const sp = A.spells[a.slot]; st.actionMode = 'spell'; st.selectedTool = sp.name; const self = !!sp.aoeOriginSelf || !(sp.range > 0), order = self ? [A, foe, B] : (sp.type === 'heal' || sp.type === 'buff') ? [B, A, foe] : [foe, B, A];
          for (const t of order) { A.ap = 9; r = GAME.doSpell(A, t.x, t.y, t.z); if (r) break; st.actionMode = 'spell'; st.selectedTool = sp.name; } }
      } catch (e) { return { err: 'threw ' + e.message }; }
      return { r: r === true ? 1 : (r || 0), at: t0 };
    };
    /* --gpucount in the spell mode: the WebGPU calls of each action, A FRAME (passes begun, submits, draws, bundles run, bind group
       sets, buffer writes): what the GPU side is asked to do in a split screen against a standing frame (12-04, mondo's own play:
       a repeat Entropy Strike is 28 ms a frame OUTSIDE the game's code) */
    const gpuSnap = async () => (flag('gpucount', false) ? page.evaluate(() => [Object.assign({}, window.__ewGpuCalls || {}), window.__ewGpuBytes || 0]).catch(() => null) : null);
    const gpuLine = (g0, g1, frames) => { if (!g0 || !g1) return ''; const f = Math.max(1, frames), d = []; for (const k in g1[0]) { const v = (g1[0][k] || 0) - (g0[0][k] || 0); if (v > 0) d.push([k, v]); } d.sort((x, y) => y[1] - x[1]);
      return '\n    GPU calls a frame (' + frames + ' frames): ' + d.slice(0, 16).map(x => x[0].replace(/^(RenderPassEncoder|CommandEncoder|Queue|Device|RenderBundleEncoder)\./, (m0, c) => ({ RenderPassEncoder: 'pass.', CommandEncoder: 'enc.', Queue: 'queue.', Device: 'device.', RenderBundleEncoder: 'bundle.' })[c]) + ' ' + (x[1] / f).toFixed(x[1] / f < 10 ? 1 : 0)).join(' · ') + ' · written ' + (((g1[1] - g0[1]) / f) / 1024).toFixed(0) + ' KB'; };
    const one = async (a, nth) => {
      const cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
      const gpu0 = await gpuSnap();
      const r = await page.evaluate(FIRE, a);
      if (r.err || !r.r) { await cdp.send('Profiler.stop'); await cdp.detach(); console.log('SPELL ' + a.name + ' #' + nth + ': NOT FIRED ' + JSON.stringify(r)); return; }
      /* --shots=<dir>  pictures of the action as drawn (a run WITHOUT --nodraw): one 1.5 s in, one every second after, one at its end.
         They are what proves a change to the plates or the hit numbers on the renderer mondo plays on (RULE #1c). */
      const SH = flag('shots', false) ? String(flag('shots', '')) : '', shot = async (tag) => { if (!SH || (nth !== 1 && !flag('shots2', false))) return; try { await page.screenshot({ path: SH + '/' + LABEL + '-' + a.name.replace(/[^A-Za-z0-9]+/g, '_') + '-' + nth + '-' + tag + '.png' }); } catch (e) { console.log('    (no picture: ' + e.message.slice(0, 80) + ')'); } };
      await sleep(1500); await shot('a');
      for (let i = 0; i < 80; i++) { if (await page.evaluate(() => { try { return camera._cineShotId == null && !GAME.state._actionExecuting; } catch (e) { return !GAME.state._actionExecuting; } }).catch(() => true)) break; await sleep(250); if (i % 4 === 3 && i < 20) await shot('b' + ((i + 1) >> 2)); }
      await shot('z');
      await sleep(1200);
      const { profile } = await cdp.send('Profiler.stop'); await cdp.detach();
      if (flag('profile', false)) { try { fs.writeFileSync(String(flag('profile', '')) + '-' + String(a.name).replace(/[^a-z0-9]+/gi, '_') + '-' + nth + '.cpuprofile', JSON.stringify(profile)); } catch (e) {} }   // --profile=<prefix>: each action's profile (prof-read.js)
      const m = await page.evaluate((at) => { const B = window.__ewBusy || [], L = window.__ewLong || [], fr = new Map(); let end = performance.now();
        for (let i = B.length - 3; i >= 0; i -= 3) { if (B[i + 1] < at) break; fr.set(B[i], (fr.get(B[i]) || 0) + B[i + 2]); }
        const js = [...fr.values()].sort((x, y) => x - y), long = []; for (let i = 0; i < L.length; i += 2) if (L[i] + L[i + 1] >= at) long.push([Math.round(L[i] - at), Math.round(L[i + 1])]);
        const U = window.__ewUp || {}, rows = (U.rows || []).filter(x => x[0] >= at && x[2] === 'updateTexture'), cnt = {}; (U.pipes || []).forEach((x) => { if (x[0] >= at) cnt[x[1]] = (cnt[x[1]] || 0) + 1; });
        const tex = {}; rows.forEach((x) => { const k = x[6] + (x[3] ? ' AGAIN' : '') + ' (' + x[7] + ')'; const e = tex[k] || (tex[k] = [0, 0]); e[0]++; e[1] += x[1]; });
        const b = window.EW_BUILD_COUNT, z = window.__ewBC0 || {}, builds = []; if (b && b !== true) for (const k in b) { const d = (b[k] | 0) - (z[k] | 0); if (d > 0) builds.push([k, d]); } builds.sort((x, y) => y[1] - x[1]);
        const nbs = {}; (U.nb || []).forEach((x) => { if (x[0] < at) return; const k = x[3] + ' · ' + x[2] + ' · ' + x[1]; nbs[k] = (nbs[k] || 0) + 1; });
        const who = {}; rows.forEach((x) => { if (!x[8]) return; const k = x[6].replace(/ canvas.*$/, '') + (x[3] ? ' AGAIN' : '') + ' by ' + x[8]; who[k] = (who[k] || 0) + 1; });
        return { secs: (end - at) / 1000, n: js.length, mid: js.length ? js[js.length >> 1] : 0, p95: js.length ? js[Math.floor(js.length * 0.95)] : 0, worst: js.length ? js[js.length - 1] : 0, over33: js.filter(v => v > 33).length, long, pics: rows.length, picMs: rows.reduce((s0, x) => s0 + x[1], 0), tex: Object.entries(tex).sort((x, y) => y[1][1] - x[1][1]).slice(0, 6).map(e => e[1][0] + 'x ' + e[0]), cnt, builds, nbs: Object.entries(nbs).sort((x, y) => y[1] - x[1]).slice(0, 14).map(e => e[1] + 'x ' + e[0]), who: Object.entries(who).sort((x, y) => y[1] - x[1]).slice(0, 9).map(e => e[1] + 'x ' + e[0]) }; }, r.at);
      const nb = m.builds.reduce((s0, x) => s0 + x[1], 0);
      const gpu1 = await gpuSnap();
      try { m.heap = await page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0)); } catch (e) { m.heap = 0; }
      console.log('SPELL ' + a.name + ' #' + nth + ' [heap ' + m.heap + ' MB]: ' + m.secs.toFixed(1) + ' s, ' + m.n + ' frames · frame JS middle ' + m.mid.toFixed(1) + ' / p95 ' + m.p95.toFixed(1) + ' / worst ' + m.worst.toFixed(0) + ' ms · ' + m.over33 + ' frames over 33 ms · long tasks ' + (m.long.length ? m.long.map(l => '+' + l[0] + ':' + l[1]).join(' ') : 'none') +
        '\n    GPU asks: ' + nb + ' shader builds · ' + m.pics + ' pictures (' + m.picMs.toFixed(0) + ' ms) · ' + JSON.stringify(m.cnt) +
        (nb ? '\n    builds: ' + m.builds.slice(0, 10).map(x => x[1] + 'x ' + x[0]).join(' | ') : '') + (m.pics ? '\n    pictures: ' + m.tex.join(' | ') : '') + gpuLine(gpu0, gpu1, m.n));
      if (m.nbs.length && (nth === 2 || flag('who', false))) console.log('    shader builds, by pass:\n      ' + m.nbs.join('\n      '));
      if (m.who.length && (nth === 2 || flag('who', false))) console.log('    canvases, by who asked:\n      ' + m.who.join('\n      '));
      /* what the action made NEW on the GPU side, by piece (12-04: a repeat Entropy Strike asked for about 1,000 buffers): three's new
         draw records since the action began, by pass and by piece, and (--flags=EW_FREE_WHO) what was let go, by the game code that did it */
      if (nth === 2 || flag('who', false)) { try { const x = await page.evaluate((at) => { const U = window.__ewUp || {}, ro = (U.ros || []).filter(r => r[0] >= at), g = (f) => { const mm = {}; ro.forEach((r) => { const k = f(r); mm[k] = (mm[k] || 0) + 1; }); return Object.entries(mm).sort((a, b) => b[1] - a[1]); };
            const fw = (ThreeRenderer.freeWho && window.EW_FREE_WHO) ? ThreeRenderer.freeWho(true) : null;
            return { n: ro.length, pass: g(r => r[3].replace(/ lights \d+/, '')).slice(0, 6), piece: g(r => r[2] + ' (' + r[4] + ')').slice(0, 16), fw }; }, r.at);
          if (x.n) console.log('    new draw records: ' + x.n + '\n      by pass: ' + x.pass.map(e => e[1] + 'x ' + e[0]).join(' | ') + '\n      by piece: ' + x.piece.map(e => e[1] + 'x ' + e[0]).join(' · '));
          if (x.fw && x.fw.n) console.log('    let go: ' + x.fw.n + ' GPU buffers and textures (' + x.fw.queued + ' waiting)\n' + x.fw.rows.slice(0, 10).map(e => '      ' + String(e[0]).padStart(5) + 'x  ' + e[1]).join('\n')); } catch (e) { console.log('    (new draw records not read: ' + String(e.message).slice(0, 100) + ')'); } }
      else { try { await page.evaluate(() => { if (ThreeRenderer.freeWho && window.EW_FREE_WHO) ThreeRenderer.freeWho(true); }); } catch (e) {} }
      const sg = busySegs(profile, Number(flag('segmin', 40)), 7, 4); if (sg) console.log(sg);
      if (flag('profile', false)) fs.writeFileSync(String(flag('profile', '')).replace(/(\.cpuprofile)?$/, '-' + a.name.replace(/[^A-Za-z0-9]+/g, '_') + '-' + nth + '.cpuprofile'), JSON.stringify(profile));      /* --unitscheck  THE ROSTER STANDS, checked: the roster as it stands after the action against the same roster rebuilt whole */
      if (flag('unitscheck', false)) { try { const d = await page.evaluate(async () => { const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const turn = () => { const st = GAME.state; return [st._blitzActiveUnitId, st.selectedUnitId, st._actionExecuting ? 1 : 0, st.units.map(u => [u.id, u.x, u.y, u.z, u.hp, u.mp, u.ap, u.dead ? 1 : 0, u._dying ? 1 : 0, Object.keys(u.status || {}).filter(k => u.status[k]).join('+')].join(':')).join('|')].join('#'); };
          let diff = [], n = 0, tries = 0, far = 0;
          for (; tries < 4; tries++) { await raf(); const t0 = turn(), A = ThreeRenderer.rosterSnap(); ThreeRenderer.rosterWhole(); await raf(); await raf(); const B = ThreeRenderer.rosterSnap(); if (turn() !== t0) { await new Promise(r => setTimeout(r, 700)); continue; }   // (the match moved on between the two reads: read again)
            diff = []; const ids = new Set([...Object.keys(A), ...Object.keys(B)]); n = ids.size; ids.forEach((id) => { const a = A[id], b = B[id]; if (!a || !b) { diff.push(id + ': ' + (a ? 'only in the kept roster' : 'only in the whole rebuild')); return; } for (const k in b) if (String(a[k]) !== String(b[k])) { if (k === 'plate' && String(a[k]).replace(/tp-(far|shot) /g, '') === String(b[k]).replace(/tp-(far|shot) /g, '')) { far++; continue; }   /* (two classes follow the camera and the spell shot, set every frame from the live state: the small plate (tp-far, which holds on 10 % nearer than it comes on, so a kept plate remembers which side it came from) and the hit body's bars-only plate (tp-shot); a shot that ends between the two reads moves both) */
              diff.push(id + ' ' + k + ': kept "' + a[k] + '" whole "' + b[k] + '"'); } }); break; }
          return { n, diff, tries, far, st: ThreeRenderer.rosterStats() }; });
        console.log('    ROSTER CHECK: ' + (d.tries >= 4 ? 'NOT READ (the match never stood still)' : d.diff.length ? d.diff.length + ' DIFFERENCES\n      ' + d.diff.slice(0, 12).join('\n      ') : 'the kept roster equals a whole rebuild (' + d.n + ' units' + (d.far ? ', ' + d.far + ' plates apart only by the camera / the shot' : '') + ')') + ' · ' + JSON.stringify(d.st)); } catch (e) { console.log('    ROSTER CHECK failed ' + String(e.message).slice(0, 200)); } }
    };
    { /* THE FIGHT STANDING STILL: what a frame of the match costs with nothing cast */
      if (flag('idlewait', false)) await sleep(Number(flag('idlewait', 0)) * 1000);   // --idlewait=<s>: the standing sample starts this long after the match is on (past the grass growing in and the first plates)
      const cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
      const gpuS0 = await gpuSnap(); const at = await page.evaluate(() => performance.now()); await cdp.send('Profiler.start'); await sleep(Number(flag('idle', 8)) * 1000);
      const { profile } = await cdp.send('Profiler.stop'); await cdp.detach(); const gpuS1 = await gpuSnap();
      const m = await page.evaluate((at) => { const B = window.__ewBusy || [], fr = new Map(); for (let i = B.length - 3; i >= 0; i -= 3) { if (B[i + 1] < at) break; fr.set(B[i], (fr.get(B[i]) || 0) + B[i + 2]); } const js = [...fr.values()].sort((x, y) => x - y); const cnt = {}; ((window.__ewUp || {}).pipes || []).forEach((x) => { if (x[0] >= at) cnt[x[1]] = (cnt[x[1]] || 0) + 1; }); return { n: js.length, mid: js.length ? js[js.length >> 1] : 0, p95: js.length ? js[Math.floor(js.length * 0.95)] : 0, worst: js.length ? js[js.length - 1] : 0, cnt, pics: ((window.__ewUp || {}).rows || []).filter(x => x[0] >= at && x[2] === 'updateTexture').length }; }, at);
      console.log('THE FIGHT STANDING STILL: ' + m.n + ' frames · frame JS middle ' + m.mid.toFixed(1) + ' / p95 ' + m.p95.toFixed(1) + ' / worst ' + m.worst.toFixed(0) + ' ms · pictures ' + m.pics + ' · device calls ' + JSON.stringify(m.cnt) + gpuLine(gpuS0, gpuS1, m.n));
      if (flag('profile', false)) fs.writeFileSync(String(flag('profile', '')).replace(/(\.cpuprofile)?$/, '-idle.cpuprofile'), JSON.stringify(profile));
      analyze(profile, m.n);
      /* --shots: the standing fight's own picture (the board, the plates at rest) */
      if (flag('shots', false)) { try { await page.screenshot({ path: String(flag('shots', '')) + '/' + LABEL + '-standing.png' }); } catch (e) { console.log('    (no standing picture: ' + e.message.slice(0, 80) + ')'); } }
      /* --panes=<n>  THE SPLIT SCREEN, the old way against the new in one match (the steady 60 thread, piece 8): the combo's and the
         Entropy Strike's panes are shown by hand over the first n of P1's units (2 to 4) and held for --panesecs (6) seconds,
         first drawn the old way (window.EW_PANES_ATLAS: each pane its own camera into the atlas), then the new (in the chain's
         own scene pass, by the battle's camera), each twice (#1 = the first time that way is ever drawn: what it builds; #2 = a
         repeat). Per run: the frame's JS, the device asks, the WebGPU calls a frame (--gpucount), the top functions; with
         --shots a picture of each, which must show the same thing. */
      if (flag('panes', false)) await panesPhase(page, context, gpuSnap, gpuLine);
      await page.evaluate(() => { const U = window.__ewUp; if (U) { U.clones = {}; U.disp = {}; U.bgs = {}; U.bufs = {}; } });
      /* --draws  WHAT A STANDING FRAME DRAWS: every draw of 3 s of the standing fight, by pass (its target) and by what the piece
         belongs to (the two named groups over it), a frame. The steady cost of a fight's frame is its count of single draws. */
      if (flag('draws', false)) { try { const d = await page.evaluate(async () => { const R = ThreeRenderer.hq.dev.renderer(), B = R.backend, d0 = B.draw, by = {}, pass = {}; let n = 0, frames = 0, on = true;
          B.draw = function (ro) { try { n++; const o = ro.object, c = ro.context, t = c && c.renderTarget, m = ro.material; let top = '', sec = '', q = o; const chain = []; for (let d = 0; q && d < 40; d++, q = q.parent) chain.push(q);
              for (let i = chain.length - 2; i >= 0 && !sec; i--) { const nm = chain[i].name || ''; if (!nm) continue; if (!top) top = nm; else sec = nm; }
              const pk = (c ? 'pass ' + c.id : 'pass ?') + (t ? ' ' + t.width + 'x' + t.height + (t.depthTexture && !(t.texture && t.texture.format !== undefined && t.textures && t.textures.length > 1) && m && m.isShadowPassMaterial ? ' shadow' : '') : ' screen') + (m && m.isShadowPassMaterial ? ' (shadow look)' : '');
              pass[pk] = (pass[pk] || 0) + 1;
              /* a piece under no named group is told by its own marks: the `_ew_*` keys on it and on the first marked group over it, and its shape */
              if (!top) { const marks = (x) => Object.keys(x).filter(kk => kk.indexOf('_ew') === 0 && x[kk] !== undefined && x[kk] !== false && x[kk] !== null).slice(0, 4).join(','); let own = marks(o), up = ''; for (let i = 1; i < chain.length - 1 && !up; i++) up = marks(chain[i]); const g = o.geometry, gp = g && g.attributes && g.attributes.position; top = '?[' + (own || '-') + ' ^' + (up || '-') + ' ' + (g ? g.type.replace('Geometry', '') : '') + (gp ? gp.count : '') + ' d' + (chain.length - 1) + ']'; }
              const k = pk + ' | ' + String(top || '?').slice(0, top && top.charAt(0) === '?' ? 90 : 22) + ' > ' + String(sec || '-').replace(/[0-9]+/g, '#').slice(0, 22) + ' | ' + (o.isSkinnedMesh ? 'skinned' : o.isInstancedMesh ? 'batch' : o.isSprite ? 'sprite' : o.isPoints ? 'points' : o.isLine ? 'line' : 'mesh') + ' ' + (m ? m.type.replace('Material', '') : '?');
              by[k] = (by[k] || 0) + 1; } catch (e) {} return d0.apply(this, arguments); };
          const tick = () => { if (!on) return; frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
          await new Promise(r => setTimeout(r, 3000)); on = false; B.draw = d0;
          /* THE BOARD: how the classic board stands (tile roots, how many are folded into the merged board, why the rest are not) */
          let board = null; try { const sc = ThreeRenderer.hq.dev.scene(), st = (typeof GAME !== 'undefined' && GAME.state) || {}; let roots = 0, hid = 0, vis = 0, merged = 0, meshes = 0, lava = 0, canopy = 0, rise = 0, fluidN = 0; const terr = {};
              sc.traverse(o => { if (o._ew_mergedTerrain) merged++; if (o._ew_tileX !== undefined && o._ew_colFp !== undefined) { roots++; if (o._ew_mergedHidden) hid++; else { vis++; terr[o._ew_terrain] = (terr[o._ew_terrain] || 0) + 1; if (o._ew_isLava || o._ew_hasLava) lava++; if (o._ew_hasCanopy) canopy++; if (o._ew_riseBaseY !== undefined) rise++; o.traverse(q => { if (q.isMesh) meshes++; }); } } });
              let fg = null; try { fg = localStorage.getItem('ew_fogGrid'); } catch (e) {}
              board = { why: ThreeRenderer.terrainMergeStats ? ThreeRenderer.terrainMergeStats() : null, fog: !!st.fogOfWar, fogGridKey: fg, batching: ThreeRenderer.isTerrainBatching ? ThreeRenderer.isTerrainBatching() : null, roots, hid, vis, merged, visMeshes: meshes, lava, canopy, rise, terr }; } catch (e) { board = { err: String(e.message).slice(0, 120) }; }
          /* THE MATRIX WALK BY GROUP (piece 7): each top child of the fight's scene (and one level under a big one): how many objects hang
             under it, how many of them compose their own matrix (matrixAutoUpdate), and what three's own walk of it costs (20 walks, not forced) */
          let walk = []; try { const sc = ThreeRenderer.hq.dev.scene(), cnt = (o) => { let n = 0, a = 0; o.traverse(q => { n++; if (q.matrixAutoUpdate) a++; }); return [n, a]; };
              const row = (o, pre) => { const c = cnt(o), t0 = performance.now(); for (let i = 0; i < 20; i++) o.updateMatrixWorld(); const ms = (performance.now() - t0) / 20; return { k: pre + (o.name || o.type || '?') + (o.visible === false ? ' (hidden)' : '') + (o._ew_fz ? ' (frozen)' : ''), n: c[0], auto: c[1], ms: +ms.toFixed(3) }; };
              sc.children.forEach(c => { const r = row(c, ''); walk.push(r); if (r.n > 400) c.children.forEach(d => { const r2 = row(d, '  ' + (c.name || c.type) + ' / '); if (r2.n > 150) { walk.push(r2); if (r2.n > 1500) d.children.forEach(e => { const r3 = row(e, '    ' + (d.name || d.type) + ' / '); if (r3.n > 300) walk.push(r3); }); } }); });
              const t1 = performance.now(); for (let i = 0; i < 20; i++) sc.updateMatrixWorld(); walk.unshift({ k: 'THE WHOLE SCENE', n: cnt(sc)[0], auto: cnt(sc)[1], ms: +((performance.now() - t1) / 20).toFixed(3) }); } catch (e) { walk = [{ k: 'err ' + String(e.message).slice(0, 100), n: 0, auto: 0, ms: 0 }]; }
          return { n, frames, by, pass, board, walk }; });
        const f = Math.max(1, d.frames), top = (m, k) => Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, k).map(e => '    ' + (e[1] / f).toFixed(1).padStart(7) + ' a frame  ' + e[0]).join('\n');
        console.log('WHAT A STANDING FRAME DRAWS: ' + (d.n / f).toFixed(0) + ' single draws a frame over ' + d.frames + ' frames\n  BY PASS\n' + top(d.pass, 14) + '\n  BY PIECE\n' + top(d.by, 60) + '\n  THE BOARD ' + JSON.stringify(d.board) + '\n  THE MATRIX WALK BY GROUP (objects · composing their own matrix · ms a walk)\n' + (d.walk || []).map(w => '    ' + String(w.n).padStart(7) + ' ' + String(w.auto).padStart(7) + ' ' + w.ms.toFixed(3).padStart(8) + '  ' + w.k).join('\n')); } catch (e) { console.log('WHAT A STANDING FRAME DRAWS not read: ' + String(e.message).slice(0, 160)); } }
    }
    /* THE PAGE'S OWN WORK (12-04, piece 7): the browser's count and time of layouts and style recalcs over all the actions (CDP
       Performance.getMetrics: whoever's read forced them), what keeps hud.js THE RESTING HUD awake (every DOM write, transition and
       animation outside its churn layers, by the nearest id / class), and the HUD's own count of measured and skipped frames. */
    const pcdp = await context.newCDPSession(page); await pcdp.send('Performance.enable');
    const pmet = async () => { const o = {}; (await pcdp.send('Performance.getMetrics')).metrics.forEach(m => { o[m.name] = m.value; }); return o; };
    await page.evaluate(() => { const T = window.__ewDomT = { dom: {}, tr: {}, an: {}, n: 0 };
      const key = (n) => { if (!n) return '?'; if (n.nodeType !== 1) n = n.parentNode; const parts = []; for (let q = n, d = 0; q && q.nodeType === 1 && d < 3; q = q.parentNode, d++) { const c = (typeof q.className === 'string' ? q.className : (q.className && q.className.baseVal) || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.'); parts.push(q.id ? '#' + q.id : c ? '.' + c : q.tagName.toLowerCase()); if (q.id) break; } return parts.join(' < '); };
      const churn = (n) => { if (!n) return true; if (n.nodeType !== 1) n = n.parentNode; return !n || n.nodeType !== 1 || !!(n.closest && n.closest('#css2dOverlay, .ewPerfLens, .ew-qp-cone, #ewFpsCounter, .hrlg-sec, #gameTimer, .ew-sb-time')); };
      const add = (m, n, extra) => { if (churn(n)) return; const k = key(n) + (extra ? ' [' + extra + ']' : ''); m[k] = (m[k] || 0) + 1; T.n++; };
      new MutationObserver((recs) => { for (let i = 0; i < recs.length; i++) add(T.dom, recs[i].target, recs[i].type === 'attributes' ? recs[i].attributeName : recs[i].type === 'characterData' ? 'text' : 'kids'); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      ['transitionrun', 'transitionstart'].forEach(ev => window.addEventListener(ev, (e) => add(T.tr, e.target, e.propertyName), { capture: true, passive: true }));
      window.addEventListener('animationstart', (e) => add(T.an, e.target, e.animationName), { capture: true, passive: true }); });
    /* THE PAGE BY BRANCH (12-04, piece 7): how many elements the page holds and where (every branch of 400+, five levels down): a
       querySelector walks them, a style pass visits them */
    try { const dom = await page.evaluate(() => { const out = []; const walk = (el, depth) => { const n = el.getElementsByTagName('*').length + 1; if (n < 400) return;
          const k = el.id ? '#' + el.id : (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase());
          let st = ''; try { st = getComputedStyle(el).display === 'none' ? 'display:none' : (el.getClientRects().length ? '' : 'no box'); } catch (e) {}
          out.push([n, depth, k, st]); if (depth < 5) for (const c of el.children) walk(c, depth + 1); }; walk(document.body, 0); return { all: document.getElementsByTagName('*').length, out }; });
      console.log('THE PAGE BY BRANCH (' + dom.all + ' elements; every branch of 400+)\n' + dom.out.map(r => '    ' + String(r[0]).padStart(6) + '  ' + '  '.repeat(r[1]) + r[2] + (r[3] ? '  (' + r[3] + ')' : '')).join('\n')); } catch (e) { console.log('THE PAGE BY BRANCH not read: ' + e.message); }
    try { await page.evaluate(() => { if (ThreeRenderer.bvhWhy) ThreeRenderer.bvhWhy(true); }); } catch (e) {}
    const pm0 = await pmet(), hr0 = await page.evaluate(() => (window._ewHudRest ? window._ewHudRest() : null));
    for (const a of acts) { await one(a, 1); await sleep(800); await one(a, 2); await sleep(800); }
    try { const pm1 = await pmet(), hr1 = await page.evaluate(() => (window._ewHudRest ? window._ewHudRest() : null)), d = (k) => (pm1[k] || 0) - (pm0[k] || 0);
      console.log('THE PAGE\'S OWN WORK over all the actions: layouts ' + d('LayoutCount') + ' (' + (d('LayoutDuration') * 1000).toFixed(0) + ' ms) · style recalcs ' + d('RecalcStyleCount') + ' (' + (d('RecalcStyleDuration') * 1000).toFixed(0) + ' ms) · script ' + (d('ScriptDuration') * 1000).toFixed(0) + ' ms · tasks ' + (d('TaskDuration') * 1000).toFixed(0) + ' ms · DOM nodes ' + pm1.Nodes + ' · listeners ' + pm1.JSEventListeners);
      if (hr0 && hr1) console.log('THE RESTING HUD: measured ' + (hr1.ran - hr0.ran) + ' frames, skipped ' + (hr1.skipped - hr0.skipped) + ' · wakes ' + JSON.stringify(Object.keys(hr1.wakes).reduce((o, k) => { o[k] = hr1.wakes[k] - (hr0.wakes[k] || 0); return o; }, {})));
      const T = await page.evaluate(() => window.__ewDomT), top = (m, n) => Object.entries(m || {}).sort((x, y) => y[1] - x[1]).slice(0, n).map(e => '    ' + String(e[1]).padStart(6) + 'x  ' + e[0]).join('\n');
      console.log('WHAT KEEPS THE HUD AWAKE (' + T.n + ' wakes outside the churn layers)\n  DOM WRITES\n' + top(T.dom, 28) + '\n  TRANSITIONS\n' + top(T.tr, 12) + '\n  ANIMATIONS\n' + top(T.an, 12)); } catch (e) { console.log('THE PAGE\'S OWN WORK not read: ' + String(e.message).slice(0, 200)); }
    try { const st = await page.evaluate(() => { const U = window.__ewUp || {}; return { clones: U.clones, disp: U.disp, bgs: U.bgs, bufs: U.bufs }; }); const top = (m, n) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(e => '    ' + String(e[1]).padStart(5) + 'x  ' + e[0]).join('\n');
      console.log('OVER ALL THE ACTIONS\n  TEXTURE CLONES (by stack):\n' + top(st.clones, 8) + '\n  TEXTURE DISPOSES (by stack):\n' + top(st.disp, 8) + '\n  BIND GROUP stacks (1 in 40):\n' + top(st.bgs, 12) + '\n  BUFFER stacks (1 in 8):\n' + top(st.bufs, 12)); } catch (e) {}
    try { console.log('ROSTER ' + JSON.stringify(await page.evaluate(() => ThreeRenderer.rosterStats ? ThreeRenderer.rosterStats() : null))); } catch (e) {}
    /* piece 7's counters: the fight's room (frozen?), the page asks, the shader proof's waits, the frees, which rays walked a tree */
    try { const p7 = await page.evaluate(() => ({ still: ThreeRenderer.fightRoomStill && ThreeRenderer.fightRoomStill(), asks: ThreeRenderer.pageAsks && ThreeRenderer.pageAsks(), cnt: ThreeRenderer.dipCounters && ThreeRenderer.dipCounters(), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, free: ThreeRenderer.freeWho && ThreeRenderer.freeWho(), bvh: ThreeRenderer.bvhWhy && ThreeRenderer.bvhWhy() }));
      try { const tk = await page.evaluate(() => window.__ewTpCheck || null); if (tk) console.log('THE CUBE PLATE\'S KEPT BOX against the page\'s own (px off): ' + JSON.stringify(tk)); } catch (e) {}
      console.log('THE FIGHT\'S ROOM ' + JSON.stringify(p7.still) + '\nTHE PAGE ASKS ' + JSON.stringify(p7.asks) + '\nBUILT AND FREED ' + JSON.stringify(p7.cnt) + ' · JS heap ' + p7.heapMB + ' MB');
      if (freezeLog.length) console.log('THE FREEZE SAID\n' + freezeLog.map(l => '    ' + l).join('\n'));
      if (p7.free && p7.free.n) console.log('WHO FREES (' + p7.free.n + ' GPU buffers and textures let go, ' + p7.free.queued + ' waiting)\n' + p7.free.rows.map(r => '    ' + String(r[0]).padStart(6) + 'x  ' + r[1]).join('\n'));
      if (p7.bvh && p7.bvh.rows) console.log('WHICH RAYS WALK A TREE ' + JSON.stringify(p7.bvh.stat) + '\n    rays  tris walked plain  what\n' + p7.bvh.rows.map(r => '    ' + String(r[0]).padStart(6) + ' ' + String(r[1]).padStart(10) + '  ' + r[2]).join('\n')); } catch (e) { console.log('piece 7 counters not read: ' + e.message); }
    try { console.log('CLIPS ' + JSON.stringify(await page.evaluate(() => ThreeRenderer.libStats ? ThreeRenderer.libStats() : null))); } catch (e) {}
    try { const pb = await page.evaluate(() => (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.perfBeacon) ? ThreeRenderer.perfBeacon(true) : null); await sleep(400);
      console.log('PERF BEACON: ' + perfPosts.length + ' lines posted to /api/perf' + (perfPosts.length ? ', sizes ' + perfPosts.map(x => x.length).join(' ') : '') + '\n  the last: ' + (pb ? JSON.stringify(pb).slice(0, 3000) : 'none')); } catch (e) { console.log('PERF BEACON not read ' + e.message); }
    if (flag('evalend', false)) { const ej = String(flag('evalend', '')), js = ej.startsWith('@') ? fs.readFileSync(ej.slice(1), 'utf8') : ej;   // --evalend in the spell mode too
      try { console.log('END ' + LABEL + ' ' + JSON.stringify(await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'evalend failed ' + e.message; } }, js))); } catch (e) { console.log('END failed ' + e.message); } }
    if (flag('shotend', false)) { try { await page.screenshot({ path: String(flag('shotend', '')) }); console.log('SHOT ' + String(flag('shotend', ''))); } catch (e) { console.log('SHOT failed ' + e.message.slice(0, 120)); } }   // --shotend in the spell mode too (after --evalend: the picture a scripted step left)
    console.log('SPELLS DONE'); console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); console.log('LOGS', JSON.stringify(logs.slice(0, 20)));
    await browser.close();
    return;
  }
  await page.evaluate((post) => { window.EW_HQ_NO_POST = !post; window.EW_HQ_DEBUG = true; window.EW_DISABLE_CAST = true; window.EW_HQ_VARIANT = 'none'; }, !!flag('post', false));
  if (flag('pre', false)) await page.evaluate((js) => { try { eval(js); } catch (e) { console.log('[HQ] PROBE pre failed ' + e.message); } }, String(flag('pre', '')));
  /* --loadprofile[=<file>]: THE LOAD's own profile, from the entry to the card's drop (the walk's profile starts after it) */
  let cdpL = null;
  if (flag('loadprofile', false)) { await page.evaluate(() => { window.__ewLoadF = 0; const f = () => { window.__ewLoadF++; (window.__ewRawRaf || requestAnimationFrame)(f); }; (window.__ewRawRaf || requestAnimationFrame)(f); });
    cdpL = await context.newCDPSession(page); await cdpL.send('Profiler.enable'); await cdpL.send('Profiler.setSamplingInterval', { interval: 500 }); await cdpL.send('Profiler.start'); }
  const tEnter = Date.now();
  await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
  lap('entering ' + room);
  const rdy = await fast.roomReady(page, { timeout: Number(flag('wait', 420000)) });
  if (!rdy.ok) console.log('ROOM NOT READY');
  lap('room ready');
  if (cdpL) { const { profile: profL } = await cdpL.send('Profiler.stop'); await cdpL.detach(); const nF = await page.evaluate(() => window.__ewLoadF | 0);
    const lf = flag('loadprofile', ''); if (typeof lf === 'string' && lf.length > 1) fs.writeFileSync(lf, JSON.stringify(profL));
    console.log('THE LOAD ' + LABEL + ': ' + ((Date.now() - tEnter) / 1000).toFixed(1) + ' s from the entry to the card\'s drop, ' + nF + ' frames · ' + JSON.stringify(await page.evaluate(() => { try { return [ThreeRenderer.hq.dev.loadStats(), ThreeRenderer.hq.dev.freeze(), ThreeRenderer.hq.dev.seatCheck()]; } catch (e) { return String(e); } })).slice(0, 2600));
    analyze(profL, nF);
    if (flag('tree', false)) String(flag('tree', '')).split(',').filter(Boolean).forEach((t) => { const [fn, d] = t.split(':'); tree(profL, nF, fn, Number(d) || 2); }); }
  await page.evaluate(() => { for (const id of ['hqLoad', 'hqPrompt', 'hqStrip', 'hqToast']) { const h = document.getElementById(id); if (h) h.style.display = 'none'; } });
  if (AT.length >= 2 && isFinite(AT[0])) await page.evaluate((v) => { try { if (window._hqPauseDrop) window._hqPauseDrop(); if (window._hqResume) window._hqResume(); } catch (e) {} ThreeRenderer.hq.dev.teleport(v); }, { x: AT[0], z: AT[1], ground: true, y: 0.1, face: Number(flag('face', 180)), pitch: -0.18, fp: false, dist: 4.2 });
  if (flag('eval', false)) await page.evaluate((js) => { try { eval(js); } catch (e) { console.log('[HQ] PROBE eval failed ' + e.message); } }, String(flag('eval', '')));
  await page.evaluate(() => { try { ThreeRenderer.perfLens.toggle(true); const el = document.getElementById('ewPerfLens'); if (el) el.style.display = 'none'; } catch (e) {} });
  await fast.settle(page, Number(flag('settle', 6000)));
  lap('settled; status ' + JSON.stringify(await page.evaluate(() => { try { return ThreeRenderer.gpuStatus ? ThreeRenderer.gpuStatus() : null; } catch (e) { return String(e); } })).slice(0, 300));
  /* --grassab=x,z;x,z;…  THE GRASS, SLICED AGAINST WHOLE: at each spot the field is grown twice (the cell in slices, then
     window.EW_HQ_GRASS_WHOLE_CELL = the old whole-cell build) and every cell's corners and colours are summed: the two fields must be
     the same field. Prints each build's time and its longest tick. */
  if (flag('grassab', false)) {
    const spots = String(flag('grassab', '')).split(';').map(t => t.split(',').map(Number)).filter(v => v.length >= 2 && isFinite(v[0]));
    const grow = async (whole) => {
      await page.evaluate((w) => { window.EW_HQ_GRASS_WHOLE_CELL = !!w; window._ewHqGrass = null; window.EW_HQ_GRASS.flush(); }, whole);
      let calm = 0, st = null; const t0 = Date.now();
      while (Date.now() - t0 < 180000 && calm < 4) { await sleep(700); st = await page.evaluate(() => window._ewHqGrass); calm = (st && st.cells > 0 && st.waiting === 0) ? calm + 1 : 0; }
      const sum = await page.evaluate(() => { const out = {}; let n = 0; let root = ThreeRenderer.hq.dev.playerGroup(); while (root && root.parent) root = root.parent;
        (root || { traverse() {} }).traverse((o) => { if (!o.isMesh || o.name !== 'ew_hq_grass') return; n++; const g = o.geometry, bs = g.boundingSphere, P = g.attributes.position.array, C = g.attributes.color.array, A = g.attributes.aGg.array; let sp = 0, sc2 = 0, sa = 0;
          for (let i = 0; i < P.length; i++) sp += P[i] * ((i % 7) + 1); for (let i = 0; i < C.length; i++) sc2 += C[i] * ((i % 5) + 1); for (let i = 0; i < A.length; i++) sa += A[i] * ((i % 3) + 1);
          out[bs.center.x.toFixed(2) + ',' + bs.center.z.toFixed(2) + ',' + bs.radius.toFixed(3) + ',' + P.length] = [sp, sc2, sa]; });
        return { n, out }; });
      return { st, sum, secs: (Date.now() - t0) / 1000 };
    };
    for (const sp of spots) {
      await page.evaluate((v) => { ThreeRenderer.hq.dev.teleport(v); }, { x: sp[0], z: sp[1], ground: true, y: 0.1, face: 0, pitch: -0.18, fp: false, dist: 4.2 });
      await sleep(3000);
      const A = await grow(false), B = await grow(true);
      const ka = Object.keys(A.sum.out), kb = Object.keys(B.sum.out); let diff = 0, miss = 0;
      ka.forEach((k) => { const b = B.sum.out[k]; if (!b) { miss++; return; } const a = A.sum.out[k]; if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2]) diff++; });
      kb.forEach((k) => { if (!A.sum.out[k]) miss++; });
      const row = (r) => r.st ? (r.st.cells + ' cells, ' + r.st.tufts + ' tufts, ' + r.st.tris + ' tris, built in ' + r.st.spentMs + ' ms of ticks (' + r.secs.toFixed(1) + ' s), longest tick ' + r.st.worstMs + ' ms' + (r.st.slices != null ? ', ' + r.st.slices + ' cells cut by the clock' : '')) : 'no field';
      console.log('GRASS A/B at ' + sp.join(',') + ': ' + ((diff || miss || !ka.length) ? 'DIFFERENT (' + diff + ' cells differ, ' + miss + ' missing on a side)' : 'THE SAME FIELD (' + ka.length + ' cells, every corner and colour)') + '\n  sliced: ' + row(A) + '\n  whole:  ' + row(B));
    }
    await page.evaluate(() => { window.EW_HQ_GRASS_WHOLE_CELL = false; window.EW_HQ_GRASS.flush(); });
    if (AT.length >= 2 && isFinite(AT[0])) await page.evaluate((v) => { ThreeRenderer.hq.dev.teleport(v); }, { x: AT[0], z: AT[1], ground: true, y: 0.1, face: Number(flag('face', 180)), pitch: -0.18, fp: false, dist: 4.2 });
    await sleep(8000);
  }
  /* --fightsteady=<secs>: A FRAME OF THE WALK AGAINST A FRAME OF THE FIGHT, the same room, the same spot, nothing happening: a profile
     of N seconds standing in the walked room before the strike ('walk'), and of N seconds of each fight after its start's
     seconds ('fight1', 'fight2'). A line each: the frames, the gap, the JS a frame (middle, mean), the WebGPU calls a frame
     (--gpucount), the lens' own parts, then the profile's top (saved as <profile>-<label>.cpuprofile). */
  const ST = Number(flag('fightsteady', 0)) || Number(flag('steady', 0));
  const steady = async (label, brief) => {
    const cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
    await page.evaluate(() => { if (!window.__ewLoaf) { window.__ewLoaf = []; try { new PerformanceObserver((l) => { l.getEntries().forEach((e) => { window.__ewLoaf.push([e.startTime, e.duration, e.renderStart, e.styleAndLayoutStart]); }); }).observe({ type: 'long-animation-frame' }); } catch (e) {} }
      const S = window.__ewSt = { t0: performance.now(), gaps: [], stop: false, gpu: window.__ewGpuCalls ? Object.assign({}, window.__ewGpuCalls) : null, bytes: window.__ewGpuBytes || 0 }; let last = 0;
      const f = () => { const n = performance.now(); if (last) S.gaps.push(n - last); last = n; if (!S.stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await cdp.send('Profiler.start'); await sleep(ST * 1000);
    const { profile } = await cdp.send('Profiler.stop'); await cdp.detach();
    const R = await page.evaluate(() => { const S = window.__ewSt; S.stop = true; const g = window.__ewGpuCalls, d = {}; if (g && S.gpu) for (const k in g) { const v = g[k] - (S.gpu[k] || 0); if (v) d[k] = v; }
      const B = window.__ewBusy || [], by = new Map(); for (let i = 0; i < B.length; i += 3) if (B[i + 1] >= S.t0) by.set(B[i], (by.get(B[i]) || 0) + B[i + 2]);
      let lens = ''; try { lens = ThreeRenderer.perfLens.text() || ''; } catch (e) {}
      const LF = (window.__ewLoaf || []).filter(e => e[0] >= S.t0), lm = (f) => LF.length ? LF.reduce((a, e) => a + f(e), 0) / LF.length : 0;
      return { loaf: [LF.length, lm(e => e[1]), lm(e => e[2] ? e[2] - e[0] : e[1]), lm(e => (e[2] && e[3]) ? e[3] - e[2] : 0), lm(e => e[3] ? e[0] + e[1] - e[3] : 0)], gaps: S.gaps, js: [...by.values()], gpu: d, bytes: (window.__ewGpuBytes || 0) - S.bytes, lens: lens.slice(0, 2600), phase: (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.phase : null, fw: (() => { try { return ThreeRenderer.hq.dev.fw().on; } catch (e) { return null; } })() }; });
    const srt = (a) => a.slice().sort((x, y) => x - y), g = srt(R.gaps), j = srt(R.js), n = Math.max(1, R.gaps.length), mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    console.log('STEADY ' + label + ' (phase ' + R.phase + ', the walked room\'s own fight ' + R.fw + '): ' + R.gaps.length + ' frames in ' + ST + ' s · gap middle ' + (g[g.length >> 1] || 0).toFixed(1) + ' ms · frame JS middle ' + (j[j.length >> 1] || 0).toFixed(1) + ' / mean ' + mean(j).toFixed(1) + ' / p95 ' + (j[Math.floor(j.length * 0.95)] || 0).toFixed(1) + ' ms');
    { const ids = (nm) => new Set(profile.nodes.filter(q => q.callFrame.functionName === nm).map(q => q.id)), I = ids('(idle)'), Pg = ids('(program)'), Gc = ids('(garbage collector)'); let ti = 0, tp = 0, tg = 0, tt = 0;
      for (let i = 0; i < profile.samples.length; i++) { const d = (profile.timeDeltas[i] || 0) / 1000, q = profile.samples[i]; tt += d; if (I.has(q)) ti += d; else if (Pg.has(q)) tp += d; else if (Gc.has(q)) tg += d; }
      console.log('  THE MAIN THREAD a frame: idle ' + (ti / n).toFixed(1) + ' ms · native (program) ' + (tp / n).toFixed(1) + ' · collector ' + (tg / n).toFixed(1) + ' · the rest (JS) ' + ((tt - ti - tp - tg) / n).toFixed(1) + ' · LONG FRAMES (the browser\'s own count) ' + R.loaf[0] + ': ' + R.loaf[1].toFixed(1) + ' ms each = before the frame ' + R.loaf[2].toFixed(1) + ' + the frame\'s callbacks ' + R.loaf[3].toFixed(1) + ' + style, layout, paint ' + R.loaf[4].toFixed(1)); }
    if (brief) { const fl = R.lens.split('\n'), fi = fl.findIndex(l => /Frame JS/.test(l)); if (fi >= 0) console.log('  ' + fl.slice(fi, fi + 2).map(l => l.trim().slice(0, 900)).join('\n    ')); return; }
    const rows = Object.entries(R.gpu).sort((a, b) => b[1] - a[1]); let tot = 0; rows.forEach(r => tot += r[1]);
    if (rows.length) console.log('  WEBGPU CALLS a frame (' + (tot / n).toFixed(0) + ' in all, ' + (R.bytes / n / 1024).toFixed(1) + ' KB written): ' + rows.slice(0, 22).map(r => r[0].replace(/^RenderPassEncoder\./, 'pass.').replace(/^RenderBundleEncoder\./, 'bundle.') + ' ' + (r[1] / n).toFixed(1)).join(' · '));
    console.log('  LENS ' + label + ':\n' + R.lens.split('\n').map(l => '    ' + l.slice(0, 700)).join('\n'));
    if (flag('profile', false)) fs.writeFileSync(String(flag('profile', '')).replace(/(\.cpuprofile)?$/, '-' + label + '.cpuprofile'), JSON.stringify(profile));
    analyze(profile, n);
  };
  /* --walksteps=<file.js> --steady=<secs> (the walk mode; module.exports = [{ label, js, nosteady }]): each step's js is evaluated (its answer
     printed), then N standing seconds are measured under its label: the frames, the JS a frame, the lens' parts. A switch read live
     (an old-way flag) against the new way in ONE page, the same room and spot. */
  if (!flag('fight', false) && flag('walksteps', false) && ST) { const steps = require(path.resolve(String(flag('walksteps', ''))));
    for (const st of steps) { let ans; try { ans = await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'step failed ' + e.message; } }, st.js); } catch (e) { ans = 'ERR ' + e.message; }
      console.log('WALK STEP ' + st.label + ' ' + JSON.stringify(ans)); if (st.nosteady) continue; await sleep(st.wait || 1500); await steady(st.label, !st.full); } }
  /* --fight[=race]  THE FIGHT'S START: a strike 3.5 m in front of the walker under a CPU profile. Prints how long the page stood still
     (every frame gap over 50 ms with its time after the strike), when the battle's phase began and when the dissolve was gone, then the
     profile of those seconds (TOP + --tree). --fightsecs=N (12) the seconds recorded after the strike; --fight2 = a second strike
     after BACK (what a fight costs once its looks are built). */
  if (flag('fight', false)) {
    const race = flag('fight', true) === true ? 'dinosaur' : String(flag('fight', 'dinosaur')), FS = Number(flag('fightsecs', 12));
    await upInstall();
    const strike = async (label) => {
      await page.evaluate(() => { window.__ewF = { gaps: [], at: 0, battle: 0, clear: 0, last: 0 }; const F = window.__ewF; const f = (t) => { const n = performance.now(); if (F.last) F.gaps.push([n, n - F.last]); F.last = n;
        try { if (F.at && !F.battle && typeof GAME !== 'undefined' && GAME.state && GAME.state.phase === 'battle') F.battle = n; if (F.at && F.battle && !F.clear && !document.querySelector('.hq-dissolve')) F.clear = n; } catch (e) {}
        if (!F.stop) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const cdp = await context.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
      await sleep(2500);
      await page.evaluate(() => { const b = window.EW_BUILD_COUNT; window.__ewBC0 = (b && b !== true) ? Object.assign({}, b) : {}; window.EW_WHY_PASS = []; });   // (--flags=EW_BUILD_COUNT: what the fight builds, by name)
      await cdp.send('Profiler.start');
      await page.evaluate(() => { try { const U = window.__ewUp, R = ThreeRenderer.hq.dev.renderer(); if (!U || U.err) return; const M = U.snap = new Map(); U.idAt = new THREE.Object3D().id;
        for (const ro of R._objects._renderObjects) { const o = ro.object; if (!o) continue; let s0 = M.get(o.id); if (!s0) M.set(o.id, s0 = new Set()); s0.add(String(ro.context ? ro.context.id : -1)); } } catch (e) {} });   // (every draw record alive before the strike, by piece: the passes it was prepared for)
      const fired = await page.evaluate((race) => { try { const g = ThreeRenderer.hq.dev.playerGroup().position, x = g.x / 73, z = g.z / 73 + 3.5, y = g.y / 73; window.__ewF.at = performance.now(); window._hqEncounterFire({ target: { kind: 'npc', id: 'probe-1', race, x, z, y }, x, z, y, gesture: 'attack' }); return 'fired'; } catch (e) { return 'ERR ' + e.message; } }, race);
      await sleep(FS * 1000);
      const { profile } = await cdp.send('Profiler.stop'); await cdp.detach();
      const F = await page.evaluate(() => { const F = window.__ewF; F.stop = true; return { at: F.at, battle: F.battle, clear: F.clear, gaps: F.gaps, phase: (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.phase : null }; });
      const after = F.gaps.filter(g => g[0] > F.at), before = F.gaps.filter(g => g[0] <= F.at).map(g => g[1]).sort((a, b) => a - b);
      const long = after.filter(g => g[1] >= 50).map(g => '+' + Math.round(g[0] - g[1] - F.at) + ' ms: ' + Math.round(g[1]) + ' ms');
      const stood = after.filter(g => g[1] >= 50).reduce((s0, g) => s0 + g[1], 0), worst = after.reduce((m, g) => Math.max(m, g[1]), 0);
      console.log('FIGHT ' + label + ' (' + race + ', ' + fired + '): battle phase +' + (F.battle ? Math.round(F.battle - F.at) : '?') + ' ms · dissolve gone +' + (F.clear ? Math.round(F.clear - F.at) : '?') + ' ms · phase now ' + F.phase +
        '\n  the walk before it: middle gap ' + (before.length ? before[before.length >> 1].toFixed(1) : '?') + ' ms · after the strike: ' + after.length + ' frames in ' + FS + ' s, longest gap ' + Math.round(worst) + ' ms, ' + Math.round(stood) + ' ms in gaps over 50 ms' +
        '\n  gaps over 50 ms (time after the strike: length): ' + (long.join(' | ') || 'none'));
      if (flag('profile', false)) fs.writeFileSync(String(flag('profile', '')).replace(/(\.cpuprofile)?$/, '-' + label + '.cpuprofile'), JSON.stringify(profile));
      analyze(profile, 1);
      if (flag('tree', false)) String(flag('tree', '')).split(',').filter(Boolean).forEach((t) => { const [fn, d] = t.split(':'); tree(profile, 1, fn, Number(d) || 2); });
      await upLog(label, F.at);
      try { console.log('RUNNING CSS ANIMATIONS ' + label + ': ' + JSON.stringify(await page.evaluate(() => { const m = {}; (document.getAnimations ? document.getAnimations() : []).forEach((a) => { if (a.playState !== 'running') return; const t = a.effect && a.effect.target, k = (a.animationName || a.transitionProperty || '?') + ' on ' + (t ? (t.tagName + '.' + String(t.className && t.className.baseVal != null ? t.className.baseVal : t.className).slice(0, 60)) : '?') + (t && t.closest && t.closest('.three-plate, .tp-wrap, [class*=plate]') ? ' [IN A PLATE: ' + String(t.closest('.three-plate, .tp-wrap, [class*=plate]').className).slice(0, 50) + ']' : ''); m[k] = (m[k] || 0) + 1; }); return m; }))); } catch (e) {}
      try { console.log('CLIPS ' + label + ' ' + JSON.stringify(await page.evaluate(() => ThreeRenderer.libStats ? ThreeRenderer.libStats() : null)) + ' · ROSTER ' + JSON.stringify(await page.evaluate(() => ThreeRenderer.rosterStats ? ThreeRenderer.rosterStats() : null))); } catch (e) {}
      try { const bc = await page.evaluate(() => { const b = window.EW_BUILD_COUNT, z = window.__ewBC0 || {}; if (!b || b === true) return null; const rows = []; for (const k in b) { const d = (b[k] | 0) - (z[k] | 0); if (d > 0) rows.push([k, d]); } rows.sort((x, y) => y[1] - x[1]); return { rows, pass: (window.EW_WHY_PASS || []).slice(0, 14) }; });
        if (bc) { let n = 0; bc.rows.forEach(r => n += r[1]); console.log('BUILDS ' + label + ': ' + n + ' shader builds of ' + bc.rows.length + ' kinds\n' + bc.rows.slice(0, 45).map(r => '  ' + String(r[1]).padStart(4) + 'x  ' + r[0]).join('\n') + '\n  WHY PASS:\n    ' + bc.pass.join('\n    ')); } } catch (e) {}
      await maskCheck(page, 'fight ' + label);
      try { console.log('DIP LOG ' + label + '\n' + (await page.evaluate(() => { const t = ThreeRenderer.perfLens.text() || ''; const i = t.indexOf('Dips this session'); return i >= 0 ? t.slice(i, i + 2600) : t.slice(0, 600); }))); } catch (e) {}
    };
    if (ST) await steady('walk');
    await strike('first');
    if (ST) await steady('fight1');
    /* --fightsteps=<file.js> (module.exports = [{ label, js, nosteady }]): in the first fight, each step's js is evaluated (its answer printed), then N steady
       seconds are measured under its label (brief: the frames, the JS, the main thread's share). What the fight costs OUTSIDE the game's JS, one thing switched off a step. */
    if (flag('fightsteps', false)) { const steps = require(path.resolve(String(flag('fightsteps', ''))));   // (without --fightsteady: the steps' answers, waits and pictures only)
      for (const st of steps) { let ans; try { ans = await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'step failed ' + e.message; } }, st.js); } catch (e) { ans = 'ERR ' + e.message; }
        console.log('FIGHT STEP ' + st.label + ' ' + JSON.stringify(ans));
        if (st.wait) await sleep(st.wait);
        if (st.shot) { try { await page.screenshot({ path: String(st.shot) }); console.log('FIGHT STEP SHOT ' + st.shot); } catch (e) { console.log('FIGHT STEP SHOT failed ' + e.message.slice(0, 120)); } }
        if (st.nosteady || !ST) continue; await sleep(1500); await steady(st.label, true); } }
    /* --fight --panes=<n>: the split screen in the WALKED room's fight (mondo's fights), both ways, with pictures (--shots) */
    if (flag('panes', false)) { if (flag('shots', false)) { try { await page.screenshot({ path: String(flag('shots', '')) + '/' + LABEL + '-fight.png' }); } catch (e) {} } await panesPhase(page, context, async () => null, () => ''); }
    if (flag('fight2', false)) {
      console.log('BACK ' + JSON.stringify(await page.evaluate(() => { try { const st = GAME.state; st.units.forEach((u) => { if (String(u.id).indexOf('2-') === 0) { u.hp = 0; u.dead = true; } }); if (typeof checkWin === 'function') checkWin(); return st.phase; } catch (e) { return 'ERR ' + e.message; } })));
      await sleep(9000);
      console.log('BACK2 ' + JSON.stringify(await page.evaluate(() => { try { const b = [...document.querySelectorAll('button')].filter(x => /BACK TO|CONTINUE|RETURN/i.test(x.textContent || '') && x.offsetParent); if (b[0]) { b[0].click(); return (b[0].textContent || '').trim().slice(0, 40); } return 'no button: ' + [...document.querySelectorAll('button')].filter(x => x.offsetParent).map(x => (x.textContent || '').trim().slice(0, 18)).slice(0, 12).join(' / '); } catch (e) { return 'ERR ' + e.message; } })));
      await fast.roomReady(page, { timeout: 240000 }); await sleep(15000);
      await strike('second');
      if (ST) await steady('fight2');
    }
    if (flag('shotend', false)) { try { await page.screenshot({ path: String(flag('shotend', '')) }); console.log('SHOT ' + String(flag('shotend', ''))); } catch (e) { console.log('SHOT failed ' + e.message.slice(0, 120)); } }   // --shotend / --evalend in the fight mode too
    if (flag('evalend', false)) { const ej = String(flag('evalend', '')), js = ej.startsWith('@') ? fs.readFileSync(ej.slice(1), 'utf8') : ej;
      try { console.log('END ' + LABEL + ' ' + JSON.stringify(await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'evalend failed ' + e.message; } }, js))); } catch (e) { console.log('END failed ' + e.message); } }
    await lsDump();
    console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); console.log('LOGS', JSON.stringify(logs.slice(0, 20)));
    await browser.close();
    return;
  }
  /* frame gaps: a rAF chain of our own beside the game's */
  await page.evaluate(() => { window.__ewGaps = []; let last = 0; const f = (t) => { if (last) window.__ewGaps.push(t - last); last = t; (window.__ewRawRaf || requestAnimationFrame)(f); }; (window.__ewRawRaf || requestAnimationFrame)(f); if (window.__ewGpuCalls) { for (const k in window.__ewGpuCalls) delete window.__ewGpuCalls[k]; window.__ewGpuBytes = 0; } });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
  await page.mouse.move(640, 400);
  await cdp.send('Profiler.start');
  const ALLOC = flag('alloc', false);   // --alloc: what the frame ALLOCATES, by function (the garbage a collector must later clear: a hitch every few seconds)
  if (ALLOC) { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); }
  const tP = Date.now();
  for (const k of KEYS) await page.keyboard.down(k);
  const turn = Number(flag('turn', 0)); let mx = 640;
  while (Date.now() - tP < SECS * 1000) { await sleep(500); if (turn) { mx += turn / 2; await page.mouse.move(mx, 400); } }
  for (const k of KEYS) await page.keyboard.up(k);
  const heap = ALLOC ? (await cdp.send('HeapProfiler.stopSampling')).profile : null;
  const { profile } = await cdp.send('Profiler.stop');
  const gaps = await page.evaluate(() => window.__ewGaps.slice());
  lap('profiled ' + SECS + ' s');
  if (flag('profile', false)) fs.writeFileSync(String(flag('profile', '')), JSON.stringify(profile));
  const gs = gaps.slice().sort((a, b) => a - b), q = (p) => gs.length ? gs[Math.min(gs.length - 1, Math.floor(p * gs.length))] : 0;
  console.log('FRAMES ' + LABEL + ': ' + gaps.length + ' in ' + SECS + ' s · gap middle ' + q(0.5).toFixed(1) + ' ms · p95 ' + q(0.95).toFixed(1) + ' · p99 ' + q(0.99).toFixed(1) + ' · worst ' + (gs[gs.length - 1] || 0).toFixed(1));
  analyze(profile, gaps.length);
  if (flag('tree', false)) String(flag('tree', '')).split(',').filter(Boolean).forEach((t) => { const [fn, d] = t.split(':'); tree(profile, gaps.length, fn, Number(d) || 2); });
  if (flag('gpucount', false)) { const gc = await page.evaluate(() => [window.__ewGpuCalls, window.__ewGpuBytes]); const f = Math.max(1, gaps.length); const rows = Object.entries(gc[0] || {}).sort((a, b) => b[1] - a[1]); let tot = 0; rows.forEach(r => tot += r[1]);
    console.log('WEBGPU CALLS a frame (' + (tot / f).toFixed(0) + ' in all, ' + (gc[1] / f / 1024).toFixed(1) + ' KB written):\n' + rows.slice(0, 40).map(r => '  ' + (r[1] / f).toFixed(1).padStart(8) + '  ' + r[0]).join('\n')); }
  if (heap) { const f = Math.max(1, gaps.length), self = new Map(), whole = new Map(); let tot = 0;
    const nm = (n) => (n.callFrame.functionName || '(anon)') + ' ' + String(n.callFrame.url || '').split('/').pop().split('?')[0] + ':' + (n.callFrame.lineNumber + 1);
    (function walk(n, stack) { const k = nm(n), st = stack.indexOf(k) < 0 ? stack.concat(k) : stack; if (n.selfSize) { tot += n.selfSize; self.set(k, (self.get(k) || 0) + n.selfSize); st.forEach((q) => whole.set(q, (whole.get(q) || 0) + n.selfSize)); } (n.children || []).forEach((c) => walk(c, st)); })(heap.head, []);
    const rows = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(e => '  ' + (e[1] / f / 1024).toFixed(2).padStart(8) + ' KB  ' + e[0]).join('\n');
    console.log('ALLOC ' + LABEL + ': ' + (tot / f / 1024).toFixed(1) + ' KB a frame (' + (tot / SECS / 1048576).toFixed(2) + ' MB a second), by the function that allocates:\n' + rows(self, 45) + '\nALLOC WHOLE (with what it calls):\n' + rows(whole, 45)); }
  await maskCheck(page, 'walk');
  const where = await page.evaluate(() => { try { const g = ThreeRenderer.hq.dev.playerGroup && ThreeRenderer.hq.dev.playerGroup(); return [ThreeRenderer.hq.room(), g ? +(g.position.x / 73).toFixed(1) : null, g ? +(g.position.z / 73).toFixed(1) : null]; } catch (e) { return String(e); } });
  console.log('WHERE ' + JSON.stringify(where));
  console.log('LENS ' + LABEL + '\n' + await page.evaluate(() => { try { return ThreeRenderer.perfLens.text(); } catch (e) { return 'lens failed ' + e.message; } }));
  if (flag('steps', false)) {   // --steps=<file.js>: a walk run's end in steps. The file is cut at lines "// ---"; each part is evaluated (a Promise is awaited), printed as STEP <i>, and the page's picture is saved as <stepdir>/<label>-step<i>.png (--stepdir=<dir>, default the working directory)
    const parts = fs.readFileSync(String(flag('steps', '')).replace(/^@/, ''), 'utf8').split(/^\/\/ ?---.*$/m), sdir = String(flag('stepdir', '.'));
    for (let si = 0; si < parts.length; si++) { if (!parts[si].trim()) continue;
      try { console.log('STEP ' + si + ' ' + JSON.stringify(await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'step failed ' + e.message; } }, parts[si]))); } catch (e) { console.log('STEP ' + si + ' failed ' + e.message.slice(0, 200)); }
      await page.waitForTimeout(1200); try { await page.screenshot({ path: path.join(sdir, LABEL + '-step' + si + '.png') }); } catch (e) { console.log('STEP ' + si + ' picture failed ' + e.message.slice(0, 120)); } } }
  if (flag('shotend', false)) { try { await page.screenshot({ path: String(flag('shotend', '')) }); console.log('SHOT ' + String(flag('shotend', ''))); } catch (e) { console.log('SHOT failed ' + e.message.slice(0, 120)); } }   // --shotend=<png>: the page's picture at the end of a walk run (a drawn run, no --nodraw)
  if (flag('evalend', false)) { const ej = String(flag('evalend', '')), js = ej.startsWith('@') ? fs.readFileSync(ej.slice(1), 'utf8') : ej;   // --evalend=<js | @file.js>: an expression read at the end of the run, printed as JSON
    try { console.log('END ' + LABEL + ' ' + JSON.stringify(await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'evalend failed ' + e.message; } }, js))); } catch (e) { console.log('END failed ' + e.message); } }
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8))); console.log('LOGS', JSON.stringify(logs.slice(0, 20)));
  await browser.close();
};
(async () => { try { await run(); } catch (e) { console.error('PROBE FAIL', String(e && e.stack || e).slice(0, 600)); process.exit(1); } })();
