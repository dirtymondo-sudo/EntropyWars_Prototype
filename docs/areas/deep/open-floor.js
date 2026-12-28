/* ATLANTIS + THE DEEP, REBUILT (2026-12-24, story area 16; mondo's OK on the plan + mock-ups: "Build all of it", /mnt/project-files/atlantis-deep-rebuild/).
   What the district files do not own: the sea floor BETWEEN the ring city and the Trench (90 plots that were bare sand), and the shape of the Sea Floor's
   Station, kelp, Spire and reef. Squares are the ROOM's own (after the One World move), a letter a 3.5 m square:
     m paving (the Long Road, 4 wide) · X the cliffs (solid, up under the surface) · y a crag standing in the open · z a chasm's rim (its steep side) ·
     e the chasm's floor · C a coral terrace · B the statue's plinth · s sand · k kelp floor · and the plan's own letters in the city and the Trench.
   Every solid thing fills whole squares (`out` marks them for a fight, data.js hqFieldOutOf); curves stand inside them.
   Called by bake-deep.js: `squares` before the heights, `dress` after. Notes: docs/notes/areas-complexes.md "ATLANTIS + THE DEEP, REBUILT". */
'use strict';
const LV = 1.75, FL = 14, MB = 'marble_light', PALE = 0xdfeeee, TEAL = 0x9fd8d0, DARK = 0x6f8f98;
const r2 = v => Math.round(v * 100) / 100;
const rndOf = s => { let v = s; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
const KEY = (x, y) => x + ',' + y;

/* ── the plan: the coral terraces [x0, y0, x1, y1, levels], the old town's houses [x, y, w, d], the aqueduct's piers, the crags [x0, y0, x1, y1, level] ── */
const TER = [[64, 3, 74, 11, 2], [77, 2, 86, 9, 3], [89, 4, 95, 13, 2], [63, 14, 70, 22, 3], [73, 14, 84, 24, 4], [87, 16, 94, 25, 2], [64, 36, 73, 46, 4], [76, 34, 86, 42, 2], [89, 34, 95, 45, 3], [62, 49, 72, 57, 2], [75, 46, 85, 56, 3], [88, 48, 95, 58, 4]];
const HOUSES = [[20, 63, 5, 4], [12, 66, 5, 4], [20, 70, 5, 4], [12, 73, 5, 4], [20, 77, 5, 4], [36, 64, 5, 4], [36, 71, 4, 4], [43, 66, 4, 4], [13, 80, 4, 4]];
const PIERS = [9, 14, 19, 24, 34, 39, 44, 49], AQ = 90;                       // each pier 2 x 2 squares, its west square; the great arch over the road = 24..34
const CRAGS = [[8, 97, 15, 102, 13], [40, 97, 47, 104, 14], [72, 72, 80, 80, 15], [66, 88, 72, 95, 13], [67, 163, 75, 172, 17], [66, 176, 75, 187, 16], [88, 120, 96, 134, 19]];
const ST = { x: 28, y: 118 };                                                 // the statue's 4 x 4 squares, on an 8 x 8 plinth
const mid = y => 56 + Math.round(4 * Math.sin(y * 0.09) * (y > 126 ? 0.4 : 1) + Math.max(0, y - 114) * 0.45);   // the chasm's middle square
const half = y => y < 72 ? 2 : 3 + ((y * 7) % 5 > 2 ? 1 : 0);
const wob = y => Math.round(2.2 * Math.sin(y * 0.21) + 1.6 * Math.sin(y * 0.47 + 2));

function deepSquares(X) {
    const { c, h, W, H, out } = X, R = rndOf(5);
    const put = (x, y, ch, lv) => { if (x < 0 || y < 0 || x >= W || y >= H) return; c[y][x] = ch; if (lv != null) h[y][x] = lv; };
    const rect = (x0, y0, x1, y1, ch, lv) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) put(x, y, ch, lv); };
    /* THE CLIFFS: the empty south-west and the east side become rock up under the surface, so the way south is a valley */
    const trench = (x, y) => x >= 72 && y >= 132;
    for (let y = 60; y < H; y++) for (let x = 0; x < W; x++) { if (trench(x, y)) continue; let w = 0, e = 999;
        if (y >= 70) w = y < 112 ? 4 + wob(y) : Math.min(63, Math.max(4 + Math.round((y - 112) * 1.6), mid(y) - 15)) + wob(y);
        if (y >= 62 && y < 132) e = y < 72 ? 92 + wob(y) : y < 100 ? 84 + wob(y) : 84 + Math.round((y - 100) * 0.3) + wob(y);
        const d = x < w ? w - x : x >= e ? x - e + 1 : 0; if (d > 0) put(x, y, 'X', Math.min(22, 13 + Math.round(d * 2.4 + R() * 3))); }
    CRAGS.forEach(([x0, y0, x1, y1, t]) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const d = Math.min(x - x0, x1 - 1 - x, y - y0, y1 - 1 - y), cr = (x === x0 || x === x1 - 1) && (y === y0 || y === y1 - 1); if (c[y][x] !== 'X' && !cr) put(x, y, 'y', t - 3 + Math.min(2, d) * 2 + Math.floor(R() * 3)); } });
    /* THE CORAL GARDENS */
    TER.forEach(([x0, y0, x1, y1, n]) => { const mx = (x0 + x1 - 1) / 2, my = (y0 + y1 - 1) / 2; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const q = Math.hypot((x - mx) / ((x1 - x0) / 2), (y - my) / ((y1 - y0) / 2)); if (q < 1.08) put(x, y, 'C', 8 + (q < 0.45 ? n : q < 0.8 ? Math.ceil(n * 0.6) : 1)); } });
    rect(60, 28, 96, 32, 'm', 8);
    /* THE LONG ROAD: the South Gate, the statue's court, east over the bridge, south to the look-out */
    rect(28, 58, 32, 112, 'm', 8); rect(24, 104, 36, 116, 'm', 8); rect(36, 108, 78, 112, 'm', 8); rect(76, 108, 80, 126, 'm', 8); rect(74, 124, 84, 132, 'm', 8);
    rect(26, 116, 34, 124, 'B', 9);
    /* THE CHASM: 5 to 9 wide, from the gardens' south to the Trench; the road crosses it on a bridge */
    for (let y = 66; y < 160; y++) { const m = mid(y), w = half(y), bot = Math.max(1, 4 - Math.floor((y - 66) / 24)); for (let x = m - w; x <= m + w; x++) { if (c[y][x] === 'X' && x > 86) continue; const rim = Math.abs(x - m) === w || y === 66 || y === 159; put(x, y, rim ? 'z' : 'e', rim ? bot + 1 : bot); } }
    /* THE OLD TOWN: a paved floor in a ring of walls one square thick */
    HOUSES.forEach(([x, y, w, d]) => { rect(x, y, x + w, y + d, 't', 8); });
    /* the whale's bed: three lone pillars leave the first floor where its bones lie, 7 x 12 squares of level silt */
    for (let y = 159; y < 174; y++) for (let x = 79; x < 88; x++) if (c[y][x] === 'x' && x < 86 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(q => c[y + q[1]][x + q[0]] === 'x')) put(x, y, 'd', h[y][x + 1]);
    /* the squares a fight may not use */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('Xyzw'.includes(c[y][x])) out(x, y, 3);
    HOUSES.forEach(([x, y, w, d], i) => { const door = [x + 2, y + d - 1]; for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) if ((a === 0 || b === 0 || a === w - 1 || b === d - 1) && !(x + a === door[0] && y + b === door[1])) out(x + a, y + b, 3); });
    PIERS.forEach(x => { for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) out(x + a, AQ + b, 3); });
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { out(ST.x + a, ST.y + b, 3); out(88 + a, 147 + b, 3); }
}

