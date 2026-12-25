/* docs/areas/pvp/skinwalker_ranch.js: SKINWALKER RANCH, the farmyard (13 x 13, the teams in opposite corners).
   Build: node bake-pvp-map.js docs/areas/pvp/skinwalker_ranch.js     Notes: docs/notes/areas-complexes.md "SKINWALKER RANCH, THE PVP MAP"
   The story ranch's yard is too bare and too uneven for a fair board, so nothing is cut: the ranch's own barn, farmhouse, corn, props and sheets are set
   down again on the plan below (`house()` reads the buildings out of the Estate each time, so a rebuilt barn reaches this map on the next bake).
   THE SHAPE: no square yard. The ground is one height function (`lift`): two round hills, a windmill on one, the grain silo on the other. The corn is the
   wall: every square that is not open (`yard`) is solid ground, planted by the game's own crop fields. The board is only what a fight reads of it. */
'use strict';
const { loadGameData } = require('../../../load-data.js');

/* THE PLAN, north at the top: C = standing corn, F = the round pen's fence, T = the tractor / the hay cart, H = a hay stack, W = the trough / the wood pile (all solid),
   0 / 1 / 2 = levels of 1.75 m. The same turned half round. The hills' numbers come from `lift` and are checked against this plan by the bake. */
const BOARD = [
    '2211000000000',
    '222100TT00000',
    '2221000000H00',
    '22110F0000000',
    '1110F0000W0CC',
    '000F00000000C',
    'C00000000000C',
    'C00000000F000',
    'CC0W0000F0111',
    '0000000F01122',
    '00H0000001222',
    '00000TT001222',
    '0000000001122'
];
const SOLID = { C: 2.4, F: 1.5, T: 2.4, H: 2.6, W: 1.5 };   // how tall each solid square stands to a shot or a sight line, metres
const S = 13, PAD = 18, N = S + 2 * PAD, Q = 3.5, HALF = N * Q / 2, FROM = 'site_prebuilt_skinwalker_ow_lake';
const r2 = v => Math.round(v * 100) / 100, c = b => r2((b - 6) * Q), wob = a => 0.5 * Math.sin(3 * a + 1.1) + 0.35 * Math.sin(5 * a + 0.4);   // c: a board square's middle, metres; wob: an edge that is never a circle
/* squares from the board's middle (0, 0) in, metres out: a hill's ridge runs from the board's corner out to its landmark */
const seg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
const hill = (x, y) => { const d = seg(x, y, [-5.5, -4.5], [-9.6, -7.4]); return 3.5 * Math.max(0, Math.min(1, 1 - (d - 1.8) / 2)); };
const lift = (x, y) => Math.max(hill(x, y), hill(-x, -y));
const blob = (x, y, cx, cy, rx, ry) => { const dx = x - cx, dy = y - cy; return Math.hypot(dx / rx, dy / ry) * Math.min(rx, ry) + wob(Math.atan2(dy, dx)) * 0.8 < Math.min(rx, ry); };
/* the open ground in squares from the middle: the yard, the barn's, the house's, the two hills, the camp, the lane south */
const yard = (x, y) => (Math.abs(x) <= 6 && Math.abs(y) <= 6) ? BOARD[y + 6][x + 6] !== 'C'
    : lift(x, y) > 0.3 || blob(x, y, 0, 0, 8.4, 8.4) && !blob(x, y, -8, 1.2, 2.4, 2.8) && !blob(-x, -y, -8, 1.2, 2.4, 2.8) || seg(x, y, [-5, 4.6], [-11, 3.4]) < 1.2 || blob(x, y, 3, -12.6, 8.4, 7.2) || blob(x, y, -13, 1.5, 5.6, 5.2) || blob(x, y, -4, 11.5, 5.5, 4.5) || blob(x, y, 9.5, 11, 5, 4)
      || Math.abs(x - (1.6 + 1.3 * Math.sin(y * 0.33))) < 1.6 && y > 6;

