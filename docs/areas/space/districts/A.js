/* OUTER SPACE · THE SINGULARITY · district A · THE ACCRETION RIM (12 plots).
   The bright rim round the bowl and the two shelves under it: THE FRAME (from Saturn), THE SCREEN on its ledge (DOOR HQ's observatory:
   SIGNAL LOST), THE CAMP upstream of the drop, THE STANDING FRAME (the bay's door: there is no other side).
   Squares are the Singularity's own (sx 0..47, sy 0..47). Notes: docs/notes/areas-complexes.md "OUTER SPACE ON PLOTS".
   STANDS TODAY (the first build): the rim in the bright sheet, the camp, the screen's ledge with its projector and telescope, asteroids
   caught on the rim, the old room's watcher and occulus.
   NOT YET (for the district thread): the rim does not turn or glow; the screen is a door with no screen (a drawn screen); the shelves
   are bare; the frame is the game's plain frame leaf. */
'use strict';
exports.dress = (c) => {
    c.P('camping_tent', 42, 16, { face: 270 }); c.P('campfire', 40, 18); c.dec('cot', 43, 19); c.P('steel_table', 41, 15); c.on('crt_terminal', 41, 15, { y: 0.78 }); c.dec('psx_supply_crate_1_3', 43, 14);
    c.P('star_projector', 37, 7); c.P('telescope', 35, 7, { face: 200 }); c.P('brass_telescope', 32, 42, { face: 0 });
    c.P('asteroid_a', 8, 12, { face: 70 }); c.P('asteroid_b', 6, 34, { face: 250 }); c.P('asteroid_a', 38, 39, { face: 10 });
    c.P('flood_mast', 20, 43); c.P('flood_mast', 25, 43); c.P('flood_mast', 16, 5); c.P('signpost', 24, 40, { face: 0 }); c.P('signpost', 44, 22, { face: 270 });
    [[5, 20], [10, 8], [43, 30], [14, 41], [30, 4]].forEach(q => c.P('crystal_cluster', q[0], q[1]));
    /* WHAT THE RIM CAUGHT (2026-12-25, the placement polish: the west rim, where the ship puts you down, was bare): the wreck of one ship strung along
       the rim the way it goes round the drop, its engine to the north of the collar, its pod and plates to the south, small stuff between; the
       collar's own front is clear down to the first shelf. */
    c.P('nacelle', 5, 17, { face: 20 }); c.taken.add('5:16'); c.taken.add('5:18'); c.dec('psx_metal_barrel_mp_1', 6, 18); c.P('hullplate', 4, 19, { face: 110 });
    c.P('escapepod', 5, 26, { face: 200 }); c.P('hullplate', 6, 29, { face: 300 }); c.dec('psx_supply_crate_1_empty', 5, 27); c.dec('psx_supply_crate_1_2', 6, 25); c.P('satellite', 7, 31, { face: 40, y: 0.5 }); c.dec('astronaut', 7, 27, { face: 90 });
    c.P('rocket_engine', 40, 33, { face: 230 }); c.dec('hullplate', 41, 32, { face: 30 }); c.P('dockring', 13, 7, { face: 130 }); c.dec('cave_stone', 14, 7);
};
exports.people = (c) => {
    c.native('watcher', 42, 20, 250, c.sayOf('watcher', 0));      // "The camp is upstream of the drop."
    c.native('occulus', 35, 11, 180, c.sayOf('occulus', 0));      // "The screen shows the drop."
    c.native('cosmic wraith', 9, 30, 90);
};
