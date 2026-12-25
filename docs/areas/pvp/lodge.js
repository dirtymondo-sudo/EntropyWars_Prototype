/* docs/areas/pvp/lodge.js (2026-12-25): THE LODGE'S PVP MAP, THE CHAMBER. The story's chamber under the Members club (site_prebuilt_lodge_chamber) is 7 x 7
   squares, too small for a board, so this one is drawn whole (`room`): the same dark marble, damask, wood and gold, the same round table with the earth and
   the eye pyramid, the red chairs, busts and owl, in a hall shaped as THE EYE. The eye's two corners are the board's two starting corners, its iris is the
   round dais in the middle. Mirrored both ways, so the board is the same for both teams.
   Build: node bake-pvp-map.js docs/areas/pvp/lodge.js. Notes: docs/notes/maps-terrain-battle.md "THE LODGE'S PVP MAP". */
'use strict';
const C = 3.5, LV = 1.75, S = 11, R2 = Math.SQRT1_2, TAU = Math.PI * 2, r2 = v => Math.round(v * 100) / 100;
/* '#' outside the hall, digits: 0 the Tomb, 1 the floor, 2 the dais and the boxes; T round table (2 x 2), s hooded statue, p pillar */
const MAP = ['##112221111', '#001p111111', '1001111TT11', '111s222TT11', '2p122222112', '21122222112'];
for (let i = 4; i >= 0; i--) MAP.push(MAP[i].split('').reverse().join(''));
MAP.forEach((r, y) => { if (r.length !== S) throw new Error('row ' + y + ' ' + r); });
const X = u => r2((u - 5.5) * C), Z = v => r2((v - 5.5) * C), D1 = LV, D2 = 2 * LV;
const U = n => 'urban:' + n, MARBLE = U('TileMarble1a'), WOOD = U('WoodGeneric1a'), CARPET = 'carpet', DAMASK = 'damask', GOLD = 'gold', BRICK = U('BrickMasonry1a');
const FLOOR = 0x8c8694, RED = 0xd02428, GT = { key: GOLD, gain: 1.6, glow: 0.18 };
const P = [], F = [], props = [];
const cyl = (x, y, z, r, h, key, tint, o) => P.push(Object.assign({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h, seg: 40, key, tint, uv: 1.75 }, o || {}));
const gold = (x, y, z, r, h, o) => cyl(x, y, z, r, h, GOLD, undefined, Object.assign({ gain: 1.6, glow: 0.18 }, o || {}));
const FC = (x, z) => Math.round(180 - Math.atan2(x, z) * 180 / Math.PI);   // a prop's heading: 0 north, 90 east
const dec = (key, x, z, y, face, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z), y: r2(y), face: Math.round(face || 0), sunk: true, noBlock: true }, o || {}));

/* ── THE EYE'S PLAN: s = along the eye (to team 2's corner), t = across it, in squares from the middle ── */
const W3 = (s, t) => [r2((s + t) * R2 * C), r2((-s + t) * R2 * C)];
const LONG = 13.2, WIDE = 8.1, hw = s => { const q = Math.min(1, Math.abs(s) / LONG); return WIDE * Math.pow(1 - q * q, 1.15); };
const dense = []; for (let i = 0; i <= 2000; i++) { const s = LONG * Math.cos(Math.PI * i / 2000); dense.push([s, hw(s)]); }
let run = 0; const cum = dense.map((q, i) => i ? (run += Math.hypot(q[0] - dense[i - 1][0], q[1] - dense[i - 1][1])) : 0), NH = 48, half = [];
for (let i = 0, j = 0; i <= NH; i++) { const w = run * i / NH; while (j < 2000 && cum[j] < w) j++; half.push(dense[j]); }
const OUT = half.concat(half.slice(1, -1).reverse().map(q => [q[0], -q[1]])), NO = OUT.length, PTS = OUT.map(q => W3(q[0], q[1]));
const nrm = i => { const a = PTS[(i - 1 + NO) % NO], b = PTS[(i + 1) % NO], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); return [tz / l, -tx / l]; };
const N4 = PTS.map((p, i) => [p[0], p[1], r2(nrm(i)[0] * 100) / 100, r2(nrm(i)[1] * 100) / 100]);
/* the round shapes in it: middle x, z, half sizes a, b (squares), roundness n, level */
const SH = [{ x: 0, z: 0, a: 2.92, b: 2.92, n: 2, L: 2 }];
[-1, 1].forEach(k => { SH.push({ x: 3.5 * k, z: 3.5 * k, a: 1.01, b: 1.01, n: 2.3, L: 0 }, { x: 7.2 * k, z: 0, a: 2.75, b: 1.86, n: 5.6, L: 2, box: 1 }, { x: 0, z: 7.2 * k, a: 1.86, b: 2.75, n: 5.6, L: 2, box: 1 }); });
const inHall = (x, z, g) => { const s = (x - z) * R2, t = (x + z) * R2; return Math.abs(s) < LONG && Math.abs(t) < hw(s) + (g || 0); };
const inSh = (q, x, z) => Math.pow(Math.abs(x - q.x) / q.a, q.n) + Math.pow(Math.abs(z - q.z) / q.b, q.n) < 1;
const rim = (q, a, k) => { const c = Math.cos(a), s = Math.sin(a), r = (k || 1) / Math.pow(Math.pow(Math.abs(c) / q.a, q.n) + Math.pow(Math.abs(s) / q.b, q.n), 1 / q.n); return [q.x + c * r, q.z + s * r]; };
const levelOf = (x, z) => { const q = SH.find(h => inSh(h, x, z)); return q ? q.L : 1; };

