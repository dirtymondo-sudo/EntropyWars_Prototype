/* docs/areas/pvp/fairy_forest.js: THE FAIRY FOREST'S PVP MAP (2026-12-25), 13 x 13 with the teams in opposite corners.
   Not a cut: the story room's ring and pond stand on narrow lanes between giant toadstools, nowhere is there a fair 13 x 13 (the best cut has 20 uneven
   pairs and 26 solid squares). The room is laid here whole from the Fairy Forest's own pieces (F.js, F-room.js): a round glade in the glowing wood, the
   fairy ring in the middle, a pond and a knoll for each team, THE HOLLOW OAK behind the north pond. Sky, clock and the zone's look come from the
   story room (`room.of`). Nothing follows the board's square: ponds, knolls, trail and the wood's edge are curves that run on past it.
     node bake-pvp-map.js docs/areas/pvp/fairy_forest.js
   Notes: docs/notes/areas-complexes.md "THE FAIRY FOREST, THE PVP MAP". */
'use strict';
const id = 'pvp_fairy_forest', from = 'site_prebuilt_camelot_ow_fairy', AT = { x: -14, z: -17.5 };   // the story ring: where this room's middle stands for the sky's bearings

/* THE SOLID SQUARES, team 1's half (the twin is its half turn): M red toadstool, L a log (two squares), F / R giant flower, pink / blue, S stump */
const SOLID = [['M', 4, 3], ['F', 7, 1], ['R', 6, 3], ['S', 10, 4], ['L', 3, 9], ['L', 4, 9], ['M', 4, 11], ['M', 7, 12]];
const TOP = { M: 3, F: 3.25, R: 3.25, S: 1.75, L: 2 };   // metres a square stands to a shot or a sight line

