/* THE D.U.M.B., district C · COMMAND (7 plots east of the hub, 3.5 m up the Vault Gantry's stair).
   One thread a file (docs/notes/claims.md). Read by `node bake-dumb.js`; rules: docs/notes/areas-complexes.md "THE D.U.M.B. ON PLOTS".
   BRIEF: who runs it and who paid for it.
     THE VAULT GANTRY (P05-03): the head of the stair from the hub. The round vault door north = THE WAR ROOM; the hotel door south =
       the Bunker's PRIVATE LIFT ("He paid for the door. He did not pay for the level."). THE PRIVATE STAIR runs behind its east wall,
       from the War Room's south gallery to the Great Room.
     THE WAR ROOM: the Round Table (P05-02: "Round table." "Two tables." "Round enough."), the Big Board (P05-01, the landmark: it has
       always said DEFCON), the Projection Booth (P04-01: it projects the board, onto the board), the Comms Room (P04-02, label mine).
     THE BUNKER: the Great Room (P05-04: false windows, the loft) and the Pool with the Cellar (P04-04: THE SAFE).
   THE REBUILD (2026-12-24, mondo: "Build all of it"; plan + mock-ups /mnt/project-files/dumb-rebuild/): THE WAR ROOM is a hall of 10 x 13 squares behind
   a low dark anteroom, two console tiers a level up along its sides, the galleries two levels over them, a round table on 4 x 4 squares under
   a ring of light and a world map the size of the north wall. THE POOL is the owner's fake back yard: painted sky, lawn, the front of a house. */
