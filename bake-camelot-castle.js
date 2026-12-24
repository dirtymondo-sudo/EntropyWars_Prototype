#!/usr/bin/env node
/* bake-camelot-castle.js — CAMELOT CASTLE, ONE STACKED BUILDING (2026-11-15, mondo on docs/plans/camelot/camelot_castle_stacked_plan.png:
   "can we make the 3 rooms stacked like part of the same building, but the castle can be its own loading screen" + "real architecture/floor
   plan"; his answers: "1) yes", "do all 3 floors, not just 2", the sky castle is NOT in this room and waits).
   Writes ONE room, `site_prebuilt_camelot_palace` (site prebuilt_camelot, part `palace`), into data.js between CAMELOT-PALACE-BEGIN / END.
   `--dry-run` prints the counts and the walk check. Never hand-edit between the markers.
   The room is the palace's own footprint, 30 x 12 squares of 3.5 m (wings 0-8 and 22-30, the Keep 8-22). Squares are (u west to east,
   v north to south). SIX LEVELS, 7 m apart: the UNDERCROFT 0 · FLOOR 0 at 7 (the upper court's level, every way out) · FLOOR 1 at 14 ·
   FLOOR 2 at 21 · FLOOR 3 at 28 · THE BATTLEMENTS at 35.
   HOW IT STANDS (the engine's rules, learnt on the Desert's insides, bake-desert-insides.js, whose kit this tool carries):
   - the FIELD (one height a point) is the Undercroft's floor at 0, and solid stone at 7 wherever nothing lies under floor 0 (`plateau`
     rows: the stair range, the portal's sill, the cellar stairs' heads). Every floor over a walked room is a `bridge` slab (`R.deck`);
     two slabs, or a slab and solid ground, OVERLAP by 0.5 m (a slab is read 0.12 m in from its edge: a bare seam is a crack to fall in).
   - a stair is a `ramp` on the field: NO stair can stand over another, or over a walked room. So THE GREAT STAIR is one straight climb
     east along the north wall (floor 0 > 1 > 2 > 3, a landing a floor), then back west up to the Battlements; the two cellar stairs
     are in the wings. A flight ARRIVES 0.4 m into its landing and LEAVES from 0.5 m under the landing it starts on.
   - a prop / a native on a floor carries `y` = that floor's height (a `y` under 1 would stand it on the field, in the cellar).
   Notes: docs/notes/areas-complexes.md "CAMELOT CASTLE, ONE STACKED BUILDING". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), C = 3.5, T = 0.3, DW = 1.75, DH = 2.2;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData();
const CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
/* THE LINES (2026-11-22): the natives' lines and the room's lines came from the three old rooms (keep, dungeon, ward). The keep and the dungeon are deleted
   now, so once an old room is gone its lines are read from where they live today: this room's own rows in data.js (a native by its race and its spot). */
const OLDN = JSON.parse(vm.runInContext('JSON.stringify(["keep", "dungeon", "ward"].map(k => DOOR_HQ.rooms["site_prebuilt_camelot_" + k]).map(r => r ? ({ n: r.npcSpots, l: r.lines }) : null))', D));
const PREV = (() => { const t = fs.readFileSync(path.join(REPO, 'data.js'), 'utf8'), a = t.indexOf('/* CAMELOT-PALACE-BEGIN'), b = t.indexOf('/* CAMELOT-PALACE-END */'); if (a < 0 || b < 0) return null;   // (the rows as WRITTEN: the loaded room's natives are fewer, the game sorts them at load)
    const blk = t.slice(a, b), row = k => { const m = blk.match(new RegExp('^\\s*' + k + ': (\\[.*\\]),\\s*(?:spawn: .*)?$', 'm')); return m ? vm.runInNewContext('(' + m[1] + ')') : []; };
    return { n: row('npcSpots'), l: row('lines') }; })();
const say = (i, race, k) => { if (!OLDN[i]) return undefined; const n = OLDN[i].n.filter(n => n.race === race)[k || 0]; return n ? n.say : undefined; };
const sayAt = n => { const m = PREV && PREV.n.find(p => p.race === n.race && Math.abs(p.x - n.x) < 0.02 && Math.abs(p.z - n.z) < 0.02 && (p.y || 0) === (n.y || 0)); return m ? m.say : undefined; };
const U = n => 'urban:' + n, GLS = U('GlassWindowTall1a'), SLATE = U('MetalRoofTiles1a'), WALL = 'castle_wall', PLK = 'wood_planks', WOOD = 'wood';

/* ── THE KIT: one room on its squares ── */
function mk(NU, NV, pre) {
    const W = NU * C, Dd = NV * C, X = u => r2(-W / 2 + u * C), Z = v => r2(-Dd / 2 + v * C);
    const R = { NU, NV, W, D: Dd, X, Z, F: [], P: [], props: [], doors: [], npc: [], inner: [], block: {}, free: {}, must: [] };
    const sq = (u, v) => Math.floor(u) + ',' + Math.floor(v) + '@' + (R.lvl || 0); R.sq = sq;   // (a square is free or taken a FLOOR: R.lvl is the floor being built)
    /* a wall on a square line. axis 'u' = it runs west-east on the line v = at; 'v' = north-south on the line u = at; from a to b (squares).
       o: h (its height), y0 (its foot: an upper floor's wall hangs over the walker below), key / tint, glass, doors [[middle, leaf, double]]
       (leaf 'none' = the bare doorway), gaps [[from, to]] (a plain opening, whole squares), draw: false (walked only), walk: false (drawn only) */
    R.walls = [];
    R.wall = (axis, at, a, b, o) => { o = o || {}; if (o.draw !== false) R.walls.push({ axis, at, a, b, y0: (o.base || 0) + (o.y0 || 0), h: o.h || 3.5, doors: (o.doors || []).map(d => d[0]), gaps: o.gaps || [] }); const h = o.h || 3.5, y0 = o.y0 || 0, base = o.base || 0;
        const seg = (s0, s1) => { if (s1 - s0 < 0.02) return; const m = (s0 + s1) / 2, L = (s1 - s0) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m);
            if (o.draw !== false) { const p = { s: 'box', p: [px, r2(base + y0), pz], size: axis === 'u' ? [r2(L), h, T] : [T, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glass) { p.kind = 'glass'; p.uv = 7; } R.P.push(p); }
            if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: pz, x1: r2(X(s1) - e), z1: pz } : { x0: px, z0: r2(Z(s0) + e), x1: px, z1: r2(Z(s1) - e) }, { t: T, ghost: true, rail: false });
                row.h = h; row.y = r2(base + y0 + h); if (y0 > 0) row.y0 = r2(base + y0); R.F.push(row); } };   // `y` = its top, `y0` = an upper floor wall's own foot (absolute: a stair under the line never lifts it)
        const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
        let cur = a;
        cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
            const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), yb = r2(base + y0), fr = o.frame != null ? o.frame : 0x3a3d42;
            if (h > DH + 0.05) { const p = { s: 'box', p: [px, r2(yb + DH), pz], size: axis === 'u' ? [DW, r2(h - DH), T] : [T, r2(h - DH), DW], uv: [3.5, 1.75], under: true }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glass) { p.kind = 'glass'; p.uv = 7; } R.P.push(p); }
            [-1, 1].forEach(sd => R.P.push({ s: 'box', p: axis === 'u' ? [r2(px + sd * (DW / 2 + 0.06)), yb, pz] : [px, yb, r2(pz + sd * (DW / 2 + 0.06))], size: axis === 'u' ? [0.12, DH + 0.1, T + 0.08] : [T + 0.08, DH + 0.1, 0.12], tint: fr }));
            R.P.push({ s: 'box', p: [px, r2(yb + DH), pz], size: axis === 'u' ? [DW + 0.24, 0.12, T + 0.08] : [T + 0.08, 0.12, DW + 0.24], tint: fr });
            if (c.d[1] && c.d[1] !== 'none') { const r = { x: px, z: pz, rot: axis === 'u' ? 0 : 90, w: DW - 0.2, leaf: c.d[1] }; if (c.d[2]) r.double = true; if (yb > 0) r.y = yb; R.inner.push(r); }
            /* the squares either side of a doorway stay clear of blockers */
            if (axis === 'u') { R.must.push(sq(m, at - 0.5), sq(m, at + 0.5)); } else { R.must.push(sq(at - 0.5, m), sq(at + 0.5, m)); } });
        seg(cur, b); };
    /* a drawn slab (a ceiling, a roof of a low room): squares u0..u1 x v0..v1, its underside at y */
    R.ceil = (u0, v0, u1, v1, y, key, tint) => { const p = { s: 'box', p: [X((u0 + u1) / 2), y, Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), 0.14, r2((v1 - v0) * C)], under: true, uv: 3.5 }; if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); };
    /* an upper floor over walked ground: a slab the walker stands on (a bridge row), whole squares */
    R.deck = (u0, v0, u1, v1, y, key) => { const ew = (u1 - u0) >= (v1 - v0);
        R.F.push(ew ? { k: 'bridge', x0: X(u0), z0: Z((v0 + v1) / 2), x1: X(u1), z1: Z((v0 + v1) / 2), w: r2((v1 - v0) * C), y, key, rails: false, plain: true }
                    : { k: 'bridge', x0: X((u0 + u1) / 2), z0: Z(v0), x1: X((u0 + u1) / 2), z1: Z(v1), w: r2((u1 - u0) * C), y, key, rails: false, plain: true }); };
    /* a guard rail on an upper floor's edge: posts + two bars, and a low wall nobody on the floor walks through (the walker below passes under) */
    R.guard = (axis, at, a, b, y, tint) => { const m = (a + b) / 2, L = (b - a) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), tn = tint != null ? tint : 0x4a4f56;
        for (const yy of [0.55, 1.05]) R.P.push({ s: 'box', p: [px, r2(y + yy), pz], size: axis === 'u' ? [r2(L), 0.06, 0.06] : [0.06, 0.06, r2(L)], tint: tn });
        for (let s = a; s <= b + 0.001; s += 0.5) R.P.push({ s: 'box', p: axis === 'u' ? [X(s), y, pz] : [px, y, Z(s)], size: [0.07, 1.08, 0.07], tint: tn });
        R.F.push(Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(a) + 0.15), z0: pz, x1: r2(X(b) - 0.15), z1: pz } : { x0: px, z0: r2(Z(a) + 0.15), x1: px, z1: r2(Z(b) - 0.15) }, { t: T, ghost: true, rail: false, y: r2(y + 1.1), y0: y })); };
    /* a flight of stairs, whole squares wide: from the middle of edge (u0, v0) up to (u1, v1); the head runs 0.4 m into the floor it meets */
    R.stair = (u0, v0, u1, v1, w, h0, h1, model) => { const dx = Math.sign(u1 - u0), dz = Math.sign(v1 - v0);
        R.F.push({ k: 'ramp', x0: X(u0), z0: Z(v0), x1: r2(X(u1) + dx * 0.4), z1: r2(Z(v1) + dz * 0.4), w: r2(w * C), h0, h1, stairs: true, model: model || 'steel', edge: 0.15 });
        for (let u = Math.min(u0, u1); u < Math.max(u0, u1) || u === u0 && u === u1; u++) { for (let v = Math.min(v0, v1); v < Math.max(v0, v1) || v === v0 && v === v1; v++) { R.block[sq(u, v)] = 'stair'; if (v0 === v1) break; } if (u0 === u1) break; } };
    /* a model. `B` = it blocks: it stands on the middle of square (u, v) (whole numbers) or fills nu x nv squares from it; decor takes any spot */
    R.B = (key, u, v, face, x) => { const nu = (x && x.nu) || 1, nv = (x && x.nv) || 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) R.block[sq(u + i, v + j)] = key;
        const o = Object.assign({ key, x: X(u + nu / 2), z: Z(v + nv / 2) }, face != null ? { face } : {}, x || {}); delete o.nu; delete o.nv; R.props.push(o); return o; };
    /* (a catalogue WALL piece stands free at its spot: its `y` is its mount height on the wall beside it) */
    R.dec = (key, u, v, face, x) => { const o = Object.assign({ key, x: X(u), z: Z(v) }, face != null ? { face } : {}, x || {}); if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } R.props.push(o); return o; };
    /* a bulb under a ceiling at y (a real light: three-renderer.js HQ_PROP_LIGHT_MAX = 10 a room, so at most eight of these) */
    R.bulb = (u, v, y) => R.props.push({ key: 'bare_bulb', x: X(u), z: Z(v), ceil: true, y });
    R.who = (race, u, v, face, say) => { const n = { x: X(u), z: Z(v), face: face || 0, race }; if (say) n.say = say; R.npc.push(n); R.block[sq(u, v)] = R.block[sq(u, v)] || null; };
    R.lamp = (u, v, y) => R.P.push({ s: 'box', p: [X(u), r2(y - 0.5), Z(v)], size: [0.04, 0.5, 0.04], tint: 0x2a2c30 }, { s: 'cyl', p: [X(u), r2(y - 0.72), Z(v)], r: 0.42, r2: 0.16, h: 0.22, seg: 10, tint: 0x2a2c30 }, { s: 'cyl', p: [X(u), r2(y - 0.78), Z(v)], r: 0.3, h: 0.06, seg: 10, tint: 0xfff4d8, glow: 1 });
    R.sign = (words, u, v, y, w, h, ry, fg, bg, font) => R.P.push({ s: 'quad', p: [X(u), y, Z(v)], size: [w, h], ry: ry || 0, key: 'txt:' + words + '|' + (fg || '#f0f0f0') + '|' + (bg || '') + '|' + r2(w / h) + '||' + (font || 'stencil'), uv: 'fit', kind: bg ? 'wall' : 'over' });
    R.box = (u, v, y, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [X(u), y, Z(v)], size: [w, h, d] }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); return p; };
    return R;
}
const check = (name, R) => { require('./docs/interiors/candles.js').dress(R.props, CAT, {}); R.props.forEach(p => { if (!CAT[p.key]) throw new Error(name + ': not in the catalogue: ' + p.key); }); R.npc.forEach(n => { if (RACES.indexOf(n.race) < 0) throw new Error(name + ': not a unit: ' + n.race); });
    const bad = R.must.filter(k => R.block[k]).map(k => R.block[k] + ' @ ' + k);
    if (process.env.INS_DUMP) { console.log(name); for (let v = 0; v < R.NV; v++) { let l = ''; for (let u = 0; u < R.NU; u++) { const k = u + ',' + v; l += R.block[k] ? (R.must.indexOf(k) >= 0 ? '!' : 'X') : R.must.indexOf(k) >= 0 ? 'o' : '.'; } console.log(l); } }
    if (bad.length) throw new Error(name + ': a blocker stands in a doorway square: ' + bad.join(' · ')); };


/* THE ROYAL BANNER (2026-11-16, mondo on the first screenshots: "wtf is this random red rectangle and yellow square. if its a flag or a
   banner it needs way more detail and thought behind it"). One banner, the same everywhere in Camelot: an iron rod with gilt finials on two
   brackets, a crimson cloth with a gold border, cut to a swallowtail at the foot; on it Arthur's arms: the gold crown over the sword in
   the stone (the blade point down in a grey stone). 11-23: the cloth is the kingdom flag's arms now (THE CLOTH below). → parts in a frame where the cloth hangs in the x plane and faces +z * nz.
   (cx, y0, cz) = the middle of its foot, w x h its size. */
