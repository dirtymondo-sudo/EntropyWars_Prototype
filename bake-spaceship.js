#!/usr/bin/env node
/* bake-spaceship.js — THE SPACESHIP'S INSIDE, ONE ROOM (2026-12-24, mondo: "Build it"): the bridge, the crew deck, the hold and the
   airlock of site_prebuilt_derelict_airlock, walked end to end with no loading. `node bake-spaceship.js` writes the room into data.js between the
   SPACESHIP marks. THE MAP below is the plan: one letter a 3.5 m battle square, u west to east 0..8, v bow to stern 0..25, levels of 1.75 m. A solid
   thing fills whole squares (`ghost`), whatever the shape drawn on it. Notes: docs/notes/areas-complexes.md "THE SPACESHIP, ONE ROOM". */
'use strict';
const fs = require('fs'), path = require('path');
const C = 3.5, LV = 1.75, ID = 'site_prebuilt_derelict_airlock';
const MAP = [           // K/M/D/X/G/N/C/A/L/E/P/O/Y/B = a solid thing; digits = level; s = stairs
    '##KKKK##', '#KP11PK#', 'M111111M', '11111111', 'ss2222ss', '222EE222', 'D22OO22D', 'D22OO22D', 'D222222D',
    'Y2222222', 'Y2XGGX2B', 'Y2XGGX2B', 'Y2NNNN2B', '22222222',
    '22222222', '2SS00CCC', '2SS00CCC', '2000000C', '2CC0A000', '2CC0000C', 's000000C', 's0000CC0',
    '##L00L##', '##0000##', '##L00L##'];
const NU = 8, NV = MAP.length, F0 = 3, W = (NU + 2) * C, DD = (NV + F0) * C;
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
/* a lit readout (three-renderer.js ship_screen) over a panel's blank glass: `v` = which, w x h m, its middle `y` over the level */
const scr = (v, u, vv, face, L, w, h, y, x) => dec('ship_screen', u, vv, face, L, Object.assign({ view: v, sw: w, sh: h, y }, x || {}));
const disp = (c, v, u, vv, face, L) => { dec('mlt_wall_display_' + c, u, vv, face, L, { y: 0.62 }); scr(v, u, vv, face, L, 0.98, 2.0, 1.7, { off: 0.05 }); };
const floor = (u0, v0, u1, v1, L, key, tint, uv, dy) => P.push({ s: 'quad', flat: true, p: [X((u0 + u1) / 2), r2(L * LV + 0.015 + (dy || 0)), Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), r2((v1 - v0) * C)], key, tint, uv: uv || 3.5, gain: 1.25 });

/* ── the ground: raised blocks and flights, whole squares ── */
const plat = (u0, v0, u1, v1, l) => F.push({ k: 'plateau', x: X((u0 + u1) / 2), z: Z((v0 + v1) / 2), w: r2((u1 - u0) * C), d: r2((v1 - v0) * C), h: l * LV, edge: 0.05 });
plat(0, 0, 8, 4, 1); plat(2, 4, 6, 5, 2); plat(0, 5, 8, 15, 2); plat(0, 15, 1, 20, 2);
const flight = (u0, u1, vLow, vHigh, h0, h1) => F.push({ k: 'ramp', x0: X((u0 + u1) / 2), z0: Z(vLow), x1: X((u0 + u1) / 2), z1: Z(vHigh), w: r2((u1 - u0) * C), h0, h1, stairs: true });
flight(0, 2, 4, 5, LV, 2 * LV); flight(6, 8, 4, 5, LV, 2 * LV); flight(1, 3, 17, 15, 0, 2 * LV); flight(0, 1, 22, 20, 0, 2 * LV);
floor(0, 1, 8, 4, 1, PLATE, 0xc0c6cc, 1.75); floor(2, 2, 6, 4, 1, U('CarpetPlain1a'), 0x6f9fc8, 3.5, 0.01);
floor(0, 5, 8, 9, 2, PANEL2, 0xc9ccd0, 3.5); floor(2, 4, 6, 9, 2, U('CarpetPlain1a'), 0xff8a4c, 3.5, 0.01);
floor(0, 9, 8, 14, 2, PANEL2, 0xc0c4c8, 3.5); floor(1, 9, 2, 14, 2, P60, 0x8c98a4, 1.75, 0.01); floor(6, 9, 7, 14, 2, P60, 0x8c98a4, 1.75, 0.01);
floor(0, 14, 8, 15, 2, PLATE, 0xb4b8bc, 1.75); floor(0, 15, 1, 20, 2, GRATE, 0xb4b8bc, 1.75);
floor(1, 17, 8, 22, 0, PLATE, 0x9aa0a6, 1.75); floor(3, 15, 8, 17, 0, PLATE, 0x9aa0a6, 1.75);
floor(3, 15, 5, 22, 0, PANEL2, 0xb8bcc0, 3.5, 0.01); floor(2, 22, 6, 25, 0, P60, 0x9a9490, 1.75);
[3, 5].forEach(u => P.push({ s: 'quad', flat: true, p: [X(u), 0.04, Z(18.5)], size: [0.25, 7 * C], key: HAZ, uv: [0.5, 1] }));

