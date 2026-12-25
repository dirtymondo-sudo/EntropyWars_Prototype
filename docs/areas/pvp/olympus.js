/* THE PVP MAP OF MOUNT OLYMPUS (2026-12-25): the round court of the Twelve Thrones on the summit, over a sea of cloud. 13 x 13, the teams in opposite corners.
   Laid whole (`whole`, bake-pvp-map.js), nothing is cut: the story crown is not fair as it stands. The temple, its podium, the gate and the Colossus' plinth
   are the story room's own rows, read from it here, turned to face the court; marble, gold, lapis and terracotta are its sheets (docs/areas/mountains/kit.js).
     node bake-pvp-map.js docs/areas/pvp/olympus.js
   THE FRAME (metres from the court's middle): t runs north-west to the temple, s north-east; a local row of `R()` has x = s, z = -t.
   Notes: docs/notes/areas-complexes.md "MOUNT OLYMPUS, THE PVP MAP". */
'use strict';
const { parts, col, pack, r2, C, U, M, wh, gd, clouds } = require('../mountains/kit.js'), { PL, MB, GD, WHT, TER, LAP, CRM } = M;
const { flame } = require('../mountains/districts/O.js').kit;
const ONE = new Set(['box', 'cyl', 'dome', 'roof', 'quad']), PK = l => pack(l.filter(q => ONE.has(q.s))).concat(l.filter(q => !ONE.has(q.s)));
const id = 'pvp_olympus', from = 'site_prebuilt_shasta_ow_lodge', AT = { x: 162.75, z: -22.75 };   // the thrones' hearth in the story room

const BOARD = [            // . paving   1 2 levels   T throne   P a god's plinth   F fire drum   (half a turn = the same board)
    '221.P...P....',
    '221..T.T.....',
    '11T.......T..',
    '.............',
    'P...F111F...P',
    '.T..11111..T.',
    '....11111....',
    '.T..11111..T.',
    'P...F111F...P',
    '.............',
    '..T.......T11',
    '.....T.T..122',
    '....P...P.122'];