function royalBanner(cx, y0, cz, w, h, nz) {
    const P = [], r = v => Math.round(v * 1000) / 1000, GO = 0xd8b050, IRON = 0x2a2c30, top = h;
    /* the rod, its finials, the two brackets back to the wall */
    P.push({ s: 'box', p: [cx, r(y0 + top), cz], size: [r(w + 0.5), 0.09, 0.09], tint: IRON }); for (const s of [-1, 1]) { P.push({ s: 'box', p: [r(cx + s * (w / 2 + 0.3)), r(y0 + top - 0.04), cz], size: [0.17, 0.17, 0.17], tint: GO }); P.push({ s: 'box', p: [r(cx + s * w * 0.3), r(y0 + top + 0.02), r(cz - nz * 0.14)], size: [0.06, 0.06, 0.3], tint: IRON }); }
    /* THE CLOTH (2026-11-23, mondo: "camelot still has those red banners that dont match the flag"): ONE sheet with the kingdom's own arms,
       his pick on the Zone Flags mock-up (the sword behind the shield, crests/cam_sword_shield.png): blue, a gold border, the red shield with the
       gold chevron, the swallowtail cut out of the picture. The renderer hangs it from the rod and lets it sway (three-renderer.js
       _hqArchFlagsOut, 'mark:banner:<flag>' = a data.js ZONE_FLAGS flag; THE ZONE FLAGS). */
    P.push({ s: 'box', p: [cx, r(y0), r(cz + nz * 0.02)], size: [r(w), r(h), 0.03], key: 'mark:banner:camelot', tint: 0xffffff, ds: true });
    return P;
}

/* ════ THE CASTLE (30 x 12) ════ */
const NU = 30, NV = 12, LU = 0, L0 = 7, L1 = 14, L2 = 21, L3 = 28, LB = 35, SH = 6.7, E = 0.14;   // SH: a storey's wall under the next slab; E: half a metre in squares (the slabs' overlap)
const R = mk(NU, NV), X = R.X, Z = R.Z;
const STONE = 0xf0ece2, STONE2 = 0xbcb6ac, PALE = 0xf6f2e8, DARK = 0xb0a898, BLUE = 0x4a6cb8, WARM = 0xf0d890, RED = 0xb02c36, GOLD = 0xd8b050, TIMBER = 0x4a3626;
const LEAF = 'leaf_shabby_wood', RED2 = 0xff7070, GREEN2 = 0x80c890, BLUE2 = 0x88a8ff, ROSE2 = 0xffa0b8, CREAM = 0xfff0d4;
/* a wall of one storey on level L (a..b squares); `m` mirrors it east as well */
const mir = (axis, at, a, b, o) => { const q = Object.assign({}, o); if (axis === 'u') { if (o.doors) q.doors = o.doors.map(d => [NU - d[0]].concat(d.slice(1))); if (o.gaps) q.gaps = o.gaps.map(g => [NU - g[1], NU - g[0]]); return ['u', at, NU - b, NU - a, q]; } return ['v', NU - at, a, b, q]; };
/* (two wall rows with the very same ends are ONE wall to the engine: a floor's wall over the same line as the floor below's would join it and
   stand from the lower one's foot to the upper one's top, shutting every doorway between. So each floor's pieces are a centimetre or two shorter.) */
function W(axis, at, a, b, L, o, both) { R.lvl = L; const q = Object.assign({ frame: TIMBER, key: WALL, tint: L === LU ? DARK : STONE, h: SH, y0: L }, o || {}), k = Math.round(L / 7) * 0.006; a = a + k; b = b - k; R.wall(axis, at, a, b, q); if (both) R.wall.apply(null, mir(axis, at, a, b, q)); }
const WW = (axis, at, a, b, L, o) => W(axis, at, a, b, L, o, true);
const deck = (u0, v0, u1, v1, y, key, both) => { R.deck(u0, v0, u1, v1, y, key); if (both) R.deck(NU - u1, v0, NU - u0, v1, y, key); };
const ceil = (u0, v0, u1, v1, y, key, tint, both) => { R.ceil(u0, v0, u1, v1, r2(y - 0.34), key, tint); if (both) R.ceil(NU - u1, v0, NU - u0, v1, r2(y - 0.34), key, tint); };
const solid = (u0, v0, u1, v1, h) => R.F.push({ k: 'plateau', x: X((u0 + u1) / 2), z: Z((v0 + v1) / 2), w: r2((u1 - u0) * C), d: r2((v1 - v0) * C), h, edge: 0.1 });
/* a flight on the field: from the line `from` up to the line `to` (squares along u) on the row whose middle is v; `leave` = it starts on a slab */
function flight(from, to, v, h0, h1, leave) { R.lvl = h0; const dir = Math.sign(to - from), sl = (h1 - h0) / (Math.abs(to - from) * C + 0.4), back = leave ? 0.5 : 0;
    R.F.push({ k: 'ramp', x0: r2(X(from) - dir * back), z0: Z(v), x1: r2(X(to) + dir * 0.4), z1: Z(v), w: C, h0: r2(h0 - back * sl), h1, stairs: true, model: 'stone', edge: 0, key: 'cobblestone', side: 'castle_wall', runner: { color: 0xa01e2c } });   // (its own sheets: a keyless flight wears the shell's green floor colour)
    for (let u = Math.min(from, to); u < Math.max(from, to); u++) R.block[R.sq(u, v)] = 'stair'; }
/* a column: drawn round, weighs a short ghost wall */
function column(u, v, L, h, r, tint) { R.P.push({ s: 'cyl', p: [X(u), L, Z(v)], r: r || 0.45, h, seg: 12, key: WALL, tint: tint != null ? tint : PALE }, { s: 'cyl', p: [X(u), L, Z(v)], r: (r || 0.45) + 0.18, h: 0.5, seg: 12, key: WALL, tint: STONE2 }, { s: 'cyl', p: [X(u), r2(L + h - 0.5), Z(v)], r: (r || 0.45) + 0.18, h: 0.5, seg: 12, key: WALL, tint: STONE2 });
    R.F.push({ k: 'wall', x0: r2(X(u) - 0.3), z0: Z(v), x1: r2(X(u) + 0.3), z1: Z(v), t: 0.7, ghost: true, rail: false, h, y: r2(L + h), y0: L > 0 ? L : undefined }); R.lvl = L; R.block[R.sq(u, v)] = R.block[R.sq(u, v)] || 'column'; }
/* a lit window on the inside face of an outer wall: axis / at as a wall's, m = its middle, `inw` = which way is indoors (+1 / -1) */
function win(axis, at, m, L, inw, h, y) { const hh = h || 3.0, yy = L + (y || 1.6), ry = axis === 'u' ? (inw > 0 ? 0 : 180) : (inw > 0 ? 270 : 90), at2 = d => axis === 'u' ? [X(m), r2(Z(at) + d * inw)] : [r2(X(at) + d * inw), Z(m)], g = at2(0.24), a = at2(0.34), s = at2(0.42);
    /* (2026-12-24) a pointed stone bay round the lit glass, a sill under it: was a bare lit pane on the wall */
    R.P.push({ s: 'box', p: [g[0], yy, g[1]], size: axis === 'u' ? [1.5, hh, 0.05] : [0.05, hh, 1.5], key: GLS, tint: 0xfff0c8, glow: 1.0, gain: 2.4 },
        { s: 'archw', p: [a[0], r2(yy - 0.3), a[1]], size: [2.3, hh + 0.75, 0.34], hole: [1.36, r2(hh * 0.66), 0], rise: r2(hh * 0.34), seg: 6, ry, faces: 'f', rim: [0.16, 0.08], tintRim: 0xfff6e4, key: WALL, tint: PALE },
        { s: 'box', p: [s[0], r2(yy - 0.42), s[1]], size: axis === 'u' ? [2.5, 0.16, 0.5] : [0.5, 0.16, 2.5], key: WALL, tint: 0xfff6e4, under: true }); }
/* THE LININGS (2026-12-24): what a room's walls wear. line(u0, v0, u1, v1, L, o) reads the walls that stand on the room's four sides (their doorways and openings left
   free) and hangs on each: a skirting, a dado of wood, the wall cloth or plaster over it, a moulding under the ceiling; and lays the floor and the ceiling.
   o: dado [height, key, tint, gain], wall [key, tint, gain, uv], floor [key, tint, gain, uv], ceil [key, tint, gain], beams (n across), skip 'nsew' (a side left bare), h (the lining's top) */
const WOODP = U('WoodGeneric1a'), COFF = U('PlasterMasonry1g'), PLAST = U('PlasterWallStucco1a'), PATT = U('CarpetPattern1a'), OAK = U('WoodFlooring1a'), MARB = U('TileMarble1a');
function line(u0, v0, u1, v1, L, o) { const top = L + (o.h || 6.3), P = (q) => R.P.push(q);
    [['n', 'u', v0, u0, u1, 1], ['s', 'u', v1, u0, u1, -1], ['w', 'v', u0, v0, v1, 1], ['e', 'v', u1, v0, v1, -1]].forEach(([sd, axis, at, a, b, inw]) => { if ((o.skip || '').indexOf(sd) >= 0) return;
        const on = R.walls.filter(w => w.axis === axis && Math.abs(w.at - at) < 0.01 && w.y0 < L + 1 && w.y0 + w.h > L + 3 && w.b > a + 0.05 && w.a < b - 0.05);
        const IN = 0.05, cuts = [a + IN, b - IN]; const solidAt = m => on.some(w => m > w.a - 0.02 && m < w.b + 0.02) && !on.some(w => w.gaps.some(g => m > g[0] && m < g[1]));
        on.forEach(w => { cuts.push(w.a, w.b); w.gaps.forEach(g => cuts.push(g[0], g[1])); w.doors.forEach(d => cuts.push(d - 0.3, d + 0.3)); });
        const cs = [...new Set(cuts.filter(c => c >= a + IN - 1e-6 && c <= b - IN + 1e-6).map(c => Math.round(c * 1000) / 1000))].sort((p, q) => p - q), segs = [];
        for (let i = 0; i < cs.length - 1; i++) { const m = (cs[i] + cs[i + 1]) / 2; if (cs[i + 1] - cs[i] < 0.02) { const pl = segs[segs.length - 1]; if (pl && Math.abs(pl[1] - cs[i]) < 0.002) pl[1] = cs[i + 1]; continue; } if (!solidAt(m)) continue; const door = on.some(w => w.doors.some(d => Math.abs(m - d) < 0.29)), l = segs[segs.length - 1];
            if (l && Math.abs(l[1] - cs[i]) < 0.002 && l[2] === door) l[1] = cs[i + 1]; else segs.push([cs[i], cs[i + 1], door]); }
        const slab = (s0, s1, y, h, key, tint, gain, uv, off, t, x) => { if (h < 0.03) return; const m = (s0 + s1) / 2, len = r2((s1 - s0) * C), d = (off + t / 2) * inw; P(Object.assign({ s: 'box', p: axis === 'u' ? [X(m), r2(y), r2(Z(at) + d)] : [r2(X(at) + d), r2(y), Z(m)], size: axis === 'u' ? [len, r2(h), t] : [t, r2(h), len], key, tint, gain, uv, uvKeep: true, glow: 0.12 }, x || {})); };
        segs.forEach(([s0, s1, door]) => { const y0 = door ? L + DH + 0.16 : L, dh = o.dado && !door ? o.dado[0] : 0;
            if (dh) { slab(s0, s1, L, dh, o.dado[1], o.dado[2], o.dado[3] || 1.8, 1.75, 0.15, 0.06);
                if (o.dado[1] === WOODP) { const len = (s1 - s0) * C, n = Math.max(1, Math.round(len / 0.875)), st = len / n, c0 = (axis === 'u' ? X(s0) : Z(s0)) + st / 2, dd = 0.24 * inw;   // the panels: a stile every 0.875 m, a rail across a tall one
                    if (n > 1) P({ s: 'box', p: axis === 'u' ? [r2(c0 + st / 2), L + 0.2, r2(Z(at) + dd)] : [r2(X(at) + dd), L + 0.2, r2(c0 + st / 2)], size: axis === 'u' ? [0.14, r2(dh - 0.2), 0.06] : [0.06, r2(dh - 0.2), 0.14], key: OAK, tint: 0xb07a48, gain: 1.8, uv: 1.75, glow: 0.12, n: n - 1, step: axis === 'u' ? [r2(st), 0, 0] : [0, 0, r2(st)] });
                    if (dh > 2) slab(s0, s1, L + dh * 0.55, 0.12, OAK, 0xb07a48, 1.8, 1.75, 0.15, 0.1); } slab(s0, s1, L + dh, 0.1, OAK, 0xb07a48, 1.8, 1.75, 0.15, 0.12, { under: true }); slab(s0, s1, L, 0.2, OAK, 0x8a5a34, 1.6, 1.75, 0.15, 0.1); }
            slab(s0, s1, y0 + dh, top - y0 - dh, o.wall[0], o.wall[1], o.wall[2] || 1.8, o.wall[3] || 3.5, 0.15, 0.03);
            slab(s0, s1, top - 0.22, 0.22, OAK, 0xb07a48, 1.8, 1.75, 0.15, 0.14, { under: true }); }); });
    const mid = [X((u0 + u1) / 2), Z((v0 + v1) / 2)], w = r2((u1 - u0) * C - 0.34), d = r2((v1 - v0) * C - 0.34);
    if (o.floor) P({ s: 'box', p: [mid[0], L + 0.012, mid[1]], size: [w, 0.02, d], key: o.floor[0], tint: o.floor[1], gain: o.floor[2] || 1.5, uv: o.floor[3] || 3.5 });
    if (o.ceil) { P({ s: 'box', p: [mid[0], L + 6.34, mid[1]], size: [w, 0.05, d], key: o.ceil[0], tint: o.ceil[1], gain: o.ceil[2] || 2.4, uv: 3.5, glow: 0.4, under: true });
        const ew = u1 - u0 > v1 - v0, n = o.beams == null ? Math.round(Math.max(u1 - u0, v1 - v0)) : o.beams; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; P({ s: 'box', p: ew ? [r2(X(u0) + t * (u1 - u0) * C), L + 6.0, mid[1]] : [mid[0], L + 6.0, r2(Z(v0) + t * (v1 - v0) * C)], size: ew ? [0.3, 0.36, d] : [w, 0.36, 0.3], key: OAK, tint: 0x9a6a40, gain: 1.8, glow: 0.15, under: true }); } } }
/* a piece with its back to the wall behind it: its whole square is taken, the piece stands against the wall, not in the square's middle */
const WB = (key, u, v, face, L, x) => { R.lvl = L; R.block[R.sq(u, v)] = key; const s = 0.23, turn = 0; dec(key, face === 90 ? u + s : face === 270 ? u + 1 - s : u + 0.5, face === 180 ? v + s : face === 0 ? v + 1 - s : v + 0.5, (face + turn) % 360, L, x); };
/* an oak table, drawn: w x d metres, on two trestle ends; it weighs a low wall */
const oakTable = (u, v, w, d, L, top) => { const q = (dx, y, dz, a, b, c, t, k, o) => R.P.push(Object.assign({ s: 'box', p: [r2(X(u) + dx), r2(L + y), r2(Z(v) + dz)], size: [a, b, c], key: k || OAK, tint: t, gain: 1.8, uv: 1.75 }, o || {}));
    q(0, 0.8, 0, w, 0.12, d, 0xc08850, null, { under: true }); for (const s of [-1, 1]) { q(s * (w / 2 - 0.45), 0, 0, 0.24, 0.8, d - 0.5, 0x8a5a34); q(s * (w / 2 - 0.45), 0, 0, 0.4, 0.1, d - 0.2, 0x8a5a34); } q(0, 0.3, 0, w - 1, 0.12, 0.14, 0x8a5a34);
    if (top) { q(0, 0.922, 0, w - 0.5, 0.012, d - 0.4, 0xf0dcb0, PLAST, { gain: 2.4 }); for (const [a, b, c, e, t] of [[-0.2, -0.1, 0.28, 0.3, 0x90a870], [0.22, 0.12, 0.34, 0.36, 0xa0b880], [0.05, 0.25, 0.5, 0.05, 0x6890c0], [-0.3, 0.2, 0.05, 0.3, 0x6890c0], [0.1, -0.15, 0.03, 0.05, 0xb02c36]]) q(a * w, 0.935, b * d, c * w * 0.7, 0.008, e * d * 0.8, t, PLAST, { gain: 2.4 }); }
    R.F.push({ k: 'wall', x0: r2(X(u) - w / 2 + 0.1), z0: Z(v), x1: r2(X(u) + w / 2 - 0.1), z1: Z(v), t: d, ghost: true, rail: false, h: 0.92, y: r2(L + 0.92), y0: L > 0 ? L : undefined }); };
