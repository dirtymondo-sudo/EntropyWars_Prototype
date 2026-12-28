/* PIRATES' COVE, REBUILT (2026-12-24, story area 11; mondo's OK on the plan + mock-ups: "Build all of it", /mnt/project-files/frozen-sea-pirates-cove/).
   A ring of cliffs round a lagoon on 5 x 4 plots, a letter a 3.5 m square: `d` sand, `g` jungle, `k` trodden ground, `C` the cliff (12.85 m, a walk on top;
   the squares along its edge are its steep face), `t` the stair up it (a level a square), `w` sea, `p` the plank town's walks, `H` its huts,
   `G` the hall in the galleon's stern half (5 x 11 squares), `#` her sides, `N` her bow half in the lagoon, `W` the old wreck, `V` the cave under the east cliff
   (8 x 6 squares, its mouth four wide). Every solid thing fills whole squares (`R.out`); the hull's curve, the cave's rock and the cliff's face stand outside
   the squares a fight uses. The ship + the cave = bake-cove-kit.py (cove-kit.json). Called by bake-beach.js.
   Notes: docs/notes/areas-complexes.md "THE FROZEN SEA + PIRATES' COVE, REBUILT". */
'use strict';
const KIT = require('./cove-kit.json');
const W = 60, H = 48, LV = 1.75, SAND = 0.6, TOP = 12.85, C0 = 3.5, cx = 29.5, cy = 21;
let seed = 31; const R0 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r2 = v => Math.round(v * 100) / 100;
const HUTS = [[19, 17, 270], [19, 26, 270], [14, 23, 90], [14, 15, 90]], BOW = [34, 21], GUNS = [[7, 14, 270], [6, 21, 270], [11, 31, 225], [50, 31, 135], [54, 15, 90], [46, 6, 45], [20, 5, 0]];
const HILL = ch => 'Ct'.includes(ch);

