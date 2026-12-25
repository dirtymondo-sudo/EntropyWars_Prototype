/* THE PVP MAP OF THE SEWERS (2026-12-25): the Round Cistern, 11 x 11, the teams in opposite corners. A brick drum under the city: a dry round island in the middle, a ring
   of shallow water round it, one stone causeway to each team's corner, and in the two free corners a great pipe that pours into the ring between two raised ledges.
   Laid whole (`whole`, bake-pvp-map.js), nothing is cut; every sheet, model and lamp is the rebuilt Sewers' own (docs/areas/sewers/districts/look.js).
     node bake-pvp-map.js docs/areas/pvp/sewers.js
   THE FRAME: metres from the board's middle, x east, z south. Notes: docs/notes/areas-complexes.md "THE SEWERS, THE PVP MAP". */
'use strict';
const id = 'pvp_sewers', from = 'site_prebuilt_downtown_underworld', AT = { x: 21, z: -52.5 };   // the story's Cistern
const C = 3.5, LV = 1.75, N = 11, W = 32, BU = 11, O = 1.75, TAU = Math.PI * 2, D = 180 / Math.PI, r2 = v => Math.round(v * 100) / 100;
const BOARD = [            // . stone   w shallow water   1 a ledge one level up   C column   S broken column   F fatberg   T valve riser   M the great pipe
    'M111...F...',
    '1ww..C.....',
    '1wwwwww.C..',
    '1.wS......T',
    '..w.....w..',
    '.Cw.....wC.',
    '..w.....w..',
    'T......Sw.1',
    '..C.wwwwww1',
    '.....C..ww1',
    '...F...111M'];
BOARD.forEach((r, y) => { if (r.length !== N || r !== [...BOARD[N - 1 - y]].reverse().join('')) throw new Error('sewers: row ' + y + ' has no half turn'); });

const BRICK = 'urban:BrickUrban2a', BRICK2 = 'urban:BrickClassic1a', STONE = 'urban:ConcreteGeneric3a', STEEL = 'urban:MetalPanel2a', PIPE = 'urban:MetalGeneric1a', GRATE = 'urban:MetalSubwayGrill1a', SLIME = 'urban:BrickMasonry2a';
const PALE = 0xe8dcc0, AMBER = 0xffa04a, RUST = 0x9a5a34;
/* the battle's view draws a closed room dark: every sheet is lifted and carries a little light of its own */
const GAIN = { [STONE]: 1.15, [BRICK]: 1.35, [BRICK2]: 1.3, [PIPE]: 1.4, [SLIME]: 1.2 }, GLOW = { [STONE]: 0.1, [BRICK]: 0.16, [BRICK2]: 0.12, [PIPE]: 0.14 };
const RI = 2.72 * C, RO = 3.68 * C, RF = 8.2 * C, RW = 10.4 * C, WET = -0.6, MOAT = -2.1;   // the island, the ring's outer bank, the floor's rim, the drum's wall