/* a rug with a gold edge, drawn: whole or half squares */
const rug = (u, v, w, d, L, tint, key) => R.P.push({ s: 'box', p: [X(u), r2(L + 0.035), Z(v)], size: [r2(w * C), 0.02, r2(d * C)], key: 'px:gold', tint: 0xd8b050, gain: 1.2 }, { s: 'box', p: [X(u), r2(L + 0.04), Z(v)], size: [r2(w * C - 0.24), 0.022, r2(d * C - 0.24)], key: key || U('CarpetPattern1a'), tint, gain: 1.8, uv: 1.75 });
/* a hung cloth on a wall: gold rod, damask, the hem. side as a wall's: axis / at / middle / which way is indoors */
const cloth = (axis, at, m, inw, L, y, w, h, tint) => { const q = (d, yy, ww, hh, t, key, tn, g) => R.P.push({ s: 'box', p: axis === 'u' ? [X(m), r2(L + yy), r2(Z(at) + d * inw)] : [r2(X(at) + d * inw), r2(L + yy), Z(m)], size: axis === 'u' ? [ww, hh, t] : [t, hh, ww], key, tint: tn, gain: g, uv: 1.75, uvKeep: true, glow: 0.15 });
    q(0.25, y, w, h, 0.05, 'calm_damask', tint, 2.0); q(0.27, y, w, 0.16, 0.05, 'px:gold', 0xd8b050, 1.2); q(0.27, y + h, r2(w + 0.4), 0.09, 0.09, 'px:gold', 0xd8b050, 1.2); };
/* four posts and a cloth roof over a bed (u, v = its middle) */
const canopy = (u, v, w, d, L, tint) => { for (const a of [-1, 1]) for (const b of [-1, 1]) R.P.push({ s: 'cyl', p: [r2(X(u) + a * w / 2), L, r2(Z(v) + b * d / 2)], r: 0.09, h: 3.0, seg: 8, key: OAK, tint: 0x9a6438, gain: 1.7 }, { s: 'box', p: [r2(X(u) + a * (w / 2 + 0.02)), L + 0.5, r2(Z(v) + b * (d / 2 - 0.22))], size: [0.07, 2.4, 0.5], key: tint === RED2 ? 'calm_damask' : PATT, tint, gain: 2.0, uv: 1.75, ds: true });
    R.P.push({ s: 'box', p: [X(u), L + 2.9, Z(v)], size: [r2(w + 0.3), 0.14, r2(d + 0.3)], key: OAK, tint: 0x9a6438, gain: 1.7, under: true }, { s: 'box', p: [X(u), L + 2.55, Z(v)], size: [r2(w + 0.2), 0.36, r2(d + 0.2)], key: tint === RED2 ? 'calm_damask' : PATT, tint, gain: 2.0, uv: 1.75 }); };
/* a guard on an upper floor's edge (mondo on the Battlements: "modern metal guard rails for a fantasy castle??"): `stone` = a low wall
   under a coping, `wood` = a timber balustrade (turned balusters under a moulded rail). Either weighs a low hung wall. */
function guard(axis, at, a, b, y, kind) { const m = (a + b) / 2, L = (b - a) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), sz = (w, h, t) => axis === 'u' ? [r2(w), h, t] : [t, h, r2(w)];
    if (kind === 'wood') { R.P.push({ s: 'box', p: [px, r2(y + 0.98), pz], size: sz(L, 0.14, 0.2), key: U('WoodFlooring1a'), gain: 1.9, uv: 1.75, tint: 0xb07a48 }, { s: 'box', p: [px, r2(y + 0.08), pz], size: sz(L, 0.1, 0.16), key: U('WoodFlooring1a'), gain: 1.9, uv: 1.75, tint: 0xb07a48 });
        const n = Math.max(2, Math.round(L / 0.4)); R.P.push({ s: 'cyl', p: axis === 'u' ? [r2(X(a) + L / n / 2), r2(y + 0.18), pz] : [px, r2(y + 0.18), r2(Z(a) + L / n / 2)], r: 0.055, h: 0.8, seg: 6, key: U('WoodFlooring1a'), gain: 1.9, uv: 1.75, tint: 0xc89058, n, step: axis === 'u' ? [r2(L / n), 0, 0] : [0, 0, r2(L / n)] });
        for (let s = a; s <= b + 0.001; s += 1) R.P.push({ s: 'box', p: axis === 'u' ? [X(s), y, pz] : [px, y, Z(s)], size: [0.22, 1.2, 0.22], key: U('WoodFlooring1a'), gain: 1.9, uv: 1.75, tint: 0x9a6438 }, { s: 'box', p: axis === 'u' ? [X(s), r2(y + 1.2), pz] : [px, r2(y + 1.2), Z(s)], size: [0.3, 0.1, 0.3], key: U('WoodFlooring1a'), gain: 1.9, uv: 1.75, tint: 0x9a6438 }); }
    else { R.P.push({ s: 'box', p: [px, y, pz], size: sz(L, 0.95, 0.34), key: WALL, tint: STONE2 }, { s: 'box', p: [px, r2(y + 0.95), pz], size: sz(L + 0.1, 0.14, 0.46), key: WALL, tint: PALE }); }
    R.F.push(Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(a) + 0.15), z0: pz, x1: r2(X(b) - 0.15), z1: pz } : { x0: px, z0: r2(Z(a) + 0.15), x1: px, z1: r2(Z(b) - 0.15) }, { t: T, ghost: true, rail: false, y: r2(y + 1.1), y0: y })); }
const B = (key, u, v, face, L, x) => (R.lvl = L, 0) || R.B(key, u, v, face, Object.assign(L > 0 ? { y: L } : {}, x || {}));
const dec = (key, u, v, face, L, x) => { if (/^west_painting/.test(key)) face = (face + 180) % 360; const o = Object.assign({}, x || {}); if (L > 0) o.y = r2(L + (o.y || 0)); else if (!o.y) delete o.y; return R.dec(key, u, v, face, o); };
const who = (race, u, v, face, L, lines) => { const n = { x: X(u), z: Z(v), face: face || 0, race }; if (L > 0) n.y = L; lines = lines || sayAt(n); if (lines) n.say = lines; R.npc.push(n); };
const both = f => { f(u => u, f0 => f0, u => u); f(u => NU - u, f0 => (360 - f0) % 360, u => NU - 1 - u); };   // (m: a point's mirror, f: a facing's, ms: a square's)

/* ── THE FIELD: stone at floor 0's height wherever no cellar lies under it ── */
solid(8, 0, 22, 2, L0);                                         // under THE GREAT STAIR's range (the flights stand on it)
solid(13, 10, 17, 12, L0);                                      // the portal's sill
solid(4, 9, 8, 10, L0); solid(22, 9, 26, 10, L0);               // the cellar stairs' heads (the Servery's and the Guard Room's south strip)
/* THE GREAT STAIR: three flights east along the north wall, the fourth back west beside the last */
flight(9, 12, 0.5, L0, L1, false); flight(13, 16, 0.5, L1, L2, true); flight(17, 20, 0.5, L2, L3, true); flight(20, 17, 1.5, L3, LB, true);
/* the cellar stairs: Kitchen down to the Vaults, Guard Room down to the Cistern */
flight(1, 4, 9.5, LU, L0, false); flight(29, 26, 9.5, LU, L0, false);

/* ── THE SLABS ── */
/* floor 0 (7 m) */
deck(0, 2, 8 + E, 9, L0, 'cobblestone', true); deck(4 - E, 8.5, 8 + E, 9 + E, L0, 'cobblestone', true);
deck(8 - E, 2 - E, 22 + E, 10 + E, L0, 'marble'); deck(8 - E, 10 - E, 13 + E, 12, L0, 'marble'); deck(17 - E, 10 - E, 22 + E, 12, L0, 'marble');
/* floor 1 (14 m): the wings' upper halls, the north range, the gallery round the Throne Hall's void, the stair's landing */
deck(0, 2, 8 + E, 10, L1, PLK, true);
deck(8 - E, 1 - E, 17 + E, 2 + E, L1, 'cobblestone'); deck(8 - E, 2 - E, 22 + E, 6, L1, PLK); deck(8 - E, 10, 22 + E, 12, L1, PLK); deck(8 - E, 6 - E, 10, 10 + E, L1, PLK); deck(20, 6 - E, 22 + E, 10 + E, L1, PLK);
deck(12, 0, 13, 1 + E, L1, 'cobblestone');
/* floor 2 (21 m): the wings' roofs, the royal floor */
deck(0, 2, 8 + E, 10, L2, 'cobblestone', true);
deck(8 - E, 1 - E, 17 + E, 2 + E, L2, 'cobblestone'); deck(8 - E, 2 - E, 22 + E, 12, L2, PLK); deck(16, 0, 17, 1 + E, L2, 'cobblestone');
/* floor 3 (28 m) */
deck(8 - E, 1 - E, 17 + E, 2 + E, L3, 'cobblestone'); deck(20, 1 - E, 22, 2 + E, L3, 'cobblestone'); deck(8 - E, 2 - E, 22 + E, 12, L3, PLK); deck(20, 0, 22, 1 + E, L3, 'cobblestone');
/* the Battlements (35 m): the walk all round, the bridge walk to the Spire, the Spire Room */
deck(8, 0, 22, 1 + E, LB, 'cobblestone'); deck(8, 1 - E, 17, 2 + E, LB, 'cobblestone'); deck(20, 1 - E, 22, 2 + E, LB, 'cobblestone');
deck(8, 2 - E, 10, 12, LB, 'cobblestone'); deck(20, 2 - E, 22, 12, LB, 'cobblestone'); deck(10 - E, 10, 20 + E, 12, LB, 'cobblestone'); deck(14, 2 - E, 16, 4 + E, LB, 'cobblestone'); deck(13, 4, 17, 8, LB, PLK);
/* the ceilings you look up at (drawn): stone vaults over the cellar, timber over the halls */
ceil(0, 2, 30, 10, L0, WALL, 0x9a968e); ceil(8, 2, 22, 12, L0, WALL, 0x9a968e);
ceil(0, 2, 8, 10, L1, WOOD, 0x6a4a30, true); ceil(8, 2, 22, 4, L1, WOOD, 0x6a4a30);
ceil(0, 2, 8, 10, L2, WOOD, 0x5a3c26, true); ceil(8, 2, 22, 12, L2, WOOD, 0x5a3c26); ceil(8, 2, 22, 12, L3, WOOD, 0x6a4a30); ceil(8, 2, 22, 12, LB, WOOD, 0x5a3c26); ceil(8, 0, 22, 2, LB, WALL, 0x9a968e);

/* ── THE OUTER WALLS (one piece each from the cellar's floor to the battlements; the doorways are cut in floor 0's storey) ── */
const TALLK = { key: WALL, tint: PALE }, TALLW = { key: WALL, tint: STONE };
W('u', 0, 8, 22, 0, Object.assign({ h: LB, y0: 0 }, TALLK));                                                             // the Keep's north wall
W('u', 12, 8, 22, 0, Object.assign({ h: L0, y0: 0 }, TALLK)); W('u', 12, 8, 22, L0, Object.assign({ h: LB - L0, doors: [[15, 'none']] }, TALLK));   // its south wall, THE PORTAL
WW('v', 8, 0, 2, 0, Object.assign({ h: LB, y0: 0 }, TALLK)); WW('v', 8, 10, 12, 0, Object.assign({ h: LB, y0: 0 }, TALLK));
WW('v', 8, 2, 10, L3, Object.assign({ h: LB - L3 }, TALLK));                                                             // over the wings' roofs the Keep's side walls are outer walls again
WW('u', 2, 0, 8, 0, Object.assign({ h: L2, y0: 0 }, TALLW)); WW('v', 0, 2, 10, 0, Object.assign({ h: L2, y0: 0 }, TALLW));
WW('u', 10, 0, 8, 0, Object.assign({ h: L0, y0: 0 }, TALLW)); WW('u', 10, 0, 8, L0, Object.assign({ h: L2 - L0, doors: [[6.5, 'none']], walk: false }, TALLW));   // the wings' south walls: the kitchen door, the guard door
/* THE DOORWAYS ARE SHUT TO THE WALKER (2026-11-22, THE STRAIGHT RAISE; mondo: "no ... huge drops where there is no room to get out"): the wall is WALKED whole,
   only its picture has the doorway. The way out is the door's own leaf, half a metre inside the wall. Past the open doorway lay the room's unbuilt strip, 7 m
   down off the stair head's stone, shut in by the room's edge (find-softlocks.js: a TRAP south of each wing). */
WW('u', 10, 0, 8, L0, Object.assign({ h: L2 - L0, draw: false }, TALLW));
/* the parapets: the wings' roof walks, the Battlements (and the merlons on them) */
/* A PARAPET IS WALKED HIGHER THAN IT IS DRAWN (2026-11-22, THE STRAIGHT RAISE): drawn 1.15 m (the merlons stand on it to 2.05), walked 2.05 m, the merlons' tops.
   At 1.15 the walker's jump (1.3 m) took it onto the parapet and off the roof: 35 m down outside the Keep, 21 m down off a wing, into the room's unbuilt
   corners, shut in by the room's edge (find-softlocks.js: a TRAP north of each wing). Nobody leaves a roof walk over its parapet. */
const PAR = { h: 1.15, key: WALL, walk: false }, PARW = { h: 2.05, draw: false };
const par = (f, axis, at, a, b, L, tint) => { f(axis, at, a, b, L, Object.assign({ tint }, PAR)); f(axis, at, a, b, L, PARW); };
par(WW, 'u', 2, 0, 8, L2, STONE); par(WW, 'v', 0, 2, 10, L2, STONE); par(WW, 'u', 10, 0, 8, L2, STONE);
par(W, 'u', 0, 8, 22, LB, PALE); par(W, 'u', 12, 8, 22, LB, PALE); par(WW, 'v', 8, 0, 12, LB, PALE);
for (let u = 8.25; u < 22; u += 1) for (const v of [0, 12]) R.P.push({ s: 'box', p: [X(u), LB + 1.15, Z(v)], size: [1.6, 0.9, 0.5], key: WALL, tint: PALE });
for (let v = 0.25; v < 12; v += 1) for (const u of [8, 22]) R.P.push({ s: 'box', p: [X(u), LB + 1.15, Z(v)], size: [0.5, 0.9, 1.6], key: WALL, tint: PALE });
both((m) => { for (let u = 0.25; u < 8; u += 1) for (const v of [2, 10]) R.P.push({ s: 'box', p: [X(m(u)), L2 + 1.15, Z(v)], size: [1.6, 0.9, 0.5], key: WALL, tint: STONE }); for (let v = 2.25; v < 10; v += 1) R.P.push({ s: 'box', p: [X(m(0)), L2 + 1.15, Z(v)], size: [0.5, 0.9, 1.6], key: WALL, tint: STONE }); });

