/* OUTER SPACE · THE SINGULARITY · district D · THE DROP (4 plots).
   The bottom of the bowl: the lowest shelf, the floor, ZERO VOLUME (the hole: a point of no volume, the landmark), and THE DROP, the one
   straight way in from the east rim.
   Squares are the Singularity's own (sx 0..47, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the forms, the hole's floor in the void sheet with the orb over it, crystals leaning on the shelves, the Cosmic Wraith.
   NOT YET (for the district thread): the hole is a painted floor (it should pull light: a disc, a lens, a glow); the shards do not
   lean; nothing falls. THE DROP AS A WAY OUT is a new mechanic: not built. */
'use strict';
exports.dress = (c) => {
    c.P('floating_orb', 24, 24);
    [[20, 19], [28, 19], [19, 28], [29, 29], [24, 17], [17, 24], [24, 31]].forEach(q => c.P('crystal_cluster', q[0], q[1]));
    c.dec('warning_tape', 27, 22); c.dec('warning_tape', 27, 25);
    /* THE LAST SHELF (2026-12-25, the placement polish): whoever measured the drop measured it from here: a dish, a console and its power on the side
       away from the hole, a taped line at the edge; the hole itself is what the collar faces. */
    c.P('antenna_dish', 31, 15, { face: 215 }); c.P('radio_console', 32, 18, { face: 240 }); c.P('generator', 33, 16, { face: 90 }); c.dec('cable_drum', 32, 16); c.dec('psx_supply_crate_1', 26, 15); c.dec('psx_supply_crate_1_2', 26, 15); c.P('flood_mast', 25, 14);
    c.line(31.6, 15.6, 32.4, 17.6, 0.12, 0x202226); c.line(33.2, 16.4, 32.6, 17.6, 0.12, 0x202226); c.dec('warning_tape', 29, 20);
};
exports.people = (c) => {
    c.native('cosmic wraith', 27, 26, 300, c.sayOf('cosmic wraith', 0));   // "Eight seconds of falling. The ninth is you."
    c.native('shadow entity', 20, 22, 100, c.sayOf('shadow entity', 0));   // "The lens bends the light round it."
};
