/* THE D.U.M.B., district R · RESEARCH (7 plots west of the hub, 3.5 m up its stair).
   One thread a file (docs/notes/claims.md). Read by `node bake-dumb.js`; rules: docs/notes/areas-complexes.md "THE D.U.M.B. ON PLOTS".
   BRIEF: three labs off the Service Corridor, each its own colour of light.
     THE WHITE ROOMS (P01-01 + P02-01, one 16 x 12 block, two floors): the psychiatric wing "for the ones who saw it". MOVED IN from
       Area 51 on mondo's word 11-16 ("white rooms can go the DUMB"): the Desert's own builder (docs/areas/desert/districts/A.js, 11-16)
       copied here square for square: the Cell Row, the Quiet Room, Intake, Records, Treatment, the Nurses' Station, Showers, Service,
       the Doctor, the Dayroom, the Observation Floor. Its four old doors still lead to the Desert (the yard gate, the storm drain, the
       hospital door and the vent to Hangar 18); one new doorway in the Dayroom's south wall leads down the corridor to the Ward.
     DREAM RESEARCH: the Ward (the cots, the traces, the pods; the dream screen = links.dumb_astral, the way to the Astral Realm's
       Library) and the Range (THE OBJECT on its table, the booth).
     CLONE RESEARCH: the Vat Hall under THE GANTRY, and Disposal (the furnace, the chute, BATCH 12, THE OTHER ONE).
   STANDS TODAY (the first build): the White Rooms whole; the two Dream rooms and the two Clone rooms with the old rooms' props and
   people (their own lines); the Gantry up its stair.
   NOT YET: everything a district pass does (the labs' own walls and windows, benches, glassware, the vats' pipes, signs, the corridor's
   gurneys; the dream screen is the old prop: no model of a screen you walk into). */
'use strict';
const U = n => 'urban:' + n, PLAS = U('PlasterWallPainted1a'), TILE = U('TileGeneric1a'), FIB = U('FibreCeilingTile1a');
const WHITE = { wall: PLAS, tint: 0xffffff, gain: 1.5, band: null, ceil: FIB, ceilTint: 0xf4f4f6, light: null };
const CLONE = { wall: U('MetalWallRibbed1a'), tint: 0x9aa8b0, gain: 1.6, band: 0x40e0a0, ceil: U('MetalConduit2a'), ceilTint: 0x6a747c, light: 0x60a0ff, every: 6, litN: 1, dado: { key: U('VentWalls1a'), tint: 0xa8b4b8, h: 1.75 }, beams: { step: 2, w: 0.45, h: 0.8, key: U('MetalBeams1a'), tint: 0x7a868c } };