/* a cliff face stood side by side along a smooth line round every group of `is` squares (the cove's way: the line cuts the squares' corners, so nothing is a staircase) */
function cliffs(X, is, o) {
    const { W, H, gx, gz, prop, h } = X, LVL = (px, pz) => { const a = Math.floor((px - gx(0)) / 3.5), b = Math.floor((pz - gz(0)) / 3.5); return (h[Math.max(0, Math.min(H - 1, b))] || [])[Math.max(0, Math.min(W - 1, a))] * LV; }, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && is(x, y), segs = {};
    const edge = (a, b) => { const k = KEY(a[0], a[1]); (segs[k] = segs[k] || []).push(b); };
    const off = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !is(x, y) && !(o.skip && o.skip(x, y));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y)) { if (off(x, y - 1)) edge([x, y], [x + 1, y]); if (off(x + 1, y)) edge([x + 1, y], [x + 1, y + 1]); if (off(x, y + 1)) edge([x + 1, y + 1], [x, y + 1]); if (off(x - 1, y)) edge([x, y + 1], [x, y]); }
    let n = 0, guard = 0;
    while (Object.keys(segs).length && guard++ < 999) {
        const ends = new Set(); Object.values(segs).forEach(l => l.forEach(b => ends.add(KEY(b[0], b[1])))); const k0 = Object.keys(segs).find(k => !ends.has(k)) || Object.keys(segs)[0];
        let k = k0; const l = [k.split(',').map(Number)]; while (segs[k]) { const b = segs[k].shift(); if (!segs[k].length) delete segs[k]; l.push(b); k = KEY(b[0], b[1]); if (k === k0) break; }
        if (l.length < 4) continue; const loop = KEY(...l[0]) === KEY(...l[l.length - 1]); let pts = l.map(q => [gx(q[0]), gz(q[1])]);
        for (let t = 0; t < 3; t++) { const p = loop ? [] : [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; p.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } p.push(loop ? p[0] : pts[pts.length - 1]); pts = p; }
        let len = 0; const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
        const spot = s => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
        const m = Math.max(1, Math.round(len / (o.step || 7.8)));
        for (let i = 0; i < m; i++) { const s = (i + 0.5) * len / m, w = Math.min(4, len / 2), a = spot(s - w), b = spot(s + w), q = spot(s), T = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(T[0], T[1]) || 1, nx = T[1] / L, nz = -T[0] / L;   // outward = left of the walk
const h0 = o.h || 12.6, D = 0.202 * h0 - (o.shift || 0.9), low = LVL(q[0] + nx * 1.75, q[1] + nz * 1.75), foot = r2(low - 0.6), need = Math.max(3.5, LVL(q[0] - nx * (o.in || 1.75), q[1] - nz * (o.in || 1.75)) - low + 1.2 + (n * 5) % 4 * 0.6);
            const face = (Math.round(Math.atan2(nx, -nz) * 180 / Math.PI) + 360) % 360, one = (y, t, d) => prop('cove_cliff_face', r2(q[0] - nx * (D + d)), r2(q[1] - nz * (D + d)), { y: r2(y), h: h0, vy: r2(t / h0), face, tint: o.tint, sunk: true, noBlock: true, noSeat: true });
            if (need < h0 * 1.5) one(foot, need + 0.6, 0); else { const t0 = h0 * (1.05 + (n * 7) % 3 * 0.08); one(foot, t0, 0); one(foot + t0 - 1.2, Math.max(5, need - t0 + 1.8), 1.0); }   // a tall wall = two faces, the upper one set back a metre
            n++; }
    }
    return n;
}

