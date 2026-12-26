/* THE PVP MAP OF CAME A LOT (2026-12-25): the castle's bailey, 13 x 13 with the teams in opposite corners, the keep and its towers behind. The story castle's court is
   7 squares deep, too shallow for a board, so nothing is cut: the whole room is laid here (`whole`, bake-pvp-map.js) from the rebuilt castle's own pieces, read out of the
   story room on every bake (keep, wings, stables, armoury, houses, town wall) and set round a wider court. Everything on the board is ROUND (mondo on a square map:
   "i just hate how square and boxy it looks"): the round table's dais, two round bastions, the ring of the court.
     node bake-pvp-map.js docs/areas/pvp/camelot.js
   Notes: docs/notes/areas-complexes.md "CAME A LOT, THE PVP MAP". */
'use strict';
const { loadGameData } = require('../../../load-data.js');
const id = 'pvp_camelot', from = 'site_prebuilt_camelot_kingdom';

/* THE PLAN, north at the top. 1 / 2 = levels of 1.75 m · S = a lion on its drum · F = a fountain (2 x 2) · T = a knight's tent · A = a brazier on its drum · K = the sword in the stone / the
   castle well · H = stores · all of those solid. The same turned half round. The tilt (a low plank fence a unit jumps) runs between rows 2 / 3 and 9 / 10, columns 5 to 7. */
const BOARD = [
    '2221.........',
    '2211....T....',
    '211..A.......',
    '11........K..',
    '....S111S...H',
    '.FF.11111....',
    '.FF.11111.FF.',
    '....11111.FF.',
    'H...S111S....',
    '..K........11',
    '.......A..112',
    '....T....1122',
    '.........1222'];
const TALL = { S: 4, F: 3, T: 2.5, A: 3, K: 2.5, H: 1.75 };   // how tall each solid stands to a shot, metres