/* ════ THE WHITE ROOMS (16 x 12 squares; the Desert's own builder, its squares unchanged) ════ */
function whiteRooms(ctx) {
    const R = ctx.room('P01-01', 2, 0, 16, 12, 'white'), WH = 0xffffff, wh = { key: PLAS, tint: WH, frame: 0xd0d2d6, glow: 0.3, gain: 1.8 }, gl = { tint: 0xd8ecf2, frame: 0xd0d2d6 };
    for (let u = 0; u < 16; u++) for (let v = 0; v < 12; v++) ctx.paint('P01-01', 2 + u, v, 3 + u, v + 1, TILE);
    for (const k of [[15, 10], [10, 0], [11, 0], [15, 7], [14, 11], [7, 11]]) R.keep(k[0], k[1]);
    /* THE CELL ROW: eight padded cells down the west wall (3.5 x 7 m each), one standing open; the row's own hall beside them */
    R.wall('v', 2, 0, 8, Object.assign({ doors: [0, 1, 2, 3, 4, 5, 6, 7].map(i => [i + 0.5, i === 5 ? 'none' : 'leaf_cell']) }, wh));
    for (let v = 1; v < 8; v++) R.wall('u', v, 0, 2, wh);
    R.wall('v', 5, 0, 8, Object.assign({ doors: [[0.5, 'leaf_hospital'], [6.5, 'leaf_hospital']] }, wh));
    R.wall('u', 8, 0, 5, Object.assign({ doors: [[3.5, 'leaf_hospital']] }, wh));                                        // QUIET ROOM
    R.wall('v', 5, 8, 12, Object.assign({ doors: [[10.5, 'leaf_hospital']] }, wh));
    /* INTAKE, the yard lane, RECORDS, TREATMENT */
    R.wall('v', 6, 0, 3, Object.assign({ doors: [[1.5, 'leaf_hospital']] }, wh)); R.wall('u', 3, 6, 10, Object.assign({ doors: [[8.5, 'leaf_hospital']] }, wh)); R.wall('v', 10, 0, 3, Object.assign({ doors: [[1.5, 'leaf_office']] }, wh));
    R.wall('v', 12, 0, 3, Object.assign({ doors: [[1.5, 'leaf_office']] }, wh)); R.wall('u', 3, 12, 16, wh);
    R.wall('v', 12, 3, 6, Object.assign({ doors: [[4.5, 'leaf_hospital']] }, wh)); R.wall('u', 6, 12, 16, wh);
    /* THE NURSES' STATION: glass on all four sides, it sees every hall */
    R.pane('u', 4, 6, 10, Object.assign({ doors: [[8.5, 'leaf_glass']] }, gl)); R.pane('u', 7, 6, 10, Object.assign({ doors: [[8.5, 'leaf_glass']] }, gl)); R.pane('v', 6, 4, 7, gl); R.pane('v', 10, 4, 7, gl);
    /* SHOWERS, SERVICE, DOCTOR, THE DAYROOM */
    R.wall('v', 12, 6, 9, Object.assign({ doors: [[6.5, 'leaf_bathroom']] }, wh)); R.wall('v', 14, 6, 9, Object.assign({ doors: [[7.5, 'leaf_security']] }, wh)); R.wall('u', 9, 12, 16, wh);
    R.wall('v', 12, 9, 12, Object.assign({ doors: [[10.5, 'leaf_office']] }, wh));
    R.wall('u', 8, 5, 12, Object.assign({ doors: [[8.5, 'leaf_hospital', 1]] }, wh));
    /* the low rooms' ceilings (3.5 m); the cell row's hall, hall D and the dayroom stand open to the roof (7 m) */
    [[0, 0, 2, 8], [0, 8, 5, 12], [6, 0, 10, 3], [10, 0, 12, 3], [12, 0, 16, 3], [12, 3, 16, 6], [6, 4, 10, 7], [6, 3, 10, 4], [12, 6, 16, 9], [12, 9, 16, 12]].forEach(q => R.ceil(q[0], q[1], q[2], q[3], 3.5, FIB, 0xf4f4f6, { gain: 1.18 }));
    /* THE OBSERVATION FLOOR (3.5 m): over the long hall and the cross hall, one-way glass down into the cell row and the dayroom */
    R.deck(5, 0, 6, 8, 3.5, TILE); R.deck(5.8, 7, 12, 8, 3.5, TILE);
    R.stair(10.5, 4, 10.5, 7, 1, 0, 3.5, 'precast');                                                                       // up from hall D, beside the station
    const up = { y0: 3.5, h: 3.5 };
    R.pane('v', 5, 0, 8, Object.assign({}, gl, up)); R.pane('u', 8, 5, 12, Object.assign({}, gl, up));                       // the glass over the cell row, over the dayroom
    R.wall('v', 6, 0, 7, Object.assign({}, wh, up)); R.wall('u', 7, 6, 10, Object.assign({}, wh, up)); R.wall('v', 12, 7, 8, Object.assign({}, wh, up));
    R.guard('u', 7, 11, 12, 3.5, 0xd0d2d6); R.guard('v', 10, 4, 7, 3.5, 0xd0d2d6); R.guard('v', 11, 4, 7, 3.5, 0xd0d2d6);
    R.dec('molded_chair', 5.3, 2.5, 90, { y: 3.5 }); R.dec('molded_chair', 5.3, 5.5, 90, { y: 3.5 }); R.dec('clipboard_flat', 5.3, 4, 10, { y: 3.5 }); R.dec('molded_chair', 8.5, 7.7, 180, { y: 3.5 }); R.dec('security_camera', 5.9, 7.9, 225, { y: 6.2 });
    /* ATMOSPHERE (11-16): a status lamp over every cell door (red = locked, green = the one standing open), read from the hall and from the observation floor */
    for (let v = 0; v < 8; v++) R.box(2.12, v + 0.5, 2.5, 0.06, 0.14, 0.24, null, v === 5 ? 0x40ff70 : 0xff3020, { glow: 1 });
    /* the cells: padded on three sides, a cot */
    for (let v = 0; v < 8; v++) { R.dec('wall_padding', 0.12, v + 0.5, 90, { y: 0.1 }); R.dec('wall_padding', 1, v + 0.12, 0, { y: 0.1 }); R.dec('wall_padding', 1, v + 0.88, 180, { y: 0.1 }); R.B('cot', 0, v, 90); }
    R.dec('floor_drain', 3.5, 4); R.dec('wet_floor_sign', 4.4, 2.4, 40); R.B('wheelchair', 4, 7, 300); R.dec('security_camera', 4.8, 0.2, 135, { y: 3.0 });
    /* QUIET ROOM: the telepath */
    R.B('egg_chair', 2, 10, 90); R.dec('rug_round', 2.5, 10.5); R.dec('potted_plant', 0.4, 11.6); R.dec('wall_padding', 0.12, 9.5, 90, { y: 0.1 }); R.dec('wall_padding', 0.12, 10.5, 90, { y: 0.1 }); R.dec('lava_lamp_floor', 4.5, 8.5);
    /* INTAKE: the desk, the scale, the lockers */
    R.B('tanker_desk', 7, 1, 180); R.dec('computer_chair_grey', 7.5, 0.6, 180); R.B('platform_scale', 9, 2, 0); R.B('office_locker', 6, 0, 90); R.B('office_locker', 9, 0, 270); R.dec('clipboard', 7.7, 1.5, 20, { y: 0.78 }); R.dec('now_serving_sign', 8, 0.2, 0, { y: 2.4 });
    /* the yard lane */
    R.B('metro_bench', 10, 2, 90); R.dec('trash_bin', 11.6, 0.5);
    /* RECORDS: files on everyone who saw it */
    for (const u of [12, 13, 14, 15]) R.B(u % 2 ? 'filing_cabinet' : 'meshy_filing_cabinet', u, 0, 0); R.B('library_shelf_full', 15, 2, 270); R.B('paper_shredder', 13, 2, 180); R.dec('newspaper_bundles', 14.4, 2.5, 30); R.dec('papers_b', 13.5, 1.4, 70, { y: 0.01 });
    /* TREATMENT: the chair, the EEG */
    R.B('barber_chair', 14, 4, 180); R.B('eeg_rack', 15, 4, 270); R.B('dream_screen', 14, 3, 0); R.dec('privacy_screen', 12.6, 5.5, 60); R.B('steel_table', 15, 5, 90); R.dec('item_potion_flask', 15.5, 5.5, 0, { y: 0.78 });
    /* THE NURSES' STATION */
    R.B('round_desk', 7, 5, 0); R.dec('computer_chair_blue', 7.5, 5.9, 0); R.B('monitor_stack', 9, 5, 270); R.dec('wall_clock', 8, 4.3, 0, { y: 2.6 }); R.dec('crt_terminal', 7.5, 5.4, 0, { y: 0.78 }); R.dec('clipboard_flat', 7.2, 5.5, 10, { y: 0.78 });
    /* SHOWERS, SERVICE (the storm drain's grate) */
    R.B('shower_stall', 12, 8, 90); R.B('shower_stall', 13, 8, 180); R.dec('floor_drain', 13, 7.3); R.B('sink_row', 13, 6, 0); R.B('ind_vent', 15, 6, 270); R.dec('drain_grate', 15.3, 7.5); R.B('psx_metal_barrel_mp_1', 14, 8, 0); R.dec('pallet_jack', 14.7, 6.5, 200);
    /* DOCTOR: the office, the vent */
    R.B('exec_desk', 14, 10, 180); R.dec('exec_chair', 14.5, 9.6, 180); R.B('therapy_chaise', 12, 11, 0);   /* (THE MODEL LIST: the game has the couch a psychiatrist has; a chesterfield stood here) */ R.dec('library_shelf_full', 15.8, 11.3, 270);                // (it stood a square out from the wall, its back to the room) R.dec('banker_lamp', 14.3, 10.5, 0, { y: 0.78 }); R.dec('vent_grille', 14.5, 11.85, 180, { y: 2.2 }); R.dec('globe_lamp', 13.5, 9.4);
    /* THE DAYROOM: the TV, the tables, the plant nobody waters */
    R.B('psx_tv_table_1', 11, 11, 270); R.dec('tube_tv', 11.5, 11.5, 270, { y: 0.55 }); R.B('curved_couch', 9, 11, 90); R.B('tulip_table', 6, 9, 0); R.B('tulip_table', 8, 9, 0);                                                              // (never `round_table`: that is Camelot's, four metres of oak)
    for (const q of [[6.5, 8.9, 0], [6.5, 10.1, 180], [5.9, 9.5, 90], [8.5, 10.1, 180], [9.1, 9.5, 270], [7.9, 9.5, 90]]) R.dec('molded_chair', q[0], q[1], q[2]);
    R.B('potted_plant', 5, 11, 0); R.dec('rug_round', 10, 10.4); R.B('air_hockey_table', 6, 11, 90);
    for (const q of [[1, 2], [1, 6], [2.5, 10], [8, 1.5], [11, 1.5], [14, 1.5], [14, 4.5], [8, 5.5], [14, 7.5], [14, 10.5]]) R.lamp(q[0], q[1], 3.45, undefined, { i: 0.3, dist: 10 });
    for (const q of [[3.5, 2], [3.5, 6], [8.5, 10], [11.5, 5]]) R.lamp(q[0], q[1], 6.95, undefined, { i: 0.3, dist: 10 });
    for (const q of [[3.5, 2.4], [8.5, 10.4]]) R.bulb(q[0], q[1], q[1] > 9 && q[0] > 5 && q[0] < 12 || q[0] === 3.5 ? 6.8 : 3.3);
    R.who('grey', 1.5, 5.5, 90, ['“…” “How long have you been here?” “…” “Since before it was here.”']);
    R.who('grey', 1.5, 2.5, 90, ['“…” “Room 5150.” “…” “That is the other building.” “…” “It is every building.”']);
    R.who('telepath', 3.5, 10.5, 90, ['“They saw it.” “Saw what?” “What you are about to. Sit down.”', '“The white is a choice.” “Whose?” “Not theirs.”']);
    R.who('men in black', 9.5, 6.5, 200, ['“Visiting hours.” “When are they?” “Over.”', '“Quiet please.” “I did not say anything.” “They heard you think it. Everyone in here does.”']);
    /* THE WALL DETAIL (11-16): a number on every cell, a plate over every room's door, what hangs on the walls, the two way-finding lines */
    for (let v = 0; v < 8; v++) R.sign('CELL ' + (v + 1), 2.05, v + 0.5, 2.72, 0.8, 0.2, -90, '#23262b', '#f0f0ec');
    R.label('QUIET ROOM', 3.5, 7.95, 180); R.label('INTAKE', 5.95, 1.5, 90); R.label('RECORDS', 11.95, 1.5, 90); R.label('TREATMENT', 11.95, 4.5, 90); R.label('SHOWERS', 11.95, 6.5, 90); R.label('DOCTOR', 11.95, 10.5, 90);
    R.label('DAYROOM', 8.5, 7.95, 180); R.label('SERVICE', 13.95, 7.5, 90);
    R.hung('exit_sign', 3.5, 0.05, 0, 2.6); R.hung('fire_extinguisher', 4.95, 3, 270, 1.0); R.hung('fire_extinguisher', 11.95, 2.6, 270, 1.0); R.hung('keypad', 4.95, 6.0, 270, 1.3); R.hung('wall_clock', 3.5, 7.95, 180, 2.9);
    R.hung('notice_board', 8, 2.95, 180, 1.5); R.hung('wall_shelf', 13.5, 2.95, 180, 1.5); R.hung('breaker_panel', 15.95, 3.5, 270, 1.5); R.hung('wall_plaques', 14.5, 9.05, 0, 1.7); R.hung('picture_round_a', 12.05, 9.6, 90, 1.7);
    R.hung('notice_board', 8.5, 11.95, 180, 1.5); R.hung('wall_clock', 6.5, 8.05, 0, 2.6); R.hung('picture_round_b', 5.05, 10, 90, 1.7); R.hung('picture_round_c', 9.5, 8.05, 0, 1.7); R.hung('hand_dryer', 12.05, 7.4, 90, 1.2); R.hung('hook_rail', 13, 8.95, 180, 1.6);
    R.dec('water_cooler', 11.6, 8.5, 270); R.dec('card_catalogue', 15.75, 1.2, 270); for (let i = 0; i < 6; i++) R.dec('filing_cabinet', 12.45 + i * 0.5, 0.3, 0); R.dec('cardboard_boxes', 12.5, 2.5, 30); R.dec('office_plant', 6.4, 2.6); R.dec('trash_bin', 5.5, 8.5);
    R.box(11.3, 4, 0.012, 0.12, 0.01, 27.3, null, 0x3a7cff); R.box(8.5, 7.5, 0.012, 22.4, 0.01, 0.12, null, 0x3a7cff); R.box(3.5, 4, 0.012, 0.12, 0.01, 27.3, null, 0xc82a20);   // blue down the lane and the cross hall, red down the cell row
    /* THE MODEL LIST (11-16): a steel toilet in every cell, the frame everyone walks through at the yard gate, the drip and the skeleton in
       Treatment, the tape deck and the copier in Records, pills on the station's desk, the laundry cart in Service */
    for (let v = 0; v < 8; v++) R.dec('steel_toilet', 0.3, v + 0.78, 90);
    R.dec('metal_detector', 11, 1.3, 0); R.dec('number_dispenser', 9.6, 0.4, 0); R.dec('iv_stand', 13.4, 4.4); R.dec('anatomy_skeleton', 12.5, 3.4, 90); R.dec('meshy_syringe', 15.4, 5.3, 30, { y: 0.78 }); R.dec('psx_pills_bottle_1', 15.6, 5.6, 0, { y: 0.78 });
    R.dec('reel_to_reel', 12.4, 1.7, 90); R.dec('photocopier', 14.4, 2.5, 180); R.dec('microfiche_reader', 13.4, 2.6, 180, { y: 0.0 }); R.dec('psx_pills_bottle_2', 7.6, 5.3, 0, { y: 0.78 }); R.dec('psx_pills_packet_1', 7.3, 5.2, 50, { y: 0.78 }); R.dec('iv_stand', 9.4, 4.5);
    R.B('laundry_cart', 15, 8, 0); R.dec('hospital_bed', 13.3, 5.4, 90); R.dec('psx_old_mattress_mp_1', 4.4, 0.5, 80);
    /* the new way in from the rest of Research: a hospital door in the Dayroom's south wall (the corridor down to the Ward) */
    R.wall('u', 12, 7, 8, Object.assign({ doors: [[7.5, 'leaf_hospital']], h: 5.25 }, wh)); R.label('DREAM RESEARCH', 7.5, 11.82, 180, 2.0);
    R.done();
    /* its four old doors: the far ends are the Desert's (bake-desert.js / A.js point back here) */
    const TO = { yard: { room: 'site_prebuilt_area51_desert', at: 'ward' }, stormdrain: { room: 'site_prebuilt_area51_desert', at: 'stormdrain' }, hangar: { room: 'site_prebuilt_area51_hangar', at: 'white' }, vent: { room: 'site_prebuilt_area51_hangar', at: 'vent' } };
    ctx.O.ward.d.forEach(o => { const w = ctx.way(o.id); if (!w || !TO[o.id]) return; const secret = o.leaf == null;
        ctx.doors.push(Object.assign({ id: o.id, wall: 'free', x: w.x, z: w.z, face: w.face, leaf: o.leaf, label: o.label, sub: o.sub, action: TO[o.id], desc: o.desc }, secret ? { secret: true, draft: true } : {})); });
    ctx.O.ward.n.forEach(() => {});
}

