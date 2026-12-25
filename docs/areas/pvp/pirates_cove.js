/* THE PVP MAP OF PIRATES' COVE (2026-12-25): THE PLANK TOWN, 13 x 13 with the teams in opposite corners. The story's Plank Town is a few straight walks two
   squares wide, too thin for a board, so nothing is cut: the cove's own pieces (stilt huts, cliff faces, the broken galleon, the waterfall, the camp's things)
   are stood again round a bigger town on the lagoon.
     node bake-pvp-map.js docs/areas/pvp/pirates_cove.js
   No line of the place follows the board: round wharves and crooked plank walks over the water (`DISCS`, `WALKS`: squares from the board's middle), a lagoon in a
   ring of cliffs. The water is the wall: deep water shuts a square, shallows are waded. Notes: docs/notes/areas-complexes.md "PIRATES' COVE, THE PVP MAP". */
'use strict';
const { parts } = require('../mountains/kit.js');
const KIT = require('../beach/cove-kit.json');
const id = 'pvp_pirates_cove', from = 'site_prebuilt_bermuda_ow_cove';
const C = 3.5, LV = 1.75, N = 13, W = 49, H2 = W * C / 2, DECK = 0.6, DEEP = -3.5, WADE = -0.7, SANDY = 0.6, TOP = 12.85;
const r2 = v => Math.round(v * 100) / 100, hyp = Math.hypot, b64 = b => Buffer.from(b).toString('base64');
const X = u => r2(u * C), Z = X;
let seed = 77; const R0 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* THE COVER, north at the top (every piece is solid, one whole square, and has its half turn): H the hut's corner, B barrels, K crates, M a sunk ship's mast, G a cannon, N fish racks */
const BOARD = [
    'HH...........',
    'H........G...',
    '.............',
    '.............',
    '...M.B...K...',
    '....B........',
    '.............',
    '........B....',
    '...K...B.M...',
    '.............',
    '.............',
    '...G........H',
    '...........HH'];
const TALL = { H: 6, B: 2, K: 2.2, M: 5, G: 1.6, N: 2.4 };

/* THE TOWN. level 0 = the walks, 1 = a floor up. Rows marked `t` stand twice, the second one turned half round */
const twin = l => l.concat(l.map(o => o.pts ? Object.assign({}, o, { pts: o.pts.map(p => [-p[0], -p[1]]) }) : Object.assign({}, o, { u: -o.u, v: -o.v, a: o.a })));
const DISCS = [{ u: 0, v: 0, r: 2.6, l: 1, a: 45 }].concat(twin([{ u: -5.6, v: 5.6, r: 2.9, l: 0, a: 20 }, { u: -5.6, v: -5.6, r: 2.8, l: 1, a: -30 }]));
const WALKS = twin([
    { n: 'mid', w: 1.9, pts: [[-4.6, 4.5], [-3.4, 3.7], [-2.8, 2.7], [-1.7, 1.75]] },
    { n: 'side', w: 1.75, pts: [[-5.6, 3.6], [-4.95, 1.9], [-4.9, 0.2], [-5.5, -1.3], [-5.5, -3.2]] },
    { n: 'gang', w: 1.2, pts: [[-5.1, 0.35], [-3.8, 0.1], [-2.3, 0]] },
    { n: 'long', w: 1.75, pts: [[-3.6, 5.8], [-2, 5.2], [0, 4.9], [1.8, 5.4], [3.4, 5.7]] }]);
/* outside the board: the town goes on, no twins */
const FAR = [
    { w: 1.5, pts: [[-6.2, -8.0], [-7.6, -9.6], [-7.4, -11.6], [-6.2, -13.6]] },          // the north-west hut's walk to the beach
    { w: 1.5, pts: [[-8.1, 5.2], [-9.8, 4.2], [-11.6, 4.4], [-12.6, 3.4]] },              // west of the first wharf
    { w: 1.4, pts: [[-6.2, 8.2], [-5.6, 9.8], [-3.8, 11.0], [-2.4, 11.2]] },              // south of it
    { w: 1.5, pts: [[6.2, 8.0], [7.6, 9.4], [7.6, 11.0]] },
    { w: 1.5, pts: [[8.1, -5.2], [9.8, -4.0], [12.0, -3.6], [14.4, -4.6], [16.6, -4.4]] },   // east to the cliff's foot
    { w: 1.5, pts: [[6.0, -8.2], [6.6, -10.0], [5.8, -12.2], [5.6, -14.0]] }];               // the second wharf's walk to the beach
