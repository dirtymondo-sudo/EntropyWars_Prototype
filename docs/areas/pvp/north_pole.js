/* THE PVP MAP OF THE NORTH POLE (2026-12-25): the village square, 13 x 13 with the teams in opposite corners. The story square is 9 squares wide between its
   houses, too small for the board, so nothing is cut: the village's own houses, Workshop, lamps and Pole are read out of the story room and stood again in a
   loose ring round a skating rink (a rebuilt house reaches this map on the next bake).
     node bake-pvp-map.js docs/areas/pvp/north_pole.js
   No line of the place follows the board: a round rink, a frozen stream in an S, two round sled hills, two curved snow forts, houses each at its own angle.
   Notes: docs/notes/areas-complexes.md "THE NORTH POLE, THE PVP MAP". */
'use strict';
const { parts, pack, M } = require('../mountains/kit.js'), { PL, WHT } = M;
const SNOW = { key: 'ice', tint: 0xf4f8ff, glow: 0.3, gain: 1.9 };   // the roofs' snow
const id = 'pvp_north_pole', from = 'site_prebuilt_northpole_plots';
const C = 3.5, L = 1.75, W = 58, D = 58, N = 13, BU = 22, BV = 23, HX = W * C / 2, HZ = D * C / 2, r2 = v => Math.round(v * 100) / 100, b64 = b => Buffer.from(b).toString('base64');

/* THE PLAN (north at the top): F snow fort wall, T big Christmas tree, S sleigh, G sacks + presents, M snowman, W logs (all solid). The hills are not in it: see `rise` */
const BOARD = [
    '........W....',
    '........F....',
    '....SS..F....',
    '......M..FF..',
    '.............',
    '...T........G',
    '.............',
    'G........T...',
    '.............',
    '..FF..M......',
    '....F..SS....',
    '....F........',
    '....W........'];
const TALL = { F: 2.25, T: 5, S: 2.25, G: 2, M: 2.25, W: 2 };
const X = u => r2((BU + N / 2 - W / 2 + u) * C), Z = v => r2((BV + N / 2 - D / 2 + v) * C);   // (0, 0) = the middle of the board, a unit = a square
const sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hyp = Math.hypot;

/* THE GROUND, metres. Two sled hills on the board's empty corners (two levels, a level a square); drifts far outside, never on the board */
function rise(u, v) {
    const hill = r => 2 * L * Math.max(0, Math.min(1, (3.75 - r) / 2.1));
    let h = Math.max(hill(hyp(u + 6.5, v + 6.5)), hill(hyp(u - 6.5, v - 6.5)));
    const r = hyp(u, v); if (r > 13) h += sm((r - 13) / 10) * (1.6 + 1.3 * Math.sin(u * 0.45 + 1) * Math.cos(v * 0.38)) + Math.max(0, r - 22) * 0.55;
    const lake = hyp(u + 22, v - 7), st = u > -23 && u < 25 ? Math.abs(v - stream(u)) : 9;
    return r > 9.5 ? h * sm((lake - 5.4) / 3) * sm((st - 0.9) / 2.6) : h;
}
/* THE ICE: the rink in the middle and the frozen stream that runs through it, west to the lake and east out of the village */
const stream = u => 2.3 * Math.sin(u * 0.42) + (Math.abs(u) > 7 ? (Math.abs(u) - 7) * 0.12 * Math.sign(-u) : 0);
const iceAt = (u, v) => hyp(u, v) < 2.55 || hyp(u + 22, v - 7) < 5.2 || (Math.abs(v - stream(u)) < 0.62 + 0.12 * Math.sin(u * 1.7) && u > -20 && u < 24);
const paveAt = (u, v) => { const r = hyp(u, v); return r < 3.55 && r >= 2.55; };