/* ════ RESEARCH ON THE SQUARES (world polish thread 8, 2026-11-20; the plan: docs/plans/world-polish/thread8/plan-research.png, mondo's OK).
   One kit room over the Dream Wing + the Labs (base 3.5 m) and one over Clone Research (base 0: the vats stand at Sub-Level 7's depth).
   THE LEVELS (absolute): the Labs + the White Rooms 3.5 · the Dream Wing 5.25 (a plateau) · the Range's gallery 8.75 · THE TANKS 3.5 (a level
   under the Wing) · the card rooms + the back lobby 3.5 · the vats + Disposal 0 · THE GANTRY + Control 3.5. Ledges: a gap in the gallery's
   rail on each side (a 3.5 m drop to the Range's floor), two on the gantry (3.5 m down to the vats, one into Disposal). ════ */
const DREAM = { key: U('PlasterWallGeneric1a'), tint: 0xe6eaee, gain: 1.24 }, RANGEW = { key: U('MetalPanelPainted1a'), tint: 0xf4f6f8, gain: 1.30 },
      LABW = { key: U('TileGeneric1a'), tint: 0xdcefe9, gain: 1.24 }, CTRLW = { key: U('MetalPanelPainted2a'), tint: 0x9aa8b4, gain: 1.18 }, GRILL = U('MetalSubwayGrill1a');
