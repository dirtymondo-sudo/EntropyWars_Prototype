#!/usr/bin/env node
/* bake-hospital.js — NEW HAVEN HOSPITAL, ITS FLOORS (2026-12-01, mondo's OK on the plan /mnt/project-files/hospital-plan/: "grow up, same footprint").
   Writes ONE room, `site_prebuilt_newhaven_hospital` (site prebuilt_downtown, part `hospital`), into data.js between HOSPITAL-BEGIN / END.
   `--dry-run` prints the counts and the walk check. Never hand-edit between the markers; edit this tool and rerun.
   THE BUILDING: New Haven's clinic (Disaster City district U, `dc:P01-07-B1`, docs/disaster-city/districts/U.js `B.clinic`) is G, the front desk,
   walked in from the street; its outside grows four ward storeys on its own footprint (U.js). The lift door on its back wall (`hospital_lift`,
   added at load by data.js hospitalInstall from the clinic's own row, so it follows the building through a rebake) opens THE LIFT PANEL (map.js);
   a floor picked there loads this room once; in here a floor is a short fade with no loading (three-renderer.js `liftHop`). G goes back.
   THE ROOM: four floors of 8 x 8 squares of 3.5 m (bigger than the outside, as the Hotel's floors are); squares (u west to east, v north to
   south); 5.25 m apart. The lift core on every floor = squares u 0..2, v 3..5, its door on the east face; THE HALL = u 2..8, v 3..5; rooms north
   and south of it. 1 EMERGENCY · 2 SURGERY · 3 WARDS · 4 THE NIGHT WARD (the Story planner's quest q_c5_nightward, Ch 5: always 3 AM, half the
   lights dead, the empty beds, THE EMPTY ROOM with one visitor chair and a window, the supply cupboard's permanent door with warm daylight
   round it; this tool draws the place only, the quest's choice is the quest system's). The kit (walls on square lines, decks, ghosts) is
   bake-hero-tower.js's. Notes: docs/notes/areas-complexes.md "NEW HAVEN HOSPITAL". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), C = 3.5, T = 0.3, DW = 1.75, DH = 2.2;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData({ quiet: true });
const CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
const ID = 'site_prebuilt_newhaven_hospital', CITY = 'site_prebuilt_downtown_streets', CITY_DOOR = 'hospital_lift';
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
        else if (o.draw !== false) { const p = { s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, T] : [T, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glow) p.glow = o.glow; R.P.push(p); }
        if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: r2(pz), x1: r2(X(s1) - e), z1: r2(pz) } : { x0: r2(px), z0: r2(Z(s0) + e), x1: r2(px), z1: r2(Z(s1) - e) }, { t: T, ghost: true, rail: false });
            row.h = h; row.y = r2(y0 + h); if (y0 > 0) row.y0 = r2(y0); R.F.push(row); } };
    const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
    let cur = a;
    cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
        const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), fr = o.frame != null ? o.frame : 0xd6dade;
        if (h > DH + 0.05) { if (o.glass) pane(axis, px, pz, m - DW / 2 / C, m + DW / 2 / C, y0 + DH, h - DH, o.mull); else { const p = { s: 'box', p: [r2(px), r2(y0 + DH), r2(pz)], size: axis === 'u' ? [DW, r2(h - DH), T] : [T, r2(h - DH), DW], uv: [3.5, 1.75], under: true }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; R.P.push(p); } }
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
    const o = Object.assign({ key, x: X(u + nu / 2), z: Z(v + nv / 2) }, face != null ? { face } : {}, x || {}); delete o.nu; delete o.nv; if (L > 0) o.y = r2(L + (o.y || 0)); R.props.push(o); return o; };
const dec = (key, u, v, face, L, x) => { const o = Object.assign({ key, x: X(u), z: Z(v) }, face != null ? { face } : {}, x || {}); if (L > 0) o.y = r2(L + (o.y || 0)); else if (!o.y) delete o.y;
    if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } R.props.push(o); return o; };
const lamp = (u, v, L) => R.props.push({ key: 'psx_ceiling_lamp_4_on', x: X(u), z: Z(v), ceil: true, y: r2(L + SH - 0.36) });
const bulb = (u, v, L) => R.props.push({ key: 'bare_bulb', x: X(u), z: Z(v), ceil: true, y: r2(L + SH - 0.36) });   // a REAL light (three-renderer.js HQ_PROP_LIGHT_MAX = 10 a room): one a floor
const who = (race, u, v, face, L, gender) => { const n = { x: X(u), z: Z(v), face: face || 0, race }; if (gender) n.gender = gender; if (L > 0) n.y = L; R.npc.push(n); };
const sign = (words, u, v, y, w, h, ry, fg, bg, font) => R.P.push({ s: 'quad', p: [X(u), r2(y), Z(v)], size: [w, h], ry: ry || 0, key: 'txt:' + words + '|' + (fg || '#f0f0f0') + '|' + (bg || '') + '|' + r2(w / h) + '||' + (font || 'stencil'), uv: 'fit', kind: bg ? 'wall' : 'over' });
const stop = (u, v, L) => R.stops.push([u, v, L]);

/* ════ THE HOSPITAL ════ */
const SH = 5.25, WH = 4.9, LEVELS = [0, 1, 2, 3].map(i => r2(i * SH));
const LINO = U('TileGeneric1a'), NIGHT_FLOOR = U('TileGeneric3a');
const MINTW = 0xc8ecdc, WHITE = 0xf4f6f5, NIGHTW = 0x5a6478;
const FLOORS = [
    { n: '1', name: 'EMERGENCY', sub: 'TRIAGE · RESUS · WAITING · BILLING', floor: LINO, wall: MINTW },
    { n: '2', name: 'SURGERY', sub: 'THE THEATRES · RECOVERY · THE COSMETIC WING', floor: TILE, wall: 0xdfeef6 },
    { n: '3', name: 'WARDS', sub: 'WARD A · WARD B · THE PHARMACY · TEACHING', floor: LINO, wall: MINTW },
    { n: '4', name: 'THE NIGHT WARD', sub: 'ALWAYS 3 AM', floor: NIGHT_FLOOR, wall: NIGHTW, night: true },
];
const LIFT_V = 4;            // the lift door's middle on the core's east face (u = 2), between squares v 3 and 4
const LEAF = 'leaf_hospital';
/* a lit window on an outer wall (the floors are bigger than the building, so the glass shows light, not the street): a pane drawn on the wall's
   inside face over squares a..b of the line, day = pale sky, night = the dark */
