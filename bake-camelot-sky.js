#!/usr/bin/env node
/* bake-camelot-sky.js — THE CASTLE IN THE SKY, REBUILT (2026-12-25, mondo: "arent there still like 2 doors to other areas in the castle that are old
   rooms? i want those updated too"). Writes ONE room, `site_prebuilt_camelot_sky` (its own room, his word 11-15), into data.js between CAMELOT-SKY-BEGIN / END:
   the same pale stone and blue cones as the palace below (docs/areas/camelot/castle-kit.js), standing on a cloud.
   21 x 24 squares of 3.5 m, (u west to east, v north to south), mirrored about u = 10.5. FOUR LEVELS, 3.5 m apart, every one solid ground (no slabs):
     THE CLOUD DECK 0 · THE LOWER COURT 3.5 (the fountain) · THE BAILEY 7 (the two gardens) · THE KEEP 10.5 (one walked-in hall, the dragon's).
   THE WAYS: the Spire Room door of the palace's battlements (id `keep`), the chimney from the King's chamber (id `chimney`, secret), THE SKY BRIDGE to
   Heaven's stair (DOOR_HQ.links `skycastle_stair`, east side). `--dry-run` prints the counts and the walk check only; the tool writes nothing when a
   stop is not reached. Notes: docs/notes/areas-complexes.md "THE CASTLE IN THE SKY, REBUILT". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), C = 3.5, ID = 'site_prebuilt_camelot_sky', PAL = 'site_prebuilt_camelot_palace';
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData();
const CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
const OLD = JSON.parse(vm.runInContext(`JSON.stringify((r => ({ n: r.npcSpots, l: r.lines }))(DOOR_HQ.rooms.${ID}))`, D));   // the people's words and the room's lines are read from where they stand today
const say = race => (OLD.n.find(n => n.race === race && n.say) || {}).say;
const { sheet, stoneRail } = require('./docs/areas/camelot/castle-kit.js')(CAT);
const U = n => 'urban:' + n, WALL = 'castle_wall', SLATE = U('MetalRoofTiles1a'), WOOD = 'wood', PLK = 'wood_planks', OAK = U('WoodFlooring1a'), MARB = U('TileMarble1a'), COFF = U('PlasterMasonry1g');
const PALE = 0xfaf4e8, STONE = 0xe8e0d2, STONE2 = 0xb8b0a4, STONE3 = 0xfff6e4, BLUE = 0x4a6cb8, GOLD = 0xd8b050, LEAF = 'leaf_shabby_wood';
const NU = 21, NV = 24, W = NU * C, DD = NV * C, L1 = 3.5, L2 = 7, L3 = 10.5, MU = NU / 2;
const X = u => r2((u - NU / 2) * C), Z = v => r2((v - NV / 2) * C);
const F = [], props = [], npc = [], taken = {}, must = [], arch = [];
const feat = o => F.push(J(o)), raw = s => F.push(s);
const block = (u0, v0, u1, v1, what) => { for (let u = u0; u < u1; u++) for (let v = v0; v < v1; v++) { const k = u + ',' + v; if (taken[k]) throw new Error('two things on square ' + k + ': ' + taken[k] + ' + ' + what); taken[k] = what; } };
const look = (id, P, o) => arch.push(Object.assign({ k: 'arch', id: 'camsky:' + id, x: 0, z: 0, y: 0, parts: P }, o || {}));
const both = f => { f(u => u, a => a, 1); f(u => NU - u, a => (360 - a) % 360, -1); };   // a mirrored pair: the square, the heading, the side
/* a piece in the middle of its own whole square, the square taken */
const B = (key, u, v, face, x) => { block(Math.floor(u), Math.floor(v), Math.floor(u) + 1, Math.floor(v) + 1, key); return dec(key, Math.floor(u) + 0.5, Math.floor(v) + 0.5, face, x); };
const dec = (key, u, v, face, x) => { const o = Object.assign({ key, x: X(u), z: Z(v) }, face != null ? { face } : {}, x || {}); props.push(o); return o; };
/* an unseen wall: what a drawn mass weighs */
const ghost = (x0, z0, x1, z1, t, y0, top) => feat({ k: 'wall', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), t, h: r2(top - y0), y: r2(top), y0: y0 || undefined, ghost: true, rail: false });

