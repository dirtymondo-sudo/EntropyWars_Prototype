#!/usr/bin/env node
/* docs/plans/door-hq-2/hwing.js — H-WING (DOOR HQ 2.0 wave 4, 2026-11-26). Repo-only tooling.
   Writes data.js DOOR_HQ.rooms.hwing_floor (THE HALLS) and the four vignettes (hwing_desert, hwing_pines, hwing_corn, hwing_moon)
   from plans/5_h_wing.png: yellowed halls laid out like a dungeon, one plain door from every level of the building on its outer
   walls (the shortcut network), plain doors on the blocks between the halls into the uncanny rooms (the Swimming Pool, the
   Garden, Home, the Thirteenth Floor, the Mandela Room, the Upside-Down Room) and into the vignettes: small pieces of other places
   under their own sky, each with a lone door on its far side that comes out on another face of the same block.
   The halls are a plan room (`terrain.gen.kind 'plan'`, look 'walls'): `hall` / `space` rows carve the walkable floor out of a
   solid mass of wallpapered wall. Grid: metres from the plan's top-left corner, x east, z south (converted to the room's
   centred frame on the way out). Main halls 7 m wide (2 squares), back halls 3.5 m.
     node docs/plans/door-hq-2/hwing.js            print the rooms
     node docs/plans/door-hq-2/hwing.js --write    write them into data.js between the H-WING markers
   Notes: docs/notes/hq-building-rooms.md "DOOR HQ 2.0, WAVE 4: H-WING". */
'use strict';
const fs = require('fs'), path = require('path');
const r2 = v => Math.round(v * 100) / 100;

/* ── THE MEASURES ── */
const W = 112, D = 77;               // the box: 32 x 22 squares
const H = 3.5;                       // the look book: the halls' ceiling at 3.5 m, low on purpose
const OX = W / 2, OZ = D / 2;        // plan corner -> room centre
const X = x => r2(x - OX), Z = z => r2(z - OZ);

/* ══ THE HALLS (plan metres) ══
   rows: the top hall z 0-7, the upper blocks z 7-24.5, the middle hall z 24.5-31.5, the lower blocks z 31.5-49, the bottom hall z 49-56,
   the back halls south of it (z 56-77: "it goes on further than the building is wide").
   columns, upper: hall 0-7 | DESERT block 7-35 | hall 35-42 | MANDELA 42-52.5 | hall 52.5-59.5 | UPSIDE-DOWN 59.5-70 | hall 70-77 | PINES block 77-105 | hall 105-112
   columns, lower: hall 0-7 | HOME 7-17.5 | hall 17.5-24.5 | THIRTEENTH 24.5-35 | hall 35-42 | POOL block 42-70 | hall 70-77 | GARDEN 77-87.5 | hall 87.5-94.5 | MOON 94.5-105 | hall 105-112 */
const feats = [];
const hallV = (x0, x1, z0, z1) => feats.push({ k: 'hall', pts: [[X((x0 + x1) / 2), Z(z0)], [X((x0 + x1) / 2), Z(z1)]], w: x1 - x0 });
const hallH = (z0, z1, x0, x1) => feats.push({ k: 'hall', pts: [[X(x0), Z((z0 + z1) / 2)], [X(x1), Z((z0 + z1) / 2)]], w: z1 - z0 });
const space = (x0, x1, z0, z1) => feats.push({ k: 'space', x: X((x0 + x1) / 2), z: Z((z0 + z1) / 2), w: x1 - x0, d: z1 - z0 });
const line = (pts, w) => feats.push({ k: 'hall', pts: pts.map(([x, z]) => [X(x), Z(z)]), w });
/* the three long halls */
hallH(0, 7, 0, 112); hallH(24.5, 31.5, 0, 112); hallH(49, 56, 0, 112);
/* the cross halls: the two outer ones and the two full ones run the whole height; the others only half */
hallV(0, 7, 0, 56); hallV(105, 112, 0, 56); hallV(35, 42, 0, 56); hallV(70, 77, 0, 56);
hallV(52.5, 59.5, 0, 31.5);          // between the Mandela Room and the Upside-Down Room (upper only)
hallV(17.5, 24.5, 24.5, 56);         // between Home and the Thirteenth Floor (lower only)
hallV(87.5, 94.5, 24.5, 56);         // between the Garden and the Moon (lower only)
/* inside the blocks: THE CUBICLES (the desert block, in from the west hall), THE BREAK ROOM (the pines block, in from the east hall),
   THE TYPING POOL (the pool block, in from the bottom hall) — rooms that are nothing but more of the same */
space(10.5, 28, 10.5, 21); hallH(14, 17.5, 7, 10.5);
space(84, 101.5, 10.5, 21); hallH(14, 17.5, 101.5, 105);
space(45.5, 66.5, 35, 45.5); hallV(54.25, 57.75, 45.5, 49);
/* THE BACK HALLS (3.5 m), south of the bottom hall: a turn, a dead end with a dead machine, an office nobody uses, and the corridor
   that comes out where you came in */
line([[56, 56], [56, 70], [98, 70], [98, 77]], 3.5);
line([[77.75, 56], [77.75, 63], [87.5, 63]], 3.5); space(87.5, 94.5, 59.5, 66.5);
line([[66.5, 70], [66.5, 75.25]], 3.5);
line([[45.5, 70], [56, 70]], 3.5);
line([[45.5, 70], [45.5, 77]], 3.5);   // THE WAY DOWN (2026-12-01): the back halls' west end turns south to the door into THE DEEP HALLS

/* ══ THE DOORS ══ */
const PLAIN = 'leaf_white_wood', PLAIN2 = 'leaf_beige_wood';
const doors = [];
/* the plain door from every level, on the outer walls (plans/5_h_wing.png's dashed squares) */
const lvl = (id, wall, at, label, action) => doors.push(Object.assign({ id, wall }, wall === 'n' || wall === 's' ? { x: X(at) } : { z: Z(at) }, { leaf: PLAIN, label, action }));
lvl('ring',         'n', 3.5,   'THE RING',          { room: 'ring_g', at: 'hwing' });
lvl('upper',        'n', 38.5,  'THE LOBBY',         { room: 'central_egress', at: 'hwing_upper' });
lvl('garage',       'n', 73.5,  'GARAGE',            { room: 'garage', at: 'hwing' });
lvl('works_top',    'n', 108.5, 'THE WORKS',         { room: 'factory', at: 'hwing' });
lvl('works_middle', 'w', 28,    'THE GANTRY',        { room: 'labs', at: 'hwing' });
lvl('works_bottom', 'e', 28,    'THE INCINERATOR',   { room: 'antechamber', at: 'hwing' });
/* the back halls' last door: the corridor goes on, and comes out at the Ring's door, inside, facing in */
lvl('loop',         's', 98,    'H-WING',            { room: 'hwing_floor', at: 'ring' });
/* THE WAY DOWN (2026-12-01, Janus's room): the back halls' last turn ends at a plain door into THE DEEP HALLS (seen through: no card) */
lvl('deep',         's', 45.5,  'THE DEEP HALLS',    { room: 'hwing_deep', at: 'hwing' });
/* the doors on the blocks (free doors standing against the block's face; `face` = the way into the hall) */
const FACE = { n: 0, e: 90, s: 180, w: 270 };
const blk = (id, x, z, side, leaf, label, action) => doors.push({ id, wall: 'free', x: X(x), z: Z(z), face: FACE[side], leaf, label, action });
blk('desert',     31.5, 7,     'n', PLAIN,  'DESERT AT DUSK',        { room: 'hwing_desert', at: 'hall' });
blk('desert_out', 10.5, 24.5,  's', PLAIN,  'DESERT AT DUSK',        { room: 'hwing_desert', at: 'lone' });
blk('mandela',    47.25, 24.5, 's', PLAIN2, 'THE MANDELA ROOM',      { room: 'mandela', at: 'labs' });
blk('upsidedown', 64.75, 7,    'n', PLAIN2, 'THE UPSIDE-DOWN ROOM',  { room: 'upsidedown', at: 'labs' });
blk('pines',      101.5, 7,    'n', PLAIN,  'SNOWY PINES',           { room: 'hwing_pines', at: 'hall' });
blk('pines_out',  80.5, 24.5,  's', PLAIN,  'SNOWY PINES',           { room: 'hwing_pines', at: 'lone' });
blk('home',       7, 40.25,    'w', 'leaf_suburban_house', 'HOME',   { room: 'hwing_home', at: 'hall' });
blk('thirteenth', 35, 40.25,   'e', PLAIN2, 'THE THIRTEENTH FLOOR',  { room: 'thirteenth', at: 'crawl' });
blk('pool',       56, 31.5,    'n', PLAIN2, 'THE SWIMMING POOL',     { room: 'natatorium', at: 'garden' });
blk('garden',     82.25, 49,   's', PLAIN2, 'THE GARDEN',            { room: 'garden', at: 'annex' });
blk('moon',       99.75, 31.5, 'n', PLAIN,  'THE MOON',              { room: 'hwing_moon', at: 'hall' });
blk('moon_out',   105, 43.75,  'e', PLAIN,  'THE MOON',              { room: 'hwing_moon', at: 'lone' });
blk('corn',       14, 56,      'n', PLAIN,  'CORN FIELD',            { room: 'hwing_corn', at: 'hall' });
blk('corn_out',   28, 56,      'n', PLAIN,  'CORN FIELD',            { room: 'hwing_corn', at: 'lone' });

