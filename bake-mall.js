#!/usr/bin/env node
/* bake-mall.js — THE BAYSIDE MALL, THE INSIDE (2026-11-20; mondo: "the mall needs to be redone, since its outside looks nothing like its inside.
   It needs to be a real physical building inside disaster city" · "Own room, 2 or 3 plots. 2 floors. Yes. Sure. GO ahead").
   Writes ONE room, `site_prebuilt_bayside_mall` (site prebuilt_downtown, part `mall`), into data.js between BAYSIDE-MALL-BEGIN / END, and
   re-keys what pointed at the old hall (`site_prebuilt_downtown_mall`, retired here). `--dry-run` prints the counts and the walk check.
   Never hand-edit between the markers.
   THE BOX IS NOT IN THIS FILE: `docs/disaster-city/mall/box.js` holds the size, the halls, the blocks, the doors and the roof, and the
   city's own tool draws the OUTSIDE from the same numbers (districts/B.js mallShell). The room is the building: 20 x 11 squares, the same
   compass as the city, a place here = the city place minus (171.5, 22.75).
   HOW IT STANDS (the castle's rules, bake-camelot-castle.js, whose kit this tool carries):
   - the FIELD is the ground floor. A shop block you do not walk into is solid (`plateau` 5.25 m): its TOP is the upper floor (the galleries,
     the food court). Over a hall walked on both floors (the Arcade, the Department Store, the staff passage) and across a hall the upper
     floor is a `bridge` slab; slabs and solid tops overlap by half a metre.
   - a stair and an escalator are `ramp` rows on the field: nothing walked lies under them.
   - an upper wall or rail carries `y0`, its own foot, and hangs over the walker below.
   Notes: docs/notes/areas-complexes.md "THE BAYSIDE MALL". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run');
const BOX = require('./docs/disaster-city/mall/box.js');
const { C, NU, NV, W, D, UP, EAVE, T, K, ATR, COURT } = BOX, X = BOX.lx, Z = BOX.lz, TH = 0.3, DW = 1.75, DH = 2.2, E = 0.14;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const DATA = require('./load-data.js').loadGameData();
const CAT = vm.runInContext('DOOR_HQ.catalogue', DATA), RACES = vm.runInContext('AVAILABLE_RACES', DATA);
const ID = 'site_prebuilt_bayside_mall', OLD = 'site_prebuilt_downtown_mall', CITY = 'site_prebuilt_downtown_streets';

/* ── THE KIT ── */
const F = [], P = [], props = [], doors = [], npc = [], inner = [], shops = [], stops = [];
let wn = 0;
/* a wall on a square line: axis 'u' = west-east on the line v = at; 'v' = north-south on the line u = at; a..b squares.
   o: h, y0 (its foot), key / tint / gain, glass, doors [[middle, leaf]], gaps [[from, to]], draw: false, walk: false */
function wall(axis, at, a, b, o) { o = o || {}; const h = o.h || EAVE, y0 = o.y0 || 0, k = (++wn % 7) * 0.003; a += k; b -= k;   // (two wall rows with the very same ends are ONE wall to the engine)
    const seg = (s0, s1) => { if (s1 - s0 < 0.02) return; const m = (s0 + s1) / 2, L = (s1 - s0) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m);
        if (o.draw !== false && o.clear) { clearPane(axis, px, pz, s0, s1, y0, h); }
        else if (o.draw !== false) { const p = { s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, TH] : [TH, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.gain) p.gain = o.gain; if (o.glow) p.glow = o.glow; if (o.glass) { p.kind = 'glass'; p.uv = 7; } P.push(p); }
        if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: r2(pz), x1: r2(X(s1) - e), z1: r2(pz) } : { x0: r2(px), z0: r2(Z(s0) + e), x1: r2(px), z1: r2(Z(s1) - e) }, { t: TH, ghost: true, rail: false });
            row.h = h; row.y = r2(y0 + h); if (y0 > 0) row.y0 = r2(y0); F.push(row); } };
    const cuts = (o.doors || []).map(d => ({ a: d[0] - (d[2] || DW) / 2 / C, b: d[0] + (d[2] || DW) / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
    let cur = a;
    cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
        const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), fr = 0xf4f2ec;
        const dw = c.d[2] || DW, dh = c.d[2] ? 2.6 : DH;
        if (h > dh + 0.05) { if (o.clear) clearPane(axis, px, pz, m - dw / 2 / C, m + dw / 2 / C, y0 + dh, h - dh); else { const p = { s: 'box', p: [r2(px), r2(y0 + dh), r2(pz)], size: axis === 'u' ? [dw, r2(h - dh), TH] : [TH, r2(h - dh), dw], uv: [3.5, 1.75], under: true }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.gain) p.gain = o.gain; if (o.glass) { p.kind = 'glass'; p.uv = 7; } P.push(p); } }
        [-1, 1].forEach(sd => P.push({ s: 'box', p: axis === 'u' ? [r2(px + sd * (dw / 2 + 0.06)), r2(y0), r2(pz)] : [r2(px), r2(y0), r2(pz + sd * (dw / 2 + 0.06))], size: axis === 'u' ? [0.12, dh + 0.1, TH + 0.08] : [TH + 0.08, dh + 0.1, 0.12], tint: fr }));
        P.push({ s: 'box', p: [r2(px), r2(y0 + dh), r2(pz)], size: axis === 'u' ? [dw + 0.24, 0.12, TH + 0.08] : [TH + 0.08, 0.12, dw + 0.24], tint: fr });
        if (c.d[1] && c.d[1] !== 'none') { const r = { x: r2(px), z: r2(pz), rot: axis === 'u' ? 0 : 90, w: DW - 0.2, leaf: c.d[1] }; if (y0 > 0) r.y = r2(y0); inner.push(r); } });
    seg(cur, b); }
const solid = (u0, v0, u1, v1, h) => F.push({ k: 'plateau', x: r2((X(u0) + X(u1)) / 2), z: r2((Z(v0) + Z(v1)) / 2), w: r2((u1 - u0) * C), d: r2((v1 - v0) * C), h, edge: 0.1 });
const deck = (u0, v0, u1, v1, y, key) => { const ew = (u1 - u0) >= (v1 - v0);
    F.push(ew ? { k: 'bridge', x0: r2(X(u0)), z0: r2(Z((v0 + v1) / 2)), x1: r2(X(u1)), z1: r2(Z((v0 + v1) / 2)), w: r2((v1 - v0) * C), y, key: key || 'terrazzo', rails: false, plain: true }
              : { k: 'bridge', x0: r2(X((u0 + u1) / 2)), z0: r2(Z(v0)), x1: r2(X((u0 + u1) / 2)), z1: r2(Z(v1)), w: r2((u1 - u0) * C), y, key: key || 'terrazzo', rails: false, plain: true }); };
/* a glass balustrade on an upper floor's edge: a white rail on posts, a glass pane under it, and a low hung wall */
const guard = (axis, at, a, b, y) => { if (b - a < 0.05) return; const m = (a + b) / 2, L = (b - a) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), sz = (w, h, t) => axis === 'u' ? [r2(w), h, t] : [t, h, r2(w)];
    P.push({ s: 'box', p: [r2(px), r2(y + 1.02), r2(pz)], size: sz(L, 0.07, 0.09), tint: T.WHITE }, { s: 'box', p: [r2(px), r2(y + 0.08), r2(pz)], size: sz(L - 0.1, 0.9, 0.03), key: K.gSq, tint: T.SKYGLASS, kind: 'glass', glow: 0.55, ds: true });
    for (let s = a; s <= b + 0.001; s += 0.5) P.push({ s: 'box', p: axis === 'u' ? [r2(X(s)), y, r2(pz)] : [r2(px), y, r2(Z(s))], size: [0.07, 1.05, 0.07], tint: T.WHITE });
    F.push(Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(a) + 0.15), z0: r2(pz), x1: r2(X(b) - 0.15), z1: r2(pz) } : { x0: r2(px), z0: r2(Z(a) + 0.15), x1: r2(px), z1: r2(Z(b) - 0.15) }, { t: TH, ghost: true, rail: false, y: r2(y + 1.1), y0: y })); };
const ceil = (u0, v0, u1, v1, y, tint) => P.push({ s: 'box', p: [r2((X(u0) + X(u1)) / 2), r2(y - 0.2), r2((Z(v0) + Z(v1)) / 2)], size: [r2((u1 - u0) * C), 0.14, r2((v1 - v0) * C)], under: true, uv: 3.5, key: K.plaster, tint: tint != null ? tint : T.CREAM, gain: 2.3, glow: 0.45 });
const sign = (words, u, y, v, w, h, ry, fg, bg, glow) => P.push(BOX.sign(words, X(u), y, Z(v), w, h, ry, fg, bg, glow));
const box = (u, y, v, w, h, d, o) => P.push(Object.assign({ s: 'box', p: [r2(X(u)), y, r2(Z(v))], size: [w, h, d] }, o || {}));
const prop = (key, u, v, face, x) => { const o = Object.assign({ key, x: r2(X(u)), z: r2(Z(v)) }, face != null ? { face } : {}, x || {}); if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } if ((u > 5.9 && u < 14.3 || u > 15.7) && (o.y || 0) < 4) o.floor = true; props.push(o); return o; };
const up = (key, u, v, face, x) => prop(key, u, v, face, Object.assign({ y: UP }, x || {}));
const who = (race, u, v, face, y, say) => { const n = { x: r2(X(u)), z: r2(Z(v)), face: face || 0, race }; if (y) n.y = y; if (say) n.say = say; npc.push(n); };
const stop = (u, v, y) => stops.push([r2(X(u)), r2(Z(v)), y || 0]);
const SAND = BOX.wallM(T.SAND), CREAM = BOX.wallM(T.CREAM), CORAL = BOX.wallM(T.CORAL, K.plaster), GLS = { clear: true };
/* a see-through glass wall (three-renderer.js arch `kind: 'clear'`): the pane, white mullions a half square apart, a transom at 3.3 m and one under the upper floor */
function clearPane(axis, px, pz, s0, s1, y0, h) { const L = (s1 - s0) * C; if (L < 0.05) return;
    P.push({ s: 'box', p: [r2(px), r2(y0), r2(pz)], size: axis === 'u' ? [r2(L), h, 0.04] : [0.04, h, r2(L)], tint: 0xcfeeff, kind: 'clear', glow: 0.1 });
    const bar = (m, y, bh, bl) => P.push({ s: 'box', p: axis === 'u' ? [r2(X(m)), r2(y), r2(pz)] : [r2(px), r2(y), r2(Z(m))], size: axis === 'u' ? [bl, bh, 0.12] : [0.12, bh, bl], tint: 0xf4f4f2 });
    for (let s = Math.ceil(s0 * 2 - 0.01) / 2; s <= s1 + 0.001; s += 0.5) bar(s, y0, h, 0.1);
    [3.3, UP - 0.2].forEach(y => { if (y > y0 + 0.2 && y < y0 + h - 0.2) bar((s0 + s1) / 2, y, 0.1, r2(L)); }); }

/* ── THE FIELD: the solid shop blocks (their tops are the upper floor), the stair's landing ── */
/* (2026-12-25, THE CITY'S INSIDES: the blocks are walked in now, shops under a slab. Still solid: the shuttered unit, and the two store rooms either side of the staff passage) */
[[13, 7, 14, 9], [17, 0, 18, 4], [19, 0, 20, 4]].forEach(q => solid(q[0], q[1], q[2], q[3], UP));
solid(4, 0, 6, 1, UP);                                                                 // the wide stair's landing, at the north end of the west cross hall
F.push({ k: 'ramp', x0: r2(X(5)), z0: r2(Z(4)), x1: r2(X(5)), z1: r2(Z(1) - 0.4), w: 5.25, h0: 0, h1: UP, stairs: true, model: 'glass', edge: 0.15 });   // THE WIDE STAIR (10.5 m for 5.25: 1 in 2)
F.push({ k: 'rail', x0: r2(X(5)), z0: r2(Z(3.9)), x1: r2(X(5)), z1: r2(Z(1.1)), y0: 0.15, y1: r2(UP - 0.2), model: 'pipe', block: false });
/* THE ESCALATORS: two side by side in the long concourse, up east onto the middle bridge (30 degrees: the run is the rise / tan 30).
   The pack's escalator is the incline PLUS a level landing past either end (three-renderer.js _spEscalatorFit: "the landings past either end of
   0 … L"): 2.4 m at the foot, 2.8 m at the head, its plate 0.1 m under the floor. So the ramp is the incline alone (never run into the floor
   it reaches: mondo 11-20, "fix how those escalators are clipping into the floor they are supposed to reach"), the upper floor's slab starts
   where the head landings END, and the landings themselves are the floor in between: a walked slab that is not drawn (`hide`) lies in them. */
const ESC = { run: r2(UP / Math.tan(Math.PI / 6)), u0: 6.9, dz: 0.95, w: 1.75, land: 2.82 };
ESC.x0 = r2(X(ESC.u0)); ESC.x1 = r2(ESC.x0 + ESC.run); ESC.xb = r2(ESC.x1 + ESC.land); ESC.ub = (ESC.xb + W / 2) / C; ESC.u1 = (ESC.x1 + W / 2) / C; ESC.hv = (ESC.dz + ESC.w / 2 + 0.06) / C;
[-ESC.dz, ESC.dz].forEach(dz => F.push({ k: 'ramp', x0: ESC.x0, z0: r2(Z(5) + dz), x1: ESC.x1, z1: r2(Z(5) + dz), w: ESC.w, h0: 0, h1: UP, escalator: true, edge: 0 }));
F.push({ k: 'bridge', x0: r2(ESC.x1 - 0.45), z0: r2(Z(5)), x1: r2(ESC.xb + 0.5), z1: r2(Z(5)), w: r2(2 * ESC.hv * C), y: UP, rails: false, plain: true, hide: true });   // the head landings, walked

