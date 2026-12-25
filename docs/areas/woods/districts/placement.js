/* THE WOODS, THE PLACEMENT PASS (2026-12-25, mondo: "even it could use some polish with the specific placement of stuff").
   The last step of a room in bake-woods.js: every piece already stands at its One World place, so the numbers below are the ROOM's own metres
   (what F3 prints), and the districts' dice are untouched. A piece is MOVED, never added, never removed.
     moves    [key, x, z, X, Z, face?, more?]   the piece of that key nearest x, z (within 1.6 m) goes to X, Z. face null = as it was.
              more: { lift: n } hangs it n metres over the ground under it; { drop: 1 } takes a lift off (it lies on the ground); anything else is set.
     HANG     a web, a doll, a moth, a bird, an icicle written with a low `y`: over 1 m the renderer reads `y` from the ROOM's floor, so on a raised
              plot it lay on the ground. It becomes `liftY` (metres over the ground under the piece), the height it was written for.
     posts    the Ritual Ground's lantern posts were set for one-square paths; the trails are three wide now and the posts stood in them. A post on a
              trail square goes 0.4 m past the trail's nearest edge, its lamp turned over the trail, its drawn flame put inside the lamp.
     edge     the loose standing stones, stumps and fallen logs the scatter threw into the trails: the same pieces, laid in groups along the wood's edge.
     keep     no scattered piece on a trail square (terrain.keepClear, as the Clearing has had since 11-20).
   Directions: face f looks to (sin f, -cos f). A lantern_post's lamp and a canvas_tent's mouth point to (cos f, sin f) (measured on the files). */
'use strict';
const r2 = v => Math.round(v * 100) / 100, C = 3.5;
const HANG = /voodoo_doll|cobweb|hw_web|chrysalis|moth$|butterfly|monarch|morpho|swallowtail|bumblebee|^bee|^crow$|^eagle$|icicles/;

