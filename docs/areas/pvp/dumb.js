/* docs/areas/pvp/dumb.js (2026-12-25): THE D.U.M.B.'S PVP MAP, THE WAR ROOM. The story war room (docs/areas/dumb/districts/C.js) drawn round: the Round
   Table grown until it is fought over (its top is one level up, four gaps lead in to the middle), the Big Board behind team 2's corner, the blast door
   behind team 1's, the console tiers rising in arcs in the two other corners. Everything is measured from the table's middle: no line of the place
   follows the board's square (mondo on the first Spaceship: "i just hate how square and boxy it looks"). Sheets, screens, consoles = the story's.
   Build: node bake-pvp-map.js docs/areas/pvp/dumb.js. Notes: docs/notes/maps-terrain-battle.md "THE D.U.M.B.'S PVP MAP". */
'use strict';
const C = 3.5, LV = 1.75, S = 11, D2R = Math.PI / 180;
/* 0 floor, T the table's top (one level up), 1 2 the tiers; solid: c a console on a tier, d the curved desk before a team's corner, r a tape drum */
const MAP = ['22110000000', '21c0r000000', '1c00000d000', '1000T0T0d00', '0r0T000T000', '00000000000'];
for (let i = 4; i >= 0; i--) MAP.push(MAP[i].split('').reverse().join(''));
/* the radii, in squares from the table's middle */
const TIN = 1.63, TOUT = 2.71, T1 = 4.72, T2 = 6.1, WALL = 9.2, TARC = 33.5, TIER = 31;
const r2 = v => Math.round(v * 100) / 100, X = u => r2((u - 5.5) * C), Z = X;
const U = n => 'urban:' + n, DARK = U('MetalPanel1a'), STEEL = U('MetalDiamondPlate1a'), RUBBER = U('RubberNonSlip1a'), CARPET = U('CarpetPattern1c'), BAIZE = U('CarpetPlain1a'), WOOD = U('WoodCladding2a'), CONC = U('ConcretePrecast1a'), RIBC = U('ConcretePanels3a'), BEAM = U('MetalBeams1a'), HAZ = U('MetalWarningStripe2');
const GREEN = 0x50ff98, AMBER = 0xffb060, CREAM = 0xfff0d8;
const P = [], F = [], props = [];
/* a ring or a piece of one: r0..r1 squares, y0 + h metres, a0..a1 degrees (0 = east, 90 = south) */
const ring = (r0, r1, y, h, key, tint, x, a0, a1) => P.push(Object.assign({ s: 'cyl', p: [0, r2(y), 0], r: r2(r1 * C), ri: r2(r0 * C), h: r2(h), seg: 64, tint, uv: 3.5 }, key ? { key } : {}, a0 != null ? { a0, arc: a1 - a0 } : {}, x || {}));
/* the closed end of a piece of a ring: a thin plate standing along the radius */
const plate = (a, r0, r1, y, h, key, tint, x) => { const q = at(a, (r0 + r1) / 2); P.push(Object.assign({ s: 'box', p: [q[0], r2(y), q[1]], size: [0.14, r2(h), r2((r1 - r0) * C)], ry: inward(a), key, tint, uv: 1.75 }, x || {})); };
const at = (a, r) => [r2(Math.cos(a * D2R) * r * C), r2(Math.sin(a * D2R) * r * C)];
const inward = a => r2(Math.atan2(Math.cos(a * D2R), -Math.sin(a * D2R)) / D2R);                         // a part's `ry` that looks at the table
const face = a => (Math.round(180 - Math.atan2(-Math.cos(a * D2R), -Math.sin(a * D2R)) / D2R) + 360) % 360;   // a prop's heading that looks at the table (0 north, 90 east)
const box = (a, r, y, w, h, d, key, tint, x) => { const q = at(a, r); P.push(Object.assign({ s: 'box', p: [q[0], r2(y), q[1]], size: [r2(w), r2(h), r2(d)], ry: inward(a), tint }, key ? { key } : {}, x || {})); };
const dec = (key, a, r, turn, y, x) => { const q = at(a, r); props.push(Object.assign({ key, x: q[0], z: q[1], y: r2(y), face: (face(a) + turn + 360) % 360, sunk: true, noSeat: true, noBlock: true }, x || {})); };
const lamp = (a, r, y, color, intensity, dist) => { const q = at(a, r); props.push({ key: 'lamp_light', x: q[0], z: q[1], y, light: { color, intensity, dist, y: 0 } }); };
/* walked ground over a piece of a ring: thin turned slabs, never drawn (the drawn pieces below lie on them) */
const slab = (r0, r1, a0, a1, h) => { const n = Math.max(1, Math.ceil((a1 - a0) * D2R * r1 * C / 1.2)), da = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + da * (i + 0.5), q = at(a, (r0 + r1) / 2); F.push({ k: 'plateau', x: q[0], z: q[1], w: r2((r1 - r0) * C), d: r2(da * D2R * r1 * C + 0.25), rot: r2(a), h, edge: 0.05, bare: true }); } };
const ghost = (u, v, L, h) => { const w = 3.3, n = 3, t = 1.1; for (let i = 0; i < n; i++) { const z = r2(Z(v) - w / 2 + t * (i + 0.5)); F.push({ k: 'wall', x0: r2(X(u) - w / 2 + t / 2), z0: z, x1: r2(X(u) + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: r2(L + h), y0: L }); } };
const QUARTERS = [45, 135, 225, 315], SIDES = [45, 225];

/* ── THE FLOOR: black rubber, a red carpet round the table, steel seams running out to the wall ── */
for (let v = -4; v < 15; v++) for (let u = -4; u < 15;) { const on = (a, b) => Math.hypot(a - 5, b - 5) < WALL - 0.5; if (!on(u, v)) { u++; continue; } let e = u; while (e < 15 && on(e, v)) e++; F.push({ k: 'plateau', x: X((u + e) / 2), z: Z(v + 0.5), w: r2((e - u) * C), d: C + 0.3, h: 0.01, edge: 0.05, bare: true }); u = e; }
const flat = (r0, r1, y, key, tint, x, a0, a1) => ring(r0, r1, y, 0.02, key, tint, x, a0, a1);
flat(4.55, WALL, 0, RUBBER, 0xb8c4c8, { gain: 1.35, uv: 1.75 });
flat(TIN, 4.55, 0, CARPET, 0xffe0d8, { gain: 1.5, uv: 1.75 });
flat(4.5, 4.62, 0.015, STEEL, 0xd8d0b8, { gain: 1.7 }); flat(6.9, 7.0, 0.015, STEEL, 0xc8ccd0, { gain: 1.5 });
[-45, 135].forEach(a => { const q = at(a, 6.72); P.push({ s: 'box', p: [q[0], 0.012, q[1]], size: [3.4, 0.02, 4.55 * C], ry: inward(a), key: CARPET, tint: 0xffe0d8, gain: 1.5, uv: 1.75 }); [-1, 1].forEach(k => { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); P.push({ s: 'box', p: [r2(q[0] - s * k * 1.78), 0.014, r2(q[1] + c * k * 1.78)], size: [0.16, 0.022, 4.55 * C], ry: inward(a), key: STEEL, tint: 0xd8d0b8, gain: 1.7 }); }); });   // the red runner from the blast door, and up to the Big Board
/* THE MIDDLE: the map table's glass, let into the floor: the world, on a round green plot */
flat(0, TIN + 0.05, 0, null, 0x04140e, { ri: 0 });
[[1.62, 1.66], [1.08, 1.1], [0.54, 0.56]].forEach(q => flat(q[0], q[1], 0.03, null, GREEN, { glow: 0.8 }));
P.push({ s: 'quad', flat: true, p: [0, 0.045, 0], size: [10.4, 5.2], ry: inward(-45), key: 'hq:dumb_world', uv: 'fit', glow: 0.85, tint: 0xffffff });
for (let a = 0; a < 360; a += 15) box(a, 1.58, 0.03, 0.06, 0.02, a % 45 ? 0.35 : 0.7, null, GREEN, { glow: 0.8 });

