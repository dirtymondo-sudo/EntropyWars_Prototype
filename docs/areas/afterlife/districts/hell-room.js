/* HELL, THE REBUILD (2026-12-24, mondo's OK on the plan + mock-ups: "Build it, no haze in Hell"). Everything that makes the pit look like Hell, laid by
   bake-afterlife.js over the four district files (R, D, L, W.js keep the torches, the people and the small things). Room `site_prebuilt_hell_plots`.
   NOTHING OF THE GROUND MOVES: the squares, the heights, the flights, the bridges and the ways out are the layout's (docs/areas/afterlife/layout.json).
   THE RULE OF THE ROOM: every solid thing fills whole squares of 3.5 m (`block`), a square is free or taken. The arches on a cliff are a skin 0.9 m deep on its face.
   Every arch is BARRED: none of them reads as a door. No light changes with the clock.
   plan(PLAN) -> the sheets of the flights and bridges.  build(R) -> all that stands.  paint(R) -> the ground of each ring.  chains() -> where the four chains hang
   (docs/areas/afterlife/hell-chains.js bakes them from one link into hell_chains.glb: run it again when a post or the Plinth moves).
   Notes: docs/notes/areas-complexes.md "HELL, THE REBUILD". */
'use strict';
const C = 3.5, N = 48, r2 = v => Math.round(v * 100) / 100, gx = c => -84 + c * C, mx = c => gx(c + 0.5);

/* ══ THE SHEETS: few on purpose ══ [key, tint, more] */
const M = {
    bone: ['hz_misc_12', 0xe8c8a0, { gain: 1.6, glow: 0.1 }], brick: ['hz_brick_05', 0xffb090, { gain: 1.7, glow: 0.12 }], block: ['hz_brick_09', 0xc89880, { gain: 1.6, glow: 0.06 }],
    black: ['hz_stone_01', 0xd8b8a8, { gain: 2, glow: 0.06 }], rust: ['hz_metal_03', 0xb07858, { gain: 1.5 }], red: ['hz_stone_10', 0xc88878, { gain: 1.5 }],
    lava: ['lava', 0xffffff, { glow: 1, uv: 2.6 }], ember: ['lava', 0xff9060, { glow: 0.8, uv: 4 }], dark: ['hz_stone_01', 0x3a2020, {}], obs: ['obsidian', 0xffffff, { gain: 1.8, glow: 0.15 }], wood: ['wood', 0x8a5a40, { gain: 1.4 }],
};
exports.M = M;                                                               // (the PvP map docs/areas/pvp/hell.js wears the same sheets)
const PX = 19.25, PZ = 15.75, PF = 3.5, PTOP = PF + 34.8;                    // THE PLINTH: square 29,28
const POSTS = [[14, 11], [33, 11], [9, 34], [31, 39]];                        // the four chains' posts
exports.chains = hh => ({ to: [PX, PF + 28.2, PZ], from: POSTS.map(([x, y]) => [mx(x), hh[y][x] + 12.2, mx(y)]) });
/* the horned piers (whole squares against the outer wall; on the lava side they stand in the sea) */
const PIERS = [[5, 2], [11, 2], [17, 2], [33, 2], [2, 12], [2, 21], [2, 24], [2, 38], [5, 45], [11, 44], [24, 45], [29, 45], [34, 44], [45, 3], [45, 12], [45, 33], [45, 44], [37, 2], [37, 45]];
const GIB = [[9, 13, 1, 0], [8, 22, 1, 0], [12, 41, 0, -1], [20, 8, 0, 1], [33, 9, 0, 1], [26, 40, 0, -1]];   // a gibbet: square, the way its arm points
const BEACONS = [[43, 5, 0xff2a14, 'red'], [43, 18, 0xffa020, 'amber'], [43, 42, 0x40ff50, 'green']];
const STONES = [[16, 17, 6], [22, 16, 7.5], [14, 21, 5], [13, 27, 7], [15, 32, 8], [18, 34, 5], [25, 18, 5.5], [33, 21, 6]];
const PITS = [[13, 37], [15, 38], [25, 37], [31, 13], [12, 12], [10, 22], [10, 33], [23, 12]];
const TREES = [[3, 37], [6, 37], [10, 38], [10, 44], [6, 45], [12, 4], [4, 16], [24, 43], [32, 43], [33, 6], [3, 22]];
const RIBS = [12, 15, 18, 21];
/* THE FALLS: out of the skull's mouth in the east, out of a stone face in the north and the south */
const FALLS = [{ k: 'fall', x: 75.9, z: -7, face: 270, w: 8, y0: 27, y1: 0, free: true, key: 'lava', out: 3 }, { k: 'fall', x: 59.5, z: -72.9, face: 180, w: 2.4, y0: 19.2, y1: 0, free: true, key: 'lava', out: 1.2 }, { k: 'fall', x: 52.5, z: 72.9, face: 0, w: 2.4, y0: 19.2, y1: 0, free: true, key: 'lava', out: 1.2 }];

