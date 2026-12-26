/* docs/areas/pvp/bayside_mall.js (2026-12-25): THE BAYSIDE MALL'S PVP MAP. A new map (no old site). Drawn here whole (`room`, not `from`), like the Spaceship:
   the concourse runs corner to corner, SW to NE, and swells into the atrium the board stands in; two storeys of shops follow its curve; the two empty
   corners are balconies of the upper floor, a grand stair and an escalator to each. Sheets, colours, shop names and signs are the story mall's
   (bake-mall.js, docs/disaster-city/mall/box.js, docs/interiors/sign-looks.js).
   Every wall is ONE-SIDED and faces the atrium: the near wall never stands between the camera and the board.
   Build: node bake-pvp-map.js docs/areas/pvp/bayside_mall.js. Notes: docs/notes/maps-terrain-battle.md "THE BAYSIDE MALL'S PVP MAP". */
'use strict';
const BOX = require('../../disaster-city/mall/box.js'), SIGNS = require('../../interiors/sign-looks.js');
const { T, K } = BOX, C = 3.5, LV = 1.75, UP = 2 * LV, S = 13, R2 = Math.SQRT1_2;
/* digits = levels (2 balcony, 1 stair or escalator), w fountain, P palm planter, K round kiosk, C the raffle car, M / B / . plain floor */
const MAP = ['22221.....BBB', '2222...P..BBB', '2221.........', '221...K..CC..', '1...P........', '...w.MMM.w.K.', '...w.MMM.w...'];
for (let i = 5; i >= 0; i--) MAP.push(MAP[i].split('').reverse().join('').replace(/B/g, 'A'));
MAP.forEach((r, y) => { if (r.length !== S) throw new Error('row ' + y); });
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, X = u => r2((u - 6.5) * C), Z = X;
const P = [], F = [], props = [], PATHS = {};
const U = n => 'urban:' + n, WHITE = 0xf8f6f0, TERR = 'terrazzo', AQ = 0x2fc4c8, PINK = 0xff5a9a;
/* the mall's frame: s along the concourse to the NE, t across it to the SE, metres from the middle */
const W2 = (s, t) => [(s + t) * R2, (-s + t) * R2];
const HALL = 10, BELL = 24, SB = 34, SE = 56, f = s => Math.abs(s) >= SB ? HALL : HALL + BELL * Math.pow(Math.cos(Math.PI * s / (2 * SB)), 2);
const rot = (k, a) => a.map(v => r3(v * k));

/* ── named lines: [x, z, nx, nz], the normal points INTO the shops, the drawn side is the atrium ── */
function line(pts, step) {
    let run = 0; const cum = pts.map((q, i) => i ? (run += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1])) : 0), n = Math.round(run / step), out = [];
    for (let i = 0, j = 0; i <= n; i++) { const w = run * i / n; while (j < pts.length - 2 && cum[j + 1] < w) j++; const a = pts[j], b = pts[j + 1], k = (w - cum[j]) / ((cum[j + 1] - cum[j]) || 1); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    return out.map((q, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0], q[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
}
const wallPts = []; for (let i = 0; i <= 1600; i++) { const s = -SE + 2 * SE * i / 1600; wallPts.push(W2(s, -f(s))); }
const WL = line(wallPts, 0.5), NW = WL.length, sOf = q => (q[0] - q[1]) * R2, tOf = q => (q[0] + q[1]) * R2;
/* the balcony's front: a round nose from the corner of the board, straight on to the shops at both ends */
const A = 4.36, EX = 2.6, nose = th => { const c = Math.cos(th), s = Math.sin(th), r = A / Math.pow(Math.pow(c, EX) + Math.pow(s, EX), 1 / EX); return [(c * r - 6.5) * C, (s * r - 6.5) * C]; };
const front = []; for (let v = -4; v < 0; v += 0.02) front.push([(v - 6.5) * C, (A - 6.5) * C]); for (let i = 0; i <= 600; i++) front.push(nose(Math.PI / 2 * (1 - i / 600))); for (let v = 0; v > -4; v -= 0.02) front.push([(A - 6.5) * C, (v - 6.5) * C]);
const BP = line(front.filter(q => -tOf(q) < f(sOf(q)) + 0.3), 0.25), NB = BP.length;
[1, -1].forEach(k => { PATHS['w' + k] = WL.map(q => rot(k, q)); PATHS['b' + k] = BP.map(q => rot(k, q)); });
const near = (L, x, z) => L.reduce((b, q, i) => { const d = Math.hypot(q[0] - x, q[1] - z); return d < b[0] ? [d, i] : b; }, [1e9, 0])[1];
const iA = near(WL, BP[0][0], BP[0][1]), iB = near(WL, BP[NB - 1][0], BP[NB - 1][1]);
const at = (L, i, o) => { const q = L[Math.max(0, Math.min(L.length - 1, Math.round(i)))]; return [q[0] + q[2] * o, q[1] + q[3] * o, q[2], q[3]]; };
const sw = (path, from, to, prof, key, tint, x) => { from = Math.round(from); to = Math.round(to); if (to > from) P.push(Object.assign({ s: 'sweep', path, from, to, prof, uv: 3.5 }, key ? { key } : {}, tint != null ? { tint } : {}, x || {})); };
const face = (nx, nz) => Math.round(180 - Math.atan2(nx, nz) * 180 / Math.PI);                    // a prop's heading: 0 north, 90 east
const MB = 'marble_light', FLOOR = 0xffeedd, FG = { gain: 1.65, glow: 0.3 }, IN = { gain: 1.5, glow: 0.3 }, BR = { gain: 1.9, glow: 0.4 }, PL = 'urban:PlasterWallPainted1a', ST = K.stucco, GN = { gain: 2.3, glow: 0.18 };
const put = (key, x, z, y, fc, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z), y: r2(y || 0), face: fc || 0, sunk: true }, o || {}));

