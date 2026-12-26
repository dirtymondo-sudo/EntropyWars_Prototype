/* docs/areas/pvp/circus.js (2026-12-25): THE CIRCUS'S PVP MAP, THE BIG TOP. The story tent (docs/areas/desert/districts/C.js) is 35 m across, a 13 x 13
   board 45.5 m: so the tent is drawn here again, 71 m across, from the same striped cloth, king poles, bulbs and Meshy circus props. Everything is measured
   from the show ring's middle, no line of the place follows the board's square (mondo on the first Spaceship: "i just hate how square and boxy it looks").
   The round show ring (one level up) holds the middle; team 1 comes in by the public's way in, team 2 through the performers' curtain; the two other corners
   are the seating stands, two levels up. Night outside, the fairground's lights over the canvas.
   Build: node bake-pvp-map.js docs/areas/pvp/circus.js. Notes: docs/notes/maps-terrain-battle.md "THE CIRCUS'S PVP MAP". */
'use strict';
const C = 3.5, LV = 1.75, S = 13, D2R = Math.PI / 180;
/* 0 floor, S the show ring, 1 2 the stands, t an elephant's tub (one level up); solid: k a king pole, w a cage wagon (two squares), x crates, c the cannon */
const MAP = ['2221000000000', '2210000000000', '21000t0ww0000', '100t000000000', '00000SSS00x00', '0c00SSSSS0000'];
MAP.push('00k0SSSSS0k00');
for (let i = 5; i >= 0; i--) MAP.push(MAP[i].split('').reverse().join(''));
/* the radii, in squares from the ring's middle */
const RING = 2.62, T1 = 6.1, T2 = 6.85, WALL = 10.2, A1 = 22.5, A2 = 15;
const r2 = v => Math.round(v * 100) / 100, X = u => r2((u - S / 2) * C), Z = X, U = n => 'urban:' + n;
const CLOTH = U('PlasterWallStucco2a'), PLANK = U('WoodFlooring1a'), WOOD = U('WoodGeneric1b'), POLE = U('WoodGeneric1a');
const RED = 0xc8392f, CREAM = 0xf4ecd8, GOLD = 0xe9b62e, BLUE = 0x2e5c9c, PURP = 0x7a519c, BULB = 0xfff0c0, STEEL = 0xd8d0c0;
const P = [], F = [], props = [];
const cg = t => t === CREAM ? 1.9 : 1.6;                                                                  // the stucco sheet is grey: cloth is lifted
const at = (a, r) => [r2(Math.cos(a * D2R) * r * C), r2(Math.sin(a * D2R) * r * C)];                     // 0 = east, 90 = south
const inward = a => r2(Math.atan2(Math.cos(a * D2R), -Math.sin(a * D2R)) / D2R);                         // a part's `ry` that looks at the ring
const face = a => (Math.round(180 - Math.atan2(-Math.cos(a * D2R), -Math.sin(a * D2R)) / D2R) + 360) % 360;   // a prop's heading that looks at the ring (0 north, 90 east)
const ring = (r0, r1, y, h, key, tint, x, a0, a1) => P.push(Object.assign({ s: 'cyl', p: [0, r2(y), 0], r: r2(r1 * C), ri: r2(r0 * C), h: r2(h), seg: a0 != null ? Math.max(4, Math.round((a1 - a0) / 5)) : 72, tint, uv: 3.5 }, key ? { key } : {}, a0 != null ? { a0: r2(a0), arc: r2(a1 - a0) } : {}, x || {}));
const cylAt = (px, pz, y, r, h, key, tint, x) => P.push(Object.assign({ s: 'cyl', p: [r2(px), r2(y), r2(pz)], r, h: r2(h), seg: 24, tint, uv: 1.75 }, key ? { key } : {}, x || {}));
const box = (a, r, y, w, h, d, key, tint, x) => { const q = at(a, r); P.push(Object.assign({ s: 'box', p: [q[0], r2(y), q[1]], size: [r2(w), r2(h), r2(d)], ry: inward(a), tint }, key ? { key } : {}, x || {})); };
const dec = (key, a, r, turn, y, x) => { const q = at(a, r); props.push(Object.assign({ key, x: q[0], z: q[1], y: r2(y), face: (face(a) + turn + 720) % 360, sunk: true, noSeat: true, noBlock: true }, x || {})); };
const stand = (key, u, v, f, y, x) => props.push(Object.assign({ key, x: X(u + 0.5), z: Z(v + 0.5), y: r2(y), face: f, sunk: true, noSeat: true, noBlock: true }, x || {}));
const lamp = (a, r, y, color, intensity, dist) => { const q = at(a, r); props.push({ key: 'lamp_light', x: q[0], z: q[1], y, light: { color, intensity, dist, y: 0 } }); };
const bulbs = (r, y, n, a0, a1, s) => { if (a0 == null) return P.push({ s: 'box', p: [0, r2(y), 0], size: [s || 0.16, s || 0.16, s || 0.16], tint: BULB, glow: 1, ring: { n, r: r2(r * C) } }); for (let i = 0; i <= n; i++) box(a0 + (a1 - a0) * i / n, r, y, s || 0.16, s || 0.16, s || 0.16, null, BULB, { glow: 1 }); };
const sign = (words, a, r, y, w, h, fg, bg, font, x) => { const q = at(a, r); P.push(Object.assign({ s: 'quad', p: [q[0], r2(y), q[1]], size: [w, h], ry: inward(a), key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||' + font, uv: 'fit', kind: 'wall', glow: 0.7 }, x || {})); };
/* a sweep round the ring's middle, seen only from inside (`off` = metres in from r) */
const cloth = (r, prof, key, tint, x, a0, a1) => { const n = Math.max(1, Math.round((a1 - a0) / 5.625)), pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, q = at(a, r); pts.push([q[0], q[1], r2(-Math.cos(a * D2R) * 100) / 100, r2(-Math.sin(a * D2R) * 100) / 100]); } P.push(Object.assign({ s: 'sweep', path: pts, prof, key, tint, uv: 3.5 }, x || {})); };
/* THE CROWD: a ribbon of people a row (the Colosseum's six sheets, the game's own units), the front seen from the ring, the back from behind */
let nc = 0; const crowd = (r, y, a0, a1, h) => { const k = 'abc'[nc++ % 3]; for (const back of [false, true]) cloth(r, [[0, y], [0, r2(y + h)]], 'hq:crowd_' + k + (back ? 'b' : 'f'), 0xffffff, { uv: [r2(h * 7.6), r2(h * 1.03)], kind: 'over', gain: 1.5, glow: 0.1, flip: back }, a0, a1); };
/* walked ground, never drawn (the drawn pieces lie on it) */
const plat = (x, z, w, d, rot, h) => F.push(Object.assign({ k: 'plateau', x: r2(x), z: r2(z), w: r2(w), d: r2(d), h, edge: 0.05, bare: true }, rot ? { rot: r2(rot) } : {}));
const slab = (r0, r1, a0, a1, h) => { const n = Math.max(1, Math.ceil((a1 - a0) * D2R * r1 * C / 1.2)), da = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + da * (i + 0.5), q = at(a, (r0 + r1) / 2); plat(q[0], q[1], (r1 - r0) * C, da * D2R * r1 * C + 0.25, a, h); } };
const disc = (cx, cz, r, h) => { const n = Math.ceil(2 * r / 0.9), t = 2 * r / n; for (let i = 0; i < n; i++) { const z = -r + t * (i + 0.5), e = Math.max(Math.abs(z - t / 2), Math.abs(z + t / 2)), w = 2 * Math.sqrt(Math.max(0, r * r - e * e)); if (w > 0.3) plat(cx, cz + z, w, t + 0.05, 0, h); } };
const ghost = (u, v, L, h) => { const w = 3.3, n = 3, t = 1.1; for (let i = 0; i < n; i++) { const z = r2(Z(v + 0.5) - w / 2 + t * (i + 0.5)); F.push({ k: 'wall', x0: r2(X(u + 0.5) - w / 2 + t / 2), z0: z, x1: r2(X(u + 0.5) + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: r2(L + h), y0: L }); } };
const SIDES = [45, 225];                          // the stands: the front one, the back one
const GATES = [[135, 0], [-45, 1]];               // team 1's way in, team 2's curtain

/* ── THE FLOOR: trodden earth, straw-coloured sawdust round the ring, a red carpet from each way in ── */
ring(0, WALL, 0, 0.03, 'dirt_2', 0xd8b890, { ri: 0, glow: 0.35, gain: 1.4 });
ring(RING, 5.2, 0.03, 0.015, 'desert', 0xdcc08c, { glow: 0.15, gain: 1.1 });
GATES.forEach(([a]) => { box(a, 6.45, 0.035, 3.5, 0.025, 7.4 * C, CLOTH, RED, { gain: 1.3 }); [-1, 1].forEach(k => { const q = at(a, 6.45), c = Math.cos(a * D2R), s = Math.sin(a * D2R); P.push({ s: 'box', p: [r2(q[0] - s * k * 1.62), 0.045, r2(q[1] + c * k * 1.62)], size: [0.16, 0.025, r2(7.4 * C)], ry: inward(a), key: CLOTH, tint: GOLD, gain: 1.6 }); }); });

/* ── THE SHOW RING: a striped drum one level up, sawdust on top, bulbs round its rim ── */
disc(0, 0, RING * C - 0.3, LV);
for (let i = 0; i < 32; i++) P.push({ s: 'cyl', p: [0, 0, 0], r: r2(RING * C - 0.06), ri: r2(RING * C - 0.3), h: 1.5, a0: r2(i * 11.25), arc: 11.25, seg: 3, cap: false, key: CLOTH, tint: i % 2 ? RED : CREAM, gain: cg(i % 2 ? RED : CREAM), uv: 1.75, glow: 0.35 });
ring(RING - 0.22, RING + 0.03, 1.5, 0.32, CLOTH, GOLD, { gain: 1.6, glow: 0.35 }); ring(RING - 0.03, RING + 0.02, 0, 0.16, CLOTH, BLUE, { gain: 1.5 });
ring(0, RING - 0.2, LV + 0.02, 0.045, 'desert', 0xe4c890, { ri: 0, glow: 0.1, gain: 1.05, uv: 3.5 });
ring(1.5, 1.58, LV + 0.05, 0.03, CLOTH, RED, { gain: 1.5 }); ring(0.5, 0.56, LV + 0.05, 0.03, CLOTH, RED, { gain: 1.5 });
bulbs(RING + 0.045, 1.6, 56, null, null, 0.17);
/* a star painted round the middle, eight points */
for (let i = 0; i < 8; i++) { const a = i * 45, p = [at(a, 1.42), at(a + 14, 0.62), at(a, 0.58), at(a - 14, 0.62)]; P.push({ s: 'poly', p: [0, LV + 0.055, 0], pts: p, h: 0.03, sides: false, key: CLOTH, tint: i % 2 ? BLUE : RED, uv: 1.75, gain: 1.5 }); }

/* ── THE STANDS: two wide wooden steps, curved round the ring ── */
SIDES.forEach(q => {
    slab(T1 + 0.1, T2 + 0.4, q - A1 + 1.5, q + A1 - 1.5, LV); slab(T2 + 0.35, WALL - 0.2, q - A1 + 1.5, q + A1 - 1.5, LV); slab(T2 + 0.1, 8.4, q - A2 + 1, q + A2 - 1, 2 * LV); slab(8.35, WALL - 0.2, q - A2 + 1, q + A2 - 1, 2 * LV);
    const step = (r0, y, w) => { const n = Math.round(w / 2.5); for (let i = -n; i < n; i++) { const t = (i & 1) ? RED : CREAM; ring(r0, r0 + 0.2, y, LV - 0.16, CLOTH, t, { gain: cg(t), glow: 0.35, uv: 1.75, seg: 3 }, q + i * w / n, q + (i + 1) * w / n); }
        ring(r0 + 0.1, WALL, y + LV - 0.17, 0.19, PLANK, 0xe8c890, { gain: 1.6, uv: 1.75, glow: 0.3 }, q - w, q + w); ring(r0 - 0.04, r0 + 0.12, y + LV - 0.2, 0.26, CLOTH, GOLD, { gain: 1.6, glow: 0.35 }, q - w, q + w); bulbs(r0 - 0.055, y + LV - 0.1, Math.round(w * 1.2), q - w + 0.6, q + w - 0.6, 0.12);
        [q - w, q + w].forEach(a => { const m = at(a, (r0 + WALL) / 2); P.push({ s: 'box', p: [m[0], r2(y), m[1]], size: [0.16, r2(LV), r2((WALL - r0) * C)], ry: inward(a), key: WOOD, tint: 0xa84038, gain: 1.4, uv: 1.75 }); }); };
    step(T1, 0, A1); step(T2, LV, A2);
    /* benches behind the board, three rows to the canvas */
    [9.35, 9.62, 9.9].forEach((r, i) => { ring(r, r + 0.12, 2 * LV + 0.38 + i * 0.32, 0.08, PLANK, i % 2 ? CREAM : 0xd86048, { gain: 1.6 }, q - A2 + 0.6, q + A2 - 0.6); ring(r + 0.03, r + 0.08, 2 * LV, 0.4 + i * 0.32, WOOD, 0x8a5a38, {}, q - A2 + 0.6, q + A2 - 0.6); if (i !== 1) crowd(r + 0.02, 2 * LV + 0.1 + i * 0.32, q - A2 + 0.8, q + A2 - 0.8, 1.5); });
    /* stairs down both ends of the lower step */
    [-1, 1].forEach(k => { for (let i = 0; i < 4; i++) { const h = LV - (i + 1) * 0.35; box(q + k * (A1 + 0.55 + i * 0.75), 7.6, 0, 0.95, h, 3.2, PLANK, 0xd0a878, { gain: 1.4, under: true }); } });
});

/* ── THE BANKS off the board: five rows of benches between the stands and the ways in ── */
const BANKS = [[251, 285], [-15, 19], [71, 105], [165, 199]];
BANKS.forEach(([a0, a1], b) => { const R0 = 7.25, dr = 0.57, sg = Math.round((a1 - a0) / 4);
    ring(R0 - 0.24, R0 - 0.18, 0, 0.75, CLOTH, b % 2 ? BLUE : RED, { gain: 1.6, seg: sg, glow: 0.35 }, a0, a1); ring(R0 - 0.27, R0 - 0.15, 0.75, 0.1, CLOTH, GOLD, { gain: 1.6, seg: sg }, a0, a1);
    for (let k = 0; k < 5; k++) { const r = R0 + k * dr, h = 0.35 + k * 0.62; ring(r, r + dr, 0, h, WOOD, 0x9a6844, { gain: 1.2, seg: sg, keyTop: PLANK, tintTop: 0xc89c68, glow: 0.2 }, a0, a1); ring(r + 0.24, r + 0.46, h + 0.36, 0.08, PLANK, k % 2 ? CREAM : 0xd86048, { gain: 1.6, seg: sg, glow: 0.1 }, a0 + 0.4, a1 - 0.4);
        crowd(r + 0.22, h + 0.1, a0 + 0.6, a1 - 0.6, 1.5);
        for (let a = a0 + 2; a < a1; a += 6) box(a, r + 0.35, h, 0.12, 0.38, 0.5, POLE, 0x8a5a38, {}); }
    /* what the crowd left behind */
    [['balloons', 5, 7.6, 0.35], ['popcorn_cart', 0, 0, -1], ['top_hat', 22, 8.16, 1.41], ['wooden_bucket', 28, 7.38, 0.35]].forEach(([k, da, r, y]) => { if (y >= 0) dec(k, a0 + da, r, 0, y, k === 'wooden_bucket' ? { h: 0.4 } : k === 'top_hat' ? { y: 1.41 } : {}); }); });

/* ── THE CANVAS: 32 gores of wall and cone, seen only from inside (the fight's camera looks through the near side) ── */
const N = 32, G = 360 / N, HW = 8, open = i => { const a = (i + 0.5) * G; return GATES.some(([g]) => Math.abs(((a - g) % 360 + 540) % 360 - 180) < G * 1.01); };
for (let i = 0; i < N; i++) { const t = i % 2 ? RED : CREAM, a0 = i * G, a1 = a0 + G; cloth(WALL, [[0, open(i) ? 5.4 : 0], [0, HW]], CLOTH, t, { gain: cg(t), glow: 0.5 }, a0, a1); cloth(WALL + 0.25, [[0, HW - 0.1], [10, 13.2], [28, 23]], CLOTH, t, { gain: cg(t), glow: 0.45 }, a0, a1);
    /* the valance: a scallop a gore */
    const v = i % 2 ? CREAM : GOLD; for (let k = 0; k < 3; k++) cloth(WALL - 0.06, [[0, HW - [0.75, 1.15, 0.75][k]], [0, HW + 0.1]], CLOTH, v, { gain: cg(v), glow: 0.5 }, a0 + k * G / 3, a0 + (k + 1) * G / 3); }
for (let i = 0; i < 96; i++) { const a = i * 3.75, q = at(a, WALL - 0.12); P.push({ s: 'quad', p: [q[0], HW - 0.35, q[1]], size: [0.22, 0.22], ry: inward(a), tint: BULB, glow: 1 }); }   // (one-sided: gone from the near side)
const KP = [[X(2.5), Z(6.5)], [X(10.5), Z(6.5)]];

/* ── TEAM 1'S WAY IN and TEAM 2'S CURTAIN ── */
GATES.forEach(([a, act]) => { const w = G * 2, half = WALL * C * Math.sin(w / 2 * D2R);
    [-1, 1].forEach(k => { const q = at(a + k * w / 2, WALL - 0.1); cylAt(q[0], q[1], 0, 0.5, 6.6, CLOTH, CREAM, { gain: 1.9 }); for (let i = 0; i < 4; i++) cylAt(q[0], q[1], 0.6 + i * 1.6, 0.52, 0.7, CLOTH, RED, { gain: 1.6, cap: false }); cylAt(q[0], q[1], 6.6, 0.75, 0.25, CLOTH, GOLD, { gain: 1.6 }); cylAt(q[0], q[1], 6.85, 0.5, 0.95, CLOTH, act ? BLUE : RED, { r2: 0.05, gain: 1.6 }); });
    box(a, WALL - 0.16, 4.9, 2 * half - 0.4, 2.3, 0.3, WOOD, act ? 0x5a2a7a : 0xa83028, { gain: 1.5 }); [4.75, 7.15].forEach(y => box(a, WALL - 0.2, y, 2 * half, 0.22, 0.5, CLOTH, GOLD, { gain: 1.6 }));
    sign(act ? 'THE GREATEST SHOW' : 'BIG TOP', a, WALL - 0.22, 5.15, 2 * half - 1.4, 1.8, act ? '#ffe6a0' : '#f8e6a8', act ? '#4a1f68' : '#7a1c18', act ? 'limelight' : 'rye');
    for (const y of [4.98, 7.0]) { const n = 26; for (let i = 0; i <= n; i++) { const q = at(a, WALL - 0.3), s = Math.sin(a * D2R), c = Math.cos(a * D2R), d = (i / n - 0.5) * (2 * half - 0.8); P.push({ s: 'box', p: [r2(q[0] - s * d), y, r2(q[1] + c * d)], size: [0.16, 0.16, 0.16], tint: BULB, glow: 1 }); } }
    if (act) { /* the performers' curtain: two drapes in folds, drawn apart */
        for (let i = 0; i < 18; i++) { const u = (i + 0.5) / 18 * 2 - 1; if (Math.abs(u) < 0.17) continue; const q = at(a, WALL + 0.1), s = Math.sin(a * D2R), c = Math.cos(a * D2R), d = u * (half - 0.5); cylAt(q[0] - s * d, q[1] + c * d, 0, 0.5, 4.9, CLOTH, i % 2 ? 0x8a2a6a : PURP, { r2: 0.38, seg: 8, cap: false, gain: 1.6, glow: 0.1 }); }
        box(a, WALL + 0.45, 0, 2 * half, 5, 0.1, null, 0x140810, {}); }
    else { /* the midway outside, seen through the open flap */
        dec('popcorn_cart', a - 5, 11.6, 0, 0); dec('ticket_booth', a + 6, 11.8, 0, 0); } });
/* round the curtain: the acts waiting; round the way in: the carts */
dec('elephant', -45 - 23, 8.6, 40, 0, { h: 3.6 }); dec('giraffe', -45 + 22, 8.9, -30, 0, { h: 5.6 }); dec('ring_of_fire', -45 - 14.5, 9.55, 0, 0, { h: 3.2 }); dec('unicycle', -45 + 14.5, 9.5, 20, 0); dec('followspot', -45 + 29, 8.0, 0, 0, { noLight: true }); dec('followspot', -45 - 29, 7.9, 0, 0, { noLight: true });
dec('cotton_candy_cart', 135 - 22, 8.7, 0, 0); dec('popcorn_cart', 135 + 22, 8.7, 0, 0); dec('balloons', 135 - 15, 9.4, 0, 0); dec('balloons', 135 + 15, 9.4, 0, 0); dec('hot_dog_stand', 135 + 28, 8.4, 10, 0); dec('horse', 135 - 28, 8.4, 60, 0);

/* ── THE COVERS ── */
const star = (px, pz, y, r) => { for (let i = 0; i < 6; i++) { const a = i * 60 * D2R; P.push({ s: 'poly', p: [r2(px), y, r2(pz)], pts: [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.52) * r * 0.45, Math.sin(a + 0.52) * r * 0.45], [0, 0], [Math.cos(a - 0.52) * r * 0.45, Math.sin(a - 0.52) * r * 0.45]].map(q => q.map(r2)), h: 0.02, sides: false, key: CLOTH, tint: CREAM, gain: 1.9, uv: 1.75 }); } };
MAP.forEach((row, v) => [...row].forEach((c, u) => { const x = X(u + 0.5), z = Z(v + 0.5), tw = v > 6 ? 180 : 0;
    if (c === 't') { [0, 45].forEach(q => { plat(x, z, 2.4, 1, q, LV); plat(x, z, 1, 2.4, q, LV); }); for (let i = 0; i < 12; i++) P.push({ s: 'cyl', p: [x, 0, z], r: 1.98, r2: 1.72, h: 1.5, a0: i * 30, arc: 30, seg: 3, cap: false, key: CLOTH, tint: i % 2 ? BLUE : CREAM, gain: cg(i % 2 ? BLUE : CREAM), uv: 1.75, glow: 0.35 }); cylAt(x, z, 1.48, 1.8, 0.29, CLOTH, GOLD, { gain: 1.6 }); cylAt(x, z, LV + 0.01, 1.66, 0.04, CLOTH, RED, { gain: 1.6 }); star(x, z, LV + 0.055, 1.25); cylAt(x, z, 0, 2.04, 0.16, CLOTH, RED, { gain: 1.5 }); }
    if (c === 'k') { ghost(u, v, 0, 6); cylAt(x, z, 0, 1.6, 0.5, CLOTH, RED, { gain: 1.6 }); cylAt(x, z, 0.5, 1.35, 0.9, CLOTH, CREAM, { gain: 1.9, r2: 1.1 }); cylAt(x, z, 1.4, 1.2, 0.16, CLOTH, GOLD, { gain: 1.6 }); cylAt(x, z, 1.5, 0.3, 17, POLE, 0xe8dcc8, { seg: 10, glow: 0.35 });
        for (let i = 0; i < 5; i++) cylAt(x, z, 2 + i * 1.8, 0.32, 0.9, CLOTH, RED, { seg: 10, cap: false, gain: 1.6 }); cylAt(x, z, 10.6, 1.15, 0.14, PLANK, 0xdcc8a0, { gain: 1.5, under: true });
        for (let i = 0; i < 28; i++) P.push({ s: 'box', p: [r2(x + 0.75), r2(1.7 + i * 0.32), z], size: [0.05, 0.05, 0.5], key: POLE, tint: 0xe8e0d0 }); [-0.25, 0.25].forEach(q => P.push({ s: 'box', p: [r2(x + 0.75), 1.5, r2(z + q)], size: [0.05, 9.2, 0.05], key: POLE, tint: 0xe8e0d0 })); }
    if (c === 'w') { ghost(u, v, 0, 4); if (row[u - 1] !== 'w') { props.push({ key: 'cage_wagon', x: X(u + 1), z, y: 0, face: tw, span: 6.0, sunk: true, noSeat: true, noBlock: true }); } }
    if (c === 'x') { ghost(u, v, 0, 2.8); const s = tw ? -1 : 1; [['psx_wooden_crate_2', -0.75, -0.6, 0, 1.45], ['psx_wooden_crate_3', 0.85, -0.55, 0, 1.4], ['psx_wooden_crate_5', 0.05, 0.85, 0, 1.4], ['psx_wooden_crate_2', 0, -0.35, 1.42, 1.2]].forEach(([k, a, b, y, h], i) => props.push({ key: k, x: r2(x + s * a), z: r2(z + s * b), y, h, tint: [2.6, 2.1, 1.5], face: (i * 17 + tw) % 360, sunk: true, noSeat: true, noBlock: true })); }
    if (c === 'c') { ghost(u, v, 0, 2.6); cylAt(x, z, 0, 1.62, 0.5, CLOTH, GOLD, { gain: 1.6 }); cylAt(x, z, 0.5, 1.5, 0.12, CLOTH, RED, { gain: 1.6 }); stand('ship_cannon', u, v, tw ? 0 : 180, 0.62, { span: 3.2, tint: [1.5, 1.35, 1.1] }); } }));
/* ── OVER THE RING: the high wire, two trapezes ── */
const [ka, kb] = KP; const wl = Math.hypot(kb[0] - ka[0], kb[1] - ka[1]); P.push({ s: 'box', p: [0, 10.75, 0], size: [r2(wl), 0.07, 0.07], key: POLE, tint: 0xf0e8d8, glow: 0.5 });
[-1, 1].forEach(k => { const q = [k * 2.2 * C, 0]; [-0.45, 0.45].forEach(d => P.push({ s: 'box', p: [r2(q[0]), 9.2, r2(q[1] + d)], size: [0.05, 9, 0.05], key: POLE, tint: 0xf0e8d8 })); P.push({ s: 'box', p: [q[0], 9.15, q[1]], size: [0.1, 0.1, 1.1], key: POLE, tint: GOLD }); });

/* ── OUTSIDE: the fairground over the canvas ── */
dec('ferris_wheel', 225 + 20, 16.5, 0, 0, { h: 22 }); dec('carousel', 225 - 22, 14, 0, 0, { h: 8 }); dec('ferris_wheel', 45, 17, 0, 0, { h: 18 });
[[-80, 13.5], [-15, 13.8], [10, 14.4], [100, 13.6], [170, 14], [188, 15.5]].forEach(([a, r], i) => dec(i % 2 ? 'fortune_tent' : 'carnival_tent', a, r, 0, 0));
ring(WALL + 0.05, 70, 0, 0.02, 'dirt_2', 0x4a3c30, { gain: 1 });

/* ── THE LIGHTS ── */
lamp(0, 0, 9, 0xffe8c0, 1.0, 26); for (let i = 0; i < 4; i++) lamp(i * 90, 5.2, 7.5, 0xffd8a0, 0.7, 24); SIDES.forEach(q => lamp(q, 8.2, 9.5, 0xffd8a0, 0.7, 22)); lamp(135, 7.4, 7, 0xffe0b8, 1.3, 26); lamp(-45, 7.4, 7, 0xf4d8ff, 1.3, 26);

const W = 47, H0 = W * C, O0 = (W - S) / 2, out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W, 8);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y + O0) * W + x + O0; out[i] = 0; top[i] = 0; }
const room = { label: 'THE CIRCUS', sub: 'THE PVP BOARD · THE BIG TOP', kind: 'box', noWalkers: true, placed: true,
    shell: { w: H0, d: H0, h: 30, wallH: 30, open: true, edge: 'open', matte: true, floor: 'desert', wall: 'desert', dado: 'desert', trim: 'desert', ceiling: 'desert', apron: 'desert', skirt: 'dirt_2', apronColor: 0xffffff, floorColor: 0x7a6a58, pipes: false, strips: false, lights: [], sunShadow: false, openLight: 2.9, mood: { lamp: 0xffb060, glow: 0xff9840, strip: 0xffd8a0, light: 0xfff0d8, ambient: 1.4, night: 0 }, sky: { night: 1, lock: true, tint: 0x0c0a24, tintAmt: 0.6, stars: 1.4, nebula: 0.3, clouds: 0, scenery: 'none', doors: false }, plate: { x: 0, z: 0, y: 6 } },
    terrain: { res: 0.4375, oddField: true, floor: 'desert', cliff: WOOD, path: 'dirt_2', plays: 'dirt_2', noise: { amp: 0, scale: 6 }, base: 0, backdrop: false, fieldOut: { nx: W, nz: W, x0: -H0 / 2, z0: -H0 / 2, C, d: out.toString('base64'), top: top.toString('base64') },
        features: F.concat([{ k: 'arch', id: 'pvp:circus', x: 0, z: 0, y: 0, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(11.5), y: 0, face: 0 },
    battle: { on: true, pvp: true, label: 'The Circus', S, sq: C, x: 0, z: 0, layout: 'corner', keepM: 160, keepFarM: 220 } };
module.exports = { id: 'pvp_circus', S, layout: 'corner', label: 'The Circus', room, MAP };
