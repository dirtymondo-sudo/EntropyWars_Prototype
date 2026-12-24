#!/usr/bin/env node
/* bake-dutchman.js — THE FLYING DUTCHMAN, BELOW DECK (2026-12-24, mondo's OK on the plan + mock-ups, /mnt/project-files/dutchman-below-deck/: "build it as drawn").
   Writes ONE room, `site_prebuilt_revenge_below` (site prebuilt_revenge, part `below`), into data.js between DUTCHMAN-BELOW-BEGIN / END, and the six ship
   parts' catalogue rows between DUTCHMAN-KIT-BEGIN / END. It stands for the three old rooms (gun deck, cabin, hold: DOOR_HQ.retired), so no deck loads.
   `--dry-run` = the counts and the walk check. Never hand-edit between the markers; edit this tool and rerun, then `node bake-map.js site_prebuilt_revenge_below`.
   THE SQUARES (3.5 m): u 0..17 stern to bow (east), v 0..7 port (north) to starboard. Heights: the bilge 0 (water 1.1 deep), the hold 1.75, the gun deck 7,
   the underside of the main deck 10.5. Every solid thing fills whole squares (`fill`); the hull's curve, its ribs and the stern windows stand OUTSIDE the
   squares a fight uses. The woodwork = bake-dutchman-kit.py's GLBs (docs/areas/dutchman/kit.json: where each stands), drawn only: what the walker
   and the fight meet are the ghost walls and floors here. Notes: docs/notes/areas-complexes.md "THE FLYING DUTCHMAN, BELOW DECK". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), C = 3.5;
const ID = 'site_prebuilt_revenge_below', DECK = 'site_prebuilt_revenge_deck', KIT = require('./docs/areas/dutchman/kit.json');
const r2 = v => Math.round(v * 100) / 100, X = u => r2((u - 9) * C), Z = v => r2((v - 4) * C);
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const HOLD = 1.75, GUN = 7, TOP = 10.5, W = 24 * C, D = 12 * C, PLANK = 'urban:WoodFlooring1a', OLD = 'urban:WoodFlooring1b', HULL = 'urban:WoodCladding2a';
const F = [], props = [], npc = [], stops = [];

/* ── THE KIT ── */
const rect = (u0, v0, u1, v1, h, key) => F.push({ k: 'plateau', x: r2((X(u0) + X(u1)) / 2), z: r2((Z(v0) + Z(v1)) / 2), w: r2(X(u1) - X(u0)), d: r2(Z(v1) - Z(v0)), h, edge: 0.05, key });
const deck = (u0, v0, u1, v1, y, key) => F.push({ k: 'bridge', x0: X(u0), z0: Z((v0 + v1) / 2), x1: X(u1), z1: Z((v0 + v1) / 2), w: r2(Z(v1) - Z(v0)), y, absY: true, key, tint: 0xe8b88c, rails: false, plain: true });
let wn = 0;
/* a wall nobody draws, on a square line: axis 'u' = along the line v = at, 'v' = along u = at; from y0 up h */
const wall = (axis, at, a, b, y0, h, t) => { const j = (++wn % 9) * 0.004;
    F.push(Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(a) + j), z0: Z(at), x1: r2(X(b) - j), z1: Z(at) } : { x0: X(at), z0: r2(Z(a) + j), x1: X(at), z1: r2(Z(b) - j) }, { t: t || 0.2, ghost: true, rail: false, h, y: r2(y0 + h) }, y0 > 0 ? { y0 } : {})); };
/* whole squares filled solid, h high from the floor y0 (three strips a square: one 3.5 m blocker is a capsule whose round ends reach over the next) */
/* (over the space beside the hold a gun's square is solid from the bilge up: a fight reads the LOWEST top of a square, and took the floor under the guns for the deck: fighters stood inside the barrels) */
const fill = (u, v, y0, h, nu) => { if (y0 === GUN && (v === 0 || v === 6) && u >= 6 && u < 13) { h += GUN; y0 = 0; } for (let i = 0; i < 3; i++) { const z = r2(Z(v) + C * (i + 0.5) / 3);
    F.push(Object.assign({ k: 'wall', x0: r2(X(u) + 0.6), z0: z, x1: r2(X(u + (nu || 1)) - 0.6), z1: z, t: 1.16, ghost: true, rail: false, h, y: r2(y0 + h) }, y0 > 0 ? { y0 } : {})); } };
/* a model at square spot (u, v), its foot at y (metres from the bilge floor); never a blocker of its own: `fill` is what is solid */
/* (NOTHING THAT STANDS IS TALLER THAN 1.98 m: a fight cuts the picture 2 m over the feet, and a gun or a crate sliced there shows its black inside) */
const put = (key, u, v, y, face, x) => { if (key === 'psx_wooden_crate_5') x = { h: 0.98 }; props.push(Object.assign({ key, x: X(u), z: Z(v), y: r2(y), floor: true, noSeat: true, noBlock: true }, face ? { face } : {}, x || {})); };
const lamp = (u, v, top) => props.push({ key: 'ship_lantern', x: X(u), z: Z(v), ceil: true, y: r2(top), h: 0.62 });
const glow = (u, v, y, color, intensity, dist) => props.push({ key: 'light_glow', x: X(u), z: Z(v), y: r2(y), noSeat: true, light: { color, intensity, dist, y: 0 } });
const who = (race, u, v, face, y, x) => Object.assign({ x: X(u), z: Z(v), face, race }, y > 0 ? { y } : {}, x || {});
const stop = (u, v, y) => stops.push([u, v, y]);
const WARM = 0xff9c50, SEA = 0x58e0b8, MOON = 0x9cc0ff, RED = 0xff5a30;

