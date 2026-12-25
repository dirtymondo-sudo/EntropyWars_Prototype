/* docs/areas/pvp/lookingglass.js: THE LOOKING-GLASS, the PvP map (13 x 13, corner starts): the chessboard of Came A Lot's Looking-Glass Garden.
   Build: node bake-pvp-map.js docs/areas/pvp/lookingglass.js     Notes: docs/notes/areas-complexes.md "THE LOOKING-GLASS, THE PVP MAP"
   The garden's own board is 8 squares and flat, so nothing is cut: the garden's sheets, pieces, hedges and props are laid again on the plan below, and the
   tea tent and the throne are read out of the story room at every bake. The board is a chessboard with a border and stops there (mondo 12-25: "just let the chessboard be a chessboard"); lawn all round it, the hedges are rings.
   A change to the board = a change to BOARD first, the letter AND its half turn. */
'use strict';
/* north at the top. 0 1 2 levels · w brook · H hedge · P N B R Q K a white piece, small letters a black one (team 2's half) */
const BOARD = [
    '221w000000000',
    '221w000H00000',
    '111w0p00H0000',
    'www00000Hp000',
    '0p0k01r000000',
    '00000111100b0',
    'N00001110000n',
    '0B00111100000',
    '000000R10K0P0',
    '000PH00000www',
    '0000H00P0w111',
    '00000H000w122',
    '000000000w122'
];
const S = 13, PAD = 18, N = S + 2 * PAD, Q = 3.5, LV = 1.75, HALF = N * Q / 2;
const KIND = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }, TALL = { p: 3.6, n: 4.4, r: 4.4, b: 5, q: 5.6, k: 6.2 };   // metres: a piece stands well over a unit

BOARD.forEach((r, y) => [...r].forEach((c, x) => { const t = BOARD[S - 1 - y][S - 1 - x], sw = /[a-z]/i.test(c) && !/[wH]/.test(c) ? (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()) : c; if (t !== sw) throw new Error('BOARD ' + x + ',' + y + ' has no half turn'); }));
const r2 = v => Math.round(v * 100) / 100, M = u => (u - S / 2) * Q;   // a square's edge (u may lie outside the board) to metres
const at = (x, y) => (BOARD[y] || '')[x], level = (x, y) => +(/[12]/.test(at(x, y)) ? at(x, y) : 0);
const hash = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ ((c || 0) * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/* the garden's looks (docs/areas/camelot/districts/L.js) */
const LEAF = 'leaves_3', HEDGE = 0x8fc46c, HG = 1.75, TOPI = 0xa8dc84, TG = 1.95, MARB = 'marble', WHITE = 0xf2eee6, DARK = 0x34324a, RED = 0xc8202c, PINK = 0xff9ec4;
/* THE BROOK: out of the looking-glass in two arms, each round the isle in its corner; the other pair is the half turn */
const smooth = (P, n) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); } } o.push(P[P.length - 1]); return o; };
const ARM = smooth([[-4.6, -4.3], [-1.2, -4.9], [1.7, -3.9], [3.2, -1.8], [3.5, 0.3], [3.5, 1.7], [3.05, 3.05], [1.7, 3.5], [0.3, 3.5], [-1.8, 3.2], [-3.9, 1.7], [-4.9, -1.2], [-4.3, -4.6]], 5), WET = 1.38;
const BROOKS = [ARM, ARM.map(q => [S - q[0], S - q[1]])].map(l => l.map(q => [r2(M(q[0])), r2(M(q[1]))]));
const toBrook = (x, z) => { let m = 1e9; BROOKS.forEach(l => { for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } }); return m; };

