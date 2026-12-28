/* trail-room.js — THE HOUSE TRAIL'S ROOM DESIGN (2026-11-20, world polish thread 17; mondo's OK on docs/plans/world-polish/plans/estate-house-trail.js,
   "yep looks good", and on the walked way itself: "Yes this is a big priority"). Its own room, `site_prebuilt_skinwalker_ow_trail`, 7 x 3 plots at
   world -20,14: every plot is new, so bake-estate.js THE ROOM DESIGN lays the whole room from the plan, and this file is everything that stands on it.
   Squares are the PLAN's (x 0..83 west to east, y 0..35 north to south). A horror walk (the Woods' brief: Silent Hill, Blair Witch): dead woods as the
   wall, the switchbacks up the hill, the Dead Oak on the bare top, the Pond in the hollow its ledges drop into, the old camp, the estate's old Back Gate
   and its lodge, the thin path off the top through the low woods to the Graveyard's back gate. Pieces: catalogue keys only (FITS_ESTATE.md). */
'use strict';
module.exports = {
    plan: require('../../../plans/world-polish/plans/estate-house-trail.js'),
    wx0: -20, wy0: 14,
    dress(a) { const P = a.P;
        /* ── THE FENCE GAP (6,2; level 1): where the trail leaves the lake ── */
        P('trail_sign', 79, 33, { face: 270 }); P('psxg_dead_bush_1', 81, 34, { dx: 0.8 }); P('psxg_dead_bush_2', 76, 34, { dx: -0.6 }); P('stump', 76, 29); P('crow', 77, 29, { dx: 0.4 });
        P('lantern_post', 75, 27, { pocket: true }); P('rf_rock_1', 82, 28, { dx: 1.0, face: 40 });
        /* ── THE SWITCHBACKS: a lamp at each turn (the last light before the top), a scarecrow nobody put there ── */
        P('lantern_post', 69, 25, { pocket: true }); P('lantern_post', 62, 33, { pocket: true }); P('lantern_post', 55, 26, { pocket: true });
        P('hw_scarecrow', 60, 30, { pocket: true, face: 300 }); P('fallen_log', 50, 34, { pocket: true, face: 15 });
        /* ── THE DEAD OAK (4,1; level 5): the hill's open top, a fight fits; the oak is the landmark seen from the lake ── */
        a.tree(49, 13, 'rf_oak_4_winter', 15);
        P('crow', 50, 14, { dx: -0.6, y: 0.1 }); P('crow', 51, 15); P('hw_scarecrow', 53, 16, { face: 200 }); P('cairn', 56, 15, { dx: 0.5 }); P('missing_board', 54, 19, { face: 0 });
        P('rf_rock_3', 50, 19, { face: 120 }); P('hw_web', 50, 13, { dx: 0.9 }); P('psxg_dead_bush_2', 55, 13);
        /* ── THE POND (5,1; level 0): the hollow the oak's ledges drop into ── */
        a.feat({ k: 'pool', x: a.gx(64), z: a.gz(17), r: 6.6, rz: 6.2, y: -0.3, depth: 0.7, key: 'water', bank: 1.4 });   // the plan's pond (62..65 by 15..18): it had stayed dry, a boat on a lawn (THE PLACEMENT POLISH, 12-25)
        P('reeds', 61, 15, { dx: 1.2, dz: 1 }); P('reeds', 66, 15, { dx: -1.2 }); P('reeds', 61, 18, { dx: 1.2, dz: -0.4 }); P('reeds', 66, 18, { dx: -1.2 }); P('meshy_rowboat', 63, 19, { face: 80, dz: -1.2 });
        P('psxg_dead_tree_1', 60, 20); P('psxg_dead_tree_2', 67, 13); P('meshy_frog', 62, 18, { dx: -0.6 }); P('meshy_frog', 66, 16, { dx: -0.8 }); P('stump', 67, 20);
        /* ── THE OLD CAMP (the hollow south of the switchbacks; level 2): somebody's, left in a hurry ── */
        P('camping_tent', 39, 27, { face: 200 }); P('meshy_campfire_ring', 41, 29); P('backpack', 42, 27); P('sleeping_bag', 39, 30, { face: 90 }); P('film_camera', 43, 30, { face: 250 });
        P('railway_lantern', 40, 31, { noLight: true }); P('field_radio', 42, 31); P('psxg_dead_bush_1', 38, 26, { dx: -0.6 });
        /* ── THE FAR SIDE and THE DESCENT: dead trees standing in the way's pockets, a fallen trunk ── */
        P('hw_tree_3', 44, 9, { pocket: true }); P('hw_tree_4', 33, 7, { pocket: true }); P('meshy_fallen_log', 27, 10, { pocket: true, face: 70 });
        P('lantern_post', 37, 3, { pocket: true }); P('lantern_post', 24, 9, { pocket: true });
        /* ── THE BACK GATE (1,0; level 2): the estate's old back yard and its lodge ── */
        P('psxg_wall_pillar', 13, 4, { dx: -0.9 }); P('psxg_wall_pillar', 13, 7, { dx: -0.9 }); P('hw_gate_leaf', 13, 5, { dx: 0.75, dz: -1.6, face: 0 });   // (2026-11-22: the leaf stands OPEN along the track's north side; shut across it the gate could not be walked)
        P('cairn', 16, 7); P('stump', 19, 7); P('crow', 14, 2); P('rf_rock_1', 17, 2, { face: 200 });
        { /* THE GATEHOUSE (new): the estate's old back lodge, 10.5 m square, a walk-in: rubble-stone walls, a shingle gable, the door to the yard (south),
             one room below, a loft over the back half (drawn; a ladder to it); a stove, a cot, crates, a lamp */
          const x0 = a.gx(21), z0 = a.gz(1), w = 10.5, d = 10.5, cx = x0 + w / 2, cz = z0 + d / 2, y0 = a.h(22, 2), ST = 'urban:BrickMasonry1a', STT = 0x8f8a7e, WDK = 'urban:WoodGeneric1a';
          a.feat({ k: 'texbuilding', id: 'est:gatehouse', x: cx, z: cz, w, d, rot: 0, storeys: 1, h: 3.6, seed: 7, skin: false, hollow: true, leaf: 'leaf_shabby_wood', leafDouble: false, keyIn: WDK, floorIn: 'urban:WoodFlooring1d' });
          const s = a.sheet(), door = a.texbDoor(w, null);
          s.shell(w, 3.6, d, ST, STT, door, [1.75, 1.75]); s.frame(door, d, WDK, 0x3a2c22);
          s.box(0, -0.2, 0, w + 0.4, 0.3, d + 0.4, 'rocks_5', 0x8a8478, { uv: [3.5, 3.5] });                                     // the footing
          s.roof('gable', 0, 3.6, 0, w + 0.8, 2.6, d + 0.8, 'urban:WoodGeneric2a', 0x3a3438, { keyEnd: ST, tintEnd: STT });
          s.box(w / 2 - 1.4, 3.6, -d / 2 + 1.6, 0.9, 2.8, 0.9, ST, 0x6d6458, { uv: [1.75, 1.75] });                               // the chimney
          for (const lx of [-3.2, 3.2]) { s.box(lx, 1.3, d / 2 + 0.06, 1.0, 1.1, 0.08, 'urban:GlassWindowTall1a', 0x2a3040, { glow: 0.15 }); s.box(lx, 1.2, d / 2 + 0.12, 1.4, 0.12, 0.16, WDK, 0x2a2622); }
          s.box(0, 2.7, -d / 4 - 0.4, w - 0.4, 0.16, d / 2 - 0.6, WDK, 0x5a4636);                                                   // THE LOFT (drawn): boards over the back half
          s.box(0, 3.15, -0.6, w - 0.4, 0.08, 0.08, WDK, 0x4a3828); s.box(-3, 2.9, -0.6, 0.08, 0.5, 0.08, WDK, 0x4a3828); s.box(3, 2.9, -0.6, 0.08, 0.5, 0.08, WDK, 0x4a3828);   // its rail
          s.sign('BACK LODGE', 0, 2.5, d / 2 + 0.1, 2.6, 0.42, '#d8d0b8', '#2e2a26', 'fell');
          a.feat({ k: 'arch', id: 'est:gatehouse:look', x: cx, z: cz, y: y0, rot: 0, parts: s.P }); }
        P('wooden_ladder', 22, 2, { dz: 0.4, face: 0 }); P('wood_stove', 23, 1, { noLight: true, dx: 0.6, dz: -0.6 }); P('psx_wooden_crate_4', 21, 1, { dx: -0.6, dz: -0.6 });
        P('railway_lantern', 21, 3, { noLight: true, dx: -0.8 }); P('wooden_bucket', 23, 3, { dx: 0.7 });
        /* ── THE LOW WOODS and THE BOTTOM: the thin path to the Graveyard's back gate ── */
        P('hw_tree_3', 22, 20, { pocket: true }); P('hw_web', 13, 15, { pocket: true }); P('hw_scarecrow', 16, 13, { pocket: true, face: 90 }); P('lantern_post', 9, 18, { pocket: true });
        P('psxg_wall_pillar', 1, 16, { pocket: true }); P('psxg_wall_pillar', 1, 18, { pocket: true });
        /* ── THE SCENES (2026-12-28, weakest visuals sweep 2, batch C; pieces of docs/areas/routes/wood-kit.js's roads). One big thing an open place, red and white flowers in drifts, lamps in the oak. ── */
        { let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
          /* a drift: n flowers of one colour in a long soft clump round (sx, sy), kept inside a level open place [x0, y0, x1, y1] */
          const RED = ['rf_flower_10', 'rf_flower_10', 'rf_flower_10', 'hp_orange_flower'], WHITE = ['hp_daisy', 'hp_daisy', 'rf_flower_6'], VIOLET = ['hp_purple_flower', 'hp_violet', 'rf_flower_8'], H = { rf_flower_10: 0.45, hp_orange_flower: 0.5, hp_daisy: 0.4, rf_flower_6: 0.11, hp_purple_flower: 0.6, hp_violet: 0.45, rf_flower_8: 0.11 };
          const drift = (sx, sy, len, wid, ang, n, keys, box) => { const ca = Math.cos(ang * Math.PI / 180), sa = Math.sin(ang * Math.PI / 180);
              for (let i = 0; i < n; i++) { const u = (rnd() + rnd() - 1) * len / 2, v = (rnd() + rnd() - 1) * wid / 2, x = sx + 0.5 + u * ca - v * sa, y = sy + 0.5 + u * sa + v * ca, X = Math.floor(x), Y = Math.floor(y), k = keys[Math.floor(rnd() * keys.length)], big = 0.95 + rnd() * 0.6;
                  if (X < box[0] || Y < box[1] || X > box[2] || Y > box[3] || (box[4] && X >= box[4][0] && Y >= box[4][1] && X <= box[4][2] && Y <= box[4][3])) continue;
                  P(k, X, Y, { dx: Math.round((x - X - 0.5) * 350) / 100, dz: Math.round((y - Y - 0.5) * 350) / 100, face: Math.floor(rnd() * 360), h: Math.round(H[k] * big * 100) / 100 }); } };
          const hang = (x, y, o) => P('mh_kerosene_lantern_lit', x, y, Object.assign({ h: 0.6, noBlock: true, floor: false }, o));
          /* the old camp: what they were filming */
          P('wood_tv_shrine', 38, 29, { face: 90, dx: -0.4 }); P('meshy_tube_tv', 38, 31, { face: 60, dz: -0.6, h: 0.8 }); P('home_tv_01', 38, 27, { face: 120, dx: -0.6, dz: 0.4, h: 0.8 }); P('home_tv_05', 39, 31, { face: 40, dx: -0.6, dz: 0.8, h: 0.6 });
          drift(40, 27, 5, 2.4, 100, 40, WHITE, [38, 26, 43, 31]);
          /* the Dead Oak: lanterns in its boughs, poppies running from its foot, somebody's front room at the top's edge, turned to look at it */
          [[50, 14, 1.2, 0.3, 4.3], [51, 13, 0.6, -0.4, 5.1], [49, 15, 0.4, 0.9, 4.7], [50, 16, -0.6, 0.4, 5.6], [52, 14, 0.2, 0.5, 5.9]].forEach(q => hang(q[0], q[1], { dx: q[2], dz: q[3], liftY: q[4] }));
          drift(51, 16, 9, 2.6, 42, 90, RED, [49, 14, 56, 20]); drift(54, 14, 5, 1.6, 10, 34, RED, [49, 13, 56, 20, [49, 13, 49, 13]]);
          P('wingback_chair', 55, 20, { face: 318, dx: -0.4 }); P('home_floor_lamp_02', 56, 20, { dx: -1.0, dz: -0.3, h: 1.8 }); P('light_glow', 56, 20, { dx: -1.0, dz: -0.3, light: { color: 0xffb050, intensity: 1.3, dist: 10, y: 1.6 }, glow: { y: 1.6, size: 1.4, color: 0xffb050 } });
          P('meshy_tube_tv', 54, 19, { face: 140, dx: 1.0, dz: -0.9, h: 0.75 }); P('home_gramophone', 56, 19, { face: 290, dx: 0.6 }); P('lone_door', 56, 17, { face: 280, dx: 0.6 });
          /* the pond: the giant asleep at its head */
          P('wood_moss_giant', 63, 13, { face: 180, dx: 1.75, dz: 0.2 }); P('giant_fern', 61, 13, { dx: 0.8, h: 1.4 }); P('giant_fern', 66, 14, { dx: 0.4, h: 1.2, face: 90 });
          drift(61, 19, 5, 1.6, 20, 36, WHITE, [60, 13, 67, 20, [62, 15, 65, 18]]); drift(66, 15, 6, 1.6, 80, 36, VIOLET, [60, 13, 67, 20, [62, 15, 65, 18]]);
          /* the Back Gate's yard: the candle grotto, two that kneel by it */
          P('wood_candle_grotto', 14, 1, { face: 180, dx: 1.2, dz: 0.5 }); P('hooded_statue', 13, 2, { face: 130, dx: 0.4, dz: 0.6 }); P('hooded_statue', 16, 2, { face: 220, dx: -0.2, dz: 0.6 });
          for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) P('candle', 14, i < 2 ? 2 : 3, { dx: Math.round((1.2 + sx * (1.0 + (i % 2) * 0.2)) * 100) / 100, dz: i % 2 ? 1.2 : -0.4 });
          drift(17, 5, 7, 2.2, 75, 60, RED, [13, 3, 20, 8]); drift(14, 6, 5, 1.4, 90, 26, WHITE, [14, 3, 20, 8]);
          /* the fence gap: the first stones, seen from the lake */
          P('wood_spiral_stone', 76, 33, { face: 45, h: 4.6 }); P('wood_spiral_stone', 77, 35, { face: 20, h: 3.4 });
          drift(77, 33, 6, 2.2, 45, 50, RED, [75, 28, 82, 35]); drift(80, 34, 4, 1.6, 0, 26, WHITE, [75, 28, 82, 35]); }
    },
};
