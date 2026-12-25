/* docs/areas/pvp/fairy_forest.js: THE FAIRY FOREST'S PVP MAP (2026-12-25), 13 x 13 with the teams in opposite corners.
   Not a cut: the story room's ring and pond stand on narrow lanes between giant toadstools, nowhere is there a fair 13 x 13 (the best cut has 20 uneven
   pairs and 26 solid squares). The room is laid here whole from the Fairy Forest's own pieces (F.js, F-room.js): a round glade in the glowing wood, the
   fairy ring in the middle, a pond and a knoll for each team, THE HOLLOW OAK behind the north pond. Sky, clock and the zone's look come from the
   story room (`room.of`). Nothing follows the board's square: ponds, knolls, trail and the wood's edge are curves that run on past it.
     node bake-pvp-map.js docs/areas/pvp/fairy_forest.js
   Notes: docs/notes/areas-complexes.md "THE FAIRY FOREST, THE PVP MAP". */
'use strict';
const id = 'pvp_fairy_forest', from = 'site_prebuilt_camelot_ow_fairy', AT = { x: -14, z: -17.5 };   // the story ring: where this room's middle stands for the sky's bearings

/* THE SOLID SQUARES, team 1's half (the twin is its half turn): M red toadstool, L a log (two squares), R crystals in rocks, F giant flower, S stump, T standing stone */
const SOLID = [['M', 4, 3], ['F', 7, 1], ['R', 6, 3], ['S', 10, 4], ['L', 3, 9], ['L', 4, 9], ['T', 4, 11], ['M', 7, 12]];
const TOP = { M: 3, F: 3.25, R: 2, S: 1.75, L: 2, T: 2.75 };   // metres a square stands to a shot or a sight line

