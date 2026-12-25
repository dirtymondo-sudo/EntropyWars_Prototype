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
        if (o.draw !== false && o.bands) { const bd = (y, hh, key, tint, gain, t) => R.P.push({ s: 'box', p: [r2(px), r2(y0 + y), r2(pz)], size: axis === 'u' ? [r2(L), hh, t || T] : [t || T, hh, r2(L)], uv: [1.75, 1.75], key, tint, gain });
            const N = o.night; bd(0, 1.25, PLASTER, N ? 0x3c5a58 : 0x86cdb4, N ? 0.9 : 2.0); bd(1.25, 0.1, WOOD, N ? 0x4a5058 : 0xe8d8b8, N ? 0.8 : 1.6, T + 0.08); bd(1.35, r2(CH - 1.35), PLASTER, N ? 0x5a6478 : 0xf6f4ea, N ? 1.2 : 2.3); }
        else if (o.draw !== false && o.glass) pane(axis, px, pz, s0, s1, y0, h, o.mull);
        else if (o.draw !== false) { const p = { s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, T] : [T, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glow) p.glow = o.glow; R.P.push(p); }
        if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: r2(pz), x1: r2(X(s1) - e), z1: r2(pz) } : { x0: r2(px), z0: r2(Z(s0) + e), x1: r2(px), z1: r2(Z(s1) - e) }, { t: T, ghost: true, rail: false });
            row.h = h; row.y = r2(y0 + h); if (y0 > 0) row.y0 = r2(y0); R.F.push(row); } };
    const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
    let cur = a;
    cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
        const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), fr = o.frame != null ? o.frame : 0xd6dade;
        if (h > DH + 0.05) { if (o.glass) pane(axis, px, pz, m - DW / 2 / C, m + DW / 2 / C, y0 + DH, h - DH, o.mull); else { const p = { s: 'box', p: [r2(px), r2(y0 + DH), r2(pz)], size: axis === 'u' ? [DW, r2((o.bands ? CH : h) - DH), T] : [T, r2((o.bands ? CH : h) - DH), DW], uv: [3.5, 1.75], under: true }; if (o.bands) { p.gain = o.night ? 1.2 : 2.3; } if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; R.P.push(p); } }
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
    if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } if (!(L > 0)) o.floor = true; R.props.push(o); return o; };
const lamp = (u, v, L) => R.props.push({ key: 'psx_ceiling_lamp_4_on', x: X(u), z: Z(v), ceil: true, y: r2(L + CH - 0.02) });
const bulb = (u, v, L) => R.props.push({ key: 'bare_bulb', x: X(u), z: Z(v), ceil: true, y: r2(L + CH - 0.02) });   // a REAL light (three-renderer.js HQ_PROP_LIGHT_MAX = 10 a room): one a floor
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
const CH = 3.4;
const LIFT_V = 4;            // the lift door's middle on the core's east face (u = 2), between squares v 3 and 4
const LEAF = 'leaf_hospital';
/* a lit window on an outer wall (the floors are bigger than the building, so the glass shows light, not the street): a pane drawn on the wall's
   inside face over squares a..b of the line, day = pale sky, night = the dark */