/* ── THE ROUND TABLE: four pieces, a gap between each two ── */
QUARTERS.forEach(q => { const a0 = q - TARC, a1 = q + TARC;
    slab(1.79, 2.55, q - 28, q + 28, LV);   // (inside the drawn table: the ground's own rise must not show past it)
    ring(TIN + 0.02, TOUT - 0.02, 0, 1.5, DARK, 0x98a4ac, { gain: 1.5, uv: 1.75 }, a0 + 0.3, a1 - 0.3);
    ring(TIN, TOUT, 0.06, 0.09, null, AMBER, { glow: 0.9 }, a0, a1);
    ring(TIN, TOUT, 1.5, 0.25, WOOD, 0xffe0c0, { gain: 2.1, uv: 1.75 }, a0, a1);
    ring(TIN + 0.13, TOUT - 0.13, LV - 0.005, 0.02, BAIZE, 0x58c884, { gain: 1.7, uv: 1.75 }, a0 + 1.5, a1 - 1.5);
    ring(TIN + 0.2, TIN + 0.215, LV, 0.022, null, 0xe8d8a0, { glow: 0.35 }, a0 + 3, a1 - 3); ring(TOUT - 0.215, TOUT - 0.2, LV, 0.022, null, 0xe8d8a0, { glow: 0.35 }, a0 + 3, a1 - 3);
    [a0 + 0.8, a1 - 0.8].forEach(a => plate(a, TIN + 0.02, TOUT - 0.02, 0, 1.5, DARK, 0x98a4ac, { gain: 1.5 }));
    /* the business on it, on the corner between two squares */
    dec('banker_lamp', q, 2.42, 180, LV); dec('rotary_phone', q + 4, 1.95, 180, LV); dec('papers_a', q - 6, 2.3, 200, LV); dec('manila_folder', q + 7, 2.34, 160, LV);
    [-14, 14].forEach(k => dec('exec_chair', q + k, 2.95, k, 0));   // where four squares meet, never under a unit
    /* the microphones along the outer edge */
    [-24, -8, 8, 24].forEach(k => box(q + k, TOUT - 0.09, LV, 0.05, 0.3, 0.05, null, 0x202428)); });