function whole(src) {
    const H2 = W * C / 2, F = [], props = [], ch = (x, y) => (BOARD[y] || '')[x], SOLID = 'CSFTM';
    const slope = Buffer.alloc(W * W * 8), low = Buffer.alloc(W * W), out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W), paint = Buffer.alloc(4 * W * W), kind = [];
    const ledge = (x, y) => { const c = ch(x, y); if (c) return c === '1'; return false; };
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
        const i = v * W + u, x = u - BU, y = v - BU, c = ch(x, y), r = Math.hypot(x - 5, y - 5); let h = c === 'w' ? WET : ledge(x, y) ? LV : 0;
        if (!c && Math.hypot(Math.abs(x - 5) + 0.5, Math.abs(y - 5) + 0.5) > 8.1) h = MOAT; kind[i] = h;
        for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(h * 100), i * 8 + k * 2);
        if (h) low[i] = 1; if (c) { out[i] = SOLID.includes(c) ? 3 : 0; if (SOLID.includes(c)) top[i] = { C: 24, S: 9, F: 9, T: 10, M: 20 }[c]; }
        for (let q = 0; q < 4; q++) paint[(2 * v + (q >> 1)) * 2 * W + 2 * u + (q & 1)] = h === WET || h === MOAT ? 2 : 1;
        if (r <= 11.2 && (!u || !(Math.hypot(x - 6, y - 5) <= 11.2))) { let e = u; while (Math.hypot(e + 1 - BU - 5, y - 5) <= 11.2) e++; F.push({ k: 'space', x: r2((u + e + 1) / 2 * C - H2), z: r2((v + 0.5) * C - H2), w: (e + 1 - u) * C, d: C }); }
    }
    const look = (nm, fn, o) => { const parts = []; const a = {
        add: p => parts.push(p),
        box: (x, y, z, w, h, d, key, tint, q) => parts.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], uv: C }, key ? { key } : {}, tint == null ? {} : { tint }, q)),
        cyl: (x, y, z, r, h, key, tint, q) => parts.push(Object.assign({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r: r2(r), h: r2(h), seg: 20, uv: C }, key ? { key } : {}, tint == null ? {} : { tint }, q)),
        /* a section [metres out from R, height] carried round the middle, from a0 to a1 degrees (0 = east, 90 = south) */
        ring: (R, prof, key, tint, q, a0, a1) => { const full = a0 == null, n = full ? 72 : Math.max(2, Math.round((a1 - a0) / 5)), path = []; for (let i = 0; i < n + (full ? 0 : 1); i++) { const t = full ? TAU * i / n : (a0 + (a1 - a0) * i / n) / D; path.push([r2(Math.cos(t) * R), r2(Math.sin(t) * R), Math.round(Math.cos(t) * 1e3) / 1e3, Math.round(Math.sin(t) * 1e3) / 1e3]); }
            parts.push(Object.assign({ s: 'sweep', p: [0, 0, 0], path, prof, uv: C }, full ? { closed: true } : {}, key ? { key } : {}, tint == null ? {} : { tint }, q)); },
        pipe: (pts, r, key, tint, q) => { for (let i = 0; i + 1 < pts.length; i++) { const [A, B] = [pts[i], pts[i + 1]], pr = []; for (let k = 0; k <= 14; k++) { const t = -TAU * k / 14; pr.push([r2(Math.cos(t) * r), r2(A[2] + Math.sin(t) * r)]); } parts.push(Object.assign({ s: 'sweep', p: [0, 0, 0], path: [[r2(A[0]), r2(A[1])], [r2(B[0]), r2(B[1])]], prof: pr, key, tint, uv: C }, q)); } },
    }; fn(a); parts.forEach(q => { if (q.key && q.glow == null) { q.glow = GLOW[q.key] || 0.14; q.gain = GAIN[q.key] || 1.5; } }); F.push(Object.assign({ k: 'arch', id: 'pvp:sw:' + nm, x: O, z: O, rot: 0, y: 0, parts }, o || {})); };
    const P = (key, x, y, z, face, o) => props.push(Object.assign({ key, x: r2(x + O), y: r2(y), z: r2(z + O), face: Math.round(face || 0), noSeat: true, sunk: true, noBlock: true }, o || {}));
    const lamp = (x, y, z, color, k, dist) => props.push({ key: 'lamp_light', x: r2(x + O), y: r2(y), z: r2(z + O), sunk: true, noBlock: true, light: { color, intensity: r2(k * 0.75), dist, y: 0 } });
    const toward = (fx, fz) => ((180 - Math.atan2(fx, fz) * D) % 360 + 360) % 360, at = (deg, r) => [Math.cos(deg / D) * r, Math.sin(deg / D) * r];
    const each = (c, f) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (ch(x, y) === c) f((x - 5) * C, (y - 5) * C, x, y); };

    /* ── THE WATER: the board's squares, then the moat round the floor ── */
    const run = (test, y, depth) => { const used = new Set(); for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) { const ok = (a, b) => a < W && b < W && !used.has(a + ',' + b) && test(a - BU, b - BU, kind[b * W + a]); if (!ok(u, v)) continue; let w = 1; while (ok(u + w, v)) w++; let h = 1; for (;;) { let g = true; for (let i = 0; i < w; i++) if (!ok(u + i, v + h)) g = false; if (!g) break; h++; }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add((u + i) + ',' + (v + j)); const X = u * C - H2, Z = v * C - H2, A = h >= w ? [[X + w * C / 2, Z + 0.1], [X + w * C / 2, Z + h * C - 0.1]] : [[X + 0.1, Z + h * C / 2], [X + w * C - 0.1, Z + h * C / 2]]; F.push({ k: 'stream', pts: A.map(p => p.map(r2)), w: (h >= w ? w : h) * C, y, absY: true, depth, bank: 0, key: 'water' }); } };
    run((x, y, h) => ch(x, y) === 'w' || ch(x, y) === 'S', -0.12, 0.5);
    run((x, y, h) => h === MOAT && Math.hypot(x - 5, y - 5) <= 11.2, -1.2, 0.9);

    /* ── THE FLOOR: laid round, a course at a time ── */
    look('floor', a => {
        const flat = { sides: false, seg: 72, uv: C }, sect = (ri, r, n, off, key, t, y, q) => { for (let i = 0; i < n; i++) a.cyl(0, y || 0.015, 0, r, 0.02, key, t[(i * 7 + (i >> 1)) % t.length], Object.assign({}, flat, { ri: r2(ri), a0: r2(off + 360 * i / n + 0.25), arc: r2(360 / n - 0.5), seg: 4 }, q)); };
        const S3 = [0xe2d6ba, 0xcfc4aa, 0xd8ccb0, 0xc4baa0];
        sect(0.02, 1.4 * C, 8, 0, STONE, S3); sect(1.42 * C, RI - 0.55, 16, 11, STONE, S3); a.cyl(0, 0.02, 0, 1.42 * C, 0.02, STEEL, 0x7a5a40, Object.assign({}, flat, { ri: r2(1.36 * C) }));
        /* the ring's two banks: a stone lip each, green to the water line; the outer one opens at the causeways and the pipes' channels */
        a.ring(RI, [[-0.55, 0.05], [0.02, 0.05], [0.02, -0.75]], STONE, PALE); a.ring(RI, [[0.05, -0.02], [0.05, -0.75]], SLIME, 0x5c7048);
        [[-22, 22], [68, 112], [158, 202], [248, 292]].forEach(([p, q]) => { a.ring(RO, [[0.55, 0.05], [-0.02, 0.05], [-0.02, -0.75]], STONE, PALE, { flip: true }, p, q); a.ring(RO, [[-0.05, -0.02], [-0.05, -0.75]], SLIME, 0x5c7048, { flip: true }, p, q); });
        for (let q = 0; q < 4; q++) { const o = q * 90; for (let i = 0; i < 5; i++) { a.cyl(0, 0.015, 0, 4.7 * C, 0.02, BRICK2, 0xd8c0b0, Object.assign({}, flat, { ri: r2(RO + 0.55), a0: o - 22, arc: 44, seg: 12 })); break; } }
        /* the two inner courses stop at the pipes' channels, so every water square is seen as water */
        const open = (ri, r, n, g) => [45, 225].forEach(m => { const from = m + g, len = 180 - 2 * g; for (let i = 0; i < n; i++) a.cyl(0, 0.012, 0, r, 0.02, STONE, S3[(i * 7 + (i >> 1)) % 4], Object.assign({}, flat, { ri: r2(ri), a0: r2(from + len * i / n + 0.25), arc: r2(len / n - 0.5), seg: 4 })); });
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = Math.hypot(x - 5, y - 5); if (ch(x, y) === '.' && q > 2.7 && q < 5.2) a.box((x - 5) * C, -0.012, (y - 5) * C, C, 0.02, C, STONE, S3[(x + y) % 4]); }   // the dry squares between the round courses
        open(4.72 * C, 5.9 * C, 12, 17); open(5.92 * C, 7.1 * C, 16, 11); sect(7.12 * C, RF - 0.7, 44, 2, STONE, S3, 0.012);
        a.ring(RF, [[-0.7, 0.06], [0.05, 0.06], [0.05, -0.5]], STONE, PALE); a.ring(RF, [[0, -0.5], [0, -2.4]], BRICK, 0xffffff); a.ring(RF, [[0.04, -0.75], [0.04, -2.4]], SLIME, 0x5c7048);
        /* the two causeways: long slabs laid across the ring, corner to corner */
        [1, -1].forEach(s => { for (let i = 0; i < 5; i++) { const t = (2.3 + i * 0.52) * C, k = Math.SQRT1_2; a.add({ s: 'poly', p: [0, -0.7, 0], pts: [[t, -1.12 * C], [t + 0.5 * C, -1.12 * C], [t + 0.5 * C, 1.12 * C], [t, 1.12 * C]].map(([m, n]) => [r2(s * (m + n) * k), r2(s * (-m + n) * k)]), h: r2(0.76 + (i % 2) * 0.015), key: STONE, tint: S3[i % 4], uv: C }); } });
    });

    /* ── THE COLUMNS, the broken ones, the fatbergs, the valve risers ── */
    look('bases', a => {
        each('C', (x, z) => { a.cyl(x, -0.1, z, 1.7, 0.45, STONE, 0xd8ccb0, { seg: 28 }); a.cyl(x, 0.35, z, 1.5, 0.28, STONE, PALE, { seg: 28 }); P('sw_cistern_column', x, 0.62, z, 0, { h: 5.4 }); });
        each('S', (x, z) => { a.cyl(x, -0.7, z, 1.68, 0.95, STONE, 0xb8b094, { seg: 28 }); a.cyl(x, 0.25, z, 1.2, 1.15, STONE, PALE, { seg: 14 }); a.cyl(x, 1.4, z, 1.24, 0.12, STONE, 0xc4b898, { seg: 14 }); a.cyl(x + 0.25, 1.5, z - 0.2, 0.85, 0.55, STONE, 0xd0c4a4, { seg: 7, r2: 0.5 }); });
    });
    each('F', (x, z, u, v) => P('sw_fatberg', x, -0.05, z, v < 5 ? 40 : 220, { h: 2.25 }));
    look('risers', a => each('T', (x, z, u) => { const s = u < 5 ? 1 : -1; a.cyl(x, -0.05, z, 1.68, 0.3, STONE, PALE); a.cyl(x, 0.2, z, 1.3, 2.0, PIPE, RUST, { seg: 20 }); [0.25, 1.1, 1.9].forEach(y => a.cyl(x, y, z, 1.52, 0.22, PIPE, 0x5a3a26)); a.cyl(x, 2.15, z, 1.34, 0.3, PIPE, 0x7c4a30, { r2: 0.7 }); a.cyl(x, 2.4, z, 0.16, 0.4, STEEL, 0x8a8a84, { seg: 8 });
        P('valve_wheel', x + s * 1.4, 0.75, z, toward(s, 0), { h: 1 }); }));

    /* ── THE GREAT PIPES: from the drum's wall over the moat to the corner, pouring into the ring's channel ── */
    look('pipes', a => [-1, 1].forEach(s => {
        const e = s * 5 * C, w = RW * Math.SQRT1_2 * s, y = 2.55;
        a.box(e, 0, e, 3.5, 1.05, 3.5, BRICK, 0xffffff); a.box(e, 1.05, e, 3.6, 0.3, 3.6, STONE, PALE);
        a.pipe([[e, e, y], [w, w, y]], 1.55, PIPE, RUST); for (let i = 0; i < 4; i++) { const q = e + s * (0.9 + i * 2.5), t = q + s * 0.3; a.pipe([[q, q, y], [t, t, y]], 1.75, PIPE, 0x5a3a26); }
        [6.4, 8.2].forEach(k => { const q = s * k * C * 0.9; a.box(q, MOAT, q, 1.6, y - 1.4 - MOAT, 1.6, BRICK, 0xe8e0d8); });
        const f = e - s * 0.2; P('sw_pipe_mouth', f, y - 1.95, f, toward(-s, -s), { h: 3.9 });
        const g = s * (5 * C - 2.35); F.push({ k: 'fall', x: r2(g + O), z: r2(g + O), face: Math.round(toward(-s, -s)), w: 2.3, y0: r2(y - 0.6), y1: -0.12, free: true });
    }));
    /* the ledges' stone edges and their two rungs of steps */
    look('ledges', a => {   // each one a wedge between the pipe's block and the floor's round rim
        const ro = 8.2, W1 = []; for (let i = 0; i <= 8; i++) { const t0 = Math.asin(1.5 / ro), t1 = Math.asin(4.5 / ro), t = t0 + (t1 - t0) * i / 8; W1.push([-Math.cos(t) * ro, -Math.sin(t) * ro]); }
        const cut = [[-4.5, -4.5], [-4.5, -1.95], [-4.63, -1.63], [-4.95, -1.5]], out = cut.concat(W1);
        [[1, 1, 0], [-1, -1, 0], [1, 1, 1], [-1, -1, 1]].forEach(([sx, sz, sw]) => { const map = (l, g) => { const m = l.map(q => sw ? [q[1] * sx, q[0] * sz] : [q[0] * sx, q[1] * sz]).map(q => [r2(q[0] * C), r2(q[1] * C)]); return m; };
            const poly = (y, h, key, tint, q) => a.add(Object.assign({ s: 'poly', p: [0, y, 0], pts: map(out), h: r2(h), key, tint, uv: C }, q)); poly(-0.05, LV - 0.24, BRICK, 0xffffff, { top: false }); poly(LV - 0.29, 0.32, STONE, 0xe2d6ba);
            /* the rail along its outer rim */
            const pts = map(W1); [0.55, 1.05].forEach(y => { for (let i = 0; i + 1 < pts.length; i++) a.pipe([[pts[i][0] * 0.985, pts[i][1] * 0.985, LV + y], [pts[i + 1][0] * 0.985, pts[i + 1][1] * 0.985, LV + y]], 0.06, STEEL, 0x8a5a3a); }); pts.forEach((q, i) => { if (i % 2 === 0) a.cyl(q[0] * 0.985, LV, q[1] * 0.985, 0.07, 1.12, STEEL, 0x6a4a34, { seg: 6 }); }); }); });

    /* ── THE DRUM ── */
    look('drum', a => {
        a.ring(RW, [[0, 9.4], [0, -2.4]], BRICK, 0xffffff, { flip: true }); a.ring(RW - 0.05, [[0, -0.3], [0, -2.4]], SLIME, 0x5c7048, { flip: true });
        a.ring(RW, [[0, 7], [-0.75, 6.8], [-0.75, 6.2], [0, 5.9]], STONE, PALE, { flip: true }); a.ring(RW, [[0, -0.55], [-0.35, -0.6], [-0.35, -1.0], [0, -1.05]], STONE, 0xc8bca0, { flip: true });
        a.ring(RW, [[0, -1.08], [1.4 * C, -1.08], [1.4 * C, -4]], BRICK, 0x6a5a50, { gain: 1, glow: 0 });   // the brickwork behind the wall, seen only from over it
        const dome = []; for (let i = 0; i <= 8; i++) { const q = Math.PI / 2 * i / 8; dome.push([r2(-(RW - 5 * C) * (1 - Math.cos(q))), r2(9.4 + 6 * Math.sin(q))]); } a.ring(RW, dome.reverse(), BRICK, 0xe8e0d8, { flip: true });
        a.ring(5 * C, [[0, 17], [0, 15.2], [0.8, 15.2]], STONE, PALE, { flip: true });
        for (let i = 0; i < 16; i++) { const deg = i * 22.5 + 11.25, [x, z] = at(deg, RW - 0.35), ry = -deg; a.box(x, -2.4, z, 0.9, 8.6, 1.5, STONE, PALE, { ry }); a.box(...(p => [p[0], 6.1, p[1]])(at(deg, RW - 0.4)), 1.3, 0.9, 2, STONE, PALE, { ry }); }
    });
    for (let i = 0; i < 16; i++) { const deg = i * 22.5, [x, z] = at(deg, RW - 0.4), c = Math.cos(deg / D), s = Math.sin(deg / D), f = toward(-c, -s); if (i === 2 || i === 10) continue;
        if (i % 2 === 0) { look('collar' + i, a => { const p0 = at(deg, RW + 0.1), p1 = at(deg, RW - 0.55); a.pipe([[p0[0], p0[1], 1.95], [p1[0], p1[1], 1.95]], 2.05, STONE, PALE, { ds: true }); }); const q = at(deg, RW - 0.9); P('sw_pipe_mouth', q[0], 0.4, q[1], f, { h: 3.2 }); const g = at(deg, RW - 3.5); F.push({ k: 'fall', x: r2(g[0] + O), z: r2(g[1] + O), face: Math.round(f), w: 1.7, y0: 1.2, y1: -1.2, free: true }); }
        else { const q = at(deg, RW - 0.25), g = at(deg, RW - 2.4); P('cage_lamp', q[0], 3.4, q[1], f, { h: 0.8, light: undefined }); P('valve_wheel', q[0], 0.7, q[1], f, { h: 1.3 }); if (i % 4 === 1) lamp(g[0], 3.6, g[1], AMBER, 2.2, 24); } }
    look('bulbs', a => { for (let i = 1; i < 16; i += 2) { const q = at(i * 22.5, RW - 0.4); a.box(q[0], 3.65, q[1], 0.3, 0.4, 0.3, null, AMBER, { glow: 1 }); } });
    lamp(0, 13, 0, 0xcfe0ff, 1.5, 46); each('C', (x, z) => lamp(x * 0.82, 1.7, z * 0.82, 0xffa850, 0.9, 15));
    [45, 225].forEach(g => [-19, 19].forEach(e => { const q = at(g + e, 6.4 * C); lamp(q[0], LV + 3.4, q[1], 0xffc890, 1.5, 20); }));   // over the ledges
    /* what the water brought: all of it off the board */
    P('rowboat', ...(q => [q[0], -1.15, q[1]])(at(150, 9.3 * C)), 60); P('shopping_cart', ...(q => [q[0], -1.5, q[1]])(at(20, 9.2 * C)), 30, { h: 1.25 }); P('radiation_drum', ...(q => [q[0], -1.5, q[1]])(at(285, 9.2 * C)), 0); P('tire_stack', ...(q => [q[0], -1.7, q[1]])(at(335, 9.1 * C)), 0);
    [[100, 7.4, 'con_blue_barrel'], [103, 7.7, 'con_fuel_barrel_01'], [280, 7.4, 'psx_wooden_crate_2'], [284, 7.6, 'con_fuel_barrel_02'], [170, 7.5, 'mooring_bollard'], [350, 7.5, 'mooring_bollard'], [15, 7.6, 'valve_wheel'], [195, 7.6, 'valve_wheel']].forEach(([deg, r, key]) => { const q = at(deg, r * C); P(key, q[0], 0, q[1], deg * 3); });

    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: r2(-H2), y: 5 }, lights: [], fog: { color: 0x14100c, density: 0.006 } });
    shell.mood = Object.assign({}, shell.mood, { light: 0xffe6c8, ambient: 1.1 }); shell.heightFog = false; shell.cutAt = 6.5;   // the fight's cut goes over the columns and the pipes, so they stand whole
    return { label: 'THE SEWERS', sub: 'THE PVP BOARD · THE ROUND CISTERN', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 1.75, floor: STONE, cliff: BRICK, path: STONE, noise: { amp: 0, scale: 5 }, crag: false, waterLook: { water: 'sewer_water', deep_water: 'sewer_deep' },
            slope: { cells: { res: C, x0: -H2, z0: -H2, nx: W, nz: W, sheer: true, low: low.toString('base64'), d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -H2, z0: -H2, C, d: out.toString('base64'), top: top.toString('base64') },
            paint: { pal: [STONE, SLIME], t: 'u8', res: C / 2, x0: r2(-H2 + C / 4), z0: r2(-H2 + C / 4), nx: 2 * W, nz: 2 * W, d: paint.toString('base64') },
            gen: { kind: 'plan', look: 'walls', wallKey: BRICK, rim: 0, forceGrow: 0, noRescue: true, wallDraw: false }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: r2(-4 * C + O), z: r2(4 * C + O), face: 0 }, placed: true,
        battle: { x: O, z: O, keepM: 80, keepFarM: 100 } };
}
module.exports = { id, from, S: N, layout: 'corner', label: 'The Sewers', whole, BOARD };