/* ── THE SLABS (5.25 m) ── */
deck(0, 0, 4 + E, 4, UP);                                                              // over THE ARCADE
deck(0, 6, 4, 11, UP);                                                                 // over THE DEPARTMENT STORE
deck(2.5, 4 - E, 4, 6 + E, UP);                                                        // the west bridge: the arcade's upper room to the store's
deck(4 - E, 7, 6 + E, 8, UP);                                                          // the store's bridge across the west cross hall
deck(ESC.ub, 4 - E, 12, 6 + E, UP);                                                      // THE MIDDLE BRIDGE (the escalators' head)
deck(12, 4 - E, 13, 6 + E, UP); deck(17, 4 - E, 18, 6 + E, UP);                        // THE RING round the atrium: west, east,
deck(14 - E, 2, 16 + E, 3, UP); deck(14 - E, 7, 16 + E, 8, UP);                        // north, south
deck(18 - E, 0, 19 + E, 4, UP);                                                        // over the staff passage
deck(6 - E, 0, 13, 4 + E, UP); deck(13 - E, 0, 14 + E, 3 + E, UP);                      // over the north block's shops,
deck(6 - E, 6 - E, 13 + E, 11, UP); deck(13, 9 - E, 14 + E, 11, UP);                    // the south block's,
deck(16 - E, 0, 17 + E, 3 + E, UP); deck(17 - E, 6 - E, 20, 11, UP); deck(16 - E, 7 - E, 17, 11, UP);   // THE LIMITED FORM, and the food court over FORM 365 and OCCAM'S

/* ── THE OUTER WALLS (ground to eaves; glass at the halls' ends; the doorways) ── */
wall('v', 0, 0, 3, CREAM); wall('v', 0, 3, 7, Object.assign({ doors: [[5, 'none', 2.5]] }, GLS)); wall('v', 0, 7, 11, SAND);                    // west: THE MAIN DOORS
wall('v', 20, 0, 3, CREAM); wall('v', 20, 3, 7, Object.assign({ doors: [[5, 'none', 2.5]] }, GLS));                                           // east: THE SEA DOORS
wall('v', 20, 7, 11, Object.assign({ h: UP }, SAND)); wall('v', 20, 7, 11, Object.assign({ h: EAVE - UP, y0: UP }, GLS));   // the food court's glass wall, whole (THE CLEAR SEA FRONT, 2026-11-22: the sea terrace and its two doors are gone)
wall('u', 0, 0, 3, CREAM); wall('u', 0, 3, 7, GLS); wall('u', 0, 7, 13, SAND);                                                           // north
wall('u', 0, 13, 17, Object.assign({ h: UP, doors: [[15, 'none']] }, SAND)); wall('u', 0, 13, 17, Object.assign({ h: EAVE - UP, y0: UP }, GLS));   // the closet door under the east hall's north window
wall('u', 0, 17, 20, Object.assign({ doors: [[18.5, 'none']] }, CREAM));                                                                 // THE STAFF DOOR
wall('u', 11, 0, 3, SAND); wall('u', 11, 3, 7, Object.assign({ doors: [[5, 'none', 2.5]] }, GLS)); wall('u', 11, 7, 13, SAND);               // south: THE WEST CANAL DOORS
wall('u', 11, 13, 17, Object.assign({ doors: [[15, 'none', 2.5]] }, GLS)); wall('u', 11, 17, 20, SAND);                                       // THE CANAL DOORS

/* ── THE UPPER SHOPS: a set-back row of units on each solid block (thin walls: nobody goes in), the galleries in front of them ── */
[['north', 3], ['south', 7], ['staff', 3]].forEach(([k, vv]) => { const m = BOX.BLOCKS[k].mass, o = Object.assign({ h: EAVE - UP, y0: UP }, CREAM);
    /* (their fronts are open shops now: THE OPEN SHOPS below) */ void vv;   // (a hung wall hangs only if its foot is over the highest ground under the WHOLE piece: the staff passage runs under this one)
    if (m[0] > 0.5) wall('v', m[0], m[1], m[3], o); if (m[2] < NU - 0.5) wall('v', m[2], m[1], m[3], o); });
/* the staff passage's side walls (ground) and the arcade's and the store's piers */
wall('v', 18, 0, 4, Object.assign({ h: UP, walk: false }, CREAM)); wall('v', 19, 0, 4, Object.assign({ h: UP, walk: false }, CREAM)); wall('v', 17, 0, 3, Object.assign({ h: UP, walk: false }, CREAM));
[[0.15, 4], [3.85, 4], [0.15, 6], [3.85, 6]].forEach(q => box(q[0], 0, q[1], 0.6, UP, 0.6, CORAL));
box(2, UP - 0.9, 4, 14, 0.9, 0.5, CORAL); box(2, UP - 0.9, 6, 14, 0.9, 0.5, CORAL);
sign('THE ARCADE', 2, UP - 0.78, 4 + 0.08, 7.5, 0.66, 0, '#ffffff', '', 0.7); sign('DEPARTMENT STORE', 2, UP - 0.78, 6 - 0.08, 9.5, 0.66, 180, '#ffffff', '', 0.7);