/* ══ THE GROUND: three stone steps on the cloud, the flights between them ══ */
const T1 = [2, 12, 19, 18], T2 = [2, 1, 19, 12], T3 = [5, 1, 16, 8], KEEP = [6, 1, 15, 7];
const FRONT = [9, 18, 12, 21], FLB = [[5, 12, 7, 15], [14, 12, 16, 15]], FLC = [9, 8, 12, 11];
const tier = (q, h) => feat({ k: 'plateau', x: X((q[0] + q[2]) / 2), z: Z((q[1] + q[3]) / 2), w: r2((q[2] - q[0]) * C), d: r2((q[3] - q[1]) * C), h, edge: 0.2, top: 'cobblestone' });
tier(T1, L1); tier(T2, L2); tier(T3, L3);
const steps = sheet();
for (const [q, h] of [[T1, L1], [T2, L2], [T3, L3]]) steps.box(X((q[0] + q[2]) / 2), h + 0.005, Z((q[1] + q[3]) / 2), r2((q[2] - q[0]) * C - 0.6), 0.02, r2((q[3] - q[1]) * C - 0.6), 'cobblestone', 0xf4ecdc, { gain: 1.7, uv: 3.5 });   // the paving
/* a flight climbs north: the walked slope is hidden, the steps are drawn, a stone block a riser with the red runner (as the kingdom's stairs, districts/K.js) */
const flight = (q, h0, h1) => { const x = X((q[0] + q[2]) / 2), z0 = Z(q[3]), z1 = Z(q[1]), w = (q[2] - q[0]) * C, n = Math.round((h1 - h0) / 0.175), dz = (z1 - z0) / n, dy = (h1 - h0) / n, D0 = Math.abs(dz), st = [0, dy, dz], rw = r2(w * 0.4), b = steps;
    feat({ k: 'ramp', x0: x, z0, x1: x, z1: r2(z1 - 0.4), w, h0, h1, stairs: true, model: 'stone', edge: 0.2, key: 'cobblestone', side: 'castle_wall', hide: true, cheek: { h: 1.1, t: 0.7 } });
    b.box(x, h0 + dy - 0.62, r2(z0 + dz / 2), w, 0.62, D0 + 0.06, WALL, STONE3, { n, step: st, uv: 3.5 });
    b.box(x, h0 + dy - 0.17, r2(z0 + dz / 2 + 0.015), rw, 0.185, D0 + 0.07, 'calm_carpet', 0xff7070, { n, step: st, gain: 1.7, uv: 3.5 });
    for (const s of [-1, 1]) { b.box(r2(x + s * (rw / 2 + 0.07)), h0 + dy - 0.17, r2(z0 + dz / 2 + 0.015), 0.14, 0.187, D0 + 0.07, null, GOLD, { n, step: st });
        const m = 4, cz = (z1 - z0) / m, cy = (h1 - h0) / m; for (let i = 0; i < m; i++) b.box(r2(x + s * (w / 2 + 0.35)), h0 - 0.05, r2(z0 + cz * (i + 0.5)), 0.7, r2(cy * (i + 0.5) + 1.15), Math.abs(cz), WALL, STONE3); } };
flight(FRONT, 0, L1); FLB.forEach(q => flight(q, L1, L2)); flight(FLC, L2, L3);
look('steps', steps.P, { solid: false });
[FRONT, FLC].concat(FLB).forEach(q => block(q[0], q[1], q[2], q[3], 'a flight'));

/* ══ THE TERRACE WALLS: a straight stone face on the squares' own line, a pointed blind arch a square, a coping over them ══ */
const walls = sheet();
const facing = (axis, at, a, b, y0, y1, out) => { const n = b - a, m = (a + b) / 2, len = n * C, h = y1 - y0, ry = axis === 'u' ? (out > 0 ? 0 : 180) : (out > 0 ? 270 : 90), px = d => axis === 'u' ? X(m) : r2(X(at) + d * out), pz = d => axis === 'u' ? r2(Z(at) + d * out) : Z(m), dim = (l, hh, t) => axis === 'u' ? [l, hh, t] : [t, hh, l];
    const f = (d, y, l, hh, t, tint, o) => { const s = dim(l, hh, t); walls.box(px(d), y, pz(d), s[0], s[1], s[2], WALL, tint, o); };
    f(-0.15, y0, len, h, 0.36, STONE2); f(0.1, y0, len, 0.6, 0.5, STONE3); f(-0.7, y1 - 0.24, len, 0.28, 1.9, STONE3, { under: true });
    /* the arcade: one pointed arch a square */
    const s0 = axis === 'u' ? X(a) + C / 2 : Z(a) + C / 2; walls.P.push({ s: 'archw', p: axis === 'u' ? [r2(s0), r2(y0 + 0.6), pz(0.16)] : [px(0.16), r2(y0 + 0.6), r2(s0)], size: [C, r2(h - 0.84), 0.3], hole: [2.3, r2((h - 1.3) * 0.5), 0], rise: r2((h - 1.3) * 0.42), seg: 6, ry, faces: 'f', rim: [0.16, 0.08], tintRim: STONE3, key: WALL, tint: PALE, gain: 2.55, uv: 2.8, n, step: axis === 'u' ? [C, 0, 0] : [0, 0, C] }); };
/* the lower court: its south face either side of the front flight, its two sides */
facing('u', T1[3], 4, 9, 0, L1, 1); facing('u', T1[3], 12, 17, 0, L1, 1); facing('v', T1[0], 13, 16, 0, L1, -1); facing('v', T1[2], 13, 16, 0, L1, 1);
/* the bailey: its face over the court, its long sides, its back */
facing('u', T2[3], 4, 5, L1, L2, 1); facing('u', T2[3], 7, 14, L1, L2, 1); facing('u', T2[3], 16, 17, L1, L2, 1); facing('v', T2[0], 3, 11, 0, L2, -1); facing('v', T2[2], 3, 11, 0, L2, 1); facing('u', T2[1], 4, 17, 0, L2, -1);
/* the keep's foot */
facing('u', T3[3], 7, 9, L2, L3, 1); facing('u', T3[3], 12, 14, L2, L3, 1); facing('v', T3[0], 1, 8, L2, L3, -1); facing('v', T3[2], 1, 8, L2, L3, 1);
/* THE PARAPETS: a low wall with merlons, walked higher than it is drawn so that nobody hops off a terrace by accident */
const RAILS = []; const rail = (u0, v0, u1, v1, y) => { const a = [X(u0), Z(v0), X(u1), Z(v1), y]; RAILS.push(a); ghost(a[0], a[1], a[2], a[3], 0.6, y, y + 2.05); };
const I = 0.1;
both(m => { rail(m(4), 18 - I, m(9 - 0.2), 18 - I, L1); rail(m(2 + I), 13, m(2 + I), 16, L1);
    rail(m(2 + I), 3, m(2 + I), 11, L2); rail(m(4), 12 - I, m(5 - 0.2), 12 - I, L2); rail(m(7 + 0.2), 12 - I, m(10.5), 12 - I, L2); rail(m(4), 1 + I, m(5), 1 + I, L2);
    rail(m(5 + I), 1.8, m(5 + I), 6, L3); rail(m(7), 8 - I, m(9 - 0.2), 8 - I, L3); });
