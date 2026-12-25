/* OUTER SPACE · THE MOON · district C · THE CRATER (9 plots).
   THE BIG CRATER (70 m across, 5 m deep, its central peak), THE TERRACE on the north wall with the ship's collar on it (a door you climb
   to: a ramp at each end), THE ANTENNA PLATFORM under the rim with its own ramp, THE OVERLOOK mound, the lip all round.
   Squares are the Moon's own (sx 0..59, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the forms (the tool's heights), lights and rails on the Terrace, the antenna, the telescope on the
   Overlook, two of the old room's people + the Moon's own.
   NOT YET (for the district thread): THE CATWALK from the Terrace to the Antenna Platform (a `bridge` row; the first build has none);
   the collar's frame and dressing; boulders and ejecta on the lip; something to find on the crater floor; the peak as more than rock. */
'use strict';
exports.dress = (c) => {
    c.P('flood_mast', 23, 4); c.P('flood_mast', 32, 4);
    c.P('dish', 43, 4, { face: 200 }); c.P('retro_console', 41, 4, { face: 180 });
    c.P('brass_telescope', 46, 32, { face: 300 }); c.P('signpost', 44, 35, { face: 0 });
    c.P('signpost', 39, 34, { face: 0 }); c.P('lesson_sign', 26, 6, { face: 180 });
    [[24, 11], [36, 11], [19, 21], [41, 22], [31, 32], [23, 30]].forEach(q => c.dec('cave_stone', q[0], q[1]));
    c.dec('warning_tape', 28, 22); c.dec('warning_tape', 31, 19);
    /* THE TERRACE, WHERE THE SHIP PUTS YOU DOWN (2026-12-25, the placement polish: the shelf was two lamps and a sign): the crater survey's post.
       West of the collar the sounding gear and its power, east of it the dish that talks to the platform and the stores; the middle of the shelf
       and its edge are kept clear, so the crater is what you see from the door. */
    c.P('radio_console', 24, 5, { face: 150 }); c.P('generator', 23, 6, { face: 90 }); c.dec('cable_drum', 24, 6); c.dec('psx_supply_crate_1_2', 25, 4); c.line(24.5, 5.6, 23.6, 6.4, 0.12, 0x202226);
    c.P('antenna_dish', 32, 6, { face: 200 }); c.P('ind_container', 32, 3, { face: 90 }); c.dec('psx_supply_crate_1', 31, 4); c.dec('psx_metal_barrel_mp_1', 31, 3); c.dec('psx_metal_barrel_mp_3', 31, 3); c.line(32.5, 6.2, 32.5, 4.8, 0.12, 0x202226);
    /* what the crater threw out, below the shelf's foot and on the lip */
    c.P('asteroid_b', 21, 9, { face: 60 }); c.P('asteroid_a', 37, 9, { face: 210 }); c.dec('cave_stone', 22, 9); c.dec('cave_stone', 38, 10); c.dec('cave_stone', 36, 9);
};
exports.people = (c) => {
    c.native('grey', 42, 12, 0, c.sayOf('grey', 1));             // "The rim is up there. The tape is on it. The ladder is not."
    c.native('mantid', 26, 25, 60);                               // its home
    c.native('voidweaver', 33, 17, 200);                          // its home
};
