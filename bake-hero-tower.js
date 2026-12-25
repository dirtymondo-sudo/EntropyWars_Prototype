#!/usr/bin/env node
/* bake-hero-tower.js — THE SUPERHERO TOWER, ITS FLOORS (2026-11-23, step 1 of mondo's plan "Every door opens + a bigger Disaster City",
   https://claude.ai/artifact/RVPh8wvd9u6uAPj6QubPnd, picture 4; his go-ahead 11-23 16:42).
   Writes ONE room, `site_prebuilt_hero_tower` (site prebuilt_downtown, part `hero_tower`), into data.js between HERO-TOWER-BEGIN / END.
   `--dry-run` prints the counts and the walk check. Never hand-edit between the markers; edit this tool and rerun.
   THE BUILDING: the tower's lobby (G) stays in the city room, walked in from Hero Plaza (districts/H.js IN['P06-04-B1']). Its three lift doors
   (H.js `heroLifts`, written by the city's tool) open THE LIFT PANEL; a floor picked there loads this room once. In here every floor has one
   lift door and the same panel: a floor in this room is reached with a short fade and no loading (map.js THE TOWER LIFT, three-renderer.js
   `liftHop`); G goes back to the lobby.
   THE ROOM is the tower's own footprint, 8 x 8 squares of 3.5 m, the city's compass (a place here = the city place minus (21, -63)); squares
   are (u west to east, v north to south). EIGHT LEVELS, 5.25 m apart: FLOOR 1 at 0 (the field) up to FLOOR 7 at 31.5, THE ROOF at 36.75.
   Floor 1 stands one lobby (7 m) over the plaza, so the city outside the glass is drawn 22.75 m down (THE VIEW OUT: the city's own rows).
   HOW IT STANDS (the castle's rules, bake-camelot-castle.js, whose kit this tool carries): every floor over floor 1 is a `bridge` slab; an
   upper wall carries `y0`, its own foot; a prop / a native on a floor carries `y` = that floor's height. There is no stair: the lift is the
   way between floors (a stair may not stand over a walked room), so nothing is ever walked under a flight.
   Notes: docs/notes/areas-complexes.md "THE SUPERHERO TOWER, THE FLOORS". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), C = 3.5, T = 0.3, DW = 1.75, DH = 2.2;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData({ quiet: true });
const CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
const ID = 'site_prebuilt_hero_tower', CITY = 'site_prebuilt_downtown_streets';
const CX = 21, CZ = -63, GROUND = 15.75, LOBBY = 7, DOWN = GROUND + LOBBY;   // the tower's middle in the city, the plaza's height there, the lobby's height
const U = n => 'urban:' + n;
const MARBLE = 'marble_light', CHECK = U('TileMarble1a'), ALU = 'aluminium', METAL = 'metal', WOOD = 'wood_planks', GOLD = 'gold', TAR = U('RubberNonSlip1a'), TILE = U('TileGeneric1a');
const PLASTER = U('PlasterWallPainted1a'), CONC = U('ConcreteStriped2a'), HAZ = U('SignHazard1a');
const CREAM = 0xf4efe4, DARK = 0x3a3d42, STEEL = 0xc8ccd0, NAVY = 0x22304a, RED = 0xc8303a, BLUE = 0x2f5fb8, GILT = 0xd8b050;

/* ── THE KIT: one room on its squares (bake-camelot-castle.js mk, trimmed) ── */
const NU = 8, NV = 8, W = NU * C, DD = NV * C, X = u => r2(-W / 2 + u * C), Z = v => r2(-DD / 2 + v * C);
const R = { F: [], P: [], props: [], doors: [], npc: [], inner: [], block: {}, must: [], stops: [], lvl: 0 };
const sq = (u, v) => Math.floor(u) + ',' + Math.floor(v) + '@' + R.lvl;
let wn = 0;
/* a wall on a square line: axis 'u' = west-east on the line v = at; 'v' = north-south on the line u = at; a..b squares.
   o: h, y0, key / tint / glow, doors [[middle, leaf]], gaps [[from, to]], draw: false, walk: false, glass (a see-through pane with mullions) */
function wall(axis, at, a, b, o) { o = o || {}; const h = o.h || 4.9, y0 = o.y0 || 0, k = (++wn % 9) * 0.003; a += k; b -= k;   // (two wall rows with the very same ends are ONE wall to the engine)
    const seg = (s0, s1) => { if (s1 - s0 < 0.02) return; const m = (s0 + s1) / 2, L = (s1 - s0) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m);
        if (o.draw !== false && o.glass) pane(axis, px, pz, s0, s1, y0, h, o.mull);
        else if (o.draw !== false) { const p = { s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, T] : [T, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glow) p.glow = o.glow; if (o.gain) p.gain = o.gain; R.P.push(p);
            if (o.dado != null) { const w = axis === 'u' ? [r2(L), 1.05, T + 0.05] : [T + 0.05, 1.05, r2(L)]; R.P.push({ s: 'box', p: [r2(px), r2(y0), r2(pz)], size: w, uv: [1.75, 1.75], key: o.dadoKey || U('WoodCladding2a'), tint: o.dado, gain: 1.6 }, { s: 'box', p: [r2(px), r2(y0 + 1.05), r2(pz)], size: axis === 'u' ? [r2(L), 0.07, T + 0.12] : [T + 0.12, 0.07, r2(L)], key: ALU, tint: 0xc8b078, gain: 1.4 }); } }
        if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: r2(pz), x1: r2(X(s1) - e), z1: r2(pz) } : { x0: r2(px), z0: r2(Z(s0) + e), x1: r2(px), z1: r2(Z(s1) - e) }, { t: T, ghost: true, rail: false });
            row.h = h; row.y = r2(y0 + h); if (y0 > 0) row.y0 = r2(y0); R.F.push(row); } };
    const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
    let cur = a;
    cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
        const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), fr = o.frame != null ? o.frame : 0xd6dade;
        if (h > DH + 0.05) { if (o.glass) pane(axis, px, pz, m - DW / 2 / C, m + DW / 2 / C, y0 + DH, h - DH, o.mull); else { const p = { s: 'box', p: [r2(px), r2(y0 + DH), r2(pz)], size: axis === 'u' ? [DW, r2(h - DH), T] : [T, r2(h - DH), DW], uv: [3.5, 1.75], under: true }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.gain) p.gain = o.gain; R.P.push(p); } }
        [-1, 1].forEach(sd => R.P.push({ s: 'box', p: axis === 'u' ? [r2(px + sd * (DW / 2 + 0.06)), r2(y0), r2(pz)] : [r2(px), r2(y0), r2(pz + sd * (DW / 2 + 0.06))], size: axis === 'u' ? [0.12, DH + 0.1, T + 0.08] : [T + 0.08, DH + 0.1, 0.12], tint: fr }));
        R.P.push({ s: 'box', p: [r2(px), r2(y0 + DH), r2(pz)], size: axis === 'u' ? [DW + 0.24, 0.12, T + 0.08] : [T + 0.08, 0.12, DW + 0.24], tint: fr });
        if (c.d[1] && c.d[1] !== 'none') { const r = { x: r2(px), z: r2(pz), rot: axis === 'u' ? 0 : 90, w: DW - 0.2, leaf: c.d[1] }; if (y0 > 0) r.y = r2(y0); R.inner.push(r); }
        if (axis === 'u') R.must.push(sq(m, at - 0.5), sq(m, at + 0.5)); else R.must.push(sq(at - 0.5, m), sq(at + 0.5, m)); });
    seg(cur, b); }
/* a see-through glass wall (three-renderer.js arch `kind: 'clear'`, the mall's): the pane, mullions every `mull` squares (half a square), a transom */
function pane(axis, px, pz, s0, s1, y0, h, mull) { const L = (s1 - s0) * C; if (L < 0.05) return; const st = mull || 0.5;
    R.P.push({ s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, 0.04] : [0.04, h, r2(L)], tint: 0xcfe4f4, kind: 'clear', glow: 0.1 });
    const bar = (m, y, bh, bl) => R.P.push({ s: 'box', p: axis === 'u' ? [r2(X(m)), r2(y), r2(pz)] : [r2(px), r2(y), r2(Z(m))], size: axis === 'u' ? [r2(bl), bh, 0.12] : [0.12, bh, r2(bl)], key: ALU, tint: 0x8e959c });
    for (let s = Math.ceil(s0 / st - 0.01) * st; s <= s1 + 0.001; s += st) bar(s, y0, h, 0.1);
    bar((s0 + s1) / 2, y0, 0.12, L); bar((s0 + s1) / 2, r2(y0 + 0.9), 0.08, L); }
/* a floor over walked ground: a slab the walker stands on (a `bridge` row), whole squares */
const deck = (u0, v0, u1, v1, y, key) => { const ew = (u1 - u0) >= (v1 - v0);
    R.F.push(ew ? { k: 'bridge', x0: X(u0), z0: Z((v0 + v1) / 2), x1: X(u1), z1: Z((v0 + v1) / 2), w: r2((v1 - v0) * C), y, key, rails: false, plain: true }
                : { k: 'bridge', x0: X((u0 + u1) / 2), z0: Z(v0), x1: X((u0 + u1) / 2), z1: Z(v1), w: r2((u1 - u0) * C), y, key, rails: false, plain: true }); };
/* a drawn ceiling: squares u0..u1 x v0..v1, its underside at y (lit from inside: the mall's gain + glow) */
const ceil = (u0, v0, u1, v1, y, tint) => R.P.push({ s: 'box', p: [X((u0 + u1) / 2), r2(y), Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), 0.14, r2((v1 - v0) * C)], under: true, uv: 3.5, key: PLASTER, tint: tint != null ? tint : 0xf6f4ee, gain: 2.2, glow: 0.4 });
const box = (u, y, v, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [X(u), r2(y), Z(v)], size: [w, h, d] }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); return p; };
const cyl = (u, y, v, r, h, key, tint, x) => { const p = Object.assign({ s: 'cyl', p: [X(u), r2(y), Z(v)], r, h, seg: 16 }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); return p; };
/* a ghost blocker over squares u0..u1 x v0..v1 (a counter, a stage, the lift core), from the floor up h */
const ghost = (u0, v0, u1, v1, L, h) => { const ew = (u1 - u0) >= (v1 - v0), m = ew ? Z((v0 + v1) / 2) : X((u0 + u1) / 2);
    R.F.push(Object.assign({ k: 'wall' }, ew ? { x0: r2(X(u0) + 0.1), z0: m, x1: r2(X(u1) - 0.1), z1: m, t: r2((v1 - v0) * C - 0.2) } : { x0: m, z0: r2(Z(v0) + 0.1), x1: m, z1: r2(Z(v1) - 0.1), t: r2((u1 - u0) * C - 0.2) }, { ghost: true, rail: false, h, y: r2(L + h) }, L > 0 ? { y0: L } : {}));
    for (let u = Math.floor(u0); u < u1; u++) for (let v = Math.floor(v0); v < v1; v++) R.block[u + ',' + v + '@' + L] = 'block'; };