/* ── THE GREAT STAIR's range (rows 0-1 of the Keep): the wall between the flights and the stair gallery, a gap at each landing ── */
/* (a wall whose foot is over the ground HANGS, and the walker below passes under it; the engine reads the ground under the WHOLE piece, so a
   piece that runs on over a flight would stand from the ground up and shut the landings below: one piece a span, cut where the flights end) */
const V1 = [8, 9, 12, 12.12, 12.85, 13, 16, 16.12, 16.85, 17, 20, 20.16, 22], OPEN1 = { [L0]: [8, 9], [L1]: [12, 13], [L2]: [16, 17], [L3]: [20, 22] };   // (cut too where a flight's head or foot runs on under a landing)
for (const L of [L0, L1, L2, L3]) for (let i = 0; i < V1.length - 1; i++) if (!(V1[i] >= OPEN1[L][0] && V1[i + 1] <= OPEN1[L][1])) W('u', 1, V1[i], V1[i + 1], L, {});
for (const L of [L0, L1, L2]) { W('u', 2, 8, 22, L, { gaps: [[13, 17]] }); W('v', 17, 1, 2, L, {}); }
W('u', 2, 8, 22, L3, { gaps: [[13, 17], [20, 22]] }); W('v', 17, 1, 2, L3, {});
guard('u', 1, 17, 20, LB, 'stone'); guard('u', 2, 17, 20, LB, 'stone'); guard('v', 20, 1, 2, LB, 'stone');                                   // the well the last flight comes up through

/* ── THE UNDERCROFT (0 m) ── */
{ const L = LU, cell = 'leaf_cell';
  W('u', 2, 8, 22, L, {}); WW('v', 8, 2, 10, L, { doors: [[3, LEAF]] });
  WW('v', 13, 2, 4, L, { doors: [[3, LEAF]] }); W('u', 4, 8, 22, L, { doors: [[10.5, cell], [15, LEAF, 1], [19.5, LEAF]] });
  W('v', 11, 4, 10, L, { doors: [[7.5, LEAF]] }); W('v', 19, 4, 10, L, { doors: [[7.5, LEAF]] });
  W('v', 9, 4, 10, L, { doors: [[5, cell], [7, cell], [9, cell]], key: WALL }); W('u', 6, 8, 9, L, {}); W('u', 8, 8, 9, L, {});
  W('u', 10, 8, 22, L, { doors: [[10, LEAF], [20.5, LEAF]], gaps: [] }); WW('v', 13, 10, 12, L, {});
  WW('u', 9, 1, 8, L, {});                                                                                              // the cellar stair's side and the stone under its head
  /* MERLIN'S WORKSHOP: THE ORB on its plinth right under the throne, the benches, the books */
  R.P.push({ s: 'cyl', p: [X(15), 0, Z(7)], r: 1.5, h: 0.5, seg: 16, key: WALL, tint: STONE2 }, { s: 'cyl', p: [X(15), 0.5, Z(7)], r: 0.5, h: 0.9, seg: 12, key: WALL, tint: STONE2 }, { s: 'dome', p: [X(15), 1.4, Z(7)], r: 0.9, h: 1.8, seg: 16, tint: 0x9fe0ff, glow: 1 }, { s: 'dome', p: [X(15), 1.4, Z(7)], r: 1.05, h: 2.1, seg: 16, tint: 0x60b8ff, glow: 0.5, kind: 'glass' });
  for (let u = 14; u < 16; u++) for (let v = 6; v < 8; v++) R.block[R.sq(u, v)] = 'the orb';
  R.F.push({ k: 'wall', x0: r2(X(15) - 1), z0: Z(7), x1: r2(X(15) + 1), z1: Z(7), t: 2, ghost: true, rail: false, h: 2, y: 2 });
  B('cauldron', 12, 5, 0, L); WB('library_shelf_full', 11, 9, 90, L); B('library_shelf', 18, 9, 270, L); B('psx_table_large_3', 17, 5, 0, L); B('lectern', 13, 8, 180, L); B('giant_hourglass', 18, 6, 0, L); B('star_projector', 17, 8, 0, L);
  dec('crystalBall', 17.5, 5.5, 0, L, { y: 0.8 }); dec('item_potion_flask', 17.2, 5.4, 0, L, { y: 0.8 }); dec('psx_open_book_mp_1', 17.7, 5.7, 40, L, { y: 0.8 }); dec('psx_cobweb_4', 11.4, 4.4, 0, L, { y: 4 }); dec('crystal_cluster', 16.5, 9.3, 0, L);
  who('wizard', 13.5, 6.5, 100, L, say(1, 'wizard'));
  /* (2026-12-24) the workshop reads as one: two rows of squat piers, round ribs over them, books down both long walls, a potion bench, a blue rug round the Orb */
  for (const u of [12.5, 17.5]) for (const v of [5.5, 8.5]) { column(u, v, L, 5.2, 0.5, DARK); } for (const v of [5.5, 8.5]) R.P.push({ s: 'archw', p: [X(15), L, Z(v)], size: [27.6, 6.5, 0.7], hole: [16.2, 3.2, 0], rise: 3.0, seg: 12, ry: 0, faces: 'fb', rim: [0.35, 0.12], tintRim: STONE2, key: WALL, tint: DARK });
  R.P.push({ s: 'cyl', p: [X(15), 0.03, Z(7)], r: 3.6, h: 0.02, seg: 28, key: 'px:gold', tint: 0xd8b050, gain: 1.2 }, { s: 'cyl', p: [X(15), 0.035, Z(7)], r: 3.45, h: 0.022, seg: 28, key: PATT, tint: 0x6878d0, gain: 1.8, uv: 1.75 });
  for (const v of [5, 6]) for (const t of [0.25, 0.75]) dec('library_shelf_full', 11.24, v + t, 90, L, { h: 3.0 }); for (const u of [12, 13, 16]) for (const t of [0.25, 0.75]) dec('library_shelf_full', u + t, 4.24, 180, L, { h: 3.0 }); for (const u of [13, 14, 15, 16]) for (const t of [0.25, 0.75]) dec('library_shelf_full', u + t, 9.76, 0, L, { h: 3.0 });
  oakTable(12.5, 7.4, 2.6, 1.1, L); for (const x of [-0.8, -0.2, 0.5]) dec('item_potion_flask', 12.5 + x / C, 7.4, 0, L, { y: 0.01, h: 0.3 }); dec('mh_candle_l', 12.8, 7.35, 0, L, { y: 0.01 });
  /* the Gaoler's Room, the Cells, the antechamber, the Crypt of Kings, the Ossuary */
  B('psx_table_large_2', 10, 2, 0, L); WB('dojo_weapon_rack', 12, 2, 270, L); dec('mh_stool', 10.5, 3.4, 20, L); dec('mh_candle_m', 10.35, 2.55, 0, L, { y: 0.9 }); dec('mh_pottery', 10.8, 2.4, 70, L, { y: 0.9 }); dec('wall_chains', 9.5, 2.25, 0, L, { y: 1.6 });   /* THE MEDIEVAL HUT PACK (2026-11-30, mondo's pack for Came A Lot's insides): the gaoler's stool, candle and jug; the two plank beds below (were the mega pack's iron frames) */ dec('cave_torch', 12.6, 2.4, 0, L);
  B('mh_bed', 8, 4, 180, L); B('mh_bed', 8, 6, 180, L); dec('skull_pile', 8.4, 8.4, 0, L); dec('wall_chains', 8.25, 8.5, 90, L, { y: 1.5 }); dec('wooden_bucket', 8.6, 5.6, 0, L); dec('cave_torch', 10.5, 9.6, 0, L);
  who('skeleton', 8.6, 9.4, 90, L, say(1, 'skeleton'));
  dec('cave_torch', 13.4, 2.4, 0, L); dec('psx_cobweb_5', 16.6, 2.4, 0, L, { y: 3.5 }); B('stone_urn', 14, 2, 0, L); B('stone_urn', 16, 2, 0, L);
  B('sarcophagus', 18, 2, 90, L); B('sarcophagus', 20, 2, 90, L); B('trap_sarcophagus', 18, 3, 0, L); dec('arms_trophy', 19.5, 2.25, 0, L, { y: 2.2 });
  B('skull_pile', 21, 4, 0, L); B('skull_pile', 21, 6, 0, L); B('psxg_coffin', 21, 8, 90, L); B('trap_coffin_open', 19, 9, 0, L); dec('skull', 20.4, 5.5, 60, L); dec('skull', 19.6, 8.4, 200, L); dec('psx_cobweb_4', 21.6, 9.6, 0, L, { y: 3 }); dec('cave_torch', 19.4, 4.4, 0, L);
  who('ghost', 20.5, 7.5, 270, L, say(1, 'ghost'));
  /* the Sally Port passage (west), the Well Chamber (east) */
  dec('cave_torch', 12.6, 10.4, 0, L); dec('meshy_burlap_sack', 8.5, 10.5, 0, L); dec('mh_sack_laying', 9.2, 10.6, 70, L); B('mh_crate', 12, 11, 0, L);
  dec('wooden_bucket', 21.3, 10.5, 0, L);   // (the well itself is the link's: DOOR_HQ.links well_camelot.b)
  R.must.push(R.sq(20, 11), R.sq(19, 11)); dec('cave_torch', 17.4, 10.4, 0, L);
  /* THE VAULTS (under the Kitchen): the tuns down both walls */
  /* THE MEDIEVAL HUT PACK: the tuns are wood (the pack's barrel and the wish list's oak one, turn about; were the mega pack's steel drums), with the pack's crate and sacks */
  for (const v of [2, 4, 6]) { B(v === 4 ? 'wooden_barrel' : 'mh_barrel', 0, v, 0, L); B(v === 4 ? 'mh_barrel' : 'wooden_barrel', 7, v + (v > 2 ? 1 : 0), 0, L); } B('psx_wooden_crate_3', 3, 2, 0, L); B('mh_crate', 4, 2, 0, L); WB('bread_rack', 3, 6, 0, L); dec('meshy_burlap_sack', 5.5, 2.5, 0, L); dec('mh_sack', 6.3, 2.6, 80, L); dec('mh_sack_laying', 5.9, 3.3, 40, L); dec('psx_glass_bottle_1', 3.5, 3.4, 0, L); dec('cave_torch', 0.4, 8.5, 0, L); dec('cave_torch', 7.6, 8.5, 0, L); dec('psx_cobweb_5', 0.4, 2.4, 0, L, { y: 4 });
  /* THE CISTERN (under the Barracks): the tank the walk goes round, knee deep */
  R.F.push({ k: 'pool', x: X(26), z: Z(5.5), r: 7.6, rz: 7.6, y: -0.25, depth: 0.7, key: 'water', bank: 1.0 });
  for (const q of [[24, 3.5], [28, 3.5], [24, 7.5], [28, 7.5]]) column(q[0], q[1], L, SH, 0.6, DARK);
  dec('cave_torch', 22.4, 2.4, 0, L); dec('cave_torch', 29.6, 8.6, 0, L); dec('wooden_bucket', 22.6, 8.4, 0, L);
}