/* ── the hull: a vault swept along the ship, ribs under it ── */
const vault = (hw, y0, spring, crown, n) => { const L = [[-hw, y0], [-hw, y0 + spring]]; for (let i = 1; i < (n || 14); i++) { const a = Math.PI * (1 - i / (n || 14)); L.push([r2(hw * Math.cos(a)), r2(y0 + spring + (crown - spring) * Math.sin(a))]); } L.push([hw, y0 + spring], [hw, y0]); return L; };
const sweep = (prof, v0, v1, key, tint, x) => P.push(Object.assign({ s: 'sweep', path: [[0, Z(v0)], [0, Z(v1)]], prof, key, tint, ds: true, uv: 3.5, gain: 2.0, glow: 0.22 }, x || {}));
const rib = (hw, y0, spring, crown, v, t, d, tint) => { const o = vault(hw, y0, spring, crown), i = o.map(q => [r2(q[0] * (1 - t / hw)), r2(q[1] < y0 + spring ? q[1] : y0 + spring + (q[1] - y0 - spring) * (1 - t / Math.max(1, crown - spring)))]);
    const z = d / 2 / C; sweep(i, v - z, v + z, P60, tint, { uv: 1.75, gain: 1.25, glow: 0.15 });
    for (let k = 0; k + 1 < o.length; k++) [-1, 1].forEach(sd => { const a = o[k], b = o[k + 1], c = i[k + 1], e = i[k]; /* the rib's cheeks as a thin sweep */ P.push({ s: 'sweep', path: [[0, r2(Z(v) + sd * d / 2)], [0, r2(Z(v) + sd * (d / 2 + 0.01))]], prof: [e, a], key: P60, tint, ds: true, glow: 0.1 }); }); };
/* the cheek of a rib: a flat ring drawn as an end wall polygon strip (quads) */
const bulkhead = (hw, y0, spring, crown, v, doorU, dw, dh, tint, L0, bk) => { /* a wall across the ship with a hatch: strips from the hatch head to the vault */
    const zz = Z(v), N = 8, top = x => { const q = Math.min(1, Math.abs(x) / hw); return y0 + spring + (crown - spring) * Math.sqrt(1 - q * q); };
    const xd = X(doorU), head = L0 + dh, foot = Math.min(L0, y0), sp = Math.min(y0 + spring, head), put = (x0, x1, f, h, tex) => { if (h - f > 0.01) P.push(Object.assign({ s: 'box', p: [r2((x0 + x1) / 2), r2(f), zz], size: [r2(x1 - x0 + 0.01), r2(h - f), 0.5], tint: tex ? 0xb4b0c0 : 0x9c98ac, glow: 0.05, under: true }, { key: P60, uv: tex ? 3.5 : 1.75, gain: 1 })); };
    put(-hw, xd - dw / 2, foot, sp, true); put(xd + dw / 2, hw, foot, sp, true);   // big panels to the spring; plain above (a sheet restarts on every strip and draws seams)
    if (L0 > foot) put(xd - dw / 2, xd + dw / 2, foot, L0, true);
    for (let i = 0; i < N; i++) { const a = -hw + 2 * hw * i / N, b = a + 2 * hw / N, t = (a < 0 && b > 0 ? top(0) : Math.max(top(a), top(b))) + 0.1, d0 = xd - dw / 2, d1 = xd + dw / 2;   // eight plates, their joints behind the posts, their corners behind the vault
        if (a < d0) put(a, Math.min(b, d0), sp, t, false); if (b > d1) put(Math.max(a, d1), b, sp, t, false); if (b > d0 && a < d1) put(Math.max(a, d0), Math.min(b, d1), head, t, false); }
    [-1, 1].forEach(sd => { const w = hw - dw / 2 - 0.3, x = r2(xd + sd * (dw / 2 + 0.3 + w / 2)); P.push({ s: 'box', p: [x, r2(sp - 0.12), zz], size: [r2(w), 0.24, 0.62], key: PANEL2, tint: 0x7c848c, gain: 1.4, under: true }); });   // the beam along the spring
    for (let k = 1; k < 8; k++) { const x = r2(-hw + 2 * hw * k / 8), f = Math.abs(x - xd) < dw / 2 ? head + 0.3 : sp; if (top(x) - f > 0.5) P.push({ s: 'box', p: [x, r2(f), zz], size: [0.16, r2(top(x) - f + 0.1), 0.6], key: PANEL2, tint: 0x9aa2aa, gain: 1.4 }); }   // its posts up to the vault
    [-1, 1].forEach(sd => P.push({ s: 'box', p: [r2(xd + sd * (dw / 2 + 0.15)), L0, zz], size: [0.3, dh + 0.3, 0.9], key: P60, gain: 1.35, glow: 0.12, uv: 1.75, tint: ORANGE }));
    P.push({ s: 'box', p: [xd, r2(L0 + dh), zz], size: [dw + 0.6, 0.35, 0.9], key: P60, gain: 1.35, glow: 0.12, uv: 1.75, tint: ORANGE, under: true });
    P.push({ s: 'box', p: [xd, r2(L0 + dh - 0.08), zz], size: [dw - 0.3, 0.08, 0.2], tint: ICE, glow: 1, under: true }); };