'use strict';
const U = n => 'urban:' + n, MARBLE = U('TileMarble1a');
const BUNKER = { wall: U('PlasterWallPainted1a'), tint: 0xe8dcc8, gain: 2.2, band: null, ceil: U('WoodCladding1a'), ceilTint: 0xd8c0a0, light: null, dado: { key: U('WoodCladding2a'), tint: 0xffe8cc, h: 1.3 }, beams: { step: 2, w: 0.45, h: 0.55, key: U('WoodCladding2a'), tint: 0xe0c8a8, gain: 1.5 } };
const YARD = { wall: 'hq:dumb_sky', tint: 0xffffff, gain: 1.0, glow: 0.5, wallUv: [17.5, 5.25], band: null, ceil: 'hq:dumb_skytop', ceilTint: 0xffffff, ceilUv: [17.5, 17.5], ceilGlow: 0.45, light: null, beams: null };
const WAR = { wall: U('ConcretePrecast1a'), tint: 0x8c98a2, gain: 1.7, band: null, ceil: U('MetalWallRibbed1a'), ceilTint: 0x5a646c, light: null, dado: { key: U('MetalPanel1a'), tint: 0x9ab0a8, h: 1.6 }, ribs: { w: 0.8, t: 0.45, key: U('ConcretePanels3a'), tint: 0x98a4ac, gain: 1.7 }, beams: { step: 2, w: 0.5, h: 0.9, key: U('MetalBeams1a'), tint: 0x7a868e } };
module.exports = {
    look: { wall: U('ConcreteStriped1e'), tint: 0x9aa0a6, gain: 1.9, band: 0x30c060, ceil: U('FibreCeilingTile1b'), ceilTint: 0x6a7076, light: 0x9fc8ff, every: 9, litN: 1, dado: { key: U('MetalPanel1a'), tint: 0x9ab0a8, h: 1.2 }, beams: { step: 2, w: 0.3, h: 0.4, key: U('MetalBeams1a'), tint: 0x8a949c } },
    looks: { 'P04-01': { band: null, tint: 0x8a5a68, stripes: [[1.6, 0.26, 0x7a2440], [1.9, 0.26, 0xc84a3a], [2.2, 0.26, 0xf0903c], [2.5, 0.26, 0xf4cc70]] }, 'P04-02': { stripes: [[1.6, 0.16, 0x38b0a0], [1.86, 0.16, 0xff9a4a], [2.12, 0.16, 0xe04a78], [2.38, 0.16, 0xf0d890]] }, 'P05-04': BUNKER, 'P04-04': YARD, 'P05-01': WAR, 'P05-02': WAR },
    plan(ctx) { for (const id of ['P05-04', 'P04-04']) ctx.paint(id, 0, 0, 12, 12, MARBLE); },
    /* ── WORLD POLISH thread 8 (2026-11-20, mondo's OK on the plan): COMMAND ON THE SQUARES. THE LEVELS (absolute): the War Room's floor 3.5,
       the Big Board's walk 5.25, its galleries 7.0 (decks; you walk in under the south one), the Projection Booth 10.5 (its balcony a ledge down
       to the west gallery), the Vault Gantry 3.5 (a cross of bridges) over THE VAULT at −3.5 (a ledge in, a ladder out), the Bunker 3.5 with
       the Great Room's sunk lounge at 1.75 and its loft at 7.0, the Pool's deck at 1.75 and the Cellar at 0. ── */
    build(ctx) {
        const { r2, C } = ctx, O = ctx.O, od = (R, id) => (R.d.find(d => d.id === id) || {});
        const CON = { key: U('ConcreteStriped1e'), tint: 0x8a9096, gain: 1.9 }, PL = { key: U('PlasterWallPainted1b'), tint: 0xe8dcc8, gain: 2.0 }, GR = 0x3a4048, STEEL = U('MetalDiamondPlate1a');
        const lift = (R, u0, v0, u1, v1, h, e) => { e = e || {}; const x0 = R.X(u0) - (e.w || 0), x1 = R.X(u1) + (e.e || 0), z0 = R.Z(v0) - (e.n || 0), z1 = R.Z(v1) + (e.s || 0);
            ctx.feat(Object.assign({ k: 'plateau', x: r2((x0 + x1) / 2), z: r2((z0 + z1) / 2), w: r2(x1 - x0), d: r2(z1 - z0), h, edge: 0.05 }, e.sink ? { sink: true } : {})); };

        /* ════ THE WAR ROOM (P05-01 + P05-02, x 61..70): u = x − 60, v = y − 12, heights over 3.5. THE HALL v 3..16, THE ANTEROOM v 16..23 ════ */
        { const R = ctx.room('P05-01', 0, 0, 12, 24, 'war'), GL = 5.25, DARK = U('MetalPanel1a'), CP = U('ConcretePanels3a'), GN = 0x50ff98;
          lift(R, 1, 3, 11, 5, 5.25, { s: 0.05 }); R.stair(4.5, 6, 4.5, 5, 1, 0, 1.75, 'precast'); R.stair(7.5, 6, 7.5, 5, 1, 0, 1.75, 'precast');   // THE BIG BOARD'S WALK
          lift(R, 1, 4.9, 3, 15, 5.25, { w: 0.4 }); lift(R, 9, 4.9, 11, 15, 5.25, { e: 0.4 });                                                          // THE CONSOLE TIERS, a level up, joined to the walk
          R.stair(1.5, 16, 1.5, 15, 1, 0, 1.75, 'precast'); R.stair(10.5, 16, 10.5, 15, 1, 0, 1.75, 'precast');
          lift(R, 0, 5, 1, 8, 10.5, { w: 0.6 });                                                                                                        // the Booth's balcony
          R.deck(1, 6, 3, 21, GL, STEEL); R.deck(9, 6, 11, 21, GL, STEEL); R.deck(1, 21, 11, 23, GL, STEEL);                                             // THE GALLERIES, two levels over the tiers
          R.stair(3.5, 17, 3.5, 21, 1, 0, GL, 'steel'); R.stair(8.5, 17, 8.5, 21, 1, 0, GL, 'steel');
          R.guard('v', 3, 6, 12, GL, GR); R.guard('v', 3, 14, 21, GL, GR); R.guard('v', 9, 6, 12, GL, GR); R.guard('v', 9, 14, 21, GL, GR); R.guard('u', 21, 4, 8, GL, GR);   /* gaps at v 12..14 = THE LEDGES */
          for (const u of [3.05, 8.95]) R.box(u, 10, 0, 1.5, 1.77, 10 * C, DARK, 0x7a8a8c, { gain: 1.4, uv: 1.75 }); for (const u of [3.28, 8.72]) R.box(u, 10, 1.5, 0.05, 0.08, 10 * C, null, 0xffb060, { glow: 0.8 });   // the tiers' steel faces
          R.guard('v', 3, 5, 15, 1.75, GR); R.guard('v', 9, 5, 15, 1.75, GR); R.guard('u', 15, 2, 3, 1.75, GR); R.guard('u', 15, 9, 10, 1.75, GR); R.guard('u', 5, 5, 7, 1.75, GR); R.guard('u', 5, 3, 4, 1.75, GR); R.guard('u', 5, 8, 9, 1.75, GR);
          R.guard('v', 1, 5, 6, 7, GR); R.guard('v', 1, 7, 8, 7, GR);                                                                                    /* the balcony's gap at v 6 = a ledge to the gallery */
          /* THE REVEAL: a concrete screen across the hall at v 16, the way through it four squares wide and 3.4 m high; the anteroom's low ceiling behind it */
          const scr = { key: CP, tint: 0x98a4ac, gain: 1.7 };
          R.wall('u', 16, 3, 9, Object.assign({}, scr, { y0: 3.4, h: 7.6, walk: false })); R.wall('u', 16, 3, 4, Object.assign({}, scr, { h: 3.4 })); R.wall('u', 16, 8, 9, Object.assign({}, scr, { h: 3.4 }));
          R.ceil(4, 16, 8, 24, 3.4, DARK, 0x8a969e, { gain: 1.5 }); R.box(4, 20, 3.4, 0.14, 2.0, 8 * C, DARK, 0x8a969e, { gain: 1.4 }); R.box(8, 20, 3.4, 0.14, 2.0, 8 * C, DARK, 0x8a969e, { gain: 1.4 });
          for (const u of [4, 8]) R.box(u, 16, 0, 0.5, 3.4, 0.7, U('MetalWarningStripe2'), 0xffffff, { gain: 1.3, uv: 1.75 });
          /* THE BIG BOARD: the world across the north wall, a screen leaning in on each side of it, what it has always said */
          R.box(6, 3.12, 1.9, 19.6, 8.6, 0.35, DARK, 0x606a70, { gain: 1.3 }); R.part({ s: 'quad', p: [R.X(6), 2.1, r2(R.Z(3.12) + 0.2)], size: [16.4, 8.2], key: 'hq:dumb_world', uv: 'fit', glow: 0.85 });
          for (const [u, k, ry] of [[1.95, 'hq:dumb_left', -38], [10.05, 'hq:dumb_right', 38]]) { R.box(u, 3.75, 3.6, 5.9, 4.7, 0.3, DARK, 0x606a70, { gain: 1.3, ry }); const a = ry * Math.PI / 180; R.part({ s: 'quad', p: [r2(R.X(u) - Math.sin(a) * 0.17), 3.8, r2(R.Z(3.75) + Math.cos(a) * 0.17)], size: [5.7, 4.27], ry, key: k, uv: 'fit', glow: 0.8 }); }
          for (const u of [3.2, 4.4, 7.6, 8.8]) R.hung('dream_screen', u, 3.06, 0, 1.75); R.hung('world_clocks', 6, 3.3, 0, 10.5);
          R.dec('lectern', 5.4, 4.4, 180);
          for (const [u, i] of [[3.5, 0.9], [6, 1.3], [8.5, 0.9]]) R.light(u, 5.2, 6.0, GN, i, 13);
          for (const q of [[6, 14, 1.0], [4, 7, 0.7], [8, 7, 0.7], [3.6, 11, 0.6], [8.4, 11, 0.6]]) R.light(q[0], q[1], 6.5, 0xe8f0ff, q[2], 13);
          /* THE ANTEROOM: a runner from the south door to the table, benches and lockers down its two sides */
          R.box(6, 16.75, 0.008, 2 * C, 0.012, 8.5 * C, U('CarpetPattern1c'), 0x8aa89a, { gain: 1.3, uv: 3.5 });
          /* THE ROUND TABLE, 4 x 4 squares (u 4..8, v 8..12), its middle open: the model of the city in it, a ring of light over it */
          const TX = 6, TV = 10, cyl = (y, r, ri, h, key, tint, x) => R.part(Object.assign({ s: 'cyl', p: [R.X(TX), y, R.Z(TV)], r, ri, h, seg: 28, key, tint, uv: 1.75 }, x || {}));
          cyl(0, 5.0, 4.4, 0.72, DARK, 0x808a90, { gain: 1.4 }); cyl(0.72, 5.75, 3.8, 0.1, U('WoodCladding2a'), 0xffe0c0, { gain: 1.7 }); cyl(0.825, 5.35, 4.2, 0.012, U('CarpetPlain1a'), 0x70c890, { gain: 1.9 });
          cyl(4.9, 5.6, 4.6, 0.34, U('MetalPanel1a'), 0x707a80, { gain: 1.4, under: true }); cyl(4.84, 5.45, 4.75, 0.07, null, 0xfff4dc, { glow: 1 });
          for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; R.box(TX + Math.cos(a) * 5.1 / C, TV + Math.sin(a) * 5.1 / C, 5.2, 0.05, 5.4, 0.05, null, 0x20242a); }
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; R.light(TX + Math.cos(a) * 1.2, TV + Math.sin(a) * 1.2, 4.3, 0xfff0d8, 1.35, 12); }
          R.dec('city_scale_model', TX, TV, 0);
          for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; R.dec('exec_chair', TX + Math.cos(a) * 6.45 / C, TV + Math.sin(a) * 6.45 / C, Math.round((270 - a * 180 / Math.PI + 360) % 360)); if (i % 2) R.dec('papers_a', TX + Math.cos(a) * 1.4, TV + Math.sin(a) * 1.4, i * 40, { y: 0.84 }); }
          [[0.6, 'rotary_phone'], [3.7, 'rotary_phone'], [2.1, 'manila_folder'], [5.2, 'nameplate'], [4.4, 'banker_lamp'], [1.3, 'banker_lamp']].forEach(q => R.dec(q[1], TX + Math.cos(q[0]) * 1.36, TV + Math.sin(q[0]) * 1.36, 0, { y: 0.84 }));
          R.solid(4, 8, 4, 4, 1.0);
          /* the consoles on the tiers, two rows of five, every one looking at the board */
          for (const v of [6, 8, 10, 12]) for (const u of [2, 9]) { R.B('dumb_console', u, v, 0, { y: r2(R.B + 1.75) }); R.dec('computer_chair_grey', u + 0.5, v + 1.2, 180, { y: 1.75 }); }
          for (const u of [1, 11]) R.strip(u + (u < 6 ? 0.35 : -0.35), 9.5, 5.1, 'v', 0xffd8a0, { i: 0.9, dist: 10 }); for (const u of [1.6, 10.4]) for (const v of [6.6, 12.8]) R.strip(u, v, 5.1, 'v', GN, { i: 0.7, dist: 9 });
          /* the galleries: the radio men, the seats for the ones who only watch */
          for (const v of [8, 12, 16]) { R.dec('radio_console', 1.4, v + 0.5, 90, { y: GL }); R.dec('molded_chair', 2.4, v + 0.5, 270, { y: GL }); R.dec('crt_terminal', 10.6, v + 0.5, 270, { y: GL }); }
          R.dec('cinema_seat_row', 3.5, 22, 0, { y: GL }); R.dec('cinema_seat_row', 8.5, 22, 0, { y: GL }); R.hung('security_camera', 10.9, 5.6, 270, 9.5); R.hung('evac_button', 1.05, 19.5, 90, 1.3);
          for (const v of [8, 18]) for (const u of [2, 10]) R.light(u, v, 9.0, 0x9fc8ff, 0.8, 12); R.light(6, 22, 9.0, 0x9fc8ff, 0.9, 13);
          /* THE ANTEROOM: the coats, the sofas, the map everyone signs, two lamps */
          for (const v of [17, 19]) { R.dec('retro_control_panel', 1.35, v + 0.5, 90); R.dec('computer_chair_grey', 2.3, v + 0.5, 270); R.dec('retro_control_panel', 10.65, v + 0.5, 270); R.dec('computer_chair_grey', 9.7, v + 0.5, 90); }
          R.B('map_table', 1, 21, 0); R.dec('globe_lamp', 3.6, 22.6); R.dec('globe_lamp', 8.4, 22.6); R.B('chesterfield_sofa', 9, 22, 180); R.B('conference_table', 9, 20, 0); R.hung('server_rack', 1.05, 18.5, 90, 0);
          for (const v of [17.5, 20, 22.5]) R.strip(6, v, 3.38, 'u', 0xffb070, { i: 0.8, dist: 9 }); R.strip(2, 19, 5.1, 'v', 0x9fc8ff, { i: 0.7, dist: 9 }); R.strip(10, 19, 5.1, 'v', 0x9fc8ff, { i: 0.7, dist: 9 });
          R.who('general', 6, 6.6, 0, ctx.sayOf(O.warroom, 'general')); R.who('politician', 8.5, 13.5, 300, ctx.sayOf(O.warroom, 'politician')); R.who('men in black', 3.5, 4.5, 180, ctx.sayOf(O.warroom, 'men in black'));
          R.done(); }

        /* ════ THE PROJECTION BOOTH (P04-01, 10.5 m): u = x − 48, v = y − 12 ════ */
        { const R = ctx.room('P04-01', 0, 0, 12, 12, 'booth');
          R.B('film_projector', 10, 6, 270); R.B('steel_table', 9, 4, 270); R.dec('reel_to_reel', 9.5, 4.4, 270, { y: 0.78 }); R.dec('computer_chair_grey', 8.6, 4.5, 90);
          R.hung('filing_cabinet', 2.3, 3.05, 0, 0); R.hung('filing_cabinet', 3.3, 3.05, 0, 0); R.dec('cardboard_boxes', 3.5, 8.5, 30); R.dec('decor_av_cart', 6.5, 8.4, 0); R.dec('studio_light', 2.6, 6.5, 90);
          R.sign('THE PROJECTION BOOTH', 6.5, 3.06, 2.4, 3.6, 0.4, 0, '#f0f0f0', '#23262b'); for (const q of [[4, 5], [8, 5], [6, 8]]) R.lamp(q[0], q[1], 3.8, 0xffa860);
          /* THE BARE INSIDES PASS (2026-12-28): the booth is the best cinema in the base and nobody has ever been sold a ticket. Two rows on the carpet, the beam, a sunset on the walls */
          { const nb = { noBlock: true }; for (let u = 2; u < 11; u++) for (let v = 3; v < 10; v++) ctx.paint('P04-01', u, v, u + 1, v + 1, U('CarpetPattern1a'));
            R.B('cinema_seat_row', 6, 5, 90); R.B('cinema_seat_row', 6, 7, 90); R.B('cinema_seat_row', 4, 5, 90); R.B('cinema_seat_row', 4, 7, 90); R.B('popcorn_cart', 2, 4, 90); R.dec('film_camera', 9.4, 8.6, 250, nb); R.dec('lava_lamp_floor', 2.35, 9.6, 0, nb); R.dec('lava_lamp_floor', 10.6, 3.4, 0, nb);
            [[4.6, 1], [5.4, 3], [7.6, 5], [8.6, 7]].forEach(q => R.hung('metro_poster_' + q[1], q[0], 3.05, 180, 1.3)); [[3, 2], [8.4, 4], [9.6, 8]].forEach(q => R.hung('metro_poster_' + q[1], q[0], 9.95, 0, 1.3));
            R.light(10.2, 6.5, 2.0, 0x80e0ff, 2.2, 12); R.light(3, 8.6, 1.8, 0xff50a0, 2.0, 12); R.light(9.6, 3.8, 1.8, 0xb060ff, 1.8, 11); }
          R.done(); }

        /* ════ THE COMMS ROOM (P04-02): u = x − 48, v = y − 24 ════ */
        { const R = ctx.room('P04-02', 0, 0, 12, 12, 'comms');
          for (const u of [1, 2]) R.hung('server_rack', u + 0.5, 1.05, 0, 0); for (const u of [8, 9]) R.hung('server_rack', u + 0.5, 1.05, 0, 0);
          for (const v of [3, 5, 7, 9]) { R.dec('radio_console', 10.6, v + 0.5, 270); R.dec('computer_chair_grey', 9.7, v + 0.5, 90); }
          R.B('tanker_desk', 2, 4, 90); R.B('tanker_desk', 2, 6, 90); R.dec('meshy_analog_phone', 2.4, 4.4, 90, { y: 0.78 }); R.dec('meshy_analog_phone', 2.4, 6.4, 90, { y: 0.78 }); R.dec('computer_chair_grey', 3.2, 4.5, 270); R.dec('computer_chair_grey', 3.2, 6.5, 270);
          R.B('map_table', 5, 8, 0); R.dec('field_radio', 5.4, 8.4, 30, { y: 0.77 }); R.hung('monitor_stack', 10.95, 10, 270, 1.4); R.hung('wall_clock', 6.5, 10.95, 180, 2.6);
          R.sign('THE COMMS ROOM', 6.5, 10.94, 3.2, 2.8, 0.45, 180, '#30c060', '#0c1410', 'stencil'); R.label('TO THE BOOTH', 6.5, 1.06, 0, 1.6);
          for (const q of [[3, 3], [8, 4], [3, 8], [8, 8]]) R.lamp(q[0], q[1], 5.1, 0xffc080, { i: 0.8 });
          /* THE BARE INSIDES PASS (2026-12-28): the four who listen sit round one lit table in the middle of the floor, under the sputnik; the walls carry the colours of the four lines */
          { const nb = { noBlock: true }; for (let u = 4; u < 9; u++) for (let v = 3; v < 7; v++) ctx.paint('P04-02', u, v, u + 1, v + 1, U('CarpetPattern1a')); R.rings(6.5, 4.6, [[4.6, 0x1f5a60], [3.9, 0x38b0a0], [3.2, 0xf4d8a0], [2.5, 0xff9a4a], [1.8, 0x8a2a50]]); R.B('dumb_console', 6, 4, 0); R.dec('home_map_globe_base', 6.5, 5.7, 0, nb); for (const q of [[5.2, 4.5, 90], [7.8, 4.5, 270], [5.3, 5.6, 60], [7.7, 5.6, 300]]) R.dec('computer_chair_grey', q[0], q[1], q[2], nb);
            R.B('mixing_console', 8, 9, 180); R.B('reel_to_reel', 4, 1, 0); R.B('reel_to_reel', 5, 1, 0); R.dec('lava_lamp_floor', 10.6, 1.5, 0, nb); R.dec('potted_plant', 1.5, 9.5, 0, nb); R.dec('tube_tv', 1.5, 1.6, 40, nb); R.dec('tube_tv', 1.5, 2.3, 100, nb);
            R.light(6.5, 4.8, 2.0, 0x50ffc0, 2.2, 12); R.light(9.6, 6.2, 2.0, 0xff9040, 1.8, 11); R.light(2.4, 5.4, 1.8, 0xff5080, 1.8, 11); R.light(1.8, 1.8, 1.4, 0x60c0ff, 1.4, 8); R.light(8.4, 9, 2.0, 0xb070ff, 1.6, 10); }
          R.done(); }

        /* ════ THE VAULT GANTRY (P05-03): a cross of bridges over THE VAULT. u = x − 60, v = y − 36, heights over 3.5 ════ */
        { const R = ctx.room('P05-03', 0, 0, 12, 12, 'gantry');
          lift(R, 1, 2, 9, 9, -3.5, { sink: true });
          R.deck(0, 5, 10, 8, 0, STEEL); R.deck(5, 2, 8, 9, 0, STEEL);
          R.guard('u', 5, 1, 2, 0, GR); R.guard('u', 5, 3, 5, 0, GR); R.guard('u', 5, 8, 9, 0, GR); R.guard('u', 8, 1, 5, 0, GR); R.guard('u', 8, 8, 9, 0, GR);   /* the gap at u 2..3 = THE LEDGE into the vault */
          R.guard('v', 5, 2, 5, 0, GR); R.guard('v', 5, 8, 9, 0, GR); R.guard('v', 8, 2, 5, 0, GR); R.guard('v', 8, 8, 9, 0, GR);
          ctx.feat({ k: 'climb', x: R.X(2.5), z: r2(R.Z(9) - 0.3), face: 180, look: 'ladder' });                                                        // the way out of the vault
          R.wall('u', 2, 5, 8, Object.assign({ doors: [[6.5, od(O.sublevel7, 'war').leaf || 'leaf_vault', 1]], h: 5.25 }, CON)); R.sign('THE WAR ROOM', 6.5, 2.06, 2.7, 1.9, 0.24, 0, '#f0f0f0', '#23262b');
          R.wall('u', 10, 5, 8, Object.assign({ doors: [[6.5, od(O.sublevel7, 'bunker').leaf || 'leaf_hotel']], h: 5.25 }, CON)); R.sign('LOBBY', 6.5, 9.94, 2.42, 1.0, 0.24, 180, '#f0f0f0', '#23262b');
          /* THE VAULT, 7 m down */
          R.dec('vault', 3.5, 2.5, 0, { y: -3.5 }); R.dec('deposit_box_wall', 1.4, 4.5, 90, { y: -3.5 }); R.dec('deposit_box_wall', 1.4, 7, 90, { y: -3.5 });
          R.dec('money_sacks', 7.4, 3.0, 20, { y: -3.5 }); R.dec('money_sacks', 7.6, 3.7, 80, { y: -3.5 }); R.dec('cash_cart', 3.5, 4.6, 30, { y: -3.5 }); R.dec('psx_gold_bar_pcs_1', 6.5, 8.4, 0, { y: -3.5 }); R.dec('psx_gold_bar_pcs_1', 6.9, 8.5, 40, { y: -3.5 }); R.dec('floor_safe', 3.4, 8.3, 0, { y: -3.5 });
          R.sign('THE VAULT', 2.5, 8.94, -1.2, 1.8, 0.4, 180, '#e0c060', '#1a1610', 'stencil');
          for (const q of [[2.5, 3.5], [7.5, 3.5], [3.5, 7.5], [7.5, 7.5]]) R.lamp(q[0], q[1], -0.9, 0xffd890, { i: 1.1, dist: 11 });
          R.hung('keypad', 5.05, 1.4, 90, 1.3); R.hung('security_camera', 8.9, 2.1, 225, 4.0); R.dec('potted_plant', 7.6, 9.6); R.dec('potted_plant', 5.4, 9.6);
          for (const q of [[6.5, 6.5], [2.5, 6.5], [9.5, 6.5]]) R.lamp(q[0], q[1], 5.1);
          R.done(); }

        /* ════ THE GREAT ROOM (P05-04, the plot at 1.75): u = x − 60, v = y − 48 ════ */
        { const R = ctx.room('P05-04', 0, 0, 12, 12, 'great');
          lift(R, 1, 0, 11, 3, 3.5, { n: 0.5 }); lift(R, 1, 8, 11, 10, 3.5); lift(R, 1, 2, 3, 9, 3.5); lift(R, 9, 2, 11, 9, 3.5);   /* the floor, round THE SUNK LOUNGE (u 3..8, v 3..7) */
          R.stair(6, 4, 6, 3, 2, 0, 1.75, 'precast'); R.stair(0, 6.5, 1, 6.5, 3, 0, 1.75, 'precast');                                     // down into the lounge; down to the Pool's corridor
          R.deck(1, 1, 11, 3, 5.25, U('WoodFloor1a')); R.stair(10.5, 6, 10.5, 3, 1, 1.75, 5.25, 'precast'); R.guard('u', 3, 1, 10, 5.25, 0x8a6a40);   // THE LOFT
          for (const u of [2, 5.5, 9]) R.hung('false_window', u + 0.5, 9.95, 180, 1.6);
          R.B('curved_couch', 5, 5, 0); R.B('chesterfield_sofa', 4, 3, 180); R.dec('shag_rug', 6, 5.4); R.B('coffee_table', 6, 4, 0); R.dec('xmas_champagne', 6.4, 4.4, 0, { y: 0.45 }); R.dec('solo_cup', 6.6, 4.6, 0, { y: 0.45 });
          R.B('mobius_bar', 10, 7, 270); R.dec('bar_stool', 9.3, 7.2); R.dec('bar_stool', 9.3, 7.9); R.dec('psx_glass_bottle_1', 10.4, 7.3, 0, { y: 1.1 });
          R.B('jukebox', 1, 8, 90); R.B('decor_piano', 1, 4, 90); R.B('royal_throne', 2, 9, 0); R.B('tube_tv', 7, 9, 180); R.dec('marble_bust', 9.5, 9.5, 200); R.B('mini_fridge', 10, 9, 270);
          R.dec('crystal_chandelier', 6, 5, 0, { y: 7.6 }); R.hung('painting_landscape', 1.05, 6.5, 90, 1.8);
          R.B('couples_bed', 3, 1, 0, { y: 7.0 }); R.dec('library_shelf_full', 7.5, 1.2, 0, { y: 7.0 }); R.dec('fur_rug', 5, 2.4, 0, { y: 7.0 }); R.dec('globe_lamp', 9.5, 1.5, 0, { y: 7.0 });
          R.hung('keypad', 5.05, 0.5, 90, 1.3); R.hung('security_camera', 10.8, 9.8, 315, 3.4); R.dec('potted_plant', 1.4, 1.4); R.sign('THE GREAT ROOM', 6.5, 0.06, 2.9, 2.6, 0.4, 0, '#2a2418', '#efe4cc');
          for (const q of [[2, 6], [10, 4], [6, 9]]) R.lamp(q[0], q[1], 7.0, 0xffd8a0, { i: 1.0, dist: 11 }); R.light(6, 5, 6.6, 0xffe4b8, 1.5, 15); for (const u of [3, 6, 9]) R.light(u, 2, 4.6, 0xffc888, 0.7, 7);
          R.who('politician', 7.5, 6.5, 300, ctx.sayOf(O.bunker, 'politician')); R.who('juggernaut', 4.5, 8.5, 180, ctx.sayOf(O.bunker, 'juggernaut'));
          R.done(); }

        /* ════ THE POOL + THE CELLAR (P04-04, the deck at 1.75): u = x − 48, v = y − 48 ════ */
        { const R = ctx.room('P04-04', 0, 0, 12, 12, 'pool');
          /* THE CELLAR: a room UNDER the deck (its floor at −1.75), the deck carried over it, a stair down through an opening in the corner */
          lift(R, 1, 7, 4, 10, -1.75, { sink: true }); R.deck(2, 7, 4, 10, 0, U('TileMarble1a')); R.deck(1, 9, 2, 10, 0, U('TileMarble1a')); R.stair(1.5, 9, 1.5, 7, 1, -3.5, 0, 'precast');
          R.guard('v', 2, 7, 9, 0, 0xb09060); R.sign('THE CELLAR', 1.5, 6.95, 1.0, 1.4, 0.22, 0, '#f0f0f0', '#23262b');
          /* ════ THE BACK YARD (2026-12-24): what he paid for. The front of a house a square deep on the north row, a lawn, a pool deck, a painted sky, a sun that is a lamp ════ */
          const LW = 'grass', lawn = (u0, v0, u1, v1) => R.part({ s: 'quad', p: [R.X((u0 + u1) / 2), 0.03, R.Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), r2((v1 - v0) * C)], flat: true, key: LW, tint: 0xd8f0b8, gain: 1.5, uv: 3.5 });
          lawn(1, 2, 11, 3); lawn(1, 3, 2, 7); lawn(9, 3, 11, 5); lawn(9, 7, 11, 10); lawn(4, 9, 9, 10); lawn(2, 3, 5, 4);
          const SID = { key: U('PlasterWallPainted1a'), tint: 0xfff0d0, gain: 2.0 };
          R.box(6, 1.5, 0, 10 * C, 3.1, C, SID.key, SID.tint, { gain: SID.gain, uv: 1.75 }); R.part({ s: 'roof', p: [R.X(6), 3.1, R.Z(1.62)], form: 'shed', size: [10 * C + 0.6, 1.3, C + 1.1], over: 0.2, key: U('MetalRoofTiles1a'), tint: 0xc89080, gain: 1.7, ry: 0 });
          R.box(6, 2.02, 0, 10 * C, 0.5, 0.12, U('BrickMasonry1a'), 0xffffff, { gain: 1.6 }); for (const u of [1.1, 4.4, 7.6, 10.9]) R.box(u, 2.04, 0, 0.22, 3.1, 0.2, null, 0xf0ece0);
          for (const u of [2.7, 5.2, 9.3]) R.dec('false_window', u, 2.06, 0, { y: 0.8, sunk: true }); R.box(7.0, 2.03, 0, 1.3, 2.4, 0.1, U('WoodPainted2a'), 0xffffff, { gain: 1.8 }); R.box(7.0, 2.3, 0, 1.9, 0.12, 1.4, U('BrickMasonry1a'), 0xffffff, { gain: 1.6 });
          R.solid(1, 1, 10, 1, 3.5);
          for (const q of [[5.5, 3.93, 5.6, 0.5], [5.5, 8.07, 5.6, 0.5]]) R.box(q[0], q[1], -0.5, q[2] * C - 1.4, 0.56, 0.9, U('ConcretePrecast1a'), 0xf4ece0, { gain: 2.2 }); for (const u of [2.93, 8.07]) R.box(u, 6, -0.5, 0.9, 0.56, 4.4 * C, U('ConcretePrecast1a'), 0xf4ece0, { gain: 2.2 });   // the pool's stone rim
          R.part({ s: 'cyl', p: [R.X(9.6), 4.2, R.Z(9.9)], r: 0.8, h: 0.1, seg: 20, tint: 0xffe89a, glow: 1 });
          R.dec('fl_palm_christmas', 10.5, 2.5, 0); R.dec('fl_palm_christmas', 1.5, 6.4, 120); R.dec('fl_palm_christmas', 10.4, 9.4, 200); R.dec('fl_pool_float_flamingo', 5.4, 6.2, 40, { y: 0.02 }); R.dec('fl_beach_ball', 9.6, 9.3, 0);
          R.B('fl_pool_lounger', 7, 8, 0); R.B('fl_pool_lounger', 8, 8, 0); R.B('fl_beach_umbrella', 6, 8, 0); R.dec('wet_floor_sign', 9.4, 5.6, 40); R.B('pool_lounger', 9, 3, 180); R.dec('patio_umbrella', 10.4, 3.6); R.dec('bbq_grill', 3.7, 2.5, 200); R.dec('mailbox', 7.9, 2.3, 180); R.dec('iron_garden_bench', 1.45, 4.5, 90);
          for (const q of [[2.4, 9.75, 180], [3.4, 9.75, 180]]) R.dec('library_shelf_full', q[0], q[1], q[2], { y: -1.75, floor: true }); R.dec('wooden_barrel', 3.5, 8.4, 40, { y: -1.75, floor: true }); R.dec('floor_safe', 3.6, 7.4, 0, { y: -1.75, floor: true });
          R.hung('evac_button', 1.05, 4.0, 90, 1.3); R.dec('potted_plant', 4.4, 2.4); R.dec('potted_plant', 8.5, 2.4);
          for (const q of [[3, 4.4], [6, 3.2], [9, 5], [6, 8.8], [3, 7.6], [9.6, 8.6]]) R.light(q[0], q[1], 4.4, 0xfff6e8, 1.0, 12); for (const u of [2.7, 5.2, 9.3]) R.light(u, 2.6, 1.7, 0xffc070, 0.5, 5); R.light(5.5, 6, 0.9, 0x70d8ff, 0.6, 8); R.lamp(3, 8.5, -0.2);
          R.who('catgirl', 9.5, 4.5, 270, ctx.sayOf(O.bunker, 'catgirl'));
          R.done(); }

        /* ════ THE INTERIORS + POLISH PASS (2026-11-20): the vault's hoard, the Great Room's chairs and pictures, the War Room's real light, the floors' grime ════ */
        { const G = ctx.room('P05-03', 0, 0, 12, 12, 'gantry2'), V = { y: -3.5, floor: true };
          for (const q of [[6.6, 3.2, 40], [7.0, 4.4, 120], [2.4, 7.6, 10], [7.4, 6.4, 70]]) G.dec('money_sacks', q[0], q[1], q[2], V);
          G.dec('cash_cart', 6.2, 7.6, 200, V); G.dec('jewelry_case', 4.4, 7.7, 0, V); G.dec('lady_justice', 7.6, 8.4, 225, V); G.dec('marble_bust', 1.6, 3.0, 90, V); G.done(); }
        { const G = ctx.room('P05-04', 0, 0, 12, 12, 'great2');
          G.dec('wingback_chair', 3.6, 5.6, 90); G.dec('wingback_chair', 3.6, 6.8, 70); G.hung('painting_portrait', 10.95, 5.5, 270, 2.0); G.hung('painting_seascape', 6.0, 0.05, 0, 2.2); G.dec('globe_lamp', 8.4, 3.6); G.done(); }
        for (const g of [['oil', 'P05-02', 5, 3], ['grime', 'P05-01', 3, 8], ['grime', 'P05-02', 8, 6], ['grime', 'P04-02', 5, 5], ['oil', 'P04-02', 9, 4]]) ctx.grime(g[0], g[1], g[2], g[3], 1.2);
    },
};