RAILS.forEach(q => stoneRail(walls, q, 0, 0));
look('walls', walls.P, { solid: false });

/* ══ THE TOWERS: two by two squares each ══ */
const tw = sheet();
both((m, f, s) => { /* the lower court's two corner towers, the bailey's two front towers (they stand in both steps) */
    tw.tower(X(m(3)), Z(17), 3.2, 0, 13, 9, PALE); tw.tower(X(m(3)), Z(12), 3.2, 0, 19, 10.5, PALE);
    for (const v of [17, 12]) { block(Math.min(m(2), m(4)), v - 1, Math.max(m(2), m(4)), v + 1, 'a tower'); ghost(X(m(3)) - 1.6, Z(v), X(m(3)) + 1.6, Z(v), 5.6, 0, 20); }
    /* THE TWO WATCH TURRETS on the bailey's back corners: flat tops with merlons, nothing climbs to them (the tape is on the east one: the door gun's) */
    const x = X(m(3)), z = Z(2); tw.cyl(x, 0, z, 3.2, 14, WALL, PALE, { seg: 18 }); tw.cyl(x, 0, z, 3.5, 1.4, WALL, STONE2, { seg: 18, r2: 3.3 }); tw.cyl(x, 6.8, z, 3.35, 0.4, WALL, STONE3, { seg: 18 });
    tw.cyl(x, 12.4, z, 3.6, 1.62, WALL, STONE3, { seg: 18 }); tw.cyl(x, 14.02, z, 3.4, 0.03, PLK, 0xd8b890, { seg: 18, gain: 1.8 }); tw.box(x, 14, z, 0.95, 1.0, 0.45, WALL, STONE3, { ring: { n: 10, r: 3.35 } }); tw.box(x, 11.3, z, 0.5, 1.1, 0.8, WALL, STONE2, { ring: { n: 16, r: 3.3, a0: 0 } });
    block(Math.min(m(2), m(4)), 1, Math.max(m(2), m(4)), 3, 'a turret'); raw("...hqRoundBlock(" + J({ id: 'camsky_turret_' + (s > 0 ? 'w' : 'e'), x, z, r: 3.3, y: 14 }) + ").map(w => Object.assign(w, { ghost: true }))"); });
look('towers', tw.P, { solid: false });