const ROOMS = {
  ow_redwood: { turned: [[-15.75, -15.75], [-8.75, -12.25], [22.75, 57.75]], keep: true, edge: ['cave_stone', 'fallen_log', 'stump'], moves: [
    /* THE SNOWLINE: the yeti's larder in one heap at the foot of the west wall */
    ['skull_pile', -19.25, -141.75, -36.75, -141.75], ['skull_pile', -29.75, -134.75, -36.75, -138.25], ['hw_body_2', -17.55, -137.85, -34.5, -143.3, 80], ['hw_body', -19.93, -137.45, -34.7, -139.5, 65],
    ['skull', -22.19, -152.81, -36.1, -144.1], ['skull', -16.45, -138.73, -37.3, -139.9], ['skull', -26.67, -138.22, -33.0, -142.5], ['hw_part_3', -30.41, -138.25, -35.3, -137.1], ['hw_part_4', -14.55, -142.85, -35.2, -141.4],
    ['hw_part_6', -15.25, -145.78, -35.9, -140.1], ['hw_part_9', -31.35, -143.85, -33.8, -141.2], ['psx_meat_1', -26.44, -134.24, -35.6, -142.8], ['psx_butcher_knife_mp_1', -18.15, -138.65, -34.4, -141.9],
    /* the climbers' gear, dropped together in the lee of the east rock */
    ['backpack', -19.25, -134.75, -8.5, -137.6, 180], ['snow_sled', -30.35, -138.05, -5.9, -138.6, 75], ['snowshoes', -16.55, -136.85, -9.7, -137.7, 160], ['ice_axe', -18.65, -138.05, -7.5, -139.2], ['psx_walkie_talkie_1', -16.85, -137.15, -8.4, -138.8],
    ['psx_jerrycan_1', -32.35, -136.85, -7.3, -137.5, 20], ['railway_lantern', -15.35, -152.45, -9.5, -139.2],
    /* the way north stays open */
    ['xmas_snowman', -15.75, -134.75, -12.25, -134.75, 200], ['psxg_dead_bush_2', -12.8, -134.63, -14.3, -139.0], ['snow_heap', -22.75, -138.25, -26.25, -148.75], ['cave_stone', -22.75, -134.75, -33.25, -131.25],
    /* THE SHELF: a burial ground, two rows, each mound under its stone */
    ['hw_stone_4', -12.25, -110.25, -36.75, -110.25, 180], ['hw_stone_3', -33.25, -99.75, -33.25, -110.25, 180], ['psxg_tombstone_3', -29.75, -110.25, -29.75, -110.25, 180], ['psxg_tombstone_1', -26.25, -103.25, -26.25, -110.25, 180],
    ['hw_stone_2', -22.75, -113.75, -22.75, -110.25, 180], ['hw_stone', -15.75, -106.75, -19.25, -110.25, 180],
    ['psxg_dirt_grave', -31.15, -107.15, -29.75, -108.95, 0], ['psxg_dirt_grave', -27.95, -102.35, -26.25, -108.95, 0], ['psxg_dirt_grave', -17.15, -106.15, -26.25, -103.35, 0],
    ['cross', -33.47, -103.58, -33.25, -104.6, 178], ['cross', -26.32, -117.76, -29.75, -104.6, 183], ['cross', -19.89, -100.03, -26.25, -104.6, 180], ['cross', -18.75, -113.72, -22.75, -104.6, 176], ['cross', -11.75, -106.38, -19.25, -104.6, 182],
    ['lit_candle', -17.55, -107.15, -29.2, -107.7], ['lit_candle', -16.15, -105.75, -30.3, -107.6], ['lit_candle', -28.35, -103.35, -25.8, -107.7], ['lit_candle', -26.65, -102.85, -25.6, -102.3],
    ['hw_candles', -20.75, -105.55, -22.2, -109.4], ['hw_candles_2', -23.35, -111.65, -33.0, -109.4], ['psx_cross_1', -29.55, -105.55, -29.75, -108.5, 180], ['hw_shovel', -22.87, -100.14, -24.9, -103.0], ['psxg_dead_bush_2', -33.59, -110.24, -38.3, -108.5], ['hw_part_7', -21.35, -104.35, -27.5, -102.9],
    ['sea_chest', -18.76, -110.99, -32.5, -98.4, 40], ['psxg_wall_pillar', -29.75, -96.25, -36.75, -113.75],
    ['cave_stone', -22.75, -106.75, -36.75, -106.75], ['cave_stone', -29.75, -103.25, -36.75, -103.25], ['cave_stone', -15.75, -103.25, -5.25, -110.25],
    /* THE OLD TREES: the dolls, webs and the chrysalis hang on the bark, on the side the trail sees. The big trunk is 7 m through at a man's height
       (its real middle is about -9.4, -12.8) and the fir beside it only 1.2 m; the spots are measured off the drawn trunks */
    ['meshy_voodoo_doll', -13, -15.44, -13.0, -13.9, 275, { lift: 2.0 }], ['meshy_voodoo_doll', -15.26, -20.04, -9.64, -16.8, 0, { lift: 2.5 }], ['meshy_voodoo_doll', -18.73, -15.54, -16.35, -16.54, 0, { lift: 1.7 }],
    ['meshy_voodoo_doll', -11.91, -12.18, -12.2, -15.85, 315, { lift: 1.6 }], ['meshy_voodoo_doll', -16.12, -11.6, -14.02, -12.2, 270, { lift: 2.1 }], ['chrysalis', -14.35, -12.65, -15.72, -15.9, 90, { lift: 1.9 }],
    ['hw_web', -11.74, -19.61, -13.1, -12.95, 285, { lift: 1.0, key: 'psx_cobweb_4' }], ['hw_web_2', -18.99, -12.77, -8.7, -16.75, 0, { lift: 1.2, key: 'psx_cobweb_1' }], ['psx_cobweb_1', -11.35, -19.95, -12.2, -10.4, 235, { lift: 1.2 }], ['psx_cobweb_4', -18.95, -10.35, -10.95, -16.8, 345, { lift: 1.3 }], ['item_ward_totem', -7.95, -15.17, -14.3, -18.3, 358],   // it stood inside the big trunk
    ['fallen_log', -18.87, -8.19, -22.75, -15.75, 80],   // it lay inside the fallen redwood
    /* THE MEADOW: one ring round the fire, one bed under the lean-to */
    ['fallen_log', -8.15, 22.22, -19.25, 26.25, 4], ['hw_straw', -22.75, 19.25, -22.75, 22.75, 85], ['park_bench', -26.25, 19.25, -19.25, 19.25, 180], ['instrument_guitar_lying', -23.52, 25.87, -21.4, 24.9], ['instrument_maracas', -21.15, 26.35, -17.7, 25.3],
    ['instrument_guitar', -13.35, 23.85, -14.8, 24.5], ['instrument_drum', -16.34, 26.07, -16.3, 25.2], ['instrument_seed_pod', -17.15, 19.45, -17.6, 19.6], ['psx_tin_can_mp_1_rusty', -12.85, 20.55, -17.4, 21.2],
    ['psx_old_mattress_mp_1', -26.65, 29.35, -29.7, 26.4, 90], ['prayer_flags', -25.65, 30.55, -26.2, 29.3], ['psx_supply_crate_1', -25.65, 18.35, -27.5, 27.7, 12], ['psx_wooden_crate_6', -11.65, 28.95, -28.1, 23.4, 8], ['railway_lantern', -9.85, 20.15, -26.4, 27.9],
    /* THE CREEK, UPPER: the fisher's boat lies on the bank, the tools at the tent */
    ['rowboat', 22.75, 26.25, 22.75, 33.25, 15], ['psx_knife_mp_1', 9.33, 19.66, 19.6, 21.9], ['psx_hand_saw_1', 9.2, 22.88, 16.3, 19.3],
    ['chrysalis', 24.95, 56.95, 24.2, 57.4, 75, { lift: 1.7 }],
    /* THE TRAIL: nothing stands near these two to hang from: they lean at the foot of the cross */
    ['meshy_voodoo_doll', 22.31, 96.2, 20.1, 96.3, 150, { drop: 1 }], ['meshy_voodoo_doll', 15.16, 96.69, 19.1, 96.35, 200, { drop: 1 }], ['meshy_voodoo_doll', 26.21, 100.32, 26.21, 100.32, null, { drop: 1 }],
    /* THE CREEK, LOWER: the bench looks at the water, two totems mark the stepping stones, the way to them is open */
    ['park_bench', 22.75, 138.25, 22.75, 138.25, 90], ['fallen_log', 25.64, 141.22, 17.5, 137.3, 3], ['wooden_bucket', 18.88, 138.06, 21.9, 139.7], ['item_ward_totem', 16.2, 138.56, 27.5, 140.2, 270], ['item_ward_totem', 23.11, 142.02, 27.5, 143.3, 270],
    ['psx_supply_crate_1_empty', 21.85, 142.95, 21.0, 138.9, 15], ['psx_bandage_mp_1', 20.65, 141.15, 21.2, 140.0]
  ] },

  ow_ritual: { keep: true, posts: true, moves: [
    ['trap_coffin_lid', -107.34, -5.22, -108.75, -2.3, 24],
    /* THE TENTS: the masks lie at their chest */
    ['psx_incognito_mask_mp_1', -88.66, 43.82, -101.2, 47.1], ['psx_incognito_mask_mp_1', -96.39, 44.16, -100.9, 48.4], ['psx_incognito_mask_mp_1', -102.87, 47.6, -99.0, 48.2],
    /* THE DEAD TREE: the webs hang on it, the dolls sit at its foot */
    ['hw_web', -17.95, 86.65, -19.25, 88.94, 0, { lift: 1.6, key: 'psx_cobweb_4' }], ['hw_web_2', -22.15, 90.45, -19.5, 89.25, 270, { lift: 2.1, key: 'psx_cobweb_1' }], ['psx_cobweb_2', -15.73, 85.04, -12.3, 86.05, 180, { lift: 1.2 }], ['meshy_voodoo_doll', -23.37, 88.7, -20.2, 88.5, 330], ['meshy_voodoo_doll', -19.14, 92.35, -18.5, 90.2, 150],
    /* THE STAGE: the six masked chairs are the row behind the pews, an aisle between */
    ...[[15.5, 51.46, 13.6, 2], [18.55, 50.76, 15.7, 357], [18.89, 54.65, 17.8, 3], [22.14, 49.97, 24.2, 358], [22.27, 53.9, 26.3, 1], [27.03, 50.72, 28.4, 356]].reduce((a, q) => a.concat([['folding_chair', q[0], q[1], q[2], 50.75, q[3]], ['psx_incognito_mask_mp_1', q[0], q[1], q[2], 50.75, q[3]]]), []),
    /* THE TRAIL'S STOPS: three rests and three camps were each one drawing, laid three times. Every stop stands its own way now, round its fire */
    ['meshy_campfire_ring', 97.3, -165.55, 96.25, -169.75], ['picnic_table', 92.75, -169.75, 92.75, -173.25, 15], ['park_bench', 89.25, -166.25, 92.75, -169.75, 90], ['wooden_barrel', 96.25, -173.25, 89.25, -173.25],
    ['picnic_table', 92.75, -12.25, 89.25, -15.75, 80], ['meshy_campfire_ring', 97.3, -8.05, 92.75, -12.6], ['park_bench', 89.25, -8.75, 92.75, -8.75, 0], ['wooden_barrel', 96.25, -15.75, 85.75, -15.75],
    ['picnic_table', 8.75, 8.75, 5.25, 8.75, 100], ['meshy_campfire_ring', 13.3, 12.95, 8.75, 12.25], ['park_bench', 5.25, 12.25, 12.25, 12.25, 270], ['wooden_barrel', 12.25, 5.25, 5.25, 5.25],
    ['picnic_table', -75.25, 166.25, -78.75, 162.75, 40], ['meshy_campfire_ring', -70.7, 170.45, -75.25, 162.4], ['park_bench', -78.75, 169.75, -75.25, 166.25, 0], ['wooden_barrel', -71.75, 162.75, -78.75, 159.25],
    ['canvas_tent', 92.75, -127.75, 89.25, -127.75, 5], ['meshy_campfire_ring', 97.65, -123.2, 94.2, -127.6], ['firewood_stack', 89.25, -124.25, 89.25, -124.25, 4], ['stump', 99.75, -124.25, 96.25, -124.25], ['wooden_bucket', 95.9, -126, 92.0, -125.7],
    ['canvas_tent', 61.25, -12.25, 61.25, -15.75, 85], ['meshy_campfire_ring', 66.15, -7.7, 61.4, -10.8], ['firewood_stack', 57.75, -8.75, 57.75, -15.75, 90], ['stump', 68.25, -8.75, 64.75, -12.25], ['wooden_bucket', 64.4, -10.5, 63.5, -14.0],
    ['canvas_tent', -75.25, 124.25, -78.75, 120.75, 45], ['meshy_campfire_ring', -70.35, 128.8, -75.0, 124.5], ['firewood_stack', -78.75, 127.75, -82.25, 124.25, 90], ['stump', -68.25, 127.75, -71.75, 124.25], ['wooden_bucket', -72.1, 126, -80.3, 123.2],
    ['fire_danger_sign', 92.75, -43.75, 99.75, -43.75, 90], ['wooden_barrel', 89.25, -40.25, 92.75, -40.25]
  ] },

  ow_clearing: { turned: [[-155.75, -36.75], [-148.75, -36.75], [-152.25, -40.25]], moves: [
    /* THE OLD TREE: its webs on the trunks */
    ['chrysalis', -153, -39.75, -152.94, -39.79, 236], ['hw_web', -155.53, -43.47, -155.75, -37.13, 0, { lift: 1.5, key: 'psx_cobweb_4' }], ['psx_cobweb_1', -148.15, -39.58, -148.75, -37.0, 0, { lift: 1.2 }], ['candle', -156.47, -39.8, -153.6, -29.5],
    /* THE CROSSROADS + THE LOST PLAYGROUND: the bin stands at its bench; the bench watches the swings, the sign speaks to the trail */
    ['metal_trash_can', -96.25, -54.25, -106.75, -52.4], ['psx_glass_bottle_2', -102.66, -57.99, -106.0, -52.9], ['psx_canned_food_mp_5_rusty', -88.93, -46.46, -107.4, -53.1],
    ['iron_garden_bench', -61.25, -51.35, -61.25, -51.6, 180], ['psx_handheld_game_console_1', -60.85, -51.25, -60.85, -51.5], ['metal_trash_can', -50.15, -51.25, -59.6, -51.7], ['trail_sign', -61.25, -54.25, -61.25, -54.25, 270],
    /* THE CAMPFIRE: the grill stood inside the van */
    ['bbq_grill', -96.25, -5.25, -96.25, -1.75, 180], ['psx_flashlight_1', -95.95, -2.42, -94.6, -2.9], ['woods_healflower', -100.02, -6.16, -101.9, -6.7], ['psx_old_mattress_mp_1', -109.98, 2.51, -109.7, -4.9, 20], ['backpack', -111.04, -1.63, -109.0, -3.0],
    /* THE FENCE LINE: three sacks hung in the air; they lie round the barrow */
    ['meshy_burlap_sack', -96.12, 88.87, -108.4, 88.9, 15, { drop: 1 }], ['meshy_burlap_sack', -110.02, 89.11, -108.1, 89.9, 197, { drop: 1 }], ['meshy_burlap_sack', -103.22, 93.08, -105.8, 89.7, 292, { drop: 1 }],
    ['hw_web', -147.95, -12.25, -148.7, -6.2, 5, { lift: 1.3, key: 'psx_cobweb_4' }], ['hw_web', -54.05, -47.25, -54.05, -47.25, 20, { lift: 1.6, key: 'psx_cobweb_4' }], ['psx_cobweb_1', 29.81, -82.68, 31.0, -103.4, 300, { lift: 0.5 }],
    ['fallen_log', 96.68, -54.23, 95.3, -55.9, 341],   // its end lay in the swing
    ['psx_tv_mp_1', 175.9, -36, 173.5, -39.4, 180],   // the sofa's television stood beside it
    ['park_bench', -204.75, -92.75, -197.75, -96.25, 180]
  ] }
};