const HW = NU * C / 2;
/* bridge vault */
sweep(vault(HW, LV, 3.2, 9.0), 0.9, 9, P60, 0xc8c4d4, { gain: 1.05, glow: 0.08 }); [2, 3.5, 5, 6.5, 8].forEach(v => rib(HW, LV, 3.2, 9.0, v, 0.5, 0.5, 0xd8d4c8));
/* crew vault, lower */
sweep(vault(HW, 2 * LV, 2.6, 4.6), 9, 14, P60, 0xb8bcc4, { gain: 1, glow: 0.08 }); [10, 11, 12, 13].forEach(v => rib(HW, 2 * LV, 2.6, 4.6, v, 0.3, 0.4, ORANGE));
/* hold vault */
sweep(vault(HW, 0, 5.4, 10.4), 14, 22, RIB, 0xdfe2de, { gain: 2.4, glow: 0.12 }); [15, 16.5, 18, 19.5, 21].forEach(v => rib(HW, 0, 5.4, 10.4, v, 0.55, 0.5, 0x8a9098));
/* airlock: narrow, padded white */
sweep(vault(2 * C, 0, 2.6, 4.2), 22, 25, PAD, 0xd0c4bc, { uv: 1.75, gain: 1, glow: 0.08 }); [23, 24].forEach(v => rib(2 * C, 0, 2.6, 4.2, v, 0.3, 0.4, 0xd8d4c8));
bulkhead(HW, LV, 3.2, 9.0, 9, 4, 6.4, 3.0, WHITE, 2 * LV, P60); bulkhead(HW, 0, 5.4, 10.4, 14, 4, 6.4, 3.0, WHITE, 2 * LV, P60); bulkhead(HW, 0, 5.4, 10.4, 22, 4, 6.4, 3.0, WHITE, 0, P60); bulkhead(2 * C, 0, 2.6, 4.2, 25, 4, 2.3, 2.9, WHITE, 0, P60);
/* collision: the hull and the bulkheads */
line(0, 0, 0, 25, 0, 10); line(8, 0, 8, 25, 0, 10); line(0, 1, 8, 1, 0, 10); [9, 14].forEach(v => { line(0, v, 3, v, 0, 9); line(5, v, 8, v, 0, 9); });
line(0, 22, 3, 22, 0, 9); line(5, 22, 8, 22, 0, 9); line(2, 22, 2, 25, 0, 6); line(6, 22, 6, 25, 0, 6); line(2, 25, 3.6, 25, 0, 6); line(4.4, 25, 6, 25, 0, 6);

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
sweep(vault(HW, LV, 3.2, 9.0), -0.9, 0.9, P60, 0xc8c4d4, { gain: 1.05, glow: 0.08 });
/* space outside, and the world the course is set to: three-renderer.js _hqProcBuilders.ship_space (it re-reads the course) */
P.push({ s: 'quad', flat: true, p: [0, 0.03, Z(-1.05)], size: [W, 3.9 * C], tint: 0x010206, glow: 1 });
props.push({ key: 'ship_space', x: 0, z: Z(0.9), y: 0, face: 180, sunk: true });

/* ── THE BRIDGE ── */
const dash = (u, v, ry) => { const c = [X(u), Z(v)], A = (dx, y, dz, w, h, d, o) => { const a = ry * Math.PI / 180; P.push(Object.assign({ s: 'box', p: [r2(c[0] + dx * Math.cos(a) + dz * Math.sin(a)), r2(LV + y), r2(c[1] - dx * Math.sin(a) + dz * Math.cos(a))], size: [w, h, d], ry, under: true }, o)); };
    A(0, 0, 0, 3.3, 0.85, 1.5, { key: P60, uv: 1.75, tint: WHITE, gain: 1.3 }); A(0, 0.85, -0.1, 3.4, 0.1, 1.7, { key: PANEL2, tint: DARK }); A(0, 0.95, -0.62, 3.2, 0.55, 0.3, { key: P60, tint: WHITE, gain: 1.3 }); A(0, 0.4, 0.76, 3.2, 0.06, 0.03, { tint: ORANGE, glow: 0.8 });
    { const a = ry * Math.PI / 180, dz = -0.4; props.push({ key: 'ship_screen', x: r2(c[0] + dz * Math.sin(a)), z: r2(c[1] + dz * Math.cos(a)), y: r2(LV + 1.32), face: 180 + ry, sunk: true, view: 'dash', sw: 3.04, sh: 0.4 }); }
    for (let i = 0; i < 9; i++) A(-1.36 + i * 0.34, 0.95, 0.1 + (i % 2) * 0.25, 0.14, 0.05, 0.14, { tint: [0xff5030, 0xffd040, 0xf0f0f0, 0x50c0ff][i % 4], glow: 0.7 }); };