/* a model. B = it blocks: on the middle of square (u, v) or filling nu x nv squares from it; dec = decor at any spot. Both on floor L */
const B = (key, u, v, face, L, x) => { R.lvl = L; const nu = (x && x.nu) || 1, nv = (x && x.nv) || 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) R.block[sq(u + i, v + j)] = key;
    const o = Object.assign({ key, x: X(u + nu / 2), z: Z(v + nv / 2) }, face != null ? { face } : {}, x || {}); delete o.nu; delete o.nv; if (L > 0) o.y = r2(L + (o.y || 0)); else o.floor = true; R.props.push(o); return o; };
const dec = (key, u, v, face, L, x) => { const o = Object.assign({ key, x: X(u), z: Z(v) }, face != null ? { face } : {}, x || {}); if (L > 0) o.y = r2(L + (o.y || 0)); else if (!o.y) delete o.y;
    if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } R.props.push(o); return o; };
const lamp = (u, v, L) => R.props.push({ key: 'psx_ceiling_lamp_4_on', x: X(u), z: Z(v), ceil: true, y: r2(L + SH - 0.36) });
const bulb = (u, v, L) => R.props.push({ key: 'bare_bulb', x: X(u), z: Z(v), ceil: true, y: r2(L + SH - 0.36) });   // a REAL light (three-renderer.js HQ_PROP_LIGHT_MAX = 10 a room): one a floor
const who = (race, u, v, face, L, gender) => { const n = { x: X(u), z: Z(v), face: face || 0, race }; if (gender) n.gender = gender; if (L > 0) n.y = L; R.npc.push(n); };
const sign = (words, u, v, y, w, h, ry, fg, bg, font) => R.P.push({ s: 'quad', p: [X(u), r2(y), Z(v)], size: [w, h], ry: ry || 0, key: 'txt:' + words + '|' + (fg || '#f0f0f0') + '|' + (bg || '') + '|' + r2(w / h) + '||' + (font || 'stencil'), uv: 'fit', kind: bg ? 'wall' : 'over' });
const stop = (u, v, L) => R.stops.push([u, v, L]);

/* ════ THE TOWER ════ */
const SH = 5.25, WH = 4.9, LEVELS = [0, 1, 2, 3, 4, 5, 6].map(i => r2(i * SH)), ROOF = r2(7 * SH);
const FLOORS = [
    { n: '1', name: 'SECURITY', sub: 'THE LIFT HALL · THE CHECKPOINT', floor: CHECK },
    { n: '2', name: 'PRESS + FAN MAIL', sub: 'THE BRIEFING ROOM · THE MAIL ROOM', floor: 'terrazzo' },
    { n: '3', name: 'COSTUME DEPARTMENT', sub: 'THE RACKS · THE LOCKERS', floor: U('WoodFlooring1a') },
    { n: '4', name: 'TRAINING FLOOR', sub: 'THE RING · THE WEIGHTS', floor: TAR },
    { n: '5', name: 'THE LAB', sub: 'THE BENCHES · THE CLEAN ROOM', floor: TILE },
    { n: '6', name: 'MONITOR ROOM', sub: 'THE CITY ON SCREENS', floor: U('TileGeneric3a') },
    { n: '7', name: 'PENTHOUSE', sub: 'THE BOARDROOM', floor: U('WoodFlooring1a') },
    { n: 'R', name: 'THE ROOF', sub: 'THE HELIPAD · THE VIEW', floor: CONC },
];
const HALL = [3, 6, 6, 7];   // the lift hall in front of the doors: squares u 3..5, v 6 stay clear on every floor (the arrival)
const LIFT_U = 4.5;          // the lift door's middle (square 4, on the core's north face)

/* every floor: the slab (over floor 1), the ceiling, the glass all round, the lift core with its door, the lights, the floor sign */
function shell(i) {
    const L = i < 7 ? LEVELS[i] : ROOF, top = L + SH, F = FLOORS[i];
    R.lvl = L;
    if (i > 0) deck(0, 0, 8, 8, L, F.floor);
    liftDoor(i, L, F);
    if (i === 7) return;
    ceil(0, 0, 8, 8, r2(top - 0.34), i === 5 ? 0xd8e0e8 : i === 6 ? 0xf0e6d4 : null);
    /* THE GLASS: four faces, corner piers, a slab edge band outside; the core's back is solid */
    const G = { glass: true, y0: L, h: WH, mull: 0.5 };
    wall('u', 0, 0, 8, G); wall('v', 0, 0, 8, G); wall('v', 8, 0, 8, G);
    wall('u', 8, 0, 2, G); wall('u', 8, 6, 8, G); wall('u', 8, 2, 6, { y0: L, h: WH, key: MARBLE, tint: CREAM });
    for (const c of [[0, 0], [8, 0], [0, 8], [8, 8]]) box(c[0], L, c[1], 0.7, WH, 0.7, MARBLE, 0xe8e2d6);
    for (const q of [[4, 0, 28.6, 0.5], [4, 8, 28.6, 0.5], [0, 4, 0.5, 28.6], [8, 4, 0.5, 28.6]]) box(q[0], L + WH - 0.05, q[1], q[2], 0.45, q[3], ALU, 0x5a6068);   // the band at the slab's edge
    /* THE CORE: the lift shaft's casing (squares 2..5 on the south row), the door in square 4, a call panel and an indicator */
    box(4, L, 7.46, 13.8, WH, 3.1, MARBLE, CREAM); ghost(2, 7, 6, 8, L, WH);
    box(4, L + WH - 0.4, 7.02, 14, 0.2, 0.1, ALU, 0xd6dade);
    /* lights: one real bulb over the lift hall, glowing panels over the rest */
    if (i === 5) R.props.push({ key: 'bare_bulb', x: X(4), z: Z(3.4), ceil: true, y: r2(L + 3.66) }); else bulb(4, 5.5, L); if (i !== 5) for (const q of [[2, 2], [6, 2], [2, 5], [6, 5], [4, 3.5]]) lamp(q[0], q[1], L);
}
/* the lift door on the core's north face, its call button, its floor sign; the lift hall in front of it stays clear */
function liftDoor(i, L, F) {
    dec('psx_elevator_call_button_1', 5.25, 6.98, 0, L, { y: 1.2 }); dec('psx_elevator_screen_1', LIFT_U, 6.98, 0, L, { y: 2.65 });
    sign(F.n === 'R' ? 'ROOF' : 'FLOOR ' + F.n, 2.9, 6.97, L + 2.1, 2.4, 0.5, 0, '#f4f0e6', '#22304a');
    sign(F.name, 2.9, 6.97, L + 1.55, 2.4, 0.4, 0, '#22304a', '#f4efe4', 'sans');
    R.must.push(...[3, 4, 5].map(u => u + ',6@' + L));
    const d = { id: 'lift_' + F.n.toLowerCase(), wall: 'free', x: X(LIFT_U), z: r2(Z(7) - 0.02), face: 0, leaf: null, proc: 'elevator', lift: ID,
        label: 'THE LIFT', sub: (F.n === 'R' ? 'THE ROOF' : 'FLOOR ' + F.n) + ' · ' + F.name, action: { room: CITY, at: 'hero_lift_a' } };   // (action: the map's way back to the lobby; the door itself opens the panel)
    if (L > 0) { d.y = L; d.onDeck = true; }
    R.doors.push(d);
}
for (let i = 0; i < 8; i++) shell(i);

/* ── THE PIECES EVERY FLOOR SHARES (2026-12-25, THE CITY'S INSIDES: mondo's OK on the floor plans) ── */
const ontop = (key, u, v, face, L, y) => dec(key, u, v, face, L, { y });
const mat = (u0, v0, u1, v1, L, key, tint, gain, uv) => box((u0 + u1) / 2, L + 0.008, (v0 + v1) / 2, r2((u1 - u0) * C - 0.3), 0.022, r2((v1 - v0) * C - 0.3), key, tint, { uv: uv || 3.5, gain: gain || 1.4 });
const PW = (L, tint, dado, x) => Object.assign({ y0: L, h: WH, key: PLASTER, tint, gain: 2.1, dado }, x || {});            // a plastered wall over a panelled dado
const GW = (L, x) => Object.assign({ y0: L, h: WH, glass: true }, x || {});
const fill = (u, v, L, what) => { R.lvl = L; R.block[sq(u, v)] = what; };                                                     // a square filled by several small pieces
const desk = (u, v, L, s, chair) => { const q = d => v + 0.5 + s * d, a = s > 0 ? 180 : 0; B('psx_table_large_3', u, v, 0, L); ontop('home_pc_monitor_02', u + 0.5, q(-0.05), a, L, 0.78); ontop('home_pc_keyboard_02', u + 0.5, q(0.08), a, L, 0.78); ontop('home_phone_02', u + 0.78, q(0.02), a, L, 0.78); ontop('manila_folders', u + 0.24, q(0.02), 15, L, 0.78); dec(chair || 'computer_chair_blue', u + 0.5, q(0.36), s > 0 ? 0 : 180, L); };
/* a glass case on a marble foot over square (u, v), a costume or a machine in it */
const glassCase = (u, v, L, keys) => { fill(u, v, L, 'glass case'); box(u + 0.5, L, v + 0.5, 2.6, 0.35, 1.7, MARBLE, 0xe8dcc8); box(u + 0.5, L + 0.35, v + 0.5, 2.5, 2.2, 1.6, null, 0xcfe4f4, { kind: 'clear', glow: 0.1 }); box(u + 0.5, L + 2.55, v + 0.5, 2.6, 0.12, 1.7, ALU, 0x8e959c); for (const a of [-1, 1]) for (const c of [-1, 1]) box(u + 0.5 + a * 1.25 / C, L + 0.35, v + 0.5 + c * 0.8 / C, 0.06, 2.2, 0.06, ALU, 0x8e959c);
    ghost(u + 0.12, v + 0.24, u + 0.88, v + 0.76, L, 2.6); keys.forEach((k, i) => ontop(k[0], u + 0.5 + k[1], v + 0.5, k[2], L, r2(0.35 + (k[3] || 0)))); };

