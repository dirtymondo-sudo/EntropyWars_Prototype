/* THE PVP MAP OF THE SKI LODGE (2026-12-25; a new map, it takes Mount Shasta's place in PvP): the village green at the foot of the ski mountain, 13 x 13, teams in opposite corners.
     node bake-pvp-map.js docs/areas/pvp/ski_lodge.js
   Laid whole, not cut: the story's Lodge, Rental Hut, Inn, Ski Shop, Ski Patrol, Top Station and lift pylons are read out of the story room and stood again round the green
   (a rebuilt house reaches this map on the next bake). Two ski runs come down out of the two empty corners and meet on a round timber sun deck: nothing follows the board's square.
   Notes: docs/notes/areas-complexes.md "THE SKI LODGE, THE PVP MAP". */
'use strict';
const { parts, pack } = require('../mountains/kit.js'), SIGNS = require('../mountains/signs.js'), KIT = require('../mountains/districts/K.js').kit;
const SNOW = { key: 'ice', tint: 0xf4f8ff, glow: 0.3, gain: 1.9 }, WD = 'urban:WoodPainted1a', WG = 'urban:WoodGeneric1a', MT = 'urban:MetalWallRibbed1a';
const id = 'pvp_ski_lodge', from = 'site_prebuilt_shasta_ow_lodge';
const C = 3.5, L = 1.75, W = 58, D = 58, N = 13, BU = 22, BV = 23, HX = W * C / 2, HZ = D * C / 2, r2 = v => Math.round(v * 100) / 100, b64 = b => Buffer.from(b).toString('base64');

/* THE PLAN (north at the top): R ski rack, G snow groomer (two squares), W log pile, M snowman, H hot tub, P picnic table, S snowmobile (all solid). The hills are not in it: see `rise` */
const BOARD = [
    '.............',
    '......R......',
    '......R.GG...',
    '.....S.....WW',
    '....M...P....',
    '............H',
    '.............',
    'H............',
    '....P...M....',
    'WW.....S.....',
    '...GG.R......',
    '......R......',
    '.............'];
const TALL = { R: 1.9, G: 3, W: 2, M: 2.25, H: 1.2, P: 1, S: 1.4 };
const X = u => r2((BU + N / 2 - W / 2 + u) * C), Z = v => r2((BV + N / 2 - D / 2 + v) * C);   // (0, 0) = the middle of the board, a unit = a square
const cl = t => Math.max(0, Math.min(1, t)), sm = t => { t = cl(t); return t * t * (3 - 2 * t); }, hyp = Math.hypot, Q = Math.SQRT1_2;

/* THE GROUND, metres. s = along the line from the middle to the north-west corner (9.19 = the corner), w = across it. Both runs: three levels on the board; past it the
   north-west one climbs on to the Top Station (24 m), the south-east one is the bunny slope (13 m) */
const sw = (u, v) => [(-u - v) * Q, (u - v) * Q], uv = (s, w) => [(-s + w) * Q, (-s - w) * Q];
const slopeOf = (s, w, top, k) => { const r = s < 9.19 ? hyp(s - 9.19, w) : Math.abs(w), hill = L * Math.max(0, Math.min(3, (5.75 - r) / 1.36));
    return hill + Math.min(top, Math.max(0, s - 9.6) * k) * (1 - sm((Math.abs(w) - 5.5) / 9)); };