/* ════ THE FLOORS ════ */
/* outside: the sea, a floor under it and water on whole squares (never entered: the hull's walls stand between) */
rect(-3, -2, 21, 0, 5.2, 'sand_dark'); rect(-3, 7, 21, 10, 5.2, 'sand_dark'); rect(-3, -0.2, -1, 7.2, 5.2, 'sand_dark'); rect(17.2, -0.2, 21, 7.2, 5.2, 'sand_dark');
const sea = (u0, v0, u1, v1) => { const ew = (u1 - u0) >= (v1 - v0); F.push({ k: 'stream', absY: true, pts: ew ? [[X(u0 + 0.5), Z((v0 + v1) / 2)], [X(u1 - 0.5), Z((v0 + v1) / 2)]] : [[X((u0 + u1) / 2), Z(v0 + 0.5)], [X((u0 + u1) / 2), Z(v1 - 0.5)]], w: r2((ew ? v1 - v0 : u1 - u0) * C), y: 6.6, depth: 0.9, key: 'water', look: 'deep_water', bank: 0.3 }); };
sea(-3, -2, 14, 0); sea(-3, 7, 14, 9); sea(-3, 0, -1, 7);
/* solid under the great cabin and the after end of the gun deck; the hold's floor; the flooded bilge is the room's own floor */
rect(0, 0, 6, 7, GUN - 0.1, PLANK);  rect(9, 0.9, 17, 6.1, HOLD, OLD);
/* the bilge's water, square by square: everything aft of the hold's step but the three wooden steps up */
F.push({ k: 'stream', absY: true, pts: [[X(6.5), Z(3.5)], [X(7.5), Z(3.5)]], w: 5 * C, y: 1.6, depth: 1.1, key: 'water', bank: 0.2 },
    { k: 'stream', absY: true, pts: [[X(8.5), Z(3.5)], [X(8.5), Z(5.5)]], w: C, y: 1.6, depth: 1.1, key: 'water', bank: 0.2 },
    { k: 'pool', absY: true, x: X(8.5), z: Z(1.5), r: 1.5, rz: 1.5, y: 1.6, depth: 1.1, key: 'water', bank: 0.2 });
/* the gun deck and the berth over the hold; the hatch (u 9..12, v 2..5) is open: two rows of air and the stair */
deck(0, 1, 4.1, 6, GUN, PLANK); deck(4, 0, 9, 7, GUN, PLANK); deck(8.86, 0, 12.14, 2, GUN, PLANK); deck(8.86, 5, 12.14, 7, GUN, PLANK); deck(12, 0, 17.1, 7, GUN, PLANK);   // (past the berth's taper too: it is the hold's ceiling there)

/* ════ THE STAIRS ════ */
const stair = (id, x0, z0, x1, z1, w, h0, h1) => F.push({ k: 'ramp', id, absY: true, x0, z0, x1, z1, w, h0, h1, stairs: true, built: true, model: 'wood', key: PLANK, edge: 0.05 });
stair('dut:hatch', X(12), Z(4.5), r2(X(9) - 0.4), Z(4.5), 3.1, HOLD, GUN);
stair('dut:bilge', X(8), Z(2.5), r2(X(9) + 0.4), Z(2.5), 3.3, 0, HOLD);
/* THE COMPANION: one square of steps, then the landing under the deck's own hood, where the door is */
deck(4, 0, 5, 1, GUN + 1.75, PLANK); fill(4, 0, GUN, 1.45); stair('dut:companion', X(4.5), Z(2), X(4.5), r2(Z(1) - 0.4), 3.1, GUN, GUN + 1.75);

/* ════ THE WALLS (ghosts on the square lines; the hull that is drawn curves outside them) ════ */
/* (the hull's own walls run 3 m past the deck over them: nothing in the ship is a step onto their tops, find-softlocks.js) */
const UP = TOP - GUN + 3, IN = GUN - 0.3 - 0;
/* the great cabin, the bulkhead (doorway on square v 3), the gun deck's sides, the partition, the berth's taper */
wall('u', 1, 0, 4, GUN, UP); wall('u', 6, 0, 4, GUN, UP); wall('v', 0, 1, 6, GUN, UP);
wall('v', 4, 0, 3, GUN, UP); wall('v', 4, 4, 7, GUN, UP); wall('u', 0, 4, 13, GUN, UP); wall('u', 7, 4, 13, GUN, UP);
wall('v', 13, 0, 3, GUN, UP); wall('v', 13, 4, 7, GUN, UP); wall('u', 1, 13, 15, GUN, UP); wall('u', 6, 13, 15, GUN, UP);
wall('v', 15, 1, 2, GUN, UP); wall('v', 15, 5, 6, GUN, UP); wall('u', 2, 15, 17, GUN, UP); wall('u', 5, 15, 17, GUN, UP); wall('v', 17, 2, 5, GUN, UP);
/* the companion's open side: its rail */
wall('v', 5, 0, 1.95, GUN, 3.5, 0.12);
/* the hold and the bilge */
wall('u', 1, 6, 17, 0, IN); wall('u', 6, 6, 17, 0, IN); wall('v', 6, 1, 6, 0, IN); wall('v', 17, 1, 6, 0, IN);
/* NO SQUARE OUTSIDE THE HULL (a fight cuts its board from the whole room): every square that is not the ship's is filled to over the deck, so nobody is
   seated on it, thrown onto it or walks it. Whole rows, never drawn; the same under the gun deck's sides, outside the hold */