/* ── FLOOR 1 (0 m): SECURITY + THE LIFT HALL ── */
{ const L = LEVELS[0]; R.lvl = L; const NV = 0x8fa6cc;
  /* the glass checkpoint line on v 3, the way through in its middle; the camera booth west of the hall, the riot lockers east */
  wall('u', 3, 0, 8, GW(L, { doors: [[4.5, 'leaf_glass']] }));
  wall('v', 2, 3, 6, PW(L, NV, 0x5a6c8c, { doors: [[5.5, 'leaf_security']] })); wall('v', 6, 3, 6, PW(L, NV, 0x5a6c8c, { doors: [[5.5, 'leaf_security']] })); wall('u', 6, 0, 2, PW(L, NV, 0x5a6c8c)); wall('u', 6, 6, 8, PW(L, NV, 0x5a6c8c));
  mat(0, 0, 8, 3, L, U('CarpetPlain1a'), 0x4a6a9c, 1.5, 1.75); mat(0, 3, 2, 6, L, U('RubberNonSlip1a'), 0x8a94a4, 1.6, 1.75); mat(6, 3, 8, 6, L, U('RubberNonSlip1a'), 0x8a94a4, 1.6, 1.75);
  /* the line: the arch, the guard's desk, the bag table; ropes to the door */
  B('metal_detector', 2, 3, 0, L); B('booking_desk', 3, 3, 180, L); who('police officer', 3.5, 4.15, 180, L); ontop('home_pc_monitor_02', 3.35, 3.5, 180, L, 1.0); ontop('home_phone_02', 3.65, 3.5, 180, L, 1.0);
  B('psx_table_large_3', 5, 3, 90, L); ontop('home_metal_basket', 5.5, 3.3, 0, L, 0.78); ontop('home_shoulder_bag', 5.5, 3.5, 40, L, 0.78); ontop('home_metal_gray_rectangular_with_handle_suitcase', 5.5, 3.72, 90, L, 0.78); dec('metal_detector', 5.12, 4.5, 90, L); dec('rope_stanchion', 4.1, 4.2, 90, L); dec('rope_stanchion', 4.9, 4.2, 90, L);
  dec('key_rack', 2.08, 4.1, 90, L, { y: 1.5 }); dec('notice_board', 5.92, 4.0, 270, L, { y: 1.3 }); dec('water_cooler', 2.15, 4.9, 90, L); dec('potted_plant', 5.85, 4.85, 0, L);
  /* the camera booth: a wall of sets on their shelves, the watch desk */
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { ontop('home_tv_08', 0.14, 3.24 + k * 0.36, 90, L, r2(0.75 + r * 0.94)); const c = [['LIFT', '#1a3060'], ['ROOF', '#0c4a60'], ['LOBBY', '#143c50'], ['FLOOR 4', '#4a3418'], ['PLAZA', '#0c3a5c'], ['NO SIGNAL', '#30343c'], ['STAIRS', '#20483a']][(k * 3 + r * 2) % 7]; sign(c[0], 0.2, 3.24 + k * 0.36, L + 0.95 + r * 0.94, 0.86, 0.62, 90, '#c8f4ff', c[1], 'sans'); R.P[R.P.length - 1].glow = 0.8; }
  box(0.14, L, 4.14, 0.6, 0.72, 7.6, U('MetalPanel1a'), 0x8a94a4); fill(0, 3, L, 'screens'); fill(0, 4, L, 'screens'); ghost(0, 3, 0.4, 5, L, 3); B('psx_table_large_3', 1, 3, 90, L); ontop('home_pc_keyboard_01', 1.45, 3.5, 270, L, 0.78); ontop('radio_console', 1.55, 3.72, 270, L, 0.78); ontop('coffee_mug', 1.5, 3.25, 0, L, 0.78); dec('computer_chair_blue', 1.5, 4.2, 270, L); dec('meshy_filing_cabinet', 0.2, 5.8, 0, L); dec('fire_extinguisher', 1.85, 4.2, 270, L);
  /* the riot lockers: shields and helmets, two rows of lockers, the bench */
  B('riot_gear_rack', 6, 3, 180, L); B('riot_gear_rack', 7, 3, 270, L); fill(7, 4, L, 'lockers'); for (const v of [4.15, 4.42, 4.69, 4.96]) dec('office_locker', 7.86, v, 270, L); dec('locker_bench', 7.4, 4.5, 90, L); dec('scba_rack', 7.5, 5.92, 0, L, { y: 0.9 }); dec('footlocker', 6.3, 5.8, 0, L); ontop('item_police_barricade', 6.75, 5.85, 0, L, 0);
  /* the waiting lounge: two heroes, sofas round a rug, the posters over the glass */
  B('hero_statue_landing', 0, 1, 90, L); B('hero_statue_crossed', 7, 1, 270, L); mat(2.4, 0.5, 5.6, 2.2, L + 0.02, U('CarpetPattern1a'), 0xc85a4a, 1.5, 1.75);
  B('chesterfield_sofa', 2, 1, 90, L); B('chesterfield_sofa', 5, 1, 270, L); B('conference_table', 4, 1, 0, L); dec('newspaper_rack', 3.2, 0.2, 180, L); ontop('papers_a', 4.3, 1.5, 20, L, 0.73); ontop('home_vase_04', 4.6, 1.5, 0, L, 0.73);
  for (const [k, u] of [['wingback_chair', 3.35], ['wingback_chair', 5.0]]) dec(k, u, 0.45, 180, L); dec('home_floor_lamp_01', 2.15, 0.6, 0, L); dec('home_floor_lamp_01', 5.85, 0.6, 0, L); B('vending_machine', 7, 0, 225, L); B('vending_machine', 0, 0, 135, L); dec('office_plant', 1.2, 2.75, 0, L); dec('office_plant', 6.8, 2.75, 0, L); dec('brochure_rack', 3.4, 2.92, 0, L);
  box(4, L + 3.05, 0.14, 12.4, 1.35, 0.1, WOOD, 0x6a4a34, { gain: 1.5 }); sign('SUPERHERO TOWER · VISITORS SIGN IN HERE', 4, 0.2, L + 3.4, 11.6, 0.75, 0, '#f2d27a', '#22304a', 'sans');
  /* the lift hall's corners */
  dec('park_bench', 1, 6.35, 180, L); dec('potted_plant', 0.35, 7.5, 0, L); dec('potted_plant', 1.6, 7.6, 0, L); dec('water_cooler', 6.4, 7.7, 0, L); dec('psx_vending_machine_1', 7.6, 7.6, 270, L); dec('home_pin_board_01', 1.2, 6.09, 180, L, { y: 1.5 }); dec('security_camera', 7.7, 7.2, 315, L);
  dec('security_camera', 0.3, 0.3, 135, L); dec('office_locker', 7.86, 5.3, 270, L);
  stop(4, 6, L); stop(4, 2.5, L); stop(1.4, 2.5, L); stop(6.6, 2.4, L); stop(1.4, 5.5, L); stop(6.6, 5.4, L);
}
/* ── FLOOR 2 (5.25 m): PRESS + FAN MAIL ── */
{ const L = LEVELS[1]; R.lvl = L;
  wall('v', 4, 0, 5, PW(L, 0xf0e0c4, 0x9a6a48, { doors: [[4.5, 'leaf_glass']] })); wall('u', 5, 0, 8, PW(L, 0xf0e0c4, 0x9a6a48, { doors: [[2.5, 'leaf_glass'], [5.5, 'leaf_glass']] }));
  mat(0, 0, 4, 5, L, U('CarpetPlain1a'), 0x9c3a40, 1.5, 1.75); mat(4, 0, 8, 5, L, U('WoodFlooring1b'), 0xd8b080, 1.6);
  /* THE PRESS THEATRE: a stage, the blue drapes, the podium with its microphones, two rows of seats, the second raised */
  box(1.5, L, 0.55, 10.2, 0.4, 3.6, WOOD, 0xb08a5c, { gain: 1.4 }); ghost(0, 0, 3, 1.05, L, 0.4); for (let u = 0; u < 3; u++) fill(u, 0, L, 'the stage'); for (let k = 0; k < 34; k++) box(0.05 + k * 0.088, L + 0.4, 0.1 + (k % 2) * 0.02, 0.33, 3.3, 0.12, null, k % 2 ? 0x2a4a9a : 0x23408a);
  sign('THE SUPERHERO TOWER', 1.5, 0.2, L + 2.6, 6, 0.8, 0, '#ffffff', ''); sign('PRESS BRIEFING', 1.5, 0.2, L + 1.95, 4, 0.45, 0, '#f2c200', '', 'sans');
  dec('church_podium', 1.5, 0.75, 180, L, { y: 0.4 }); for (const d of [-0.05, 0, 0.05]) ontop('meshy_microphone', 1.5 + d, 0.85, 180, L, 1.55); dec('pa_speaker', 0.25, 0.7, 160, L, { y: 0.4 }); dec('pa_speaker', 2.8, 0.7, 200, L, { y: 0.4 }); for (const u of [0.75, 2.25]) dec('exec_chair', u, 0.5, 180, L, { y: 0.4 }); dec('office_plant', 2.55, 0.35, 0, L, { y: 0.4 }); dec('office_plant', 0.45, 0.35, 0, L, { y: 0.4 });
  box(1.5, L, 3.5, 10.2, 0.34, 3.1, U('WoodFlooring1a'), 0x9a6a48, { gain: 1.4 }); ghost(0, 3.05, 3, 3.95, L, 0.34); for (const u of [0, 1, 2]) { if (u < 2) B('cinema_seat_row', u, 2, 0, L); B('cinema_seat_row', u, 3, 0, L, { y: 0.34 }); }
  B('studio_camera', 3, 3, 0, L); B('pa_speaker', 3, 2, 270, L); dec('studio_light', 3.65, 1.4, 250, L); dec('directors_chair', 3.3, 4.3, 0, L); who('cameraman', 3.6, 4.2, 0, L); dec('decor_av_cart', 0.3, 4.6, 0, L); dec('metro_poster_2', 3.93, 2.2, 270, L, { y: 1.6 }); dec('metro_poster_5', 3.93, 1.0, 270, L, { y: 1.6 });
  /* THE MAIL ROOM: a wall of mailboxes two high, the belt, the sacks, the sorting tables, the pigeon holes */
  for (let k = 0; k < 9; k++) for (const y of [0, 1.12]) dec('mailbox_bank', 4.22 + k * 0.33, 0.12, 180, L, y ? { y } : {}); for (const u of [4, 5, 6]) fill(u, 0, L, 'mailboxes'); ghost(4, 0, 7, 0.3, L, 2.2);
  fill(5, 2, L, 'the sorting line'); fill(6, 2, L, 'the sorting line'); for (const u of [5.32, 6, 6.68]) dec('psx_table_large_3', u, 2.5, 0, L); ghost(5.05, 2.35, 6.95, 2.65, L, 0.8); [['psx_cardboard_box_1', 5.3], ['meshy_burlap_sack', 5.75], ['psx_cardboard_box_1', 6.2], ['home_wicker_basket_02', 6.6]].forEach((q, i) => ontop(q[0], q[1], 2.5, i * 35, L, 0.78));
  fill(7, 2, L, 'mail sacks'); for (const q of [[7.3, 2.3, 0], [7.6, 2.35, 0], [7.45, 2.65, 0], [7.75, 2.6, 0], [7.5, 2.45, 0.55]]) dec('meshy_burlap_sack', q[0], q[1], q[0] * 400 % 360, L, q[2] ? { y: q[2] } : {});
  B('psx_table_large_3', 5, 3, 0, L); ontop('manila_folders', 5.35, 3.5, 10, L, 0.78); ontop('papers_b', 5.6, 3.5, 60, L, 0.78); B('psx_table_large_3', 6, 4, 0, L); ontop('laminator', 6.35, 4.5, 0, L, 0.78); ontop('papers_a', 6.65, 4.5, 30, L, 0.78); dec('office_chair', 6.5, 4.14, 180, L);
  fill(7, 4, L, 'parcels'); dec('cardboard_boxes', 7.35, 4.4, 0, L); dec('cardboard_boxes', 7.7, 4.55, 30, L); dec('psx_cardboard_box_1', 7.4, 4.75, 60, L); B('luggage_cart', 7, 1, 270, L); ontop('meshy_burlap_sack', 7.5, 1.5, 90, L, 0.3);
  B('metal_shelving', 4, 2, 90, L); dec('jsch_cubby', 4.12, 3.5, 90, L); dec('jsch_cubby', 4.12, 3.5, 90, L, { y: 0.95 }); dec('photocopier', 7.8, 3.4, 270, L); dec('hand_truck', 4.3, 1.4, 60, L); dec('home_pin_board_01', 4.09, 1.6, 90, L, { y: 1.6 }); dec('meshy_burlap_sack', 5.1, 1.4, 20, L); dec('meshy_burlap_sack', 6.4, 1.5, 200, L); who('delivery boy', 6.3, 1.6, 270, L);
  sign('FAN MAIL', 5.5, 0.32, L + 2.75, 3.4, 0.55, 0, '#ffffff', '#a8443f', 'sans');
  /* the hall: the press desks and their telephones, the coffee, a sofa */
  desk(0, 6, L, 1); desk(1, 6, L, 1); dec('gate_cupboard', 0.4, 7.88, 0, L); ontop('coffee_maker', 0.3, 7.88, 0, L, 0.95); ontop('solo_cup', 0.55, 7.88, 0, L, 0.95); B('chesterfield_sofa', 6, 6, 180, L); fill(7, 6, L, 'press telephones'); for (const v of [6.25, 6.6]) dec('public_phone', 7.85, v, 270, L); dec('newspaper_rack', 7.2, 5.15, 180, L); dec('potted_plant', 7.6, 7.6, 0, L); dec('water_cooler', 6.5, 7.75, 0, L); dec('home_pin_board_02', 0.8, 5.09, 180, L, { y: 1.5 });
  stop(4, 6, L); stop(3.5, 4.6, L); stop(6.5, 3.5, L); stop(3.5, 1.4, L); stop(6.3, 1.5, L); stop(1, 5.5, L);
}
/* ── FLOOR 3 (10.5 m): THE COSTUME DEPARTMENT + THE LOCKERS ── */
{ const L = LEVELS[2]; R.lvl = L;
  wall('v', 5, 0, 5, PW(L, 0xe8cfe0, 0x8a5a7c, { doors: [[4.5, 'leaf_shabby_wood']] })); wall('u', 5, 0, 8, PW(L, 0xe8cfe0, 0x8a5a7c, { doors: [[2.5, 'leaf_shabby_wood'], [6.5, 'leaf_shabby_wood']] }));
  mat(5, 0, 8, 5, L, U('TileGeneric1a'), 0xc8dce8, 1.5, 1.75); mat(0.6, 1, 5, 2, L, U('CarpetPattern1a'), 0xb06aa0, 1.5, 1.75);
  /* THE COSTUMES: three aisles of racks */
  for (const [u, v, f] of [[0, 0, 180], [3, 0, 180], [0, 2, 0]]) { fill(u, v, L, 'racks'); fill(u + 1, v, L, 'racks'); for (const d of [0.28, 0.83, 1.4]) dec(d === 0.83 && v === 0 ? 'scarf_rack' : 'costume_rack', u + d + 0.05, v + (v ? 0.5 : 0.3), f, L); ghost(u + 0.05, v + (v ? 0.25 : 0.1), u + 1.9, v + (v ? 0.75 : 0.55), L, 1.7); }
  /* the fitting stage before three mirrors */
  fill(3, 2, L, 'the fitting stage'); cyl(3.5, L, 2.55, 1.35, 0.25, MARBLE, 0xe8dcc8); cyl(3.5, L + 0.25, 2.55, 1.15, 0.03, U('CarpetPlain1a'), 0xb83a48, { gain: 1.5 }); ghost(3.12, 2.2, 3.88, 2.9, L, 0.28); ontop('clothes_dummy', 3.5, 2.55, 160, L, 0.28); for (const q of [[3.12, 2.1, 160], [3.5, 2.04, 180], [3.88, 2.1, 200]]) dec('cheval_mirror', q[0], q[1], q[2], L);
  /* the sewing tables, the cloth, the hats and masks */
  B('psx_table_large_3', 0, 4, 0, L); ontop('home_blue_iron', 0.35, 4.5, 0, L, 0.78); ontop('home_yarn_needle', 0.6, 4.45, 0, L, 0.78); ontop('con_scissors_01', 0.5, 4.55, 40, L, 0.79); B('psx_table_large_3', 1, 4, 0, L); [['home_wool_ball_01', 1.3], ['home_wool_ball_02', 1.38], ['home_wool_ball_03', 1.46], ['item_hand_mirror', 1.7]].forEach(q => ontop(q[0], q[1], 4.5, 20, L, 0.78)); for (const u of [0.5, 1.5]) dec('office_chair', u, 4.12, 180, L); dec('home_iron_board', 2.1, 4.85, 0, L);
  fill(3, 4, L, 'cloth'); for (const u of [3.22, 3.6]) dec('psx_shelf_mp_5_2', u, 4.88, 0, L); for (let j = 0; j < 8; j++) ontop('home_wool_ball_0' + (1 + j % 4), 3.12 + (j % 4) * 0.17, 4.88, 0, L, j < 4 ? 0.78 : 1.2); dec('clothes_dummy', 3.35, 4.5, 20, L); dec('clothes_dummy', 0.25, 3.35, 60, L); dec('clothes_dummy', 2.2, 3.2, 200, L);
  B('makeup_vanity', 4, 3, 270, L); for (let j = 0; j < 4; j++) dec('home_mask_0' + (j + 1), 4.93, 1.25 + j * 0.2, 270, L, { y: 1.7 }); for (const v of [2.2, 2.45, 2.7]) dec('home_wall_mirror_0' + (v < 2.3 ? 2 : v < 2.6 ? 4 : 6), 4.93, v, 270, L, { y: 1.6 }); dec('home_wooden_coat_rack', 4.8, 2.3, 0, L); dec('cheval_mirror', 0.12, 1.5, 90, L); dec('west_dresser', 0.16, 3.6, 90, L);
  who('sidekick', 3.0, 3.5, 90, L);
  /* THE LOCKER ROOM: a wall of lockers, the benches, the sinks and the showers */
  for (const u of [5, 6, 7]) fill(u, 0, L, 'lockers'); for (let k = 0; k < 10; k++) dec('office_locker', 5.2 + k * 0.29, 0.16, 180, L); for (const v of [1.2, 1.5]) dec('office_locker', 7.86, v, 270, L); B('locker_bench', 5, 2, 90, L); B('locker_bench', 6, 2, 90, L); ontop('boxing_gloves', 5.5, 2.5, 30, L, 0.42); ontop('home_shoulder_bag', 6.5, 2.7, 0, L, 0.42); dec('home_rucksack', 6.2, 1.2, 40, L);
  fill(7, 2, L, 'sinks'); for (const v of [2.3, 2.7]) { dec('sink', 7.84, v, 270, L); dec('home_wall_mirror_05', 7.94, v, 270, L, { y: 1.5 }); } B('shower_stall', 7, 3, 270, L); dec('shower_stall', 7.6, 4.4, 270, L); dec('hazmat_suit', 5.14, 1.5, 90, L); dec('laundry_cart', 5.3, 3.4, 0, L); dec('hand_dryer', 5.09, 2.7, 90, L, { y: 1.2 });
  /* the hall: the old costumes in glass, the press rail */
  glassCase(0, 6, L, [['clothes_dummy', -0.15, 180], ['item_jetpack', 0.18, 180, 0.6]]); box(0.68, L + 0.35, 6.5, 0.6, 0.6, 0.6, MARBLE, 0xd8c8b0); glassCase(7, 6, L, [['hazmat_suit', -0.17, 180], ['clothes_dummy', 0.15, 180]]); fill(1, 6, L, 'press rail'); dec('costume_rack', 1.5, 6.5, 0, L); B('chesterfield_sofa', 6, 6, 180, L); dec('potted_plant', 7.5, 7.7, 0, L); dec('potted_plant', 0.5, 7.7, 0, L); dec('metro_poster_7', 4.4, 5.09, 180, L, { y: 1.6 }); dec('metro_poster_3', 5.4, 5.09, 180, L, { y: 1.6 });
  stop(4, 6, L); stop(1.5, 1.5, L); stop(6.5, 3.5, L); stop(1.5, 3.5, L); stop(4.5, 4.5, L);
}
/* ── FLOOR 4 (15.75 m): THE TRAINING FLOOR ── */
{ const L = LEVELS[3]; R.lvl = L;
  mat(0, 0, 3, 6, L, U('RubberNonSlip3a'), 0x5a6a7c, 1.7, 1.75); mat(3, 0, 6, 4, L, U('WoodFlooring1b'), 0xd8a868, 1.5); mat(6, 0, 8, 6, L, U('RubberNonSlip3a'), 0xa84a3a, 1.8, 1.75);
  /* THE RING, and the seats round it */
  B('boxing_ring', 3, 1, 0, L, { nu: 2, nv: 2 }); for (const u of [3.15, 3.4, 3.65, 3.9]) dec('folding_chair', u, 0.55, 180, L); B('locker_bench', 5, 0, 90, L); ontop('boxing_gloves', 5.5, 0.6, 20, L, 0.42); dec('ships_bell', 5.25, 0.2, 180, L); dec('home_wooden_bucket_guts', 5.3, 0.9, 0, L);
  /* the weights, west, before the mirrors */
  B('squat_rack', 0, 0, 90, L); B('squat_rack', 1, 0, 180, L); B('weight_bench', 0, 2, 90, L); B('dumbbell_rack', 0, 3, 90, L); B('medicine_ball_rack', 1, 4, 0, L); B('weight_bench', 2, 3, 0, L); for (const v of [1.15, 1.4, 1.65, 1.9]) dec('cheval_mirror', 0.1, v, 90, L); B('dojo_weapon_rack', 0, 5, 90, L); dec('dumbbell_rack', 0.25, 4.5, 90, L);
  /* the machines */
  B('exercise_bike', 3, 4, 0, L); dec('exercise_bike', 3.2, 4.5, 0, L); dec('exercise_bike', 3.8, 4.5, 0, L); B('rowing_machine', 4, 4, 0, L); dec('rowing_machine', 4.25, 4.5, 0, L); dec('rowing_machine', 4.75, 4.5, 0, L); B('treadmill', 5, 4, 0, L);
  /* the bags, east */
  B('punching_bag', 6, 0, 0, L); B('punching_bag', 7, 1, 0, L); B('wing_chun_dummy', 6, 2, 0, L); B('speed_bag', 7, 3, 270, L, { y: 1.4 }); B('treadmill', 7, 4, 0, L); dec('punching_bag', 7.5, 0.4, 0, L); dec('boxing_gloves', 6.3, 1.4, 0, L); dec('taiko_drum', 7.7, 2.5, 270, L);
  box(6.95, L, 3.5, 0.2, 2.3, 1.2, WOOD, 0x8a6240, { gain: 1.4 });
  sign('TRAIN HARD · SAVE EVERYONE', 4, 0.18, L + 3.5, 7, 0.7, 0, '#ffffff', '#c8303a');
  /* the hall: lockers, water and towels, first aid, the fight posters on the lift's casing */
  fill(0, 6, L, 'lockers'); for (const v of [6.2, 6.5, 6.8]) dec('office_locker', 0.2, v, 90, L); fill(1, 6, L, 'water and towels'); dec('water_cooler', 1.3, 6.6, 0, L); dec('laundry_cart', 1.7, 6.5, 0, L); fill(7, 6, L, 'first aid'); dec('stretcher', 7.5, 6.6, 90, L, { y: 0.75 }); dec('psx_table_large_3', 7.5, 6.6, 0, L); dec('med_cross', 7.93, 6.6, 270, L, { y: 1.8 }); for (const [k, u] of [['metro_poster_1', 2.35], ['metro_poster_6', 5.75]]) dec(k, u, 6.97, 0, L, { y: u < 3 ? 3.0 : 1.5 }); dec('footlocker', 6.5, 7.8, 0, L); dec('potted_plant', 0.4, 7.7, 0, L);
  who('antihero', 3.6, 2.2, 90, L); who('superhero', 1.6, 2.4, 270, L, 'female');
  stop(4, 6, L); stop(5.5, 3.5, L); stop(1.5, 1.6, L); stop(6.5, 5.5, L); stop(6.5, 1.5, L); stop(2.5, 5.4, L);
}
/* ── FLOOR 5 (21 m): THE LAB ── */
{ const L = LEVELS[4]; R.lvl = L;
  wall('v', 4, 0, 4, GW(L, { doors: [[3.5, 'leaf_glass']] })); wall('u', 4, 4, 8, GW(L)); mat(0, 0, 4, 6, L, U('TileLinoleum1a'), 0xa8d0b8, 1.5); mat(4, 0, 8, 4, L, U('TileGeneric1a'), 0xe8f4ff, 1.8, 1.75);
  /* the benches: hoods along the glass, two long islands with their glassware, the samples */
  for (const u of [0, 1]) { fill(u, 0, L, 'fume hoods'); for (const d of [0.2, 0.52, 0.84]) dec('fume_hood', u + d, 0.2, 180, L); } ghost(0, 0, 2, 0.4, L, 2.3); fill(2, 0, L, 'specimens'); for (const u of [2.25, 2.75]) dec('specimen_shelf', u, 0.2, 180, L);
  for (const v of [2, 4]) { fill(1, v, L, 'bench'); fill(2, v, L, 'bench'); for (const u of [1.25, 1.75, 2.25, 2.75]) dec('steel_table', u, v + 0.5, 0, L); [['lab_glassware', 1.2], ['microscope', 1.45], ['lab_glassware', 1.75], ['item_potion_flask', 2.0], ['microscope', 2.3], ['lab_glassware', 2.6], ['manila_folders', 2.85]].forEach((q, i) => ontop(q[0], q[1], v + 0.47 + (i % 2) * 0.05, i * 61 % 360, L, 0.76)); ghost(1.02, v + 0.3, 2.98, v + 0.7, L, 0.78); for (const u of [1.4, 2.4]) dec('bar_stool', u, v + 0.86, 0, L); }
  fill(0, 2, L, 'samples'); fill(0, 3, L, 'samples'); for (const v of [2.25, 2.75, 3.25, 3.75]) dec('specimen_shelf', 0.13, v, 90, L); dec('radiation_sign', 0.08, 1.5, 90, L, { y: 1.7 }); B('school_pc_table', 3, 1, 270, L); ontop('microscope', 3.5, 1.4, 270, L, 0.76); ontop('home_pc_monitor_02', 3.5, 1.65, 270, L, 0.76); dec('office_chair', 3.2, 1.5, 90, L); B('autopsy_table', 3, 5, 0, L); dec('surgical_lamp', 3.5, 5.5, 0, L, { y: 2.3 }); dec('gas_cylinder_rack', 0.15, 4.6, 90, L); dec('chalkboard', 0.09, 5.5, 90, L, { y: 1.1 });
  /* THE CLEAN ROOM: three cold tubes lit from inside, the suit, the arm; a shower by the door */
  for (const u of [5, 6, 7]) B('mlt_cryo_tube_on', u, 0, 180, L); fill(4, 1, L, 'decon shower'); B('shower_stall', 4, 1, 90, L); B('hazmat_suit', 5, 2, 180, L); B('decor_tripod_machine', 7, 2, 270, L); dec('steel_table', 6.4, 2.1, 0, L); ontop('microscope', 6.3, 2.1, 30, L, 0.76); ontop('item_potion_flask', 6.5, 2.1, 30, L, 0.76); dec('meshy_molten_cryo_tube', 4.5, 0.4, 135, L); box(5.5, L + 0.03, 3.5, 9.6, 0.012, 0.5, HAZ, 0xffffff, { glow: 0.1 });
  /* the south side: the machines, the tank, the bones */
  B('server_rack', 5, 5, 0, L); dec('server_rack', 5.22, 4.2, 180, L); B('iso_tank', 6, 5, 90, L); fill(7, 5, L, 'gas'); for (const v of [5.25, 5.7]) dec('gas_cylinder_rack', 7.82, v, 270, L); dec('eeg_rack', 7.75, 4.4, 270, L); dec('anatomy_skeleton', 6.9, 4.4, 200, L);
  fill(0, 6, L, 'lab coats'); dec('home_wooden_coat_rack', 0.3, 6.4, 0, L); dec('home_wooden_coat_rack', 0.65, 6.5, 40, L); fill(7, 6, L, 'lockers'); for (const v of [6.2, 6.5, 6.8]) dec('office_locker', 7.8, v, 270, L); dec('meshy_fire_extinguisher', 5.8, 6.95, 0, L); dec('potted_plant', 7.5, 7.7, 0, L); dec('home_pin_board_01', 2.4, 6.97, 0, L, { y: 2.9 });
  stop(4, 6, L); stop(1.5, 1.5, L); stop(5.5, 3.5, L); stop(6.5, 6.5, L); stop(6.5, 1.6, L); stop(0.5, 5.4, L);
}
/* ── FLOOR 6 (26.25 m): THE MONITOR ROOM ── */
{ const L = LEVELS[5], CH = 3.7, DK = { y0: L, h: CH, key: U('MetalPanelPainted1a'), tint: 0x6a7688, gain: 1.5, walk: false };
  /* a dark room: a low black ceiling, solid walls on the north half, the glass left on the south half */
  R.P.push({ s: 'box', p: [X(4), r2(L + CH), Z(3.45)], size: [27.6, 0.14, 24], under: true, uv: 1.75, key: U('FibreCeilingTile1a'), tint: 0x59606e, gain: 1.2 });
  wall('u', 0.12, 0, 8, DK); wall('v', 0.1, 0, 4, DK); wall('v', 7.9, 0, 4, DK);
  /* THE WALL OF SCREENS: three rows of sets from the home pack, wall to wall, each on its own part of the city */
  const CAMS = [['HERO PLAZA', '#0c3a5c'], ['THE SHORE', '#0f4f5a'], ['BANK', '#3a2a14'], ['CITY HALL', '#1a3060'], ['THE MALL', '#143c50'], ['HIGHWAY', '#40301a'], ['LONG PIER', '#0c4a60'], ['NEW HAVEN', '#1c4030'], ['CHINATOWN', '#5a1c1c'], ['MIDTOWN', '#152c58'], ['NO SIGNAL', '#30343c'], ['INDUSTRIAL', '#4a3418'], ['THE HILLS', '#20483a']];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 19; k++) { const u = 4 + (k - 9) * 1.27 / C, c = CAMS[(k * 5 + r * 4) % 13]; dec('home_tv_08', u, 0.2, 180, L, { y: r2(0.62 + r * 0.94) });
      sign(c[0], u - 0.02, 0.262, L + 0.62 + r * 0.94 + 0.2, 0.86, 0.62, 0, '#c8f4ff', c[1], 'sans'); R.P[R.P.length - 1].glow = 0.8; }
  box(4, L, 0.22, 24.6, 0.6, 0.6, U('MetalPanel1a'), 0x8a94a4);
  sign('CITY WATCH', 4, 0.32, L + 0.14, 3.2, 0.34, 0, '#7fe0ff', '', 'sans');
  /* the front row: four consoles; the city's model on its table between them */
  for (const u of [1, 6]) B('dumb_console', u, 2, 0, L);
  B('dumb_console', 0, 2, 0, L); B('dumb_console', 7, 2, 0, L);
  B('city_scale_model', 3, 2, 0, L, { nu: 2, nv: 1 });
  for (const u of [0.5, 1.5, 6.5, 7.5]) dec('computer_chair_grey', u, 3.12, 0, L);
  /* the back row: desks with three sets each */
  for (const u of [0, 1, 2, 5, 6, 7]) { B('psx_table_large_3', u, 4, 0, L); [-0.24, 0, 0.24].forEach((d, i) => dec(i === 1 ? 'home_pc_monitor_02' : 'home_pc_monitor_01', u + 0.5 + d, 4.42, 0, L, { y: 0.78 }));
      dec('home_pc_keyboard_0' + (1 + u % 3), u + 0.5, 4.62, 0, L, { y: 0.78 }); dec(u % 2 ? 'coffee_mug' : 'home_phone_02', u + 0.8, 4.6, 20, L, { y: 0.78 }); dec('computer_chair_blue', u + 0.5, 5.05, 0, L); }
  B('map_table', 3, 4, 0, L, { nu: 2, nv: 1 });
  /* the middle: the briefing pit, armchairs round the map table, on a rug */
  dec('rug_round', 4, 3.55, 0, L); for (const q of [[3.3, 3.5, 90], [4.7, 3.5, 270]]) dec('psx_armchair_1', q[0], q[1], q[2], L); for (const u of [0.5, 7.5]) dec('home_metal_gray_office_file_cabinet', u, 4.02, 180, L); for (const u of [2.95, 5.05]) { dec('home_metal_gray_office_file_cabinet', u, 4.5, u < 4 ? 90 : 270, L); dec('radio_console', u, 1.0, 180, L); }
  /* the racks and the tea corner by the lift */
  for (const v of [5, 6]) B('server_rack', 7, v, 270, L); B('server_rack', 6, 7, 0, L); B('server_rack', 7, 7, 0, L);
  dec('evidence_board', 0.14, 5.2, 90, L, { y: 1.1 }); dec('water_cooler', 0.35, 7.5, 90, L); dec('coffee_maker', 1.2, 7.7, 0, L, { y: 0.9 }); dec('round_cabinet', 1.2, 7.7, 0, L); dec('trash_bin', 0.8, 7.7, 0, L);
  for (const v of [1.2, 3.4, 5.4]) R.P.push({ s: 'box', p: [X(4), r2(L + CH - 0.03), Z(v)], size: [22, 0.04, 0.12], tint: 0x9fd8ff, glow: 1, under: true });   // the blue strips
  who('eagleman', 3.9, 3.4, 0, L);
  stop(4, 6, L); stop(1, 5.5, L); stop(6.5, 1.5, L); stop(3, 3.5, L);
}
/* ── FLOOR 7 (31.5 m): THE PENTHOUSE BOARDROOM ── */
{ const L = LEVELS[6]; R.lvl = L; const wood = (u0, u1, y, h, t) => box((u0 + u1) / 2, L + y, 0.13, r2((u1 - u0) * C), h, t || 0.14, U('WoodCladding2a'), 0x9a6a44, { gain: 1.6, uv: 1.75 });
  wall('v', 5, 0, 4, GW(L, { doors: [[3.5, 'leaf_glass_exec']] })); wall('u', 4, 0, 5, GW(L, { doors: [[1.5, 'leaf_glass_exec']] }));
  mat(0, 0, 5, 4, L, U('CarpetPlain1a'), 0x2f5a6a, 1.6, 1.75); mat(5, 1.4, 7, 5, L, U('CarpetPattern1a'), 0xb84a3a, 1.6, 1.75);
  /* THE BOARDROOM: the long table, ten chairs, the founders on the wall, the city in small */
  for (const u of [1, 2, 3]) fill(u, 1, L, 'the long table'); for (const u of [1.55, 2.5, 3.45]) dec('conference_table', u, 1.5, 0, L); ghost(1.05, 1.3, 3.95, 1.7, L, 0.75); for (const u of [1.35, 1.95, 2.5, 3.05, 3.65]) { dec('exec_chair', u, 1.08, 180, L); dec('exec_chair', u, 1.92, 0, L); } dec('exec_chair', 0.8, 1.5, 90, L); dec('exec_chair', 4.2, 1.5, 270, L);
  [['banker_lamp', 1.6], ['papers_a', 2.0], ['manila_folders', 2.5], ['banker_lamp', 3.3], ['coffee_mug', 2.85]].forEach((q, i) => ontop(q[0], q[1], 1.5, i * 50, L, 0.73));
  B('exec_desk', 0, 2, 90, L); ontop('home_map_globe_base', 0.5, 2.25, 0, L, 0.8); ontop('papers_b', 0.5, 2.55, 40, L, 0.8);
  wood(0.2, 2.2, 0, 3.4); for (const [k, u] of [['painting_portrait', 0.6], ['painting_portrait', 1.2], ['painting_portrait', 1.8]]) dec(k, u, 0.2, 180, L, { y: 1.8 }); wood(2.8, 4.8, 0, 3.4); dec('city_scale_model', 3.8, 0.42, 180, L); dec('city_seal', 3.8, 0.2, 180, L, { y: 2.1 }); dec('arms_trophy', 0.1, 1.2, 90, L, { y: 2.2 }); dec('wingback_chair', 3.4, 3.4, 330, L); dec('wingback_chair', 3.9, 3.4, 30, L); dec('mushroom_lamp', 3.65, 3.65, 0, L); dec('potted_plant', 0.3, 3.7, 0, L); dec('potted_plant', 4.75, 0.3, 0, L); dec('globe_lamp', 0.3, 0.3, 0, L);
  /* THE TROPHIES + THE LIBRARY */
  fill(5, 0, L, 'trophies'); fill(6, 0, L, 'trophies'); for (const u of [5.3, 5.75, 6.2, 6.65]) dec('museum_vitrine', u, 0.35, 180, L); [['decor_trophy_cup', 5.2], ['decor_trophy_cup', 5.4], ['item_jetpack', 5.75], ['home_mask_03', 6.2], ['decor_trophy_cup', 6.65]].forEach((q, i) => ontop(q[0], q[1], 0.35, 180, L, i === 3 ? 0.95 : 0.85)); ghost(5.1, 0.15, 6.9, 0.55, L, 1.25); B('marble_bust', 7, 0, 225, L);
  for (const v of [2, 3, 4]) { fill(7, v, L, 'books'); for (const d of [0.22, 0.6]) dec('west_bookcase', 7.84, v + d + 0.08, 270, L); } ghost(7.7, 2, 8, 5, L, 2.1); dec('library_ladder', 7.55, 3.5, 270, L); B('chesterfield_sofa', 5, 2, 90, L); dec('wingback_chair', 6.5, 2.4, 270, L); dec('coffee_table', 6.05, 2.5, 0, L); dec('home_floor_lamp_03', 5.2, 1.9, 0, L); B('decor_piano', 7, 5, 270, L); dec('bar_stool', 7.05, 5.5, 90, L); 
  /* THE BAR by the west glass */
  fill(0, 4, L, 'the bar'); fill(0, 5, L, 'the bar'); for (const v of [4.45, 4.93, 5.41]) dec('gate_cupboard', 0.62, v, 90, L); ghost(0.5, 4.2, 0.74, 5.65, L, 0.95); ontop('beer_taps', 0.62, 4.75, 90, L, 0.95); [['west_glass', 4.4], ['west_beer_bottle', 4.5], ['west_tonic_green', 5.2], ['west_tonic_purple', 5.3], ['west_glass', 5.45]].forEach(q => ontop(q[0], 0.62, q[1], 0, L, 0.95)); dec('west_hutch', 0.14, 4.9, 90, L); for (const v of [4.4, 4.8, 5.2, 5.55]) dec('bar_stool', 0.95, v, 270, L); fill(1, 5, L, 'stools'); dec('round_fridge', 0.3, 4.15, 90, L); dec('arms_trophy', 0.1, 4.2, 90, L, { y: 2.4 });
  /* the hall: the pool table, the telescope at the glass, plants */
  B('pool_table', 0, 6, 0, L); dec('saucer_pendant', 0.5, 6.5, 0, L, { y: 2.6 }); dec('coin_telescope', 6.5, 5.5, 90, L); fill(6, 5, L, 'telescope'); fill(7, 6, L, 'plants'); dec('palm_tree', 7.5, 6.5, 0, L); dec('potted_plant', 7.7, 6.9, 0, L); dec('dartboard', 2.4, 6.97, 0, L, { y: 3.1 }); dec('potted_plant', 1.6, 7.7, 0, L);
  mat(2.6, 4.2, 5.4, 5.7, L, U('CarpetPattern1a'), 0x3a7a72, 1.6, 1.75); for (const [u, f] of [[2.95, 90], [5.05, 270]]) { dec('wingback_chair', u, 4.7, f, L); dec('wingback_chair', u, 5.25, f, L); } dec('coffee_table', 3.3, 5.0, 0, L); dec('home_floor_lamp_02', 2.85, 4.25, 0, L); dec('home_floor_lamp_02', 5.15, 4.25, 0, L); dec('telescope', 7.6, 6.0, 90, L);
  who('superhero', 6.5, 1.5, 180, L, 'male');
  stop(4, 6, L); stop(2.5, 2.5, L); stop(6, 1.4, L); stop(1.5, 4.5, L); stop(6.5, 6.5, L); stop(1.6, 6.6, L);
}
/* ── THE ROOF (36.75 m): THE HELIPAD, THE MASTS, THE VIEW ── */
{ const L = ROOF; R.lvl = L;
  /* the parapet all round (a low wall under a coping) */
  for (const q of [['u', 0, 0, 8], ['u', 8, 0, 2], ['u', 8, 6, 8], ['v', 0, 0, 8], ['v', 8, 0, 8]]) { const ax = q[0], at = q[1], a = q[2], b = q[3], m = (a + b) / 2, Ln = (b - a) * C;
      box(ax === 'u' ? m : at, L, ax === 'u' ? at : m, ax === 'u' ? Ln : 0.45, 1.0, ax === 'u' ? 0.45 : Ln, CONC, 0xb8b4ac); box(ax === 'u' ? m : at, L + 1.0, ax === 'u' ? at : m, ax === 'u' ? Ln + 0.1 : 0.6, 0.12, ax === 'u' ? 0.6 : Ln + 0.1, ALU, 0x9aa0a6);
      R.F.push(Object.assign({ k: 'wall' }, ax === 'u' ? { x0: r2(X(a) + 0.15), z0: Z(at), x1: r2(X(b) - 0.15), z1: Z(at) } : { x0: X(at), z0: r2(Z(a) + 0.15), x1: X(at), z1: r2(Z(b) - 0.15) }, { t: T, ghost: true, rail: false, y: r2(L + 1.15), y0: L })); }
  /* the lift's machine room over the core (the door to the lift on its north face), a beacon mast on it */
  box(4, L, 7.46, 13.8, 3.6, 3.1, MARBLE, CREAM); box(4, L + 3.6, 7.5, 14.2, 0.25, 3.3, ALU, 0x9aa0a6); ghost(2, 7, 6, 8, L, 3.6);
  cyl(5.6, L + 3.85, 7.6, 0.1, 6, METAL, 0x3a3d42, { seg: 6 }); box(5.6, L + 9.85, 7.6, 0.4, 0.4, 0.4, null, 0xff2a20, { glow: 1 });
  /* THE HELIPAD: a dark disc, the yellow ring, the white H, the helicopter on it */
  cyl(4, L + 0.01, 3.5, 5.6, 0.05, CONC, 0x3a3d42, { seg: 32 }); cyl(4, L + 0.06, 3.5, 5.3, 0.02, null, 0xf2c200, { seg: 32, ri: 4.9 });
  box(3.55, L + 0.06, 3.5, 0.45, 0.02, 4.2, null, 0xffffff); box(4.45, L + 0.06, 3.5, 0.45, 0.02, 4.2, null, 0xffffff); box(4, L + 0.06, 3.5, 3.6, 0.02, 0.45, null, 0xffffff);
  B('helicopter', 3, 3, 90, L, { nu: 2, nv: 1 });
  for (const a of [0, 45, 90, 135, 180, 225, 270, 315]) { const rr = 5.45 / C; box(4 + Math.sin(a * Math.PI / 180) * rr, L + 0.06, 3.5 - Math.cos(a * Math.PI / 180) * rr, 0.25, 0.12, 0.25, null, 0x8fff9a, { glow: 1 }); }   // the pad's lights
  /* the masts, the dishes, the plant */
  B('radar_antenna', 0, 0, 135, L); B('antenna_dish', 7, 0, 225, L); B('antenna_dish', 7, 2, 270, L); B('flag_pole', 0, 6, 0, L);
  B('con_water_tank', 0, 5, 0, L); fill(0, 3, L, 'vents'); for (const v of [3.2, 3.5, 3.8]) dec('ind_vent', 0.35, v, 90, L); dec('ind_vent', 0.7, 3.5, 90, L); fill(7, 4, L, 'air plant'); fill(7, 5, L, 'air plant'); for (const v of [4.25, 4.6, 4.95, 5.3, 5.65]) { dec('generator', 7.65, v, 90, L); dec('utility_box', 7.25, v, 270, L); }
  for (const v of [4.45, 5.45]) box(7.65, L + 1.0, v, 0.4, 0.4, 3.2, ALU, 0x9aa0a6); B('con_metal_horizontal_fuel_tank', 6, 5, 90, L); fill(1, 5, L, 'tool chest'); dec('tool_chest', 1.4, 5.4, 90, L); dec('con_wrench_01', 1.6, 5.6, 30, L); dec('hand_truck', 1.7, 5.3, 0, L); B('park_bench', 7, 6, 270, L); for (const q of [[0.7, 1.9], [6.4, 0.4]]) dec('con_everoil_can', q[0], q[1], 0, L); for (const q of [[2.2, 5.9], [5.8, 0.8], [2.2, 0.8]]) dec('traffic_cone', q[0], q[1], 0, L);
  who('superhero', 1.4, 6.2, 315, L, 'female');
  stop(4, 6, L); stop(4, 3.5, L); stop(0.5, 2.5, L); stop(6.5, 6.6, L);
}