function deepDress(X) {
    const { c, h, W, H, gx, gz, cx, cz, prop, feat, look } = X, R = rndOf(77), any = a => a[Math.floor(R() * a.length)];
    const isX = (x, y) => c[y][x] === 'X', isY = (x, y) => c[y][x] === 'y';
    X.note('cliff faces', cliffs(X, isX, { in: 6, tint: [1.05, 1.2, 1.28], skip: (x, y) => 'yze'.includes(c[y][x]) }) + cliffs(X, isY, { in: 5, h: 9.4, step: 5.8, tint: [1.0, 1.15, 1.22], skip: (x, y) => 'xdXze'.includes(c[y][x]) }));

    /* ── THE LONG ROAD: a kerb of long stones either side (some gone, some shifted), a lamp column every seven squares, some of them fallen ── */
    const kerb = {}, K = (x, z, w, d, i) => { const k = Math.floor((x + 168) / 42) + '-' + Math.floor((z + 336) / 42), L = kerb[k] = kerb[k] || []; L.push([x, z, w, d, i]); };
    const road = (x, y) => x >= 0 && y >= 0 && x < W && y < H && 'mB'.includes(c[y][x]);
    for (let y = 58; y < 132; y++) for (let x = 20; x < 86; x++) { if (!road(x, y)) continue; let i = x * 31 + y * 17;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], n) => { const X2 = x + a, Y2 = y + b; if (road(X2, Y2) || 'eztB'.includes(c[Y2][X2])) return; if ((i * 7 + n * 5) % 9 === 0) return;
            const j = ((i * 13 + n) % 7 - 3) * 0.05; K(cx(x) + a * (1.75 - 0.05 + j * 0.6), cz(y) + b * (1.75 - 0.05 + j * 0.6), a ? 0.7 : 3.36, a ? 3.36 : 0.7, i + n); }); }
    for (let x = 60; x < 96; x++) for (const [y, b] of [[28, -1], [31, 1]]) if ((x * 7 + b) % 8) K(cx(x), cz(y) + b * 1.7, 3.36, 0.7, x);
    Object.keys(kerb).forEach(k => look('kerb:' + k, 0, 0, 0, a => kerb[k].forEach(([x, z, w, d, i]) => a.box(x, -0.25, z, w, 0.62 + (i % 3) * 0.06, d, MB, i % 4 ? PALE : TEAL)), FL));
    const lampCol = (x, y, i) => { const px = cx(x), pz = cz(y), dead = i % 5 === 3;
        look('lamp' + i, px, pz, 0, a => { a.box(0, -0.3, 0, 2.2, 1.0, 2.2, MB, TEAL); if (dead) { a.stump(0, 0.7, 0, 1.6 + (i % 3) * 0.7, 0.55, PALE); a.roof('barrel', 1.0, 0, 5.2, 6.4, 0.55, 1.1, MB, PALE, { ry: 78 + i * 3, seg: 10 }); a.box(2.0, 0, 9.0, 1.4, 0.6, 1.4, MB, PALE, { ry: 30 }); }
            else { a.column(0, 0.7, 0, 6.2, 0.5, PALE); a.box(0, 6.9, 0, 1.5, 0.25, 1.5, MB, TEAL); } }, FL);
        if (!dead) prop('crystal_cluster', px, pz, { y: FL + 7.1, sunk: true, h: 1.9, gem: 'aquamarine', noBlock: true, light: { intensity: 1.5, dist: 20, y: 0 } });
        X.out(x, y, 3); };
    let li = 0; for (let y = 61; y < 104; y += 7) { lampCol(27, y, li++); lampCol(32, y, li++); }
    [[23, 104], [36, 104], [23, 115], [36, 107]].forEach(q => lampCol(q[0], q[1], li++));
    for (const x of [42, 70]) { lampCol(x, 107, li++); lampCol(x, 112, li++); } [[75, 114], [80, 114], [75, 121], [80, 121]].forEach(q => lampCol(q[0], q[1], li++));

    /* ── THE STATUE on its stepped plinth (no name, no story) ── */
    const sx = gx(ST.x + 2), sz = gz(ST.y + 2);
    look('plinth', sx, sz, 0, a => { a.box(0, -0.4, -14.6, 14, 1.1, 2.4, MB, PALE); a.box(0, 1.75, 0, 21, 0.9, 21, MB, TEAL); a.box(0, 2.65, 0, 17.5, 0.9, 17.5, MB, PALE); for (const s of [-1, 1]) for (const t of [-1, 1]) a.box(s * 12.4, 1.75, t * 12.4, 2.4, 1.5, 2.4, MB, PALE); }, FL);
    prop('deep_statue', sx, sz, { y: r2(FL + 3.5), h: 26.6, face: 0, sunk: true, noSeat: true });
    for (const s of [-1, 1]) prop('crystal_cluster', r2(sx + s * 12.4), r2(sz - 12.4), { y: FL + 3.25, sunk: true, h: 4, gem: 'aquamarine', noBlock: true, light: { intensity: 2.2, dist: 30, y: 3 } });

    /* ── THE OLD TOWN: roofless houses, each wall one square thick on the plan and broken off at its own height ── */
    HOUSES.forEach(([x, y, w, d], i) => { const mx = gx(x + w / 2), mz = gz(y + d / 2), hw = w * 1.75 - 1.75, hd = d * 1.75 - 1.75, S = rndOf(101 + i * 37), Q = () => r2(1.6 + S() * 3.6);
        look('town' + i, mx, mz, 0, a => { const run = (x0, z0, x1, z1, gap) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.75), ux = (x1 - x0) / L, uz = (z1 - z0) / L; let hh = Q(); for (let k = 0; k < n; k++) { const t = (k + 0.5) * L / n; if (gap && Math.abs(t - gap) < 1.9) continue; hh = Math.max(0.7, Math.min(5.6, hh + (S() - 0.5) * 1.7)); a.box(x0 + ux * t, -0.3, z0 + uz * t, ux ? L / n + 0.02 : 1.3, r2(hh + 0.3), ux ? 1.3 : L / n + 0.02, 'urban:BrickMasonry1a', i % 2 ? 0xd8dcd0 : 0xb8d4cc, { gain: 1.8, glow: 0.18 }); } };
            run(-hw, -hd, hw, -hd); run(hw, -hd, hw, hd); run(-hw, hd, hw, hd, hw + (2.5 - w / 2) * 3.5); run(-hw, -hd, -hw, hd);
            a.box(-hw, 0, -hd, 1.7, 5.4, 1.7, MB, PALE); if (i % 2) a.box(hw, 0, -hd, 1.7, 4.4, 1.7, MB, PALE); if (i % 3 === 0) a.roof('shed', 0, 3.6, -hd + 1.6, 2 * hw, 1.5, 3.4, MB, 0xd08a66, { under: true }); }, FL);
        prop(any(['greek_amphora', 'stone_urn']), r2(mx + 1.2), r2(mz - 0.8), {}); if (i % 3 === 1) prop('sea_chest', r2(mx - 1.5), r2(mz + 0.4), { face: 40 * i }); });

    /* ── THE AQUEDUCT: piers 2 x 2 squares, round arches, the channel on top; the great arch over the road; its east end broken off ── */
    const aqz = gz(AQ + 1), T = 15.5, ash = { gain: 1.8, glow: 0.18 }, AK = 'urban:BrickMasonry1a', AT = 0xc4d6d0;
    PIERS.forEach((x, i) => { const last = i === PIERS.length - 1; look('pier' + x, gx(x + 1), aqz, 0, a => { const hh = last ? 6.5 : T; a.box(0, -0.4, 0, 6.8, 1.6, 6.8, MB, TEAL); a.box(0, 1.2, 0, 5.8, hh - 1.2, 5.8, AK, AT, ash); if (!last) { a.box(0, 8.6, 0, 6.4, 0.5, 6.4, MB, PALE); a.box(0, T, 0, 7.04, 0.6, 6.4, MB, PALE); for (const s of [-1, 1]) a.box(0, T + 0.6, s * 2.6, 7.04, 1.3, 0.7, AK, AT, ash); } else { a.box(1.5, 6.5, 0.8, 2.4, 1.6, 3, AK, AT, ash); a.box(6.4, -0.4, 2.2, 3.2, 2, 2.6, AK, AT, Object.assign({ ry: 25 }, ash)); a.box(8.8, -0.4, -2.4, 2.4, 1.5, 3, AK, AT, Object.assign({ ry: 60 }, ash)); } }, FL); });
    PIERS.forEach((x, i) => { const n = PIERS[i + 1]; if (!n || i === PIERS.length - 2) return; const w = (n - x - 2) * 3.5, X0 = gx(x + 2) + w / 2, big = w > 15; if (i === 1) return;   // one span has fallen
        look('span' + x, X0, aqz, 0, a => { a.P.push(Object.assign({ s: 'archw', p: [0, big ? 0 : 6, 0], size: [w + 1.1, big ? T : T - 6, 5.2], hole: [big ? w - 0.2 : w - 0.6, big ? 1 : 2.2], rise: big ? 13 : 5.6, seg: 14, key: AK, tint: AT }, ash)); a.box(0, T, 0, w, 0.6, 6.4, MB, PALE); for (const s of [-1, 1]) a.box(0, T + 0.6, s * 2.6, w, 1.3, 0.7, AK, AT, ash); }, FL);
        feat({ k: 'bridge', id: 'deep:aq' + x, absY: true, x0: r2(X0 - w / 2 - 3.5), z0: aqz, x1: r2(X0 + w / 2 + 3.5), z1: aqz, w: 4.4, y: FL + T + 0.6, thick: 0.5, plain: true, rails: false, hide: true }); });
    look('fallenspan', gx(17.5), aqz, 12, a => { a.box(-1.5, -0.4, 1, 5, 2.2, 5, AK, AT, Object.assign({ ry: 14 }, ash)); a.box(2.6, -0.4, -4.5, 3, 1.7, 3.6, AK, AT, Object.assign({ ry: 48 }, ash)); a.box(-3.4, -0.4, -4.8, 2, 1.1, 2.4, AK, AT, Object.assign({ ry: 70 }, ash)); }, FL);

    /* ── THE BRIDGE: 9 x 4 squares of marble over the chasm, one round arch on two piers in the rims, a broken rail ── */
    { const y0 = 108, x0 = 49, x1 = 62, bx = (gx(x0) + gx(x1)) / 2, bz = gz(y0 + 2), w = (x1 - x0) * 3.5;
      feat({ k: 'bridge', id: 'deep:bridge', absY: true, x0: gx(x0), z0: bz, x1: gx(x1), z1: bz, w: 14, y: FL + 0.05, thick: 0.9, plain: true, rails: false, hide: true });
      look('bridge', bx, bz, 0, a => { a.box(0, -1.1, 0, w, 1.15, 14, MB, PALE, { keyTop: 'calm_paving', tintTop: 0xdfeae8, under: true }); a.P.push(Object.assign({ s: 'archw', p: [0, -12.2, 0], size: [w, 11.2, 11], hole: [28, 2.5], rise: 8.4, seg: 18, key: AK, tint: AT }, ash));
          for (const s of [-1, 1]) { for (let k = 0; k < 13; k++) { if ([4, 5, 9].includes((k + (s > 0 ? 3 : 0)) % 13)) continue; a.box(-w / 2 + (k + 0.5) * 3.5, 0.05, s * 6.6, 3.5, 0.3, 0.8, MB, TEAL); for (const q of [-1.2, 0, 1.2]) a.cyl(-w / 2 + (k + 0.5) * 3.5 + q, 0.35, s * 6.6, 0.2, 0.8, MB, PALE, { seg: 8 }); a.box(-w / 2 + (k + 0.5) * 3.5, 1.15, s * 6.6, 3.5, 0.25, 0.7, MB, PALE); }
              for (const e of [-1, 1]) { a.box(e * (w / 2 - 0.9), 0.05, s * 6.4, 1.9, 3.4, 1.9, MB, PALE); a.box(e * (w / 2 - 0.9), 3.45, s * 6.4, 2.3, 0.3, 2.3, MB, TEAL); } } }, FL);
      for (const s of [-1, 1]) for (const e of [-1, 1]) prop('crystal_cluster', r2(bx + e * (w / 2 - 0.9)), r2(bz + s * 6.4), { y: FL + 3.75, sunk: true, h: 2.2, gem: 'aquamarine', noBlock: true, light: { intensity: 1.6, dist: 22, y: 0 } }); }

    /* ── THE CHASM: smokers on its floor, warm rock round them ── */
    for (let y = 72, i = 0; y < 158; y += 11, i++) { const m = mid(y); if (Math.abs(y - 110) < 4) continue;
        prop('sea_vent', cx(m), cz(y), { h: 4.4 + (i % 3) * 1.4, face: i * 70, light: { intensity: 2.6, dist: 26, y: 3 } }); prop('sea_vent', r2(cx(m) + (i % 2 ? 2.6 : -2.6)), r2(cz(y) + 2.4), { h: 2.4, face: i * 40, noLight: true }); X.out(m, y, 1); }

    /* ── THE LOOK-OUT at the road's end: a round pavement, a low wall on the Trench's side, a marble seat ── */
    look('lookout', gx(79), gz(128.5), 0, a => { a.cyl(0, -0.35, 0, 11.5, 0.5, 'calm_paving', 0xdfeae8, { seg: 28 }); a.cyl(0, 0, 0, 11.6, 1.1, MB, PALE, { ri: 10.9, arc: 130, a0: 25, seg: 24 }); a.box(0, 0.1, 6.4, 6, 0.55, 1.2, MB, TEAL); a.cyl(0, 0.1, 0, 1.5, 0.5, MB, TEAL, { seg: 14 }); }, FL);
    prop('crystal_cluster', gx(79), gz(128.5), { y: FL + 0.6, sunk: true, h: 3, gem: 'aquamarine', noBlock: true, light: { intensity: 1.8, dist: 24, y: 2 } });

    /* ── THE CORAL GARDENS: two big reef heads on every terrace, the ocean pack's corals in their own colours on its steps ── */
    const CORAL = ['ocean_coral', 'ocean_coral_2', 'ocean_coral_3', 'ocean_coral_4', 'ocean_coral_5', 'ocean_coral_6', 'ocean_coral_7'], TINT = [0xff4a18, 0xff2a86, 0xffb000, 0x7a34ff, 0x00d8b0, 0xff3420, 0xe03cff];
    TER.forEach(([x0, y0, x1, y1, n], t) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, spots = [];
        const big = [['deep_reef_shelf', mx - 0.8, my - 0.9, 7.6 + (t % 3)], ['deep_reef_dome', mx + 1.4, my + 1.3, 3.9 + (t % 2) * 0.9]]; if ((x1 - x0) * (y1 - y0) > 80) big.push(['deep_reef_dome', mx - 3, my + 2, 3.3], ['deep_reef_shelf', mx + 3, my - 2.6, 5.6]);
        big.forEach(([k, x, y, hh], i) => { prop(k, gx(x), gz(y), { h: hh, face: (t * 73 + i * 131) % 360 }); spots.push([x, y]); const s = k === 'deep_reef_dome' ? 1 : 1; for (let b = -s; b < s; b++) for (let a = -s; a < s; a++) X.out(Math.round(x) + a, Math.round(y) + b, 3); });
        let k = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (c[y][x] !== 'C' || R() > 0.3 || spots.some(q => Math.hypot(q[0] - x - 0.5, q[1] - y - 0.5) < 1.7)) continue; const i = Math.floor(R() * 7); prop(CORAL[i], r2(cx(x) + (R() - 0.5) * 1.8), r2(cz(y) + (R() - 0.5) * 1.8), { h: r2(1.5 + R() * 1.9), face: Math.floor(R() * 360), tint: TINT[(i + t) % 7] }); if (++k > 12) break; }
        feat({ k: 'scatter', key: 'anemone', n: 9, x: gx(mx), z: gz(my), r: r2(Math.min(x1 - x0, y1 - y0) * 1.75), seed: 700 + t, sea: true }); });
    [[69, 13], [80, 12], [86, 30], [70, 33], [87, 45], [74, 47], [71, 25], [92, 28]].forEach(q => prop('fish_school', cx(q[0]), cz(q[1]), { y: 3 }));
    const swim = (key, x, y, up) => prop(key, cx(x), cz(y), { y: up });
    [['ocean_clownfish', 68, 8, 5], ['ocean_dory', 78, 18, 8], ['ocean_fish_2', 90, 20, 5], ['ocean_clownfish', 68, 41, 8], ['ocean_fish_3', 80, 38, 5], ['ocean_dory', 92, 52, 8], ['ocean_fish', 66, 53, 5], ['ocean_turtle', 75, 29, 4], ['ocean_turtle', 86, 26, 7], ['ocean_manta', 80, 44, 12], ['ocean_stingray', 86, 46, 1], ['ocean_octopus', 72, 30, 0.6],
     ['ocean_dolphin', 34, 74, 9], ['ocean_tuna', 24, 84, 6], ['ocean_shark', 48, 82, 14], ['ocean_manta', 30, 98, 15], ['ocean_hammerhead', 68, 118, 12], ['ocean_humpback', 46, 100, 21], ['ocean_eel', 40, 69, 1], ['ocean_turtle', 18, 70, 5], ['ocean_squid', 57, 124, -3 + 6], ['ocean_brown_fish', 38, 66, 2.5]].forEach(q => swim(...q));
    [[30, 112], [36, 84], [66, 104], [82, 116], [22, 97], [46, 74], [78, 134]].forEach((q, i) => prop('fish_school', cx(q[0]), cz(q[1]), { y: 3 + (i % 3) * 3 }));

    /* ── the open sand: low rocks, weed and kelp in drifts (never on the road) ── */
    const drift = (key, n, x, y, r, seed) => feat({ k: 'scatter', key, n, x: cx(x), z: cz(y), r: r2(r * 3.5), seed, sea: true });
    [[16, 88], [22, 100], [44, 88], [50, 72], [72, 98], [70, 84], [66, 122], [44, 118], [14, 106], [74, 142], [62, 150], [70, 154], [48, 62], [8, 63], [62, 64], [78, 64], [88, 66], [6, 10], [5, 50], [54, 5], [56, 56]].forEach(([x, y], i) => {
        drift(['ocean_seaweed', 'ocean_seaweed_2', 'ocean_seaweed_3'][i % 3], 9, x, y, 4.5, 900 + i); drift('ocean_seaweed_2', 6, x + 2, y + 1, 3, 930 + i); drift(['ocean_rock_5', 'ocean_rock_7', 'ocean_rock_9', 'ocean_rock_2'][i % 4], 4, x, y, 5, 960 + i); if (i % 2) drift(any(CORAL), 2, x, y, 4, 990 + i); });
    [[46, 92], [68, 100], [16, 104], [70, 128], [48, 120], [62, 142], [73, 150]].forEach(([x, y], i) => { for (let k = 0; k < 5; k++) { const X2 = x + Math.round((R() - 0.5) * 5), Y2 = y + Math.round((R() - 0.5) * 5); if ((c[Y2] || [])[X2] === 's') prop('kelp', r2(cx(X2) + R() - 0.5), r2(cz(Y2) + R() - 0.5), { tint: [6, 2.7, 2.2], h: 6, vy: r2(1.6 + R()), face: Math.floor(R() * 360) }); } });

    /* ── THE TRENCH: rough cliff on the lip and the far wall, the great chimney, the whale's bones ── */
    /* the first floor's rock spires: one stack of real rock a spire; the two drops wear the cliff */
    const seen = new Set(), small = new Set(), SP = []; for (let y = 132; y < H; y++) for (let x = 72; x < 90; x++) { if (c[y][x] !== 'x' || seen.has(KEY(x, y))) continue; const l = [], q = [[x, y]]; seen.add(KEY(x, y)); while (q.length) { const [a, b] = q.pop(); l.push([a, b]); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = KEY(a + i, b + j); if (!seen.has(k) && (c[b + j] || [])[a + i] === 'x') { seen.add(k); q.push([a + i, b + j]); } } }
        const wx = Math.max(...l.map(q => q[0])) - Math.min(...l.map(q => q[0])), wy = Math.max(...l.map(q => q[1])) - Math.min(...l.map(q => q[1])); if (wx < 3 && wy < 3) { l.forEach(q2 => small.add(KEY(q2[0], q2[1]))); SP.push(l); } }
    SP.forEach((l, i) => { const xs = l.map(q => q[0]), ys = l.map(q => q[1]), w = (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) + 2) / 2, top = Math.max(...l.map(q => h[q[1]][q[0]])) * LV, low = 1.5 * LV, hh = r2(w * 3.5 + 3.2);
        prop('cove_cliff_stack', r2(gx(xs.reduce((t, v) => t + v, 0) / l.length + 0.5)), r2(gz(ys.reduce((t, v) => t + v, 0) / l.length + 0.5)), { y: r2(low - 1), h: hh, vy: r2(Math.max(1, (top - low + 2.4) / hh)), face: i * 77 % 360, tint: [0.85, 0.98, 1.06], sunk: true, noBlock: true, noSeat: true }); });
    X.note('trench spires', SP.length);
    const ledge = (x, y) => c[y][x] === 'x' && x < 90 && y >= 132 && !small.has(KEY(x, y));
    X.note('trench cliffs', cliffs(X, (x, y) => c[y][x] === 'x' && x >= 90 && y >= 132, { shift: 4.2, step: 7, tint: [1.0, 1.12, 1.2] }) + cliffs(X, ledge, { h: 7.5, step: 4.6, shift: 1.6, tint: [0.95, 1.08, 1.15] }));
    prop('deep_chimney', gx(90), gz(149), { y: -0.4, h: 24, vy: 1.27, face: 200, sunk: true, noSeat: true });
    [[87, 146], [92.6, 151.4], [87.2, 152], [93, 146]].forEach((q, i) => prop('sea_vent', gx(q[0]), gz(q[1]), { h: 3.4 + i % 2 * 1.6, face: i * 80, light: { intensity: 3.4, dist: 34, y: 4 } }));
    prop('deep_whale_bones', gx(82.7), gz(166), { h: 10, face: 180, noSeat: true, noBlock: true });
    /* DECKS + SEA (2026-12-28): the bare sand west and east of the Long Road: a giant conch, a carousel horse's worth of coral round it, lamps in the coral, big slow jellyfish */
    const glow = (x, y, up, color, intensity, dist) => prop('light_glow', cx(x), cz(y), { y: FL + up, noBlock: true, noSeat: true, light: { color, intensity, dist, y: 0 } });
    prop('giant_conch', gx(21), gz(98), { y: FL - 0.4, h: 7, face: 60, sunk: true, noSeat: true }); X.out(20, 97, 3); X.out(21, 97, 3); X.out(20, 98, 3); X.out(21, 98, 3); glow(22, 99, 2.2, 0xff70b8, 2, 22);
    [[21, 98, 2.2, 11], [45, 84, 0.6, 8], [70, 102, 0.6, 8], [42, 78, 0.5, 7]].forEach(([x, y, r, m], g) => { for (let i = 0; i < m; i++) { const a = i / m * 6.283 + R() * 0.6, d = r + R() * 1.3, px = gx(x) + Math.cos(a) * d * 3.5, pz = gz(y) + Math.sin(a) * d * 3.5, sq = (c[Math.floor((pz - gz(0)) / 3.5)] || [])[Math.floor((px - gx(0)) / 3.5)]; if (sq !== 's') continue;
        prop(CORAL[(i * 3 + g) % 7], r2(px), r2(pz), { h: r2(1.2 + R() * (i % 3 ? 1.4 : 3.2)), face: Math.floor(R() * 360), tint: TINT[(i + g) % 7] }); } });
    glow(45, 84, 1.8, 0x8a5cff, 1.8, 20); glow(70, 102, 1.8, 0x30ffd0, 1.8, 20); glow(42, 78, 1.8, 0xff8a3a, 1.6, 18);
    [[24, 92, 8, 7], [44, 88, 11, 8], [40, 68, 9, 6], [70, 96, 10, 8]].forEach((q, i) => prop('ocean_bioluminescent_jelly', cx(q[0]), cz(q[1]), { y: q[2] - 3, h: q[3], hover: 0, swim: { r: 5, v: 0.3, bob: 1.4, dir: i % 2 ? 1 : -1 } }));
}