/* ── THE OPEN SHOPS (2026-12-25, mondo's OK on the floor plans): every block is walked in: a slab over it, a wall between two shops, glass and an
   open gate a square wide in front. One shop is shuttered for good (OUT OF BUSINESS, square 13, 7..9) ── */
{ const HW = 5.0, PL = (tint, key) => ({ h: HW, key: key || K.plaster, tint, gain: 2.3 });
  wall('v', 6, 1, 4, PL(T.CORAL)); [8, 10].forEach(u => wall('v', u, 0, 4, PL(T.CREAM))); wall('v', 12, 0, 4, PL(T.CREAM)); wall('u', 3, 12, 14, PL(T.CREAM)); wall('v', 13, 3, 4, PL(T.CORAL));
  /* a front on the line v = at (or u = at): the pane with its plinth, the open gate square, the fascia with the lit name, the gate's drum */
  const front = (ax, at, a, b, gate, name, bg, out, y0) => { y0 = y0 || 0; const G = (s0, s1, y, h, t, o, d) => { const m = (s0 + s1) / 2, L = r2((s1 - s0) * C); y = r2(y + y0); P.push(Object.assign({ s: 'box', p: ax === 'u' ? [r2(X(m)), y, r2(Z(at) + (d || 0) * out)] : [r2(X(at) + (d || 0) * out), y, r2(Z(m))], size: ax === 'u' ? [L, h, t] : [t, h, L] }, o)); };
      G(a, b, 3.0, 2.2, 0.36, { key: K.plaster, tint: bg, gain: 1.8 }); G(a, b, 2.92, 0.1, 0.5, { tint: 0xf4f2ec, gain: 1.4 }); G(a, b, 4.5, 0.08, 0.44, { tint: 0xffe6b0, glow: 0.9 });
      const seg = [[a, gate[0]], [gate[1], b]].filter(q => q[1] - q[0] > 0.05);
      seg.forEach(q => { G(q[0], q[1], 0, 0.45, 0.4, { key: 'marble_light', tint: 0xe8e2d6 }); G(q[0], q[1], 0.45, 2.5, 0.04, { tint: 0xcfeeff, kind: 'clear', glow: 0.1 }); for (let t = q[0]; t <= q[1] + 0.01; t += (q[1] - q[0]) / Math.max(1, Math.round((q[1] - q[0]) * 2))) G(t - 0.012, t + 0.012, 0.45, 2.5, 0.12, { tint: 0xf4f2ec }); wall(ax, at, q[0], q[1], { h: 3, y0, draw: false }); });
      gate.forEach(t => G(t - 0.05, t + 0.05, 0, 3.0, 0.42, { key: 'marble_light', tint: 0xf4efe4 }));
      const m = (a + b) / 2, w = Math.min((b - a) * C - 0.6, 6.0), ry = ax === 'u' ? (out > 0 ? 0 : 180) : (out > 0 ? 90 : 270), n = Math.min(1, w / (0.42 * name.length)); P.push(BOX.sign(name, ax === 'u' ? X(m) : X(at) + 0.2 * out, r2(y0 + 3.3), ax === 'u' ? Z(at) + 0.2 * out : Z(m), w, r2(0.95 * Math.max(0.55, n)), ry, '#ffffff', '', 0.9)); };
  front('u', 4, 6, 8, [7.0, 7.95], 'DOORS R US', 0x2f6fb8, 1); front('u', 4, 8, 10, [8.05, 9.0], 'KEYS & KEYS', 0x9a2f3a, 1); front('u', 4, 10, 12, [11.0, 11.95], 'TAPE WORLD', 0x4a2f8a, 1); front('v', 14, 0, 3, [1.0, 2.0], 'RECORDS', 0xd87a1e, 1);
  front('u', 4, 12, 13, [12.05, 12.95], 'PHONES', 0x1f8a5a, 1);
  /* each its own floor, ceiling and lights */
  const room = (u0, v0, u1, v1, key, tint, ct, y0, dim) => { y0 = y0 || 0; P.push({ s: 'box', p: [r2(X((u0 + u1) / 2)), r2(y0 + (y0 ? 0.005 : 0)), r2(Z((v0 + v1) / 2))], size: [r2((u1 - u0) * C - 0.3), 0.025, r2((v1 - v0) * C - 0.3)], key, tint, uv: 3.5, gain: 1.5 }, { s: 'box', p: [r2(X((u0 + u1) / 2)), r2(y0 + 3.7), r2(Z((v0 + v1) / 2))], size: [r2((u1 - u0) * C - 0.3), 0.14, r2((v1 - v0) * C - 0.3)], under: true, uv: 3.5, key: 'urban:TileGeneric1a', tint: ct || 0xffffff, gain: dim ? 1 : 1.8, glow: dim ? 0.05 : 0.2 }); if (dim) return;
      for (let u = u0 + 0.5; u < u1; u++) for (let v = v0 + 0.5; v < v1; v += 1) if ((Math.floor(u) + Math.floor(v)) % 2 === 0) props.push({ key: 'jsch_ceiling_light', x: r2(X(u)), z: r2(Z(v)), ceil: true, y: r2(y0 + 3.66) }); };
  room(6, 0, 8, 4, 'urban:CarpetPlain1a', 0x6a8ab0); room(8, 0, 10, 4, 'urban:TileLinoleum1a', 0xe8d8c0); room(10, 0, 12, 4, 'urban:CarpetPattern1a', 0x9a80c8, 0x3a2a70, 0, true); room(12, 0, 14, 3, 'urban:WoodFlooring1a', 0xd8b080, 0x6a3018, 0, true); room(12, 3, 13, 4, 'urban:TileGeneric1a', 0xffffff);
  const back = (u0, u1, v, tint, key, y0, sd) => P.push({ s: 'box', p: [r2(X((u0 + u1) / 2)), y0 || 0, r2(Z(v) + 0.19 * (sd || 1))], size: [r2((u1 - u0) * C - 0.3), 3.7, 0.06], key: key || 'urban:WoodCladding2a', tint, gain: 1.7, uv: 1.75 });
  /* DOORS R US: doors, standing for sale in frames down both walls and in a row on the floor */
  back(6, 8, 0, 0x86b0e0, 'urban:PlasterWallPainted1a');
  const DR = ['psx_door_1_loose', 'psx_door_2_loose', 'psx_door_3_loose', 'psx_door_4_loose', 'psx_door_mp_1_loose', 'psx_door_mp_6_loose'];
  [0.6, 1.0, 1.4, 1.8, 2.2, 2.6, 3.0].forEach((v, i) => { prop(DR[i % 6], 6.1, v, 90); prop(DR[(i + 2) % 6], 7.9, v, 270); }); [6.35, 6.7, 7.05, 7.4, 7.7].forEach((u, i) => prop(DR[(i + 4) % 6], u, 0.12, 180));
  prop('psx_doorway_door_mp_1', 6.6, 1.6, 180); prop('store_door', 6.6, 2.6, 180); prop('form_counter', 7.45, 0.75, 180); props.push({ floor: true, key: 'cash_register', x: r2(X(7.45)), z: r2(Z(0.75)), y: 1.15, face: 180 }); prop('price_tag', 6.6, 2.62, 180, { y: 1.4 });
  [[7.3, 1.5], [7.3, 2.3], [6.6, 0.8]].forEach((q, i) => { prop(['psx_doorway_door_mp_1', 'store_door', 'lone_door'][i], q[0], q[1], 180); prop('price_tag', q[0], q[1] + 0.04, 180, { y: 1.4 }); }); prop('sale_banner', 7, 0.1, 180, { y: 2.3 }); prop('potted_plant', 6.2, 3.7, 0); prop('door_stack', 7.75, 3.4, 270);
  /* KEYS & KEYS: boards of keys, a counter, locks and safes */
  back(8, 10, 0, 0xc8986a);
  [8.35, 8.85, 9.35, 9.75].forEach(u => prop('key_rack', u, 0.1, 180, { y: 1.3 })); [0.8, 1.4, 2.0, 2.6].forEach(v => { prop('key_rack', 8.08, v, 90, { y: 1.3 }); prop('tool_pegboard', 9.94, v, 270, { y: 1.1 }); });
  prop('form_counter', 8.6, 1.0, 180); prop('form_counter', 9.2, 1.0, 180); props.push({ floor: true, key: 'cash_register', x: r2(X(9.2)), z: r2(Z(1.0)), y: 1.15, face: 180 }); prop('floor_safe', 9.7, 3.2, 270); prop('home_metal_gray_safe_box', 9.7, 2.8, 270); prop('deposit_box_wall', 9.3, 3.75, 0); prop('jewelry_case', 9.5, 2.0, 270); prop('jewelry_case', 8.5, 2.0, 90);
  prop('rug_office', 9, 2.4, 0); prop('museum_vitrine', 9.0, 1.9, 180); prop('home_metal_dark_safe_box', 9.45, 0.3, 180); prop('home_chest_02', 8.2, 3.3, 90); prop('home_chest_04', 8.2, 2.9, 90); prop('tool_chest', 9.8, 0.4, 180); prop('meshy_key', 9.0, 1.9, 0, { y: 1.1 }); prop('home_old_wooden_dark_grandfather_clock', 8.12, 0.35, 90); prop('drill_press', 8.15, 0.75, 90);
  /* TAPE WORLD: walls of tapes, two aisles, the sets all on */
  back(10, 12, 0, 0x6a4ab8, 'urban:PlasterWallPainted1a');
  [0.6, 1.05, 1.5, 1.95, 2.4, 2.85, 3.3].forEach(v => { prop('tape_shelf', 10.08, v, 90); prop('tape_shelf', 11.92, v, 270); }); [10.4, 10.8, 11.2, 11.6].forEach(u => prop('tape_shelf', u, 0.1, 180));
  [1.3, 2.3].forEach(v => { prop('tape_shelf', 10.72, v, 90); prop('tape_shelf', 10.62, v, 270); prop('tape_shelf', 10.72, v + 0.4, 90); prop('tape_shelf', 10.62, v + 0.4, 270); });
  [0, 1, 2, 3].forEach(k => { prop('psx_tv_table_1', 10.25 + k * 0.2, 3.78, 0); props.push({ floor: true, key: ['home_tv_01', 'home_tv_05', 'home_tv_03', 'home_tv_07'][k], x: r2(X(10.25 + k * 0.2)), z: r2(Z(3.78)), y: 0.62, face: 0 }); });
  prop('form_counter', 11.45, 0.8, 180); props.push({ floor: true, key: 'home_video_player_01', x: r2(X(11.35)), z: r2(Z(0.8)), y: 1.15, face: 180 });
  [0.8, 1.7, 2.6].forEach((v, i) => { prop('tape_shelf', 11.32, v + 0.6, 90); prop('tape_shelf', 11.22, v + 0.6, 270); prop('metro_poster_' + (i + 1), 10.09, v + 0.2, 90, { y: 2.05 }); prop('metro_poster_' + (i + 5), 11.91, v + 0.2, 270, { y: 2.05 }); }); prop('popcorn_cart', 11.75, 3.7, 0); prop('sale_banner', 11, 0.1, 180, { y: 2.3 });
  /* RECORDS */
  back(12, 14, 0, 0xe0a050); [12.4, 12.8, 13.2, 13.6].forEach(u => prop('west_bookcase', u, 0.2, 180)); [1.0, 1.6, 2.2].forEach(v => prop('instrument_guitar', 12.12, v, 90)); prop('home_gramophone', 13.5, 2.6, 0); prop('jukebox', 12.5, 2.75, 0); prop('home_speaker', 13.2, 2.8, 0);
  [[12.9, 1.0], [12.9, 1.7], [13.3, 1.0]].forEach(q => prop('psx_wooden_crate_1', q[0], q[1], 0));
  [[12.75, 1.4], [13.15, 1.4], [13.55, 1.4], [12.75, 2.0], [13.15, 2.0]].forEach((q, i) => { prop('psx_table_large_3', q[0], q[1], 0); prop(['home_boombox_01', 'home_boombox_02', 'home_boombox_03', 'reel_to_reel', 'home_cassette_player_02'][i], q[0] + 0.1, q[1], 0, { y: 0.78 }); });
  prop('drum_kit', 13.6, 0.55, 225); prop('guitar_amp', 12.2, 0.6, 90); prop('home_guitar_01', 12.1, 2.45, 90); prop('home_guitar_02', 12.1, 1.3, 90); prop('metro_poster_4', 12.6, 2.93, 0, { y: 1.5 }); prop('metro_poster_8', 13.2, 2.93, 0, { y: 1.5 }); prop('psx_sofa_3', 13.55, 2.7, 0);
  /* PHONES, one square */
  ['public_phone', 'rotary_phone', 'home_phone_02'].forEach((k, i) => prop(k, 12.2 + i * 0.3, 3.1, 180, { y: 0.9 })); prop('form_counter', 12.5, 3.25, 180);

  /* ═══ THE SOUTH BLOCK (2026-12-25) ═══ d(key, u, v, face, h): a piece at height h over the floor y0 of the shop being furnished */
  let Y0 = 0; const d = (key, u, v, face, h, x) => prop(key, u, v, face, Object.assign(Y0 || h ? { y: r2(Y0 + (h || 0)) } : {}, x || {}));
  const words = (t, u, y, v, w, h, ry, fg, bg) => P.push(BOX.sign(t, X(u), r2(Y0 + y), Z(v), w, h, ry, fg, bg || '', 0.7)), slab = (u, y, v, w, h, dd, o) => box(u, r2(Y0 + y), v, w, h, dd, o);
  const till = (u, v, f) => { d('form_counter', u, v, f); d('cash_register', u, v, f, 1.15); };
  const PL2 = tint => PL(tint);
  wall('v', 6, 6, 9, PL2(T.CORAL)); wall('u', 9, 6, 13, PL2(T.CREAM)); wall('v', 8, 6, 9, PL2(T.CREAM)); wall('v', 10, 6, 9, PL2(T.CREAM)); wall('v', 13, 6, 7, PL2(T.CORAL)); wall('v', 10, 9, 11, PL2(T.CREAM)); wall('v', 13, 7, 9, PL2(T.CREAM)); wall('u', 9, 13, 14, PL2(T.CREAM));
  front('u', 6, 6, 8, [7.05, 7.95], 'PRETZELS', 0xb8722e, -1); front('u', 6, 8, 10, [8.05, 8.95], 'THE GOO SHOP', 0x2f8f3a, -1); front('u', 6, 10, 13, [11.05, 11.95], 'NOTHING HAPPENED', 0x5a6470, -1);
  front('v', 6, 9, 11, [10.05, 10.95], 'SHOES', 0x9a2f3a, -1); front('v', 14, 9, 11, [10.05, 10.95], 'GLASSES IN AN HOUR', 0x2a7a9a, 1);
  room(6, 6, 8, 9, 'urban:TileGeneric1a', 0xf4d8a8); room(8, 6, 10, 9, 'urban:TileLinoleum1a', 0x9ad88a, 0x1c4a28, 0, true); room(10, 6, 13, 9, 'marble_light', 0xffffff); room(6, 9, 10, 11, 'urban:CarpetPattern1a', 0xc88a70); room(10, 9, 14, 11, 'urban:TileLinoleum1a', 0xc0e0f0);
  /* PRETZELS: the oven at the back, the dough table, the counter with the hot ones under glass */
  back(6, 8, 9, 0xe0a860, null, 0, -1); d('deck_oven', 7.5, 8.75, 0); d('bread_rack', 7.88, 7.9, 270); d('bread_rack', 6.12, 7.9, 90); d('psx_table_large_3', 6.5, 8.4, 0); d('home_wooden_bucket_guts', 6.3, 8.82, 0); ['con_wrap_sack', 'con_blue_paper_sack', 'con_red_paper_sack'].forEach((k, i) => d(k, 6.35 + i * 0.14, 8.4, 90 + i * 9, 0.78));
  [6.32, 6.6, 6.88].forEach(u => d('gate_cupboard', u + 0.12, 7.3, 180)); d('pastry_case', 6.45, 7.3, 180, 0.95); d('cash_register', 6.95, 7.3, 180, 0.95); d('popcorn_cart', 6.3, 6.4, 180); d('psx_table_large_3', 7.75, 6.7, 90); d('meal_tray', 7.75, 6.7, 90, 0.78); d('mall_bin', 7.82, 6.25, 0);
  words('HOT PRETZELS  1.50   ·   COLD PRETZELS  1.50   ·   YESTERDAY  1.75', 7, 2.75, 8.92, 6.2, 0.5, 180, '#ffe9b0', '#6a3a18');
  /* THE GOO SHOP: the tank, jars of it on both walls, it comes up through the floor */
  slab(8.5, 0, 8.55, 3.2, 0.35, 1.8, { key: 'marble_light', tint: 0xd8e8d8 }); slab(8.5, 0.35, 8.55, 3.0, 1.9, 1.6, { key: 'urban:PlasterWallStucco2a', tint: 0x2f9a34, gain: 1.8, glow: 0.12, uv: 1.2 }); [[-0.25, 0.7, 0.34], [0.1, 1.3, 0.5], [0.28, 0.6, 0.26], [-0.08, 0.5, 0.2], [0.22, 1.75, 0.22]].forEach(q => slab(8.5 + q[0], 0.35 + q[1], 8.32, q[2], q[2], 0.02, { tint: 0x8aff7a, glow: 0.5 })); P.push({ s: 'cyl', p: [r2(X(8.5)), 2.2, r2(Z(8.55))], r: 0.7, h: 0.12, seg: 14, tint: 0x5ade58, glow: 0.3 }); slab(8.5, 0.35, 8.55, 3.1, 2.6, 1.7, { tint: 0xcfeeff, kind: 'clear', glow: 0.1 }); slab(8.5, 2.95, 8.55, 3.2, 0.12, 1.8, { tint: 0x9aa0a6 }); F.push({ k: 'wall', x0: r2(X(8.12)), z0: r2(Z(8.55)), x1: r2(X(8.88)), z1: r2(Z(8.55)), t: 1.8, h: 3, y: 3, ghost: true, rail: false });
  [6.5, 7.0, 7.5, 8.0].forEach((v, i) => { d(i % 2 ? 'psx_shelf_mp_5' : 'specimen_shelf', 9.88, v, 270); d(i % 2 ? 'specimen_shelf' : 'psx_shelf_mp_5', 8.12, v, 90); for (let j = 0; j < 4; j++) d('item_potion_flask', i % 2 ? 9.88 : 8.12, v - 0.12 + j * 0.08, j * 40, i % 2 ? 0.78 : 1.2); });
  till(9.5, 7.3, 180); d('lava_lamp_floor', 9.75, 6.3, 0); d('lava_lamp_floor', 9.3, 8.75, 0); d('goo_tendril', 9.65, 8.6, 0); d('lava_lamp', 9.35, 7.3, 0, 1.15); d('wet_floor_sign', 8.6, 7.6, 30); d('mop_bucket', 9.2, 8.4, 0); words('GOO BY THE POUND', 8.95, 3.75, 8.88, 4.4, 0.5, 180, '#dfffd0');
  /* NOTHING HAPPENED: bare cases, a rope, a till. Nothing is for sale */
  [[10.6, 7.3], [11.5, 7.9], [12.4, 7.3], [10.6, 8.5], [12.4, 8.5]].forEach(q => d('museum_vitrine', q[0], q[1], 180)); [[11.2, 7.4], [11.8, 7.4], [11.2, 8.4], [11.8, 8.4]].forEach(q => d('rope_stanchion', q[0], q[1], 90)); d('concierge_podium', 12.75, 6.4, 180); d('gallery_ottoman', 11.5, 8.7, 0); ['price_tag'].forEach(() => [[10.6, 7.3], [12.4, 8.5]].forEach(q => d('price_tag', q[0], q[1] - 0.13, 0, 1.25)));
  words('NOTHING', 11.5, 2.3, 8.92, 3.6, 0.9, 180, '#2a2e34'); d('security_camera', 12.9, 8.85, 225, 3.2); d('exit_sign', 10.12, 7.6, 90, 2.6);
  /* SHOES: boxes to the ceiling, the try-on bench, one good mirror */
  back(6, 10, 9, 0xa86a50); [6.35, 6.7, 7.05, 7.4, 7.75, 8.1, 8.45, 8.8, 9.15, 9.5].forEach((u, i) => { d('psx_shelf_mp_5', u, 9.14, 180); [0.78, 1.2].forEach((h, j) => { d((i + j) % 3 ? 'ski_boots' : 'top_hat', u - 0.07, 9.14, 160 + i * 9, h); d((i + j) % 2 ? 'ski_boots' : 'snowshoes', u + 0.07, 9.14, 200 - i * 7, h); }); });
  [6.4, 6.62, 6.84, 8.1, 8.32, 8.54, 8.76].forEach((u, i) => { for (let j = 0; j < 5; j++) d('psx_cardboard_box_1', u, 10.86, (i + j) % 2 ? 0 : 90, r2(j * 0.37)); }); [[7.2, 10.1], [8.5, 10.1]].forEach(q => d('gallery_ottoman', q[0], q[1], 0)); d('cheval_mirror', 7.5, 10.9, 0); d('ski_boots', 7.2, 9.95, 30); d('snowshoes', 8.3, 9.9, 60); till(9.6, 10.4, 270); d('sale_banner', 8, 10.94, 0, 2.6); d('library_ladder', 9.05, 9.3, 180); d('potted_plant', 6.2, 9.25, 0); d('mall_bin', 9.85, 10.85, 0);
  /* GLASSES IN AN HOUR: the eye chart, frames on spinners and in cases, the chair */
  back(10, 13, 9, 0x5aa0b8, 'urban:PlasterWallPainted1a'); words('E', 10.17, 2.35, 10, 0.9, 0.6, 90, '#1c2330', '#ffffff'); words('F P', 10.17, 1.95, 10, 0.9, 0.36, 90, '#1c2330', '#ffffff'); words('T O Z', 10.17, 1.68, 10, 0.9, 0.24, 90, '#1c2330', '#ffffff'); words('SORRY', 10.17, 1.5, 10, 0.9, 0.16, 90, '#1c2330', '#ffffff');
  d('barber_chair', 10.7, 10.0, 270); d('decor_tripod_machine', 10.95, 9.7, 90); [[11.4, 9.5], [12.3, 9.5], [13.2, 9.5], [11.4, 10.6], [12.6, 10.6]].forEach((q, i) => d('sunglasses_spinner', q[0], q[1], i * 40)); [11.85, 12.75].forEach(u => d('jewelry_case', u, 9.25, 180)); d('jewelry_case', 12.0, 10.3, 0); [11.4, 11.8, 12.2, 12.6].forEach((u, i) => d('home_wall_mirror_0' + (i % 2 ? 2 : 5), u, 9.1, 180, 1.7)); till(13.4, 9.45, 180); d('psx_armchair_2', 10.4, 10.7, 60); d('potted_plant', 13.7, 9.25, 0); d('item_hand_mirror', 12.0, 10.3, 0, 1.07);
  /* ═══ UNDER THE FOOD COURT + THE STAFF BLOCK ═══ */
  wall('v', 17, 6, 7, PL2(T.CORAL)); wall('u', 7, 16, 18, PL2(T.CORAL)); wall('v', 18, 7, 11, PL2(T.CREAM)); wall('u', 3, 16, 17, PL2(T.CORAL));
  front('v', 16, 0, 3, [1.05, 1.95], 'THE LIMITED FORM', 0x6a3a8a, -1); front('v', 16, 7, 11, [9.05, 9.95], 'FORM 365 EXPRESS', 0x1f4f8a, -1); front('u', 6, 17, 20, [18.05, 18.95], 'OCCAM’S', 0x2a2e34, -1);
  room(16, 0, 17, 3, 'urban:CarpetPattern1a', 0xa88ac0); room(16, 7, 18, 11, 'urban:CarpetPlain1a', 0x6a88b0); room(17, 6, 20, 7, 'urban:WoodFlooring1a', 0xe8d0a8); room(18, 7, 20, 11, 'urban:WoodFlooring1a', 0xe8d0a8);
  /* THE LIMITED FORM: one form at a time, behind glass */
  back(16, 17, 0, 0x8a6aa8); d('museum_vitrine', 16.7, 1.5, 270); d('form_sheet', 16.7, 1.5, 90, 0.95); d('jewelry_case', 16.45, 0.35, 180); till(16.45, 2.7, 0); d('home_floor_lamp_01', 16.85, 0.2, 0); d('home_floor_lamp_01', 16.85, 2.85, 0); [0.5, 1.0, 2.0, 2.5].forEach(v => d('painting_portrait', 16.92, v, 270, 1.8)); d('rope_stanchion', 16.4, 1.1, 0); d('rope_stanchion', 16.4, 1.9, 0);
  /* FORM 365 EXPRESS: forms all year round: copiers, racks of paper, a clerk's counter with a number machine */
  [16.6, 17.0, 17.4, 17.8].forEach(u => d('photocopier', u, 10.8, 0)); [7.45, 7.9, 8.35, 8.8].forEach(v => { d('ebd_gasstation_metal_shelving', 17.86, v, 270); [0.5, 1.1, 1.7].forEach(h => d('cardboard_box', 17.86, v, v * 60 % 90, h)); }); [16.45, 16.72, 16.99].forEach(u => d('form_counter', u, 8.3, 180)); d('cash_register', 16.72, 8.3, 180, 1.15); d('filing_cabinet', 16.3, 7.3, 180); d('filing_cabinet', 16.6, 7.3, 180); d('home_metal_gray_office_file_cabinet', 16.85, 7.2, 180); d('number_dispenser', 17.1, 9.9, 270); d('now_serving_sign', 17.92, 9.5, 270, 2.5); d('brochure_rack', 17.95, 10.1, 270); d('jsch_notice_1', 17.92, 10.4, 270, 1.6); d('laminator', 17.0, 9.1, 0, 0.78); d('psx_table_large_3', 17.0, 9.1, 0); d('paper_shredder', 17.4, 9.1, 0); words('FORMS · ALL YEAR', 17.9, 3.05, 8.1, 4.6, 0.5, 270, '#ffffff');
  /* OCCAM'S: one of each, because one is enough */
  [['wingback_chair', 17.5], ['home_floor_lamp_02', 19.5]].forEach(q => d(q[0], q[1], 6.6, 0));
  [['home_straw_broom_01', 18.4, 7.8], ['home_teddy_bear', 19.35, 7.8], ['ships_bell', 18.4, 9.0], ['', 19.35, 9.0]].forEach(q => { slab(q[1], 0, q[2], 1.3, 0.8, 1.3, { key: 'marble_light', tint: 0xe8e2d6 }); F.push({ k: 'wall', x0: r2(X(q[1]) - 0.45), z0: r2(Z(q[2])), x1: r2(X(q[1]) + 0.45), z1: r2(Z(q[2])), t: 1.3, h: 0.8, y: 0.8, ghost: true, rail: false }); if (CAT[q[0]]) d(q[0], q[1], q[2], 180, 0.8); });
  back(18, 20, 11, 0xc8a070, null, 0, -1); d('home_suitcase_pack', 19.35, 9.0, 160, 0.8); [18.35, 18.8, 19.25, 19.7].forEach((u, i) => { d('con_clean_metal_gray_shelving', u, 10.75, 0); d(['home_radio_02', 'home_table_clock_02', 'home_vase_06', 'home_metal_bucket'][i], u, 10.75, 0, 1.12); }); till(18.35, 6.9, 0); d('price_tag', 17.5, 6.9, 0, 1.0); d('hand_truck', 19.8, 10.2, 250); d('cardboard_boxes', 18.3, 10.2, 20); words('ONE OF EACH', 18.17, 2.6, 8.4, 3.6, 0.55, 90, '#ffffff', '#2a2e34');
  /* ═══ UPSTAIRS ═══ */
  Y0 = UP; const PU2 = tint => Object.assign(PL(tint), { y0: UP, h: 4.9 });
  wall('v', 9, 0, 3, PU2(T.CREAM)); wall('v', 9, 7, 11, PU2(T.CREAM)); wall('v', 19, 0, 3, PU2(T.CREAM));
  front('u', 3, 7, 9, [8.05, 8.95], 'CUBE STOP', 0xc83a2a, 1, UP); front('u', 3, 9, 12, [10.05, 10.95], 'DEPARTMENT STORE', 0x8a4a6a, 1, UP); front('u', 7, 7, 9, [8.05, 8.95], 'SALT & LAMP', 0xd8781e, -1, UP); front('u', 7, 9, 12, [10.05, 10.95], 'HAZARD PAY LOANS', 0x1f6a48, -1, UP); front('u', 3, 18, 19, [18.05, 18.95], 'OFFICE', 0x5a6470, 1, UP); front('u', 3, 19, 20, [19.05, 19.95], 'SECURITY', 0x22304a, 1, UP);
  room(7, 0, 9, 3, 'urban:TileGeneric1a', 0xd8dce8, 0x281a30, UP, true); room(9, 0, 12, 3, 'urban:CarpetPlain1a', 0xc898a8, null, UP); room(7, 7, 9, 11, 'urban:WoodFlooring1a', 0xc89060, 0x5a2a20, UP, true); room(9, 7, 12, 11, 'marble_light', 0xc8d8cc, null, UP); room(18, 0, 19, 3, 'urban:CarpetPlain1a', 0x7a8a70, null, UP); room(19, 0, 20, 3, 'urban:TileLinoleum1a', 0x9aa4b4, 0x1a2438, UP, true);
  /* CUBE STOP: one piece of the real one, and the small ones by the shelf */
  back(7, 9, 0, 0x4a78c8, 'urban:PlasterWallPainted1a', UP); d('ew_cube_piece', 7.55, 0.55, 0, 3.48); F.push({ k: 'wall', x0: r2(X(7.15)), z0: r2(Z(0.55)), x1: r2(X(7.95)), z1: r2(Z(0.55)), t: 3, h: 3.4, y0: UP, y: r2(UP + 3.4), ghost: true, rail: false }); d('black_cube', 8.55, 1.3, 20, 1.15, { size: 0.95, halo: 0 }); slab(8.55, 0, 1.3, 1.3, 0.5, 1.3, { key: 'marble_light', tint: 0xe8e2d6 });
  [[1.35, 0.3, 0.95], [1.95, 0.42, 0.8], [2.55, 0.58, 0.6]].forEach((q, i) => { slab(7.2, 0, q[0], 0.8, q[2], 0.8, { key: 'marble_light', tint: 0xffffff, gain: 1.8 }); d('black_cube', 7.2, q[0], 15 + i * 25, r2(q[2] + q[1] / 2 + 0.06), { size: q[1], halo: 0, noSeat: true }); }); d('price_tag', 7.75, 1.35, 90); till(8.7, 0.4, 180);
  /* THE DEPARTMENT STORE, its upstairs shop: dresses on dummies, racks, the fitting rooms */
  back(9, 12, 0, 0xc8809a); [[9.7, 2.6], [11.4, 2.6], [11.75, 2.6], [9.35, 2.55]].forEach((q, i) => d('clothes_dummy', q[0], q[1], 180 + i * 12)); [9.45, 10.0, 10.6].forEach(u => d(u === 10 ? 'scarf_rack' : 'costume_rack', u, 0.35, 180)); d('costume_rack', 9.25, 1.5, 90); [0.4, 1.0, 1.6].forEach(v => { d('home_wooden_folding_screen', 11.6, v + 0.28, 180); d('cheval_mirror', 11.93, v, 270); }); till(10.6, 1.4, 180); d('chesterfield_sofa', 11.1, 1.9, 180); d('rug_round', 10.4, 2.2, 0); d('home_floor_lamp_03', 9.15, 0.3, 0);
  /* SALT & LAMP: every lamp on, and the salt */
  back(7, 9, 11, 0xb8603a, null, UP, -1); [['home_floor_lamp_01', 7.2, 7.6], ['home_floor_lamp_02', 7.2, 8.1], ['home_floor_lamp_03', 7.2, 8.6], ['home_floor_lamp_04', 7.2, 9.1], ['lava_lamp_floor', 8.8, 7.6], ['lava_lamp_floor', 8.8, 8.0], ['globe_lamp', 8.8, 8.45], ['mushroom_lamp', 8.8, 8.8]].forEach(q => d(q[0], q[1], q[2], 0));
  d('psx_table_large_3', 7.6, 9.9, 90); d('psx_table_large_3', 7.35, 9.9, 90); ['home_bedside_lamp_01', 'home_bedside_lamp_03', 'home_bedside_lamp_05', 'banker_lamp', 'lava_lamp'].forEach((k, i) => d(k, i % 2 ? 7.35 : 7.6, 9.7 + i * 0.1, i * 50, 0.78)); d('crystal_cluster', 8.6, 10.5, 0); d('meshy_crystal_shards', 8.7, 9.6, 40); d('meshy_crystal_shards', 8.2, 10.75, 160); d('meshy_crystal_shard', 8.35, 9.9, 0); ['home_ceiling_lamp_01', 'home_ceiling_lamp_03', 'home_ceiling_lamp_05', 'saucer_pendant'].forEach((k, i) => d(k, 7.6 + (i % 2) * 0.8, 8.2 + i * 0.6, 0, 2.9)); till(7.5, 10.6, 0);
  /* HAZARD PAY LOANS: the wall of boxes, the vault, the teller behind glass */
  back(9, 12, 11, 0x3a7a5a, null, UP, -1); [9.5, 10.25, 11.0].forEach(u => d('deposit_box_wall', u, 10.8, 0)); d('floor_safe', 11.6, 10.75, 0); d('floor_safe', 11.85, 10.75, 0); [9.22, 9.5, 9.78, 10.06, 10.34, 10.62, 10.9].forEach(u => d('form_counter', u, 9.2, 180)); F.push({ k: 'wall', x0: r2(X(9.08)), z0: r2(Z(9.2)), x1: r2(X(11.0)), z1: r2(Z(9.2)), t: 0.6, h: 1.2, y0: UP, y: r2(UP + 1.2), ghost: true, rail: false });
  slab(10.06, 1.16, 9.2, 6.7, 1.3, 0.04, { tint: 0xcfeeff, kind: 'clear', glow: 0.1 }); d('money_counter', 9.5, 9.24, 180, 1.15); d('cash_register', 10.34, 9.24, 180, 1.15); d('cash_cart', 11.6, 10.0, 270); d('money_sacks', 11.75, 9.4, 200); d('money_sacks', 9.4, 10.3, 30); [9.7, 10.06, 10.42].forEach(u => d('rope_stanchion', u, 8.4, 0)); d('concierge_podium', 11.6, 7.5, 180); d('chesterfield_sofa', 9.25, 8.0, 90); d('hazmat_suit', 11.85, 8.4, 270); d('radiation_sign', 11.92, 8.0, 270, 1.8); words('DANGER IS COLLATERAL', 10.5, 3.05, 10.92, 5.6, 0.55, 180, '#ffffff');
  /* THE MALL OFFICE, SECURITY */
  d('exec_desk', 18.5, 0.75, 180); d('exec_chair', 18.5, 0.3, 180); d('home_phone_02', 18.7, 0.75, 180, 0.8); d('filing_cabinet', 18.2, 1.7, 90); d('filing_cabinet', 18.2, 2.0, 90); d('office_plant', 18.8, 2.6, 0); d('home_pin_board_01', 18.92, 1.6, 270, 1.5); d('psx_armchair_1', 18.75, 1.7, 270); d('home_board_map_01', 18.09, 1.2, 90, 1.5);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { d('home_tv_08', 19.32 + k * 0.36, 0.16, 180, r2(0.8 + r * 0.94)); words(['THE CANAL', 'THE ARCADE', 'THE GOO', 'NO SIGNAL'][r * 2 + k], 19.32 + k * 0.36, r2(1.0 + r * 0.94), 0.225, 0.86, 0.62, 0, '#c8f4ff', ['#0c4a60', '#3a1c5a', '#1c5030', '#30343c'][r * 2 + k]); } slab(19.5, 0, 0.16, 2.8, 0.78, 0.7, { key: 'urban:MetalPanel1a', tint: 0x8a94a4 }); d('psx_table_large_3', 19.5, 0.75, 0); d('home_pc_keyboard_01', 19.5, 0.8, 0, 0.78); d('coffee_mug', 19.7, 0.75, 0, 0.78); d('computer_chair_blue', 19.5, 1.15, 0); d('office_locker', 19.85, 1.8, 270); d('office_locker', 19.85, 2.1, 270); d('key_rack', 19.09, 1.7, 90, 1.5); d('riot_gear_rack', 19.2, 2.3, 90);
  Y0 = 0;
  /* ═══ THE BARE INSIDES PASS (2026-12-28) ═══ every shop its own walls, its own neon and its own big thing hung over the middle; the lamps are the neon's.
     paint(shop squares, sides, sheet, tint, tubes): a skin inside each named wall to the ceiling, neon tubes along it, one lamp of the tube's colour a wall */
  const PLA = 'urban:PlasterWallPainted1a', lampAt = (u, v, y, color, intensity, dist) => props.push({ key: 'lamp_light', x: r2(X(u)), z: r2(Z(v)), y: r2(y), sunk: true, noBlock: true, floor: true, lane: false, light: { color, intensity, dist, y: 0 } });
  const paint = (u0, v0, u1, v1, sides, key, tint, tubes, y0, o) => { o = o || {}; y0 = y0 || 0; const e = 0.17 / C;
    sides.split('').forEach(sd => { const ew = sd === 'w' || sd === 'e', L = (ew ? v1 - v0 : u1 - u0) * C - 0.3, u = sd === 'w' ? u0 + e : sd === 'e' ? u1 - e : (u0 + u1) / 2, v = sd === 'n' ? v0 + e : sd === 's' ? v1 - e : (v0 + v1) / 2, q = (h, y, t, x, off) => P.push(Object.assign({ s: 'box', p: [r2(X(u) + (sd === 'w' ? off : sd === 'e' ? -off : 0)), r2(y0 + y), r2(Z(v) + (sd === 'n' ? off : sd === 's' ? -off : 0))], size: ew ? [t, h, r2(L)] : [r2(L), h, t] }, x));
      if (!o.bare) q(3.68, 0, 0.05, { key, tint, uv: o.uv || 1.75, gain: o.gain || 1.3 }, 0); (o.dado != null) && q(0.9, 0, 0.06, { key: 'urban:WoodCladding2a', tint: o.dado, uv: 1.75, gain: 1.2 }, 0.02);
      tubes.forEach(t => q(0.05, t[0], 0.05, { tint: t[1], glow: 1 }, 0.1)); });
    const n = Math.max(1, Math.round(v1 - v0) / 2), m = Math.max(1, Math.round((u1 - u0) / 2)); for (let i = 0; i < m; i++) for (let j = 0; j < Math.ceil(n); j++) { const t = tubes[(i + j) % tubes.length]; lampAt(u0 + (i + 0.5) * (u1 - u0) / m, v0 + (j + 0.5) * (v1 - v0) / Math.ceil(n), y0 + 2.9, t[1], o.lamp || 1.7, o.dist || 9); } };
  const hang = (key, u, v, face, y, h, y0) => { const W0 = (y0 || 0); props.push({ key, x: r2(X(u)), z: r2(Z(v)), y: r2(W0 + y), h, face, sunk: true, noBlock: true, floor: true, lane: false }); [-0.12, 0.12].forEach(k => box(u + (face % 180 ? 0 : k), r2(W0 + y + h * 0.9), v + (face % 180 ? k : 0), 0.03, r2(3.68 - y - h * 0.9), 0.03, { tint: 0x2a2a30 })); };
  /* TAPE WORLD: a 1990s rental on a Friday night */
  paint(10, 0, 12, 4, 'nwe', PLA, 0x5a2f9a, [[3.35, 0xff3ac8], [3.2, 0x30e0ff]], 0, { lamp: 1.8 }); hang('big_vhs', 11, 1.75, 180, 2.25, 1.15); lampAt(11, 2.3, 2.2, 0xff70d8, 0.9, 6); lampAt(10.55, 3.7, 1.3, 0x70c8ff, 1.2, 7);
  { const w = [['NEW RELEASES', 10.12, 1.0, 90, '#ffe04a'], ['HORROR', 10.12, 2.75, 90, '#ff4a4a'], ['SCI-FI', 11.88, 1.0, 270, '#58f0ff'], ['RETURNED BY NOBODY', 11.88, 2.6, 270, '#ff8ae0']]; w.forEach(q => P.push(BOX.sign(q[0], X(q[1]), 2.62, Z(q[2]), Math.min(3.0, 0.3 * q[0].length), 0.42, q[3], q[4], '#1c1040', 0.9))); }
  /* RECORDS amber and oxblood · PHONES a phone-booth green · DOORS R US dusk blue · KEYS brass and red */
  paint(12, 0, 14, 3, 'nws', 'urban:WoodCladding2a', 0xc8683a, [[3.3, 0xffa030], [3.12, 0xff5a30]], 0, { lamp: 1.8 }); paint(12, 3, 13, 4, 'nwe', PLA, 0x1f9a78, [[3.3, 0x50ffb8]], 0, { lamp: 1.4, dist: 7 });
  paint(6, 0, 8, 4, 'nwe', PLA, 0x4a78c0, [[3.3, 0xffb060]], 0, { lamp: 1.2, dado: 0xe8e2d6 }); paint(8, 0, 10, 4, 'nwe', 'urban:WestWallPaper', 0xb85a48, [[3.3, 0xffc850]], 0, { lamp: 1.5, dado: 0x8a5030 }); hang('meshy_key', 9, 2.9, 180, 2.35, 0.95);
  /* PRETZELS mustard · THE GOO SHOP by its own light · SHOES rose · GLASSES aqua · NOTHING keeps its white walls: one thin line of light */
  paint(6, 6, 8, 9, 'swe', PLA, 0xe09a3a, [[3.3, 0xff7a30], [3.12, 0xfff0a0]], 0, { lamp: 1.5, dado: 0x7a4426 }); hang('big_pretzel', 7.0, 7.1, 0, 2.2, 1.25);
  paint(8, 6, 10, 9, 'swe', PLA, 0x2a7a48, [[3.35, 0x58ff6a], [3.2, 0xb0ff40]], 0, { lamp: 2.0 }); lampAt(8.6, 8.1, 1.2, 0x50ff60, 2.0, 9);
  paint(6, 9, 10, 11, 'nse', PLA, 0xd8607a, [[3.3, 0xff70a0], [3.12, 0x50e8e0]], 0, { lamp: 1.6 }); hang('big_sneaker', 7.85, 10.1, 270, 2.15, 1.25); paint(10, 9, 14, 11, 'nsw', PLA, 0x3a98a8, [[3.3, 0x40f0f0], [3.12, 0xff8060]], 0, { lamp: 1.4 }); props.push({ key: 'big_eye', x: r2(X(12.4)), z: r2(Z(9.95)), face: 90, h: 1.7, floor: true });
  paint(10, 6, 13, 9, 'swe', PLA, 0xe8e4ee, [[3.3, 0xc0a0ff]], 0, { lamp: 0.9, gain: 1.6 });
  /* the staff block and the ones under the food court */
  paint(16, 0, 17, 3, 'nse', 'calm_damask', 0xb088d8, [[3.3, 0xc880ff]], 0, { lamp: 1.3 }); paint(16, 7, 18, 11, 'nse', PLA, 0x4a78b0, [[3.3, 0x60b8ff], [3.12, 0xffffff]], 0, { lamp: 1.2, dado: 0xb8c4d0 }); paint(18, 7, 20, 11, 'se', PLA, 0x6a6478, [[3.3, 0xffd8a0]], 0, { lamp: 1.3 });
  /* upstairs: CUBE STOP red on black · THE DEPARTMENT STORE rose damask · SALT & LAMP ember · HAZARD PAY LOANS money green · the office · SECURITY by its screens */
  paint(7, 0, 9, 3, 'nwe', PLA, 0x3a2438, [[3.35, 0xff4030], [3.2, 0xff40a0]], UP, { lamp: 1.8 }); paint(9, 0, 12, 3, 'nwe', 'calm_damask', 0xe890a8, [[3.3, 0xffa0b8]], UP, { lamp: 1.3 }); paint(7, 7, 9, 11, 'swe', PLA, 0xa84a30, [[3.3, 0xff8a30]], UP, { lamp: 1.6 });
  paint(9, 7, 12, 11, 'swe', 'urban:TileMarble1a', 0x4a9a70, [[3.3, 0x60ff98], [3.12, 0xffe070]], UP, { lamp: 1.3 }); paint(18, 0, 19, 3, 'nwe', 'urban:WoodCladding2a', 0xa88a60, [[3.3, 0xffd890]], UP, { lamp: 1.0 }); paint(19, 0, 20, 3, 'nwe', PLA, 0x2a3a58, [[3.3, 0x4090ff]], UP, { lamp: 1.2 });
  /* THE GALLERIES' BARE ENDS: the shop blocks' side walls wear five painted stripes that turn down to the floor, as malls did in 1984 */
  { const ST = [0x2a7f8c, 0x58c8b8, 0xffd070, 0xff8a5a, 0xe04a7a]; const wallStripe = (u, v0, v1, sd) => { const L = (v1 - v0) * C - 0.4, m = (v0 + v1) / 2, t = 0.3; ST.forEach((c, i) => { const yy = UP + 1.0 + i * t, k = i * t, B = (h, y, w, z) => P.push({ s: 'box', p: [r2(X(u) + sd * 0.18), r2(y), r2(z)], size: [0.04, r2(h), r2(w)], key: PLA, tint: c, gain: 1.4, uv: 3.5, glow: 0.05 });
      const z0 = Z(v0) + 0.2, z1 = Z(v1) - 0.2, turn = z0 + L * 0.62 + k; B(t - 0.02, yy, turn - z0, (z0 + turn) / 2); B(4.6 - (yy - UP), yy, t - 0.02, turn - t / 2); void m; void z1; }); };
    [[7, 0, 3, -1], [12, 0, 3, 1], [7, 7, 11, -1], [12, 7, 11, 1]].forEach(q => wallStripe(q[0], q[1], q[2], q[3])); }
  /* the atrium: two rings of neon hung over the fountain, dusk pink and pool blue */
  [[2.9, 6.3, 0xff50b8], [2.2, 7.0, 0x40e0ff]].forEach(q => P.push({ s: 'cyl', p: [r2(X(ATR.u)), q[1], r2(Z(ATR.v))], r: q[0], h: 0.09, ri: r2(q[0] - 0.09), seg: 40, tint: q[2], glow: 1 })); lampAt(ATR.u, ATR.v, 5.6, 0xff60c0, 1.8, 14); lampAt(ATR.u, ATR.v, 1.0, 0x40d8ff, 1.6, 12);
}