/* ══ THE DRESSING (LOOK_BOOK.md "H-Wing": square_cubicle, office_chair, filing_cabinet, water_cooler, paper_sheet, a dead
   vending machine, cobwebs sparingly; an even grid of fluorescents with flicker_tubes, which is what makes it wrong) ══ */
const props = [];
const P = (key, x, z, more) => props.push(Object.assign({ key, x: X(x), z: Z(z) }, more || {}));
/* the tubes: every 7 m down the middle of every main hall, one in six flickers */
let n = 0;
const tube = (x, z, f) => P(++n % 6 === 0 ? 'flicker_tube' : 'fluorescent', x, z, { ceil: true, face: f });
for (let x = 7; x <= 105; x += 7) { tube(x, 3.5, 90); tube(x, 28, 90); tube(x, 52.5, 90); }
for (let z = 14; z <= 42; z += 7) { if (z === 28) continue; tube(3.5, z, 0); tube(108.5, z, 0); tube(38.5, z, 0); tube(73.5, z, 0); }
[14, 21].forEach(z => tube(56, z, 0)); [35, 42].forEach(z => { tube(21, z, 0); tube(91, z, 0); });
[[56, 63], [63, 70], [77, 70], [91, 70], [98, 74], [77.75, 59.5], [91, 63]].forEach(([x, z]) => tube(x, z, 90));
tube(45.5, 73.5, 0);   // over the way down
/* the rooms inside the blocks: tubes over them too */
[[14, 14], [21, 14], [14, 17.5], [21, 17.5], [87.5, 14], [94.5, 14], [87.5, 17.5], [94.5, 17.5], [49, 38.5], [56, 38.5], [63, 38.5], [49, 42], [56, 42], [63, 42]].forEach(([x, z]) => tube(x, z, 90));

/* THE CUBICLES (desert block): two rows of cubicles, seat side to the aisle */
[13, 17.5, 22, 26.5].forEach(x => { P('square_cubicle', x, 12, { face: 180 }); P('square_cubicle', x, 19.4, { face: 0 }); });
P('office_chair', 15.2, 15.9, { face: 140 }); P('office_chair', 24.6, 14.9, { face: 300 });
P('paper_sheet', 19.6, 16.2, { y: 0.01, face: 35 }); P('paper_sheet', 12.4, 15.0, { y: 0.01, face: 300 });
P('water_cooler', 27.4, 16.0, { face: 270 });
/* THE BREAK ROOM (pines block): a table nobody sits at, the machines, the cooler */
P('psx_vending_machine_1', 85.0, 11.2, { face: 180 }); P('psx_vending_machine_1', 86.6, 11.2, { face: 180 });
P('water_cooler', 92.5, 11.0, { face: 180 });
P('psx_table_large_2', 92.75, 16.5, { face: 0 }); P('office_chair', 91.2, 16.5, { face: 90 }); P('office_chair', 94.3, 16.4, { face: 280 });
P('coffee_mug', 92.6, 16.4, { y: 0.78 }); P('wall_clock', 92.75, 10.6, { y: 2.3, face: 180 });
/* THE TYPING POOL (pool block): three rows of cubicles facing the same wall */
[48.5, 53.5, 58.5, 63.5].forEach(x => [37.5, 41.5].forEach(z => P('square_cubicle', x, z, { face: 180 })));
P('paper_sheet', 51.0, 44.0, { y: 0.01, face: 80 }); P('paper_sheet', 60.6, 39.7, { y: 0.01, face: 20 }); P('paper_sheet', 61.2, 44.2, { y: 0.01, face: 150 });
P('filing_cabinet', 66.0, 36.0, { face: 270 }); P('filing_cabinet', 66.0, 37.4, { face: 270 });
/* the halls: things left against the walls, never within a door's clear square */
P('filing_cabinet', 7.5 - 0.45, 12.2, { face: 90 }); P('filing_cabinet', 0.45, 44.5, { face: 90 });
P('water_cooler', 41.6, 18.5, { face: 270 }); P('office_chair', 39.0, 45.0, { face: 200 });
P('filing_cabinet', 59.1, 14.5, { face: 270 }); P('filing_cabinet', 59.1, 15.9, { face: 270 });
P('psx_vending_machine_1', 76.5, 40.5, { face: 270 });
P('office_chair', 98.0, 27.4, { face: 60 });
P('filing_cabinet', 111.55, 15.0, { face: 270 }); P('water_cooler', 111.6, 49.5 - 3.6, { face: 270 });
P('paper_sheet', 30.4, 29.0, { y: 0.01, face: 10 }); P('paper_sheet', 66.4, 53.4, { y: 0.01, face: 120 }); P('paper_sheet', 91.0, 4.5, { y: 0.01, face: 260 });
P('office_chair', 63.5, 51.0, { face: 330 });
/* the back halls: the dead machine at the dead end, the office nobody uses */
P('psx_vending_machine_1', 66.5, 75.0, { face: 0 });
P('square_cubicle', 91, 61.2, { face: 180 }); P('office_chair', 91.5, 64.4, { face: 20 });
P('psx_cobweb_1', 55.0, 69.0, { y: 2.9, face: 45 }); P('psx_cobweb_1', 97.2, 76.2, { y: 2.9, face: 315 }); P('psx_cobweb_1', 0.7, 55.4, { y: 2.9, face: 135 });

/* ══ 12-28, THE HALLS AS PICTURES (mondo: "any screenshot in the game should look like something that would be in an adult swim commercial"):
   an office carpet under a runner of 1970s rings, the SAME painting every seven metres, a globe lamp between them; each door on the blocks leaks its
   own place's light into the yellow (glow()). One thing to find in every room: the Cubicles have grown over, the Break Room's party is still lit,
   THE CHAIR HEAP fills the Typing Pool, a statue with a television for a head stands where the middle halls cross, a swing hangs still, an arrow
   points at nothing. ══ */