function whole(src) {
    const W = 72, N = 13, BU = 30, H2 = W * C / 2, OX = 1.75, OZ = 1.75, Q2 = Math.SQRT1_2, F = [], props = [];
    const ch = (x, y) => (BOARD[y] || '')[x], lv = c => c === '1' ? 1 : c === '2' ? 2 : 0;
    const T = (x, z) => (-x - z) * Q2, S = (x, z) => (x - z) * Q2, XZ = (s, t) => [r2((s - t) * Q2), r2((-s - t) * Q2)];   // from the court's middle
    const sm = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

    /* ── THE GROUND, a height a corner ── */
    const TT = 76, RT = 37, TOP = 5 * U, RC = 39, GARDEN = -2 * U;
    const crag = (x, z) => Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) * 2.2 + Math.sin(x * 0.31 + z * 0.23) * 1.3;
    const nat = (x, z) => {   // the mountain itself
        const r = Math.hypot(x, z), t = T(x, z), s = S(x, z), n = crag(x, z), dN = Math.hypot(s, Math.max(0, 40 - t, t - 118)), k1 = sm((r - 60) / 46), k2 = sm((dN - 36) / 36), kc = sm((24 - Math.hypot(s * 0.9, t - 124)) / 11);
        const a = GARDEN - 38 * k1 + n * Math.min(1, k1 * 5), b = TOP - 1.2 - 44 * k2 + n * Math.min(1, k2 * 5);
        return Math.max(a, b) + 10 * kc;
    };
    const inC = (x, z, r) => Math.hypot(x, z) <= r, slope = Buffer.alloc(W * W * 8), low = Buffer.alloc(W * W, 1), out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W), pal = ['calm_marble', 'calm_grass', 'ice', 'rocks_5', 'ice_1', 'igloo'], paint = Buffer.alloc(4 * W * W);
    const cc = (u, v) => [(u - BU - N / 2) * C, (v - BU - N / 2) * C];   // a corner, from the court's middle
    const chan = (u, v) => { const x = u - BU, y = v - BU; return (x === 6 && Math.abs(y - 6) >= 7 && Math.abs(y - 6) <= 10) || (y === 6 && Math.abs(x - 6) >= 7 && Math.abs(x - 6) <= 10); };
    const pool = (u, v) => { const x = u - BU, y = v - BU, a = Math.abs(x - 6), b = Math.abs(y - 6); return (b <= 1 && a >= 12 && a <= 13) || (a <= 1 && b >= 12 && b <= 13); };
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
        const i = v * W + u, x = u - BU, y = v - BU, b = x >= 0 && y >= 0 && x < N && y < N, [mx, mz] = cc(u + 0.5, v + 0.5), t = T(mx, mz), s = S(mx, mz), c4 = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([p, q]) => cc(u + p, v + q)), rm = Math.max(...c4.map(q => Math.hypot(q[0], q[1])));
        let h = null;
        if (b) { const c = ch(x, y); h = c4.map(() => lv(c) * U); out[i] = 'TPF'.includes(c) ? 3 : 0; if ('TPF'.includes(c)) top[i] = c === 'T' ? 6 : c === 'F' ? 5 : 4; }
        else if (chan(u, v)) h = c4.map(() => -0.6);
        else if (pool(u, v)) h = c4.map(() => GARDEN - 0.6);
        else if (rm <= RC - 0.8 || (Math.abs(x - 6) <= 8 && Math.abs(y - 6) <= 8 && rm <= RC + 0.4)) h = c4.map(() => 0);
        else h = c4.map(q => { const T1 = T(q[0], q[1]), S1 = S(q[0], q[1]); return Math.hypot(S1, T1 - TT) < RT - 1 ? TOP - 0.6 : nat(q[0], q[1]); });
        h.forEach((q, k) => slope.writeInt16LE(Math.round(q * 100), i * 8 + k * 2));
        const steep = Math.max(...h) - Math.min(...h);
        for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) {
            const [X, Z] = cc(u + 0.25 + p * 0.5, v + 0.25 + q * 0.5), r = Math.hypot(X, Z), tt = T(X, Z), ss = S(X, Z); let k = 1;
            if (r > RC && Math.hypot(ss, tt - TT) > RT - 1) { const hh = h.reduce((a, e) => a + e, 0) / 4; k = r < 62 + 3 * Math.sin(Math.atan2(Z, X) * 7) && hh < 0 ? 2 : steep > 3.4 ? 4 : steep > 2.4 ? 5 : 3; }
            paint[(2 * v + q) * 2 * W + 2 * u + p] = k;
        }
    }

    /* ── HOW A PIECE IS LAID ── */
    let n = 0; const look = (nm, x, z, y, fn, rot, o) => { const a = parts(); fn(a); F.push(Object.assign({ k: 'arch', id: 'pvpoly:' + nm, x: r2(x + OX), z: r2(z + OZ), rot: rot || 0, y: r2(y), cast: true, parts: PK(a.P) }, o || {})); };
    const R = (nm, y, fn, o) => look(nm, 0, 0, y, fn, 315, o);   // in the court's own frame: local x = s, local z = -t (the board lies toward +z of the temple)
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x + OX), z: r2(z + OZ), noBlock: true, floor: true }, o || {})), PS = (key, s, t, o) => { const q = XZ(s, t); P(key, q[0], q[1], o); };
    const sq = (x, y) => [r2((x - 6) * C), r2((y - 6) * C)], toMid = (x, z) => Math.round((Math.atan2(-x, z) * 180 / Math.PI + 360) % 360);
    /* rows of the story room, k times their size, turned with the frame: (sx, sz, sy) = what stood there, at (s, t, y) here */
    const lift = (ids, sx, sz, sy, s0, t0, y0, k) => src.terrain.features.filter(f => f.k === 'arch' && ids.includes(f.id)).forEach(f => {
        const dx = (f.x - sx) * k, dz = (f.z - sz) * k, q = XZ(s0 + dx, t0 - dz), ps = JSON.parse(JSON.stringify(f.parts)).map(p => { ['p', 'size', 'step'].forEach(a => { if (Array.isArray(p[a])) p[a] = p[a].map(v => r2(v * k)); }); ['r', 'r2', 'ri', 'h'].forEach(a => { if (typeof p[a] === 'number') p[a] = Math.round(p[a] * k * 1000) / 1000; }); return p; });
        F.push(Object.assign({}, f, { id: 'pvpoly:' + f.id, x: r2(q[0] + OX), z: r2(q[1] + OZ), y: r2(y0 + ((f.y || 0) - sy) * k), rot: ((f.rot || 0) + 315) % 360, parts: ps })); n++; });

    /* ── THE COURT: one round floor, its painted rings, the four springs that run out of it and fall from its rim ── */
    const flat = x => Object.assign({ seg: 64, sides: false }, x || {}), D = 180 / Math.PI;
    look('floor', 0, 0, 0, a => {
        const ring = (ri, r, tint, key, y, x) => a.cyl(0, y || 0.015, 0, r, 0.02, key === null ? null : key || MB, tint, flat(Object.assign({ ri }, key === null ? {} : { gain: 1.9, glow: 0.26, uv: 3.5 }, x || {})));
        ring(16.4, 21.4, 0xa9c2f0, PL, 0.015, { gain: 2.5 }); ring(16.1, 16.4, null, GD); ring(21.4, 21.7, null, GD);
        const quarter = (ri, r, tint, key, x) => { const g = Math.asin(1.75 / ((ri + r) / 2)) * D; for (let q = 0; q < 4; q++) ring(ri, r, tint, key, 0.015, Object.assign({ a0: q * 90 + g, arc: 90 - 2 * g }, x || {})); };
        quarter(21.7, 24.4, 0xfff6e6, PL, { gain: 2.5 }); quarter(26.6, 31.1, 0xfff6e6, PL, { gain: 2.5 });
        quarter(24.6, 26.4, 0xe59a72, PL, { gain: 2.4 }); quarter(26.4, 26.6, null, GD); quarter(24.4, 24.6, null, GD);
        for (let i = 0; i < 24; i++) { const b = i * 15 + 7.5; a.cyl(0, 0.016, 0, 16.1, 0.02, PL, i % 2 ? 0xfff0d2 : 0xc2d3f4, flat({ ri: 8.4, a0: b - 7.5, arc: 15, gain: 2.5, glow: 0.3, uv: 3.5 })); }
        /* the rim outside the board: four quarters between the springs, a white wall down to the garden */
        for (let q = 0; q < 4; q++) { a.cyl(0, GARDEN - 0.6, 0, RC, -GARDEN + 0.63, MB, WHT, wh({ ri: 31, a0: q * 90 + 3.4, arc: 83.2, seg: 96 })); a.cyl(0, GARDEN - 0.6, 0, RC + 0.35, 0.9, MB, WHT, wh({ ri: RC - 0.2, a0: q * 90 + 3.4, arc: 83.2, seg: 96 }));
            a.cyl(0, 0.035, 0, 37.4, 0.02, GD, null, flat({ ri: 37.1, a0: q * 90 + 3.4, arc: 83.2, seg: 96 })); a.cyl(0, 0.035, 0, 34.4, 0.02, PL, LAP, flat({ ri: 33, a0: q * 90 + 3.6, arc: 82.8, glow: 0.4, seg: 96 })); }
    });
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([x, z], i) => {   // the springs: N E S W
        const L0 = 6.5 * C + 0.2, L1 = RC - 0.4, w = 2.9, a0 = x ? [[x * L0, 0], [x * L1, 0]] : [[0, z * L0], [0, z * L1]];
        F.push({ k: 'stream', key: 'water', absY: true, pts: a0.map(q => [r2(q[0] + OX), r2(q[1] + OZ)]), w, y: -0.1, depth: 0.5, bank: 0, rects: [[r2(Math.min(a0[0][0], a0[1][0]) - (x ? 0 : w / 2) + OX), r2(Math.min(a0[0][1], a0[1][1]) - (z ? 0 : w / 2) + OZ), r2(Math.max(a0[0][0], a0[1][0]) + (x ? 0 : w / 2) + OX), r2(Math.max(a0[0][1], a0[1][1]) + (z ? 0 : w / 2) + OZ)]] });
        F.push({ k: 'fall', key: 'water', x: r2(x * (RC + 0.25) + OX), z: r2(z * (RC + 0.25) + OZ), face: [0, 90, 180, 270][i], w: 3.3, y0: -0.06, y1: r2(GARDEN - 0.05), free: true });
        const m = 12.5 * C, h = 5.4; F.push({ k: 'stream', key: 'water', absY: true, pts: x ? [[r2(x * (m - 3) + OX), OZ], [r2(x * (m + 3) + OX), OZ]] : [[OX, r2(z * (m - 3) + OZ)], [OX, r2(z * (m + 3) + OZ)]], w: 9.6, y: r2(GARDEN - 0.1), depth: 0.5, bank: 0, rects: [[r2((x ? x * m - 3.2 : -5) + OX), r2((z ? z * m - 3.2 : -5) + OZ), r2((x ? x * m + 3.2 : 5) + OX), r2((z ? z * m + 3.2 : 5) + OZ)]] });
        look('spring' + i, 0, 0, 0, a => { const along = (off, r0, r1, y, w1, h1, key, tint, o) => { const c = (r0 + r1) / 2, l = r1 - r0; a.box(x ? x * c : off, y, z ? z * c : off, x ? l : w1, h1, x ? w1 : l, key, tint, o); };
            for (const e of [-1, 1]) { along(e * 1.62, 6.5 * C, RC + 0.3, -0.6, 0.3, 0.68, MB, WHT, wh()); along(e * 1.95, 6.6 * C, RC + 0.3, -4, 0.9, 4.24, MB, WHT, wh()); along(e * 1.95, 6.6 * C, RC + 0.4, 0.24, 1, 0.08, GD, null, gd()); }
            along(0, 6.5 * C, 6.5 * C + 0.3, -0.6, 3.3, 0.68, MB, WHT, wh());
            const B = (px, pz, w1, d1) => a.box(px, GARDEN - 0.7, pz, w1, 1.15, d1, MB, WHT, wh()); if (x) { B(x * (m + 3.6), 0, 0.8, 11.6); [-1, 1].forEach(e => B(x * m, e * 5.4, 7.2, 0.8)); } else { B(0, z * (m + 3.6), 11.6, 0.8); [-1, 1].forEach(e => B(e * 5.4, z * m, 0.8, 7.2)); } });
    });

    /* ── THE DAIS in the middle: eight-sided, one level up, a sun in its floor; a fire drum on each corner ── */
    look('dais', 0, 0, 0, a => {
        const a1 = 1.5 * C, b1 = 2.5 * C + 0.02, oct = k => [[-a1, -b1], [a1, -b1], [b1, -a1], [b1, a1], [a1, b1], [-a1, b1], [-b1, a1], [-b1, -a1]].map(q => [r2(q[0] * k), r2(q[1] * k)]), poly = (k, y, h, key, tint, o) => a.P.push(Object.assign({ s: 'poly', p: [0, y, 0], pts: oct(k), h, key }, tint == null ? {} : { tint }, o));
        poly(1, 0, U - 0.34, PL, CRM, wh({ gain: 2.2, top: false })); poly(1.006, 0, 0.4, PL, LAP, { gain: 2.2, glow: 0.45, top: false }); poly(1.012, U - 0.36, 0.38, MB, null, wh({ gain: 1.9, uv: 3.5 }));
        const top = (ri, r, tint, key, y, o) => a.cyl(0, U + (y || 0.03), 0, r, 0.015, key, tint, flat(Object.assign({ ri, glow: 0.3, uv: 3.5 }, o || {})));
        for (let i = 0; i < 24; i++) top(1.9, 6.6, i % 2 ? 0xe9b95a : 0x3f6cb8, PL, 0.03, { a0: i * 15, arc: 15, gain: 2.2 }); top(6.6, 6.9, null, GD, 0.032); top(1.7, 1.9, null, GD, 0.032); top(0.01, 1.7, 0xf6d27a, PL, 0.03, { gain: 2.3 });
        for (let i = 0; i < 12; i++) top(7.15, 7.55, i % 2 ? TER : LAP, PL, 0.03, { a0: i * 30 + 1.5, arc: 27, gain: 2.2 });
    });
    for (const x of [4, 8]) for (const y of [4, 8]) { const [px, pz] = sq(x, y); look('drum' + x + y, px, pz, 0, a => { a.cyl(0, 0, 0, 1.72, 0.45, MB, WHT, wh({ seg: 28 })); a.cyl(0, 0.45, 0, 1.5, 1.95, PL, CRM, wh({ seg: 28 })); a.cyl(0, 1.2, 0, 1.53, 0.7, PL, LAP, { glow: 0.45, seg: 28 }); a.cyl(0, 2.4, 0, 1.7, 0.3, GD, null, gd({ seg: 28 })); flame({ cyl: a.cyl }, 0, 3.95, 0, 1.5); }); P('tripod_bowl', px, pz, { y: 2.7 }); }

    /* ── THE TWELVE THRONES, each on a round base of its god's colour ── */
    { const HUE = [0xf0c648, 0x7a4fb0, 0x2f7fc0, 0x86a83c, 0x8a93a8, 0xe88a2c, 0x9fb6d8, 0xb83428, 0xe58aa8, 0xc0622c, 0x46a58c, 0x74305e]; let i = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ch(x, y) === 'T') { const [px, pz] = sq(x, y), t = HUE[i]; look('base' + i, px, pz, 0, a => { a.cyl(0, 0, 0, 1.74, 0.22, MB, WHT, wh({ seg: 28 })); a.cyl(0, 0.22, 0, 1.66, 0.26, PL, t, { glow: 0.4, seg: 28 }); a.cyl(0, 0.48, 0, 1.7, 0.1, GD, null, gd({ seg: 28 })); }); P('olympus_throne', px, pz, { h: 5.2, y: 0.58, face: toMid(px, pz) }); i++; } }
    /* ── THE GODS' GIFTS: eight round plinths ── */
    { const G = { '4,0': ['owl_perched', { h: 1.9 }], '8,0': ['instrument_harp', { h: 2 }], '0,4': ['stone_urn', { h: 1.5 }], '12,4': ['peacock', { h: 1.7 }], '0,8': ['deer', { h: 2.1 }], '12,8': ['greek_amphora', { h: 1.8 }], '4,12': ['anvil', { h: 1.2 }], '8,12': ['marble_bust', { h: 1.8 }] };
      Object.keys(G).forEach(k => { const [x, y] = k.split(',').map(Number), [px, pz] = sq(x, y); if (ch(x, y) !== 'P') throw new Error('no plinth at ' + k); look('gift' + k, px, pz, 0, a => { a.cyl(0, 0, 0, 1.62, 0.3, MB, WHT, wh({ seg: 24 })); a.cyl(0, 0.3, 0, 1.25, 1.35, PL, CRM, wh({ r2: 1.12, seg: 24 })); a.cyl(0, 0.55, 0, 1.27, 0.3, PL, TER, { glow: 0.35, seg: 24 }); a.cyl(0, 1.65, 0, 1.4, 0.24, GD, null, gd({ seg: 24 })); }); P(G[k][0], px, pz, Object.assign({ y: 1.9, face: toMid(px, pz) }, G[k][1])); }); }

    /* ── the two raised corners: two white blocks, the lower one's corner cut like the dais, set into a stair that runs straight across the corner ── */
    [1, -1].forEach(e => look('corner' + e, 0, 0, 0, a => { const o = -6.5 * C, V = q => [r2(e * (o + q[0] * C)), r2(e * (o + q[1] * C))], poly = (pts, y, h, key, tint, x) => a.P.push(Object.assign({ s: 'poly', p: [0, r2(y), 0], pts: pts.map(V), h: r2(h), key }, tint == null ? {} : { tint }, x));
        [[[[0, 0], [3, 0], [3, 2], [2.4, 2], [2, 2.4], [2, 3], [0, 3]], 0, 1], [[[0, 0], [2, 0], [2, 1.7], [1.7, 2], [0, 2]], 1, 0.1]].forEach(([p, l]) => { const L = l * U, g = k => p.map(q => [q[0] ? q[0] + k : 0, q[1] ? q[1] + k : 0]), k = 0.008;
            if (!l) { for (const w of [[[0, 0], [3, 0], [3, 2], [0, 2]], [[0, 2], [2, 2], [2, 3], [0, 3]], [[2, 2], [2.4, 2], [2, 2.4]]]) { const q = w.map(z => [z[0] ? z[0] + (z[0] > 2.5 ? k : 0) : 0, z[1] ? z[1] + (z[1] > 2.5 ? k : 0) : 0]); poly(q, 0, U + 0.02, MB, WHT, wh({ gain: 1.9, uv: 3.5 })); } }
            else poly(g(k), U, U + 0.02, MB, WHT, wh({ gain: 1.9, uv: 3.5 }));
            const inn = l ? [[0, 0], [1.72, 0], [1.72, 1.56], [1.56, 1.72], [0, 1.72]] : [[[0, 0], [2.72, 0], [2.72, 1.72], [0, 1.72]], [[0, 1.72], [1.72, 1.72], [1.72, 2.72], [0, 2.72]], [[1.72, 1.72], [2.28, 1.72], [1.72, 2.28]]]; (l ? [inn] : inn).forEach(q => poly(q, L + U + 0.022, 0.012, PL, l ? 0xf0c668 : 0x7fa2e6, { gain: 2.4, glow: 0.3, uv: 3.5, sides: false }));
            const line = p.filter(q => q[0] || q[1]).map(q => V([q[0] + (q[0] ? k : 0), q[1] + (q[1] ? k : 0)])), sw = (prof, key, tint, x) => { for (let i = 0; i + 1 < line.length; i++) { const A = line[i], B = line[i + 1]; a.P.push(Object.assign({ s: 'sweep', path: [A, B], prof, ds: true, uv: 3.5, key }, tint == null ? {} : { tint }, x)); } };
            sw([[0.03, L], [0.03, L + 0.34]], PL, LAP, { gain: 2.2, glow: 0.45 }); sw([[-0.03, L], [-0.03, L + 0.34]], PL, LAP, { gain: 2.2, glow: 0.45 }); sw([[-0.12, L + U - 0.3], [-0.12, L + U + 0.05], [0.12, L + U + 0.05], [0.12, L + U - 0.3]], GD, null, { gain: 1.5, glow: 0.3 }); }); }));
    [-1, 1].forEach(e => R('steps' + e, 0, a => { const k = 14, t0 = 24.8, dz = (31.2 - t0) / k; for (let i = 0; i < k; i++) a.box(0, 0, e * (t0 + (i + 0.5) * dz), 34, r2((i + 1) * 2 * U / k), dz + 0.02, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ uv: 3.5 })); }));

    /* ── NORTH-WEST: the grand stair up to the round terrace, the temple on it, the Colossus on the crag behind ── */
    const y2 = 2 * U, run = 13, st = 31;
    R('stair', 0, a => { const k = 21, dy = (TOP - y2) / k, dz = run / k; for (let i = 0; i < k; i++) a.box(0, 0, -(st + (i + 0.5) * dz), 34, r2(y2 + (i + 1) * dy), dz + 0.02, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ uv: 3.5 }));
        for (const e of [-1, 1]) { for (let i = 0; i < 4; i++) { const h = y2 + (i + 1) * (TOP - y2) / 4 + 0.7; a.box(e * 17.8, GARDEN, -(st + (i + 0.5) * run / 4), 1.8, h - GARDEN, run / 4 + 0.02, PL, CRM, wh()); a.box(e * 17.8, h, -(st + (i + 0.5) * run / 4), 2.2, 0.35, run / 4 + 0.02, GD, null, gd()); }
            a.box(e * 17.8, GARDEN, -st + 1.4, 3.4, y2 + 1.4 - GARDEN, 3.4, PL, CRM, wh()); a.box(e * 17.8, y2 + 1.4, -st + 1.4, 3.8, 0.4, 3.8, GD, null, gd()); } });
    [-1, 1].forEach(e => { PS('angel_statue', e * 17.8, st - 1.4, { y: y2 + 1.8, h: 4.6, face: 135 }); });
    R('terrace', 0, a => { a.cyl(0, GARDEN - 6, -TT, RT, TOP - GARDEN + 6.02, MB, WHT, wh({ seg: 64, uv: 3.5 })); a.cyl(0, TOP - 1, -TT, RT + 0.4, 0.5, PL, LAP, { glow: 0.45, seg: 64 }); a.cyl(0, TOP - 0.5, -TT, RT + 0.55, 0.5, GD, null, gd({ seg: 64 }));
        a.cyl(0, TOP + 0.03, -TT, RT - 1, 0.02, PL, 0x8fa9d6, flat({ ri: RT - 3.4, gain: 2.2, glow: 0.3 })); });
    const K = 0.75, TC = 78;
    lift(['oly:temple', 'oly:templeroof', 'oly:podium0', 'oly:podium1', 'oly:stepsT'], 211.75, -8.75, 64 * U, 0, TC, TOP, K);
    R('podium', TOP, a => { const w = q => q * C * K; a.box(0, 0, -TC, w(17), U * K + 0.01, w(17), MB, WHT, wh({ uv: 3.5 })); a.box(0, U * K, -TC, w(15), U * K + 0.01, w(15), MB, WHT, wh({ uv: 3.5 })); });
    PS('god_statue', 0, TC + 2.5 * C * K, { y: r2(TOP + 2 * U * K + 1.56 * K), h: 5.4, face: 135 });
    [-1, 1].forEach(e => { PS('tripod_bowl', e * 9.5, TC - 25, { y: r2(TOP + 1), h: 1.7 }); });
    R('fires', TOP, a => { for (const e of [-1, 1]) { a.cyl(e * 9.5, 0, -(TC - 25), 1.1, 1, MB, WHT, wh({ seg: 20 })); flame({ cyl: a.cyl }, e * 9.5, 2.55, -(TC - 25), 1.4); } });
    { const y = nat(...XZ(0, 124)), k = 0.78; lift(['oly:plinth'], 211.75, -61.25, 74 * U, 0, 124, y + 1, k); PS('olympus_colossus', 0, 124, { y: r2(y + 1 + 2 * k), h: 42, face: 135, tall: true }); }
    [[-26, 52], [26, 52], [-31, 62], [31, 62], [-32.5, 74], [32.5, 74], [-31, 87], [31, 87], [-25, 99], [25, 99]].forEach(([s, t]) => PS('cypress_tree', s, t, { y: TOP, h: 10 + (t % 3) }));

    /* ── NORTH + WEST: two curved colonnades on the rim, either side of the stair ── */
    const RA = 36.3; look('stoa', 0, 0, 0, a => { [0, 1].forEach(q => { const A0 = q ? 157 : 247, arc = 46;   // degrees, 0 = east, 90 = south: the north-west is 225
        const at = q ? [157, 164, 171, 189, 196, 203] : [247, 254, 261, 279, 286, 293], lo = at[0] - 2.5, ln = at[5] - at[0] + 5, ring = (y, r0, r1, h, key, tint, o) => a.cyl(0, y, 0, r1, h, key, tint, Object.assign({ ri: r0, a0: lo, arc: ln, seg: 160 }, o));
        at.forEach(d => col(a, Math.cos(d / D) * RA, 0.03, Math.sin(d / D) * RA, 0.62, 7.6)); ring(7.6, RA - 0.95, RA + 0.95, 0.8, MB, WHT, wh()); ring(8.4, RA - 0.85, RA + 0.85, 0.75, PL, LAP, { glow: 0.5 }); ring(9.15, RA - 1.25, RA + 1.25, 0.3, GD, null, gd());
        /* the entablature's underside and ends */ for (const d of [lo, lo + ln]) a.box(Math.cos(d / D) * RA, 7.6, Math.sin(d / D) * RA, 2, 1.8, 0.3, MB, WHT, wh({ ry: r2(-d) })); }); });

    /* ── SOUTH-EAST: the bow over the gardens, the gate, the stair down, the low wall round the rim ── */
    { const cz = 27, rr = 17.6, arcP = []; const h0 = Math.asin((st - cz) / rr); for (let i = 0; i <= 28; i++) { const q = h0 + (Math.PI - 2 * h0) * i / 28; arcP.push([r2(Math.cos(q) * rr), r2(cz + Math.sin(q) * rr)]); }
      R('bow', 0, a => { a.P.push({ s: 'poly', p: [0, GARDEN - 1, 0], pts: arcP, h: r2(y2 - GARDEN + 1.02), key: MB, gain: 1.9, glow: 0.34, uv: 3.5 }); const g = (pr, key, tint, o) => a.P.push(Object.assign({ s: 'sweep', path: arcP, prof: pr, ds: true, uv: 3.5 }, key ? { key } : {}, tint == null ? {} : { tint }, o));
          const gap = arcP.filter(q => Math.abs(q[0]) > 7.2), half = [gap.filter(q => q[0] > 0), gap.filter(q => q[0] < 0)]; half.forEach(h => { a.P.push({ s: 'sweep', path: h, prof: [[-0.35, y2], [-0.35, y2 + 1], [0.35, y2 + 1], [0.35, y2]], ds: true, uv: 3.5, key: PL, tint: CRM, gain: 2.2, glow: 0.34 }, { s: 'sweep', path: h, prof: [[-0.5, y2 + 1], [-0.5, y2 + 1.25], [0.5, y2 + 1.25], [0.5, y2 + 1]], ds: true, uv: 3.5, key: GD, gain: 1.5, glow: 0.3 }); });
          g([[0.06, y2 - 1.1], [0.06, y2 - 0.4]], PL, LAP, { gain: 2.2, glow: 0.45 });
          const k = 32, z0 = cz + rr - 0.5, dy = (y2 - GARDEN + 1) / k; for (let i = 0; i < k; i++) a.box(0, GARDEN - 1.5, z0 + (i + 0.5) * 0.6, 13, r2(y2 - GARDEN + 1.5 - i * dy), 0.62, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ uv: 3.5 }));
          for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const h = y2 - i * (y2 - GARDEN) / 4 + 0.7; a.box(e * 7, GARDEN - 1.5, z0 + (i + 0.5) * 4.9, 1.2, h - GARDEN + 1.5, 4.92, PL, CRM, wh()); a.box(e * 7, h, z0 + (i + 0.5) * 4.9, 1.5, 0.25, 4.92, GD, null, gd()); } }); }
    lift(['oly:gate'], 211.75, 36.75, 64 * U, 0, -36.5, y2, 0.56);
    look('rimwall', 0, 0, 0, a => { [[-12, 14], [6, 26], [64, 84], [96, 104]].forEach(() => 0); [[-68, -4.5], [4.5, 21], [69, 85.5], [94.5, 158 - 4]].forEach(([p, q]) => { const ring = (y, r0, r1, h, key, tint, o) => a.cyl(0, y, 0, r1, h, key, tint, Object.assign({ ri: r0, a0: p, arc: q - p, seg: 128 }, o)); ring(0.03, 38, 38.7, 0.85, PL, CRM, wh()); ring(0.88, 37.85, 38.85, 0.22, MB, WHT, wh());
        for (const e of [p, q]) { const x = Math.cos(e / D) * 38.35, z = Math.sin(e / D) * 38.35; a.cyl(x, 0, z, 0.9, 1.7, PL, CRM, wh({ seg: 16 })); a.cyl(x, 1.7, z, 1.05, 0.2, GD, null, gd({ seg: 16 })); flame({ cyl: a.cyl }, x, 1.95, z, 1.3); } }); });

    /* ── THE GARDENS round the foot of the court, then the mountain's pines, then the cloud ── */
    const ga = (deg, r) => [Math.cos(deg / D) * r, Math.sin(deg / D) * r], gy = (x, z) => r2(nat(x, z)), grow = (key, deg, r, o) => { const [x, z] = ga(deg, r); if (Math.abs(S(x, z)) < 10 && T(x, z) < 0) return; if (Math.hypot(S(x, z), T(x, z) - TT) < RT + 3) return; if (nat(x, z) > GARDEN + 2.5) return; P(key, x, z, Object.assign({ y: gy(x, z) }, o)); };
    for (let d = -84; d <= 174; d += 9) { const m = ((d % 90) + 90) % 90; if (m < 14 || m > 76) continue; grow('cypress_tree', d, 44 + (d & 1) * 1.5, { h: 9 + Math.abs(d * 7) % 4 }); grow('olive_tree', d + 4, 52 + Math.abs(d * 3) % 4, { h: 5 + Math.abs(d) % 2, face: d * 5 }); if (d % 2) grow('rose_bed', d + 1.5, 47.5, { face: Math.round(d + 90) }); else grow('greek_amphora', d + 2, 48, { h: 1.6 }); }
    [[20, 57], [70, 57], [-20, 57], [110, 57], [-50, 57], [140, 57]].forEach(([d, r], i) => grow('grape_trellis', d, r, { face: Math.round(d + 90), h: 2.6 })); [[33, 50], [57, 50], [-33, 50], [123, 50]].forEach(([d, r]) => grow('greek_column', d, r, { h: 5 }));
    for (let i = 0; i < 150; i++) { const g = q => { const v = Math.sin(i * q + 3) * 43758.5; return v - Math.floor(v); }, x = (g(12.98) - 0.5) * W * C * 0.94, z = (g(78.23) - 0.5) * W * C * 0.94, r = Math.hypot(x, z), h = nat(x, z), t = T(x, z), s = S(x, z); if (r < 66 || h < -22 || Math.hypot(s, t - TT) < RT + 5 || (t > 96 && Math.abs(s) < 26)) continue; F.push({ k: 'tree', x: r2(x + OX), z: r2(z + OZ), kind: i % 4 ? 'pine' : 'xmas_snow_pine', h: r2(6 + g(3.7) * 5), r: 0.8 }); }
    /* the painted clouds: a ring that laps the mountain's sides, thinner before the two views */
    const CL = []; for (let i = 0; i < 260; i++) { const g = q => { const v = Math.sin(i * q + 7) * 24634.6; return v - Math.floor(v); }, x = (g(9.17) - 0.5) * 330, z = (g(31.7) - 0.5) * 330, r = Math.hypot(x, z); if (r < 92 || (T(x, z) > 40 && Math.abs(S(x, z)) < 62 && T(x, z) < 150)) continue; CL.push([x + OX, -29 + g(5.3) * 9, z + OZ, 9 + g(17.9) * 11, 0.9]); }

    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, floor: 'calm_marble', grassField: false, openLight: 1.15, plate: { x: 0, z: r2(-H2), y: 5 }, lights: [] });
    shell.sky = Object.assign({}, shell.sky, { fog: Object.assign({}, shell.sky.fog, { density: 0.0035 }) }); shell.atmos = { kind: 'snow', tier: 'open', zones: [{ kind: 'snow', n: 70, wind: 0.5, speed: 0.7, x0: -70, x1: 70, z0: -70, z1: 70 }] };
    return { label: 'MOUNT OLYMPUS', sub: 'THE PVP BOARD · THE COURT OF THE TWELVE THRONES', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 1.75, grassField: false, floor: 'calm_marble', cliff: 'rocks_5', path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, outer: { none: true, m: 2 },
            cloudCards: clouds(CL.map(q => q.map(r2)), { sea: -30, far: 110, bed: true }),
            slope: { cells: { res: C, x0: -H2, z0: -H2, nx: W, nz: W, sheer: true, low: low.toString('base64'), d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -H2, z0: -H2, C, d: out.toString('base64'), top: top.toString('base64') },
            paint: { pal, t: 'u8', res: C / 2, x0: r2(-H2 + C / 4), z0: r2(-H2 + C / 4), nx: 2 * W, nz: 2 * W, d: paint.toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 12, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['pine'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: r2(-4.5 * C + OX), z: r2(5 * C + OZ), face: 0 }, placed: true,
        battle: { x: OX, z: OZ, keepM: 200, keepFarM: 260 } };
}
module.exports = { id, from, S: 13, layout: 'corner', label: 'Mount Olympus', site: 'prebuilt_olympus', whole, BOARD };