function whole(src) {
    const Q = 3.5, S = 13, N = 49, W = N * Q, HALF = W / 2, r2 = v => { const q = Math.round(v * 100) / 100; return q === 0 ? 0 : q; };
    const m = b => r2((b - S / 2) * Q);                    // a board coordinate (squares, 0 = the board's west / north edge) in metres
    const F = [], P = [], parts = [];
    const prop = (key, bx, by, o) => P.push(Object.assign({ key, x: m(bx), z: m(by) }, o || {}));
    const both = (key, bx, by, o) => { prop(key, bx, by, o); prop(key, S - bx, S - by, Object.assign({}, o || {}, { face: (((o && o.face) || 0) + 180) % 360 })); };
    const deco = (key, bx, by, o) => both(key, bx, by, Object.assign({ noBlock: true, noLight: true }, o || {}));

    /* ── THE GROUND: a pond and a knoll a team ── */
    [1, -1].forEach(k => {
        F.push({ k: 'pool', x: r2(k * m(1.5)), z: r2(k * m(0.9)), r: 10.5, rz: 6.6, rot: -38, y: 0, depth: 0.5, key: 'water', bank: 1.4 });
        F.push({ k: 'hill', id: 'pvpff:knoll' + (k > 0 ? 'w' : 'e'), x: r2(k * m(0.7)), z: r2(k * m(6.1)), r: 12.5, h: 4.3 });
    });

    /* ── THE COMPOSITION (mondo 12-25: "the placement of the mushrooms and plants and flowers just looks random. Make it a beautiful magic fairy forest"): ONE figure,
       a swirl round the fairy ring. Two RIBBONS of flowers leave the ring north and south and curl round it over the knolls; two BELTS run along the ponds' and the
       trail's side of the board; the trail is lit by small caps. Every cover piece stands IN a ribbon, a belt or at the trail's bend with its own family at its foot;
       the grass between is left empty (flora.md 00b: S3 few kinds, S4 groups, S5 anchors, S6 layered edges, S7 the open stays open). ── */
    let seed = 90210; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff, (seed >> 8 & 0xffff) / 0xffff);
    const curve = (L, step) => { const o = []; for (let i = 0; i + 1 < L.length; i++) { const p0 = L[Math.max(0, i - 1)], p1 = L[i], p2 = L[i + 1], p3 = L[Math.min(L.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
        for (let k = 0; k < n; k++) { const t = k / n, c = q => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t * t * t); o.push([c(0), c(1)]); } } o.push(L[L.length - 1]); return o; };
    const spots = []; const free = (x, y, d) => spots.every(q => Math.hypot(q[0] - x, q[1] - y) >= d), take = (x, y) => spots.push([x, y]);
    SOLID.forEach(([, x, y]) => [[x + 0.5, y + 0.5], [S - x - 0.5, S - y - 0.5]].forEach(q => { for (let i = 0; i < 6; i++) take(q[0] + Math.cos(i * 1.047) * 0.16, q[1] + Math.sin(i * 1.047) * 0.16); }));
    const PINK = ['hp_violet', 'rf_flower_1', 'hp_violet', 'hp_violet', 'rf_flower_1', 'hp_violet', 'hp_violet', 'rf_flower_1', 'hp_violet', 'hp_violet', 'rf_flower_1', 'hp_violet', 'hp_violet', 'fae_flower_small_pink'], BLUE = ['hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'hp_bluebell', 'fae_flower_small_blue'], MIX = ['hp_violet', 'hp_bluebell', 'rf_flower_1', 'hp_bluebell', 'hp_violet'],
        TALL = { fae_flower_small_pink: 1.2, fae_flower_small_blue: 1.2, rf_flower_1: 0.95, hp_violet: 1.1, hp_bluebell: 1.2 };   // fairy-tale size: knee to waist high, so a drift reads as one mass of colour from the board's camera; hp_violet's bloom is pink
    /* a ribbon: three stripes along its length (one colour each side, the two mixed between), full in the middle, thin at the ends */
    const ribbon = (L, wide, cols, twin) => { const C = curve(L, 0.24), n = C.length; C.forEach((q, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, w = wide * Math.min(1, 0.35 + Math.min(i, n - 1 - i) / 7);
        for (let k = 0; k < 10; k++) { const o = (rnd() * 2 - 1) * w, x = q[0] + nx * o + (rnd() - 0.5) * 0.12, y = q[1] + ny * o + (rnd() - 0.5) * 0.12; if (!free(x, y, 0.21)) continue; take(x, y); const c = cols[Math.max(0, Math.min(2, Math.floor((o / wide + 1) * 1.5 + (rnd() - 0.5) * 0.5)))], key = c[Math.floor(rnd() * c.length)];
            const f = { h: r2(TALL[key] * (0.8 + rnd() * 0.55)), face: Math.floor(rnd() * 360), hand: true }; if (twin === false) prop(key, x, y, Object.assign({ noBlock: true, noLight: true }, f)); else { take(S - x, S - y); deco(key, x, y, f); } } }); };

    /* ── THE FAIRY RING: twelve toadstools, each on a corner or an edge between squares (never where a unit stands), small glowing caps between them so the ring closes ── */
    const RING = 5.25 * Math.SQRT2, A0 = Math.asin(1.75 / RING);
    const ringA = []; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; ringA.push(q - A0, q + A0, q + Math.PI / 4); }
    ringA.sort((a, b) => a - b).forEach((a, i) => { const x = r2(Math.cos(a) * RING), z = r2(Math.sin(a) * RING), b = i < 11 ? ringA[i + 1] : ringA[0] + 2 * Math.PI;
        P.push({ key: 'fae_toadstool', x, z, face: i * 30, h: [1.55, 1.2, 1.35][i % 3], noBlock: true, noLight: true, hand: true });
        [1, 2, 3].forEach(n => { const g = a + (b - a) * n / 4, r = RING + 0.12 * (n === 2 ? 1 : -1); P.push({ key: n === 2 ? 'woods_glowcap' : 'hp_bluebell', x: r2(Math.cos(g) * r), z: r2(Math.sin(g) * r), face: i * 47 + n * 90, h: n === 2 ? 0.6 : 0.85, noBlock: true, noLight: true, hand: true }); }); });

    /* ── THE COVER, whole squares: each a family (one big, two or three small of the same kind, moss and fern at the foot) ── */
    SOLID.forEach(([c, x, y], i) => [0, 1].forEach(t => {
        const bx = t ? S - x - 0.5 : x + 0.5, by = t ? S - y - 0.5 : y + 0.5, s = t ? -1 : 1, face = (i * 67 + t * 180) % 360, N0 = { noBlock: true, noLight: true, hand: true };
        const by2 = (key, dx, dy, o) => prop(key, bx + s * dx, by + s * dy, Object.assign({}, N0, o || {}));
        if (c === 'M') { prop('fae_mushroom', bx, by, { face, h: 3.4 }); by2('fae_mushroom', 0.4, 0.26, { h: 1.7, face: 80 }); by2('fae_mushroom', -0.36, 0.34, { h: 1.15, face: 200 }); by2('fae_toadstool', 0.16, 0.46, { h: 0.7, face: 10 }); by2('moss_clump', -0.05, 0.3); by2('giant_fern', -0.34, -0.3, { h: 0.9 }); by2('giant_fern', 0.36, -0.28, { h: 0.7 }); }
        if (c === 'F' || c === 'R') { const k = c === 'F' ? 'pink' : 'blue'; prop('fae_flower_' + k, bx, by, { face, h: 3.5 }); by2('fae_flower_' + k, 0.42, 0.24, { h: 1.7, face: 140 }); by2('fae_flower_small_' + k, -0.36, 0.34, { h: 1.1, face: 250 }); by2('fae_flower_small_' + k, 0.1, 0.46, { h: 0.8, face: 30 }); by2('moss_clump', -0.3, -0.28); by2('giant_fern', 0.3, -0.36, { h: 0.8 }); }
        if (c === 'S') { prop('meshy_stump', bx, by, { face, h: 1.6 }); by2('fae_toadstool', 0.06, -0.04, { h: 0.95, y: 1.45, floor: true }); by2('fae_toadstool', 0.38, 0.28, { h: 1.2 }); by2('fae_toadstool', -0.34, 0.34, { h: 0.85 }); by2('woods_glowcap', 0.12, 0.44, { h: 0.6 }); by2('giant_fern', -0.36, -0.3, { h: 0.9 }); by2('moss_clump', 0.32, -0.32); }
        if (c === 'L' && x === 3) { prop('meshy_fallen_log', bx + s * 0.5, by, { face: t ? 180 : 0, span: 6.4 }); [[0.0, 0.42, 1.1], [0.32, 0.46, 0.75], [0.62, 0.4, 0.55]].forEach(q => by2('fae_toadstool', q[0], q[1], { h: q[2] })); by2('woods_glowcap', 0.95, 0.42, { h: 0.6 }); by2('moss_clump', 0.45, 0.32); by2('moss_clump', 0.9, -0.3); by2('giant_fern', 1.3, 0.3, { h: 0.9 }); by2('giant_fern', -0.36, 0.2, { h: 0.8 }); by2('giant_fern', 0.2, -0.4, { h: 0.7 }); }
    }));

    /* ── THE RIBBONS and THE BELTS ── */
    ribbon([[7.6, 2.75], [6.4, 3.15], [5.2, 3.2], [4.0, 3.55], [2.95, 4.5], [2.45, 5.8], [2.3, 7.2], [2.4, 8.6]], 0.68, [BLUE, MIX, PINK]);
    /* the knolls are flower hills: two more bands over the crown, parallel to the ribbon */
    ribbon([[2.6, 3.6], [1.6, 4.5], [1.15, 5.8], [1.05, 7.0], [1.2, 8.2]], 0.55, [PINK, PINK, MIX]); ribbon([[0.9, 4.2], [0.35, 5.1], [0.1, 6.2], [0.2, 7.4]], 0.5, [BLUE, BLUE, PINK]);
    ribbon([[4.0, 11.35], [5.0, 11.45], [6.2, 11.85], [7.4, 12.35], [8.6, 12.7]], 0.6, [MIX, PINK, BLUE]);

    /* ── THE PONDS: one planted bank, reeds and flowers all along the water's edge; lilies and swans ── */
    { const cr = Math.cos(-38 * Math.PI / 180), sr = Math.sin(-38 * Math.PI / 180); for (let i = 0; i < 64; i++) { const a = i / 64 * 2 * Math.PI, g = 1.2 + 0.05 * Math.sin(a * 5), px = Math.cos(a) * 10.5 * g, pz = Math.sin(a) * 6.6 * g, x = m(1.5) + px * cr + pz * sr, z = m(0.9) - px * sr + pz * cr, bx = x / Q + S / 2, by = z / Q + S / 2;
        const inn = bx > 0 && by > 0, key = ['fae_flower_small_blue', 'reeds', 'giant_fern', 'hp_bluebell', 'reeds', 'hp_bluebell', 'reeds', 'hp_violet'][i % 8]; if (inn && key === 'reeds') continue; deco(key, bx, by, { h: key === 'reeds' ? 1.4 + (i % 3) * 0.3 : key === 'giant_fern' ? 0.9 : key === 'hp_violet' ? 0.75 : 0.8, face: i * 77, hand: true }); } }
    [[1.0, 1.3, 0.75], [1.45, 1.05, 0.5], [0.85, 0.85, 0.42], [2.6, 0.75, 0.6], [2.95, 0.45, 0.42], [2.3, 0.4, 0.5], [0.1, 2.0, 0.6], [-0.3, 1.6, 0.45]].forEach((q, i) => [0, 1].forEach(t => { const x = t ? S - q[0] : q[0], y = t ? S - q[1] : q[1];
        parts.push({ s: 'cyl', p: [m(x), -0.47, m(y)], r: q[2], h: 0.02, seg: 9, arc: 320, a0: i * 67 + t * 180, key: 'leaves_3', tint: 0xa8d880, gain: 1.6, glow: 0.12 });
        if (i % 3 !== 1) { [0, 1, 2, 3, 4].forEach(n => { const a = n * 1.257 + i; parts.push({ s: 'dome', p: [r2(m(x) + Math.cos(a) * 0.13), -0.45, r2(m(y) + Math.sin(a) * 0.13)], r: 0.12, h: 0.22, seg: 5, rings: 2, key: 'marble', tint: 0xffb8dc, glow: 0.4 }); }); } }));
    both('dragonfly', 1.6, 0.8, { floor: true, y: 1.2, noBlock: true });
    [[0.5, 0.4, 60], [-0.2, 1.0, 110]].forEach(q => both('swan', q[0], q[1], { y: -0.5, floor: true, face: q[2], noBlock: true }));

    /* ── THE HOLLOW OAK, behind the north pond: the wood's heart, lanterns in its boughs, its roots deep in caps and pale flowers ── */
    const OX = -3.1, OY = -3.3;
    prop('meshy_tree_with_a_hole', OX, OY, { h: 22, face: 135 });
    [[2.3, 3.6, 5.2], [3.8, 2.0, 6.4], [0.6, 4.6, 7.4], [4.9, 0.2, 8.2]].forEach(q => P.push({ key: 'meshy_hanging_lantern', x: r2(m(OX) + q[0]), z: r2(m(OY) + q[1]), y: q[2], h: 0.9, floor: true }));
    for (let i = 0; i < 26; i++) { const a = -0.75 + i / 25 * 3.1, r = 1.55 + (i % 3) * 0.32, big = i % 5 === 2; prop(big ? 'fae_toadstool' : ['hp_bluebell', 'woods_glowcap', 'giant_fern', 'hp_violet'][i % 4], OX + Math.cos(a) * r, OY + Math.sin(a) * r, { h: big ? 1.6 : [0.9, 0.8, 1.1, 0.75][i % 4], face: i * 71, noLight: true, noBlock: true, hand: true }); }
    prop('instrument_harp', OX + 1.8, OY + 1.4, { face: 135 });

    /* the knolls' brow, outside the board: a tight stand of giant flowers over the ribbon, small ones stepping down */
    [['fae_bloom_pink', -1.1, 6.3, 5.6], ['fae_flower_pink', -0.65, 5.3, 3.6], ['fae_flower_blue', -0.6, 7.35, 3.2], ['fae_flower_pink', -1.5, 7.5, 2.6], ['fae_flower_blue', -1.45, 5.0, 2.8]].forEach((q, i) => both(q[0], q[1], q[2], { h: q[3], face: 60 + i * 77, noLight: true, hand: true }));
    [['fae_flower_small_pink', -0.25, 5.9, 1.3], ['fae_flower_small_pink', -0.35, 6.7, 1.1], ['fae_flower_small_blue', -0.2, 7.8, 1.1], ['fae_flower_small_blue', -0.2, 4.8, 1.0], ['giant_fern', -0.5, 6.3, 1.2], ['giant_fern', -0.9, 4.6, 1.1], ['giant_fern', -0.9, 8.0, 1.1]].forEach((q, i) => deco(q[0], q[1], q[2], { h: q[3], face: i * 47, hand: true }));

    /* ── THE GLADE: the open ground round the board, one wandering curve, the trail leaving it south-west and north-east ── */
    const edge = a => { const nw = Math.cos(a + 3 * Math.PI / 4); return 11.4 + 0.7 * Math.sin(3 * a + 0.7) + 0.4 * Math.sin(5 * a + 2) + (nw > 0 ? 5.4 * nw ** 6 : 0); };   // squares from the middle; the oak's bay in the north-west
    const TRAIL = [[-86, 47], [-58, 45], [-37, 37], [-19.5, 18.5], [-12, 13.5], [-8.6, 6.4], [-6.8, 2.2]], TR2 = TRAIL.map(q => [-q[0], -q[1]]);
    const dist = (x, z, L) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return d; };
    const trail = (x, z) => Math.min(dist(x, z, TRAIL), dist(x, z, TR2));
    const open = (x, z) => Math.hypot(x, z) / Q < edge(Math.atan2(z, x)) || trail(x, z) < 5;
    for (let j = 0; j < N; j++) { let i0 = -1; for (let i = 0; i <= N; i++) { const on = i < N && open((i + 0.5) * Q - HALF, (j + 0.5) * Q - HALF); if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { F.push({ k: 'space', x: r2((i0 + i) / 2 * Q - HALF), z: r2((j + 0.5) * Q - HALF), w: r2((i - i0) * Q), d: Q }); i0 = -1; } } }

    /* the trail's lights: a small glowing cap every few steps, left and right in turn, from the wood to the ring */
    { const T = curve(TRAIL.slice(2).map(q => [q[0] / Q + S / 2, q[1] / Q + S / 2]), 0.72); T.forEach((q, i) => { if (!i || i > T.length - 2) return; const a = T[i - 1], b = T[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = i % 2 ? 0.62 : -0.62, x = q[0] - (b[1] - a[1]) / l * o, y = q[1] + (b[0] - a[0]) / l * o;
        if (!free(x, y, 0.3) || (x < 3.1 && y > 10.4)) return; deco('woods_glowcap', x, y, { h: 0.62, face: i * 50, hand: true }); deco(i % 4 < 2 ? 'hp_bluebell' : 'hp_violet', x + 0.13, y + 0.1, { h: 0.75, face: i * 90, hand: true }); }); }
    /* ── THE WOOD'S EDGE in steps (S6): low flowers, one colour a stretch, then ferns and caps, then giant flowers and small blossom trees, then the wood ── */
    { const E = 150; for (let i = 0; i < E; i++) { const a = i / E * 2 * Math.PI, R = edge(a), c = Math.cos(a), t = Math.sin(a), at = r => [c * r + S / 2, t * r + S / 2], T0 = r => trail(c * r * Q, t * r * Q), k = Math.floor(((a * 7 / (2 * Math.PI)) + 0.25 * Math.sin(a * 9)) + 7) % 3, set = [PINK, BLUE, MIX][k];
        [1.75, 1.35, 0.95].forEach((d, n) => { const r = R - d + (rnd() - 0.5) * 0.3, q = at(r), key = set[(i + n) % 3]; if (T0(r) > 3 && (n || i % 2)) prop(key, q[0], q[1], { h: r2(TALL[key] * (1.05 + rnd() * 0.6)), face: Math.floor(rnd() * 360), noBlock: true, noLight: true, hand: true }); });
        if (i % 2 === 0) { const r = R - 0.5 + (rnd() - 0.5) * 0.3, q = at(r), key = ['giant_fern', 'giant_fern', 'fae_toadstool', 'giant_fern', 'giant_fern', 'leafy_bush'][(i / 2) % 6]; if (T0(r) > (key === 'fae_toadstool' ? 7 : 3.6)) prop(key, q[0], q[1], { h: key === 'giant_fern' ? 1.3 + (i % 3) * 0.35 : key === 'fae_toadstool' ? 1.9 : 1.6, face: i * 53, noLight: true, noBlock: true, hand: true }); }
        if (i % 6 === 3) { const r = R + 0.25, q = at(r), key = ['fae_flower_pink', 'fae_flower_blue', 'fae_mushroom'][k]; if (T0(r) > 5) { prop(key, q[0], q[1], { h: 4 + (i % 4) * 0.5, face: i * 31, noLight: true, hand: true }); prop(key === 'fae_mushroom' ? 'fae_toadstool' : key, q[0] + 0.7 * -t, q[1] + 0.7 * c, { h: 2.6, face: i * 57, noLight: true, hand: true }); } }
        if (i % 5 === 0) { const r = R + 0.95, q = at(r); if (T0(r) > 6 && Math.hypot(q[0] - OX, q[1] - OY) > 3) F.push({ k: 'tree', x: m(q[0]), z: m(q[1]), kind: ['cherry', 'cherry_2', 'rf_willow_1_blue', 'cherry_3', 'cherry', 'rf_willow_2_blue'][(i / 5) % 6], h: r2(4.6 + (i % 5) * 0.35), r: 0.6 }); } } }
    [['deer', 9.9, -2.9, 200], ['deer', 10.7, -3.4, 150], ['fox', -2.4, 9.6, 60], ['rabbit', 14.3, 2.6, 260], ['rabbit', 14.7, 3.1, 200], ['hedgehog', 5.4, 14.2, 20]].forEach(q => prop(q[0], q[1], q[2], { face: q[3], noBlock: true, hand: true }));
    [['butterfly', 3.2, 4.4], ['blue_morpho', 9.8, 8.6], ['luna_moth', 5.6, 3.3], ['monarch', 7.5, 11.9]].forEach((q, i) => prop(q[0], q[1], q[2], { floor: true, y: 1.5 + (i % 2) * 0.4, face: i * 90, noBlock: true }));

    /* ── THE SHEETS: soft green grass, the trodden trail, leaves under the wood's edge ── */
    const PAL = ['grass_2', 'dirt_2', 'leaves_3', 'grass_dark_fantasy'], PN = N * 2, paint = Buffer.alloc(PN * PN), wob = (x, z) => Math.sin(x * 0.55 + z * 0.3) * 0.5 + Math.sin(z * 0.8 - x * 0.2) * 0.4;
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const x = (i + 0.5) * Q / 2 - HALF, z = (j + 0.5) * Q / 2 - HALF, d = Math.hypot(x, z) / Q - edge(Math.atan2(z, x)); paint[j * PN + i] = trail(x, z) < 2 + wob(x, z) && Math.hypot(x, z) > RING + 1 ? 2 : d > 0.4 + wob(z, x) * 0.6 ? 3 : 1; }

    const out = Buffer.alloc(N * N, 3), tall = Buffer.alloc(N * N), clear = Buffer.alloc(N * N), pad = (N - S) / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { out[(y + pad) * N + x + pad] = 0; clear[(y + pad) * N + x + pad] = 1; }
    SOLID.forEach(([c, x, y]) => [[x, y], [S - 1 - x, S - 1 - y]].forEach(q => { const k = (q[1] + pad) * N + q[0] + pad; out[k] = 3; tall[k] = Math.round(TOP[c] * 4); }));
    const grid = d => ({ res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: d.toString('base64') });
    const poly = []; for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20, r = (edge(a) - 0.3) * Q; poly.push([r2(Math.cos(a) * r), r2(Math.sin(a) * r)]); }

    F.push({ k: 'arch', id: 'pvpff:look', x: 0, z: 0, rot: 0, y: 0, parts });
    const shell = JSON.parse(JSON.stringify(src.shell)), wood = ['tree_3', 'cherry', 'rf_willow_1_blue', 'cherry_2', 'tree_3', 'cherry_3', 'tree', 'rf_willow_2_blue', 'cherry', 'tree_3'];   // the story forest's trees, with blossom and blue willow among them
    Object.assign(shell, { w: W, d: W, lights: [], openLight: 1.7, plate: { x: 0, z: r2(-HALF), y: 5 } });
    shell.atmos = { kind: 'embers', n: 24, tier: 'open', zones: [{ x0: -60, z0: -60, x1: 60, z1: 60, kind: 'motes', color: 0xd8b4ff, n: 160 }, { x0: -10, z0: -10, x1: 10, z1: 10, kind: 'fireflies', color: 0xffe890, n: 46 },
        { x0: -36, z0: -32, x1: -8, z1: -10, kind: 'fireflies', color: 0x9fffd8, n: 40 }, { x0: 8, z0: 10, x1: 36, z1: 32, kind: 'fireflies', color: 0x9fffd8, n: 40 }] };
    return { label: 'THE FAIRY FOREST', sub: 'THE PVP BOARD · THE FAIRY RING', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { oddField: true, seedOf: from, res: 0.875, floor: 'grass_2', cliff: src.terrain.cliff, path: 'dirt_2', noise: { amp: 0, scale: 8 }, backdrop: false,
            paint: { pal: PAL, t: 'u8', res: Q / 2, x0: r2(-HALF + Q / 4), z0: r2(-HALF + Q / 4), nx: PN, nz: PN, d: paint.toString('base64') },
            keepClear: grid(clear), fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C: Q, d: out.toString('base64'), top: tall.toString('base64') },
            floraFields: [{ pts: poly, cls: 'field', fade: 4 }],
            gen: { kind: 'plan', look: 'trees', seed: 64, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 17.5, maxTrees: 900, treeH: [7, 11], kinds: wood }, features: F },
        doors: [], counters: [], props: P, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: m(1.5), z: m(11.5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Fairy Forest', site: 'prebuilt_fairy_forest', whole };