const glowRow = (x, z, y, color, intensity, dist) => ({ key: 'light_glow', x, z, y, light: { color, intensity, dist, y: 0 } });
const glow = (x, z, y, color, intensity, dist) => props.push(glowRow(X(x), Z(z), y, color, intensity, dist));
const rugRow = (x, z, len, t, floor, floorColor, tile, y) => Object.assign({ key: 'room_wall', x, z, face: 0, len, t, floor, floorColor, tile, noBlock: true, mesh: false }, y ? { y } : {});
const rug = (x0, x1, z0, z1, sheet, col, tile, y) => props.push(rugRow(X((x0 + x1) / 2), Z((z0 + z1) / 2), r2(x1 - x0), r2(z1 - z0), sheet, col, tile, y));
[3.5, 28, 52.5].forEach(z => rug(2.2, 109.8, z - 1.3, z + 1.3, 'orbit60', 0xffe8c0, 2.6));
[3.5, 38.5, 73.5, 108.5].forEach(x => { rug(x - 1.3, x + 1.3, 4.8, 26.7, 'orbit60', 0xffe8c0, 2.6); rug(x - 1.3, x + 1.3, 29.3, 51.2, 'orbit60', 0xffe8c0, 2.6); });
const nearDoor = (x, z, r) => doors.some(d => { const dx = d.wall === 'w' ? -OX : d.wall === 'e' ? OX : d.x, dz = d.wall === 'n' ? -OZ : d.wall === 's' ? OZ : d.z; return Math.hypot(dx - X(x), dz - Z(z)) < r; });
/* the same picture, again and again: the outer walls of the top hall and the two outer halls, and the blocks' faces on the middle and bottom halls */
for (let x = 10.5; x <= 101.5; x += 7) {
    if (!nearDoor(x, 0, 2.6)) P('painting_seascape', x, 0.07, { y: 1.35, face: 180 });
    if (!nearDoor(x + 3.5, 0, 2.2)) P('ring_wall_lamp', x + 3.5, 0.02, { y: 1.7, face: 180 });
}
for (let z = 10.5; z <= 45.5; z += 7) {
    if (!nearDoor(0, z, 2.6)) P('painting_seascape', 0.07, z, { y: 1.35, face: 90 });
    if (!nearDoor(112, z, 2.6)) P('painting_seascape', 111.93, z, { y: 1.35, face: 270 });
    if (!nearDoor(0, z + 3.5, 2.2)) P('ring_wall_lamp', 0.02, z + 3.5, { y: 1.7, face: 90 });
    if (!nearDoor(112, z + 3.5, 2.2)) P('ring_wall_lamp', 111.98, z + 3.5, { y: 1.7, face: 270 });
}
/* what leaks under each door */
glow(31.5, 5.6, 1.2, 0xff7a30, 6, 8); glow(10.5, 25.9, 1.2, 0xff7a30, 6, 8);          // the desert
glow(101.5, 5.6, 1.2, 0x50b8ff, 6, 8); glow(80.5, 25.9, 1.2, 0x50b8ff, 6, 8);         // the snow
glow(47.25, 25.9, 1.2, 0xa050ff, 6, 8); glow(64.75, 5.6, 1.2, 0xff40b0, 6, 8);        // the Mandela Room, the Upside-Down Room
glow(56, 30.1, 1.2, 0x28e0d8, 6, 8); glow(82.25, 50.4, 1.2, 0xff70b0, 6, 8);          // the pool, the garden
glow(99.75, 30.1, 1.2, 0x90a8ff, 6, 8); glow(106.4, 43.75, 1.2, 0x90a8ff, 6, 8);      // the moon
glow(14, 54.6, 1.2, 0x60ff90, 5, 8); glow(28, 54.6, 1.2, 0x60ff90, 5, 8);             // the corn
glow(5.6, 40.25, 1.2, 0xffa050, 5, 8); glow(36.4, 40.25, 1.2, 0xff3030, 5, 8);        // home, the thirteenth floor
/* THE CUBICLES have grown over */
rug(10.7, 27.8, 10.7, 20.8, 'grass_2', 0xa8d890, 3);
[[11.6, 15.7, 3.1], [19.8, 12.2, 3.2], [24.2, 19.6, 3.0], [15.3, 19.9, 2.8], [24.3, 11.7, 3.1]].forEach(([x, z, h]) => P('banana_plant', x, z, { h, face: Math.round(x * 57) % 360 }));
[[20.0, 19.9], [27.1, 13.9]].forEach(([x, z]) => P('tropical_bush', x, z, { face: Math.round(z * 83) % 360 }));
[[13.4, 14.2], [17.8, 17.2], [22.6, 14.4], [25.6, 17.0], [19.2, 14.0], [12.4, 17.0]].forEach(([x, z]) => P('west_potted_fern', x, z, { face: Math.round(x * 31) % 360 }));
P('flamingo', 21.2, 16.6, { face: 250 }); P('cursed_tv_set', 15.2, 11.9, { face: 160 });
glow(14, 15.8, 2.6, 0xff40b0, 7, 9); glow(24, 15.8, 2.6, 0x30ffa0, 6, 9);
/* THE BREAK ROOM: the party nobody came to */
rug(84.2, 101.3, 10.7, 20.8, 'checkerboard', 0xffffff, 3.5);
for (let i = 0; i < 3; i++) P('vending_machine', 95.0 + i * 2.1, 11.25, { face: 180 });
P('mirror_ball', 92.75, 16.5, { y: 2.35, h: 0.95 }); P('wedding_cake', 93.3, 16.5, { y: 0.78, h: 0.5 }); P('jukebox', 84.8, 16.0, { face: 90 }); P('arcade_cabinet', 84.8, 18.0, { face: 90 }); P('arcade_cabinet', 84.8, 19.2, { face: 90 });
P('curved_sofa', 98.0, 18.6, { r: 2.1, color: 0xe85a9a, face: 0 }); P('lava_lamp_floor', 100.7, 19.9); P('potted_plant', 89.6, 11.3, { h: 1.7 });
glow(97.2, 13.6, 1.6, 0x40e8ff, 3.5, 9); glow(92.75, 16.5, 2.0, 0xff50b0, 6, 9); glow(86, 18, 1.8, 0x9a50ff, 5, 8);
/* THE TYPING POOL: the chair heap */
P('chair_heap', 56, 39.6, { h: 3.3, face: 200 }); glow(56, 41.8, 2.6, 0xffa040, 6, 10); glow(48, 44, 1.6, 0x30c8d0, 4, 9); glow(64, 44, 1.6, 0x30c8d0, 4, 9);
/* the crossings and the ends */
P('tv_statue', 38.5, 28, { h: 3.2, face: 270 }); glow(40.4, 28, 2.4, 0x60e0ff, 6, 9);
P('play_swing', 91, 52.5, { face: 90 }); glow(91, 52.5, 2.9, 0xffd890, 4, 8);
P('cinema_seat_row', 3.5, 35.6, { face: 180 }); P('cinema_seat_row', 3.5, 36.9, { face: 180 }); P('cursed_tv_set', 3.5, 33.2, { face: 0 }); glow(3.5, 34.2, 1.3, 0x70c0ff, 5, 7);
P('xmas_tree', 110.2, 20.2); glow(109.6, 20.2, 1.4, 0xff5040, 4, 7);
P('public_phone', 110.6, 38.6, { face: 270 }); glow(109.8, 38.6, 2.1, 0xfff0c0, 3, 6);
P('motel_arrow_sign', 93.6, 64.4, { h: 3.2, face: 275 }); glow(91.8, 64.2, 2.0, 0xff6a60, 7, 9);
P('egg_chair', 76.2, 10.4, { face: 270 }); P('egg_chair', 76.2, 12.4, { face: 270 }); P('mushroom_lamp', 76.4, 11.4); glow(75.6, 11.4, 1.2, 0xff8a30, 4, 7);
[[16.0, 6.4], [44.8, 6.4], [87.2, 6.4], [30.0, 31.0], [61.8, 31.0], [47.8, 49.6], [96.6, 55.4]].forEach(([x, z]) => P('potted_plant', x, z, { h: 1.7 }));
glow(77, 70, 2.2, 0xff3060, 5, 10); glow(45.5, 74.5, 1.6, 0x3040ff, 6, 8); glow(66.5, 73.8, 1.4, 0x40ffb0, 4, 6);

/* the point lights (the tubes are fixtures; these light the floor), at the crossings */
const lights = [[3.5, 3.5], [38.5, 3.5], [73.5, 3.5], [108.5, 3.5], [3.5, 28], [38.5, 28], [73.5, 28], [108.5, 28], [3.5, 52.5], [38.5, 52.5], [73.5, 52.5], [108.5, 52.5],
    [19, 16], [93, 16], [56, 40], [56, 63], [91, 63]].map(([x, z]) => ({ x: X(x), z: Z(z) }));

const fmtV = v => {
    if (typeof v === 'string') return "'" + v.replace(/'/g, "\\'") + "'";
    if (Array.isArray(v)) return '[' + v.map(fmtV).join(', ') + ']';
    if (v && typeof v === 'object') return '{ ' + Object.entries(v).map(([k, w]) => k + ': ' + fmtV(w)).join(', ') + ' }';
    return String(v);
};
const rows = (arr, ind) => arr.map(o => ind + fmtV(o) + ',').join('\n');

const halls = `        hwing_floor: {
            label: 'H-WING',
            kind: 'box', noWalkers: true,
            shell: {
                w: ${W}, d: ${D}, h: ${H},
                wallH: ${H}, dadoH: 0.85,
                floor: 'urban:CarpetPattern1d', wall: 'wallpaper', dado: 'drywall_2', trim: 'drywall_3', ceiling: 'ceiling',
                floorColor: 0xffe2a0, wallColor: 0xf2d878, dadoColor: 0xc8b878, ceilColor: 0xf0ece2,
                pipes: false, strips: false, keyLamp: 0,
                lights: ${fmtV(lights)},
                mood: { light: 0xffe6a0, ambient: 0.42 },
                fog: { color: 0x2a2612, density: 0.016 },
                look: HQ_ROOM_LOOKS.faded,
                plate: { x: ${X(3.5)}, z: ${Z(0) + 0.25}, y: 2.9 },
            },
            terrain: {
                res: 0.875,
                floor: 'urban:CarpetPattern1d', cliff: 'wallpaper', path: 'urban:CarpetPattern1d',
                noise: { amp: 0, scale: 5 }, crag: false,
                gen: { kind: 'plan', look: 'walls', wallKey: 'wallpaper', rim: 0, forceGrow: -0.3 },
                features: [
${rows(feats, '                    ')}
                ],
            },
            doors: [
${rows(doors, '                ')}
            ],
            counters: [],
            props: [
${rows(props, '                ')}
            ],
            agents: [], npcSpots: [], onlineSpots: [], lines: [],
            spawn: { x: ${X(3.5)}, z: ${Z(4.2)}, face: 180 },
        },`;

/* ══ THE VIGNETTES: 28 x 38.5 m of another place under its own sky, OPEN edge (the ground runs out, nothing stands at the bound):
   the door you came in by stands alone behind you (south), the lone door stands alone across it (north) ══ */
const VW = 28, VD = 38.5;
const vDoors = (label) => `            doors: [
                { id: 'hall', wall: 's', x: 0, leaf: '${PLAIN}', label: 'H-WING', action: { room: 'hwing_floor', at: '${label}' } },
                { id: 'lone', wall: 'n', x: 0, leaf: '${PLAIN}', label: 'H-WING', action: { room: 'hwing_floor', at: '${label}_out' } },
            ],`;
const vEnd = `            counters: [], agents: [], npcSpots: [], onlineSpots: [], lines: [],
            spawn: { x: 0, z: ${r2(VD / 2 - 3.6)}, face: 0 },
        },`;
const pr = (arr) => arr.map(o => '                ' + fmtV(o) + ',').join('\n');
/* a scatter that keeps the walk from door to door clear (|x| > lane) and away from the edges */
function scatter(seed, nItems, lane, mk) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const out = [];
    for (let i = 0; i < nItems; i++) {
        let x = (rnd() * 2 - 1) * (VW / 2 - 2), z = (rnd() * 2 - 1) * (VD / 2 - 3);
        if (Math.abs(x) < lane) x = Math.sign(x || 1) * (lane + rnd() * 3);
        out.push(mk(r2(x), r2(z), Math.round(rnd() * 360), rnd));
    }
    return out;
}