function whole(src) {
    const Q = 3.5, S = 13, N = 49, W = N * Q, HALF = W / 2, r2 = v => { const q = Math.round(v * 100) / 100; return q === 0 ? 0 : q; };
    const m = b => r2((b - S / 2) * Q);                    // a board coordinate (squares, 0 = the board's west / north edge) in metres
    const F = [], P = [], parts = [];
    const prop = (key, bx, by, o) => P.push(Object.assign({ key, x: m(bx), z: m(by) }, o || {}));
    const both = (key, bx, by, o) => { prop(key, bx, by, o); prop(key, S - bx, S - by, Object.assign({}, o || {}, { face: (((o && o.face) || 0) + 180) % 360 })); };
    const deco = (key, bx, by, o) => both(key, bx, by, Object.assign({ noBlock: true, noLight: true }, o || {}));
    const disc = (bx, by, r, key, tint, o) => parts.push(Object.assign({ s: 'cyl', p: [m(bx), 0.03, m(by)], r, h: 0.012, seg: 24, key, tint }, o || {}));

    /* ── THE GROUND: a pond and a knoll a team ── */
    [1, -1].forEach(k => {
        F.push({ k: 'pool', x: r2(k * m(1.5)), z: r2(k * m(0.9)), r: 10.5, rz: 6.6, rot: -38, y: 0, depth: 0.5, key: 'water', bank: 1.4 });
        F.push({ k: 'hill', id: 'pvpff:knoll' + (k > 0 ? 'w' : 'e'), x: r2(k * m(0.7)), z: r2(k * m(6.1)), r: 10.5, h: 4.4 });
    });

    /* ── THE FAIRY RING: twelve toadstools, each on a corner or an edge between squares (never where a unit stands), the moonstone; plain green grass inside (mondo 12-25: "not a fan of the purple grass") ── */
    const RING = 5.25 * Math.SQRT2, A0 = Math.asin(1.75 / RING);
    const ringA = []; for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; ringA.push(q - A0, q + A0, q + Math.PI / 4); }
    ringA.forEach((a, i) => { const x = r2(Math.cos(a) * RING), z = r2(Math.sin(a) * RING);
        P.push({ key: 'fae_toadstool', x, z, face: i * 30, h: i % 3 === 2 ? 1.5 : 1.2, noBlock: true, noLight: true }); });
    disc(6.5, 6.5, 1.7, 'ice', 0xd8e8ff, { p: [0, 0.05, 0], h: 0.05, glow: 0.5 });
    ringA.forEach((a, i) => [0.17, 0.3].forEach((o, n) => P.push({ key: ['wild_flowers', 'fae_flower_small_pink', 'fae_flower_small_blue'][(i + n) % 3 && i % 2 ? 1 + (i >> 1) % 2 : 0], x: r2(Math.cos(a + o) * (RING + 0.1)), z: r2(Math.sin(a + o) * (RING + 0.1)), face: i * 47 + n * 90, h: 0.55, noBlock: true, noLight: true })));   // small flowers between the toadstools
    parts.push({ s: 'cyl', p: [0, 0.03, 0], r: 1.95, ri: 1.7, h: 0.1, seg: 24, key: 'rocks_5', tint: 0xc8c8d0, gain: 1.7 });

    /* ── THE COVER, whole squares ── */
    const flower = ['fae_flower_pink', 'fae_flower_blue', 'fae_flower_violet', 'fae_flower_gold'];
    SOLID.forEach(([c, x, y], i) => [0, 1].forEach(t => {
        const bx = t ? S - x - 0.5 : x + 0.5, by = t ? S - y - 0.5 : y + 0.5, s = t ? -1 : 1, face = (i * 67 + t * 180) % 360, N0 = { noBlock: true, noLight: true };
        const by2 = (key, dx, dy, o) => prop(key, bx + s * dx, by + s * dy, Object.assign({}, N0, o || {}));
        if (c === 'M') { prop('fae_mushroom', bx, by, { face, h: 3.3 }); by2('woods_glowcap', 0.36, 0.3, { h: 0.7 }); by2('woods_glowcap', -0.38, 0.22, { h: 0.5 }); by2('moss_clump', 0.05, 0.42); by2('fern', -0.3, -0.36); }
        if (c === 'F') { prop(flower[(i + t) % 4], bx, by, { face, h: 3.5 }); by2('fae_flower_small_pink', 0.36, 0.28); by2('fae_flower_small_violet', -0.34, 0.34); by2('moss_clump', 0.1, -0.38); }
        if (c === 'R') { prop('meshy_crystal_shards', bx, by, { face, h: 2.7 }); by2('lake_rock', 0.3, 0.32, { span: 1.1, face: 40 }); by2('lake_rock', -0.32, 0.28, { span: 0.9, face: 200 }); by2('meshy_crystal_shard', 0.05, 0.42, { h: 1, face: 90 }); by2('moss_clump', -0.3, -0.34); by2('fae_flower_small_blue', 0.38, -0.3); }
        if (c === 'S') { prop('meshy_stump', bx, by, { face, h: 1.6 }); by2('fae_toadstool', 0.06, -0.04, { h: 0.8, y: 1.45, floor: true }); by2('woods_glowcap', -0.38, 0.3, { h: 0.6 }); by2('woods_glowcap', 0.38, 0.22, { h: 0.5 }); by2('fern', 0.2, -0.42); }
        if (c === 'T') { prop('menhir', bx, by, { face: t ? 200 : 20, h: 3 }); by2('lake_rock', 0.32, 0.28, { span: 0.9, face: 70 }); by2('moss_clump', -0.3, 0.3); by2('woods_glowcap', -0.34, -0.26, { h: 0.6 }); by2('fae_flower_small_violet', 0.34, -0.32); }
        if (c === 'L' && x === 3) { prop('meshy_fallen_log', bx + s * 0.5, by, { face: t ? 180 : 0, span: 6.4 }); by2('woods_glowcap', 0.1, 0.42, { h: 0.6 }); by2('woods_glowcap', 0.95, 0.4, { h: 0.7 }); by2('woods_glowcap', 0.75, -0.4, { h: 0.5 }); by2('moss_clump', 0.4, 0.4); by2('fern', 1.2, -0.38); }
    }));

    /* ── SMALL THINGS on the board, in pairs, low, on the lines between squares ── */
    [['fae_flower_small_blue', 5, 1.1], ['fae_flower_small_blue', 5.3, 0.8], ['fae_flower_small_blue', 4.9, 0.5], ['fern', 8.05, 2.9], ['fern', 3.02, 3.9], ['wild_flowers', 2.1, 10], ['fae_flower_small_pink', 5.1, 10.9], ['fae_flower_small_pink', 5.95, 10.2],
     ['wild_flowers', 7, 10.05], ['fern', 5, 12.1], ['fae_flower_small_violet', 0.1, 9.1], ['fae_flower_small_violet', 0.95, 9.1], ['wild_flowers', 6.0, 0.95], ['woods_glowcap', 3.05, 7.95], ['woods_glowcap', 2.9, 4.1], ['moss_clump', 2, 8.1]].forEach((q, i) => deco(q[0], q[1], q[2], { face: i * 53 }));
    /* the ponds: lilies, reeds and stones on the outer bank, a dragonfly */
    [[1.2, 1.4, 0.5], [2.3, 1.0, 0.42], [0.4, 2.0, 0.55], [3.05, 0.4, 0.45], [1.9, 0.1, 0.5], [0.9, 0.4, 0.38]].forEach((q, i) => [0, 1].forEach(t => { const x = t ? S - q[0] : q[0], y = t ? S - q[1] : q[1];
        parts.push({ s: 'cyl', p: [m(x), -0.47, m(y)], r: q[2], h: 0.02, seg: 9, arc: 320, a0: i * 67 + t * 180, key: 'leaves_3', tint: 0xc8f090, gain: 1.6, glow: 0.2 });
        if (i % 2 === 0) parts.push({ s: 'dome', p: [r2(m(x) + 0.1), -0.46, r2(m(y) - 0.06)], r: 0.15, h: 0.16, seg: 6, rings: 2, key: 'marble', tint: 0xffb8e0, glow: 0.55 }); }));
    [['reeds', -1.1, 2.6], ['reeds', -0.7, 0.4], ['reeds', 0.6, -0.8], ['reeds', 2.6, -1.4], ['reeds', 3.6, -1.3]].forEach((q, i) => both(q[0], q[1], q[2], { h: 1.7, face: i * 70 }));
    [['lake_rock', -1.2, 1.5, 1.7], ['lake_rock', 1.6, -1.4, 2.1]].forEach((q, i) => both(q[0], q[1], q[2], { span: q[3], face: i * 80 }));
    both('dragonfly', 1.6, 0.8, { floor: true, y: 1.2, noBlock: true });
    prop('swan', 0.2, 0.1, { y: -0.5, floor: true, face: 60, noBlock: true }); prop('swan', -0.4, 0.9, { y: -0.5, floor: true, face: 100, noBlock: true }); [[12.9, 12.6], [13.2, 12.1], [12.3, 13.1]].forEach((q, i) => prop('duck', q[0], q[1], { y: -0.5, floor: true, face: 200 + i * 40, noBlock: true }));

    /* ── THE HOLLOW OAK, behind the north pond ── */
    const OX = -3.1, OY = -3.3;
    prop('meshy_tree_with_a_hole', OX, OY, { h: 22, face: 135 });
    P.push({ key: 'meshy_hanging_lantern', x: r2(m(OX) + 2.3), z: r2(m(OY) + 3.6), y: 5.2, h: 0.9, floor: true }, { key: 'meshy_hanging_lantern', x: r2(m(OX) + 3.8), z: r2(m(OY) + 2.0), y: 6.4, h: 0.9, floor: true });
    [[1.9, 0.6, 1.5], [0.6, 2.0, 1.2], [2.3, 1.7, 0.9], [-1.4, 1.9, 1.4], [1.9, -1.4, 1.6]].forEach((q, i) => prop(i % 2 ? 'woods_glowcap' : 'fae_toadstool', OX + q[0], OY + q[1], { h: q[2], face: i * 71, noLight: true }));
    prop('instrument_harp', OX + 1.8, OY + 1.4, { face: 135 }); prop('fern', OX + 2.4, OY + 0.2); prop('fern', OX + 0.2, OY + 2.5);

    /* ── ROUND THE BOARD: giant flowers, caps, logs, rocks in small groups; nothing tall within four squares ── */
    [['fae_flower_pink', -2.2, 5.2], ['fae_flower_violet', -2.9, 6.1], ['fae_flower_gold', 5.8, -2.3], ['fae_flower_blue', 6.7, -2.9], ['fae_bloom_violet', 8.6, -4.4], ['fae_bloom_pink', -4.6, 8.4],
     ['fae_flower_blue', 15.3, 7.6], ['fae_flower_gold', 16.1, 6.7], ['fae_flower_pink', 7.2, 15.4], ['fae_flower_violet', 6.2, 16], ['fae_bloom', 17.4, 9.6], ['fae_bloom_violet', 9.6, 17.6],
     ['fae_mushroom', 9.7, -2.6], ['fae_mushroom', -2.7, 9.4], ['fae_mushroom', 15.4, 3.4], ['fae_mushroom', 3.4, 15.4]].forEach((q, i) => prop(q[0], q[1], q[2], { face: i * 67, noLight: i > 12 ? undefined : true }));
    /* drifts of flowers and pale caps along the wood's edge, one colour a drift */
    [['fae_flower_pink', -3.4, 3.2], ['fae_toadstool', 2.4, -3.6], ['fae_flower_gold', 9.2, -2.2], ['fae_toadstool', 13.6, -2.4], ['fae_flower_violet', 16.2, 4.8], ['fae_toadstool', 16.6, 8.4], ['fae_flower_blue', 15.6, 13.2], ['fae_toadstool', 9.4, 16.2], ['fae_flower_pink', 5.2, 16.4], ['fae_toadstool', 0.6, 15.6], ['fae_flower_violet', -2.6, 11.4], ['fae_toadstool', -4.6, 6.8]].forEach(([k, x, y], i) =>
        [[0, 0, 1], [0.55, 0.25, 0.7], [-0.4, 0.45, 0.8], [0.2, -0.55, 0.6], [-0.6, -0.2, 0.55], [0.75, -0.35, 0.45]].forEach((q, n) => { const a = i * 1.1, c = Math.cos(a), t = Math.sin(a); prop(k, x + 1.6 * (q[0] * c - q[1] * t), y + 1.6 * (q[0] * t + q[1] * c), { h: r2((k === 'fae_toadstool' ? 1.7 : 2.4) * q[2]), face: (i * 71 + n * 97) % 360, noLight: true, noBlock: true }); }));
    [['fallen_log', 15.2, 10.6, 70], ['stump', 4.4, 14.4, 0], ['meshy_stump', 10.6, -1.8, 40], ['leafy_bush', 14.8, 1.9, 0], ['leafy_bush', -1.7, 12.2, 90], ['leafy_bush', 8.4, 14.7, 30], ['leafy_bush', 11.9, -2.1, 60], ['ancient_well', -3.2, 13.6, 0], ['signpost', 14.4, -0.9, 250],
     ['rabbit', 14.4, 8.6, 260], ['hedgehog', 4.9, -1.2, 180], ['fox', -2.6, 7.6, 100], ['deer', 9.4, -3.4, 200]].forEach(q => prop(q[0], q[1], q[2], { face: q[3] }));
    [['butterfly', 3.6, 6.2], ['blue_morpho', 9.2, 5.1], ['luna_moth', 5.4, 9.2], ['monarch', 10.6, 9.6]].forEach((q, i) => prop(q[0], q[1], q[2], { floor: true, y: 1.6 + (i % 2) * 0.4, face: i * 90, noBlock: true }));

    /* the knolls: a crown of standing stones and crystals on the brow outside the board, flowers down the slope */
    [['menhir', -0.35, 5.2, 2.8], ['menhir', -0.75, 6.4, 3.4], ['menhir', -0.35, 7.4, 2.5]].forEach((q, i) => both(q[0], q[1], q[2], { h: q[3], face: 80 + i * 20 }));
    [['meshy_crystal_shards', -0.2, 6.0, 1.7], ['meshy_crystal_shards', -0.6, 5.6, 1.2], ['fae_toadstool', -0.3, 6.9, 1.3], ['fae_flower_small_pink', 1.05, 4.2, 0.9], ['fae_flower_small_pink', 1.5, 4.05, 0.8], ['fae_flower_small_violet', 0.95, 7.95, 0.9], ['fae_flower_small_violet', 0.5, 8.05, 0.8],
     ['fae_flower_small_blue', 2.05, 5.05, 0.8], ['woods_glowcap', 2.0, 7.0, 0.7], ['woods_glowcap', 1.95, 5.95, 0.6], ['fern', 0.95, 5.05, 0.9], ['fern', 0.1, 4.05, 1]].forEach((q, i) => deco(q[0], q[1], q[2], { h: q[3], face: i * 47 }));

    /* ── THE GLADE: the open ground round the board, one wandering curve, the trail leaving it south-west and north-east ── */
    const edge = a => { const nw = Math.cos(a + 3 * Math.PI / 4); return 13 + 0.9 * Math.sin(3 * a + 0.7) + 0.6 * Math.sin(5 * a + 2) + (nw > 0 ? 4.2 * nw ** 6 : 0); };   // squares from the middle; the oak's bay in the north-west
    const TRAIL = [[-86, 47], [-58, 45], [-37, 37], [-19.5, 18.5], [-13, 9.5], [-7, 6]], TR2 = TRAIL.map(q => [-q[0], -q[1]]);
    const dist = (x, z, L) => { let d = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(x - ax - ux * t, z - az - uz * t)); } return d; };
    const trail = (x, z) => Math.min(dist(x, z, TRAIL), dist(x, z, TR2));
    const open = (x, z) => Math.hypot(x, z) / Q < edge(Math.atan2(z, x)) || trail(x, z) < 6;
    for (let j = 0; j < N; j++) { let i0 = -1; for (let i = 0; i <= N; i++) { const on = i < N && open((i + 0.5) * Q - HALF, (j + 0.5) * Q - HALF); if (on && i0 < 0) i0 = i; if (!on && i0 >= 0) { F.push({ k: 'space', x: r2((i0 + i) / 2 * Q - HALF), z: r2((j + 0.5) * Q - HALF), w: r2((i - i0) * Q), d: Q }); i0 = -1; } } }

    /* ── THE SHEETS: the dark fairy grass, the trodden trail, leaves under the wood's edge ── */
    const PAL = ['grass_dark_fantasy', 'dirt_2', 'leaves_3', 'grass_2'], PN = N * 2, paint = Buffer.alloc(PN * PN), wob = (x, z) => Math.sin(x * 0.55 + z * 0.3) * 0.5 + Math.sin(z * 0.8 - x * 0.2) * 0.4;
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const x = (i + 0.5) * Q / 2 - HALF, z = (j + 0.5) * Q / 2 - HALF, d = Math.hypot(x, z) / Q - edge(Math.atan2(z, x)); paint[j * PN + i] = trail(x, z) < 2.3 + wob(x, z) && Math.hypot(x, z) > RING + 1 ? 2 : d > -0.9 + wob(z, x) * 0.6 ? 3 : Math.min(Math.hypot(x - m(0.7), z - m(6.1)), Math.hypot(x + m(0.7), z + m(6.1))) < 9 + wob(x, z) ? 4 : 1; }

    const out = Buffer.alloc(N * N, 3), tall = Buffer.alloc(N * N), clear = Buffer.alloc(N * N), pad = (N - S) / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { out[(y + pad) * N + x + pad] = 0; clear[(y + pad) * N + x + pad] = 1; }
    SOLID.forEach(([c, x, y]) => [[x, y], [S - 1 - x, S - 1 - y]].forEach(q => { const k = (q[1] + pad) * N + q[0] + pad; out[k] = 3; tall[k] = Math.round(TOP[c] * 4); }));
    const grid = d => ({ res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: d.toString('base64') });
    const poly = []; for (let i = 0; i < 40; i++) { const a = i * Math.PI / 20, r = (edge(a) - 0.3) * Q; poly.push([r2(Math.cos(a) * r), r2(Math.sin(a) * r)]); }

    F.push({ k: 'arch', id: 'pvpff:look', x: 0, z: 0, rot: 0, y: 0, parts });
    const shell = JSON.parse(JSON.stringify(src.shell)), wood = ['fae_cap', 'tree_3', 'fae_bloom_tree_pink', 'fae_cap_2', 'tree', 'tree_2', 'fae_cap', 'tree_3', 'fae_bloom_tree', 'fae_cap_2', 'tree', 'tree_2', 'tree_3', 'fae_bloom_tree_violet', 'tree', 'tree_2'];   // the story forest's own mix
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
