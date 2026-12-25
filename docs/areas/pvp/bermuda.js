/* THE PVP MAP OF THE BERMUDA TRIANGLE (2026-12-25): the Sandbar, 13 x 13 with the teams in opposite corners. A tongue of sand winds from corner to corner
   through the shallows; two of Flight 19's planes lie in them at their real size, a dune
   behind each team, deep water in the two empty corners, the Maelstrom turning behind team 2. Laid whole (`whole`): everything is the rebuilt story Triangle's
   own (docs/areas/beach/districts/T.js); sky, clock, sand and water come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/bermuda.js
   Notes: docs/notes/areas-complexes.md "THE BERMUDA TRIANGLE, THE PVP MAP". */
'use strict';
const id = 'pvp_bermuda', from = 'site_prebuilt_bermuda_ow_triangle', AT = { x: 33.25, z: -15.75 };   // the story's Sandbar (for the sky's bearings)
const C = 3.5, N = 13, W = 49, O = 18;                 // the room is 49 squares a side, the board starts at square 18
/* . sand   ~ shallows   D deep   1 2 a dune   # a wreck, a rock, a palm (what stands there: below) */
const BOARD = [
    'DDD~~~#~~....',
    'DD~~#####....',
    'DD~~~~#~~....',
    'D~~~~~#~.#...',
    '~~~#~~.....11',
    '..~~....#..12',
    '11.........11'];
/* the south half is the north half turned round, never typed twice */
for (let y = 7; y < N; y++) BOARD[y] = BOARD[12 - y].split('').reverse().join('');
const PLANE = [[4, 1], [5, 1], [6, 1], [7, 1], [8, 1], [6, 0], [6, 2], [6, 3]], REEF = [[9, 3], [3, 4]], PALM = [[8, 5]];   // the north half's; the twins follow
const at = (x, y) => (BOARD[y] || '')[x];
const SAND = 0.3, WADE = -0.55, DEEP = -4.2, LV = 1.6;
const r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; };
const X = x => r2((x - N / 2) * C), Z = y => r2((y - N / 2) * C);      // a place on the board in squares (0 = its west / north edge) -> metres
const MAEL = { x: 44, z: -45, r: 17, deep: 10 };

/* off the board, in board squares: the sand runs on, islets, the reef's shallows, the open sea */
const BLOBS = [   // x, y, radius (squares), height
    [-2.5, 8, 3.6, SAND], [-3.6, 11, 3.2, SAND], [0, 14.2, 3, SAND], [-4.5, 6, 2.2, SAND + 1.6], [15.5, 5, 3.6, SAND], [16.6, 2, 2.8, SAND], [13.2, -1.4, 2.6, SAND], [17.4, 7, 2.2, SAND + 1.6],
    [-9, -5, 2.6, SAND], [20, 18, 2.8, SAND], [-12, 17, 2.4, SAND]];
const SHOAL = [[6.5, 6.5, 10.6], [-5, 9.5, 6.5], [18, 3.5, 6.5], [-9, -5, 4.4], [20, 18, 4.8], [-12, 17, 4.2]];
const cellH = (x, y) => {
    if (x >= 0 && y >= 0 && x < N && y < N) { const c = at(x, y); return c === 'D' ? DEEP : c === '1' ? SAND + LV : c === '2' ? SAND + 2 * LV : c === '~' ? WADE : c === '#' ? (WET[x + ',' + y] ? WADE : SAND) : SAND; }
    const px = x + 0.5, py = y + 0.5; let h = DEEP;
    SHOAL.forEach(([a, b, r]) => { if (Math.hypot(px - a, py - b) < r + 0.5 * Math.sin(px * 1.3) + 0.5 * Math.cos(py * 1.1)) h = Math.max(h, WADE); });
    /* the deep corners run on out to sea */
    const wob = 0.9 * Math.sin((px - py) * 0.95) + 0.5 * Math.sin((px - py) * 2.1 + 1);
    if ((px < 3.2 + wob - Math.max(0, py) && py < 3.6 && px > -6) || (px > 9.8 + wob + Math.max(0, 13 - py) && py > 9.4 && px < 19)) h = DEEP;
    BLOBS.forEach(([a, b, r, t]) => { const d = Math.hypot(px - a, (py - b) * 1.15) / (r + 0.35 * Math.sin(px * 2.1 + py)); if (d < 1) h = Math.max(h, t > 1 ? (d < 0.55 ? t : SAND) : t); });
    return h;
};
/* a solid square lies in the shallows when most of its open neighbours do */
const WET = {}; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) === '#') { let w = 0, s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = at(x + i, y + j); if (c === '~' || c === 'D') w++; else if (c && c !== '#') s++; } if (w > s) WET[x + ',' + y] = 1; }