for (let u = 2; u < 6; u++) dash(u + 0.5, 0.62 + Math.abs(u - 3.5) * 0.12, u < 4 ? 8 + (u === 2 ? 8 : 0) : -8 - (u === 5 ? 8 : 0)); dash(1.5, 1.5, 60); dash(6.5, 1.5, -60);
ghost(2, 0, 6, 1.0, LV, 1.6); ghost(1, 1, 2, 2, LV, 1.6); ghost(6, 1, 7, 2, LV, 1.6);
dec('meshy_ejection_seat', 2.5, 1.62, 180, LV, { scale: 1.25 }); dec('meshy_ejection_seat', 5.5, 1.62, 180, LV, { scale: 1.25 }); ghost(2, 1, 3, 2, LV, 1.3); ghost(5, 1, 6, 2, LV, 1.3);
dec('mlt_large_monitor_blue', 0.42, 2.5, 90, LV); scr('radar', 0.42, 2.5, 90, LV, 2.5, 1.54, 1.55, { tilt: 0.204, off: -0.13 }); dec('mlt_large_monitor_orange', 7.58, 2.5, 270, LV); scr('wave', 7.58, 2.5, 270, LV, 2.5, 1.54, 1.55, { tilt: 0.204, off: -0.13 }); ghost(0, 2, 1, 3, LV, 2.4); ghost(7, 2, 8, 3, LV, 2.4);
for (let u = 2; u < 6; u++) dec('mlt_railing_flat', u + 0.5, 4.06, 0, 2 * LV); [2, 6].forEach(u => dec('mlt_railing_flat', u, 4.5, 90, 2 * LV));
line(2, 4, 6, 4, 2 * LV, 1); 
dec('egg_chair', 3.5, 5.5, 180, 2 * LV, { color: 0xe0552a }); dec('egg_chair', 4.5, 5.5, 180, 2 * LV, { color: 0xe0552a }); ghost(3, 5, 5, 6, 2 * LV, 1);
dec('mlt_orrery', 4, 7, 0, 2 * LV); ghost(3, 6, 5, 8, 2 * LV, 2);
[0.12, 7.88].forEach(u => { dec('mlt_command_wall_half', u, 7, u < 4 ? 90 : 270, 2 * LV); scr(u < 4 ? 'chart' : 'ship', u, 7, u < 4 ? 90 : 270, 2 * LV, 5.7, 3.1, 1.6, { off: 0.03 }); });
[[0.45, 6.5, 90], [0.45, 7.5, 90], [7.55, 6.5, 270]].forEach(q => dec('retro_console', q[0], q[1], q[2], 2 * LV));
/* the desk station, kept: the terminal, the papers, the warm chair, the blue lamp, the mug */
dec('tanker_desk', 7.6, 7.5, 270, 2 * LV); dec('crt_terminal', 7.66, 7.38, 270, 2 * LV, { y: 0.76 }); dec('papers_a', 7.62, 7.6, 250, 2 * LV, { y: 0.76 }); dec('lava_lamp', 7.68, 7.69, 260, 2 * LV, { y: 0.76, color: 0x6fc8ff, wax: 0x2a8cff }); dec('coffee_mug', 7.55, 7.52, 0, 2 * LV, { y: 0.76 }); dec('computer_chair_grey', 7.22, 7.5, 90, 2 * LV);
dec('monitor_stack', 0.45, 8.9, 0, 2 * LV); dec('monitor_stack', 7.55, 8.9, 0, 2 * LV);
[0, 7].forEach(u => { ghost(u, 6, u + 1, 9, 2 * LV, 2); });
dec('shag_rug', 4, 5.5, 0, 2 * LV, { r: 2.2, color: 0x2a3a55, color2: 0xdce8ff });
dec('porthole', 0.03, 3.5, 90, LV, { y: 1.5, size: 1.2, round: true, view: 'stars' }); dec('porthole', 7.97, 3.5, 270, LV, { y: 1.5, size: 1.2, round: true, view: 'space' });
dec('keypad', 5.12, 8.92, 0, 2 * LV, { y: 1.3 }); dec('security_camera', 6.4, 8.92, 0, 2 * LV, { y: 2.7 }); dec('exit_sign', 4, 8.86, 0, 2 * LV, { y: 3.5 });
/* ── THE CREW DECK: the reactor core between two tight halls ── */
[2, 6].forEach(u => { [10, 11, 12].forEach(v => { box(u, 2 * LV, v + 0.5, 0.3, 0.9, C, P60, 0xb4bcc4, { gain: 1, uv: 1.75 }); box(u, 2 * LV + 0.9, v + 0.5, 0.05, 1.7, C - 0.3, null, 0xffd8a8, { kind: 'clear', glow: 0.1 }); box(u, 2 * LV + 2.6, v + 0.5, 0.3, 1.8, C, P60, 0xb4bcc4, { gain: 1 }); box(u, 2 * LV + 2.55, v + 0.5, 0.36, 0.1, C, P60, ORANGE, { gain: 1.35, glow: 0.12 }); }); [10, 11, 12, 13].forEach(v => box(u, 2 * LV, v, 0.36, 4.0, 0.3, PANEL2, 0xb8bcc0)); line(u, 10, u, 13, 2 * LV, 3); });
cyl(4, 2 * LV, 11, 2.9, 0.7, P60, WHITE, { seg: 28, gain: 1.4 }); cyl(4, 2 * LV + 0.7, 11, 2.3, 0.35, PANEL2, 0x707880, { seg: 28 }); cyl(4, 2 * LV + 0.7, 11, 0.75, 3.2, null, 0x7fe0ff, { glow: 1, seg: 20 }); cyl(4, 2 * LV + 0.9, 11, 1.7, 2.7, null, 0x2a5a78, { kind: 'clear', seg: 28, cap: false });
[1.35, 2.0, 2.65].forEach(y => cyl(4, 2 * LV + y, 11, 1.85, 0.16, P60, ORANGE, { ri: 1.6, seg: 28, gain: 1.35 })); cyl(4, 2 * LV + 3.5, 11, 2.3, 1.0, P60, WHITE, { seg: 28, gain: 1.3 }); [[2.5, 10.5], [2.5, 11.5], [5.5, 10.5], [5.5, 11.5]].forEach(q => dec('mlt_generator_pile_chonky', q[0], q[1], 0, 2 * LV));
ghost(2, 10, 6, 11, 2 * LV, 3); ghost(2, 11, 6, 12, 2 * LV, 3); ghost(2, 12, 6, 13, 2 * LV, 1.2);
[2.5, 3.5, 4.5, 5.5].forEach(u => dec('mlt_hydroponics_full', u, 12.5, 0, 2 * LV));
[10.5, 11.5, 12.5].forEach((v, i) => { dec(i === 1 ? 'mlt_cryo_tube_on' : 'mlt_cryo_tube_off', 0.45, v, 90, 2 * LV); ghost(0, v - 0.5, 1, v + 0.5, 2 * LV, 3); dec('mlt_bunk_double_' + ['orange', 'blue', 'green'][i], 7.5, v, 90, 2 * LV); ghost(7, v - 0.5, 8, v + 0.5, 2 * LV, 1.6); });
[10, 11, 12, 13].forEach(v => { [0.5, 7.5].forEach(u => { box(u, 2 * LV, v, C, 3.2, 0.18, P60, 0xa8b0b8, { gain: 1, glow: 0.06 }); box(u < 4 ? 0.98 : 7.02, 2 * LV, v, 0.16, 3.24, 0.26, P60, ORANGE, { gain: 1.35, glow: 0.15 }); box(u, 2 * LV + 1.5, v, C - 0.1, 0.22, 0.2, null, [0x2f86a8, 0xe0702f][u < 4 ? 0 : 1], { glow: 0.2 }); }); });
dec('iso_tank', 0.5, 9.5, 90, 2 * LV); ghost(0, 9, 1, 10, 2 * LV, 1.6); disp('green', 'power', 7.9, 9.5, 270, 2 * LV); disp('blue', 'vitals', 0.1, 13.5, 90, 2 * LV); disp('green', 'vitals', 0.8, 9.09, 180, 2 * LV); disp('blue', 'power', 7.2, 13.91, 0, 2 * LV);
[0.9, 1.6, 2.2].forEach((dx, i) => [0, 1].forEach(sd => P.push({ s: 'box', p: [r2(sd ? HW - 1.2 - dx : -HW + 1.2 + dx), r2(2 * LV + 3.7), Z(11.5)], size: [0.2, 0.2, 5 * C], key: PANEL2, tint: [0xc8ccd0, ORANGE, 0x4a86b0][i], under: true })));
/* ── THE HOLD ── */
for (const q of [[3, 4], [4, 5], [5, 6], [6, 7], [7, 8]]) dec('mlt_railing_flat', (q[0] + q[1]) / 2, 14.94, 0, 2 * LV); for (let v = 17; v < 20; v++) dec('mlt_railing_flat', 0.96, v + 0.5, 90, 2 * LV);
line(3, 15, 8, 15, 2 * LV, 1); line(1, 17, 1, 20, 2 * LV, 1);
const crate = (u, v, n, h, tint, y) => { const w = n * C - 0.5; box(u + n / 2, y || 0, v + n / 2, w, h, w, RIB, tint, { gain: 1.4, uv: 3.5 }); [-1, 1].forEach(a => [-1, 1].forEach(b => P.push({ s: 'box', p: [r2(X(u + n / 2) + a * w / 2), r2(y || 0), r2(Z(v + n / 2) + b * w / 2)], size: [0.22, h + 0.1, 0.22], key: PANEL2, tint: 0x9aa0a6, gain: 1.6 }))); if (!y) { for (let k = 0; k < n; k++) ghost(u, v + k, u + n, v + k + 1, 0, h); } };
crate(5, 15, 2, 3.2, 0xd8672c); crate(1, 18, 2, 3.2, 0x3f7f98); crate(7, 17, 1, 2.6, 0xe4dfd2); crate(7, 20, 1, 2.6, 0xe4dfd2); crate(5, 21, 1, 1.75, 0x6f9a5a); crate(6, 21, 1, 1.75, 0xd8672c); crate(5.5, 15.5, 1, 2.4, 0xe4dfd2, 3.2); 
dec('robot_arm', 4.5, 18.4, 180, 0, { scale: 1.6 }); dec('retro_console', 4.14, 18.45, 270, 0); ghost(4, 18, 5, 19, 0, 3);
ghost(7, 15, 8, 16, 0, 3.2); ghost(7, 16, 8, 17, 0, 3.2); ghost(7, 19, 8, 20, 0, 2);
[19.3, 19.7].forEach(v => dec('metal_shelving', 7.9, v, 270, 0)); dec('mlt_battery_orange', 7.5, 15.5, 180, 0);
[[5.5, 16.4, 12, 3.2], [6.4, 15.4, 350, 3.2], [7.5, 20.5, 20, 2.6], [2.4, 19.4, 40, 3.2]].forEach(q => dec('cardboard_boxes', q[0], q[1], q[2], 0, { y: q[3] })); dec('cardboard_box', 1.5, 18.5, 40, 0, { y: 3.2 }); dec('cardboard_box', 6.5, 21.5, 70, 0, { y: 1.75 });
dec('warning_tape', 4, 21.75, 0, 0, { y: 0.03 }); dec('floor_drain', 4, 20.4, 0, 0, { y: 0.03 }); dec('floor_stain', 5.6, 19.5, 0, 0, { y: 0.03 }); dec('paper_sheet', 3.4, 20.7, 300, 0, { y: 0.035 });
dec('hook_rail_long', 2.5, 21.92, 0, 0, { y: 1.8 }); dec('radiation_sign', 2.0, 21.92, 0, 0, { y: 1.7 }); dec('breaker_panel', 3.5, 15.1, 180, 0, { y: 1.25 }); dec('porthole', 0.03, 18.5, 90, 2 * LV, { y: 0.9, size: 1.1, round: true, view: 'stars' }); dec('porthole', 6.4, 14.09, 180, 2 * LV, { y: 1.5, size: 1.4, round: true, view: 'space' }); dec('vent_grille', 1.6, 14.09, 180, 2 * LV, { y: 2.4 });
[16, 17, 18].forEach((v, i) => { box(7.93, 3.4, v + 1.5, 0.2, 1.4, 3, VENT, 0x9aa0a6); });
/* the front of the raised deck: lockers and pipes */
for (let u = 3; u < 8; u++) { box(u + 0.5, 0, 15.02, C - 0.3, 2 * LV - 0.2, 0.12, VENT, 0x8a9098, { uv: 1.75 }); } box(5.5, 2 * LV - 0.25, 15.03, 5 * C, 0.25, 0.16, HAZ, 0xffffff, { uv: [1, 0.25] });
/* ── THE AIRLOCK ── */
[[2.18, 90], [5.82, 270]].forEach(q => [-0.3, 0, 0.3].forEach(d => dec('locker', q[0], 22.5 + d, q[1], 0)));
dec('boiler', 2.42, 24.5, 90, 0); dec('boiler', 5.58, 24.5, 270, 0);   // the scrubbers
[2, 5].forEach(u => { ghost(u, 22, u + 1, 23, 0, 2); ghost(u, 24, u + 1, 25, 0, 2.4); });
dec('dockring', 2.05, 23.5, 90, 0, { scale: 0.8 });
dec('porthole', 5.97, 23.5, 270, 0, { y: 1.35, size: 1.1, round: true, view: 'stars' }); dec('hook_rail', 5.95, 23.12, 270, 0, { y: 1.75 }); [23.28, 23.72].forEach(v => dec('railing_1m', 5.78, v, 90, 0));
dec('warning_tape', 4, 22.35, 0, 0, { y: 0.03 }); dec('warning_tape', 4, 24.7, 0, 0, { y: 0.03 }); dec('floor_stain', 2.6, 20.8, 0, 0, { y: 0.03 });
dec('radiation_sign', 5.35, 22.09, 180, 0, { y: 1.7 }); disp('red', 'air', 2.75, 22.12, 180, 0); dec('vent_grille', 5.35, 22.09, 180, 0, { y: 2.6 }); dec('keypad', 5.1, 24.9, 0, 0, { y: 1.3 }); dec('fire_extinguisher', 2.85, 24.9, 0, 0, { y: 0.95 });
/* the lamps that hung in the three old rooms */
[[4, 23.5, 4.15], [2.6, 7.4, 2 * LV + 6.4], [5.4, 7.4, 2 * LV + 6.4], [2.4, 20.5, 9.2]].forEach(q => props.push({ key: 'disc_cluster', x: X(q[0]), z: Z(q[1]), ceil: true, y: q[2] })); props.push({ key: 'saucer_pendant', x: X(6), z: Z(18.5), ceil: true, y: 8.4 });
/* ── the hatches: each blast door slid open against its bulkhead ── */
const hatch = (v, L, side) => [-1, 1].forEach(sd => { const x = r2(sd * (3.35 + 1.45)), z = r2(Z(v) + side * 0.36); P.push({ s: 'box', p: [x, L, z], size: [2.9, 2.95, 0.2], key: PANEL2, tint: 0xc4cad0, gain: 1.4, uv: 1.75, under: true }, { s: 'box', p: [r2(sd * 3.62), L + 0.02, r2(z + side * 0.02)], size: [0.42, 2.9, 0.22], key: HAZ, uv: [0.5, 1.5], tint: 0xffffff }, { s: 'box', p: [x, r2(L + 1.9), r2(z + side * 0.02)], size: [1.5, 0.5, 0.2], tint: 0x0c1218 }); });
hatch(9, 2 * LV, 1); hatch(14, 2 * LV, -1); hatch(22, 0, -1);
/* who is here now, kept */
[['ai', 6.4, 3.4, 0, 1], ['grey', 4.6, 23.4, 90, 0], ['symbiote', 6.4, 19.6, 270, 0], ['black goo', 3.4, 20.4, 30, 0]].forEach(n => { const o = { x: X(n[1]), z: Z(n[2]), face: n[3], race: n[0], stay: true }; if (n[4]) o.y = n[4] * LV; npc.push(o); });
/* ══ THE BARE INSIDES PASS (2026-12-28): the white shell had one white light and nothing on it. Five painted stripes run the length of the ship and arch
   over its hatches (1975's idea of tomorrow), and every part has its own lamps: the bridge violet under the sun's orange, the crew deck cyan and rose, the
   hold sodium, the airlock red. The panels, the stations and the people are as they were ══ */