function pane2(axis, at, a, b, L, night) {
    const m = (a + b) / 2, len = r2((b - a) * C - 0.8), inset = at === 0 ? 0.2 : -0.2;
    const p = axis === 'u' ? [X(m), r2(L + 1.1), r2(Z(at) + inset)] : [r2(X(at) + inset), r2(L + 1.1), Z(m)], size = axis === 'u' ? [len, 1.9, 0.05] : [0.05, 1.9, len];
    R.P.push({ s: 'box', p, size, tint: night ? 0x1c2440 : 0xdcecf8, glow: night ? 0.25 : 0.75 });
    const sill = axis === 'u' ? [len + 0.2, 0.1, 0.16] : [0.16, 0.1, len + 0.2]; R.P.push({ s: 'box', p: [p[0], r2(L + 1.0), p[2]], size: sill, key: ALU, tint: 0xd6dade });
}
function shell(i) {
    const L = LEVELS[i], top = L + SH, F = FLOORS[i];
    R.lvl = L;
    if (i > 0) deck(0, 0, 8, 8, L, F.floor);
    const OUT = { y0: L, h: WH, key: PLASTER, tint: F.wall };
    wall('u', 0, 0, 8, OUT); wall('u', 8, 0, 8, OUT); wall('v', 0, 0, 8, OUT); wall('v', 8, 0, 8, OUT);
    ceil(0, 0, 8, 8, r2(top - 0.34), F.night ? 0x3a4050 : null);
    if (F.night) R.P[R.P.length - 1].glow = 0.04, R.P[R.P.length - 1].gain = 1.0;
    /* THE CORE: the lift shaft's casing (u 0..2, v 3..5), its door on the east face */
    box(1, L, 4, 6.9, WH, 6.9, PLASTER, F.night ? 0x4a5264 : 0xe8ecea); ghost(0, 3, 1, 5, L, WH); ghost(1, 3, 2, 5, L, WH);   // (two north-south blockers: one 2 x 2 blocker is a capsule whose round ends reach 3.4 m past it, over the lift door)
    box(r2(2 + 0.02), L + WH - 0.4, 4, 0.1, 0.2, 7.0, ALU, 0xd6dade);
    liftDoor(i, L, F);
    /* the hall's floor stripe (the way to the lift, the hospital's coloured line) */
    box(5, L + 0.01, 4, 20.8, 0.02, 0.5, null, F.night ? 0x2a6a50 : 0x3ab878, { glow: F.night ? 0.15 : 0 });
    /* lights: the panels over the hall and the rooms; on the Night Ward every other one is dead */
    if (!F.night) { bulb(4.5, 4, L); for (const q of [[2, 1.5], [5, 1.5], [7, 1.5], [2, 6.5], [5, 6.5], [7, 6.5], [6.5, 4]]) lamp(q[0], q[1], L); }
}
function liftDoor(i, L, F) {
    dec('psx_elevator_call_button_1', 2.08, 4.75, 90, L, { y: 1.2 }); dec('psx_elevator_screen_1', 2.08, LIFT_V, 90, L, { y: 2.65 });
    sign('FLOOR ' + F.n, 2.08, 2.95, L + 2.15, 2.4, 0.5, 90, '#f4f0e6', '#1f6a48');
    sign(F.name, 2.08, 2.95, L + 1.6, 2.4, 0.4, 90, '#1f6a48', '#f4f6f5', 'sans');
    R.must.push(...[3, 4].map(v => '2,' + v + '@' + L));
    const d = { id: 'lift_' + F.n, wall: 'free', x: r2(X(2) + 0.02), z: Z(LIFT_V), face: 90, leaf: null, proc: 'elevator', lift: ID,
        label: 'THE LIFT', sub: 'FLOOR ' + F.n + ' · ' + F.name, action: { room: CITY, at: CITY_DOOR } };   // (action: the map's way back to the clinic; the door itself opens the panel)
    if (L > 0) { d.y = L; d.onDeck = true; }
    R.doors.push(d);
}
for (let i = 0; i < 4; i++) shell(i);
const IN = (L, x) => Object.assign({ y0: L, h: WH, key: PLASTER }, x || {});
/* THE CROWD CAP (three-renderer.js): a room stands ONE body of a race + gender, so the hospital has one Doctor (Emergency) and one Nurse (the Night Ward) */
const friend = (race, u, v, face, L, gender, label) => { who(race, u, v, face, L, gender); const n = R.npc[R.npc.length - 1]; n.stay = true; n.fixed = true; n.friend = true; if (label) n.label = label; };