/* ── THE VIEW OUT: the city round the tower, as the city's own drawn rows (never an inside), set down 22.75 m, and the streets ── */
const VIEW = { rows: [], parts: 0 };
{ const city = JSON.parse(vm.runInContext('JSON.stringify(DOOR_HQ.rooms.' + CITY + '.terrain)', D)), RAD = +(process.env.TOWER_VIEW || 72);
  /* THE SPREAD (2026-11-27, docs/disaster-city/spread.js): the city room's districts stand apart now; SP = how far the tower's band was moved.
     A city row is read SP back, into the frame this file is written in (the compact city's metres). */
  const SPR = JSON.parse(vm.runInContext('JSON.stringify((DOOR_HQ.rooms.' + CITY + '.dc144 || {}).spread || null)', D)), sband = (v, c) => (v > c[1] ? 2 : v > c[0] ? 1 : 0), SP = SPR ? [SPR.dx[sband(CX, SPR.cutX)], SPR.dz[sband(CZ, SPR.cutZ)]] : [0, 0];
  const pt = f => typeof f.x === 'number' ? [f.x - SP[0], f.z - SP[1]] : typeof f.x0 === 'number' ? [(f.x0 + f.x1) / 2 - SP[0], (f.z0 + f.z1) / 2 - SP[1]] : null;
  const want = city.features.filter(f => { const q = pt(f); if (!q || !(f.k === 'arch' || (f.k === 'texbuilding' && f.skin !== false))) return false;
      if (/P06-04-B1/.test(f.id || '') || /:in(:|$)/.test(f.id || '') || /^arch:H:beds/.test(f.id || '')) return false;
      const dd = Math.max(Math.abs(q[0] - CX), Math.abs(q[1] - CZ)); if (dd < RAD) return true; if (dd > 330) return false;
      let top = (f.storeys || 0) * 3.5; (f.parts || []).forEach(p => { const t = ((p.p || [])[1] || 0) + (p.size ? p.size[1] : p.h || 0); if (t > top) top = t; }); return top > 45; });
  /* a row with no height of its own stands on the city's ground there: read it off the city's compiled field (a minute) */
  /* a city row with no height of its own: its ground is read once off the city's compiled field (minutes: TOWER_FULL=1) and kept in tower-view-heights.json; a row
     that moved since, or a new one, is left out with a line here until the next TOWER_FULL run */
  const HF = path.join(REPO, 'docs/disaster-city/tower-view-heights.json'), HT = JSON.parse(fs.readFileSync(HF, 'utf8')), raw = f => [typeof f.x === 'number' ? f.x : f.x0, typeof f.z === 'number' ? f.z : f.z0]; let hAt = null;
  if (!process.env.TOWER_FULL) { let out = 0; for (let i = want.length - 1; i >= 0; i--) { const f = want[i]; if (typeof f.y === 'number') continue; const h = HT[f.id], q = raw(f); if (h && Math.abs(h[0] - q[0]) < 1 && Math.abs(h[1] - q[1]) < 1) want[i] = Object.assign({}, f, { y: h[2] }); else { want.splice(i, 1); out++; } } if (out) console.log('view rows with no known height left out (run TOWER_FULL=1):', out); }
  if (want.some(f => typeof f.y !== 'number')) { const info = vm.runInContext("hqTerrainInfo('" + CITY + "')", D); hAt = (x, z) => vm.runInContext('hqTerrainHeight', D)(info, x, z); }
  want.forEach(f => { const r = JSON.parse(JSON.stringify(f)); ['hollow', 'door', 'leaf', 'inner', 'keyIn', 'floorIn'].forEach(k => delete r[k]);
      let y = f.y; if (typeof y !== 'number') { y = hAt(pt(f)[0] + SP[0], pt(f)[1] + SP[1]); HT[f.id] = [...raw(f), r2(y)]; }
      if (typeof r.x === 'number') { r.x = r2(r.x - SP[0] - CX); r.z = r2(r.z - SP[1] - CZ); } else { r.x0 = r2(r.x0 - SP[0] - CX); r.x1 = r2(r.x1 - SP[0] - CX); r.z0 = r2(r.z0 - SP[1] - CZ); r.z1 = r2(r.z1 - SP[1] - CZ); }
      r.y = r2(y - DOWN); r.id = 'tower:view:' + (f.id || VIEW.rows.length); VIEW.parts += (r.parts || []).length; VIEW.rows.push(r); });
  /* the streets: one sheet of the city's road under it all, the plaza's stone round the tower's foot */
  if (process.env.TOWER_FULL) fs.writeFileSync(HF, '{\n' + Object.keys(HT).map(q => JSON.stringify(q) + ': ' + JSON.stringify(HT[q])).join(',\n') + '\n}\n');
  VIEW.rows.push({ k: 'arch', id: 'tower:view:ground', x: 0, z: 0, y: 0, parts: [
      { s: 'box', p: [0, r2(-DOWN - 0.6), 0], size: [600, 0.4, 600], key: U('AsphaltRoad1a'), tint: 0x8a8a88, uv: 7 },
      { s: 'box', p: [0, r2(GROUND - DOWN - 0.3), 0], size: [42, 0.3, 42], key: U('TileGeneric1a'), tint: 0xc8c4bc, uv: 3.5 },
      { s: 'box', p: [0, r2(-DOWN - 0.3), 0], size: [28.2, r2(DOWN - 0.4), 28.2], key: MARBLE, tint: 0xe0dace } ] });   // (the tower's own shaft under floor 1, seen from the roof's edge)
}