const STRIPE = [0x7a2440, 0xe0502c, 0xf0a030, 0xf4e2b0, 0x2f8f96];
const band = (v0, v1, y, h, sd, hw) => STRIPE.forEach((t, i) => { const L = (v1 - v0) * C; P.push({ s: 'box', p: [r2(sd * (hw - 0.05)), r2(y - i * h), Z((v0 + v1) / 2)], size: [0.14, r2(h - 0.02), r2(L)], key: P60, uv: 1.75, gain: 1.15, glow: 0.12, tint: t, under: true }); });
[-1, 1].forEach(sd => { band(1.2, 5, LV + 2.75, 0.24, sd, HW); band(5, 6.05, 2 * LV + 2.6, 0.24, sd, HW); band(7.95, 9, 2 * LV + 2.6, 0.24, sd, HW); band(14, 22, 4.75, 0.3, sd, HW); });
/* the painted arches: over the bridge's aft hatch and the hold's two */
const sunrise = (v, side, spring, a0, w) => STRIPE.forEach((t, i) => P.push({ s: 'archw', p: [0, 0, r2(Z(v) + side * (0.262 + i * 0.002))], size: [22, 11.2, 0.02], ry: side > 0 ? 0 : 180, hole: [r2(2 * (a0 + (4 - i) * w)), spring, 0], rise: r2(0.35 + (4 - i) * w), seg: 20, faces: '-', inside: false, rim: [r2(w - 0.03), 0.03], keyRim: P60, tintRim: t, uv: 1.75, gain: 1.15, glow: 0.14 },
    ...[-1, 1].map(sd => ({ s: 'box', p: [r2(sd * (a0 + (4.5 - i) * w)), r2(spring - 6.4 < 0 ? 0.6 : spring - 2.7), r2(Z(v) + side * 0.27)], size: [r2(w - 0.03), r2(spring - (spring - 6.4 < 0 ? 0.6 : spring - 2.7)), 0.05], key: P60, uv: 1.75, gain: 1.15, glow: 0.14, tint: t }))));