const PADS = [{ u: -13.2, v: 2.2, r: 1.9, l: 0, a: 70 }, { u: -1.6, v: 12.0, r: 1.9, l: 0, a: 10 }, { u: 7.9, v: 12.2, r: 1.7, l: 0, a: -20 }, { u: 11.4, v: -1.7, r: 1.8, l: 0, a: 40 }, { u: -9.4, v: -9.4, r: 1.7, l: 0, a: 15 }];
const SHOALS = twin([{ u: -0.7, v: 3.55, r: 1.5 }, { u: -3.5, v: 1.5, r: 0.8 }]);

/* a smooth line through points */
function smooth(pts, step) {
    const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], n = Math.max(2, Math.ceil(hyp(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, f = a => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t); o.push([f(0), f(1)]); } }
    o.push(pts[pts.length - 1]); return o;
}
WALKS.concat(FAR).forEach(w => { w.line = smooth(w.pts, 0.12); });
const near = (l, u, v) => { let d = 1e9; for (const p of l) { const q = hyp(p[0] - u, p[1] - v); if (q < d) d = q; } return d; };
/* the deck over a point: null, or its level */
function deckAt(u, v, m) {
    m = m || 0; let l = null; for (const d of DISCS.concat(PADS)) if (hyp(u - d.u, v - d.v) < d.r + m) l = Math.max(l == null ? -9 : l, d.l);
    if (l == null) for (const w of WALKS.concat(FAR)) if (near(w.line, u, v) < w.w / 2 + m) { l = 0; break; }
    return l;
}