/* ── THE CONSOLE TIERS: two steps, in arcs round the table ── */
SIDES.forEach(q => { const a0 = q - TIER, a1 = q + TIER, b0 = q - 24, b1 = q + 24;
    slab(T1 + 0.15, T2 + 0.4, a0 + 3.8, a1 - 3.8, LV); slab(T2 + 0.35, WALL - 0.3, a0 + 3.8, a1 - 3.8, LV); slab(T2 + 0.15, 7.6, b0 + 3.8, b1 - 3.8, 2 * LV); slab(7.55, WALL - 0.3, b0 + 3.8, b1 - 3.8, 2 * LV);
    const tier = (r0, y, c0, c1) => { ring(r0, WALL, y, LV - 0.02, RIBC, 0x98a4ac, { gain: 1.3, uv: 1.75 }, c0, c1); ring(r0 + 0.02, WALL, y + LV - 0.02, 0.03, STEEL, 0x8c9c9c, { gain: 1.15, uv: 1.75 }, c0 + 0.1, c1 - 0.1);
        ring(r0 - 0.035, r0 + 0.1, y + LV - 0.26, 0.3, DARK, 0x9aa8b0, { gain: 1.6 }, c0 - 0.2, c1 + 0.2); ring(r0 - 0.05, r0, y + LV - 0.42, 0.07, null, AMBER, { glow: 0.95 }, c0, c1); ring(r0 - 0.02, r0 + 0.02, y, 0.14, null, 0x20282c, {}, c0, c1); [c0 + 0.1, c1 - 0.1].forEach(a => plate(a, r0, WALL, y, LV, RIBC, 0x98a4ac, { gain: 1.3 })); };
    tier(T1, 0, a0, a1); tier(T2, LV, b0, b1);
    ring(T1 + 0.3, T1 + 0.36, LV + 0.005, 0.022, null, GREEN, { glow: 0.5 }, a0 + 2, a1 - 2); ring(T2 + 0.3, T2 + 0.36, 2 * LV + 0.005, 0.022, null, GREEN, { glow: 0.5 }, b0 + 2, b1 - 2);
    /* the rows off the board: consoles, chairs, tape machines against the wall */
    for (const k of [-15, -5, 5, 15]) { dec('dumb_console', q + k, 7.95, 0, 2 * LV, { span: 3.0 }); dec('computer_chair_grey', q + k, 8.45, 180, 2 * LV); }
    for (const k of [-20, -16, -12, -8, -4, 0, 4, 8, 12, 16, 20]) dec(k % 8 ? 'server_rack' : 'reel_to_reel', q + k, 9.02, 0, 2 * LV, { mount: 0, h: k % 8 ? 2.4 : 2.2 }); });