sunrise(9, -1, 7.0, 3.62, 0.42); sunrise(14, 1, 7.0, 3.62, 0.42);
/* lived in: posters by the bunks, plants, a lounge with a television nobody turned off */
[[7.94, 10.13, 270, 'gate_poster_solar'], [0.06, 9.1, 90, 'gate_poster_map']].forEach(q => dec(q[3], q[0], q[1], q[2], 2 * LV, { y: 1.5 }));
dec('lava_lamp_floor', 2.75, 5.35, 0, 2 * LV, { color: 0xff7ad0, wax: 0xff3a90 }); dec('lava_lamp_floor', 5.25, 5.35, 0, 2 * LV, { color: 0xffa050, wax: 0xff5a20 }); dec('tube_tv', 4, 5.82, 0, 2 * LV, { light: { color: 0x70ffd0, intensity: 0.9, dist: 6, y: 0.4 } });
[[0.3, 5.3], [7.7, 5.3], [0.3, 13.7], [7.7, 13.15]].forEach((q, i) => dec(i % 2 ? 'potted_plant' : 'office_plant', q[0], q[1], i * 80, 2 * LV));
const glow = (u, v, y, color, intensity, dist) => props.push({ key: 'lamp_light', x: X(u), z: Z(v), y: r2(y), sunk: true, noBlock: true, light: { color, intensity, dist, y: 0 } });
[[0.7, 2, 3.4], [7.3, 2, 3.4]].forEach(q => glow(q[0], q[1], q[2], 0xff8a3c, 1.8, 14)); [[0.7, 6, 7.2], [7.3, 6, 7.2], [0.7, 8.4, 7.4], [7.3, 8.4, 7.4]].forEach(q => glow(q[0], q[1], q[2], 0x9a50ff, 1.9, 14)); glow(4, 8.3, 8.6, 0xff5aa8, 1.7, 13); glow(4, 5.4, 5.4, 0xff70b0, 1.0, 9);
[[1.5, 10.2], [1.5, 12.8]].forEach(q => glow(q[0], q[1], 2 * LV + 2.6, 0x30d8ff, 1.7, 10)); [[6.5, 10.2], [6.5, 12.8]].forEach(q => glow(q[0], q[1], 2 * LV + 2.6, 0xff6a90, 1.6, 10)); glow(4, 9.4, 2 * LV + 2, 0x50e0ff, 1.8, 11); glow(4, 13.5, 2 * LV + 2.4, 0x58ff9a, 1.4, 10);
[[2, 15.6, 6.6], [6, 16, 6.8], [1.2, 19, 5.6], [6.8, 19, 5.6], [2, 21.4, 6.2], [6, 21.4, 6.2]].forEach((q, i) => glow(q[0], q[1], q[2], i % 3 === 2 ? 0x38c0d0 : 0xffa040, 2.0, 15)); glow(4, 18, 2.4, 0xffb050, 1.2, 12);
[[2.6, 23.5], [5.4, 23.5]].forEach(q => glow(q[0], q[1], 1.6, 0xff3a30, 1.7, 9)); glow(4, 22.6, 3.4, 0xff7a50, 1.0, 8);
/* real lamps */
[[2.5, 3, LV + 9], [5.5, 3, LV + 9], [1.5, 11.5, 2 * LV + 4.9], [6.5, 11.5, 2 * LV + 4.9], [4, 11, 2 * LV + 5], [4, 16, 10.8], [4, 20, 10.8]].forEach(q => props.push({ key: 'ship_lamp', x: X(q[0]), z: Z(q[1]), ceil: true, y: q[2] }));