const offSand = t => { [[-6.2, 5.6, 4.4], [6.0, -5.5, 5.0], [5.0, 3.0, 4.2]].forEach(([x, z, r]) => { if (Math.hypot(t.x - x, t.z - z) < r) t.z = r2(t.z >= z ? z + r : z - r); }); if (t.z > -8 && t.z < 7 && t.x > 3 && t.x < 9) t.x = r2(t.x + 7); return t; };   // nothing grows through the sofa, the car or the sign
const desertProps = [
    ...scatter(7, 7, 4.5, (x, z, f, rnd) => offSand({ key: 'saguaro_cactus', x, z, face: f, h: r2(3.8 + rnd() * 2.6) })),
    ...scatter(11, 6, 3.5, (x, z, f) => offSand({ key: 'prickly_pear', x, z, face: f })),
    ...scatter(19, 4, 2.5, (x, z, f) => ({ key: 'tumbleweed', x, z, face: f })),
    { key: 'power_pole', x: -9.5, z: -4, face: 90 }, { key: 'power_pole', x: 9.5, z: -4, face: 90 },
    /* 12-28: the arrow by the road, its bulbs still lit, pointing at a car nobody came back to; a sofa and a set in the sand, the telephone */
    { key: 'motel_arrow_sign', x: 6.4, z: -8.4, face: 200, h: 6.2 }, { key: 'car_pack_6', x: 5.4, z: -3.6, face: 262 },
    { key: 'public_phone', x: -4.6, z: -7.6, face: 160 }, { key: 'shag_rug', x: -6.2, z: 5.6, y: 0.03, r: 2.5, color: 0xb4431c, color2: 0xf0c890 },
    { key: 'chesterfield_sofa', x: -7.3, z: 6.6, face: 50 }, { key: 'cursed_tv_set', x: -4.8, z: 4.2, face: 235 }, { key: 'lava_lamp_floor', x: -8.4, z: 4.9 }, { key: 'flamingo', x: 5.0, z: 7.2, face: 300, h: 1.4 }, { key: 'flamingo', x: 6.1, z: 7.9, face: 250 },
    glowRow(5.6, -6.6, 3.4, 0xff4a7a, 9, 14), glowRow(-4.2, -6.8, 2.1, 0x9ff0ff, 4, 6), glowRow(-5.6, 5.2, 1.4, 0x60a0ff, 5, 7), glowRow(-8, 5.4, 1.6, 0xff8a30, 4, 7),
];
const desert = `        hwing_desert: {
            label: 'DESERT AT DUSK',
            kind: 'box', noWalkers: true,
            shell: hqAncientShell({ w: ${VW}, d: ${VD}, h: 20, wallH: 20, floor: 'desert', apron: 'desert', skirt: 'dirt_2', apronColor: 0xffffff, floorColor: 0xffffff, plate: { x: 0, z: ${-VD / 2 + 0.4}, y: 5.0 },
                                    mood: { lamp: 0xff9a50, glow: 0xff7a30, strip: 0xffc080, light: 0xffa078, ambient: 0.46 },
                                    sky: { night: 0, hold: 19.3, tint: 0xf0607a, tintAmt: 0.65, stars: 0.5, nebula: 0.4, day: 1, clouds: 0.08, fog: { color: 0xe29a60, amount: 0.55, top: 0.05, band: 0.45, density: 0.02 }, scenery: 'none' },
                                    atmos: { kind: 'dust', color: 0xd8c0a0, n: 40 },
                                    look: HQ_ROOM_LOOKS.plateau }),
            terrain: { res: 1.75, floor: 'desert', cliff: 'bricks_1', path: 'urban_street', noise: { amp: 0.12, scale: 9 }, crag: false,
                features: [{ k: 'path', pts: [[${-VW / 2 - 16}, -4], [${VW / 2 + 16}, -4]], w: 5 }] },
${vDoors('desert')}
            props: [
${pr(desertProps)}
            ],
${vEnd}`;

/* 12-28: a drawing room in the snow (a grand, a sofa, its lamps still warm) and a hot tub steaming under the trees; the trees stand off both */
const offSpots = (spots, t) => { spots.forEach(([x, z, r]) => { if (Math.hypot(t.x - x, t.z - z) < r) t.z = r2(t.z >= z ? z + r : z - r); }); if (t.z > -8 && t.z < 7 && t.x > 3 && t.x < 9) t.x = r2(t.x + 7); return t; };   // out of a furnished spot, north or south
const PINE_ROOMS = [[-6.6, 1.0, 9.0], [7.2, -7.4, 5.0]];
const offRooms = t => offSpots(PINE_ROOMS, t);
const pinesTrees = scatter(23, 16, 3.5, (x, z, f, rnd) => offRooms({ k: 'tree', x, z, kind: ['xmas_snow_pine', 'xmas_snow_pine_2', 'xmas_snow_pine_3', 'xmas_pine'][Math.floor(rnd() * 4)], h: r2(5.5 + rnd() * 3) }));
const pinesProps = [
    ...scatter(29, 6, 2.5, (x, z, f) => offRooms({ key: 'snow_heap', x, z, face: f })),
    { key: 'shag_rug', x: -6.6, z: 1.0, y: 0.05, r: 3.3, color: 0x8a1430, color2: 0xd86a70 }, { key: 'grand_piano', x: -7.8, z: -0.4, face: 60 }, { key: 'chesterfield_sofa', x: -5.6, z: 2.9, face: 335 },
    { key: 'home_floor_lamp_02', x: -8.9, z: 2.4, face: 60 }, { key: 'home_floor_lamp_01', x: -4.4, z: -1.0, face: 200 }, { key: 'cnd_floor_brass', x: -9.4, z: 0.2 }, { key: 'painting_portrait', x: -9.9, z: 1.2, y: 1.5, face: 90 },
    { key: 'hot_tub', x: 7.2, z: -7.4, span: 2.8 }, { key: 'xmas_tree', x: 4.6, z: -11.2 }, { key: 'xmas_snowman', x: 4.2, z: 5.2, face: 250 }, { key: 'campfire', x: 6.6, z: 6.4 },
    { key: 'string_lights', x: -6.6, z: -2.9, span: 7, face: 0 },
    glowRow(-7.6, 1.2, 2.0, 0xff8a3a, 4.5, 11), glowRow(-4.6, -0.6, 1.8, 0xffa050, 3.5, 8), glowRow(7.2, -7.4, 1.6, 0x30e0f0, 6, 11), glowRow(4.6, -11.2, 1.6, 0xff4a60, 5, 8),
    { key: 'lantern_post', x: 2.2, z: r2(-VD / 2 + 3.2), face: 180 },
];
const pines = `        hwing_pines: {
            label: 'SNOWY PINES',
            kind: 'box', noWalkers: true,
            shell: hqMountainShell({ w: ${VW}, d: ${VD}, h: 20, wallH: 20, floor: 'calm_snow', apron: 'calm_snow', skirt: 'ice_1', floorColor: 0xf2f6ff, apronColor: 0xf2f6ff, plate: { x: 0, z: ${-VD / 2 + 0.4}, y: 5.0 },
                                    mood: { lamp: 0xffc070, glow: 0xffa040, light: 0xb8c8ff, ambient: 0.45 },
                                    sky: { night: 1, lock: 22, tint: 0x1c2a48, tintAmt: 0.45, stars: 0.8, nebula: 0.4, fog: { color: 0x39465e, amount: 0.6, top: 0.07, band: 0.55, density: 0.03 }, scenery: 'none' },
                                    forest: { depth: 14, spacing: 2.8, rows: 2.6, start: 1.0, kinds: ['xmas_snow_pine', 'xmas_snow_pine_2', 'xmas_snow_pine_3', 'xmas_pine', 'xmas_pine_2'] },
                                    atmos: { kind: 'snow', wind: 0.6 },
                                    look: HQ_ROOM_LOOKS.mountain }),
            terrain: { res: 1.75, floor: 'calm_snow', cliff: 'ice_1', path: 'calm_snow', noise: { amp: 0.18, scale: 7 }, crag: false,
                features: [
${pinesTrees.map(t => '                    ' + fmtV(t) + ',').join('\n')}
                ] },
${vDoors('pines')}
            props: [
${pr(pinesProps)}
            ],
${vEnd}`;

/* the corn: rows of corn_row (3.5 m) east-west across the field, the walk from door to door cut through the middle */
const cornProps = [];
for (let z = -VD / 2 + 3; z <= VD / 2 - 4; z += 1.75) for (let x = -VW / 2 + 1.75; x <= VW / 2 - 1.75; x += 3.5) { if (Math.abs(x) < 2.6) continue; cornProps.push({ key: 'corn_row', x: r2(x), z: r2(z), face: 0 }); }
cornProps.push({ key: 'hay_bale', x: 2.6, z: 6.5, face: 20 }, { key: 'lantern_post', x: -2.2, z: r2(-VD / 2 + 3.2), face: 180 });
/* 12-28: the light over the corn: a saucer hanging where it is not supposed to, its beam on a circle nobody cut */
cornProps.push({ key: 'saucer_big', x: -8.6, z: -7.5, y: 11, face: 30, span: 13, noBlock: true }, { key: 'ley_beam', x: -8.6, z: -7.5, h: 11.5, noBlock: true },
    { key: 'hw_scarecrow', x: 2.5, z: -6.4, face: 200 }, { key: 'hw_pumpkin', x: 2.3, z: 7.6, face: 40 }, { key: 'hw_pumpkin_3', x: -2.3, z: 1.4, face: 200 }, { key: 'cursed_tv_set', x: -2.4, z: 10.2, face: 120 },
    glowRow(-8.6, -7.5, 5.5, 0x50ffb0, 14, 18), glowRow(-3, -9, 3.0, 0x40ffc0, 5, 12), glowRow(-1.8, 10.2, 1.3, 0x70a8ff, 5, 7), glowRow(2.2, 6.6, 1.2, 0xff8a30, 4, 6), glowRow(8, 2, 3.4, 0xc040ff, 6, 14));