/* ── a shop: one bay of a line. o0 = its glass line, y0 its floor ── */
const sgn = (k, L, i, o, words, y, w, h, fg, glow) => { const q = at(L, i, o); P.push(BOX.sign(words, q[0] * k, y, q[1] * k, w, h, Math.round(Math.atan2(-q[2] * k, -q[3] * k) * 18000 / Math.PI) / 100, fg || '#ffffff', '', glow == null ? 0.9 : glow)); };
const FL = { carpet: [U('CarpetPlain1a'), 1.7], wood: [U('WoodFlooring1a'), 1.5], tile: [U('TileGeneric1a'), 1.4], lino: [U('TileLinoleum1a'), 1.4] };
const M = (a, b, c, d) => [a, b, c, d];                                                          // key, place along the bay (0..1), how far in, y (+ options)
const DR = ['psx_door_1_loose', 'psx_door_2_loose', 'psx_door_3_loose', 'psx_door_4_loose', 'psx_door_mp_1_loose', 'psx_door_mp_6_loose'];
const dummies = [[0.14, 1.1], [0.3, 1.3], [0.7, 1.3], [0.86, 1.1]].map(q => M('clothes_dummy', q[0], q[1]));
const SHOPS = {
    'DOORS R US': [0x2f6fb8, 'carpet', 0x6a8ab0, 0x86b0e0, [0.12, 0.3, 0.5, 0.7, 0.88].map((a, i) => M(DR[i], a, 1.5))],
    'TAPE WORLD': [0x4a2f8a, 'carpet', 0x9a80c8, 0x6a4ab8, [0.15, 0.32, 0.5, 0.68, 0.85].map(a => M('tape_shelf', a, 2.4)).concat([M('home_tv_01', 0.18, 1.0, 0.5), M('home_tv_05', 0.82, 1.0, 0.5)])],
    'THE ARCADE': [0x3a1a6a, 'carpet', 0x3a2a7a, 0x7a3ad0, [M('arcade_cabinet', 0.14, 1.7), M('arcade_cabinet', 0.29, 1.7), M('claw_machine', 0.5, 1.8), M('pinball_machine', 0.7, 1.6), M('arcade_cabinet', 0.87, 1.7)]],
    'SHOES': [0x3a0c0c, 'carpet', 0xc05a5a, 0xf0c8b0, [M('jewelry_case', 0.25, 1.2), M('jewelry_case', 0.75, 1.2), M('home_wall_mirror_01', 0.5, 2.9, 0.9)]],
    'GLASSES IN AN HOUR': [0x14264a, 'tile', 0xffffff, 0xcfe4f0, [M('sunglasses_spinner', 0.18, 1.2), M('sunglasses_spinner', 0.38, 1.7), M('sunglasses_spinner', 0.64, 1.7), M('sunglasses_spinner', 0.84, 1.2)]],
    'KEYS & KEYS': [0x9a2f3a, 'lino', 0xe8d8c0, 0xc8986a, [M('key_rack', 0.2, 2.9, 1.0), M('key_rack', 0.45, 2.9, 1.0), M('key_rack', 0.7, 2.9, 1.0), M('jewelry_case', 0.3, 1.2), M('jewelry_case', 0.76, 1.2)]],
    'RECORDS': [0xd87a1e, 'wood', 0xd8b080, 0xffc870, [M('jukebox', 0.2, 1.4), M('tape_shelf', 0.42, 2.4), M('tape_shelf', 0.6, 2.4), M('instrument_guitar', 0.84, 1.2)]],
    'PRETZELS': [0x7a3a18, 'tile', 0xffe8c8, 0xe8a860, [M('popcorn_cart', 0.24, 1.5), M('cotton_candy_cart', 0.76, 1.6)]],
    'THE GOO SHOP': [0x1a4a1a, 'tile', 0xc8ffc0, 0x5ac85a, [M('lava_lamp_floor', 0.16, 1.2, 0, { light: null }), M('lava_lamp_floor', 0.38, 1.8, 0, { light: null }), M('lava_lamp_floor', 0.62, 1.8, 0, { light: null }), M('lava_lamp_floor', 0.84, 1.2, 0, { light: null })]],
    'FORM 365 EXPRESS': [0xf08aa0, 'wood', 0xf0d0b0, 0xffd8d0, dummies],
    'THE LIMITED FORM': [0x2a1a08, 'carpet', 0xa8d8d0, 0xa8ecd6, dummies],
    'DEPARTMENT STORE': [0x5a3a1a, 'tile', 0xfff0d8, 0xf8dfae, dummies.concat([M('cheval_mirror', 0.5, 2.3)])],
    'NOTHING HAPPENED': [0x9a9aa8, 'tile', 0xf4f4f4, 0xf4f4f4, []],
    'CUBE STOP': [0xf0a030, 'tile', 0xffffff, 0x50c8e0, [M('vending_machine', 0.2, 2.2), M('meshy_round_vending_machine', 0.5, 1.8), M('vending_machine', 0.8, 2.2)]],
    'PHONES': [0x1f8a5a, 'tile', 0xffffff, 0xa8ecd6, [M('jewelry_case', 0.3, 1.3), M('jewelry_case', 0.7, 1.3)]],
    'PIZZA': [0xd8402a, 'tile', 0xffe8c8, 0xffd27a, [M('tulip_table', 0.25, 1.3), M('tulip_table', 0.72, 1.3), M('jukebox', 0.5, 2.3)]],
    'DONUTS': [0xf070b0, 'tile', 0xffd0e8, 0xffc0dc, [M('tulip_table', 0.25, 1.3), M('tulip_table', 0.75, 1.3)]],
    'SALT & LAMP': [0x6a2a1a, 'wood', 0xe0a880, 0xffa590, [M('lava_lamp_floor', 0.2, 1.2, 0, { light: null }), M('potted_plant', 0.5, 1.8), M('lava_lamp_floor', 0.8, 1.2, 0, { light: null })]]
};
const SW = { 'DEPARTMENT STORE': [7.6, 0.528], 'THE ARCADE': [6, 0.528] };
function shop(k, i0, i1, o0, y0, name) {
    const pn = 'w' + k, [bg, fk, ft, back, stuff] = SHOPS[name], fl = FL[fk], m = (i0 + i1) / 2, O = (o, y) => [r2(o0 + o), r2(y0 + y)], D = 3;
    sw(pn, i0, i1, [O(0.3, 0.02), O(D, 0.02)], fl[0], ft, { gain: fl[1], uv: 1.75 });
    sw(pn, i0, i1, [O(D, 0), O(D, 2.7)], PL, back, { gain: 2.1, glow: 0.5 });
    sw(pn, i0, i1, [O(D, 2.7), O(0.3, 2.7)], null, 0xfff4e0, { glow: 0.95 });
    const door = 2; [[i0 + 1, m - door], [m + door, i1 - 1]].forEach(q => { sw(pn, q[0], q[1], [O(0.3, 0), O(0.3, 0.4), O(0.5, 0.4)], MB, WHITE, { gain: 1.3 }); sw(pn, q[0], q[1], [O(0.42, 0.4), O(0.42, 2.7)], null, 0xcfeeff, { kind: 'clear', glow: 0.1 }); });
    for (let i = i0 + 1; i <= i1 - 1; i += 3) if (Math.abs(i + 0.5 - m) >= door - 0.6) sw(pn, i, i + 1, [O(0.36, 0.4), O(0.36, 2.7)], null, WHITE, { mul: 1, w: 0.1 });
    sw(pn, i0, i1, [O(0.3, 2.45), O(0, 2.45), O(0, 3.36)], PL, bg, { gain: 2.1, glow: 0.3 });
    [[i0, i0 + 1], [i1 - 1, i1]].forEach(q => { sw(pn, q[0], q[1], [O(-0.08, 0), O(-0.08, 0.5)], MB, 0xf0c8b8, { gain: 1.3 }); sw(pn, q[0], q[1], [O(-0.06, 0.5), O(-0.06, 3.36)], ST, T.CREAM, GN); });
    const L = WL, a = SW[name] || [Math.min(5.4, 0.6 * name.length + 1.6), 0.92]; sgn(k, L, m, o0 - 0.07, name, y0 + 2.92 - a[1] / 2, a[0], a[1]);
    stuff.forEach(g => { const i = i0 + g[1] * (i1 - i0), q = at(L, i, o0 + g[2]); put(g[0], q[0] * k, q[1] * k, y0 + (g[3] || 0) + 0.02, face(-q[2] * k, -q[3] * k), g[4]); });
}
const cut = (a, b, n) => [...Array(n)].map((_, i) => [Math.round(a + (b - a) * i / n), Math.round(a + (b - a) * (i + 1) / n)]);
const G1 = cut(0, iA, 6), G2 = cut(iB, NW - 1, 6), UPB = cut(0, NW - 1, 18);
const NG = { 1: ['PIZZA', 'KEYS & KEYS', 'CUBE STOP', 'THE LIMITED FORM', 'RECORDS', 'THE ARCADE', 'THE GOO SHOP', 'DOORS R US', 'SHOES', 'DONUTS', 'FORM 365 EXPRESS', 'PHONES'],
    '-1': ['DONUTS', 'PHONES', 'SALT & LAMP', 'SHOES', 'PRETZELS', 'TAPE WORLD', 'GLASSES IN AN HOUR', 'FORM 365 EXPRESS', 'CUBE STOP', 'PIZZA', 'KEYS & KEYS', 'NOTHING HAPPENED'] };