const out = (u0, u1, v, h) => F.push({ k: 'wall', x0: r2(X(u0) + 1.75), z0: Z(v + 0.5), x1: r2(X(u1) - 1.75), z1: Z(v + 0.5), t: 3.46, ghost: true, rail: false, h, y: h });
const OVER = TOP + 3;
[-2, -1, 7, 8, 9].forEach(v => out(-3, 21, v, OVER)); for (let v = 0; v < 7; v++) { const b = (v === 0 || v === 6) ? 13 : (v === 1 || v === 5) ? 15 : 17; out(-3, (v === 0 || v === 6) ? 4 : 0, v, OVER); out(b, 21, v, OVER); }
/* ... and the fight is told so in the room's own word (data.js hqFieldOutOf): a filled square alone is a ledge of three levels at most, and a jumper could climb onto it (the mast's square too) */
const inShip = (u, v) => !(u === 7 && v === 3) && u >= 0 && u < 17 && (u < 4 ? v >= 1 && v < 6 : u < 13 ? v >= 0 && v < 7 : u < 15 ? v >= 1 && v < 6 : v >= 2 && v < 5);
const FIELD_OUT = { nx: 24, nz: 12, x0: X(-3), z0: Z(-2), C, d: Buffer.from(Array.from({ length: 288 }, (_, i) => inShip(i % 24 - 3, Math.floor(i / 24) - 2) ? 0 : 3)).toString('base64') };
/* the hatch's coaming and ropes */
wall('u', 2, 9, 12, GUN, 1.1, 0.12); wall('u', 5, 9, 12, GUN, 1.1, 0.12); wall('v', 12, 2, 5, GUN, 1.1, 0.12); wall('v', 9, 2, 4, GUN, 1.1, 0.12);
/* the main mast, from the bilge up through both decks */
F.push({ k: 'wall', x0: r2(X(7.5) - 0.3), z0: Z(3.5), x1: r2(X(7.5) + 0.3), z1: Z(3.5), t: 1.7, ghost: true, rail: false, h: GUN + UP, y: GUN + UP });

/* ════ THE SHIP'S OWN WOODWORK ════ */
for (const k of Object.keys(KIT)) if (k !== 'dut_hammock' && k !== 'dut_lashing') props.push({ key: k, x: KIT[k].x, z: KIT[k].z, y: KIT[k].y, face: 180, sunk: true, noSeat: true, noBlock: true });
const sling = (u, v, y, x) => put('dut_hammock', u, v, y, 0, x);

/* ════ CARGO: heaps that fill one square each ════ */
const heap = { crates: [['psx_wooden_crate_5', -.6, .5, 0, 3], ['psx_wooden_crate_5', .55, .5, 0, 354], ['psx_wooden_crate_5', -.05, .5, .98, 12], ['psx_wooden_crate_5', -.6, -.65, 0, 90], ['mh_crate', .4, -.6, 0, 14], ['mh_crate', 1.15, -.55, 0, 40], ['mh_crate', .75, -.55, .65, 5]],
    barrels: [['mh_barrel', -1, .8, 0, 0], ['mh_barrel', -.15, .9, 0, 20], ['mh_barrel', .7, .8, 0, 50], ['mh_barrel', -.6, 0, 0, 70], ['mh_barrel', .3, .05, 0, 10], ['mh_barrel', -.55, .6, .93, 30], ['mh_barrel', .3, .65, .93, 80], ['mh_barrel', 1.1, -.3, 0, 0], ['wooden_barrel', -1, -.9, 0, 0]],
    sacks: [['mh_sack', -.6, .4, 0, 0], ['mh_sack', 0, .7, 0, 60], ['mh_sack', .7, .6, 0, 200], ['mh_sack_laying', .6, -.3, 0, 30], ['mh_sack_laying', -.2, -.7, 0, 110], ['mh_sack_laying', -.3, -.1, .27, 10], ['mh_sack_laying', -1.1, -.3, 0, 80], ['mh_crate', 1.1, -.9, 0, 12]],
    powder: [['mh_barrel', -.8, -.6, 0, 0], ['mh_barrel', 0, -.8, 0, 30], ['mh_barrel', .85, -.6, 0, 80], ['mh_barrel', -.4, .2, 0, 60], ['mh_barrel', .5, .25, 0, 15], ['mh_barrel', -.35, -.55, .93, 10], ['mh_barrel', .4, -.45, .93, 45]] };
/* turn = the heap's back: 0 = its tall side to starboard (+z), 180 = to port */
const stack = (name, u, v, y, turn, h) => { const s = turn === 180 ? -1 : 1; heap[name].forEach(q => put(q[0], u + 0.5 + s * q[1] / C, v + 0.5 + s * q[2] / C, y + q[3], (q[4] + (turn || 0)) % 360)); if (h !== 0) fill(u, v, y, h || 1.75); };