const corn = `        hwing_corn: {
            label: 'CORN FIELD',
            kind: 'box', noWalkers: true,
            shell: hqRanchShell({ w: ${VW}, d: ${VD}, h: 20, wallH: 20, plate: { x: 0, z: ${-VD / 2 + 0.4}, y: 5.0 },
                                   sky: { night: 1, lock: 23, tint: 0x2a1638, tintAmt: 0.5, stars: 1.2, nebula: 0.8, fog: { color: 0x2c2040, amount: 0.86, top: 0.1, band: 0.6, density: 0.024 }, scenery: 'none' } }),
            terrain: { res: 1.75, floor: 'grass_rocky', cliff: 'dirt', path: 'dirt', noise: { amp: 0.06, scale: 8 }, crag: false,
                features: [{ k: 'path', pts: [[0, ${VD / 2}], [0, ${-VD / 2}]], w: 3 }] },
${vDoors('corn')}
            props: [
${pr(cornProps)}
            ],
${vEnd}`;

const offMoon = t => { [[6.4, 2.0, 6.0], [-8.6, 4.6, 6.0]].forEach(([x, z, r]) => { if (Math.hypot(t.x - x, t.z - z) < r) t.z = r2(z - 8.5 - (t.x - x) * 0.4); }); return t; };
const moonProps = [
    ...scatter(31, 10, 3, (x, z, f, rnd) => offMoon({ key: rnd() < 0.5 ? 'psxg_rock_1' : 'psxg_rock_4', x, z, face: f, h: r2(0.3 + rnd() * 0.7) })),
    ...scatter(37, 4, 4, (x, z, f) => offMoon({ key: 'asteroid_b', x, z, face: f })),
    { key: 'flag_pole', x: -5.5, z: -6, face: 30 },
    /* 12-28: somebody's living room, set down facing the Earth; the lander behind it, one suit still up */
    { key: 'shag_rug', x: 6.4, z: 2.0, y: 0.06, r: 2.9, color: 0xc8501c, color2: 0xf0c070 }, { key: 'psx_sofa_5', x: 6.0, z: 3.6, face: 10, tint: 0xffc0a0 }, { key: 'egg_chair', x: 8.4, z: 2.2, face: 320 },
    { key: 'coffee_table', x: 6.2, z: 1.9 }, { key: 'lava_lamp', x: 6.3, z: 1.9, y: 0.46 }, { key: 'lava_lamp_floor', x: 3.9, z: 3.4 }, { key: 'cursed_tv_set', x: 5.6, z: -0.5, face: 175 }, { key: 'home_floor_lamp_02', x: 8.2, z: 4.0, face: 220 },
    { key: 'lunar_lander_full', x: -8.6, z: 4.6, face: 60, h: 6.4 }, { key: 'astronaut', x: -4.4, z: 1.6, face: 60 }, { key: 'mars_rover', x: -7.6, z: -11.2, face: 130 }, { key: 'flamingo', x: 9.6, z: -1.2, face: 200, h: 1.4 },
    glowRow(6.2, 2.6, 1.9, 0xff8a30, 9, 9), glowRow(5.6, 0.2, 1.3, 0x50b0ff, 6, 7), glowRow(-7.2, 4.0, 2.4, 0x7a60ff, 8, 11), glowRow(0, -14.5, 2.4, 0xff50b0, 6, 9),
    { key: 'earth', x: 14, z: -70, y: 26, h: 14 },
];
const moon = `        hwing_moon: {
            label: 'THE MOON',
            kind: 'box', noWalkers: true,
            shell: hqAncientShell({ w: ${VW}, d: ${VD}, h: 20, wallH: 20, floor: 'moon', apron: 'moon', skirt: 'moon_3', apronColor: 0xc8c8d0, floorColor: 0xc8c8d0, plate: { x: 0, z: ${-VD / 2 + 0.4}, y: 5.0 },
                                    mood: { lamp: 0xd8e0ff, glow: 0xa0b0ff, light: 0xe8ecff, ambient: 0.4 },
                                    sky: { night: 1, lock: 23, tint: 0x05060d, tintAmt: 0.55, stars: 2.2, nebula: 0.6, fog: { color: 0x0a0c14, amount: 0.12, top: 0.02, band: 0.3 }, scenery: 'none' },
                                    look: HQ_ROOM_LOOKS.plateau }),
            terrain: { res: 1.75, floor: 'moon', cliff: 'moon_3', path: 'moon_2', noise: { amp: 0.22, scale: 6 }, crag: false, features: [] },
${vDoors('moon')}
            props: [
${pr(moonProps)}
            ],
${vEnd}`;


/* ══ THE DEEP HALLS + THE THRESHOLD (2026-12-01, mondo: "a boss fight room with dramatic architecture and ominous atmosphere for
   Janus ... deep into H-Wing is this final boss fight area. There should be floating staircases and doors and gates and be very
   cosmic and ethereal. And as long as the floor follows the battle grid, the architecture surrounding it can be curved and more
   realistic"; of the three looks he picked "option 1, but no saturn in the sky"). The plan: project files janus-boss-room/.
   The way: the back halls' door `deep` -> THE DEEP HALLS (the yellow halls going on, fewer lights) -> THE STAIR DOWN (twice the
   height, the wallpaper over marble, a flight down) -> THE LAST HALL (the ceiling gone: a marble walkway over the dark, the yellow
   walls standing in pieces) -> a white door alone in its frame -> THE THRESHOLD: a landing 7 m over a floating 10 x 10 floor (35 m,
   the fight's squares), a flight down to it, a round dais under it ringed by twelve bronze gates, white doors on floating landings
   and stairs to nowhere all round, a stone dome with an open eye far above (no Saturn, no Cube: the sky through the eye is stars).
   Janus waits on the floor (a boss post). Every door between them is an impossible door (data.js HQ_STAGE_RULES.impossible): no card. ══ */
const DW = 49, DD = 35, DOX = DW / 2, DOZ = DD / 2;
const DX = x => r2(x - DOX), DZ = z => r2(z - DOZ);
const dFeats = [];
const dLine = (pts, w) => dFeats.push({ k: 'hall', pts: pts.map(([x, z]) => [DX(x), DZ(z)]), w });
/* one hall 3.5 m wide that turns and turns, and one branch that ends at nothing */
dLine([[7, 0], [7, 14], [28, 14], [28, 7], [42, 7], [42, 28], [21, 28], [21, 35]], 3.5);
dLine([[28, 14], [28, 24.5], [35, 24.5]], 3.5);
const dDoors = [
    { id: 'hwing', wall: 'n', x: DX(7), leaf: PLAIN, label: 'H-WING', action: { room: 'hwing_floor', at: 'deep' } },
    { id: 'down', wall: 's', x: DX(21), leaf: PLAIN, label: 'THE DEEP HALLS', action: { room: 'hwing_deeper', at: 'up' } },
];
const dProps = [];
const DP = (key, x, z, more) => dProps.push(Object.assign({ key, x: DX(x), z: DZ(z) }, more || {}));
/* the tubes thin out: one every ten metres or so, every third one failing */
let dn = 0;
[[7, 4, 0], [7, 11, 0], [14, 14, 90], [24.5, 14, 90], [28, 9, 0], [35, 7, 90], [42, 12, 0], [42, 21, 0], [35, 28, 90], [24.5, 28, 90], [21, 32, 0], [28, 21, 0], [33, 24.5, 90]]
    .forEach(([x, z, f]) => DP(++dn % 3 === 0 ? 'flicker_tube' : 'fluorescent', x, z, { ceil: true, face: f }));
DP('psx_vending_machine_1', 35.3, 24.5, { face: 270 });                       // the branch's dead end: one more dead machine
DP('filing_cabinet', 8.3, 9.5, { face: 270 }); DP('filing_cabinet', 40.7, 18.5, { face: 90 });
DP('paper_sheet', 18.0, 14.6, { y: 0.01, face: 40 }); DP('paper_sheet', 42.4, 25.0, { y: 0.01, face: 200 }); DP('paper_sheet', 21.4, 30.5, { y: 0.01, face: 110 });
DP('office_chair', 29.0, 8.2, { face: 230 });
DP('psx_cobweb_1', 43.2, 6.0, { y: 2.9, face: 45 }); DP('psx_cobweb_1', 5.8, 13.2, { y: 2.9, face: 225 }); DP('psx_cobweb_1', 29.2, 25.6, { y: 2.9, face: 135 });
/* 12-28: the runner goes on, worn through; one red light, one blue; the set at the dead end is on; a door that only leads to its other side */
[[7, 7.2, 2.4, 13.2, 0], [18, 14, 20.4, 2.4, 0], [35, 7, 13, 2.4, 0], [42, 17.5, 2.4, 20, 0], [31, 28, 20.4, 2.4, 0], [28, 19.8, 2.4, 9.6, 0]].forEach(([x, z, w, t]) => dProps.push(rugRow(DX(x), DZ(z), w, t, 'orbit60', 0xc8a078, 2.4)));
DP('cursed_tv_set', 33.6, 25.5, { face: 260 }); DP('lone_door', 42, 16.0, { face: 180, ajar: 50 }); DP('west_potted_fern', 26.8, 15.2); DP('egg_chair', 40.9, 27.0, { face: 315 }); DP('lava_lamp_floor', 22.2, 26.8);
[10.5, 17.5, 24.5].forEach(x => DP('painting_seascape', x, 12.32, { y: 1.35, face: 180 })); [24.5, 31.5, 38.5].forEach(x => DP('painting_seascape', x, 26.32, { y: 1.35, face: 180 }));
[[7, 8, 0xffa040, 4], [18, 14, 0xffb050, 4], [28, 8.5, 0xff2850, 8], [36, 7, 0xff2850, 5], [42, 14.4, 0x3060ff, 8], [42, 21, 0x3060ff, 6], [40.5, 27.4, 0xff8a30, 6], [31, 28, 0xc030ff, 6], [21, 31.5, 0x20d8d0, 8], [33, 24.8, 0x70c0ff, 7]]
    .forEach(([x, z, c, i]) => dProps.push(glowRow(DX(x), DZ(z), 1.9, c, i, 8)));