const NU = { 1: ['PHONES', 'SHOES', 'PRETZELS', 'DONUTS', 'GLASSES IN AN HOUR', 'SALT & LAMP', 'FORM 365 EXPRESS', 'TAPE WORLD', 'DEPARTMENT STORE', 'DEPARTMENT STORE', 'NOTHING HAPPENED', 'PRETZELS', 'THE LIMITED FORM', 'PHONES', 'CUBE STOP', 'KEYS & KEYS', 'RECORDS', 'PIZZA'],
    '-1': ['RECORDS', 'CUBE STOP', 'THE LIMITED FORM', 'KEYS & KEYS', 'DOORS R US', 'FORM 365 EXPRESS', 'THE GOO SHOP', 'RECORDS', 'THE ARCADE', 'THE ARCADE', 'SHOES', 'DOORS R US', 'DONUTS', 'PIZZA', 'SALT & LAMP', 'PHONES', 'TAPE WORLD', 'SHOES'] };
/* a balustrade along a line: glass, a white rail, posts */
const guard = (pn, L, k, a, b, o) => { if (b - a < 2) return; sw(pn, a, b, [[o, UP + 0.1], [o, UP + 0.98]], null, 0xbfeaf0, { kind: 'clear', glow: 0.12, ds: true }); sw(pn, a, b, [[o - 0.05, UP + 0.98], [o - 0.05, UP + 1.08], [o + 0.05, UP + 1.08], [o + 0.05, UP + 0.98]], null, WHITE, { ds: true, glow: 0.2 });
    const st = Math.max(1, Math.round((b - a) / Math.max(1, Math.round((b - a) / 9)))); for (let i = a; i <= b; i += st) { const q = at(L, i, o); P.push({ s: 'cyl', p: [r2(q[0] * k), UP, r2(q[1] * k)], r: 0.045, h: 1.02, seg: 6, tint: WHITE }); } };