[[7.5, 6.6], [8.5, 6.6], [11.5, 6.8], [6.5, 10.5], [8, 10.6], [13.5, 10.4], [11, 10.4], [16.3, 1.5], [16.5, 9.5], [18.5, 6.5], [19, 9.5]].forEach(q => stop(q[0], q[1])); [[8.5, 2.5], [10.5, 2.4], [8.5, 7.6], [10.5, 7.7], [18.5, 2.5], [19.5, 2.7], [18, 8.2]].forEach(q => stop(q[0], q[1], UP));

/* ── THE GUARDS: a glass balustrade on every open edge of the upper floor ── */
[   /* the north block */ ['u', 4, 6, ESC.ub], ['v', 13, 3, 4], ['u', 3, 13, 14], ['v', 14, 0, 2], ['v', 6, 1, 4],
    /* the south block */ ['u', 6, 6, ESC.ub], ['v', 13, 6, 7], ['u', 7, 13, 14], ['v', 14, 8, 11], ['v', 6, 6, 7], ['v', 6, 8, 11],
    /* the staff block */ ['v', 16, 0, 2], ['u', 3, 16, 17], ['v', 17, 3, 4], ['u', 4, 18, 19], ['u', 4, 19, 20],
    /* the food court   */ ['u', 6, 18, 20], ['v', 17, 6, 7], ['u', 7, 16, 17], ['v', 16, 8, 11],
    /* the arcade's and the store's upper rooms */ ['v', 4, 1, 4], ['u', 4, 0, 2.5], ['u', 6, 0, 2.5], ['v', 4, 6, 7], ['v', 4, 8, 11],
    /* the bridges' sides */ ['v', 12, 4, 6], ['v', 13, 4, 6], ['v', 17, 4, 6], ['v', 18, 4, 6], ['u', 2, 14, 16], ['u', 3, 14, 16], ['u', 7, 14, 16], ['u', 8, 14, 16], ['v', 2.5, 4, 6], ['v', 4, 4, 6], ['u', 7, 4, 6], ['u', 8, 4, 6],
].forEach(g => { if (g[0] === 'v' && g[1] === 12) return guard(g[0], 12.02, g[2], g[3], UP); guard(g[0], g[1], g[2], g[3], UP); });