/* ════ THE GUN DECK: eight guns run out, one square each; between them the powder, the shot, the ropes ════ */
[5, 7, 9, 11].forEach(u => { put('ship_cannon', u + 0.5, 0.42, GUN, 90, { span: 2.5 }); fill(u, 0, GUN, 1.75); put('ship_cannon', u + 0.5, 6.58, GUN, 270, { span: 2.5 }); fill(u, 6, GUN, 1.75); });
stack('powder', 6, 0, GUN, 0);
put('skull_pile', 8.3, 0.45, GUN, 180); put('mh_crate', 8.75, 0.35, GUN, 20); put('mh_crate', 8.72, 0.7, GUN, 80); put('mh_crate', 8.74, 0.5, GUN + 0.65, 50); put('rope_coils', 8.45, 0.8, GUN, 40); fill(8, 0, GUN, 1.2);
stack('crates', 10, 0, GUN, 180);
put('ship_anchor', 12.45, 0.45, GUN, 15, { h: 1.95 }); put('rope_coils', 12.5, 0.78, GUN, 0, { span: 1.5 }); fill(12, 0, GUN, 1.75);
put('rope_coils', 4.45, 6.5, GUN, 0, { span: 1.7 }); put('rope_coils', 4.5, 6.45, GUN + 0.5, 70, { span: 1.4 }); put('mh_sack', 4.2, 6.25, GUN, 0); put('mh_barrel', 4.78, 6.75, GUN, 0); fill(4, 6, GUN, 1.2);
stack('barrels', 6, 6, GUN, 0);
put('sea_chest', 8.35, 6.6, GUN, 200, { h: 0.95 }); put('sea_chest', 8.72, 6.45, GUN, 160, { h: 0.8 }); put('rope_coils', 8.35, 6.2, GUN, 20, { span: 1 }); fill(8, 6, GUN, 1.2);   // the shot locker
stack('crates', 10, 6, GUN, 0);
put('rope_coils', 12.5, 6.5, GUN, 330, { span: 1.8 }); put('rope_coils', 12.45, 6.5, GUN + 0.55, 60, { span: 1.4 }); put('mh_barrel', 12.2, 6.2, GUN, 0); put('mh_barrel', 12.8, 6.8, GUN, 40); fill(12, 6, GUN, 1.2);
[[6.5, 1.55], [6.5, 1.8], [6.5, 5.2], [6.5, 5.45]].forEach(h => sling(h[0], h[1], GUN + 2.3));      // hammocks slung beam to beam over the crews' heads
put('floor_stain', 5.6, 4.1, GUN + 0.02); put('paper_sheet', 8.6, 5.3, GUN + 0.02, 300);                    // the gunnery table, unsigned
[[5.5, 2], [5.5, 5], [8.6, 1.4], [8.6, 5.6], [12.5, 1.4], [12.5, 5.6]].forEach(l => lamp(l[0], l[1], TOP - 0.47));

/* ════ THE CREW BERTH ════ */
[[14, 1.35], [14, 1.7], [14, 5.3], [14, 5.65]].forEach(h => sling(h[0], h[1], GUN + 1.0)); [[14, 1.35], [14, 5.65]].forEach(h => sling(h[0], h[1], GUN + 2.3));
fill(13, 1, GUN, 1.2); fill(14, 1, GUN, 1.2); fill(13, 5, GUN, 1.2); fill(14, 5, GUN, 1.2);
put('trestle_table', 14.5, 3.5, GUN, 0, { span: 3.3 }); put('mh_stool', 14.2, 3.12, GUN, 0); put('mh_stool', 14.75, 3.1, GUN, 0); put('mh_stool', 14.3, 3.9, GUN, 0); put('mh_stool', 14.8, 3.88, GUN, 0); put('cnd_clump_5', 14.5, 3.5, GUN + 1.13); put('mel_broken_bottle_green', 14.75, 3.46, GUN + 1.13); fill(14, 3, GUN, 1.2);
put('west_stove', 16.5, 3.5, GUN, 270, { h: 1.9 }); put('mh_barrel', 16.2, 3.8, GUN, 0); fill(16, 3, GUN, 1.75);
put('instrument_whistle', 14.25, 3.55, GUN + 1.13, 0, { rot: 15 }); put('mh_sack_laying', 15.3, 2.25, GUN, 20); put('mh_sack_laying', 15.4, 4.75, GUN, 100);
lamp(15.4, 4.2, TOP - 0.47); lamp(14, 2.5, TOP - 0.47);

/* ════ THE GREAT CABIN ════ */
F.push({ k: 'arch', id: 'dut:rug', x: 0, z: 0, y: 0, parts: [{ s: 'box', p: [X(2), GUN, Z(3.5)], size: [7, 0.02, 10.5], key: 'parchment', tint: 0xb08a3a }, { s: 'box', p: [X(2), GUN + 0.01, Z(3.5)], size: [6.7, 0.02, 10.2], key: 'leather', tint: 0x9a2c26 },
    /* THE LOG, open at tomorrow, and the chart under it */ { s: 'box', p: [X(2.5), GUN + 1.13, Z(3.5)], size: [0.8, 0.012, 1.3], ry: 6, key: 'parchment', tint: 0xe8d8b0 }, { s: 'box', p: [r2(X(2.5) + 0.02), GUN + 1.142, r2(Z(3.5) - 0.17)], size: [0.42, 0.03, 0.3], ry: -8, tint: 0xf4ecd8 }, { s: 'box', p: [r2(X(2.5) + 0.02), GUN + 1.142, r2(Z(3.5) + 0.15)], size: [0.42, 0.03, 0.3], ry: -4, tint: 0xeee4cc }] });