exports.plan = PLAN => { PLAN.stairs.forEach(s => { s.key = 'hz_brick_09'; s.side = 'hz_brick_05'; s.railing = 'spear'; s.iron = true; });
    PLAN.bridges.forEach((b, i) => { b.key = i ? 'hz_floor_08' : 'hz_brick_09'; b.iron = !!b.rails; b.rails = false; b.plain = true; });
    PLAN.climbs.push({ sx: 33, sy: 32, face: 90, look: 'rope' }); };   // (the one low square on the bowl's shore had no way back up)

exports.build = R => {
    const { hh, cell, PLAN } = R, H = hh, errs = R._.errs, stair = (x, y) => PLAN.stairs.some(s => x >= s.x0 && x < s.x1 && y >= s.y0 && y < s.y1);
    const base = (x, y) => cell[y][x] === 'L' ? -0.2 : H[y][x], rock = (x, y) => !R.inb(x, y) || cell[y][x] === 'R';
    /* THE COLLECTOR: every piece goes into one of three rows for the whole room (the stone casts a shadow, `iron` is solid and casts none, `far` is drawn only), so a sheet is as few draws as it can be */
    const Q = {}, put = (kind, o, m, x) => { const k = m === 'lava' || m === 'ember' || m === 'dark' ? 'far' : m === 'rust' && kind === 's' ? 'iron' : kind, s = M[m]; (Q[k] = Q[k] || []).push(Object.assign(o, { key: s[0], tint: s[1] }, s[2], x || {})); }, p = (x, y, z) => [r2(x), r2(y), r2(z)];
    let kind = 's';
    const box = (x, y, z, w, h, d, m, o) => put(kind, { s: 'box', p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, m, o), cyl = (x, y, z, r, h, m, o) => put(kind, { s: 'cyl', p: p(x, y, z), r: r2(r), h: r2(h) }, m, o);
    const quad = (x, y, z, w, h, m, o) => put(kind, { s: 'quad', p: p(x, y, z), size: [r2(w), r2(h)] }, m, o), arch = (x, y, z, w, h, d, hole, m, o) => put(kind, { s: 'archw', p: p(x, y, z), size: [r2(w), r2(h), r2(d)], hole: hole.map(r2) }, m, o);
    /* a whole square nobody walks: one unseen wall as thick as the square */
    const block = (x, y, h, what) => { if (R.taken.has(x + ':' + y)) errs.push('hell-room: ' + what + ': square ' + x + ',' + y + ' is taken'); if (rock(x, y) || stair(x, y)) errs.push('hell-room: ' + what + ' stands in the rock or on a flight at ' + x + ',' + y);
        R.take(x, y); R.wall(gx(x) + 0.15, mx(y), gx(x + 1) - 0.15, mx(y), base(x, y), h, { t: 3.2 }); };

    /* ══ THE FURNACE WALLS: every face of the terraces is a row of barred furnaces, one a square: bone on the upper face, red brick round the bowl, black stone over the sea ══ */
    const onBridge = (x, z) => PLAN.bridges.some(b => { const ns = b.y1 - b.y0 > b.x1 - b.x0, e = ns ? [-1, 1.5] : [1.5, -1]; return x > gx(b.x0) - e[0] && x < gx(b.x1) + e[0] && z > gx(b.y0) - e[1] && z < gx(b.y1) + e[1]; });   // (inside a walkway's mouth nothing stands up)
    const DIR = [[1, 0, -90], [-1, 0, 90], [0, 1, 0], [0, -1, 180]], LIT = []; let bays = 0;
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (rock(x, y) || stair(x, y)) continue; const h1 = H[y][x];
        DIR.forEach(([dx, dy, ry]) => { const X = x + dx, Y = y + dy; if (rock(X, Y) || stair(X, Y)) return; const h0 = base(X, Y), sea = cell[Y][X] === 'L' && h1 > 8; if (h1 - h0 < 5 || (cell[Y][X] === 'L' && !sea)) return;
            const m = sea ? 'black' : h1 > 10 ? 'bone' : 'brick', px = mx(x) + dx * C / 2, pz = mx(y) + dy * C / 2, h = h1 - h0, at = k => [px + dx * k, pz + dy * k], n = (x * 7 + y * 13) % 5, tall = h > 8, w = tall ? 1.5 : 2.2, sp = h * (tall ? 0.62 : 0.42), [ax, az] = at(0.55), [qx, qz] = at(0.3), [bx, bz] = at(0.62), tx = dy ? 1 : 0, tz = dx ? 1 : 0;
            arch(ax, h0, az, C, h, 0.6, [w, sp, 0], m, { ry, seg: 8, top: true, rim: [0.28, 0.14], keyRim: M.block[0], tintRim: M.block[1] });
            quad(qx, h0, qz, w + 0.4, h * 0.9, n ? 'lava' : 'dark', { ry });
            for (let i = -1; i <= 1; i++) box(bx + tx * i * w * 0.28, h0, bz + tz * i * w * 0.28, 0.13, h * 0.82, 0.13, 'rust', { top: false }); box(bx, h0 + sp * 0.8, bz, dy ? w : 0.12, 0.14, dx ? w : 0.12, 'rust');
            const [cx, cz] = at(0.6), jx = cx - tx * C / 2, jz = cz - tz * C / 2, mouth = onBridge(jx, jz); box(jx, h0, jz, 0.7, mouth ? h - 1 : h + 0.25, 0.7, m); if (!mouth) cyl(jx, h1 + 0.25, jz, 0.26, 0.8, 'black', { r2: 0, seg: 4 });
            bays++; if (n === 1 || n === 3) LIT.push([px + dx * 1.6, h0 + h * 0.4, pz + dy * 1.6]); }); }

    /* ══ THE CELL WALL: tall barred cells two squares wide on every face of the outer rock; a leftover square is a buttress. Clear of the ways out ══ */
    const TOP = 26.2, WAY = [[0, 5], [0, 6], [1, 5], [1, 6], [29, 2], [30, 2], [28, 2], [31, 2], [29, 1], [30, 1], [29, 0], [30, 0], [16, 45], [17, 45], [18, 45], [19, 45]], isWay = (x, y) => WAY.some(q => q[0] === x && q[1] === y), SPOUT = (x, y) => (y < 4 && x >= 39 && x <= 42) || (y > 43 && x >= 37 && x <= 40); let cells = 0;
    DIR.forEach(([dx, dy, ry]) => { for (let a = 0; a < N; a++) for (let b = 0; b < N;) { const S = q => { const X = dx ? a : q, Y = dx ? q : a; return q < N && R.inb(X, Y) && !rock(X, Y) && !stair(X, Y) && R.inb(X - dx, Y - dy) && rock(X - dx, Y - dy) ? [X, Y] : null; };
            const s = S(b); if (!s) { b++; continue; } const t = S(b + 1), two = t && base(...t) === base(...s) && !SPOUT(...s) && !isWay(...s) && !isWay(...t), h0 = base(...s), h = TOP - h0, w = two ? 2 * C : C, u = gx(b) + w / 2, line = gx(dx > 0 || dy > 0 ? a : a + 1), at = k => dx ? [line + dx * k, u] : [u, line + dy * k];
            const [ax, az] = at(0.6), [qx, qz] = at(0.3), [bx, bz] = at(0.75), tx = dy ? 1 : 0, tz = dx ? 1 : 0;
            if (two) { cells++; const n = (a * 5 + b) % 3; arch(ax, h0, az, w, h, 0.7, [4.2, h * 0.55, 0], 'block', { ry, seg: 10, rim: [0.5, 0.25], keyRim: M.bone[0], tintRim: M.bone[1] }); quad(qx, h0, qz, 4.8, h * 0.94, n ? 'ember' : 'dark', { ry });
                for (let k = -2; k <= 2; k++) box(bx + tx * k * 0.8, h0, bz + tz * k * 0.8, 0.2, h * 0.82, 0.2, 'rust', { top: false }); [0.25, 0.55].forEach(q => box(bx, h0 + h * q, bz, dy ? 4.2 : 0.2, 0.25, dx ? 4.2 : 0.2, 'rust')); }
            else { const [ex, ez] = at(0.4); box(ex, h0, ez, dy ? C : 0.8, h, dx ? C : 0.8, 'block', { top: false }); }
            if (two && (a * 5 + b) % 3 && (a + b) % 4 < 2) { const [lx, lz] = at(2); LIT.push([lx, h0 + 3.5, lz, 1]); } b += two ? 2 : 1; } });
    /* over the two doors in the rock: the passage's end is walled above the leaf */
    box(21, 19.6, -83.7, 7, TOP - 19.6, 0.5, 'block', { under: true }); box(-83.7, 19.6, gx(6), 0.5, TOP - 19.6, 7, 'block', { under: true });
    box(21, 17.35, -83.7, 7, 2.35, 0.5, 'block', { under: true }); [18.575, 23.425].forEach(x => box(x, 14, -83.7, 2.15, 3.5, 0.5, 'block'));   // (and round the Warm Wall's leaf: no sky beside it)
    /* the corners of the rock: a post on every corner that stands out */
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const q = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]], r = q.filter(k => rock(...k)), o = q.filter(k => !rock(...k) && !stair(...k)); if (!r.length || !o.length || r.length === 3 || (r.length === 2 && (r[0][0] === r[1][0] || r[0][1] === r[1][1]))) continue;
        const b = Math.min(...o.map(k => base(...k))); box(gx(i), b, gx(j), 1.9, TOP - b + 0.3, 1.9, 'block'); }
    /* and the corners of the terraces */
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) { const q = [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]; if (q.some(k => rock(...k))) continue; const v = q.map(k => stair(...k) ? null : base(...k)), hi = Math.max(...v.filter(z => z != null)), up = v.filter(z => z === hi).length, low = v.filter(z => z != null && hi - z >= 5); const line2 = up === 2 && !(v[0] === hi && v[3] === hi) && !(v[1] === hi && v[2] === hi); if (up > 2 || !low.length || (line2 && low.length === 2)) continue;   // (one square standing out, a pinch, or a flight's mouth)
        const b = Math.min(...low), sea = b < 1.8 && hi > 8; box(gx(i), b, gx(j), 1.75, hi - b + 0.3, 1.75, sea ? 'black' : hi > 10 ? 'bone' : 'brick'); }
    /* THE QUAY: the bowl's edge over the lake and the low ledge's over the sea, dressed black stone with a lip */
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { if (rock(x, y) || cell[y][x] === 'L' || H[y][x] > 6) continue; DIR.forEach(([dx, dy]) => { if (cell[y + dy][x + dx] !== 'L') return; const px = mx(x) + dx * 2, pz = mx(y) + dy * 2, h = H[y][x] + 0.3; box(px, -0.3, pz, dy ? C + 0.5 : 0.5, h - 0.35, dx ? C + 0.5 : 0.5, 'black'); box(px, h - 0.65, pz, dy ? C + 0.7 : 0.7, 0.33, dx ? C + 0.7 : 0.7, 'block', { under: true }); }); }
    /* THE FLIGHTS' FLANKS: the cut a flight lies in, and the flight's own open side, in stepped masonry */
    PLAN.stairs.forEach(s => { const ns = s.dir === 'N' || s.dir === 'S', a0 = ns ? s.y0 : s.x0, a1 = ns ? s.y1 : s.x1, up = s.dir === 'S' || s.dir === 'E', len = (a1 - a0) * C, grade = t => s.h0 + (s.h1 - s.h0) * (up ? t : 1 - t);
        [[(ns ? s.x0 : s.y0) - 1, -1], [ns ? s.x1 : s.y1, 1]].forEach(([side, sg]) => { const line = gx(sg < 0 ? side + 1 : side); for (let q = a0; q < a1; q++) { const X = ns ? side : q, Y = ns ? q : side; if (rock(X, Y) || stair(X, Y)) continue; const nb = H[Y][X];
            for (let k = 0; k < 4; k++) { const u = gx(q) + (k + 0.5) * C / 4, g = grade((u - gx(a0)) / len), over = nb > g, lo = over ? g - 0.8 : nb - 0.1, hi = over ? nb : g - 0.1; if (hi - lo < 0.15) continue; const v = line + (over ? -sg * 0.05 : sg * 0.12), t = over ? 0.14 : 0.3;
                box(ns ? v : u, lo, ns ? u : v, ns ? t : C / 4, hi - lo, ns ? C / 4 : t, 'brick'); } } }); });
    PLAN.stairs.forEach(s => { const ns = s.dir === 'N' || s.dir === 'S', up = s.dir === 'S' || s.dir === 'E', foot = (up === s.h1 > s.h0) ? gx(ns ? s.y0 : s.x0) + 0.95 : gx(ns ? s.y1 : s.x1) - 0.95, fq = (up === s.h1 > s.h0) ? (ns ? s.y0 : s.x0) : (ns ? s.y1 : s.x1) - 1, h = Math.min(s.h0, s.h1);
        [[gx(ns ? s.x0 : s.y0) - 0.45, (ns ? s.x0 : s.y0) - 1], [gx(ns ? s.x1 : s.y1) + 0.45, ns ? s.x1 : s.y1]].forEach(([v, side]) => { const X = ns ? side : fq, Y = ns ? fq : side; if (rock(X, Y) || stair(X, Y) || Math.abs(H[Y][X] - h) > 0.5) return; box(ns ? v : foot, h, ns ? foot : v, ns ? 0.9 : 2.1, 1.3, ns ? 2.1 : 0.9, 'block'); }); });   // (a stone block at the foot, both sides)
    /* THE CROWN: jagged teeth along the top of the outer wall */
    kind = 'far'; const tooth = (x, y, s) => { if (y < 2 && x > 27 && x < 32) return; cyl(mx(x), 26, mx(y), 1.9, 2 + s * 5, 'red', { r2: 0.1, seg: 5, cap: false }); };
    for (let i = 0; i < N; i++) { tooth(i, 1, ((i * 37) % 7) / 7); tooth(i, 46, ((i * 37) % 7) / 7); if (i > 1 && i < 46) { tooth(1, i, ((i * 23) % 7) / 7); if (i < 16 || i > 26) tooth(46, i, ((i * 23) % 7) / 7); } }
    /* THE HORNED PIERS */
    kind = 's'; PIERS.forEach(([x, y]) => { const X = mx(x), Z = mx(y), b = base(x, y), t = 30, ix = x < 4 ? 1 : x > 43 ? -1 : 0, iz = ix ? 0 : y < 4 ? 1 : -1; if (cell[y][x] !== 'L') block(x, y, 16, 'a pier');
        box(X, b, Z, 3.4, 1.6, 3.4, 'block'); cyl(X, b + 1.6, Z, 1.6, t - b - 1.6, 'black', { r2: 1.25, seg: 6, cap: false }); for (let i = 0; i < 3; i++) cyl(X, b + 5 + i * 4.5, Z, 1.75, 0.5, 'rust', { seg: 6 }); box(X, t, Z, 3, 1, 3, 'rust', { under: true });
        for (let i = 0; i < 7; i++) { const k = i / 7; cyl(X + ix * k * k * 5, t + 1 + i * 1.7, Z + iz * k * k * 5, 1.15 * (1 - k) + 0.12, 1.9, 'bone', { r2: r2(1.15 * (1 - (i + 1) / 7) + 0.06), seg: 7, cap: false }); } });

    /* ══ THE PLINTH: a black needle on its island, split by lava, a white fire in the bowl on top; four chains hold it ══ */
    R.wall(gx(29) + 0.15, PZ, gx(30) - 0.15, PZ, PF, 34, { t: 3.2 });
    box(PX, PF, PZ, 3.5, 1.2, 3.5, 'block'); box(PX, PF + 1.2, PZ, 3, 1.4, 3, 'rust'); cyl(PX, PF + 2.6, PZ, 1.9, 25, 'obs', { r2: 1.25, seg: 4, ry: 45, cap: false }); cyl(PX, PF + 27.6, PZ, 2.3, 1.2, 'rust', { seg: 8 }); cyl(PX, PF + 28.8, PZ, 1.3, 6, 'obs', { r2: 2.6, seg: 4, ry: 45 });
    for (let i = 0; i < 4; i++) { const t = i * Math.PI / 2 + Math.PI / 4; cyl(PX + Math.cos(t) * 2.1, PTOP, PZ + Math.sin(t) * 2.1, 0.5, 3.4, 'bone', { r2: 0, seg: 5 }); }
    [[0, 0, 1], [90, -1, 0], [180, 0, -1], [270, 1, 0]].forEach(([r, X, Z]) => { for (let k = 0; k < 3; k++) { const d = 1.36 - k * 0.12; quad(PX + X * d, PF + 6 + k * 7, PZ + Z * d, 0.42, 4.6, 'lava', { ry: r }); } });
    R.at('hearth_fire_white', PX, PZ, { y: PTOP + 0.1, w: 1.05, h: 11, noSeat: true, noBlock: true, noLight: true, glow: { y: 4, size: 11, color: 0xffe8d0 } });
    R.at('light_glow', PX, PZ, { y: PTOP + 5, noSeat: true, light: { color: 0xfff0e0, intensity: 3, dist: 70 } });
    POSTS.forEach(([x, y]) => { const X = mx(x), Z = mx(y), b = H[y][x]; block(x, y, 15, 'a chain post'); box(X, b, Z, 3.4, 2, 3.4, 'block'); box(X, b + 2, Z, 2.4, 11, 2.4, 'black'); box(X, b + 13, Z, 3, 1.2, 3, 'rust', { under: true }); cyl(X, b + 14.2, Z, 1.2, 4, 'bone', { r2: 0, seg: 5 }); });
    { const B = require('../hell-chains.json'); R.at('hell_chains', B.x, B.z, { y: B.y, noSeat: true, noBlock: true, floor: true }); }

    /* ══ THE SKULL over the east wall, a lava fall out of its mouth; the two stone faces ══ */
    R.at('hell_skull', 97.5, -7, { y: 22.4, face: 270, noSeat: true, noBlock: true, floor: true });
    kind = 'far'; box(84.4, 25.4, -7, 15.6, 1.6, 8, 'lava'); box(76.3, 24.6, -7, 1, 2.2, 10, 'black'); [-4.7, 4.7].forEach(d => box(77.6, 26, -7 + d, 3.4, 2.4, 1.2, 'black')); quad(90, 27, -7, 11, 13, 'ember', { ry: 90 });
    R.at('hell_spout', 59.5, -75.6, { y: 17, face: 180, noSeat: true, noBlock: true, floor: true }); R.at('hell_spout', 52.5, 75.6, { y: 17, face: 0, noSeat: true, noBlock: true, floor: true });
    FALLS.forEach(f => R.feat(Object.assign({}, f)));

    /* ══ THE WALKWAYS' IRON: spiked rails both sides, a guard the walker leans on ══ */
    kind = 's'; PLAN.bridges.forEach(b => { if (!b.iron) return; const x0 = gx(b.x0), x1 = gx(b.x1), z0 = gx(b.y0), z1 = gx(b.y1), ns = b.y1 - b.y0 > b.x1 - b.x0 || b.x0 === 40, L = ns ? z1 - z0 : x1 - x0, n = Math.round(L / 1.75);
        [-1, 1].forEach(s => { const e = ns ? (s < 0 ? x0 + 0.2 : x1 - 0.2) : (s < 0 ? z0 + 0.2 : z1 - 0.2);
            for (let i = 0; i <= n; i++) { const X = ns ? e : x0 + i * L / n, Z = ns ? z0 + i * L / n : e, big = i % 4 === 0; box(X, b.y, Z, big ? 0.34 : 0.13, big ? 1.5 : 1.15, big ? 0.34 : 0.13, 'rust'); cyl(X, b.y + (big ? 1.5 : 1.15), Z, big ? 0.24 : 0.13, big ? 0.8 : 0.35, 'black', { r2: 0, seg: 4 }); }
            [0.45, 0.95].forEach(h => box(ns ? e : (x0 + x1) / 2, b.y + h, ns ? (z0 + z1) / 2 : e, ns ? 0.12 : L, 0.12, ns ? L : 0.12, 'rust', { under: true })); if (ns) R.wall(e, z0 + 0.1, e, z1 - 0.1, b.y, 1.1, { t: 0.2, y0: b.y }); else R.wall(x0 + 0.1, e, x1 - 0.1, e, b.y, 1.1, { t: 0.2, y0: b.y });   // (y0, and the ends 0.1 m short of the platforms: it hangs, so the ledge under the walkways stays open)
                }); });

    /* ══ WHAT STANDS ON THE WAY DOWN, a square each ══ */
    GIB.forEach(([x, y, dx, dy]) => { const X = mx(x), Z = mx(y), b = H[y][x]; block(x, y, 8, 'a gibbet'); box(X, b, Z, 3.2, 0.7, 3.2, 'block'); box(X, b + 0.7, Z, 0.5, 8, 0.5, 'wood'); box(X + dx * 2.4, b + 8, Z + dy * 2.4, dx ? 6.2 : 0.45, 0.45, dy ? 6.2 : 0.45, 'wood', { under: true }); box(X + dx * 4.6, b + 5.5, Z + dy * 4.6, 0.09, 2.6, 0.09, 'rust');
        R.at('hb_hanging_cage', X + dx * 4.6, Z + dy * 4.6, { y: r2(b + 3.2), noSeat: true, noBlock: true, floor: true }); });
    BEACONS.forEach(([x, y, c, n]) => { const X = mx(x), Z = mx(y), b = H[y][x]; block(x, y, 9, 'a beacon'); box(X, b, Z, 3.2, 1, 3.2, 'block'); cyl(X, b + 1, Z, 0.9, 7, 'black', { r2: 0.6, seg: 6, cap: false }); cyl(X, b + 8, Z, 0.7, 1.6, 'rust', { r2: 1.7, seg: 8 });
        R.at('hearth_fire', X, Z, { flame: c, y: b + 9.5, w: 1, h: 4, noSeat: true, noBlock: true, noLight: true, glow: { y: 1.4, size: 7, color: c } }); R.at('light_glow', X, Z, { y: b + 11, noSeat: true, light: { color: c, intensity: 2.2, dist: 30 } }); });
    STONES.forEach(([x, y, h]) => { const X = mx(x), Z = mx(y), b = H[y][x]; block(x, y, h, 'a standing stone'); box(X, b, Z, 3.4, 0.7, 3.4, 'block'); cyl(X, b + 0.7, Z, 1.5, h, 'black', { r2: 0.9, seg: 5, cap: false }); cyl(X, b + 0.7 + h, Z, 0.9, 1.6, 'black', { r2: 0.05, seg: 5 });
        for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5 * Math.PI * 2; quad(X + Math.cos(t) * 1.28, b + 1.4, Z + Math.sin(t) * 1.28, 0.22, h * 0.6, 'lava', { ry: r2(90 - t * 180 / Math.PI) }); } });
    PITS.forEach(([x, y]) => { const b = H[y][x]; block(x, y, 1.1, 'a fire pit'); cyl(mx(x), b, mx(y), 1.7, 1.1, 'block', { r2: 1.5, seg: 8 }); cyl(mx(x), b + 1.05, mx(y), 1.35, 0.12, 'lava', { seg: 8 }); R.at('hearth_fire', mx(x), mx(y), { w: 1.3, h: 3, y: b + 1.1, noSeat: true, noBlock: true }); });
    TREES.forEach(([x, y], i) => R.P('burnt_tree', x, y, { face: i * 67 % 360, scale: 1 + (i % 3) * 0.25 }));
    /* THE RIB WALK (the west rim): four pairs, a rib a square, four squares apart */
    RIBS.forEach(y => { [[3, 180], [7, 0]].forEach(([x, f]) => { block(x, y, 9, 'a rib'); R.at('hb_giant_rib', mx(x) + (f ? 1.2 : -1.2), mx(y), { face: 180 - f, scale: 0.82, noBlock: true, floor: true }); }); });
    /* THE SKULL IN THE ASH: 3 x 3 squares */
    for (let y = 41; y < 44; y++) for (let x = 2; x < 5; x++) block(x, y, 7, 'the skull in the ash'); R.at('hb_giant_skull', mx(3), mx(42), { face: 60, scale: 0.62, noBlock: true, floor: true });
    /* THE QUEUE in the Bowl: three rope lines on the squares' own lines, the number machine, the sign over the head of it */
    for (let i = 0; i < 8; i++) [19, 21, 23].forEach(y => R.at('rope_stanchion', gx(16) + 1.75 + i * 1.75, gx(y), { face: 90 })); R.at('number_dispenser', mx(21) + 1, mx(18) + 1, { face: 0 });
    { const X = gx(20), Z = mx(17), b = PF; [19, 20].forEach(x => block(x, 17, 5.4, 'the sign')); [-3, 3].forEach(d => box(X + d, b, Z, 0.3, 5.2, 0.3, 'rust')); box(X, b + 2.7, Z, 6.8, 2.7, 0.35, 'rust', { under: true });
        R.look('now_serving', X, Z, 0, b, a => { [1, -1].forEach(d => { const o = { glow: 1, ry: d > 0 ? 0 : 180 }; a.sign('NOW SERVING', 0, 4.15, 0.2 * d, 6.3, 1.05, '#ff5a2a', '#160505', 'serif', o); a.sign('5', 0, 2.85, 0.2 * d, 6.3, 1.3, '#ff5a2a', '#160505', 'serif', o); }); }); }

    /* ══ THE LIGHT OF THE LAVA (still lights: over the lake, along the sea, at the falls, before the furnaces) ══ */
    const lamp = (x, y, z, c, i, d) => R.at('light_glow', x, z, { y: r2(y), noSeat: true, light: { color: c, intensity: i, dist: d } });
    [[25, 25], [32, 25], [25, 31], [32, 31]].forEach(([x, y]) => lamp(mx(x), 2.5, mx(y), 0xff6a20, 2.6, 34)); for (let y = 3; y < 46; y += 8) [37, 45].forEach(x => lamp(mx(x), 3, mx(y), 0xff6a20, 2.6, 34));
    [6, 24].forEach(h => lamp(71, h, -7, 0xff7a28, 3, 40)); lamp(59.5, 14, -68, 0xff7a28, 2, 24); lamp(52.5, 14, 68, 0xff7a28, 2, 24); LIT.filter((q, i) => q[3] || i % 4 === 0).forEach(q => lamp(q[0], q[1], q[2], 0xff7030, 1.8, 16));

    Object.keys(Q).sort().forEach(k => R.ARCH.push({ k: 'arch', id: 'aft:hell:' + k, x: 0, z: 0, rot: 0, y: 0, cast: k === 's', solid: k === 'far' ? false : undefined, parts: require('./heaven-room.js').pack(Q[k]) }));
    Object.assign(R.count, { bays, cells, lamps: LIT.length });
    /* every end of every flight and bridge is still reached round the blocked squares */
    { const free = (x, y) => R.walk(x, y) && !BL.has(x + ':' + y), BL = new Set(); [PIERS, POSTS, GIB, BEACONS, STONES, PITS, TREES].forEach(l => l.forEach(q => BL.add(q[0] + ':' + q[1]))); RIBS.forEach(y => { BL.add('3:' + y); BL.add('7:' + y); }); for (let y = 41; y < 44; y++) for (let x = 2; x < 5; x++) BL.add(x + ':' + y); BL.add('19:17'); BL.add('20:17'); BL.add('29:28');
        const ends = []; PLAN.stairs.concat(PLAN.bridges).forEach(s => { const ns = s.dir ? s.dir === 'N' || s.dir === 'S' : (s.y1 - s.y0 > s.x1 - s.x0); if (ns) for (let x = s.x0; x < s.x1; x++) ends.push([x, s.y0 - 1], [x, s.y1]); else for (let y = s.y0; y < s.y1; y++) ends.push([s.x0 - 1, y], [s.x1, y]); });
        ends.forEach(q => { if (R.walk(q[0], q[1]) && !free(q[0], q[1])) errs.push('hell-room: something stands at the end of a flight or a bridge: ' + q); });
        const link = {}, J = (a, b) => { (link[a] = link[a] || []).push(b); (link[b] = link[b] || []).push(a); };
        for (let i = 0; i < ends.length; i += 2) J(ends[i].join(':'), ends[i + 1].join(':')); (PLAN.climbs || []).forEach(c => J((c.sx - 1) + ':' + c.sy, c.sx + ':' + c.sy));
        const flood = open => { const seen = new Set([R.spawnSq.join(':')]), st = [R.spawnSq]; while (st.length) { const [x, y] = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [x + d[0], y + d[1]]).filter(q => open(...q) && !stair(...q) && Math.abs(H[q[1]][q[0]] - H[y][x]) < 1.1).concat((link[x + ':' + y] || []).map(k => k.split(':').map(Number))).forEach(q => { const k = q.join(':'); if (open(...q) && !seen.has(k)) { seen.add(k); st.push(q); } }); } return seen; };
        const was = flood(R.walk), seen = flood(free);
        let cut = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (free(x, y) && was.has(x + ':' + y) && !seen.has(x + ':' + y)) cut.push(x + ',' + y); if (cut.length) errs.push('hell-room: squares cut off: ' + cut.join(' ')); }
};