/* ── FLOOR 1 (0 m): EMERGENCY ── */
{ const L = LEVELS[0], F = FLOORS[0]; R.lvl = L;
  /* north: the triage bays (u 0..6) and resus (u 6..8) */
  wall('u', 3, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [4.5, LEAF], [6.5, LEAF]] })); wall('v', 6, 0, 3, IN(L, { tint: F.wall }));
  for (let u = 0; u < 6; u++) { B('hospital_bed', u, 0, 90, L); dec('iv_stand', u + 0.85, 0.35, 0, L); if (u < 5) dec('privacy_screen', u + 1, 0.75, 90, L); if (u % 2 === 0) dec('psx_monitoring_screen_mp_1', u + 0.2, 0.12, 180, L, { y: 1.5 }); }
  B('tanker_desk', 5, 2, 0, L); dec('computer_chair_grey', 5.5, 1.9, 180, L); dec('psx_pc_monitor_mp_1', 5.3, 2.5, 0, L, { y: 0.77 }); dec('clipboard_flat', 5.8, 2.5, 0, L, { y: 0.78 });
  B('stretcher', 7, 0, 90, L); B('eeg_rack', 7, 2, 270, L); dec('iv_stand', 6.4, 0.5, 0, L); dec('steel_table', 6.5, 1.6, 0, L); dec('meshy_syringe', 6.5, 1.6, 30, L, { y: 0.9 });
  friend('medic', 7.2, 1.3, 270, L, 'male', 'DOCTOR');
  /* the hall: gurneys along the walls, the exit sign */
  dec('wheelchair', 7.6, 3.4, 270, L); dec('stretcher', 7.4, 4.65, 90, L); dec('wall_clock', 7.95, 4, 270, L, { y: 2.6 });
  /* south: waiting (u 0..3), billing (u 3..5), supply (u 5..6), staff (u 6..8) */
  wall('u', 5, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [4.5, LEAF], [5.5, LEAF], [7.0, LEAF]] }));
  wall('v', 3, 5, 8, IN(L, { tint: F.wall })); wall('v', 5, 5, 8, IN(L, { tint: F.wall })); wall('v', 6, 5, 8, IN(L, { tint: F.wall }));
  for (const u of [0.35, 1.0, 1.65]) for (const v of [6.6, 7.5]) dec('molded_chair', u + 0.3, v, 0, L);
  B('vending_machine', 0, 5, 90, L); dec('water_cooler', 2.6, 7.6, 0, L); dec('tube_tv', 1.5, 5.15, 0, L, { y: 2.3 }); dec('potted_plant', 2.6, 5.5, 0, L);
  /* the billing window: a counter across the room, glass over it, the sign */
  box(4, L, 6.6, 6.8, 1.05, 0.7, PLASTER, 0xe8e4dc); box(4, L + 1.05, 6.6, 6.9, 0.06, 0.8, null, 0x5a6068); ghost(3, 6.3, 5, 7.0, L, 1.1);
  R.P.push({ s: 'box', p: [X(4), r2(L + 1.11), Z(6.6)], size: [6.8, 1.5, 0.04], tint: 0xcfe4f4, kind: 'clear', glow: 0.1 });
  sign('BILLING · OUT OF NETWORK', 4, 6.5, L + 2.9, 5.6, 0.5, 0, '#ffffff', '#b8302a', 'sans');
  dec('rope_stanchion', 3.4, 5.6, 0, L); dec('rope_stanchion', 4.6, 5.6, 0, L); dec('office_chair', 4, 7.4, 0, L);
  B('metal_shelving', 5, 7, 0, L); dec('cardboard_boxes', 5.5, 6.0, 20, L);
  B('office_locker', 7, 7, 0, L); dec('psx_sofa_1', 6.8, 6.4, 90, L); dec('coffee_maker', 7.6, 5.4, 270, L, { y: 0.9 }); dec('round_cabinet', 7.6, 5.4, 270, L);
  pane2('u', 0, 0, 6, L); pane2('u', 0, 6, 8, L); pane2('u', 8, 0, 3, L); pane2('u', 8, 6, 8, L); pane2('v', 8, 0, 3, L);
  stop(3, 4, L); stop(3, 1.5, L); stop(6.5, 1.5, L); stop(1.5, 6, L); stop(4, 5.6, L); stop(5.5, 5.6, L); stop(7, 5.8, L);
}
/* ── FLOOR 2 (5.25 m): SURGERY ── */
{ const L = LEVELS[1], F = FLOORS[1]; R.lvl = L;
  wall('u', 3, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [4.0, LEAF], [6.5, LEAF]] })); wall('v', 3, 0, 3, IN(L, { tint: F.wall })); wall('v', 5, 0, 3, IN(L, { tint: F.wall }));
  /* the theatres: the table under its lamp (drawn: a lit disc on an arm), the monitor rack, a drip, the instrument tray */
  const theatre = (u, v) => { B('steel_table', u, v, 0, L); cyl(u + 0.5, L + 3.2, v + 0.5, 0.55, 0.25, ALU, 0xe0e4e8); cyl(u + 0.5, L + 3.18, v + 0.5, 0.45, 0.03, null, 0xffffff, { glow: 1 }); cyl(u + 0.5, L + 3.45, v + 0.5, 0.05, r2(WH - 3.45), METAL, 0x9aa0a6, { seg: 6 });
      dec('psx_monitoring_screen_mp_1', u + 1.3, v + 0.1, 0, L, { y: 1.4 }); dec('iv_stand', u - 0.3, v + 0.3, 0, L); dec('meshy_syringe', u + 0.4, v + 0.5, 40, L, { y: 0.95 }); };
  theatre(1, 1); B('eeg_rack', 0, 0, 90, L); theatre(6, 1); B('eeg_rack', 7, 0, 270, L);
  B('sink_row', 3, 0, 180, L, { nu: 2 }); B('office_locker', 3, 2, 90, L); dec('hazmat_suit', 4.7, 2.5, 270, L);
  dec('stretcher', 5.6, 3.5, 0, L); dec('wheelchair', 7.6, 4.6, 270, L);
  /* south: recovery (u 0..4), the cosmetic wing (u 4..8) */
  wall('u', 5, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [5.5, 'leaf_glass']] })); wall('v', 4, 5, 8, IN(L, { tint: F.wall }));
  for (const u of [0, 1, 2, 3]) { B('hospital_bed', u, 7, 90, L); dec('iv_stand', u + 0.85, 7.6, 0, L); if (u < 3) dec('privacy_screen', u + 1, 7.2, 90, L); }
  dec('psx_monitoring_screen_mp_1', 0.2, 7.88, 0, L, { y: 1.5 }); dec('psx_monitoring_screen_mp_1', 2.2, 7.88, 0, L, { y: 1.5 });
  box(6, L + 0.01, 6.5, 13.6, 0.02, 10.2, 'marble_light', 0xf6eee6);   // the cosmetic wing's marble floor
  B('exec_desk', 6, 7, 0, L); dec('exec_chair', 6.5, 7.6, 0, L); for (const q of [[4.5, 5.6, 135], [4.5, 6.6, 90], [5.2, 6.0, 120]]) dec('egg_chair', q[0], q[1], q[2], L);
  dec('rug_round', 5.0, 6.2, 0, L); dec('office_plant', 7.6, 5.4, 0, L); dec('office_plant', 4.4, 7.6, 0, L); dec('tulip_chair', 7.5, 6.6, 270, L);
  dec('painting_landscape', 5.6, 7.92, 0, L, { y: 1.8 }); dec('painting_landscape', 7.92, 6.2, 270, L, { y: 1.8 });
  sign('COSMETIC SURGERY · NO WAITING', 6, 7.9, L + 3.2, 5.0, 0.45, 180, '#8a5a7a', '#fbf1f6', 'sans');
  pane2('u', 0, 0, 3, L); pane2('u', 0, 5, 8, L); pane2('u', 8, 0, 4, L); pane2('u', 8, 4, 8, L); pane2('v', 8, 5, 8, L);
  stop(3, 4, L); stop(2, 2.4, L); stop(4, 1.5, L); stop(6.5, 2.5, L); stop(2, 6, L); stop(6, 6, L);
}
/* ── FLOOR 3 (10.5 m): WARDS ── */
{ const L = LEVELS[2], F = FLOORS[2]; R.lvl = L;
  wall('u', 3, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [5.5, LEAF]] })); wall('v', 3, 0, 3, IN(L, { tint: F.wall }));
  /* the pharmacy (u 0..3): a counter with a grille, shelves of bottles */
  box(1.5, L, 1.6, 10.2, 1.05, 0.7, PLASTER, 0xe8e4dc); ghost(0, 1.3, 3, 1.9, L, 1.1); for (let k = 0; k < 7; k++) box(0.2 + k * 0.4, L + 1.05, 1.6, 0.05, 1.5, 0.05, METAL, 0x9aa0a6);
  for (const u of [0, 1, 2]) B('metal_shelving', u, 0, 180, L);
  for (const q of [[0.3, 1.6], [1.1, 1.65], [2.2, 1.55]]) dec(q[0] < 1 ? 'psx_pills_bottle_1' : 'psx_pills_bottle_2', q[0], q[1], 0, L, { y: 1.1 });
  sign('PHARMACY', 1.5, 1.92, L + 3.1, 3, 0.5, 0, '#ffffff', '#2a9a64', 'sans');
  /* ward A (u 3..8): eight beds in two rows */
  for (let u = 3; u < 8; u++) { B('hospital_bed', u, 0, 90, L); dec('psx_bedside_table_1', u + 0.85, 0.3, 180, L); }
  for (const u of [3, 4, 6, 7]) { B('hospital_bed', u, 2, 270, L); dec('iv_stand', u + 0.2, 2.75, 0, L); }
  dec('laundry_cart', 7.5, 3.4, 90, L); dec('wheelchair', 7.6, 4.6, 270, L);
  /* south: ward B (u 0..4), the day room (u 4..6), the teaching room (u 6..8) */
  wall('u', 5, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [5.0, LEAF], [7.0, LEAF]] })); wall('v', 4, 5, 8, IN(L, { tint: F.wall })); wall('v', 6, 5, 8, IN(L, { tint: F.wall }));
  for (const u of [0, 1, 2, 3]) { B('hospital_bed', u, 7, 90, L); dec('psx_bedside_table_1', u + 0.85, 7.7, 0, L); }
  dec('privacy_screen', 1, 6.6, 0, L); dec('iv_stand', 3.4, 6.5, 0, L);
  dec('psx_armchair_1', 4.4, 7.4, 30, L); dec('psx_armchair_2', 5.6, 7.4, 330, L); B('psx_tv_table_1', 4, 5, 180, L); dec('psx_tv_mp_1', 4.5, 5.4, 180, L, { y: 0.6 }); dec('potted_plant', 5.6, 5.4, 0, L);
  dec('chalkboard', 7.92, 6.5, 270, L, { y: 1.0 }); for (const q of [[6.4, 5.9], [6.4, 7.0], [7.1, 5.9], [7.1, 7.0]]) dec('school_desk', q[0], q[1], 90, L);
  dec('anatomy_skeleton', 7.5, 7.6, 270, L);
  pane2('u', 0, 3, 8, L); pane2('u', 8, 0, 4, L); pane2('u', 8, 4, 6, L); pane2('u', 8, 6, 8, L); pane2('v', 8, 0, 3, L);
  stop(3, 4, L); stop(2.5, 2.5, L); stop(5.5, 1.5, L); stop(2, 6, L); stop(5, 6.3, L); stop(7, 5.7, L);
}
/* ── FLOOR 4 (15.75 m): THE NIGHT WARD ── always 3 AM: the lights that work are few, the beds are empty, the door is in the cupboard */
{ const L = LEVELS[3], F = FLOORS[3]; R.lvl = L;
  /* the lights: the hall's panels every other one dead, the rooms' few, the nurse's desk lamp (the one real light) */
  for (const q of [[3, 4, 'off'], [4, 4, 'on'], [5, 4, 'off'], [6, 4, 'on'], [7, 4, 'off'], [1.5, 1.5, 'off'], [3.5, 1.5, 'on'], [6.5, 1.5, 'off'], [1.5, 6.5, 'on'], [6.5, 6.5, 'off']]) R.props.push({ key: 'psx_ceiling_lamp_4_' + q[2], x: X(q[0]), z: Z(q[1]), ceil: true, y: r2(L + SH - 0.36) });
  wall('u', 3, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [6.5, LEAF]] })); wall('v', 5, 0, 3, IN(L, { tint: F.wall }));
  /* THE WARD (u 0..5): eight beds, every one empty; a drip beside each still stands */
  for (let u = 0; u < 5; u++) { B('hospital_bed', u, 0, 90, L); dec('iv_stand', u + 0.85, 0.35, 0, L); }
  for (const u of [0, 1, 3, 4]) { B('hospital_bed', u, 2, 270, L); dec('psx_bedside_table_1', u + 0.85, 2.7, 0, L); }
  dec('psx_monitoring_screen_mp_1', 0.2, 0.12, 180, L, { y: 1.5 }); dec('psx_monitoring_screen_mp_1', 3.2, 0.12, 180, L, { y: 1.5 });
  /* THE EMPTY ROOM (u 5..8): no bed. One visitor chair, facing the one window */
  R.P.push({ s: 'box', p: [X(6.5), r2(L + 1.0), r2(Z(0) + 0.2)], size: [2.6, 2.0, 0.05], tint: 0x26305a, glow: 0.35 });   // the window (the night sky)
  R.P.push({ s: 'box', p: [X(6.5), r2(L + 0.9), r2(Z(0) + 0.22)], size: [2.8, 0.12, 0.2], key: ALU, tint: 0xd6dade });
  for (const a of [-1, 1]) R.P.push({ s: 'box', p: [r2(X(6.5) + a * 1.35), r2(L + 1.0), r2(Z(0) + 0.24)], size: [0.1, 2.0, 0.1], key: ALU, tint: 0xd6dade });
  R.P.push({ s: 'quad', flat: true, p: [X(6.5), r2(L + 0.02), r2(Z(1.1))], size: [2.4, 1.6], tint: 0x8090c8, glow: 0.12 });   // the window's pale light on the floor
  dec('psx_chair_mp_3', 6.5, 1.4, 0, L);
  /* the hall: the vending machine hums at the far end */
  B('vending_machine', 7, 3, 270, L); dec('wheelchair', 7.6, 4.6, 270, L);
  /* south: the family room (u 0..3), the nurse's desk (u 3..5, v 5, open to the hall), linen (u 3..5, v 6..8), THE SUPPLY CUPBOARD (u 5..8) */
  wall('u', 5, 2, 3, IN(L, { tint: F.wall, doors: [[2.5, LEAF]] })); wall('u', 5, 5, 8, IN(L, { tint: F.wall, doors: [[6.5, LEAF]] }));
  wall('v', 3, 5, 8, IN(L, { tint: F.wall })); wall('v', 5, 5, 8, IN(L, { tint: F.wall })); wall('u', 6, 3, 5, IN(L, { tint: F.wall, doors: [[3.5, LEAF]] }));
  dec('psx_sofa_1', 1.0, 7.4, 0, L); dec('psx_coffee_table_1', 1.0, 6.6, 0, L); dec('coffee_maker', 2.6, 5.5, 0, L, { y: 0.9 }); dec('round_cabinet', 2.6, 5.5, 0, L); dec('potted_plant', 0.4, 5.4, 0, L);
  B('tanker_desk', 4, 5, 180, L); dec('computer_chair_grey', 4.5, 5.8, 0, L); dec('desk_lamp', 4.2, 5.35, 0, L, { y: 0.77 }); dec('clipboard_flat', 4.7, 5.3, 0, L, { y: 0.78 });
  R.props.push({ key: 'bare_bulb', x: X(4.5), z: Z(5.5), ceil: true, y: r2(L + 2.6) });   // the desk's own light: the floor's one real light, low and warm
  friend('medic', 4.5, 5.85, 0, L, 'female', 'THE NIGHT NURSE');
  dec('laundry_cart', 3.5, 7.4, 0, L); B('metal_shelving', 4, 7, 0, L);
  B('metal_shelving', 5, 5, 90, L); B('metal_shelving', 5, 7, 90, L); dec('cardboard_boxes', 7.5, 5.5, 20, L); dec('psx_bandage_mp_1', 5.5, 6.3, 0, L, { y: 1.2 });
  /* THE DOOR: on the cupboard's back wall (the building's south wall, square u 7), a plain door in a white frame, shut, warm daylight round it */
  { const dx = X(7.5), dz = r2(Z(8) - 0.2), DY = L;
    R.P.push({ s: 'box', p: [dx, r2(DY), dz], size: [1.3, 2.3, 0.06], tint: 0xfff0c8, glow: 1 });
    for (const a of [-1, 1]) R.P.push({ s: 'box', p: [r2(dx + a * 0.6), r2(DY), r2(dz - 0.13)], size: [0.08, 2.2, 0.04], tint: 0xfff4d0, glow: 1 });   // the light round the leaf's edges
    R.P.push({ s: 'box', p: [dx, r2(DY + 2.17), r2(dz - 0.13)], size: [1.2, 0.06, 0.04], tint: 0xfff4d0, glow: 1 });                  // the light behind the leaf
    R.P.push({ s: 'box', p: [dx, r2(DY), r2(dz - 0.06)], size: [1.1, 2.15, 0.08], key: 'wood_planks', tint: 0xe8e0d2 });   // the leaf, shut
    R.P.push({ s: 'box', p: [r2(dx + 0.38), r2(DY + 1.0), r2(dz - 0.12)], size: [0.08, 0.08, 0.06], key: ALU, tint: 0xd6c070 });   // its handle
    for (const a of [-1, 1]) R.P.push({ s: 'box', p: [r2(dx + a * 0.72), r2(DY), r2(dz - 0.02)], size: [0.14, 2.42, 0.14], tint: 0xf4f6f5 });
    R.P.push({ s: 'box', p: [dx, r2(DY + 2.36), r2(dz - 0.02)], size: [1.58, 0.14, 0.14], tint: 0xf4f6f5 });
    R.P.push({ s: 'quad', flat: true, p: [dx, r2(DY + 0.02), r2(dz - 1.0)], size: [1.6, 1.8], tint: 0xffd890, glow: 0.55 });   // the daylight under the door, across the floor
    R.P.push({ s: 'quad', flat: true, p: [dx, r2(DY + 0.025), r2(dz - 0.3)], size: [1.2, 0.5], tint: 0xfff0c0, glow: 0.9 });
    R.must.push('7,7@' + L); }
  /* who is here at 3 AM: the shadows in the hall, where the fear is */
  who('shadow entity', 3.6, 4.6, 270, L); R.npc[R.npc.length - 1].stay = true;   // (it stands: a native that wanders reads the ground under it and drops off the floor's slab)
  pane2('u', 0, 0, 5, L, true); pane2('u', 8, 0, 3, L, true); pane2('v', 0, 0, 3, L, true); pane2('v', 0, 5, 8, L, true);
  stop(3, 4, L); stop(2.5, 1.5, L); stop(6.5, 2, L); stop(1.5, 6, L); stop(3.5, 6.5, L); stop(6.5, 6.5, L); stop(7.5, 7.3, L);
}