put('royal_bed', 0.5, 1.5, GUN, 0, { span: 3.1 }); fill(0, 1, GUN, 1.2);
[[2.32, 0], [2.72, 0], [3.28, 0], [3.68, 0]].forEach(b => put('west_bookcase', b[0], 1.18, GUN, 180, { h: 1.95 })); put('ship_model', 2.5, 1.55, GUN, 90, { span: 1.4 }); put('mh_chest', 3.5, 1.6, GUN, 180); fill(2, 1, GUN, 1.75); fill(3, 1, GUN, 1.75);
/* THE CAPTAIN’S TABLE: the log open at tomorrow, the fiddle, the candles */
put('trestle_table', 2.5, 3.5, GUN, 90, { span: 3.3 }); put('wingback_chair', 2.12, 3.5, GUN, 90); fill(2, 3, GUN, 1.2);
const T = GUN + 1.14; put('cnd_clump_5', 2.5, 3.78, T); put('cnd_candle_tall', 2.56, 3.2, T, 0, { h: 0.34 }); put('cnd_candle_tall', 2.45, 3.16, T); put('pen', 2.44, 3.42, T, 60);
put('instrument_violin_lying', 2.52, 3.34, T, 0, { rot: 40 }); put('instrument_violin_bow', 2.45, 3.62, T, 0, { rot: 70 }); put('golden_idol', 2.55, 3.66, T, 90, { h: 0.3 });
put('brass_telescope', 0.45, 4.5, GUN, 270); put('home_map_globe_base', 0.75, 4.75, GUN, 0, { h: 1.0 }); fill(0, 4, GUN, 1.75);
put('sea_chest', 0.5, 5.6, GUN, 0, { h: 1.0 }); put('mh_chest', 0.8, 5.25, GUN, 20); put('retro_radio', 0.2, 5.3, GUN, 320); fill(0, 5, GUN, 1.2);
put('psx_wooden_crate_5', 2.3, 5.65, GUN, 5); put('psx_wooden_crate_5', 2.65, 5.7, GUN, 352); put('psx_wooden_crate_5', 2.5, 5.68, GUN + 0.98, 20); put('mh_crate', 2.35, 5.25, GUN, 30); put('money_sacks', 2.7, 5.3, GUN, 0); fill(2, 5, GUN, 1.75);
put('skull_pile', 3.5, 4.55, GUN, 270, { span: 1.9 }); put('cnd_clump_5', 3.25, 4.3, GUN); fill(3, 4, GUN, 1.2);
put('mh_chest', 3.35, 5.65, GUN, 0, { h: 0.75 }); put('mh_chest', 3.65, 5.3, GUN, 330, { h: 0.7 }); put('rope_coils', 3.3, 5.25, GUN, 0, { span: 1 }); fill(3, 5, GUN, 1.2);
put('picture_round_b', 3.94, 2, GUN + 1.9, 270, { span: 0.9 }); put('ship_wheel', 1.5, 5.93, GUN + 1.6, 0, { span: 1.6 });
[[1.5, 2.3], [1.5, 4.7], [3.3, 3.5]].forEach(l => lamp(l[0], l[1], TOP - 0.4));

/* ════ THE HOLD ════ */
stack('barrels', 9, 1, HOLD, 180); stack('crates', 10, 1, HOLD, 180); stack('sacks', 11, 1, HOLD, 180, 1.2);
put('hb_hanging_cage', 12.5, 1.5, HOLD + 1.3, 20, { h: 2.6 }); put('skull_pile', 12.55, 1.5, HOLD, 200, { span: 1 }); F.push({ k: 'arch', id: 'dut:chain', x: 0, z: 0, y: 0, parts: [{ s: 'box', p: [X(12.5), HOLD + 3.8, Z(1.5)], size: [0.07, 1.3, 0.07], tint: 0x26262a }] }); fill(12, 1, HOLD, 3.5);
put('rope_coils', 13.5, 1.5, HOLD, 0, { span: 2.6 }); put('rope_coils', 13.5, 1.45, HOLD + 0.8, 60, { span: 2.1 }); put('rope_coils', 13.5, 1.5, HOLD + 1.4, 130, { span: 1.6 }); fill(13, 1, HOLD, 1.75);
put('ship_anchor', 14.5, 1.45, HOLD, 30, { h: 1.95 }); put('mh_barrel', 14.2, 1.75, HOLD, 0); put('mh_crate', 14.82, 1.72, HOLD, 30); fill(14, 1, HOLD, 1.75);
stack('crates', 15, 1, HOLD, 180); stack('barrels', 16, 1, HOLD, 180); stack('crates', 10, 3, HOLD, 0);
stack('crates', 9, 5, HOLD, 0); stack('barrels', 12, 5, HOLD, 0); stack('crates', 13, 5, HOLD, 0); stack('sacks', 14, 5, HOLD, 0, 1.2); stack('barrels', 15, 5, HOLD, 0); stack('crates', 16, 5, HOLD, 0);
/* the treasure, which is not on the manifest */
put('sea_chest', 16.5, 3.4, HOLD, 270, { h: 1.15 }); put('money_sacks', 16.4, 3.78, HOLD, 270); put('mh_chest', 16.55, 3.1, HOLD, 280); put('golden_idol', 16.2, 3.25, HOLD, 270, { h: 0.6 }); fill(16, 3, HOLD, 1.2);
put('skull_pile', 16.5, 2.5, HOLD, 270, { span: 2.2 }); fill(16, 2, HOLD, 1.2);
put('sea_chest', 16.5, 4.35, HOLD, 255, { h: 0.9 }); put('mh_chest', 16.5, 4.72, HOLD, 285, { h: 0.7 }); put('mh_lantern_lit', 16.2, 4.55, HOLD, 0, { h: 0.45 }); fill(16, 4, HOLD, 1.2);
put('rowboat', 7.5, 4.5, 0.55, 118, { span: 3.8, sunk: true }); fill(7, 4, 0, 1.6);
put('mh_barrel', 8.4, 1.5, 0.55, 40, { sunk: true }); put('mh_crate', 6.9, 1.6, 0.75, 33, { sunk: true }); put('mh_crate', 6.5, 5.6, 0.72, 70, { sunk: true });
put('wet_floor_sign', 9.35, 4.2, HOLD, 250); put('mop_bucket', 9.3, 2.2, HOLD, 0); put('floor_stain', 13.3, 4.4, HOLD + 0.02); put('floor_stain', 11.6, 2.6, HOLD + 0.02); put('paper_sheet', 12.6, 3.2, HOLD + 0.02, 140);   // Records’ sign, nobody’s bucket, the schedule, wet
[[12.4, 2.5], [14.9, 4.5], [9.2, 1.9], [9.2, 5.1]].forEach(l => lamp(l[0], l[1], GUN - 0.64));

