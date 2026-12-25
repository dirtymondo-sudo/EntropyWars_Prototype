/* OUTER SPACE · MARS · district R · THE ROVER BAY (5 plots).
   The south plain: THE AIRLOCK (the bay's door), THE ROVER BAY (walk-in; the ship's collar is its hatch, on its north side), THE TRACKS
   with the rover at the end of them, THE DUNES west with the Martian's tripod standing in them (label mine).
   Squares are Mars' own (sx 0..59, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the bay's shell with a second rover inside, the apron, the rover, the tripod, the old camp, the Martian.
   NOT YET (for the district thread): the bay's inside (tools, a lift, a workbench), its big door; tyre tracks as decals; the dunes are
   bare; solar panels (NEEDS A MODEL); a habitat. */
'use strict';
exports.build = (c) => {
    c.building('roverbay', [39, 40, 46, 44, 'S'], 5.25, { leaf: 'leaf_bulkhead', leafDouble: true }, (a, w, d, door) => {
        a.shell(w, 5.25, d, c.HULL, 0xd8d2c4, door, [3.5, 1.75]); a.frame(door, d, c.STRIPE, null);
        a.roof('barrel', 0, 5.25, 0, w + 0.4, 1.6, d + 0.4, c.PANEL, 0xc9c2b2);
    });
};
exports.dress = (c) => {
    const B = c.BUILT.roverbay;
    c.put(B, 'mars_rover', -6, 0, { face: 90 }); c.put(B, 'steel_table', 7, -4); c.put(B, 'crt_terminal', 7, -4, { y: 0.78 }); c.put(B, 'iso_tank', 9.5, 2, { face: 90 });
    c.P('mars_rover', 55, 38, { face: 350 }); c.P('tripod_big', 15, 41, { face: 120 }); for (let y = 40; y <= 42; y++) for (let x = 14; x <= 16; x++) c.taken.add(x + ':' + y);   // THE TRIPOD, 22 m (mondo's pick, 12-25; it was the 8 m decor_tripod_machine)
   
    c.P('flood_mast', 37, 44); c.P('flood_mast', 47, 39); c.P('signpost', 32, 44, { face: 90 });
    c.P('campfire', 34, 40); c.dec('cot', 35, 39); c.dec('folding_chair', 33, 39); c.dec('cardboard_boxes', 36, 41);
    c.dec('traffic_cone', 48, 41); c.dec('traffic_cone', 48, 43); c.dec('traffic_barrel', 38, 39);
    /* THE HATCH'S YARD + THE DUNES (2026-12-25, the placement polish). The ship's collar opens north now, away from the bay's back wall
       (draw-space.js): what you step out into is the yard, kept open in the middle, stores east, the dish west. In the dunes the tripod
       stands among outcrops; the open south has one of its own. */
    c.P('ind_container', 46, 36, { face: 0 }); c.P('mlt_generator_pile_chonky', 46, 38, { face: 270 }); c.dec('psx_supply_crate_1', 45, 37); c.dec('psx_supply_crate_1_2', 47, 37); c.P('iso_tank', 47, 36, { face: 0 });
    c.P('dish', 38, 36, { face: 20 }); c.P('generator', 37, 37, { face: 270 }); c.dec('cable_drum', 39, 37); c.line(38.5, 36.8, 37.6, 37.5, 0.12, 0x3a2218); c.P('flood_mast', 40, 37, { noLight: true });
    c.P('wdes_rock_2_red', 11, 43, { face: 70 }); c.P('wdes_rock_1_red', 12, 44, { face: 10 }); c.dec('wdes_rock_3_red', 10, 42); c.P('wdes_rock_2_red', 20, 38, { face: 200 }); c.dec('wdes_rock_3_red', 21, 39); c.P('wdes_rock_1_red', 5, 38, { face: 130 });
    c.P('wdes_rock_2_red', 54, 44, { face: 330 }); c.P('wdes_rock_1_red', 53, 45, { face: 240 }); c.dec('wdes_rock_3_red', 55, 45); c.P('satellite', 49, 45, { face: 60, y: 0.5 }); c.grime('scorch', 49, 45, 2.4);
};
exports.people = (c) => {
    c.native('martian', 33, 42, 200, c.sayOf('martian', 0));      // "The rover looks behind it because we told it to. We were waving."
    c.native('droid', 48, 42, 270);
};