/* ══ THE KEEP: nine squares by six, one hall under a blue roof, a tower on each corner, the spire over all ══ */
const KW = 9 * C, KD = 6 * C, KX = 0, KZ = Z(4), KH = 12, KT = 0.5, TOP = L3 + KH;   // KT = the wall's thickness
const k = sheet(), box = (dx, y, dz, w, h, d, key, tint, o) => k.box(r2(KX + dx), r2(L3 + y), r2(KZ + dz), w, h, d, key, tint, o), HW = KW / 2, HD = KD / 2, DOORW = 2.6, DOORH = 4.4;
/* the walls: seen from both sides, so each is a real thickness of stone */
box(0, 0, -HD + KT / 2, KW, KH, KT, WALL, PALE); for (const s of [-1, 1]) { box(s * (HW - KT / 2), 0, 0, KT, KH, KD, WALL, PALE); const w = (KW - DOORW) / 2; box(s * (DOORW / 2 + w / 2), 0, HD - KT / 2, w, KH, KT, WALL, PALE); }
box(0, DOORH, HD - KT / 2, DOORW, KH - DOORH, KT, WALL, PALE, { under: true });
k.P.push({ s: 'archw', p: [0, L3, r2(KZ + HD + 0.35)], size: [6.4, 9.2, 0.7], hole: [3.0, 3.6, 0], rise: 2.6, seg: 10, rim: [0.35, 0.18], tintRim: STONE3, key: WALL, tint: STONE, tintIn: STONE2, gain: 2.55, uv: 2.8 });   // the portal
k.P.push({ s: 'archw', p: [0, L3, r2(KZ + HD - KT - 0.1)], size: [4.6, 5.6, 0.24], hole: [2.7, 3.0, 0], rise: 1.5, seg: 8, ry: 180, faces: 'f', rim: [0.2, 0.1], tintRim: STONE3, key: WALL, tint: STONE3, gain: 2.4, uv: 2.8 });
for (const s of [-1, 1]) { const w = (KW - DOORW) / 2 - 0.1; ghost(s * (DOORW / 2) + s * 0.1, KZ + HD - KT / 2, s * (DOORW / 2 + w), KZ + HD - KT / 2, KT, L3, TOP); ghost(s * (HW - KT / 2), KZ - HD + 0.2, s * (HW - KT / 2), KZ + HD - 0.2, KT, L3, TOP); }
ghost(-HW + 0.2, KZ - HD + KT / 2, HW - 0.2, KZ - HD + KT / 2, KT, L3, TOP);
/* outside: the plinth, the string courses, the battlements, the buttresses, the roof */
for (const s of [-1, 1]) box(s * (HW + 0.12), 0, 0, 0.3, 1.0, KD, WALL, STONE2); box(0, -L3 + L2, -HD - 0.12, KW, 4.5, 0.3, WALL, STONE2);
const band = (y, h, o) => { for (const s of [-1, 1]) { box(s * (HW + o / 2), y, 0, o, h, KD + 2 * o, WALL, STONE3, { under: true }); box(0, y, s * (HD + o / 2), KW, h, o, WALL, STONE3, { under: true }); } };
band(KH - 1.0, 1.0, 0.5); for (const s of [-1, 1]) { box(-HW + 0.6, KH, s * (HD + 0.2), 1.1, 1.0, 0.5, WALL, PALE, { n: 16, step: [(KW - 1.2) / 15, 0, 0] }); box(s * (HW + 0.2), KH, -HD + 0.6, 0.5, 1.0, 1.1, WALL, PALE, { n: 11, step: [0, 0, (KD - 1.2) / 10] }); }
for (const s of [-1, 1]) { for (const x of [5.2, 9.6]) { box(s * x, 0, HD + 0.45, 1.0, KH - 1.4, 0.9, WALL, STONE2); k.roof('pyramid', s * x, L3 + KH - 1.4, KZ + HD + 0.45, 1.1, 1.6, 1.0, WALL, STONE3); } for (const z of [-3.5, 3.5]) box(s * (HW + 0.35), 0, z, 0.7, KH - 1.0, 1.0, WALL, STONE2); }
k.roof('hip', 0, TOP + 0.3, KZ, KW - 1.6, 9, KD - 1.6, SLATE, BLUE); k.box(0, TOP, KZ, KW, 0.3, KD, WALL, 0x9c9a96, { roof: true });
/* the light: tall lancets, seen lit from both sides */
const lancet2 = (dx, dz, n, w, h, y) => { k.lancet(r2(KX + dx), L3 + y, r2(KZ + dz), n, w, h); const inw = { f: -1, b: 1, l: 1, r: -1 }[n], side = n === 'l' || n === 'r', d = KT + 0.05, gx = side ? dx + inw * d : dx, gz = side ? dz : dz + inw * d;
    box(gx, y + 0.1, gz, side ? 0.08 : w, h - 0.1, side ? w : 0.08, U('GlassWindowTall1a') + '-Glow', 0xffe6b0, { glow: 1.0, uv: [1.2, 2.4] });
    k.P.push({ s: 'archw', p: [r2(KX + (side ? dx + inw * (d + 0.14) : dx)), r2(L3 + y - 0.25), r2(KZ + (side ? dz : dz + inw * (d + 0.14)))], size: [r2(w + 0.9), r2(h + 0.7), 0.3], hole: [w, r2(h * 0.62), 0], rise: r2(h * 0.36), seg: 6, ry: { f: 180, b: 0, l: 270, r: 90 }[n], faces: 'f', rim: [0.16, 0.08], tintRim: STONE3, key: WALL, tint: STONE3, gain: 2.5, uv: 2.8, glow: 0.12 }); };