/* ══ THE GROUND: a sheet a ring, the lines between them broken up (four points a square) ══ */
exports.pal = ['hz_stone_10', 'hz_misc_12', 'obsidian', 'hz_stone_01', 'hz_stone_05', 'lava', 'hz_brick_12'];
exports.paint = R => { const { cell, hh } = R, res = 0.875, n = 192, buf = Buffer.alloc(n * n);
    const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 0) % 1000) / 1000; };
    const noise = (x, y, s) => { x /= s; y /= s; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    const at = (x, y) => { x = Math.max(0, Math.min(47, Math.floor(x))); y = Math.max(0, Math.min(47, Math.floor(y))); return [cell[y][x], hh[y][x]]; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / 4, y = (j + 0.5) / 4, X = Math.floor(x); let c = at(x, y); const c2 = at(x + (noise(i, j, 5) - 0.5) * 1.5, y + (noise(i + 91, j + 17, 5) - 0.5) * 1.5); if (Math.abs(c2[1] - c[1]) < 0.1) c = c2;
        const [k, h] = c, m = noise(i, j, 9), e = noise(i + 50, j, 3); let q;
        if (k === 'L') q = 5; else if (k === 'a') q = 4; else if (k === 'o') q = 2; else if (k === 'R') q = 3; else if (k === 'p') q = m > 0.62 ? 6 : 1; else if (h < 4) q = (m > 0.42 || Math.hypot(x - 29, y - 28) < 8.2) ? 2 : 3; else q = m > 0.6 ? 3 : m < 0.24 ? 4 : 0;
        if (X >= 36 && k === 'r') q = e > 0.6 ? 2 : 3;
        buf[j * n + i] = q + 1; }
    return { pal: exports.pal, t: 'u8', res, x0: -84 + res / 2, z0: -84 + res / 2, nx: n, nz: n, d: buf.toString('base64') }; };