function ranch(room) {
    const E = loadGameData({ quiet: true }).DOOR_HQ.rooms[FROM].terrain, EF = E.features, F = [], P = [];
    const WD = 'zl_urban_WoodCladding1a__urban_WoodGeneric1b', WHITE = 0xece6d8;
    const p = (key, x, z, o) => P.push(Object.assign({ key, x: r2(x), z: r2(z) }, o)), at = (bx, by, f) => f(c(bx), c(by));
    /* THE BUILDINGS: the Estate's own looks, shut, their roofs kept on in a fight (`roof` parts vanish), the rooms inside left out */
    const house = (id, x, z, rot, door) => {
        const b = EF.find(f => f.id === 'est:' + id), L = EF.find(f => f.id === 'est:' + id + ':look'), hw = b.w / 2, hd = b.d / 2;
        const parts = L.parts.filter(q => q.roof || Math.abs(q.p[0]) >= hw - 0.2 || Math.abs(q.p[2]) >= hd - 0.2 || (q.size && q.size[1] >= b.h - 0.1) || (q.key || '').includes('castle_wall') && !q.sides)
            .map(q => { q = Object.assign({}, q); delete q.roof; return q; });
        const h = L.parts.find(q => q.hole).hole;
        parts.push({ s: 'box', p: [h[0], 0, hd - 0.04], size: [h[1], h[2], 0.1], key: WD, tint: door, gain: 1.7 }, { s: 'box', p: [h[0], 1.05, hd + 0.03], size: [h[1], 0.13, 0.05], tint: WHITE });
        F.push({ k: 'texbuilding', id: 'sr:' + id, seed: 1, x, z, w: b.w, d: b.d, rot, storeys: 1, h: b.h, skin: false, hollow: false }, { k: 'arch', id: 'sr:' + id + ':look', x, z, rot, parts, cast: true });
    };
    house('barn', c(9), c(-7.5), 0, 0x8a3226); house('farmhouse', c(-7), c(7.5), 270, 0x3a5a44);
    p('chimney_smoke', c(-9.6), c(9.4), { y: 7.7 });
    /* THE RANCH GATE over the lane south (the story's own arch, its first nine parts) */
    { const g = EF.find(f => f.id === 'est:ranchfittings:look').parts.slice(0, 9).map(q => Object.assign({}, q, { p: [r2(q.p[0] + 64.75), q.p[1], r2(q.p[2] - 5.25)] })); F.push({ k: 'arch', id: 'sr:gate', x: c(7), z: c(17), rot: 90, hug: true, parts: g, cast: true }); }
    /* THE ROUND PEN: the ranch's rail in two arcs, open to both teams' corners */
    const pen = (a0, a1, n) => { const parts = [], R = 3 * Q; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180, x = R * Math.cos(a), z = R * Math.sin(a), L = 2 * R * Math.sin((a1 - a0) / n * Math.PI / 360);
            parts.push({ s: 'box', p: [r2(x), 0, r2(z)], size: [0.26, 1.75, 0.26], key: WD, tint: 0xb09a78, gain: 1.9 });
            if (i < n) { const m = (a0 + (a1 - a0) * (i + 0.5) / n) * Math.PI / 180, r = R * Math.cos((a1 - a0) / n * Math.PI / 360); for (const y of [0.45, 0.95, 1.45]) parts.push({ s: 'box', p: [r2(r * Math.cos(m)), y, r2(r * Math.sin(m))], size: [r2(L), 0.2, 0.09], ry: r2(90 + m * 180 / Math.PI), key: WD, tint: 0xa08a6a, gain: 1.9 }); } } return parts; };
    F.push({ k: 'arch', id: 'sr:pen', x: 0, z: 0, rot: 0, y: 0, cast: true, parts: pen(196, 254, 5).concat(pen(16, 74, 5)) });
    /* COVER, one piece a solid square */
    at(4, 4, (x, z) => p('water_trough', x + 0.7, z + 0.7, { face: 135, span: 2.8 })); at(8, 8, (x, z) => p('water_trough', x - 0.7, z - 0.7, { face: 315, span: 2.8 }));
    for (const s of [1, -1]) { p('hay_bale', s * (c(3) - 0.5), s * (c(5) - 0.3), { face: 70, span: 1.6 }); p('hay_bale', s * (c(3) + 0.2), s * (c(5) + 1.0), { face: 160, span: 1.6 }); p('hay_bale', s * (c(5) - 0.4), s * (c(3) - 0.5), { face: 15, span: 1.6 }); p('wooden_barrel', s * (c(5) + 1.0), s * (c(3) - 0.9)); }
    p('tractor', c(6.5), c(1), { face: 95, span: 5.6 }); p('hay_cart', c(5.5), c(11), { face: 85, span: 5.8 });
    const stack = (x, z, f) => { for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < (l > 1 ? 1 : 2); j++) p('hay_bale', x - 0.75 + i * 1.5 + (l % 2 ? 0.1 : 0), z - 0.5 + j * 1.0 + (l > 1 ? 0.5 : 0), { y: r2(l * 0.72), span: 1.48, face: f + l * 4, floor: true }); };
    at(10, 2, (x, z) => stack(x, z, 4)); at(2, 10, (x, z) => stack(x, z, 0)); p('pitchfork', c(10) + 1.5, c(2) + 1.2); p('pitchfork', c(2) - 1.5, c(10) - 1.2);
    at(9, 4, (x, z) => { p('firewood_stack', x, z - 0.7, { face: 4, span: 3.0 }); p('axe_chopping_block', x - 0.5, z + 0.75); p('wooden_barrel', x + 1.0, z + 0.8); });
    at(3, 8, (x, z) => { p('ancient_well', x, z, { h: 1.9 }); p('wooden_bucket', x + 1.3, z - 1.0); });
    /* THE CORN: rows on every solid square within four squares of the open yard, thick at the edge (a fight does not plant the fields behind a row, only a walked room does) */
    const open = (i, j) => i > 0 && j > 0 && i < N - 1 && j < N - 1 && yard(i - 24, j - 24), mid = i => r2((i - 24) * Q); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const near = (i, j) => { let m = 9; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (open(i + a, j + b)) m = Math.min(m, Math.hypot(a, b)); return m; };
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const far = Math.hypot(i - 38, j - 21); if (open(i, j) || far < 2.4) continue; const m = near(i, j); if (m > 4.2 && far > 4.6) continue;
        for (const o of m < 1.5 ? [-1.2, 0, 1.2] : [-0.9, 0.9]) p('corn_row', mid(i) + (rnd() - 0.5) * 0.5, mid(j) + o + (rnd() - 0.5) * 0.3, { face: (rnd() < 0.5 ? 180 : 0) + (rnd() - 0.5) * 8, noBlock: true }); }
    /* THE LANDMARKS: the windmill on the north-west hill, the silo and the water tower on the south-east one; the saucer down in the corn east */
    p('decor_windpump_tower', c(-1.6), c(-0.9), { h: 11 }); p('decor_windpump_wheel', c(-1.6), c(-0.9) + 0.9, { y: 13.7, span: 4.4 });
    p('ind_silo', c(14.4), c(14.6), { h: 10 }); p('water_tower_west', c(16.4), c(12.4), { h: 10 });
    F.push({ k: 'arch', id: 'sr:saucer', x: c(20), z: c(3), rot: 0, y: 0, parts: [{ s: 'cyl', p: [0, 0.02, 0], r: 6.5, h: 0.03, tint: 0x9fffc8, glow: 0.12 }, { s: 'cyl', p: [0, 0.04, 0], r: 3, h: 0.03, tint: 0xd8fff0, glow: 0.25 }] }); p('saucer_lg', c(20), c(3), { face: 30 });
    /* the barn's yard, the house's, the camp by the lane */
    p('ride_on_mower', c(13.4), c(-7), { face: 80 }); p('tire_stack', c(13.3), c(-9)); p('hw_scarecrow', c(-2.4), c(9.6), { face: 60 }); p('horse', c(3), c(-4), { face: 140 }); p('horse_brown', c(4), c(-3), { face: 200 });
    p('hay_rack', c(3.6), c(-4.6), { face: 0 }); p('cow', c(15), c(-1.2), { face: 220 }); p('cow', c(14), c(0.3), { face: 300 }); p('plough', c(5), c(-2.2), { face: 70 }); p('wheelbarrow', c(12), c(-1.6), { face: 30 });
    p('clothes_line', c(-6), c(3.4), { face: 90 }); p('kennel', c(-3.4), c(5), { face: 90 }); p('dog', c(-2.5), c(5.5), { face: 60 }); p('rocking_chair', c(-3.7), c(9), { face: 90, floor: true });
    p('trailer_home_4_shut', c(2.2), c(17.6), { face: 0 }); p('car_truck', c(-1), c(14.8), { face: 60 }); p('campfire', c(3), c(15), {}); p('mailbox', c(5.4), c(16.6), { face: 270 }); p('outhouse', c(-2.6), c(17), { face: 40 });
    [[13, -2], [-2, 3.2], [8.6, 14.4]].forEach(q => p('iron_lamp_post', c(q[0]), c(q[1]))); [[17, -9], [17, 0], [17, 9]].forEach(q => p('power_pole', c(q[0] + 0.5), c(q[1]), { face: 90 }));
    [[1.2, 3.2, 40], [2.2, -1.6, 200], [11.3, 13.7, 300], [9.6, 14, 20]].forEach(q => p('chicken', c(q[0]), c(q[1]), { face: q[2], noBlock: true })); p('cattle_skull', c(6) , c(13.4), { face: 20, noBlock: true });
    const tree = (x, y, kind, h) => F.push({ k: 'tree', x: c(x), z: c(y), kind, h, r: 0.8 });
    tree(-1.6, 1.8 - 7, 'tree_53', 9); tree(-9.5, 3.8, 'tree_55', 10); tree(-3.4, 12.2, 'tree_52', 9); tree(12.6, 17, 'tree_56', 8.5); tree(-6, -4, 'tree_55', 8);
    /* THE GROUND: grass, a trodden yard with a ragged edge, the pen's sand, the tracks to the barn, the house and the gate (1.75 m a value) */
    const M = 2 * N, D = Buffer.alloc(M * M), pal = ['dirt_2', 'dirt_4', 'grass_4'], b64 = u => Buffer.from(u).toString('base64');
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const x = ((i + 0.5) * Q / 2 - HALF) / Q, y = ((j + 0.5) * Q / 2 - HALF) / Q, rr = Math.hypot(x, y) + wob(Math.atan2(y, x)) * 0.25; let v = 0;
        const track = Math.abs(x - (1.6 + 1.3 * Math.sin(y * 0.33))) < 1.1 && y > 0 || blob(x, y, 2.6, -6.4, 7.6, 2.6) || seg(x, y, [0, 0], [2.8, -7]) < 1.3 || seg(x, y, [-3, 3.6], [-11, 3.4]) < 1.0 || blob(x, y, -4, 11.5, 4, 3);
        if (blob(x, y, 0, 0, 6.6, 6.2) || track) v = 1; if (rr < 2.75) v = 2; if (lift(x, y) > 0.7) v = 0; D[j * M + i] = v;
    }
    /* heights (four corners a square, centimetres), the solid pieces, and the ground no scattered plant grows on */
    const d = Buffer.alloc(N * N * 8), out = Buffer.alloc(N * N), tall = Buffer.alloc(N * N), clear = Buffer.alloc(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => d.writeInt16LE(Math.round(lift(i - 24.5 + a, j - 24.5 + b) * 100), (j * N + i) * 8 + k * 2));
        const bx = i - PAD, by = j - PAD, q = (BOARD[by] || '')[bx], h = (lift(i - 24.5, j - 24.5) + lift(i - 23.5, j - 24.5) + lift(i - 24.5, j - 23.5) + lift(i - 23.5, j - 23.5)) / 4, y = h >= 2.95 ? 2 : h >= 1.2 ? 1 : 0;   // a fight's own steps (hqFieldTierOf)
        if (/[012]/.test(q) && +q !== y) throw new Error('the hills are not the plan at ' + bx + ',' + by + ': level ' + y + ', the plan says ' + q); if (bx >= -1 && by >= -1 && bx <= S && by <= S) clear[j * N + i] = 1; if (SOLID[q]) { out[j * N + i] = 3; tall[j * N + i] = Math.round(SOLID[q] * 4); }
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N;) { if (!open(i, j)) { i++; continue; } let e = i; while (open(e, j)) e++; F.unshift({ k: 'space', x: r2((mid(i) + mid(e - 1)) / 2), z: mid(j), w: (e - i) * Q, d: Q }); i = e; }
    const grid = u => ({ res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(u) }), far = 52.5, kinds = ['tree_53', 'tree_55', 'tree_52', 'tree_56'], wood = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, kinds, treeH: [6, 9.5] });
    const edges = Object.assign({}, E.edges); delete edges.ways;
    room.terrain = {
        oddField: true, seedOf: FROM, res: 1.75, floor: 'grass_2', cliff: 'dirt_2', path: 'dirt_2', noise: { amp: 0, scale: 9 }, grassField: true, backdrop: false, edges,
        slope: { cells: { res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(d) } }, paint: { pal, t: 'u8', res: Q / 2, x0: -HALF + Q / 4, z0: -HALF + Q / 4, nx: M, nz: M, d: b64(D) }, keepClear: grid(clear),
        fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C: Q, d: b64(out), top: b64(tall) },
        gen: { kind: 'plan', look: 'trees', seed: 14, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 5.25, maxTrees: 260, treeH: [6, 9], kinds,
            zones: [wood(-HALF, -HALF, HALF, -far - 10.5), wood(-HALF, far + 14, HALF, HALF), wood(-HALF, -far - 10.5, -far - 14, far + 14), wood(far + 14, -far - 10.5, HALF, far + 14), { x0: -far - 14, z0: -far - 10.5, x1: far + 14, z1: far + 14, none: true }] },
        features: F
    };
    room.shell.openLight = 1.6; room.shell.mood = Object.assign({}, room.shell.mood, { ambient: 1 }); room.props = P; room.sub = 'THE ESTATE · THE RANCH';
}

module.exports = {
    id: 'pvp_skinwalker_ranch', from: FROM, x: 42, z: 229.25, S, layout: 'corner', pad: PAD, half: null, label: 'Skinwalker Ranch', site: 'prebuilt_skinwalker',
    drop: () => true, edit: ranch
};