for (const s of [-1, 1]) { lancet2(s * 7.4, HD + 0.05, 'f', 1.7, 6.2, 2.2); for (const z of [-5.25, 0, 5.25]) lancet2(s * (HW + 0.05), z, s > 0 ? 'r' : 'l', 1.7, 6.2, 2.2); for (const x of [3.5, 8.75]) lancet2(s * x, -HD - 0.05, 'b', 1.7, 6.2, 2.2); }
for (const s of [-1, 1]) k.banner(s * 2.6 * 1.6, L3 + 5.6, KZ + HD + 0.95, 1.5, 4.4);
/* the four corner towers and THE SPIRE */
for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.tower(sx * HW, KZ + sz * HD, 2.7, sz < 0 ? 0 : L2, sz < 0 ? 31 : 21, 9, PALE);
[[5, 6], [14, 6]].forEach(q => block(q[0], q[1], q[0] + 2, q[1] + 2, 'a keep tower')); for (const s of [-1, 1]) for (const v of [7, 1]) ghost(s * HW - 1.3, Z(v), s * HW + 1.3, Z(v), 4.8, v === 1 ? 0 : L2, TOP);
k.tower(0, KZ, 4.4, TOP + 1, 22, 18, PALE);
k.cyl(0, TOP + 13, KZ, 1.05, 8, WALL, PALE, { seg: 10, ring: { n: 4, r: 4.6, a0: 45 }, roof: true }); k.cyl(0, TOP + 20.8, KZ, 1.4, 0.22, WOOD, 0x4a3626, { seg: 10, ring: { n: 4, r: 4.6, a0: 45 }, roof: true }); k.cyl(0, TOP + 21, KZ, 1.4, 4.6, SLATE, BLUE, { seg: 10, r2: 0, roof: true, ring: { n: 4, r: 4.6, a0: 45 } });
/* inside: a marble floor, the runner, stone ribs from pier to pier, a painted ceiling */
const IW = KW - 2 * KT, IDp = KD - 2 * KT;
box(0, 0.012, 0, IW, 0.02, IDp, MARB, 0xfff4e0, { gain: 1.6, uv: 3.5 }); box(0, 0.03, 2.4, 3.5, 0.02, KD - 5.4, null, GOLD); box(0, 0.034, 2.4, 3.2, 0.022, KD - 5.7, 'calm_carpet', 0xff7070, { gain: 1.7, uv: 3.5 });
box(0, KH - 1.1, 0, IW, 0.06, IDp, COFF, 0x5a7cd0, { gain: 2.2, glow: 0.5, under: true, uv: 3.5 });
for (const u of [-3, -1, 1, 3]) { const x = u * C; box(x, KH - 1.75, 0, 0.5, 0.65, IDp, WALL, STONE3, { under: true, glow: 0.25 }); for (const s of [-1, 1]) { box(x, 0, s * (IDp / 2 - 0.3), 0.8, KH - 1.7, 0.6, WALL, STONE3); box(x, 0, s * (IDp / 2 - 0.35), 1.1, 0.7, 0.8, WALL, STONE2); box(x, KH - 2.4, s * (IDp / 2 - 0.5), 0.9, 0.7, 1.0, WALL, STONE3, { under: true }); } }
for (const s of [-1, 1]) { box(s * (IW / 2 - 0.06), 0, 0, 0.12, 1.2, IDp, WALL, STONE2); box(0, KH - 2.0, s * (IDp / 2 - 0.1), IW, 0.35, 0.3, null, GOLD, { under: true }); box(s * (IW / 2 - 0.1), KH - 2.0, 0, 0.3, 0.35, IDp, null, GOLD, { under: true }); }
box(0, 0, -IDp / 2 + 0.06, IW, 1.2, 0.12, WALL, STONE2);
for (const s of [-1, 1]) k.banner(s * 1.75 * C, L3 + 3.2, KZ - HD + KT + 0.3, 1.6, 5.2);
k.P.forEach(p => { if (p.key === WALL && p.glow == null && !p.roof) p.glow = 0.12; });   // the hall is read by day light through its windows
look('keep', k.P);
/* the four piers of the hall, a square each */
const pr = sheet(); both(m => { for (const v of [2, 4]) { const u = m(7.5), x = X(u), z = Z(v + 0.5); block(Math.floor(u), v, Math.floor(u) + 1, v + 1, 'a pier');
    pr.cyl(x, L3, z, 0.62, KH - 1.4, WALL, STONE3, { seg: 12 }); pr.cyl(x, L3, z, 0.24, KH - 1.4, WALL, PALE, { seg: 8, ring: { n: 6, r: 0.66 } }); pr.cyl(x, L3, z, 1.15, 0.6, WALL, STONE2, { seg: 12 }); pr.cyl(x, L3 + 0.6, z, 0.95, 0.25, WALL, STONE3, { seg: 12 }); pr.cyl(x, L3 + KH - 2.6, z, 0.85, 1.2, WALL, STONE3, { seg: 12, r2: 1.5 }); pr.cyl(x, L3 + KH - 2.75, z, 0.95, 0.18, null, GOLD, { seg: 12 });
    ghost(x - 0.7, z, x + 0.7, z, 1.4, L3, TOP); } });
look('piers', pr.P, { solid: false });

/* ══ WHAT STANDS ABOUT ══ */
/* THE CLOUD DECK: the little stone house over the stair from the battlements, the chimney pot, the sign */
{ const a = sheet(), z = Z(23.5); a.cyl(0, 0, z, 1.7, 4.4, WALL, PALE, { seg: 14 }); a.cyl(0, 0, z, 1.95, 0.7, WALL, STONE2, { seg: 14 }); a.cyl(0, 3.9, z, 2.0, 0.5, WALL, STONE3, { seg: 14 }); a.cyl(0, 4.38, z, 2.3, 0.12, WOOD, 0x4a3626, { seg: 14 }); a.cyl(0, 4.5, z, 2.3, 4.4, SLATE, BLUE, { seg: 14, r2: 0 }); a.cyl(0, 8.5, z, 0.16, 0.9, null, GOLD, { seg: 8, r2: 0 });
  a.P.push({ s: 'archw', p: [0, 0, r2(Z(23) + 0.05)], size: [2.9, 3.5, 0.6], hole: [1.75, 2.2, 0], rise: 0.6, seg: 6, ry: 180, rim: [0.18, 0.1], tintRim: STONE3, key: WALL, tint: STONE3, gain: 2.55, uv: 2.8 });
  block(10, 23, 11, 24, 'the stair house'); ghost(-1.5, z, 1.5, z, 2.6, 0, 4.4);
  const cx = X(4.5), cz = Z(23.5); a.box(cx, 0, cz, 3.0, 5.2, 2.6, 'bricks_2', 0xc89078, { gain: 1.5, uv: 1.75 }); a.box(cx, 0, cz, 3.3, 0.5, 2.9, WALL, STONE2); a.box(cx, 5.2, cz, 3.4, 0.4, 3.0, WALL, STONE3, { under: true }); a.cyl(cx - 0.75, 5.6, cz, 0.42, 1.1, null, 0xb06848, { seg: 10, r2: 0.34 }); a.cyl(cx + 0.75, 5.6, cz, 0.42, 1.1, null, 0xb06848, { seg: 10, r2: 0.34 }); a.box(cx, 0, r2(cz - 1.3), 1.4, 1.9, 0.12, null, 0x18120e);
  a.box(cx - 0.4, 0.3, r2(cz - 1.4), 0.08, 1.5, 0.08, null, 0x4a4f56); a.box(cx + 0.4, 0.3, r2(cz - 1.4), 0.08, 1.5, 0.08, null, 0x4a4f56); a.box(cx, 0.45, r2(cz - 1.4), 0.8, 0.07, 0.07, null, 0x4a4f56, { n: 4, step: [0, 0.36, 0] });
  block(4, 23, 5, 24, 'the chimney'); ghost(cx - 1.4, cz, cx + 1.4, cz, 2.6, 0, 5.6); look('deck', a.P, { solid: false }); }