function whole(src) {
    const F = [], props = [], H = {}, key = (x, y) => x + ',' + y, hc = (x, y) => { const k = key(x, y); return H[k] === undefined ? (H[k] = cellH(x, y)) : H[k]; };
    /* the ground: a square's own height at its middle, drawn into its neighbours' so every shore and dune is a curve */
    const kOf = (a, b) => Math.min(a, b) < -2 ? 2.6 : 1.3, mix = (a, b, t) => { const k = kOf(a, b), s = Math.max(0, Math.min(1, (t - 0.5) * k + 0.5)); return a + (b - a) * s * s * (3 - 2 * s) * 0.35 + (b - a) * s * 0.65; };
    const ground = (x, z) => {   // metres
        const u = x / C + N / 2 - 0.5, v = z / C + N / 2 - 0.5, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j;
        let h = mix(mix(hc(i, j), hc(i + 1, j), p), mix(hc(i, j + 1), hc(i + 1, j + 1), p), q);
        if (h > 0 && (x < -23 || x > 23 || z < -23 || z > 23)) h += 0.12 * Math.sin(x * 0.31) * Math.cos(z * 0.27);
        const d = Math.hypot(x - MAEL.x, z - MAEL.z), k = 1 - Math.min(1, d / (MAEL.r + 3)); if (k > 0) h = Math.min(h, -4.2 - (MAEL.deep + 1) * k);
        return h;
    };
    const R = 1.75, M = W * C / R, hw = W * C / 2, slope = Buffer.alloc(M * M * 8);
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => slope.writeInt16LE(Math.round(ground(-hw + (i + a) * R, -hw + (j + b) * R) * 100), (j * M + i) * 8 + k * 2));
    /* the squares something stands on */
    const out = new Uint8Array(W * W), top = new Uint8Array(W * W), TOP = { plane: 2, reef: 2.5, palm: 5 };
    const KIND = {}; const say = (k, l) => l.forEach(([x, y]) => { [[x, y], [12 - x, 12 - y]].forEach(([a, b]) => { if (at(a, b) !== '#') throw new Error(k + ' stands on ' + a + ',' + b + ', no # there'); KIND[key(a, b)] = k; }); });
    say('plane', PLANE); say('reef', REEF); say('palm', PALM);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (O + y) * W + O + x; if (at(x, y) !== '#') continue; if (!KIND[key(x, y)]) throw new Error('nothing stands on ' + x + ',' + y); out[i] = 3; top[i] = Math.round(TOP[KIND[key(x, y)]] * 4); }

    /* what stands there: places are board squares (0 = the board's west / north edge) */
    const P = (k, x, y, o) => { props.push(Object.assign({ key: k, x: X(x), z: Z(y) }, o || {})); }, L = (k, l, o) => l.forEach(([x, y, face, more]) => P(k, x, y, Object.assign({ face: face || 0 }, o || {}, more || {})));
    const tree = (x, y, h) => F.push({ k: 'tree', x: X(x), z: Z(y), kind: 'palm', h, r: 0.5 });
    const look = (n, x, y, parts) => F.push({ k: 'arch', id: 'pvp:bmd:' + n, x: X(x), z: Z(y), y: 0, rot: 0, parts });
    /* ── on the board ── */
    P('avenger_wreck', 6.5, 1.9, { face: 270, y: -0.8, span: 16.5 }); P('avenger_wreck', 6.5, 11.1, { face: 90, y: -0.8, span: 16.5 });
    P('deep_reef_dome', 9.5, 3.5, { face: 40, y: -0.5, h: 1.9 }); P('deep_reef_dome', 3.5, 9.5, { face: 220, y: -0.5, h: 1.9 });
    P('deep_reef_dome', 3.5, 4.5, { face: 120, y: -0.6, h: 2.2 }); P('deep_reef_dome', 9.5, 8.5, { face: 300, y: -0.6, h: 2.2 });
    tree(8.5, 5.5, 5.4); tree(4.5, 7.5, 5.0);
    /* ── team 1's island (west and south-west): the lookout on the dune, the castaways' camp, the jetty ── */
    P('timber_lookout', -4, 6.4, { face: 90 }); P('pirate_flag', -2.9, 5.6, { face: 40 }); P('thatched_hut', -2.6, 10.6, { face: 90 }); P('campfire', -1.2, 13.4); P('drying_fish', -3.9, 8.9, { face: 20 }); P('brass_telescope', -1.4, 8.4, { face: 60 });
    L('folding_chair', [[-0.7, 13.9, 220], [-1.8, 13.1, 70]]); L('wooden_barrel', [[-1.5, 11.9], [-1.3, 12.2]]); P('woven_baskets', -3.6, 12, { face: 30 }); P('sea_chest', 0.8, 13.7, { face: 340 }); P('lobster_traps', -4.4, 11.4, { face: 60 });
    [[-1.6, 6.9, 5.2], [-4.8, 9.7, 4.6], [-2.4, 13.7, 5.6], [1.8, 14.6, 4.4], [-5.6, 12.2, 5.0], [-0.8, 9.9, 4.2]].forEach(q => tree(...q)); L('tropical_bush', [[-3.3, 7.6, 40], [-1.2, 7.5, 150], [-3.4, 13.2, 80]]); L('banana_plant', [[-4.9, 7.8, 10]]); L('coconuts', [[-2, 7.3], [-2.9, 13.9]]);
    F.push({ k: 'deck', x0: X(-5.6), z0: Z(10.6), x1: X(-10.4), z1: Z(10.6), w: 3.5, y: 0.5 }); L('mooring_bollard', [[-7, 10.15], [-9.4, 10.15]]); P('skiff', -9.4, 11.6, { y: 0.32, face: 90 }); P('raft', -7.4, 9.4, { y: 0, face: 70 }); L('cave_torch', [[-5.7, 10], [0.2, 13.4]]);
    /* ── team 2's island (east and north-east): the lighthouse, the stores off the wreck ── */
    P('lighthouse', 16.6, 6.9); P('ship_anchor', 14.4, 3.4, { face: 140 }); P('torn_sail_mast', 11.4, -2, { face: 30, y: -0.3 }); P('rowboat', 14.2, -0.6, { face: 60 }); P('ship_cannon', 13.9, 1.2, { face: 250 });
    L('psx_wooden_crate_4', [[14.9, 4.5, 12], [15.3, 2.2, 60]]); L('wooden_barrel', [[15.1, 4.9], [14.2, 2.6], [15.6, 2.5]]); P('rope_coils', 14.6, 5.2, { face: 40 }); P('skull_pile', 13.6, 5.9, { face: 200 }); L('fallen_log', [[17, 4.2, 40]]); L('cave_torch', [[13.6, -0.9], [14.2, 6.6]]);
    [[14.4, 7.6, 5.0], [17.6, 5.2, 4.6], [17.4, 2.6, 5.4], [15.6, 0.6, 4.4], [18, 8, 4.8], [14, 4.2, 4.2]].forEach(q => tree(...q)); L('tropical_bush', [[15.6, 5.9, 20], [17.9, 6.5, 200], [16.6, 3.5, 100]]); L('banana_plant', [[18.3, 6.2, 60]]);
    /* ── the sand's own small life, clear of every square ── */
    L('seagull', [[-3, 8.2, 60], [13.6, 2, 210]]); L('ocean_crab', [[-1, 12.6, 40], [13.5, 3.6, 130]]); L('ocean_starfish', [[-0.6, 11.2, 20], [13.7, 0.2, 70]]); L('ocean_conch', [[1.4, 13.5, 100], [14.7, 6.2, 300]]); P('ocean_seal_resting', -9, -5, { face: 120 });
    /* ── the reef in the shallows, off the board ── */
    ['ocean_coral', 'ocean_coral_3', 'ocean_coral_6', 'coral_fan', 'coral_brain'].forEach((k, i) => F.push({ k: 'scatter', key: k, n: 5, x: X(6.5), z: Z(6.5), r: 34, seed: 11 + i * 7, sea: true }));
    P('deep_reef_dome', -3.6, 2.4, { face: 90, y: -0.6, h: 2.6 }); P('deep_reef_dome', 16.4, 11, { face: 10, y: -0.6, h: 2.6 }); P('deep_reef_dome', 8.4, -2.2, { face: 200, y: -0.7, h: 2.1 });
    P('avenger_wreck', -4.4, -0.6, { face: 250, y: -1.6, span: 16.5 }); P('avenger_wreck', 9.4, 18.4, { face: 20, y: -0.9, span: 16.5 });
    /* ── THE MAELSTROM (north-east): the funnel, sea stacks, red buoys, what it is taking down; a ghost ship on its rim, the only ship here (mondo: no ships on the board) ── */
    const mx = MAEL.x / C + N / 2, my = MAEL.z / C + N / 2, ring = (r, a) => [mx + r / C * Math.cos(a), my + r / C * Math.sin(a)];
    P('maelstrom', mx, my, { y: 0, hover: 0, span: 2 * MAEL.r, deep: MAEL.deep });
    [0.3, 1.45, 2.7, 3.6, 4.7, 5.6].forEach((a, i) => P('sea_buoy', ...ring(MAEL.r + 3.5, a), { y: 0.32 })); [[23, 0.9, 9], [26, 3.2, 7], [25, 4.2, 11], [27, 5.2, 8], [24, 6.0, 6]].forEach(([r, a, h], i) => P('ocean_rock_3', ...ring(r, a), { h, face: i * 80 }));
    P('ship_wreck', ...ring(16, 5.3), { y: -3, span: 30, face: 100 }); [['psx_wooden_crate_4', 11, 1.2, -1.6], ['wooden_barrel', 9.5, 2.1, -2.0], ['wooden_barrel', 13, 0.2, -1.1], ['psx_wooden_crate_5', 12.5, 5.3, -1.2]].forEach(([k, r, a, y], i) => P(k, ...ring(r, a), { y, hover: 0, face: i * 70 }));
    /* ── the Triangle's corner buoys, room 345 on their boards (T.js "THE CORNER BUOYS") ── */
    const RIB = 'urban:MetalWallRibbed1a', RED = 0xd8342c, WHITE = 0xffffff;
    [[-1.4, -2.2], [14.4, 15.2]].forEach(([x, y], i) => { const parts = [{ s: 'cyl', p: [0, -0.5, 0], r: 1.25, h: 1.1, key: RIB, tint: RED, seg: 12, uv: 1 }, { s: 'cyl', p: [0, 0.6, 0], r: 1, r2: 0.3, h: 2.4, key: RIB, tint: RED, seg: 12, uv: 1 }, { s: 'cyl', p: [0, 1.5, 0], r: 0.74, r2: 0.6, h: 0.45, tint: WHITE, seg: 12 }, { s: 'cyl', p: [0, 3, 0], r: 0.2, h: 0.3, tint: 0xffe27a, seg: 8, glow: 0.9 }, { s: 'box', p: [0, 3.4, 0], size: [1.5, 0.75, 0.08], ry: 45, tint: WHITE }];
        [45, 225].forEach(ry => { const a = ry * Math.PI / 180; parts.push({ s: 'quad', p: [r2(0.05 * Math.sin(a)), 3.45, r2(0.05 * Math.cos(a))], size: [1.3, 0.65], ry, key: 'txt:345|#1c1c20|#ffffff|2||stencil', uv: 'fit', kind: 'wall' }); }); look('buoy' + i, x, y, parts); });
    /* ── far out ── */
    P('palmisle', -15, -11, { y: -0.5, face: 40 }); P('palmisle', 26, 20, { y: -0.5, face: 200 }); [[-9.6, 1.4, 4], [22, 11.6, 5], [3, -7.4, 5], [9, 20, 4]].forEach(([x, y, h], i) => P('ocean_rock_3', x, y, { h, face: i * 100 }));

    /* ── the room ── */
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: r2(-hw), y: 5 }, lights: [] });
    shell.openLight = 1.22; shell.look.retro.tintAmount = 0.12;   // the storm's grey-green made the sand read as mud from a fight's height
    shell.sky.scenery = 'sea'; shell.sky.landmarks = [];
    const box = (m, k) => Object.assign({ x0: r2(MAEL.x - m), x1: r2(MAEL.x + m), z0: r2(MAEL.z - m), z1: r2(MAEL.z + m) }, k); shell.atmos = { kind: 'dust', tier: 'open', zones: [box(26, { kind: 'rain', n: 200 }), box(20, { kind: 'motes', color: 0xeaf6ff, n: 120, speed: 0.6 })] };
    const keep = new Uint8Array(W * W); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) keep[(O + y) * W + O + x] = 1;
    const b64 = u => Buffer.from(u).toString('base64');
    return { label: 'THE BERMUDA TRIANGLE', sub: 'THE PVP BOARD · THE SANDBAR', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: R, floor: 'desert', cliff: 'rocks_5', path: 'wood_planks', base: 0, noise: { amp: 0, scale: 9 }, crag: false, oddField: true, backdrop: false, outer: { m: 260, keep: 1, lift: -7 },
            sea: { y: 0, key: 'water', field: true, hole: { x: MAEL.x, z: MAEL.z, r: MAEL.r }, shade: { from: 0.9, to: 3.4 } },
            slope: { cells: { res: R, x0: -hw, z0: -hw, nx: M, nz: M, d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -hw, z0: -hw, C, d: b64(out), top: b64(top) },
            keepClear: { res: C, x0: -hw, z0: -hw, nx: W, nz: W, d: b64(keep) }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(11.5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'The Bermuda Triangle', site: 'prebuilt_bermuda', whole };