function whole(src) {
    const T = src.terrain, F0 = T.features, F = [], props = [];
    const at = (x, y) => (BOARD[y] || '')[x], P = (key, u, v, o) => props.push(Object.assign({ key, x: X(u), z: Z(v) }, o || {}));
    const hAt = (u, v) => rise(u, v), out = (key, u, v, o) => P(key, u, v, Object.assign({ noBlock: true, noSeat: true }, o || {}));
    const look = (name, u, v, y, fn, rot, o) => { const a = parts(); a.S = []; fn(a); F.push(Object.assign({ k: 'arch', id: 'pvp:np:' + name, x: X(u), z: Z(v), rot: rot || 0, y: r2(y), cast: true, parts: pack(a.P).concat(a.S) }, o || {})); };
    /* a story row stood somewhere else; +z of its parts (a house's front) turned to face (fu, fv) */
    const face = (u, v, fu, fv) => Math.round((Math.atan2(-(fu - u), fv - v) * 180 / Math.PI + 360) % 360);
    const lift = (sid, u, v, rot, y) => { const f = F0.find(q => q.id === sid); if (!f) throw new Error('the story village has no ' + sid); F.push(Object.assign(JSON.parse(JSON.stringify(f)), { id: 'pvp:' + sid + ':' + r2(u) + ':' + r2(v), x: X(u), z: Z(v), rot, y: r2(y || 0), parts: f.parts.map(q => { const o = Object.assign({}, q); delete o.roof; return o; }) })); };

    /* ── the ground sheet ── */
    const slope = Buffer.alloc(W * D * 8), un = i => i - BU - N / 2, vn = j => j - BV - N / 2;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => slope.writeInt16LE(Math.round(rise(un(i + a), vn(j + b)) * 100), (j * W + i) * 8 + k * 2));
    const PAL = ['ice_1', 'igloo', 'calm_ice', 'calm_glacier'], K = 4, res = C / K, paint = new Uint8Array(W * D * K * K);
    for (let j = 0; j < D * K; j++) for (let i = 0; i < W * K; i++) { const u = un((i + 0.5) / K), v = vn((j + 0.5) / K); paint[j * W * K + i] = iceAt(u, v) ? 3 : paveAt(u, v) ? 2 : 1; }
    const shut = Buffer.alloc(W * D), tall = Buffer.alloc(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const q = at(i - BU, j - BV), k = j * W + i; if (q === undefined) { shut[k] = 3; } else if (q !== '.') { shut[k] = 3; tall[k] = Math.round(TALL[q] * 4); } }
    const clear = new Uint8Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const u = un(i + 0.5), v = vn(j + 0.5); if (hyp(u, v) < 17 || iceAt(u, v)) clear[j * W + i] = 1; }   // no scattered stones or plants by the board, the houses or on the ice
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });

    /* ── the cover, every piece with its half turn ── */
    const pair = fn => { fn(1, 0); fn(-1, 180); }, sq = (x, y) => [x - 6, y - 6];
    /* the snow fort: two courses of cut ice blocks on a bow round the team's corner, snow on top */
    pair((s, t) => look('fort' + t, s * 4.35, s * -4.4, 0, a => { const R = 2.62 * C, dir = g => [Math.cos(g * Math.PI / 180), Math.sin(g * Math.PI / 180)];
        for (let c = 0; c < 2; c++) for (let i = 0; i < 12; i++) { const g = 188 - i * 8.9 - (c % 2) * 4.4, [x, z] = dir(g); a.box(x * R, c * 0.84, z * R, 1.2, 0.8, 1.36, 'calm_ice', [0x9cdcff, 0x7cc8f6, 0xb8e8ff][(i * 2 + c) % 3], { ry: -g, glow: 0.5, gain: 1.5 }); }
        const line = []; for (let g = 189; g >= 87; g -= 5.1) { const [x, z] = dir(g); line.push([r2(x * R), r2(z * R), r2(x), r2(z)]); }
        a.S.push({ s: 'sweep', path: line, prof: [[-0.78, 1.6], [-0.62, 1.86], [-0.15, 2.02], [0.35, 1.94], [0.74, 1.7], [0.8, 1.56]], jag: 0.07, uv: 3.5, ds: true, ...SNOW }, { s: 'sweep', path: line, prof: [[-1.25, 0], [-0.75, 0.3], [-0.6, 0.34]], jag: 0.06, uv: 3.5, ds: true, ...SNOW }, { s: 'sweep', path: line, prof: [[0.6, 0.34], [0.8, 0.3], [1.3, 0]], jag: 0.06, uv: 3.5, ds: true, ...SNOW });
        for (const g of [190.5, 83.5]) { const [x, z] = dir(g); a.dome(x * R, 0, z * R, 1.2, 1.15, SNOW.key, SNOW.tint, { seg: 14, glow: SNOW.glow, gain: SNOW.gain }); const [X, Z] = dir(g < 90 ? 86.5 : 188); a.dome(X * R, 1.5, Z * R, 0.86, 0.55, SNOW.key, SNOW.tint, { seg: 12, glow: SNOW.glow, gain: SNOW.gain }); }   // both ends run out in a heap
        for (let i = 0; i < 6; i++) { const [x, z] = dir(182 - i * 18); a.dome(x * R, 1.8, z * R, 0.52, 0.5, SNOW.key, SNOW.tint, { seg: 10, glow: SNOW.glow, gain: SNOW.gain }); } }, t));
    pair((s, t) => { const [u, v] = sq(3, 5); P('xmas_tree', s * u, s * v, { h: 5.6, face: t + 20 }); [[0.33, 0.3], [-0.34, 0.28], [0.3, -0.34]].forEach(([a, b], i) => P(['xmas_gift', 'xmas_gift_2', 'xmas_gift_3'][i], s * (u + a), s * (v + b), { h: 0.55, face: t + i * 50, noBlock: true })); });
    pair((s, t) => { P('sleigh', s * -1.5, s * -4, { face: t + 98, span: 5.6 }); P('meshy_burlap_sack', s * -2.05, s * -3.95, { h: 1.1, y: 1.0, face: t, floor: true, noBlock: true }); });
    pair((s, t) => { const [u, v] = sq(12, 5); [[-0.2, -0.22, 0, 1.25, 'meshy_burlap_sack'], [0.24, 0.12, 0, 1.15, 'meshy_burlap_sack'], [-0.16, 0.26, 0, 0.85, 'xmas_gift'], [0.26, -0.3, 0, 0.75, 'xmas_gift_2'], [0, 0, 1.0, 0.8, 'xmas_gift_3'], [0.02, 0.02, 0, 1.0, 'xmas_gift_4']].forEach(([a, b, y, h, k], i) => P(k, s * (u + a), s * (v + b), { h, y, face: t + i * 47, floor: true, noBlock: true })); });
    pair((s, t) => { const [u, v] = sq(6, 3); P(s > 0 ? 'xmas_snowman' : 'xmas_snowman_3', s * u, s * (v - 0.12), { h: 2.4, face: t + 330 }); });
    pair((s, t) => { const [u, v] = sq(8, 0); P('firewood_stack', s * u, s * (v - 0.16), { span: 2.9, face: t + 8, noBlock: true }); P('firewood_stack', s * (u + 0.05), s * (v + 0.2), { span: 2.7, face: t + 352, noBlock: true }); });
    /* the rink's edge: swept snow in a loose ring, low enough to step over; the sled hills' flags and sleds stand past the board */
    look('rink', 0, 0, 0, a => { const n = 90, pts = []; for (let i = 0; i <= n; i++) { const u = -20 + 43 * i / n; pts.push([r2(u * C), r2(stream(u) * C)]); }
        const w = 0.68 * C; a.S.push({ s: 'sweep', path: pts, prof: [[-w - 0.3, 0.02], [w + 0.3, 0.02]], uv: 3.5, ds: true, ...SNOW }, { s: 'sweep', path: pts, prof: [[-w, 0.035], [w, 0.035]], key: 'calm_ice', tint: 0x9adcff, glow: 0.55, uv: 3.5, ds: true });
        a.cyl(0, 0, 0, 2.55 * C, 0.05, 'calm_ice', 0x9adcff, { seg: 56, glow: 0.55 }); a.cyl(0, 0.01, 0, 1.75 * C, 0.05, 'calm_ice', 0x74c0f6, { seg: 48, glow: 0.52 });
        const gap = Math.atan2(stream(2.6), 2.6); for (const k of [0, 1]) { const arc = [], g0 = gap + 0.34 + k * Math.PI, g1 = gap - 0.34 + (k + 1) * Math.PI; for (let i = 0; i <= 26; i++) { const g = g0 + (g1 - g0) * i / 26, e = Math.min(i, 26 - i) < 1 ? 0 : 1; arc.push([r2(Math.cos(g) * 2.55 * C), r2(Math.sin(g) * 2.55 * C), r2(Math.cos(g)), r2(Math.sin(g))]); } a.S.push({ s: 'sweep', path: arc, prof: [[-0.2, 0.03], [0.05, 0.22], [0.4, 0.26], [0.95, 0.02]], jag: 0.05, uv: 3.5, ds: true, ...SNOW }); } }, 0, { solid: false, cast: false });
    look('lake', -22, 7, 0, a => { a.cyl(0, 0, 0, 5.6 * C, 0.04, SNOW.key, SNOW.tint, { seg: 48, glow: SNOW.glow, gain: SNOW.gain }); a.cyl(0, 0.02, 0, 5.2 * C, 0.04, 'calm_ice', 0x9adcff, { seg: 48, glow: 0.55 }); a.cyl(0, 0.04, 0, 3.5 * C, 0.04, 'calm_ice', 0x62b4f4, { seg: 40, glow: 0.52 }); }, 0, { solid: false, cast: false });
    pair((s, t) => { [[-7.6, -5.2], [-8.6, -7.6], [-5.2, -7.8]].forEach(([u, v], i) => look('flag' + t + i, s * u, s * v, hAt(s * u, s * v) - 0.1, a => { a.cyl(0, 0, 0, 0.05, 2.2, PL, 0xf0f0f0, { seg: 6, glow: 0.3 }); a.box(0.42, 1.55, 0, 0.8, 0.5, 0.03, PL, (i + (s > 0 ? 0 : 1)) % 2 ? 0xc8222c : 0x2f7ad0, { glow: 0.5 }); }, 0));
        [[-7.3, -7.0, 135], [-7.0, -7.6, 150]].forEach(([u, v, f]) => out('snow_sled', s * u, s * v, { face: f + t })); });

    /* ── the village: its own houses in a loose ring, each turned its own way to the rink ── */
    lift('np:pole', -12, -12, 0, 0);
    for (let i = 0; i < 8; i++) { const q = (i + 0.5) / 8 * Math.PI * 2; lift('np:post' + i, -12 + Math.cos(q) * 3.1, -12 + Math.sin(q) * 3.1, 0, 0); }
    lift('pole:workshop:look', -1.2, -15.4, face(-1.2, -15.4, 0, 0), 0);
    const HOUSE = [['post', 9.6, -12.6, 0.12], ['bakery', 13.1, -5.6, -0.14], ['toys', 12.2, 1.0, 0.1], ['square4', 13.6, 8.0, -0.2], ['west1', 9.2, 13.6, 0.16], ['west2', 2.6, 12.2, -0.12], ['west3', -4.4, 13.4, 0.15], ['stable', -11.4, 12.0, -0.1], ['east3', -13.2, 1.6, 0.14], ['east4', -15.2, -4.6, -0.1],
        ['north1', 6.4, -19.8, 0.2], ['north2', 18.4, -11.6, 0.1], ['north3', 20.2, 2.4, 0.1], ['coal', 17.8, 13.6, 0.1], ['east2', -2.2, 20.0, -0.2]];
    HOUSE.forEach(([k, u, v, w]) => { const y = rise(u, v), r = hyp(u, v); lift('pole:' + k + ':look', u, v, face(u, v, -v * w, u * w), y - (r > 13 ? 0.5 : 0.02)); });
    const LAMPS = [[8.4, -8.6], [10.4, -2.4], [9.6, 4.4], [6.2, 9.6], [-0.8, 9.2], [-7.6, 9.4], [-9.4, 4.6], [-9.6, -2.8], [-5.6, -9.8], [3.6, -9.6], [-8.6, -9.4]], lamp = F0.find(f => /^pole:lamp:/.test(f.id || '')).id; LAMPS.forEach(([u, v]) => lift(lamp, u, v, face(u, v, 0, 0), rise(u, v)));
    /* strings of the village's own coloured bulbs, lamp to lamp round the square */
    look('strings', 0, 0, 0, a => { const col = [0xffc030, 0x4890ff, 0xff3828, 0x38d058]; for (let i = 0; i < 10; i++) { const p = LAMPS[i], q = LAMPS[(i + 1) % 10], n = Math.round(hyp(p[0] - q[0], p[1] - q[1]) * C / 0.85), y0 = rise(...p), y1 = rise(...q); for (let k = 1; k < n; k++) { const t = k / n; a.box((p[0] + (q[0] - p[0]) * t) * C, 3.0 + y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * 0.75, (p[1] + (q[1] - p[1]) * t) * C, 0.15, 0.15, 0.15, 'marble_light', col[k % 4], { glow: 1.6 }); } } }, 0, { solid: false, cast: false });
    /* yard things, each at the house it belongs to */
    [['meshy_burlap_sack', 8.0, -11.0], ['meshy_burlap_sack', 8.4, -10.7], ['xmas_gift', 10.4, 0.0], ['xmas_gift_2', 10.6, 1.8], ['xmas_gift_3', 10.3, 1.4], ['xmas_gift_4', 3.8, 10.4], ['xmas_gift', 1.6, 10.4], ['snow_sled', 11.6, 6.0], ['snow_sled', -3.4, 11.4], ['wooden_bucket', -9.6, 10.8], ['hay_bale', -9.4, 11.6], ['hay_bale', -10.0, 10.0]].forEach(([k, u, v], i) => out(k, u, v, { face: i * 53 }));
    [['park_bench', 9.0, 0.4, 90], ['park_bench', -8.6, 1.0, 270], ['park_bench', 0.8, 8.6, 0], ['xmas_snowman_2', 8.6, 8.6, 315], ['xmas_snowman_3', -8.8, -4.6, 120], ['xmas_snowman', 7.9, -4.4, 250], ['brazier', 5.2, -9.0, 0], ['brazier', -3.6, 8.7, 0], ['brazier', 8.9, 3.2, 0], ['brazier', -8.9, 3.0, 0], ['campfire', -6.0, 10.6, 0], ['signpost', -8.2, 6.4, 120], ['snow_heap', 8.0, -1.9, 30], ['snow_heap', -8.0, 5.0, 210], ['snow_heap', 3.2, 9.8, 80], ['snow_heap', -3.4, -9.2, 10], ['snow_heap', 11.0, -8.4, 140], ['stump', -7.8, 8.0, 0], ['firewood_stack', -10.6, -0.4, 80], ['snowmobile', 9.4, 11.0, 40], ['xmas_tree_plain', 6.9, 11.8, 0], ['xmas_tree', -11.0, -6.0, 0], ['xmas_tree', 11.4, -10.2, 0]].forEach(([k, u, v, f]) => out(k, u, v, Object.assign({ face: f }, /tree/.test(k) ? { h: 3.6 } : {})));
    [-0.55, 0.55].forEach(q => [10.6, 11.9, 13.2].forEach((r, i) => out('reindeer', -r, stream(-r) + q, { face: 268 + i * 3 }))); out('sleigh', -9.2, stream(-9.2), { face: 268, span: 5.4 });   // the big sleigh and six deer, off west along the ice

    /* ── the snow firs, thicker the farther out; never on the ice, a house or the Pole ── */
    const taken = HOUSE.map(h => [h[1], h[2], 2.3]).concat([[-12, -12, 4], [-1.2, -15.4, 5.2]]); let rnd = 7; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647; let firs = 0;
    for (let i = 0; i < 900 && firs < 110; i++) { const q = R() * Math.PI * 2, r = 10.5 + Math.sqrt(R()) * 17, u = Math.cos(q) * r, v = Math.sin(q) * r; if (Math.abs(u) > 27 || v < -27 || v > 27 || iceAt(u, v) || hyp(u + 22, v - 7) < 6.4 || (Math.abs(v - stream(u)) < 1.7) || R() > 0.1 + (r - 12) / 14 || taken.some(t => hyp(t[0] - u, t[1] - v) < t[2])) continue; taken.push([u, v, 0.9 + R() * 0.5]); firs++; F.push({ k: 'tree', x: X(u), z: Z(v), kind: 'rf_fir_' + (1 + firs % 4) + '_winter', h: r2(6 + R() * 7), r: 0.8 }); }
    F.push({ k: 'tree', x: X(9), z: Z(-46), kind: 'world_tree', h: 54, r: 5 });   // the World Tree, north of the village
    /* ── ice cliffs and black peaks round it, as at the story village: mixed sizes and turns, open to the north for the World Tree ── */
    const CK = ['ant_ice_slab_wide', 'ant_ice_tower', 'ant_ice_slab', 'ant_ice_slab_wide']; [[-29, -20], [-33, -9], [-33, 3], [-31, 15], [-26, 26], [-15, 32], [-3, 33], [9, 32], [20, 30], [29, 23], [33, 12], [34, 0], [32, -12], [27, -24], [-21, -28]].forEach(([u, v], i) => { const k = CK[i % 4]; out(k, u, v, { h: (k === 'ant_ice_slab_wide' ? 15 : k === 'ant_ice_tower' ? 30 : 23) + i % 3 * 5, face: Math.round((Math.atan2(u, -v) * 180 / Math.PI + 360 + (i % 5 - 2) * 11) % 360), y: -3, sunk: true }); });
    [[-52, -22, 58], [-50, 22, 70], [-10, 58, 76], [40, 46, 62], [56, -8, 66], [-40, -48, 54]].forEach(([u, v, h], i) => out('ant_black_peak', u, v, { h, y: -6, face: i * 70, sunk: true }));
    [[-19, -7.5], [15.5, -17.5], [-13, 19], [22, 9]].forEach(([u, v], i) => out('ant_serac', u, v, { h: 6 + i % 3 * 1.7, face: i * 90, y: r2(rise(u, v) - 0.3) }));

    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, openLight: 1.7, plate: { x: 0, z: -HZ, y: 5 }, lights: [] }); delete shell.suns;   // the story room's sun lies in the North Hole
    const edges = JSON.parse(JSON.stringify(T.edges)); delete edges.ways; edges.n = { kind: 'snow', bare: true };
    return { label: 'THE NORTH POLE', sub: 'THE PVP BOARD · THE VILLAGE SQUARE', kind: 'box', noWalkers: true, of: { room: from, x: -22.75, z: -22.75 }, typology: 'grid', shell,
        terrain: { res: 1.75, floor: T.floor, plays: 'marble_light', cliff: 'calm_glacier', path: T.path, noise: { amp: 0, scale: 8 }, backdrop: false, edges,
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: [[-HX, -HZ, r2(-HX + 0.1), r2(-HZ + 0.1)]], d: b64(slope) } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: b64(shut), top: b64(tall) },
            keepClear: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, d: b64(clear) },
            paint: { pal: PAL, t: 'u8', res, x0: r2(-HX + res / 2), z0: r2(-HZ + res / 2), nx: W * K, nz: D * K, d: b64(paint) },
            gen: { kind: 'plan', look: 'trees', seed: 16, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['rf_fir_1_winter'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(-5), z: Z(5.5), face: 0 }, placed: true,
        battle: { x: X(0), z: Z(0) } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'North Pole', site: 'prebuilt_northpole', whole };