/* ── THE COVERS ── */
MAP.forEach((row, v) => [...row].forEach((c, u) => { if (!/[cdr]/.test(c)) return; const dx = u - 5, dz = v - 5, a = Math.atan2(dz, dx) / D2R, r = Math.hypot(dx, dz), L = c === 'c' ? LV : 0; ghost(u + 0.5, v + 0.5, L, c === 'r' ? 3.2 : 2.6);
    if (c === 'c') { dec('dumb_console', a, r, 0, L, { span: 3.1 }); }
    if (c === 'r') { const cyl = (y, R, h, key, tint, x) => P.push(Object.assign({ s: 'cyl', p: [X(u + 0.5), r2(y), Z(v + 0.5)], r: R, h, seg: 32, tint, uv: 1.75 }, key ? { key } : {}, x || {}));
        cyl(0, 1.6, 0.34, HAZ, 0xffffff, { gain: 1.4 }); cyl(0.34, 1.02, 2.3, DARK, 0x707c84, { gain: 1.4 }); cyl(2.64, 1.62, 0.3, DARK, 0xa0acb4, { gain: 1.7 }); cyl(2.94, 1.3, 0.22, BEAM, 0x9aa6ae, { gain: 1.5, r2: 0.9 }); cyl(2.6, 1.5, 0.06, null, GREEN, { glow: 0.9 });
        for (let i = 0; i < 4; i++) { const b = i * 90 + 45, c2 = Math.cos(b * D2R), s2 = Math.sin(b * D2R); props.push({ key: 'reel_to_reel', x: r2(X(u + 0.5) + c2 * 1.12), z: r2(Z(v + 0.5) + s2 * 1.12), y: 0.34, h: 2.2, face: (face(b) + 180) % 360, sunk: true, noSeat: true, noBlock: true }); } } }));
/* the curved desk before each team's corner */
[-45, 135].forEach(q => { const a0 = q - 21, a1 = q + 21; ring(3.22, 3.96, 0, 0.95, DARK, 0x98a4ac, { gain: 1.5, uv: 1.75 }, a0, a1); ring(3.17, 4.0, 0.95, 0.12, WOOD, 0xffe0c0, { gain: 2.1, uv: 1.75 }, a0 - 0.4, a1 + 0.4); ring(3.2, 3.98, 0.5, 0.06, null, AMBER, { glow: 0.9 }, a0 - 0.2, a1 + 0.2);
    ring(3.5, 3.62, 1.07, 0.95, DARK, 0x606c74, { gain: 1.4 }, a0 + 1, a1 - 1);
    for (let i = 0; i < 5; i++) { const a = q - 16 + i * 8; [[3.49, 0], [3.63, 180]].forEach(k => { const p = at(a, k[0]); P.push({ s: 'quad', p: [p[0], 1.15, p[1]], size: [1.5, 0.8], ry: inward(a) + k[1], key: i % 2 ? 'hq:dumb_left' : 'hq:dumb_right', uv: 'fit', glow: 0.85, tint: 0xffffff }); }); }
    for (const k of [-14, 0, 14]) { dec('crt_terminal', q + k, 3.82, 180, 1.07); } dec('banker_lamp', q + 7, 3.8, 180, 1.07); dec('rotary_phone', q - 7, 3.8, 180, 1.07); });

/* ── THE WALL: one round wall, seen only from inside; ribs, a lit cornice, the screens ── */
const wall = (r, y, h, key, tint, x, a0, a1) => { const N = 72, pts = []; a0 = a0 == null ? 0 : a0; a1 = a1 == null ? 360 : a1; const n = Math.max(2, Math.round(N * (a1 - a0) / 360)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = at(a, r); pts.push([q[0], q[1], r2(-Math.cos(a * D2R) * 100) / 100, r2(-Math.sin(a * D2R) * 100) / 100]); } P.push(Object.assign({ s: 'sweep', path: pts, prof: [[0, r2(y)], [0, r2(y + h)]], key, tint, uv: 3.5 }, x || {})); };
const WH = 14;
wall(WALL, 1.6, WH - 1.6, CONC, 0xa4b0b8, { gain: 1.9 }); wall(WALL - 0.02, 0, 1.6, DARK, 0x9ab0a8, { gain: 1.4, uv: 1.75 }); wall(WALL - 0.03, 1.55, 0.12, null, GREEN, { glow: 0.7 });
wall(WALL - 0.03, 11.2, 0.3, null, CREAM, { glow: 1 }); wall(WALL - 0.05, 10.6, 0.6, BEAM, 0x8a969e, { gain: 1.4 }); wall(WALL - 0.05, 11.5, 0.6, BEAM, 0x8a969e, { gain: 1.4 });
for (let i = 0; i < 24; i++) { const a = i * 15 + 7.5; const q = Math.abs(((a + 45) % 360 + 540) % 360 - 180); if (q < 24) continue; box(a, WALL - 0.08, 0, 1.0, WH, 0.3, RIBC, 0x98a4ac, { gain: 1.7, faces: 'f', top: false }); }
/* THE BIG BOARD, behind team 2 */
const screen = (a, r, y, w, h, key, x) => { box(a, r + 0.06, y - 0.4, w + 0.9, h + 0.8, 0.3, DARK, 0x606a70, { gain: 1.4, faces: 'f' }); const q = at(a, r); P.push(Object.assign({ s: 'quad', p: [q[0], r2(y), q[1]], size: [w, h], ry: inward(a), key, uv: 'fit', glow: 0.9, tint: 0xffffff }, x || {})); };
screen(-45, 8.72, 2.0, 19.4, 9.7, 'hq:dumb_world'); [-1, 1].forEach(k => { screen(-45 + k * 32, 8.9, 3.4, 7.2, 5.4, k < 0 ? 'hq:dumb_left' : 'hq:dumb_right'); screen(135 + k * 32, 8.9, 3.4, 7.2, 5.4, k < 0 ? 'hq:dumb_left' : 'hq:dumb_right'); });
/* THE BLAST DOOR, behind team 1 */
dec('dumb_blastdoor', 135, 8.9, 0, 0, { h: 8.4 }); [-1, 1].forEach(k => { box(135 + k * 11.5, 8.85, 0, 1.0, 9.4, 1.0, HAZ, 0xffffff, { gain: 1.3, uv: 1.75, faces: 'flr' }); }); box(135, 8.85, 9.2, 13.6, 1.0, 1.0, HAZ, 0xffffff, { gain: 1.3, uv: 1.75 });
/* what stands along the wall on the open floor: the sofas, the plotting tables, the model of the city */
[-45, 135].forEach(q => [-1, 1].forEach(k => { dec('retro_control_panel', q + k * 23, 8.7, 0, 0, { h: 1.7 }); dec('globe_lamp', q + k * 42, 8.55, 0, 0); dec('chesterfield_sofa', q + k * 49, 8.35, 0, 0); }));
[0, 90, 180, 270].forEach((a, i) => { dec(i % 2 ? 'map_table' : 'city_scale_model', a, 7.6, i % 2 ? 90 : 0, 0); [-1, 1].forEach(k => dec('exec_chair', a + k * 6.5, 7.7, 180, 0)); });