const dLights = [[7, 7], [28, 14], [42, 17.5], [21, 28]].map(([x, z]) => ({ x: DX(x), z: DZ(z) }));
const deep = `        hwing_deep: {
            label: 'THE DEEP HALLS',
            kind: 'box', noWalkers: true,
            shell: {
                w: ${DW}, d: ${DD}, h: ${H},
                wallH: ${H}, dadoH: 0.85,
                floor: 'urban:CarpetPattern2d', wall: 'wallpaper', dado: 'drywall_2', trim: 'drywall_3', ceiling: 'ceiling',
                floorColor: 0xe0c088, wallColor: 0xe0c670, dadoColor: 0xb0a068, ceilColor: 0xd8d2c4,
                pipes: false, strips: false, keyLamp: 0,
                lights: ${fmtV(dLights)},
                mood: { light: 0xe6dcb0, ambient: 0.3 },
                fog: { color: 0x1c180c, density: 0.03 },
                look: HQ_ROOM_LOOKS.faded,
                plate: { x: ${DX(7)}, z: ${DZ(0) + 0.25}, y: 2.9 },
            },
            terrain: {
                res: 0.875,
                floor: 'urban:CarpetPattern2d', cliff: 'wallpaper', path: 'urban:CarpetPattern2d',
                noise: { amp: 0, scale: 5 }, crag: false,
                gen: { kind: 'plan', look: 'walls', wallKey: 'wallpaper', rim: 0, forceGrow: -0.3 },
                features: [
${rows(dFeats, '                    ')}
                ],
            },
            doors: [
${rows(dDoors, '                ')}
            ],
            counters: [],
            props: [
${rows(dProps, '                ')}
            ],
            agents: [], npcSpots: [], onlineSpots: [], lines: [],
            spawn: { x: ${DX(7)}, z: ${DZ(3.6)}, face: 180 },
        },`;

/* THE STAIR DOWN: one hall 10.5 m wide and 10.5 m high, the wallpaper only from 4.2 m up (marble under it), a landing at the door,
   a marble flight down, and a doorway twice a door's height into the dark */
const SW = 10.5, SD = 49, SH = 10.5;
const deeper = `        hwing_deeper: {
            label: 'THE DEEP HALLS',
            kind: 'box', noWalkers: true,
            shell: {
                w: ${SW}, d: ${SD}, h: ${SH},
                wallH: ${SH}, dadoH: 4.2,
                floor: 'marble', wall: 'wallpaper', dado: 'marble', trim: 'drywall_3', ceiling: 'ceiling',
                floorColor: 0xc8c4b8, wallColor: 0xb4a46c, dadoColor: 0xd8d6d0, ceilColor: 0xb8b2a4,
                pipes: false, strips: false, keyLamp: 0,
                lights: [{ x: 0, z: -21 }, { x: 0, z: -3.5 }, { x: 0, z: 12.25 }],
                mood: { light: 0xe0d8b8, ambient: 0.34 },
                fog: { color: 0x14120c, density: 0.034 },
                look: HQ_ROOM_LOOKS.faded,
                plate: { x: 0, z: ${-SD / 2 + 0.25}, y: 6.4 },
            },
            terrain: {
                res: 0.4375,
                floor: 'marble', cliff: 'marble', path: 'marble',
                noise: { amp: 0, scale: 6 }, crag: false, stalactites: false,
                features: [
                    { k: 'plateau', x: 0, z: -21, w: ${SW}, d: 7, h: 3.5, edge: 0.15, id: 'landing' },
                    { k: 'ramp', x0: 0, z0: -5.25, x1: 0, z1: -17.5, w: 7, h0: 0, h1: 3.5, stairs: true, edge: 0.2,
                      built: true, key: 'marble', side: 'marble', cheek: { h: 1.0, t: 0.4, key: 'marble' } },
                    { k: 'rail', pts: [[-5.1, -17.65, 3.5], [-3.7, -17.65, 3.5]], model: 'pipe' },
                    { k: 'rail', pts: [[3.7, -17.65, 3.5], [5.1, -17.65, 3.5]], model: 'pipe' },
                ],
            },
            doors: [
                { id: 'up', wall: 'n', x: 0, y: 3.5, leaf: '${PLAIN}', label: 'THE DEEP HALLS', action: { room: 'hwing_deep', at: 'down' } },
                { id: 'down', wall: 's', x: 0, open: { w: 3.5, h: 7 }, label: 'THE LAST HALL', action: { room: 'hwing_lasthall', at: 'up' } },
            ],
            counters: [],
            props: [
                { key: 'fluorescent', x: 0, z: -21, ceil: true, face: 0 }, { key: 'flicker_tube', x: 0, z: -3.5, ceil: true, face: 0 },
                { key: 'fluorescent', x: 0, z: 12.25, ceil: true, face: 0 }, { key: 'flicker_tube', x: 0, z: 21, ceil: true, face: 0 },
                { key: 'filing_cabinet', x: -4.8, z: 2.5, face: 90 }, { key: 'water_cooler', x: 4.85, z: 8.0, face: 270 },
                { key: 'office_chair', x: 2.6, z: 15.5, face: 160 },
                { key: 'paper_sheet', x: -1.4, z: 6.0, y: 0.01, face: 30 }, { key: 'paper_sheet', x: 2.2, z: 18.5, y: 0.01, face: 140 },
                { key: 'psx_cobweb_1', x: -4.9, z: 23.9, y: 9.9, face: 135 }, { key: 'psx_cobweb_1', x: 4.9, z: -24.0, y: 9.9, face: 315 },
                /* 12-28: THE SLEEPING HEAD on a chessboard of marble, a colonnade too tall for the hall down both walls, rose light from its cracks, the dark past it blue */
                { key: 'room_wall', x: 0, z: 10.2, face: 0, len: 10.4, t: 27, floor: 'checkerboard_3', floorColor: 0xf0e8e8, tile: 5.25 },
                { key: 'sleeping_head', x: -0.6, z: 9.6, face: 335 },
${pr([-1.2, 5, 11.2, 17.4].flatMap(z => [-1, 1].map(sd => ({ key: 'greek_column', x: sd * 4.45, z, h: 7.6, foot: 0.7 }))))}
                { key: 'rose_bed', x: 3.4, z: 8.4, face: 80, span: 1.6 }, { key: 'wild_flowers', x: -3.2, z: 11.6, face: 20 }, { key: 'wild_flowers', x: 2.4, z: 11.9, face: 140 }, { key: 'wild_flowers', x: 1.6, z: 7.1, face: 260 },
                { key: 'tripod_bowl', x: -3.0, z: -3.6, h: 1.5 }, { key: 'tripod_bowl', x: 3.0, z: -3.6, h: 1.5 }, { key: 'crystal_chandelier', x: 0, z: 3.6, y: 6.2, h: 2.4 },
${pr([glowRow(1.4, 6.6, 1.6, 0xff4a9a, 7, 12), glowRow(-1.6, 12.6, 1.4, 0xff70c0, 7, 9), glowRow(0, 3.6, 6.0, 0xffc070, 5, 12), glowRow(0, 21.6, 3.4, 0x3060ff, 12, 13), glowRow(0, -19.5, 5.6, 0xffb050, 5, 10), glowRow(-3, -3.6, 1.9, 0xff8a30, 5, 8), glowRow(3, -3.6, 1.9, 0xff8a30, 5, 8)])}
            ],
            agents: [], npcSpots: [], onlineSpots: [], lines: [],
            spawn: { x: 0, z: -21.5, face: 180 },
        },`;

/* THE LAST HALL: no ceiling, no ground; a marble walkway 7 m wide over the dark, the yellow walls standing along it in pieces (each
   piece wallpaper on the walk's side, the marble behind it showing on the back), candles where the light gave out, the lone door at
   the far end. The door you came in by stands alone behind you. */