/* ── the room's text ── */
R.spawn = { x: X(LIFT_U), z: r2(Z(6.4)), face: 0 };
const check = () => { R.props.forEach(p => { if (!CAT[p.key]) throw new Error('not in the catalogue: ' + p.key); }); R.npc.forEach(n => { if (RACES.indexOf(n.race) < 0) throw new Error('not a unit: ' + n.race); });
    const bad = R.must.filter(k => R.block[k]).map(k => R.block[k] + ' @ ' + k); if (bad.length) throw new Error('a blocker stands in a doorway or the lift hall: ' + bad.join(' · ')); };
check();
const STOPS = [{ id: 'G', label: 'THE LOBBY', sub: 'HERO PLAZA · THE WAY OUT', room: CITY, at: 'hero_lift_a' }].concat(FLOORS.map(F => ({ id: F.n, label: F.name, sub: F.sub, room: ID, at: 'lift_' + F.n.toLowerCase() })));
{ const S = require('./docs/interiors/sign-looks.js'); S.dress(R.P, S.LOOKS.tower); }   // THE SIGN LOOKS (2026-12-25): each sign its own typeface, material and frame
const rows = R.F.concat([{ k: 'arch', id: 'tower:in', x: 0, z: 0, y: 0, parts: R.P }], VIEW.rows);
if (R.inner.length) rows.push({ k: 'texbuilding', id: 'tower:doors', x: 0, z: 0, w: 2, d: 2, rot: 0, storeys: 1, skin: false, doorsOnly: true, leaf: 'leaf_glass', inner: R.inner });
/* THE DOOR LANES are read in plan by the renderer (a door on Floor 1 emptied the same spot on every floor over it: the boxing ring was gone): this room's ways are walked below, floor by floor */
R.props.forEach(q => { const c = CAT[q.key]; if (c && c.foot > 0 && !c.wall && !q.ceil && !q.noBlock) q.lane = false; });
const SKY = vm.runInContext('JSON.stringify(DOOR_HQ.rooms.' + CITY + '.shell.sky)', D);
const M = [];
M.push("        /* HERO-TOWER-BEGIN — THE SUPERHERO TOWER, ITS FLOORS (2026-11-23): written by `node bake-hero-tower.js` (mondo's plan, picture 4). Never hand-edit between the markers; edit the tool and rerun. */");
M.push('        ' + ID + ': {');
["label: 'DISASTER CITY · THE SUPERHERO TOWER',", "sub: 'SECURITY · PRESS · COSTUMES · TRAINING · THE LAB · THE MONITOR ROOM · THE PENTHOUSE · THE ROOF',", "kind: 'box', site: 'prebuilt_downtown', part: 'hero_tower',",
 "shell: {", "    w: " + W + ", d: " + DD + ", h: 40, wallH: 40, dadoH: 1.2, open: true, edge: 'open',",
 "    floor: '" + CHECK + "', wall: '" + PLASTER + "', dado: 'urban:TileMarble2d', trim: 'metal', ceiling: 'ceiling', apron: 'urban_street', skirt: 'concrete',",
 "    apronColor: 0xc9c6bd, floorColor: 0xffffff, wallColor: 0xf4f2ec, dadoColor: 0xdcd8d0, ceilColor: 0xf6f4ee,",
 "    pipes: false, strips: false, lights: [], sunShadow: false,   // no sun shadow: the floors would stand in the slabs' shadow (three-renderer.js _hqShadowArm)",
 "    mood: { light: 0xfff4e0, ambient: 0.8 },", "    sky: " + J(JSON.parse(SKY)) + ",   // the city's own sky: it is the same afternoon outside the glass",
 "    plate: { x: " + R.spawn.x + ", z: 0, y: 3.4 },", "},",
 "parti: 'The tower over its lobby: seven floors and the roof stacked on the tower’s own 8 x 8 squares, glass all round, the lift core on the south side; the lift is the only way between floors.',",
 "liftStops: " + J(STOPS) + ",   // THE TOWER LIFT (map.js): the panel's buttons, G first; a stop in this room is a hop with no loading",
].forEach(l => M.push('            ' + l));
M.push('            floorsAt: ' + J({ y: LEVELS.concat(ROOF), x0: -14, z0: -14, x1: 14, z1: 14 }) + ',');   // THE FLOORS APART (three-renderer.js): only the walker's floor draws its furniture
M.push('            terrain: {'); M.push("                res: 0.4375, floor: '" + CHECK + "', cliff: '" + PLASTER + "', path: 'urban:TileMarble2d',"); M.push("                noise: { amp: 0, scale: 6 }, outer: false,   // no outer ground of the field's own: the room draws its own view (THE VIEW OUT)");
M.push('                features: ['); rows.forEach(f => M.push('                    ' + J(f) + ',')); M.push('                ],'); M.push('            },');
M.push('            doors: ['); R.doors.forEach(d => M.push('                ' + J(d) + ',')); M.push('            ],');
M.push('            counters: [],'); M.push('            props: ['); for (let i = 0; i < R.props.length; i += 4) M.push('                ' + R.props.slice(i, i + 4).map(J).join(', ') + ',');
M.push('            ],'); M.push('            agents: [],'); M.push('            npcSpots: ' + J(R.npc) + ','); M.push('            onlineSpots: [],');
M.push('            lines: [],'); M.push('            spawn: ' + J(R.spawn) + ','); M.push('        },'); M.push('        /* HERO-TOWER-END */');
const block = M.join('\n') + '\n';
console.log(JSON.stringify({ rows: R.F.length, parts: R.P.length, props: R.props.length, leaves: R.inner.length, natives: R.npc.length, doors: R.doors.length, view: VIEW.rows.length, viewParts: VIEW.parts, bytes: block.length }));