/* ── THE GROUND under it, square by square ── */
const levelAt = (u, v) => { const c = (MAP[v] || '')[u]; if (c && /[0-9]/.test(c)) return +c; if (c && c !== '#') return 1; const x = u - 5, z = v - 5; return inHall(x, z, -0.3) ? levelOf(x, z) : null; };
/* the ground stays behind what is drawn over it: 0.6 m back from every drawn edge (a raised shape's foot, the Tomb's rim) */
const plate = (u0, v0, u1, v1, l, g) => F.push({ k: 'plateau', x: X((u0 + u1) / 2 + (g[1] - g[0]) / 2 / C), z: Z((v0 + v1) / 2 + (g[3] - g[2]) / 2 / C), w: r2((u1 - u0) * C + g[0] + g[1]), d: r2((v1 - v0) * C + g[2] + g[3]), h: l ? l * LV : 0.01, edge: 0.05 }), IN = -0.175, ON = 0.15;
[-1, 1].forEach(k => plate(k < 0 ? 1 : 8, k < 0 ? 1 : 8, k < 0 ? 3 : 10, k < 0 ? 3 : 10, 0, [0.8, 0.8, 0.8, 0.8]));
for (let v = -5; v < 16; v++) for (let u = -5; u < 16;) { const l = levelAt(u, v), low = (a, b) => levelAt(a, b) === 0, rimSq = (a, b) => low(a + 1, b) || low(a - 1, b) || low(a, b + 1) || low(a, b - 1);
    if (l === null || l === 0) { u++; continue; }
    if (rimSq(u, v)) { plate(u, v, u + 1, v + 1, 1, [low(u - 1, v) ? IN : ON, low(u + 1, v) ? IN : ON, low(u, v - 1) ? IN : ON, low(u, v + 1) ? IN : ON]); u++; continue; }
    let e = u + 1; while (e < 16 && levelAt(e, v) !== null && levelAt(e, v) !== 0 && !rimSq(e, v)) e++;
    plate(u, v, e, v + 1, 1, [ON, ON, ON, ON]); u = e; }