/* ── FLOOR 0 (7 m): the Throne Hall, the north range, the Kitchen wing, the Barracks wing ── */
{ const L = L0;
  /* the hall's north wall (two floors high, its upper half opens as the Minstrels' Gallery), the range behind it */
  W('u', 4, 8, 22, L, { doors: [[10.5, LEAF], [13.5, LEAF], [16.5, LEAF], [19.5, LEAF]], tint: PALE });
  WW('v', 13, 2, 4, L, { doors: [[3, LEAF]] });
  WW('v', 8, 2, 10, L, { doors: [[8.5, LEAF]], tint: PALE });
  /* THE THRONE HALL */
  { const SM = 'calm_marble', bx = (x, y, z, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [w, h, d] }, key ? { key } : {}, tint != null ? { tint } : {}, o || {})), arch = (x, y, z, w, h, d, hw, hs, rise, ry, tint, o) => R.P.push(Object.assign({ s: 'archw', p: [r2(x), r2(y), r2(z)], size: [w, h, d], hole: [hw, hs, 0], rise, seg: 10, ry: ry || 0, faces: 'fb', key: WALL, tint: tint != null ? tint : PALE, tintIn: STONE }, o || {}));
  const pier = (x, z, y, h, r) => { R.P.push({ s: 'cyl', p: [x, y, z], r, h, seg: 12, key: WALL, tint: PALE }, { s: 'cyl', p: [x, y, z], r: r * 0.36, h, seg: 8, key: WALL, tint: 0xfff6e4, ring: { n: 4, r: r, a0: 0 } }, { s: 'cyl', p: [x, y, z], r: r + 0.45, r2: r + 0.3, h: 0.9, seg: 12, key: WALL, tint: STONE2 }, { s: 'cyl', p: [x, r2(y + h - 0.7), z], r: r + 0.1, r2: r + 0.5, h: 0.7, seg: 12, key: WALL, tint: 0xfff6e4 }); };
  /* the arcade: a pier on a whole square each side, pointed arches between, the gallery over them, a second arcade up to the vault */
  both((m, f, ms) => { for (const v of [6.5, 8.5, 10.5]) { pier(X(m(9.5)), Z(v), L, 6.9, 0.7); R.lvl = L; R.block[R.sq(ms(9), Math.floor(v))] = 'pier'; pier(X(m(9.5)), Z(v), L1, 3.0, 0.42); }
      for (const v of [5.5, 7.5, 9.5, 11.5]) { const half = v > 11 || v < 6; arch(X(m(9.5)), L, Z(v), 7, 6.7, 1.0, 5.4, 3.2, 2.9, 90, PALE, { rim: [0.35, 0.12], tintRim: 0xfff6e4 }); } });
  /* the ribs of the vault, wall to wall over the nave, on the piers' line */
  for (const v of [6.5, 8.5, 10.5]) { arch(X(15), L1 + 0.6, Z(v), 38.6, 6.1, 0.9, 36.6, 0.4, 5.3, 0, PALE, { seg: 16, rim: [0.4, 0.15], tintRim: 0xfff6e4 }); }
  for (let i = 0; i < 7; i++) bx(X(9.8 + i * 1.733), L2 - 0.75, Z(8), 0.5, 0.45, 28, OAK, 0xc08850, { gain: 2.0, glow: 0.3, under: true, uv: 1.75 });
  bx(X(15), L2 - 0.5, Z(8), 49, 0.05, 28, 'urban:PlasterMasonry1g', 0xf4e6cc, { gain: 2.6, glow: 0.8, under: true, uv: 3.5 });
  /* the floor: chequered marble by the square, a gold-edged blue border round the Round Table */
  bx(X(15), L + 0.02, Z(8), 48.6, 0.03, 27.6, 'urban:TileMarble1a', 0xfff4e0, { uv: 3.5, gain: 1.5 });
  R.P.push({ s: 'cyl', p: [X(15), L + 0.05, Z(8)], r: 6.9, h: 0.03, seg: 32, key: 'calm_carpet', tint: 0xff8080, gain: 1.8, uv: 1.75 }, { s: 'cyl', p: [X(15), L + 0.04, Z(8)], r: 7.0, h: 0.03, seg: 32, key: 'px:gold', tint: 0xf0c860, gain: 1.4 });
  /* the dais, three steps, blue damask behind, the gilt niche */
  bx(X(15), L, Z(4.9), 14, 0.24, 6.3, 'calm_marble', 0xfff4e0, { gain: 1.6 }); bx(X(15), L + 0.24, Z(4.7), 9, 0.2, 4.6, 'calm_marble', 0xfff4e0, { gain: 1.6 });
  bx(X(15), L + 0.45, Z(5.0), 2.6, 0.03, 5.4, 'calm_carpet', 0xff6060, { gain: 1.6, uv: 3.5 }); bx(X(15), L + 0.07, Z(6.2), 2.6, 0.03, 4.2, 'calm_carpet', 0xff6060, { gain: 1.6, uv: 3.5 });
  bx(X(15), L, r2(Z(4) + 0.2), 9.5, 12.6, 0.1, 'calm_carpet', 0xff7070, { gain: 1.8, glow: 0.3, uv: 3.5 });
  arch(X(15), L, r2(Z(4) + 0.55), 13, 13.4, 1.0, 9.0, 6.4, 6.2, 0, PALE, { seg: 14, rim: [0.6, 0.25], tintRim: 0xf0c860, keyRim: WALL });
  royalBanner(X(15), L + 3.6, r2(Z(4) + 0.45), 4.6, 8.4, 1).forEach(p => R.P.push(p)); }
  for (const s of [-1, 1]) royalBanner(r2(X(15) + s * 13.6), L + 5, r2(Z(4) + 0.42), 2.6, 7.4, 1).forEach(p => R.P.push(p));
  dec('royal_throne', 15, 4.7, 180, L, { y: 0.44, h: 3.0 }); R.lvl = L; R.block[R.sq(14, 4)] = R.block[R.sq(15, 4)] = 'the dais'; dec('lion_statue', 13.3, 5.2, 180, L, { y: 0.24 }); dec('lion_statue', 16.7, 5.2, 180, L, { y: 0.24 });
  both((m) => { dec('candelabra', m(13.9), 4.6, 0, L, { y: 0.24 }); dec('candelabra', m(12.6), 5.4, 0, L); });
  /* THE ROUND TABLE, four squares by four: oak, the kingdom's arms' gold ring, twelve seats */
  R.props.push({ key: 'cam_round_table', x: X(15), z: Z(8), y: L + 0.08, face: 0 }); for (let i = 0; i < 12; i++) { const t = (i * 30 + 15) * Math.PI / 180; R.props.push({ key: 'cam_knight_chair', x: r2(X(15) + Math.sin(t) * 4.3), z: r2(Z(8) - Math.cos(t) * 4.3), y: L + 0.08, face: (i * 30 + 195) % 360 }); }
  R.F.push({ k: 'wall', x0: X(14), z0: Z(8), x1: X(16), z1: Z(8), t: 7, ghost: true, rail: false, h: 1, y: L + 1, y0: L }); for (const u of [13, 14, 15, 16]) for (const v of [6, 7, 8, 9]) R.block[R.sq(u, v)] = 'the Round Table';
  R.props.push({ key: 'crystal_chandelier', x: X(15), z: Z(8), ceil: true, y: L2 - 1.2, h: 3.4 }); for (const u of [11.9, 18.1]) R.props.push({ key: 'crystal_chandelier', x: X(u), z: Z(7.5), ceil: true, y: L2 - 1.2, h: 2.4 });
  both((m, f, ms) => { B('armour_stand', ms(8), 5, f(90), L); B('armour_stand', ms(8), 7, f(90), L); B('armour_stand', ms(8), 10, f(90), L); B('brazier', ms(12), 5, 0, L); B('brazier', ms(12), 11, 0, L); });
  who('king arthur', 15.9, 5.6, 180, L, say(2, 'king arthur')); who('knight', 13.6, 11.4, 0, L, say(2, 'knight')); who('knight', 16.4, 11.4, 0, L);
  /* the Robing Room, the lobby behind the dais, the Chancery */
  WB('psx_wardrobe_mp_1', 8, 2, 90, L); WB('psx_wardrobe_mp_1_2', 8, 3, 90, L); dec('rug_round', 10.5, 3, 0, L); dec('wingback_chair', 11.4, 2.5, 200, L);
  B('exec_desk', 19, 2, 180, L); WB('library_shelf_full', 21, 2, 270, L); oakTable(20.5, 3.5, 2.2, 1.1, L, true); dec('psx_open_book_mp_1', 19.5, 2.4, 20, L, { y: 0.8 }); dec('psx_chair_mp_1', 19.5, 3.1, 0, L);
  dec('painting_portrait', 15, 2.25, 0, L, { y: 2.4 }); dec('wall_torch', 13.3, 3.6, 90, L, { y: 2.2 }); dec('wall_torch', 16.7, 3.6, 270, L, { y: 2.2 });
  line(8, 2, 13, 4, L, { dado: [1.3, WOODP, 0xffd0a0], wall: ['calm_damask', RED2], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); line(13, 2, 17, 4, L, { dado: [1.3, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], ceil: [COFF, CREAM] }); line(17, 2, 22, 4, L, { dado: [2.4, WOODP, 0xffd0a0], wall: [PATT, GREEN2, 2.0, 2.6], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] });
  dec('cheval_mirror', 12.6, 2.4, 225, L); rug(10.5, 3, 3, 1.2, L, RED2); rug(19.5, 3, 3, 1.2, L, GREEN2); WB('psx_wardrobe_mp_1_3', 11, 2, 180, L); dec('mh_chest', 9.6, 2.35, 180, L); dec('west_painting_lady', 9.6, 2.25, 0, L, { y: 2.6 }); dec('library_shelf_full', 17.5, 2.45, 180, L); dec('library_shelf_full', 18.3, 2.45, 180, L); dec('west_painting_oak', 20.2, 2.25, 0, L, { y: 3.0 });
  dec('planter', 8.5, 1.5, 0, L); dec('armour_stand', 16.5, 1.5, 180, L);
  /* THE KITCHEN WING (west) and THE BARRACKS WING (east): the same walls, mirrored */
  WW('v', 5, 2, 10, L, { doors: [[3, LEAF], [5.5, LEAF], [8, LEAF]], gaps: [[9, 10]] }); WW('u', 4, 5, 8, L, {}); WW('u', 7, 5, 8, L, {}); WW('u', 9, 0, 1, L, {}); WW('u', 9, 1, 4, L, {});   // (two pieces: the first hangs over the cellar stair's foot, the second stands beside the flight)
  /* the Great Kitchen: two hearths in the north wall, the long tables */
  /* THE HEARTHS (mondo: "chimneys look like shit, need fire just like tiles on fire in battles"): two chimney breasts on the north wall, each a
     stone surround with a deep mouth under a timber mantel, a hood tapering to the ceiling, an iron crane, and the battle's own fire in it */
  const HB = U('BrickMasonry1a'), HO = { gain: 1.8, uv: 1.75, uvKeep: true };
  for (const u of [1.5, 3.5]) { const x = X(u), z0 = r2(Z(2) + 0.15), q = (dx, y, dz, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(x + dx), r2(L + y), r2(z0 + dz)], size: [w, h, d] }, key ? { key } : {}, tint != null ? { tint } : {}, o || {}));
      for (const s of [-1, 1]) q(s * 1.25, 0, 0.6, 0.6, 2.0, 1.2, HB, 0xffc0a0, HO);                                         // the jambs
      q(0, 0, 0.08, 1.9, 2.0, 0.16, null, 0x18120e); q(0, 0, 0.6, 3.1, 0.14, 1.5, WALL, 0x8a8680);                       // the sooty back, the hearth stone
      q(0, 1.75, 0.6, 1.9, 0.25, 1.2, WALL, STONE2, { under: true }); for (const s of [-1, 1]) q(s * 0.8, 1.5, 0.6, 0.3, 0.25, 1.2, WALL, STONE2, { under: true });   // the arch's haunches
      q(0, 2.0, 0.7, 3.4, 0.22, 1.5, WOOD, TIMBER, { under: true });                                                      // the mantel beam
      q(0, 2.22, 0.55, 3.0, 1.3, 1.1, HB, 0xffc0a0, Object.assign({ under: true }, HO)); q(0, 3.52, 0.45, 2.4, 1.4, 0.9, HB, 0xffc0a0, HO); q(0, 4.92, 0.35, 1.8, SH - 4.92, 0.7, HB, 0xffc0a0, HO);   // the hood, stepping in
      q(-0.7, 1.35, 0.5, 0.05, 0.05, 0.9, null, 0x2a2c30); q(-0.7, 0.75, 0.9, 0.04, 0.6, 0.04, null, 0x2a2c30);          // the crane and its chain
      R.props.push({ key: 'hearth_fire', x, z: r2(z0 + 0.62), y: L, w: 1.4, h: 1.6 }); }
  B('cauldron', 0, 3, 0, L); B('trestle_table', 1, 5, 0, L); B('trestle_table', 2, 5, 0, L); B('trestle_table', 1, 7, 0, L); B('trestle_table', 2, 7, 0, L);  WB('bread_rack', 4, 4, 270, L); dec('meshy_burlap_sack', 0.5, 8.5, 0, L); dec('wooden_bucket', 3.5, 8.4, 0, L); 
  /* THE KITCHEN'S WALLS (2026-12-24): limewash over a tiled foot, flagstones, brick round the hearths, a brick bread oven on the west wall (was a steel pizza oven), iron pots hung over the tables */
  line(0, 2, 5, 9, L, { dado: [1.2, 'calm_tiles_small', 0xfff4e4], wall: [PLAST, 0xfff8ec, 3.3], floor: ['calm_flagstone', 0xffe8cc, 1.7], ceil: [COFF, 0xfffaf0] });
  { const BR = U('BrickMasonry1a'), x = r2(X(0) + 0.2), z = Z(5.5), q = (dx, y, dz, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(x + dx), r2(L + y), r2(z + dz)], size: [w, h, d], key, tint, gain: 1.8, uv: 1.75, uvKeep: true }, o || {}));
    q(1.0, 0, 0, 2.0, 0.95, 3.0, BR, 0xffc0a0); q(1.05, 0.95, 0, 2.2, 0.12, 3.2, WALL, 0xfff6e4); R.P.push({ s: 'archw', p: [r2(x + 1.95), L + 1.07, z], size: [3.0, 1.6, 0.3], hole: [1.5, 0.35, 0], rise: 0.7, seg: 8, ry: 270, faces: 'f', rim: [0.22, 0.08], tintRim: 0xffb090, key: BR, tint: 0xffc0a0, gain: 1.8, uv: 1.75, uvKeep: true });
    q(0.95, 1.07, -1.3, 1.9, 1.6, 0.4, BR, 0xffc0a0); q(0.95, 1.07, 1.3, 1.9, 1.6, 0.4, BR, 0xffc0a0); q(0.95, 2.67, 0, 1.9, 0.5, 2.6, BR, 0xffc0a0); q(0.8, 3.17, 0, 1.5, 0.5, 1.8, BR, 0xffc0a0); q(0.55, 3.67, 0, 1.0, 2.7, 1.1, BR, 0xffc0a0); q(0.3, 1.07, 0, 0.1, 1.2, 1.8, undefined, 0x18100c);
    R.block[R.sq(0, 5)] = 'the bread oven'; R.F.push({ k: 'wall', x0: r2(X(0) + 1.1), z0: r2(z - 1.5), x1: r2(X(0) + 1.1), z1: r2(z + 1.5), t: 2.0, ghost: true, rail: false, h: 3, y: L + 3, y0: L }); R.props.push({ key: 'hearth_fire', x: r2(x + 1.0), z, y: L + 1.07, w: 1.0, h: 0.9 }); }
  for (const v of [5.5, 7.5]) for (const u of [1.6, 2.9]) R.props.push({ key: 'pot_rack', x: X(u), z: Z(v), ceil: true, y: L + 3.6 }); for (const v of [5.5, 7.5]) for (const u of [1.6, 2.9]) R.P.push({ s: 'box', p: [X(u), L + 3.6, Z(v)], size: [0.04, 2.6, 0.04], tint: 0x2a2c30 });
  WB('psx_shelf_mp_4_1', 0, 7, 90, L); WB('bread_rack', 4, 6, 270, L); for (const q of [[1.2, 5.45], [2.1, 5.6], [1.4, 7.5]]) dec('west_stew_pot', q[0], q[1], 0, L, { y: 0.86, h: 0.34 }); dec('home_wicker_basket_01', 2.9, 5.5, 0, L, { y: 0.86 }); dec('mel_meat_cleaver', 1.9, 7.4, 30, L, { y: 0.88 }); dec('psx_meat_1', 1.7, 7.55, 0, L, { y: 0.88 }); dec('psx_glass_bottle_2', 2.4, 5.4, 0, L, { y: 0.86 });
  /* the Pantry, the larder, the Servery */
  line(5, 2, 8, 4, L, { dado: [1.2, 'calm_tiles_small', 0xfff4e4], wall: [PLAST, 0xfff8ec, 3.3], floor: ['calm_flagstone', 0xffe8cc, 1.7], ceil: [COFF, 0xfffaf0] }); line(5, 4, 8, 7, L, { wall: [PLAST, 0xfff8ec, 3.3], floor: ['calm_flagstone', 0xffe8cc, 1.7], ceil: [COFF, 0xfffaf0] }); line(5, 7, 8, 10, L, { dado: [1.3, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], ceil: [COFF, 0xfffaf0] });
  for (const q of [[5.35, 2.35], [6.05, 2.3], [7.7, 3.75], [7.72, 5.95], [5.3, 6.65]]) dec('mh_crate', q[0], q[1], Math.round(q[0] * 50) % 360, L); for (const q of [[6.95, 2.3], [7.3, 2.62], [7.65, 4.35], [5.95, 6.72]]) dec('mh_sack', q[0], q[1], Math.round(q[0] * 70) % 360, L); dec('mh_crate', 5.36, 2.34, 20, L, { y: 0.66 }); dec('home_wicker_basket_03', 6.05, 2.3, 0, L, { y: 0.66 }); for (const v of [4.4, 5.2]) dec('mh_barrel', 7.72, v, 0, L); dec('meshy_burlap_sack', 6.9, 6.7, 0, L); B('mh_table', 6, 5, 0, L); dec('mh_pottery', 6.45, 5.45, 0, L, { y: 0.85 }); dec('home_wicker_basket_01', 6.6, 5.55, 0, L, { y: 0.85, h: 0.3 });
  WB('psx_shelf_mp_4_2', 6, 3, 0, L); WB('psx_shelf_mp_4_1', 6, 2, 180, L); WB('psx_shelf_mp_4_3', 6, 4, 180, L); WB('psx_shelf_mp_4_1', 7, 5, 270, L); B('mh_barrel', 5, 6, 0, L); dec('home_wicker_basket_01', 6.6, 6.4, 0, L); dec('home_wicker_basket_03', 5.5, 3.6, 30, L); dec('mh_pottery', 6.3, 3.6, 0, L); 
  /* THE MEDIEVAL HUT PACK: jugs on the kitchen tables, the wash tub, a sack; the pantry's barrels are wood (were steel drums), its crate the pack's */
  dec('mh_pottery', 2.75, 5.65, 120, L, { y: 0.85 }); dec('mh_pottery', 2.3, 7.4, 0, L, { y: 0.85 }); dec('mh_pottery', 2.65, 7.65, 200, L, { y: 0.85, h: 0.26 }); dec('mh_tub_water', 4.5, 8.5, 0, L); dec('mh_sack', 1.2, 8.6, 50, L);
  B('mh_barrel', 7, 2, 0, L); B('wooden_barrel', 7, 3, 0, L); dec('psx_glass_bottle_1', 5.5, 2.5, 0, L); WB('bread_rack', 7, 4, 270, L); B('mh_crate', 7, 6, 0, L); dec('meshy_burlap_sack', 5.6, 6.4, 30, L); dec('mh_sack_laying', 6.3, 6.7, 300, L); B('psx_table_large_2', 7, 7, 90, L); dec('stock_pots', 7.4, 9.5, 270, L);
  win('v', 0, 4, L, 1); win('v', 0, 7, L, 1); win('v', 30, 4, L, -1); win('v', 30, 7, L, -1);
  /* the Barracks, the Arms Store, the Captain's Room, the Guard Room */
  for (const v of [2, 3, 4, 5, 6, 7]) B('mh_bed', 29, v, 0, L, { span: 2.5 }); for (const v of [2, 4, 6]) B('mh_bed', 26, v, 180, L, { span: 2.5 }); rug(28, 4.9, 0.7, 4.6, L, RED2);   /* THE MEDIEVAL HUT PACK: the barracks' six plank beds, heads to the walls (were the modern dorm beds), a pelt in the aisle */
  line(25, 2, 30, 9, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] }); line(22, 2, 25, 4, L, { dado: [2.6, WOODP, 0xe0b080], wall: [PLAST, 0xffeccc, 2.9], floor: ['calm_flagstone', 0xffe8cc, 1.7], ceil: [COFF, CREAM] });
  line(22, 4, 25, 7, L, { dado: [2.2, WOODP, 0xffd0a0], wall: [PATT, BLUE2, 2.0, 2.6], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); line(22, 7, 25, 10, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], ceil: [COFF, CREAM] });
  /* a chest at each bed's foot, a shield over each head, racks between; the Arms Store's walls all racks */
  for (const v of [3.5, 5.5, 7.5]) { dec('mh_chest', 28.75, v, 270, L); dec('spell_shield', 29.72, v, 270, L, { y: 2.6 }); } for (const v of [2.5, 4.5, 6.5]) { dec('mh_chest', 28.75, v, 270, L); dec('mh_chest', 27.35, v, 90, L); dec('spell_shield', 29.72, v, 270, L, { y: 2.6 }); dec('spell_shield', 25.28, v + (v === 2.5 ? 0.9 : 0), 90, L, { y: 2.8 }); } WB('dojo_weapon_rack', 26, 8, 0, L); B('mh_table', 28, 8, 0, L); dec('mh_stool', 28.2, 7.7, 0, L); dec('mh_stool', 28.9, 7.6, 0, L);
  WB('dojo_weapon_rack', 23, 2, 180, L, { h: 2.0 }); WB('dojo_weapon_rack', 24, 2, 180, L, { h: 2.0 }); WB('dojo_weapon_rack', 22, 3, 0, L, { h: 2.0 }); WB('dojo_weapon_rack', 23, 3, 0, L, { h: 2.0 }); dec('arms_trophy', 23, 2.25, 0, L, { y: 3.2 }); dec('arms_trophy', 24.4, 2.25, 0, L, { y: 3.2 }); dec('spell_shield', 22.8, 3.75, 180, L, { y: 2.6 }); dec('spell_shield', 24.3, 3.75, 180, L, { y: 2.6 });
  rug(23.5, 5.5, 1.6, 1.4, L, BLUE2); WB('west_bookcase', 22, 6, 90, L); B('sea_chest', 23, 6, 0, L); dec('west_painting_mesa', 23.5, 4.25, 0, L, { y: 2.8 }); dec('dojo_weapon_rack', 24.4, 7.3, 180, L); dec('arms_trophy', 23.5, 7.25, 0, L, { y: 2.8 });
  B('sea_chest', 27, 8, 0, L); dec('brazier', 27.5, 5.5, 0, L); dec('banner', 29.75, 8.5, 270, L, { y: 3 });
  B('armour_stand', 22, 2, 135, L); dec('spell_shield', 22.3, 3.5, 90, L, { y: 1.6 });
  WB('exec_desk', 22, 4, 90, L); WB('mh_bed', 24, 6, 0, L, { span: 2.6 }); oakTable(23.5, 5.5, 2.4, 1.3, L, true); dec('wall_torch', 22.25, 6.5, 90, L, { y: 2.2 });
  B('psx_table_large_2', 22, 7, 90, L); dec('mh_stool', 23.4, 7.6, 30, L); dec('mh_candle_l', 22.5, 7.25, 0, L, { y: 0.9 }); dec('mh_pottery', 22.4, 7.85, 40, L, { y: 0.9 }); dec('armour_stand', 24.5, 7.5, 200, L);
  who('knight', 27.5, 3.5, 180, L, say(0, 'knight')); who('swordfighter', 23.5, 8.6, 90, L, say(0, 'swordfighter'));
}