function whole(src) {
    const F = [], props = [], parts = [], B = src.terrain.features;
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {})), row = (id, x, z, rot, ps, y) => { if (ps.length) F.push({ k: 'arch', id: 'pvp:lg:' + id, x: r2(x), z: r2(z), rot: r2(((rot % 360) + 360) % 360), y: y || 0, parts: ps, cast: true }); };
    const pol = (r, deg) => [Math.cos(deg * Math.PI / 180) * r * Q, Math.sin(deg * Math.PI / 180) * r * Q];   // squares from the middle; 0 east, 90 south
    const inward = (x, z) => Math.round((Math.atan2(-x, z) * 180 / Math.PI + 360) % 360);                       // the heading that looks at the middle (0 north, 90 east)

    /* ── THE CHESSBOARD: its 13 x 13 squares and a border, nothing past it ── */
    const tile = (u, v, h) => { const dark = (u + v) & 1, x0 = M(u), z0 = M(v), o = { key: dark ? MARB : 'marble_light', tint: dark ? DARK : WHITE, uv: 3.5, gain: dark ? 1.6 : 1.7 };
        let near = false; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) if (toBrook(x0 + i * Q / 4, z0 + j * Q / 4) < WET + 0.45) near = true;
        const quad = (x, z, w, d) => parts.push(Object.assign({ s: 'quad', flat: true, p: [r2(x), r2(h * LV + 0.03), r2(z)], size: [r2(w), r2(d)] }, o));
        if (!near || h) { quad(x0 + Q / 2, z0 + Q / 2, Q - 0.02, Q - 0.02); return; }
        const n = 14, c = Q / n; for (let j = 0; j < n; j++) for (let i = 0; i < n;) { const dry = k => toBrook(x0 + (k + 0.5) * c, z0 + (j + 0.5) * c) > WET + 0.12; if (!dry(i)) { i++; continue; } let e = i; while (e < n && dry(e)) e++; { const a = r2(x0 + i * c), b = r2(x0 + e * c), t = r2(z0 + j * c), d = r2(z0 + (j + 1) * c); parts.push(Object.assign({ s: 'poly', p: [0, 0.02, 0], pts: [[a, t], [b, t], [b, d], [a, d]], h: 0.01, sides: false }, o)); } i = e; } };
    const up = level;   // 0 outside the board
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const h = up(u, v), x = M(u + 0.5), z = M(v + 0.5); tile(u, v, h); if (!h) continue;
        /* a risen square: a deck (`bld`: no slope of the ground round it), its marble sides and gilt edge drawn where it stands over its neighbour */
        const lo = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(d => up(u + d[0], v + d[1]) < h), dark = (u + v) & 1;
        F.push({ k: 'plateau', id: 'pvp:lg:sq' + u + '_' + v, x: r2(x), z: r2(z), w: Q, d: Q, h: h * LV, edge: 0.3, bld: { skin: false } });
        const faces = (lo[0] ? 'l' : '') + (lo[1] ? 'r' : '') + (lo[2] ? 'b' : '') + (lo[3] ? 'f' : ''); if (faces) parts.push({ s: 'box', p: [r2(x), 0, r2(z)], size: [Q, h * LV + 0.03, Q], faces, top: false, key: dark ? MARB : 'marble_light', tint: dark ? 0x4a4864 : 0xe2dccf, uv: 3.5, gain: 1.35 }, { s: 'box', p: [r2(x), h * LV - 0.14, r2(z)], size: [Q + 0.12, 0.16, Q + 0.12], faces, top: false, key: MARB, tint: 0xd8b050, gain: 1.4 }); }
    { const e = S * Q / 2, w = 0.9, n = 0.25;   // the border: marble with a gilt line, open where the brook runs through
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dz]) => { let from = null; const L = e + w, put = (a, b) => { const m = (a + b) / 2, l = b - a, c = e + w / 2, bar = (o, t, y0, h, k, tint) => parts.push({ s: 'box', p: dx ? [r2(dx * (c + o)), y0, r2(m)] : [r2(m), y0, r2(dz * (c + o))], size: dx ? [t, h, r2(l)] : [r2(l), h, t], key: k, tint, uv: 3.5, gain: 1.5 }); bar(0, w, -0.3, 0.42, MARB, 0x4a4864); bar(-0.28, 0.12, 0, 0.14, MARB, 0xd8b050); bar(0.28, 0.12, 0, 0.14, MARB, 0xd8b050); };
            for (let t = -L; t <= L + 1e-6; t += n) { const x = dx ? dx * (e + w / 2) : t, z = dx ? t : dz * (e + w / 2), dry = toBrook(x, z) > WET + 0.35; if (dry && from == null) from = t; if ((!dry || t + n > L + 1e-6) && from != null) { put(from, dry ? L : t - n); from = null; } } }); }
    row('board', 0, 0, 0, parts);
    BROOKS.forEach((l, i) => { F.push({ k: 'stream', pts: l, w: WET * 2 - 0.5, y: -0.12, absY: true, depth: 0.6, key: 'water' });
        const bank = [-1, 1].map(s => ({ s: 'sweep', path: l, prof: [[s * WET - 0.16, -0.5], [s * WET - 0.16, 0.1], [s * WET + 0.16, 0.1], [s * WET + 0.16, -0.5]], key: 'marble_light', tint: 0xd8d2c4, gain: 1.3, ds: true }));
        /* the lawn's lip over the brook's bed (the ground slopes a lattice step past the bank), off the board only */
        const offB = l.filter(q => Math.max(Math.abs(q[0]), Math.abs(q[1])) > S * Q / 2 + 1.2), k = l.findIndex(q => !offB.includes(q)), e = l.length - 1 - [...l].reverse().findIndex(q => !offB.includes(q));
        [l.slice(0, k), l.slice(e + 1)].forEach(t => { if (t.length > 1) [-1, 1].forEach(s => bank.push({ s: 'sweep', path: t, prof: [[s * (WET + 0.15), 0.07], [s * (WET + 1.5), 0.02]], key: 'grass_2', ds: true })); });
        row('bank' + i, 0, 0, 0, bank); });

    /* ── THE PIECES: white on team 1's half, black on team 2's ── */
    const out = Buffer.alloc(N * N, 3), tall = Buffer.alloc(N * N);
    BOARD.forEach((r, y) => [...r].forEach((c, x) => { const i = (y + PAD) * N + x + PAD; out[i] = 0; const k = KIND[c.toLowerCase()]; if (c === 'H') { out[i] = 3; tall[i] = 12; } else if (k) { const dk = c === c.toLowerCase(); out[i] = 3; tall[i] = Math.round(TALL[c.toLowerCase()] * 4); F.push({ k: 'tree', kind: 'chess_' + k + (dk ? '_dark' : ''), x: M(x + 0.5), z: M(y + 0.5), h: TALL[c.toLowerCase()], r: 1.1, face: dk ? 0 : 180 }); } }));

    /* ── THE HEDGES: a clipped hedge along a curve, on a stone kerb, topiary on its ends, roses in its sides ── */
    let hn = 0; const hedge = (pts, w, h, topi, col) => { const ps = [], L = (o) => Object.assign({ key: LEAF, tint: HEDGE, gain: HG }, o), W = w / 2;
        ps.push({ s: 'sweep', path: pts, prof: [[-W - 0.12, 0], [-W - 0.12, 0.3], [W + 0.12, 0.3], [W + 0.12, 0]], key: 'zl_urban_BrickUrban3a__cobblestone', tint: 0xd2ccc0, gain: 1.4, ds: true });
        ps.push(L({ s: 'sweep', path: pts, prof: [[-W, 0.3], [-W * 1.04, h * 0.6], [-W * 0.86, h - 0.16], [-W * 0.4, h], [W * 0.4, h], [W * 0.86, h - 0.16], [W * 1.04, h * 0.6], [W, 0.3]], tints: [null, null, TOPI, TOPI, TOPI, null, null], ds: true }));
        [pts[0], pts[pts.length - 1]].forEach((q, e) => { ps.push(L({ s: 'cyl', p: [q[0], 0, q[1]], r: W + 0.02, h: h - 0.16, r2: W * 0.98, seg: 14, cap: false }), L({ s: 'dome', p: [q[0], r2(h - 0.18), q[1]], r: W * 0.98, h: 0.35, seg: 14, rings: 2, tint: TOPI }));
            const t = topi[e]; if (t === 'ball') ps.push({ s: 'cyl', p: [q[0], h, q[1]], r: 0.11, h: 0.7, seg: 6, key: 'wood', tint: 0x6a4a30, gain: 1.4 }, L({ s: 'dome', p: [q[0], h + 1.3, q[1]], r: 0.85, h: 0.85, seg: 10, rings: 3, tint: TOPI, gain: TG }), L({ s: 'cyl', p: [q[0], h + 0.6, q[1]], r: 0.3, r2: 0.85, h: 0.72, seg: 10, cap: false, tint: TOPI, gain: TG }));
            else if (t === 'cone') ps.push(L({ s: 'cyl', p: [q[0], h, q[1]], r: 0.85, r2: 0, h: 2.6, seg: 10, tint: TOPI, gain: TG }));
            else if (t === 'pawn') ps.push(L({ s: 'cyl', p: [q[0], h, q[1]], r: 0.8, r2: 0.34, h: 1.4, seg: 12, tint: TOPI, gain: TG }), L({ s: 'cyl', p: [q[0], h + 1.4, q[1]], r: 0.56, h: 0.16, seg: 12, tint: TOPI, gain: TG }), L({ s: 'cyl', p: [q[0], h + 1.56, q[1]], r: 0.18, r2: 0.48, h: 0.34, seg: 10, cap: false, tint: TOPI, gain: TG }), L({ s: 'dome', p: [q[0], h + 1.9, q[1]], r: 0.48, h: 0.48, seg: 10, rings: 3, tint: TOPI, gain: TG })); });
        for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i + 1], q = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) { if (hash(i, k + hn * 7, s + 4) < 0.45) continue; const f = (hash(i, k, hn) - 0.5) * l * 0.5, y = 0.7 + hash(k, i, hn + s) * (h - 1.3); ps.push({ s: 'dome', p: [r2(q[0] + nx * s * (W + 0.01) - nz * f), r2(y), r2(q[1] + nz * s * (W + 0.01) + nx * f)], r: 0.12, h: 0.18, seg: 6, rings: 2, key: MARB, tint: Array.isArray(col) ? col[(i + k) % col.length] : col, gain: 1.4, glow: 0.45 }); } }); }
        ps.forEach(p => { if (p.p) p.p = p.p.map(r2); }); row('hedge' + hn++, 0, 0, 0, ps); };
    { const l = smooth([[7.15, 1.5], [7.75, 1.75], [8.3, 2.3], [8.5, 3], [8.5, 3.6]], 4), m = q => [r2(M(q[0])), r2(M(q[1]))]; hedge(l.map(m), 2.5, 3, ['ball', 'ball'], [RED, 0xffffff]); hedge(l.map(q => m([S - q[0], S - q[1]])), 2.5, 3, ['ball', 'ball'], [RED, 0xffffff]); }
    const ring = (r, a0, a1, h, t, col) => { const n = Math.max(3, Math.ceil((a1 - a0) / 4)); hedge([...Array(n + 1)].map((_, i) => pol(r, a0 + (a1 - a0) * i / n).map(r2)), 2.2, h, t, col); };
    const pair = (r, a0, a1, h, t, c1, c2) => { ring(r, a0, a1, h, t, c1); ring(r, a0 + 180, a1 + 180, h, t, c2); };
    pair(12.4, -94, -59, 2.5, ['pawn', 'ball'], RED, 0xffffff); pair(12.4, -48, -8, 2.5, ['ball', 'pawn'], RED, 0xffffff);
    pair(15.6, -103, -78, 2.8, ['cone', 'cone'], [RED, 0xffffff], PINK); pair(15.6, -68, -20, 2.8, ['cone', 'cone'], [RED, 0xffffff], PINK); pair(15.6, -10, 14, 2.8, ['cone', 'cone'], [RED, 0xffffff], PINK);
    pair(18.9, -114, -52, 3.1, ['pawn', 'pawn'], RED, PINK); pair(18.9, -42, 24, 3.1, ['pawn', 'pawn'], RED, PINK);
    /* rose arches over the gaps */
    const rose = (r, a, col) => { const [x, z] = pol(r, a), R = 3.1, ps = [], t = a * Math.PI / 180; for (const s of [-1, 1]) ps.push({ s: 'box', p: [s * R, 0, 0], size: [0.4, 2.9, 0.8], key: LEAF, tint: TOPI, gain: TG });
        for (let i = 0; i <= 12; i++) { const b = Math.PI * i / 12; ps.push({ s: 'dome', p: [r2(Math.cos(b) * R), r2(2.75 + Math.sin(b) * 1.7), 0], r: 0.62, h: 0.5, seg: 8, rings: 2, key: LEAF, tint: TOPI, gain: TG }); for (const q of [-1, 1]) ps.push({ s: 'dome', p: [r2(Math.cos(b + 0.1) * (R + 0.1)), r2(2.95 + Math.sin(b + 0.1) * 1.75), r2(q * (0.35 + 0.15 * (i % 2)))], r: 0.2, h: 0.28, seg: 6, rings: 2, key: MARB, tint: col, gain: 1.4, glow: 0.45 }); }
        row('arch' + a, x, z, Math.atan2(-Math.cos(t), -Math.sin(t)) * 180 / Math.PI, ps); };
    rose(12.4, -53.5, RED); rose(12.4, 126.5, 0xffffff); rose(15.6, -73, RED); rose(15.6, 107, PINK); rose(18.9, -47, RED); rose(18.9, 133, PINK); rose(15.6, -15, RED); rose(15.6, 165, PINK);

    /* ── OUT OF THE STORY ROOM: a piece of it, its drawn parts and its props, set down turned by quarter turns ── */
    const take = (name, box, x, z, rot, skip) => { const [x0, z0, x1, z1] = box, ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, a = rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ps = [];
        B.forEach(f => { if (f.k !== 'arch' || !/^cam:l:garden/.test(f.id)) return; f.parts.forEach(p => { if (!p.p || !p.p.length) return; const px = f.x + p.p[0], pz = f.z + p.p[2]; if (px < x0 || px > x1 || pz < z0 || pz > z1) return; ps.push(Object.assign({}, p, { p: [r2(px - ox), p.p[1], r2(pz - oz)] })); }); }); row(name, x, z, rot, ps);
        src.props.forEach(p => { if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1 || (skip && skip.test(p.key))) return; const dx = p.x - ox, dz = p.z - oz; props.push(Object.assign({}, p, { x: r2(x + dx * c + dz * s), z: r2(z - dx * s + dz * c), face: (((p.face || 0) - rot) % 360 + 360) % 360 })); }); };
    { const [x, z] = pol(14, 2); take('tea', [-54.7, -0.6, -46.8, 13.7], x, z, 0, /raven/); }          // the tea party under its tent, east
    { const [x, z] = pol(14, -90); take('court', [27.9, 3.3, 31.7, 9.9], x, z, 90, /lamp/); }           // the throne under its canopy, north

    /* ── THE LOOKING-GLASS itself, over the north-west isle, and the big things of the garden ── */
    { const x = M(-4.9), z = M(-4.9); row('plinth', x, z, 45, [{ s: 'cyl', p: [0, -0.2, 0], r: 7.4, r2: 7, h: 0.55, seg: 32, key: 'marble_light', tint: 0xe2dccf, gain: 1.4 }, { s: 'cyl', p: [0, 0.35, 0], r: 6.4, r2: 6.1, h: 0.4, seg: 32, key: 'marble_light', tint: 0xf2eee6, gain: 1.4 }]); P('cheval_mirror', x, z, { h: 24, y: 0.75, floor: true, face: 135, noBlock: true }); }
    { const x = M(S + 5.2), z = M(S + 5.2); P('teapot', x, z, { span: 11, face: 315 }); P('teacups', x - 13, z + 3, { h: 6.5, face: 20 }); P('teacups', x + 3, z - 14, { h: 5, face: 120 }); }
    const near = (key, r, a, o) => { const [x, z] = pol(r, a); P(key, x, z, Object.assign({ face: inward(x, z) }, o || {})); };
    near('gclock', 17.2, -118, { h: 9 }); near('giant_hourglass', 17.2, 208, { h: 8 }); near('mushroom', 14, 188, { h: 8 }); near('mushroom', 14.4, 176, { h: 5.5 }); near('mushroom2', 13.8, 200, { h: 5 }); near('mushroom2', 17.2, 183, { h: 6 }); near('caterpillar', 14, 188, { y: 7.5, span: 3.2, floor: true });
    near('fountain', 14, 90, { h: 4.2 }); [80, 85, 96, 101].forEach((a, i) => near('flamingo', 13.4 + (i % 2) * 1.2, a, { h: 1.9 })); [83, 93, 99].forEach((a, i) => near('hedgehog', 13.7 + i * 0.3, a, { noBlock: true })); near('peacock', 13.9, 73); near('dodo', 13.9, 110); near('rabbit', 14, 138); near('cat', 12.4, 112, { y: 2.62, floor: true });
    [[-103], [-98], [-82], [-77], [-60], [-40]].forEach(q => near('card_soldier', 13.9, q[0], { h: 2.3 })); [[-28], [-34]].forEach(q => near('rose_bed', 14, q[0], { noBlock: true })); [122, 146, 152, 215, -56, 30, 70].forEach(a => near('rose_bed', 13.7, a, { noBlock: true }));
    [-70, -30, -12, 20, 68, 110, 150, 168, 200, -112].forEach(a => near('iron_lamp_post', 14, a, { h: 4.2, noBlock: true }));
    /* spare pieces in the lawns */
    [[14, -66, 'queen_dark', 5.6], [17.2, -58, 'rook_dark', 4.4], [17.2, -30, 'king_dark', 6.2], [14, -20, 'knight_dark', 4.4], [14, 118, 'queen', 5.6], [17.2, 122, 'rook', 4.4], [17.2, 150, 'king', 6.2], [14, 160, 'knight', 4.4], [17.2, -88, 'pawn_dark', 3.6], [17.2, 92, 'pawn', 3.6]].forEach(q => { const [x, z] = pol(q[0], q[1]); F.push({ k: 'tree', kind: 'chess_' + q[2], x: r2(x), z: r2(z), h: q[3], r: 1.1, face: 180 - inward(x, z) }); });

    /* ── THE WOOD round the garden ── */
    for (let j = 0; j < 23; j++) for (let i = 0; i < 23; i++) { const u = -S - 4.4 + i * 2.15 + hash(i, j, 11) * 1.3, v = -S - 4.4 + j * 2.15 + hash(i, j, 12) * 1.3, r = Math.hypot(u - 6.5, v - 6.5), a = Math.atan2(v - 6.5, u - 6.5) * 180 / Math.PI; if (r < 20.6 || Math.abs(M(u)) > HALF - 2 || Math.abs(M(v)) > HALF - 2 || (r < 22.5 && (Math.abs(a + 135) < 9 || Math.abs(a - 45) < 9))) continue;
        F.push({ k: 'tree', kind: ['tree', 'tree_2', 'tree_3', 'tree', 'tree_5'][Math.floor(hash(i, j, 13) * 5)], x: r2(M(u)), z: r2(M(v)), h: r2(8 + hash(i, j, 14) * 5), r: 0.8 }); }

    /* ── THE GROUND: the lawn; the garden's own paving on the walk between the hedge rings ── */
    const pal = ['grass_dark_fantasy', 'dirt_2', 'marble_light'], n2 = N * 2, D = Buffer.alloc(n2 * n2), clear = Buffer.alloc(N * N, 1);
    for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { const x = (i + 0.5) * Q / 2 - HALF, z = (j + 0.5) * Q / 2 - HALF, r = Math.hypot(x, z) / Q, a = Math.atan2(z, x) * 180 / Math.PI, d = b => Math.abs(((a - b + 540) % 360) - 180) * Math.PI / 180 * r; let c = 0; if (r > 19.8) c = 1; if ((r > 16.6 && r < 17.8) || (r > 11 && r < 21 && [-53.5, 126.5, -73, 107, -47, 133, -15, 165].some(b => d(b) < 0.75 && r > 12))) c = 2; if (Math.min(d(-135), d(45)) < 1.4 && r > 14 && r < 22) c = 0; { const u = Math.floor(x / Q + S / 2), v = Math.floor(z / Q + S / 2); if (u >= 0 && v >= 0 && u < S && v < S) c = 3; } D[j * n2 + i] = c; }
    const b64 = u => Buffer.from(u).toString('base64'), W = N * Q, shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W, d: W, openLight: 1.5, plate: { x: 0, z: -HALF, y: 5 }, lights: [] });
    shell.atmos = { kind: 'motes', n: 60, tier: 'open', zones: [{ kind: 'motes', color: 16758996, n: 90, x0: -50, x1: 50, z0: -50, z1: 50 }, { kind: 'fireflies', color: 16773280, n: 40, x0: -50, x1: -20, z0: -50, z1: -20 }] };
    F.push({ k: 'space', x: 0, z: 0, w: W, d: W });
    return { label: 'THE LOOKING-GLASS', sub: 'THE PVP BOARD · THE CHESSBOARD', kind: 'box', noWalkers: true, of: { room: from, x: 66.5, z: 14 }, typology: 'grid', shell,
        terrain: { oddField: true, seedOf: from, res: 0.875, floor: 'grass_2', cliff: 'marble_light', path: 'zl_urban_BrickUrban3a__cobblestone', noise: { amp: 0, scale: 8 }, backdrop: false, edges: { world: true, reach: 440 },
            paint: { pal, t: 'u8', res: Q / 2, x0: r2(-HALF + Q / 4), z0: r2(-HALF + Q / 4), nx: n2, nz: n2, d: b64(D) }, keepClear: { res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(clear) },
            fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C: Q, d: b64(out), top: b64(tall) }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: M(1.5), z: M(11.5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}
const from = 'site_prebuilt_camelot_ow_garden';
module.exports = { id: 'pvp_lookingglass', from, S, layout: 'corner', label: 'The Looking-Glass', site: 'prebuilt_lookingglass', whole };