plate(3, 4, 8, 7, 2, [IN, IN, IN, IN]); plate(4, 3, 7, 8, 2, [IN, IN, IN, IN]);
/* a box's two front corners step back with its round front */
[0, 1, 2, 3].forEach(n => { const o = 2.6, k = -1.05, b = [[-o, 4, 1, 7], [10, 4, 11 + o, 7], [4, -o, 7, 1], [4, 10, 7, 11 + o]][n], fr = [1, 0, 3, 2][n], g = [IN, IN, IN, IN]; plate(...b, 2, g.map((v, i) => i === fr ? k : v)); plate(...b, 2, g.map((v, i) => (i >> 1) !== (fr >> 1) ? k : v)); });
const ghost = (u0, v0, u1, v1, L, h) => { const w = (u1 - u0) * C - 0.2, d = (v1 - v0) * C - 0.2, n = Math.max(1, Math.round(d / 1.1)), t = r2(d / n), cx = X((u0 + u1) / 2), cz = Z((v0 + v1) / 2);
    for (let i = 0; i < n; i++) { const z = r2(cz - d / 2 + t * (i + 0.5)); F.push({ k: 'wall', x0: r2(cx - w / 2 + t / 2), z0: z, x1: r2(cx + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: r2(L + h), y0: L }); } };

/* ── THE FLOOR, drawn: rays out from the middle, cut where a round shape stands ── */
const poly = (pts, y, key, tint, o) => P.push(Object.assign({ s: 'poly', p: [0, r2(y), 0], pts: pts.map(q => [r2(q[0]), r2(q[1])]), h: 0.02, sides: false, key, tint, uv: 3.5, gain: 1.5, glow: 0.08 }, o || {}));
const NA = 240, runs = a => { const c = Math.cos(a), s = Math.sin(a), o = []; let on = null; for (let r = 0.02; r < 14; r += 0.02) { const x = c * r, z = s * r, k = inHall(x, z) && levelOf(x, z) === 1; if (k && on === null) on = r; if (!k && on !== null) { o.push([on, r]); on = null; } if (!inHall(x, z)) break; } return o; };
{ const A = []; for (let i = 0; i <= NA; i++) { const a = TAU * i / NA; if (i) { let lo = TAU * (i - 1) / NA, hi = a; const n = runs(lo).length; if (runs(hi).length !== n) { for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (runs(m).length === n) lo = m; else hi = m; } A.push(lo, hi); } } A.push(a); }   // (a ray that just touches a round shape: the floor is cut exactly there)
    const L = A.map(runs), q = (i, r) => [Math.cos(A[i]) * r * C, Math.sin(A[i]) * r * C];
    for (let i = 0; i + 1 < A.length; i++) { const a = L[i], b = L[i + 1]; if (a.length === b.length) a.forEach((e, k) => poly([q(i, e[0] - 0.02), q(i, e[1] + 0.02), q(i + 1, b[k][1] + 0.02), q(i + 1, b[k][0] - 0.02)], D1, MARBLE, FLOOR)); } }