/* ════ THE LIGHT: ten lamps with a real light (three-renderer.js HQ_PROP_LIGHT_MAX) (shell.suns are a closed box's: nothing here) ════ */
glow(1.5, 2.3, TOP - 0.9, WARM, 2.0, 14); glow(2.8, 4.3, TOP - 0.9, WARM, 2.0, 14);
glow(5.5, 2, TOP - 0.9, WARM, 2.0, 14); glow(5.5, 5, TOP - 0.9, WARM, 2.0, 14); glow(8.6, 1.4, TOP - 0.9, WARM, 2.0, 14); glow(8.6, 5.6, TOP - 0.9, WARM, 2.0, 14); glow(12.5, 3.5, TOP - 0.9, WARM, 2.4, 15);
glow(15.4, 3.5, GUN + 1.8, WARM, 1.5, 14); glow(12.4, 2.5, GUN - 1.1, WARM, 2.4, 15); glow(15, 3.6, GUN - 1.1, WARM, 2.4, 15);
glow(6.7, 3.5, 1.6, SEA, 2.2, 12); glow(8.6, 2, 3.6, SEA, 1.2, 10); glow(9.3, 5, GUN - 1.1, WARM, 1.8, 11); glow(4.5, 0.7, TOP + 1, MOON, 1.4, 7); glow(10.5, 3, TOP - 0.3, MOON, 1.2, 11);   // (past ten only on the lamp grid: WebGPU)
/* ════ THE DOORS (ids `deck` + `skylight` are the main deck's own back references) ════ */
const doors = [
    { id: 'deck', wall: 'free', x: X(4.5), z: r2(Z(0) + 0.25), y: GUN + 1.75, onDeck: true, face: 180, leaf: 'leaf_shabby_wood',
      label: 'THE MAIN DECK', sub: 'UP THE COMPANIONWAY · TO THE BOARD', action: { room: DECK, at: 'companionway' },
      desc: 'The companionway up to the main deck — the board, the console, the crossing, the sea going past. The steps are wet on the way up and dry on the way down.' },
    { id: 'skylight', wall: 'free', x: X(1.5), z: r2(Z(1) + 0.3), y: GUN, onDeck: true, face: 180, secret: true, leaf: null, label: 'A DRAUGHT', sub: 'THE CAPTAIN’S SKYLIGHT · UP ONTO THE POOP',
      action: { room: DECK, at: 'skylight' },
      desc: 'A pane over the bunk that is not caulked. It lifts onto the poop. The captain went out this way; the log says so, at tomorrow.' },
];
stop(4.5, 0.6, GUN + 1.75); stop(1.5, 3.5, GUN); stop(3.5, 3.5, GUN); stop(8.5, 1.5, GUN); stop(12.5, 3.5, GUN); stop(13.5, 3.5, GUN); stop(15.5, 2.5, GUN); stop(12.5, 4.5, HOLD); stop(15.5, 3.5, HOLD); stop(9.5, 2.5, HOLD); stop(6.5, 3.5, 0); stop(8.5, 4.5, 0);

/* ════ WHO IS ABOARD (the three rooms' own, on their new squares) ════ */
npc.push(who('pirate', 6.5, 4.5, 270, GUN), who('skeleton', 11.6, 1.5, 0, GUN), who('ghost', 1.5, 2.6, 90, GUN), who('mermaid', 13.5, 2.5, 250, HOLD), who('siren', 9.6, 3.5, 270, HOLD));