/* ── THE LIGHTS ── */
QUARTERS.forEach(q => { lamp(q, 2.2, 5.5, CREAM, 0.42, 14); }); lamp(0, 0, 4, GREEN, 0.15, 8);
for (let i = 0; i < 8; i++) lamp(i * 45 + 22.5, 5.4, 7, 0xe8f0ff, 0.34, 18);
SIDES.forEach(q => { [-14, 14].forEach(k => lamp(q + k, 7.6, 8, 0xffd8a0, 0.55, 17)); });
[-1, 1].forEach(k => lamp(-45 + k * 14, 7.4, 6.5, GREEN, 0.5, 18)); lamp(135, 7.4, 8, 0xffb070, 0.7, 18); [-1, 1].forEach(k => lamp(135 + k * 30, 7.6, 6.5, GREEN, 0.7, 17));

const W = 33 * C;
const room = { label: 'THE D.U.M.B.', sub: 'THE PVP BOARD · THE WAR ROOM', kind: 'box', noWalkers: true, placed: true,
    shell: { w: W, d: W, h: 24, wallH: 24, open: true, edge: 'open', matte: true, floor: 'metal', wall: 'metal', dado: 'metal', trim: 'metal', ceiling: 'ceiling', apron: 'metal', skirt: 'metal', apronColor: 0x020204, floorColor: 0x303438, pipes: false, strips: false, lights: [], sunShadow: false, openLight: 1.6, mood: { light: 0xdfe8ff, ambient: 0.85, night: 0 }, sky: { night: 1, lock: true, tint: 0x020304, tintAmt: 1, stars: 0, nebula: 0, scenery: 'none', doors: false }, plate: { x: 0, z: 0, y: 4 }, look: '@@HQ_ROOM_LOOKS.dumb@@' },
    terrain: { res: 0.4375, oddField: true, floor: 'metal', cliff: DARK, path: 'metal', noise: { amp: 0, scale: 6 }, base: -2.5, void: { lip: 0.6, fall: -8 }, float: { bare: true }, features: F.concat([{ k: 'arch', id: 'dumb:pvp', x: 0, z: 0, y: 0, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(9.5), y: 0, face: 0 },
    battle: { on: true, pvp: true, label: 'D.U.M.B.', site: 'prebuilt_dumb', S, sq: C, x: 0, z: 0, layout: 'corner', p1: [[1, 9], [0, 9], [2, 9], [0, 10], [2, 10]], p2: [[9, 1], [10, 1], [8, 1], [10, 0], [8, 0]], cube1: [1, 10], cube2: [9, 0], nexus: [4, 4] } };
module.exports = { id: 'pvp_dumb', site: 'prebuilt_dumb', room, MAP };