/* ── the text ── */
const doors = [
    { id: 'deck', wall: 's', x: 0, leaf: 'leaf_bulkhead', wide: true, label: 'THE DORSAL DECK', sub: 'AFT · OUT ONTO THE BOARD', action: { room: 'site_prebuilt_derelict_deck', at: 'airlock' },
      desc: 'The inner hatch. Aft is the dorsal deck — the board, the console, the crossing. The hatch cycles whether or not there is air on either side.' },
    /* THE COLLAR (2026-09-16): the ship's ONE door to a planet: `action.ship` resolves at the press to the course the bridge laid in (data.js hqShipResolve) */
    { id: 'collar', wall: 'free', x: r2(X(2) + 0.3), z: Z(23.5), face: 90, leaf: 'leaf_bulkhead', wide: true, label: 'THE DOCKING COLLAR', sub: 'NO COURSE LAID IN · SET IT ON THE BRIDGE', action: { ship: true },
      why: 'one collar, every port: the ship docks wherever the bridge says it is',
      desc: 'The docking collar. One bore, one seal, and it mates with whatever the nav console says is on the other side — the Moon, Saturn, wherever the course was laid. Set no course and it opens on the hull.' }];
/* THE NAV CONSOLE (2026-09-16): SET COURSE lays in where the collar opens (overlay 'nav'); it stands at the planet hologram now */
const counters = [{ id: 'nav', x: 0, z: Z(8.05), y: 2 * LV, face: 0, plateY: 1.7, radius: 1.6, verb: 'SET COURSE', label: 'THE NAV CONSOLE', sub: 'SET COURSE · THE COLLAR OPENS THERE', action: { overlay: 'nav' },
    desc: 'The nav console. A course laid in here is where the docking collar in the airlock mates on the next cycle. The last hand to lay one in was not on the crew list either.' }];