function research(ctx) {
    const { C } = ctx, O = ctx.O;
    /* ── THE DREAM WING + THE LABS: u = x − 12, v = y − 24, heights over 3.5 m ── */
    const R = ctx.room('P01-02', 0, 0, 24, 24, 'research'), W1 = 1.75;        // W1 = the Wing's floor over the room's
    const lift = (u0, v0, u1, v1, h, ext) => { ext = ext || {}; const x0 = R.X(u0) - (ext.w || 0), x1 = R.X(u1) + (ext.e || 0), z0 = R.Z(v0) - (ext.n || 0), z1 = R.Z(v1) + (ext.s || 0);
        ctx.feat({ k: 'plateau', x: ctx.r2((x0 + x1) / 2), z: ctx.r2((z0 + z1) / 2), w: ctx.r2(x1 - x0), d: ctx.r2(z1 - z0), h, edge: 0.05 }); };
    /* the Wing's floor, 5.25 m: four tiers that overlap where they meet (two plateaus that only touch leave a notch) */
    lift(1, 2, 9, 10, 5.25); lift(7, 2, 13, 4, 5.25, { e: 0.5 }); lift(13, 2, 21, 10, 5.25); lift(5, 10, 9, 12, 5.25, { n: 0.5, e: 0.3 }); lift(9, 10, 13, 12, 5.25, { w: 0.3, e: 0.3, n: 1.8 }); lift(13, 10, 20, 12, 5.25, { n: 0.5, w: 0.3 });   /* (the south tier in three, 2026-11-22: between the two tiers above (u 9..13) the gurney ramp's mouth opens a bite of the rock north of this tier, and the bite lay at the lower floor, 1.75 m under the Wing with rock on three sides: find-softlocks.js TRAP. The middle piece reaches 1.8 m north, so the bite is the Wing's own floor.) */
    /* the ways up to it: the ramp from the White Rooms' hospital door, the gurney ramp from the Labs (3 wide), the Tanks' stair, the back stair */
    ctx.feat({ k: 'ramp', x0: R.X(9.5), z0: R.Z(0), x1: R.X(9.5), z1: R.Z(2) + 0.3, w: C, h0: 3.5, h1: 5.25, edge: 0.1 });
    ctx.feat({ k: 'ramp', x0: R.X(9.5), z0: R.Z(14), x1: R.X(9.5), z1: R.Z(12) - 0.3, w: 3 * C, h0: 3.5, h1: 5.25, edge: 0.1 });
    R.stair(11, 5, 11, 4, 2, 0, W1, 'precast'); R.stair(23, 6.5, 21, 6.5, 1, 0, W1, 'precast');
    const wall = (axis, at, a, b, look, o) => R.wall(axis, at, a, b, Object.assign({}, look, o || {}));
    /* a window wall: sill, glass, head (heights over the room's floor; `f` = the floor it stands on) */
    const window = (axis, at, a, b, look, f, top) => { wall(axis, at, a, b, look, { h: f + 1.0 }); R.pane(axis, at, a, b, { y0: f + 1.0, h: 2.2 }); wall(axis, at, a, b, look, { y0: f + 3.2, h: top - f - 3.2, walk: false }); };
    /* THE WARD (sleep lab), TRACES, THE DOCTOR */
    /* (a wall on the Wing stands on the Wing's floor, so its doors do: the plateau's own face closes it below, on a lower side) */
    const ON = (h, o) => Object.assign({ y0: W1, h: h - W1 }, o || {});
    wall('v', 7, 2, 4, DREAM, ON(7, { doors: [[2.5, 'leaf_hospital', 1]] }));
    window('v', 7, 4, 7, DREAM, W1, 7); wall('v', 7, 7, 10, DREAM, ON(7));
    wall('u', 4, 7, 9, DREAM, ON(7, { doors: [[7.5, 'leaf_office']] })); wall('u', 7, 7, 9, DREAM, ON(7)); wall('v', 9, 5, 9, DREAM, ON(7));
    wall('u', 10, 5, 7, DREAM, ON(7, { doors: [[5.5, 'leaf_hospital']] })); wall('u', 10, 7, 9, DREAM, ON(7, { doors: [[7.5, 'leaf_office']] }));
    wall('u', 12, 4, 8, LABW, { h: 7 });   /* the bio lab's north wall, under the corridor's edge */
    R.ceil(7, 4, 9, 10, W1 + 3.2, FIB, 0xe8ecee, { gain: 1.18 });
    /* THE RANGE: the psychic training hall, white panels, its gallery a level up on three sides */
    wall('v', 13, 2, 10, RANGEW, ON(8.75, { doors: [[2.5, 'leaf_security', 1]] }));
    wall('v', 21, 2, 10, RANGEW, ON(8.75, { doors: [[6.5, 'leaf_security']] })); wall('u', 10, 13, 21, RANGEW, ON(8.75, { doors: [[15.5, 'leaf_office']] }));
    const G = W1 + 3.5;   // the gallery: 8.75 m
    R.deck(13, 2, 21, 3, G, GRILL); R.deck(13, 3, 14, 7, G, GRILL); R.deck(20, 3, 21, 7, G, GRILL);
    R.stair(13.5, 9, 13.5, 7, 1, W1, G, 'steel'); R.stair(20.5, 9, 20.5, 7, 1, W1, G, 'steel');
    R.guard('u', 3, 14, 20, G, 0xc8ccd2); R.guard('v', 14, 3, 6, G, 0xc8ccd2); R.guard('v', 20, 3, 6, G, 0xc8ccd2);   /* the gaps at v 6..7 = THE LEDGES */
    /* CARDS A + CARDS B (a sender, a receiver: as far apart as the wing allows), the back lobby down to Corridor Five */
    wall('u', 4, 21, 23, DREAM, { h: 3.5, doors: [[22.5, 'leaf_office']] }); wall('u', 8, 21, 23, DREAM, { h: 3.5, doors: [[22.5, 'leaf_office']] });
    R.ceil(21, 2, 23, 4, 3.5, FIB, 0xe8ecee, { gain: 1.18 }); R.ceil(21, 8, 23, 10, 3.5, FIB, 0xe8ecee, { gain: 1.18 });
    /* PREP + THE STORE, low rooms off the Range and the south corridor */
    wall('v', 13, 10, 12, DREAM, ON(7, { doors: [[10.5, 'leaf_office']] })); wall('v', 17, 10, 12, DREAM, ON(W1 + 3.5, { doors: [[11.5, 'leaf_office']] }));
    R.ceil(13, 10, 20, 12, W1 + 3.5, FIB, 0xe8ecee, { gain: 1.18 });
    /* THE LABS (the floor of the room, 3.5 m): the bio lab behind glass, Specimens through it, the autopsy theatre behind a window, the cold store */
    wall('v', 8, 12, 17, LABW, { h: 5.25, doors: [[14.5, 'leaf_glass']] }); wall('v', 4, 12, 17, LABW, { h: 5.25, doors: [[14.5, 'leaf_office']] });
    R.pane('u', 17, 4, 8, { h: 3.2, doors: [[5.5, 'leaf_glass']] }); wall('u', 17, 4, 8, LABW, { y0: 3.2, h: 2.05, walk: false });
    wall('u', 20, 7, 8, LABW, { h: 5.25 }); window('u', 20, 8, 12, LABW, 0, 5.25);
    wall('v', 7, 20, 24, LABW, { h: 5.25, doors: [[21.5, 'leaf_hospital']] });
    wall('v', 4, 20, 23, LABW, { h: 5.25, doors: [[21.5, 'leaf_vault']] }); wall('u', 23, 1, 4, LABW, { h: 5.25 }); R.ceil(1, 20, 4, 23, 3.0, U('MetalSubwayGrill2a'), 0xb8c0c8);
    R.ceil(1, 12, 8, 17, 3.4, FIB, 0xe8ecee, { gain: 1.18 }); R.ceil(7, 20, 12, 24, 4.2, FIB, 0xe8ecee, { gain: 1.18 });

    /* ── THE DRESSING (THE LISTS: docs/plans/world-polish/thread8/FITS_THE_DUMB.md) ── */
    const y1 = 0.78;   // a table top
    /* THE WARD: six sleepers, each with its EEG; the dream screen on the north wall (the Astral way) */
    for (const [u, v] of [[1, 4], [3, 4], [5, 4], [1, 7], [3, 7], [5, 7]]) { R.B('hospital_bed', u, v, 0); R.B('eeg_rack', u, v + 1, 0); }
    R.B('dream_screen', 4, 2, 0); R.dec('privacy_screen', 2.6, 6.4, 90); R.dec('iv_stand', 2.3, 4.3); R.dec('iv_stand', 6.4, 7.4); R.dec('lava_lamp_floor', 1.3, 2.4);
    R.hung('wall_clock', 6.6, 2.05, 0, 2.7); R.hung('security_camera', 6.9, 9.9, 225, 3.4); R.sign('QUIET PLEASE', 3.5, 9.92, W1 + 2.9, 3.2, 0.5, 180, '#23262b', '#e8f4ee');
    /* TRACES: the night's traces, read through the window */
    R.B('tanker_desk', 8, 5, 270); R.dec('computer_chair_grey', 7.6, 5.5, 90); R.dec('reel_to_reel', 8.6, 4.4, 270, { y: y1 }); R.hung('monitor_stack', 8.95, 6.5, 270, 1.4); R.dec('clipboard_flat', 8.4, 5.6, 20, { y: y1 });
    /* THE DOCTOR */
    R.B('exec_desk', 8, 8, 270); R.dec('exec_chair', 7.5, 8.5, 90); R.hung('filing_cabinet', 8.75, 9.8, 270, 0); R.dec('desk_lamp', 8.3, 8.2, 0, { y: y1 }); R.dec('manila_folders', 8.5, 8.7, 0, { y: y1 });
    /* THE TANKS: four float tanks in the wet room a level down */
    for (const [u, v, f] of [[9, 6, 0], [9, 7, 0], [12, 6, 180], [12, 7, 180]]) R.B('iso_tank', u, v, f === 0 ? 90 : 270);
    R.dec('floor_drain', 10.5, 6.5); R.dec('floor_drain', 11.5, 7.5); R.hung('hose_rack', 10.5, 8.95, 180, 1.2); R.dec('wet_floor_sign', 11.6, 5.4, 30); R.dec('laundry_cart', 10.3, 8.3, 90);
    /* THE RANGE: THE OBJECT on its table, the chairs in a ring facing it, the cameras on the gallery */
    R.B('steel_table', 16, 5, 0); R.B('floating_orb', 17, 5, 0); R.B('steel_table', 17, 6, 0); R.dec('psx_spoon_mp_1', 16.4, 5.4, 30, { y: y1 }); R.dec('psx_spoon_mp_1', 16.6, 5.6, 110, { y: y1 }); R.dec('psx_spoon_mp_1', 17.4, 6.5, 70, { y: y1 });
    for (const [u, v, f] of [[15.5, 4, 135], [18.5, 4, 225], [15.2, 6.9, 45], [18.8, 7, 315], [17, 8.4, 0]]) R.dec('molded_chair', u, v, f);
    R.B('egg_chair', 15, 8, 30); R.hung('chalkboard', 17, 2.05, 0, 1.5); R.dec('studio_light', 14.6, 4.2, 135); R.dec('studio_light', 19.4, 8.6, 315);
    for (const [u, v, f] of [[15, 2.3], [18.5, 2.3], [13.4, 5]]) R.dec('film_camera', u, v, 160, { y: G });
    R.dec('molded_chair', 19.5, 2.5, 200, { y: G }); R.dec('molded_chair', 16.5, 2.5, 180, { y: G }); R.dec('clipboard_flat', 17.5, 2.4, 0, { y: G });
    R.sign('THE RANGE', 17, 9.92, W1 + 2.7, 3.4, 0.6, 180, '#23262b', '#f4f6f8', 'stencil');
    /* CARDS A + CARDS B */
    for (const v of [2, 8]) { R.B('steel_table', 21, v + 0.0, 90); R.dec('molded_chair', 21.5, v + 1.1, 0); R.dec('crt_terminal', 22.4, v + 0.4, 270, { y: y1 }); R.hung('security_camera', 22.9, v + 0.1, 225, 2.9); }
    R.dec('privacy_screen', 22.4, 9.5, 0); R.hung('notice_board', 21.05, 4.6, 90, 1.5);
    /* PREP + THE STORE */
    R.B('hospital_bed', 13, 11, 90); R.dec('iv_stand', 14.2, 10.3); R.hung('office_locker', 16.8, 10.5, 270, 0); R.hung('sink_row', 15, 11.95, 180, 0); R.dec('psx_syringe_mp_1', 13.6, 11.2, 30, { y: 0.66 });
    R.B('psx_shelf_mp_3', 19, 10, 270); R.B('psx_shelf_mp_3', 19, 11, 270); R.dec('cardboard_boxes', 17.6, 11.4, 20); R.dec('psx_cardboard_box_1', 18, 10.4, 50);
    /* THE LOBBY + THE SOUTH CORRIDOR */
    R.sign('DREAM RESEARCH', 9.9, 2.05, W1 + 2.6, 3.8, 0.55, 0, '#18302a', '#e8f4ee', 'stencil'); R.hung('water_cooler', 12.75, 3.4, 270, 0); R.dec('molded_chair', 10.6, 2.4, 0); R.dec('molded_chair', 11.4, 2.4, 0);
    R.dec('wheelchair', 6, 11.4, 260); R.dec('stretcher', 11.4, 10.6, 90); R.hung('exit_sign', 6, 11.95, 180, 2.6); R.hung('fire_extinguisher', 5.05, 10.5, 90, 1.0);
    /* THE LABS: the bio lab (two hoods, the benches, the glass, the microscopes), Specimens, the autopsy theatre, the cold store */
    R.hung('fume_hood', 4.4, 12.25, 0, 0); R.hung('fume_hood', 6.4, 12.25, 0, 0);
    R.B('ebd_dinerscene_steel_table', 5, 14, 90); R.B('ebd_dinerscene_steel_table', 6, 14, 90); R.dec('lab_glassware', 5.5, 14.5, 0, { y: 0.9 }); R.dec('microscope', 6.4, 14.4, 200, { y: 0.9 }); R.dec('microscope', 5.6, 15.1, 20, { y: 0.9 });
    R.dec('lab_glassware', 7.6, 15.5, 270, { y: 0 }); R.dec('computer_chair_grey', 4.8, 15.4, 0); R.dec('computer_chair_grey', 6.6, 15.4, 0); R.hung('gas_cylinder_rack', 7.75, 12.8, 270, 0);
    for (const v of [12, 13, 14, 15]) R.B(v % 2 ? 'psx_shelf_mp_2' : 'specimen_shelf', 1, v, 90); R.B('museum_vitrine', 3, 13, 270); R.B('bird_cage', 3, 15, 270); R.dec('rat', 2.3, 16.4, 120); R.dec('rat', 2.6, 16.6, 200);
    R.B('autopsy_table', 9, 22, 0); R.dec('anatomy_skeleton', 11.4, 20.6, 200); R.dec('item_scalpel', 9.6, 22.3, 40, { y: 0.92 }); R.dec('studio_light', 8.2, 21.4, 120); R.dec('iv_stand', 10.4, 22.6);
    R.dec('hw_body', 11.2, 23.3, 90); R.dec('molded_chair', 8.6, 23.6, 0); R.dec('floor_stain', 9.6, 22.8, 30);
    R.B('psx_shelf_mp_4_1', 1, 20, 90); R.B('psx_shelf_mp_4_1', 1, 21, 90); R.dec('meat_hook', 2.6, 20.4, 0, { y: 2.2 }); R.dec('meat_hook', 3.3, 20.4, 0, { y: 2.2 }); R.dec('hw_body', 2.5, 22.4, 0);
    R.dec('hazmat_suit', 9.3, 17.3, 160); R.dec('hazmat_suit', 10.1, 17.3, 200); R.hung('notice_board', 11.95, 18, 270, 1.5); R.hung('keypad', 7.95, 21, 90, 1.3); R.dec('stretcher', 5.4, 22.6, 0);
    R.hung('radiation_sign', 3.95, 22.4, 270, 1.8); R.hung('exit_sign', 8.5, 14.05, 0, 2.6);
    /* the signs */
    const up = (w, u, v, ry, wd) => R.sign(w, u, v, W1 + 2.42, wd || Math.max(0.9, w.length * 0.13), 0.24, ry, '#f0f0f0', '#23262b');   // a door plate on the Wing
    up('THE WARD', 7.05, 3.4, -90, 1.4); up('TRACES', 7.5, 3.95, 180); up('DOCTOR', 7.5, 10.05, 0); R.sign('THE TANKS', 11, 8.92, 2.6, 2.4, 0.5, 180, '#18302a', '#e8f4ee', 'stencil');
    up('THE RANGE', 12.95, 3.3, 90, 1.5); R.label('CARDS A', 22.5, 4.05, 0); R.label('CARDS B', 22.5, 7.95, 180); up('PREP', 12.95, 11.3, 90); up('STORE', 16.95, 10.6, 90);
    R.label('BIO LAB', 5.5, 17.05, 0); R.label('SPECIMENS', 4.05, 14.5, -90, 1.5); R.label('AUTOPSY', 6.95, 21.5, 90, 1.3); R.label('COLD STORE', 4.05, 21.5, -90, 1.6);
    R.sign('THE LABS', 10, 17.05, 3.0, 2.4, 0.5, 0, '#18302a', '#e8f4ee', 'stencil');
    /* the drawn lamps (each one lights its room since the rebuild, 2026-12-24) */
    for (const q of [[3.5, 5], [3.5, 8], [10, 3], [8, 5.5], [8, 8.5], [8, 11], [12, 11]]) R.lamp(q[0], q[1], W1 + (q[0] === 8 && q[1] < 10 ? 3.15 : 5.1), undefined, { i: 0.45, dist: 10 });
    for (const q of [[15.5, 4.5], [18.5, 4.5], [15.5, 7.5], [18.5, 7.5]]) R.lamp(q[0], q[1], 8.6, undefined, { i: 0.45, dist: 10 });
    for (const q of [[5.5, 14], [2, 14], [9.5, 18], [5.5, 18.5], [9.5, 22], [5.5, 21.5], [2.5, 21.5], [9.5, 15]]) R.lamp(q[0], q[1], q[1] > 19 && q[0] > 7 ? 4.15 : q[1] > 19 && q[0] < 4 ? 2.95 : 3.35, undefined, { i: 0.45, dist: 10 });
    /* the people (the old rooms' own lines) */
    R.who('telepath', 4, 6.5, 180, ctx.sayOf(O.dreamlab, 'telepath', 0)); R.who('dreameater', 2.5, 9.4, 60, ctx.sayOf(O.dreamlab, 'dreameater'));
    R.who('telepath', 16.5, 7.5, 0, ctx.sayOf(O.dreamlab, 'telepath', 1)); R.who('professor', 6.5, 16.3, 0);
    R.done();
    for (let x = 19; x <= 24; x++) for (const y of [26, 27]) ctx.paint('P01-02', x - 12, y - 24, x - 11, y - 23, U('RubberNonSlip3a'));
    ctx.paint('P01-02', 5, 10, 13, 12, U('RubberNonSlip3a')); ctx.paint('P01-02', 8, 12, 11, 20, U('RubberNonSlip3a')); ctx.paint('P01-02', 4, 17, 8, 24, U('RubberNonSlip3a')); ctx.paint('P01-02', 1, 23, 4, 24, U('RubberNonSlip3a'));
    ctx.paint('P01-02', 21, 4, 24, 8, U('RubberNonSlip3a'));

    /* ── CLONE RESEARCH: u = x − 12, v = y − 48, heights over 0 (the vats' floor) ── */
    const V = ctx.room('P01-04', 0, 0, 25, 12, 'clone'), GY = 3.5;
    ctx.feat({ k: 'plateau', x: ctx.r2((V.X(1) + V.X(4)) / 2), z: ctx.r2((V.Z(0) - 1 + V.Z(2)) / 2), w: 3 * C, d: 2 * C + 1, h: GY, edge: 0.05 });     // the landing at the Labs' level
    ctx.feat({ k: 'plateau', x: ctx.r2((V.X(15) + V.X(19)) / 2), z: ctx.r2((V.Z(6) + V.Z(10)) / 2), w: 4 * C - 0.1, d: 4 * C - 0.1, h: GY, edge: 0.05 });   // CONTROL
    /* THE GANTRY: down the hall from the landing, along it, through the wall into Disposal, to Control's door */
    V.deck(2, 2, 4, 7, GY, GRILL); V.deck(2, 5, 10, 7, GY, GRILL); V.deck(8, 7, 15, 9, GY, GRILL);
    V.stair(2.5, 9, 2.5, 7, 1, 0, GY, 'steel'); V.stair(21, 7.5, 19, 7.5, 1, 0, GY, 'steel');
    const GR = 0x4a6080;
    V.guard('u', 2, 1, 2, GY, GR); V.guard('v', 2, 2, 7, GY, GR); V.guard('v', 4, 2, 5, GY, GR); V.guard('u', 5, 4, 10, GY, GR); V.guard('v', 10, 5, 7, GY, GR);
    V.guard('u', 7, 3, 6, GY, GR); /* the gap u 6..8 = A LEDGE down to the vats */ V.guard('u', 7, 10, 11, GY, GR); V.guard('v', 8, 7, 9, GY, GR); V.guard('u', 9, 8, 11, GY, GR);
    V.guard('u', 7, 13, 15, GY, GR); V.guard('u', 9, 14, 15, GY, GR);   /* the gap at u 13 = a ledge into Disposal */
    /* CONTROL: glass over the plant floor */
    V.pane('u', 6, 15, 19, { y0: GY, h: 2.6 }); V.wall('u', 6, 15, 19, Object.assign({}, CTRLW, { y0: GY + 2.6, h: 2.0, walk: false }));
    V.wall('v', 15, 6, 10, Object.assign({}, CTRLW, { y0: GY, h: 4.6, doors: [[7.5, 'leaf_glass']] })); V.wall('v', 19, 6, 10, Object.assign({}, CTRLW, { y0: GY, h: 4.6, doors: [[7.5, 'none']] }));
    V.wall('u', 10, 15, 19, Object.assign({}, CTRLW, { y0: GY, h: 4.6 })); V.ceil(15, 6, 19, 10, GY + 4.6, U('MetalPanelPainted2a'), 0x8a96a0);
    /* the back door to the Stair's store room (Sub-Level 7) */
    V.wall('v', 23, 3, 4, Object.assign({}, CTRLW, { h: 3.5, doors: [[3.5, 'leaf_office']] })); V.label('SERVICE', 22.95, 3.5, 90);
    /* THE VAT HALL (2026-12-24): thirteen tall vats, a square each, five north of the gantry and eight south of it, and nearly no other light */
    [[3, [5, 6, 7, 8, 9]], [8, [3, 4, 5, 6, 7]], [10, [4, 5, 6]]].forEach(q => q[1].forEach((u, i) => { const v = q[0]; V.dec('dumb_vat', u + 0.5, v + 0.5, [0, 180, 90, 270][(u + v) % 4], { noBlock: true }); V.solid(u, v, 1, 1, 4.6);
        V.cyl(u + 0.5, v + 0.5, 4.6, 0.3, 4.1, U('MetalConduit2a'), 0xa0aab0, { gain: 1.5, uv: 1.75 }); V.light(u + 0.5, v + (v > 9 ? 0.1 : 0.95), 2.4, 0x58ffb0, i % 2 ? 0.75 : 0.95, 7.5); }));
    for (const v of [3.5, 8.5]) { V.part({ s: 'sweep', p: [V.X(6), 7.3, V.Z(v)], prof: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => [ctx.r2(Math.cos(k * Math.PI / 4) * 0.35), ctx.r2(Math.sin(k * Math.PI / 4) * 0.35)]), path: [[-17, 0, 0, 1], [17, 0, 0, 1]], key: U('MetalPipePainted4a'), tint: 0xffffff, gain: 1.6, uv: 1.75, ds: true }); }
    V.strip(3, 1, 7.6, 'u', 0xffe0b0, { i: 0.9, dist: 11 }); V.strip(12, 8, 7.6, 'u', 0xffe0b0, { i: 0.7, dist: 10 }); V.strip(1.5, 7, 7.6, 'v', 0xffb070, { i: 0.6, dist: 9 });
    V.B('iso_tank', 1, 9, 90); V.B('centrifugal_pump', 1, 6, 90); V.B('centrifugal_pump', 9, 9, 0); V.hung('gauge_board', 1.05, 4.5, 90, 1.4); V.dec('valve_wheel', 1.1, 7.5, 90, { y: 1.2 });
    V.dec('chain_hoist', 7.5, 3.7, 0, { y: 6.5 }); V.dec('radiation_drum', 2.5, 10.4, 30); V.dec('radiation_drum', 1.4, 10.5, 80); V.hung('pipe_run', 5.5, 10.95, 180, 2.6); V.dec('hose_rack', 10.8, 3.5, 270);
    V.B('steel_table', 10, 9, 270); V.dec('clipboard_flat', 10.5, 9.4, 20, { y: 0.78 }); V.dec('psx_dosimeter_1', 10.6, 9.7, 0, { y: 0.78 }); V.dec('security_camera', 1.2, 2.2, 135, { y: 5.5 });
    V.sign('CLONE RESEARCH', 3.0, 2.05, GY + 2.2, 3.6, 0.55, 0, '#bcd4ff', '#18202c', 'stencil'); V.label('THE VAT HALL', 6.5, 2.05, 0, 1.9);
    /* DISPOSAL: the furnace, the chute, the conveyor to it, BATCH 12 on its cots, the other one */
    V.B('door_furnace', 22, 6, 270); V.B('garbage_chute', 22, 4, 270); V.B('conveyor', 19, 9, 90); V.B('conveyor', 20, 9, 90);
    V.hung('radiation_sign', 22.95, 8.5, 270, 1.7); V.dec('warning_tape', 21.2, 6.5, 0); V.hung('evac_button', 22.95, 9.5, 270, 1.3); V.dec('floor_stain', 20.5, 6.6, 0);
    V.sign('BATCH 12', 17, 1.05, 3.0, 2.6, 0.6, 0, '#bcd4ff', '#18202c', 'stencil', 0.4); [14, 15, 16, 17, 18, 19].forEach(u => V.B('cot', u, 1, 0));
    V.dec('hazmat_suit', 13.4, 4.4, 90); V.dec('radiation_drum', 13.5, 9.5, 20); V.B('cardboard_boxes', 13, 3, 0); V.dec('stretcher', 16.4, 4.6, 90);
    /* CONTROL's desk */
    V.B('retro_control_panel', 16, 6, 0, { y: GY }); V.dec('monitor_stack', 17.5, 6.25, 0, { y: 1.2 }); V.dec('crt_terminal', 17.6, 6.6, 0, { y: GY + 0.78 }); V.dec('computer_chair_grey', 17.5, 7.4, 180, { y: GY });
    V.dec('clipboard_flat', 18.4, 8.6, 0, { y: GY }); V.label('CONTROL', 14.95, 8.4, 90);
    for (const q of [[17, 3], [20.5, 3], [21, 8.5]]) V.lamp(q[0], q[1], 8.0, 0xffd8a8, { i: 1.3, dist: 15 });
    V.lamp(17, 8, GY + 4.5);
    V.who('mad scientist', 6.5, 7.5, 180, ctx.sayOf(O.clonevats, 'mad scientist')); V.who('android', 20.5, 5.5, 270, ctx.sayOf(O.clonevats, 'android'));
    V.done();
    const cl = O.clonevats.n.find(n => n.clone); if (cl) ctx.npc.push({ x: V.X(16.5), z: V.Z(4.5), face: 90, clone: true, say: cl.say });
}

