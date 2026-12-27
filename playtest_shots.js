// playtest_shots.js — THE SHOT CHECK (2026-12-05, mondo: "Some of these the action is not well framed at all ... How can we ensure
// the best view of the spell no matter who it hits or how many people or what is on the board?"). Repo-only dev tooling, never
// uploaded to R2, nothing in it reaches a player. Notes: docs/notes/spells-vfx.md "THE SHOT SOLVER".
// Every spell is cast through the real engine call (GAME.doSpell) in a real VS CPU match on a PAUSED page clock stepped one 60th
// of a second at a time. No pictures: every other step the page itself measures the frame the lens would draw:
//   · each subject (the caster through the cast, every hit body from the hit on): its box on screen, how much of it is inside
//     the letterbox, how tall it stands, and how much of it the lens SEES (real rays from the lens to five points of the body
//     against every triangle of the room, the board, the props and the deployed things near the action, plus the other bodies;
//     a faded or clipped piece is not cover);
//   · the lens (cuts, moves that are not cuts, which side of the caster -> target line it stands on).
// One line of JSON a cast -> OUT/<TAG>.jsonl; `node playtest_shots_report.js` ranks them and compares two runs.
//   MAP=prebuilt_training SPOT=open TAG=train_new node playtest_shots.js                 every race spell (LIST=all)
//   LIST=knight:nrShieldBash,dragon:drDragonfire | LIST=@file (one race:spell a line) | SHARD=0/3 (every third act) | RSHARD=0/3 (every third race) | DONE=fileA,fileB (casts those runs hold are left out)
//   AB=1 (each act cast with the old camera, then the solver, in the same match: <TAG>_old.jsonl + <TAG>_new.jsonl; with VIDEO=1 the two MP4s)
//   not spells: LIST=knight:@attack (the basic attack) · LIST=knight:@strike:human (an Entropy Strike)
//   FLAGS=EW_NO_SHOT_SOLVER (the A side: the camera as it was) · SPOT=open|clutter|slope · DRAW=1 (real draws; PICS=1 saves
//   pictures at the cast, the hit and after it, with the measured boxes drawn on them) · NOROWS=1 (no samples in the line)
//   LAYOUT=lane|square (several foes hit at once: one behind the other in the lane / in one 3x3) · ACTIONCAM=0 (the Action Cam off, the shipped default)
//   VIDEO=1 (an MP4 a cast, 30 FPS, the HUD hidden, each act rehearsed once first: OUT/<TAG>_<spell>.mp4; VW / VH its size)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
process.env.EW_PROBE_NO_HOLD = '1';
const REPO = __dirname;