function whole(src) {
    const { castleParts, r2, C } = tools(), { sheet, stoneRail } = castleParts;
    const N = 13, W = 56, D = 62, BU = 21, BV = 27, HX = W * C / 2, HZ = D * C / 2, L = 1.75, UP = 3.5, DOWN = -3.5;
    const OX = r2((BU + N / 2) * C - HX), OZ = r2((BV + N / 2) * C - HZ);              // the board's middle: every number below is metres from it
    const sq = i => (i - 6) * C, at = (x, y) => (BOARD[y] || '')[x], F = [], props = [];
    const WALL = 'castle_wall', STONE = 0xf0e6d4, STONE2 = 0xb8b0a4, STONE3 = 0xfff6e4, PALE = 0xfaf0de, GOLD = 0xd8b050, BLUE = 0x3a5cb4, RED = 0xb02c36, TIMBER = 0x4a3626, SETTS = 'urban:ConcreteSidewalk3a';
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(OX + x), z: r2(OZ + z) }, o || {}));
    const both = (key, x, z, o) => { P(key, x, z, o); P(key, -x, -z, Object.assign({}, o, o && o.face != null ? { face: (o.face + 180) % 360 } : {})); };
    const look = (name, x, z, y, fn, more) => { const a = sheet(); fn(a); F.push(Object.assign({ k: 'arch', id: 'pvp:cam:' + name, x: r2(OX + x), z: r2(OZ + z), y: y || 0, rot: 0, parts: a.P }, more || {})); };

    /* ── THE GROUND'S LEVELS: the bailey 0, the keep's terrace +3.5, the village -3.5 ── */
    const H = Array.from({ length: D }, () => Array.from({ length: W }, () => [DOWN, DOWN, DOWN, DOWN])), low = new Uint8Array(W * D), out = new Uint8Array(W * D).fill(3), top = new Uint8Array(W * D);
    const T0 = BV - 24, T1 = BV - 4, S1 = BV + 18, U0 = 10, U1 = 45;                   // the terrace's rows, the bailey's last row, its columns
    for (let v = T0; v < S1; v++) for (let u = U0; u < U1; u++) { const h = v < T1 ? UP : 0; H[v][u] = [h, h, h, h]; }
    for (let i = 0; i < 3; i++) { for (let u = BU + 5; u <= BU + 7; u++) { const a = UP * (1 - i / 3), b = UP * (1 - (i + 1) / 3); H[T1 + i][u] = [a, a, b, b]; low[(T1 + i) * W + u] = 1; }
        for (let u = BU + 3; u <= BU + 9; u++) { const a = DOWN * i / 3, b = DOWN * (i + 1) / 3; H[S1 + i][u] = [a, a, b, b]; low[(S1 + i) * W + u] = 1; } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), k = (BV + y) * W + BU + x, l = +c || 0; if (l) { H[BV + y][BU + x] = [l * L, l * L, l * L, l * L]; low[k] = 1; } out[k] = TALL[c] ? 3 : 0; if (TALL[c]) top[k] = TALL[c] * 4; }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });

    /* ── THE BOARD ── */
    const drum = (a, x, y, z, r, h, o) => { o = o || {}; a.cyl(x, y, z, r, h, WALL, o.tint || STONE, { seg: 24, keyTop: o.keyTop || SETTS, tintTop: o.tintTop || PALE }); a.cyl(x, y, z, r + 0.3, 0.35, WALL, STONE2, { seg: 24 }); a.cyl(x, y + h - 0.3, z, r + 0.16, 0.34, WALL, STONE3, { seg: 24, ri: r - 0.75 }); };
    /* THE ROUND TABLE'S DAIS: one level up, the table itself laid flat in stone: twelve seats, the rose in the middle, a flight on each side */
    look('dais', 0, 0, 0, a => { const R = 2.7 * C; a.cyl(0, 0, 0, R, L, WALL, STONE, { seg: 40, keyTop: SETTS, tintTop: PALE }); a.cyl(0, 0, 0, R + 0.3, 0.35, WALL, STONE2, { seg: 40 }); a.cyl(0, L - 0.32, 0, R + 0.16, 0.36, WALL, STONE3, { seg: 40, ri: R - 0.8 });
        for (let i = 0; i < 12; i++) a.cyl(0, L, 0, 7.2, 0.05, 'marble_light', i % 2 ? 0xf6ead0 : BLUE, { seg: 60, ri: 2.5, arc: 30, a0: i * 30 - 15 });
        a.cyl(0, L, 0, 7.55, 0.07, 'marble_light', GOLD, { seg: 40, ri: 7.15 }); a.cyl(0, L, 0, 2.55, 0.07, 'marble_light', GOLD, { seg: 32, ri: 2.2 }); a.cyl(0, L, 0, 2.2, 0.05, 'marble_light', 0xf6ead0, { seg: 32 });
        a.cyl(0, L + 0.03, 0, 0.8, 0.05, 'marble_light', RED, { seg: 10, ring: { n: 5, r: 0.85, a0: 0 } }); a.cyl(0, L + 0.05, 0, 0.5, 0.06, 'marble_light', GOLD, { seg: 12 });
        for (let i = 0; i < 5; i++) { const h = L * (5 - i) / 6, d = R - 0.35 + (i + 1) * 0.27; a.box(0, 0, 0, 3.6, h, 0.6, WALL, STONE3, { ring: { n: 4, r: d, a0: 0 } }); } });
    for (const [x, y] of [[4, 4], [8, 4], [4, 8], [8, 8]]) { look('lion' + x + y, sq(x), sq(y), 0, a => { drum(a, 0, 0, 0, 1.45, L + 0.35, { keyTop: WALL }); }); P('lion_statue', sq(x), sq(y), { y: L + 0.35, h: 1.75, face: [[315, 225], [45, 135]][x > 6 ? 1 : 0][y > 6 ? 1 : 0] }); }
    /* THE TWO BASTIONS: round, two levels, half of each outside the board; battlements on the outer side, a beacon in the middle of the outer edge */
    [[-1, 0], [1, 180]].forEach(([s, a0], i) => { const E = 6.5 * C * s; look('bastion' + i, E, E, 0, a => { drum(a, 0, 0, 0, 4.12 * C, L); drum(a, 0, L, 0, 2.75 * C, L);
            const mer = (r, y, from, to, n) => { for (let k = 0; k <= n; k++) { const t = (from + (to - from) * k / n) * Math.PI / 180; a.box(r2(r * Math.cos(t)), y, r2(r * Math.sin(t)), 1.0, 1.0, 0.5, WALL, STONE3, { ry: r2(90 - t * 180 / Math.PI) }); } };
            const arcs = (r, y, from, to) => a.cyl(0, y, 0, r, 0.55, WALL, PALE, { seg: 40, ri: r - 0.5, arc: to - from, a0: from });
            arcs(2.7 * C, 2 * L, a0 + 96, a0 + 354); mer(2.7 * C - 0.25, 2 * L + 0.55, a0 + 98, a0 + 352, 20); arcs(4.08 * C, L, a0 + 94, a0 + 356); mer(4.08 * C - 0.25, L + 0.55, a0 + 96, a0 + 354, 32);
            const t = (a0 + 225) * Math.PI / 180, x = r2(6 * Math.cos(t)), z = r2(6 * Math.sin(t)); a.cyl(x, 2 * L, z, 0.12, 9, null, 0x403830, { seg: 6 }); a.banner(x, 2 * L + 3.6, z + 0.2, 1.8, 5); });
        both0('brazier', s); function both0(k, q) { for (const t of [150, 300]) { const b = (a0 + t) * Math.PI / 180; P(k, E + 7.4 * Math.cos(b), E + 7.4 * Math.sin(b), { y: 2 * L }); } } });
    /* the fountains, the tents, the braziers, the sword and the well, the stores */
    for (const s of [-1, 1]) look('basin' + s, s * sq(10.5), s * sq(6.5), 0, a => { a.cyl(0, 0, 0, 3.2, 0.75, WALL, STONE, { seg: 28, ri: 2.75 }); a.cyl(0, 0, 0, 3.4, 0.2, WALL, STONE2, { seg: 28 }); a.cyl(0, 0.75, 0, 3.3, 0.16, WALL, STONE3, { seg: 28, ri: 2.65 }); a.cyl(0, 0, 0, 2.76, 0.6, 'water', 0x9fd4f0, { seg: 28 }); });
    both('fountain', sq(1.5), sq(5.5), { y: 0.4, h: 3 });
    both('medieval_pavilion', sq(8), sq(1), { face: 180, floor: true }); both('armour_stand', sq(8) + 1.5, sq(1) + 1.3, { face: 180 });
    [[5, 2], [7, 10]].forEach(([x, y]) => { look('fire' + x, sq(x), sq(y), 0, a => drum(a, 0, 0, 0, 1.3, 1.4, { keyTop: WALL })); P('brazier', sq(x), sq(y), { y: 1.4, h: 1.7 }); });
    look('sword', sq(10), sq(3), 0, a => { drum(a, 0, 0, 0, 1.6, 0.35, { keyTop: WALL }); a.cyl(0, 0.35, 0, 1.45, 0.6, 'rocks_5', 0xe8e0d0, { seg: 7, r2: 1.15 }); a.cyl(0.05, 0.93, 0, 1.12, 0.52, 'rocks_5', 0xf2eada, { seg: 6, r2: 0.74 }); }); P('sword_stone', sq(10), sq(3), { y: 0.6, face: 45 });   // a pale boulder round the model's own dark stone: the anvil and the sword stand out of its top
    look('well', sq(2), sq(9), 0, a => drum(a, 0, 0, 0, 1.6, 0.35, { keyTop: WALL })); P('ancient_well', sq(2), sq(9), { y: 0.35, h: 2.2 });
    [[12, 4, 1], [0, 8, -1]].forEach(([x, y, s]) => { const q = (k, dx, dz, o) => P(k, sq(x) + s * dx, sq(y) + s * dz, Object.assign({ floor: true }, o)); if (s > 0) { q('dojo_weapon_rack', 0, -0.9, { face: 0, h: 1.9 }); q('mh_barrel', -0.9, 0.7, { h: 1.2 }); q('mh_barrel', 0.2, 0.9, { h: 1.2 }); q('psx_wooden_crate_2', 1, 0.5, { h: 1.2 }); }
        else { for (let l = 0; l < 2; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2 - l; j++) q('hay_bale', -0.75 + i * 1.5, -0.55 + j * 1.05 + l * 0.5, { y: l * 0.72, span: 1.45, face: l * 4 }); } });
    /* THE TILT: two plank fences, low: a unit jumps them */
    for (const s of [-1, 1]) { const z = r2(OZ + s * 3.5 * C); F.push({ k: 'wall', x0: r2(OX - 1.5 * C - 0.2), z0: z, x1: r2(OX + 1.5 * C + 0.2), z1: z, h: 1.15, t: 0.22, key: 'wood' });
        look('tilt' + s, 0, s * 3.5 * C, 0, a => { for (let i = 0; i < 4; i++) a.box(r2((i - 1.5) * C), 0, 0, 0.3, 1.5, 0.34, 'wood', TIMBER); for (let i = 0; i < 6; i++) a.box(r2((i - 2.5) * C / 2), 0.35, 0, 1.6, 0.6, 0.27, 'urban:PlasterWallStucco2a', i % 2 ? RED : 0xf6ead0, { gain: 1.5 }); }); }

    /* ── THE COURT ROUND IT: the castle green inside a round stone kerb, a paved ring round the dais ── */
    const RC = 33; look('rings', 0, 0, 0, a => { a.cyl(0, 0, 0, RC + 0.55, 0.14, WALL, STONE3, { seg: 64, ri: RC - 0.55 }); a.cyl(0, 0, 0, 4.55 * C, 0.035, WALL, STONE3, { seg: 64, ri: 4.55 * C - 0.8 }); });
    /* the castle, its own drawn rows */
    const R0 = Object.fromEntries(src.terrain.features.filter(f => f.id).map(f => [f.id, f]));
    const keep = l => JSON.parse(JSON.stringify(l)).map(q => { delete q.roof; return q; });   // a part marked `roof` vanishes in a fight: here every tower keeps its cone
    const lift = (i, x, z, y, o) => { const f = R0[i]; if (!f) throw new Error('the story room has no ' + i); F.push({ k: 'arch', id: 'pvp:' + i, x: r2(OX + x), z: r2(OZ + z), y, rot: f.rot || 0, parts: keep(f.parts).concat((o && o.add) || []) }); };
    const KZ = -47.25 - 21;                                                            // the keep's middle: its front stands three squares behind the terrace's edge
    lift('cam:keep:look', 0, KZ, UP); lift('cam:west_wing:look', -38.5, KZ, UP); lift('cam:east_wing:look', 38.5, KZ, UP);
    const shut = i => { const h = R0[i].parts.find(q => q.hole), b = R0[i.replace(':look', '')]; return h ? [{ s: 'box', p: [h.hole[0], 0, r2(b.d / 2 - 0.05)], size: [h.hole[1], h.hole[2], 0.08], key: 'wood_planks', tint: 0x7a5638 }] : []; };   // an open doorway of the story, shut: nobody walks in here
    lift('cam:stables:look', -43.75, 0, 0, { add: shut('cam:stables:look') }); lift('cam:armoury:look', 43.75, 0, 0, { add: shut('cam:armoury:look') });
    look('hill', 0, 0, 0, a => { const X = 17.5 * C, ZN = (T0 - BV - 6.5) * C, ZT = (T1 - BV - 6.5) * C, ZS = (S1 - BV - 6.5) * C, st = 5.75, g = 12.25;
        /* the faces of the two levels, their coping, the battlements */
        for (const s of [-1, 1]) { a.box(r2(s * (st + X) / 2), 0, ZT - 0.2, X - st, UP, 0.5, WALL, STONE2); a.box(r2(s * (st + X) / 2), UP - 0.24, ZT - 0.6, X - st, 0.28, 1.4, WALL, STONE3); stoneRail(a, [Math.min(s * (st + 0.9), s * X), ZT - 0.35, Math.max(s * (st + 0.9), s * X), ZT - 0.35, UP], 0, 0);
            a.box(r2(s * (g + X) / 2), DOWN, ZS - 0.2, X - g, -DOWN, 0.5, WALL, STONE2); stoneRail(a, [Math.min(s * (g + 3), s * (X - 7)), ZS - 0.35, Math.max(s * (g + 3), s * (X - 7)), ZS - 0.35, 0], 0, 0);
            a.box(s * (X - 0.2), DOWN, r2((ZT + ZS) / 2), 0.5, -DOWN, ZS - ZT, WALL, STONE2); a.box(s * (X - 0.2), DOWN, r2((ZN + ZT) / 2), 0.5, UP - DOWN, ZT - ZN, WALL, STONE2);
            stoneRail(a, [s * (X - 0.35), ZT, s * (X - 0.35), ZS - 7, 0], 0, 0); stoneRail(a, [s * (X - 0.35), ZN, s * (X - 0.35), ZT, UP], 0, 0);
            /* the round corner towers of the bailey, over the village: paved tops, battlements */
            a.cyl(s * X, DOWN, ZS, 8.5, -DOWN + 0.06, WALL, STONE, { seg: 32, keyTop: SETTS, tintTop: PALE }); a.cyl(s * X, DOWN, ZS, 8.9, 1.2, WALL, STONE2, { seg: 32, r2: 8.55 }); a.cyl(s * X, -0.2, ZS, 8.75, 0.75, WALL, STONE3, { seg: 32, ri: 8.1, arc: 268, a0: s > 0 ? -89 : 1 });
            for (let k = 0; k < 20; k++) { const t = ((s > 0 ? -86 : 4) + 262 * k / 19) * Math.PI / 180; a.box(r2(s * X + 8.4 * Math.cos(t)), 0.55, r2(ZS + 8.4 * Math.sin(t)), 1.1, 0.9, 0.6, WALL, STONE3, { ry: r2(90 - t * 180 / Math.PI) }); }
            a.cyl(s * (X + 1), 0, ZS + 1, 0.12, 9, null, 0x403830, { seg: 6 }); a.banner(s * (X + 1), 3.4, ZS + 1.2, 1.8, 5);
            /* the Grand Stair's two drums */
            a.cyl(s * (g + 1.2), DOWN, ZS, 3, -DOWN + 0.1, WALL, STONE2, { seg: 18 }); a.cyl(s * (g + 1.2), -0.35, ZS, 3.3, 0.5, WALL, STONE3, { seg: 18 }); a.box(s * (g + 1.2), 0.15, ZS, 0.9, 0.9, 0.45, WALL, STONE2, { ring: { n: 8, r: 2.85 } }); a.cyl(s * (g + 1.2), 0.1, ZS, 0.1, 6.4, null, 0x403830, { seg: 6 }); a.banner(s * (g + 1.2), 1.6, ZS + 0.22, 1.5, 4.6); }
        /* the two flights: a stone block a riser, the red runner with its gold edges, stepped cheek walls (the story castle's own) */
        const flight = (z0, z1, h0, h1, w) => { const n = 20, dz = (z1 - z0) / n, dy = (h1 - h0) / n, st = [0, dy, dz], rw = Math.min(5, w * 0.34); a.box(0, h0 + dy - 0.62, z0 + dz / 2, w, 0.62, Math.abs(dz) + 0.06, WALL, STONE3, { n, step: st, uv: 3.5 }); a.box(0, h0 + dy - 0.17, z0 + dz / 2 + 0.015, rw, 0.185, Math.abs(dz) + 0.07, 'calm_carpet', 0xff7070, { n, step: st, gain: 1.7, uv: 3.5 });
            for (const q of [-1, 1]) { a.box(q * (rw / 2 + 0.07), h0 + dy - 0.17, z0 + dz / 2 + 0.015, 0.14, 0.187, Math.abs(dz) + 0.07, null, GOLD, { n, step: st }); for (let i = 0; i < 4; i++) a.box(q * (w / 2 + 0.35), h0 - 0.05, r2(z0 + (z1 - z0) * (i + 0.5) / 4), 0.7, r2((h1 - h0) * (i + 0.5) / 4 + 1.15), r2(Math.abs(z1 - z0) / 4), WALL, STONE3); } };
        flight(ZT + 10.5, ZT, 0, UP, 10.5); flight(ZS + 10.5, ZS, DOWN, 0, 24.5); });
    for (const s of [-1, 1]) { P('brazier', s * 7.6, -25.2); P('lion_statue', s * 9.6, 37.4, { face: 180, h: 1.9 }); P('brazier', s * 5.2, -38.4, { y: UP }); P('brazier', s * 14, 36.2);
        for (const [x, z] of [[-9, -44.4], [-17, -40]]) P('planter', s * x, z, { y: UP }); }
    /* the court's edge: tents, armour, benches, orchard trees and flower beds on the lawns between the round and the walls */
    P('horse_brown', -34.6, 5.4, { face: 100 }); P('hitching_rail', -34.4, -5, { face: 90 }); P('water_trough', -34.6, 0.8, { face: 90 }); P('hay_bale', -35.2, 9.4, { face: 12 }); P('armour_stand', 35.2, -4, { face: 270 }); P('armour_stand', 35.2, 4, { face: 270 }); P('dojo_weapon_rack', 35, 8.4, { face: 270 }); P('stocks', 29, -16, { face: 230 });
    [[-29, 24, 40], [-23.5, 30, 15]].forEach(q => { P('medieval_pavilion', q[0], q[1], { face: q[2], span: 5.2 }); P('medieval_pavilion', -q[0], -q[1] + 0.5, { face: q[2] + 180, span: 5.2 }); });
    const tree = (x, z, kind, h, y) => F.push({ k: 'tree', x: r2(OX + x), z: r2(OZ + z), kind, h, r: 0.5 }), FL = ['hp_bluebell', 'hp_daisy_bunch', 'hp_purple_flower', 'hp_orange_flower'];
    for (const s of [-1, 1]) { [[33, 19], [43, 19.5], [52, 15], [39, 27], [50, 26]].forEach(([x, z], i) => tree(s * x, z, i % 2 ? 'tree_4' : 'tree_2', 4.6 + i % 3 * 0.3)); [[42, -20], [52, -18], [47, -27], [56, -28]].forEach(([x, z], i) => tree(s * x, z, i % 2 ? 'tree_2' : 'tree_4', 4.8 + i % 2 * 0.4));
        for (let i = 0; i < 26; i++) { const t = (12 + i * 1.55 + (i > 12 ? 14 : 0)) * Math.PI / 180, r = RC + 1.6 + (i * 7 % 5) * 0.32; const x = s * r * Math.cos(t), z = r * Math.sin(t) * (i % 2 ? 1 : 0.98); if (z < 37) P(FL[(i + (s > 0 ? 2 : 0)) % 4], x, z, { face: i * 70 % 360 }); } }

    /* ── THE VILLAGE BELOW: the story's own houses, stalls and lanterns south of the hill, the town wall and its gate behind them ── */
    const vz = z => r2(z + 5.25);
    ['inn', 'chapel', 'smithy', 'house_34', 'house_35', 'house_36', 'house_37', 'house_38', 'house_39', 'house_24', 'house_25', 'house_28', 'house_29'].forEach(n => { const f = R0['cam:' + n + ':look']; lift('cam:' + n + ':look', f.x, vz(f.z), DOWN, { add: shut('cam:' + n + ':look') }); });
    { const f = R0['cam:town_roofs'], parts = keep(f.parts).filter(q => q.p[2] > 80 && Math.abs(q.p[0]) < 94); F.push({ k: 'arch', id: 'pvp:cam:town_roofs', x: OX, z: r2(OZ + 5.25), y: DOWN, rot: 0, parts });
        look('townwall', 0, vz(89.25), DOWN, a => { const gate = [-21, -14]; for (const [x0, x1] of [[-94, gate[0]], [gate[1], 94]]) a.box((x0 + x1) / 2, 0, 0, x1 - x0, 7, 3.4, WALL, STONE); a.P.push({ s: 'archw', p: [-17.5, 0, 0], size: [7.4, 9, 3.4], hole: [5, 3.4, 0], rise: 2.4, seg: 8, key: WALL, tint: PALE, gain: 2.55, uv: 2.8, faces: 'fb' }); a.box(-17.5, 8.9, 0, 7.4, 0.3, 3.4, WALL, STONE3);
            const seen = {}; parts.filter(q => q.s === 'cyl' && q.r > 3.5 && q.ri).forEach(q => { const k = q.p[0]; if (seen[k]) return; seen[k] = 1; a.cyl(k, 0, r2(q.p[2] - 89.25), q.r - 0.3, 9.4, WALL, STONE, { seg: 16 }); }); }); }
    const KEYS = new Set(['market_stall', 'lantern_post', 'ancient_well', 'hand_cart', 'covered_wagon', 'horse_brown', 'hay_rack', 'cross', 'psxg_tombstone_1', 'psxg_tombstone_2', 'psxg_tombstone_3', 'weeping_angel', 'woven_baskets', 'firewood_stack', 'hay_cart', 'water_trough', 'signpost', 'stocks']);
    src.props.filter(p => KEYS.has(p.key) && p.z > 36.5 && p.z < 87 && Math.abs(p.x) < 92 && p.y == null).forEach(p => P(p.key, p.x, vz(p.z) + (p.z < 46 ? 6 : 0), p.face != null ? { face: p.face } : {}));
    /* woods round the hill */
    { let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, K = ['tree', 'tree_2', 'tree_3', 'tree_5']; for (let i = 0; i < 150; i++) { const x = (rnd() * 2 - 1) * (HX - 3), z = -HZ + 3 + rnd() * (2 * HZ - 75), rx = x - OX, rz = z - OZ; if (Math.abs(rx) < 17.5 * C + 4 && rz > (T0 - BV - 6.5) * C - 4) continue; F.push({ k: 'tree', x: r2(x), z: r2(z), kind: K[i % 4], h: r2(6 + rnd() * 3.5), r: 0.8 }); } }

    /* ── THE GROUND'S SHEETS ── */
    const PAL = ['hz_floor_13', 'grass_2'], q = 1.75, nx = 2 * W, nz = 2 * D, paint = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * q - HX - OX, z = (j + 0.5) * q - HZ - OZ, r = Math.hypot(x, z), X = Math.abs(x); let c = 2;
        if (z < -36.75) c = X < 61 && z > -48 ? 1 : 2;                                  // the terrace before the keep
        else if (z < 40.25) c = r < 4.5 * C || (X < 5.25 && z < 0) || (X < 8.75 && z > 0) || (Math.abs(z) < 5.25 && X < 37) || Math.hypot(X - 61.25, z - 40.25) < 9 || Math.hypot(X - 22.75, Math.abs(z) - 22.75) < 4.3 * C && x * z > 0 ? 1 : 2;   // the ring round the dais and the four walks to it; the rest is the castle green
        else c = (z < 63 && X < 66) || (Math.abs(x + 17.5) < 4.5 && z > 60) ? 1 : 2;     // the market and the road to the gate
        paint[j * nx + i] = c; }
    const slope = Buffer.alloc(W * D * 8); for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(H[v][u][k] * 100), (v * W + u) * 8 + k * 2);
    const clear = new Uint8Array(W * D).fill(1), b64 = u => Buffer.from(u).toString('base64');
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, plate: { x: 0, z: -HZ, y: 5 }, lights: [], openLight: 2 }); if (shell.atmos) shell.atmos.zones = [{ x0: -HX, z0: -HZ, x1: HX, z1: HZ, kind: 'embers', n: 60 }];
    const edges = { reach: 440, n: { kind: 'forest' }, w: { kind: 'forest' }, e: { kind: 'forest' }, s: { kind: 'grass' } };   // the woods run on round the hill, open country past the village (the world map's own plots put a snow wall behind the keep)
    return { label: 'CAME A LOT', sub: 'THE PVP BOARD · THE CASTLE BAILEY', kind: 'box', noWalkers: true, of: { room: from, x: 1.75, z: 19.25 }, typology: 'grid', shell,
        terrain: { seedOf: from, res: 1.75, floor: 'grass_2', cliff: src.terrain.cliff, path: src.terrain.path, noise: { amp: 0, scale: 9 }, backdrop: false, edges,
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: true, low: b64(low), d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: b64(out), top: b64(top) }, keepClear: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, d: b64(clear) },
            paint: { pal: PAL, t: 'u8', res: q, x0: r2(-HX + q / 2), z0: r2(-HZ + q / 2), nx, nz, d: b64(paint) },
            gen: { kind: 'plan', look: 'trees', seed: 64, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['tree'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: r2(OX + sq(1)), z: r2(OZ + sq(11)), face: 0 }, placed: true, battle: { x: OX, z: OZ } };
}
function tools() { const cat = loadGameData({ quiet: true }).DOOR_HQ.catalogue; return { castleParts: require('../camelot/castle-kit.js')(cat), r2: v => Math.round(v * 100) / 100, C: 3.5 }; }

module.exports = { id, from, S: 13, layout: 'corner', label: 'Came A Lot', site: 'prebuilt_camelot', whole };