/* ════ THE INTERIORS + POLISH PASS (world polish thread 8, 2026-11-20, mondo: "go ahead and do interiors and polish"): Disposal's line to the
   incinerator, the floors' grime where it belongs (the Labs, the vats, Disposal), the Range's one real light (one of the base's last three). ════ */
function polishResearch(ctx) {
    const V = ctx.room('P01-04', 0, 0, 25, 12, 'clone2');   // u = x − 12, v = y − 48
    V.dec('laundry_cart', 15.5, 4.4, 90); V.dec('hazmat_suit', 13.4, 6.2, 90); V.dec('scba_rack', 13.35, 9.0, 90); V.dec('hw_body', 21.0, 3.0, 90); V.dec('stretcher', 19.5, 3.6, 0);
    V.dec('psx_metal_barrel_mp_1', 22.4, 9.4, 0); V.dec('psx_metal_barrel_mp_1', 21.8, 10.4, 40); V.dec('wet_floor_sign', 18.8, 6.4, 20); V.dec('floor_drain', 19.5, 5.5);
    V.box(21.35, 6.5, 0.02, 0.9, 0.04, 1.8, null, 0xff4020, { glow: 1 }); V.sign('INCINERATOR', 22.94, 4.9, 3.7, 2.4, 0.4, 90, '#ff8040', '#1a0c08', 'stencil');
    for (const q of [[18.5, 1.2], [19.5, 1.2]]) V.dec('iv_stand', q[0], q[1] + 0.4); V.hung('wall_clock', 13.05, 2.5, 90, 2.8);
    V.done();
    const R2 = ctx.room('P01-02', 0, 0, 24, 24, 'research2'); R2.done();   // THE RANGE's real light
    for (const g of [['puddle', 'P01-04', 6, 4], ['puddle', 'P01-04', 9, 9], ['oil', 'P01-04', 2, 6], ['grime', 'P01-04', 4, 10], ['blood', 'P02-04', 8, 6], ['scorch', 'P02-04', 9, 6], ['grime', 'P02-04', 3, 9], ['blood', 'P02-04', 5, 2],
        ['grime', 'P01-03', 8, 6], ['puddle', 'P01-03', 2, 9], ['blood', 'P01-03', 8, 9]]) ctx.grime(g[0], g[1], g[2], g[3], 1.2);
}