/* THE COVE: a ring of cliffs round the lagoon, open to the sea in the south-east; sand at its foot, a beach in the north with the broken galleon on it */
const MOUTH = Math.PI / 4, GAP = 0.36, OUT = 22.6;
const rim = a => 18.1 + 0.8 * Math.sin(a * 3 + 1) + 0.45 * Math.sin(a * 7 + 2);
const off = a => { let d = a - MOUTH; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
const bump = (a, a0, w) => { let d = a - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.exp(-(d * d) / (w * w)); };
const shore = a => rim(a) - 0.9 - 5.4 * bump(a, -Math.PI / 2, 0.5) - 1.6 * bump(a, Math.PI * 0.93, 0.35) + 0.4 * Math.sin(a * 9);
const HEADS = [MOUTH - GAP, MOUTH + GAP].map(a => ({ u: Math.cos(a) * 20.3, v: Math.sin(a) * 20.3 }));
function cliffIn(u, v) {   // squares inside the cliff's own outline (minus = outside)
    const r = hyp(u, v), a = Math.atan2(v, u); let d = Math.min(r - rim(a), OUT - r); if (Math.abs(off(a)) < GAP) d = -9;
    HEADS.forEach(h => { d = Math.max(d, 2.3 - hyp(u - h.u, v - h.v)); }); return d;
}
function ground(u, v) {
    const r = hyp(u, v), a = Math.atan2(v, u), d = cliffIn(u, v); let s = r > OUT ? (OUT - r) * 1.2 : (r - shore(a)); if (Math.abs(off(a)) < GAP) s = -9; HEADS.forEach(h => { s = Math.max(s, 2.9 - hyp(u - h.u, v - h.v)); });
    if (d > 0.05) return Math.min(TOP, SANDY + (d - 0.05) * 14);
    let h = s > 0 ? Math.min(SANDY, 0.2 + s * 0.5) : Math.max(DEEP, s * 1.5);
    SHOALS.forEach(q => { const e = hyp(u - q.u, v - q.v) - q.r; if (e < 0.5) h = Math.max(h, WADE - Math.max(0, e) * 4); }); return h;
}

function whole(src) {
    const T = src.terrain, F = [], props = [], P = (key, u, v, o) => props.push(Object.assign({ key, x: X(u), z: Z(v) }, o || {}));
    const deco = (key, u, v, o) => P(key, u, v, Object.assign({ noBlock: true, noSeat: true }, o || {}));
    const look = (name, fn, o, u, v) => { const a = parts(); a.S = []; fn(a); F.push(Object.assign({ k: 'arch', id: 'pvp:cove:' + name, x: X(u || 0), z: Z(v || 0), rot: 0, y: 0, cast: true, parts: a.P.concat(a.S) }, o || {})); };
    const yOf = l => DECK + (l || 0) * LV, deg = a => a * 180 / Math.PI;

    const square = (x, y) => SHOALS.some(o => hyp(x - o.u, y - o.v) < o.r) ? WADE : DEEP;
    /* ── the ground: two cells a square; under a deck it is the deck's own floor with straight sides ── */
    const n = W * 2, q = C / 2, slope = Buffer.alloc(n * n * 8), paint = new Uint8Array(n * n), un = i => i / 2 - W / 2, lev = new Uint8Array(n * n), under = (u, v) => lev[Math.floor((v + W / 2) * 2) * n + Math.floor((u + W / 2) * 2)];   // under(): the floor's level where the ground carries a deck, 9 = water
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const u = un(i + 0.5), v = un(j + 0.5), on = Math.abs(u) < N / 2 && Math.abs(v) < N / 2, l = on ? deckAt(Math.round(u), Math.round(v)) : deckAt(u, v, -0.06),   // on the board a square is a deck or it is not
             a = Math.atan2(v, u), c = cliffIn(u, v);
        lev[j * n + i] = l == null ? 9 : l;
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], k) => slope.writeInt16LE(Math.round((l != null ? yOf(l) : (on ? square(Math.round(u), Math.round(v)) : ground(un(i + x), un(j + y)))) * 100), (j * n + i) * 8 + k * 2));
        paint[j * n + i] = l != null ? 1 : c > 1.1 ? 2 : c > -0.1 ? 3 : 0;
    }
    const out = Buffer.alloc(W * W, 3), tall = Buffer.alloc(W * W), B0 = (W - N) / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const ch = BOARD[y][x], k = (y + B0) * W + x + B0; out[k] = ch === '.' ? 0 : 3; if (ch !== '.') tall[k] = Math.round((TALL[ch] + Math.max(0, deckAt(x - 6, y - 6) || 0) * LV) * 4); }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });

    /* ── THE DECKS: every board laid by itself, no two the same length or shade ── */
    const BRD = 'urban:WoodFlooring1a', BM = 'urban:WoodBeams2a', SH = [0xe8cfae, 0xd8bc98, 0xf2dcc0, 0xc9ab86, 0xdfc4a2, 0xf8e6cc], LIT = { glow: 0.3, gain: 1.5, uv: [6, 9.9] };
    const laid = [], cover = (cx, cz, L, w, g) => laid.push([cx, cz, L / 2, w / 2, Math.cos(g), Math.sin(g)]);   // every board laid (metres), so the last pass knows what is still bare
    const shade = () => SH[Math.floor(R0() * SH.length)], WB = 0.62, TOPY = 0.11 - 0.14;   // a board's top lies 11 cm over the floor a unit stands on
    const reach = (u, v, du, dv, l, max) => { let e = 0; for (let t = 0.04; t <= max; t += 0.04) if (under(u + du * t, v + dv * t) === l) e = t + 0.07; return e; };   // how far the ground runs on past a board's end: the board covers it
    const disc = d => look('deck' + r2(d.u) + ',' + r2(d.v), a => {
        const y = yOf(d.l) + TOPY, g = (d.a || 0) * Math.PI / 180, cs = Math.cos(g), sn = Math.sin(g), R = d.r + 0.06, m = Math.ceil(2 * R * C / WB), st = 2 * R / m;
        for (let i = 0; i < m; i++) { const t = -R + (i + 0.5) * st, half = Math.abs(t) < R ? Math.sqrt(R * R - t * t) : 0; const lo = -half, hi = half;
            if (half < 0.3) continue;
            const e0 = lo * C - R0() * 0.2, e1 = hi * C + R0() * 0.2, cut = [e0], T0 = t * C; let s = e0 + 2.5 + R0() * 4; while (s < e1 - 1.6) { cut.push(s); s += 4 + R0() * 3; } cut.push(e1); cover(d.u * C + (e0 + e1) / 2 * cs - T0 * sn, d.v * C + (e0 + e1) / 2 * sn + T0 * cs, e1 - e0, st * C, g);
            for (let k = 0; k < cut.length - 1; k++) { const mid = (cut[k] + cut[k + 1]) / 2, L = cut[k + 1] - cut[k] - 0.03; a.box(mid * cs - T0 * sn, y + R0() * 0.012, mid * sn + T0 * cs, L, 0.14, st * C - 0.04, BRD, shade(), Object.assign({ ry: r2(deg(g)) }, LIT)); } }
    }, {}, d.u, d.v);
    DISCS.concat(PADS).forEach(disc);
    WALKS.concat(FAR).forEach((w, wi) => look('walk' + wi, a => {
        const l = w.line; let s = 0, next = 0; const y = DECK + TOPY - 0.03 + (wi % 3) * 0.009;
        for (let i = 1; i < l.length; i++) { const dx = l[i][0] - l[i - 1][0], dz = l[i][1] - l[i - 1][1], L = hyp(dx, dz) * C; s += L; if (s < next) continue; next = s + WB; const g = Math.atan2(dz, dx) + (R0() - 0.5) * 0.06, cs = Math.cos(g), sn = Math.sin(g), [u, v] = l[i], hw = w.w / 2;
            if (DISCS.concat(PADS).some(d => hyp(u - d.u, v - d.v) < d.r - w.w / 2 - 0.1)) continue;
            const e1 = (hw + reach(u - sn * hw, v + cs * hw, -sn, cs, 0, 0.3)) * C + 0.1 + R0() * 0.25, e0 = (hw + reach(u + sn * hw, v - cs * hw, sn, -cs, 0, 0.3)) * C + 0.1 + R0() * 0.25, m = (e1 - e0) / 2; cover(u * C - sn * m, v * C + cs * m, WB + 0.12, e0 + e1, g);
            a.box(u * C - sn * m, y + R0() * 0.01, v * C + cs * m, e0 + e1, 0.14, WB - 0.035, BRD, shade(), Object.assign({ ry: r2(deg(g) + 90) }, LIT)); }
    }));
    /* the bare corners: short boards wherever the floor runs on past the round edge, laid the way of the deck they belong to */
    look('ends', a => {
        const bare = (x, z) => !laid.some(b => { const dx = x - b[0], dz = z - b[1]; return Math.abs(dx * b[4] + dz * b[5]) < b[2] && Math.abs(-dx * b[5] + dz * b[4]) < b[3]; });
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const l = lev[j * n + i]; if (l === 9) continue; const x = un(i + 0.5) * C, z = un(j + 0.5) * C; if (![[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([p, r]) => bare(x + p * 0.72, z + r * 0.72))) continue;
            const turned = R0() < 0.5; for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.6, w = 1.86 + R0() * 0.3; a.box(x + (turned ? o : (R0() - 0.5) * 0.12), yOf(l) + TOPY - 0.035 + R0() * 0.008, z + (turned ? (R0() - 0.5) * 0.12 : o), w, 0.14, 0.57, BRD, shade(), turned ? Object.assign({ ry: 90 }, LIT) : LIT); } }
    });
    /* the piles: down both sides of every walk and round every deck, never through another deck; some stand up as bollards */
    look('piles', a => {
        const got = []; let k = 0; const pile = (u, v, l, up) => { if (got.some(p => hyp(p[0] - u, p[1] - v) < 0.8)) return; if (deckAt(u, v, -0.03) != null || under(u, v) !== 9) return; got.push([u, v]); const h = up ? 0.75 + (k % 3) * 0.16 : -0.12; a.cyl(u * C, -4, v * C, 0.19 + (k % 2) * 0.03, 4 + yOf(l) + h, BM, [0x94765a, 0x84684e, 0xa08468][k % 3], { seg: 8, glow: 0.15, gain: 1.5 }); if (up) a.cyl(u * C, yOf(l) + h - 0.32, v * C, 0.235, 0.14, 'urban:WoodGeneric1a', 0xe0d0b0, { seg: 8 }); k++; };
        DISCS.concat(PADS).forEach(d => { const m = Math.round(d.r * 5); for (let i = 0; i < m; i++) { const b = (i + 0.5) / m * Math.PI * 2; pile(d.u + Math.cos(b) * (d.r + 0.13), d.v + Math.sin(b) * (d.r + 0.13), d.l, i % 3 === 0); } });
        WALKS.concat(FAR).forEach(w => { for (let i = 4; i < w.line.length - 4; i += 11) { const p = w.line[i - 3], q2 = w.line[i + 3], L = hyp(q2[0] - p[0], q2[1] - p[1]) || 1, nx = -(q2[1] - p[1]) / L, nz = (q2[0] - p[0]) / L; [1, -1].forEach(t => pile(w.line[i][0] + nx * t * (w.w / 2 + 0.14), w.line[i][1] + nz * t * (w.w / 2 + 0.14), 0, (i / 11 + (t > 0 ? 0 : 1)) % 3 < 1)); } });
        /* the raised floors' braces: crossed beams between the piles */
        DISCS.filter(d => d.l).forEach(d => { const m = 12, R = (d.r + 0.02) * C; for (let i = 0; i < m; i++) { const b0 = i / m * Math.PI * 2, b1 = (i + 1) / m * Math.PI * 2, bm = (b0 + b1) / 2, L = 2 * R * Math.sin(Math.PI / m), u = d.u + Math.cos(bm) * d.r, v = d.v + Math.sin(bm) * d.r; if (deckAt(d.u + Math.cos(bm) * (d.r + 0.4), d.v + Math.sin(bm) * (d.r + 0.4)) != null) continue; const cx = u * C, cz = v * C; a.box(cx, 0.75, cz, L, 0.2, 0.14, BM, 0x9a7c60, { glow: 0.15, gain: 1.5, ry: r2(deg(bm + Math.PI / 2)) }); a.box(cx, 1.55, cz, L, 0.2, 0.14, BM, 0x9a7c60, { glow: 0.15, gain: 1.5, ry: r2(deg(bm + Math.PI / 2)) }); } });
    });
    /* the steps up to a raised floor: (u, v) = their foot, g = the way up */
    const STEPS = twin([{ u: -2.38, v: 2.38, g: -45, w: 5 }, { u: -3.05, v: 0.02, g: 0, w: 3.4 }, { u: -5.5, v: -2.4, g: -90, w: 4.6 }, { u: -2.42, v: -5.55, g: 180, w: 4.6 }].map(o => Object.assign({ a: 0 }, o)));
    STEPS.forEach((o, i) => look('steps' + i, a => { const g = (o.g + (i >= STEPS.length / 2 ? 180 : 0)) * Math.PI / 180, cs = Math.cos(g), sn = Math.sin(g); for (let k = 0; k < 7; k++) { const s = 0.1 + k * 0.26; a.box(cs * s, DECK + 0.25 * (k + 1) - 0.1, sn * s, o.w - 0.1, 0.1, 0.34, BRD, shade(), Object.assign({ ry: r2(deg(g) + 90) }, LIT)); }
        [1, -1].forEach(t => { const e = t * o.w / 2; a.box(cs * 0.05 - sn * e, DECK, sn * 0.05 + cs * e, 0.2, 1.15, 0.2, BM, 0x9a7c60, { glow: 0.15, gain: 1.5, ry: r2(deg(g)) }); for (let k = 0; k < 7; k++) { const s = 0.1 + k * 0.26; a.box(cs * s - sn * e, DECK, sn * s + cs * e, 0.27, 0.25 * (k + 1), 0.1, BM, 0x86694e, { glow: 0.15, gain: 1.5, ry: r2(deg(g)) }); } }); }, {}, o.u, o.v));

    /* ── THE COVER, every piece with its half turn ── */
    const pair = fn => { fn(1, 0); fn(-1, 180); }, L1 = yOf(1);
    pair((s, t) => {
        P(s > 0 ? 'stilt_house' : 'stilt_house_wide', s * -6.75, s * -6.75, { y: r2(L1 - 1.4), face: (135 + t) % 360, noBlock: true, noSeat: true });
        const heap = (u, v, y, big) => [[-0.27, -0.24, 0], [0.03, -0.29, 0], [0.3, -0.18, 0], [-0.22, 0.1, 0], [0.1, 0.12, 0], [0.33, 0.2, 0], [-0.1, 0.36, 0], [-0.1, -0.08, 1], [0.18, -0.05, 1]].forEach((b, i) => deco(i % 4 === 2 ? 'mh_barrel' : 'wooden_barrel', s * (u + b[0]), s * (v + b[1]), { y: r2(y + b[2]), h: 1, floor: true, face: i * 50 + t }));
        heap(-1, -2, L1); heap(-2, -1, L1);
        [[-0.2, -0.2, 0, 1.25, 8], [0.22, -0.16, 0, 1.2, -9], [-0.18, 0.22, 0, 1.2, 4], [0.24, 0.24, 0, 1.0, 22], [0, -0.05, 1.22, 1.1, 30]].forEach((b, i) => deco(i % 2 ? 'mh_crate' : 'psx_wooden_crate_2', s * (3 + b[0]), s * (-2 + b[1]), { y: r2(DECK + b[2]), h: b[3], floor: true, face: b[4] + t })); deco('rope_coils', s * 3.0, s * -1.45, { y: DECK, floor: true });
        deco('torn_sail_mast', s * -3, s * -2, { y: -1.4, h: 9, floor: true, face: 40 + t });
        P('ship_cannon', s * 3, s * -5, { face: (225 + 90 + t) % 360, span: 2.9, noBlock: true, noSeat: true }); [[0.33, 0.3], [0.42, 0.22], [0.36, 0.16]].forEach((b, i) => deco('wooden_bucket', s * (3 + b[0]), s * (-5 + b[1] + i * 0.1), { h: 0.45, face: i * 70 }));
    });

    /* ── THE TOWN PAST THE BOARD: huts on stilts, lamps, nets, boats at the piles ── */
    [['stilt_house_wide', -13.9, 1.4, 60], ['stilt_house', -1.4, 12.9, 0], ['stilt_house', 12.2, -0.9, 250], ['stilt_house_wide', -10.2, -10.0, 135]].forEach(([k, u, v, f]) => deco(k, u, v, { y: 0, face: f }));
    [[-7.9, 6.9], [-3.6, 7.6], [-8.0, 3.7], [7.9, -6.9], [3.6, -7.6], [8.0, -3.7], [-7.6, -8.2], [7.9, 7.6], [6.8, 12.6], [-12.0, 3.4], [-2.4, 10.6], [10.2, -3.1], [6.3, -12.4]].forEach(([u, v], i) => deco('lantern_post', u, v, { face: i * 73, y: DECK, floor: true }));
    [['drying_fish', -6.8, 7.9, 20], ['fish_boxes', -7.7, 7.6, 40], ['fish_boxes', -8.1, 7.0, 80], ['drying_fish', 6.8, -7.9, 200], ['fish_boxes', 7.7, -7.6, 220], ['rope_coils', -5.0, 7.8, 0], ['rope_coils', 5.0, -7.8, 0], ['ship_anchor', 7.4, 11.4, 120], ['rope_coils', 8.4, 11.6, 0], ['wooden_barrel', -12.4, 1.6, 0], ['wooden_barrel', -12.1, 1.9, 0], ['fish_boxes', -2.9, 12.6, 0], ['parrot', -7.7, 6.9, 45]].forEach(([k, u, v, f]) => deco(k, u, v, { face: f, y: DECK, floor: true }));
    [['meshy_rowboat', -2.9, -3.3, 25], ['meshy_rowboat', 2.9, 3.3, 205], ['meshy_rowboat', -9.3, 6.4, 100], ['meshy_rowboat', 9.4, -6.3, 280], ['meshy_rowboat', -3.6, 9.6, 60], ['dugout_canoe', 9.3, 10.2, 20], ['fishing_boat', 12.0, 6.6, 130]].forEach(([k, u, v, f]) => { if (k) deco(k, u, v, { y: -0.12, face: f, sunk: true }); });

    /* ── THE GALLEON: her stern half run up on the north beach, her bow half heeled over in the west of the lagoon ── */
    const kit = (nm, u, v, f, y) => P(nm, u, v, { y: r2(KIT[nm].y + y), face: f, sunk: true, noSeat: true, noBlock: true });
    kit('galleon_stern', -0.6, -16.4, 172, 0.5); kit('galleon_bow', -13.6, 9.6, 118, 0);
    deco('ship_wreck', 11.6, 3.4, { y: -1.2, span: 12.5, face: 300 });
    /* ── the camp under her: what the story's beach has ── */
    [['canvas_tent', -4.8, -14.6, 150], ['canvas_tent', 4.2, -15.0, 215], ['canvas_tent', -7.2, -14.9, 130], ['campfire', -3.6, -13.4, 0], ['campfire', 4.0, -13.6, 0], ['sea_chest', -3.2, -14.4, 190], ['skull_pile', 2.9, -13.0, 0], ['tiki_torch', -2.4, -12.6, 0], ['tiki_torch', 1.9, -12.4, 0], ['tiki_torch', -5.6, -13.2, 0], ['pirate_flag', -1.9, -11.9, 0], ['pirate_flag', 5.0, -13.0, 0], ['wooden_barrel', 3.2, -14.4, 0], ['wooden_barrel', 3.5, -14.2, 0], ['ship_anchor', -5.9, -14.2, 60]].forEach(([k, u, v, f]) => deco(k, u, v, Object.assign({ face: f }, k === 'pirate_flag' ? { h: 5 } : k === 'sea_chest' ? { h: 1 } : {})));

    /* ── THE CLIFFS: the story's faces stood along one smooth closed line, turf over the top of them ── */
    const L0 = [], a0 = MOUTH + GAP, a1 = MOUTH - GAP + 2 * Math.PI; for (let i = 0; i <= 220; i++) { const a = a0 + (a1 - a0) * i / 220; L0.push([Math.cos(a) * rim(a), Math.sin(a) * rim(a)]); }
    const headArc = (h, from, to) => { const o = []; for (let i = 1; i < 12; i++) { const b = from + (to - from) * i / 12; o.push([h.u + Math.cos(b) * 2.3, h.v + Math.sin(b) * 2.3]); } return o; };
    const hA = MOUTH + GAP, hB = MOUTH - GAP, line = headArc(HEADS[1], hA + 0.35, hA - Math.PI + 0.1).concat(L0, headArc(HEADS[0], hB + Math.PI - 0.1, hB - 0.35));
    const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + hyp(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]) * C);
    const len = cum[cum.length - 1], spot = s => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const f = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1); return [(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f) * C, (line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f) * C]; };
    const m = Math.round(len / 7.6); for (let i = 0; i < m; i++) { const s = (i + 0.5) * len / m, A = spot(s - 4), B = spot(s + 4), M = spot(s), t = [B[0] - A[0], B[1] - A[1]], L = hyp(t[0], t[1]) || 1, nx = -t[1] / L, nz = t[0] / L;   // (nx, nz) = out of the rock, to the lagoon
        const big = i % 5 === 3, h0 = big ? 10.6 : 12.6, wet = ground(M[0] / C + nx * 0.8, M[1] / C + nz * 0.8) < 0, foot = wet ? -1.8 : -0.1, tl = TOP - foot + (big ? 0.45 : -0.05 - (i * 7 % 3) * 0.05), D = big ? 0.42 * h0 : 0.202 * h0;
        props.push({ key: big ? 'cove_cliff_stack' : 'cove_cliff_face', x: r2(M[0] - nx * (D - 0.15)), z: r2(M[1] - nz * (D - 0.15)), y: foot, h: h0, vy: r2(tl / h0), face: ((Math.round(deg(Math.atan2(nx, -nz))) + (big ? 90 * (i % 4) : 0)) % 360 + 360) % 360, sunk: true, noBlock: true, noSeat: true }); }
    const cap = {}; for (let i = 0; i < line.length - 2; i += 2) { const j = Math.min(line.length - 1, i + 2), n2 = p => { const c = line[Math.max(0, p - 2)], d = line[Math.min(line.length - 1, p + 2)], L = hyp(d[0] - c[0], d[1] - c[1]) || 1; return [(d[1] - c[1]) / L, -(d[0] - c[0]) / L]; }, e = n2(i), f = n2(j), g = Math.floor(i / 40), o = cap[g] = cap[g] || { c: line[i], P: [] };
        const pt = (p, w, k) => [r2((p[0] + w[0] * k - o.c[0]) * C), r2((p[1] + w[1] * k - o.c[1]) * C)]; o.P.push({ s: 'poly', p: [0, TOP - 0.49, 0], h: 0.5, pts: [pt(line[i], e, 0.12), pt(line[j], f, 0.12), pt(line[j], f, 1.35), pt(line[i], e, 1.35)], key: 'rocks_2', keyTop: 'grass_2' }); }
    Object.keys(cap).forEach(k => F.push({ k: 'arch', id: 'pvp:cove:cap' + k, x: X(cap[k].c[0]), z: Z(cap[k].c[1]), y: 0, rot: 0, parts: cap[k].P }));
    { const a = Math.PI * 1.06, r = rim(a) - 0.45; F.push({ k: 'fall', key: 'water', x: X(Math.cos(a) * r), z: Z(Math.sin(a) * r), face: 97, w: 4.2, y0: TOP + 0.1, y1: 0.05 }); }
    [[-0.95, 200], [-2.1, 160], [0.05, 270], [2.35, 20], [1.62, 0]].forEach(([a, f]) => { const r = rim(a) + 1.6, u = Math.cos(a) * r, v = Math.sin(a) * r; P('ship_cannon', u, v, { face: (Math.round(deg(Math.atan2(-u, v))) + 90 + 360) % 360, span: 2.6, noBlock: true, noSeat: true }); });
    [[-1.2, 9], [2.75, 9]].forEach(([a, h]) => deco('timber_lookout', Math.cos(a) * (rim(a) + 2), Math.sin(a) * (rim(a) + 2), { h, face: 45 })); HEADS.forEach(h => deco('pirate_flag', h.u, h.v, { h: 6 }));

    /* ── the jungle on the cliffs, palms and bushes on the sand ── */
    const taken = [[-0.6, -16.4, 5.4], [-4.8, -14.6, 1.2], [4.2, -15, 1.2], [-7.2, -14.9, 1.2], [-3.6, -13.4, 1], [4, -13.6, 1]]; let palms = 0;
    for (let i = 0; i < 1500; i++) { const a = R0() * Math.PI * 2, r = 11.5 + R0() * 11, u = Math.cos(a) * r, v = Math.sin(a) * r, c = cliffIn(u, v), g = ground(u, v), top = c > 1.2, sand = c < -0.55 && g > 0.42, k = R0(); if ((!top && !sand) || deckAt(u, v, 0.6) != null || taken.some(t => hyp(t[0] - u, t[1] - v) < t[2])) continue;
        if (k < 0.42 && palms < 62) { taken.push([u, v, 1.25]); palms++; F.push({ k: 'tree', x: X(u), z: Z(v), kind: 'palm', h: r2(4.6 + R0() * 3.2), r: 0.6 }); } else if (k < 0.75) { taken.push([u, v, 0.8]); deco(['banana_plant', 'tropical_bush', 'fern', 'tropical_bush'][i % 4], u, v, { face: Math.round(R0() * 360) }); } }

    const cat = src; const shell = Object.assign(JSON.parse(JSON.stringify(cat.shell)), { w: W * C, d: W * C, plate: { x: 0, z: -H2, y: 5 }, lights: [] });
    const edges = JSON.parse(JSON.stringify(T.edges)); delete edges.ways; delete edges.roads; delete edges.views;
    const clear = new Uint8Array(W * W).fill(1);
    return { label: "PIRATES' COVE", sub: 'THE PVP BOARD · THE PLANK TOWN', kind: 'box', noWalkers: true, of: { room: from, x: -40.25, z: -8.75 }, typology: 'grid', shell,
        terrain: { oddField: true, res: 0.875, floor: T.floor, plays: 'wood_planks', cliff: BM, path: T.path, base: 0, noise: { amp: 0, scale: 9 }, crag: false, sea: JSON.parse(JSON.stringify(T.sea)), outer: T.outer, backdrop: false, edges,
            slope: { cells: { res: q, x0: -H2, z0: -H2, nx: n, nz: n, sheer: [[-15.5 * C, -14.5 * C, 17 * C, 14.5 * C]], d: b64(slope) } },
            fieldOut: { nx: W, nz: W, x0: -H2, z0: -H2, C, d: b64(out), top: b64(tall) }, keepClear: { res: C, x0: -H2, z0: -H2, nx: W, nz: W, d: b64(clear) },
            paint: { pal: [BM, 'grass_2', 'rocks_2'], t: 'u8', res: q, x0: r2(-H2 + q / 2), z0: r2(-H2 + q / 2), nx: n, nz: n, d: b64(paint) }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(-5), z: Z(5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}
module.exports = { id, from, S: 13, layout: 'corner', label: "Pirates' Cove", whole };