/* ── FLOOR 1 (14 m): the gallery round the hall, the King's Office, the Treasury, the Chapel Royal, the Knights' Hall ── */
{ const L = L1;
  W('u', 4, 8, 22, L, { gaps: [[13, 17]], doors: [[10.5, LEAF], [19.5, LEAF]], tint: PALE }); WW('v', 13, 2, 4, L, { doors: [[3, LEAF]] }); WW('v', 8, 2, 10, L, { doors: [[5, LEAF, 1]], tint: PALE });
  guard('u', 6, 10, 20, L, 'wood'); guard('u', 10, 10, 20, L, 'wood'); guard('v', 10, 6, 10, L, 'wood'); guard('v', 20, 6, 10, L, 'wood');
  dec('instrument_harp', 14.2, 5.2, 180, L); dec('instrument_drum', 15.8, 5.3, 180, L); dec('psx_chair_mp_1', 13.4, 5.4, 180, L); both((m, f) => { dec('banner', m(8.2), 8, f(90), L, { y: 3 }); dec('armour_stand', m(9), 11.4, 0, L); });
  B('exec_desk', 10, 2, 180, L); WB('library_shelf_full', 8, 2, 90, L); dec('cam_knight_chair', 10.5, 3.3, 0, L); dec('painting_landscape', 10.5, 2.25, 0, L, { y: 2.4 });
  B('sea_chest', 18, 2, 0, L); B('sea_chest', 20, 2, 0, L); WB('trophy_case', 21, 3, 270, L); dec('psx_gold_bar_pcs_1', 19.5, 2.5, 0, L); dec('psx_gold_bar_pcs_1', 19.7, 3.2, 40, L); dec('stone_urn', 17.5, 3.5, 0, L);
  line(8, 2, 13, 4, L, { dado: [2.2, WOODP, 0xffd0a0], wall: ['calm_damask', RED2], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); line(17, 2, 22, 4, L, { wall: ['calm_damask_gold', 0xfff0c0], floor: ['calm_flagstone', 0xffe8cc, 1.7], ceil: [COFF, CREAM] });
  rug(10.5, 3, 3.4, 1.4, L, RED2); WB('library_shelf_full', 12, 2, 180, L); dec('library_shelf_full', 9.4, 2.45, 180, L); dec('west_painting_trio', 9.5, 3.75, 180, L, { y: 2.8 }); B('sea_chest', 19, 2, 0, L); B('sea_chest', 17, 2, 0, L); WB('trophy_case', 21, 2, 270, L); dec('mh_chest', 18.4, 3.5, 40, L); dec('mh_chest', 20.6, 3.6, 330, L); dec('psx_gold_bar_pcs_1', 18.6, 2.9, 0, L); dec('money_sacks', 17.4, 3.1, 0, L);
  line(13, 2, 17, 4, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], ceil: [COFF, CREAM] });
  for (const [a, b, c, d] of [[8, 4, 22, 6], [8, 10, 22, 12], [8, 6, 10, 10], [20, 6, 22, 10], [13, 2, 17, 4]]) R.P.push({ s: 'box', p: [X((a + c) / 2), L + 0.012, Z((b + d) / 2)], size: [r2((c - a) * C - 0.02), 0.02, r2((d - b) * C - 0.02)], key: OAK, tint: 0xd8a070, gain: 1.5, uv: 3.5 });
  /* the gallery's edge: an oak beam with a gilt line over the hall, coffers under its floor */
  for (const [x, z, w, d] of [[15, 6, 35, 0.34], [15, 10, 35, 0.34], [10, 8, 0.34, 14], [20, 8, 0.34, 14]]) R.P.push({ s: 'box', p: [X(x), L - 0.62, Z(z)], size: [w, 0.66, d], key: OAK, tint: 0xc08850, gain: 2.0, glow: 0.15, under: true, uv: 1.75 }, { s: 'box', p: [X(x), L - 0.2, Z(z)], size: [w + (d < 1 ? 0 : 0.06), 0.08, d + (d < 1 ? 0.06 : 0)], key: 'px:gold', tint: 0xe0b858, gain: 1.4 });
  for (const [a, b, c, d] of [[8, 4, 22, 6], [8, 10, 22, 12], [8, 6, 10, 10], [20, 6, 22, 10]]) R.P.push({ s: 'box', p: [X((a + c) / 2), L - 0.4, Z((b + d) / 2)], size: [r2((c - a) * C - 0.3), 0.05, r2((d - b) * C - 0.1)], key: COFF, tint: CREAM, gain: 2.4, glow: 0.5, under: true, uv: 3.5 });
  /* the gallery round the hall: panelling to the shoulder, warm plaster, portraits */
  line(8, 4, 22, 12, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], skip: 'n' }); for (const v of [7, 9.2]) { dec('painting_portrait', 8.25, v, 90, L, { y: 2.6 }); dec('painting_portrait', 21.75, v, 270, L, { y: 2.6 }); }
  /* THE CHAPEL ROYAL (west): the altar at the west end under coloured glass, the pews, the columns */
  { const bx = (x, y, z, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [w, h, d] }, key ? { key } : {}, tint != null ? { tint } : {}, o || {}));
    const glass = [0x1838ff, 0xf01020, 0xffa010, 0x08a040, 0x8018e0];
    /* a stained window: five rows of coloured panes behind a pointed stone bay. side: 'w' the west wall, 'n' / 's' */
    const stained = (side, m, w, y, h) => { const ew = side === 'w', x = ew ? X(0) + 0.2 : X(m), z = ew ? Z(m) : side === 'n' ? Z(2) + 0.2 : Z(10) - 0.2, inw = ew ? [1, 0] : side === 'n' ? [0, 1] : [0, -1], ry = ew ? 270 : side === 'n' ? 0 : 180, cols = Math.max(2, Math.round(w / 0.7)), rows = Math.round(h / 0.9), cw = w / cols, rh = h / rows;
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const t = -w / 2 + (c + 0.5) * cw; bx(x + (ew ? 0 : t), L + y + r * rh, z + (ew ? t : 0), ew ? 0.05 : cw - 0.07, rh - 0.07, ew ? cw - 0.07 : 0.05, 'calm_ice', glass[(q => q < 0.8 ? 2 : q < 1.8 ? 1 : (c === 0 || c === cols - 1) && r % 2 ? 3 : r % 4 === 3 ? 4 : 0)(Math.abs(c - (cols - 1) / 2) * (cols > 3 ? 0.8 : 1) + Math.abs(r % 4 - 1.5) * 0.8)], { glow: 0.85, gain: 1.1 }); }
        bx(x - inw[0] * 0.04, L + y, z - inw[1] * 0.04, ew ? 0.04 : w, h, ew ? w : 0.04, null, 0x181420);
        R.P.push({ s: 'archw', p: [r2(x + inw[0] * 0.25), L + y - 0.3, r2(z + inw[1] * 0.25)], size: [w + 0.9, h + 0.7, 0.45], hole: [w, h * 0.62, 0], rise: h * 0.42, seg: 8, ry, faces: 'f', rim: [0.2, 0.12], tintRim: 0xfff6e4, key: WALL, tint: PALE }); };
    stained('w', 6, 3.6, 1.6, 4.4); stained('w', 4, 1.8, 1.8, 3.4); stained('w', 8, 1.8, 1.8, 3.4); for (const u of [2.5, 4.5, 6.5]) { stained('n', u, 1.9, 1.7, 3.9); stained('s', u, 1.9, 1.7, 3.9); }
    /* two rows of piers, the ribs over the nave and the aisles, the starred blue vault */
    for (const u of [2.5, 4.5, 6.5]) { for (const v of [3.5, 8.5]) { column(u - 1 + 0.0, v, L, 5.2, 0.34); } R.P.push({ s: 'archw', p: [X(u - 1), L, Z(6)], size: [17.5, 6.5, 0.5], hole: [16.4, 3.4, 0], rise: 2.9, seg: 12, ry: 90, faces: 'fb', rim: [0.25, 0.1], tintRim: 0xfff6e4, key: WALL, tint: PALE }); }
    bx(X(4), L2 - 0.5, Z(6), 28, 0.05, 28, 'urban:PlasterMasonry1g', 0x3c58b8, { gain: 2.2, glow: 0.6, under: true, uv: 3.5 });
    bx(X(4), L + 0.02, Z(6), 27.6, 0.03, 27.6, 'urban:TileMarble1a', 0xfff4e0, { uv: 3.5, gain: 1.5 });
    bx(X(4.4), L + 0.05, Z(6), 24, 0.03, 2.4, 'calm_carpet', 0xff8080, { gain: 1.8, uv: 3.5 }); bx(X(1), L, Z(6), 7, 0.24, 14, 'calm_marble', 0xfff4e0, { gain: 1.6 }); }
  B('stone_altar', 0, 5, 90, L, { nv: 2 }); dec('lectern', 2.3, 7.2, 270, L); for (const v of [4.6, 7.4]) { dec('angel_statue', 0.6, v, 90, L); dec('candelabra', 1.3, v < 6 ? 5.2 : 6.8, 0, L); }
  for (const u of [3, 4, 5, 6]) { dec('catholic_pew', u + 0.5, 4.5, 270, L); dec('catholic_pew', u + 0.5, 7.5, 270, L); }
  for (const u of [3, 6]) R.props.push({ key: 'crystal_chandelier', x: X(u), z: Z(6), ceil: true, y: L2 - 0.5, h: 1.6 });
  /* THE KNIGHTS' HALL (east): the long table, the trophies, the tourney shields */
  /* (2026-12-24) dark panelling to 3 m, warm plaster, a hearth in the north wall, one long set table two squares clear of the walls, the knights' high chairs */
  line(22, 2, 30, 10, L, { dado: [3.0, WOODP, 0xd8a070], wall: [PLAST, 0xffeccc, 2.9], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] });
  R.lvl = L; for (const u of [24, 25, 26, 27]) for (const v of [5, 6]) R.block[R.sq(u, v)] = 'the long table';
  const LT = (dx, y, dz, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(X(26) + dx), r2(L + y), r2(Z(6) + dz)], size: [w, h, d], key, tint, gain: 1.8, uv: 1.75 }, o || {}));
  LT(0, 0.8, 0, 12.6, 0.14, 2.4, OAK, 0xc08850, { under: true }); LT(0, 0.94, 0, 12.7, 0.015, 0.9, 'calm_damask', RED2); for (const s of [-1, 1]) LT(s * 6.36, 0.5, 0, 0.02, 0.45, 0.9, 'calm_damask', RED2);
  for (const x of [-5.4, -1.8, 1.8, 5.4]) { LT(x, 0, 0, 0.4, 0.8, 1.6, OAK, 0x8a5a34); LT(x, 0, 0, 0.6, 0.12, 2.0, OAK, 0x8a5a34); }
  R.F.push({ k: 'wall', x0: r2(X(26) - 6.2), z0: Z(6), x1: r2(X(26) + 6.2), z1: Z(6), t: 2.4, ghost: true, rail: false, h: 0.95, y: L + 0.95, y0: L });
  for (const x of [-5, -3, -1, 1, 3, 5]) { dec('cam_knight_chair', 26 + x / C, 5.45, 180, L, { h: 1.6 }); dec('cam_knight_chair', 26 + x / C, 6.55, 0, L, { h: 1.6 }); }
  /* set for supper: jugs, bread, cups, candles */
  for (const x of [-4, 0, 4]) { dec('candelabra', 26 + x / C, 6, 0, L, { y: 0.95, h: 0.75 }); dec('mh_pottery', 26 + (x + 1.1) / C, 6.05, 40, L, { y: 0.95, h: 0.28 }); dec('home_wicker_basket_02', 26 + (x - 1.1) / C, 5.96, 0, L, { y: 0.95 }); }
  for (const x of [-5, -3, -1, 1, 3, 5]) for (const s of [-1, 1]) R.P.push({ s: 'cyl', p: [r2(X(26) + x), L + 0.945, r2(Z(6) + s * 0.8)], r: 0.17, r2: 0.2, h: 0.025, seg: 10, tint: 0xb8bcc4 }, { s: 'cyl', p: [r2(X(26) + x + 0.3), L + 0.945, r2(Z(6) + s * 0.65)], r: 0.045, r2: 0.07, h: 0.17, seg: 8, tint: GOLD });
  { const x = X(26), z = r2(Z(2) + 0.2), q = (dx, y, dz, w, h, d, key, tint, o) => R.P.push(Object.assign({ s: 'box', p: [r2(x + dx), r2(L + y), r2(z + dz)], size: [w, h, d], key, tint }, o || {}));   // the hearth: a stone breast, a pointed mouth, the kingdom's arms over it
    for (const s of [-1, 1]) q(s * 1.5, 0, 0.6, 0.5, 2.6, 1.2, WALL, PALE); R.P.push({ s: 'archw', p: [x, L, r2(z + 1.1)], size: [3.5, 2.6, 0.3], hole: [2.2, 1.2, 0], rise: 0.9, seg: 8, ry: 0, faces: 'f', rim: [0.25, 0.1], tintRim: 0xfff6e4, key: WALL, tint: PALE }); q(0, 0, 0.05, 2.5, 2.5, 0.1, undefined, 0x18120e); q(0, 0, 0.7, 3.5, 0.14, 1.5, WALL, STONE2);
    q(0, 2.6, 0.65, 3.8, 0.25, 1.5, WALL, 0xfff6e4, { under: true }); q(0, 2.85, 0.5, 3.0, 3.6, 1.0, WALL, PALE); R.props.push({ key: 'hearth_fire', x, z: r2(z + 0.6), y: L + 0.1, w: 1.7, h: 1.5 }); R.block[R.sq(25, 2)] = R.block[R.sq(26, 2)] = 'the hearth'; R.F.push({ k: 'wall', x0: r2(x - 1.7), z0: r2(z + 0.6), x1: r2(x + 1.7), z1: r2(z + 0.6), t: 1.2, ghost: true, rail: false, h: 4, y: L + 4, y0: L });
    royalBanner(x, L + 3.0, r2(z + 1.1), 1.9, 3.1, 1).forEach(p => R.P.push(p)); }
  for (const u of [22.9, 29.1]) { dec('arms_trophy', u, 2.25, 0, L, { y: 3.4 }); dec('arms_trophy', u, 9.75, 180, L, { y: 3.4 }); } for (const u of [25, 27]) dec('spell_shield', u, 9.72, 180, L, { y: 3.6, h: 1.1 }); for (const v of [3, 7.2, 9]) dec('spell_shield', 22.28, v, 90, L, { y: 3.6, h: 1.1 });
  B('armour_stand', 29, 2, 270, L); B('armour_stand', 29, 9, 270, L); B('armour_stand', 22, 2, 90, L); B('armour_stand', 22, 9, 90, L); WB('dojo_weapon_rack', 24, 9, 0, L); WB('dojo_weapon_rack', 27, 9, 0, L);
  for (const u of [24, 28]) R.props.push({ key: 'crystal_chandelier', x: X(u), z: Z(6), ceil: true, y: L2 - 0.6, h: 1.6 });
  for (const v of [3.5, 6, 8.5]) { win('v', 30, v, L, -1, 3.6); } for (const u of [2, 4, 6]) { win('u', 2, u, L, 1, 3.6); if (u !== 4) win('u', 2, NU - u, L, 1, 3.6); win('u', 10, u, L, -1, 3.6); win('u', 10, NU - u, L, -1, 3.6); }
  who('knight', 26, 4.4, 180, L);
}