/* ════ CLASSROOM 7 (2026-12-01, mondo's OK: "a room set up to look like a normal classroom for psychic students"; the plan:
   /mnt/project-files/dumb-psychic-classroom/plan.png). A block of the White Rooms' plot (P02-01, squares 30..35 by 12..23, level 2) and one
   square of the Range's (P02-02, 35 by 24..28): the way down to the Dream Wing's back lobby, flat. Room frame: u = x − 30, v = y − 12.
   THE BOOTH v 0..3 (dim, the men behind the mirror) · CLASSROOM 7 u 0..5 v 3..9 (the board and the one-way mirror on its north wall) ·
   THE STAFF PASSAGE u 5..6 v 3..9 (hall to booth) · THE SCHOOL HALL v 9..12 · the front door at u 5.5 on v 12. Lore (the board): the
   Telepath twins (Escapees, they hate the Mad Scientist) at their desks; the MIC flies its craft with psychics (Roswell); the Psychic
   Experiments event. A normal school on purpose: nothing in it says D.U.M.B. but the mirror. ════ */
const CLS = { key: U('PlasterWallPainted1a'), tint: 0xeadfbe, gain: 1.9 }, BOOTHW = { key: U('MetalPanelPainted2a'), tint: 0x5c646e, gain: 1.6 }, WOOD = 'wood_planks';
/* the room's own furniture = THE JAPANESE SCHOOL PACK (mondo's drop 12-01, PR #2857, catalogue group 'Japanese School pack'; a seat faces the way its user looks) */
const PUPIL = 'jsch_desk_set', TEACHER = 'jsch_podium', RECORDER = 'jsch_tape_recorder';
function classroom(ctx) {
    const { C } = ctx, R = ctx.room('P02-01', 6, 0, 6, 12, 'classroom'), y1 = 0.78, H = 3.4;
    const wall = (axis, at, a, b, look, o) => R.wall(axis, at, a, b, Object.assign({}, look, o || {}));
    /* the walls: the booth's (the board's half solid, the mirror's half glass between a sill and a head), the passage's, the hall's */
    wall('u', 3, 0, 2, CLS);
    wall('u', 3, 2, 5, CLS, { h: 0.9 }); R.pane('u', 3, 2, 5, { y0: 0.9, h: 1.8, tint: 0xb8c4cc, frame: 0x8a7a5a }); wall('u', 3, 2, 5, CLS, { y0: 2.7, h: 0.8, walk: false });
    wall('u', 3, 5, 6, BOOTHW, { doors: [[5.5, 'leaf_office']] });
    wall('v', 5, 3, 9, CLS);
    wall('u', 7, 2, 5, CLS, { doors: [[3.5, 'leaf_office']] });   // ONE door (mondo's GATE room, 12-04: the door on the wall across from the PCs)
    wall('v', 2, 3, 7, CLS);   // SMALLER + COSIER (mondo 12-04): the class is 3 x 4 squares (u 2..5, v 3..7), the school hall takes the rest, an L round it
    wall('u', 9, 5, 6, CLS, { doors: [[5.5, 'leaf_security']] });
    wall('u', 12, 5, 6, CLS, { doors: [[5.5, 'leaf_office', 1]] });
    R.ceil(0, 0, 6, 12, H, FIB, 0xf2ecdc, { gain: 1.9 });
    /* the school's own walls over the White Rooms' plaster: cream over a wood dado (the lining is the plot's), the booth dark */
    const skin = (u, v, w, d, y0, h, key, tint) => R.box(u, v, y0, w, h, d, key, tint, { gain: 1.7 });
    skin(0.02, 6, 0.04, 6 * C, 0, H, U('PlasterWallPainted1a'), 0xeadfbe); skin(0.03, 6, 0.05, 6 * C, 0, 1.0, WOOD, 0x8a6a48);           // the classroom + the hall, west
    skin(0.02, 1.5, 0.04, 3 * C, 0, H, BOOTHW.key, 0x4a5058); skin(3, 0.02, 6 * C, H, 0, H, BOOTHW.key, 0x4a5058);                         // the booth, west + north
    skin(5.98, 1.5, 0.04, 3 * C, 0, H, BOOTHW.key, 0x4a5058);
    skin(1, 2.94, 2 * C, 0.04, 0, H, BOOTHW.key, 0x4a5058); skin(3.5, 2.94, 3 * C, 0.04, 0, 0.9, BOOTHW.key, 0x4a5058); skin(3.5, 2.94, 3 * C, 0.04, 2.7, H - 2.7, BOOTHW.key, 0x4a5058);   // the booth's side of the mirror wall
    skin(5.98, 10.5, 0.04, 3 * C, 0, H, U('PlasterWallPainted1a'), 0xeadfbe); skin(5.97, 10.5, 0.05, 3 * C, 0, 1.0, WOOD, 0x8a6a48);      // the hall, east
    skin(2.5, 11.98, 5 * C, 0.04, 0, H, U('PlasterWallPainted1a'), 0xeadfbe); skin(2.5, 11.97, 5 * C, 0.05, 0, 1.0, WOOD, 0x8a6a48);      // the hall, south
    for (const [u, v, w, d] of [[2.5, 3.08, 5 * C, 0.05], [3.5, 6.92, 3 * C, 0.05], [3.5, 7.08, 3 * C, 0.05], [4.92, 6, 0.05, 6 * C], [2.08, 5, 0.05, 4 * C], [1.92, 5, 0.05, 4 * C]]) skin(u, v, w, d, 0, 1.0, WOOD, 0x8a6a48);   // the classroom's dado
    /* ── CLASSROOM 7 = MONDO'S GATE CLASSROOM (2026-12-04, his drawing `/mnt/project-files/gate-classroom/layout.png`, turned a quarter so his
       door wall is the hall's: his LEFT wall = north (the PC station under the mirror), his TOP wall = east (the waist-high cupboards, the
       posters over them), his BOTTOM wall = west (the white sheet, the FRONT of the class), his RIGHT wall = south (the one door). The pupils
       look WEST at the sheet. Round 2 (his word: "make the room smaller/cozier"): 10.5 x 14 m, u 2..5 by v 3..7; no blackboard (his drawing
       has none: the lesson is on the transparency). ── */
    R.hung('jsch_intercom', 2.4, 3.07, 0, 2.95);
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach((ch, i) => { const cols = ['#d84a3a', '#3a7ad8', '#e0a830', '#3aa860', '#9a4ad0'];
        R.sign(ch, 4.9, 3.2 + i * 0.145, 2.95, 0.42, 0.42, 90, '#ffffff', cols[i % 5], 'bungee'); });
    /* THE TEACHER'S DESK, bottom left of his drawing: the north-west corner, by the sheet */
    R.dec('tanker_desk', 2.75, 3.95, 0); R.dec('computer_chair_grey', 2.75, 3.58, 0); R.dec('jsch_pointer', 2.2, 3.3, 20); R.dec('bird_cage', 2.3, 3.45, 200);
    R.dec(RECORDER, 2.55, 3.95, 10, { y: y1 });   // THE TAPE RECORDER (mondo 12-01: "put the tape recorder in the classroom"): every lesson is taped
    R.dec('clipboard_flat', 2.85, 3.92, 350, { y: y1 }); R.dec('desk_lamp', 2.9, 4.0, 200, { y: y1 }); R.dec('psx_book_mp_3', 2.68, 4.03, 30, { y: y1 });
    /* THE PC STATION, his left wall: three beige computers on two lab tables under the mirror, a chair at each (the sitter looks at the screen) */
    for (const u of [3.75, 4.29]) R.dec('school_pc_table', u, 3.17, 0, { floor: true, noSeat: true });
    [3.66, 4.02, 4.38].forEach((u, i) => { R.dec('home_pc_02', u, 3.14, 180, { y: 0.76, floor: true, noSeat: true }); R.dec('home_pc_monitor_02', u, 3.14, 180, { y: 0.98, floor: true, noSeat: true });
        R.dec('home_pc_keyboard_01', u - 0.01, 3.235, 180, { y: 0.76, floor: true, noSeat: true }); R.dec('home_pc_mouse', u + 0.08, 3.235, 180, { y: 0.76, floor: true, noSeat: true }); R.dec('jsch_chair', u, 3.45, [355, 0, 10][i]); });
    /* THE OVERHEAD PROJECTOR on its cart in the middle, and THE WHITE SHEET tacked to the front wall, today's transparency thrown on it */
    R.dec('decor_av_cart', 2.8, 5.2, 270); R.dec('overhead_projector', 2.8, 5.2, 270, { y: 1.1 });
    R.dec('projector_sheet', 2.12, 5.2, 90, { y: 0.95, floor: true, noSeat: true });
    R.box(2.144, 5.2, 1.05, 0.01, 1.75, 2.1, null, 0xfff4d6, { glow: 0.55 });   // the lamp's square of light on the sheet, the transparency's words in it
    R.sign('WHAT CARD AM I THINKING OF?', 2.15, 5.2, 2.25, 1.9, 0.26, -90, '#3a3a44', '', 'dot');
    R.sign('CIRCLE  CROSS  WAVES  SQUARE  STAR', 2.15, 5.2, 1.6, 1.9, 0.2, -90, '#4a4a56', '', 'dot');
    /* THE CUPBOARDS, his top wall: six waist-high ones along the east wall, books and games in them, things on top, the posters over them */
    for (let i = 0; i < 6; i++) R.dec('gate_cupboard', 4.85, 4.0 + i * 0.5, 270);
    R.dec('board_game_stack', 4.85, 3.95, 250, { y: 0.95 }); R.dec('home_map_globe_base', 4.85, 4.5, 250, { y: 0.95 }); R.dec('chess_set_game', 4.84, 5.0, 270, { y: 0.95 });
    R.dec('psx_book_mp_3', 4.86, 5.4, 20, { y: 0.95 }); R.dec('psx_open_book_mp_1', 4.84, 5.6, 260, { y: 0.95 }); R.dec('board_game_stack', 4.85, 6.05, 290, { y: 0.95 }); R.dec('psx_toy_brick_1_1', 4.84, 6.45, 40, { y: 0.95 }); R.dec('psx_toy_brick_1_3', 4.87, 6.55, 10, { y: 0.95 });
    ['hang', 'solar', 'read', 'map', 'pyramid', 'think'].forEach((k, i) => R.dec('gate_poster_' + k, 4.915, 4.0 + i * 0.5, 270, { y: 1.5, floor: true, noSeat: true }));
    /* the pupils (he left them to us): twelve desks in three rows of four, close together, looking at the sheet, the projector before them */
    for (const u of [3.4, 3.9, 4.4]) for (const v of [4.3, 4.9, 5.5, 6.1]) R.dec(PUPIL, u, v, 270);
    for (const [u, v, f] of [[3.35, 4.3, 280], [3.85, 4.9, 260], [3.35, 5.5, 270], [4.35, 6.1, 290], [3.85, 6.1, 270]]) R.dec('jsch_notebook', u, v, f, { y: 0.7 });
    /* BOOKS OR BOARD GAMES, his bottom right: the games shelves in the south-west corner, the reading rug before them, the class's tall cabinet */
    R.dec('gate_games_shelf', 2.2, 6.72, 90); R.dec('gate_games_shelf', 2.2, 6.36, 90); R.dec('board_game_stack', 2.2, 6.72, 100, { y: 1.25 });
    R.dec('jsch_cabinet', 2.2, 5.95, 90);
    R.dec('rug_round', 2.85, 6.45); R.dec('psx_toy_brick_1', 3.05, 6.7, 20); R.dec('psx_toy_brick_1_2', 2.95, 6.25, 70); R.dec('psx_open_book_mp_1', 2.7, 6.65, 200);
    /* the south wall: the cubbies with the bags, the clock over the door */
    R.dec('jsch_cubby', 4.35, 6.82, 180); R.dec('jsch_bag', 4.1, 6.62, 160); R.dec('jsch_bag', 4.55, 6.66, 200);
    R.hung('jsch_clock', 3.5, 6.95, 180, 2.85);
    R.sign('GOLD STARS', 2.09, 3.6, 2.0, 1.4, 0.3, -90, '#ffffff', '#3a7ad8', 'bungee');
    /* ── THE BOOTH: dim, the long desk at the glass, the camera on its tripod, a file on every pupil ── */
    R.B('tanker_desk', 3, 2, 180); R.B('tanker_desk', 2, 2, 180); R.dec('computer_chair_grey', 2.5, 1.55, 0); R.dec('computer_chair_grey', 3.6, 1.55, 0);
    R.dec('clipboard_flat', 2.4, 2.45, 10, { y: y1 }); R.dec('manila_folders', 3.2, 2.5, 350, { y: y1 }); R.dec('reel_to_reel', 3.75, 2.55, 0, { y: y1 }); R.dec('desk_lamp', 2.1, 2.6, 0, { y: y1 });
    R.dec('film_camera', 4.6, 2.55, 0); R.B('monitor_stack', 0, 1, 90);
    for (const u of [0.3, 0.8, 1.3]) R.dec('filing_cabinet', u, 0.3, 0); R.dec('water_cooler', 5.6, 0.5, 270); R.hung('security_camera', 0.2, 0.2, 135, 3.1);
    /* ── THE STAFF PASSAGE + THE SCHOOL HALL ── */
    R.dec('mop_bucket', 5.5, 4.2, 0); R.hung('fire_extinguisher', 5.05, 7.5, 90, 1.0);
    for (let i = 0; i < 9; i++) R.dec('locker', 0.4 + i * 0.42, 11.75, 180);
    R.dec('drinking_fountain', 4.4, 11.75, 180); R.dec('metro_bench', 0.3, 10.5, 90); R.hung('notice_board', 2.6, 7.05, 0, 1.5); R.dec('trash_bin', 4.7, 7.4);
    R.hung('notice_board', 1, 3.05, 0, 1.5); R.dec('metro_bench', 0.3, 5, 90); R.dec('potted_plant', 1.7, 3.4);   // the hall's arm west of the class
    R.hung('wall_clock', 5.5, 9.05, 0, 2.85); R.dec('potted_plant', 5.6, 11.6);
    /* the plates */
    R.sign('CLASSROOM 7', 3.5, 7.06, 2.75, 2.2, 0.36, 0, '#ffffff', '#2a4a7a', 'bungee'); R.label('STAFF ONLY', 5.5, 9.05, 0, 1.3); R.label('OBSERVATION', 5.5, 3.05, 0, 1.5);
    /* the lamps (drawn: the base's ten real lights are taken): the class and the hall bright, the booth two, warm and low, so the glass
       reads as a mirror from the bright side */
    for (const q of [[2.9, 4.2], [4.2, 4.2], [2.9, 5.9], [4.2, 5.9], [1, 5], [1, 8.5], [3.5, 8.5], [1.5, 10.5], [4, 10.5], [5.5, 6]]) R.lamp(q[0], q[1], H - 0.02, undefined, { i: 0.3, dist: 9 });
    for (const q of [[1.5, 1.2], [4, 1.2]]) R.lamp(q[0], q[1], H - 0.02, 0x8a7050);
    /* the people: five, a small room (the Professor teaches; the twins; one man behind the glass; the class's tangram set) */
    R.who('professor', 3.0, 4.6, 90, ['“Again. Which card?” “The star.” “Good. And which card am I going to hold up next?”', '“Eyes on the sheet, not on the mirror. There is nothing in the mirror.”']);
    R.who('telepath', 3.65, 4.6, 270, ['“He says it is a normal school.” “Normal schools have windows.”', '“They are writing it down again.” “Writing what?” “Whatever you just thought.”']); ctx.npc[ctx.npc.length - 1].gender = 'male';
    R.who('telepath', 3.65, 5.2, 270, ['“Do not look at the mirror.” “Why?” “It looks back. Four of them, today.”', '“It is not a test. It is never a test.”']); ctx.npc[ctx.npc.length - 1].gender = 'female';
    R.who('men in black', 3.1, 1.6, 0, ['“Subject A guessed nine of ten.” “And B?” “B guessed what A would guess.”', '“You are not on the list.” “Which list?” “Exactly.”']);
    /* 🧩 THE TANGRAM (2026-12-02, mondo: "Want his home to be inside the DUMB class room (i remember playing with these things when i was
       in the gate program)"): the class's own tangram set, stood up in the reading corner by the toy bricks. No lines (mondo: "some
       characters dont need a backstory, they are just cool and self explanatory"). */
    R.who('tangram', 2.75, 6.1, 90);
    R.done();
    for (let u = 2; u < 5; u++) for (let v = 3; v < 7; v++) ctx.paint('P02-01', 6 + u, v, 7 + u, v + 1, U('TileLinoleum1a'));
    for (let u = 0; u < 6; u++) for (let v = 0; v < 3; v++) ctx.paint('P02-01', 6 + u, v, 7 + u, v + 1, U('RubberNonSlip3a'));
    /* ── THE WAY DOWN to the back lobby (P02-02, u = x − 35 + 0 · one square wide): Cards A's east side is closed by it ── */
    const P = ctx.room('P02-02', 11, 0, 1, 5, 'classpass');
    P.wall('v', 0, 2, 4, Object.assign({}, DREAM, { h: 3.5 }));
    P.ceil(0, 0, 1, 4, 3.4, FIB, 0xf2ecdc, { gain: 1.9 });
    P.sign('CLASSROOM 7', 0.5, 0.08, 2.75, 1.9, 0.32, 0, '#ffffff', '#2a4a7a', 'bungee'); P.hung('exit_sign', 0.5, 3.95, 180, 2.6);
    for (const v of [1, 3]) P.lamp(0.5, v, 3.38, undefined, { i: 0.3, dist: 8 });
    P.done();
}