guard('v', ESC.ub, 4, 5 - ESC.hv, UP); guard('v', ESC.ub, 5 + ESC.hv, 6, UP);                                          // the middle bridge's west edge, open at the escalators' head
[5 - ESC.hv, 5 + ESC.hv].forEach(v => wall('u', v, ESC.u1 + 0.05, ESC.ub, { h: 1.1, y0: UP, draw: false }));                            // the landings' outer sides (the escalator's own balustrades are the rail you see)

/* ── THE CEILINGS under the hip roofs (the halls are under the glass) ── */
ceil(0, 0, 3, 3, EAVE); ceil(0, 7, 3, 11, EAVE); ceil(17, 7, 20, 11, EAVE);
/* and under the slabs (a slab's own underside draws dark) */
const UC = UP - 0.36; ceil(0, 0, 4, 4, UC); ceil(0, 6, 4, 11, UC); ceil(2.5, 4, 4, 6, UC); ceil(4, 7, 6, 8, UC); ceil(ESC.ub, 4, 13, 6, UC); ceil(17, 4, 18, 6, UC); ceil(14, 2, 16, 3, UC); ceil(14, 7, 16, 8, UC); ceil(18, 0, 19, 4, UC);

/* ── THE ATRIUM: the fountain under the dome, THE CLOCK TOWER beside it (off the pier's line), the palms ── */
F.push({ k: 'pool', x: r2(X(ATR.u)), z: r2(Z(ATR.v)), r: 2.6, y: 0, depth: 0.4 });
F.push({ k: 'plateau', x: r2(X(13.5)), z: r2(Z(3.5)), r: 1.5, h: 8.5, edge: 0.2 });                                                    // THE CLOCK TOWER (the tape's: the door gun's)
P.push({ s: 'cyl', p: [r2(X(13.5)), 0, r2(Z(3.5))], r: 1.58, h: 8.5, seg: 16, key: K.plaster, tint: T.CORAL, gain: 2.3, cap: false }, { s: 'cyl', p: [r2(X(13.5)), 8.5, r2(Z(3.5))], r: 1.75, h: 0.3, seg: 16, tint: T.WHITE }, { s: 'cyl', p: [r2(X(13.5)), 5.6, r2(Z(3.5))], r: 1.62, h: 2.2, seg: 16, tint: T.CREAM, cap: false });
[0, 90, 180, 270].forEach(a => P.push(BOX.sign('XII · III · VI · IX', X(13.5) + Math.sin(a * Math.PI / 180) * 1.66, 6.45, Z(3.5) + Math.cos(a * Math.PI / 180) * 1.66, 2.0, 0.5, a, '#1c2330', '')));
[22, 112, 202, 292].forEach(a0 => F.push({ k: 'rail', arc: { x: r2(X(ATR.u)), z: r2(Z(ATR.v)), r: 3.9, a0, a1: a0 + 46 }, model: 'pipe', block: false }));
/* the grind ledges (the old hall's), either side of the canal hall */
F.push({ k: 'wall', x0: r2(X(14.35)), z0: r2(Z(8.4)), x1: r2(X(14.35)), z1: r2(Z(10.2)), h: 0.45, t: 0.5, key: 'urban:ConcreteStriped2a' }, { k: 'wall', x0: r2(X(15.65)), z0: r2(Z(8.4)), x1: r2(X(15.65)), z1: r2(Z(10.2)), h: 0.45, t: 0.5, key: 'urban:ConcreteStriped2a' });
/* the marble runners down the halls */
F.push({ k: 'path', pts: [[r2(X(0)), r2(Z(5))], [r2(X(6.1)), r2(Z(5))]], w: 3.0 }, { k: 'path', pts: [[r2(X(12.2)), r2(Z(5))], [r2(X(20)), r2(Z(5))]], w: 3.0 }, { k: 'path', pts: [[r2(X(15)), r2(Z(0))], [r2(X(15)), r2(Z(11))]], w: 3.0 }, { k: 'path', pts: [[r2(X(5)), r2(Z(4.2))], [r2(X(5)), r2(Z(11))]], w: 3.0 });
F.push({ k: 'scatter', key: 'park_bench', n: 5, seed: 1 }, { k: 'scatter', key: 'potted_plant', n: 8, seed: 2 }, { k: 'scatter', key: 'mall_bin', n: 5, seed: 3 });