/* a slanted wall from the foot of a stair to its head: its top runs from y0 to y1, its foot goes into the ground (or it is `h` thick) */
const slant = (a, b, y0, y1, w, key, tint, x, h) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), H = h || (y1 - y0); P.push(Object.assign({ s: 'box', p: [r2((a[0] + b[0]) / 2), r2(y0 - H), r2((a[1] + b[1]) / 2)], size: [w, r2(H), r2(L)], ry: r2(-Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI), shear: [r2(y1 - y0), r2(L)], under: true, uv: 1.75, tint }, key ? { key } : {}, x || {})); };
[1, -1].forEach(k => {
    const w = 'w' + k, b = 'b' + k, neon = k > 0 ? PINK : AQ;
    G1.concat(G2).forEach((q, i) => shop(k, q[0], q[1], 0, 0, NG[k][i]));
    UPB.forEach((q, i) => { const n = NU[k][i]; if (n === NU[k][i - 1]) return; const two = n === NU[k][i + 1]; shop(k, q[0], two ? UPB[i + 1][1] : q[1], 2.6, UP, n); });
    /* the upper floor's edge: white, a neon line under it, the gallery's floor with a band of colour, the glass */
    [[0, iA], [iB, NW - 1]].forEach(q => { sw(w, q[0], q[1], [[0, UP - 0.14], [-0.14, UP - 0.14], [-0.14, UP + 0.13], [0.3, UP + 0.13]], null, WHITE, { glow: 0.15 }); sw(w, q[0], q[1], [[-0.17, UP - 0.08], [-0.17, UP]], null, neon, { glow: 1 }); guard(w, WL, k, q[0], q[1], 0.05); });
    sw(w, 0, NW - 1, [[0.2, UP + 0.1], [3, UP + 0.1]], TERR, FLOOR, FG); sw(w, 0, NW - 1, [[1.5, UP + 0.115], [1.85, UP + 0.115]], MB, k > 0 ? T.CORAL : AQ, IN);
    /* over the upper shops: a stucco band, a white cornice, the tiled eaves leaning back */
    const e = 2.6; sw(w, 0, NW - 1, [[e, UP + 3.36], [e, UP + 4.7]], ST, T.CORAL, GN); sw(w, 0, NW - 1, [[e - 0.04, UP + 3.5], [e - 0.04, UP + 3.6]], null, k > 0 ? AQ : PINK, { glow: 1 });
    sw(w, 0, NW - 1, [[e, UP + 4.6], [e - 0.35, UP + 4.7], [e - 0.35, UP + 5], [e - 0.1, UP + 5]], null, WHITE, { glow: 0.15 }); sw(w, 0, NW - 1, [[e - 0.2, UP + 5], [e + 0.7, UP + 7.2]], U('MetalRoofTiles1a'), 0x5fdcd8, { gain: 2.6, glow: 0.2, uv: 1.75 });
    /* ── the balcony ── */
    const dia = i => { const q = BP[i]; return sOf(q); }, HW = 3.6, sl = [...Array(NB).keys()].filter(i => Math.abs(dia(i)) < HW), s0 = sl[0], s1 = sl[sl.length - 1];   // the stair's mouth
    const esc = v => near(BP, (A - 6.5) * C, (v - 6.5) * C), e1 = esc(1.02), e2 = esc(-0.02), d1 = NB - 1 - e1, d2 = NB - 1 - e2;                                      // the escalators' mouths, one at each end
    const runs = [[0, d2], [d1, s0], [s1, e1], [e2, NB - 1]];
    runs.forEach((q, n) => { const [a, z] = q, long = n === 1 || n === 2;
        sw(b, a, z, [[0.3, UP - 0.75], [0, UP - 0.75], [0, UP - 0.14]], PL, T.CORAL, { gain: 1.9, glow: 0.12 }); sw(b, a, z, [[0, UP - 0.14], [-0.14, UP - 0.14], [-0.14, UP + 0.13], [0.55, UP + 0.13]], null, WHITE, { glow: 0.15 }); sw(b, a, z, [[-0.17, UP - 0.08], [-0.17, UP]], null, neon, { glow: 1 });
        sw(b, a, z, [[0.55, UP + 0.125], [1.0, UP + 0.125]], MB, k > 0 ? T.CORAL : AQ, IN); if (long) sw(b, a, z, [[1.2, UP + 0.125], [1.3, UP + 0.125]], MB, T.TERRA, IN);
        { sw(b, a, z, [[0.04, 0], [0.04, 0.4], [0.7, 0.4]], MB, 0xf0c8b8, { gain: 1.3 }); sw(b, a, z, [[0.7, 0.4], [0.7, UP - 0.75]], PL, k > 0 ? 0xffd8d0 : 0xa8ecd6, { gain: 1.9, glow: 0.45 }); sw(b, a, z, [[0.7, UP - 0.76], [0.1, UP - 0.76]], null, 0xfff4e0, { glow: 0.95 }); sw(b, a, z, [[0.08, 0.4], [0.08, UP - 0.75]], null, 0xcfeeff, { kind: 'clear', glow: 0.1 });
            for (let i = a; i <= z; i += 7) { const p = at(BP, i, 0.06); P.push({ s: 'box', p: [r2(p[0] * k), 0.4, r2(p[1] * k)], size: [0.09, UP - 1.15, 0.09], ry: r2(-Math.atan2(p[2] * k, p[3] * k) * 180 / Math.PI), tint: WHITE }); }
            (long ? [0.2, 0.5, 0.8] : [0.3, 0.7]).forEach((g, j) => { const p = at(BP, a + (z - a) * g, 0.4); put('clothes_dummy', p[0] * k, p[1] * k, 0.4, face(-p[2] * k, -p[3] * k)); });
        }
        guard(b, BP, k, a, z, 0.05); });
    /* its floor, laid from the front to the shops behind it */
    { const st = i => { const q = BP[i], s = sOf(q); if (Math.abs(s) < HW + 0.05) return W2(s, (5 - 13) * C * R2); if (i >= e1 && i <= e2) return [X(3.5), q[1]]; if (i >= d2 && i <= d1) return [q[0], X(3.5)]; return [q[0] + q[2] * 0.5, q[1] + q[3] * 0.5]; }, wl = q => W2(sOf(q), -(f(sOf(q)) + 0.3)), mix = (a, z, m) => [r2((a[0] + (z[0] - a[0]) * m) * k), r2((a[1] + (z[1] - a[1]) * m) * k)];
        for (let i = 0; i + 2 < NB; i += 2) { const a = st(i), c = st(i + 2), az = wl(a), cz = wl(c); [[0, 1, 0.1, TERR, FLOOR, FG]].forEach(m => P.push(Object.assign({ s: 'poly', p: [0, r2(UP + m[2] - 0.012), 0], pts: [mix(a, az, m[0]), mix(a, az, m[1]), mix(c, cz, m[1]), mix(c, cz, m[0])], h: 0.012, sides: false, key: m[3], tint: m[4], uv: 3.5 }, m[5]))); } }
    [[Math.round((d1 + s0) / 2), 'THE FOOD COURT'], [Math.round((s1 + e1) / 2), k > 0 ? 'THE LIMITED FORM' : 'FORM 365 EXPRESS']].forEach(q => sgn(k, BP, q[0], -0.07, q[1], UP - 0.75, 3.9, 0.56));
    /* the grand stair: seven metres wide, straight down the diagonal */
    const S0 = (5 - 13) * C * R2, S1 = (6.9 - 13) * C * R2, a0 = W2(0, S0), a1 = W2(0, S1), N = 14;                                                                 // t of its head and its foot
    F.push({ k: 'ramp', x0: r2(a1[0] * k), z0: r2(a1[1] * k), x1: r2(a0[0] * k), z1: r2(a0[1] * k), w: 7, h0: 0, h1: UP, edge: 0.05, draw: false });
    const bar = (s, t, w0, d, y, h, key, tint, x) => { const q = W2(s, t); P.push(Object.assign({ s: 'box', p: [r2(q[0] * k), r2(y), r2(q[1] * k)], size: [r2(w0), r2(h), r2(d)], ry: -45, uv: 1.75 }, key ? { key } : {}, tint != null ? { tint } : {}, x || {})); };
    for (let i = 0; i < N; i++) { const t = S1 + (S0 - S1) * (i + 0.5) / N, h = UP * (i + 1) / N, d = Math.abs(S1 - S0) / N; bar(0, t, 7, d + 0.02, 0, h - 0.05, MB, i % 2 ? 0xfff0e4 : 0xffdccc, { gain: 1.3 }); bar(0, t + d / 2 - 0.05, 7, 0.12, h - 0.05, 0.05, null, k > 0 ? T.CORAL : AQ, { glow: 0.25 }); }
    [-1, 1].forEach(g => { const lo = W2(g * 3.62, S1 + 0.1).map(v => v * k), hi = W2(g * 3.62, S0).map(v => v * k); slant(lo, hi, 0.3, UP + 0.3, 0.34, ST, T.CREAM, GN); slant(lo, hi, 0.42, UP + 0.42, 0.46, null, WHITE, { glow: 0.15 }, 0.12);
        [[S1 + 0.1, 0.9], [S0 + 0.1, UP + 0.6]].forEach(q => { const z = W2(g * 3.62, q[0]); P.push({ s: 'cyl', p: [r2(z[0] * k), 0, r2(z[1] * k)], r: 0.3, h: q[1], seg: 14, key: MB, tint: 0xf0c8b8, gain: 1.3 }, { s: 'dome', p: [r2(z[0] * k), r2(q[1] + 0.02), r2(z[1] * k)], r: 0.34, h: 0.5, seg: 14, tint: 0xfff2d0, glow: 1 }); }); });
    /* the escalators, one up each wall */
    [[1, 0], [0, 1]].forEach(o => { const g = (u, v) => o[0] ? [X(u) * k, Z(v) * k] : [X(v) * k, Z(u) * k], a = g(5.25, 0.5), z = g(3.5, 0.5); F.push({ k: 'ramp', x0: r2(a[0]), z0: r2(a[1]), x1: r2(z[0]), z1: r2(z[1]), w: 3.44, h0: 0, h1: UP, edge: 0, draw: false });
        for (let i = 0, n = 16; i < n; i++) { const m = (i + 0.5) / n, h = UP * (i + 1) / n, c = [a[0] + (z[0] - a[0]) * m, a[1] + (z[1] - a[1]) * m], d = 1.75 * C / n + 0.02, sz = (w, y, l) => o[0] ? [r2(l), y, w] : [w, y, r2(l)], e = [a[0] + (z[0] - a[0]) * i / n, a[1] + (z[1] - a[1]) * i / n]; P.push({ s: 'box', p: [r2(c[0]), 0, r2(c[1])], size: sz(2.9, r2(h), d), key: U('MetalSubwayGrill1a'), tint: 0xc4ccd6, gain: 1.6, uv: 0.875 }, { s: 'box', p: [r2(e[0]), r2(h), r2(e[1])], size: sz(2.9, 0.02, 0.07), tint: 0xffd84a, glow: 0.6 }); }
        [0.05, 0.95].forEach(v => { const lo = g(5.3, v), ue = v < 0.5 ? 3.5 : 4.3, hi = g(ue, v), R = r2(UP * (5.3 - ue) / 1.8);   // the inner side stops at the balcony's rim, its own rail goes on from there
            slant(lo, hi, 0.12, R + 0.12, 0.3, PL, k > 0 ? T.CORAL : T.MINT, { gain: 1.9, glow: 0.2 }); slant(lo, hi, 0.62, R + 0.62, 0.05, null, 0xbfeaf0, { kind: 'clear', glow: 0.12 }, 0.5); slant(lo, hi, 0.72, R + 0.72, 0.16, null, 0x2a2c34, {}, 0.1); slant(lo, hi, 0.2, R + 0.2, 0.38, null, WHITE, { glow: 0.15 }, 0.1); }); });
});
/* ── the ground: the balconies in fine rows (their square corners are under the round floor's rim), the rest is the mall's floor ── */
const G = 0.4375, SLOT = 3.6;
for (let j = 0; ; j++) { const z = -44 + G * (j + 0.5); if (z > 2) break; let a = null;
    for (let i = 0; i < 110; i++) { const x = -44 + G * (i + 0.5), u = x / C + 6.5, v = z / C + 6.5, s = sOf([x, z]), t = tOf([x, z]), out = Math.max(0, u), dn = Math.max(0, v), mouth = Math.abs(s) < SLOT && t > (5 - 13) * C * R2, esc = (v > 0 && v < 1 && u > 3.5) || (u > 0 && u < 1 && v > 3.5);
        const B = A - 0.2, on = !mouth && !esc && -t < f(s) + 2.4 && Math.pow(out / B, EX) + Math.pow(dn / B, EX) < 1; if (on && a === null) a = x - G / 2; if (!on && a !== null) { const w = r2(x - G / 2 - a), c = a + w / 2; [1, -1].forEach(k => F.push({ k: 'plateau', x: r3(c * k), z: r3(z * k), w, d: G + 0.01, h: UP, edge: 0.02 })); a = null; } } }