const LW = 28, LD = 70, LY = 7;
const frags = [];
[[-1, -20, 5.6, 4.2], [-1, -11.5, 3.2, 2.4], [-1, -3.0, 6.5, 5.6], [-1, 8.5, 4.4, 3.1], [-1, 17.5, 3.0, 1.6],
 [1, -16.5, 4.0, 3.4], [1, -6.0, 2.6, 1.9], [1, 3.5, 5.8, 4.8], [1, 13.0, 3.6, 2.6], [1, 21.0, 4.6, 3.8]].forEach(([sd, z, len, h], i) => {
    const holes = i % 3 === 1 ? [{ x0: -len / 2 + 0.6, x1: -len / 2 + 1.6, y0: h - 0.9, y1: h }] : [];
    frags.push({ key: 'room_wall', x: sd * 3.3, z, y: LY, face: sd < 0 ? 90 : 270, len, wallH: h, t: 0.3, dadoH: 0.85,
        front: { wall: 'wallpaper', wallColor: 0xb8a870, dado: 'drywall_2', dadoColor: 0xa89860 }, back: { wall: 'marble', wallColor: 0xd0cec8, dado: 'marble', dadoColor: 0xc8c6c0 }, holes });
});
const lastProps = [
    ...frags,
    { key: 'cnd_floor_brass', x: -2.6, z: -14.0, y: LY }, { key: 'cnd_floor_brass', x: 2.6, z: -1.0, y: LY }, { key: 'cnd_floor_brass', x: -2.6, z: 12.0, y: LY },
    { key: 'cnd_floor_brass', x: -1.5, z: -25.6, y: LY }, { key: 'cnd_floor_brass', x: 1.5, z: -25.6, y: LY },
    { key: 'paper_sheet', x: 1.2, z: 6.0, y: LY + 0.01, face: 70 }, { key: 'paper_sheet', x: -0.8, z: -8.5, y: LY + 0.01, face: 200 },
    { key: 'fluorescent', x: -3.3, z: -3.0, y: LY + 5.7, face: 0 },   // a dead tube still hanging off the tallest piece
];
/* 12-28: what the building let go of hangs either side of the walk: doors, a piano, chairs, sets still on; chandeliers over the runner with no ceiling to hold them */
lastProps.push(rugRow(0, 0, 2.4, 50, 'orbit60', 0xffd8b0, 2.4, LY + 0.01));
[-19, -7, 5, 17].forEach((z, i) => { lastProps.push({ key: 'crystal_chandelier', x: 0, z, y: LY + 5.4, h: 2 }, glowRow(0, z, LY + 4.2, i % 2 ? 0xff5ab0 : 0xffa850, 7, 12)); });
[['lone_door', -9, -20, 3, 40], ['grand_piano', 9.6, -13, 1.5, 210], ['egg_chair', -8.2, -9, 5.5, 80], ['cursed_tv_set', 8.4, -3, 5, 265], ['lone_door', 10.2, 4, 8, 300], ['chesterfield_sofa', -9.4, 2, 2, 110],
 ['tv_statue', -8.8, 10.5, 3.2, 100], ['lone_door', -10.4, 18, 7, 60], ['vending_machine', 8.8, 12, 3.4, 250], ['jukebox', 9.4, 21, 5.8, 240], ['home_floor_lamp_02', -7.6, -14.4, 7, 20], ['play_swing', 10.4, -22, 6.2, 70]]
    .forEach(([key, x, z, dy, face], i) => lastProps.push(Object.assign({ key, x, z, y: r2(LY - 4 + dy), face, noBlock: true }, key === 'lone_door' ? { ajar: 40 } : {}), glowRow(r2(x * 0.86), z, r2(LY - 3 + dy), [0x40d8ff, 0xff50b0, 0x8a60ff][i % 3], 6, 8)));
const lastHall = `        hwing_lasthall: {
            label: 'THE LAST HALL',
            kind: 'box', noWalkers: true,
            shell: hqAstralShell({ w: ${LW}, d: ${LD}, h: 30, wallH: 30, floor: 'marble', apron: 'marble', skirt: 'rocks_5', apronColor: 0xd0cec8, floorColor: 0xd0cec8,
                mood: { lamp: 0xffc080, glow: 0xffa860, strip: 0xffd8a0, light: 0xc0c8e8, ambient: 0.3, night: 1 },
                sky: { night: 1, lock: true, tint: 0x0a0b18, tintAmt: 0.95, stars: 0.5, nebula: 0.1, fog: { color: 0x0b0c12, amount: 0.62, top: 0.05, band: 0.5, density: 0.03 }, scenery: 'none', doors: false },
                plate: { x: 0, z: ${LD / 2 - 6}, y: ${LY + 3.4} }, look: HQ_ROOM_LOOKS.threshold }),
            terrain: {
                res: 0.875, floor: 'marble', cliff: 'rocks_5', path: 'marble',
                noise: { amp: 0, scale: 9 }, outer: { m: 2, keep: 0, lift: -300 },
                void: { rock: 'rocks_5', glow: 0x1a2040, glowY: -26, fall: -8 },
                features: [
                    { k: 'plateau', x: 0, z: 0, w: 7, d: 56, h: ${LY}, edge: 0.15, float: true, depth: 3.5 },
                ],
            },
            doors: [
                { id: 'up', wall: 'free', x: 0, z: 26.6, y: ${LY}, face: 0, leaf: '${PLAIN}', label: 'THE DEEP HALLS', action: { room: 'hwing_deeper', at: 'down' } },
                { id: 'threshold', wall: 'free', x: 0, z: -26.6, y: ${LY}, face: 180, leaf: '${PLAIN}', label: 'H-WING', action: { room: 'hwing_threshold', at: 'hall' } },
            ],
            counters: [],
            props: [
${pr(lastProps)}
            ],
            agents: [], npcSpots: [], onlineSpots: [], lines: [],
            spawn: { x: 0, z: 24, face: 0 },
        },`;

/* THE THRESHOLD: the floor is level FY (the fight's squares: 12 x 12 at 3.5 m (mondo 12-01), centred, the grid's own lines); the landing LY2 = FY + 7
   at its north edge, the flight down between them; everything else is scenery off the grid */
const TW = 168, FY = 7, LY2 = 14;
const tProps = [];
const TP = (key, x, z, more) => tProps.push(Object.assign({ key, x: r2(x), z: r2(z) }, more || {}));
TP('floor_seams', 0, 0, { y: FY, n: 12 });
TP('threshold_dais', 0, 0, { y: FY, daisR: 32, drop: 2.5 });
TP('threshold_dome', 0, 0, { y: FY + 30, domeR: 82, squash: 0.52, holeDeg: 11 });
/* the twelve bronze gates on the dais, between the floor's corners and its rim, every one facing the floor (none in the flight's way) */
for (let k = 0; k < 12; k++) {
    const deg = 15 + k * 30, a = deg * Math.PI / 180, R = 30.2;
    const x = Math.sin(a) * R, z = -Math.cos(a) * R;   // compass degrees: 0 = north (-z)
    TP('jt_bronze_gate', x, z, { y: FY - 2.5, face: (deg + 180) % 360, noBlock: true });
    if (k % 2 === 0) TP('cnd_floor_brass', x * 0.93, z * 0.93, { y: FY - 2.5 });
    else TP('cnd_floor_brass', x * 0.93, z * 0.93, { y: FY - 2.5, noLight: true });
}
/* the landings: white doors standing alone on floating marble, at every height, all round (a landing's top = its row's y + 8.0) */
const LANDS = [[200, 43, 12, 0], [235, 51, 26, 30], [262, 41, 5, 0], [300, 57, 34, 0], [328, 46, 18, 45], [32, 49, 22, 0], [64, 42, 9, 20],
               [96, 55, 30, 0], [128, 45, 15, 0], [160, 52, 38, 60], [180, 67, 20, 0], [280, 69, 44, 0], [20, 71, 50, 0], [140, 73, 52, 0]];
LANDS.forEach(([deg, R, top, ajar]) => {
    const a = deg * Math.PI / 180, x = Math.sin(a) * R, z = -Math.cos(a) * R;
    TP('jt_float_landing', x, z, { y: r2(top - 8.0), face: (deg * 7) % 360 });
    TP('lone_door', x - Math.sin(a) * 1.8, z + Math.cos(a) * 1.8, { y: top, face: (deg + 180) % 360, ajar });   // on the landing's near half, facing the floor
});
/* the stairs that join them, and the ones that go nowhere (a flight rises 4.8 m over 8 m along its +x) */
[[215, 46, 10, 300], [250, 47, 19, 210], [315, 52, 25, 40], [45, 46, 14, 120], [80, 49, 20, 350], [112, 50, 23, 200], [150, 49, 28, 80],
 [190, 60, 26, 150], [270, 63, 38, 10], [345, 63, 30, 260], [10, 61, 40, 170], [120, 65, 44, 300]].forEach(([deg, R, y, face]) => {
    const a = deg * Math.PI / 180;
    TP('jt_float_stair', Math.sin(a) * R, -Math.cos(a) * R, { y, face });
});
/* the landing you arrive on: two candles at the door, and the lit stair's foot */
TP('cnd_floor_brass', -2.6, -44.1, { y: LY2 }); TP('cnd_floor_brass', 2.6, -44.1, { y: LY2 });
TP('cnd_floor_brass', -4.2, -22.1, { y: FY }); TP('cnd_floor_brass', 4.2, -22.1, { y: FY });
/* THE THRESHOLD'S FLOOR + ITS LIGHT (2026-12-28, the visual pass): the floor is a clock with no hands, laid flat into the stone (twelve marks for the twelve gates, a sun and
   a moon that face each other across the middle, one half of it warm and one cold: Janus looks both ways); every other gate leaks its own light; clouds of colour far below
   and round the dome. No square moves and nothing stands on the floor */
