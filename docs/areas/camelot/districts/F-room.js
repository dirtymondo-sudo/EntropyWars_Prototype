/* CAME A LOT · THE FAIRY FOREST, THE ROOM DESIGN (2026-11-20, the world polish plan, thread 3: docs/plans/world-polish/WORLD_POLISH_PLAN.md).
   Repo tooling only: bake-camelot.js calls `room(kit)` on `site_prebuilt_camelot_ow_fairy` as it stands on the One World, before it joins anything.
   The pattern is the Snowy Pines' (`N-room.js`; notes: docs/notes/areas-complexes.md "THE SNOWY PINES, THREE PLOTS WIDE" + "THE FAIRY FOREST, 13 PLOTS").
   F.js (the home frame) still stands everything on the six old plots; its two knolls were raised there (they lie inside their own plots).

   THE ROOM (4 x 4 plots, 13 of them; O = an old plot, a name = a new one, . = no plot: the Old Road, R4, lies north). Squares x 0..47, y 0..47:
        x 0..11            12..23            24..35                36..47
     y  0  O Knoll, north   .                 .                     .
       12  O the Pond       O the Fairy Ring  O the Woods Trail     O the Spring
       24  The Moth Glade   O Knoll, south    The Glow-Worm Hollow  The Mossy Stair
       36  The Wishing Pool The Root Stair    The Hollow Oak        The Lantern Glade
   THE FLOWER MEADOW (11-25) lies across the Moth Glade, the Wishing Pool and the Root Stair's west edge: squares x 6..15, y 32..42.
   In: the east gate's seam on the Pond's west side. Out: the trail east from the Spring to the Woods' Clearing.
   At home the six plots were a column and each kept its own stretch of the trail (two squares at its x 4..5); on the One World four of them
   stand side by side, so those stretches are four dead-end lanes.

   THE WAYS:
     THE FAIRY WALK (4 squares, soft): the four lanes widened to 4 and joined by a walk south of them that dips through THE GLOW-WORM HOLLOW
       (a bowl 2.6 m deep, a clearing a battle board fits on). In at the Pond, down, east through the hollow, up to the Spring and out: a U, never a line.
     THE SOUTH LOOP: from the walk's west end south to THE WISHING POOL, east under THE ROOT STAIR's knoll (5 m: a stair of roots up its north
       face to a ring of toadstools and a chest, the place that is hard to reach), past THE HOLLOW OAK to THE LANTERN GLADE (the second board
       clearing) and north again to the walk. The hollow has its own way south to the oak.
     THE KNOLLS (F.js): the north knoll 4.5 m with its great oak, the crystal knoll 4.2 m; root steps on the way up each. */
