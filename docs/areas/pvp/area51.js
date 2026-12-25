/* docs/areas/pvp/area51.js: AREA 51, the lane map (13 x 13): Runway 33, a team at each threshold, Hangar 18's doors on the west, the tower behind team 2,
   the saucer's crater behind team 1.
   Build: node bake-pvp-map.js docs/areas/pvp/area51.js     Notes: docs/notes/areas-complexes.md "AREA 51, THE PVP MAP"
   The story base's runway runs east to west past an empty apron, so nothing is cut: the base's own buildings, vehicles, signs, lights and ground sheets
   are set down again round the plan below (`take()` reads each building out of the story room, so a rebuilt one reaches this map on the next bake).
   A change to the board = a change to BOARD first; the baker refuses it when one side gets more than the other. */
'use strict';
const { loadGameData } = require('../../../load-data.js');

/* THE PLAN, north at the top. J = a fighter jet, K = a jeep, D = fuel drums, C = freight (all solid), 0 / 1 / 2 = levels of 1.75 m. The same turned half round.
   1 / 2 = the two ammunition bunkers: round banks of earth with a sandbag nest on top. */
const BOARD = [
    '0000000000000',
    'JJ00000000000',
    'JJJJ00000D000',
    'JJ00KK0000110',
    '0000000001221',
    '00000000C1221',
    '0110000000110',
    '1221C00000000',
    '1221000000000',
    '0110000KK00JJ',
    '000D00000JJJJ',
    '00000000000JJ',
    '0000000000000'
];
const SOLID = { J: 3.5, K: 2.25, C: 2.5, D: 1.5 };   // how tall each solid square stands to a shot or a sight line, metres
const S = 13, PAD = 18, N = S + 2 * PAD, Q = 3.5, HALF = N * Q / 2;
const RW = 8.75;                                     // the runway's half width: five squares

