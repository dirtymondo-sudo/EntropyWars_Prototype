/* OUTER SPACE · MARS · district Y · CYDONIA (10 plots).
   THE FACE (a mesa in the shape of a face: brow, two sockets, the nose's ridge, the mouth, a trench with the bore to the Moon in it; up
   by the east cheek), THE PYRAMID (seven tiers, a stair up its south face), THE MESAS and THE ARCH (the mesa north of the canyon; the arch
   crosses to the one south of it), the low table rock in the north.
   Squares are Mars' own (sx 0..59, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the forms (the tool's heights), the telescope on the Pyramid, signposts, the old room's two greys and one Martian.
   NOT YET (for the district thread): the Pyramid's top (an altar? a capstone: NEEDS A MODEL); casing and a doorway on its faces; the
   Face's features need props to read from the ground; the arch is a plain deck (a rock arch: NEEDS A MODEL); ruins of the "city". */
'use strict';
exports.dress = (c) => {
    c.P('brass_telescope', 47, 12, { face: 180 }); c.P('signpost', 46, 20, { face: 0 }); c.P('signpost', 26, 13, { face: 270 });
    c.P('flood_mast', 19, 17); c.P('obelisk', 37, 14);
    [[23, 5], [25, 15], [38, 9], [44, 21], [20, 23], [36, 22]].forEach(q => c.dec('cave_stone', q[0], q[1]));
    c.P('telescope', 31, 20, { face: 180 });
    /* THE LANDING UNDER THE PYRAMID, AND THE STONES ROUND THE FORMS (2026-12-25, the placement polish): red outcrops stand in threes at the foot of
       a form, never in the middle of the plain; a survey's gear at the collar. */
    c.P('wdes_rock_2_red', 33, 13, { face: 30 }); c.P('wdes_rock_1_red', 32, 14, { face: 200 }); c.dec('wdes_rock_3_red', 34, 14);
    c.P('wdes_rock_2_red', 39, 3, { face: 160 }); c.dec('wdes_rock_3_red', 38, 3); c.P('wdes_rock_1_red', 40, 4, { face: 80 });
    c.P('wdes_rock_2_red', 23, 16, { face: 250 }); c.P('wdes_rock_1_red', 24, 17, { face: 20 }); c.P('wdes_rock_2_red', 57, 19, { face: 110 }); c.dec('wdes_rock_3_red', 56, 20);
    c.P('ind_container', 40, 10, { face: 90 }); c.dec('psx_supply_crate_1_2', 39, 10); c.dec('psx_metal_barrel_mp_1', 40, 11); c.P('flood_mast', 34, 6);
};
exports.people = (c) => {
    c.native('grey', 50, 20, 180, c.sayOf('grey', 0));            // "The pyramid is a receipt."
    c.native('grey', 12, 6, 90, c.sayOf('grey', 1));              // "The face is a face from up here."
    c.native('martian', 12, 18, 60, c.sayOf('martian', 1));       // "The mouth goes to the Moon. Do not ask which side."
};