exports.plan = R => {
    const c = Array.from({ length: H }, () => Array(W).fill('w'));
    const rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c[y][x] = ch; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(x - cx, y - cy), wob = 1 + 0.05 * Math.sin(a * 5 + 0.7) + 0.03 * Math.sin(a * 11), o = Math.hypot((x - cx) / 27, (y - cy) / 20) / wob, i = Math.hypot((x - cx) / 12.5, (y - cy) / 8.5) / (1 + 0.05 * Math.sin(a * 4));
        if (Math.abs(a) < 0.42 && y > cy + 5) continue;   // the mouth, south
        if (o < 1 && i > 1) { const d = Math.min((1 - o) * 20, (i - 1) * 8.5), m = Math.hypot((x - cx) / 21, (y - cy) / 14.8); c[y][x] = m > 0.88 && m < 1.32 && d > 0.9 ? 'C' : d < 2 ? 'd' : 'g'; } }
    /* the two heads of the mouth: the ring's ends, as high as the rest of it */
    for (let y = 30; y <= 39; y++) for (let x = 12; x <= 47; x++) if (c[y][x] !== 'w' && (Math.hypot(x - 19, y - 35) < 3.6 || Math.hypot(x - 40, y - 35) < 3.6)) c[y][x] = 'C';
    /* the galleon run up on the north beach under the cliff, her torn end open to the lagoon */
    rect(25, 1, 34, 3, 'C'); rect(33, 4, 34, 7, 'C'); rect(24, 4, 25, 7, 'C'); rect(24, 8, 35, 14, 'd'); rect(26, 2, 32, 14, '#'); rect(27, 4, 31, 14, 'G'); rect(21, 15, 37, 16, 'd'); rect(24, 17, 35, 17, 'd');
    /* her bow half in the lagoon (her stem to the north), the old wreck */
    [[2, 2], [1, 3], [0, 4], [0, 4], [0, 4], [0, 4], [0, 4], [0, 4], [0, 4]].forEach(([a, b], j) => rect(BOW[0] + a, BOW[1] + j, BOW[0] + b, BOW[1] + j, 'N')); rect(23, 20, 26, 22, 'W');
    /* the plank town on the west water */
    rect(17, 17, 18, 27, 'p'); rect(13, 20, 16, 21, 'p'); rect(19, 24, 24, 25, 'p'); HUTS.forEach(([x, y]) => rect(x, y, x + 2, y + 2, 'H'));
    /* the cave under the east cliff, the cliff's two arms round it, the sand before its mouth */
    rect(45, 13, 53, 15, 'C'); rect(45, 22, 53, 24, 'C'); rect(42, 17, 44, 20, 'd'); rect(45, 16, 52, 21, 'V'); rect(43, 14, 44, 16, 'd'); rect(43, 21, 44, 23, 'd'); rect(53, 13, 57, 24, 'C'); rect(54, 11, 56, 12, 'C'); rect(54, 25, 56, 26, 'C');
    /* the stair up the west cliff, two squares wide, and the ledge it comes out on */
    rect(12, 5, 15, 10, 'C'); rect(16, 5, 22, 7, 'C'); rect(16, 8, 22, 9, 't'); rect(23, 8, 23, 9, 'd'); rect(16, 10, 23, 10, 'k');
    /* ... and its fellow up the east cliff (the galleon's stern closes the way behind her) */
    rect(43, 5, 46, 10, 'C'); rect(36, 5, 42, 7, 'C'); rect(36, 8, 42, 9, 't'); rect(35, 8, 35, 9, 'd'); rect(35, 10, 42, 10, 'k');
    rect(24, 11, 25, 14, 'k'); rect(33, 12, 35, 14, 'k');
    R.sq = c;
    /* HEIGHTS: the sand and the sea floor are one surface; the cliff's outer corners stand at its foot, so its edge squares are its face; the stair is ramps */
    const h = R.hq = c.map((r, y) => r.map((ch, x) => HILL(ch) ? TOP : 'wNW'.includes(ch) ? -3.5 : SAND));
    const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? c[y][x] : 'w', soft = ch => 'dgkwNWVGH#'.includes(ch);
    /* the sea falls off from the sand: 0.45 m deep at its foot, then 0.7 m a square */
    const dist = Array.from({ length: H }, () => Array(W).fill(99)), q = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!'wNW'.includes(c[y][x])) { dist[y][x] = 0; q.push([x, y]); }
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && dist[Y][X] > dist[y][x] + 1) { dist[Y][X] = dist[y][x] + 1; q.push([X, Y]); } } }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('wNW'.includes(c[y][x])) h[y][x] = Math.max(-3.5, -(0.45 + 0.7 * (dist[y][x] - 1)));
    const wet = (x, y) => 'wNW'.includes(at(x, y));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('dgk'.includes(c[y][x])) { let n = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (wet(x + a, y + b)) n = true; if (n) h[y][x] = 0.3; }
    const corner = (X, Y, hill) => { let s = 0, n = 0, low = false; for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const x = X + a, y = Y + b, ch = at(x, y); if (ch === 'p' || ch === 't' || (hill && 'VG#'.includes(ch))) continue; if (HILL(ch)) continue; low = true; s += (x >= 0 && y >= 0 && x < W && y < H) ? h[y][x] : -3.5; n++; }
        return hill ? (low ? Math.max(-1.2, s / n) : TOP) : n ? s / n : SAND; };
    R.corner = (x, y) => { const ch = c[y][x]; if (ch === 't') { const e = x > 29, v = SAND + (e ? x - 36 : 22 - x) * LV, up = v + LV - 0.15, dn = v - 0.15; return (e ? [dn, up, dn, up] : [up, dn, up, dn]).map((k, i) => (x === (e ? 42 : 16) && (i % 2 === (e ? 1 : 0)) ? TOP : k)); }
        if (ch === 'p') return [SAND, SAND, SAND, SAND];
        if ('GV#'.includes(ch)) return [SAND, SAND, SAND, SAND];
        const C = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => corner(x + a, y + b, ch === 'C')); return C; };
    const KEY = { g: 'grass_2', k: 'dirt', C: 'grass_2', t: 'rocks_2', p: 'wood_planks', G: 'urban:WoodFlooring1a', '#': 'urban:WoodFlooring1a', V: 'dirt_2' };
    R.edgeC = (x, y) => c[y][x] === 'C' && R.corner(x, y).some(v => v < TOP - 0.1);
    R.keyAt = (x, y) => (c[y][x] === 'C' && R.edgeC(x, y) ? 'rocks_2' : KEY[c[y][x]] || null);
    R.out = (x, y) => ('NWH#'.includes(c[y][x]) || R.edgeC(x, y) ? 3 : R.big.has(x + ',' + y) ? 3 : 0); R.big = new Set();
    R.isSolid = (x, y) => 'NW#H'.includes(c[y][x]) || R.edgeC(x, y) || R.big.has(x + ',' + y); R.swim = (x, y) => c[y][x] === 'w';
    R.from = [29, 16]; R.sp = [29, 16]; R.face = 0;
    R.reach = [[29, 12, 'the galleon\'s hall'], [28, 5, 'the back of the hall'], [17, 24, 'the plank town'], [14, 7, 'the cliff at the stair\'s head'], [8, 20, 'the west ring'], [20, 36, 'the west head'], [55, 20, 'the east ring'], [38, 36, 'the east head'], [48, 18, 'the cave'], [43, 18, 'the sand before the cave'], [24, 17, 'the west boat'], [35, 17, 'the east boat'], [41, 26, 'the east shore']];
    R.newNames = [[2, 1, "The Pirates' Camp"], [2, 0, 'The Broken Galleon'], [3, 1, 'The Lagoon'], [1, 1, 'The Plank Town'], [0, 1, 'The West Ring'], [4, 2, 'The East Ring'], [4, 1, 'The Treasure Cave'], [2, 3, 'The Mouth']];
};