/* ───────────────────────── the page side ───────────────────────── */
const PAGE_INIT = () => {
  if (window.__sc) return 'had';
  const S = window.__sc = { rows: [], soup: null, last: null, t0: 0, hp: {}, hits: {}, err: null, stats: {} };
  const TS = () => CONFIG.tileSize || 128;
  const upos = [0, 0, 0], fpv = [0, 0, 0, 0, 0, 0, 0, 0];
  const V = new THREE.Vector3(), M = new THREE.Matrix4();
  const scene = () => ThreeRenderer.hq.dev.scene();
  S.unitBox = (u) => {
    if (!u || (u.dead && !u._dying)) return null;
    let ok = false; try { ok = ThreeRenderer.getUnitWorldPos(u.id, upos); } catch (e) {}
    if (!ok) return null;
    const ts = TS();
    let h = ts * 0.95, r = ts * 0.3;
    try { h = ThreeRenderer.getUnitVisualHeight(u.id) || h; } catch (e) {}
    try { if (ThreeRenderer.getUnitFootprint(u.id, fpv)) { let m = 0; for (let i = 0; i < 8; i += 2) m = Math.max(m, Math.hypot(fpv[i], fpv[i + 1])); r = Math.max(ts * 0.22, m * 0.8); } else r = Math.max(ts * 0.22, Math.min(ts * 0.9, h * 0.3)); } catch (e) {}
    return { id: u.id, x: upos[0], y: upos[1], z: upos[2], h, r, race: u.race, pl: u.player };
  };
  /* THE SOUP: every triangle of the world within R of (cx, cz), in world space, in a grid of one square a cell */
  S.buildSoup = (cx, cz, R) => {
    const t0 = performance.now(), ts = TS(), sc = scene();
    sc.updateMatrixWorld(true);
    const unitRoots = new Set();
    for (const u of GAME.state.units) { const e = ThreeRenderer.hq.dev.unitEntry(u.id); if (e && e.group) unitRoots.add(e.group); }
    const meshes = [], tri = [], own = [];
    let seen = 0, skippedBig = 0, inst = 0;
    const sph = new THREE.Sphere(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const R2 = R * R;
    const isFx = (m) => !m || m.visible === false || m.colorWrite === false || m.blending === THREE.AdditiveBlending || (m.transparent && m.depthWrite === false) || (m.transparent && m.opacity < 0.2 && !m._ew_occFade);
    const pushGeo = (o, mw, mi) => {
      const g = o.geometry, pos = g && g.attributes && g.attributes.position; if (!pos) return;
      const idx = g.index, n = idx ? idx.count : pos.count;
      const dr = g.drawRange || { start: 0, count: Infinity }, i0 = Math.max(0, dr.start || 0), i1 = Math.min(n, i0 + (Number.isFinite(dr.count) ? dr.count : n));
      for (let i = i0; i + 2 < i1; i += 3) {
        const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
        a.fromBufferAttribute(pos, ia).applyMatrix4(mw); b.fromBufferAttribute(pos, ib).applyMatrix4(mw); c.fromBufferAttribute(pos, ic).applyMatrix4(mw);
        const mx = (a.x + b.x + c.x) / 3 - cx, mz = (a.z + b.z + c.z) / 3 - cz;
        const ext = Math.max(Math.abs(a.x - b.x), Math.abs(a.x - c.x), Math.abs(a.z - b.z), Math.abs(a.z - c.z));
        if (mx * mx + mz * mz > (R + ext) * (R + ext)) continue;
        tri.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); own.push(mi);
      }
    };
    const walk = (o, hidden) => {
      if (o.visible === false || unitRoots.has(o)) return;
      if (o.isMesh && o.geometry && !o.isSprite) {
        seen++;
        const m0 = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!isFx(m0) && !o._ew_overlay) {
          const g = o.geometry; if (!g.boundingSphere) { try { g.computeBoundingSphere(); } catch (e) {} }
          const triN = g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
          if (g.boundingSphere && triN > 0) {
            if (o.isInstancedMesh) {
              const cnt = Math.min(o.count || 0, 4000);
              if (triN * cnt <= 600000) for (let k = 0; k < cnt; k++) {
                o.getMatrixAt(k, M); M.premultiply(o.matrixWorld);
                sph.copy(g.boundingSphere).applyMatrix4(M);
                const dx = sph.center.x - cx, dz = sph.center.z - cz;
                if (dx * dx + dz * dz > (R + sph.radius) * (R + sph.radius)) continue;
                if (sph.radius < ts * 0.25) continue;   // a blade of grass, a pebble
                const mi = meshes.length; meshes.push(o); pushGeo(o, M.clone(), mi); inst++;
              } else skippedBig++;
            } else {
              sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
              const dx = sph.center.x - cx, dz = sph.center.z - cz;
              if (dx * dx + dz * dz <= (R + sph.radius) * (R + sph.radius) && sph.radius >= ts * 0.12) { const mi = meshes.length; meshes.push(o); pushGeo(o, o.matrixWorld, mi); }
            }
          }
        }
      }
      const ch = o.children; for (let i = 0; i < ch.length; i++) walk(ch[i]);
    };
    walk(sc);
    const T = new Float32Array(tri), O = new Int32Array(own), n = O.length;
    /* the grid: a square a cell over the region; a triangle is listed in every cell its box touches */
    const cs = ts, gx0 = cx - R - cs, gz0 = cz - R - cs, gw = Math.ceil((2 * R + 2 * cs) / cs), cells = new Array(gw * gw), big = [];
    for (let i = 0; i < n; i++) {
      const p = i * 9;
      const x0 = Math.min(T[p], T[p + 3], T[p + 6]), x1 = Math.max(T[p], T[p + 3], T[p + 6]), z0 = Math.min(T[p + 2], T[p + 5], T[p + 8]), z1 = Math.max(T[p + 2], T[p + 5], T[p + 8]);
      const c0 = Math.max(0, Math.floor((x0 - gx0) / cs)), c1 = Math.min(gw - 1, Math.floor((x1 - gx0) / cs)), r0 = Math.max(0, Math.floor((z0 - gz0) / cs)), r1 = Math.min(gw - 1, Math.floor((z1 - gz0) / cs));
      if ((c1 - c0 + 1) * (r1 - r0 + 1) > 900) { big.push(i); continue; }
      for (let r = r0; r <= r1; r++) for (let q = c0; q <= c1; q++) { const k = r * gw + q; (cells[k] || (cells[k] = [])).push(i); }
    }
    S.soup = { T, O, meshes, cells, big, gx0, gz0, gw, cs, n, stamp: new Uint32Array(n), sid: 1, cx, cz, R, at: performance.now(), ms: Math.round(performance.now() - t0), seen, skippedBig, inst };
    return { tris: n, meshes: meshes.length, seen, skippedBig, inst, big: big.length, ms: S.soup.ms };
  };
  /* SOUPDIFF=1: whose triangles the soup holds (a name path a mesh), for "what did that spell leave on the board" */
  S.soupWho = () => { const s = S.soup, cnt = new Map(); for (let i = 0; i < s.n; i++) cnt.set(s.O[i], (cnt.get(s.O[i]) || 0) + 1);
    const pathOf = (o) => { const p = []; for (let q = o, k = 0; q && k < 6; q = q.parent, k++) p.push(q.name || q.type); return p.join('<'); };
    const by = new Map(); for (const [mi, c] of cnt) { const k = pathOf(s.meshes[mi]); by.set(k, (by.get(k) || 0) + c); }
    return [...by].sort((a, b) => b[1] - a[1]).slice(0, 60); };
  /* SOUPDIFF=1: the meshes this soup holds that the page's first soup did not (where each stands, its look, its marks) */
  S.soupNew = () => { const s = S.soup, cnt = new Map(), ts = TS(), bx = new THREE.Box3(); for (let i = 0; i < s.n; i++) { const o = s.meshes[s.O[i]]; cnt.set(o, (cnt.get(o) || 0) + 1); }
    const info = (o) => { const g = o.geometry; return { idx: g.index ? g.index.count : -1, pos: g.attributes.position.count, dr: g.drawRange ? [g.drawRange.start, g.drawRange.count] : null, geo: g.uuid.slice(0, 6), inst: o.isInstancedMesh ? o.count : -1 }; };
    if (!S.soup0) { S.soup0 = new Map(); for (const [o, c] of cnt) S.soup0.set(o.uuid, Object.assign({ c }, info(o))); return []; }
    const out = []; for (const [o, c] of cnt) { const was = S.soup0.get(o.uuid); if (was && Math.abs(c - was.c) < 100) continue; if (!was && c < 100) continue; try { bx.setFromObject(o); } catch (e) {}
      const m = Array.isArray(o.material) ? o.material[0] : o.material; const fl = (q) => Object.keys(q).filter(k => k.indexOf('_ew') === 0).slice(0, 10).join(',');
      out.push({ tris: c, was: was ? was : null, now: info(o), box: [bx.min.x, bx.max.x, bx.min.y, bx.max.y, bx.min.z, bx.max.z].map(v => +(v / ts).toFixed(1)), mat: m ? (m.name || m.type) : '', flags: fl(o), pflags: o.parent ? (o.parent.name + ':' + fl(o.parent)) : '' }); }
    return out.sort((a, b) => b.tris - a.tris).slice(0, 8); };
  /* is the hit at (hx, hy, hz) on mesh o really drawn solid there? 1 solid, 0.5 faded, 0 not there (clipped, hidden) */
  const P3 = new THREE.Vector3();
  const solidAt = (o, hx, hy, hz) => {
    for (let q = o; q; q = q.parent) if (q.visible === false) return 0;
    let m = o.material; if (Array.isArray(m)) m = m[0];
    if (!m || m.visible === false || m.colorWrite === false) return 0;
    const cp = m.clippingPlanes;
    if (cp && cp.length) { P3.set(hx, hy, hz); let neg = 0; for (const pl of cp) if (pl.distanceToPoint(P3) < 0) neg++; if (m.clipIntersection ? neg === cp.length : neg > 0) return 0; }
    if (m.transparent && (m.opacity == null ? 1 : m.opacity) < 0.5) return m.opacity < 0.06 ? 0 : 0.5;
    return 1;
  };
  /* the segment eye -> p against the soup: the worst thing on it short of `tMax` (a share of the way): 1 solid, 0.5 faded, 0 clear */
  S.rayWorld = (ex, ey, ez, px, py, pz, tMax) => {
    const U = S.soup; if (!U) return 0;
    const T = U.T, dx = px - ex, dy = py - ey, dz = pz - ez;
    const sid = ++U.sid; if (sid > 4e9) { U.stamp.fill(0); U.sid = 1; }
    let worst = 0, who = null;
    const test = (i) => {
      if (U.stamp[i] === sid) return; U.stamp[i] = sid;
      const p = i * 9;
      const e1x = T[p + 3] - T[p], e1y = T[p + 4] - T[p + 1], e1z = T[p + 5] - T[p + 2], e2x = T[p + 6] - T[p], e2y = T[p + 7] - T[p + 1], e2z = T[p + 8] - T[p + 2];
      const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
      const det = e1x * hx + e1y * hy + e1z * hz; if (det > -1e-9 && det < 1e-9) return;
      const f = 1 / det, sx = ex - T[p], sy = ey - T[p + 1], sz = ez - T[p + 2];
      const u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) return;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
      const v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) return;
      const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t <= 0.004 || t >= tMax) return;
      const s = solidAt(U.meshes[U.O[i]], ex + dx * t, ey + dy * t, ez + dz * t);
      if (s > worst) { worst = s; who = U.meshes[U.O[i]]; }
    };
    for (let k = 0; k < U.big.length && worst < 1; k++) test(U.big[k]);
    /* the cells under the segment (a walk in steps of half a cell, with the cell's neighbours across the line's width) */
    const len = Math.hypot(dx, dz), steps = Math.max(1, Math.ceil(len / (U.cs * 0.5)));
    let lastK = -1;
    for (let s = 0; s <= steps && worst < 1; s++) {
      const u = s / steps, x = ex + dx * u, z = ez + dz * u;
      const q = Math.floor((x - U.gx0) / U.cs), r = Math.floor((z - U.gz0) / U.cs);
      if (q < 0 || r < 0 || q >= U.gw || r >= U.gw) continue;
      const k = r * U.gw + q; if (k === lastK) continue; lastK = k;
      const L = U.cells[k]; if (L) for (let i = 0; i < L.length && worst < 1; i++) test(L[i]);
    }
    S._who = who;
    return worst;
  };
  /* the segment against another body (an upright cylinder): true when it stands on the line short of the subject */
  S.rayBody = (ex, ey, ez, px, py, pz, b, tMax) => {
    const dx = px - ex, dz = pz - ez, l2 = dx * dx + dz * dz; if (l2 < 1) return false;
    let t = ((b.x - ex) * dx + (b.z - ez) * dz) / l2; if (t <= 0.02 || t >= tMax) return false;
    const qx = ex + dx * t - b.x, qz = ez + dz * t - b.z, rr = b.r * 0.8;
    if (qx * qx + qz * qz > rr * rr) return false;
    const y = ey + (py - ey) * t; return y > b.y + b.h * 0.04 && y < b.y + b.h * 0.96;
  };
  const nameOf = (o) => { const n = []; for (let q = o; q && q.parent && n.length < 3; q = q.parent) if (q.name) n.push(q.name); return n.join('<') || (o && o.type) || '?'; };
  /* PICS: the measured boxes drawn over the page (green the caster, red a hit body / the target; dim = the lens does not see it) */
  S.overlay = (row) => {
    let el = document.getElementById('__scOv');
    if (!row) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = '__scOv'; el.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000'; document.body.appendChild(el); }
    const W = innerWidth, H = innerHeight;
    el.innerHTML = row.s.filter(q => q.box).map(q => { const [x0, x1, y0, y1] = q.box, col = q.r === 'c' ? '#3f6' : '#f44';
      return '<div style="position:absolute;left:' + ((x0 + 1) / 2 * W) + 'px;top:' + ((1 - y1) / 2 * H) + 'px;width:' + ((x1 - x0) / 2 * W) + 'px;height:' + ((y1 - y0) / 2 * H) + 'px;border:2px ' + ((q.vis != null && q.vis < 0.6) ? 'dashed' : 'solid') + ' ' + col + ';box-sizing:border-box"><span style="position:absolute;left:0;top:-14px;font:11px monospace;color:' + col + ';text-shadow:0 0 2px #000">' + q.r + ' h' + q.h + ' in' + q.in + (q.vis != null ? ' v' + q.vis : '') + '</span></div>'; }).join('')
      + '<div style="position:absolute;left:4px;bottom:4px;font:11px monospace;color:#fff;text-shadow:0 0 2px #000">t ' + row.t + ' ' + (row.ph || '-') + ' ' + (row.ss || '') + '</div>';
  };
  S.begin = (cx, cz) => { S.rows = []; S.hp = {}; S.hits = {}; S.last = null; S.by = {}; for (const u of GAME.state.units) S.hp[u.id] = u.hp; return S.buildSoup(cx, cz, TS() * 15); };
  /* one sample of the frame the lens stands on now. t = ms since the cast */
  S.sample = (t, deep) => {
    const C = camera, cam = ThreeCamera.getCamera(), st = GAME.state, ts = TS();
    cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const e = cam.matrixWorld.elements, ex = e[12], ey = e[13], ez = e[14], fx = -e[8], fy = -e[9], fz = -e[10], rx = e[0], ry = e[1], rz = e[2];
    let G = null; try { G = window._ewFrameGuard(); } catch (err) {}
    const live = C._cineShotId != null;
    const row = { t: Math.round(t), shot: live ? 1 : 0, ph: G && G.live ? G.phase : null, e: [Math.round(ex), Math.round(ey), Math.round(ez)], f: [+fx.toFixed(4), +fy.toFixed(4), +fz.toFixed(4)], fov: +cam.fov.toFixed(1), s: [] };
    /* a number's worth of change on a body = it was hit now */
    for (const u of st.units) { if (S.hp[u.id] != null && u.hp !== S.hp[u.id] && S.hits[u.id] == null) { S.hits[u.id] = Math.round(t); (row.hitNow = row.hitNow || []).push(u.id); } S.hp[u.id] = u.hp; }
    const ids = [], role = {};
    const add = (id, r) => { if (id == null) return; if (role[id] == null) { ids.push(id); role[id] = r; } };
    add(S.casterId, 'c');
    if (S.targetId != null) add(S.targetId, 't');
    if (G && G.hit) for (const id of G.hit) add(id, 'h');
    for (const id in S.hits) add(id, 'h');
    const all = st.units.map(S.unitBox).filter(Boolean);
    const th = Math.tan(cam.fov * Math.PI / 360), tw = th * cam.aspect, BAR = 0.82;
    for (const id of ids.slice(0, 7)) {
      const b = all.find(q => q.id === id); if (!b) { row.s.push({ id, r: role[id], gone: 1 }); continue; }
      /* the box on screen */
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, behind = 0;
      /* the caster is judged on its upper body (a close-up crops the legs on purpose); a hit body from the shins up */
      const isC = role[id] === 'c', bLo = b.h * (isC ? 0.45 : 0.1), bR = b.r * (isC ? 0.6 : 1);
      /* the body's outline as the lens sees it: its axis and its two sides (across the view), low and high */
      for (let k = 0; k < 6; k++) {
        const sx = (k % 3) - 1;
        const wx = b.x + rx * bR * sx, wy = b.y + (k >= 3 ? b.h : bLo), wz = b.z + rz * bR * sx;
        V.set(wx, wy, wz).applyMatrix4(cam.matrixWorldInverse);
        if (V.z > -ts * 0.05) { behind++; continue; }
        const nx = V.x / (-V.z * tw), ny = V.y / (-V.z * th);
        if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
      }
      const o = { id, r: role[id] };
      if (behind >= 6) { o.in = 0; o.h = 0; o.vis = 0; o.behind = 1; row.s.push(o); continue; }
      const area = Math.max(1e-6, (x1 - x0) * (y1 - y0));
      const ix = Math.max(0, Math.min(x1, 1) - Math.max(x0, -1)), iy = Math.max(0, Math.min(y1, BAR) - Math.max(y0, -BAR));
      o.in = +((ix * iy / area) * (behind ? 0.5 : 1)).toFixed(2);
      o.h = +((y1 - y0) / 2 / (isC ? 0.55 : 0.9)).toFixed(3);   // the whole body's height as a share of the screen's
      o.cx = +((x0 + x1) / 2).toFixed(2); o.cy = +((y0 + y1) / 2).toFixed(2);
      o.box = [+x0.toFixed(2), +x1.toFixed(2), +y0.toFixed(2), +y1.toFixed(2)];
      /* what the lens sees of it: five points, real rays */
      if (deep) {
        let clear = 0, faded = 0, world = 0, unit = 0, off = 0;
        const pts = isC ? [[0, 0.5], [0, 0.7], [0, 0.9], [-0.4, 0.7], [0.4, 0.7]] : [[0, 0.2], [0, 0.5], [0, 0.85], [-0.55, 0.5], [0.55, 0.5]];
        for (const [sx, sy] of pts) {
          const px = b.x + rx * b.r * sx, py = b.y + b.h * sy, pz = b.z + rz * b.r * sx;
          V.set(px, py, pz).applyMatrix4(cam.matrixWorldInverse);
          const nx = V.z < 0 ? V.x / (-V.z * tw) : 9, ny = V.z < 0 ? V.y / (-V.z * th) : 9;
          if (Math.abs(nx) > 1 || Math.abs(ny) > BAR) { off++; continue; }
          const dist = Math.hypot(px - ex, py - ey, pz - ez), tMax = Math.max(0.05, 1 - (b.r * 1.25) / dist);
          let ub = false; for (const q of all) { if (q.id !== id && S.rayBody(ex, ey, ez, px, py, pz, q, tMax)) { ub = true; break; } }
          if (ub) { unit++; continue; }
          const w = S.rayWorld(ex, ey, ez, px, py, pz, tMax);
          if (w >= 1) { world++; const nm = nameOf(S._who); S.by[nm] = (S.by[nm] || 0) + 1; } else if (w > 0) faded++; else clear++;
        }
        o.vis = +((clear + faded * 0.7) / 5).toFixed(2); o.blk = [world, unit, faded, off];
      }
      row.s.push(o);
    }
    /* which side of the caster -> target line the lens stands on (the 180 degree rule), and who is left of whom on screen */
    const cb = all.find(q => q.id === S.casterId), tb = all.find(q => q.id === (S.targetId != null ? S.targetId : (ids.find(i => role[i] === 'h'))));
    if (cb && tb && Math.hypot(tb.x - cb.x, tb.z - cb.z) > ts * 0.5) { const ax = tb.x - cb.x, az = tb.z - cb.z; const pv = ((ex - cb.x) * az - (ez - cb.z) * ax) / Math.hypot(ax, az); row.side = pv > ts * 0.35 ? 1 : pv < -ts * 0.35 ? -1 : 0; }
    /* a spell aimed at bare ground: that square is the action (in frame or not) */
    if (S.targetTile) {
      let gy = 0; try { gy = window._camGroundPx(S.targetTile.x, S.targetTile.y) || 0; } catch (err) {}
      V.set((S.targetTile.x + 0.5) * ts, gy + ts * 0.3, (S.targetTile.y + 0.5) * ts).applyMatrix4(cam.matrixWorldInverse);
      if (V.z < 0) { const nx = V.x / (-V.z * tw), ny = V.y / (-V.z * th); row.p = [+nx.toFixed(2), +ny.toFixed(2), (Math.abs(nx) <= 0.92 && Math.abs(ny) <= BAR * 0.92) ? 1 : 0]; } else row.p = [9, 9, 0];
    }
    try { const q = ThreeCamera.shotSolverState && ThreeCamera.shotSolverState(); if (q && q.mode) row.ss = q.mode; } catch (err) {}
    S.rows.push(row);
    return row;
  };
  return 'ok';
};