/* ── the room's text ── */
R.spawn = { x: r2(X(2) + 1.4), z: Z(LIFT_V), face: 90 };
const check = () => { R.props.forEach(p => { if (!CAT[p.key]) throw new Error('not in the catalogue: ' + p.key); }); R.npc.forEach(n => { if (RACES.indexOf(n.race) < 0) throw new Error('not a unit: ' + n.race); });
    const bad = R.must.filter(k => R.block[k]).map(k => R.block[k] + ' @ ' + k); if (bad.length) throw new Error('a blocker stands in a doorway or the lift hall: ' + bad.join(' · ')); };
check();
const STOPS = [{ id: 'G', label: 'THE CLINIC', sub: 'ADMISSIONS · THE WAY OUT', room: CITY, at: CITY_DOOR }].concat(FLOORS.map(F => ({ id: F.n, label: F.name, sub: F.sub, room: ID, at: 'lift_' + F.n })));
const rows = R.F.concat([{ k: 'arch', id: 'hospital:in', x: 0, z: 0, y: 0, parts: R.P }]);
if (R.inner.length) rows.push({ k: 'texbuilding', id: 'hospital:doors', x: 0, z: 0, w: 2, d: 2, rot: 0, storeys: 1, skin: false, doorsOnly: true, leaf: LEAF, inner: R.inner });
const M = [];
M.push("        /* HOSPITAL-BEGIN — NEW HAVEN HOSPITAL, ITS FLOORS (2026-12-01): written by `node bake-hospital.js` (mondo's OK on the plan). Never hand-edit between the markers; edit the tool and rerun. */");
M.push('        ' + ID + ': {');
["label: 'DISASTER CITY · NEW HAVEN HOSPITAL',", "sub: 'EMERGENCY · SURGERY · WARDS · THE NIGHT WARD',", "kind: 'box', site: 'prebuilt_downtown', part: 'hospital',",
 "shell: {", "    w: " + W + ", d: " + DD + ", h: 24, wallH: 24, dadoH: 1.2, open: true, edge: 'open', matte: true,",
 "    floor: '" + LINO + "', wall: '" + PLASTER + "', dado: 'urban:TileGeneric1a', trim: 'metal', ceiling: 'ceiling', apron: 'urban_street', skirt: 'concrete',",
 "    apronColor: 0x202428, floorColor: 0xffffff, wallColor: 0xf4f6f5, dadoColor: 0xdcd8d0, ceilColor: 0xf6f4ee,",
 "    pipes: false, strips: false, lights: [], sunShadow: false,",
 "    mood: { light: 0xf2faff, ambient: 0.72 },", "    sky: { top: 0x0a0e1a, bottom: 0x141a28 },",
 "    plate: { x: " + R.spawn.x + ", z: 0, y: 3.4 },", "},",
 "parti: 'Four hospital floors stacked on 8 x 8 squares over New Haven’s clinic: Emergency, Surgery, Wards, the Night Ward; the lift core on the west side is the only way between floors.',",
 "liftStops: " + J(STOPS) + ",   // THE LIFT (map.js): the panel's buttons, G first; a stop in this room is a hop with no loading",
].forEach(l => M.push('            ' + l));
M.push('            terrain: {'); M.push("                res: 0.4375, floor: '" + LINO + "', cliff: '" + PLASTER + "', path: 'urban:TileGeneric1a',"); M.push("                noise: { amp: 0, scale: 6 }, outer: false,");
M.push('                features: ['); rows.forEach(f => M.push('                    ' + J(f) + ',')); M.push('                ],'); M.push('            },');
M.push('            doors: ['); R.doors.forEach(d => M.push('                ' + J(d) + ',')); M.push('            ],');
M.push('            counters: [],'); M.push('            props: ['); for (let i = 0; i < R.props.length; i += 4) M.push('                ' + R.props.slice(i, i + 4).map(J).join(', ') + ',');
M.push('            ],'); M.push('            agents: [],'); M.push('            npcSpots: ' + J(R.npc) + ','); M.push('            onlineSpots: [],');
M.push('            lines: [],'); M.push('            spawn: ' + J(R.spawn) + ','); M.push('        },'); M.push('        /* HOSPITAL-END */');
const block = M.join('\n') + '\n';
console.log(JSON.stringify({ rows: R.F.length, parts: R.P.length, props: R.props.length, leaves: R.inner.length, natives: R.npc.length, doors: R.doors.length, bytes: block.length }));