const bump = (u, v) => { const r = hyp(u, Math.max(0, Math.abs(v) - 0.5)); return L * cl((1.3 - r) / 0.72); };   // a snow kicker, two squares long, one level up
function rise(u, v) {
    const [s, w] = sw(u, v); let h = Math.max(slopeOf(s, w, 24, 1.25), slopeOf(-s, -w, 13, 0.85), bump(u - 4, v + 2.5), bump(u + 4, v - 2.5));
    const r = hyp(u, v); if (r > 14) h += sm((r - 14) / 10) * (1.4 + 1.2 * Math.sin(u * 0.41 + 1) * Math.cos(v * 0.36)) + Math.max(0, r - 23) * 0.5;
    return h;
}
const mid = s => 1.5 * Math.sin(s * 0.3), onRun = (s, w) => Math.abs(w - mid(s)) < 2.5 && Math.abs(s) < 31 && (s > -27);   // the groomed run, one curve from the Top Station over the green and up the bunny slope
/* the plank walks from the deck to the doors: points in squares */
const WALKS = [[[1.0, -2.2], [1.6, -4.2], [1.0, -6.4], [1.6, -8.4], [2.8, -10.6]], [[-2.3, -0.3], [-4.2, -0.3], [-6.2, -0.1], [-8.8, 1.1], [-11.6, 1.9]], [[2.3, 0.3], [4.2, 0.3], [6.2, 0.1], [9.2, -0.7], [12.4, -1.0]], [[-1.0, 2.2], [-1.6, 4.2], [-1.0, 6.4], [-1.6, 8.6], [-2.4, 11.4]]];
const curve = (p, n) => { const o = []; for (let i = 0; i + 1 < p.length; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(p[p.length - 1]); return o; };
const LINES = WALKS.map(p => curve(p, 8)), offWalk = (u, v) => Math.min(...LINES.map(l => Math.min(...l.map(q => hyp(q[0] - u, q[1] - v)))));

function whole(src) {
    const T = src.terrain, F0 = T.features, F = [], props = [];
    const at = (x, y) => (BOARD[y] || '')[x], P = (key, u, v, o) => props.push(Object.assign({ key, x: X(u), z: Z(v) }, o || {}));
    const out = (key, u, v, o) => P(key, u, v, Object.assign({ noBlock: true, noSeat: true }, o || {}));
    const look = (name, u, v, y, fn, rot, o) => { const a = parts(); a.S = []; a.sign = (words, x, yy, z, w, h, fg, bg, font, q) => a.P.push(Object.assign({ s: 'quad', p: [r2(x), r2(yy), r2(z)], size: [w, h], key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||' + font, uv: 'fit', kind: 'wall' }, q || {}));
        fn(a); F.push(Object.assign({ k: 'arch', id: 'pvp:ski:' + name, x: X(u), z: Z(v), rot: rot || 0, y: r2(y), cast: true, parts: pack(a.P).concat(a.S) }, o || {})); };
    const face = (u, v, fu, fv) => Math.round((Math.atan2(-(fu - u), fv - v) * 180 / Math.PI + 360) % 360);   // the turn that points a row's +z (a house's front) at (fu, fv)
    const lift = (sid, tag, u, v, rot, y) => { const f = F0.find(q => q.id === sid); if (!f) throw new Error('the story mountain has no ' + sid); F.push(Object.assign(JSON.parse(JSON.stringify(f)), { id: 'pvp:ski:' + tag, x: X(u), z: Z(v), rot, y: r2(y || 0), parts: f.parts.map(q => { const o = Object.assign({}, q); delete o.roof; return o; }) })); };

    /* ── the ground sheet ── */
    const slope = Buffer.alloc(W * D * 8), un = i => i - BU - N / 2, vn = j => j - BV - N / 2;
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => slope.writeInt16LE(Math.round(rise(un(i + a), vn(j + b)) * 100), (j * W + i) * 8 + k * 2));
    const PAL = ['ice_1', 'ice'], K = 4, res = C / K, paint = new Uint8Array(W * D * K * K);
    for (let j = 0; j < D * K; j++) for (let i = 0; i < W * K; i++) { const u = un((i + 0.5) / K), v = vn((j + 0.5) / K), [s, w] = sw(u, v); paint[j * W * K + i] = onRun(s, w) ? 2 : 1; }
    const shut = Buffer.alloc(W * D), tall = Buffer.alloc(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const q = at(i - BU, j - BV), k = j * W + i; if (q === undefined) shut[k] = 3; else if (q !== '.') { shut[k] = 3; tall[k] = Math.round(TALL[q] * 4); } }
    const clear = new Uint8Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const u = un(i + 0.5), v = vn(j + 0.5), [s, w] = sw(u, v); if (hyp(u, v) < 17 || Math.abs(w) < 8) clear[j * W + i] = 1; }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });

    /* ── the cover, every piece with its half turn ── */
    const pair = fn => { fn(1, 0); fn(-1, 180); }, sq = (x, y) => [x - 6, y - 6];
    pair((s, t) => { P('ski_rack', s * 0.05, s * -5, { span: 3.1, face: t + 96 }); P('ski_rack', s * -0.05, s * -4, { span: 3.1, face: t + 84 }); });
    pair((s, t) => P('piste_groomer', s * 2.5, s * -4, { span: 6.7, face: t + 4, noSeat: true }));
    pair((s, t) => { for (const [u, v, f] of [[5.02, -3.16, 8], [5.0, -2.8, 4], [5.98, -3.2, 355], [6.0, -2.84, 352]]) P('firewood_stack', s * u, s * v, { span: 3.0, face: t + f, noBlock: true }); });
    pair((s, t) => P(s > 0 ? 'xmas_snowman' : 'xmas_snowman_3', s * -2, s * -2, { h: 2.4, face: t + 140 }));
    pair((s, t) => P('hot_tub', s * 6, s * -1, { span: 3.1, face: t }));
    pair((s, t) => P('picnic_table', s * 2, s * -2, { span: 3.0, face: t + 20 }));
    pair((s, t) => P('snowmobile', s * -1, s * -3, { span: 3.4, face: t + 118 }));

    /* ── the round sun deck in the middle + the plank walks, flat on the snow ── */
    look('deck', 0, 0, 0, a => { const R = 2.5 * C; a.cyl(0, 0, 0, R, 0.05, WD, 0x6a4a34, { seg: 48, gain: 1.5 }); a.cyl(0, 0.01, 0, R - 0.35, 0.05, WG, 0xa87a50, { seg: 48, gain: 1.7 });
        for (let i = -9; i <= 9; i++) { const z = i * 0.86, h = Math.sqrt(Math.max(0, (R - 0.4) ** 2 - z * z)); if (h > 0.6) a.box(0, 0.062, z, 2 * h, 0.012, 0.07, WD, 0x3a281c); }
        a.cyl(0, 0.07, 0, 1.75 * C, 0.012, WD, 0x3a281c, { seg: 48 }); a.cyl(0, 0.08, 0, 1.75 * C - 0.14, 0.012, WG, 0xc09060, { seg: 48, gain: 1.7 });
        const pts = []; for (let i = 0; i < 6; i++) pts.push(i * 30); for (const g of pts) { a.box(0, 0.09, 0, 5.6, 0.012, 0.2, 'marble_light', 0xe8f2ff, { ry: g, glow: 0.35 }); for (const k of [1.5, 2.2]) for (const e of [-1, 1]) for (const b of [-1, 1]) { const q = -g * Math.PI / 180, x = e * k, z = 0; a.box(x * Math.cos(q) - 0, 0.09, x * Math.sin(q) * 1, 0.95, 0.012, 0.16, 'marble_light', 0xe8f2ff, { ry: g + b * 50, glow: 0.35 }); } } }, 0, { solid: false, cast: false });   // a snowflake inlaid in the boards
    LINES.forEach((l, k) => look('walk' + k, 0, 0, 0, a => { const pts = l.map(([u, v]) => [r2(u * C), r2(v * C)]); a.S.push({ s: 'sweep', path: pts, prof: [[-1.3, 0.04], [-0.45, 0.04], [0.45, 0.04], [1.3, 0.04]], key: WD, tint: 0x5a4030, gain: 1.4, uv: 3.5, ds: true });
        for (let i = 0; i + 1 < l.length; i++) for (const f of [0.17, 0.5, 0.83]) { const u = l[i][0] + (l[i + 1][0] - l[i][0]) * f, v = l[i][1] + (l[i + 1][1] - l[i][1]) * f, g = Math.atan2(l[i + 1][1] - l[i][1], l[i + 1][0] - l[i][0]) * 180 / Math.PI; a.box(u * C, 0.045, v * C, 0.27, 0.05, 2.4, WG, [0xa87a50, 0x98704a, 0xb48658][(i + Math.round(f * 3)) % 3], { ry: -g, gain: 1.7 }); } }, 0, { solid: false, cast: false, hug: true }));
    /* the ski tracks: pairs of thin lines that swing down each run and stop short of the deck, on the snow they cross */
    look('tracks', 0, 0, 0, a => { for (const e of [1, -1]) for (const [k, amp, ph, s1] of [[-1.7, 0.5, 0, 3.6], [-0.5, 0.9, 1.4, 3.2], [0.7, 0.8, 3.1, 3.4], [1.8, 0.4, 4.4, 4.2]]) for (const t of [-0.045, 0.045]) { const path = []; for (let s = e > 0 ? 27 : 20; s > s1; s -= 0.3) { const q = uv(s, mid(e * s) * e + k + amp * Math.sin(s * 0.75 + ph) + t); path.push([r2(q[0] * e * C), r2(q[1] * e * C)]); }
        a.S.push({ s: 'sweep', path, prof: [[-0.07, 0.03], [0.07, 0.03]], key: 'marble_light', tint: 0x5f7fa4, ds: true }); } }, 0, { solid: false, cast: false, hug: true });

    /* ── the village: the story's own houses, each turned its own way to the green ── */
    const HOUSE = [['lodge', 3.2, -15.4, 0.04, 6], ['shop', 13.4, -9.2, -0.14, 4], ['rental', 15.4, -1.2, 0.08, 4], ['inn', -14.8, 2.4, -0.1, 4.4], ['patrol', -3.0, 14.4, 0.12, 4]];
    HOUSE.forEach(([k, u, v, w]) => lift('mtn:' + k + ':look', k, u, v, face(u, v, -v * w, u * w), rise(u, v)));
    { const [u, v] = uv(33.5, -0.5); lift('mtn:topstation:look', 'topstation', u, v, face(u, v, 0, 0), rise(u, v) - 0.3); }

    /* ── the chairlift: from beside the Lodge up to the Top Station, chairs on both cables ── */
    { const A0 = uv(12.5, 6.4), B0 = uv(31, 4.4), n = hyp(B0[0] - A0[0], B0[1] - A0[1]), d = [(B0[0] - A0[0]) / n, (B0[1] - A0[1]) / n], on = t => [A0[0] + d[0] * t, A0[1] + d[1] * t], down = face(0, 0, -d[0], -d[1]), ya = rise(...A0), yb = rise(...B0), LEN = n * C;
        look('cable', (A0[0] + B0[0]) / 2, (A0[1] + B0[1]) / 2, 0, a => { for (const s of [-1, 1]) a.box(s * 2.2, KIT.HC + 0.4, 0, 0.1, 0.1, LEN, 'gunmetal', 0x22252a); }, down, { hug: true }); delete F[F.length - 1].y;
        const w0 = on(-1.6), w1 = on(n + 1.6); look('wheel0', ...w0, ya, a => KIT.wheelhouse(a, MT, 1), down); look('wheel1', ...w1, yb, a => KIT.wheelhouse(a, MT, -1), down);
        [0.33, 0.68].forEach((t, i) => { const q = on(n * t), y = ya + (yb - ya) * t; lift('ow_lodge:lift5:pylon40', 'pylon' + i, ...q, down, y - 0.85); look('foot' + i, ...q, Math.min(y, rise(...q)) - 1, a => a.box(0, 0, 0, 0.7, Math.max(1, y - rise(...q) + 1.5), 0.7, MT, KIT.STEEL), down); });
        for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const t = (i + (s > 0 ? 0.3 : 0.75)) / 6, q = on(n * t); look('chair' + i + (s > 0 ? 'b' : 'a'), ...q, ya + (yb - ya) * t + 0.4, a => KIT.chair(a, s * 2.2, 0, -s, WG), down, { solid: false }); }
        const g = [A0[0] + 2.4, A0[1] + 2.2]; look('liftSign', ...g, rise(...g), a => { for (const t of [-1, 1]) a.box(t * 2.3, 0, 0, 0.16, 3.0, 0.16, WG, KIT.DARK, { gain: 1.5 }); SIGNS.put(a, 'THE LODGE CHAIR', 0, 1.55, 0, 4.5, 1.35, { both: true, sub: 'TO THE TOP STATION' }); }, face(...g, 0, 0)); }

    /* ── the two runs past the board: a gate over each, slalom flags, marker poles, netting ── */
    [[1, 'THE BLACK RUN', 31], [-1, 'THE BUNNY SLOPE', 26]].forEach(([e, name, top]) => {
        const p = (s, w) => { const q = uv(s, w); return [q[0] * e, q[1] * e]; }, g = p(11.6, 0), y = Math.min(rise(...p(11.6, 2.7)), rise(...p(11.6, -2.7)));
        look('gate' + e, ...g, y, a => { for (const s of [-1, 1]) { a.box(s * 2.7 * C, -1, 0, 0.42, 7.2, 0.42, WG, 0x5a3a24, { gain: 1.6 }); a.dome(s * 2.7 * C, 0, 0, 1.0, 0.7, SNOW.key, SNOW.tint, { seg: 12, glow: SNOW.glow, gain: SNOW.gain }); a.box(s * 2.7 * C, 6.2, 0, 0.6, 0.14, 0.6, 'ice', 0xf4f8ff); }
            a.box(0, 5.7, 0, 5.4 * C + 1, 0.3, 0.3, WG, 0x5a3a24, { gain: 1.6 }); a.box(0, 4.0, 0, 5.4 * C, 0.16, 0.2, WG, 0x5a3a24, { gain: 1.6 }); a.box(0, 6.0, 0, 5.4 * C + 1, 0.12, 0.44, 'ice', 0xf4f8ff); SIGNS.put(a, name, 0, 4.25, 0, 9.2, 1.35, { both: true }); }, face(...g, 0, 0));
        for (let i = 0; i < 7; i++) { const s = 13.4 + i * 2.3; if (s > top - 1) break; const w = mid(e * s) * e + (i % 2 ? 1.1 : -1.1), q = p(s, w); look('flag' + e + i, ...q, rise(...q) - 0.1, a => { const c = i % 2 ? 0x2f6ad0 : 0xd02c2c; for (const k of [-1, 1]) a.cyl(k * 1.1, 0, 0, 0.055, 2.1, 'marble_light', c, { seg: 6, gain: 1.4 }); a.box(0, 1.15, 0, 2.2, 0.75, 0.03, 'marble_light', c, { gain: 1.4 }); }, face(...q, 0, 0), { solid: false }); }
        for (let s = 10.4; s < top; s += 2.1) for (const k of [-1, 1]) { const q = p(s, mid(e * s) * e + k * 2.75); look('pole' + e + k + Math.round(s * 10), ...q, rise(...q) - 0.1, a => { a.box(0, 0, 0, 0.09, 2.0, 0.09, 'marble_light', 0xe8701c, { gain: 1.5 }); a.box(0, 1.55, 0, 0.36, 0.36, 0.06, 'marble_light', e > 0 ? 0x1a1a1a : 0x208040, { gain: 1.4 }); }, face(...q, 0, 0), { solid: false }); } });

    /* ── lamps with a lit lantern, strings of bulbs lamp to lamp ── */
    const LAMPS = [[-2.6, -8.6], [4.2, -8.8], [9.0, -7.8], [9.4, -3.4], [9.0, 2.2], [2.6, 8.6], [-4.2, 8.8], [-9.0, 7.8], [-9.4, 3.4], [-9.0, -2.2]];
    LAMPS.forEach(([u, v]) => { out('lantern_post', u, v, { h: 3.4, face: 180 }); }); look('flames', 0, 0, 0, a => LAMPS.forEach(([u, v]) => a.box(u * C - 0.36, 2.42 + rise(u, v), v * C, 0.24, 0.32, 0.24, 'marble_light', 0xffb050, { glow: 1.6 })), 0, { solid: false, cast: false });
    look('strings', 0, 0, 0, a => { [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [8, 9]].forEach(([i, j]) => { const p = LAMPS[i], q = LAMPS[j], n = Math.round(hyp(p[0] - q[0], p[1] - q[1]) * C / 0.9), y0 = rise(...p), y1 = rise(...q); for (let k = 1; k < n; k++) { const t = k / n; a.box((p[0] + (q[0] - p[0]) * t) * C, 3.2 + y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * 0.8, (p[1] + (q[1] - p[1]) * t) * C, 0.15, 0.17, 0.15, 'marble_light', 0xffc878, { glow: 1.6 }); } }); }, 0, { solid: false, cast: false });

    /* ── the yards: each thing by the house it belongs to ── */
    [['ski_rack', 6.0, -10.0, 20], ['ski_rack', 0.2, -10.4, 340], ['park_bench', 7.4, -9.2, 25], ['firewood_stack', 8.2, -12.2, 100], ['firewood_stack', 8.3, -12.7, 95], ['sleigh', -1.6, -10.4, 70], ['xmas_tree_plain', 8.2, -10.6, 0, { h: 5.4 }], ['xmas_tree_plain', -2.8, -12.2, 0, { h: 6.4 }],
        ['ski_rack', 10.6, -8.4, 50], ['snowboard', 10.9, -6.9, 60], ['snowboard', 11.1, -6.6, 60], ['trail_sign', 9.0, -5.6, 240], ['picnic_table', 11.4, -4.4, 20], ['ski_rack', 12.6, -2.8, 95], ['rescue_sled', 12.0, 0.8, 30], ['snowmobile', 12.4, 1.8, 60], ['snow_gun', 9.6, 5.2, 315], ['wooden_barrel', 12.4, -3.8, 0], ['wooden_barrel', 12.7, -4.0, 0],
        ['snowmobile', -6.2, 11.4, 30], ['rescue_sled', 0.4, 11.2, 80], ['stretcher', -0.2, 12.0, 100], ['flag_pole', -6.4, 12.8, 0], ['park_bench', -5.4, 9.8, 190], ['picnic_table', 0.6, 9.4, 12], ['snow_gun', 5.6, 9.6, 135], ['campfire', -8.8, 10.2, 0], ['stump', -9.6, 10.6, 0], ['stump', -8.4, 11.1, 0], ['stump', -9.3, 9.4, 0],
        ['hot_tub', -11.6, 6.6, 0], ['wooden_barrel', -10.4, 7.2, 0], ['axe_chopping_block', -11.2, -1.4, 0], ['firewood_stack', -12.4, -1.8, 10], ['ski_rack', -11.4, 3.8, 280], ['park_bench', -10.8, 0.0, 285], ['xmas_snowman_2', -9.8, 5.6, 130], ['snow_gun', -9.6, -5.2, 135], ['snow_sled', -8.6, 6.0, 40], ['snow_sled', 8.0, 3.2, 220], ['dog', 7.8, 1.6, 270], ['xmas_tree_plain', -12.4, -3.4, 0, { h: 4.8 }],
        ['snow_heap', 8.2, 0.8, 30], ['snow_heap', -8.2, -0.8, 210], ['snow_heap', -3.2, 8.2, 80], ['snow_heap', 3.4, -8.4, 10], ['snow_heap', 10.2, -10.8, 140], ['snow_heap', -11.6, 8.8, 60]].forEach(([k, u, v, f, o]) => out(k, u, v, Object.assign({ face: f }, o || {})));

    /* ── THE DRESSING (2026-12-28): a pink evening and a village with its lights on: every other lantern burns, the hot tubs glow from below, the fire is a real one, and
       something with very big feet has walked round the back of the snow guns and up into the trees ── */
    { const M = require('../pvp-dress.js').kit('pvp:ski', F, props), lamp = (u, v, y, c, k, d, s) => M.lamp(X(u), Z(v), y, c, k, d, s), WARM = 0xffa04a, TEAL = 0x2fe0d8, PINK = 0xff5aa8;
      LAMPS.forEach(([u, v], i) => { if (i % 2 === 0) lamp(u, v, 2.6, WARM, 2.0, 15, 2.2); });
      lamp(6, -1, 1.5, TEAL, 1.7, 9, 2.6); lamp(-6, 1, 1.5, TEAL, 1.7, 9, 2.6); lamp(-11.6, 6.6, 1.5, PINK, 1.8, 10, 2.6); lamp(-8.8, 10.2, 1.3, 0xff7a2a, 2.8, 18, 3.4);
      lamp(3.0, -11.4, 3.2, WARM, 2.4, 18, 0); lamp(-11.8, 2.0, 2.8, WARM, 2.2, 15, 0); lamp(-2.6, 11.4, 2.8, 0xff6a8a, 2.0, 14, 0);
      const G = curve([[-17.4, 15.6], [-14.2, 12.6], [-11.4, 9.2], [-10.2, 6.6], [-9.7, 4.6], [-10.2, -2.6], [-10.0, -6.4], [-13.4, -10.4], [-17.8, -12.8]], 40).map(q => [X(q[0]), Z(q[1])]), rows = []; let run = 0, side = 1;   // a stride of 2.6 m
      for (let i = 1; i < G.length; i++) { const a = G[i - 1], b = G[i]; run += hyp(b[0] - a[0], b[1] - a[1]); if (run < 2.6) continue; run = 0; side = -side; const l = hyp(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], at2 = (f, s) => [r2(b[0] + d[0] * f - d[1] * (s + side * 0.5)), r2(b[1] + d[1] * f + d[0] * (s + side * 0.5))];
          const bit = (f0, f1, s, w) => rows.push({ pts: [at2(f0, s), at2(f1, s)], w, tint: 0x56749c, key: 'marble_light', y: 0.04, step: 0.6 });
          bit(-0.62, -0.5, 0, 0.3); bit(-0.5, -0.2, 0, 0.46); bit(-0.2, 0.1, 0, 0.54); bit(0.1, 0.36, 0, 0.68); [-0.27, -0.09, 0.09, 0.27].forEach((s, k) => bit(0.42, [0.62, 0.7, 0.72, 0.66][side > 0 ? k : 3 - k], s, 0.13)); }
      M.lines('feet', rows); }

    /* ── the pines: tree lines down both sides of each run, a wood behind the village; none on a run, a walk, a house or under the lift ── */
    const taken = HOUSE.map(h => [h[1], h[2], h[4]]); let rnd = 11, n = 0; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600 && n < 150; i++) { const u = (R() * 2 - 1) * 28, v = (R() * 2 - 1) * 28, r = hyp(u, v), [s, w] = sw(u, v), e = s > 0 ? 1 : -1, ww = Math.abs(w - mid(s)); if (r < 10.8 || ww < 3.6 || (s > 8 && w > 1.5 && w < 8.8) || (s > 28 && Math.abs(w) < 7) || offWalk(u, v) < 2 || taken.some(t => hyp(t[0] - u, t[1] - v) < t[2])) continue;
        if (r < (Math.abs(w) > 7 ? 21 : 14)) continue; if (u < -5 && v > 5 && r < 13) continue; taken.push([u, v, 1.0 + R() * 0.5]); F.push({ k: 'tree', x: X(u), z: Z(v), kind: 'rf_fir_' + (1 + n % 4) + (n % 6 === 5 ? '' : '_winter'), h: r2(6.5 + R() * 6), r: 0.8 }); n++; }

    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, openLight: 1.7, plate: { x: 0, z: -HZ, y: 5 }, lights: [], atmos: { kind: 'snow', tier: 'open', n: 260, wind: 0.4 } });
    Object.assign(shell.sky, { dayHour: 18.75, tint: 0xd07a98, tintAmt: 0.5 }); shell.sky.fog.color = 0xd8a4b4;
    const edges = JSON.parse(JSON.stringify(T.edges)); delete edges.ways;
    return { label: 'THE SKI LODGE', sub: 'THE PVP BOARD · THE VILLAGE GREEN', kind: 'box', noWalkers: true, of: { room: from, x: -250.25, z: 64.75 }, typology: 'grid', shell,
        terrain: { res: 1.75, floor: 'ice', plays: 'marble_light', cliff: 'calm_glacier', path: T.path, noise: { amp: 0, scale: 8 }, backdrop: false, edges,
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: [[-HX, -HZ, r2(-HX + 0.1), r2(-HZ + 0.1)]], d: b64(slope) } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: b64(shut), top: b64(tall) },
            keepClear: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, d: b64(clear) },
            paint: { pal: PAL, t: 'u8', res, x0: r2(-HX + res / 2), z0: r2(-HZ + res / 2), nx: W * K, nz: D * K, d: b64(paint) },
            gen: { kind: 'plan', look: 'trees', seed: 16, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['pine'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(-5), z: Z(5.5), face: 0 }, placed: true,
        battle: { x: X(0), z: Z(0) } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'The Ski Lodge', whole };