/* ── THE SHOPFRONTS (three-renderer.js _hqBuildShopfronts): ground = the solid blocks' faces; upper = the set-back units' fronts ── */
const S = (u0, v0, u1, v1, nx, nz, y, names, o) => shops.push(Object.assign({ x0: r2(X(u0)), z0: r2(Z(v0)), x1: r2(X(u1)), z1: r2(Z(v1)), nx, nz, y, names }, y ? { wall: true } : { lip: UP }, o || {}));
S(14, 9, 14, 7, 1, 0, 0, ['OUT OF BUSINESS']);                                                   // the one unit still shut (the rest are walked in: THE OPEN SHOPS)

/* ── THE SIGNS over the ways out, the directory ── */
sign('THE PIER  →', 19.82, 3.3, 5, 4.2, 0.6, 270, '#ffffff', '#ff7a66', 0.6); sign('← THE PLAZA', 0.18, 3.3, 5, 4.2, 0.6, 90, '#ffffff', '#ff7a66', 0.6);
sign('THE CANAL', 15, 3.3, 10.82, 3.6, 0.6, 180, '#ffffff', '#ff7a66', 0.6); sign('THE CANAL', 5, 3.3, 10.82, 3.6, 0.6, 180, '#ffffff', '#ff7a66', 0.6);
sign('STAFF ONLY', 18.5, 2.75, 3.9, 2.4, 0.42, 0, '#1c2330', '#ffe27a'); sign('THE FOOD COURT', 17.02, UP + 3.2, 6.5, 3.2, 0.55, 270, '#ffffff', '#ff7a66', 0.6);
prop('notice_board', 0.2, 6.4, 90, { y: 1.6 }); prop('exit_sign', 0.2, 5, 90, { y: 3.9 }); prop('security_camera', 0.2, 3.6, 90, { y: 3.6 });

/* ── THE PROPS, moved from the old hall ── */
[[-1.2, -1.2], [1.2, -1.2], [1.2, 1.2], [-1.2, 1.2]].forEach(q => prop('potted_plant', ATR.u + q[0], ATR.v + q[1]));                    // the atrium's palms
prop('wet_floor_sign', ATR.u + 0.9, ATR.v + 1.05, 30); prop('lava_lamp_floor', 16.5, 3.5); prop('lava_lamp_floor', 13.5, 6.5); prop('lava_lamp_floor', 16.5, 6.5);
prop('floor_stain', 15, 1.4); prop('paper_sheet', 1.4, 5.6, 60, { y: 0.01 }); prop('cardboard_boxes', 18.5, 1.2, 20); prop('riser_1', 19.3, 4.6, 0, { rect: false });
/* THE ARCADE (ground): the cabinets along the back wall, the screens */
P.push({ s: 'box', p: [r2(X(1.85)), 0.01, r2(Z(2))], size: [12.6, 0.025, 13.6], key: 'urban:CarpetPattern1a', tint: 0x7a4ac8, uv: 3.5, gain: 1.7 }); [[0, 0.2, 3.2, 13.0, 'u'], [1, 0.2, 1.6, 6.0, 'v']].forEach(q => { const at = q[4] === 'u' ? [X(1.95), Z(0) + 0.19] : [X(0) + 0.19, Z(1.0)]; P.push({ s: 'box', p: [r2(at[0]), 0, r2(at[1])], size: q[4] === 'u' ? [13.2, 4.2, 0.06] : [0.06, 4.2, 6.8], key: 'urban:PlasterWallPainted1a', tint: 0x4a2a8a, gain: 1.8, uv: 1.75 });
    [[2.35, 0xff4ad0], [2.55, 0x3ae0ff], [2.75, 0xffe04a]].forEach(n => P.push({ s: 'box', p: [r2(at[0] + (q[4] === 'u' ? 0 : 0.06)), n[0], r2(at[1] + (q[4] === 'u' ? 0.06 : 0))], size: q[4] === 'u' ? [13.0, 0.05, 0.05] : [0.05, 0.05, 6.6], tint: n[1], glow: 1 })); });
[0.35, 0.65, 0.95, 1.25, 1.55, 1.85, 2.15, 2.45, 2.75, 3.05].forEach((u, i) => prop(i % 3 === 2 ? 'slot_machine' : 'arcade_cabinet', u, 0.3, 180)); [0.9, 1.25, 1.6].forEach(v => prop('arcade_cabinet', 0.28, v, 90));   // the back row and the west row
[[1.35, 1.35, 0], [1.65, 1.35, 0], [1.95, 1.35, 0], [1.35, 1.65, 180], [1.65, 1.65, 180], [1.95, 1.65, 180]].forEach(q => prop('arcade_cabinet', q[0], q[1], q[2]));   // an island, back to back
prop('air_hockey_table', 2.5, 2.6, 0); prop('jukebox', 0.3, 3.6, 90); prop('mirror_ball', 1.9, 2.1, 0, { y: 3.9 }); prop('psx_vending_machine_1', 3.75, 3.7, 270);
/* the dance game: the lit floor, the bar behind, the screen */
[0, 1, 2, 3].forEach(k => P.push({ s: 'box', p: [r2(X(0.95 + (k % 2) * 0.2)), 0.02, r2(Z(3.05 + (k >> 1) * 0.2))], size: [0.62, 0.1, 0.62], tint: [0xff4ad0, 0x3ae0ff, 0xffe04a, 0x5aff6a][k], glow: 0.8 })); prop('home_tv_04', 1.05, 2.75, 180, { y: 1.1 }); prop('retro_console', 1.05, 2.75, 180);
sign('HIGH SCORES', 1.95, 3.0, 0.07, 6.4, 0.6, 0, '#ffe04a', '', 0.9);
/* THE DEPARTMENT STORE (ground): racks and a counter */
const bk = (px, pz, w, d, tint) => P.push({ s: 'box', p: [r2(px), 0, r2(pz)], size: [w, 3.9, d], key: 'urban:WoodCladding2a', tint, gain: 1.7, uv: 1.75 }); bk(X(0) + 0.19, Z(9), 0.06, 13.4, 0xd8a890); bk(X(1.5), Z(11) - 0.19, 10.2, 0.06, 0xd8a890);
const zone = (u0, v0, u1, v1, key, tint) => P.push({ s: 'box', p: [r2(X((u0 + u1) / 2)), 0.01, r2(Z((v0 + v1) / 2))], size: [r2((u1 - u0) * C), 0.025, r2((v1 - v0) * C)], key, tint, uv: 3.5, gain: 1.5 }); zone(0.1, 7.7, 2.5, 10.95, 'urban:CarpetPlain1a', 0xb87a8a); zone(2.5, 6.9, 3.95, 9.4, 'marble_light', 0xf4ead8);
[[0.45, 8.05], [0.95, 8.05], [1.45, 8.05], [0.45, 8.6], [0.95, 8.6], [1.45, 8.6]].forEach((q, i) => prop(i % 3 === 1 ? 'scarf_rack' : 'costume_rack', q[0], q[1], i < 3 ? 0 : 180));   // the dresses, two rows
[[1.9, 8.3, 90], [2.3, 7.75, 180], [2.3, 9.0, 0], [0.4, 7.5, 135], [3.5, 9.7, 30]].forEach(q => prop('clothes_dummy', q[0], q[1], q[2]));
[9.3, 9.65, 10.0].forEach(v => prop('costume_rack', 0.3, v, 90)); prop('west_dresser', 0.18, 7.15, 90);                                // the suits
[2.75, 3.2, 3.65].forEach(u => { prop('home_wooden_folding_screen', u, 10.35, 0); prop('cheval_mirror', u + 0.08, 10.93, 0); });          // the fitting rooms
prop('psx_display_cabinet_mp_1', 3.88, 7.4, 270); prop('psx_display_cabinet_mp_2', 3.88, 8.9, 270); prop('cash_register', 0.65, 6.55, 180, { y: 1.15 }); [0.4, 0.68, 0.96].forEach(u => prop('form_counter', u, 6.55, 180));
prop('makeup_vanity', 2.9, 7.0, 180); prop('jewelry_case', 2.8, 7.75, 0); ['home_plastic_blue_bottle_cream_01', 'home_white_soap_dispenser_01', 'item_potion_flask', 'home_vase_02'].forEach((k, i) => prop(k, 2.62 + i * 0.12, 7.75, 0, { y: 1.07 }));   // the perfume
sign('LADIES · GENTLEMEN · EVERYONE ELSE', 0.07, 3.1, 9, 8.5, 0.55, 90, '#fff4e0', '', 0.7); sign('FITTING ROOMS', 3.2, 2.9, 10.93, 3.4, 0.45, 180, '#ffffff', '', 0.7); prop('home_floor_lamp_03', 2.55, 10.8, 0); prop('potted_plant', 0.3, 10.75, 0);
/* upstairs: THE LOUNGES (the arcade's upper room, the store's), the lookouts on the galleries */
const lounge = (u, v, c1, c2) => { up('shag_rug', u, v, 0, { r: 2.3, color: c1, color2: c2 }); [[0, -0.55, 180], [0.5, -0.05, 240], [0.5, 0.45, 300], [0, 0.9, 0]].forEach(q => up('curved_sofa', u + q[0], v + q[1], q[2], { r: 2.4, color: c1 })); up('tulip_table', u, v + 0.1, 0, { r: 0.7 }); props.push({ key: 'lava_lamp', x: r2(X(u)), z: r2(Z(v + 0.1)), y: r2(UP + 0.74) }); };
lounge(1.6, 1.3, 0xe8641e, 0xf0b64a); lounge(1.6, 8.2, 0xc9622c, 0xe9d9a8);
up('pool_table', 2.5, 2.6, 0); up('pinball_machine', 3.55, 1.45, 270); up('arcade_cabinet', 0.3, 0.35, 135); up('home_tv_03', 3.5, 3.5, 315, { y: r2(UP + 0.74) }); up('psx_tv_table_1', 3.5, 3.5, 315); up('psx_armchair_2', 2.95, 3.3, 135); up('jukebox', 0.3, 2.6, 90); [0.7, 1.2].forEach(u => up('plush_prizes', u, 0.2, 180)); up('dartboard', 0.06, 1.8, 90, { y: r2(UP + 1.6) });
/* the store's upstairs: a bedroom, a parlour and a study nobody lives in, with their prices on */
up('psx_bed_4_1', 0.6, 9.55, 90); up('psx_bedside_table_1', 0.2, 9.1, 90); up('home_bedside_lamp_02', 0.2, 9.1, 90, { y: r2(UP + 0.55) }); up('west_hutch', 1.6, 10.9, 0); up('west_table', 1.6, 10.2, 0); [1.35, 1.85].forEach(u => up('west_chair', u, 10.2, u < 1.6 ? 90 : 270)); up('home_floor_lamp_04', 2.2, 10.8, 0); up('costume_rack', 0.4, 7.0, 90); up('clothes_dummy', 2.9, 7.0, 270); up('clothes_dummy', 2.9, 9.4, 250); up('price_tag', 0.95, 9.55, 90, { y: r2(UP + 1.0) }); up('home_old_wooden_dark_grandfather_clock', 2.55, 10.85, 0);
up('egg_chair', 6.5, 2.2, 90, { color: 0xe0552a }); up('egg_chair', 6.5, 3.2, 90, { color: 0xe0552a }); up('egg_chair', 13.5, 9.2, 270, { color: 0x3d8f80 }); up('egg_chair', 13.5, 10.2, 270, { color: 0x3d8f80 });
/* THE FOOD COURT, on the solid block's top: counters on the south wall, tulip tables by the glass */
P.push({ s: 'box', p: [r2(X(18.5)), r2(UP + 0.005), r2(Z(8.95))], size: [10.3, 0.025, 13.9], key: 'marble_check', tint: 0xffffff, uv: 3.5, gain: 1.2 });
[[17.6, 7.6], [19.3, 8.3], [17.5, 9.2], [19.4, 9.35], [18.45, 8.75], [16.5, 8.5]].forEach((q, i) => { up('tulip_table', q[0], q[1]); up('tulip_chair', q[0] + 0.28, q[1], 270); up('tulip_chair', q[0] - 0.28, q[1], 90); if (i % 2) { up('tulip_chair', q[0], q[1] - 0.28, 180); } up(i % 3 ? 'meal_tray' : 'meal_tray_empty', q[0], q[1], i * 40, { y: r2(UP + 0.75) }); });
/* the five kitchens on the south wall: a tiled back, a counter, an awning with the name, what each one cooks on */
{ const ST = [['PIZZA', 0xc8302a, ['deck_oven', 'bread_rack'], ['pastry_case', 'solo_cup']], ['NOODLES', 0xd8781e, ['kitchen_range', 'metal_shelving'], ['stock_pots', 'meal_tray']], ['BURGERS', 0x2f6fb8, ['steam_table', null], ['cash_register', 'meal_tray']], ['DONUTS', 0xe0609a, ['bread_rack', 'mini_fridge'], ['pastry_case', 'meal_tray']], ['COFFEE', 0x6a4a34, ['mini_fridge', 'metal_shelving'], ['espresso_machine', 'cash_register']]];
  ST.forEach((q, k) => { const u0 = 16.05 + k * 0.78, m = u0 + 0.39, w = 0.76 * C, yy = h => r2(UP + h), BX = (h, hh, v, t, o, ww) => P.push(Object.assign({ s: 'box', p: [r2(X(m)), yy(h), r2(Z(v))], size: [r2(ww || w), hh, t] }, o));
    BX(0, 3.6, 10.9, 0.08, { key: 'urban:TileGeneric1a', tint: 0xffffff, uv: 1.75, gain: 1.7 }); BX(2.55, 0.75, 10.2, 0.18, { key: K.plaster, tint: q[1], gain: 1.8 }); for (let j = 0; j < 6; j++) P.push({ s: 'box', p: [r2(X(m) + (j - 2.5) * w / 6), yy(2.4), r2(Z(10.12))], size: [r2(w / 6), 0.16, 0.5], tint: j % 2 ? 0xffffff : q[1], gain: 1.3 });
    P.push(BOX.sign(q[0], X(m), yy(2.62), Z(10.2) - 0.12, 2.3, 0.55, 180, '#ffffff', '', 0.9));
    [-0.19, 0.19].forEach(a => up('gate_cupboard', m + a * 0.98, 10.3, 0, { face: 180 })); up(q[3][0], m - 0.17, 10.3, 180, { y: yy(0.95) }); up(q[3][1], m + 0.2, 10.3, 180, { y: yy(0.95) });
    if (q[2][1]) { up(q[2][0], m - 0.17, 10.76, 0); up(q[2][1], m + 0.24, 10.8, 0); } else up(q[2][0], m, 10.7, 0); });
  F.push({ k: 'wall', x0: r2(X(16.1)), z0: r2(Z(10.3)), x1: r2(X(19.95)), z1: r2(Z(10.3)), t: 0.6, h: 1.1, y0: UP, y: r2(UP + 1.1), ghost: true, rail: false }); }