/* ── the floor: bands of colour that run with the walls and draw together down the halls; a sun in the middle ── */
const ribbon = (a, b, key, tint, x) => [1, -1].forEach(k => { const pt = []; for (let s = -SE; s <= SE; s += 2) { const lo = f(s) * a, hi = f(s) * b; pt.push([s, lo, hi]); } for (let i = 0; i + 1 < pt.length; i++) { const p = pt[i], q = pt[i + 1]; P.push(Object.assign({ s: 'poly', p: [0, 0.05, 0], pts: [W2(p[0], -p[1]), W2(p[0], -p[2]), W2(q[0], -q[2]), W2(q[0], -q[1])].map(v => [r2(v[0] * k), r2(v[1] * k)]), h: 0.012, sides: false, key, tint, uv: 1.75, gain: 1.25 }, x || {})); } });
/* (the plain floor is laid round the two basins: a patch that would lie over the water is left out, its edge is under the basin's rim) */
const inBasin = (x, z) => Math.pow(Math.abs(Math.abs(x) - 10.5) / 2.1, 3.2) + Math.pow(Math.abs(z) / 6.2, 3.2) < 1;
const lay = (a, b, c, d) => P.push(Object.assign({ s: 'poly', p: [0, 0.03, 0], pts: [W2(a, c), W2(a, d), W2(b, d), W2(b, c)].map(v => [r2(v[0]), r2(v[1])]), h: 0.02, sides: false, key: TERR, tint: FLOOR, uv: 3.5 }, FG));
const patch = (a, b, c, d) => { const q = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const w = W2(a + (b - a) * i / 4, c + (d - c) * j / 4); q.push(inBasin(w[0], w[1])); } if (!q.some(v => v)) return lay(a, b, c, d); if (q.every(v => v) || b - a < 0.6) return; const m = (a + b) / 2, n = (c + d) / 2; patch(a, m, c, n); patch(m, b, c, n); patch(a, m, n, d); patch(m, b, n, d); };
for (let s0 = -16; s0 < 16; s0 += 4) for (let t0 = -16; t0 < 16; t0 += 4) patch(s0, s0 + 4, t0, t0 + 4);
for (let s0 = -SE; s0 < SE; s0 += 2) { const g = v => f(v) + 0.6; if (Math.abs(s0 + 1) < 16) [1, -1].forEach(k => P.push(Object.assign({ s: 'poly', p: [0, 0.03, 0], pts: [W2(s0, -16), W2(s0, -g(s0)), W2(s0 + 2, -g(s0 + 2)), W2(s0 + 2, -16)].map(v => [r2(v[0] * k), r2(v[1] * k)]), h: 0.02, sides: false, key: TERR, tint: FLOOR, uv: 3.5 }, FG))); else P.push(Object.assign({ s: 'poly', p: [0, 0.03, 0], pts: [W2(s0, -g(s0)), W2(s0, g(s0)), W2(s0 + 2, g(s0 + 2)), W2(s0 + 2, -g(s0 + 2))].map(v => [r2(v[0]), r2(v[1])]), h: 0.02, sides: false, key: TERR, tint: FLOOR, uv: 3.5 }, FG)); }
 ribbon(0.40, 0.47, MB, T.CORAL, BR); ribbon(0.485, 0.5, MB, T.TERRA, IN); ribbon(0.70, 0.78, MB, T.MINT, BR); ribbon(0.795, 0.81, MB, AQ, IN);
