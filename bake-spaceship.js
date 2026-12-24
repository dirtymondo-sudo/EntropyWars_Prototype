#!/usr/bin/env node
/* bake-spaceship.js — THE SPACESHIP'S INSIDE as one room (mondo 12-24: rebuild it). PROTOTYPE for the plan's mock-ups: writes the room
   under a mock id, beside the three old rooms. Squares: u west to east 0..8, v bow to stern 0..25; levels of 1.75 m. */
'use strict';
const fs = require('fs'), path = require('path');
const C = 3.5, LV = 1.75, ID = 'site_prebuilt_derelict_mock';
const MAP = [           // K/M/D/X/G/N/C/A/L/E/P/O/Y/B = a solid thing; digits = level; s = stairs
    '##KKKK##', '#K1PP1K#', 'M111111M', '11111111', 'ss2222ss', '222EE222', 'D22OO22D', 'D22OO22D', '22222222',
    '22222222', 'Y2XGGX2B', 'Y2XGGX2B', 'Y2NNNN2B', '22222222',
    '22222222', '2SS00CC0', '2SS00CC0', '2000000C', '2CC0A000', '2CC00000', 's000000C', 's0000CC0',
    '##L00L##', '##0000##', '##L00L##'];
const NU = 8, NV = MAP.length, F0 = 6, W = (NU + 6) * C, DD = (NV + F0 + 1) * C;
const r2 = v => Math.round(v * 100) / 100, X = u => r2(-NU * C / 2 + u * C), Z = v => r2(-DD / 2 + (v + F0) * C);
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const U = n => 'urban:' + n;
const PANEL = U('MetalPanelPainted1a'), PANEL2 = U('MetalPanel2a'), RIB = U('MetalWallRibbed1a'), GRATE = U('MetalGratingGrid1a'), PLATE = U('MetalDiamondPlate1a'), RUB = U('RubberNonSlip1a'), VENT = U('VentCover1a'), HAZ = U('MetalWarningStripe1');
const WHITE = 0xf6f4ee, PAD = 'padded', P60 = 'panel60', GREY = 0xa8aeb4, DARK = 0x4a5058, ORANGE = 0xf07030, ICE = 0xcfeaff, WARM = 0xffe2b0;
const P = [], F = [], props = [], npc = [];
const lv = (u, v) => { const c = (MAP[v] || '')[u]; if (c >= '0' && c <= '9') return +c; return v < 4 ? 1 : v < 14 ? 2 : 0; };
const box = (u, y, v, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [X(u), r2(y), Z(v)], size: [r2(w), r2(h), r2(d)], under: true }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; P.push(p); };
const cyl = (u, y, v, r, h, key, tint, x) => { const p = Object.assign({ s: 'cyl', p: [X(u), r2(y), Z(v)], r, h, seg: 16 }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; P.push(p); };
/* a solid block over whole squares: strips of 1.1 m, their round ends kept inside the block (one wide strip's ends reach a square past it) */
const ghost = (u0, v0, u1, v1, L, h) => { const w = (u1 - u0) * C - 0.2, d = (v1 - v0) * C - 0.2, n = Math.max(1, Math.round(d / 1.1)), t = r2(d / n), cx = X((u0 + u1) / 2), cz = Z((v0 + v1) / 2);
    for (let i = 0; i < n; i++) { const z = r2(cz - d / 2 + t * (i + 0.5)); F.push(Object.assign({ k: 'wall', x0: r2(cx - w / 2 + t / 2), z0: z, x1: r2(cx + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: r2(L + h) }, L > 0 ? { y0: L } : {})); } };
const line = (u0, v0, u1, v1, L, h) => F.push(Object.assign({ k: 'wall', x0: X(u0), z0: Z(v0), x1: X(u1), z1: Z(v1), t: 0.3, ghost: true, rail: false, h, y: r2(L + h) }, L > 0 ? { y0: L } : {}));
const dec = (key, u, v, face, L, x) => { const o = Object.assign({ key, x: X(u), z: Z(v), face: face || 0 }, x || {}); o.y = r2((L || 0) + (o.y || 0)); o.sunk = true; if (o.scale) { const h = { meshy_ejection_seat: 1.3, robot_arm: 2.6, dockring: 4.5 }[key]; o.h = r2(h * o.scale); delete o.scale; } props.push(o); return o; };
const floor = (u0, v0, u1, v1, L, key, tint, uv, dy) => P.push({ s: 'quad', flat: true, p: [X((u0 + u1) / 2), r2(L * LV + 0.015 + (dy || 0)), Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), r2((v1 - v0) * C)], key, tint, uv: uv || 3.5, gain: 1.25 });

/* ── the ground: raised blocks and flights, whole squares ── */
const plat = (u0, v0, u1, v1, l) => F.push({ k: 'plateau', x: X((u0 + u1) / 2), z: Z((v0 + v1) / 2), w: r2((u1 - u0) * C), d: r2((v1 - v0) * C), h: l * LV, edge: 0.05 });
plat(0, 0, 8, 4, 1); plat(2, 4, 6, 5, 2); plat(0, 5, 8, 15, 2); plat(0, 15, 1, 20, 2);
const flight = (u0, u1, vLow, vHigh, h0, h1) => F.push({ k: 'ramp', x0: X((u0 + u1) / 2), z0: Z(vLow), x1: X((u0 + u1) / 2), z1: Z(vHigh), w: r2((u1 - u0) * C), h0, h1, stairs: true });
flight(0, 2, 4, 5, LV, 2 * LV); flight(6, 8, 4, 5, LV, 2 * LV); flight(1, 3, 17, 15, 0, 2 * LV); flight(0, 1, 22, 20, 0, 2 * LV);
floor(0, 1, 8, 4, 1, PLATE, 0xc0c6cc, 1.75); floor(2, 2, 6, 4, 1, U('CarpetPlain1a'), 0x6f9fc8, 3.5, 0.01);
floor(0, 5, 8, 9, 2, PANEL2, 0xc9ccd0, 3.5); floor(2, 4, 6, 9, 2, U('CarpetPlain1a'), 0xff8a4c, 3.5, 0.01);
floor(0, 9, 8, 14, 2, PANEL2, 0xc0c4c8, 3.5); floor(1, 9, 2, 14, 2, P60, 0xe6e8ea, 1.75, 0.01); floor(6, 9, 7, 14, 2, P60, 0xe6e8ea, 1.75, 0.01);
floor(0, 14, 8, 15, 2, PLATE, 0xb4b8bc, 1.75); floor(0, 15, 1, 20, 2, GRATE, 0xb4b8bc, 1.75);
floor(1, 17, 8, 22, 0, PLATE, 0x9aa0a6, 1.75); floor(3, 15, 8, 17, 0, PLATE, 0x9aa0a6, 1.75);
floor(3, 15, 5, 22, 0, PANEL2, 0xb8bcc0, 3.5, 0.01); floor(2, 22, 6, 25, 0, P60, 0xdfe2e4, 1.75);
[3, 5].forEach(u => P.push({ s: 'quad', flat: true, p: [X(u), 0.04, Z(18.5)], size: [0.25, 7 * C], key: HAZ, uv: [0.5, 1] }));

/* ── the hull: a vault swept along the ship, ribs under it ── */
const vault = (hw, y0, spring, crown, n) => { const L = [[-hw, y0], [-hw, y0 + spring]]; for (let i = 1; i < (n || 14); i++) { const a = Math.PI * (1 - i / (n || 14)); L.push([r2(hw * Math.cos(a)), r2(y0 + spring + (crown - spring) * Math.sin(a))]); } L.push([hw, y0 + spring], [hw, y0]); return L; };
const sweep = (prof, v0, v1, key, tint, x) => P.push(Object.assign({ s: 'sweep', path: [[0, Z(v0)], [0, Z(v1)]], prof, key, tint, ds: true, uv: 3.5, gain: 2.0, glow: 0.22 }, x || {}));
const rib = (hw, y0, spring, crown, v, t, d, tint) => { const o = vault(hw, y0, spring, crown), i = o.map(q => [r2(q[0] * (1 - t / hw)), r2(q[1] < y0 + spring ? q[1] : y0 + spring + (q[1] - y0 - spring) * (1 - t / Math.max(1, crown - spring)))]);
    const z = d / 2 / C; sweep(i, v - z, v + z, P60, tint, { uv: 1.75, gain: 1.25, glow: 0.15 });
    for (let k = 0; k + 1 < o.length; k++) [-1, 1].forEach(sd => { const a = o[k], b = o[k + 1], c = i[k + 1], e = i[k]; /* the rib's cheeks as a thin sweep */ P.push({ s: 'sweep', path: [[0, r2(Z(v) + sd * d / 2)], [0, r2(Z(v) + sd * (d / 2 + 0.01))]], prof: [e, a], key: P60, tint, ds: true, glow: 0.1 }); }); };
/* the cheek of a rib: a flat ring drawn as an end wall polygon strip (quads) */
const bulkhead = (hw, y0, spring, crown, v, doorU, dw, dh, tint, L0, bk) => { /* a wall across the ship with a hatch: strips from the hatch head to the vault */
    const zz = Z(v), N = 44, top = x => { const q = Math.min(1, Math.abs(x) / hw); return y0 + spring + (crown - spring) * Math.sqrt(1 - q * q); };
    const xd = X(doorU); for (let i = 0; i < N; i++) { const a = -hw + 2 * hw * i / N, b = a + 2 * hw / N, m = (a + b) / 2, h = r2(Math.max(top(a), top(b))); const inD = m > xd - dw / 2 && m < xd + dw / 2, f = inD ? L0 + dh : Math.min(L0, y0);
        P.push({ s: 'box', p: [r2(m), r2(f), zz], size: [r2(b - a + 0.01), r2(h - f + 0.25), 0.5], key: bk || PANEL, tint, uv: 3.5, gain: bk ? 1.2 : 2.0, glow: 0.12, under: true }); }
    [-1, 1].forEach(sd => P.push({ s: 'box', p: [r2(xd + sd * (dw / 2 + 0.15)), L0, zz], size: [0.3, dh + 0.3, 0.9], key: P60, gain: 1.35, glow: 0.12, uv: 1.75, tint: ORANGE }));
    P.push({ s: 'box', p: [xd, r2(L0 + dh), zz], size: [dw + 0.6, 0.35, 0.9], key: P60, gain: 1.35, glow: 0.12, uv: 1.75, tint: ORANGE, under: true });
    P.push({ s: 'box', p: [xd, r2(L0 + dh - 0.08), zz], size: [dw - 0.3, 0.08, 0.2], tint: ICE, glow: 1, under: true }); };
const HW = NU * C / 2;
/* bridge vault */
sweep(vault(HW, LV, 3.2, 9.0), 0.9, 9, P60, WHITE, { gain: 1.25, glow: 0.12 }); [2, 3.5, 5, 6.5, 8].forEach(v => rib(HW, LV, 3.2, 9.0, v, 0.5, 0.5, 0xd8d4c8));
/* crew vault, lower */
sweep(vault(HW, 2 * LV, 2.6, 4.6), 9, 14, P60, WHITE, { gain: 1.25, glow: 0.12 }); [10, 11, 12, 13].forEach(v => rib(HW, 2 * LV, 2.6, 4.6, v, 0.3, 0.4, ORANGE));
/* hold vault */
sweep(vault(HW, 0, 5.4, 10.4), 14, 22, RIB, 0xdfe2de, { gain: 2.6, glow: 0.3 }); [15, 16.5, 18, 19.5, 21].forEach(v => rib(HW, 0, 5.4, 10.4, v, 0.55, 0.5, 0x8a9098));
/* airlock: narrow, padded white */
sweep(vault(2 * C, 0, 2.6, 4.2), 22, 25, PAD, WHITE, { uv: 1.75, gain: 1.1, glow: 0.08 }); [23, 24].forEach(v => rib(2 * C, 0, 2.6, 4.2, v, 0.3, 0.4, 0xd8d4c8));
bulkhead(HW, LV, 3.2, 9.0, 9, 4, 6.4, 3.0, WHITE, 2 * LV, P60); bulkhead(HW, 0, 5.4, 10.4, 14, 4, 6.4, 3.0, WHITE, 2 * LV, P60); bulkhead(HW, 0, 5.4, 10.4, 22, 4, 6.4, 3.0, WHITE, 0, P60); bulkhead(2 * C, 0, 2.6, 4.2, 25, 4, 6.4, 3.0, WHITE, 0, P60);
/* collision: the hull and the bulkheads */
line(0, 0, 0, 25, 0, 10); line(8, 0, 8, 25, 0, 10); line(0, 1, 8, 1, 0, 10); [9, 14].forEach(v => { line(0, v, 3, v, 0, 9); line(5, v, 8, v, 0, 9); });
line(0, 22, 3, 22, 0, 9); line(5, 22, 8, 22, 0, 9); line(2, 22, 2, 25, 0, 6); line(6, 22, 6, 25, 0, 6); line(2, 25, 6, 25, 0, 6);

/* ── light strips along the hull (steady) ── */
[-1, 1].forEach(sd => { box(4 + sd * 3.9, LV + 3.1, 5, 0.12, 0.14, 7.6 * C, null, ICE, { glow: 1 }); box(4 + sd * 3.94, 2 * LV + 0.12, 11.5, 0.1, 0.1, 4.9 * C, null, WARM, { glow: 1 }); box(4 + sd * 3.9, 5.3, 18, 0.12, 0.16, 7.8 * C, null, ICE, { glow: 1 }); box(4 + sd * 1.92, 2.5, 23.5, 0.1, 0.1, 2.8 * C, null, ICE, { glow: 1 }); });
[1.5, 6.5].forEach(u => box(u, 2 * LV + 3.55, 11.5, 0.5, 0.08, 4.4 * C, null, 0xf4f8ff, { glow: 1 }));

/* ── THE WINDOW: a curved nose of glass, its frame, and space behind it ── */
const NZ = 0.9, WR = 4.6 * C;     // glass on a wide arc across the bow
const arcAt = a => [r2(Math.sin(a) * WR), r2(Z(NZ) - Math.cos(a) * WR + Math.cos(0.96) * WR)];
for (let i = 0; i < 8; i++) { const a0 = -0.96 + i * 0.24, a1 = a0 + 0.24, p = arcAt(a0), q = arcAt(a1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ry = r2(-Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI);
    const mk = (y, h, t, o) => P.push(Object.assign({ s: 'box', p: [r2(m[0]), r2(y), r2(m[1])], size: [r2(L + 0.05), h, t], ry, under: true }, o));
    mk(LV - 1.75, 2.35, 0.4, { key: PANEL, tint: WHITE, gain: 2.0 }); mk(LV + 0.6, 0.18, 0.7, { key: P60, gain: 1.35, glow: 0.12, uv: 1.75, tint: ORANGE }); mk(LV + 0.8, [4, 5.6, 6.6, 7, 7, 6.6, 5.6, 4][i], 0.04, { tint: 0x30506a, kind: 'clear' }); mk(LV + 4.6, 0.16, 0.3, { key: PANEL2, tint: DARK });
    if (i > 0) P.push({ s: 'box', p: [p[0], LV, p[1]], size: [0.26, [0, 5.6, 7.4, 8.4, 8.8, 8.4, 7.4, 5.6][i], 0.4], ry, key: PANEL2, tint: 0xb8bcc0 }); }
/* the gap between the glass head and the vault */
sweep(vault(HW, LV, 3.2, 9.0), -0.9, 0.9, P60, WHITE, { gain: 1.25, glow: 0.12 });
/* space: a black shell with stars on it and the world the course is set to */
const SR = 6.9 * C, SZ = Z(1.5);
P.push({ s: 'cyl', p: [0, -1, SZ], r: SR, ri: SR - 0.1, h: 40, a0: 180, arc: 180, seg: 48, cap: false, tint: 0x02030a, ds: true, glow: 1 });
P.push({ s: 'quad', flat: true, p: [0, 0.03, Z(-2.6)], size: [W, 7 * C], tint: 0x010206, glow: 1 }, { s: 'quad', flat: true, p: [0, 34, Z(-2.6)], size: [W, 9 * C], tint: 0x02030a, glow: 1, ds: true });
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 230; i++) { const a = Math.PI * (1 + 0.06 + 0.88 * rnd()), y = r2(0.5 + 26 * rnd()), s = r2(0.035 + 0.09 * Math.pow(rnd(), 3)); P.push({ s: 'box', p: [r2(Math.cos(a) * (SR - 0.4)), y, r2(SZ + Math.sin(a) * (SR - 0.4))], size: [s, s, s], tint: [0xffffff, 0xcfe0ff, 0xffe6c0][i % 3], glow: 1 }); }
{ const px = -3.4, pz = r2(Z(-3.6)), py = 8.4, r = 4.6; const o = { p: [px, py, pz], r, seg: 40, rings: 14, key: 'mars_2', uv: 9, tint: 0xffffff, gain: 1.7 };
  P.push(Object.assign({ s: 'dome' }, o), Object.assign({ s: 'dome' }, o, { h: -r, ds: true })); }

/* ── THE BRIDGE ── */
const dash = (u, v, ry) => { const c = [X(u), Z(v)], A = (dx, y, dz, w, h, d, o) => { const a = ry * Math.PI / 180; P.push(Object.assign({ s: 'box', p: [r2(c[0] + dx * Math.cos(a) + dz * Math.sin(a)), r2(LV + y), r2(c[1] - dx * Math.sin(a) + dz * Math.cos(a))], size: [w, h, d], ry, under: true }, o)); };
    A(0, 0, 0, 3.3, 0.85, 1.5, { key: P60, uv: 1.75, tint: WHITE, gain: 1.3 }); A(0, 0.85, -0.1, 3.4, 0.1, 1.7, { key: PANEL2, tint: DARK }); A(0, 0.95, -0.62, 3.2, 0.55, 0.3, { key: P60, tint: WHITE, gain: 1.3 }); A(0, 0.4, 0.76, 3.2, 0.06, 0.03, { tint: ORANGE, glow: 0.8 });
    [-1.05, 0, 1.05].forEach((dx, i) => A(dx, 1.02, -0.45, 0.85, 0.4, 0.04, { tint: [0x4fd0ff, 0xffb040, 0x60e8a0][(i + Math.round(u)) % 3], glow: 0.85 }));
    for (let i = 0; i < 9; i++) A(-1.36 + i * 0.34, 0.95, 0.1 + (i % 2) * 0.25, 0.14, 0.05, 0.14, { tint: [0xff5030, 0xffd040, 0xf0f0f0, 0x50c0ff][i % 4], glow: 0.7 }); };
for (let u = 2; u < 6; u++) dash(u + 0.5, 0.62 + Math.abs(u - 3.5) * 0.12, u < 4 ? 8 + (u === 2 ? 8 : 0) : -8 - (u === 5 ? 8 : 0)); dash(1.5, 1.5, 60); dash(6.5, 1.5, -60);
ghost(2, 0, 6, 1.0, LV, 1.6); ghost(1, 1, 2, 2, LV, 1.6); ghost(6, 1, 7, 2, LV, 1.6);
dec('meshy_ejection_seat', 3.5, 1.62, 180, LV, { scale: 1.25 }); dec('meshy_ejection_seat', 4.5, 1.62, 180, LV, { scale: 1.25 });
dec('mlt_large_monitor_blue', 0.42, 2.5, 90, LV); dec('mlt_large_monitor_orange', 7.58, 2.5, 270, LV); ghost(0, 2, 1, 3, LV, 2.4); ghost(7, 2, 8, 3, LV, 2.4);
for (let u = 2; u < 6; u++) dec('mlt_railing_flat', u + 0.5, 4.06, 0, 2 * LV); [2, 6].forEach(u => dec('mlt_railing_flat', u, 4.5, 90, 2 * LV));
line(2, 4, 6, 4, 2 * LV, 1); 
dec('egg_chair', 3.5, 5.5, 180, 2 * LV, { color: 0xe0552a }); dec('egg_chair', 4.5, 5.5, 180, 2 * LV, { color: 0xe0552a });
dec('mlt_orrery', 4, 7, 0, 2 * LV); ghost(3, 6, 5, 8, 2 * LV, 2);
[[0.45, 90], [7.55, 270]].forEach(q => { dec('mlt_command_wall_half', q[0] < 4 ? 0.12 : 7.88, 7, q[1] + 180, 2 * LV); dec('retro_console', q[0], 6.5, q[1], 2 * LV); dec('retro_console', q[0], 7.5, q[1], 2 * LV); });
/* ── THE CREW DECK: the reactor core between two tight halls ── */
[2, 6].forEach(u => { [10, 11, 12].forEach(v => { box(u, 2 * LV, v + 0.5, 0.3, 0.9, C, P60, WHITE, { gain: 1.3, uv: 1.75 }); box(u, 2 * LV + 0.9, v + 0.5, 0.05, 1.7, C - 0.3, null, 0xffd8a8, { kind: 'clear', glow: 0.1 }); box(u, 2 * LV + 2.6, v + 0.5, 0.3, 1.8, C, P60, WHITE, { gain: 1.3 }); box(u, 2 * LV + 2.55, v + 0.5, 0.36, 0.1, C, P60, ORANGE, { gain: 1.35, glow: 0.12 }); }); [10, 11, 12, 13].forEach(v => box(u, 2 * LV, v, 0.36, 4.0, 0.3, PANEL2, 0xb8bcc0)); line(u, 10, u, 13, 2 * LV, 3); });
cyl(4, 2 * LV, 11, 2.9, 0.7, P60, WHITE, { seg: 28, gain: 1.4 }); cyl(4, 2 * LV + 0.7, 11, 2.3, 0.35, PANEL2, 0x707880, { seg: 28 }); cyl(4, 2 * LV + 0.7, 11, 0.75, 3.2, null, 0x7fe0ff, { glow: 1, seg: 20 }); cyl(4, 2 * LV + 0.9, 11, 1.7, 2.7, null, 0x2a5a78, { kind: 'clear', seg: 28, cap: false });
[1.35, 2.0, 2.65].forEach(y => cyl(4, 2 * LV + y, 11, 1.85, 0.16, P60, ORANGE, { ri: 1.6, seg: 28, gain: 1.35 })); cyl(4, 2 * LV + 3.5, 11, 2.3, 1.0, P60, WHITE, { seg: 28, gain: 1.3 }); [[2.5, 10.5], [2.5, 11.5], [5.5, 10.5], [5.5, 11.5]].forEach(q => dec('mlt_generator_pile_chonky', q[0], q[1], 0, 2 * LV));
ghost(2, 10, 6, 11, 2 * LV, 3); ghost(2, 11, 6, 12, 2 * LV, 3); ghost(2, 12, 6, 13, 2 * LV, 1.2);
[2.5, 3.5, 4.5, 5.5].forEach(u => dec('mlt_hydroponics_full', u, 12.5, 0, 2 * LV));
[10.5, 11.5, 12.5].forEach((v, i) => { dec(i === 1 ? 'mlt_cryo_tube_on' : 'mlt_cryo_tube_off', 0.45, v, 90, 2 * LV); ghost(0, v - 0.5, 1, v + 0.5, 2 * LV, 3); dec('mlt_bunk_double_' + ['orange', 'blue', 'green'][i], 7.5, v, 90, 2 * LV); ghost(7, v - 0.5, 8, v + 0.5, 2 * LV, 1.6); });
[10, 11, 12, 13].forEach(v => { [0.5, 7.5].forEach(u => box(u, 2 * LV, v, C, 3.2, 0.18, P60, WHITE, { gain: 1.6, glow: 0.15 })); });
dec('mlt_battery_orange', 0.4, 9.5, 90, 2 * LV); dec('mlt_wall_display_green', 7.9, 9.5, 270, 2 * LV); dec('mlt_wall_display_blue', 0.1, 13.5, 90, 2 * LV);
[0.9, 1.6, 2.2].forEach((dx, i) => [0, 1].forEach(sd => P.push({ s: 'box', p: [r2(sd ? HW - 1.2 - dx : -HW + 1.2 + dx), r2(2 * LV + 3.7), Z(11.5)], size: [0.2, 0.2, 5 * C], key: PANEL2, tint: [0xc8ccd0, ORANGE, 0x4a86b0][i], under: true })));
/* ── THE HOLD ── */
for (const q of [[3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]) dec('mlt_railing_flat', (q[0] + q[1]) / 2, 14.94, 0, 2 * LV); for (let v = 17; v < 20; v++) dec('mlt_railing_flat', 0.96, v + 0.5, 90, 2 * LV);
line(3, 15, 8, 15, 2 * LV, 1); line(1, 17, 1, 20, 2 * LV, 1);
const crate = (u, v, n, h, tint, y) => { const w = n * C - 0.5; box(u + n / 2, y || 0, v + n / 2, w, h, w, RIB, tint, { gain: 1.4, uv: 3.5 }); [-1, 1].forEach(a => [-1, 1].forEach(b => P.push({ s: 'box', p: [r2(X(u + n / 2) + a * w / 2), r2(y || 0), r2(Z(v + n / 2) + b * w / 2)], size: [0.22, h + 0.1, 0.22], key: PANEL2, tint: 0x9aa0a6, gain: 1.6 }))); if (!y) { for (let k = 0; k < n; k++) ghost(u, v + k, u + n, v + k + 1, 0, h); } };
crate(5, 15, 2, 3.2, 0xd8672c); crate(1, 18, 2, 3.2, 0x3f7f98); crate(7, 17, 1, 2.6, 0xe4dfd2); crate(7, 20, 1, 2.6, 0xe4dfd2); crate(5, 21, 1, 1.75, 0x6f9a5a); crate(6, 21, 1, 1.75, 0xd8672c); crate(5.5, 15.5, 1, 2.4, 0xe4dfd2, 3.2); 
dec('robot_arm', 4.5, 18.5, 180, 0, { scale: 1.6 }); 
[16, 17, 18].forEach((v, i) => { box(7.93, 3.4, v + 1.5, 0.2, 1.4, 3, VENT, 0x9aa0a6); });
/* the front of the raised deck: lockers and pipes */
for (let u = 3; u < 8; u++) { box(u + 0.5, 0, 15.02, C - 0.3, 2 * LV - 0.2, 0.12, VENT, 0x8a9098, { uv: 1.75 }); } box(5.5, 2 * LV - 0.25, 15.03, 5 * C, 0.25, 0.16, HAZ, 0xffffff, { uv: [1, 0.25] });
/* ── THE AIRLOCK ── */
[[2.18, 22.5, 90], [5.82, 22.5, 270], [2.18, 24.5, 90], [5.82, 24.5, 270]].forEach(q => { [-0.3, 0, 0.3].forEach(d => dec('locker', q[0], q[1] + d, q[2], 0)); });
dec('dockring', 2.05, 23.5, 90, 0, { scale: 0.8 }); box(2.0, 0, 23.5, 0.15, 3.0, 2.6, PANEL2, 0x707880); dec('mlt_wall_display_red', 5.93, 23.5, 270, 0);
/* who is here now, kept */
[['ai', 6.4, 3.4, 0, 1], ['grey', 4.6, 23.4, 90, 0], ['symbiote', 6.4, 19.6, 270, 0], ['black goo', 3.4, 20.4, 30, 0]].forEach(n => { const o = { x: X(n[1]), z: Z(n[2]), face: n[3], race: n[0], stay: true }; if (n[4]) o.y = n[4] * LV; npc.push(o); });
/* real lamps */
[[2.5, 3, LV + 9], [5.5, 3, LV + 9], [4, 7.5, 2 * LV + 7.8], [1.5, 11.5, 2 * LV + 4.9], [6.5, 11.5, 2 * LV + 4.9], [4, 11, 2 * LV + 5], [4, 16, 10.8], [4, 20, 10.8], [4, 23.5, 5.4]].forEach(q => props.push({ key: 'ship_lamp', x: X(q[0]), z: Z(q[1]), ceil: true, y: q[2] }));

/* ── the text ── */
const room = { label: 'THE SPACESHIP', sub: 'THE BRIDGE · THE CREW DECK · THE HOLD · THE AIRLOCK', kind: 'box', site: 'prebuilt_derelict', part: 'mock',
    shell: { w: W, d: DD, h: 24, wallH: 24, dadoH: 1, open: true, edge: 'open', matte: true, floor: 'metal', wall: 'metal', dado: 'metal', trim: 'metal', ceiling: 'ceiling', apron: 'metal', skirt: 'metal', apronColor: 0x020204, floorColor: 0x50565c, wallColor: 0x808890, dadoColor: 0x808890, ceilColor: 0xf4f4f0, pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xe6eeff, ambient: 1.0, night: 0 }, sky: { night: 1, tint: 0x02030a, tintAmt: 1, stars: 0, nebula: 0, scenery: 'none' }, plate: { x: 0, z: 0, y: 4 }, look: '@LOOK@' },
    terrain: { res: 0.875, floor: 'metal', cliff: RIB, path: 'metal', noise: { amp: 0, scale: 6 }, outer: false, features: F.concat([{ k: 'arch', id: 'ship:in', x: 0, z: 0, y: 0, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: npc, onlineSpots: [], lines: [], spawn: { x: X(4), z: Z(20.5), face: 0 } };
let block = '        /* SPACESHIP-BEGIN */\n        ' + ID + ': ' + J(room).replace("'@LOOK@'", 'HQ_ROOM_LOOKS.spaceship') + ',\n        /* SPACESHIP-END */\n';
let src = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8');
const E = '        /* SPACESHIP-END */\n', b0 = src.indexOf('        /* SPACESHIP-BEGIN */'), b1 = src.indexOf(E);
if (b0 >= 0) src = src.slice(0, b0) + block + src.slice(b1 + E.length); else { const a = src.indexOf('        /* BAYSIDE-MALL-BEGIN'); src = src.slice(0, a) + block + src.slice(a); }
/* the catalogue rows (mock) */
const PK = '/tmp/molten/x/Molten Maps SciFi Asset Pack/Assets/gtlf/', K = 0.875, cache = path.join(__dirname, 'shots/.cdn-cache'); fs.mkdirSync(cache, { recursive: true });
const want = { Large_Monitor_Blue: 1, Large_Monitor_Orange: 1, Railing_Flat: 1, Orrery: 1.2, Command_Wall: 1, Generator: 1.4, Generator_Pile_Chonky: 1, Hydroponics_Full: 1.2, Cryo_Tube_ON: 1, Cryo_Tube_OFF: 1, Bunk_Double_Orange: 1, Bunk_Double_Blue: 1, Bunk_Double_Green: 1, Battery_Orange: 1, Wall_Display_Green: 1, Wall_Display_Blue: 1, Wall_Display_Red: 1 };
const rows = []; for (const n in want) { const b = fs.readFileSync(PK + n + '.glb'), L = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + L).toString()); let lo = 9, hi = -9; j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }));
    const key = 'mlt_' + n.toLowerCase() + (n === 'Command_Wall' ? '_half' : ''), file = 'world/packs/moltenmaps_scifi/mlt_' + n.toLowerCase() + '.glb', cf = path.join(cache, ('cdn.entropywars.net/Assets/' + file).replace(/[^a-zA-Z0-9._-]/g, '_'));
    fs.writeFileSync(cf, b); fs.writeFileSync(cf + '.meta', 'model/gltf-binary'); rows.push('    ' + key + ": { file: '" + file + "', base: 'asset', h: " + r2((hi - lo) * K * want[n]) + ', foot: 0 },'); }
rows.push("    ship_lamp: { proc: 'bare_bulb', h: 0.35, foot: 0, ceil: true, light: { color: 0xf0f4ff, intensity: 1.3, dist: 20, y: -0.25 } },");
src = src.replace(/    \/\* MLT-BEGIN \*\/\n[\s\S]*?    \/\* MLT-END \*\/\n/, ''); src = src.replace("    meshy_ejection_seat: {", () => "    /* MLT-BEGIN */\n" + rows.join('\n') + "\n    /* MLT-END */\n    meshy_ejection_seat: {");
fs.writeFileSync(path.join(__dirname, 'data.js'), src);
console.log(ID, 'features', F.length, 'parts', P.length, 'props', props.length, 'W', W, 'D', DD, 'bridge z', Z(5), 'crew z', Z(11.5), 'hold z', Z(18), 'air z', Z(23.5));
const G = MAP.join(''); console.log('walkable squares', (G.match(/[0-9sS]/g) || []).length);
module.exports = { MAP };