props.push({ key: 'solo_cup', x: r2(X(17.6) + 0.3), z: r2(Z(7.6)), y: r2(UP + 0.75) }, { key: 'papers_a', x: r2(X(19.3) - 0.3), z: r2(Z(8.3)), y: r2(UP + 0.75) }); up('mall_bin', 16.25, 7.4); up('mall_bin', 19.8, 7.0); [16.6, 19.0].forEach(u => { up('planter', u, 7.2); up('potted_plant', u, 7.2, 0, { y: r2(UP + 0.45) }); });
/* the lamps: saucers under the solid ceilings, sputniks over the atrium's corners */
props.push({ key: 'saucer_pendant', x: r2(X(1.5)), z: r2(Z(1.5)), ceil: true, y: EAVE - 0.3 }, { key: 'saucer_pendant', x: r2(X(1.5)), z: r2(Z(9)), ceil: true, y: EAVE - 0.3 }, { key: 'saucer_pendant', x: r2(X(18.5)), z: r2(Z(9)), ceil: true, y: EAVE - 0.3 },
    { key: 'sputnik_lamp', x: r2(X(2)), z: r2(Z(2)), ceil: true, y: UP - 0.35 }, { key: 'sputnik_lamp', x: r2(X(2)), z: r2(Z(8.5)), ceil: true, y: UP - 0.35 });

/* ── THE DRESSING (2026-11-20, pass 4; mondo: "fix all of those" = the door block, the dressing, the quest's gates). MODEL_LIST.md / the catalogue
   searched first (arcade, shop, store, food, kiosk, mall). Blockers stand centred on whole squares out of the walks, decor against a face, off
   centre (owner-rules.md "Prop placement"). ── */
/* THE ARCADE, ground: pinball and the claw against the side walls, the change machine by the door; upstairs THE PRIZE COUNTER */
prop('pinball_machine', 0.4, 2.15, 90); prop('pinball_machine', 0.4, 2.6, 90); prop('claw_machine', 3.65, 0.4, 225); prop('claw_machine', 3.7, 1.0, 270);
prop('vending_machine', 3.7, 3.3, 270); prop('money_counter', 3.55, 1.7, 270, { y: 1.15 }); prop('form_counter', 3.6, 1.7, 270);
up('form_counter', 3.4, 0.5, 180); up('form_counter', 3.12, 0.5, 180); up('plush_prizes', 2.6, 0.45, 180); up('balloons', 3.5, 2.3, 0); up('claw_machine', 0.5, 3.5, 90);
props.push({ floor: true, key: 'cash_register', x: r2(X(3.4)), z: r2(Z(0.5)), y: r2(UP + 1.0), face: 180 });
/* THE DEPARTMENT STORE: shelves down the west wall, the jewellery and the sunglasses by the till, a rope at the door, a trolley; racks upstairs */
prop('jewelry_case', 3.3, 8.4, 0); prop('sunglasses_spinner', 2.1, 7.3, 0);
prop('rope_stanchion', 3.6, 6.4, 90); prop('rope_stanchion', 3.6, 7.0, 90); prop('shopping_cart', 3.3, 10.4, 200);
up('costume_rack', 0.6, 6.6, 90); up('scarf_rack', 3.3, 10.5, 0); up('sunglasses_spinner', 3.4, 6.6, 0); 
/* THE HALLS: against the shop faces, never across a walk */
prop('atm', 9.55, 4.2, 180); prop('drinking_fountain', 10.5, 4.15, 180); prop('newspaper_rack', 6.6, 5.8, 0); prop('brochure_rack', 12.5, 5.9, 0);
prop('public_phone', 14.12, 2.5, 90, { y: 0 }); prop('metro_vending', 15.8, 7.8, 270); prop('vending_machine', 14.2, 8.75, 90);
[[6.3, 4.3], [9.5, 5.75], [13.2, 3.85], [16.6, 6.2]].forEach(q => { prop('planter', q[0], q[1]); prop('palm_tree', q[0], q[1], 30); });   // palms only in planters on terrazzo
/* THE FOOD COURT (on the solid block's top): the counters along the south wall, the sign over them */
up('popcorn_cart', 16.3, 9.75, 90); up('cotton_candy_cart', 19.75, 7.6, 270);
up('now_serving_sign', 18.45, 10.12, 180, { y: r2(UP + 3.3) });
/* the shop windows: a few things set out in front of the shopfronts, the way a mall spills into its halls */
prop('sunglasses_spinner', 14.25, 9.3, 0); prop('brochure_rack', 15.85, 2.6, 270);
/* THE PEOPLE, more of them (owner-rules.md: more in big spaces; a race stands for itself, no new words) */
who('florida man', 18.8, 7.6, 200, UP); who('skater', 11.0, 5.0, 270, 0); who('lifeguard', 18.6, 5.3, 250, 0); who('zombie', 1.8, 9.4, 120, 0);

/* ── THE PEOPLE (the old hall's four, their words unchanged) ── */
who('zombie', 18.3, 8.9, 90, UP, ['“Shopping.” “For what?” “Shopping.”', '“Were you here?” “Everyone was here. Nobody was here. Ask the camera.”']);
who('conspiracy theorist', 1.6, 5.3, 110, 0, ['“Ten feet tall. Nobody filmed it.” “Everyone filmed it.” “Nobody filmed it in FOCUS.”', '“The police said no aliens.” “Right.” “They did not say no ALIENS. They said no aliens. Listen to the emphasis.”']);
who('mad scientist', 1.9, 1.7, 180, 0, ['“The cabinet at the back is not a cabinet.” “What is it?” “Out of order. Mostly.”']);
who('zombie', 9.2, 3.5, 200, UP, ['“Browsing.” “For what?” “Browsing.”']);

/* ── THE WAYS OUT: each is the same door as on the outside (box.js DOORS), half a metre inside its wall, facing in ── */
const IN = { w: [0.2 / C, 0, 90], e: [-0.2 / C, 0, 270], n: [0, 0.2 / C, 180], s: [0, -0.2 / C, 0] }, AT = { main: 'mall' };   // (a bare door hangs in the wall's own doorway: 0.2 m in)
const DESC = {
    main: 'The glass doors onto the plaza. They open for everyone, which is the policy, and closed for the incident, which was not.',
    sea: 'The sea doors. Past them: the front, the road, the boardwalk, and the pier straight out over the water.',
    canal: 'Glass doors onto the quay. The canal runs along the mall’s south side with its boats tied up and nobody in them.',
    canalw: 'The second pair of doors onto the quay, at the foot of the west hall.',
    staff: 'STAFF ONLY on the inside, DELIVERIES on the outside. It lets out in the yard behind the Security office.' };
BOX.DOORS.forEach(d => { const o = IN[d.side];
    doors.push({ id: d.id, wall: 'free', x: r2(X(d.u + o[0])), z: r2(Z(d.v + o[1])), face: o[2], leaf: d.id === 'staff' ? 'leaf_exit' : null, proc: d.id === 'staff' ? undefined : 'glass_slide', noEntrance: true, bare: d.id === 'staff' ? undefined : true, gate: BOX.GATES[d.id], frame: d.id === 'staff' ? undefined : BOX.FRAME, wide: d.id === 'staff' ? undefined : true,
        label: 'DISASTER CITY', sub: d.name + ' · OUT TO ' + d.to, action: { room: CITY, at: AT[d.id] || 'mall_' + d.id }, desc: DESC[d.id] }); });
doors.push({ id: 'closet', wall: 'free', x: r2(X(15)), z: r2(Z(0) + 0.5), face: 180, leaf: 'leaf_closet', noEntrance: true, label: 'SUPPLY CLOSET', sub: 'STAFF ONLY · THE BASEMENT STAIR', action: { room: 'site_prebuilt_downtown_closet', at: 'mall' },
    desc: 'STAFF ONLY, on a door at the north end of the east hall under the big window. The stair behind it goes down further than the mall has floors.' });
const spawn = { x: r2(X(1.4)), z: r2(Z(5)), face: 90 };
const lines = ['“What happened here?” “Nothing.” “The sign says so.” “The sign is why.”', '“The fountain is full of pennies.” “Wishes.” “Whose?” “Everyone who was not here.”', '“The arcade takes tokens.” “Where do I get tokens?” “The arcade.”',
    '“Is the escalator working?” “It is stairs now. It was always stairs. It has a motor for company.”', '“Two floors.” “Three, if you count the roof.” “Who counts the roof?” “The tape does.”'];
/* the walk check's stops: [u, v, floor] */
[[1.4, 5], [15, 5.95], [2, 2], [2, 8.5], [18.5, 2], [15, 10], [5, 10], [19, 5], [10, 5.6]].forEach(q => stop(q[0], q[1], 0));
[[2, 2], [2, 8.5], [5, 0.5], [10, 3.5], [10, 6.5], [11.2, 5], [ESC.u1 + 0.4, 5 - 0.27], [ESC.u1 + 0.4, 5 + 0.27], [16.5, 1.5], [18.5, 9], [15, 2.5], [15, 7.5], [3.2, 5], [5, 7.5], [19.5, 3.5], [17.5, 2], [12.5, 1.5], [12.5, 9]].forEach(q => stop(q[0], q[1], UP));
props.forEach(p => { if (!CAT[p.key]) throw new Error('not in the catalogue: ' + p.key); }); npc.forEach(n => { if (RACES.indexOf(n.race) < 0) throw new Error('not a unit: ' + n.race); });

/* ── THE VIEW OUT (2026-11-20, mondo: "Do both of those" = the glass doors + the view out). The room is the building's box and nothing more is
   walked, but its glass now looks out on the city as it stands round the mall in the city room: the ground bands (the plaza, the yard, the quay
   and the canal, the sea front, the coast road, the boardwalk, the sand, the sea), the pier, and the city's own drawn buildings and street
   things within reach, COPIED from `site_prebuilt_downtown_streets` at bake time (moved by the box's middle), so the view is the city's and
   follows it when the city is baked again (run this tool after the city tool). Nothing of it is walked: the field is the box (`terrain.outer:
   false`: no outer ground of the field's own, which would stand over a sea drawn lower). ── */
const VIEW = { rows: [], props: 0 };
{ const CX = BOX.CX, CZ = BOX.CZ, L = (x, z) => [r2(x - CX), r2(z - CZ)], G = [];
  /* a flat band in CITY metres: x0..x1, z0..z1, its top at y, a sheet */
  const band = (x0, z0, x1, z1, y, key, tint, o) => { const c = L((x0 + x1) / 2, (z0 + z1) / 2); G.push(Object.assign({ s: 'box', p: [c[0], r2(y - 0.2), c[1]], size: [r2(x1 - x0), 0.2, r2(z1 - z0)], key, tint: tint == null ? 0xffffff : tint, uv: 3.5 }, o || {})); };
  const PAVE = 'urban:ConcreteSidewalk1a', PLANK = 'urban:WoodFlooring1a', ROAD = 'urban:RoadGeneric1a', SAND = 'desert', SEA = 'water';
  /* the city round about, under everything, in three pieces round the canal (one slab over it hid the water) */
  band(-400, -500, 259, 45.5, -0.03, 'urban:ConcreteSlab2a', 0xc8c4bc); band(-400, 52.5, 259, 600, -0.03, 'urban:ConcreteSlab2a', 0xc8c4bc); band(-400, 45.5, 115.5, 52.5, -0.03, 'urban:ConcreteSlab2a', 0xc8c4bc);
  band(60, -80, 224, 3.5, 0, PAVE); band(60, 3.5, 136.5, 45.5, 0, PAVE); band(206.5, 3.5, 224, 45.5, 0, PAVE);   // the yard, the plaza, the sea front
  band(115.5, 42, 224, 45.5, 0, PLANK); band(60, 52.5, 259, 130, 0, PAVE); band(60, 42, 115.5, 52.5, 0, PAVE);  // the quay, south of the canal
  band(115.5, 45.5, 259, 52.5, -1.2, SEA, 0x4aa8d8, { glow: 0.15 }); G.push({ s: 'box', p: [r2(115.5 - CX + 71.75), -1.2, r2(45.5 - CZ)], size: [143.5, 1.2, 0.3], key: 'urban:ConcreteGeneric1a', tint: 0xb0aca4 }, { s: 'box', p: [r2(115.5 - CX + 71.75), -1.2, r2(52.5 - CZ)], size: [143.5, 1.2, 0.3], key: 'urban:ConcreteGeneric1a', tint: 0xb0aca4 });   // the canal and its walls
  band(224, -120, 238, 130, 0.01, ROAD, 0x9a9a9a); band(238, -120, 241.5, 130, 0, PAVE); band(241.5, -120, 259, 130, 0.02, PLANK);   // the coast road, the planks, the boardwalk
  for (let z = -110; z < 125; z += 6) { const c = L(231, z); G.push({ s: 'box', p: [c[0], 0.012, c[1]], size: [0.15, 0.02, 3], tint: 0xffffff, glow: 0.3 }); }   // the road's middle line
  G.push({ s: 'box', p: [r2(259 - CX), -1.45, 0], size: [0.4, 1.47, 800], key: 'urban:ConcreteGeneric1a', tint: 0xd8d4c8 });            // THE SEA WALL (1.05 m down to the sand)
  band(259, -400, 296, 500, -1.05, SAND, 0xf8e8c0); band(288, -600, 1400, 700, -1.45, SEA, 0x3f9ccc, { glow: 0.2 });                   // the sand, the sea
  /* THE PIER on the mall's line (the city's three deck rows), its piles */
  [[258.7, 17.5, 297.5, 24.5], [297.5, 10.5, 318.5, 31.5], [280, 10.5, 287, 17.5]].forEach(q => band(q[0], q[1], q[2], q[3], 0.25, PLANK, 0xd8b890));
  for (let x = 262; x < 318; x += 7) [18, 24].forEach(z => { const c = L(x, z); G.push({ s: 'cyl', p: [c[0], -2.5, c[1]], r: 0.22, h: 2.5, seg: 8, key: 'wood', tint: 0x6a4a30 }); });
  VIEW.rows.push({ k: 'arch', id: 'mall:view:ground', x: 0, z: 0, y: 0, parts: G });
  /* the city's own drawn things within reach (never an inside: a `:in` row is a walk-in's hall), and its street props */
  const city = DATA.DOOR_HQ.rooms[CITY], BX = [BOX.X0, BOX.Z0, BOX.X0 + W, BOX.Z0 + D];
  const dist = (x, z) => Math.hypot(Math.max(BX[0] - x, 0, x - BX[2]), Math.max(BX[1] - z, 0, z - BX[3]));
  /* THE SPREAD (2026-11-27, docs/disaster-city/spread.js): the city room's districts stand apart now, so the mall is not at the box's own (compact)
     metres in it. SP = how far the mall's band was moved; a city row is read SP back, in the frame this file and box.js are written in. */
  const SPR = city.dc144 && city.dc144.spread, sband = (v, c) => (v > c[1] ? 2 : v > c[0] ? 1 : 0), SP = SPR ? [SPR.dx[sband(CX, SPR.cutX)], SPR.dz[sband(CZ, SPR.cutZ)]] : [0, 0];
  const pt = f => typeof f.x === 'number' ? [f.x - SP[0], f.z - SP[1]] : typeof f.x0 === 'number' ? [(f.x0 + f.x1) / 2 - SP[0], (f.z0 + f.z1) / 2 - SP[1]] : null;
  const pierLine = (x, z) => x > 255 && x < 330 && z > 0 && z < 42;
  city.terrain.features.forEach(f => { const q = pt(f); if (!q || /^dc:P10-10-B1/.test(f.id || '') || /:in(:|$)/.test(f.id || '')) return;
      if (!(dist(q[0], q[1]) < 90 || pierLine(q[0], q[1]))) return;
      if (f.k === 'arch') { const c = L(f.x - SP[0], f.z - SP[1]), r = JSON.parse(JSON.stringify(f)); r.x = c[0]; r.z = c[1]; if (typeof r.y !== 'number') r.y = 0; r.id = 'mall:view:' + (f.id || VIEW.rows.length); VIEW.rows.push(r); }
      else if (f.k === 'texbuilding' && f.skin !== false) { const c = L(f.x - SP[0], f.z - SP[1]), r = JSON.parse(JSON.stringify(f)); ['hollow', 'door', 'leaf', 'inner', 'keyIn', 'floorIn'].forEach(k => delete r[k]); r.x = c[0]; r.z = c[1]; if (typeof r.y !== 'number') r.y = 0; r.id = 'mall:view:' + (f.id || VIEW.rows.length); VIEW.rows.push(r); } });
  city.props.forEach(q0 => { const q = Object.assign({}, q0, { x: q0.x - SP[0], z: q0.z - SP[1] }); if (q.x >= 259 || dist(q.x, q.z) > 50 || (q.floor && q.y > 0.03) || (q.y > 0.5 && q.y < 5) || !CAT[q.key]) return;
      const c = L(q.x, q.z), o = JSON.parse(JSON.stringify(q)); o.x = c[0]; o.z = c[1]; props.push(o); VIEW.props++; }); }