/* ── FLOOR 2 (21 m): the Long Gallery, the royal chambers; the wings' roofs are walked on ── */
{ const L = L2;
  WW('v', 13, 2, 5, L, { doors: [[3.5, LEAF]] }); W('u', 5, 8, 22, L, { doors: [[10.5, LEAF], [19.5, LEAF]], gaps: [[14, 16]] });
  W('u', 7, 8, 22, L, { doors: [[10.5, LEAF], [15, LEAF, 1], [19.5, LEAF]] }); WW('v', 13, 7, 12, L, { doors: [[9.5, LEAF]] });
  WW('v', 8, 2, 10, L, { doors: [[6, LEAF]], tint: PALE });
  for (const u of [9, 11, 13, 17, 19, 21]) dec(u % 4 === 1 ? 'painting_portrait' : 'painting_landscape', u, 5.22, 0, L, { y: 2.4 }); both((m, f) => { dec('armour_stand', m(12), 6.6, 0, L); dec('planter', m(8.5), 5.5, 0, L); }); rug(15, 6, 12.8, 0.7, L, RED2); line(13, 2, 17, 5, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); rug(15, 3.5, 1.4, 2.6, L, RED2);
  line(8, 5, 22, 7, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PATT, GREEN2, 2.0, 2.6], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); line(8, 7, 13, 12, L, { dado: [1.4, WOODP, 0xffd0a0], wall: ['calm_damask', RED2], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] }); line(13, 7, 17, 12, L, { dado: [1.4, WOODP, 0xffd0a0], wall: [PATT, BLUE2, 2.0, 2.6], floor: [MARB, 0xfff4e0], ceil: [COFF, CREAM] }); line(17, 7, 22, 12, L, { dado: [1.4, WOODP, 0xffe0c8], wall: [PATT, ROSE2, 2.0, 2.6], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] });
  line(8, 2, 13, 5, L, { dado: [1.4, WOODP, 0xffd0a0], wall: [PATT, BLUE2, 2.0, 2.6], floor: [OAK, 0xd8a070], ceil: [COFF, CREAM] }); line(17, 2, 22, 5, L, { dado: [1.4, WOODP, 0xffe0c8], wall: [PLAST, 0xffe2a8, 3.0], floor: [OAK, 0xe0b080], ceil: [COFF, 0xc8dcff] });
  for (const u of [9, 12, 18, 21]) dec(u % 2 ? 'west_painting_lady' : 'west_painting_oak', u, 6.78, 180, L, { y: 2.6 }); for (const u of [9.6, 13.5, 16.5, 20.4]) dec('wingback_chair', u, 5.3, 180, L);
  dec('cheval_mirror', 18.4, 11.6, 0, L); canopy(10, 10, 3.7, 3.3, L, RED2); canopy(20, 10, 3.7, 3.3, L, ROSE2); rug(11.4, 9.6, 1.6, 2.4, L, RED2); rug(18.4, 9.4, 1.6, 2.4, L, ROSE2); rug(15, 9.2, 1.4, 3.2, L, BLUE2); rug(10.5, 3.6, 2.4, 1.3, L, BLUE2); rug(19.5, 3.5, 2.6, 1.5, L, 0xffe0a0);
  for (const v of [8.4, 11.4]) dec('psx_bedside_table_1', 8.35, v, 90, L); for (const v of [8.6, 11.4]) dec('psx_bedside_table_2', 21.65, v, 270, L); WB('library_shelf_full', 12, 7, 180, L); B('mh_chest', 11, 7, 180, L); WB('west_dresser', 17, 10, 90, L); dec('painting_portrait', 9, 7.25, 0, L, { y: 2.6 }); dec('west_painting_mesa', 20.5, 7.25, 0, L, { y: 2.6 });
  for (const u of [9.6, 12]) win('u', 12, u, L, -1, 3.2); for (const u of [18, 20.4]) win('u', 12, u, L, -1, 3.2); WB('west_dresser', 12, 2, 180, L); WB('psx_shelf_mp_5', 17, 4, 90, L);
  B('royal_bed', 9, 9, 90, L, { nu: 2, nv: 2, span: 3.3 }); WB('psx_wardrobe_mp_1', 8, 7, 90, L); oakTable(11.5, 11.5, 2.2, 1.1, L, true); dec('wingback_chair', 12.3, 8, 250, L); dec('wall_torch', 8.25, 11.4, 90, L, { y: 2.2 });
  for (const u of [14, 15, 16]) win('u', 12, u, L, -1, u === 15 ? 4.2 : 3.4); dec('royal_throne', 15, 10.6, 0, L); both((m, f, ms) => B('brazier', ms(13), 11, 0, L)); dec('banner', 13.25, 8.5, 90, L, { y: 3 }); dec('banner', 16.75, 8.5, 270, L, { y: 3 });
  B('royal_bed', 19, 9, 270, L, { nu: 2, nv: 2, span: 3.3 }); WB('psx_wardrobe_mp_1_3', 21, 7, 270, L); dec('instrument_harp', 21.3, 11.3, 220, L); dec('planter', 17.5, 7.5, 0, L);
  WB('psx_wardrobe_mp_1_1', 8, 2, 90, L); WB('psx_wardrobe_mp_1_4', 8, 3, 90, L); B('sea_chest', 10, 2, 0, L); dec('armour_stand', 11.5, 2.5, 180, L); dec('item_hand_mirror', 10.5, 4.5, 0, L);
  B('psx_bed_4_1', 21, 2, 270, L); B('rocking_chair', 18, 3, 120, L); dec('psx_toy_brick_1', 19.5, 3.5, 0, L); dec('psx_toy_brick_1_2', 19.9, 3.8, 40, L); R.props.push({ key: 'crib_mobile', x: X(20.5), z: Z(2.6), ceil: true, y: L + 5 });
  /* the leads (the wings' roofs): a lantern roof in the middle of each, benches, the view */
  both((m) => { R.P.push({ s: 'roof', form: 'hip', p: [X(m(4)), L, Z(6)], size: [14, 3.2, 14], key: SLATE, tint: BLUE }); R.F.push({ k: 'wall', x0: X(m(2.2)), z0: Z(6), x1: X(m(5.8)), z1: Z(6), t: 13, ghost: true, rail: false, h: 3, y: L + 3, y0: L }); for (let u = 2; u < 6; u++) for (let v = 4; v < 8; v++) R.block[R.sq(m(u + 0.5), v)] = 'the lantern roof';
      dec('iron_garden_bench', m(1), 6, m(1) < 15 ? 90 : 270, L); dec('planter', m(0.6), 2.6, 0, L); dec('planter', m(0.6), 9.4, 0, L); dec('brass_telescope', m(1), 9, m(1) < 15 ? 200 : 160, L); });
}

/* ── FLOOR 3 (28 m): the Great Library, Merlin's Study, the War Room ── */
{ const L = L3;
  WW('v', 13, 2, 5, L, { doors: [[3.5, LEAF]] }); W('u', 5, 8, 22, L, { doors: [[10.5, LEAF], [19.5, LEAF]], gaps: [[14, 16]] });
  /* THE GREAT LIBRARY (2026-12-24): books on every wall, four double stacks, the aisles two squares wide in the middle, the reading desks under the chandelier */
  line(8, 5, 22, 12, L, { dado: [2.7, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] }); line(8, 2, 13, 5, L, { dado: [1.4, WOODP, 0xd8a070], wall: [PATT, 0x7888e0, 2.0, 2.6], floor: [OAK, 0xb88050], ceil: [COFF, 0x8098e0] }); line(17, 2, 22, 5, L, { dado: [2.2, WOODP, 0xffd0a0], wall: ['calm_damask', RED2], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] });
  line(13, 2, 17, 5, L, { dado: [1.5, WOODP, 0xffd0a0], wall: [PLAST, 0xffeccc, 2.9], floor: [OAK, 0xc89060], ceil: [COFF, CREAM] }); rug(15, 3.5, 1.4, 2.6, L, RED2);
  const LS = { h: 3.0 }; const wallCase = (u, v, f) => { R.lvl = L; R.block[R.sq(u, v)] = 'books'; for (const t of [-0.25, 0.25]) dec('library_shelf_full', f === 180 ? u + 0.5 + t : f === 90 ? u + 0.24 : u + 0.76, f === 180 ? v + 0.24 : v + 0.5 + t, f, L, LS); };
  for (let v = 5; v < 12; v++) { wallCase(8, v, 90); wallCase(21, v, 270); } for (const u of [9, 11, 12, 13, 16, 17, 18, 20]) wallCase(u, 5, 180); for (const u of [10, 13, 16, 19]) dec('library_shelf_full', u + (u < 15 ? 0.7 : 0.3), 11.76, 0, L, LS);
  for (const u of [11, 13, 16, 18]) for (const v of [7, 8, 9]) { R.block[R.sq(u, v)] = 'books'; for (const t of [-0.25, 0.25]) { dec('library_shelf_full', u + 0.68, v + 0.5 + t, 90, L, { h: 2.8 }); dec('library_shelf_full', u + 0.32, v + 0.5 + t, 270, L, { h: 2.8 }); } }
  rug(15, 8.5, 1.8, 4.4, L, RED2); for (const v of [7.6, 9.4]) for (const s of [-1, 1]) dec('cam_knight_chair', 15 + s * 0.5, v, v < 8 ? 180 : 0, L, { h: 1.5 }); R.props.push({ key: 'crystal_chandelier', x: X(15), z: Z(8.5), ceil: true, y: L + SH - 0.6, h: 2.0 }); rug(10.5, 3.6, 2.6, 1.4, L, 0x8898ff); rug(19.7, 3.6, 3.0, 1.6, L, RED2);
  B('psx_table_large_2', 14, 8, 90, L); B('psx_table_large_2', 15, 8, 90, L); dec('psx_open_book_mp_1', 14.8, 8.4, 30, L, { y: 0.8 }); dec('psx_book_mp_3', 15.6, 8.6, 0, L, { y: 0.8 }); dec('library_ladder', 9.05, 8.6, 90, L); dec('library_ladder', 20.95, 8.4, 270, L); dec('lectern', 15, 6, 180, L); dec('wingback_chair', 14, 11, 20, L); dec('wingback_chair', 16, 11, 340, L); rug(15, 11.2, 1.8, 1, L, RED2);
  for (const m of [9.5, 12, 18, 20.5]) win('u', 12, m, L, -1, 4); win('u', 12, 15, L, -1, 4.2);
  B('star_projector', 10, 3, 0, L); B('telescope', 8, 4, 135, L); WB('library_shelf_full', 8, 2, 90, L); B('exec_desk', 11, 2, 180, L); dec('crystalBall', 11.5, 2.4, 0, L, { y: 0.8 }); dec('star_chart', 10, 2.25, 0, L, { y: 2.4 }); dec('astronomical_clock', 12.4, 2.6, 270, L); R.props.push({ key: 'star_dome', x: X(10.5), z: Z(3.5), ceil: true, y: L + SH - 0.2 });
  R.lvl = L; R.block[R.sq(19, 3)] = 'the war table'; oakTable(19.5, 3.5, 3.4, 2.2, L, true); B('armour_stand', 21, 2, 270, L); WB('dojo_weapon_rack', 17, 4, 0, L); dec('banner', 19.5, 2.25, 0, L, { y: 3 }); dec('psx_chair_mp_1', 18.5, 4.3, 0, L); dec('psx_chair_mp_1', 20.5, 4.3, 0, L); dec('world_clocks', 17.25, 3.5, 90, L, { y: 2.4 });
  who('wizard', 10.6, 4.4, 20, L, say(0, 'wizard'));
}