const inlay = [];
{   const BR = 0x86603a, WARM = 0xff9a4a, COLD = 0x2ab4b4, R = v => Math.round(v * 1000) / 1000;
    const ring = (r, w, tint, glow, o) => inlay.push(Object.assign({ s: 'cyl', p: [0, 0.012, 0], r, ri: R(r - w), h: 0.012, seg: 64, tint, glow }, o || {}));
    ring(20.3, 0.16, BR, 0.25); ring(19.7, 0.07, BR, 0.25); ring(16.4, 0.1, BR, 0.25); ring(9.2, 0.16, BR, 0.25); ring(8.7, 0.06, BR, 0.25);
    ring(18.4, 0.12, WARM, 0.5, { a0: 45, arc: 180 }); ring(18.4, 0.12, COLD, 0.5, { a0: 225, arc: 180 });
    const pt = (r, d) => [R(Math.sin(d * Math.PI / 180) * r), R(-Math.cos(d * Math.PI / 180) * r)], poly = (pts, tint, glow, y) => inlay.push({ s: 'poly', p: [0, y || 0.012, 0], h: 0.012, pts, tint, glow });
    for (let k = 0; k < 12; k++) { const d = 15 + k * 30, warm = d > 135 && d < 315, c = warm ? WARM : COLD;   // a kite for each gate
        poly([pt(19.4, d), pt(17.9, d + 1.8), pt(14.6, d), pt(17.9, d - 1.8)], k % 2 ? BR : c, k % 2 ? 0.25 : 0.45); for (const e of [-10, -5, 5, 10]) poly([pt(17.8, d + e - 0.25), pt(17.8, d + e + 0.25), pt(16.6, d + e + 0.25), pt(16.6, d + e - 0.25)], BR, 0.25); }
    /* the sun, south-west: a disc and sixteen rays; the moon, north-east: a disc with the dark laid over it */
    const S = pt(5.2, 225), M = pt(5.2, 45), at = (c, r, d) => { const q = pt(r, d); return [R(c[0] + q[0]), R(c[1] + q[1])]; };
    inlay.push({ s: 'cyl', p: [S[0], 0.012, S[1]], r: 1.35, h: 0.014, seg: 40, tint: WARM, glow: 0.5 }, { s: 'cyl', p: [S[0], 0.014, S[1]], r: 1.05, ri: 0.98, h: 0.014, seg: 40, tint: 0x7a3a10, glow: 0.2 });
    for (let k = 0; k < 16; k++) { const d = k * 22.5, l = k % 2 ? 2.3 : 3.1; poly([at(S, 1.5, d - 5), at(S, l, d), at(S, 1.5, d + 5)], WARM, 0.5); }
    { const a = []; for (let i = 0; i <= 18; i++) a.push(at(M, 2.5, -110 + i * 220 / 18)); const b = at(M, 0.9, 180); for (let i = 0; i < 18; i++) { const f = q => { const w = Math.sin(q / 18 * Math.PI); return [R(a[q][0] + (M[0] - a[q][0]) * 0.62 * w * 0.9), R(a[q][1] + (M[1] - a[q][1]) * 0.62 * w * 0.9)]; }; if (i > 0 && i < 17) poly([a[i], a[i + 1], f(i + 1), f(i)], COLD, 0.45); } void b; }
    for (const [d, r, z] of [[20, 6.9, 0.3], [70, 7.1, 0.22], [350, 5.2, 0.2], [95, 4.6, 0.26], [330, 7.4, 0.16]]) { const c = pt(r, d); poly([at(c, z * 2, 0), at(c, z * 0.6, 45), at(c, z * 2, 90), at(c, z * 0.6, 135), at(c, z * 2, 180), at(c, z * 0.6, 225), at(c, z * 2, 270), at(c, z * 0.6, 315)], COLD, 0.45); }
}
for (let k = 0; k < 12; k += 2) { const deg = 15 + k * 30, a = deg * Math.PI / 180, c = [0x2fe0d0, 0xff5aa8, 0xff9a4a][(k / 2) % 3]; TP('light_glow', Math.sin(a) * 27.4, -Math.cos(a) * 27.4, { y: FY + 0.6, light: { color: c, intensity: 2.4, dist: 24, y: 0 }, glow: { y: 0, size: 5, color: c } }); }
TP('light_glow', S2(225)[0], S2(225)[1], { y: FY + 3, light: { color: 0xff9a4a, intensity: 1.2, dist: 15, y: 0 } }); TP('light_glow', S2(45)[0], S2(45)[1], { y: FY + 3, light: { color: 0x2fd8d0, intensity: 1.2, dist: 15, y: 0 } });
TP('ship_space', 0, 0, { open: true, world: 'NONE', sky: 'threshold', skyGain: 1.05, skyTurn: 180, far: 210, sunk: true, y: 0 });
function S2(d) { return [Math.sin(d * Math.PI / 180) * 7, -Math.cos(d * Math.PI / 180) * 7]; }
const thresh = `        hwing_threshold: {
            label: 'THE THRESHOLD',
            kind: 'box', noWalkers: true,
            parti: 'A floor of 10 x 10 squares hangs in the dark under a stone dome with an open eye. A flight comes down to it from the door you came in by; twelve bronze gates ring it; white doors stand alone on floating landings all round, joined by stairs that go nowhere.',
            typology: 'grid',
            shell: hqAstralShell({ w: ${TW}, d: ${TW}, h: 80, wallH: 80, floor: 'calm_obsidian_plain', apron: 'calm_obsidian_plain', skirt: 'rocks_5', apronColor: 0x2a2a34, floorColor: 0x30303c,
                mood: { lamp: 0xffc080, glow: 0xffa860, strip: 0xffd8a0, light: 0xa8b8ff, ambient: 0.34, night: 1 },
                sky: { night: 1, lock: true, tint: 0x0b0c1e, tintAmt: 0.95, stars: 1.4, nebula: 0.3, fog: { color: 0x101322, amount: 0.42, top: 0.06, band: 0.5, density: 0.007 }, scenery: 'none', doors: false },
                lights: [{ x: 0, z: 0, y: ${FY + 14} }, { x: -12, z: -12, y: ${FY + 6} }, { x: 12, z: 12, y: ${FY + 6} }, { x: 12, z: -12, y: ${FY + 6} }, { x: -12, z: 12, y: ${FY + 6} }],
                plate: { x: 0, z: -44.1, y: ${LY2 + 3.4} }, look: HQ_ROOM_LOOKS.threshold,
                atmos: { kind: 'motes', n: 120, color: 0xb8c4ff } }),
            terrain: {
                res: 0.875, floor: 'calm_obsidian_plain', cliff: 'rocks_5', path: 'marble',
                noise: { amp: 0, scale: 9 }, outer: { m: 2, keep: 0, lift: -300 },
                void: { rock: 'rocks_5', glow: 0x1a2048, glowY: -30, fall: -8 },
                features: [
                    { k: 'plateau', x: 0, z: 0, w: 42, d: 42, h: ${FY}, edge: 0.15, float: true, depth: 2.5 },
                    { k: 'plateau', x: 0, z: -42, w: 7, d: 7, h: ${LY2}, edge: 0.15, float: true, depth: 2.0 },
                    { k: 'ramp', x0: 0, z0: -21, x1: 0, z1: -38.5, w: 7, h0: ${FY}, h1: ${LY2}, stairs: true, float: true },
                    { k: 'arch', id: 'thr:clock', x: 0, z: 0, rot: 0, y: ${FY}, solid: false, cast: false, parts: ${JSON.stringify(inlay)} },
                ],
            },
            doors: [
                { id: 'hall', wall: 'free', x: 0, z: -45.1, y: ${LY2}, face: 180, leaf: '${PLAIN}', label: 'THE LAST HALL', action: { room: 'hwing_lasthall', at: 'threshold' } },
            ],
            counters: [],
            props: [
${pr(tProps)}
            ],
            agents: [],
            crowdAll: true,
            npcSpots: [{ x: 0, z: 8.75, y: ${FY}, face: 0, race: 'janus', gender: 'male', label: 'JANUS · BOSS', stay: true, boss: true }],
            onlineSpots: [], lines: [],
            spawn: { x: 0, z: -41, face: 180 },
            battle: { on: true, pvp: true, label: 'The Threshold', S: 12, sq: 3.5, x: 0, z: 0 },   // THE PVP BOARD (mondo 12-01: "make it a PvP map too"): the 12 x 12 floor itself, the arenas' own house
        },`;

const block = `        /* <H-WING> — WRITTEN BY docs/plans/door-hq-2/hwing.js (edit the tool, run --write). DOOR HQ 2.0 wave 4 (2026-11-26), plans/5_h_wing.png:
           H-WING is on no level. Yellowed halls laid out like a dungeon (a plan room: halls 7 m wide, a 3.5 m ceiling, an even grid of
           tubes); a plain door from every level of the building on its outer walls (the Ring, the Lobby's upper level, the Garage, the
           Works top / middle / bottom), so it is also the shortcut network. On the blocks between the halls: the uncanny rooms (the
           Swimming Pool, the Garden, Home, the Thirteenth Floor, the Mandela Room, the Upside-Down Room) and four VIGNETTES, small open
           rooms under another sky with a lone door across them that comes out on another face of the same block. Every door here is
           an ordinary door for now (the impossible-doors thread may turn them into portals).
           THE DEEP HALLS + THE THRESHOLD (2026-12-01): the back halls' door 'deep' leads down three stretches to Janus's room. */
${halls}
${desert}
${pines}
${corn}
${moon}
${deep}
${deeper}
${lastHall}
${thresh}
        /* </H-WING> */`;

if (process.argv.includes('--write')) {
    const f = path.join(__dirname, '..', '..', '..', 'data.js');
    const src = fs.readFileSync(f, 'utf8');
    const a = src.indexOf('        /* <H-WING>'), b = src.indexOf('        /* </H-WING> */');
    if (a < 0 || b < 0) { console.error('the H-WING markers are not in data.js'); process.exit(1); }
    /* THE PVP MAPS' ROOMS (12-25, bake-pvp-map.js) stand between THE LAST HALL and THE THRESHOLD: not ours, they stay word for word */
    const mine = src.slice(a, b), k = mine.indexOf('        /* PVP-MAPS'), e = mine.lastIndexOf('        /* PVP-MAP-END'), T0 = '        hwing_threshold: {';
    const pvp = (k >= 0 && e >= 0) ? mine.slice(k, mine.indexOf('\n', e) + 1) : '';
    fs.writeFileSync(f, src.slice(0, a) + block.replace(T0, () => pvp + T0) + src.slice(b + '        /* </H-WING> */'.length));
    console.log('wrote', props.length, 'props,', doors.length, 'doors,', feats.length, 'hall rows into data.js');
} else console.log(block);