console.log('THE VIEW OUT', JSON.stringify({ rows: VIEW.rows.length, parts: VIEW.rows.reduce((n, r) => n + (r.parts ? r.parts.length : 0), 0), props: VIEW.props }));

/* ── the room's text ── */
/* THE DOOR LANES are read in plan by the renderer (a door on Floor 1 emptied the same spot on every floor over it: the boxing ring was gone): this room's ways are walked below, floor by floor */
props.forEach(q => { const c = CAT[q.key]; if (c && c.foot > 0 && !c.wall && !q.ceil && !q.noBlock) q.lane = false; });
const SKY = vm.runInContext("JSON.stringify(DOOR_HQ.rooms." + CITY + ".shell.sky)", DATA);
{ const S = require('./docs/interiors/sign-looks.js'); S.dress(P, S.LOOKS.mall); }   // THE SIGN LOOKS (2026-12-25): each sign its own typeface, material and frame
const rows = F.concat([{ k: 'arch', id: 'mall:in', x: 0, z: 0, y: 0, parts: P }, { k: 'arch', id: 'mall:roof', x: 0, z: 0, y: 0, parts: BOX.roofParts(true) }], VIEW.rows);
if (inner.length) rows.push({ k: 'texbuilding', id: 'mall:doors', x: 0, z: 0, w: 2, d: 2, rot: 0, storeys: 1, skin: false, doorsOnly: true, leaf: 'leaf_glass', inner });
const M = [];
M.push("        /* BAYSIDE-MALL-BEGIN — THE BAYSIDE MALL, THE INSIDE (2026-11-20): written by `node bake-mall.js` from docs/disaster-city/mall/box.js (the same box the city's tool draws the outside from). Never hand-edit between the markers; edit the tool or the box and rerun. */");
M.push('        ' + ID + ': {');
["label: 'DISASTER CITY · THE BAYSIDE MALL',", "sub: 'THE ATRIUM · THE ARCADE · THE DEPARTMENT STORE · THE FOOD COURT · NOTHING HAPPENED HERE',", "kind: 'box', site: 'prebuilt_downtown', part: 'mall',",
 "shell: {", "    w: " + W + ", d: " + D + ", h: 12, wallH: 12, dadoH: 1.2, open: true, edge: 'open',",
 "    floor: 'terrazzo', wall: 'urban:PlasterWallPainted2a', dado: 'urban:TileMarble2d', trim: 'metal', ceiling: 'ceiling', apron: 'urban_street', skirt: 'concrete',",
 "    apronColor: 0xc9c6bd, floorColor: 0xece7da, wallColor: 0xf4f2ec, dadoColor: 0xdcd8d0, ceilColor: 0xf6f4ee,",
 "    pipes: false, strips: false, lights: [], sunShadow: false,   // no sun shadow: the glass roof lets the sky in, and the floors would stand in the slabs' shadow (three-renderer.js _hqShadowArm)",
 "    mood: { light: 0xffe6e0, ambient: 0.62 },", "    sky: " + J(JSON.parse(SKY)) + ",   // the city's own sky: it is the same afternoon outside the glass",
 "    plate: { x: " + spawn.x + ", z: 0, y: 3.4 },", "    look: HQ_ROOM_LOOKS.mall,", "},",
 "parti: 'One building, the same box as its outside in Bayside: a long concourse on the pier’s line from the plaza doors to the sea doors, two cross halls to the canal, the atrium under the dome where they meet, two floors of shops, the food court upstairs by the sea.',",
].forEach(l => M.push('            ' + l));
M.push('            terrain: {'); M.push("                res: 0.4375, floor: 'terrazzo', cliff: 'urban:PlasterWallPainted1a', path: 'urban:TileMarble2d',"); M.push('                noise: { amp: 0, scale: 6 }, outer: false,   // no outer ground of the field\'s own: the room draws its own view (THE VIEW OUT)');
M.push('                features: ['); rows.forEach(f => M.push('                    ' + J(f) + ',')); M.push('                ],');
M.push('                shops: ['); shops.forEach(s => M.push('                    ' + J(s) + ',')); M.push('                ],'); M.push('            },');
M.push('            doors: ['); doors.forEach(d => M.push('                ' + J(d) + ',')); M.push('            ],');
M.push('            counters: [],'); M.push('            props: ['); for (let i = 0; i < props.length; i += 4) M.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ',');
M.push('            ],'); M.push('            agents: [],'); M.push('            npcSpots: ' + J(npc) + ','); M.push('            onlineSpots: [' + J({ x: r2(X(19.2)), z: r2(Z(10)), face: 270, y: UP }) + '],');
M.push('            lines: ' + J(lines) + ','); M.push('            spawn: ' + J(spawn) + ','); M.push('        },'); M.push('        /* BAYSIDE-MALL-END */');
const block = M.join('\n') + '\n';
console.log(JSON.stringify({ rows: F.length, parts: P.length, props: props.length, shops: shops.length, doors: doors.length, natives: npc.length, bytes: block.length }));

/* ── write: the room (in the old hall's place the first time), then everything that named the old hall ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const END = '        /* BAYSIDE-MALL-END */\n', b0 = src.indexOf('        /* BAYSIDE-MALL-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const a = src.indexOf('        ' + OLD + ': {\n'), z = src.indexOf('        /* ── THE SUPPLY CLOSET (THE SECOND PASS', a); if (a < 0 || z < a) throw new Error('the old hall was not found in data.js'); src = src.slice(0, a) + block + src.slice(z); }
const sub = (re, to, what) => { if (!re.test(src)) { if (src.indexOf(what) < 0) console.warn('NOT FOUND (and its new form is not there either):', what); return; } src = src.replace(re, to); };
sub(/_MF_AREA_DELTA_BUILDERS\.site_prebuilt_downtown_mall = /, '_MF_AREA_DELTA_BUILDERS.' + ID + ' = ', '_MF_AREA_DELTA_BUILDERS.' + ID);
sub(/    site_prebuilt_downtown_mall: \[   \/\/ the atrium's skylights\n[^\n]*\n    \],/, "    " + ID + ": [ { x: " + r2(X(ATR.u)) + ", z: " + r2(Z(ATR.v)) + ", top: 13.6, h: 13.8, w: 6.0, tilt: 5, dir: 0, color: 0xf4f0e8, intensity: 0.3 }, { x: " + r2(X(COURT.u)) + ", z: " + r2(Z(COURT.v)) + ", top: 13.6, h: 13.8, w: 4.0, tilt: 5, dir: 0, color: 0xf4f0e8, intensity: 0.26 } ],   // the dome over the atrium, the lantern over the west court", "    " + ID + ": [ { x: ");
sub(/    site_prebuilt_downtown_mall:     \[\['THE FOOD COURT'/, "    " + ID + ":     [['THE FOOD COURT'", "    " + ID + ":     [['THE FOOD COURT'");
sub(/    site_prebuilt_downtown_mall: \{ tape: \{ x: [-\d.]+, z: [-\d.]+ \} \},[^\n]*/, "    " + ID + ": { tape: { x: " + r2(X(13.5)) + ", z: " + r2(Z(3.5)) + " } },   // on THE CLOCK TOWER (8.5 m: the door gun's, from the gallery beside it)", "    " + ID + ": { tape: { x: ");
sub(/    "site_prebuilt_downtown_mall": \{ list: \[/, '    "' + ID + '": { list: [', '    "' + ID + '": { list: [');
sub(/action: \{ room: 'site_prebuilt_downtown_mall', at: 'closet' \}/, "action: { room: '" + ID + "', at: 'closet' }", "action: { room: '" + ID + "', at: 'closet' }");
src = src.split("action: { room: '" + OLD + "', at: 'street' }").join("action: { room: '" + ID + "', at: 'main' }");   // the city's door (rewritten by its own tool too) and the old streets' door
if (src.indexOf(OLD + ": '" + ID + "'") < 0) { const i = src.indexOf("site_prebuilt_cyberpunk_streets: 'site_prebuilt_downtown_streets'"); if (i < 0) throw new Error('DOOR_HQ.retired was not found'); src = src.slice(0, i) + OLD + ": '" + ID + "',   /* THE BAYSIDE MALL (2026-11-20): the old hall, 96 x 64 m behind a 28 m building, is this one building now (bake-mall.js) */\n        " + src.slice(i); }

/* ── walk it: compile the room from the text and reach every stop from the spawn on the walker's own rule ── */
const tmp = path.join(require('os').tmpdir(), 'ew-mall-' + process.pid + '.js'); fs.writeFileSync(tmp, src); let bad = 0;
try { const D2 = require('./load-data.js').loadGameData({ quiet: true, file: tmp });
    const res = JSON.parse(vm.runInContext(`(function () { var info = hqTerrainInfo('${ID}'), R = info.rules, S = ${JSON.stringify(spawn)}, st = 0.4375, seen = {}, q = [], out = { stops: [], n: 0 };
        var y0 = hqTerrainFeet(info, S.x, S.z, null); if (y0 == null) return JSON.stringify({ err: 'the spawn is not walked' });
        var key = function (x, z, y) { return Math.round(x / st) + ',' + Math.round(z / st) + ',' + Math.round(y / 1.75); };
        q.push([S.x, S.z, y0]); seen[key(S.x, S.z, y0)] = 1; out.spawnY = y0;
        while (q.length) { var c = q.pop(); out.n++; [[st, 0], [-st, 0], [0, st], [0, -st]].forEach(function (d) { var x = c[0] + d[0], z = c[1] + d[1], y = hqTerrainFeet(info, x, z, c[2]);
            if (y == null || y - c[2] > R.climb + 0.01) return; var k = key(x, z, y); if (seen[k]) return; seen[k] = 1; q.push([x, z, y]); }); }
        var near = function (p) { for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) if (seen[key(p[0] + i * st, p[1] + j * st, p[2])]) return true; return false; };
        out.stops = ${JSON.stringify(stops)}.map(near);
        out.pads = (info.pads || []).map(function (p) { return [p.door && p.door.id, near([p.x, p.z, p.h]), p.h]; });
        return JSON.stringify(out); })()`, D2));
    if (res.err) { console.log(ID + ': ' + res.err); bad++; }
    else { const miss = stops.filter((s, i) => !res.stops[i]), padMiss = res.pads.filter(p => !p[1]).map(p => p[0]);
        console.log(ID + ': spawn at ' + res.spawnY + ' m · walked ' + res.n + ' spots, ' + (stops.length - miss.length) + '/' + stops.length + ' stops' + (miss.length ? ' · NOT REACHED ' + JSON.stringify(miss) : '') + ' · doors ' + JSON.stringify(res.pads));
        bad += miss.length + padMiss.length; }
} finally { fs.unlinkSync(tmp); }
if (process.env.MALL_DEBUG) fs.writeFileSync(process.env.MALL_DEBUG, src);
if (bad && !process.env.MALL_FORCE) { console.error('the walk check failed (' + bad + ')'); process.exit(1); }
if (process.env.MALL_DEBUG) fs.writeFileSync(process.env.MALL_DEBUG, src);
if (DRY) process.exit(0);
fs.writeFileSync(file, src);
console.log('data.js: ' + ID + ' written (' + block.length + ' bytes)');