const room = {
    label: 'THE FLYING DUTCHMAN · BELOW DECK', sub: 'THE GREAT CABIN · THE GUNS · THE CREW BERTH · THE HOLD', kind: 'box', site: 'prebuilt_revenge', part: 'below',
    shell: { w: W, d: D, h: 14, wallH: 14, dadoH: 1, open: true, edge: 'open', floor: OLD, wall: HULL, dado: HULL, trim: HULL, ceiling: OLD, apron: OLD, skirt: HULL,
        floorColor: 0x9a7a5c, wallColor: 0x8a6a4c, dadoColor: 0x6a4c34, ceilColor: 0x5a4432, pipes: false, strips: false, lights: [], sunShadow: false,
        mood: { light: 0xffd0a0, ambient: 0.42, night: 1, hero: false },
        look: { name: 'THE FLYING DUTCHMAN', retro: { enabled: true, preset: 'dream', pixelSize: 1, ditherStrength: 0.34, grain: 0.025, tintAmount: 0.2, levels: 28 }, cin: { vignette: true, vigAmount: 0.3, vigSize: 0.6 }, nightMood: 0.45, bloom: 0.2 },
        sky: { night: 1, lock: 23, world: { kind: 'plain', sea: true, root: false, r: 70 }, tint: 3362922, tintAmt: 0.4, stars: 0.45, nebula: 0.4, fog: { color: 2374226, amount: 0.5, top: 0.06, band: 0.5, density: 0.007 }, scenery: 'sea' },
        plate: { x: X(12.95), z: Z(1.5), y: GUN + 2.7 } },
    terrain: { floor: OLD, cliff: HULL, path: OLD, res: 0.4375, noise: { amp: 0, scale: 9 }, levelM: 3.5, ghostM: 1.75, crag: false, outer: false, noRescue: true, fieldOut: FIELD_OUT, features: F },
    doors, counters: [], props, agents: [], npcSpots: npc, onlineSpots: [],
    lines: [
        '“Eight guns.” “Sixteen, on the rail.” “Eight down here.” “Eight you can see.”',
        '“Who runs them out?” “The crew.” “There is no crew.” “Then who runs them out?”',
        '“The match is lit.” “It is always lit.” “Since when?” “1717.”',
        '“The log is open.” “At tomorrow.” “Who wrote tomorrow?” “The hand is steady.”',
        '“The captain?” “Not seen.” “Since?” “The log says tomorrow.”',
        '“There is a city under the wake.” “There is always a city under the wake.” “Lit?” “Tonight.”',
        '“The hold is flooding.” “On a schedule.” “Whose?” “Records has a copy. It is wet.”',
        '“That hatch is below the waterline.” “Yes.” “It is open.” “It is oiled.”',
        '“Something keeps it oiled.” “Something down there.” “Atlantis?” “Something down there.”',
    ],
    spawn: { x: X(5.5), z: Z(4.5), face: 90 },
    /* D7 THE REVEAL (2026-09-16): THE GUNS RUN OUT. By night, or one visit in four: a crew at the guns, the lanterns burn red. Lines are Claude's DRAFT (A15) */
    variants: { battle_stations: {
        when: { hours: [21, 5], p: 0.25 },
        label: 'THE FLYING DUTCHMAN · BATTLE STATIONS', sub: 'THE GUNS RUN OUT · THE MATCH IS LIT · CLEAR THE DECK',
        why: 'the guns are run out and there is nobody to have run them; by night the ship fights something',
        door: { sub: 'BATTLE STATIONS · THE GUN DECK' },
        shell: { mood: { light: 0xff6a3a, ambient: 0.34, night: 1, hero: false } },
        drop: ['light_glow', 'paper_sheet'],
        add: [], npcSpots: [
            who('pirate', 5.5, 1.5, 0, GUN, { gender: 'male', say: ['“Run out.” “Run out what?” “The gun.” “At what?” “Run it out.”'] }),
            who('skeleton', 9.5, 1.5, 0, GUN),
            who('skeleton', 5.5, 5.5, 180, GUN, { gender: 'female', say: ['“Something off the port quarter.” “That is starboard.” “Then it is on both.”'] }),
            who('pirate', 9.5, 5.5, 180, GUN, { gender: 'female' }),
            who('pirate', 8.4, 3.2, 270, GUN, { say: ['“Clear the deck.” “Of what?” “Of you.”'] }),
            who('ghost', 1.5, 2.6, 90, GUN), who('mermaid', 13.5, 2.5, 250, HOLD), who('siren', 9.6, 3.5, 270, HOLD) ],
        lines: [
            '“Battle stations.” “Against whom?” “The sea.” “The sea is winning.” “It has been winning since 1717.”',
            '“The crew is at the guns.” “There is no crew.” “Then who is at the guns?” “Do not look.”',
            '“The match is lit.” “It is always lit.” “It is lit MORE.”' ] } },
};
{ const V = room.variants.battle_stations, onGuns = p => p.x > X(4) && p.x < X(13) && p.y > GUN; const g = (u, v, y, c, i, d) => ({ key: 'light_glow', x: X(u), z: Z(v), y: r2(y), noSeat: true, light: { color: c, intensity: i, dist: d, y: 0 } });
  V.add = props.filter(p => p.key === 'light_glow').map(p => onGuns(p) ? Object.assign({}, p, { light: Object.assign({}, p.light, { color: RED, intensity: 1.2 }) }) : p)
      .concat([[5.6, 2.4], [9.4, 1.6], [9.4, 5.4]].map((q, i) => ({ key: 'mh_barrel', x: X(q[0]), z: Z(q[1]), y: GUN, noSeat: true, noBlock: true, rot: i * 40 })),   // the powder, up from the hold, at the guns
          { key: 'paper_sheet', x: X(8.6), z: Z(5.3), y: GUN + 0.02, noSeat: true, face: 300 }); }   // the gunnery table, SIGNED tonight; the log