/* ════ THE BARE INSIDES PASS (2026-12-28) ════ colour and a middle for the rooms that were a grey floor with a chair on it. The White Rooms stay
   white; only their lamps and one painted wall in the Dayroom changed. No wall, door, person or way moved. */
function bareInsides(ctx) {
    const SUN = [[0.9, 0.34, 0x1f7a86], [1.24, 0.34, 0x58c4b0], [1.58, 0.34, 0xffd27a], [1.92, 0.34, 0xff8f5a], [2.26, 0.34, 0xd84a72]], TWO = [[0.95, 0.3, 0x3aa890], [1.3, 0.12, 0xff9a60]], nb = { noBlock: true };
    /* THE DAYROOM: a painted sunrise to look at, the set on, the chairs turned to it */
    { const R = ctx.room('P01-01', 2, 0, 16, 12, 'white9');
      R.stripes('v', 5, 8, 12, 1, SUN); R.stripes('v', 12, 8, 10, -1, SUN); R.stripes('v', 12, 11, 12, -1, SUN); R.stripes('u', 8, 5, 8, 1, SUN); R.stripes('u', 8, 9, 12, 1, SUN);
      R.rings(10.4, 10.4, [[4.4, 0x1f7a86], [3.7, 0x58c4b0], [3.0, 0xffd27a], [2.3, 0xff8f5a], [1.6, 0xd84a72]]); R.light(10.5, 11.2, 1.6, 0x60e0ff, 1.5, 9); R.light(7, 10.4, 3.0, 0xff9a50, 1.8, 12); R.light(9, 9, 3.0, 0xff70a0, 1.3, 11); R.dec('lava_lamp_floor', 5.35, 10.6, 0, nb); R.dec('mushroom_lamp', 11.6, 8.5, 0, nb); R.dec('shag_rug', 7, 9.6, 0, nb); R.dec('board_game_stack', 8.5, 9.5, 20, Object.assign({ y: 0.74 }, nb));
      /* the cells' hall in the red of its status lamps, the quiet room in violet, the station in the green of its screens */
      for (const v of [1.5, 4.5, 7.2]) R.light(3.2, v, 2.6, 0xff5040, 0.9, 8); R.light(3.2, 9.6, 1.6, 0xb070ff, 1.7, 10); R.light(8, 5.4, 1.6, 0x60ffb0, 1.2, 9); R.light(14, 4.4, 2.0, 0x5090ff, 1.4, 9); R.light(13, 7.2, 2.4, 0x50e0d0, 1.2, 9); R.light(14.4, 10.3, 1.6, 0xffb060, 1.6, 9);
      R.dec('home_floor_lamp_02', 15.6, 9.4, 0, nb); R.dec('rug_office', 13.6, 10.6, 0, nb); R.done(); }
    /* THE LABS: a teal and orange line round the walls, green over the benches, blood red over the table, ice blue in the cold store */
    { const R = ctx.room('P01-02', 0, 0, 24, 24, 'labs9');
      R.stripes('v', 8, 12, 14, 1, TWO); R.stripes('v', 8, 15, 17, 1, TWO); R.stripes('v', 4, 12, 14, 1, TWO); R.stripes('v', 4, 15, 17, 1, TWO); R.stripes('v', 7, 20, 21, 1, TWO); R.stripes('v', 7, 22, 24, 1, TWO);
      R.light(6, 14.6, 2.6, 0x60ffa0, 1.6, 10); R.light(2.6, 14.6, 2.2, 0xa0ff50, 1.5, 9); R.light(9.5, 22.2, 2.6, 0xff4a40, 2.0, 10); R.light(2.5, 21.5, 2.0, 0x60b0ff, 2.0, 9); R.light(10, 18.6, 3.0, 0xffa860, 1.6, 13); R.light(5.5, 18.6, 3.0, 0x50d8d0, 1.5, 12); R.done(); }
}