const disc = (r, y, tint, x) => P.push(Object.assign({ s: 'cyl', p: [0, y, 0], r, h: 0.02, seg: 56, key: MB, tint, uv: 1.75, gain: 1.5, glow: 0.3 }, x || {}));
disc(8.3, 0.055, AQ); disc(8.0, 0.065, T.CREAM); disc(6.9, 0.075, T.CORAL); disc(6.6, 0.085, T.LEMON); disc(4.3, 0.11, T.CREAM); disc(4.0, 0.12, AQ); disc(3.7, 0.13, T.CREAM);
for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, w = 0.13; P.push({ s: 'poly', p: [0, 0.095, 0], pts: [[a - w, 4.2], [a, 6.45], [a + w, 4.2]].map(q => [r2(Math.cos(q[0]) * q[1]), r2(Math.sin(q[0]) * q[1])]), h: 0.015, sides: false, key: MB, glow: 0.22, tint: i % 2 ? T.CORAL : T.TERRA, gain: 1.3 }); }
/* ── the fountains: a long round basin each side of the sun (three squares of shallow water, walked through) ── */
[1, -1].forEach(k => { const cx = -10.5, N = 44, el = (a, b, i) => { const t = 2 * Math.PI * i / N, c = Math.cos(t), q = Math.sin(t), r = 1 / Math.pow(Math.pow(Math.abs(c) / a, 3.2) + Math.pow(Math.abs(q) / b, 3.2), 1 / 3.2); return [r2((cx + c * r) * k), r2(q * r * k)]; }, O = i => el(2.4, 6.7, i), I = i => el(1.72, 5.2, i);
    F.push({ k: 'stream', id: 'mall:fountain:' + (k > 0 ? 'w' : 'e'), absY: true, pts: [[cx * k, -5.2], [cx * k, 5.2]], w: C, y: 0.4, depth: 0.6, key: 'water', bank: 0, rects: [k > 0 ? [X(3), Z(5), X(4), Z(8)] : [X(9), Z(5), X(10), Z(8)]] });
    for (let i = 0; i < N; i++) P.push({ s: 'poly', p: [0, 0.3, 0], pts: [O(i), O(i + 1), I(i + 1), I(i)], h: 0.06, sides: false, key: MB, tint: 0xfff0e8, gain: 1.35, uv: 1.75 });
    const ring = q => [...Array(N)].map((_, i) => q(i)); P.push({ s: 'sweep', path: ring(O), closed: true, prof: [[0, 0], [0, 0.36]], key: U('TileSubway1a'), tint: k > 0 ? AQ : T.CORAL, gain: 1.4, uv: 1.75, ds: true }, { s: 'sweep', path: ring(I), closed: true, prof: [[0, -0.6], [0, 0.36]], key: U('TileSubway1a'), tint: AQ, gain: 1.4, uv: 1.75, ds: true });
    [-6, 6].forEach(z => { P.push({ s: 'cyl', p: [cx * k, 0.36, z], r: 0.42, r2: 0.6, h: 0.5, seg: 20, key: PL, tint: T.CORAL, gain: 1.9 }); put('giant_fern', cx * k, z, 0.8, 0, { h: 1.3 }); });
    [-4, -2, 0, 2, 4].forEach((z, i) => { const H = [1.0, 1.6, 2.2, 1.6, 1.0][i]; P.push({ s: 'cyl', p: [cx * k, -0.1, z], r: 0.1, r2: 0.05, h: H, seg: 8, tint: 0xdff8ff, kind: 'clear', glow: 0.7, cap: false }, { s: 'dome', p: [cx * k, r2(H - 0.15), z], r: 0.3, h: 0.22, seg: 10, tint: 0xeafcff, kind: 'clear', glow: 0.7 }); }); });