/* a raised or sunk shape: its top, its face, its gold edge */
const ringOf = (q, n, cut) => { const o = []; for (let i = 0; i < n; i++) o.push(rim(q, TAU * i / n)); return cut ? o.filter(p => inHall(p[0], p[1], 0.02)) : o; };
SH.forEach(q => {
    const N = 72, R = []; for (let i = 0; i < N; i++) { const p = rim(q, TAU * i / N); R.push(p); }
    const hi = Math.max(q.L, 1) * LV, lo = Math.min(q.L, 1) * LV, m = p => [r2(p[0] * C), r2(p[1] * C)];
    if (q.box) {   // a members' box: from its round front back to the wall
        const sx = Math.sign(q.x), sz = Math.sign(q.z), fr = []; for (let i = 0; i <= 200; i++) { const a = Math.PI * i / 200, d = sx ? [-Math.sin(a) * sx, -Math.cos(a) * sx] : [Math.cos(a) * sz, -Math.sin(a) * sz], an = Math.atan2(d[1], d[0]), p = rim(q, an); if (inHall(p[0], p[1])) fr.push(p); }
        const back = p => { let r = 0; while (r < 6 && inHall(p[0] + sx * r, p[1] + sz * r)) r += 0.02; return [p[0] + sx * r, p[1] + sz * r]; };
        for (let i = 0; i + 1 < fr.length; i++) { const a = fr[i], b = fr[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) continue; if (Math.abs(sx ? a[1] - b[1] : a[0] - b[0]) > 1e-3) poly([m(a), m(back(a)), m(back(b)), m(b)], D2, CARPET, RED, { gain: 3, glow: 0.12 }); }
        const f = fr.filter((_, i) => i % 5 === 0 || i === fr.length - 1).map(m), SW = (prof, o) => P.push(Object.assign({ s: 'sweep', path: f, prof, ds: true, uv: 1.75 }, o));
        SW([[0, lo], [0, hi - 0.16]], { key: WOOD, tint: 0x6a4030, gain: 1.4 }); SW([[-0.1, hi - 0.2], [-0.1, hi + 0.03], [0.1, hi + 0.03], [0.1, hi - 0.2]], GT); SW([[-0.05, lo + 0.05], [-0.05, lo + 0.17], [0.05, lo + 0.17], [0.05, lo + 0.05]], GT);
        return; }
    const M = R.map(m), sw = (prof, o) => P.push(Object.assign({ s: 'sweep', path: M, closed: true, prof, ds: true, uv: 1.75 }, o));
    if (q.L === 0) { for (let i = 0; i < N; i++) poly([[q.x * C, q.z * C], M[i], M[(i + 1) % N]], 0.02, BRICK, 0x6a6260, { uv: 1.75 });   // THE TOMB: the club's older cellar, brick, 322 on its floor
        sw([[0, 0], [0, hi - 0.14]], { key: BRICK, tint: 0x8a7468, gain: 1.3 }); }
    else sw([[0, lo], [0, hi - 0.16]], { key: MARBLE, tint: 0x787284, gain: 1.5 });
    sw([[-0.1, hi - 0.18], [-0.1, hi + 0.03], [0.12, hi + 0.03], [0.12, hi - 0.18]], GT);
});
/* ── THE IRIS: the dais' top. The lodge's black and white pavement round a black disc, gold rays, the pyramid and its eye in gold ── */
{ const q = SH[0], band = (fa, fb, y, key, tint, o) => { for (let i = 0; i < 96; i++) { const a = TAU * i / 96, b = TAU * (i + 1) / 96, e = (f, t) => { const r = f(t); return [Math.cos(t) * r * C, Math.sin(t) * r * C]; }; poly([e(fa, a), e(fb, a), e(fb, b), e(fa, b)], y, key, tint, o); } };
    const edge = a => Math.hypot(...rim(q, a)), K = v => () => v;
    band(K(1.62), edge, D2, 'checkerboard', 0xd8d0c4, { uv: 3.5, gain: 1.1 });
    band(K(0.01), K(1.62), D2, MARBLE, 0x2c2a34, {});
    [[1.58, 1.66], [2.3, 2.34]].forEach(b => band(K(b[0]), K(b[1]), D2 + 0.012, GOLD, undefined, { gain: 1.6, glow: 0.2 }));
    const line = (a, b, w, y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; poly([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y, GOLD, undefined, { gain: 1.6, glow: 0.2 }); };
    const I = (s, t) => W3(s / C, t / C);   // metres along / across the eye; the pyramid's point is to -t, the far wall
    const tri = [I(0, -3.9), I(3.3, 1.95), I(-3.3, 1.95)]; for (let i = 0; i < 3; i++) line(tri[i], tri[(i + 1) % 3], 0.16, D2 + 0.012);
    for (let i = 0; i < 24; i++) { const a = TAU * (i + 0.5) / 24, r0 = 4.1, r1 = i % 2 ? 5.4 : 4.8; line([Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * r1, Math.sin(a) * r1], 0.08, D2 + 0.012); }
    const lid = k => { let o = null; for (let i = 0; i <= 16; i++) { const s = -1.7 + 3.4 * i / 16, p = I(s, k * 0.85 * (1 - (s / 1.7) * (s / 1.7))); if (o) line(o, p, 0.13, D2 + 0.012); o = p; } }; lid(1); lid(-1);
    P.push({ s: 'cyl', p: [0, D2 + 0.012, 0], r: 0.62, ri: 0.46, h: 0.02, seg: 32, key: GOLD, gain: 1.6, glow: 0.2 }, { s: 'cyl', p: [0, D2 + 0.012, 0], r: 0.24, h: 0.02, seg: 24, key: GOLD, gain: 1.6, glow: 0.2 });
    /* rays over the floor, from the dais to the wall, and the lid's line inside the wall */
    for (let i = 0; i < 48; i++) { const a = TAU * (i + 0.5) / 48; runs(a).forEach(e => { if (e[1] - e[0] > 0.4) line([Math.cos(a) * (e[0] + 0.1) * C, Math.sin(a) * (e[0] + 0.1) * C], [Math.cos(a) * (e[1] - 0.12) * C, Math.sin(a) * (e[1] - 0.12) * C], 0.07, D1 + 0.012); }); }
    for (let i = 0; i < NO; i++) { const g = k => { const p = N4[(i + k) % NO]; return [p[0] - p[2] * 1.5, p[1] - p[3] * 1.5]; }, a = g(0), b = g(1); if ([a, b].every(p => Math.hypot(p[0], p[1]) < 41 * 1 && levelOf(p[0] / C, p[1] / C) === 1) && Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.1) line(a, b, 0.16, D1 + 0.014); }
    [-1, 1].forEach(k => { const c = [W3(k * 7.9, -0.55), W3(k * 10.2, -0.55), W3(k * 10.2, 0.55), W3(k * 7.9, 0.55)]; poly(c, D1 + 0.016, CARPET, RED, { gain: 3, glow: 0.12 }); });
    [-1, 1].forEach(k => { const T = SH[k < 0 ? 1 : 4]; P.push({ s: 'quad', flat: true, p: [T.x * C, 0.05, T.z * C], ry: k < 0 ? -45 : 135, size: [4.2, 1.7], key: 'txt:322|#d8b050||2.47|0|cinzel', kind: 'over', uv: 'fit', glow: 0.5 }); });
}
/* ── THE COVER ── */
MAP.forEach((row, v) => [...row].forEach((c, u) => { const x = X(u + 0.5), z = Z(v + 0.5); if (c === '#') return ghost(u, v, u + 1, v + 1, D1, 6);
    if (c === 'p') { ghost(u, v, u + 1, v + 1, D1, 4);   // the lodge's pillars, each with its orb
        cyl(x, D1, z, 1.45, 0.3, 'marble', 0x57515f, { gain: 1.5 }); gold(x, D1 + 0.3, z, 1.3, 0.1); cyl(x, D1 + 0.4, z, 1.0, 2.5, 'marble', 0x77717f, { r2: 0.86, gain: 1.5 }); gold(x, D1 + 2.9, z, 0.92, 0.16); gold(x, D1 + 3.06, z, 0.9, 0.28, { r2: 1.25 }); cyl(x, D1 + 3.34, z, 1.3, 0.16, 'marble', 0x57515f, { gain: 1.5 }); dec('earth', x, z, D1 + 3.5, 0, { h: 1.3 }); }
    if (c === 's') { ghost(u, v, u + 1, v + 1, D1, 4); const x = X(u + 0.5 + Math.sign(u - 5) * 0.38), z = Z(v + 0.5 + Math.sign(v - 5) * 0.38); cyl(x, D1, z, 1.4, 0.25, 'marble', 0x57515f, { gain: 1.5 }); gold(x, D1 + 0.25, z, 1.25, 0.08); cyl(x, D1 + 0.33, z, 1.1, 0.7, 'marble', 0x67616f, { gain: 1.5 }); dec('hooded_statue', x, z, D1 + 1.03, FC(-x, -z), { h: 3 }); for (let i = 0; i < 6; i++) { const a = TAU * (i + 0.5) / 6; dec(['cnd_clump_5', 'cnd_candle_fat', 'cnd_candle_tall'][i % 3], x + Math.cos(a) * 1.24, z + Math.sin(a) * 1.24, D1 + 0.33, i * 50, {}); } }
}));
[[8, 3], [3, 8]].forEach(([u, v], n) => { const x = X(u + (n ? -0.16 : 0.16)), z = Z(v + (n ? 0.16 : -0.16)), y = D1; ghost(u - 1, v - 1, u + 1, v + 1, D1, 3.6);   // THE ROUND TABLE, the story chamber's own, a size smaller
    gold(x, y, z, 1.2, 0.08); cyl(x, y + 0.08, z, 1.0, 0.66, 'marble', 0x57515f, { gain: 1.5 }); cyl(x, y + 0.74, z, 2.2, 0.1, WOOD, 0x6a4636, { gain: 1.4 }); gold(x, y + 0.74, z, 2.27, 0.12, { ri: 2.18 }); gold(x, y + 0.842, z, 1.7, 0.006, { ri: 1.64 }); gold(x, y + 0.84, z, 0.95, 0.16, { ri: 0.7 });
    dec('earth', x, z, y + 1.0, 0, { h: 2.1 }); dec('eye_pyramid', x, z, y + 3.04, 45, { h: 1.3 });
    for (let i = 0; i < 9; i++) { const a = TAU * i / 9 + (n ? Math.PI : 0) + 0.2; dec('teal_chair', x + Math.cos(a) * 2.72, z + Math.sin(a) * 2.72, y, FC(-Math.cos(a), -Math.sin(a)), { tint: [3.4, 0.18, 0.18], label: 'red chair', h: 1.15 }); if (i % 3 === 0) dec('banker_lamp', x + Math.cos(a) * 1.85, z + Math.sin(a) * 1.85, y + 0.85, FC(-Math.cos(a), -Math.sin(a)), {}); }
});
/* ── THE WALL, one line round the eye. One-sided: the side nearest the camera is not in the way ── */
const wall = (prof, o) => P.push(Object.assign({ s: 'sweep', path: N4, closed: true, prof, uv: 3.5 }, o)), H = 8.4;
wall([[0, D1], [0, D1 + 1.8]], { key: WOOD, tint: 0x8a5844, gain: 1.6, uv: 1.75 });
wall([[-0.1, D1], [-0.1, D1 + 0.28], [0, D1 + 0.28]], GT); wall([[-0.12, D1 + 1.7], [-0.12, D1 + 1.88], [0, D1 + 1.88]], GT);
wall([[0, D1 + 1.8], [0, D1 + H - 0.9]], { key: DAMASK, tint: 0xc84454, gain: 1.8 });
wall([[0, D1 + H - 0.95], [-0.15, D1 + H - 0.8], [-0.15, D1 + H - 0.55], [-0.4, D1 + H - 0.4], [-0.4, D1 + H]], GT);
wall([[0, D1 + 0.02], [0.5, D1 + 0.02], [0.6, D1 - 0.3], [0.6, -1.4], [0.1, -1.6], [-1.5, -3.6], [-6, -5]], { key: MARBLE, tint: 0x2a2830, gain: 1.2 });
/* pilasters, bookcases and pictures between them */
const at = (i, d) => { const p = N4[(i + NO) % NO]; return [p[0] - p[2] * d, p[1] - p[3] * d, FC(-p[2], -p[3])]; }, ST = 4;
for (let i = 2; i < NO; i += ST) { const p = N4[i], o = { ry: r2(-Math.atan2(-p[2], -p[3]) * 180 / Math.PI) }, near = at(i, 0.2), g = levelOf((p[0] - p[2]) / C, (p[1] - p[3]) / C) * LV;
    P.push(Object.assign({ s: 'box', p: [r2(near[0]), D1, r2(near[1])], size: [0.9, H - 0.9, 0.4], faces: 'f', top: false, key: WOOD, tint: 0x6a4434, gain: 1.4, uv: 1.75 }, o), Object.assign({ s: 'box', p: [r2(near[0]), D1 + H - 1.5, r2(near[1])], size: [1.15, 0.5, 0.6], faces: 'f', top: false }, GT, o)); void g; }
const mids = []; for (let i = 0; i < NO; i += ST) mids.push(i);
mids.forEach((i, n) => { const [s, t] = OUT[i], p = N4[i], ry = r2(-Math.atan2(-p[2], -p[3]) * 180 / Math.PI), w = Math.hypot(PTS[(i + 1) % NO][0] - PTS[(i - 1 + NO) % NO][0], PTS[(i + 1) % NO][1] - PTS[(i - 1 + NO) % NO][1]) * 2 - 1.4, a = at(i, 0.45), g = levelOf((p[0] - p[2] * 1.2) / C, (p[1] - p[3] * 1.2) / C) * LV;
    if (Math.abs(s) > 12 || Math.abs(s) < 1) return;
    if (n % 2) P.push({ s: 'books', p: [r2(at(i, 0.02)[0]), g + 0.1, r2(at(i, 0.02)[1])], ry, size: [r2(Math.min(4.4, w)), D1 + 6.4 - g], row: 1.05, seed: i + 3, board: 0x4a2c20 });
    else { const e = at(i, 1.3); if (Math.abs(s) < 11) dec('marble_bust', e[0], e[1], g, e[2], { h: 2.7 }); const pic = at(i, 0.38); dec(['west_painting_lady', 'west_painting_mesa', 'west_painting_oak'][(n >> 1) % 3], pic[0], pic[1], D1 + 4.45, pic[2], { span: 4.4, mount: 0, tint: [2.4, 2.4, 2.4] }); } });
/* candelabra along the lid's line, red chairs in the members' boxes */
for (let i = 2; i < NO; i += ST) { const s = OUT[i][0]; if (Math.abs(s) > 11.5) continue; const c = at(i, 1.0), g = levelOf(c[0] / C, c[1] / C) * LV; dec('candelabra', c[0], c[1], g, c[2], { h: 2.1 }); }
SH.filter(q => q.box).forEach(q => { const sx = Math.sign(q.x), sz = Math.sign(q.z); for (let j = 0; j < 2; j++) for (let i = -2; i <= 2; i++) { const o = i * 0.6, x = sx ? sx * (6.0 + j * 0.8) : o, z = sz ? sz * (6.0 + j * 0.8) : o; if (inHall(x + sx * 0.3, z + sz * 0.3)) dec('teal_chair', x * C, z * C, D2, FC(-sx, -sz), { tint: [3.4, 0.18, 0.18], label: 'red chair', h: 1.3 }); } });
/* ── THE GREAT PYRAMID behind the Tomb, the Owls in the eye's two corners ── */
{ const w = W3(0, -7.35), a = 45; const c = (r, y, h, key, tint, o) => cyl(w[0], D1 + y, w[1], r, h, key, tint, o);
    c(2.7, 0, 0.35, 'marble', 0x57515f, { gain: 1.5 }); gold(w[0], D1 + 0.35, w[1], 2.5, 0.1); c(2.3, 0.45, 0.6, 'marble', 0x67616f, { gain: 1.5 }); gold(w[0], D1 + 1.05, w[1], 2.35, 0.12);
    dec('eye_pyramid', w[0], w[1], D1 + 1.15, a, { h: 5.6 });
}
{ const w = W3(0, 7.35); cyl(w[0], D1, w[1], 2.2, 0.35, 'marble', 0x57515f, { gain: 1.5 }); gold(w[0], D1 + 0.35, w[1], 2.05, 0.1); gold(w[0], D1 + 0.45, w[1], 0.9, 0.3, { ri: 0.6 }); dec('earth', w[0], w[1], D1 + 0.7, 0, { h: 3.4 }); }   // the great globe, across from it
[-1, 1].forEach(k => { const w = W3(k * 10.7, 0); cyl(w[0], D1, w[1], 2.6, 0.5, 'marble', 0x57515f, { gain: 1.5 }); gold(w[0], D1 + 0.5, w[1], 2.45, 0.1); dec('owl_statue', w[0], w[1], D1 + 0.6, FC(-w[0], -w[1]), { h: 7 }); [-1, 1].forEach(j => { const b = W3(k * 9.6, j * 1.15); dec('brazier', b[0], b[1], D1, 0, { h: 1.5 }); }); });
[[0, 0], [5, 0], [-5, 0], [0, 4.5], [0, -4.5], [9.5, 0], [-9.5, 0]].forEach(q => { const w = W3(q[0], q[1]); props.push({ key: 'ship_lamp', x: w[0], z: w[1], ceil: true, y: 10, light: { intensity: 0.55, color: 0xffd8a0 } }); });
props.push({ key: 'ship_space', open: true, dark: true, x: 0, z: 0, y: 0, face: 0, sunk: true });   // the dark round the hall
const W = 33 * C;
const room = { label: 'THE LODGE', sub: 'THE PVP BOARD · THE CHAMBER', kind: 'box', noWalkers: true, placed: true,
    shell: { w: W, d: W, h: 24, wallH: 24, open: true, edge: 'open', matte: true, floor: MARBLE, wall: 'metal', dado: 'metal', trim: 'metal', ceiling: 'ceiling', apron: 'metal', skirt: 'metal', apronColor: 0x050406, floorColor: 0x3a3840, pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xffe0b8, ambient: 1.7, night: 0 }, sky: { night: 1, lock: true, light: 0xffdcb0, tint: 0x050306, tintAmt: 1, stars: 0, nebula: 0, fog: { color: 0x0a0608, density: 0.002 }, scenery: 'none', doors: false }, plate: { x: 0, z: 0, y: 4 }, look: '@@HQ_ROOM_LOOKS.greathall@@' },
    terrain: { res: 0.4375, oddField: true, floor: MARBLE, cliff: MARBLE, path: MARBLE, noise: { amp: 0, scale: 6 }, base: -2.5, void: { lip: 0.6, fall: -8 }, float: { bare: true },
        features: F.concat([{ k: 'arch', id: 'lodge:pvp', x: 0, z: 0, y: 0, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(9.5), y: D1, face: 0 },
    battle: { on: true, pvp: true, label: 'The Lodge', site: 'prebuilt_lodge', S, sq: 3.5, x: 0, z: 0, layout: 'corner', p1: [[1, 9], [0, 9], [2, 9], [0, 10], [2, 10]], p2: [[9, 1], [10, 1], [8, 1], [10, 0], [8, 0]], cube1: [1, 10], cube2: [9, 0], nexus: [4, 4] } };
module.exports = { id: 'pvp_lodge', site: 'prebuilt_lodge', room, MAP, PTS, SH };
