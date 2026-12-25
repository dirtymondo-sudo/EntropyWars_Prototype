/* THE PVP MAP OF DISASTER CITY (2026-12-25): Hero Plaza, 13 x 13 with the teams in opposite corners. It takes the place of the old Downtown and The Strip.
   Everything ROUND the board is the story city itself: the towers, the shops, the avenue, the memorial, the paving, the street lamps, the trees and the street
   furniture are read out of `site_prebuilt_downtown_streets` on every bake (levelled to one height), so a rebuilt city reaches this map on the next run.
   The board is the round plaza below, laid here in circles about the star in the middle; the same turned half round.
     node bake-pvp-map.js docs/areas/pvp/disaster_city.js
   Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE PVP MAP". */
'use strict';
const id = 'pvp_disaster_city', from = 'site_prebuilt_downtown_streets', AT = { x: -36.75, z: 26.25 };   // the board's middle in the story city
const C = 3.5, L = 1.75, S = 13, N = 63, HALF = N * C / 2, r2 = v => Math.round(v * 100) / 100;

/* THE BOARD, its north half (the south half is its half turn). 1 2 = the round terrace and its dais, F = the curved fountain, H = a curved hedge bed, T = a round planter with a lamp mast, V = a car, K = a street stand */
const HALFB = ['2211.........',
               '2211.HH.K....',
               '111..........',
               '11.T...FF.VV.',
               '........FF...',
               '.H.......F...'];
const BOARD = HALFB.concat(['.H.........H.'], HALFB.slice().reverse().map(r => [...r].reverse().join('')));
const TALL = { F: 3.5, H: 1.75, T: 3.5, V: 1.75, K: 2.5 };   // how tall each solid square stands to a shot or a sight line, metres

const U = n => 'urban:' + n, MARBLE = 'marble_light', ALU = 'aluminium', DOOR = U('DoorStorefrontHalf1a');
const WHITE = 0xf6f1e4, CREAM = 0xe6dcc6, BLUE = 0x24488a, RED = 0xc23a34, STONE1 = 0xd6cebc, STONE2 = 0xb9b7b0, WATER = 0x3d9fd2;