B('signpost', 12, 22);
/* THE LOWER COURT */
{ const o = dec('fountain', MU, 15.5); block(9, 14, 12, 17, 'the fountain'); o.span = 6; }
both((m, f) => { B('brazier', m(8.5), 17); B('planter', m(7.5), 12.5); B('planter', m(8.5), 12.5); dec('iron_garden_bench', m(4.35), 14.5, f(90)); });
/* THE BAILEY: a pointed stone gateway across each walk, a garden either side of the keep */
{ const a = sheet(); both((m, f) => { const cx = X(m(3.5)), z = Z(9.5); a.P.push({ s: 'archw', p: [cx, L2, z], size: [10.5, 7.4, 1.4], hole: [3.7, 3.4, 0], rise: 2.4, seg: 10, rim: [0.32, 0.16], tintRim: STONE3, key: WALL, tint: PALE, tintIn: STONE2, gain: 2.55, uv: 2.8 });
    a.box(cx, L2 + 7.4, z, 10.7, 0.4, 1.8, WALL, STONE3, { under: true }); a.box(r2(cx - 4.7), L2 + 7.8, z, 0.95, 0.8, 1.2, WALL, PALE, { n: 6, step: [1.88, 0, 0] });
    for (const s of [2.5, 4.5]) { const u = Math.floor(m(s)); block(u, 9, u + 1, 10, 'the gateway'); } for (const s of [-1, 1]) ghost(cx + s * 2.0, z, cx + s * 5.1, z, 1.4, L2, L2 + 7.4);
    /* the lawn: grass on whole squares behind the gateway, a stone kerb round it, a blossom tree, flowers, a bench that looks at the clouds */
    a.box(X(m(3.5)), L2 + 0.02, Z(6), 10.0, 0.05, 14, 'grass_2', 0xffffff, { gain: 1.7, uv: 3.5 });
    a.box(X(m(3.5)), L2 + 0.05, Z(6), 1.75, 0.05, 14, 'cobblestone', 0xf0e8d8, { gain: 1.8, uv: 3.5 }); });
  look('bailey', a.P, { solid: false }); }
both((m, f) => { for (const [u, v, h] of [[4.5, 4.5, 5.6], [2.5, 6.5, 5.2]]) { feat({ k: 'tree', x: X(m(u)), z: Z(v), kind: 'cherry', h, r: 0.5 }); block(Math.floor(m(u)), Math.floor(v), Math.floor(m(u)) + 1, Math.floor(v) + 1, 'a tree'); }
    dec('iron_garden_bench', m(4.6), 7.4, f(270)); const FL = ['hp_bluebell', 'hp_daisy_bunch', 'hp_purple_flower', 'hp_orange_flower']; let i = 0;
    for (const [u, v] of [[2.3, 4.3], [2.6, 4.8], [2.35, 5.3], [4.7, 5.5], [4.4, 6.1], [4.7, 6.5], [2.4, 7.6], [2.7, 7.9], [4.3, 3.6], [4.7, 3.4], [2.5, 3.4]]) dec(FL[i % 4], m(u), v, i++ * 70 % 360);
    B('armour_stand', m(7.5), 10, 180); B('planter', m(8.5), 11); });
/* THE KEEP'S LANDING: the two stone gargoyles; THE HALL: the braziers, the armour that stayed, the chests behind the dragon */
both((m, f) => { B('demon_statue', m(7.5), 7, 180); B('brazier', m(8.5), 5); B('armour_stand', m(6.5), 3, f(90)); B('armour_stand', m(6.5), 5, f(90)); });
B('sea_chest', 9, 1, 180); B('mh_chest', 11, 1, 180); B('sea_chest', 12, 1, 200);
for (const v of [2.8, 5.2]) props.push({ key: 'crystal_chandelier', x: 0, z: Z(v), ceil: true, y: L3 + KH - 1.8, h: 2.4 });

/* ══ WHO IS HERE (the old room's three, their own words) ══ */
const who = (race, u, v, face) => { if (RACES.indexOf(race) < 0) throw new Error('not a unit: ' + race); const n = { x: X(u), z: Z(v), face, race }, w = say(race); if (w) n.say = w; npc.push(n); block(Math.floor(u), Math.floor(v), Math.floor(u) + 1, Math.floor(v) + 1, race); };
who('dragon', 10.5, 2.5, 180); who('fairy', 8.5, 15.5, 90); who('knight', 8.5, 21.5, 60);