'use strict';
function room(k) {
    const { r2, gx, gz, gcx, gcz } = k;
    const GRASS = 'grass_dark_fantasy';
    const way = (pts, w, ch, sheet) => { for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let s = 0; s <= n; s++) { const x = Math.round(x0 + (x1 - x0) * s / n), y = Math.round(y0 + (y1 - y0) * s / n); k.carve(x, y, x + w, y + w, ch || 'p', sheet); } } };
    const trail = (pts, w) => { way(pts, w, 'p', GRASS); if (w >= 3) way(pts.map(q => [q[0] + 1, q[1] + 1]), w - 2, 'p'); };
    const glade = (x0, y0, x1, y1) => k.carve(x0, y0, x1 + 1, y1 + 1, 'g');
    const mx = v => gx(v), mz = v => gz(v);
    const A = (key, fx, fy, o) => k.at(key, r2(mx(fx)), r2(mz(fy)), o);
    const P = (key, sx, sy, o) => k.at(key, gcx(sx), gcz(sy), o);
    /* root steps: logs of root across a climb, from (x0, y0) to (x1, y1) in squares, each on the ground under it (the row HUGS the ground, data.js THE HUGGING
       ROWS) and square across the climb. (12-25: they hung up to a metre over the slope, and the north knoll's lay along the climb, not across it) */
    const ROOTS = [];
    const roots = (x0, y0, x1, y1, wide) => { const ry = r2(Math.atan2(x1 - x0, -(y1 - y0)) * 180 / Math.PI), n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) * 3.5 / 0.9)); for (let i = 0; i <= n; i++) { const t = i / n;
        ROOTS.push({ s: 'box', p: [r2(mx(x0 + (x1 - x0) * t)), -0.07, r2(mz(y0 + (y1 - y0) * t))], size: [wide, 0.24, 0.3], ry: ry + (i % 2 ? 7 : -6), key: 'wood', tint: 0x4a3a2c, gain: 1.5 }); } };   // (a `cyl` part stands upright: a lying root is a box)

    /* the old strips that led nowhere (the east road's own line, cut into two by the move): back to the wood */
    k.close(12, 23, 16, 24); k.close(18, 23, 24, 24); k.close(24, 12, 28, 13); k.close(30, 12, 36, 13);

    /* ── THE FAIRY WALK: the four lanes to 4 squares, the walk south of them ── */
    [2, 14, 26, 38].forEach(x => trail([[x, 12], [x, 24]], 4));
    trail([[2, 24], [2, 28], [14, 28], [26, 29], [38, 28], [38, 24]], 4);
    glade(26, 27, 33, 34);                           // THE GLOW-WORM HOLLOW: 8 x 8, a battle board fits
    k.feat({ k: 'dip', id: 'cam:f:hollow', x: mx(30), z: mz(31), r: 14, h: 2.6 });

    /* ── THE SOUTH LOOP ── */
    trail([[3, 32], [3, 37]], 4); glade(2, 38, 9, 44);                 // THE WISHING POOL's ground
    trail([[10, 43], [24, 43]], 3);                                    // east under the root knoll
    glade(27, 39, 33, 45); trail([[29, 35], [29, 38]], 3);             // THE HOLLOW OAK's ground, the hollow's way south to it
    trail([[34, 42], [37, 42]], 3);
    glade(38, 37, 45, 44);                                             // THE LANTERN GLADE: 8 x 8, a battle board fits
    trail([[40, 32], [40, 36]], 4);
    /* THE ROOT STAIR: a knoll 5 m, the stair up its north face from the walk, a ring of toadstools on its crown */
    k.feat({ k: 'hill', id: 'cam:f:rootknoll', x: mx(18.5), z: mz(39.5), r: 11.5, h: 5 });
    trail([[17, 32], [17, 36]], 3); glade(17, 37, 19, 41);
    roots(18.5, 36.3, 18.5, 38.7, 3.4);

    /* ── the knolls' root steps (F.js raised them: the north knoll 4.5 m at square 7,10; the crystal knoll 4.2 m at 19,24) ── */
    roots(5.75, 12.75, 6.7, 11.15, 2.6); roots(18.3, 26.95, 18.7, 25.5, 2.6);
    k.feat({ k: 'arch', id: 'cam:f:roots', x: 0, z: 0, rot: 0, y: 0, hug: true, parts: ROOTS });

    /* ── THE DRESSING ── */
    /* the hollow: glow caps and toadstools round its floor, moths, fireflies */
    [[26.6, 27.6], [33.4, 27.5], [26.5, 34.4], [33.5, 34.5], [30, 27.4], [26.4, 31]].forEach((q, i) => A(i % 2 ? 'woods_glowcap' : 'fae_toadstool', q[0], q[1], { face: i * 50, noLight: true }));
    A('luna_moth', 29, 30, { floor: true, y: 1.4 }); A('hawk_moth', 31.5, 32.4, { floor: true, y: 1.1 }); A('firefly', 28, 33, { y: 1.2 }); A('firefly', 32, 29, { y: 1.5 }); A('fern', 33.5, 31.4); A('stump', 27.5, 33.5); A('mushroom2', 31.6, 34.4);
    /* the root stair's crown: the ring, the chest */
    for (let i = 0; i < 7; i++) { const a = (i * 51 + 20) * Math.PI / 180; if (i === 5) continue; A('fae_toadstool', 18.5 + Math.cos(a) * 1.25, 39.6 + Math.sin(a) * 1.25, { face: i * 40, noLight: true }); }
    A('sea_chest', 18.5, 40, { face: 0 }); A('woods_glowcap', 17.3, 41.6, { noLight: true }); A('butterfly', 19.4, 38.5, { floor: true, y: 1.2 });
    /* the wishing pool: drawn water in a ring of stones, a well beside it, flowers */
    { const P2 = [{ s: 'dome', p: [0, 0.03, 0], r: 5.2, h: 0.05, rz: 4.2, seg: 20, rings: 2, key: 'water', tint: 0x9ad0e0, glow: 0.3 }];
      for (let i = 0; i < 13; i++) { const a = (i * 28 + 8) * Math.PI / 180; P2.push({ s: 'dome', p: [r2(Math.cos(a) * 5.5), -0.15, r2(Math.sin(a) * 4.5)], r: r2(0.55 + (i % 3) * 0.14), h: r2(0.45 + (i % 2) * 0.15), rz: 0.5, seg: 7, rings: 3, ry: i * 40, key: 'rocks_5', tint: 0x9a9a92 }); }
      k.feat({ k: 'arch', id: 'cam:f:pool', x: mx(5.6), z: mz(41.4), rot: 0, y: 0, parts: P2 }); }
    P('ancient_well', 8, 38); A('fae_flower_small_blue', 3, 39); A('fae_flower_small_pink', 8.6, 43.6); A('fae_flower_small_violet', 2.6, 43.8); A('reeds', 3.4, 42.6); A('butterfly', 6, 40, { floor: true, y: 1.0 }); A('rabbit', 9, 40.6, { face: 250 });
    /* the hollow oak: one great tree, lanterns in its roots, caps */
    k.feat({ k: 'tree', x: r2(mx(30.5)), z: r2(mz(42.5)), kind: 'tree_52', h: 15, r: 1.3 });
    A('meshy_hanging_lantern', 29.4, 41.6, { y: 2.6 }); A('meshy_hanging_lantern', 31.8, 43.2, { y: 3.0 }); A('woods_glowcap', 29, 43.6, { noLight: true }); A('woods_glowcap', 32, 41.4, { noLight: true }); A('fern', 28, 40.4); A('fern', 33, 44.4); A('mushroom2', 28.4, 44.6);
    /* the lantern glade: stone lanterns at its corners, flowers, a stump */
    P('stone_lantern', 38, 37); P('stone_lantern', 45, 37); P('stone_lantern', 38, 44); P('stone_lantern', 45, 44); A('fae_flower_small_pink', 41, 38.4); A('fae_flower_small_blue', 43.6, 43.4); A('stump', 44.5, 40.5); A('fern', 39.4, 42.6); A('firefly', 42, 40.6, { y: 1.3 }); A('firefly', 40.4, 39, { y: 1.6 });
    /* the moth glade and the mossy stair: moths over the walk's west turn, stepping stones and caps on its east turn */
    A('luna_moth', 4, 26.6, { floor: true, y: 1.5 }); A('hawk_moth', 8.4, 29.4, { floor: true, y: 1.2 }); A('moth_frames', 6.4, 31.6, { floor: true, y: 1.3 }); A('fern', 6.6, 27.4); A('fae_toadstool', 9.6, 27.5, { noLight: true });
    A('psxg_stepping_stone_1', 41.9, 31.7, { face: 20 }); A('psxg_stepping_stone_2', 42.15, 32.2, { face: 110 }); A('psxg_stepping_stone_1', 41.85, 32.7, { face: 200 });   /* (12-25: a line of three down to the Lantern Glade; they lay one by one about the walk) */ A('woods_glowcap', 42.6, 29.4, { noLight: true }); A('fern', 37.6, 31.6); A('fae_toadstool', 42.4, 25.6, { noLight: true });

    /* ── THE FLOWER MEADOW (2026-11-25, mondo: "how is there not like a flowery garden or field or something in the fairy forest?"; flora.md G10) ──
       A clearing of 72 squares cut from the mass between the walk's west turn, the Wishing Pool and the south loop: open from all three, a soft
       path through it, the field's mass grown by the flora field (`floraField`, the fairy climate's `field` drifts, fading 4 m into the wood),
       only the big accents placed here: five giant heal flowers, two drifts of the small ones, two rock clusters, butterflies. */
    { const ROWS = { 32: [8, 13], 33: [7, 14], 34: [7, 15], 35: [6, 15], 36: [6, 15], 37: [7, 15], 38: [7, 14], 39: [8, 15], 40: [8, 14], 41: [9, 13], 42: [10, 12] };
      const ys = Object.keys(ROWS).map(Number).sort((a, b) => a - b);
      ys.forEach(y => glade(ROWS[y][0], y, ROWS[y][1], y));
      k.noTrees(mx(6), mz(32), mx(16), mz(43));
      /* the outline in metres: down the west side, back up the east, a little wobble so it never reads as squares */
      const W = ys.map((y, i) => [r2(mx(ROWS[y][0]) + (i % 3 - 1) * 0.6), r2(mz(y + 0.5))]), E = ys.slice().reverse().map((y, i) => [r2(mx(ROWS[y][1] + 1) + ((i + 1) % 3 - 1) * 0.6), r2(mz(y + 0.5))]);
      k.floraField({ pts: [[r2(mx(10.5)), r2(mz(31.6))]].concat(W, [[r2(mx(11.5)), r2(mz(43.2))]], E), cls: 'field', fade: 4 });
      /* the path: from the walk down through the meadow to the south loop, a spur west to the pool */
      way([[10, 32], [11, 35], [10, 39], [11, 42]], 2, 'p', GRASS); way([[9, 39], [7, 39]], 1, 'p', GRASS);
      /* the giant flowers (accents, on whole squares off the path) */
      P('fae_bloom_pink', 13, 34, { face: 30 }); P('fae_flower_violet', 7, 35, { face: 140 }); P('fae_flower_blue', 14, 38, { face: 250 }); P('fae_bloom_violet', 8, 37, { face: 80 }); P('fae_flower_gold', 12, 40, { face: 200 });
      /* two drifts of the small ones, one colour each */
      [[6.8, 33.6], [7.4, 34.2], [6.6, 34.8], [8.0, 33.9]].forEach((q, i) => A('fae_flower_small_blue', q[0], q[1], { face: i * 90 }));
      [[13.4, 36.2], [14.1, 36.8], [13.2, 37.0], [14.6, 35.9], [12.9, 36.5]].forEach((q, i) => A('fae_flower_small_pink', q[0], q[1], { face: i * 70 }));
      /* rocks in clusters, half sunk, mixed sizes (G6) */
      A('lake_rock', 9.3, 34.0, { face: 40 }); A('ocean_rock_6', 9.9, 34.6, { face: 160, noBlock: true, h: 0.55 }); A('ocean_rock_7', 8.8, 34.7, { face: 300, noBlock: true, h: 0.35 });
      A('lake_rock', 12.6, 41.5, { face: 210 }); A('ocean_rock_9', 13.3, 41.1, { face: 20, noBlock: true, h: 0.7 }); A('ocean_rock_7', 12.1, 42.1, { face: 110, noBlock: true, h: 0.3 }); A('ocean_rock_6', 13.6, 41.9, { face: 250, noBlock: true, h: 0.4 });
      /* life */
      A('butterfly', 9, 36, { floor: true, y: 1.1 }); A('blue_morpho', 13, 38.5, { floor: true, y: 1.4 }); A('monarch', 8.4, 40.2, { floor: true, y: 1.2 }); A('butterfly', 12, 33.4, { floor: true, y: 1.3 }); }

    /* ── THE SCENIC PASS (2026-11-25, zone group 2, flora.md 00b S9: "every 20-40 m of path, a small composed scene that tells something") ──
       A vignette = an anchor (a log, a stump, a rock, a dead tree) + its supporting layer on a loose triangle, mixed sizes, on a way's verge where the
       walker sees it, never on the trodden middle. The flora field and the zone's compose row (data.js ZONE_FLORA.zones.<zone>.compose) do the rest. */
    const VG = (list) => list.forEach(([key, dx, dy, o], i) => A(key, VX + dx, VY + dy, Object.assign({ face: (i * 67 + 20) % 360, hand: true }, o || {})));
    let VX = 0, VY = 0; const at0 = (x, y) => { VX = x; VY = y; };
    /* THE FAIRY WALK and THE SOUTH LOOP: a scene every 25-35 m on the verges; glowcaps and toadstools grow from stumps and logs, the small flowers in one-colour drifts */
    at0(6.4, 19); VG([['fallen_log', 0, 0, { face: 5 }], ['woods_glowcap', 0.3, 0.3, { noLight: true }], ['woods_glowcap', 0.45, -0.1, { noLight: true }], ['moss_clump', -0.2, -0.35], ['fae_flower_small_violet', -0.45, 0.4], ['fae_flower_small_violet', -0.2, 0.65]]);   // a glowing log by the first lane
    at0(18.4, 17); VG([['stump', 0, 0], ['fae_toadstool', 0.35, 0.2, { noLight: true, h: 0.8 }], ['fae_toadstool', 0.1, 0.45, { noLight: true, h: 0.55 }], ['woods_glowcap', -0.3, 0.3, { noLight: true }], ['moss_clump', 0.4, -0.3], ['rf_grass_6', -0.4, -0.3]]);   // toadstools from a stump
    at0(20, 27.3); VG([['lake_rock', 0, 0, { face: 30 }], ['ocean_rock_7', 0.4, 0.15, { noBlock: true, h: 0.35 }], ['fae_flower_small_blue', -0.4, -0.1], ['fae_flower_small_blue', -0.25, 0.3], ['fae_flower_small_blue', -0.6, 0.25], ['rf_grass_5', 0.55, -0.25]]);   // a rock in a blue drift
    at0(35, 27.2); VG([['woods_healflower', 0, 0], ['woods_healflower', 0.4, -0.3], ['leafy_bush', -0.45, -0.35], ['fae_flower_small_pink', 0.3, 0.35], ['fae_flower_small_pink', -0.15, 0.4], ['moss_clump', 0.6, 0.1]]);   // heal flowers over the glow-worm hollow
    at0(42.4, 18); VG([['meshy_fallen_log', 0, 0, { face: 0 }], ['woods_glowcap', 0.35, 0.4, { noLight: true }], ['woods_glowcap', 0.2, -0.45, { noLight: true }], ['moss_clump', -0.3, 0.1], ['fae_flower_small_pink', 0.55, 0.05]]);   // a log under the last lane, caps along it
    at0(22.5, 42.3); VG([['meshy_stump', 0, 0], ['fae_toadstool', 0.3, -0.25, { noLight: true, h: 0.7 }], ['woods_glowcap', -0.3, -0.2, { noLight: true }], ['moss_clump', 0.1, 0.35], ['fae_flower_small_violet', -0.55, 0.2], ['fae_flower_small_violet', 0.55, 0.25]]);   // a stump below the Root Stair
    at0(35.6, 41.3); VG([['psxg_rock_1', 0, 0], ['psxg_rock_3', 0.4, 0.2], ['fae_flower_small_violet', -0.35, -0.15], ['fae_flower_small_violet', -0.2, 0.3], ['woods_glowcap', 0.35, -0.3, { noLight: true }], ['rf_grass_6', -0.55, 0.3]]);   // rocks on the way to the lanterns

    /* the air: fireflies in the hollow and the lantern glade, violet motes over the south loop, sea-green motes at the pool */
    k.air({ x0: mx(25), z0: mz(26), x1: mx(35), z1: mz(36), kind: 'fireflies', n: 46 });
    k.air({ x0: mx(37), z0: mz(36), x1: mx(46), z1: mz(45), kind: 'fireflies', n: 30 });
    k.air({ x0: mx(0), z0: mz(24), x1: mx(48), z1: mz(48), kind: 'motes', color: 0xc8a0ff, n: 120 });
    k.air({ x0: mx(1), z0: mz(37), x1: mx(10), z1: mz(45), kind: 'motes', color: 0x9ae8d0, n: 30 });
    if (process.env.FROOM_DUMP) { let open = 0, all = 0;
        for (let y = 0; y < k.rows * 12; y++) { let s = ''; for (let x = 0; x < k.cols * 12; x++) { const c = k.ch(x, y), on = !!k.plot(x, y); if (on) { all++; if (k.open(x, y)) open++; } s += !on ? '.' : k.stood(x, y) && c !== 't' ? 'o' : c === 't' ? ' ' : c; if (x % 12 === 11) s += '|'; } console.log(String(y).padStart(2) + ' ' + s); if (y % 12 === 11) console.log('   ' + '-'.repeat(52)); }
        console.log('open ' + open + ' of ' + all + ' squares = ' + Math.round(100 * open / all) + ' %'); }
}
module.exports = { room };