module.exports = { PAGE_INIT };
if (require.main !== module) return;

/* ───────────────────────── the driver ───────────────────────── */
const OUT = process.env.OUT || path.join(REPO, 'shots', 'check'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'check', MAPQ = process.env.MAP || 'prebuilt_training', GPU = process.env.GPU || 'webgl2';
const SPOT = process.env.SPOT || 'open';
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const FG = (process.env.FOES || 'werewolf/male,fairy/female,giant/male,knight/male').split(',').filter(Boolean).map(x => x.split('/'));
const PALS = (process.env.PALS || 'knight/male,vampire/female').split(',').filter(Boolean).map(x => x.split('/'));
const VW = +(process.env.VW || 640), VH = +(process.env.VH || 360), MAXS = +(process.env.MAXS || 14);
const VIDEO = !!process.env.VIDEO, DRAW = !!process.env.DRAW || VIDEO, PICS = !!process.env.PICS, KEEPROWS = !process.env.NOROWS;
/* AB=1: every act is cast three times in the SAME match on the same squares: a rehearsal nobody measures (its effects come in), then
   with the old camera (EW_NO_SHOT_SOLVER) -> <TAG>_old.jsonl, then with the solver -> <TAG>_new.jsonl: a true before and after */
const AB = !!process.env.AB;
const cp = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T00 = Date.now(), lap = (s) => console.log('T+' + Math.round((Date.now() - T00) / 1000) + 's ' + s);
/* the seven races that are 2D sprites only are left out (mondo 11-28) */
const SPRITE_ONLY = new Set(['android', 'cyclops', 'demon prince', 'droid', 'chosen one', 'super sentai', 'watcher']);

function allActs() {
  const g = require(path.join(REPO, 'load-data.js')).loadGameData();
  const acts = [], seen = new Set();
  for (const race of Object.keys(g.RACE_ABILITIES)) {
    if (SPRITE_ONLY.has(race) || !g.AVAILABLE_RACES.includes(race)) continue;
    const gs = g.RACE_GENDER_SPELLS && g.RACE_GENDER_SPELLS[race];
    for (const s of g.RACE_ABILITIES[race]) {
      if (!s || !s.id || seen.has(s.id)) continue; seen.add(s.id);
      let gender = 'male';
      if (gs && gs.female && gs.female.includes(s.id) && !(gs.male && gs.male.includes(s.id))) gender = 'female';
      acts.push(race + '/' + gender + ':' + s.id);
    }
  }
  const lib = Array.isArray(g.SPELL_LIBRARY) ? g.SPELL_LIBRARY : Object.values(g.SPELL_LIBRARY);
  for (const s of lib) { if (!s || !s.id || seen.has(s.id)) continue; seen.add(s.id); acts.push('knight/male:' + s.id); }
  return acts;
}
function readActs() {
  const L = process.env.LIST || 'all';
  let acts = L === 'all' ? allActs() : L.charAt(0) === '@' ? fs.readFileSync(L.slice(1), 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && s.charAt(0) !== '#') : L.split(',').filter(Boolean);
  acts = acts.map(a => { const ci = a.indexOf(':'), who = a.slice(0, ci), id = a.slice(ci + 1); const [race, gender] = who.split('/'); return { race, gender: gender || 'male', id, key: race + ':' + id }; });
  if (process.env.SHARD) { const [i, n] = process.env.SHARD.split('/').map(Number); acts = acts.filter((a, k) => k % n === i); }
  /* RSHARD=i/n: every n-th RACE with all its spells (a part of the list that loads a part of the bodies) */
  if (process.env.RSHARD) { const [i, n] = process.env.RSHARD.split('/').map(Number); const races = [...new Set(acts.map(a => a.race))]; const keep = new Set(races.filter((r, k) => k % n === i)); acts = acts.filter(a => keep.has(a.race)); }
  if (process.env.LIMIT) acts = acts.slice(0, +process.env.LIMIT);
  return acts;
}
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

(async () => {
  const acts = readActs();
  const outFile = path.join(OUT, TAG + (AB ? '_new' : '') + '.jsonl');
  const done = new Set();
  if (fs.existsSync(outFile) && !process.env.FRESH) for (const l of fs.readFileSync(outFile, 'utf8').split('\n')) { try { const j = JSON.parse(l); if (j && j.key) done.add(j.key); } catch (e) {} }
  /* DONE=fileA,fileB: casts another run of the same set already holds are not cast again (a list split anew between two browsers) */
  for (const df of String(process.env.DONE || '').split(',').filter(Boolean)) if (fs.existsSync(df)) for (const l of fs.readFileSync(df, 'utf8').split('\n')) { const m = /^\{"key":"([^"]+)"/.exec(l); if (m) done.add(m[1]); }
  /* an act the page died on twice is left out (OUT/<TAG>.crash); every model a cast loads stays in the page's memory, so a run
     stops after RACES_A_RUN bodies (exit 5: run it again, it goes on where it stopped) */
  const crashFile = path.join(OUT, TAG + '.crash'), crashed = {};
  if (fs.existsSync(crashFile) && !process.env.FRESH) for (const k of fs.readFileSync(crashFile, 'utf8').split('\n')) if (k) crashed[k] = (crashed[k] || 0) + 1;
  const RACES_A_RUN = +(process.env.RACES_A_RUN || 42);
  let todo = acts.filter(a => !done.has(a.key));
  for (const a of todo) if (crashed[a.key] >= 2) { fs.appendFileSync(outFile, JSON.stringify({ key: a.key, id: a.id, race: a.race, skip: 'the page died on it twice' }) + '\n'); done.add(a.key); }
  todo = todo.filter(a => !done.has(a.key));
  lap(acts.length + ' acts, ' + todo.length + ' to do -> ' + outFile);
  if (!todo.length) return;
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(([flags, layout, cam]) => { window.__scLayout = layout; try { localStorage.setItem('ew_cinematicActionCam', cam); localStorage.setItem('ew_tutorialDone', '1'); } catch (e) {} window.EW_DISABLE_INTRO_CINE = true; for (const f of flags) window[f] = true; }, [FLAGS, process.env.LAYOUT || '', process.env.ACTIONCAM || '1']);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => { errs.push(String(e.message).slice(0, 160)); if (errs.length < 12) console.log('PAGEERR', String(e.stack || e.message).slice(0, 500)); });
  await page.clock.install();
  await page.goto('http://localhost:' + (process.env.PORT || 3000) + '/?nomenu3d&ew_gpu=' + GPU, { waitUntil: 'load', timeout: 180000 });
  // a script the CDN dropped leaves the page dead (THREE missing): load it again, twice at most
  for (let r = 0; r < 2 && !(await page.evaluate(() => typeof THREE !== 'undefined' && typeof ThreeRenderer !== 'undefined').catch(() => false)); r++) { console.log('three.js did not load, reloading'); await sleep(3000); await page.reload({ waitUntil: 'load', timeout: 180000 }); }
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => (window.EW_BUILD && window.EW_BUILD.line) || null));
  await page.evaluate(() => window._goToVsCpu()); await sleep(2500);
  const LAUNCH = (q) => { try {
      let mi = -1; if (q.charAt(0) === '/') { const m = /^\/(.*)\/([a-z]*)$/.exec(q), re = new RegExp(m[1], m[2]); mi = MS_MAP_LIST.findIndex(x => re.test(x.name) || re.test(x.modeId)); }
      else mi = MS_MAP_LIST.findIndex(x => x.modeId === q || x.id === q);
      if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      window.__recMap = mi >= 0 ? MS_MAP_LIST[mi].modeId : null;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm ' + (mi >= 0 ? MS_MAP_LIST[mi].modeId + ' (' + MS_MAP_LIST[mi].name + ')' : 'NOT FOUND ' + q); }
    } catch (e) { return 'err:' + e.message; } return 'none'; };
  console.log('launch', await page.evaluate(LAUNCH, MAPQ));
  { let aw = 'none'; for (let i = 0; i < 120; i++) { aw = await page.evaluate(() => { try { const a = (typeof window.hqArenaOf === 'function' && window.__recMap) ? window.hqArenaOf(window.__recMap) : null; return !a ? 'none' : a.ready ? 'ready' : a.failed ? 'failed' : 'wait'; } catch (e) { return 'err'; } }); if (aw !== 'wait') break; await sleep(1000); } console.log('arena room ' + aw); if (aw !== 'ready' && !process.env.ANYBOARD) { console.log('the board is not the room (arena ' + aw + '): stopping, run again'); await browser.close(); process.exit(3); } await sleep(1500); }
  /* the party: the caster's seat (its race is set per act) + two friends; the foes: a mix of sizes and a flyer */
  await page.evaluate(([rg, fg]) => { window.__recRG = rg; window.__recFG = fg; }, [[[todo[0].race, todo[0].gender]].concat(PALS), FG]);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    const lay = (p, list) => { if (!list || !list.length) return; st.partyMeta[p] = st.partyMeta[p] || []; list.forEach((r, i) => { st.partyMeta[p][i] = Object.assign({}, st.partyMeta[p][i], { race: r[0], gender: r[1] || 'male' }); delete st.partyMeta[p][i].customSpells; delete st.partyMeta[p][i].appearance; }); st.partyMeta[p].length = list.length; };
    lay(1, window.__recRG); lay(2, window.__recFG);
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 120 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(LAUNCH, MAPQ); await sleep(2500); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 600; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(6000);
  lap('match on: ' + await page.evaluate(() => GAME.state.units.map(u => 'P' + u.player + ' ' + u.race + '/' + u.gender).join(', ')));
  for (let i = 0; i < 90 && !(await page.evaluate(() => typeof THREE !== 'undefined').catch(() => false)); i++) { if (i % 15 === 0) console.log('waiting for THREE, phase ' + await page.evaluate(() => GAME.state.phase).catch(() => '?')); await sleep(1000); }
  console.log('init', await page.evaluate(PAGE_INIT));
  /* THE SPOTS: open = the flattest clear ground; clutter = the ground with the most standing things round it (props, walls,
     columns) that still has room for both sides; slope = the most uneven ground both sides can stand on */
  console.log('spots', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(), ts = CONFIG.tileSize;
    let B = null; try { B = ThreeRenderer.shotBlockers(); } catch (e) {}
    const free = (x, y) => GAME.isInside(x, y) && !getObjectAt(x, y) && !(typeof isWaterTile === 'function' && isWaterTile(x, y)) && !(typeof isWalkable === 'function' && !isWalkable(x, y));
    const near = (x, y, rad) => { let n = 0; if (B) for (let i = 0; i + 6 < B.length; i += 7) { if (B[i + 6]) { n += 0.25; continue; } const mx = (B[i] + B[i + 1]) / 2 / ts - 0.5, mz = (B[i + 4] + B[i + 5]) / 2 / ts - 0.5; if (Math.hypot(mx - x, mz - y) <= rad) n += 1; }
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) { const X = x + dx, Y = y + dy; if (GAME.isInside(X, Y) && getObjectAt(X, Y)) n += 1; } return n; };
    const out = {};
    for (const kind of ['open', 'clutter', 'slope']) {
      let best = null, bs = -1e9;
      for (let y = 2; y < bh - 2; y++) for (let x = 3; x < bw - 3; x++) {
        let hs = [], blocked = 0, freeN = 0;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { blocked += 2; continue; } hs.push(getHeightAt(X, Y) || 0); if (free(X, Y)) freeN++; else blocked++; }
        if (!free(x, y) || freeN < 16) continue;
        const rough = Math.max(...hs) - Math.min(...hs), mid = Math.hypot(x - bw / 2, y - bh / 2);
        const s = kind === 'open' ? -(rough * 4 + blocked + mid * 0.3) : kind === 'clutter' ? near(x, y, 3) * 2 - rough - mid * 0.2 : Math.min(rough, 4) * 3 - blocked * 0.5 - mid * 0.2;
        if (s > bs) { bs = s; best = { x, y, s: +s.toFixed(1), rough, blocked }; }
      }
      out[kind] = best || { x: bw >> 1, y: bh >> 1 };
    }
    window.__scSpots = out; return JSON.stringify(out) + ' of ' + bw + 'x' + bh + ', ' + (B ? B.length / 7 : 0) + ' blocker boxes';
  }));
  /* TURNS=<n>: no spells, n turn starts of the real match (Player 1 ends each turn at once, the CPU plays): from the frame a unit
     becomes the active one, when the lens has it on screen, and whether it had already acted by then -> OUT/<TAG>_turns.json.
     HANDZOOM=<z> = the player's own wheel zoom, engaged (a close one leaves more units off the screen) */
  if (process.env.TURNS) {
    const N = +process.env.TURNS, rec = [];
    await page.evaluate((z) => { GAME.state.controllers = { 1: 'local', 2: 'ai' }; if (z > 0) { GAME.state.userZoomScale = z; } window.EW_PROBE_NO_DRAW = true; }, +(process.env.HANDZOOM || 0));
    for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 300 * k * k)); break; } catch (e) {} }
    await page.evaluate(() => { const st = GAME.state; let v = st.aiThinking; window.__aiWho = null; Object.defineProperty(st, 'aiThinking', { configurable: true, enumerable: true, get: () => v, set: (n) => { if (n && !v) window.__aiWho = (new Error().stack || '').split('\n').slice(2, 7).map(l => l.trim().replace(/https?:\S*\//, '').slice(0, 70)).join(' < '); v = n; } }); });   // who told the CPU to act
    let cur = null, first = true; const t0 = Date.now();
    for (let i = 0; rec.length < N && Date.now() - t0 < +(process.env.TURNS_MS || 420000); i++) {
      await page.clock.runFor(33);
      const r = await page.evaluate(() => { const st = GAME.state, id = st._blitzActiveUnitId, u = id && st.units.find(q => q.id === id); if (!u) return null;
        const cam = ThreeCamera.getCamera(), b = window.__sc.unitBox(u); if (!b) return null; cam.updateMatrixWorld(true);
        const v = new THREE.Vector3(b.x, b.y + b.h / 2, b.z).project(cam);
        return { id, race: u.race, pl: u.player, x: +v.x.toFixed(2), y: +v.y.toFixed(2), in: Math.abs(v.x) < 0.94 && Math.abs(v.y) < 0.78 && v.z < 1 ? 1 : 0, busy: st._actionExecuting ? 1 : 0, sel: st.selectedUnitId === id ? 1 : 0, shot: camera._cineShotId != null ? 1 : 0, ux: u.x, uy: u.y }; });
      if (!r) continue;
      if (!cur || cur.id !== r.id) { if (cur && !first) rec.push(cur); first = !cur; cur = { id: r.id, race: r.race, pl: r.pl, i0: i, at0: [r.x, r.y], inAt: null, actAt: null, ux: r.ux, uy: r.uy }; }
      const t = (i - cur.i0) * 33;
      if (r.in && cur.inAt == null) cur.inAt = t;
      if ((r.busy || r.ux !== cur.ux || r.uy !== cur.uy) && cur.actAt == null) { cur.actAt = t; if (cur.inAt == null) cur.who = await page.evaluate(() => window.__aiWho); }
      if (r.pl === 1 && t > 1500 && !cur.ended) { cur.ended = 1; await page.evaluate(() => { try { triggerEndTurn(); } catch (e) {} }); }
    }
    fs.writeFileSync(path.join(OUT, TAG + '_turns.json'), JSON.stringify(rec));
    const off = rec.filter(r => r.inAt !== 0), mm = (a) => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : null;
    lap('TURNS ' + rec.length + ', started off screen ' + off.length + ', ms until on screen: median ' + mm(off.map(r => r.inAt == null ? 9999 : r.inAt)) + ' worst ' + Math.max(0, ...off.map(r => r.inAt == null ? 9999 : r.inAt)) + ', acted while off screen ' + off.filter(r => r.actAt != null && (r.inAt == null || r.actAt < r.inAt)).length);
    for (const r of rec) console.log('  P' + r.pl + ' ' + r.race + ' at ' + r.at0 + ' in ' + r.inAt + ' act ' + r.actAt + (r.who ? ' by ' + r.who : ''));
    await browser.close(); process.exit(0);
  }
  /* TALLDBG=1: what the lens floor reads round the staging spot (ground, solid ground, tall scenery with and without trees), then stop */
  if (process.env.TALLDBG) { console.log('TALL ' + await page.evaluate((spot) => { const P = window.__scSpots[spot] || window.__scSpots.open, ts = CONFIG.tileSize, out = [];
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, -1.5], [3, 0], [0, 3]]) { const wx = (P.x + 0.5 + dx) * ts, wz = (P.y + 0.5 + dy) * ts; let a = null, b = null, g = null, sg = null;
        try { a = ThreeRenderer.tallSceneryTopAt(wx, wz, false); } catch (e) { a = 'x'; } try { b = ThreeRenderer.tallSceneryTopAt(wx, wz, true); } catch (e) { b = 'x'; }
        try { g = getHeightAt(Math.floor(wx / ts), Math.floor(wz / ts)); } catch (e) {} try { sg = window._camSolidGroundPx ? window._camSolidGroundPx(Math.floor(wx / ts), Math.floor(wz / ts)) / ts : null; } catch (e) {}
        out.push([dx, dy, 'h', g, 'solid', sg == null ? null : +sg.toFixed(2), 'tall', Number.isFinite(a) ? +(a / ts).toFixed(2) : a, 'noTrees', Number.isFinite(b) ? +(b / ts).toFixed(2) : b].join(' ')); }
      /* …and the room pieces whose box holds the spot (the pieces THE TALL SCENERY reads: the near group's children) */
      try { const sc = ThreeRenderer.hq.dev.scene(); let near = null; sc.traverse(o => { if (!near && o._ew_hzNearRoot && o.children.length > 3) near = o; });
        const wx = (P.x + 0.5) * ts, wz = (P.y + 0.5) * ts, b = new THREE.Box3();
        if (near) for (const c of near.children) { if (!c || c.visible === false) continue; try { b.setFromObject(c); } catch (e) { continue; } if (b.isEmpty()) continue;
          const w = (b.max.x - b.min.x) / ts, d = (b.max.z - b.min.z) / ts; if (wx < b.min.x || wx > b.max.x || wz < b.min.z || wz > b.max.z) continue;
          let tri = 0, nm = []; c.traverse(m => { if (m.isMesh && m.geometry) { tri += ((m.geometry.index ? m.geometry.index.count : (m.geometry.attributes.position || { count: 0 }).count) / 3) | 0; if (nm.length < 4 && m.name) nm.push(m.name); } });
          out.push('piece ' + (c.name || '?') + ' w ' + w.toFixed(1) + ' d ' + d.toFixed(1) + ' y ' + (b.min.y / ts).toFixed(2) + '..' + (b.max.y / ts).toFixed(2) + ' tri ' + tri + ' kids ' + c.children.length + ' [' + nm.join(',') + ']' + (c.userData && c.userData.key ? ' key ' + c.userData.key : '') + (c._ew_key ? ' k ' + c._ew_key : '')); }
        out.push('near ' + (near ? near.name + ' kids ' + near.children.length : 'none')); out.push('real tops ' + JSON.stringify(ThreeRenderer.tallFineStats ? ThreeRenderer.tallFineStats() : null)); } catch (e) { out.push('pieces failed ' + e.message); }
      return JSON.stringify(P) + ' board ' + GAME.bw() + 'x' + GAME.bh() + '\n  ' + out.join('\n  '); }, SPOT)); await browser.close(); process.exit(0); }
  /* the same board on both sides of a comparison: BOARD=8x8 stops a run that was dealt another cut of the room */
  /* (the Training Room's list entry is sometimes dealt another room, a 12x12 cut of Shasta's slopes: every line says which) */
  const DEAL = await page.evaluate(() => { let room = ''; try { ThreeRenderer.hq.dev.scene().traverse(o => { if (!room && o._ew_hzNearRoot && o.children.length > 3 && /^hqRoom:/.test(o.name || '')) room = o.name.slice(7); }); } catch (e) {} return { board: GAME.bw() + 'x' + GAME.bh(), room: room }; });
  { const dims = DEAL.board; console.log('board ' + dims + ' room ' + (DEAL.room || '-')); if (process.env.BOARD && dims !== process.env.BOARD) { console.log('not the ' + process.env.BOARD + ' board: stopping, run again'); await browser.close(); process.exit(3); } }
  /* THE STAGE: the caster at the spot, the foes in a knot `gap` squares off in direction dir (0 E, 1 S, 2 W, 3 N; a square
     that is taken or off the board is skipped), the friends behind the caster; full health, no statuses, no cooldowns */
  const STAGE = ([race, gender, gap, dir, lead, spot]) => { const st = GAME.state, P = window.__scSpots[spot] || window.__scSpots.open;
    const put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    /* THE BOARD AS IT WAS DEALT: a spell that builds (a rampart, a wall), digs, summons or turns a body's side leaves the
       next cast another board (foes stood elsewhere, the cast refused: a third of one run's casts). Each stage starts
       from the first one's board, units and sides */
    { const BK = Object.keys(st).filter(k => /^board[A-Z]/.test(k) || /^(deformedTiles|moundTiles|liquidSprings|terrainTimers|terrainTints)$/.test(k));
      if (!window.__scBoard0) { const b0 = window.__scBoard0 = { ids: new Map(), keys: BK, v: {} }; for (const k of BK) { try { b0.v[k] = JSON.stringify(st[k]); } catch (e) { b0.v[k] = undefined; } } st.units.forEach(u => b0.ids.set(u.id, u.player)); }
      else { const b0 = window.__scBoard0; const ch = [];
        for (const k of b0.keys) { if (b0.v[k] === undefined) continue; let now; try { now = JSON.stringify(st[k]); } catch (e) { continue; } if (now !== b0.v[k]) { st[k] = JSON.parse(b0.v[k]); ch.push(k); } }
        for (let i = st.units.length - 1; i >= 0; i--) { const u = st.units[i]; if (!b0.ids.has(u.id)) { st.units.splice(i, 1); ch.push('unit-'); } else if (u.player !== b0.ids.get(u.id)) { u.player = b0.ids.get(u.id); ch.push('side'); } }
        if (ch.length) { window.__scBoardFix = (window.__scBoardFix || []); if (window.__scBoardFix.length < 200) window.__scBoardFix.push(ch.join(','));
          try { ThreeRenderer.rebuildTerrain && ThreeRenderer.rebuildTerrain(); } catch (e) {} try { ThreeRenderer.rebuildObjects && ThreeRenderer.rebuildObjects(); } catch (e) {} } } }
    const mine = st.units.filter(u => u.player === 1), foes = st.units.filter(u => u.player === 2);
    const pg = mine[0]; if (!pg) return { err: 'no caster' };
    let swapped = false;
    if (race && (pg.race !== race || pg.gender !== gender)) { pg.race = race; pg.gender = gender; swapped = true; }
    st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = {}; u._stHold = {}; u.statuses && (u.statuses.length = 0); u.mp = u.maxMp = Math.max(u.maxMp || 0, 400); u._spellCooldowns = {}; u._spellsUsedThisTurn = {}; u._lastComboRound = -99; });
    try { (st.deployables || []).length = 0; } catch (e) {} try { if (st._activeZones) st._activeZones.length = 0; } catch (e) {}
    const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][dir & 3], Q = [-D[1], D[0]];
    const taken = new Set(), key = (x, y) => x + ',' + y;
    const ok = (x, y) => GAME.isInside(x, y) && !taken.has(key(x, y)) && !getObjectAt(x, y) && !(typeof isWaterTile === 'function' && isWaterTile(x, y));
    const place = (u, wants) => { for (const [a, b] of wants) { const x = P.x + D[0] * a + Q[0] * b, y = P.y + D[1] * a + Q[1] * b; if (ok(x, y)) { put(u, x, y); taken.add(key(x, y)); return true; } } return false; };
    put(pg, P.x, P.y); taken.add(key(P.x, P.y));
    const fo = foes.slice(); if (fo.length) { const k = window.__scLayout ? 0 : lead % fo.length; fo.unshift(fo.splice(k, 1)[0]); }
    /* LAYOUT=lane (three foes one behind the other in the lane, the spell aimed at the last; the fourth stands beside the caster, no
       part of it) | square (four foes in the 3x3 round the aimed one) : where several bodies are hit at once */
    const fs0 = window.__scLayout === 'lane' ? [[3, 0], [2, 0], [1, 0], [0, 1]] : window.__scLayout === 'square' ? [[3, 0], [2, 0], [4, 0], [3, 1]]
      : [[gap, 0], [gap + 1, -1], [gap + 1, 1], [gap + 2, 0], [gap, -2], [gap, 2]];
    const spare = []; for (let a = 1; a <= 6; a++) for (let b = -3; b <= 3; b++) spare.push([a, b]);
    fo.forEach((u, i) => { if (!place(u, [fs0[i] || [gap + 3, i - 6]].concat(spare))) put(u, P.x, P.y); });
    const ms0 = [[-1, -1], [-1, 1], [-2, 0], [-1, -2], [-1, 2]], spare2 = []; for (let a = -1; a >= -5; a--) for (let b = -3; b <= 3; b++) spare2.push([a, b]);
    mine.filter(u => u !== pg).forEach((u, i) => { place(u, [ms0[i] || [-3, i]].concat(spare2)); });
    st.units.forEach(u => { try { const s = u.player === 1 ? 1 : -1; setUnitFacing(u, D[0] * s, D[1] * s); } catch (e) {} });
    st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.selectedUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false; st.winner = null;
    pg.ap = 9; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    window.__recId = pg.id; window.__recFoe = fo[0] && fo[0].id; window.__recPal = (mine.find(u => u !== pg) || {}).id;
    return { ok: 'staged ' + pg.race + ' at ' + pg.x + ',' + pg.y + ' dir ' + dir + ' foe ' + (fo[0] && fo[0].race) + (swapped ? ' (race set)' : ''), swapped, cx: (pg.x + 0.5 + D[0] * gap * 0.5) * CONFIG.tileSize, cz: (pg.y + 0.5 + D[1] * gap * 0.5) * CONFIG.tileSize };
  };
  /* the new body is in when ITS clips play (a unit with no clips at all, a sprite race on the other side, never answers: waiting
     on every unit ran the full 19 s for each new race) */
  const READY = () => { const one = (u) => { try { const a = ThreeRenderer.devUnitAnim(u.id); return !!(a && a.cur); } catch (e) { return false; } }; const pg = GAME.state.units.find(u => u.id === window.__recId); return pg ? one(pg) : GAME.state.units.filter(u => !u.dead).every(one); };
  const FIRE = ([arg]) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__recId), foe = st.units.find(u => u.id === window.__recFoe), pal = st.units.find(u => u.id === window.__recPal);
    /* not spells: <race>:@attack (the basic attack on the foe beside it), <race>:@strike:<type> (an Entropy Strike) */
    if (arg === '@attack') { if (!foe) return 'no foe'; window.__sc.casterId = pg.id; window.__sc.targetId = foe.id; window.__sc.targetTile = null; pg.ap = 9; pg.hasAttacked = false; let r = false; try { r = GAME.doAttack(pg, foe.x, foe.y, foe.z); } catch (e) { return 'threw ' + e.message; } return r === false ? 'spell refused @attack' : 'spell @attack on foe'; }
    if (arg.indexOf('@strike:') === 0) { window.__sc.casterId = pg.id; window.__sc.targetId = foe ? foe.id : null; window.__sc.targetTile = null; st.entropyGauge = st.entropyGauge || {}; st.entropyGauge[1] = window.ENTROPY_GAUGE_MAX || 100; let ms = 0; try { ms = window.doEntropyStrike(pg, arg.slice(8)); } catch (e) { return 'threw ' + e.message; } return ms ? 'spell ' + arg + ' on foe' : 'spell refused ' + arg; }
    const sp0 = SPELL_BY_ID[arg]; if (!sp0) return 'no spell ' + arg;
    const sp = JSON.parse(JSON.stringify(sp0));
    pg.spells = [sp]; pg._spellSlots = [arg];
    const self = !!sp.aoeOriginSelf || !(sp.range > 0), order = self ? [pg, foe, pal] : (sp.type === 'heal' || sp.type === 'buff') ? [pal, pg, foe] : [foe, pal, pg];
    const arm = () => { pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.mp = 400; st.actionMode = 'spell'; st.selectedTool = sp.name; };
    window.__sc.casterId = pg.id; window.__sc.targetId = null; window.__sc.targetTile = null;
    for (const t of order) { if (!t) continue; arm(); let r = false; try { r = GAME.doSpell(pg, t.x, t.y, t.z); } catch (e) { return 'threw ' + e.message; } if (r) { window.__sc.targetId = t === pg ? null : t.id; return 'spell ' + arg + ' on ' + (t === pg ? 'self' : t === pal ? 'friend' : 'foe'); } }
    for (const [dx, dy] of [[1, 0], [2, 0], [2, 1], [1, 1], [1, -1], [3, 0], [0, 1], [-1, 0], [0, -1]]) { const X = pg.x + dx, Y = pg.y + dy; if (!GAME.isInside(X, Y) || st.units.some(u => !u.dead && u.x === X && u.y === Y)) continue; arm(); let r = false; try { r = GAME.doSpell(pg, X, Y, getHeightAt(X, Y)); } catch (e) { return 'threw ' + e.message; } if (r) { window.__sc.targetTile = { x: X, y: Y }; return 'spell ' + arg + ' on tile +' + dx + ',' + dy; } }
    return 'spell refused ' + arg; };
  const BUSY = () => { try { return !!GAME.state._actionExecuting || (typeof camera !== 'undefined' && camera._cineShotId != null) || !!document.querySelector('.ews-root, .ews-overlay, .entropy-strike-cine'); } catch (e) { return !!GAME.state._actionExecuting; } };
  const PAUSE = async () => { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 300 * k * k)); return true; } catch (e) { if (k === 12) console.log('  pause failed', String(e.message).slice(0, 80)); } } return false; };
  const run = async (ms) => { try { await page.clock.runFor(ms); } catch (e) { console.log('  runFor', String(e.message).slice(0, 100)); } };
  if (!(await PAUSE())) { console.log('clock would not pause'); await browser.close(); process.exit(2); }
  await run(100);
  if (!DRAW) console.log('no draw', await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; return true; }));
  /* VIDEO: the page's CSS animations follow the paused clock, the match HUD is hidden (playtest_record.js's way) */
  const CSS_SYNC = (t) => { let n = 0; for (const a of document.getAnimations()) { try { if (a.__recS == null) { a.__recS = t; a.pause(); } const end = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().endTime : Infinity; const ct = t - a.__recS; if (isFinite(end) && ct >= end) { a.finish(); } else { a.currentTime = ct; } n++; } catch (e) {} } return n; };
  const CSS_FREE = () => { for (const a of document.getAnimations()) { try { if (a.__recS != null) { a.__recS = null; a.play(); } } catch (e) {} } };
  const HIDE_HUD = () => { let st = document.getElementById('rec-hide'); if (!st) { st = document.createElement('style'); st.id = 'rec-hide'; document.head.appendChild(st); } st.textContent = '#reactHudLayer > *, #ewCombatLog, #ewMinimap, #battleMinimap, #battleSubtitleText, .ew-ap-press, .ew-reserves-box, #ew-spell-descbar, .rec-hid { visibility: hidden !important; }';
    [...document.querySelectorAll('span,div')].filter(e => e.childElementCount === 0 && /^COMBAT LOG$/.test(e.textContent.trim())).forEach(e => { let q = e; for (let i = 0; i < 12 && q && q !== document.body; i++, q = q.parentElement) { const cs = getComputedStyle(q); if (cs.position === 'fixed' || cs.position === 'absolute') { q.classList.add('rec-hid'); break; } } }); };
  if (VIDEO) await page.evaluate(HIDE_HUD);
  let nDone = 0, lastRace = null, curKey = null, planned = false;
  const racesSeen = new Set();
  const out = fs.createWriteStream(outFile, { flags: 'a' });
  const outOld = AB ? fs.createWriteStream(path.join(OUT, TAG + '_old.jsonl'), { flags: 'a' }) : null;
  process.on('exit', () => { try { if (curKey && !planned) fs.appendFileSync(crashFile, curKey + '\n'); } catch (e) {} });
  for (const A of todo) {
    const t0 = Date.now();
    if (!racesSeen.has(A.race) && racesSeen.size >= RACES_A_RUN) { planned = true; lap('planned stop after ' + racesSeen.size + ' bodies: run again'); break; }
    racesSeen.add(A.race);
    curKey = A.key;
    const h = hash(A.id);
    const sp = await page.evaluate((id) => { if (id.charAt(0) === '@') return { range: 1, self: false, name: id, kind: 'attack', type: 'attack', tier: 0 }; const s = SPELL_BY_ID[id]; return s ? { range: s.range || 0, self: !!s.aoeOriginSelf || !(s.range > 0), name: s.name, kind: s.kind, type: s.type, tier: s.tier || 0 } : null; }, A.id);
    if (!sp) { out.write(JSON.stringify({ key: A.key, id: A.id, race: A.race, skip: 'no spell' }) + '\n'); continue; }
    const gap = sp.self ? 1 : Math.max(1, Math.min(4, sp.range || 1, 1 + (h % 3)));
    const stArg = [A.race, A.gender, gap, (h >>> 3) & 3, (h >>> 5) & 3, SPOT];
    let st0 = await page.evaluate(STAGE, stArg);
    if (st0.err) { out.write(JSON.stringify({ key: A.key, id: A.id, race: A.race, skip: st0.err }) + '\n'); continue; }
    /* a new body: its model and clips come in in the page's own time (the clock is paused; a few real seconds, then steps) */
    if (st0.swapped || lastRace !== A.race + '/' + A.gender) {
      for (let i = 0; i < 40; i++) { await run(120); if (await page.evaluate(READY).catch(() => false)) break; await sleep(350); }
      lastRace = A.race + '/' + A.gender;
    }
    await run(700);
    for (let i = 0; i < 40; i++) { if (!(await page.evaluate(BUSY).catch(() => false))) break; await run(300); }
    if ((VIDEO || AB) && !process.env.NOREHEARSE) {
      /* the rehearsal: one cast nobody films (its effects, sounds and clips come in), then the stage is set again */
      await page.evaluate(STAGE, stArg); await run(600);
      await page.evaluate(() => { window.EW_PROBE_NO_DRAW = true; });
      const fr = await page.evaluate(FIRE, [A.id]).catch(e => 'threw ' + e.message);
      if (/^spell /.test(fr) && !/refused|no spell/.test(fr)) { for (let i = 0; i < 60; i++) { await run(250); if (i > 4 && !(await page.evaluate(BUSY).catch(() => false))) break; } await sleep(1500); for (let i = 0; i < 12; i++) { await run(250); } }
      await page.evaluate((nd) => { window.EW_PROBE_NO_DRAW = nd; }, !DRAW);
    }
    const take = async (side) => {
    const sfx = side ? '_' + side : '', tOut = side === 'old' ? outOld : out, tk0 = Date.now();
    /* ABFLAG=<window flag> (the camera lift audit, 12-05): the old side is that one switch on (EW_SCENERY_FLOOR), the solver stays on both sides */
    if (side && process.env.ABFLAG) await page.evaluate(([f, old]) => { window[f] = old; }, [process.env.ABFLAG, side === 'old']);
    else if (side) await page.evaluate((old) => { window.EW_NO_SHOT_SOLVER = old; window.EW_NO_TALL_FINE = old; }, side === 'old');   // (the old side also reads a wide piece by its box, as it did)   // (the old side also reads a wide piece by its box, as it did)
    st0 = await page.evaluate(STAGE, stArg);
    await run(900);   // the bodies stand in their idles where they were put, the lens is home
    let vdir = null;
    if (PICS && process.env.NOBOX) await page.evaluate(HIDE_HUD);   // clean pictures: no boxes, no match HUD
    if (VIDEO) { vdir = path.join(OUT, TAG + sfx + '_frames', A.id); fs.rmSync(vdir, { recursive: true, force: true }); fs.mkdirSync(vdir, { recursive: true }); await page.evaluate(HIDE_HUD); }
    const soup = await page.evaluate(([cx, cz]) => window.__sc.begin(cx, cz), [st0.cx, st0.cz]);
    if (process.env.SOUPDIFF) { const who = await page.evaluate(() => [window.__sc.soupWho(), window.__scBoardFix || []]); { const nm = await page.evaluate(() => window.__sc.soupNew()); if (nm.length) console.log('  changed meshes: ' + nm.map(b => b.tris + ' tris (was ' + JSON.stringify(b.was) + ' now ' + JSON.stringify(b.now) + ') box ' + b.box.join(',') + ' mat ' + b.mat + ' [' + b.flags + '] parent ' + b.pflags).join('\n       ')); }
      if (!global.__soup0) global.__soup0 = new Map(who[0]); else { const d = who[0].filter(([k, c]) => c > (global.__soup0.get(k) || 0) + 150).map(([k, c]) => k + ' +' + (c - (global.__soup0.get(k) || 0))); console.log('  soup ' + soup.tris + (d.length ? ' NEW: ' + d.slice(0, 6).join(' | ') : ' clean') + ' · restores: ' + who[1].slice(-3).join(' ; ')); } }
    const fired = await page.evaluate(FIRE, [A.id]).catch(e => 'threw ' + e.message);
    if (!/^spell /.test(fired) || /refused|no spell/.test(fired)) { tOut.write(JSON.stringify({ key: A.key, id: A.id, race: A.race, name: sp.name, skip: fired }) + '\n'); if (side === 'old') out.write(JSON.stringify({ key: A.key, id: A.id, race: A.race, name: sp.name, skip: fired }) + '\n'); lap('SKIP ' + A.key + ': ' + fired); return 'skip'; }
    /* two frames a step (one round trip for both): the frame just run is f; a sample every step, the rays every other */
    let f = 1, doneAt = null, prev = 0, capped = false, hitF = null;
    for (let it = 0; ; it++) {
      f = it * 2 + 1;
      const want = Math.round((f + 1) * 1000 / 60); await run(want - prev); prev = want;
      if (VIDEO) { await page.evaluate(CSS_SYNC, want).catch(() => 0); await page.screenshot({ path: path.join(vdir, 'f' + String(it).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92, timeout: 60000 }).catch(e => console.log('  shot', String(e.message).slice(0, 80))); }
      const hitNow = await page.evaluate(([t, deep]) => { const r = window.__sc.sample(t, deep); return r.hitNow ? 1 : 0; }, [want, it % 2 === 0]).catch(e => { if (!errs.includes('sample')) { errs.push('sample'); console.log('  sample', String(e.message).slice(0, 200)); } return 0; });
      if (PICS) { if (hitNow && hitF == null) hitF = f; if (f === 35 || (hitF != null && (f === hitF + 6 || f === hitF + 40))) { try {
        if (!DRAW) { await page.evaluate(() => { window.EW_PROBE_NO_DRAW = false; }); await run(34); await sleep(1500); }   // PICS without DRAW: only the pictured frames are drawn
        if (!process.env.NOBOX) await page.evaluate(() => window.__sc.overlay(window.__sc.rows[window.__sc.rows.length - 1]));
        await page.screenshot({ path: path.join(OUT, TAG + sfx + '_' + A.id + '_' + (f === 35 ? 'a' : f === hitF + 6 ? 'b' : 'c') + '.jpg'), type: 'jpeg', quality: 80 });
        await page.evaluate((nd) => { window.__sc.overlay(null); window.EW_PROBE_NO_DRAW = nd; }, !DRAW); } catch (e) {} } }
      if (it % 3 === 2 && f > 30) { const busy = await page.evaluate(BUSY).catch(() => false); if (!busy && doneAt == null) doneAt = f; if (busy) doneAt = null; }
      if (doneAt != null && (f - doneAt) * 1000 / 60 >= (VIDEO ? 700 : 300) && f >= +(process.env.MINS || 0) * 60) break;   // MINS=<s>: with ACTIONCAM=0 nothing reads busy, so the take needs a floor
      if (f >= MAXS * 60) { capped = true; break; }
    }
    const res = await page.evaluate(() => ({ rows: window.__sc.rows, hits: window.__sc.hits, by: window.__sc.by, dir: (window.SpellDirector && SpellDirector.log && SpellDirector.log.length) ? (function (L) { return { d: L.director || L.dir || null, rig: L.rig || null, fam: L.family || null }; })(SpellDirector.log[SpellDirector.log.length - 1]) : null, solver: (typeof ThreeCamera !== 'undefined' && ThreeCamera.shotSolverState) ? ThreeCamera.shotSolverState() : null }));
    /* FLAGS=EW_SS_DEBUG: every solve of the cast (its bodies, every pose tried) -> OUT/<TAG>_<spell>_ss.json */
    if (FLAGS.includes('EW_SS_DEBUG')) { try { const lg = await page.evaluate(() => { const l = window.__ssLog || []; window.__ssLog = []; return l; }); fs.writeFileSync(path.join(OUT, TAG + sfx + '_' + A.id + '_ss.json'), JSON.stringify(lg));
      /* …and the cast's last solve run 40 times, timed from outside the page (its own clock stands still) */
      const b0 = Date.now(); const nb = await page.evaluate(() => ThreeCamera.shotSolverBench ? ThreeCamera.shotSolverBench(40) : 0); if (nb) lap('  one solve ' + ((Date.now() - b0) / nb).toFixed(2) + ' ms (' + (lg.length ? lg[lg.length - 1].rayed : '?') + ' poses rayed)'); } catch (e) {} }
    const line = Object.assign({ key: A.key, id: A.id, race: A.race, name: sp.name, kind: sp.kind, type: sp.type, tier: sp.tier, map: MAPQ, board: DEAL.board, room: DEAL.room, spot: SPOT, fired, gap, dir: stArg[3], lead: stArg[4], ms: Math.round((f + 1) * 1000 / 60), capped, soup: soup.tris, hits: res.hits, by: res.by, director: res.dir, solver: res.solver }, require(path.join(REPO, 'playtest_shots_report.js')).score(res.rows, res.hits, A.id));
    if (KEEPROWS) line.rows = res.rows;
    if (VIDEO) {
      await page.evaluate(CSS_FREE).catch(() => {});
      const mp4 = path.join(OUT, TAG + sfx + '_' + A.id + '.mp4');
      try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(vdir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]); line.mp4 = mp4; if (!process.env.KEEP) fs.rmSync(vdir, { recursive: true, force: true }); } catch (e) { console.log('  ffmpeg', String(e.message).slice(0, 200)); }
    }
    if (side) line.side = side;
    tOut.write(JSON.stringify(line) + '\n');
    if (side !== 'old') nDone++;
    lap((side === 'old' ? '   old ' : nDone + '/' + todo.length + ' ') + A.key + ' "' + sp.name + '" ' + fired.replace(/^spell \S+ /, '') + ' ' + line.ms + ' ms, score ' + line.score + ' [' + (line.flags || []).join(' ') + '] ' + ((Date.now() - (side === 'new' ? tk0 : t0)) / 1000).toFixed(1) + ' s');
    for (let i = 0; i < 60; i++) { if (!(await page.evaluate(BUSY).catch(() => false))) break; await run(300); }
    await run(400);
    return line;
    };
    if (AB) { const r1 = await take('old'); if (r1 !== 'skip') await take('new'); }
    else await take(null);
    curKey = null;
  }
  curKey = null;
  await new Promise(r => out.end(r));
  if (outOld) await new Promise(r => outOld.end(r));
  console.log('ERRORS', errs.length, JSON.stringify(errs.slice(0, 8)));
  try { console.log('REAL TOPS ' + await page.evaluate(() => JSON.stringify(ThreeRenderer.tallFineStats ? ThreeRenderer.tallFineStats() : null))); } catch (e) {}
  await browser.close();
  if (planned) process.exit(5);
})().catch(e => { console.error('FATAL', e); process.exit(1); });