function whole(src, sb) {
    const T = src.terrain, cat = sb.DOOR_HQ.catalogue, F = [], props = [], mv = o => { const q = JSON.parse(JSON.stringify(o)); [['x', 'z'], ['x0', 'z0'], ['x1', 'z1']].forEach(([a, b]) => { if (typeof q[a] === 'number') q[a] = r2(q[a] - AT.x); if (typeof q[b] === 'number') q[b] = r2(q[b] - AT.z); }); return q; };
    const board = (x, z, m) => Math.abs(x) < S * C / 2 + (m || 0) && Math.abs(z) < S * C / 2 + (m || 0), inRoom = o => typeof o.x === 'number' && Math.abs(o.x) < HALF - 2 && Math.abs(o.z) < HALF - 2;

    /* ── the city round the plaza ── */
    const houses = T.features.filter(f => f.k === 'texbuilding' && typeof f.x === 'number').map(mv).filter(inRoom);
    const indoors = (x, z) => houses.some(h => { const t = Math.abs(Math.round((h.rot || 0) / 90)) % 2, w = t ? h.d : h.w, d = t ? h.w : h.d; return Math.abs(x - h.x) < w / 2 - 0.05 && Math.abs(z - h.z) < d / 2 - 0.05; });
    const shut = row => {   // an open doorway of the walk-in story building gets its shop door (nobody goes in here)
        const add = []; row.parts.forEach(p => { if (!p.hole) return; const [hx, w, h] = p.hole, a = (+p.ry || 0) * Math.PI / 180; add.push({ s: 'quad', p: [r2(p.p[0] + hx * Math.cos(a)), p.p[1], r2(p.p[2] + hx * Math.sin(a))], size: [w, h], ry: p.ry || 0, key: DOOR, tint: 0xffffff, uv: 'fit', gain: 1.4, glow: 0.2 }); }); row.parts = row.parts.concat(add); return row; };
    const ruin = p => /^(cave_stone|cinder_block|concrete_pillar|crashed_car|crashed_car_2|brazier|warning_tape)$/.test(p.key) && p.x > -54 && p.x < -36 && p.z > 44 && p.z < 82;   // the story's collapsed house: its mound is not carried
    T.features.forEach(f0 => {
        const o = mv(f0); if (!inRoom(o)) return;
        if (o.k === 'tree') { if (!board(o.x, o.z, 0.5)) F.push(o); return; }
        if (o.k !== 'arch' || /:in$|^arch:H:plaza$/.test(o.id) || (board(o.x, o.z) && !/^arch:dc:beds/.test(o.id))) return;
        if (/^arch:dc:beds/.test(o.id)) { const p = o.parts.filter(q => !board(o.x + q.p[0], o.z + q.p[2], 0.6)); if (!p.length) return; o.parts = p; }
        o.id = 'pvp:' + o.id; delete o.y; o.parts.forEach(p => { delete p.roof; }); if (Math.max(...o.parts.map(p => (p.p ? p.p[1] : 0) + (p.h || (p.size ? p.size[1] : 0)))) > 16) o.cast = false; F.push(shut(o));   // no HIDE ROOFS out here; a tower throws no shadow (175 m of it would lay the whole board in the dark)
    });
    (src.props || []).forEach(p0 => { const p = mv(p0); if (!inRoom(p) || board(p.x, p.z, 0.4) || indoors(p.x, p.z) || ruin(p0)) return; delete p.id; if (cat[p.key + '_shut']) p.key += '_shut'; if (p.y > 12) { if (!/^hero_statue/.test(p.key)) return; } if (/^hero_statue/.test(p.key)) p.y = 0.55; props.push(p); });

    /* ── the ground: the city's own sheets, and under the board the round plaza ── */
    const g = T.paint, a = Buffer.from(g.d, 'base64'), pal = g.pal.slice(), sheet = k => { let i = pal.indexOf(k); if (i < 0) i = pal.push(k) - 1; return i + 1; };
    const M = 2 * N, PR = C / 2, P0 = r2(-HALF + PR / 2), paint = Buffer.alloc(M * M), WALK = sheet(U('ConcreteHexagons1a')), SLAB = sheet(U('ConcreteSlab2a'));
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = P0 + i * PR, z = P0 + j * PR, gi = Math.round((x + AT.x - g.x0) / g.res), gj = Math.round((z + AT.z - g.z0) / g.res), r = Math.hypot(x, z) / C;
        let v = gi < 0 || gj < 0 || gi >= g.nx || gj >= g.nz ? 0 : a[gj * g.nx + gi]; if (board(x, z)) v = r < 8.7 ? SLAB : WALK; paint[j * M + i] = v; }

    /* ── THE PLAZA ── */
    const at = (x, y) => BOARD[y][x], c = i => r2((i - 6) * C), out = Buffer.alloc(N * N), tall = Buffer.alloc(N * N), PAD = (N - S) / 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const q = at(x, y), k = (y + PAD) * N + x + PAD; if (TALL[q]) { out[k] = 3; tall[k] = Math.round(TALL[q] * 4); } if (q === '1' || q === '2') F.push({ k: 'plateau', id: `pvp:deck${x}_${y}`, x: c(x), z: c(y), w: C, d: C, h: q * L, edge: 0.05, bld: { skin: false } }); }
    const P = [], put = o => { P.push(o); return o; }, both = f => { f(0); f(180); };
    const ang = (r, d) => [r2(r * C * Math.sin(d * Math.PI / 180)), r2(-r * C * Math.cos(d * Math.PI / 180))];   // d = degrees from north, clockwise; r in squares
    const line = (r, d0, d1, n) => Array.from({ length: n + 1 }, (_, i) => { const d = d0 + (d1 - d0) * i / n, p = ang(r, d), q = ang(1 / C, d); return [p[0], p[1], Math.sin(d * Math.PI / 180), -Math.cos(d * Math.PI / 180), q].slice(0, 4).map(v => Math.round(v * 1000) / 1000); });
    /* a section carried along a circle: prof = [[out, up] ...] in metres from radius r */
    const sweep = (r, d0, d1, prof, keys, tints, x) => put(Object.assign({ s: 'sweep', p: [0, 0, 0], path: line(r, d0, d1, Math.max(6, Math.round(Math.abs(d1 - d0) / 4))), prof, keys, tints, ud: r2(r * C), key: MARBLE, uv: 3.5, ds: true, gain: 1.4, glow: 0.16 }, x || {}));
    const cyl = (x, y, z, r, h, key, tint, o) => put(Object.assign({ s: 'cyl', p: [r2(x), y, r2(z)], r, h, seg: 20, tint, gain: 1.4, glow: 0.16 }, key ? { key } : {}, o || {}));
    const box = (x, y, z, w, h, d, key, tint, o) => put(Object.assign({ s: 'box', p: [r2(x), y, r2(z)], size: [w, h, d], tint, gain: 1.4, glow: 0.16 }, key ? { key } : {}, o || {}));
    const flat = (r0, r1, d0, d1, y, key, tint) => sweep(0, d0, d1, [[r0 * C, y], [r1 * C, y]], [key], [tint], { ud: r2((r0 + r1) / 2 * C) });

    /* the paving: rings and spokes about the middle, the star in it */
    flat(2.42, 2.62, 0, 360, 0.03, MARBLE, 0xd8b45a); flat(1.98, 2.42, 0, 360, 0.025, MARBLE, WHITE); flat(4.3, 4.42, 0, 360, 0.025, MARBLE, 0x9fb0c8); flat(5.86, 6.0, 0, 360, 0.025, MARBLE, 0xd8b45a);
    for (let i = 0; i < 24; i++) { const d = i * 15 + 7.5; flat(2.62, 4.3, d, d + 15, 0.018, MARBLE, i % 2 ? STONE1 : STONE2); flat(4.42, 5.86, d, d + 15, 0.018, MARBLE, i % 2 ? STONE2 : STONE1); flat(2.62, 5.86, d - 0.3, d + 0.3, 0.022, MARBLE, 0x8597b4); }
    flat(0, 1.98, 0, 360, 0.02, MARBLE, 0x3f66ac);
    for (let i = 0; i < 5; i++) { const t = ang(1.85, i * 72), l = ang(0.72, i * 72 - 36), r = ang(0.72, i * 72 + 36); put({ s: 'poly', p: [0, 0.025, 0], pts: [[0, 0], l, t], h: 0.02, key: MARBLE, tint: WHITE, gain: 1.4, glow: 0.2 }); put({ s: 'poly', p: [0, 0.025, 0], pts: [[0, 0], t, r], h: 0.02, key: MARBLE, tint: CREAM, gain: 1.4, glow: 0.2 }); }

    both(D => {
        const A = (r, d) => ang(r, d + D), sw = (r, d0, d1, prof, keys, tints, x) => sweep(r, d0 + D, d1 + D, prof, keys, tints, x);
        /* the round terrace in the free corner: a marble stage of 1.75 m whose front is cut into seats, a round dais of 1.75 m on it, a stair up each */
        const riser = y => [[0, y], [0, y + 0.5], [0.28, y + 0.5], [0.28, y + 1.0], [0.56, y + 1.0], [0.56, y + L - 0.12], [0.44, y + L - 0.12], [0.44, y + L + 0.06]], RT = [CREAM, WHITE, CREAM, WHITE, CREAM, WHITE, 0xd8b45a];
        sw(5.07, -69, -21, riser(0).concat([[3.72 * C, L + 0.06], [3.72 * C, 0]]), null, RT.concat([STONE1, CREAM]));
        [-69, -21].forEach(d => { const p = A(7.02, d); box(p[0], 0, p[1], 3.5 * C, L + 0.05, 0.3, MARBLE, CREAM, { ry: d + D - 90 }); });
        const DC = [c(0.4) * (D ? -1 : 1), c(0.4) * (D ? -1 : 1)]; { const R = 1.62 * C, pr = riser(L).map(([a, y]) => [R - a, y]).concat([[0, 2 * L + 0.06]]);
            const ring = Array.from({ length: 49 }, (_, i) => { const t = i / 48 * 2 * Math.PI; return [r2(DC[0]), r2(DC[1]), Math.round(Math.sin(t) * 1000) / 1000, Math.round(-Math.cos(t) * 1000) / 1000]; });
            put({ s: 'sweep', p: [0, 0, 0], path: ring, ud: R, prof: pr, tints: RT.concat([STONE2]), key: MARBLE, uv: 3.5, ds: true, gain: 1.4, glow: 0.16 });
            cyl(DC[0], 2 * L + 0.065, DC[1], 1.12 * C, 0.012, MARBLE, 0xd8b45a, { seg: 40, ri: 1.05 * C }); }
        { const q = Math.SQRT1_2 * (D ? -1 : 1), step = (R0, y, base) => { for (let i = 0; i < 6; i++) { const m = R0 - 0.3 + 0.26 * i + (i === 5 ? 0.42 : 0); box(-q * m, y, -q * m, 3.4, r2((i + 1) * L / 6 + (i === 5 ? 0.05 : 0)), i === 5 ? 1.12 : 0.28, MARBLE, i % 2 ? WHITE : CREAM, { ry: -45 }); } };
            step(4.72 * C, 0); step(Math.hypot(DC[0], DC[1]) - 1.86 * C, L); }
        /* the colonnade of the story plaza behind the terrace, on its own circle */
        if (!D) { const n = 9, r = 9.25; for (let i = 0; i < n; i++) { const p = A(r, -45 + (i - 4) * 6.6); cyl(p[0], 0, p[1], 0.62, 8.4, MARBLE, WHITE); cyl(p[0], 0, p[1], 0.9, 0.5, MARBLE, CREAM); cyl(p[0], 8.05, p[1], 0.85, 0.35, MARBLE, WHITE); }
        sw(r, -75, -15, [[-1.1, 8.4], [-1.1, 9.5], [-1.4, 9.5], [-1.4, 9.8], [1.4, 9.8], [1.4, 9.5], [1.1, 9.5], [1.1, 8.4], [-1.1, 8.4]], null, [WHITE, CREAM, 0xd8b45a, WHITE, 0xd8b45a, CREAM, WHITE, CREAM]); }
        else {   // the near corner stays low, so the board is never hidden from the camera: a balustrade on the same circle and the plaza's three flags
            sw(8.85, -69, -21, [[-0.3, 0], [-0.3, 4.35], [-0.45, 4.35], [-0.45, 4.6], [0.45, 4.6], [0.45, 4.35], [0.3, 4.35], [0.3, 0]], null, [CREAM, WHITE, WHITE, WHITE, WHITE, WHITE, CREAM]);
            [-66, -45, -24].forEach((d, i) => { const p = A(9.1, d); cyl(p[0], 0, p[1], 0.7, 0.8, MARBLE, CREAM); cyl(p[0], 0.8, p[1], 0.1, 11, ALU, 0xffffff, { seg: 6 }); box(p[0] + 1.35, 10, p[1], 2.5, 1.6, 0.05, 'mark:flag:dc', 0xffffff, { ds: true }); });
        }
        /* the fountain: a basin along the circle between a team and the middle */
        const f0 = 14, f1 = 76, W = 0.52 * C;
        sw(3.27, f0, f1, [[-W, 0], [-W, 0.85], [-W + 0.4, 0.85], [-W + 0.4, 0.55], [W - 0.4, 0.55], [W - 0.4, 0.85], [W, 0.85], [W, 0]], [MARBLE, MARBLE, MARBLE, false, MARBLE, MARBLE, MARBLE], [CREAM, WHITE, CREAM, null, CREAM, WHITE, CREAM]);
        sw(3.27, f0 + 0.5, f1 - 0.5, [[-W + 0.4, 0.62], [W - 0.4, 0.62]], [null], [WATER], { key: 'water', glow: 0.12, gain: 1 });
        [f0, f1].forEach(d => { const p = A(3.27, d); cyl(p[0], 0, p[1], r2(W * 0.98), 1.0, MARBLE, WHITE, { seg: 24 }); cyl(p[0], 1.0, p[1], r2(W * 0.62), 0.75, U('ConcreteUnderTiles1'), 0x7ca65a, { r2: 0.5, seg: 14 }); });
        { const p = A(3.27, 45); cyl(p[0], 0, p[1], 1.35, 2.1, MARBLE, WHITE, { seg: 24 }); cyl(p[0], 0, p[1], 1.6, 0.9, MARBLE, CREAM, { seg: 24 }); cyl(p[0], 2.1, p[1], 1.5, 0.25, MARBLE, 0xd8b45a, { seg: 24 });
          props.push({ key: D ? 'hero_statue_crossed' : 'hero_statue_landing', x: p[0], z: p[1], y: 2.35, face: D ? 45 : 225, h: 5.2 }); }
        [25, 35, 55, 65].forEach(d => { const p = A(3.27, d); cyl(p[0], 0.6, p[1], 0.16, 1.9, null, 0xd8f2ff, { r2: 0.05, seg: 8, glow: 0.6 }); cyl(p[0], 0.6, p[1], 0.7, 0.35, null, 0xe8f8ff, { r2: 0.15, seg: 10, glow: 0.5 }); });
        /* the curved hedge beds */
        [[-13.5, 2, 5.05], [268, 283.5, 5.05]].forEach(([d0, d1, rr]) => { const w = 0.36 * C;
            sw(rr, d0, d1, [[-w, 0], [-w, 0.6], [w, 0.6], [w, 0]], null, [CREAM, WHITE, CREAM]);
            sw(rr, d0 + 0.8, d1 - 0.8, [[-w + 0.3, 0.6], [-w + 0.24, 1.35], [-w + 0.5, 1.65], [w - 0.5, 1.65], [w - 0.24, 1.35], [w - 0.3, 0.6]], ['leaves_3', 'leaves_3', 'leaves_3', 'leaves_3', 'leaves_3'], [0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff], { uv: 1.75 });
            [d0, d1].forEach(d => { const p = A(rr, d); cyl(p[0], 0, p[1], r2(w), 0.6, MARBLE, WHITE); cyl(p[0], 0.6, p[1], r2(w * 0.7), 1.0, 'leaves_3', 0xffffff, { r2: r2(w * 0.5), seg: 14 }); }); });
        /* the flower planter with its lamp mast */
        { const p = [c(3) * (D ? -1 : 1), c(3) * (D ? -1 : 1)]; cyl(p[0], 0, p[1], 1.55, 0.7, MARBLE, WHITE, { seg: 28 }); cyl(p[0], 0.7, p[1], 1.35, 0.5, 'leaves_3', 0xffffff, { r2: 0.9, seg: 20 }); cyl(p[0], 0.7, p[1], 0.16, 4.6, U('MetalPanel2a'), 0x2f5d50, { seg: 8 });
          [[0, 5.3, 0, 0.42], [0.85, 4.5, 0, 0.32], [-0.85, 4.5, 0, 0.32], [0, 4.5, 0.85, 0.32], [0, 4.5, -0.85, 0.32]].forEach(([x, y, z, r]) => { put({ s: 'cyl', p: [r2(p[0] + x), y, r2(p[1] + z)], r: r * 0.7, r2: r, h: r, seg: 12, tint: 0xfff0c8, glow: 0.9 }); put({ s: 'dome', p: [r2(p[0] + x), y + r, r2(p[1] + z)], r, h: r, seg: 12, tint: 0xfff0c8, glow: 0.9 }); });
          box(p[0], 4.35, p[1], 1.9, 0.1, 0.1, null, 0x2f5d50); box(p[0], 4.35, p[1], 0.1, 0.1, 1.9, null, 0x2f5d50); }
        /* the cars on the plaza, a yellow cab for one side and a police car for the other, and a street stand each */
        const s = D ? -1 : 1; props.push({ key: D ? 'car_cop' : 'car_taxi', x: r2(s * 15.75), z: r2(s * c(3)), face: D ? 278 : 98 });
        props.push({ key: D ? 'popcorn_cart' : 'hot_dog_stand', x: r2(s * c(8)), z: r2(s * c(1)), face: D ? 25 : 205 });
    });
    F.push({ k: 'arch', id: 'pvp:plaza', x: 0, z: 0, rot: 0, y: 0, parts: P });

    const clear = Buffer.alloc(N * N, 1), grid = d => ({ res: C, x0: -HALF, z0: -HALF, nx: N, nz: N, d: d.toString('base64') });
    const lamps = T.gen.lamps.map(mv).filter(q => inRoom(q) && !board(q.x, q.z, 0.3) && !(q.x * q.z > 0 && Math.hypot(q.x, q.z) < 9.7 * C)), shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, plate: { x: 0, z: r2(-HALF), y: 5 }, lights: [], openLight: 1.6 }); shell.mood = Object.assign({}, shell.mood, { ambient: 1 });
    F.push({ k: 'space', x: 0, z: 0, w: N * C, d: N * C });
    return { label: 'DISASTER CITY', sub: 'THE PVP BOARD · HERO PLAZA', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { oddField: true, seedOf: from, res: 1.75, floor: T.floor, cliff: T.cliff, path: T.path, floorTint: T.floorTint, noise: { amp: 0, scale: 9 }, backdrop: false,
            paint: { pal, t: 'u8', res: PR, x0: P0, z0: P0, nx: M, nz: M, d: paint.toString('base64') }, keepClear: grid(clear),
            fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C, d: out.toString('base64'), top: tall.toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 144, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['round'], lamps }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: c(1), z: c(11), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S, layout: 'corner', label: 'Disaster City', whole };