exports.dress = (R, X) => {
    const { look } = X, c = R.sq, P = R.props, F = R.F, gx = R.gx, gz = R.gz, mx = R.mx, mz = R.mz, at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? c[y][x] : 'w';
    const big = (x, y) => { const k = x + ',' + y; if (R.big.has(k)) throw new Error('the Cove: square taken twice at ' + k); R.big.add(k); };
    const p = (key, x, y, o) => { big(x, y); P.push(Object.assign({ key, x: mx(x), z: mz(y) }, o || {})); };                                 // one thing on its own square
    const set = (key, x, y, o) => P.push(Object.assign({ key, x: r2(gx(x)), z: r2(gz(y)) }, o || {}));                                        // at a spot, in squares
    const near = (key, x, y, o) => P.push(Object.assign({ key, x: r2(mx(x) + (R0() - 0.5) * 1.6), z: r2(mz(y) + (R0() - 0.5) * 1.6), face: Math.round(R0() * 360) }, o || {}));
    const wall = (x0, y0, x1, y1, top, from) => { const o = { k: 'wall', x0: gx(x0), z0: gz(y0), x1: gx(x1), z1: gz(y1), t: 0.3, ghost: true, rail: false, h: r2(top - (from || 0)), y: top }; if (from) o.y0 = from; F.push(o); };

    /* ── THE CLIFFS: Meshy's cliff face, stood side by side along a smooth line round the ring (the line cuts the squares' corners, so nothing is a staircase) ── */
    const segs = {}; const edge = (a, b) => { segs[a[0] + ',' + a[1]] = segs[a[0] + ',' + a[1]] || []; segs[a[0] + ',' + a[1]].push(b); };   // the hill on the right hand of every edge
    const skip = (x, y) => '#t'.includes(at(x, y)) || at(x, y) === 'V';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (HILL(c[y][x])) { const o = (X2, Y2) => !HILL(at(X2, Y2)) && !skip(X2, Y2);
        if (o(x, y - 1)) edge([x, y], [x + 1, y]); if (o(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]); if (o(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]); if (o(x - 1, y)) edge([x, y + 1], [x, y]); }
    const lines = []; let guard = 0; while (Object.keys(segs).length && guard++ < 999) { /* start where nothing leads in, if there is such a place */
        const ends = new Set(); Object.values(segs).forEach(l => l.forEach(b => ends.add(b[0] + ',' + b[1]))); const k0 = Object.keys(segs).find(k => !ends.has(k)) || Object.keys(segs)[0];
        let k = k0; const l = [k.split(',').map(Number)]; while (segs[k]) { const b = segs[k].shift(); if (!segs[k].length) delete segs[k]; l.push(b); k = b[0] + ',' + b[1]; if (k === k0) break; } if (l.length > 2) lines.push(l); }
    const rim = []; let n = 0; lines.forEach(l => { let pts = l.map(q => [gx(q[0]), gz(q[1])]); const loop = l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1];
        for (let t = 0; t < 3; t++) { const o = loop ? [] : [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } if (loop) o.push(o[0]); else o.push(pts[pts.length - 1]); pts = o; }
        rim.push(pts); let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const spot = s => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
        const STEP = 7.6, m = Math.max(1, Math.round(len / STEP)); for (let i = 0; i < m; i++) { const s = (i + 0.5) * len / m, w = Math.min(4, len / 2), a = spot(s - w), b = spot(s + w), M2 = spot(s), T = [b[0] - a[0], b[1] - a[1]], L2 = Math.hypot(T[0], T[1]) || 1, nx = T[1] / L2, nz = -T[0] / L2;   // outward = left of the walk
            const sx = Math.floor((M2[0] + nx * 2.5 - gx(0)) / C0), sy = Math.floor((M2[1] + nz * 2.5 - gz(0)) / C0), sea = at(sx, sy) === 'w', foot = sea ? -1.8 : -0.1, big2 = (n % 5 === 3 && len > 60);
            const h0 = big2 ? 10.6 : 12.6, tall = TOP - foot + (big2 ? 0.45 : -0.05 - ((n * 7) % 3) * 0.05), D = big2 ? 0.42 * h0 : 0.202 * h0; n++;
            P.push({ key: big2 ? 'cove_cliff_stack' : 'cove_cliff_face', x: r2(M2[0] - nx * (D - 0.15)), z: r2(M2[1] - nz * (D - 0.15)), y: foot, h: h0, vy: r2(tall / h0), face: ((Math.round(Math.atan2(nx, -nz) * 180 / Math.PI) + (big2 ? 90 * (n % 4) : 0)) % 360 + 360) % 360, sunk: true, noBlock: true, noSeat: true }); } });
    /* THE CLIFF'S TOP: turf laid over every edge square, cut along the same smooth line, so the ring is walked right to its rock rim (behind the faces the ground falls away) */
    const caps = {}; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (R.edgeC(x, y)) { const cx = mx(x), cz = mz(y); let bd = 1e9, B = null;
        rim.forEach(pts => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], X2 = (a[0] + b[0]) / 2, Z2 = (a[1] + b[1]) / 2, d = Math.hypot(X2 - cx, Z2 - cz); if (d < bd) { bd = d; const u = pts[Math.max(0, i - 2)], v = pts[Math.min(pts.length - 1, i + 3)], L2 = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; B = [X2, Z2, (v[1] - u[1]) / L2, -(v[0] - u[0]) / L2]; } } });
        let poly = [[gx(x) - 0.03, gz(y) - 0.03], [gx(x + 1) + 0.03, gz(y) - 0.03], [gx(x + 1) + 0.03, gz(y + 1) + 0.03], [gx(x) - 0.03, gz(y + 1) + 0.03]];
        if (B && bd < 6) { const dist2 = q => (q[0] - B[0]) * B[2] + (q[1] - B[1]) * B[3] + 0.45, o = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = dist2(a), db = dist2(b); if (da <= 0) o.push(a); if ((da < 0) !== (db < 0) && da !== db) { const f = da / (da - db); o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } }); poly = o; }
        if (poly.length < 3) continue; const k = Math.floor(x / 12) + '-' + Math.floor(y / 12), L = caps[k] = caps[k] || { cx: gx(Math.floor(x / 12) * 12 + 6), cz: gz(Math.floor(y / 12) * 12 + 6), P: [] };
        L.P.push({ s: 'poly', p: [0, TOP - 0.49, 0], h: 0.5, pts: poly.map(q => [r2(q[0] - L.cx), r2(q[1] - L.cz)]), key: 'rocks_2', keyTop: 'grass_2' }); }
    Object.keys(caps).forEach(k => R.ARCH.push({ k: 'arch', id: 'cov:cap:' + k, x: caps[k].cx, z: caps[k].cz, y: 0, rot: 0, parts: caps[k].P }));
    /* the stair's side: the cliff under it (a face as high as its steps) */
    [[22.5, 1.9], [20, 6], [18, 9.4], [16.6, 11.9], [36.5, 1.9], [39, 6], [41, 9.4], [42.4, 11.9]].forEach(([x, h]) => P.push({ key: 'cove_cliff_face', x: r2(gx(x)), z: r2(gz(10) - 1.0), y: -0.1, h: 5.2, vy: r2(h / 5.2), face: 180, sunk: true, noBlock: true, noSeat: true }));
    F.push({ k: 'ramp', id: 'cove:stair', absY: true, x0: gx(23), z0: gz(9), x1: gx(16), z1: gz(9), w: 7, h0: SAND, h1: TOP, stairs: true, model: 'stone', edge: 0.01 }, { k: 'ramp', id: 'cove:stair:east', absY: true, x0: gx(36), z0: gz(9), x1: gx(43), z1: gz(9), w: 7, h0: SAND, h1: TOP, stairs: true, model: 'stone', edge: 0.01 });

    /* ── THE GALLEON ── */
    const kit = (nm, dx, dz, dy) => P.push({ key: nm, x: r2(KIT[nm].x + dx), z: r2(KIT[nm].z + dz), y: r2(KIT[nm].y + (dy || 0)), face: 180, sunk: true, noSeat: true, noBlock: true });
    kit('galleon_stern', gx(29.5), gz(2) + 0.4, SAND);
    big(29, 10); F.push({ k: 'wall', x0: r2(mx(29) - 0.4), z0: mz(10), x1: r2(mx(29) + 0.4), z1: mz(10), t: 1.6, ghost: true, rail: false, h: 6.6, y: 7.2 });   // the main mast
    p('trestle_table', 29, 6, { face: 90 }); p('trestle_table', 29, 7, { face: 90 });
    [[27, 8], [31, 8]].forEach(([x, y]) => { big(x, y); big(x, y + 1); set('hammock', x + 0.5, y + 1, { face: 90, h: 1.7 }); });
    p('sea_chest', 28, 4, { face: 180, h: 1 }); p('sea_chest', 30, 4, { face: 180, h: 1 }); p('ship_cannon', 31, 12, { face: 0 }); p('ship_cannon', 27, 12, { face: 180 });
    const heap = (x, y) => { big(x, y); [[-0.28, -0.25, 0], [0.02, -0.28, 0], [0.3, -0.2, 0], [-0.2, 0.08, 0], [0.12, 0.1, 0], [-0.12, -0.1, 1], [0.16, -0.12, 1]].forEach((q, i) => set('wooden_barrel', x + 0.5 + q[0], y + 0.5 + q[1], { y: r2(SAND + q[2]), floor: true, face: i * 50, noBlock: true, noSeat: true })); F.push({ k: 'wall', x0: r2(gx(x) + 0.7), z0: mz(y), x1: r2(gx(x + 1) - 0.7), z1: mz(y), t: 2.8, ghost: true, rail: false, h: 1.8, y: 2.4 }); };
    heap(27, 4); heap(31, 4); heap(25, 12); heap(34, 12); heap(35, 15);
    [[27.6, 6], [31.4, 6], [29.5, 8.6], [27.6, 11], [31.4, 11], [28.2, 13.4], [30.8, 13.4]].forEach(l => set('ship_lantern', l[0], l[1], { ceil: true, y: 6.9, h: 0.8 }));
    [[29.5, 5.5], [29.5, 12.2]].forEach(l => set('light_glow', l[0], l[1], { y: 4.2, noBlock: true, noSeat: true, light: { color: 0xffa050, intensity: 1.5, dist: 22, y: 0 } }));
    p('skull_pile', 31, 6); p('parrot', 28, 13, { face: 200 });
    kit('galleon_bow', gx(BOW[0] + 2.5), gz(BOW[1] + 4.5), 0);
    P.push({ key: 'ship_wreck', x: gx(25), z: gz(21.5), y: -1.2, span: 12.5, face: 100 }); [[23, 20, 27, 20], [27, 20, 27, 23], [27, 23, 23, 23], [23, 23, 23, 20]].forEach(q => wall(q[0], q[1], q[2], q[3], 5, -4));

    /* ── THE CAMP on the beach (the old camp's own things, and more of them) ── */
    p('canvas_tent', 23, 12, { face: 135 }); p('canvas_tent', 36, 13, { face: 225 }); p('canvas_tent', 38, 14, { face: 250 }); p('campfire', 23, 14); p('campfire', 36, 15);
    p('sea_chest', 25, 14, { face: 190 }); p('sea_chest', 33, 14, { face: 170 }); p('skull_pile', 22, 15); p('pirate_flag', 26, 16, { h: 5 }); p('pirate_flag', 33, 16, { h: 5 });
    [[24, 16], [35, 16], [21, 15], [37, 16]].forEach(q => p('tiki_torch', q[0], q[1])); near('rope_coils', 27, 15); near('rope_coils', 32, 15); near('ship_anchor', 34, 13, { h: 1.6 });
    [[29.2, 18.9, 30], [39.6, 18.6, 100], [21.2, 22.4, 60]].forEach(b => set('meshy_rowboat', b[0], b[1], { y: -0.1, face: b[2], sunk: true, noSeat: true }));
    /* ── THE PLANK TOWN: its walks on piles, four huts on stilts with ladders up ── */
    const pile = {}; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (c[y][x] === 'p') [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { pile[(x + a) + ',' + (y + b)] = [x + a, y + b]; });
    look('piles', gx(18), gz(22), 0, a => { Object.values(pile).forEach(([x, y]) => a.cyl(r2(gx(x) - gx(18)), -4, r2(gz(y) - gz(22)), 0.2, (x + y) % 3 === 0 ? 5.6 : 4.55, 'urban:WoodBeams2a', 0x8a6a4a));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (c[y][x] === 'p') [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (at(x + dx, y + dy) === 'p') return; const lx = gx(x + 0.5 + dx / 2) - gx(18), lz = gz(y + 0.5 + dy / 2) - gz(22); a.box(lx, 0.2, lz, dx ? 0.26 : 3.6, 0.42, dx ? 3.6 : 0.26, 'urban:WoodBeams2a', 0x7a5a3e); }); }, 0);
    HUTS.forEach(([x, y, f], i) => P.push({ key: i % 2 ? 'stilt_house_wide' : 'stilt_house', x: gx(x + 1.5), z: gz(y + 1.5), y: 0, face: f }));
    p('lantern_post', 17, 20); p('lantern_post', 18, 27); p('lantern_post', 24, 24); p('fish_boxes', 13, 21); near('rope_coils', 17, 26); near('wooden_barrel', 18, 18, { noBlock: true });

    /* ── THE CAVE ── */
    kit('cove_cave', gx(49), gz(19), SAND);   // (her sides, the bow's and the cave's are solid as drawn: the catalogue's own collision)
    [50, 51].forEach(x => [18, 19].forEach(y => big(x, y))); P.push({ key: 'treasure_hoard', x: gx(51), z: gz(19), y: r2(SAND - 0.08), h: 2.9, face: 270, tint: [1.45, 1.28, 0.95], sunk: true, noSeat: true });   // DECKS + SEA (2026-12-28): a hoard of separate things (coins, chalices, a harp, pearls); the old heap was one yellow lump
    set('light_glow', 51, 20.6, { y: r2(SAND + 1.5), noBlock: true, noSeat: true, light: { color: 0xff5aa8, intensity: 1.0, dist: 12, y: 0 } }); set('light_glow', 52.6, 17.6, { y: r2(SAND + 1.6), noBlock: true, noSeat: true, light: { color: 0x3ae0c8, intensity: 1.0, dist: 12, y: 0 } });
    p('sea_chest', 52, 17, { face: 250, h: 1.1 }); p('sea_chest', 49, 21, { face: 330, h: 1.1 }); p('sea_chest', 52, 20, { face: 290, h: 0.9 }); heap(47, 21); heap(48, 16); p('ship_cannon', 46, 16, { face: 90 });
    [[45, 16], [45, 21]].forEach(q => p('tiki_torch', q[0], q[1])); p('tiki_torch', 52, 16); p('tiki_torch', 52, 21); near('floor_stain', 48, 19); near('rope_coils', 46, 20);
    [[47, 19, 3.4, 1.3], [50.4, 18.4, 3.6, 1.6]].forEach(l => set('light_glow', l[0], l[1], { y: l[2], noBlock: true, noSeat: true, light: { color: 0xffa040, intensity: l[3], dist: 20, y: 0 } }));
    F.push({ k: 'fall', key: 'water', x: r2(gx(45) - 1.3), z: gz(23.6), face: 270, w: 2.6, y0: TOP - 0.2, y1: 0.35 });

    /* ── THE GUNS AND THE LOOK-OUTS ON THE RING, THE JUNGLE ── */
    GUNS.forEach(([x, y, f]) => { let q = null, bd = 99; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (at(x + a, y + b) === 'C' && !R.edgeC(x + a, y + b) && !R.big.has((x + a) + ',' + (y + b)) && Math.hypot(a, b) < bd) { bd = Math.hypot(a, b); q = [x + a, y + b]; } if (!q) throw new Error('no cliff for a gun at ' + x + ',' + y); p('ship_cannon', q[0], q[1], { face: (f + 90) % 360, span: 2.6 }); });
    p('timber_lookout', 13, 6, { h: 9, face: 45 }); p('timber_lookout', 50, 28, { h: 9, face: 200 }); p('pirate_flag', 39, 35, { h: 5 }); p('pirate_flag', 18, 35, { h: 5 });
    const npc = (x, y, f) => { big(x, y); R.big.delete(x + ',' + y); R.npc.push({ x: mx(x), z: mz(y), face: f, race: 'pirate' }); };
    npc(28, 16, 180); npc(24, 14, 90); npc(30, 9, 180); npc(47, 18, 270);
    let palms = 0; const keep = new Set(['24,17', '35,17', '29,16', '29,15', '43,18', '43,17', '43,19', '14,7', '13,7', '14,8', '15,8', '15,9', '15,7', '43,8', '43,9', '44,8', '44,9', '35,8', '35,9', '23,8', '23,9', '42,18', '42,17', '42,19', '42,20']);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const ch = c[y][x], k = x + ',' + y; if (R.big.has(k) || keep.has(k)) continue; const v = R0();
        const inner = ch === 'C' && !R.edgeC(x, y), side = inner && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => at(x + a, y + b) === 'C' && !R.edgeC(x + a, y + b)).length === 4;
        if ((ch === 'g' && v < 0.2) || (ch === 'd' && v < 0.05 && !(y >= 14 && y <= 17 && x > 20 && x < 39)) || (side && v < 0.16)) { big(x, y); F.push({ k: 'tree', x: r2(mx(x) + (R0() - 0.5)), z: r2(mz(y) + (R0() - 0.5)), kind: 'palm', h: r2(4.4 + R0() * 2.8), r: 0.6 }); palms++; }
        else if (ch === 'g' && v < 0.27) p(v < 0.235 ? 'banana_plant' : 'tropical_bush', x, y, { face: Math.round(R0() * 360) });
        else if ((ch === 'g' && v < 0.5) || (inner && v < 0.3)) near('fern', x, y); }
    R.count.palms = palms;
};
exports.air = R => [];