/* ══ THE WAYS OUT ══ */
const doors = [
    { id: 'keep', wall: 'free', x: 0, z: r2(Z(23) - 0.1), face: 0, leaf: LEAF, label: 'THE KEEP', sub: 'DOWN · TO THE BATTLEMENTS', action: { room: PAL, at: 'sky' },
      desc: 'The opening from above: the battlements, the brazier, the sentry looking up at you. From here it is a hole in the cloud with a castle at the bottom of it.' },
    { id: 'chimney', wall: 'free', x: X(4.5), z: r2(Z(23.5) - 1.0), face: 0, secret: true, leaf: null, label: 'A DRAUGHT', sub: 'THE CHIMNEY · THE FLUE DOWN INTO THE KEEP’S SOLAR', action: { room: PAL, at: 'flue' },
      desc: 'A chimney pot standing on the cloud with no house under it. The rungs inside go down a long way and come out in a room with no fire.', draft: true }];
const LINK = { z: Z(20.5) };   // THE SKY BRIDGE's sill on the east wall (DOOR_HQ.links skycastle_stair, end a)
must.push([10, 22], [4, 22], [20, 20], [10, 7]);

/* ══ THE CLOUDS: soft cards, never a 3D lump (three-renderer.js _hqCloudCardsBuild, Heaven's): round the deck's edge, at the walls' feet, a few aloft ══ */
let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, CL = [];
{ const ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * Math.PI * 2 + rnd() * 0.05); };
  const edge = (a, o) => { const c = Math.cos(a), s = Math.sin(a), q = Math.min((W / 2 + o) / Math.max(1e-6, Math.abs(c)), (DD / 2 + o) / Math.max(1e-6, Math.abs(s))); return [c * q, s * q]; };
  ring(96, a => { const r = 3.4 + rnd() * 2.6, p = edge(a, 1.2 + rnd() * 1.6); CL.push([p[0], -r * 0.52 - rnd() * 0.6, p[1], r, 0.95]); });
  ring(80, a => { const r = 6 + rnd() * 5, p = edge(a, 5 + rnd() * 6); CL.push([p[0], -r * 0.6 - 2 - rnd() * 4, p[1], r, 0.95]); });
  for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, v = 1 + rnd() * 17, w = 0.9 + rnd() * 0.7; CL.push([side * (Math.abs(X(2)) + 0.8 + rnd() * 1.2), w * 0.15, Z(v), w, 0.5]); }
  for (let i = 0; i < 22; i++) { const u = rnd() < 0.5 ? 3 + rnd() * 5.5 : 12.5 + rnd() * 5.5, w = 1.2 + rnd() * 0.8; CL.push([X(u), w * 0.12, Z(18.35 + rnd() * 0.35), w, 0.55]); }
  for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, r = 5 + rnd() * 6, q = 62 + rnd() * 46; CL.push([Math.cos(a) * q, 6 + rnd() * 34, Math.sin(a) * q, r, 0.9]); } }
const buf = Buffer.alloc(CL.length * 10); CL.forEach((p, i) => [p[0] * 10, p[1] * 10, p[2] * 10, p[3] * 10, p[4] * 100].forEach((v, j) => buf.writeInt16LE(Math.round(v), i * 10 + j * 2)));

/* ── the checks ── */
props.forEach(p => { if (!CAT[p.key]) throw new Error('not in the catalogue: ' + p.key); });
must.forEach(m => { if (taken[m.join(',')]) throw new Error('a blocker stands in a doorway square: ' + m + ' = ' + taken[m.join(',')]); });
if (process.env.INS_DUMP) for (let v = 0; v < NV; v++) { let l = ''; for (let u = 0; u < NU; u++) l += taken[u + ',' + v] ? taken[u + ',' + v].replace(/^(a|the) /, '')[0] : '.'; console.log(l); }
arch.forEach(feat);

/* what a fight may not use (`terrain.fieldOut`): every square something solid fills; a flight, a person, a flower pot are not that */
const SOLID = /tower|turret|gateway|pier|tree|fountain|house|chimney|statue|chest|brazier|armour|signpost|planter/, out = Buffer.alloc(NU * NV); Object.keys(taken).forEach(k => { if (SOLID.test(taken[k])) { const q = k.split(',').map(Number); out[q[1] * NU + q[0]] = 1; } });
/* ── the room's text ── */
const M = [];
M.push("        /* CAMELOT-SKY-BEGIN — THE CASTLE IN THE SKY (2026-12-25): written by `node bake-camelot-sky.js`. Never hand-edit between the markers; edit the tool and rerun. */");
M.push('        ' + ID + ': {');
["label: 'CAME A LOT · THE CASTLE IN THE SKY',", "sub: 'THE CLOUD DECK · THE LOWER COURT · THE BAILEY · THE KEEP · THE SKY BRIDGE · CAME A LOT, BELOW',", "kind: 'box', site: 'prebuilt_camelot', part: 'sky',",
 "shell: hqCastleShell({ sky: true, w: " + W + ", d: " + DD + ", h: 20, wallH: 20, plate: { x: 0, z: " + r2(DD / 2 - 1.4) + ", y: 5.2 }, floorColor: 0xffffff, mood: { lamp: 0xffd090, glow: 0xffb060, light: 0xfff4e4, ambient: 0.75 },",
 "    skyRow: { night: 0, tint: 0xffe6bc, tintAmt: 0.3, stars: 0.15, nebula: 0.3, day: 1, clouds: 0.42, vacuum: true, scenery: 'none', fog: { color: 0xfdf2d8, amount: 0.55, top: 0.05, band: 0.5, density: 0.024 }, landmarks: [] } }),",
 "parti: 'The palace once more, smaller, on a cloud: three steps of pale stone up one line, a fountain court, two gardens, and one hall under a spire.',"].forEach(l => M.push('            ' + l));