/* ══ THE SEA FLOOR (36 x 36 squares): the Station up on six legs, tall kelp with lanes three wide, the Spire as rock, the reef in colour ══ */
function floorSquares(X) {
    const { c, h, out } = X, set = (x0, y0, x1, y1, ch, lv) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { c[y][x] = ch; h[y][x] = lv; } };
    set(0, 0, 12, 12, 'k', 8); set(4, 0, 7, 12, 's', 8); set(0, 5, 12, 8, 's', 8); set(1, 14, 8, 20, 's', 8);
    set(17, 15, 21, 20, 'y', 11); set(18, 15, 20, 20, 'y', 14); set(18, 16, 20, 18, 'x', 17); set(16, 16, 17, 19, 'y', 11);
    for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) if ('yrx'.includes(c[y][x])) out(x, y, 3);
    [[2, 14], [6, 14], [2, 18], [6, 18], [4, 14], [4, 18]].forEach(q => out(q[0], q[1], 1));
}
function floorDress(X) {
    const { c, gx, gz, cx, cz, prop, feat, look } = X, R = rndOf(41), D = 21, ST = 'urban:MetalWallRibbed1a', S2 = 'calm_rivets', TR = 'urban:MetalTruss1a';
    /* THE STATION: a deck of 5 x 5 squares seven metres up on six legs (you swim under it), three pressure modules, a dome, a mast */
    const x0 = gx(2), x1 = gx(7), z0 = gz(14), z1 = gz(19), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    feat({ k: 'bridge', id: 'deep:station', absY: true, x0, z0: mz, x1, z1: mz, w: 17.5, y: D, thick: 0.6, plain: true, rails: false, hide: true });
    look('station', mx, mz, 0, a => { a.box(0, 6.3, 0, 17.5, 0.7, 17.5, S2, 0xc8d0d4, { gain: 1.6, glow: 0.12, under: true }); a.box(0, 6.0, 0, 17.7, 0.45, 17.7, null, 0xd8b23a);
        for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) { const X2 = sx * 7, Z2 = sz * 7; a.cyl(X2, -0.5, Z2, 0.55, 6.6, S2, 0xb8c4c8, { seg: 10, gain: 1.5 }); a.cyl(X2, -0.4, Z2, 1.5, 0.8, S2, 0x9aa8ae, { seg: 12, r2: 1.1, gain: 1.4 }); a.box(X2, 2.6, Z2, 1.5, 0.3, 1.5, null, 0xd8b23a); }
        for (const s of [-1, 1]) { a.box(0, 3.4, s * 7, 14, 0.3, 0.3, S2, 0xb8c4c8, { gain: 1.4 }); a.box(s * 7, 3.4, 0, 0.3, 0.3, 14, S2, 0xb8c4c8, { gain: 1.4 }); }
        for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { if (s > 0 && (k === 2 || k === 3)) continue; a.box(-7 + k * 2.8, 7, s * 8.5, 0.12, 1.1, 0.12, null, 0xd8dee0); a.box(-7 + k * 2.8, 8.05, s * 8.5, 2.8, 0.1, 0.1, null, 0xd8b23a); a.box(s * 8.5, 7, -7 + k * 2.8, 0.12, 1.1, 0.12, null, 0xd8dee0); a.box(s * 8.5, 8.05, -7 + k * 2.8, 0.1, 0.1, 2.8, null, 0xd8b23a); }
        a.cyl(5.2, 7, 4.6, 2.2, 0.9, S2, 0xe4eaec, { seg: 18, gain: 1.6 }); a.dome(5.2, 7.9, 4.6, 2.05, 1.9, null, 0x9fe8ff, { seg: 18, glow: 0.55 });
        a.cyl(7.4, 7, -7.4, 0.14, 8, null, 0xc8d0d4, { seg: 8 }); a.dome(7.4, 15, -7.4, 0.35, 0.4, null, 0xff4a38, { glow: 1 });
        a.box(0, 6.4, 9.6, 5.2, 0.35, 2.4, S2, 0xc8d0d4, { gain: 1.5 }); }, FL);
    prop('deep_station_pod', r2(mx - 2.2), r2(mz - 4.2), { y: D, h: 6.2, face: 180, sunk: true, noSeat: true, light: { color: 0xffc878, intensity: 1.6, dist: 18, y: 3 } });
    prop('deep_station_pod', r2(mx - 4.4), r2(mz + 3.0), { y: D, h: 5.4, face: 90, sunk: true, noSeat: true });
    prop('gate_valve', r2(mx + 1.2), r2(mz + 6.8), { y: D, sunk: true, noSeat: true }); prop('scba_rack', r2(mx + 7), r2(mz - 1), { y: D, sunk: true, noSeat: true, face: 270 }); prop('paper_sheet', r2(mx + 2.4), r2(mz + 1), { y: D + 0.02, sunk: true, noSeat: true, face: 140 });   // the station's log, dissolving
    /* THE KELP: stalks of 12 to 20 m on the four beds, the lanes between them clear */
    for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (c[y][x] === 'k' && (x * 5 + y * 3) % 4 < 2) prop('kelp', r2(cx(x) + (R() - 0.5) * 2), r2(cz(y) + (R() - 0.5) * 2), { tint: [6, 2.7, 2.2], h: 6.4, vy: r2(1.9 + R() * 1.25), face: Math.floor(R() * 360) });
    [[2, 2], [9, 2], [2, 10], [9, 10]].forEach((q, i) => { feat({ k: 'scatter', key: 'ocean_seaweed', n: 7, x: gx(q[0]), z: gz(q[1]), r: 7, seed: 48 + i, sea: true }); feat({ k: 'scatter', key: 'ocean_seaweed_2', n: 6, x: gx(q[0]), z: gz(q[1]), r: 7, seed: 58 + i, sea: true }); });
    /* THE SPIRE: Meshy's cliff rock wrapped round its squares, one tall ring, one set back on top of it */
    X.note('spire', cliffs(X, (x, y) => 'yx'.includes(c[y][x]), { in: 5.2, h: 8.4, step: 5.2, shift: 0.7, tint: [1.0, 1.14, 1.2] }));
    /* THE REEF WALL: big heads along the ridge, the ocean pack's corals between them */
    const CORAL = ['ocean_coral', 'ocean_coral_2', 'ocean_coral_3', 'ocean_coral_4', 'ocean_coral_5', 'ocean_coral_6', 'ocean_coral_7'], TINT = [0xff4a18, 0xff2a86, 0xffb000, 0x7a34ff, 0x00d8b0, 0xff3420, 0xe03cff];
    let n = 0; const big = []; for (let y = 0; y < 36; y++) for (let x = 0; x < 36; x++) { if (c[y][x] !== 'r') continue; n++;
        if (big.every(q => Math.hypot(q[0] - x, q[1] - y) > 3.1)) { big.push([x, y]); const s = big.length % 2; prop(s ? 'deep_reef_dome' : 'deep_reef_shelf', gx(x + 0.6), gz(y + 0.6), { h: s ? 3.8 : 6.4, face: (n * 47) % 360 }); }
        else if (n % 2) { const i = (n * 5) % 7; prop(CORAL[i], r2(cx(x) + R() - 0.5), r2(cz(y) + R() - 0.5), { h: r2(1.6 + R() * 1.6), face: (n * 83) % 360, tint: TINT[i] }); } }
    X.note('reef heads', big.length);
    /* DECKS + SEA (2026-12-28): THE DIVER'S HELMET, the size of a house, lit from inside, half sunk where you see it from the way in; a carousel that went down whole; coral, anemones and jellyfish in drifts round
       both, lamps in the coral. Off every door, link, post and the Spire. */
    const glow = (x, z, y, color, intensity, dist) => prop('light_glow', x, z, { y, noBlock: true, noSeat: true, light: { color, intensity, dist, y: 0 } });
    prop('diver_helmet', 28, 21, { y: FL - 1.1, face: 300, sunk: true, noSeat: true }); glow(26, 19.6, FL + 3, 0xffa850, 2.2, 26); glow(34, 27, FL + 2, 0x30ffd0, 1.6, 22); X.out(26, 23, 3); X.out(25, 23, 3); X.out(26, 24, 3); X.out(25, 24, 3);
    prop('carousel', -21, 26.25, { y: FL - 0.5, h: 6.2, face: 20, pose: [0.12, 0, 0.1], sunk: true, noSeat: true, light: { color: 0xff6ab4, intensity: 2, dist: 26, y: 4 } }); X.out(12, 25, 3); X.out(11, 25, 3);
    [[28, 21, 7, 16], [-21, 26, 5.5, 12], [17, -14, 3, 7], [44, 12, 3.4, 7], [-28, 14, 3, 6]].forEach(([x, z, r, m], g) => { for (let i = 0; i < m; i++) { const a = i / m * 6.283 + R() * 0.5, d = r + R() * 2.6, k = (i * 3 + g) % 7; if (i % 5 === 4) { prop('anemone', r2(x + Math.cos(a) * d), r2(z + Math.sin(a) * d), { h: r2(0.9 + R() * 0.8) }); continue; }
        prop(CORAL[k], r2(x + Math.cos(a) * d), r2(z + Math.sin(a) * d), { h: r2(1.0 + R() * (i % 4 === 0 ? 3.2 : 1.5)), face: Math.floor(R() * 360), tint: TINT[(k + g) % 7] }); } });
    glow(17, -14, FL + 1.6, 0xff4a90, 1.5, 18); glow(44, 12, FL + 1.6, 0x8a5cff, 1.6, 18); glow(-28, 14, FL + 1.6, 0x40d8ff, 1.4, 18);
    [[18, 12, 9, 6], [36, 30, 12, 8], [-14, 18, 8, 5], [-28, 34, 13, 7], [4, -26, 10, 6], [46, -18, 13, 7]].forEach((q, i) => prop(i % 3 === 2 ? 'ocean_moon_jelly_pulsing' : 'ocean_bioluminescent_jelly', q[0], q[1], { y: q[2] - 3, h: q[3], hover: 0, swim: { r: 4, v: 0.3, bob: 1.2, dir: i % 2 ? 1 : -1 } }));
}
module.exports = { deep: { squares: deepSquares, dress: deepDress }, floor: { squares: floorSquares, dress: floorDress } };