/* ── write, then walk it: compile the room from the written data.js; from each floor's lift door reach that floor's stops on the walker's own rule ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const END = '        /* HERO-TOWER-END */\n', b0 = src.indexOf('        /* HERO-TOWER-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const a = src.indexOf('        /* BAYSIDE-MALL-BEGIN'); if (a < 0) throw new Error('the mall block was not found in data.js'); src = src.slice(0, a) + block + src.slice(a); }
const tmp = path.join(require('os').tmpdir(), 'ew-tower-' + process.pid + '.js'); fs.writeFileSync(tmp, src);
let bad = 0;
try {
    const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp });
    const starts = R.doors.map(d => [d.x, r2(d.z - 1.4), d.y || 0]);
    const res = JSON.parse(vm.runInContext(`(function () { var info = hqTerrainInfo('${ID}'), R = info.rules, st = 0.4375, seen = {}, out = { floors: [], n: 0 };
        var key = function (x, z, y) { return Math.round(x / st) + ',' + Math.round(z / st) + ',' + Math.round(y / 1.75); };
        ${JSON.stringify(starts)}.forEach(function (S) { var y0 = hqTerrainFeet(info, S[0], S[1], S[2]); out.floors.push(y0); if (y0 == null || Math.abs(y0 - S[2]) > 0.3) return;
            var q = [[S[0], S[1], y0]]; seen[key(S[0], S[1], y0)] = 1;
            while (q.length) { var c = q.pop(); out.n++; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (d) { var x = c[0] + d[0], z = c[1] + d[1], y = hqTerrainFeet(info, x, z, c[2]);
                if (y == null || y - c[2] > R.climb + 0.01) return; var k = key(x, z, y); if (seen[k]) return; seen[k] = 1; q.push([x, z, y]); }); } });
        var near = function (p) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) if (seen[key(p[0] + i * st, p[1] + j * st, p[2])]) return true; return false; };
        out.stops = ${JSON.stringify(R.stops.map(s => [X(s[0]), Z(s[1]), s[2]]))}.map(near);
        var low = 0; for (var k in seen) { if (+k.split(',')[2] < 0) low++; } out.low = low;
        var nan = 0; (info.walls || []).concat(info.bridges || []).forEach(function (r) { for (var k in r) if (typeof r[k] === 'number' && !isFinite(r[k])) nan++; }); out.nan = nan;
        return JSON.stringify(out); })()`, D2));
    const miss = R.stops.filter((s, i) => !res.stops[i]), badFloors = res.floors.map((y, i) => [FLOORS[i].n, y]).filter((q, i) => q[1] == null || Math.abs(q[1] - (starts[i][2])) > 0.3);
    console.log(ID + ': floors at ' + JSON.stringify(res.floors) + ' · walked ' + res.n + ' spots, ' + (R.stops.length - miss.length) + '/' + R.stops.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + (badFloors.length ? ' · LIFT DOOR NOT ON ITS FLOOR ' + JSON.stringify(badFloors) : '') + ' · under floor 1 ' + res.low + ' · NaN ' + res.nan);
    bad += miss.length + badFloors.length + res.nan + res.low;
} finally { fs.unlinkSync(tmp); }
if (bad && !process.env.TOWER_FORCE) { console.error('the walk check failed (' + bad + ')'); process.exit(1); }
if (DRY) { fs.writeFileSync(path.join(require("os").tmpdir(), "ew-tower-dry.js"), src); process.exit(0); }
fs.writeFileSync(file, src);
console.log('data.js: ' + ID + ' written (' + block.length + ' bytes)');