const lines = [
    '“Where does the collar go?” “Wherever the bridge says.” “And if the bridge says nothing?” “Then it goes nowhere, and you stay.”',
    '“Pressure?” “Nominal.” “Nominal on which side?” “Yes.”',
    '“The suits are hung up.” “The helmets are not.” “Where are the helmets?” “Wherever the heads went.”',
    '“The manifest says forty crates.” “There are forty crates.” “The manifest says forty-one.” “There are forty crates.”',
    '“The pod is running.” “On what?” “On the reactor.” “The reactor is dead.” “The pod is running.”',
    '“Something walks the deck.” “Something walks the hold.” “Same something?” “Same footing.”',
    '“Who is flying it?” “Nobody.” “Then who set the course?” “Somebody.”',
    '“The sun is bigger.” “Every crossing.” “How many crossings are left?” “Records has the number.” “And?” “It is going down.”',
    '“The chair is warm.” “Then sit somewhere else.”'];
const room = { label: 'THE SPACESHIP', sub: 'THE BRIDGE · THE CREW DECK · THE HOLD · THE AIRLOCK', kind: 'box', site: 'prebuilt_derelict', part: 'airlock',
    shell: { w: W, d: DD, h: 24, wallH: 24, dadoH: 1, open: true, hull: true, cutAt: 3.65, keyLamp: 0.3, edge: 'open', matte: true, floor: 'metal', wall: 'metal', dado: 'metal', trim: 'metal', ceiling: 'ceiling', apron: 'metal', skirt: 'metal', apronColor: 0x020204, floorColor: 0x50565c, wallColor: 0x808890, dadoColor: 0x808890, ceilColor: 0xf4f4f0, pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xd0ccf4, ambient: 0.62, night: 0 }, sky: { night: 1, tint: 0x02030a, tintAmt: 1, stars: 0, nebula: 0, scenery: 'none' }, plate: { x: 0, z: 0, y: 4 }, look: '@LOOK@' },
    terrain: { res: 0.875, floor: 'metal', cliff: RIB, path: 'metal', noise: { amp: 0, scale: 6 }, outer: false, features: F.concat([{ k: 'arch', id: 'ship:in', x: 0, z: 0, y: 0, parts: P }]) },
    doors, counters, props, agents: [], npcSpots: npc, onlineSpots: [], lines, spawn: { x: X(4), z: Z(23.2), face: 0 } };
const block = '        /* SPACESHIP-BEGIN (bake-spaceship.js writes this; never by hand) */\n        ' + ID + ': ' + J(room).replace("'@LOOK@'", 'HQ_ROOM_LOOKS.spaceship') + ',\n        /* SPACESHIP-END */\n';
const file = path.join(__dirname, 'data.js'), E = '        /* SPACESHIP-END */\n';
let src = fs.readFileSync(file, 'utf8');
const b0 = src.indexOf('        /* SPACESHIP-BEGIN'), b1 = src.indexOf(E);
if (b0 < 0 || b1 < b0) throw new Error('no SPACESHIP marks in data.js');
src = src.slice(0, b0) + block + src.slice(b1 + E.length);
fs.writeFileSync(file, src);
const G = MAP.join('');
console.log(ID, 'features', F.length, 'parts', P.length, 'props', props.length, '· room', W, 'x', DD, 'm · walkable squares', (G.match(/[0-9sS]/g) || []).length, '· stick z', Z(1.55), 'nose z', Z(0));
module.exports = { MAP, X, Z };
