/* THE NORTH POLE, THE ROOM DESIGN (2026-12-25, mondo's "Build all of it" on the plan + mock-ups): room `site_prebuilt_northpole_plots`, in the room's own squares
   (72 x 48; x east, y south; a square 3.5 m, a level 1.75 m), laid by bake-mountains.js after the district files. The village, its houses, its people, THE NORTH HOLE
   (column 47 and east: district H) and every door stay where they were; this file gives the village its surroundings:
   THE POLE 46 m tall on squares X 18..20 Y 5..7 · THE LAKE of clear ice round (−92.75, 24.5) · THE SLED HILL, eight levels (14 m), X 0..35 Y 37..47, its run X 8..11 (the bay
   door of DOOR HQ is on its top) · THE SLEIGH RUNWAY X 36..40 Y 31..47 · THE REINDEER PADDOCK X 42..45 Y 34..39 · ice cliffs, seracs, snow firs outside the walked ground.
   Notes: docs/notes/areas-complexes.md "MOUNT OLYMPUS + THE NORTH POLE, REBUILT". */
'use strict';
const KIT = require('../kit.js'), { r2, C, U, M, wh, gd } = KIT, { PL, MB, GD, WHT } = M, RED = 0xc8222c, CRM = 0xf8f4ee;
exports.pal = ['calm_ice', 'calm_glacier'];
exports.build = ctx => {
    const { R2, MASS } = ctx, { cell, mx, mz, gx, gz } = R2, K = KIT.sheet(Object.assign({ tag: 'np' }, ctx)), sq = q => [Math.floor((q.x - gx(0)) / C), Math.floor((q.z - gz(0)) / C)];
    /* ── THE GROUND: the village stands on one level, the south lies a level lower; the hill rises out of it ── */
    const lv = Y => Y <= 22 ? 1 : Y >= 26 ? 0 : 1 - (Y - 22) / 4, top = (X, Y) => Math.max(0, Math.min(8, Y - 37, 35 - X)), h = (X, Y) => X >= 47 ? K.at(X, Y) : (lv(Y) + top(X, Y)) * U, inHill = (x, y) => y >= 37 && x <= 34;
    const LX = -92.75, LZ = 24.5, LR = 20.5;
    K.each(0, 0, 46, 47, (x, y) => { const ch = cell[y][x], hill = inHill(x, y); K.set(x, y, [h(x, y), h(x + 1, y), h(x, y + 1), h(x + 1, y + 1)], ch === 'B' ? null : MASS[ch] ? 's' : ch, null); if (hill) { cell[y][x] = 's'; K.paint(x, y, (x >= 8 && x <= 11 && y < 45) ? 'calm_ice' : 'ice_1'); } });
    K.each(36, 31, 40, 47, (x, y) => { if (cell[y][x] !== 'B') { cell[y][x] = 'i'; K.paint(x, y, 'calm_ice'); K.keep.add(x + ':' + y); } });
    K.each(8, 36, 11, 45, (x, y) => K.keep.add(x + ':' + y)); K.each(13, 45, 13, 47, (x, y) => K.keep.add(x + ':' + y));
    const onLake = (x, z, m) => Math.hypot(x - LX, z - LZ) < LR + (m || 0); K.each(2, 24, 17, 37, (x, y) => { if (onLake(mx(x), mz(y), 1)) cell[y][x] = 'i'; });
    K.each(17, 4, 21, 8, (x, y) => { cell[y][x] = 'i'; });

    /* ── what stood in the way is stood again beside it (nothing is lost); the old 8 m pole and the lake's old rail go ── */
    R2.F = R2.F.filter(f => f.id !== 'pole:thepole' && !(f.k === 'rail' && f.arc) && !(f.k === 'tree' && f.kind !== 'world_tree' && sq(f)[0] < 47)); R2.ARCH = R2.ARCH.filter(f => f.id !== 'pole:thepole');
    const inWay = (x, y) => (y >= 37 && x <= 35 && !(y >= 45 && x < 27)) || (x >= 36 && x <= 40 && y >= 31) || (x >= 42 && x <= 46 && y >= 34 && y <= 39) || (x >= 17 && x <= 21 && y >= 4 && y <= 8);
    const shift = (x, y) => (x >= 17 && x <= 21 && y >= 4 && y <= 8) ? [x < 19 ? 15 : 23, y < 6 ? 3 : 9] : (x >= 42 && y >= 34) ? [45, 42] : (x >= 36 && x <= 40) ? [41, Math.min(33, y)] : y <= 41 ? [Math.min(34, Math.max(18, x)), 35] : [Math.min(25, Math.max(2, x)), 46];
    R2.props.forEach(p => { const [x, y] = sq(p); if (x >= 47 || p.floor || !inWay(x, y)) { if (x < 47 && !p.floor) K.busy.add(x + ':' + y); return; } p._mv = shift(x, y); });
    R2.npc.forEach(n => { const s = sq(n); K.busy.add(s[0] + ':' + s[1]); });
    let moved = 0; R2.props = R2.props.filter(p => { if (!p._mv) return true; const [X, Y] = p._mv, q = Object.assign({}, p); delete q._mv; delete q.key; delete q.x; delete q.z; (R2._re = R2._re || []).push([p.key, X, Y, q]); return false; });
    /* the paddock's own animals and hay stand on purpose */
    (R2._re || []).forEach(([k, X, Y, q]) => { if (k === 'xmas_star') return; K.put(k, X, Y, q); moved++; });
    [R2.F, R2.ARCH].forEach(L => L.forEach(f => { if (f.k !== 'arch' || !/lamp:/.test(f.id || '')) return; const [x, y] = sq(f); if (x < 47 && inWay(x, y)) { const m = shift(x, y); let X = m[0], Y = m[1]; for (let i = 0; i < 8 && (K.busy.has(X + ':' + Y) || K.keep.has(X + ':' + Y)); i++) X += X > 30 ? -1 : 1; f.x = mx(X); f.z = mz(Y); K.busy.add(X + ':' + Y); moved++; } }));
    R2.npc.forEach(n => { const [x, y] = sq(n); if (inWay(x, y)) { const m = shift(x, y); n.x = mx(m[0]); n.z = mz(m[1] === 46 ? 45 : m[1]); } });

    /* ── THE POLE: 46 m, red and white, a gold ball; its foot fills 3 x 3 squares, its plaza of ice is walked ── */
    K.solid(18, 5, 3, 3, 44, U);
    K.look('pole', mx(19), U, mz(6), a => { a.cyl(0, 0.02, 0, 12.2, 0.05, 'calm_ice', 0xa8e0ff, { seg: 40, glow: 0.55 }); a.cyl(0, 0.05, 0, 8.6, 0.05, 'ice_1', WHT, { seg: 36, glow: 0.4 }); a.cyl(0, 0, 0, 5, 0.9, MB, WHT, wh({ seg: 28 })); a.cyl(0, 0.9, 0, 3.9, 0.8, PL, RED, { seg: 28, glow: 0.35 }); a.cyl(0, 1.7, 0, 2.9, 0.8, MB, WHT, wh({ seg: 28 }));
        for (let i = 0; i < 15; i++) a.cyl(0, 2.5 + i * 2.8, 0, 1.65, 2.8, PL, i % 2 ? CRM : RED, { seg: 20, glow: 0.42, cap: false }); a.cyl(0, 44.5, 0, 2.4, 0.7, GD, null, gd({ seg: 20 })); a.cyl(0, 45.2, 0, 1.6, 2.95, GD, null, gd({ r2: 3.2, seg: 24, glow: 0.7 })); a.dome(0, 48.1, 0, 3.2, 3.2, GD, null, gd({ seg: 24, glow: 0.7 })); });
    /* eight little striped posts round the plaza, one a square */
    [[16, 5], [16, 7], [22, 5], [22, 7], [18, 3], [20, 3], [18, 9], [20, 9]].forEach(([x, y], i) => { K.busy.add(x + ':' + y); K.look('post' + i, mx(x), U, mz(y), a => { for (let j = 0; j < 4; j++) a.cyl(0, j * 0.8, 0, 0.2, 0.8, PL, (i + j) % 2 ? CRM : RED, { seg: 8, glow: 0.4, cap: false }); a.dome(0, 3.2, 0, 0.42, 0.42, PL, 0xffd890, { glow: 1, seg: 10 }); }); });

    /* ── THE LAKE: a round sheet of clear blue ice over whole squares, darker where it is deep; snow swept to its rim ── */
    K.look('lake', LX, 0.02, LZ, a => { a.cyl(0, 0, 0, LR + 1.2, 0.04, 'ice_1', 0xf4faff, { seg: 48, glow: 0.4 }); a.cyl(0, 0.02, 0, LR, 0.04, 'calm_ice', 0x9adcff, { seg: 48, glow: 0.6 }); a.cyl(0, 0.04, 0, LR * 0.66, 0.04, 'calm_ice', 0x62b4f4, { seg: 40, glow: 0.55 }); }, 0, { solid: false });
    for (const [x, y, f] of [[3, 26, 40], [15, 26, 320], [16, 34, 230], [2, 33, 130]]) K.put('snow_heap', x, y, { face: f });
    K.put('park_bench', 13, 24, { face: 0 }); K.put('lantern_post', 11, 24, { face: 0 }); K.put('lantern_post', 7, 24, { face: 0 });

    /* ── THE SLED HILL: flags down the run, the sleds waiting at its head ── */
    for (let y = 37; y <= 44; y += 2) for (const x of [7, 12]) { const X = mx(x), Z = mz(y); K.busy.add(x + ':' + y); K.look('flag' + x + y, X, K.h(X, Z) - 0.2, Z, a => { a.cyl(0, 0, 0, 0.05, 2.1, PL, 0xf0f0f0, { seg: 6, glow: 0.3 }); a.box(x === 7 ? 0.42 : -0.42, 1.5, 0, 0.8, 0.5, 0.03, PL, (y >> 1) % 2 ? RED : 0x2f7ad0, { glow: 0.5 }); }); }
    [[7, 45, 180], [6, 46, 160], [12, 45, 190], [10, 46, 180]].forEach(([x, y, f], i) => K.put('snow_sled', x, y, { face: f }, i % 2 ? 0.6 : -0.5, 0.4)); K.put('snowboard', 12, 46, { face: 180 }, 0.8, 0.8); K.put('snowboard', 12, 46, { face: 180 }, 0, 0.9); K.put('lantern_post', 5, 45, { face: 180 }); K.put('lantern_post', 15, 45, { face: 180 }); K.put('trail_sign', 12, 36, { face: 180 });
    K.put('snow_sled', 9, 35, { face: 200 }, 0.4, 0.6);

    /* ── THE SLEIGH RUNWAY: seventeen squares of swept ice, lights every second square, the big sleigh and its eight at the south end ── */
    K.look('runway', mx(38), 0.02, (gz(31) + gz(48)) / 2, a => { a.box(0, 0, 0, 5 * C, 0.04, 17 * C, 'calm_ice', 0xc0e8ff, { glow: 0.5, sides: false }); for (let i = 0; i < 7; i++) a.box(0, 0.03, -26 + i * 8.5, 0.5, 0.04, 4.2, PL, RED, { glow: 0.6, sides: false }); }, 0, { solid: false });
    for (let y = 31; y < 48; y += 2) for (const x of [35, 41]) { const X = mx(x) + (x === 35 ? 1.2 : -1.2), Z = mz(y); K.look('rl' + x + y, X, K.h(X, Z), Z, a => { a.cyl(0, 0, 0, 0.3, 0.35, PL, 0xf0f0f0, { seg: 10, glow: 0.3 }); a.dome(0, 0.35, 0, 0.3, 0.3, PL, (y >> 1) % 2 ? 0xff4a3a : 0x58e070, { glow: 1.4, seg: 10 }); }); }
    { const X = mx(39); K.raw('sleigh', X, mz(45), { face: 0, span: 5.4 }); for (let i = 0; i < 4; i++) for (const e of [39, 40]) K.raw('reindeer', mx(e), mz(43 - i), { face: 180 }); K.busy.add('39:45'); }
    /* ── THE REINDEER PADDOCK: a rail fence on the square lines, its gate open to the west ── */
    { const x0 = gx(42), x1 = gx(46), z0 = gz(34), z1 = gz(40), gate = [gz(36), gz(38)], runs = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z1, x1, z1], [x0, z0, x0, gate[0]], [x0, gate[1], x0, z1]];
      runs.forEach(([ax, az, bx, bz]) => { const y0 = Math.min(K.h(ax + 0.01, az + 0.01), K.h(bx - 0.01, bz - 0.01)); R2.F.push({ k: 'wall', x0: ax, z0: az, x1: bx, z1: bz, t: 0.3, h: 1.4, absY: true, y0: r2(y0), y: r2(y0 + 2.2), ghost: true, rail: false }); });
      K.look('paddock', x0, 0, z0, a => runs.forEach(([ax, az, bx, bz]) => { const n = Math.round(Math.hypot(bx - ax, bz - az) / C); for (let i = 0; i <= n; i++) { const X = ax + (bx - ax) * i / n, Z = az + (bz - az) * i / n, y = K.h(Math.min(X, x1 - 0.02), Z - 0.01); a.box(X - x0, y, Z - z0, 0.22, 1.5, 0.22, 'wood_planks', 0x8a5a34, { glow: 0.2 }); if (i < n) { const X2 = ax + (bx - ax) * (i + 1) / n, Z2 = az + (bz - az) * (i + 1) / n, y2 = K.h(Math.min(X2, x1 - 0.02), Z2 - 0.01), m = (y + y2) / 2; for (const q of [0.55, 1.1]) a.box((X + X2) / 2 - x0, m + q, (Z + Z2) / 2 - z0, Math.abs(X2 - X) || 0.1, 0.14, Math.abs(Z2 - Z) || 0.1, 'wood_planks', 0x9a6a40, { glow: 0.2 }); } } }));
      K.each(42, 36, 42, 37, (x, y) => K.keep.add(x + ':' + y)); [[43, 34, 60], [45, 35, 200], [44, 38, 320], [44, 36, 140]].forEach(([x, y, f]) => K.put('reindeer', x, y, { face: f })); K.put('hay_bale', 44, 34, { face: 20 }, 0.5, -0.8); K.put('hay_bale', 44, 34, { face: 80 }, -0.7, -0.6); K.put('hay_bale', 45, 39, { face: 10 }, 0, 0.7); K.put('mh_tub_water', 43, 39, {}); }

    /* ── THE COLD ROUND IT (the World Tree north of the village keeps its open sky, x -40..40): ice cliffs, mixed sizes and turns, black peaks behind; nothing in front of the ways in (west row 13, north square 6, the runway) ── */
    const out = (k, x, z, h, f, y) => K.raw(k, x, z, { h, face: Math.round(((f % 360) + 360) % 360), y: y != null ? y : -3, vy: undefined, sunk: true, noBlock: true, noSeat: true }), CK = ['ant_ice_slab_wide', 'ant_ice_tower', 'ant_ice_slab', 'ant_ice_slab_wide'];
    const ice = (x, z, i, f, big) => { const k = CK[i % 4]; out(k, x + (i % 3 - 1) * 4, z + (i % 2) * 3, k === 'ant_ice_slab_wide' ? 16 + i % 3 * 5 : k === 'ant_ice_tower' ? (big ? 40 : 26) + i % 3 * 7 : (big ? 30 : 20) + i % 4 * 5, f + (i % 5 - 2) * 9); };
    [-78, -62, -14, 8, 30, 54, 76].forEach((z, i) => ice(-141, z, i, 90, i > 2)); for (let i = 0; i < 9; i++) ice(-128 + i * 18, 99, i + 1, 180, true); for (let i = 0; i < 5; i++) ice(52 + i * 19, 99, i + 2, 180, false); [[-76, -101], [-50, -99], [52, -101], [74, -99]].forEach(([x, z], i) => ice(x, z, i, 0, false));
    [[-190, 40, 60], [-170, 120, 74], [-60, 150, 80], [40, 160, 64], [-210, -60, 66]].forEach(([x, z, h], i) => out('ant_black_peak', x, z, h, i * 80, -6));
    /* seracs inside: 2 x 2 squares each, solid */
    [[2, 2], [1, 8], [1, 20], [24, 25], [26, 32], [47, 2]].forEach(([x, y], i) => { if (x >= 47) return; let ok = true; K.each(x, y, x + 1, y + 1, (X, Y) => { if (cell[Y][X] === 'B' || K.busy.has(X + ':' + Y) || cell[Y][X] === 'o') ok = false; }); if (!ok) { ctx.note && ctx.note('no serac at ' + x + ',' + y); return; } const X = gx(x + 1), Z = gz(y + 1), f = K.h(X, Z); K.solid(x, y, 2, 2, 5, f); K.raw('ant_serac', X, Z, { h: 6 + i % 3 * 1.6, face: i * 90, noBlock: true }); });
    /* the snow firs, one a square, in clumps */
    const FIR = [[5, 1], [7, 2], [3, 5], [6, 4], [8, 8], [9, 9], [11, 1], [12, 3], [13, 8], [11, 10], [4, 10], [5, 11], [2, 17], [3, 16], [9, 19], [11, 20], [8, 21], [24, 1], [25, 2], [35, 1], [36, 8], [36, 10], [37, 12], [35, 23], [36, 24], [25, 24], [38, 25], [46, 24], [45, 26], [19, 24], [21, 25], [23, 27], [22, 31], [24, 33], [30, 33], [33, 31], [28, 36], [32, 36], [34, 34], [1, 24], [1, 36], [3, 38], [1, 41], [4, 43], [1, 45], [17, 38], [20, 40], [23, 38], [18, 43], [25, 42], [28, 40], [31, 38], [22, 45], [26, 46], [30, 44], [33, 41], [17, 46], [42, 42], [43, 46], [45, 41]]; let firs = 0;
    FIR.forEach(([x, y], i) => { const k = x + ':' + y; if (cell[y][x] === 'B' || cell[y][x] === 'o' || K.busy.has(k) || K.keep.has(k) || K.solids.has(k)) return; K.busy.add(k); firs++; R2.F.push({ k: 'tree', x: mx(x), z: mz(y), kind: 'rf_fir_' + (1 + i % 4) + '_winter', h: r2(6 + (i * 7) % 5 * 1.3), r: 0.8 }); });
    /* THE SNOW FIELDS (2026-12-28): the whale under the lake, the frozen carousel: docs/areas/snow-dress.js */
    require('../../snow-dress.js').dress('site_prebuilt_northpole_plots', { prop: p => R2.props.push(p), props: R2.props, free: (x, z) => { const a = Math.floor((x - gx(0)) / C), b = Math.floor((z - gz(0)) / C), ch = cell[b] && cell[b][a]; return !!ch && !MASS[ch] && !'owB'.includes(ch) && !onLake(x, z, 1); } });
    K.done(); R2.sheer = [[gx(0), gz(0), gx(0) + 0.1, gz(0) + 0.1]];
    Object.assign(R2.count, { poleMoved: moved, firs });
};