module.exports = function place(part, R, o) {   // o: { cell, W, D, gx, gz, h(x, z), cat }  ->  { keep: Uint8Array | null, log }
  const D = ROOMS[part]; if (!D) return { keep: null, log: '' };
  const n0 = R.props.length, W = o.W, H = o.D, sq = (x, z) => [Math.floor((x - o.gx(0)) / C), Math.floor((z - o.gz(0)) / C)], at = (cx, cy) => cy >= 0 && cy < H && cx >= 0 && cx < W ? o.cell[cy][cx] : 't', atXZ = (x, z) => at(...sq(x, z));
  /* a move may name another `key`: the `hw_web*` models lie FLAT (a disc on the floor), so a web that hangs on a trunk is a `psx_cobweb_*`, which stands upright */
  /* the moves: each named piece is found first (all of them from where they stand now), then set down */
  const used = new Set(), todo = D.moves.map(m => { let best = null, bd = 1.6; R.props.forEach(p => { if (p.key !== m[0] || used.has(p)) return; const d = Math.hypot(p.x - m[1], p.z - m[2]); if (d < bd) { bd = d; best = p; } });
    if (!best) throw new Error('placement.js: ' + part + ' has no ' + m[0] + ' at ' + m[1] + ', ' + m[2]); used.add(best); return [best, m]; });
  todo.forEach(([p, m]) => { p.x = m[3]; p.z = m[4]; if (m[5] != null) p.face = m[5]; const q = Object.assign({}, m[6]);
    if (q.lift != null || q.drop) { delete p.y; delete p.floor; delete p.liftY; if (q.lift != null) p.liftY = q.lift; delete q.lift; delete q.drop; } Object.assign(p, q);
    if ((o.cat[p.key] || {}).block && 'tw'.indexOf(atXZ(p.x, p.z)) >= 0) throw new Error('placement.js: ' + part + ' ' + p.key + ' stands in the trees or the water at ' + p.x + ', ' + p.z); });
  /* a tree that carries something stands the same way round on every load (`face`), so its hung pieces stay on the bark; a tree with no `face` is turned by dice */
  (D.turned || []).forEach(([x, z]) => { const f = R.features.find(q => q.k === 'tree' && Math.hypot(q.x - x, q.z - z) < 0.1); if (!f) throw new Error('placement.js: ' + part + ' has no tree at ' + x + ', ' + z); f.face = 0; });
  /* what hangs, hangs: only a low `y` that ended under the ground is read as a lift */
  let hung = 0; R.props.forEach(p => { if (!(p.y >= 0.6 && p.y < 7) || !HANG.test(p.key) || p.y > o.h(p.x, p.z) + 0.05) return; p.liftY = p.y; delete p.y; delete p.floor; hung++; });
  /* the lantern posts */
  let posts = 0;
  if (D.posts) { const lamps = []; R.features.forEach(f => { if (f.k === 'arch' && /:lanterns:/.test(f.id || '')) f.parts.forEach(q => lamps.push([f, q])); });
    R.props.filter(p => p.key === 'lantern_post').forEach(p => { const [cx, cy] = sq(p.x, p.z), mine = lamps.find(([f, q]) => Math.hypot(f.x + q.p[0] - p.x, f.z + q.p[2] - p.z) < 0.6); let dir = null;
      const onTrail = (x, y) => at(x, y) === 'p';
      if (onTrail(cx, cy)) { let best = null; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { let k = 1; while (k < 6 && onTrail(cx + d[0] * k, cy + d[1] * k)) k++; const X = cx + d[0] * k, Y = cy + d[1] * k; if ('tg'.indexOf(at(X, Y)) < 0 || X < 0 || Y < 0 || X >= W || Y >= H) return;
          const x = d[0] ? o.gx(X + (d[0] < 0 ? 1 : 0)) + d[0] * 0.4 : p.x, z = d[1] ? o.gz(Y + (d[1] < 0 ? 1 : 0)) + d[1] * 0.4 : p.z, c = Math.abs(x - p.x) + Math.abs(z - p.z); if (!best || c < best[0]) best = [c, x, z, [-d[0], -d[1]]]; });
        if (!best) throw new Error('placement.js: no trail edge for the post at ' + p.x + ', ' + p.z); p.x = r2(best[1]); p.z = r2(best[2]); dir = best[3]; posts++; }
      else { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => { let k = 1; while (k < 3 && !onTrail(cx + d[0] * k, cy + d[1] * k)) k++; return [k, d]; }).sort((a, b) => a[0] - b[0])[0]; if (n[0] < 3) dir = n[1]; }
      if (dir) p.face = Math.round(Math.atan2(dir[1], dir[0]) * 180 / Math.PI + 360) % 360;
      if (mine) { const [f, q] = mine, a = (p.face || 0) * Math.PI / 180, y = p.y != null && !p.floor ? p.y : 0; q.p = [r2(p.x + Math.cos(a) * 0.23 - f.x), r2(o.h(p.x, p.z) + y + 1.3 - (f.y || 0)), r2(p.z + Math.sin(a) * 0.23 - f.z)]; } }); }
  /* the loose stones, stumps and logs: the scatter keeps its row (the other rows' dice read their place in the list) and drops its pieces; the same number is laid by hand */
  let laid = 0;
  if (D.edge) { const want = {}; R.features.forEach(f => { if (f.k !== 'scatter' || D.edge.indexOf(f.key) < 0) return; want[f.key] = (want[f.key] || 0) + (f.n || 6); f.off = [-999, -999, 999, 999]; });
    const hash = (a, b) => { let h = Math.imul(a * 73856093 ^ b * 19349663, 2654435761) >>> 0; h ^= h >>> 15; return h >>> 0; }, spots = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if ('pgrs'.indexOf(at(x, y)) < 0) continue; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d, k) => { const t = [d[1], d[0]];
        if ([-1, 0, 1].some(i => at(x + d[0] + t[0] * i, y + d[1] + t[1] * i) !== 't') || [-1, 1].some(i => 'pgrs'.indexOf(at(x + t[0] * i, y + t[1] * i)) < 0)) return;   // a straight stretch of the wood's edge, three squares long
        const ex = o.gx(x) + C / 2 + d[0] * C / 2, ez = o.gz(y) + C / 2 + d[1] * C / 2; if (Math.abs(o.h(ex + d[0], ez + d[1]) - o.h(ex - d[0], ez - d[1])) > 0.6) return; spots.push({ ex, ez, d, t, s: hash(x * 4 + k, y) }); }); }
    spots.sort((a, b) => a.s - b.s); const groups = [], clear = (x, z, r) => !R.props.some(p => Math.hypot(p.x - x, p.z - z) < r) && !R.features.some(f => f.x != null && ((f.k === 'tree' && Math.hypot(f.x - x, f.z - z) < (f.r || 0.8) + r * 0.6) || (f.k === 'plateau' && Math.abs(f.x - x) < f.w / 2 + r * 0.6 && Math.abs(f.z - z) < f.d / 2 + r * 0.6)));
    const left = () => D.edge.reduce((n, k) => n + (want[k] || 0), 0);
    for (const gap of [16, 11, 7]) for (const s of spots) { if (!left()) break; if (groups.some(g => Math.hypot(g.ex - s.ex, g.ez - s.ez) < gap) || !clear(s.ex, s.ez, 2.6)) continue; groups.push(s);
        const set = (key, along, into, face) => { if (!want[key]) return; want[key]--; laid++; R.props.push({ key, x: r2(s.ex + s.t[0] * along + s.d[0] * into), z: r2(s.ez + s.t[1] * along + s.d[1] * into), face: Math.round(face + 360) % 360, hand: true }); };
        const v = s.s % 2 ? 1 : -1, tilt = (s.s >>> 4) % 17 - 8, base = s.d[0] ? 90 : 0;
        if (want.fallen_log) { set('fallen_log', 0, 0.75, base + tilt); set('stump', 2.7 * v, 0.55, (s.s >>> 8) % 360); if ((s.s >>> 3) % 3) set('cave_stone', -2.6 * v, 0.7, (s.s >>> 6) % 360); }
        else { set('stump', 0.8 * v, 0.6, (s.s >>> 8) % 360); set('cave_stone', -0.9 * v, 0.7, (s.s >>> 6) % 360); if ((s.s >>> 5) % 2) set('cave_stone', -2.0 * v, 0.4, (s.s >>> 9) % 360); } }
    if (left()) throw new Error('placement.js: ' + part + ' has no room for ' + JSON.stringify(want)); }
  if (R.props.length !== n0 + laid) throw new Error('placement.js: the count of pieces changed');
  let keep = null; if (D.keep) { keep = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === 'p') keep[y * W + x] = 1;
    R.props.forEach(p => { if (p.key !== 'canvas_tent') return; const a = (p.face || 0) * Math.PI / 180;   // a tent's mouth: no giant mushroom grows in front of it
      [2.6, 4.4, 6.2].forEach(d => { const [cx, cy] = sq(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d); if (cx >= 0 && cy >= 0 && cx < W && cy < H) keep[cy * W + cx] = 1; }); }); }
  return { keep, log: part + ': ' + todo.length + ' moved, ' + hung + ' hung, ' + posts + ' posts off the trail, ' + laid + ' loose pieces laid at the wood\'s edge' };
};