function pane2(axis, at, a, b, L, night) { if (!night) return;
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
    if (F.night) { Object.assign(OUT, { bands: true, night: true }); wall('u', 0, 0, 8, OUT); wall('u', 8, 0, 8, OUT); wall('v', 0, 0, 8, OUT); wall('v', 8, 0, 8, OUT); }
    else { const W0 = { y0: L, h: WH, draw: false }; wall('u', 0, 0, 8, W0); wall('u', 8, 0, 8, W0); wall('v', 0, 0, 8, W0); wall('v', 8, 0, 8, W0);
        for (const [ax, at] of [['u', 0], ['u', 8], ['v', 0], ['v', 8]]) { const S = (y, h, t, key, tint, gain) => R.P.push({ s: 'box', p: ax === 'u' ? [0, r2(L + y), Z(at)] : [X(at), r2(L + y), 0], size: ax === 'u' ? [28.3, h, t] : [t, h, 28.3], uv: [1.75, 1.75], key, tint, gain });
            S(0, 1.0, T, PLASTER, 0x86cdb4, 2.0); S(1.0, 0.08, 0.5, WOOD, 0xe8d8b8, 1.6); S(2.9, r2(WH - 2.9), T, PLASTER, 0xf6f4ea, 2.3);
            R.P.push({ s: 'box', p: ax === 'u' ? [0, r2(L + 1.05), Z(at)] : [X(at), r2(L + 1.05), 0], size: ax === 'u' ? [28, 1.86, 0.04] : [0.04, 1.86, 28], tint: 0xcfe4f4, kind: 'clear', glow: 0.1 });
            for (let q = 0; q <= 16; q++) { const big = q % 2 === 0, w = big ? 0.5 : 0.09, m = (q / 2 - 4) * C; R.P.push({ s: 'box', p: ax === 'u' ? [r2(m), r2(L + 1.05), Z(at)] : [X(at), r2(L + 1.05), r2(m)], size: ax === 'u' ? [w, 1.86, big ? T : 0.1] : [big ? T : 0.1, 1.86, w], key: big ? PLASTER : ALU, tint: big ? 0xf6f4ea : 0xe8ecee, gain: big ? 2.3 : 1.4 }); }
            /* the blinds, let down a third, over every other bay */
            for (let q = 0; q < 8; q++) if ((q * 5 + i * 3 + (ax === 'u' ? 1 : 0)) % 3 !== 0) { const m = (q + 0.5 - 4) * C, d = at === 0 ? 0.18 : -0.18, hb = 0.5 + 0.25 * ((q + i) % 3); for (let y = 0; y < hb; y += 0.09) R.P.push({ s: 'box', p: ax === 'u' ? [r2(m), r2(L + 2.88 - y), r2(Z(at) + d)] : [r2(X(at) + d), r2(L + 2.88 - y), r2(m)], size: ax === 'u' ? [2.95, 0.05, 0.06] : [0.06, 0.05, 2.95], tint: 0xf2efe4, gain: 1.5 }); } } }
    R.P.push({ s: 'box', p: [0, r2(L + CH), 0], size: [28, 0.14, 28], under: true, uv: 3.5, key: U('TileGeneric1a'), tint: 0xffffff, gain: 1.8, glow: 0.35 }); void top;
    if (F.night) R.P[R.P.length - 1].glow = 0.04, R.P[R.P.length - 1].gain = 1.0;
    /* THE CORE: the lift shaft's casing (u 0..2, v 3..5), its door on the east face */
    box(1, L, 4, 6.9, WH, 6.9, WOOD, F.night ? 0x4a5264 : 0xc89a68, { gain: F.night ? 1 : 1.5, uv: 1.75 }); ghost(0, 3, 1, 5, L, WH); ghost(1, 3, 2, 5, L, WH);   // (two north-south blockers: one 2 x 2 blocker is a capsule whose round ends reach 3.4 m past it, over the lift door)
    box(r2(2 + 0.02), L + WH - 0.4, 4, 0.1, 0.2, 7.0, ALU, 0xd6dade);
    liftDoor(i, L, F);
    if (!F.night) { for (const v of [3.05, 4.95]) { box(5, L + 0.9, v, 20.8, 0.12, 0.1, WOOD, 0xc89a68, { gain: 1.5 }); }   // the handrails
        for (const [d, c] of [[-0.22, 0xd84a3a], [0.22, 0x3a78c8]]) box(5, L + 0.012, 4 + d, 20.8, 0.02, 0.28, null, c); }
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
const IN = (L, x) => Object.assign({ y0: L, h: WH, key: PLASTER, bands: true, night: L > 15 }, x || {}, L > 15 ? {} : { tint: 0xf6f4ea });
/* THE CROWD CAP (three-renderer.js): a room stands ONE body of a race + gender, so the hospital has one Doctor (Emergency) and one Nurse (the Night Ward) */
const friend = (race, u, v, face, L, gender, label) => { who(race, u, v, face, L, gender); const n = R.npc[R.npc.length - 1]; n.stay = true; n.fixed = true; n.friend = true; if (label) n.label = label; };

/* ── THE PIECES EVERY WARD SHARES (2026-12-25, THE CITY'S INSIDES) ── */
/* one curtained bay on square u: dir 1 = its head on the north wall (v 0), dir -1 = on the south wall (v 8). o.shut = the curtain drawn across */
function bay(u, dir, L, o) { o = o || {}; const V = d => r2(dir > 0 ? d : 8 - d), f = a => (dir > 0 ? a : (a + 180) % 360), CLOTH = o.cloth || [0x5fb89a, 0x74cbae];
    B('hospital_bed', u, dir > 0 ? 0 : 7, f(0), L); dec('iv_stand', u + 0.84, V(0.3), f(0), L); dec('psx_bedside_table_1_4', u + 0.17, V(0.16), f(180), L); dec('psx_monitoring_screen_mp_1', u + 0.5, V(0.1), f(180), L, { y: 1.35 });
    box(u + 0.5, L + 1.12, V(0.07), 3.1, 0.16, 0.08, ALU, 0xdfe6ea, { gain: 1.6 }); for (const d of [0.2, 0.28, 0.72, 0.8]) box(u + d, L + 1.14, V(0.1), 0.12, 0.12, 0.06, null, d < 0.5 ? 0x3a9a5a : 0x3a6ac0);   // the gas rail
    dec('molded_chair', u + 0.2, V(0.75), f(200), L); if (o.bin) dec('trash_bin', u + 0.86, V(0.72), 0, L); if (o.vase) dec('home_vase_0' + o.vase, u + 0.17, V(0.16), 0, L, { y: 0.55 });
    if (o.side) { box(u, L, V(0.5), 0.12, 1.25, 3.4, PLASTER, 0x86cdb4, { gain: 2.0, uv: 1.75 }); box(u, L + 1.25, V(0.5), 0.05, 1.1, 3.3, null, CLOTH[0]); }
    box(u + 0.5, L + 2.42, V(1.02), 3.4, 0.05, 0.05, ALU, 0xe8ecee);
    for (let k = 0; k < (o.shut ? 9 : 4); k++) box(u + 0.08 + k * 0.085, L + 0.25, V(1.02 + (k % 2 ? 0.02 : -0.02)), 0.3, 2.18, 0.05, null, CLOTH[k % 2]); }
/* a room's own floor, laid a finger over the storey's */
const lino = (u0, v0, u1, v1, L, tint, key, gain) => box((u0 + u1) / 2, L + 0.008, (v0 + v1) / 2, r2((u1 - u0) * C - 0.3), 0.02, r2((v1 - v0) * C - 0.3), key || LINO, tint, { uv: 3.5, gain: gain || 1.3 });
/* a run of counters side by side from square a to b on the line v (the pack's form counter, 0.93 m a piece), walked round */
const counters = (a, b, v, face, L) => { const n = Math.floor((b - a) * C / 0.95); for (let k = 0; k < n; k++) dec('form_counter', a + (k + 0.5) * (b - a) / n, v, face, L); ghost(a, v - 0.1, b, v + 0.1, L, 1.15); };
const ontop = (key, u, v, face, L, y) => dec(key, u, v, face, L, { y });
const plate = (words, u, v, L, ry, w) => sign(words, u, v, L + 2.45, w || 1.7, 0.36, ry, '#ffffff', '#1f6a48', 'sans');
/* a workplace: the big table, the screen, the keys, the telephone, the chair. s = 1: the sitter looks north */
const desk = (u, v, L, s, chair) => { const q = d => v + 0.5 + s * d; B('psx_table_large_3', u, v, 0, L); ontop('home_pc_monitor_02', u + 0.5, q(-0.05), s > 0 ? 180 : 0, L, 0.78); ontop('home_pc_keyboard_02', u + 0.5, q(0.08), s > 0 ? 180 : 0, L, 0.78); ontop('home_phone_02', u + 0.78, q(0.02), s > 0 ? 180 : 0, L, 0.78); ontop('manila_folders', u + 0.24, q(0.02), 15, L, 0.78); dec(chair || 'office_chair', u + 0.5, q(0.36), s > 0 ? 0 : 180, L); };

/* ── FLOOR 1 (0 m): EMERGENCY ── */
{ const L = LEVELS[0], F = FLOORS[0]; R.lvl = L;
  /* north: the triage bays (u 0..6) and resus (u 6..8) */
  wall('u', 3, 2, 8, IN(L, { doors: [[2.5, LEAF], [4.5, LEAF], [6.5, LEAF]] })); wall('v', 6, 0, 3, IN(L));
  for (let u = 0; u < 6; u++) bay(u, 1, L, { side: u > 0, shut: u % 3 === 1, bin: u % 2 });
  /* the nurses' desk down the middle of the ward: an island, charts and screens */
  B('nurse_counter', 3, 2, 0, L); for (const [d, k] of [[3.25, 'home_pc_monitor_02'], [3.75, 'home_phone_02']]) dec(k, d, 2.5, 180, L, { y: 1.15 });
  dec('clipboard_flat', 3.5, 2.5, 20, L, { y: 1.16 }); dec('manila_folders', 3.62, 2.5, 0, L, { y: 1.16 });
  dec('psx_display_cabinet_mp_1_4', 0.16, 2.3, 90, L); dec('specimen_shelf', 0.14, 1.72, 90, L); dec('sink', 5.84, 2.3, 270, L); dec('home_plastic_white_small_hand_cleaner_01', 5.93, 2.0, 270, L, { y: 1.2 }); dec('wheelchair', 5.6, 1.6, 200, L); dec('jsch_notice_2', 1.4, 2.93, 0, L, { y: 1.5 }); dec('jsch_poster_2', 0.8, 2.93, 0, L, { y: 1.5 });
  /* resus: the bed under the theatre lamp, the crash cart, the monitors, the gas */
  lino(6, 0, 8, 3, L, 0xf0c8bc); B('hospital_bed', 7, 0, 0, L); dec('surgical_lamp', 7.5, 0.6, 0, L, { y: 2.15 }); B('eeg_rack', 7, 2, 270, L); dec('iv_stand', 6.85, 0.3, 0, L); dec('tool_chest', 6.16, 1.5, 90, L); dec('steel_table', 6.35, 0.6, 90, L); dec('meshy_syringe', 6.35, 0.6, 30, L, { y: 0.78 }); dec('psx_bandage_mp_1', 6.3, 0.75, 30, L, { y: 0.78 }); dec('gas_cylinder_rack', 7.86, 1.5, 270, L);
  for (const d of [7.2, 7.8]) dec('psx_monitoring_screen_mp_1', d, 0.1, 180, L, { y: 1.5 }); dec('jsch_poster_6', 6.09, 2.2, 90, L, { y: 1.5 });
  friend('medic', 7.2, 1.4, 270, L, 'male', 'DOCTOR');
  /* the hall: chairs, notices, the clock */
  dec('wheelchair', 7.6, 3.4, 270, L); dec('wall_clock', 7.95, 4, 270, L, { y: 2.3 });
  for (const u of [3.2, 3.45, 3.7]) dec('molded_chair', u, 3.2, 180, L); for (const u of [5.2, 5.45, 5.7]) dec('molded_chair', u, 3.2, 180, L);
  dec('home_pin_board_01', 3.5, 3.06, 180, L, { y: 1.45 }); dec('jsch_poster_3', 5.45, 3.06, 180, L, { y: 1.5 }); dec('jsch_notice_1', 7.3, 3.06, 180, L, { y: 1.5 }); dec('meshy_fire_extinguisher', 6.05, 3.1, 180, L);
  dec('home_plastic_white_small_hand_cleaner_01', 4.1, 3.08, 180, L, { y: 1.1 }); dec('potted_plant', 7.8, 4.85, 0, L); dec('drinking_fountain', 3.5, 4.86, 0, L); dec('brochure_rack', 6.2, 4.94, 0, L); dec('mop_bucket', 7.2, 3.2, 0, L);
  [[2.5, 'TRIAGE'], [4.5, 'TRIAGE'], [6.5, 'RESUS']].forEach(q => plate(q[1], q[0], 3.05, L, 0));
  [[2.5, 'WAITING'], [4.5, 'BILLING'], [5.5, 'SUPPLY'], [7.0, 'STAFF']].forEach(q => plate(q[1], q[0], 4.95, L, 180));
  /* south: waiting (u 0..3), billing (u 3..5), supply (u 5..6), staff (u 6..8) */
  wall('u', 5, 2, 8, IN(L, { doors: [[2.5, LEAF], [4.5, LEAF], [5.5, LEAF], [7.0, LEAF]] }));
  wall('v', 3, 5, 8, IN(L)); wall('v', 5, 5, 8, IN(L)); wall('v', 6, 5, 8, IN(L));
  /* the chairs in proper rows, back to back, the low table with its magazines, the children's corner, the number machine */
  for (const [v, f] of [[6.28, 0], [6.52, 180], [7.86, 0]]) for (let k = 0; k < (v > 7 ? 9 : 6); k++) dec('molded_chair', 0.75 + k * 0.17 - (v > 7 ? 0.5 : 0), v, f, L);
  dec('psx_coffee_table_1', 1.2, 5.75, 0, L); dec('papers_a', 1.2, 5.75, 20, L, { y: 0.42 }); dec('psx_coffee_table_1_2', 1.0, 7.3, 0, L); dec('papers_b', 1.05, 7.3, 50, L, { y: 0.42 }); dec('number_dispenser', 2.75, 5.7, 270, L); dec('now_serving_sign', 1.5, 5.1, 180, L, { y: 2.2 }); dec('potted_plant', 0.2, 7.75, 0, L); dec('potted_plant', 2.75, 7.75, 0, L);
  dec('rug_round', 2.3, 7.0, 0, L); dec('home_teddy_bear', 2.3, 6.9, 200, L); dec('home_plush_toy', 2.45, 7.1, 150, L); dec('home_volleyball', 2.15, 7.15, 0, L); dec('brochure_rack', 0.12, 6.9, 90, L); dec('jsch_poster_1', 0.09, 6.4, 90, L, { y: 1.5 }); dec('jsch_poster_4', 2.91, 6.6, 270, L, { y: 1.5 }); dec('mall_bin', 2.0, 5.2, 0, L); dec('home_metal_gray_mobility_walker', 0.35, 6.4, 90, L);
  B('vending_machine', 0, 5, 90, L); dec('water_cooler', 2.6, 7.6, 0, L); dec('tube_tv', 1.5, 5.15, 0, L, { y: 2.3 }); dec('potted_plant', 2.8, 5.35, 0, L);
  /* the billing window: the pack's counters across the room, glass over them, the sign; the desks and the files behind */
  lino(3, 5, 5, 8, L, 0xe8cfae); counters(3, 5, 6.6, 180, L);
  R.P.push({ s: 'box', p: [X(4), r2(L + 1.16), Z(6.6)], size: [6.8, 1.45, 0.04], tint: 0xcfe4f4, kind: 'clear', glow: 0.1 });
  for (const u of [3.05, 3.5, 4, 4.5, 4.95]) box(u, L + 1.16, 6.6, 0.08, 1.45, 0.1, WOOD, 0xc89a68, { gain: 1.5 }); box(4, L + 2.61, 6.6, 6.8, 0.1, 0.14, WOOD, 0xc89a68, { gain: 1.5 });
  sign('BILLING · OUT OF NETWORK', 4, 6.5, L + 2.9, 5.6, 0.5, 180, '#ffffff', '#b8302a', 'sans');
  for (const u of [3.3, 4.75]) dec('rope_stanchion', u, 5.8, 0, L); for (const u of [3.5, 4.5]) { ontop('home_pc_monitor_02', u, 6.68, 180, L, 1.16); dec('office_chair', u, 6.95, 0, L); } ontop('cash_register', 4.0, 6.62, 180, L, 1.16);
  for (const u of [3, 4]) { R.lvl = L; R.block[sq(u, 7)] = 'files'; for (const d of [0.2, 0.5, 0.8]) dec('home_metal_gray_office_file_cabinet', u + d, 7.86, 0, L); } dec('jsch_notice_3', 4, 7.93, 0, L, { y: 1.8 }); dec('home_old_wooden_brown_round_wall_clock', 3.07, 5.8, 90, L, { y: 2.2 }); dec('potted_plant', 3.2, 5.25, 0, L);
  /* supply: racks down both sides, boxes, the tank of oxygen */
  B('con_clean_metal_gray_shelving', 5, 7, 0, L); dec('ebd_gasstation_metal_shelving', 5.88, 6.4, 270, L); dec('cardboard_boxes', 5.2, 6.4, 20, L); dec('home_metal_basket', 5.15, 5.9, 90, L); dec('con_gas_cylinder_03', 5.12, 6.8, 0, L); dec('laundry_cart', 5.2, 6.05, 90, L);
  for (const y of [0.4, 1.0, 1.6]) { ontop('cardboard_box', 5.3, 7.5, 10, L, y); ontop('psx_bandage_mp_1', 5.65, 7.5, 40, L, y); }
  /* the staff room: the kitchenette, the sofa, the table, the lockers */
  lino(6, 5, 8, 8, L, 0xb8cce0); for (const v of [7.2, 7.5, 7.8]) dec('meshy_locker', 7.88, v, 270, L); R.lvl = L; R.block[sq(7, 7)] = 'lockers'; dec('locker_bench', 7.55, 7.5, 90, L); dec('psx_sofa_1', 6.5, 7.72, 0, L); dec('psx_coffee_table_1_3', 6.5, 7.3, 0, L); ontop('coffee_mug', 6.45, 7.3, 0, L, 0.42); ontop('papers_a', 6.6, 7.3, 60, L, 0.42);
  dec('gate_cupboard', 7.88, 6.3, 270, L); ontop('coffee_maker', 7.88, 6.2, 270, L, 0.95); ontop('microwave', 7.88, 6.42, 270, L, 0.95); dec('mini_fridge', 7.86, 5.85, 270, L); dec('round_cabinet', 6.2, 5.4, 90, L); dec('home_pin_board_02', 6.09, 6.4, 90, L, { y: 1.5 }); dec('jsch_clock', 7.0, 7.92, 0, L, { y: 2.2 }); dec('potted_plant', 6.2, 7.0, 0, L); dec('home_wooden_coat_rack', 6.2, 5.9, 0, L);
  stop(3, 4, L); stop(3, 1.5, L); stop(6.5, 1.5, L); stop(1.5, 6, L); stop(4, 5.6, L); stop(5.5, 5.6, L); stop(7, 5.8, L);
}
/* ── FLOOR 2 (5.25 m): SURGERY ── */
{ const L = LEVELS[1]; R.lvl = L;
  wall('u', 3, 2, 8, IN(L, { doors: [[2.5, LEAF], [4.0, LEAF], [6.5, LEAF]] }));
  /* the scrub room looks into both theatres: a tiled sill, glass over it to the ceiling */
  for (const u of [3, 5]) { wall('v', u, 0, 3, { y0: L, h: CH, glass: true }); box(u, L, 1.5, 0.3, 0.95, 10.3, PLASTER, 0x86cdb4, { gain: 2.0, uv: 1.75 }); }
  lino(0, 0, 3, 3, L, 0x9ad8cc); lino(5, 0, 8, 3, L, 0x9ad8cc); lino(3, 0, 5, 3, L, 0xc8d4d8);
  /* the theatres: the operating table under its ceiling lamp (both Meshy, mondo 12-01), the anaesthetic, the instruments, the screens */
  const theatre = (u0, m) => { const T0 = d => m > 0 ? u0 + d : u0 + 3 - d, fc = a => (m > 0 ? a : (360 - a) % 360); B('operating_table', u0 + 1, 1, 0, L); dec('surgical_lamp', u0 + 1.3, 1.5, 0, L, { y: 2.15 }); dec('surgical_lamp', u0 + 1.72, 1.5, 180, L, { y: 2.2 });
      B('eeg_rack', m > 0 ? u0 : u0 + 2, 0, fc(90), L); dec('gas_cylinder_rack', T0(0.86), 0.14, 180, L); dec('iv_stand', u0 + 1.2, 1.15, 0, L); dec('iv_stand', u0 + 1.85, 1.15, 0, L);
      for (const d of [1.25, 1.5, 1.75]) dec('psx_monitoring_screen_mp_1', u0 + d, 0.1, 180, L, { y: 1.55 }); dec('psx_display_cabinet_mp_2_4', T0(2.4), 0.14, 180, L);
      B('steel_table', m > 0 ? u0 : u0 + 2, 2, fc(90), L); const tu = T0(0.5); [['item_scalpel', -0.12, -0.05], ['meshy_syringe', 0.02, 0.08], ['lab_glassware', 0.13, -0.08], ['psx_bandage_mp_1', -0.06, 0.12], ['meshy_tongs', 0.05, -0.02]].forEach((q, i) => ontop(q[0], tu + q[1], 2.5 + q[2], i * 47, L, 0.78));
      dec('trash_bin', T0(0.14), 1.4, 0, L); dec('specimen_shelf', T0(0.12), 1.8, fc(90), L); dec('home_wooden_white_round_wall_clock', T0(0.06), 1.4, fc(90), L, { y: 2.3 }); };
  theatre(0, 1); theatre(5, -1);
  /* the scrub room: the sinks, the gowns, the boots, the lockers */
  B('sink_row', 3, 0, 180, L, { nu: 2 }); for (const u of [3.4, 4, 4.6]) dec('home_plastic_white_small_hand_cleaner_01', u, 0.08, 180, L, { y: 1.5 }); dec('hand_dryer', 4.85, 0.09, 180, L, { y: 1.2 });
  B('turnout_gear_rack', 3, 2, 90, L); dec('jsch_cubby', 4.85, 2.35, 270, L); dec('laundry_cart', 4.7, 1.4, 90, L); dec('home_wooden_coat_rack', 3.25, 1.5, 0, L); dec('jsch_poster_5', 3.35, 2.93, 0, L, { y: 1.6 });
  /* THE MRI (Meshy, mondo 12-25): behind glass at the hall's far end, the first thing seen out of the lift */
  wall('v', 7, 3, 5, { y0: L, h: CH, glass: true, doors: [[4.5, 'leaf_glass']] }); lino(7, 3, 8, 5, L, 0xd8e4f0); B('mri_scanner', 7, 3, 180, L); sign('IMAGING · REMOVE ALL METAL', 6.94, 4, L + 2.85, 4.6, 0.42, 270, '#ffffff', '#1f4f8a', 'sans'); dec('footlocker', 7.85, 4.7, 270, L); dec('psx_monitoring_screen_mp_1', 7.93, 4.3, 270, L, { y: 1.5 });
  dec('wheelchair', 3.3, 3.25, 180, L); for (const u of [4.8, 5.05, 5.3]) dec('molded_chair', u, 3.2, 180, L); dec('jsch_poster_6', 5.05, 3.06, 180, L, { y: 1.5 }); dec('laundry_cart', 3.5, 4.8, 0, L); dec('potted_plant', 6.75, 4.8, 0, L); dec('home_pin_board_01', 4.3, 4.94, 0, L, { y: 1.45 }); dec('meshy_fire_extinguisher', 5.9, 3.1, 180, L);
  [[2.5, 'THEATRE 1'], [4.0, 'SCRUB'], [6.5, 'THEATRE 2']].forEach(q => plate(q[1], q[0], 3.05, L, 0)); plate('RECOVERY', 2.5, 4.95, L, 180); plate('COSMETIC', 5.5, 4.95, L, 180);
  /* south: recovery (u 0..4), the cosmetic wing (u 4..8) */
  wall('u', 5, 2, 8, IN(L, { doors: [[2.5, LEAF], [5.5, 'leaf_glass']] })); wall('v', 4, 5, 8, IN(L));
  for (const u of [0, 1, 2, 3]) bay(u, -1, L, { side: u > 0, shut: u === 1, cloth: [0x6aa8c8, 0x7dbad8], vase: u === 2 ? 3 : 0 });
  desk(3, 5, L, -1); B('con_clean_metal_gray_shelving', 0, 5, 90, L); for (const y of [0.45, 1.05, 1.65]) for (const v of [5.35, 5.65]) ontop(y > 1.5 ? 'cardboard_box' : 'home_wicker_basket_03', 0.5, v, 90, L, y); dec('laundry_cart', 1.3, 5.25, 0, L); dec('jsch_poster_2', 1.6, 5.07, 180, L, { y: 1.5 }); dec('wheelchair', 0.3, 6.35, 90, L);
  lino(4, 5, 8, 8, L, 0xf6eee6, 'marble_light'); box(6, L + 0.02, 6.4, 5.4, 0.02, 3.6, U('CarpetPlain1a'), 0xc88aa8, { gain: 1.5, uv: 1.75 });   // the cosmetic wing: marble, a rose carpet
  B('exec_desk', 6, 7, 0, L); dec('exec_chair', 6.5, 7.75, 0, L); for (const q of [[5.45, 6.15, 90], [5.45, 6.65, 90]]) dec('egg_chair', q[0], q[1], q[2], L, { color: 0xd86a94 }); B('egg_chair', 4, 6, 90, L, { color: 0xd86a94 }); dec('tulip_table', 5.9, 6.4, 0, L); ontop('home_vase_05', 5.9, 6.4, 0, L, 0.74);
  dec('office_plant', 7.75, 5.3, 0, L); dec('office_plant', 4.3, 7.6, 0, L); B('therapy_chaise', 7, 6, 270, L); dec('surgical_lamp', 7.5, 6.5, 90, L, { y: 2.15 }); dec('makeup_vanity', 4.2, 5.35, 90, L); dec('cheval_mirror', 5.3, 7.75, 0, L); dec('marble_bust', 4.95, 7.8, 0, L);
  for (const [v, w] of [[5.62, 'BEFORE'], [6.12, 'AFTER'], [6.75, 'BEFORE'], [7.25, 'AFTER']]) { dec('painting_portrait', 7.94, v, 270, L, { y: 1.75 }); sign(w, 7.93, v, L + 1.02, 0.9, 0.2, 270, '#8a5a7a', '#fbf1f6', 'sans'); }
  dec('painting_landscape', 7.6, 7.92, 0, L, { y: 1.8 });
  sign('COSMETIC SURGERY · NO WAITING', 6, 7.9, L + 2.75, 5.0, 0.45, 180, '#8a5a7a', '#fbf1f6', 'sans');
  friend('plastic surgeon', 7.25, 7.3, 0, L, 'male', 'PLASTIC SURGEON');   // mondo 12-01: yes, he works the cosmetic wing
  stop(3, 4, L); stop(2, 2.4, L); stop(4, 1.5, L); stop(6.5, 2.5, L); stop(2, 6, L); stop(6, 6, L); stop(7.5, 4.5, L);
}
/* ── FLOOR 3 (10.5 m): WARDS ── */
{ const L = LEVELS[2]; R.lvl = L;
  wall('u', 3, 2, 8, IN(L, { doors: [[2.5, LEAF], [5.5, LEAF]] })); wall('v', 3, 0, 3, IN(L));
  /* the pharmacy (u 0..3): the pack's counters with a grille over them, the medicine in cabinets and on shelves to the ceiling */
  lino(0, 0, 3, 3, L, 0xc8e0b0); counters(0, 3, 1.6, 180, L); for (let k = 0; k <= 16; k++) box(0.06 + k * 0.18, L + 1.16, 1.6, 0.03, 1.4, 0.03, METAL, 0x9aa0a6); box(1.5, L + 2.56, 1.6, 10.2, 0.12, 0.14, WOOD, 0xc89a68, { gain: 1.5 });
  R.lvl = L; for (const u of [0, 1, 2]) { R.block[sq(u, 0)] = 'medicine'; } for (let k = 0; k < 6; k++) { const u = 0.25 + k * 0.5; dec(k % 2 ? 'psx_shelf_mp_5_4' : 'psx_display_cabinet_mp_2_4', u, 0.12, 180, L); for (let j = 0; j < 4; j++) for (const y of (k % 2 ? [0.35, 0.78, 1.2] : [2.1])) ontop(['psx_pills_bottle_1', 'psx_pills_bottle_2', 'home_plastic_white_small_bottle_01', 'home_plastic_blue_bottle_cream_01'][(j + k) % 4], u - 0.12 + j * 0.08, 0.13, j * 30, L, y); }
  dec('specimen_shelf', 0.13, 0.7, 90, L); dec('specimen_shelf', 2.87, 0.7, 270, L); dec('library_ladder', 1.5, 0.35, 0, L);
  for (const q of [[0.5, 'cash_register', 1.16], [1.5, 'home_pc_monitor_02', 1.16], [2.5, 'cash_register', 1.16]]) ontop(q[1], q[0], 1.62, 180, L, q[2]); for (const u of [0.8, 1.15, 1.9, 2.2, 2.75]) ontop(u < 1.5 ? 'psx_pills_bottle_1' : 'psx_pills_bottle_2', u, 1.6, 0, L, 1.16); for (const u of [0.5, 1.5, 2.5]) dec('office_chair', u, 1.2, 180, L);
  sign('PHARMACY', 1.5, 1.68, L + 2.98, 3, 0.5, 0, '#ffffff', '#2a9a64', 'sans'); for (const u of [0.25, 0.5, 0.75]) dec('molded_chair', u, 2.84, 0, L); dec('brochure_rack', 1.3, 2.94, 0, L); dec('potted_plant', 0.2, 2.2, 0, L); dec('jsch_poster_4', 0.5, 2.93, 0, L, { y: 1.6 }); dec('now_serving_sign', 2.93, 2.4, 270, L, { y: 2.2 }); dec('number_dispenser', 2.82, 1.95, 270, L);
  /* ward A (u 3..8): beds in two rows */
  for (let u = 3; u < 8; u++) { B('hospital_bed', u, 0, 90, L); dec('psx_bedside_table_1', u + 0.85, 0.3, 180, L); }
  for (const u of [3, 4, 6, 7]) { B('hospital_bed', u, 2, 270, L); dec('iv_stand', u + 0.2, 2.75, 0, L); }
  for (let u = 3; u < 8; u++) { dec('psx_monitoring_screen_mp_1', u + 0.5, 0.1, 180, L, { y: 1.35 }); dec('iv_stand', u + 0.2, 0.25, 0, L); dec('molded_chair', u + 0.85, 0.75, 200, L); if (u % 2) dec('home_vase_0' + (1 + u % 6), u + 0.85, 0.3, 0, L, { y: 0.55 });
      if (u > 3) for (const v of [0.5, 2.55]) { box(u, L + 2.35, v, 0.05, 0.05, 3.1, ALU, 0xe8ecee); const n = (u + (v > 1 ? 1 : 0)) % 2 ? 5 : 11; for (let k = 0; k < n; k++) box(u + (k % 2 ? 0.012 : -0.012), L + 0.25, v - 0.42 + k * 0.08 * (v > 1 ? 0.9 : 1), 0.05, 2.1, 0.28, null, k % 2 ? 0x6aa8c8 : 0x7dbad8); } }
  dec('tube_tv', 5.5, 2.9, 0, L, { y: 2.0 }); dec('mop_bucket', 3.2, 1.25, 0, L); dec('steel_table', 6.2, 1.45, 90, L); dec('meshy_syringe', 6.2, 1.45, 30, L, { y: 0.78 }); dec('clipboard_flat', 6.3, 1.4, 0, L, { y: 0.78 });
  dec('laundry_cart', 7.5, 3.3, 90, L); dec('wheelchair', 7.7, 4.5, 270, L); for (const u of [3.4, 3.65, 3.9]) dec('molded_chair', u, 3.2, 180, L); dec('jsch_notice_4', 3.65, 3.06, 180, L, { y: 1.5 }); dec('jsch_poster_1', 6.8, 3.06, 180, L, { y: 1.5 }); dec('drinking_fountain', 3.6, 4.86, 0, L); dec('potted_plant', 5.9, 4.82, 0, L); dec('home_pin_board_01', 4.2, 4.94, 0, L, { y: 1.45 }); dec('meshy_fire_extinguisher', 6.3, 3.1, 180, L);
  [[2.5, 'PHARMACY'], [5.5, 'WARD A']].forEach(q => plate(q[1], q[0], 3.05, L, 0)); [[2.5, 'WARD B'], [5.0, 'DAY ROOM'], [7.0, 'TEACHING']].forEach(q => plate(q[1], q[0], 4.95, L, 180));
  /* south: ward B (u 0..4), the day room (u 4..6), the teaching room (u 6..8) */
  wall('u', 5, 2, 8, IN(L, { doors: [[2.5, LEAF], [5.0, LEAF], [7.0, LEAF]] })); wall('v', 4, 5, 8, IN(L)); wall('v', 6, 5, 8, IN(L));
  for (const u of [0, 1, 2, 3]) bay(u, -1, L, { side: u > 0, shut: u === 2, cloth: [0xd8b45a, 0xe6c878], vase: u === 0 ? 2 : u === 3 ? 6 : 0, bin: u === 1 });
  desk(3, 5, L, -1); B('laundry_cart', 0, 5, 90, L); dec('home_wicker_basket_01', 1.2, 5.2, 0, L); dec('wheelchair', 0.3, 6.35, 90, L); dec('jsch_poster_3', 1.5, 5.07, 180, L, { y: 1.5 });
  /* the day room: the television, the armchairs, the chess table, the books */
  lino(4, 5, 6, 8, L, 0xb08850, U('WoodFlooring1a'), 1.6); dec('rug_round', 5.0, 6.6, 0, L); B('psx_tv_table_1', 4, 6, 90, L); ontop('home_tv_03', 4.5, 6.5, 90, L, 0.74); dec('psx_armchair_1', 5.55, 6.3, 270, L); dec('psx_armchair_2', 5.55, 6.75, 270, L);
  B('west_table', 4, 7, 0, L); ontop('chess_board', 4.5, 7.5, 0, L, 0.8); for (const [d, f] of [[4.18, 90], [4.82, 270]]) dec('west_chair', d, 7.5, f, L); B('west_bookcase', 5, 7, 0, L); dec('home_floor_lamp_02', 5.85, 7.1, 0, L); dec('potted_plant', 4.2, 5.35, 0, L); dec('card_catalog', 5.88, 5.7, 270, L); ontop('home_radio_01', 5.88, 5.7, 270, L, 1.3); dec('painting_seascape', 4.09, 5.95, 90, L, { y: 1.8 }); dec('painting_landscape', 5.93, 6.55, 270, L, { y: 1.8 }); 
  /* the teaching room: the board, the podium, the desks in rows, the bones */
  lino(6, 5, 8, 8, L, 0xd0c8e0); dec('jsch_board', 7.93, 6.6, 270, L, { y: 1.0 }); for (const v of [6.15, 6.75]) for (const u of [6.3, 6.65]) dec('jsch_desk_set', u, v, 90, L); dec('jsch_desk_set', 6.3, 7.35, 90, L); B('jsch_podium', 7, 6, 270, L); B('anatomy_skeleton', 7, 7, 315, L); dec('overhead_projector', 7.15, 7.25, 90, L); B('jsch_cabinet', 6, 7, 0, L); 
  for (const [k, v] of [['jsch_poster_5', 5.6], ['jsch_poster_6', 7.6]]) dec(k, 6.09, v, 90, L, { y: 1.5 }); dec('microscope', 7.86, 5.5, 270, L, { y: 0.95 }); dec('gate_cupboard', 7.88, 5.5, 270, L);
  stop(3, 4, L); stop(2.5, 2.5, L); stop(5.5, 1.5, L); stop(2, 6, L); stop(5, 6.3, L); stop(7, 5.7, L);
}
/* ── FLOOR 4 (15.75 m): THE NIGHT WARD ── always 3 AM: the lights that work are few, the beds are empty, the door is in the cupboard */
{ const L = LEVELS[3], F = FLOORS[3]; R.lvl = L;
  /* the lights: the hall's panels every other one dead, the rooms' few, the nurse's desk lamp (the one real light) */
  for (const q of [[3, 4, 'off'], [4, 4, 'on'], [5, 4, 'off'], [6, 4, 'on'], [7, 4, 'off'], [1.5, 1.5, 'off'], [3.5, 1.5, 'on'], [6.5, 1.5, 'off'], [1.5, 6.5, 'on'], [6.5, 6.5, 'off']]) R.props.push({ key: 'psx_ceiling_lamp_4_' + q[2], x: X(q[0]), z: Z(q[1]), ceil: true, y: r2(L + CH - 0.02) });
  wall('u', 3, 2, 8, IN(L, { tint: F.wall, doors: [[2.5, LEAF], [6.5, LEAF]] })); wall('v', 5, 0, 3, IN(L, { tint: F.wall }));
  for (const q of [[2, 3, 8, 5], [0, 0, 5, 3], [5, 0, 8, 3], [0, 5, 3, 8], [3, 5, 5, 8], [5, 5, 6.3, 8]]) lino(q[0], q[1], q[2], q[3], L, 0x5c6880, null, 1);   // the night's own floor over the mosaic deck
  /* THE WARD (u 0..5): eight beds, every one empty; a drip beside each still stands */
  for (let u = 0; u < 5; u++) { B('hospital_bed', u, 0, 90, L); dec('iv_stand', u + 0.85, 0.35, 0, L); }
  for (const u of [0, 1, 3, 4]) { B('hospital_bed', u, 2, 270, L); dec('psx_bedside_table_1', u + 0.85, 2.7, 0, L); }
  dec('psx_monitoring_screen_mp_1', 0.2, 0.12, 180, L, { y: 1.5 }); dec('psx_monitoring_screen_mp_1', 3.2, 0.12, 180, L, { y: 1.5 });
  /* the ward since: dead sets, papers, a chair on its side of the room, dust sheets over nothing */
  for (const u of [1.2, 2.2, 4.2]) dec('psx_monitoring_screen_mp_1', u, 0.12, 180, L, { y: 1.5 }); for (let u = 1; u < 5; u++) for (const v of [0.5, 2.55]) { box(u, L + 2.35, v, 0.05, 0.05, 3.1, ALU, 0x7a8290); for (let k = 0; k < ((u + (v > 1 ? 1 : 0)) % 3 === 0 ? 2 : 5); k++) box(u + (k % 2 ? 0.012 : -0.012), L + 0.25, v - 0.42 + k * 0.08, 0.05, 2.1, 0.28, null, k % 2 ? 0x5a6a80 : 0x66768c); }
  for (const q of [[1.4, 1.5, 30], [3.6, 1.3, 200], [2.9, 1.8, 75]]) dec('papers_a', q[0], q[1], q[2], L, { y: 0.02 }); dec('wheelchair', 2.4, 0.5 + 1.3, 215, L); dec('molded_chair', 0.4, 1.5, 100, L); dec('floor_stain', 4.4, 1.5, 0, L);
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
  dec('laundry_cart', 3.5, 7.4, 0, L); B('con_rusty_metal_gray_shelving', 4, 7, 0, L); for (const y of [0.45, 1.05, 1.65]) ontop('home_wicker_basket_03', 4.4 + y * 0.12, 7.5, 0, L, y); dec('home_wicker_basket_02', 3.2, 6.9, 0, L); dec('home_iron_board', 4.75, 6.6, 90, L);
  B('eeg_rack', 0, 5, 90, L); dec('server_rack', 0.14, 6.35, 90, L); dec('tube_tv', 2.0, 5.3, 180, L); dec('psx_armchair_2', 2.4, 7.2, 300, L); dec('cardboard_boxes', 0.25, 7.75, 15, L); dec('jsch_poster_1', 0.09, 6.9, 90, L, { y: 1.5 }); dec('home_teddy_bear', 1.3, 6.85, 160, L);
  B('con_rusty_metal_gray_shelving', 5, 5, 90, L); B('con_rusty_metal_gray_shelving', 5, 7, 90, L); B('cardboard_boxes', 5, 6, 40, L); dec('con_clean_metal_gray_shelving', 7.85, 5.9, 270, L); dec('mop_bucket', 7.2, 5.3, 0, L); dec('meshy_mop', 7.6, 5.15, 0, L); dec('cardboard_boxes', 7.75, 6.5, 20, L); for (const y of [0.45, 1.05]) { ontop('cardboard_box', 5.45, 5.4, 10, L, y); ontop('psx_bandage_mp_1', 5.45, 7.6, 10, L, y); } dec('psx_bandage_mp_1', 5.5, 6.3, 0, L, { y: 1.2 });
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
{ const S = require('./docs/interiors/sign-looks.js'); S.dress(R.P, S.LOOKS.hospital); }   // THE SIGN LOOKS (2026-12-25): each sign its own typeface, material and frame
const rows = R.F.concat([{ k: 'arch', id: 'hospital:in', x: 0, z: 0, y: 0, parts: R.P }]);
if (R.inner.length) rows.push({ k: 'texbuilding', id: 'hospital:doors', x: 0, z: 0, w: 2, d: 2, rot: 0, storeys: 1, skin: false, doorsOnly: true, leaf: LEAF, inner: R.inner });
{ const VC = [-299.25, 89.25], DOWN = 17.5, cr = JSON.parse(vm.runInContext('JSON.stringify(DOOR_HQ.rooms.' + CITY + '.terrain.features)', D)); let nv = 0, cut = 0;
  cr.forEach(f => { if (f.k !== 'arch' || typeof f.x !== 'number' || typeof f.y !== 'number' || /P01-07-B1/.test(f.id)) return; if (Math.max(Math.abs(f.x - VC[0]), Math.abs(f.z - VC[1])) > 90) return;
      const r = JSON.parse(JSON.stringify(f)); r.x = r2(f.x - VC[0]); r.z = r2(f.z - VC[1]); r.y = r2(f.y - DOWN); r.id = 'hospital:view:' + (f.id || nv);
      /* the floors in here are bigger than the clinic outside: a neighbour whose drawing reaches into them is left out */
      const a = -(r.rot || 0) * Math.PI / 180, far = p => { const q = p.p || [0, 0, 0], h = p.size ? Math.hypot(p.size[0], p.size[2] || 0) / 2 : (p.r || 0), x = r.x + q[0] * Math.cos(a) - q[2] * Math.sin(a), z = r.z + q[0] * Math.sin(a) + q[2] * Math.cos(a); return Math.max(Math.abs(x), Math.abs(z)) - h > 14.6 || (Math.abs(x) - (p.size ? p.size[0] / 2 : h) > 14.6) || (Math.abs(z) - (p.size ? p.size[2] / 2 : h) > 14.6); };
      if (!(r.parts || []).every(far)) { cut++; return; } rows.push(r); nv++; });
  rows.push({ k: 'arch', id: 'hospital:view:ground', x: 0, z: 0, y: 0, parts: [{ s: 'box', p: [0, r2(12.25 - DOWN - 0.4), 0], size: [600, 0.4, 600], key: 'grass_2', tint: 0xb8c8a0, uv: 3.5 }, { s: 'box', p: [0, r2(12.25 - DOWN), 0], size: [44, 0.05, 600], key: U('ConcreteSidewalk1a'), tint: 0xd8d4c8, uv: 3.5 }] }); console.log('view rows', nv, 'left out (they reach into the floors)', cut); }
/* THE DOOR LANES are read in plan by the renderer (a door on Floor 1 emptied the same spot on every floor over it: the boxing ring was gone): this room's ways are walked below, floor by floor */
R.props.forEach(q => { const c = CAT[q.key]; if (c && c.foot > 0 && !c.wall && !q.ceil && !q.noBlock) q.lane = false; });
const SKYV = vm.runInContext('JSON.stringify(DOOR_HQ.rooms.' + CITY + '.shell.sky)', D);
const M = [];
M.push("        /* HOSPITAL-BEGIN — NEW HAVEN HOSPITAL, ITS FLOORS (2026-12-01): written by `node bake-hospital.js` (mondo's OK on the plan). Never hand-edit between the markers; edit the tool and rerun. */");
M.push('        ' + ID + ': {');
["label: 'DISASTER CITY · NEW HAVEN HOSPITAL',", "sub: 'EMERGENCY · SURGERY · WARDS · THE NIGHT WARD',", "kind: 'box', site: 'prebuilt_downtown', part: 'hospital',",
 "shell: {", "    w: " + W + ", d: " + DD + ", h: 24, wallH: 24, dadoH: 1.2, open: true, edge: 'open', matte: true,",
 "    floor: '" + LINO + "', wall: '" + PLASTER + "', dado: 'urban:TileGeneric1a', trim: 'metal', ceiling: 'ceiling', apron: 'urban_street', skirt: 'concrete',",
 "    apronColor: 0x202428, floorColor: 0xffffff, wallColor: 0xf4f6f5, dadoColor: 0xdcd8d0, ceilColor: 0xf6f4ee,",
 "    pipes: false, strips: false, lights: [], sunShadow: false,",
 "    mood: { light: 0xf2faff, ambient: 0.72 },", "    sky: " + J(JSON.parse(SKYV)) + ",",
 "    plate: { x: " + R.spawn.x + ", z: 0, y: 3.4 },", "},",
 "parti: 'Four hospital floors stacked on 8 x 8 squares over New Haven’s clinic: Emergency, Surgery, Wards, the Night Ward; the lift core on the west side is the only way between floors.',",
 "liftStops: " + J(STOPS) + ",   // THE LIFT (map.js): the panel's buttons, G first; a stop in this room is a hop with no loading",
].forEach(l => M.push('            ' + l));
M.push('            floorsAt: ' + J({ y: LEVELS, x0: -14, z0: -14, x1: 14, z1: 14 }) + ',');   // THE FLOORS APART (three-renderer.js): only the walker's floor draws its furniture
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