/* ════ WRITE ════ */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const between = (name, head, body, anchor) => { const a = '/* ' + name + '-BEGIN', b = '/* ' + name + '-END */', i = src.indexOf(a);
    const block = '        ' + a + ' — ' + head + ' */\n' + body + '        ' + b + '\n';
    if (i >= 0) { const s = src.lastIndexOf('\n', i) + 1, e = src.indexOf('\n', src.indexOf(b, i)) + 1; src = src.slice(0, s) + block + src.slice(e); }
    else { const k = src.indexOf(anchor); if (k < 0) throw new Error('no anchor for ' + name); const s = src.lastIndexOf('\n', k) + 1; src = src.slice(0, s) + block + src.slice(s); } };
const rowsOf = (list, ind) => list.map(o => ind + J(o) + ',\n').join('');
let body = '        ' + ID + ': {\n';
for (const k of Object.keys(room)) { const v = room[k];
    if (k === 'terrain') { const t = Object.assign({}, v); delete t.features; body += '            terrain: ' + J(t).slice(0, -1) + ', features: [\n' + rowsOf(F, '                ') + '            ] },\n'; }
    else if (k === 'props' || k === 'lines' || k === 'npcSpots' || k === 'doors') body += '            ' + k + ': [\n' + rowsOf(v, '                ') + '            ],\n';
    else body += '            ' + k + ': ' + J(v) + ',\n'; }
body += '        },\n';
between('DUTCHMAN-BELOW', 'THE FLYING DUTCHMAN, BELOW DECK (2026-12-24): written by `node bake-dutchman.js` (mondo\'s OK on the plan). Never hand-edit between the markers; edit the tool and rerun.', body, 'site_prebuilt_revenge_gundeck: { grown: 2,');
between('DUTCHMAN-KIT', 'the ship\'s own woodwork (bake-dutchman-kit.py): drawn only, stood by bake-dutchman.js', Object.keys(KIT).map(k => '        ' + k + ': { file: \'world/kits/dutchman/' + k + '.glb\', base: \'asset\', h: ' + KIT[k].h + ', foot: 0, mesh: false' + (k === 'dut_hammock' || k === 'dut_lashing' ? ', palette: true' : '') + ', group: \'The Flying Dutchman\' },\n').join(''), 'ship_wheel:               { file:');

/* ── THE WALK CHECK: from the companion's landing, over the whole ship by the walker's own feet ── */
const tmp = path.join(os.tmpdir(), 'ew-dutchman-data.js'); fs.writeFileSync(tmp, src); let bad = 0;
const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp });
const res = JSON.parse(vm.runInContext(`(function () { var info = hqTerrainInfo('${ID}'), R = info.rules, st = 0.4375, seen = {}, n = 0, out = {}; var key = function (x, z, y) { return Math.round(x / st) + ',' + Math.round(z / st) + ',' + Math.round(y / 1.75); };
    var S = [${X(4.5)}, ${Z(0.6)}, ${GUN + 1.75}], y0 = hqTerrainFeet(info, S[0], S[1], S[2]); out.start = y0; var q = [[S[0], S[1], y0]]; seen[key(S[0], S[1], y0)] = 1; out.far = [];
    while (q.length && n < 90000) { var c = q.pop(); n++; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (d) { var x = c[0] + d[0], z = c[1] + d[1], y = hqTerrainFeet(info, x, z, c[2]);
        if (y == null || y - c[2] > R.climb + 0.01) return; if (x < ${X(0) - 0.5} || x > ${X(17) + 0.5} || z < ${Z(0) - 0.5} || z > ${Z(7) + 0.5}) { out.far.push([x, z, y]); return; } var k = key(x, z, y); if (seen[k]) return; seen[k] = 1; q.push([x, z, y]); }); }
    var near = function (p) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) if (seen[key(p[0] + i * st, p[1] + j * st, p[2])]) return true; return false; };
    out.n = n; out.stops = ${JSON.stringify(stops.map(s => [X(s[0]), Z(s[1]), s[2]]))}.map(near); out.feet = ${JSON.stringify(stops.map(s => [X(s[0]), Z(s[1]), s[2]]))}.map(function (p) { return hqTerrainFeet(info, p[0], p[1], p[2] + 0.3); }); return JSON.stringify(out); })()`, D2));
const miss = stops.filter((s, i) => !res.stops[i]);
console.log(ID + ': ' + props.length + ' props, ' + F.length + ' terrain rows · walked ' + res.n + ' spots from ' + res.start + ' · ' + (stops.length - miss.length) + '/' + stops.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + ' · out through the hull: ' + res.far.length + '\n  feet ' + JSON.stringify(res.feet));
bad = miss.length + res.far.length; if (res.far.length) console.log(JSON.stringify(res.far.slice(0, 8)));
if (bad && !process.env.DUTCHMAN_FORCE) { console.error('the walk check failed'); process.exit(1); }
if (!DRY) { fs.writeFileSync(file, src); console.log('data.js written'); }