/* ── write, then walk it: compile the room from the written data.js; from each floor's lift door reach that floor's stops on the walker's own rule ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const END = '        /* HOSPITAL-END */\n', b0 = src.indexOf('        /* HOSPITAL-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const a = src.indexOf('        /* BAYSIDE-MALL-BEGIN'); if (a < 0) throw new Error('the mall block was not found in data.js'); src = src.slice(0, a) + block + src.slice(a); }
const tmp = path.join(require('os').tmpdir(), 'ew-hospital-' + process.pid + '.js'); fs.writeFileSync(tmp, src);
let bad = 0;
try {
    const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp });
    const starts = R.doors.map(d => [r2(d.x + 1.4), d.z, d.y || 0]);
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
    console.log(ID + ': floors at ' + JSON.stringify(res.floors) + ' · walked ' + res.n + ' spots, ' + (R.stops.length - miss.length) + '/' + R.stops.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + (badFloors.length ? ' · LIFT DOOR NOT ON ITS FLOOR ' + JSON.stringify(badFloors) : '') + ' · below the floor ' + res.low + ' · NaN ' + res.nan);
    bad += miss.length + badFloors.length + res.nan + res.low;
} finally { fs.unlinkSync(tmp); }
if (process.env.HOSPITAL_KEEP) fs.writeFileSync('/tmp/hosp/dry-data.js', src);
if (bad && !process.env.HOSPITAL_FORCE) { console.error('the walk check failed (' + bad + ')'); process.exit(1); }
if (DRY) { fs.writeFileSync(path.join(require('os').tmpdir(), 'ew-hospital-dry.js'), src); process.exit(0); }
fs.writeFileSync(file, src);
console.log('data.js: ' + ID + ' written (' + block.length + ' bytes)');