/* ── the covers: every one round ── */
const ghost = (u0, v0, u1, v1, h) => { const w = (u1 - u0) * C - 0.2, d = (v1 - v0) * C - 0.2, n = Math.round(d / 1.1), t = r2(d / n), cx = X((u0 + u1) / 2), cz = Z((v0 + v1) / 2); for (let i = 0; i < n; i++) { const z = r2(cz - d / 2 + t * (i + 0.5)); F.push({ k: 'wall', x0: r2(cx - w / 2 + t / 2), z0: z, x1: r2(cx + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: h, y0: 0 }); } };
const cy = (x, y, z, r, h, key, tint, o) => P.push(Object.assign({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h, seg: 30, uv: 1.75 }, key ? { key, gain: 1.35 } : {}, { tint }, o || {}));
const stands = [['PRETZELS', T.CORAL, ['popcorn_cart', 'cotton_candy_cart']], ['GLASSES IN AN HOUR', AQ, ['sunglasses_spinner', 'sunglasses_spinner']], ['DONUTS', T.HOT, ['popcorn_cart', 'plush_prizes']], ['PHONES', T.LILAC, ['sunglasses_spinner', 'balloons']]]; let ks = 0;
MAP.forEach((row, v) => [...row].forEach((c, u) => { const x = X(u + 0.5), z = Z(v + 0.5);
    if (c === 'P') { ghost(u, v, u + 1, v + 1, 3); cy(x, 0, z, 1.6, 0.42, U('TileSubway1a'), u < 6 ? AQ : T.CORAL); cy(x, 0.42, z, 1.72, 0.1, U('WoodFlooring1a'), 0xffe0b8); cy(x, 0.52, z, 1.15, 0.4, MB, WHITE, { r2: 1.25 }); cy(x, 0.9, z, 1.12, 0.05, null, 0x4a3524);
        put('palm_tree', x, z, 0.85, u * 47, { h: 4.6 }); [20, 95, 170, 245, 320].forEach(a => put('fern', x + Math.cos(a / 57.3) * 0.75, z + Math.sin(a / 57.3) * 0.75, 0.9, a)); }
    if (c === 'K') { const [name, tint, stock] = stands[ks++]; ghost(u, v, u + 1, v + 1, 3.2); cy(x, 0, z, 1.6, 0.95, PL, tint, { gain: 1.9 }); cy(x, 0.12, z, 1.62, 0.12, null, WHITE); cy(x, 0.95, z, 1.72, 0.1, MB, WHITE); cy(x, 1.05, z, 0.16, 1.7, null, WHITE);
        for (let i = 0; i < 16; i++) P.push({ s: 'cyl', p: [x, 2.72, z], r: 1.85, r2: 0.25, h: 0.85, a0: i * 22.5, arc: 22.5, seg: 2, cap: false, ds: true, key: PL, tint: i % 2 ? WHITE : tint, gain: 1.9, glow: 0.12 }, { s: 'cyl', p: [x, 2.48, z], r: 1.86, h: 0.25, a0: i * 22.5, arc: 22.5, seg: 2, cap: false, ds: true, key: PL, tint: i % 2 ? WHITE : tint, gain: 1.9, glow: 0.12 });
        cy(x, 3.57, z, 0.26, 0.12, null, WHITE); P.push({ s: 'dome', p: [x, 3.68, z], r: 0.24, h: 0.4, seg: 12, tint: T.LEMON, glow: 0.8 });
        [0, 1].forEach(i => { const a = -45 + i * 180; put(stock[i], x + Math.cos(a / 57.3) * 0.85, z + Math.sin(a / 57.3) * 0.85, 1.05, 45 + i * 180, { h: 1.05 }); });
        [0, 180].forEach(a => { const n = [Math.sin((a + 45) / 57.2958), Math.cos((a + 45) / 57.2958)]; P.push(BOX.sign(name, x + n[0] * 1.68, 0.22, z + n[1] * 1.68, 2.0, 0.55, a + 45, '#ffffff', '', 0.6)); }); }
    if (c === 'C' && row[u + 1] === 'C') { const cx = X(u + 1), n = 14, R = 1.68, half = 1.75, cap = r => { const p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; p.push([cx + half + Math.cos(a) * r, z + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + Math.PI * i / n; p.push([cx - half + Math.cos(a) * r, z + Math.sin(a) * r]); } return p.map(q => [r2(q[0]), r2(q[1])]); };
        ghost(u, v, u + 2, v + 1, 2.2); P.push({ s: 'poly', p: [0, 0, 0], pts: cap(R), h: 0.3, key: PL, tint: u > 6 ? T.CORAL : AQ, gain: 1.9, uv: 1.75 }, { s: 'poly', p: [0, 0.3, 0], pts: cap(R + 0.06), h: 0.08, tint: 0xf4f6f8, glow: 0.35, shine: 60 }, { s: 'poly', p: [0, 0.39, 0], pts: cap(R - 0.22), h: 0.02, sides: false, key: U('CarpetPlain1a'), tint: 0xd03a50, gain: 1.8 });
        put(u > 6 ? 'car_pack_1' : 'car_pack_7', cx, z, 0.41, 90, { span: 5 }); P.push(BOX.sign('WIN THIS CAR', cx, 0.02, z + 1.7, 2.2, 0.27, 0, '#ffffff', '', 0.6), BOX.sign('WIN THIS CAR', cx, 0.02, z - 1.7, 2.2, 0.27, 180, '#ffffff', '', 0.6)); }
}));
/* ── the ends of the concourse: glass, the way out to the car park, the mall's name ── */
[1, -1].forEach(k => { const e = -SE, w = HALL + 5.6, seg = [[w, 2.6], [-2.6, -w]], L = (a, b) => [W2(e, a), W2(e, b)].map(q => { const n = W2(-1, 0); return rot(k, [q[0], q[1], n[0], n[1]]); }), wq = (a, b, prof, key, tint, x) => P.push(Object.assign({ s: 'sweep', path: L(a, b), prof, uv: 3.5 }, key ? { key } : {}, { tint }, x || {}));
    seg.forEach(q => { wq(q[0], q[1], [[0, 0], [0, 0.45]], MB, 0xf0c8b8, { gain: 1.3 }); wq(q[0], q[1], [[0.05, 0.45], [0.05, 3]], null, 0xcfeeff, { kind: 'clear', glow: 0.1 }); }); wq(w, -w, [[0.05, 3.3], [0.05, 7.2]], null, 0xcfeeff, { kind: 'clear', glow: 0.12 }); wq(w, -w, [[-0.1, 3], [-0.1, 3.3]], null, WHITE, { glow: 0.15 });
    for (let t = -w; t <= w + 0.01; t += 2.6) if (Math.abs(t) > 2) wq(t + 0.07, t - 0.07, [[-0.06, 0], [-0.06, 7.2]], null, WHITE); wq(w, -w, [[0, 7.2], [0, 8.6]], ST, T.CORAL, GN); wq(w, -w, [[-0.35, 8.3], [-0.35, 8.6], [0, 8.6]], null, WHITE, { glow: 0.15 }); wq(w, -w, [[-0.2, 8.6], [0.7, 10.8]], U('MetalRoofTiles1a'), 0x5fdcd8, { gain: 2.6, glow: 0.2, uv: 1.75 });
    const q = W2(e + 0.12, 0); P.push(BOX.sign('BAYSIDE MALL', q[0] * k, 5.1, q[1] * k, 10, 1.6, k > 0 ? 135 : 315, '#ffffff', '', 1));
    /* what stands in the halls */
    const hall = (key, s, t, fc, o) => { const z = W2(-s, t); put(key, z[0] * k, z[1] * k, (o && o.y) || 0, (fc + (k > 0 ? 0 : 180)) % 360, o && Object.assign({}, o, { y: r2(o.y || 0) })); };
    [38, 46].forEach(s => { const z = W2(-s, 0), x = z[0] * k, zz = z[1] * k; cy(x, 0, zz, 1.7, 0.42, U('TileSubway1a'), k > 0 ? T.CORAL : AQ); cy(x, 0.42, zz, 1.8, 0.1, U('WoodFlooring1a'), 0xffe0b8); cy(x, 0.52, zz, 1.2, 0.42, MB, WHITE); put('palm_tree', x, zz, 0.88, s * 31, { h: 5.2 }); [30, 150, 270].forEach(a => put('fern', x + Math.cos(a / 57.3) * 0.75, zz + Math.sin(a / 57.3) * 0.75, 0.9, a)); });
    hall('city_bench', 42, -4.5, 135); hall('city_bench', 42, 4.5, 315); hall('mall_bin', 40, 4.6, 0); hall('claw_machine', 50, -5, 135); hall('meshy_round_vending_machine', 50, 5, 315); hall('potted_plant', 53.5, -3.4, 0); hall('potted_plant', 53.5, 3.4, 0); hall('balloons', 34.5, 5.2, 45); });
/* ── outside: the pavement round the building, the car park ── */
const ground = (s0, s1, t0, t1, y, key, tint, g) => [1, -1].forEach(k => P.push({ s: 'poly', p: [0, y, 0], pts: [W2(s0, -t0[0]), W2(s0, -t1[0]), W2(s1, -t1[1]), W2(s1, -t0[1])].map(v => [r2(v[0] * k), r2(v[1] * k)]), h: 0.012, sides: false, key, tint, uv: 3.5, gain: g || 1 }));
const ED = 66, lim = s => Math.max(0, ED * 1.414 - Math.abs(s));
for (let s = -114; s < 114; s += 4) { const g = v => Math.abs(v) <= SE + 0.1 ? f(v) + 5.6 : 0, wk = v => g(v) + 3.5, a = g(s), b = g(s + 4), solid = (Math.abs(s + 2) < SE), t0 = solid ? [a, b] : [0, 0], t1 = solid ? [wk(s), wk(s + 4)] : (Math.abs(s + 2) < SE + 6 ? [20, 20] : [0, 0]); if (t1[0]) ground(s, s + 4, t0, t1, 0.02, U('ConcreteSidewalk1a'), 0xffffff, 1.2); ground(s, s + 4, t1, [Math.max(t1[0], lim(s)), Math.max(t1[1], lim(s + 4))], 0.012, U('AsphaltRoad1a'), 0x5c606e, 1.0); }
const inPark = (x, z) => { const s = Math.abs(sOf([x, z])), t = Math.abs(tOf([x, z])); return t > (s < SE + 8 ? f(s) + 13 : 6) && Math.max(Math.abs(x), Math.abs(z)) < 62; };
const cars = ['car_pack_1', 'car_pack_3', 'car_suv', 'car_pack_4', 'car_taxi', 'car_pack_6', 'car_cadillac', 'car_pack_7', 'car_pack_2']; let n = 0;
for (let zz = -73; zz <= 73; zz += 15) for (let xx = -76; xx <= 76; xx += 3.2) { if (!inPark(xx, zz) || !inPark(xx + 3.2, zz)) continue; P.push({ s: 'box', p: [r2(xx), 0.02, zz], size: [0.12, 0.02, 9.6], tint: 0xf4f4ec }); if (Math.abs(xx % 12) < 1.6) continue; [-2.5, 2.5].forEach((d, i) => { n++; if ((n * 7919) % 100 < 42) put(cars[(n * 5) % 9], xx + 1.6, zz + d, 0.02, i ? 180 : 0); }); if (n % 14 === 3) put('palm_tree', xx, zz, 0, n * 40, { h: 6 }); }
for (let i = 10; i < NW; i += 22) [1, -1].forEach(k => { const q = at(WL, i, 7.4); put('palm_tree', q[0] * k, q[1] * k, 0, i * 13, { h: 5.4 }); });

/* the street round it: a lawn, the pavement, Bayside's own low houses with their backs to the sky */
[0, 90, 180, 270].forEach((ro, si) => { const a = ro * Math.PI / 180, W = (x, z) => [r2(x * Math.cos(a) + z * Math.sin(a)), r2(-x * Math.sin(a) + z * Math.cos(a))]; const g = W(0, -74), sx = si % 2;
    P.push({ s: 'box', p: [g[0], 0.005, g[1]], size: sx ? [16, 0.05, 164] : [164, 0.05, 16], key: U('ConcreteSidewalk1a'), tint: 0xffffff, gain: 1.2, uv: 3.5 }); const h = W(0, -64.6); P.push({ s: 'box', p: [h[0], 0, h[1]], size: sx ? [1.4, 0.9, 118] : [118, 0.9, 1.4], key: 'grass_2', tint: 0x9ad070, gain: 1.2, uv: 1.75 });
    [-63, -45.5, -28, -8.75, 8.75, 26.25, 43.75, 61.25].forEach((x, i) => { const q = W(x, -76), d = [14, 17.5, 10.5, 14, 17.5, 14, 10.5, 14][(i + si) % 8]; F.push({ k: 'texbuilding', id: `mall:row:${si}:${i}`, x: q[0], z: q[1], w: d, d: 10.5, rot: (360 - ro) % 360, storeys: 2 + ((i * 5 + si * 3) % 4), seed: 300 + si * 20 + i, y: 0 }, ); }); });
const LOOK = Object.assign({}, SIGNS.LOOKS.mall, { PRETZELS: [['wood', 'lobster', '#ffe2a0', '#7a3a18', { at: 3.64 }], SIGNS.LOOKS.mall.PRETZELS], 'WIN THIS CAR': ['box', 'racing', '#fff23a', '#b8182a', {}], 'BAYSIDE MALL': ['raised', 'righteous', '#ffffff', '#ff5a9a', { glow: 1 }] });
SIGNS.dress(P, LOOK);
const WD = 47 * C;
const room = { label: 'BAYSIDE MALL', sub: 'THE PVP BOARD · THE ATRIUM', kind: 'box', noWalkers: true, placed: true,
    shell: { w: WD, d: WD, h: 24, wallH: 24, open: true, edge: 'open', matte: true, floor: TERR, wall: U('PlasterWallPainted2a'), dado: U('TileMarble2d'), trim: 'metal', ceiling: 'ceiling', apron: 'urban_street', skirt: 'concrete', apronColor: 0xc9c6bd, floorColor: 0xece7da, pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xffecd0, ambient: 1.0 },
        sky: { night: 0, tint: 0xffe4c8, tintAmt: 0.2, stars: 0.05, nebula: 0.2, day: 1, clouds: 0.3, fog: { color: 0xd8e6f4, amount: 0.3, top: 0.1, band: 0.5, density: 0.006 }, scenery: 'city', density: 0.5 }, look: '@@HQ_ROOM_LOOKS.mall@@' },
    terrain: { res: 0.4375, oddField: true, floor: TERR, cliff: PL, path: U('TileMarble2d'), noise: { amp: 0, scale: 6 }, outer: false, features: F.concat([{ k: 'arch', id: 'mall:pvp', x: 0, z: 0, y: 0, paths: PATHS, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(11.5), y: 0, face: 45 },
    battle: { on: true, pvp: true, label: 'Bayside Mall', S, sq: C, x: 0, z: 0, layout: 'corner', p1: [[1, 11], [0, 11], [2, 11], [0, 12], [2, 12]], p2: [[11, 1], [12, 1], [10, 1], [12, 0], [10, 0]], cube1: [1, 12], cube2: [11, 0], nexus: [5, 5] } };
module.exports = { id: 'pvp_bayside_mall', label: 'Bayside Mall', room, MAP, PTS: { WL, BP } };
