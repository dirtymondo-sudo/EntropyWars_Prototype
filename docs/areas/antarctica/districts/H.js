/* ANTARCTICA, DISTRICT H · THE HULL IN THE ICE (6 plots: row 0) — what is behind the wall: a ship's hull rising out of the ice, the dig along it,
   and the collar where the Spaceship's airlock opens (the tool's door on the north wall, at the end of the slot in the hull: squares 36..37).
   PLOTS: The Drift (P00-00) · The Dig Camp (P01-00) · The Hull in the Ice (P02-00) · The Collar (P03-00) · The Survey Line (P04-00) · The Blue Ice (P05-00).
   PLAN 4 (2026-12-24, mondo "Build all of it"): the hull is HIS SPACESHIP (`ant_spaceship`, the model you fly, 68 m), nose up out of a mound of broken
   ice, the two dark vaults are gone; the collar's ring and its gangway stay where they were, at its belly. The dig trench's lights, the camp, the
   survey's stakes, the loose hull plates, a Man in Black, a Nordic, a Yeti. */
'use strict';
exports.pieces = ctx => {
    const { look, gx, gc, COR, WD2, props } = ctx, HULL = 0x3a4048, RIB = 0x23262b;
    /* THE COLLAR: a ring round the slot's mouth, a lintel joining the two halves */
    look('collar', gx(37), gx(5), 0, a => {
        a.box(-3.9, 0, 0, 0.8, 6.4, 1.2, COR, RIB); a.box(3.9, 0, 0, 0.8, 6.4, 1.2, COR, RIB); a.box(0, 6.4, 0, 8.6, 0.9, 1.2, COR, RIB);
        a.box(0, 7.3, -7, 7.2, 1.6, 15, COR, HULL);
        a.box(-3.9, 5.2, 0.62, 0.3, 0.5, 0.06, 'marble_light', 0xffb030, { glow: 1.0 }); a.box(3.9, 5.2, 0.62, 0.3, 0.5, 0.06, 'marble_light', 0xffb030, { glow: 1.0 });
        a.sign('THE COLLAR', 0, 6.55, 0.62, 5.0, 0.6, '#ffd070', '#15171a', 'stencil');
    });
    /* THE SPACESHIP: 68 m long, its engines in the ice west of the slot, its nose up over the Collar, its back leaning to the Gap (its `pose` turns it
       about its middle). No part of it hangs under 8 m over ground you walk (checked against the model's own points) */
    props.push({ key: 'ant_spaceship', x: -17, z: gx(0), y: 36, face: 180, pose: [0.35, -0.35, -0.75], mid: 10.6, sunk: true, noBlock: true, noSeat: true });
    /* its canopy still burns cyan (seen through the Gap), and the ice under its belly throws the light back up */
    [[-4, 46, -113, 0x46f0ff, 2.8, 30], [-26, 23, -108, 0x8fd0ff, 1.6, 34], [3.5, 25, -114, 0x9fd8ff, 1.6, 26]].forEach(q => props.push({ key: 'light_glow', x: q[0], z: q[2], y: q[1], noBlock: true, noSeat: true, light: { color: q[3], intensity: q[4], dist: q[5], y: 0 }, glow: q[4] > 2 ? { y: 0, size: 11, color: q[3] } : undefined }));
    /* THE SURVEY LINE: stakes with a red rag, every second square across the buried hull */
    for (let x = 48; x <= 58; x += 2) look('stake' + x, gc(x), gx(10) - 0.5, 0, a => { a.cyl(0, 0, 0, 0.04, 1.6, WD2, 0xc8b070); a.box(0.2, 1.25, 0, 0.4, 0.28, 0.02, 'marble_light', 0xd02a20, { gain: 1.4 }); });
};
exports.dress = ctx => {
    const { P, dec, native, sayOf } = ctx;
    P('flood_mast', 27, 6); P('flood_mast', 44, 6); P('flood_mast', 34, 6); P('flood_mast', 39, 6);
    P('hullplate', 24, 7); dec('hullplate', 47, 4); P('nacelle', 49, 2, { h: 3 }); dec('escapepod', 22, 6);
    P('canvas_tent', 16, 9); P('canvas_tent', 18, 9); P('camping_tent', 20, 9); P('campfire', 19, 9); dec('psx_wooden_crate_4', 21, 9); dec('pickaxe', 22, 9); dec('wheelbarrow', 14, 9); dec('psx_supply_crate_1_4', 15, 9);
    dec('pickaxe', 28, 5); dec('psx_wooden_crate_5', 41, 6); dec('wheelbarrow', 33, 5); dec('cable_drum', 43, 5);
    P('brass_telescope', 63, 5); dec('backpack', 64, 6);
    native('men in black', 53, 9, 180, sayOf('men in black', 0)); native('nordic', 35, 6, 180, null); native('yeti', 7, 6, 120, null);
};