/* ── THE BATTLEMENTS (35 m): the walk, the roofs, the towers, THE SPIRE ── */
{ const L = LB;
  /* the two blue roofs between the walk and the Spire (drawn; nobody walks them) and the rails that keep you off them */
  R.P.push({ s: 'roof', form: 'hip', p: [X(11.5), L, Z(6)], size: [28, 5.5, 10.5], ry: 90, key: SLATE, tint: BLUE }, { s: 'roof', form: 'hip', p: [X(18.5), L, Z(6)], size: [28, 5.5, 10.5], ry: 90, key: SLATE, tint: BLUE }, { s: 'roof', form: 'hip', p: [X(15), L, Z(9)], size: [14, 3, 7], key: SLATE, tint: BLUE });
  for (const q of [['v', 10, 2, 10], ['v', 20, 2, 10], ['u', 10, 10, 20], ['u', 2, 10, 14], ['u', 2, 16, 20], ['v', 14, 2, 4], ['v', 16, 2, 4]]) guard(q[0], q[1], q[2], q[3], L, 'stone');
  /* THE SPIRE ROOM in the Spire's foot (the Spire stands on it): the orrery, eight lights, the door to the sky (shut: the sky castle waits) */
  W('u', 4, 13, 17, L, { h: 5, doors: [[15, LEAF]], tint: PALE }); W('u', 8, 13, 17, L, { h: 5, tint: PALE }); W('v', 13, 4, 8, L, { h: 5, tint: PALE }); W('v', 17, 4, 8, L, { h: 5, tint: PALE });
  R.ceil(13, 4, 17, 8, L + 5, WOOD, 0x5a3c26);
  R.P.push({ s: 'cyl', p: [X(15), L + 5, Z(6)], r: 5.5, h: 17, seg: 18, key: WALL, tint: PALE }, { s: 'cyl', p: [X(15), L + 20.2, Z(6)], r: 6.0, h: 1.8, seg: 18, key: WALL, tint: STONE }, { s: 'cyl', p: [X(15), L + 21.75, Z(6)], r: 6.5, h: 0.25, seg: 18, key: WOOD, tint: 0x4a3626 }, { s: 'cyl', p: [X(15), L + 22, Z(6)], r: 6.5, h: 20, r2: 0, seg: 18, key: SLATE, tint: BLUE }, { s: 'cyl', p: [X(15), L + 42, Z(6)], r: 0.09, h: 4.2, seg: 6, tint: 0x403830 }, { s: 'box', p: [X(15) + 1.25, L + 44.6, Z(6)], size: [2.5, 1.4, 0.06], tint: RED, ds: true });
  B('astronomical_clock', 15, 6, 0, L); dec('brass_telescope', 13.6, 7.4, 225, L); dec('star_chart', 13.25, 6, 90, L, { y: 2.2 }); dec('giant_hourglass', 16.4, 7.4, 0, L); dec('wall_torch', 16.75, 5, 270, L, { y: 2.2 });
  R.P.push({ s: 'box', p: [X(15), L, r2(Z(8) - 0.2)], size: [1.9, 3.2, 0.12], key: PLK, tint: 0x3a4a7a }, { s: 'box', p: [X(15), L + 3.2, r2(Z(8) - 0.2)], size: [2.3, 0.25, 0.2], key: WALL, tint: GOLD }, { s: 'box', p: [X(15), L + 1.4, r2(Z(8) - 0.28)], size: [0.5, 0.5, 0.04], tint: GOLD, glow: 0.6 });
  /* the four corner towers' heads (drawn from the walk up: the shaft, the gallery, the cone, the flag); each weighs a short wall */
  for (const q of [[8, 0], [22, 0], [8, 12], [22, 12]]) { const x = X(q[0]), z = Z(q[1]); R.P.push({ s: 'cyl', p: [x, L, z], r: 3.4, h: 6, seg: 16, key: WALL, tint: PALE }, { s: 'cyl', p: [x, L + 4.4, z], r: 3.9, h: 1.6, seg: 16, key: WALL, tint: STONE }, { s: 'cyl', p: [x, L + 5.75, z], r: 4.4, h: 0.25, seg: 16, key: WOOD, tint: 0x4a3626 }, { s: 'cyl', p: [x, L + 6, z], r: 4.4, h: 12, r2: 0, seg: 16, key: SLATE, tint: BLUE }, { s: 'cyl', p: [x, L + 18, z], r: 0.09, h: 4, seg: 6, tint: 0x403830 }, { s: 'box', p: [x + 1.25, L + 20.4, z], size: [2.5, 1.4, 0.06], tint: RED, ds: true });
      R.F.push({ k: 'wall', x0: r2(x - 2.4), z0: z, x1: r2(x + 2.4), z1: z, t: 4.8, ghost: true, rail: false, h: 6, y: L + 6, y0: L }); }
  both((m, f) => { dec('brazier', m(9), 11, 0, L); dec('banner', m(8.3), 6, f(90), L, { y: 1.4 }); }); dec('brass_telescope', 15, 11.3, 180, L); dec('armour_stand', 12, 0.5, 180, L);
  who('knight', 9, 6, 270, L); who('swordfighter', 15, 11, 180, L);
}

/* ── THE WAYS OUT (all on floor 0, the upper court's level, but the sally port and the well, which are in the cellar) ── */
R.doors.push(
    { id: 'portal', wall: 's', x: X(15), leaf: LEAF, wide: true, label: 'CAME A LOT KINGDOM', sub: 'THE PORTAL · OUT TO THE UPPER COURT', action: { room: 'site_prebuilt_camelot_kingdom', at: 'portal' },
      desc: 'The great doors, or the man-sized door in them. Outside: the upper court, the two stairs, the Market, the wall, the woods.' },
    { id: 'kitchen', wall: 'free', x: X(6.5), z: r2(Z(10) - 0.5), face: 0, leaf: LEAF, label: 'CAME A LOT KINGDOM', sub: 'THE KITCHEN DOOR · OUT TO THE UPPER COURT', action: { room: 'site_prebuilt_camelot_kingdom', at: 'kitchen' },
      desc: 'The kitchen door. It is the door everything in the castle actually comes in by.' },
    { id: 'guard', wall: 'free', x: X(23.5), z: r2(Z(10) - 0.5), face: 0, leaf: LEAF, label: 'CAME A LOT KINGDOM', sub: 'THE GUARD DOOR · OUT TO THE UPPER COURT', action: { room: 'site_prebuilt_camelot_kingdom', at: 'guard' },
      desc: 'The guard room’s own door onto the court. The Knights use it so that nobody sees how late they are.' },
    { id: 'postern', wall: 'free', x: X(9.5), z: r2(Z(12) - 0.5), face: 0, leaf: LEAF, label: 'CAME A LOT KINGDOM', sub: 'THE SALLY PORT · OUT AT THE HILL’S FOOT', action: { room: 'site_prebuilt_camelot_kingdom', at: 'postern' },
      desc: 'A low door at the end of the passage. It lets out in the foot of the castle hill, beside the Grand Stair, which the besiegers should have found suspicious.' });
R.lvl = L0; R.must.push(R.sq(15, 11), R.sq(14, 11), R.sq(6, 9), R.sq(23, 9)); R.lvl = LU; R.must.push(R.sq(9, 11), R.sq(9, 10));
R.spawn = { x: X(15), z: Z(11.3), face: 0 };
R.lines = (!OLDN[0] || !OLDN[1]) && PREV ? PREV.l : OLDN[0].l.concat(OLDN[1].l).filter(l => !/moat|Why brick a cave|two|tower top/i.test(l));
R.stops = [[15, 11, L0], [10.5, 3, L0], [19.5, 3, L0], [2.5, 6, L0], [6.5, 3, L0], [6.5, 5.5, L0], [6.5, 8.5, L0], [27.5, 5, L0], [23.5, 3, L0], [23.5, 5.5, L0], [23.5, 8.5, L0], [8.5, 0.5, L0],
    [4, 5, LU], [23, 8.4, LU], [0.5, 9.5, LU], [9.6, 7, LU], [8.5, 5, LU], [15, 5, LU], [10.5, 3, LU], [15, 3, LU], [19.5, 3, LU], [20.5, 7, LU], [10.5, 11, LU], [19.5, 11, LU],
    [12.5, 0.5, L1], [15, 5, L1], [9, 8, L1], [21, 8, L1], [15, 11, L1], [10.5, 3, L1], [19.5, 3, L1], [4, 6, L1], [26, 4, L1],
    [16.5, 0.5, L2], [15, 6, L2], [11, 10, L2], [15, 9.5, L2], [19, 8, L2], [10.5, 3.5, L2], [19.5, 3.5, L2], [1, 4, L2], [29, 4, L2],
    [21, 0.5, L3], [15, 9, L3], [10.5, 3.5, L3], [18, 4.4, L3],
    [12, 1.5, LB], [9, 6, LB], [21, 6, LB], [15, 11, LB], [15, 3, LB], [15, 7, LB]];
check('the castle', R);

/* THE LIT STONE: every stone part in small pale blocks; ceilings and floors-from-below lit */
R.P.forEach(p => { if (p.key === WALL) { if (p.gain == null) p.gain = 2.4; if (!p.uvKeep) p.uv = 2.8; if (p.glow == null) p.glow = p.under ? 0.45 : 0.1; } if (p.under && p.size && p.size[1] === 0.14 && p.key === WOOD) { p.gain = 1.9; p.glow = 0.22; } });
/* ── the room's text ── */
const M = [], F = R.F.concat([{ k: 'arch', id: 'cam:palace:in', x: 0, z: 0, y: 0, parts: R.P }]);
if (R.inner.length) F.push({ k: 'texbuilding', id: 'cam:palace:doors', x: 0, z: 0, w: 2, d: 2, rot: 0, storeys: 1, skin: false, doorsOnly: true, leaf: 'leaf_wooden', inner: R.inner });
M.push("        /* CAMELOT-PALACE-BEGIN — CAME A LOT CASTLE, ONE STACKED BUILDING (2026-11-15): written by `node bake-camelot-castle.js` from the approved plan (docs/plans/camelot/camelot_castle_stacked_plan.png). Never hand-edit between the markers; edit the tool and rerun. */");
M.push('        site_prebuilt_camelot_palace: {');
["label: 'CAME A LOT CASTLE',", "sub: 'THE THRONE HALL · THE GREAT STAIR · THE ROYAL FLOOR · THE LIBRARY · THE BATTLEMENTS · MERLIN’S UNDERCROFT',", "kind: 'box', site: 'prebuilt_camelot', part: 'palace',",
 "shell: hqCastleShell({ w: " + R.W + ", d: " + R.D + ", plate: { x: " + R.spawn.x + ", z: " + r2(R.D / 2 - 1.2) + ", y: " + (L0 + 4.4) + " },",
 "                       sunShadow: false, propShadow: false, mood: { lamp: 0xffd090, glow: 0xffb060, strip: 0xffe0b0, light: 0xfff2e0, ambient: 1.3 } }),   // no sun shadow: an open room (the roof walk needs the sky) whose floors would stand in the shadow of the floors over them (three-renderer.js _hqShadowArm)",
 "parti: 'One palace on six levels, every floor over the last: the cellar under the throne, the hall two floors high with a gallery round it, the royal rooms, the library, the roof walk; one long stair up the north wall joins them.',",
].forEach(l => M.push('            ' + l));
M.push('            terrain: {'); M.push("                res: 0.4375, floor: 'cobblestone', cliff: 'castle_wall', path: 'cobblestone',"); M.push('                noise: { amp: 0, scale: 5 }, crag: false,');
M.push('                features: ['); F.forEach(f => M.push('                    ' + J(f) + ',')); M.push('                ],'); M.push('            },');
M.push('            doors: ['); R.doors.forEach(d => M.push('                ' + J(d) + ',')); M.push('            ],');
M.push('            counters: [],'); M.push('            props: ['); for (let i = 0; i < R.props.length; i += 4) M.push('                ' + R.props.slice(i, i + 4).map(J).join(', ') + ',');
M.push('            ],'); M.push('            agents: [],'); M.push('            npcSpots: ' + J(R.npc) + ','); M.push('            onlineSpots: [],');
M.push('            lines: ' + J(R.lines) + ','); M.push('            spawn: ' + J(R.spawn) + ','); M.push('        },'); M.push('        /* CAMELOT-PALACE-END */');
const block = M.join('\n') + '\n';
console.log(JSON.stringify({ rows: R.F.length, parts: R.P.length, props: R.props.length, leaves: R.inner.length, natives: R.npc.length, bytes: block.length }));
console.log('ends ' + JSON.stringify({ well_camelot_b: { wall: 'free', x: X(20), z: Z(11.5), face: 270 } }));

/* ── write, then walk it: compile the room from the written data.js and reach every stop from the spawn on the walker's own rule ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const END = '        /* CAMELOT-PALACE-END */\n', b0 = src.indexOf('        /* CAMELOT-PALACE-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const a = src.indexOf('        /* CAMELOT-KINGDOM-BEGIN'); if (a < 0) throw new Error('the kingdom block was not found in data.js'); src = src.slice(0, a) + block + src.slice(a); }
const tmp = path.join(require('os').tmpdir(), 'ew-palace-' + process.pid + '.js'); fs.writeFileSync(tmp, src);
let bad = 0;
try {
    const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp }), id = 'site_prebuilt_camelot_palace';
    const res = JSON.parse(vm.runInContext(`(function () { var info = hqTerrainInfo('${id}'), R = info.rules, S = ${JSON.stringify(R.spawn)}, st = 0.4375, seen = {}, q = [], out = { stops: [], n: 0 };
        var y0 = hqTerrainFeet(info, S.x, S.z, null); if (y0 == null) return JSON.stringify({ err: 'the spawn is not walked' });
        var key = function (x, z, y) { return Math.round(x / st) + ',' + Math.round(z / st) + ',' + Math.round(y / 1.75); };
        q.push([S.x, S.z, y0]); seen[key(S.x, S.z, y0)] = 1; out.spawnY = y0;
        while (q.length) { var c = q.pop(); out.n++; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (d) { var x = c[0] + d[0], z = c[1] + d[1], y = hqTerrainFeet(info, x, z, c[2]);
            if (y == null || y - c[2] > R.climb + 0.01) return; var k = key(x, z, y); if (seen[k]) return; seen[k] = 1; q.push([x, z, y]); }); }
        var near = function (p) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) if (seen[key(p[0] + i * st, p[1] + j * st, p[2])]) return true; return false; };
        out.stops = ${JSON.stringify(R.stops.map(s => [X(s[0]), Z(s[1]), s[2]]))}.map(near);
        out.pads = (info.pads || []).map(function (p) { return [p.door && p.door.id, near([p.x, p.z, p.h]), p.h]; });
        var nan = 0; (info.walls || []).concat(info.bridges || []).forEach(function (r) { for (var k in r) if (typeof r[k] === 'number' && !isFinite(r[k])) nan++; }); out.nan = nan;
        return JSON.stringify(out); })()`, D2));
    if (res.err) { console.log(id + ': ' + res.err); bad++; }
    else { const miss = R.stops.filter((s, i) => !res.stops[i]), padMiss = res.pads.filter(p => !p[1]).map(p => p[0]);
        console.log(id + ': spawn at ' + res.spawnY + ' m · walked ' + res.n + ' spots, ' + (R.stops.length - miss.length) + '/' + R.stops.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + ' · doors ' + JSON.stringify(res.pads) + ' · NaN ' + res.nan);
        bad += miss.length + padMiss.length + res.nan; }
} finally { fs.unlinkSync(tmp); }
if (bad && !process.env.PALACE_FORCE) { console.error('the walk check failed (' + bad + ')'); process.exit(1); }
if (DRY) process.exit(0);
fs.writeFileSync(file, src);
console.log('data.js: site_prebuilt_camelot_palace written (' + block.length + ' bytes)');