M.push('            terrain: {'); M.push("                res: 0.4375, floor: 'cloud_2', cliff: 'castle_wall', path: 'cobblestone', noise: { amp: 0, scale: 7 }, crag: false, outer: { none: true, m: 2 }, oddField: true, fieldOut: " + J({ nx: NU, nz: NV, x0: X(0), z0: Z(0), C, d: out.toString('base64') }) + ',');
M.push("                cloudCards: " + J({ sea: -22, far: 150, n: CL.length, d: buf.toString('base64') }) + ',');
M.push('                features: ['); F.forEach(f => M.push('                    ' + f + ',')); M.push('                ],'); M.push('            },');
M.push('            doors: ['); doors.forEach(d => M.push('                ' + J(d) + ',')); M.push('            ],');
M.push('            counters: [],'); M.push('            props: ['); for (let i = 0; i < props.length; i += 4) M.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ',');
M.push('            ],'); M.push('            agents: [],'); M.push('            npcSpots: ' + J(npc) + ','); M.push('            onlineSpots: [],');
M.push('            lines: ' + J(OLD.l) + ','); M.push('            spawn: ' + J({ x: 0, z: Z(22.1), face: 0 }) + ','); M.push('        },'); M.push('        /* CAMELOT-SKY-END */');
const text = M.join('\n') + '\n';
console.log(JSON.stringify({ rows: F.length, parts: arch.reduce((n, a) => n + a.parts.length, 0), props: props.length, natives: npc.length, clouds: CL.length, bytes: text.length }));

/* ── write, then walk it: every stop reached from the spawn on the walker's own rule ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const END = '        /* CAMELOT-SKY-END */\n', b0 = src.indexOf('        /* CAMELOT-SKY-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + text + src.slice(b1 + END.length);
else { const a = src.indexOf('        /* ── THE CASTLE IN THE SKY — the cloud deck'), z = src.indexOf('        /* ═', src.indexOf('        ' + ID + ': {', a)); if (a < 0 || z < 0) throw new Error('the old sky room was not found in data.js'); src = src.slice(0, a) + text + src.slice(z); }
src = src.replace(/(a: \{ site: 'prebuilt_camelot', part: 'sky', wall: 'e', z: )[-\d.]+/, (m, p) => p + LINK.z);
const tmp = path.join(require('os').tmpdir(), 'ew-sky-' + process.pid + '.js'); fs.writeFileSync(tmp, src);
const STOPS = [[10.5, 22, 0], [4.5, 22, 0], [20, 20.5, 0], [1, 5, 0], [20, 5, 0], [10.5, 0.5, 0], [7, 17, L1], [15, 16, L1], [10.5, 13, L1], [4.5, 13.5, L1], [3.5, 11 - 0.5, L2], [3.5, 6, L2], [17.5, 6, L2], [4.6, 2, L2], [10.5, 11.5, L2], [13, 11.4, L2], [10.5, 7.5, L3], [10.5, 5, L3], [7, 4, L3], [14, 4, L3], [8.5, 1.6, L3]];
let bad = 0;
try { const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp });
    const res = JSON.parse(vm.runInContext(`(function () { var info = hqTerrainInfo('${ID}'), R = info.rules, S = ${JSON.stringify({ x: 0, z: Z(22.1) })}, st = 0.4375, seen = {}, q = [], out = { n: 0 };
        var y0 = hqTerrainFeet(info, S.x, S.z, null); if (y0 == null) return JSON.stringify({ err: 'the spawn is not walked' });
        var key = function (x, z, y) { return Math.round(x / st) + ',' + Math.round(z / st) + ',' + Math.round(y / 1.75); };
        q.push([S.x, S.z, y0]); seen[key(S.x, S.z, y0)] = 1; out.spawnY = y0;
        while (q.length) { var c = q.pop(); out.n++; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (d) { var x = c[0] + d[0], z = c[1] + d[1], y = hqTerrainFeet(info, x, z, c[2]);
            if (y == null || y - c[2] > R.climb + 0.01) return; var k = key(x, z, y); if (seen[k]) return; seen[k] = 1; q.push([x, z, y]); }); }
        var near = function (p) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) if (seen[key(p[0] + i * st, p[1] + j * st, p[2])]) return true; return false; };
        out.stops = ${JSON.stringify(STOPS.map(s => [X(s[0]), Z(s[1]), s[2]]))}.map(near);
        out.pads = (info.pads || []).map(function (p) { return [p.door && p.door.id, near([p.x, p.z, p.h]), p.h]; });
        return JSON.stringify(out); })()`, D2));
    if (res.err) { console.log(res.err); bad++; } else { const miss = STOPS.filter((s, i) => !res.stops[i]); console.log(ID + ': spawn at ' + res.spawnY + ' m, walked ' + res.n + ' spots, ' + (STOPS.length - miss.length) + '/' + STOPS.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + ' · doors ' + JSON.stringify(res.pads)); bad += miss.length + res.pads.filter(p => !p[1]).length; }
} finally { fs.unlinkSync(tmp); }
if (bad && !process.env.SKY_FORCE) { console.error('the walk check failed (' + bad + ')'); process.exit(1); }
if (DRY) process.exit(0);
fs.writeFileSync(file, src);
console.log('data.js: ' + ID + ' written (' + text.length + ' bytes)');