module.exports = {
    look: { wall: U('TileSubway1a'), wallUv: [3.5, 3.5], tint: 0xd0d4d8, gain: 1.36, band: null, ceil: U('FibreCeilingTile1a'), ceilTint: 0xb8bcc0, light: 0xd8fff0, every: 8, litN: 1, lit: 0.35, beams: { step: 2, w: 0.3, h: 0.35, key: U('MetalPanelPainted1a'), tint: 0xa8b0b4 } },
    looks: { 'P01-01': WHITE, 'P02-01': WHITE, 'P01-04': Object.assign({}, CLONE, { light: null }), 'P02-04': CLONE, 'P02-02': { wall: U('MetalPanelPainted1a'), tint: 0xeef0f2, gain: 1.30, band: 0x50c0a0, ceil: U('FibreCeilingTile2a'), ceilTint: 0xc8ccd0, light: 0xf0fff8, every: 7, litN: 1, lit: 0.4, dado: { key: U('RubberNonSlip4a'), tint: 0xd0ffe8, h: 1.75 }, beams: { step: 2, w: 0.35, h: 0.5, key: U('MetalPanelPainted1a'), tint: 0xb0b8bc } } },
    build(ctx) {
                whiteRooms(ctx);
        research(ctx); polishResearch(ctx); classroom(ctx); bareInsides(ctx);
    },
};