function base(room) {
    const T = loadGameData({ quiet: true }).DOOR_HQ.rooms.site_prebuilt_area51_desert.terrain, F0 = T.features, F = [], P = [], M = [];
    const c = i => (i - 6) * Q, r2 = v => Math.round(v * 100) / 100, clone = o => JSON.parse(JSON.stringify(o));
    const p = (key, x, z, o) => P.push(Object.assign({ key, x: r2(x), z: r2(z) }, o));
    const both = (key, x, z, o) => { p(key, x, z, o); p(key, -x, -z, Object.assign({}, o, { face: (((o && o.face) || 0) + 180) % 360 })); };
    const look = (id, x, z, parts, o) => F.push(Object.assign({ k: 'arch', id: 'a51:' + id, x: r2(x), z: r2(z), rot: 0, y: 0, parts, cast: true }, o));
    const line = (x0, z0, x1, z1, w, color) => M.push({ k: 'line', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), w, color });
    const WHITE = 0xf0f0f0, YEL = 0xe8c020, STEEL = 0x3e4446, CONC = 'urban:ConcretePanels1a', SLAB = 'urban:ConcreteSlab2a', RIB = 'urban:MetalWallRibbed1a', TAN = 0xd2c19a;
    /* a story building, moved: its look (the roofs stay on in a fight), its solid shut */
    const take = (id, x, z, rot) => {
        const b = F0.find(f => f.id === 'des:' + id), L = F0.find(f => f.id === 'des:' + id + ':look');
        const parts = clone(L.parts).filter(q => !(q.roof && q.top === false && q.under)); parts.forEach(q => { delete q.roof; });
        const h = parts.find(q => q.hole); if (h) { const [hx, w, hh] = h.hole; parts.push({ s: 'box', p: [hx, 0, b.d / 2 - 0.1], size: [w, hh, 0.1], key: RIB, tint: 0x6a7278 }); }
        F.push({ k: 'texbuilding', id: 'a51:' + id, seed: 1, x, z, w: b.w, d: b.d, rot, storeys: b.storeys, h: b.h, skin: false, hollow: false });
        look(id + ':look', x, z, parts, { rot });
    };

    /* ── THE BUNKERS: 4 x 4 squares with the corners off, a round bank and a round top ── */
    for (const s of [1, -1]) {
        const x = s * c(1.5), z = s * c(7.5), id = s > 0 ? 'w' : 'e';
        F.push({ k: 'plateau', id: 'a51:bank_' + id, x, z, r: 6.95, h: 1.75, edge: 1.35 }, { k: 'plateau', id: 'a51:top_' + id, x, z, r: 4.35, h: 3.5, edge: 0.95 });
        /* the bunker's mouth: two splayed wing walls, a steel door, its number, facing its own team */
        const a = [];
        a.push({ s: 'box', p: [0, 0, 6.3], size: [3.3, 1.7, 1.3], key: CONC, tint: TAN, uv: [3.5, 3.5], gain: 1.3 }, { s: 'box', p: [0, 1.62, 6.35], size: [3.7, 0.16, 1.6], key: SLAB, tint: 0xb8b0a0 });
        a.push({ s: 'box', p: [0, 0, 6.97], size: [1.7, 1.4, 0.08], key: RIB, tint: 0x66744e }, { s: 'box', p: [0, 0, 7.02], size: [0.06, 1.4, 0.05], tint: STEEL });
        for (const q of [-1, 1]) a.push({ s: 'box', p: [q * 1.25, 0.95, 6.98], size: [0.28, 0.16, 0.1], tint: 0xff3020, glow: 1 });
        a.push({ s: 'quad', p: [0, 1.5, 7.17], size: [2.6, 0.26], key: 'txt:' + (s > 0 ? 'MAGAZINE 4' : 'MAGAZINE 7') + '|#f0f0e8|#3a4630|10||stencil', uv: 'fit', kind: 'wall' });
        look('mouth_' + id, x, z, a, { rot: s > 0 ? 0 : 180 });
        /* the nest on top: sandbags round the rim, open toward the runway */
        for (let k = 0; k < 8; k++) { const t = (52 + k * 36.6) * Math.PI / 180, dx = s * 3.25 * Math.cos(t), dz = s * 3.25 * Math.sin(t); p('meshy_sandbags', x + dx, z + dz, { face: Math.round((Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360), y: 3.47, floor: true, h: 0.62 }); }
    }
    /* ── THE JETS: rolled out nose to the runway, one a side ── */
    p('mil_f22', -21.6, c(2), { face: 90 }); p('mil_f15', 21.6, c(10), { face: 270 });
    /* ── THE COVER, one thing on each solid run of the plan ── */
    both('military_jeep', c(4.5), c(3), { face: 90, span: 5.4 });
    { const x = c(4), z = c(7), put = (dx, dz, y, key, f, h) => both(key, x + dx, z + dz, { y, face: f, h, floor: true });
      put(-0.75, -0.7, 0, 'psx_wooden_crate_2', 4, 1.35); put(0.75, -0.72, 0, 'psx_wooden_crate_4', -5, 1.35); put(-0.72, 0.75, 0, 'psx_wooden_crate_4', 8, 1.35); put(0.78, 0.74, 0, 'psx_wooden_crate_2', 0, 1.35); put(-0.1, 0, 1.35, 'psx_wooden_crate_2', 17, 1.15); }
    { const x = c(3), z = c(10); [[-0.8, -0.8], [0.15, -0.9], [1.0, -0.55], [-0.95, 0.2], [0, 0.05], [0.95, 0.45], [-0.5, 1.0], [0.45, 1.0]].forEach((q, i) => both(i % 3 === 1 ? 'radiation_drum' : 'con_fuel_barrel_0' + (1 + i % 4), x + q[0], z + q[1], { h: 1.35, face: i * 40 })); }

    /* ── RUNWAY 33 / 15: the paint and the lamps, past the board to both ends of the base ── */
    for (const s of [-1, 1]) line(s * 8.1, -78, s * 8.1, 64, 0.35, WHITE);
    for (const z of [-73.5, -63, -52.5, -42, 0, 42, 52.5]) line(0, z - 2.8, 0, z + 2.8, 0.5, WHITE);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const q of [-1, 1]) line(q * (1.5 + i * 1.75), s * 24.5, q * (1.5 + i * 1.75), s * 32, 0.85, WHITE);   // the piano keys, just behind each start
    look('numbers', 0, 0, [{ s: 'quad', flat: true, p: [0, 0.05, 12.2], size: [6.6, 4.6], ry: 0, key: 'txt:33|#f0f0f0||1.5||stencil', uv: 'fit', kind: 'over' }, { s: 'quad', flat: true, p: [0, 0.05, -12.2], size: [6.6, 4.6], ry: 180, key: 'txt:15|#f0f0f0||1.5||stencil', uv: 'fit', kind: 'over' }], { cast: false });
    { const a = [], lamp = (x, z, tint) => a.push({ s: 'cyl', p: [x, 0, z], r: 0.16, h: 0.12, seg: 10, tint: 0x4a4e50 }, { s: 'dome', p: [x, 0.12, z], r: 0.13, h: 0.13, seg: 8, tint, glow: 1 });
      for (const q of [-1, 1]) { for (let z = -77; z <= 63; z += 7) lamp(q * 8.95, z, 0xfff6d8); for (let x = -7; x <= 7; x += 3.5) lamp(x, q * 33.4, q > 0 ? 0x40ff70 : 0xff3020); }
      look('lamps', 0, 0, a, { cast: false }); }
    /* the taxi line: a yellow curve off the runway to the big door */
    { const pt = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI / 2; pt.push([-26 + 26 * Math.cos(t), -31.25 + 26 * Math.sin(t)]); }
      for (let i = 1; i < pt.length; i++) line(pt[i - 1][0], pt[i - 1][1], pt[i][0], pt[i][1], 0.22, YEL); line(-26, -5.25, -42.8, -5.25, 0.22, YEL); }

    /* ── ROUND THE FIELD ── */
    take('hangar', -57, -5.25, 270);
    { const t = clone(F0.find(f => f.id === 'des:a51:tower')); t.parts.forEach(q => { delete q.roof; }); F.push(Object.assign(t, { id: 'a51:tower', x: -26, z: -46 })); F.push({ k: 'texbuilding', id: 'a51:tower:solid', seed: 1, x: -26, z: -46, w: 17.5, d: 10.5, rot: 0, storeys: 1, h: 3.5, skin: false, hollow: false }); }
    take('barracks_a', 33.25, -56, 0); take('barracks_b', 50.75, -56, 0); take('mess', 71, -54, 0);
    take('radome', -47.25, 40, 90); take('radar', -64, 38, 90); take('wt_gate', 29.75, -35, 0); take('wt_e', 57.75, 8.75, 0); take('wt_ne', -33.25, 54.25, 0);
    { F.push({ k: 'dip', x: 26, z: 50, r: 13, h: 2.4 }); p('saucer_lg', 26, 50, { y: -2.2, span: 11, face: 20 }); look('craterglow', 26, 50, [{ s: 'cyl', p: [0, 0.05, 0], r: 4, h: 0.04, seg: 24, tint: 4173444, glow: 0.7 }], { cast: false });
      for (let k = 0; k < 7; k++) { const t = k * 51 * Math.PI / 180; p('traffic_cone', 26 + 14.5 * Math.cos(t), 50 + 14.5 * Math.sin(t)); }
      p('followspot', 12.5, 45, { face: 110 }); p('followspot', 40, 43, { face: 230 }); p('film_camera', 13, 49, { face: 90 }); p('radiation_sign', 22, 35.8, { face: 0 }); p('radiation_drum', 17, 38.6); p('radiation_drum', 17.8, 39.3); p('burnt_tree', 38, 60, { face: 40 }); p('hullplate', 40, 52, { face: 200 }); }
    p('mil_ch53', 49, -14, { face: 250 }); p('mil_ah64', 38.5, 24.5, { face: 300 }); p('helicopter', -36, 20, { face: 60 });
    p('radar_antenna', -60, 56, { face: 30 }); p('dish_big', -74, 56, { face: 45 });
    p('fire_truck', -34, -28, { face: 120 }); p('car_truck', -35.5, 5, { face: 20 }); p('car_truck', -36.5, 10, { face: 12 }); p('aircraft_tug', -31.5, -9.6, { face: 90 }); p('maintenance_stairs', -26.5, -9.2, { face: 180 }); p('missile_cart', 28.5, 20, { face: 200 }); p('jet_engine_stand', -40, -22, { face: 70 });
    p('mil_m3', 31, -21, { face: 250 }); p('military_tank', 34, 3.5, { face: 270 }); p('windsock', 13.5, -38, { face: 160 }); p('windsock', -13.5, 38, { face: 340 });
    for (const q of [[13, -28], [-13, 28], [30, -28], [-30, 30], [-42, -24.5], [-42, 15]]) p('flood_mast', q[0], q[1]);
    p('flag_pole', -14, -40); p('wrapped_pallet', -29, 12, { face: 14 }); p('forklift', -31.5, 9.5, { face: 200 }); p('cable_drum', -27.5, 14.5); p('ind_container', 44, 6, { face: 12 });
    /* the fence across the north end (the mesas behind it are the desert's own far mountains) */
    for (const f of F0) if (f.k === 'arch' && f.id === 'des:a51:fence_n') { const q = clone(f); q.id = 'a51:fence_n'; q.x = -73.5; q.z = -73.5; F.push(q); }
    F.push({ k: 'wall', x0: -73.5, z0: -73.5, x1: 73.5, z1: -73.5, h: 2.6, t: 0.2, key: 'urban:MetalFenceChainlink1', rail: false });
    for (const q of [[-20, 60], [60, 36], [66, 60], [48, 70], [-72, 20], [68, -30], [-14, 72]]) p('wdes_cactus_1', q[0], q[1]);
    for (const q of [[12, 36], [-24, 34], [45, 32], [24, -40]]) p('tumbleweed', q[0], q[1]);
    for (const q of [[58, 24], [-52, 68], [6, 78], [70, 8]]) p('yucca', q[0], q[1]);

    /* ── THE GROUND: asphalt, the hangar's concrete apron in a long curve, dirt, dry lake (the story base's own sheets), one value every 1.75 m ── */
    const pal = T.paint.pal.map(k => k === SLAB ? 'urban:ConcretePrecast1a' : k), ix = k => pal.indexOf(k) + 1, ROAD = ix('urban:RoadGeneric1a'), CON = ix('urban:ConcretePrecast1a'), DIRT = ix('dirt_2'), WASTE = ix('wasteland'), DUST = ix('dirt_4'), R = 1.75, n = N * 2, D = Buffer.alloc(n * n);
    const wob = (x, z) => 2.6 * Math.sin(x * 0.11 + z * 0.07) + 1.8 * Math.sin(z * 0.19 - x * 0.05);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * R - HALF, z = (j + 0.5) * R - HALF; let v = 0, w = wob(x, z);
        if (Math.abs(x) + w < 19 && z > -78 && z < 64) v = DIRT;                                                                        // the graded shoulders of the runway
        if (Math.hypot((x - 26) / 1, z - 50) + w * 0.5 < 19) v = WASTE;
        const apron = Math.max(Math.abs((x + 26) / 33), 0) ** 3 + Math.abs((z + 7) / 31) ** 3; if (x < 0 && apron < 1) v = CON;       // the hangar's apron: a rounded sweep of slabs
        if (Math.abs((x - 24) / 22) ** 3 + Math.abs((z - 12) / 21) ** 3 < 1 && x > 0) v = CON;                                          // the east hardstand
        if (Math.hypot(x - 49, z + 14) < 12) v = CON;
        for (const q of [1, -1]) if (Math.hypot(x - q * c(1.5), z - q * c(7.5)) < 8.2 + 0.25 * w) v = DUST;                               // the banks are earth, and spill a little of it on the slabs
        if (Math.abs(x) < RW && z > -80 && z < 66) v = ROAD;
        D[j * n + i] = v;
    }
    /* ── what is solid, and the ground no plant grows on ── */
    const out = Buffer.alloc(N * N), tall = Buffer.alloc(N * N), clear = Buffer.alloc(N * N), b64 = u => Buffer.from(u).toString('base64');
    BOARD.forEach((r, y) => [...r].forEach((q, x) => { if (!SOLID[q]) return; const k = (y + PAD) * N + x + PAD; out[k] = 3; tall[k] = Math.round(SOLID[q] * 4); }));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * Q - HALF, z = (j + 0.5) * Q - HALF; if (Math.hypot(x / 60, z / 72) < 1) clear[j * N + i] = 1; }
    const grid = d => ({ res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(d) });
    room.terrain = { oddField: true, seedOf: room.terrain.seedOf, res: 0.875, floor: 'desert', cliff: T.cliff, path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, edges: room.terrain.edges, marks: M, features: F,
        paint: { pal, t: 'u8', res: R, x0: -HALF + R / 2, z0: -HALF + R / 2, nx: n, nz: n, d: b64(D) }, keepClear: grid(clear), fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C: Q, d: b64(out), top: b64(tall) } };
    room.shell.openLight = 1.7; room.shell.mood = Object.assign({}, room.shell.mood, { ambient: 1 });   // the battle view draws the base near black without them
    room.props = P; room.sub = 'THE DESERT · RUNWAY 33';
}

module.exports = {
    id: 'pvp_area51', from: 'site_prebuilt_area51_desert', x: -19.25, z: 21,   // where it stands in the world: the middle of the story base's runway
    site: 'prebuilt_area51', S, layout: 'edge', pad: PAD, half: null, label: 'Area 51',
    drop: (row, kind) => kind !== 'zone',   // only the blowing dust comes along; the base is set down by base()
    edit: base
};
