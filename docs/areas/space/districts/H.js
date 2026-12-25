/* OUTER SPACE · SATURN · district H · THE HEXAGON (12 plots).
   A six-sided plateau inside six STORM WALLS: THE RIM WALK round it (3.5 m up, four ramps down), THE EYE sunk in its middle (the storm's
   own eye: nobody stands on its floor), THE CAMP upwind on the west rim, THE DROP'S FRAME on the west rim (to the Singularity), THE
   AIRLOCK (the bay's door) on the south rim.
   Squares are Saturn's own (sx 0..47, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the forms (the tool's heights), the camp, crystals round the Eye, lights, the old room's people + the Black Goo.
   NOT YET (for the district thread): the Eye has no glow and no storm in it; the storm walls are plain rock in the storm sheet (they
   should move); wind and ring-light air; things blown against the walls; the rim walk is bare. */
'use strict';
exports.dress = (c) => {
    /* THE CAMP, ONE PLACE (2026-12-25, the placement polish: the tent stood on the rim, its fire on the ramp, its cot and table on the floor below):
       the fire in the middle, the tent and the cot behind it, the table with its terminal and the stores on the other side, all on the level
       floor between the west ramp and the ship's collar, 14 m from where you step out */
    c.P('camping_tent', 9, 24, { face: 90 }); c.P('campfire', 11, 25); c.dec('cot', 10, 22, { face: 80 }); c.dec('folding_chair', 12, 26, { face: 320 }); c.dec('psx_supply_crate_1_2', 9, 26); c.dec('psx_supply_crate_1', 9, 26); c.P('steel_table', 12, 23, { face: 0 }); c.on('crt_terminal', 12, 23, { y: 0.78, face: 180 });
    /* what the storm blew against the walls */
    c.P('hullplate', 13, 33, { face: 40 }); c.dec('psx_metal_barrel_mp_1', 14, 34); c.dec('hullplate', 34, 31, { face: 250 }); c.dec('cave_stone', 35, 32); c.P('rocket_engine', 33, 15, { face: 120 }); c.dec('cave_stone', 34, 14);
    [[18, 20], [30, 20], [17, 28], [31, 28], [24, 15], [25, 34]].forEach(q => c.P('crystal_cluster', q[0], q[1]));
    c.P('flood_mast', 20, 41); c.P('flood_mast', 27, 41); c.P('flood_mast', 6, 21); c.P('signpost', 21, 37, { face: 0 }); c.P('signpost', 8, 23, { face: 90 });
    c.P('telescope', 14, 12, { face: 135 }); c.P('star_projector', 34, 36); c.P('escapepod', 12, 38, { face: 60 });
    c.dec('warning_tape', 20, 24); c.dec('warning_tape', 28, 24);
    /* THE BLACK CUBE (2026-11-27, mondo: "way in should be the black cube/hexagon on saturn"): it hangs over the plateau south of the Eye, three squares a side,
       nothing holding it; the frame under it (the way `cube_dmt`, bake-space.js CROSS) is the way into its inside. Drawn only: it hangs clear of every head. */
    { const w = c.ways.cube_dmt; if (!w || w.sx > 47) throw new Error('H: the way cube_dmt is not on the flat map');
      c.look('black_cube', w.sx + 0.5, w.sy + 0.5, 0, a => { const S = 10.5, Y = 3.3, h = S / 2, t = 0.14, E = { glow: 1 }, K = c.PLATE, T = 0xcdb8ff;
          a.box(0, Y, 0, S, S, S, c.HULL, 0x050507);
          /* its twelve edges, lit: a black cube on a black sky is not seen */
          [[-h, -h], [h, -h], [-h, h], [h, h]].forEach(q => { a.box(q[0], Y, q[1], t, S, t, K, T, E); });
          [Y, Y + S - t].forEach(y => { [-h, h].forEach(q => { a.box(0, y, q, S, t, t, K, T, E); a.box(q, y, 0, t, t, S, K, T, E); }); }); }); }
    /* THE DOCKING SHELF (2026-12-25, the placement polish: everything stood east of the collar): west of it a docking ring stood on end and a dead
       engine; the way down to the plateau (the four squares south of the collar) is clear. */
    c.P('dockring', 18, 5, { face: 160 }); c.P('nacelle', 16, 7, { face: 75 }); [[15, 7], [17, 7]].forEach(q => c.taken.add(q[0] + ':' + q[1])); c.dec('psx_supply_crate_1', 19, 6); c.dec('psx_metal_barrel_mp_1', 20, 5); c.P('cable_drum', 21, 6); c.dec('traffic_cone', 18, 7); c.P('flood_mast', 21, 8, { noLight: true });
};
exports.people = (c) => {
    c.native('grey', 21, 33, 30, c.sayOf('grey', 0));             // "One ice grain in the ring is square."
    c.native('grey', 13, 25, 280, c.sayOf('grey', 1));            // "The camp is upwind of the eye."
    c.native('watcher', 7, 23, 90, c.sayOf('watcher', 0));        // "The frame on the rim has nothing in it."
    c.native('black goo', 27, 30, 300);                           // its home
};
