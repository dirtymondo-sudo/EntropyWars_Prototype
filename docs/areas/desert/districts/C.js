/* THE DESERT · THE CIRCUS (district C, 9 plots) — the district file of `node bake-desert.js` (repo tooling, never uploaded).
   One thread = this one file. The tool, layout.json, the Highway and every shared piece belong to the tool's row on the board (docs/notes/claims.md).

   THE PLOTS (ids + names: docs/areas/desert/layout.json; a plot is 12 x 12 squares of 3.5 m):
     P01-01  The Animals                    home squares x 12..24 · y 0..12
     P02-01  The Wagons                     home squares x 24..36 · y 0..12
     P03-01  The Wheel                      home squares x 36..48 · y 0..12
     P01-02  The Midway                     home squares x 12..24 · y 12..24
     P02-02  The Big Top                    home squares x 24..36 · y 12..24
     P03-02  The Horses                     home squares x 36..48 · y 12..24
     P01-03  The Ticket Booth               home squares x 12..24 · y 24..36
     P02-03  The Lady Who Knows             home squares x 24..36 · y 24..36
     P03-03  The Mirrors                    home squares x 36..48 · y 24..36

   WHAT STANDS HERE (the district thread, 11-16; notes: docs/notes/areas-complexes.md "THE DESERT, THE CIRCUS"):
   - THE BIG TOP (P02-02, row des:bigtop:look): a ROUND striped tent 35 m across, all drawn (sixteen gores, a two-step cone, king poles);
     a ring of ghost walls is its wall, the open west gore its way in.
   - THE MIRRORS (P03-03, des:mirrors): the Hall of Mirrors is a WALK-IN funhouse now (squares 44..48 x 25..30, front south on the gate's
     forecourt). The Mandela Room's door `mirrors` stands where it stood, on the hall's west wall.
   - THE GATE (P03-03): two striped ticket towers and CIRCUS over the road in from the highway's Exit 2 (squares 47, 30..33).
   - THE MIDWAY (P01-02): a four-square dirt street under bunting; stalls RING TOSS, BOTTLE TOSS, CANDY, CAN TOSS, LUCKY WHEEL (solid, whole
     squares), the walk-in PENNY ARCADE (des:arcade), the popcorn cart, the hot dog stand, the high striker, a carnival tent.
   - THE SIDESHOW (P02-03, des:sideshow): a walk-in cloth hall south of the road. The fortune tent and the mermaid's pool as before.
   - THE WHEEL (P03-01): the ferris wheel faces the grounds, on planks, its booth. THE HORSES (P03-02): the carousel, its booth.
   - THE ANIMALS (P01-01): the horse ring, the big animals' yard (elephant + giraffe), the lion's cage wagon.
   - THE WAGONS (P02-01): two carnival tents, a trailer. THE TICKET BOOTH (P01-03): the booth + the door `tunnel` (never moved).
   - A ranch rail round the whole block with flag poles; the gate east, a back gate west (the track's west end).
   - People (the old carnival's own, their lines read from the old `carnival` literal, which must stay in data.js): ringmaster, clown, giant,
     fortune teller, mermaid, gnome, catgirl.

   THE KIT IN THIS FILE: `gores` (a striped round cloth wall or cone), `marquee` (a walk-in cloth hall), `stall` (a booth on whole squares +
   its ghost block), `cage`, `bunting`, `flagpole`, `stripesX / stripesZ`, `lift` (cloth is the stucco sheet + `gain`: the `canvas` key is a
   clothes fabric and drew flat). `arch(id, x, z, rot, sheet)` writes a stand-alone row `des:c:<id>`.

   THE DRESSING (pass 3, `dress()`): goods on the stalls' counters, the stalls LEMONADE and BOXING + a boxing ring, the company's back yard
   (wagons, a truck, the fire, the wash line, the dressing corner, the strong man's corner), the menagerie's straw, feed, birds' pen and
   tie rail, the children's corner, the steam organ, poster boards (`board()`), benches, bins, lamps (no light of their own), ropes;
   eight more of the company (mime, chef, luchador, bunny girl, a second clown, cyclops, wizard). THE BIG TOP IS ALL DRAWN since pass 3:
   no hollow building under it (its handle `BIGTOP` is made by hand), 34 m clear inside, the west gore open as the way in.

   THE ATMOSPHERE (pass 4): `airZones` (dust on the midway and the road in, sawdust motes in the Big Top, sparks at the yard's fire);
   every name board is lit (`glow` on its sign), a bulb every 0.9 m under every bunting cord, bulbs on the Big Top's eave and up eight
   seams, on the stalls' awnings and the marquees; cloth glows a little so it reads at night; every lamp is `noLight` with a drawn lit
   core (row des:c:lamps). Only the wheel and the carousel keep a light of their own (two of the room's ten).

   INSIDE (pass 2): the Big Top = a round cloth wall + a striped cone seen from within, the ring (curb, sawdust, bulbs), two banks of
   seats, the band's stand, king poles with platforms, a high wire, two trapezes, strings of bulbs. The Hall of Mirrors = a mirror maze on
   the square lines (`MAZE_OPEN` = the open ways; every other line is a mirror + a ghost wall). The Penny Arcade and the Sideshow =
   `tentInside()` + machines / exhibits on square middles. A camera or a ceiling: the building's own ceiling is at h - 0.32.

   WHERE IT STANDS (11-16): FIVE PASSES + THE MODEL PASS LIVE, STOPPED, waits mondo's look (docs/plans/DISTRICT_THREAD_BRIEF.md).
   Pass 5 (polish): a walk flood on the walker's own rule from the gate reaches the ring, the Big Top's back, the arcade, the sideshow, the
   maze's end and its dead end, both doors, every track and the back gate; the stalls, the gate's towers and the seat banks are shut.
   Every stand-alone piece is ONE row, `des:c:yard` (`arch()` gathers, `flushYard()` writes).
   THE MODEL PASS (mondo 11-16, docs/plans/WISHLIST_MODELS_ADDED.md): the models this file asked for are placed and their stand-ins are OUT:
   `ferris_wheel_big` (the 6.5 m code wheel is gone), `cage_wagon` (the drawn cage is gone; the lion has a rail pen beside it),
   `plush_prizes` (the painted boxes are gone), `bleacher_stand` x 8 (the drawn banks are gone), `trapeze_rig` (the drawn trapezes are
   gone), `funhouse_mirror` x 21, `circus_posters` on drawn posts (`posters()`; the Woods' hoarding is gone), `string_lights` (the
   drawn bulbs under the bunting are gone), `clothes_line` (the drawn wash line is gone), `iron_lamp_post` (the indoor globe lamps are
   gone), `outhouse` (the plastic toilet cabins are gone), `balloons`, `cotton_candy_cart`, `ring_of_fire`, `unicycle`, `juggling_pins`,
   and from the rest of the list: camel, peacock, parrot, hay_rack, hay_bale, water_trough, saddle, wheelbarrow, pitchfork, canvas_tent,
   camper_van, picnic_table, patio_umbrella, drinking_fountain, market_stall, hand_cart, cheval_mirror, gong, top_hat, dartboard,
   hookah, lit_candle, wooden_barrel, wooden_ladder, tumbleweed.

   KNOWN MISSING OR WRONG:
   - STILL DRAWN, no model in the list: the Big Top itself, the game stalls (`market_stall` is one small eastern stall, no name board),
     the marquees, the gate, bunting and flag poles, the maze's glass walls (the funhouse mirrors stand before them), the poster stands'
     posts, the bulbs on the eaves and name boards, the high wire and its platforms.
   - `string_lights` is 4 m between two posts and does not glow at night: it stands along free street edges only (six). The night look
     lost the bulbs under the bunting with it.
   - The mirrors do not reflect. The fortune tent is still the prop. `carousel` is still the 3.6 m code one (no model was asked).
   - `trapeze_rig` is a steel tower with a net: it fills the middle of the ring and hides the band from the door.
   - Fights use the old plateau's table everywhere (data.js HQ_AREA_ENCOUNTERS). No residents with homes and a day. No sound bed.
   - Frame rate was read on the cloud's software renderer only (0.6 to 2.8 FPS, noisy): it wants a look on a real machine.

   THE HOOKS (bake-desert.js "THE DISTRICT FILES" has the whole list of what ctx holds; each hook is optional):
     buildings(ctx)  the walk-in / shut buildings: building(id, [sx0, sy0, sx1, sy1, side], h, opts, parts) -> a handle (at, face, cx, cz)
     furnish(ctx)    what stands inside them: put(handle, key, lx, lz, opts), in the building's own frame
     ground(ctx)     everything on the open ground: P / Pm / dec (props), feat (terrain rows), pen, native (people), line (flat paint),
                     setPaint(sx, sy, sheet) (one of the room's seven ground sheets on a square of this block)
     pieces(ctx)     late pieces, after every district's ground
     doors(ctx)      the doors to other rooms (doors.push)
     dice            this file's own dice (ctx.rnd / ctx.dec): another district's change never re-throws them
     rooms(kit)      the rooms behind this district's doors, for bake-desert-insides.js (its kit: mk, the sheets)
   THE FRAME: this file is written in the FIRST BUILD's squares (sx 0..96 west to east, sy 0..96 north to south; gx = a square's west / north
   line in metres, gc = its middle). The tool moves every row this file makes to where the block stands in the 144-square room:
   room square = home square + (0, 12). Keep to your own block; the tool warns about a row outside it.
   REBAKE: node bake-desert.js   (--dry-run prints the counts). Rules: docs/notes/areas-complexes.md "THE DESERT, THE DISTRICT FILES". */
'use strict';
let C, gx, gc, r2, feat, props, doors, npc, count, line, setRect, pen, building, sheet, put, SOLID, P, Pm, dec, native, rnd, setPaint, sayOf, O_GIZA, O_GATE, O_LINE, O_CARN, U, WD, WD2, SHG, FLR, GLS, RIB, COR, CONC, PLAS;
const bind = ctx => ({ C, gx, gc, r2, feat, props, doors, npc, count, line, setRect, pen, building, sheet, put, SOLID, P, Pm, dec, native, rnd, setPaint, sayOf, O_GIZA, O_GATE, O_LINE, O_CARN, U, WD, WD2, SHG, FLR, GLS, RIB, COR, CONC, PLAS } = ctx);
let BIGTOP, MIRRORS, ARCADE, SIDESHOW;
exports.dice = 51;

/* ── THE CIRCUS KIT (this file's own helpers; parts frame of a row: x along its front, +z out of the front, y up) ── */
const RED = 0xc8392f, CREAM = 0xf4ecd8, GOLD = 0xe9b62e, BLUE = 0x2e5c9c, TEAL = 0x2c8f88, PURP = 0x7a519c, DARK = 0x4a3626, PLANK = 'urban:WoodFlooring1a';
const CV = () => PLAS;                                                              // tent cloth: the stucco sheet takes a light tint (the `canvas` key is a clothes fabric, it drew flat)
const hex = n => '#' + ('000000' + n.toString(16)).slice(-6);
const ROTS = { S: 0, W: 90, N: 180, E: 270 };
/* the stucco sheet is grey: every cloth part is lifted (`gain`), and the small bright things glow a little */
const lift = a => { a.P.forEach(q => { if (q.key === PLAS && q.gain == null) q.gain = q.tint === CREAM ? 2.05 : 1.7; if (q.key === 'carpet' && q.glow == null) { q.gain = 1.8; q.glow = 0.3; } }); return a; };
/* THE YARD ROW (pass 5, the frame rate): every stand-alone piece of this file (stalls, boards, the gate, cage, flags, bunting, lamps) is
   gathered and written as ONE `arch` row, `des:c:yard`, in metres from the block's corner. The renderer draws one mesh per sheet + tint +
   glow of a ROW, so twenty rows of the same cloth were twenty times the draw calls. A piece's turn goes into each part's `ry`. */
const YARD = [];
const arch = (id, x, z, rot, a) => { YARD.push({ x, z, rot, parts: lift(a).P }); };
const flushYard = () => { const OX = gx(12), OZ = gx(0), out = [];
    YARD.forEach(r => { const t = r.rot * Math.PI / 180, c = Math.round(Math.cos(t) * 1e6) / 1e6, sn = Math.round(Math.sin(t) * 1e6) / 1e6, dx = r.x - OX, dz = r.z - OZ, rv = (x, z) => [x * c - z * sn, x * sn + z * c];
        r.parts.forEach(q => { const p = q.p || [0, 0, 0], n = rv(p[0], p[2]), o = Object.assign({}, q, { p: [r2(dx + n[0]), p[1], r2(dz + n[1])] });
            if (r.rot) { o.ry = ((q.ry || 0) + r.rot) % 360; if (q.step) { const v = rv(q.step[0], q.step[2]); o.step = [r2(v[0]), q.step[1], r2(v[1])]; }
                if (q.ring) { o.ring = Object.assign({}, q.ring, { a0: (q.ring.a0 || 0) + r.rot }); o.ry = ((q.ry || 0) + 2 * r.rot) % 360; } }
            out.push(o); }); });
    YARD.length = 0; feat({ k: 'arch', id: 'des:c:yard', x: r2(OX), z: r2(OZ), rot: 0, parts: out }); };
const ghost = (x0, z0, x1, z1, h, t) => feat({ k: 'wall', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), h, t: r2(t), key: WD2, ghost: true, rail: false });
/* a row's frame -> the room (the tool's own turn: building().at) */
const toRoom = (x, z, rot) => { const t = rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return (lx, lz) => [r2(x + lx * c - lz * s), r2(z + lx * s + lz * c)]; };
/* a striped round cloth wall or cone: n gores, two tints; `skip` = gores left out (a way in) */
const gores = (a, y, r, rTop, h, n, tA, tB, o, skip, cx, cz) => { for (let i = 0; i < n; i++) { if (skip && skip.indexOf(i) >= 0) continue;
    a.cyl(cx || 0, y, cz || 0, r, h, CV(), i % 2 ? tA : tB, Object.assign({ r2: rTop, arc: 360 / n, a0: (i + 0.5) * 360 / n, cap: false, seg: Math.max(16, n * 2), uv: [3.5, 3.5] }, o || {})); } };
/* a string of pennants between two points (three tints, a cord) */
const bunting = (a, x0, z0, x1, z1, y, tints) => { const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), ry = r2(Math.atan2(dz, dx) * 180 / Math.PI), T = tints || [RED, GOLD, BLUE], gap = 0.62, n = Math.max(3, Math.floor(len / gap));
    a.box((x0 + x1) / 2, y + 0.3, (z0 + z1) / 2, len, 0.025, 0.025, WD2, 0x2a2018, { ry });
    T.forEach((t, k) => { const m = Math.floor((n - k + T.length - 1) / T.length); if (m > 0) a.box(x0 + dx * (k + 0.5) / n, y, z0 + dz * (k + 0.5) / n, 0.36, 0.3, 0.02, CV(), t, { ry, n: m, step: [r2(dx * T.length / n), 0, r2(dz * T.length / n)], glow: 0.5 }); }); };
/* a pole with a pennant */
const flagpole = (a, x, z, h, tint, o) => { a.cyl(x, 0, z, 0.07, h, WD2, 0xd8d0c0, Object.assign({ seg: 6 }, o || {})); a.box(x + 0.5, h - 0.75, z, 1.0, 0.6, 0.03, CV(), tint, Object.assign({ glow: 0.5 }, o || {})); };
/* red strips on a cream cloth wall: along x on a wall at z, or along z on a wall at x */
const stripesX = (a, x0, x1, y, h, z, tint, cut) => { for (let x = x0; x < x1 - 0.5; x += 1.75) { if (cut && x + 0.875 > cut[0] && x < cut[1]) { if (h > cut[2] + 0.3) a.box(x + 0.44, y + cut[2], z, 0.875, h - cut[2], 0.05, CV(), tint); continue; } a.box(x + 0.44, y, z, 0.875, h, 0.05, CV(), tint); } };
const stripesZ = (a, z0, z1, y, h, x, tint) => { for (let z = z0; z < z1 - 0.5; z += 1.75) a.box(x, y, z + 0.44, 0.05, h, 0.875, CV(), tint); };

/* A MARQUEE: a walk-in cloth hall (striped walls, a ridge roof, corner poles, its name over the door) */
function marquee(a, w, d, door, o) {
    const h = o.h || 3.6, t = o.tint || RED, e = 0.09;
    a.shell(w, h, d, CV(), CREAM, door, [3.5, 3.5]);
    stripesX(a, -w / 2, w / 2, 0, h, d / 2 + e, t, [door.lx - door.cw / 2 - 0.2, door.lx + door.cw / 2 + 0.2, 2.3]); stripesX(a, -w / 2, w / 2, 0, h, -d / 2 - e, t);
    stripesZ(a, -d / 2, d / 2, 0, h, w / 2 + e, t); stripesZ(a, -d / 2, d / 2, 0, h, -w / 2 - e, t);
    a.roof('gable', 0, h, 0, w + 1.0, o.rise || 2.6, d + 1.0, CV(), t, { keyEnd: CV(), tintEnd: CREAM });
    a.box(0, h - 0.34, 0, w + 1.04, 0.34, d + 1.04, CV(), o.band || GOLD, { top: false });                                                    // the valance
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * (w / 2 + 0.1), 0, sz * (d / 2 + 0.1), 0.22, h + 0.5, 0.22, WD2, 0xd8d0c0);
    for (const sx of [-1, 1]) flagpole(a, sx * (w / 2 - 0.4), 0, h + (o.rise || 2.6) + 2.2, sx > 0 ? GOLD : t, { roof: true });
    a.sign(o.name, door.lx, 2.45, d / 2 + 0.16, Math.min(w - 1, o.signW || 7), 1.05, o.ink || '#f8e6a8', o.board || '#5a1a16', 'rye', { glow: 0.5 });
    a.box(door.lx - Math.min(w - 1, o.signW || 7) / 2, 3.52, d / 2 + 0.18, 0.08, 0.08, 0.06, null, 0xffe8a8, { glow: 1, n: Math.floor(Math.min(w - 1, o.signW || 7) / 0.35) + 1, step: [0.35, 0, 0] });
    a.P.forEach(q => { if (q.glow == null && q.key === PLAS) q.glow = 0.14; });
    for (const s of [-1, 1]) a.box(door.lx + s * (door.cw / 2 + 0.2), 0, d / 2 + 0.14, 0.2, 2.4, 0.12, WD2, 0xe8d8a0);                   // the door's two gilt posts
    lift(a);
}

/* THE INSIDE OF A CLOTH HALL: a lit cloth lining with strips, a cloth ceiling, a ridge pole with a row of bulbs. Everything inside is lit a
   little (`glow`): a room has no lamp of its own. `FIT[id]` = the drawn fittings that stop the walker ([x, z, w, d, h] in the building's
   frame; furnish() writes them as ghost blocks). Squares: X(i) from the left, Z(j) from the BACK wall. */
const FIT = {};
function tentInside(a, id, w, d, h, door, t) {
    const iw = w / 2 - 0.34, il = d / 2 - 0.34, g = 0.55, top = h - 0.42, x = { glow: g, uv: [3.5, 3.5] }, G = FIT[id] = [];
    a.box(0, 0, 0, 2 * iw, 0.05, 2 * il, PLANK, 0xe0c8a0, { sides: false, glow: 0.45, uv: [1.75, 1.75] });                                   // the board floor you see (the room's own floor is not drawn inside)
    a.box(0, 0, -il, 2 * iw, top, 0.03, PLAS, CREAM, x); for (const s of [-1, 1]) a.box(s * iw, 0, 0, 0.03, top, 2 * il, PLAS, CREAM, x);
    const l1 = door.lx - door.cw / 2 - 0.14, r0 = door.lx + door.cw / 2 + 0.14;
    a.box((-iw + l1) / 2, 0, il, l1 + iw, top, 0.03, PLAS, CREAM, x); a.box((iw + r0) / 2, 0, il, iw - r0, top, 0.03, PLAS, CREAM, x); a.box(door.lx, 2.34, il, r0 - l1, top - 2.34, 0.03, PLAS, CREAM, x);
    a.box(-iw + 0.44, 0, -il + 0.03, 0.875, top, 0.02, PLAS, t, { glow: g, n: Math.floor(2 * iw / 1.75) + 1, step: [1.75, 0, 0] });
    for (const s of [-1, 1]) a.box(s * (iw - 0.03), 0, -il + 0.44, 0.02, top, 0.875, PLAS, t, { glow: g, n: Math.floor(2 * il / 1.75) + 1, step: [0, 0, 1.75] });
    a.box(0, top, 0, 2 * iw, 0.02, 2 * il, PLAS, CREAM, { sides: false, top: false, under: true, glow: 0.62 });
    a.box(0, top - 0.14, 0, 2 * iw, 0.12, 0.12, WD2, 0x6a4e38, { glow: g });
    a.box(-iw + 0.7, top - 0.3, 0, 0.1, 0.1, 0.1, null, 0xfff0c0, { glow: 1, n: Math.floor((2 * iw - 1.4) / 0.8) + 1, step: [0.8, 0, 0] });
    for (const s of [-1, 1]) a.box(-iw + 0.7, top - 0.2, s * il * 0.55, 0.1, 0.1, 0.1, null, 0xffe0a0, { glow: 1, n: Math.floor((2 * iw - 1.4) / 1.6) + 1, step: [1.6, 0, 0] });
    const solid = (sx, sz, sw, sd, sh, key, tint, o) => { a.box(sx, 0, sz, sw, sh, sd, key || WD, tint == null ? 0xb08a60 : tint, Object.assign({ glow: g, uv: [1.75, 1.75] }, o || {})); G.push([sx, sz, sw, sd, sh]); };
    return { solid, g, top, iw, il, X: i => -w / 2 + (i + 0.5) * 3.5, Z: j => -d / 2 + (j + 0.5) * 3.5 };
}
const fitGhosts = (B, id) => (FIT[id] || []).forEach(q => { const along = q[2] >= q[3], p = along ? B.at(q[0] - q[2] / 2, q[1]) : B.at(q[0], q[1] - q[3] / 2), e = along ? B.at(q[0] + q[2] / 2, q[1]) : B.at(q[0], q[1] + q[3] / 2); ghost(p[0], p[1], e[0], e[1], r2(q[4]), along ? q[3] : q[2]); });

/* THE MIRROR MAZE (4 x 5 squares, i from the left, j from the back wall): the open ways between squares; every other line is a mirror */
const MAZE_OPEN = ['1,4-0,4', '0,4-0,3', '0,3-0,2', '0,2-1,2', '1,2-1,3', '1,3-2,3', '2,3-2,4', '2,4-3,4', '3,4-3,3', '3,3-3,2', '3,2-3,1', '3,1-2,1', '2,1-2,2', '2,1-1,1', '1,1-0,1', '0,1-0,0', '0,0-1,0', '1,0-2,0', '2,0-3,0'];
const mazeWalls = (w, d) => { const open = new Set(), K = (a, b) => a < b ? a + '-' + b : b + '-' + a; MAZE_OPEN.forEach(e => { const q = e.split('-'); open.add(K(q[0], q[1])); });
    const LX = i => -w / 2 + i * 3.5, LZ = j => -d / 2 + j * 3.5, out = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { if (i < 3 && !open.has(K(i + ',' + j, (i + 1) + ',' + j))) out.push([LX(i + 1), LZ(j), LX(i + 1), LZ(j + 1)]); if (j < 4 && !open.has(K(i + ',' + j, i + ',' + (j + 1)))) out.push([LX(i), LZ(j + 1), LX(i + 1), LZ(j + 1)]); }
    return out; };

/* A STALL: a game or food booth on whole squares (n squares wide, one deep), solid: a counter, a back wall of prizes, an awning, its name.
   `side` = the way its front looks. */
function stall(id, sx, sy, n, side, name, tint, o) {
    o = o || {}; const rot = ROTS[side], ns = side === 'N' || side === 'S', w = n * 3.5 - 0.3, d = 3.1, x = ns ? gx(sx) + n * 1.75 : gc(sx), z = ns ? gc(sy) : gx(sy) + n * 1.75, a = sheet(), hB = 2.7;
    a.box(0, 0, 0, w, 0.08, d, PLANK, 0xc8b090, { uv: [1.75, 1.75] });                                                                    // its deck
    a.box(0, 0, -d / 2 + 0.04, w, hB, 0.08, CV(), CREAM, { uv: [3.5, 3.5] }); stripesX(a, -w / 2, w / 2, 0, hB, -d / 2 - 0.02, tint); stripesX(a, -w / 2 + 0.875, w / 2, 0, hB, -d / 2 + 0.1, tint);
    for (const s of [-1, 1]) { a.box(s * (w / 2 - 0.04), 0, -0.4, 0.08, hB, d - 0.8, CV(), CREAM, { uv: [3.5, 3.5] }); a.box(s * (w / 2 - 0.1), 0, d / 2 - 0.1, 0.16, hB + 0.1, 0.16, WD2, 0xe0d8c8); a.box(s * (w / 2 - 0.1), 0, -d / 2 + 0.1, 0.16, hB + 0.9, 0.16, WD2, 0xe0d8c8); }
    a.box(0, 0, d / 2 - 0.3, w - 0.2, 1.0, 0.5, WD, 0xc09868, { uv: [1.75, 1.75], keyTop: WD2, tintTop: 0xe8d0a0 });                       // the counter
    a.box(0, 0.02, d / 2 - 0.02, w - 0.2, 0.96, 0.04, CV(), tint);                                                                        // its painted front
    a.roof('shed', 0, hB, 0, w + 0.7, 0.9, d + 1.1, CV(), tint, { under: true, keyUnder: CV(), keyEnd: CV(), tintEnd: CREAM });
    if (n >= 2 && o.back !== false) banner(a, o.back || ['circus_tiger', 'circus_hand', 'circus_face'][(sx + sy) % 3], 0, 0.42, -d / 2 - 0.07, 3.5, 180);   // (2026-12-28) its blank back, read from the yard behind
    a.box(0, hB - 0.42, d / 2 + 0.54, w + 0.7, 0.4, 0.04, CV(), GOLD);                                                                    // the awning's valance
    a.sign(name, 0, hB + 0.02, d / 2 + 0.58, Math.min(w, name.length * 0.52 + 0.8), 0.72, '#fbeeb8', hex(o.board || 0x4a1614), 'rye', { glow: 0.45 });
    a.box(-w / 2 + 0.3, hB - 0.5, d / 2 + 0.5, 0.08, 0.08, 0.08, null, 0xffe8a8, { glow: 1, n: Math.floor((w - 0.6) / 0.45) + 1, step: [0.45, 0, 0] });               // bulbs along the awning's edge
    a.box(0, hB + 0.05, 0, 0.5, 0.06, 0.5, WD2, 0xfff0c0, { glow: 0.9 });                                                                   // a lit bulb board under the awning
    a.P.forEach(q => { if (q.glow == null && (q.key === PLAS || q.key === WD || q.key === WD2 || q.key === PLANK)) q.glow = 0.16; });                  // seen at night
    arch('stall:' + id, x, z, rot, a);
    const R = toRoom(x, z, rot), p = R(-w / 2, -0.05), q = R(w / 2, -0.05); ghost(p[0], p[1], q[0], q[1], 2.6, d);
    if (o.plush !== false) { const m = Math.max(1, Math.floor((w - 0.4) / 1.65)); for (let i = 0; i < m; i++) { const c = R(-(m - 1) * 0.825 + i * 1.65, -d / 2 + 0.45); Pm('plush_prizes', c[0], c[1], { y: 0.09, floor: true, face: (180 + rot) % 360 }); } }   // the model pass: the prize shelf
    return { at: R, rot, w, d, top: 1.02 };
}

/* a painted board on two posts, read from both sides (`rot` as a row's: 0 = it faces south and north) */
function board(id, x, z, rot, words, w, tint, y) {
    const a = sheet(), h = 0.8, y0 = y || 2.3; for (const s of [-1, 1]) a.box(s * (w / 2 + 0.1), 0, 0, 0.16, y0 + h + 0.25, 0.16, WD2, 0xe0d8c8);
    a.box(0, y0, 0, w, h, 0.1, WD, tint, { uv: [1.75, 1.75] }); a.box(0, y0 + h, 0, w + 0.3, 0.1, 0.18, 'gold', 0xffffff, { uv: [1.75, 1.75] });
    a.sign(words, 0, y0 + 0.06, 0.06, w - 0.3, h - 0.12, '#fbeeb8', hex(tint), 'rye', { glow: 0.4 }); a.sign(words, 0, y0 + 0.06, -0.06, w - 0.3, h - 0.12, '#fbeeb8', hex(tint), 'rye', { ry: 180, glow: 0.4 });
    arch('board:' + id, x, z, rot, a);
}

/* A PAINTED BANNER (2026-12-28): a worn sideshow painting (data.js DOOR_HQ.textures `mur_*`, 16 x 9) in a gilt frame with a row of bulbs, flat on a wall. (x, z) = the
   wall's face, `ry` the way it looks (0 = +z, 90 = -x, 180 = -z, 270 = +x in the row's frame). */
function banner(a, key, x, y, z, w, ry) { const h = r2(w * 9 / 16), t = -ry * Math.PI / 180, c = Math.round(Math.cos(t) * 1e6) / 1e6, sn = Math.round(Math.sin(t) * 1e6) / 1e6, at = (lx, lz) => [x + lx * c + lz * sn, z - lx * sn + lz * c], bar = (lx, y0, bw, bh) => { const p = at(lx, 0.04); a.box(p[0], y0, p[1], bw, bh, 0.14, 'gold', 0xffffff, { ry, uv: [1.75, 1.75], gain: 1.3, glow: 0.18 }); };
    { const p = at(0, 0.0); a.box(p[0], y, p[1], w, h, 0.05, WD, 0x6a5a80, { ry, gain: 1.6, glow: 0.1 }); } { const p = at(0, 0.05); a.quad(p[0], y, p[1], w, h, 'hq:mur_' + key, 0xffffff, { uv: 'fit', kind: 'over', ry, glow: 0.3, gain: 1.15 }); }
    bar(0, y - 0.22, w + 0.44, 0.22); bar(0, y + h, w + 0.44, 0.22); bar(-w / 2 - 0.11, y, 0.22, h); bar(w / 2 + 0.11, y, 0.22, h);
    const n = Math.floor(w / 0.55), p = at(-(n - 1) * 0.275, 0.14); a.box(p[0], y + h + 0.06, p[1], 0.1, 0.1, 0.06, null, 0xffe8a8, { ry, glow: 1, n, step: [r2(0.55 * c), 0, r2(-0.55 * sn)] }); }

/* THE MODEL PASS: a poster stand = the `circus_posters` model hung between two drawn posts (`face`: the way it is read from) */
function posters(id, x, z, face) { const a = sheet(); for (const s of [-1, 1]) a.box(s * 0.85, 0, 0, 0.12, 2.1, 0.12, WD2, 0xe0d8c8); a.box(0, 0.95, -0.04, 1.6, 1.05, 0.04, WD, 0x8a6a4a, { uv: [1.75, 1.75] });
    arch('posters:' + id, x, z, (face + 180) % 360, a); Pm('circus_posters', x, z, { y: 1.0, face }); }

/* THE DRESSING (pass 3): what each plot holds beside its buildings. Blockers on square middles (P), small things off them (dec / Pm). */
function dress(S) {
    const onC = (St, key, lx, o) => { const p = St.at(lx, 1.25); Pm(key, p[0], p[1], Object.assign({ y: 1.03, floor: true }, o || {})); };          // on a stall's counter
    const inS = (St, key, lx, lz, o) => { const p = St.at(lx, lz); Pm(key, p[0], p[1], Object.assign({ y: 0.09, floor: true }, o || {})); };          // on a stall's deck
    /* THE MIDWAY: the stalls' goods, the back yards, benches and bins on the street's edges */
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) onC(S.S_BOT, x % 2.4 === 0 ? 'psx_glass_bottle_1' : 'psx_glass_bottle_2', x); onC(S.S_BOT, 'beach_ball', 3.0, { y: 1.2 });
    for (const x of [-2.2, -1.7, -1.95]) onC(S.S_CANS, 'psx_tin_can_mp_1_rusty', x, x === -1.95 ? { y: 1.26 } : null); for (const x of [1.4, 1.9, 1.65]) onC(S.S_CANS, 'psx_tin_can_mp_1_rusty', x, x === 1.65 ? { y: 1.26 } : null); onC(S.S_CANS, 'football', 0, { y: 1.15 });
    for (const x of [-2.2, -0.6, 1.0]) onC(S.S_RING, 'beach_swim_ring', x, { y: 1.06 }); onC(S.S_RING, 'psx_glass_bottle_1', 2.4); onC(S.S_RING, 'psx_glass_bottle_2', 2.75);
    for (const x of [-2.5, -2.1, -1.7]) onC(S.S_CANDY, 'psx_lollipop_mp_1', x); onC(S.S_CANDY, 'xmas_gift', 0.2); onC(S.S_CANDY, 'xmas_gift_3', 0.9); onC(S.S_CANDY, 'xmas_cookies', 1.8); onC(S.S_CANDY, 'cash_register', 2.6, { face: 90 });
    inS(S.S_LUCK, 'money_wheel', 0, -0.4, { face: 0, noLight: true }); onC(S.S_LUCK, 'psx_cash_1', -2.2); onC(S.S_LUCK, 'xmas_gift_2', 2.3); onC(S.S_LUCK, 'decor_trophy_cup', 1.5);
    onC(S.S_LEMON, 'xmas_punch', -2.0); onC(S.S_LEMON, 'solo_cup', -1.2); onC(S.S_LEMON, 'solo_cup', -0.9); onC(S.S_LEMON, 'solo_cup', 1.6); onC(S.S_LEMON, 'cash_register', 2.5, { face: 180 }); P('beach_cooler', 39, 29, {});
    for (const q of [[14, 13, 'psx_wooden_crate_2'], [14, 15, 'garbage_bags'], [14, 20, 'psx_metal_barrel_mp_2'], [21, 20, 'psx_wooden_crate_3'], [23, 20, 'garbage_bag'], [13, 12, 'psx_wooden_crate_6'], [13, 19, 'cardboard_boxes']]) dec(q[2], q[0], q[1]);
    P('park_bench', 16, 21, { face: 90 }); P('park_bench', 19, 14, { face: 270 }); dec('trash_bin', 19, 13); dec('metal_trash_can', 16, 23); P('pa_speaker', 19, 16, { face: 225, noLight: true }); dec('newspaper_bundles', 20, 16);
    dec('solo_cup', 17, 14, { y: 0 }); dec('paper_sheet', 18, 20); dec('solo_cup', 18, 22); dec('papers_a', 17, 16);
    /* by the big top's way in: a second ticket window, ropes, two poster boards */
    board('show', gx(24) + 0.3, gx(15) + 0.2, 90, 'THE GREATEST SHOW', 5.2, RED, 2.5); board('today', gx(24) + 0.3, gx(20) - 0.2, 90, 'TWICE DAILY', 3.6, BLUE, 2.3);
    posters('a', gc(24), gc(13), 270);
    /* round the big top: stakes and sandbags at the cloth's foot, the back way for the acts (east), crates, a ladder, straw */
    for (const q of [[24, 13], [35, 13], [24, 22], [35, 22], [29, 12, -1.3], [30, 23, 0.6]]) dec('meshy_sandbags', q[0], q[1], q[2] ? { z: r2(gc(q[1]) + q[2]), face: 0, floor: true } : { floor: true });   /* (THE PLACEMENT PASS 12-25: one lay on the top of the cloth's unseen wall, 5 m up) */
    P('covered_wagon', 36, 19, { face: 0 }); P('psx_wooden_crate_2', 36, 16, {}); dec('psx_wooden_crate_3', 36, 15); dec('hw_straw', 35, 20, {}); dec('hw_straw_2', 36, 21); P('library_ladder', 35, 15, { face: 90 }); dec('cable_drum', 37, 14); dec('meshy_rope', 36, 17);
    P('air_compressor', 34, 23, { face: 0 }); P('gas_cylinder_rack', 35, 23, {}); dec('psx_jerrycan_1', 33, 23);

    /* THE ANIMALS: straw, feed, tubs, a birds' pen, a tie rail, the keeper's things; a board over the way in */
    board('menagerie', gx(18), gx(4) + 0.3, 0, 'MENAGERIE', 4.6, 0x2c6a3a, 2.6);
    dec('hw_straw', 14, 2); dec('hw_straw_2', 15, 0); dec('hw_straw', 21, 0); dec('wooden_bucket', 13, 2, { h: 0.45 }); dec('cauldron', 20, 2, { x: r2(gc(19) + 0.9), z: r2(gc(2) + 1.0), h: 0.7 }); dec('hw_straw', 16, 8); dec('psx_meat_1', 15, 9, { x: gx(16), z: r2(gx(8) + 0.4), floor: true }); dec('wooden_bucket', 12, 8, { h: 0.45 });
    pen(20, 8, 23, 10, [0, 21]); P('flamingo', 21, 9, { face: 200 }); dec('flamingo', 22, 9); dec('flamingo', 21, 8, {}); dec('wooden_bucket', 22, 8, { h: 0.45, z: r2(gx(9) + 0.3) });
    P('hitching_rail', 14, 10, { face: 0 }); P('horse_brown', 14, 11, { face: 0 }); P('decor_sheep', 16, 11, { face: 90 }); dec('hw_straw_2', 13, 11);
    dec('meshy_burlap_sack', 19, 4); dec('meshy_burlap_sack', 20, 4); P('hand_truck', 22, 4, { face: 30 }); dec('hw_shovel', 16, 4); dec('psx_wooden_crate_2', 23, 4); P('dog', 19, 7, { face: 250 }); dec('chicken', 22, 7); dec('chicken', 23, 6);
    P('signpost', 17, 7, { face: 180 }); P('park_bench', 19, 11, { face: 0 }); dec('trash_bin', 20, 11);

    /* THE WAGONS: the back yard where the company lives: wagons, a truck, the fire, the wash, the dressing corner, the strong man's corner */
    P('covered_wagon', 26, 9, { face: 90 }); P('covered_wagon', 28, 10, { face: 70 }); Pm('car_truck', gx(34), gx(9.5), { face: 180 });
    P('campfire', 31, 8, { noLight: true }); P('fallen_log', 30, 7, { face: 20 }); P('fallen_log', 32, 9, { face: 110 }); dec('cauldron', 31, 7, { h: 0.6 }); dec('instrument_guitar_lying', 30, 8); dec('folding_chair', 32, 7); dec('folding_chair', 30, 9); dec('solo_cup', 31, 9);
    P('costume_rack', 25, 4, { face: 90 }); P('makeup_vanity', 24, 4, { face: 90, noLight: true }); P('privacy_screen', 24, 3, { face: 90 }); dec('sea_chest', 25, 7); dec('footlocker', 26, 7); dec('directors_chair', 24, 7);
    P('dumbbell_rack', 35, 7, { face: 270 }); P('weight_bench', 33, 7, { face: 180 }); dec('medicine_ball_rack', 34, 7); P('punching_bag', 36, 8, {});
    P('outhouse', 24, 0, { face: 180 }); P('outhouse', 25, 0, { face: 180 }); dec('tire_stack', 29, 0); dec('psx_metal_barrel_mp_1', 31, 0); dec('psx_metal_barrel_mp_2', 32, 0); P('cat', 28, 6, { face: 120 }); dec('chicken', 27, 8); dec('garbage_bags', 33, 0);
    Pm('clothes_line', gx(27) + 2.1, gx(7.5) + 0.75, { face: 20 }); Pm('clothes_line', gx(27) + 6.2, gx(7.5) + 2.25, { face: 20 });   // the model pass: the wash line model

    /* THE WHEEL: the queue, spare cars, the children's corner, the boxing booth */
    for (const x of [39, 40, 41]) dec('rope_stanchion', x, 4, { x: r2(gc(40) + (x - 40) * 1.7), z: r2(gx(4) + 0.7), face: 0 });   /* (12-25: one straight line before the deck, not thrown about) */ P('park_bench', 44, 4, { face: 0 }); P('park_bench', 46, 2, { face: 270 }); dec('decor_ferris_gondola', 46, 0, { h: 1.8 }); dec('tool_chest', 45, 0); dec('trash_bin', 43, 4);
    P('play_swing', 45, 8, { face: 0 }); P('play_slide', 46, 10, { face: 180 }); P('play_sandbox', 44, 10, {}); dec('beach_ball', 45, 10); P('teacups', 43, 8, { h: 1.5 }); P('park_bench', 46, 6, { face: 270 });
    Pm('boxing_ring', gx(39.5), gx(9.5), {}); setRect(38, 8, 41, 11, 'B'); P('speed_bag', 37, 9, {}); dec('boxing_gloves', 38, 7, { y: 0 }); P('park_bench', 39, 7, { face: 180 }); dec('wooden_bucket', 41, 8, { h: 0.45 });

    /* THE HORSES: the carousel's fence line, spare horses on the paint stand, the steam organ, the tea cups */
    for (const q of [[43, 12, -1.3], [47, 12, 1.3]]) dec('rope_stanchion', q[0], q[1], { x: r2(gx(45.5) + q[2]), z: r2(gc(12) + 1.2), face: 0 }); P('decor_carousel_horse', 46, 18, { face: 200 }); dec('decor_carousel_horse', 47, 19, {}); dec('psx_wooden_crate_2', 47, 18); dec('tool_chest', 46, 19);
    for (let i = 0; i < 5; i++) Pm('decor_organ_pipe_white', gx(45) + i * 0.42, gc(21), { h: 2.2 + (i % 3) * 0.5 }); P('decor_piano', 45, 22, { face: 0 }); P('taiko_drum', 47, 22, {}); P('park_bench', 43, 20, { face: 90 }); P('park_bench', 43, 23, { face: 90 }); dec('trash_bin', 43, 21);
    P('iron_lamp_post', 43, 18, { noLight: true }); P('iron_lamp_post', 47, 17, { noLight: true });

    /* THE TICKET BOOTH: the queue, poster boards on the fence side, the comfort stations, the back gate half shut */
    board('welcome', gx(18), gx(25), 0, 'THIS WAY TO THE BIG TOP', 6.2, RED, 3.0);
    for (const y of [27, 28, 30, 31]) dec('rope_stanchion', 16, y, { x: r2(gc(15) + (y % 2 ? 1.1 : -1.1)), z: r2(gc(29) + (y < 29 ? 2.7 : 4.9)), face: 90 });   /* (12-25: the queue's lane runs to the booth's window) */
    posters('b', gc(13), gc(29), 90); posters('c', gc(13), gc(33), 90); P('park_bench', 20, 27, { face: 270 }); P('park_bench', 20, 29, { face: 270 }); dec('trash_bin', 19, 26);
    P('outhouse', 14, 35, { face: 0 }); P('outhouse', 15, 35, { face: 0 }); P('item_police_barricade', 13, 32, { face: 90 }); dec('traffic_cone', 13, 31); P('covered_wagon', 21, 34, { face: 100 }); dec('sea_chest', 20, 33); dec('psx_wooden_crate_3', 22, 33);
    P('signpost', 19, 30, { face: 90 }); P('iron_lamp_post', 14, 30, { noLight: true }); P('iron_lamp_post', 19, 33, { noLight: true }); dec('newspaper_bundles', 15, 27); dec('paper_sheet', 17, 28);

    /* THE LADY WHO KNOWS: her table and carpet, the candle stands, her animals; the mermaid's tank board; the sideshow's front */
    board('fortunes', gc(27), gx(30) + 0.3, 0, 'FORTUNES TOLD', 4.2, PURP, 2.4); board('mermaid', gx(32.5), gx(30) - 0.3, 0, 'THE MERMAID', 4.0, TEAL, 2.4);
    Pm('psx_carpet_mp_1', gc(27), gc(29) - 0.4, { y: 0.02, face: 90 }); P('candelabra', 25, 27, { noLight: true }); P('candelabra', 29, 27, { noLight: true }); dec('skull', 26, 29); P('crow', 28, 26, { y: 0 }); dec('cat', 25, 29, {}); dec('cauldron', 29, 29, { h: 0.6 }); dec('psx_potted_cactus_mp_1', 25, 26);
    dec('beach_life_ring', 34, 26, { y: 0.4 }); dec('ocean_rock', 31, 25, {}); dec('ocean_rock_3', 35, 29); P('park_bench', 30, 27, { face: 90 }); dec('wooden_bucket', 34, 30, { h: 0.45 });
    P('decor_armour_plinth', 32, 33, {}); P('meshy_microphone', 32, 33, { y: 0.68 }); P('park_bench', 33, 33, { face: 0 }); dec('trash_bin', 32, 34); P('iron_lamp_post', 24, 33, { noLight: true });

    /* THE MIRRORS + THE GATE: the forecourt */
    P('park_bench', 43, 30, { face: 0 }); dec('trash_bin', 42, 29); P('iron_lamp_post', 40, 30, { noLight: true }); P('iron_lamp_post', 43, 33, { noLight: true }); posters('d', gc(45), gc(33), 0); posters('e', gc(46), gc(34), 270); P('rope_stanchion', 44, 30, {}); P('rope_stanchion', 46, 30, {});
    P('hot_dog_stand', 36, 33, { face: 0 }); P('park_bench', 38, 33, { face: 0 }); dec('metal_trash_can', 40, 33); P('signpost', 43, 26, { face: 270 }); dec('psxg_dead_bush_1', 40, 26); dec('psxg_rock_2', 38, 24);

    /* THE MODEL PASS (mondo 11-16: the wish-list models are in): strings of lights down both sides of the midway and the road in, balloons,
       the cotton candy cart, and what else of the list fits a circus (docs/plans/WISHLIST_MODELS_ADDED.md, read end to end) */
    /* the strings stand along a street's EDGE where no stall front or cart is (their two posts are 4 m apart: across a street they stood in
       the walk, along a stall's front they fenced its counter off) */
    for (const y of [22.2, 23.35]) Pm('string_lights', gx(16.02), gx(y), { face: 90 }); for (const y of [20.6, 21.75, 22.9]) Pm('string_lights', gx(19.98), gx(y), { face: 90 }); Pm('string_lights', gx(25.2), gx(30.9), { face: 0 });
    for (const q of [[19, 12], [16, 20], [40, 29], [14, 28], [44, 9], [36, 23], [46, 35]]) P('balloons', q[0], q[1], {});
    P('cotton_candy_cart', 16, 17, { face: 90 }); P('cotton_candy_cart', 39, 33, { face: 0 }); P('picnic_table', 37, 34, {}); P('picnic_table', 35, 34, { face: 90 }); P('patio_umbrella', 34, 33, {}); P('drinking_fountain', 20, 30, {}); P('market_stall', 43, 11, { face: 0 }); P('hand_cart', 13, 14, { face: 20 });
    P('camel', 20, 2, { face: 120 }); P('peacock', 23, 7, { face: 250 }); P('hay_rack', 15, 1, { face: 90 }); dec('hay_bale', 16, 9, { x: r2(gx(17) + 0.4) }); dec('hay_bale', 13, 9); dec('hay_bale', 19, 3); P('water_trough', 14, 2, { face: 0 }); P('water_trough', 21, 1, { face: 90 }); P('saddle', 13, 10, {}); dec('wheelbarrow', 17, 4); dec('pitchfork', 16, 10, { x: r2(gx(17) + 0.3), z: gx(10) });
    Pm('canvas_tent', gx(31.5), gx(11.3), { face: 180 }); Pm('canvas_tent', gx(24.8), gx(10.6), { face: 90 }); Pm('camper_van', gx(36.8), gx(2), { face: 90 }); P('cheval_mirror', 26, 4, { face: 90 }); dec('unicycle', 27, 7, { z: r2(gc(7) - 1.5) }); dec('juggling_pins', 29, 9); dec('wooden_barrel', 35, 10); dec('wooden_barrel', 25, 8);
    Pm('parrot', gc(29), gc(26), { y: 0.9, face: 200 }); dec('hookah', 26, 28); dec('lit_candle', 28, 29, { noLight: true }); for (const q of [[47, 8], [13, 17], [23, 25], [38, 35]]) dec('tumbleweed', q[0], q[1]);

    /* THE LIGHT (pass 4): the room has ten prop lights for all four districts, so every lamp here is `noLight` and its lit core is drawn
       (one row); the yard's fire the same. The wheel and the carousel keep their own lights (two of the ten). */
    { const a = sheet(), OX = gx(12), OZ = gx(0);
      for (const q of [[43, 18], [47, 17], [14, 30], [19, 33], [24, 33], [40, 30], [43, 33]]) { const x = gc(q[0]) - OX, z = gc(q[1]) - OZ; a.cyl(x, 2.92, z, 0.13, 0.3, null, 0xfff0c8, { seg: 6, glow: 1 }); }
      { const x = gc(31) - OX, z = gc(8) - OZ; a.cyl(x, 0.12, z, 0.34, 0.5, null, 0xff9a3a, { seg: 6, r2: 0.05, glow: 1 }); a.cyl(x, 0.1, z, 0.2, 0.75, null, 0xffd060, { seg: 5, r2: 0.02, glow: 1 }); }
      arch('lamps', OX, OZ, 0, a); }

    /* more of the company (mondo 11-16: more people, none on a path) */
    native('mime', 19, 15, 250); native('chef', 22, 16, 180); native('luchador', 37, 10, 90); native('bunny girl', 24, 19, 270); native('clown', 31, 6, 180); native('cyclops', 25, 33, 0); native('wizard', 39, 28, 180);
}

/* THE AIR (pass 4; the tool's hook, home squares): dust over the midway and the road in, sawdust in the big top's light, sparks at the yard's fire */
exports.airZones = () => [
    { sx0: 12, sy0: 12, sx1: 25, sy1: 24, kind: 'dust', color: 0xe8cc98, n: 150, speed: 0.8, wind: 1.3 },
    { sx0: 25, sy0: 29, sx1: 48, sy1: 34, kind: 'dust', color: 0xe8cc98, n: 90, speed: 0.8, wind: 1.3 },
    { sx0: 25, sy0: 13, sx1: 34, sy1: 22, kind: 'motes', color: 0xffe6a8, n: 140, speed: 0.4 },
    { sx0: 30, sy0: 7, sx1: 33, sy1: 10, kind: 'embers', color: 0xffa040, n: 26, speed: 0.7 }];

exports.buildings = ctx => { bind(ctx);
    /* THE BIG TOP: a ROUND striped tent 35 m across, all of it drawn (no hollow building under it: a hollow building's own walls and
       ceiling are two-sided and stood out of the cloth as a grey box). Sixteen gores, a two-step cone, king poles; every cloth is drawn
       twice (outside, and inside with `ri`). The walker is kept by a ring of ghost walls; the way in is the open gore on the west. */
    { const cx = gx(29.5), cz = gx(17.5), rot = 90, a = sheet(), R0 = 17.5, N = 16, hW = 6, A = 360 / N, g = 0.6, RI = 17.2, at = toRoom(cx, cz, rot);
        setRect(25, 13, 34, 22, 'B'); count.buildings = (count.buildings || 0) + 1;
        BIGTOP = { at, face: f => (f + rot) % 360, fw: 2 * R0, fd: 2 * R0, cx, cz, rot };
        /* outside */
        gores(a, 0, R0, R0, hW, N, RED, CREAM, { glow: 0.14 }, [3]); gores(a, 3.4, R0, R0, hW - 3.4, N, RED, CREAM, { glow: 0.14 }, [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
        gores(a, hW, R0 + 0.9, 6.2, 7.6, N, RED, CREAM, { roof: true, glow: 0.14 }); gores(a, 13.4, 6.6, 0.25, 4.4, N, CREAM, RED, { roof: true, glow: 0.14 });
        a.box(0, hW - 0.75, 0, 0.1, 0.1, 0.1, null, 0xffe8a8, { glow: 1, ring: { n: 80, r: R0 + 1.0 } });                                          // pass 4: bulbs round the eave and up eight seams
        for (let k = 0; k < 8; k++) { const t = (k * 45) * Math.PI / 180, n = 14, ra = R0 + 0.8, rb = 6.5; a.box(Math.cos(t) * ra, hW + 0.25, Math.sin(t) * ra, 0.1, 0.1, 0.1, null, 0xffe8a8, { glow: 1, roof: true, n, step: [r2(Math.cos(t) * (rb - ra) / n), r2(7.4 / n), r2(Math.sin(t) * (rb - ra) / n)] }); }
        a.cyl(0, hW - 0.55, 0, R0 + 0.95, 0.6, CV(), GOLD, { cap: false, seg: 48, roof: true }); a.cyl(0, 13.25, 0, 6.65, 0.4, CV(), GOLD, { cap: false, seg: 32, roof: true });
        a.cyl(0, 0, 0, 0.1, hW + 0.5, WD2, 0xd8d0c0, { seg: 6, ring: { n: N, r: R0 + 0.12, a0: 11.25 } });                                    // the side poles on the seams
        for (const s of [-1, 1]) { a.cyl(s * 6.9, 13.0, 0, 0.14, 7.8, 'aluminium', 0xd8d8d8, { roof: true, seg: 8 }); a.box(s * 6.9 + 0.85, 19.9, 0, 1.7, 0.85, 0.04, CV(), s > 0 ? GOLD : BLUE, { roof: true, glow: 0.3 }); }
        a.cyl(0, 17.6, 0, 0.12, 4.6, 'aluminium', 0xd8d8d8, { roof: true, seg: 8 }); a.box(1.1, 21.0, 0, 2.2, 1.1, 0.04, CV(), RED, { roof: true, glow: 0.3 });
        /* the way in (gore 3, 6.8 m of the west side): two striped posts, a painted front over it, a row of bulbs */
        const zF = 17.5, xP = 3.5;
        for (const s of [-1, 1]) { a.cyl(s * xP, 0, zF, 0.32, 6.4, CV(), CREAM, { seg: 10, uv: [1.75, 1.75] }); gores(a, 0, 0.33, 0.33, 6.4, 8, RED, RED, { seg: 16 }, [0, 2, 4, 6], s * xP, zF); a.cyl(s * xP, 6.4, zF, 0.52, 1.2, CV(), GOLD, { r2: 0.02, seg: 10 }); }
        a.box(0, 3.4, zF, 2 * xP, 2.5, 0.3, WD, RED, { uv: [1.75, 1.75] }); a.box(0, 5.9, zF, 2 * xP + 0.5, 0.22, 0.44, 'gold', 0xffffff, { uv: [1.75, 1.75] }); a.box(0, 3.3, zF, 2 * xP + 0.3, 0.14, 0.4, 'gold', 0xffffff, { uv: [1.75, 1.75] });
        a.sign('BIG TOP', 0, 3.9, zF + 0.17, 2 * xP - 0.8, 1.6, '#f8e6a8', '#7a1c18', 'rye', { glow: 0.55 }); a.sign('WAY OUT', 0, 4.2, zF - 0.17, 3.4, 0.9, '#f8e6a8', '#7a1c18', 'rye', { ry: 180, glow: 0.5 });
        a.box(-xP + 0.3, 3.5, zF + 0.19, 0.1, 0.1, 0.06, null, 0xfff0c0, { glow: 1, n: 21, step: [0.32, 0, 0] });
        /* inside: the cloth seen from within (wall, two cones), the ground, the ring, two banks of seats, the band's stand, the rigging */
        for (let i = 0; i < N; i++) { const dr = i === 3, T = i % 2 ? RED : CREAM, o = { arc: A, a0: (i + 0.5) * A, cap: false, seg: 32, uv: [3.5, 3.5] };
            a.cyl(0, dr ? 3.4 : 0, 0, RI + 0.04, dr ? hW - 3.4 : hW, PLAS, T, Object.assign({ ri: RI, glow: g }, o));
            a.cyl(0, hW - 0.1, 0, RI + 0.94, 7.4, PLAS, T, Object.assign({ r2: 6.24, ri: RI + 0.9, glow: 0.55, roof: true }, o));
            a.cyl(0, 13.2, 0, 6.34, 4.2, PLAS, i % 2 ? CREAM : RED, Object.assign({ r2: 0.3, ri: 6.3, glow: 0.55, roof: true }, o)); }
        a.cyl(0, hW - 0.3, 0, RI + 0.02, 0.45, PLAS, GOLD, { ri: RI - 0.03, cap: false, seg: 48, glow: 0.6 }); a.cyl(0, 13.05, 0, 6.3, 0.35, PLAS, GOLD, { ri: 6.24, cap: false, seg: 32, glow: 0.6, roof: true });
        a.cyl(0, 0, 0, RI, 0.03, 'dirt_2', 0xe8cfa0, { seg: 32, glow: 0.4, uv: [3.5, 3.5] });
        a.cyl(0, 0, 0, 5.85, 0.06, 'desert', 0xf2dc98, { seg: 32, glow: 0.4, uv: [3.5, 3.5] });                                                 // the sawdust
        a.cyl(0, 0, 0, 6.2, 0.4, PLAS, RED, { ri: 5.85, seg: 32, glow: g, tintTop: GOLD });                                                      // the ring's curb
        a.box(0, 0.4, 0, 0.1, 0.1, 0.1, null, 0xfff0c0, { glow: 1, ring: { n: 40, r: 6.03 } });
        a.box(0, 0, -14.3, 8.4, 0.5, 3.2, WD, 0xa84038, { keyTop: PLANK, tintTop: 0xdcc8a0, glow: g, uv: [1.75, 1.75] }); a.box(0, 0.5, -15.95, 8.4, 4.9, 0.06, PLAS, PURP, { glow: g });   // the band's stand and its cloth
        a.box(0, 5.4, -15.9, 8.8, 0.3, 0.12, 'gold', 0xffffff, { glow: 0.5, uv: [1.75, 1.75] }); a.box(-3.9, 5.2, -15.85, 0.1, 0.1, 0.08, null, 0xfff0c0, { glow: 1, n: 20, step: [0.41, 0, 0] });
        for (const s of [-1, 1]) { a.cyl(s * 6.9, 0, 0, 0.16, 13.1, WD2, 0xe0d8c8, { seg: 8, glow: 0.35 }); a.box(s * 6.9, 8, 0, 1.5, 0.1, 1.5, PLANK, 0xdcc8a0, { glow: g, under: true });
            a.box(s * 7.25, 0.3, 0.55, 0.42, 0.04, 0.04, WD2, 0xe8e0d0, { glow: g, n: 25, step: [0, 0.31, 0] }); for (const q of [-1, 1]) a.box(s * 7.25 + q * 0.21, 0, 0.55, 0.04, 8, 0.04, WD2, 0xe8e0d0, { glow: g });
            a.box(s * 6.9, 9.6, 0, 0.4, 0.4, 0.4, null, 0xfff0c0, { glow: 1 }); }
        a.box(0, 8.12, 0, 13.8, 0.035, 0.035, WD2, 0xf0e8d8, { glow: 0.7 });                                                                    // the high wire
        for (let k = 0; k < 8; k++) { const t = (k * 45 + 22.5) * Math.PI / 180, n = 24, x0 = Math.cos(t) * 1.4, z0 = Math.sin(t) * 1.4, x1 = Math.cos(t) * 16.6, z1b = Math.sin(t) * 16.6;
            a.box(x0, 15.6, z0, 0.1, 0.1, 0.1, null, k % 2 ? 0xfff0c0 : 0xffd890, { glow: 1, roof: true, n, step: [r2((x1 - x0) / n), r2(-9.0 / n), r2((z1b - z0) / n)] }); }
        feat({ k: 'arch', id: 'des:bigtop:look', x: r2(cx), z: r2(cz), rot, parts: lift(a).P });
        /* the ghosts: the round wall (the open gore left out), each bank's front and two ends, the stand (0.5 m: it is climbed) */
        const Wp = (r, deg) => { const t = deg * Math.PI / 180; return at(Math.cos(t) * r, Math.sin(t) * r); };
        for (let i = 0; i < N; i++) { if (i === 3) continue; const p = Wp(R0 - 0.1, (i + 0.5) * A), q = Wp(R0 - 0.1, (i + 1.5) * A); ghost(p[0], p[1], q[0], q[1], 5, 0.5); }
        for (const c of [115, 295]) { for (let k = 0; k < 4; k++) { const p = Wp(8.15, c + k * 32.5), q = Wp(8.15, c + (k + 1) * 32.5); ghost(p[0], p[1], q[0], q[1], 2.8, 0.5); const p2 = Wp(12.9, c + k * 32.5), q2 = Wp(12.9, c + (k + 1) * 32.5); ghost(p2[0], p2[1], q2[0], q2[1], 3.4, 0.4); }   // front and back (pass 5: the walk check came in from behind)
            for (const e of [c, c + 130]) { const p = Wp(8.0, e), q = Wp(12.9, e); ghost(p[0], p[1], q[0], q[1], 2.8, 0.3); } }
        { const p = at(-4.2, -14.3), q = at(4.2, -14.3); ghost(p[0], p[1], q[0], q[1], 0.5, 3.2); } }

    /* THE HALL OF MIRRORS: a walk-in funhouse now (4 x 5 squares, its front on the forecourt by the gate). The Mandela Room's door stands where
       it stood, on the hall's west wall. */
    MIRRORS = building('mirrors', [44, 25, 48, 30, 'S'], 7, { leaf: 'leaf_frame_only', leafDouble: true, keyIn: 'checkerboard', floorIn: 'checkerboard' }, (a, w, d, door) => {
        a.shell(w, 7, d, WD, 0xb89ad0, door, [3.5, 1.75]);
        a.box(0, 7, 0.0, w + 0.3, 0.3, d + 0.3, WD2, 0x4a3260, { roof: true });
        a.box(0, 7, d / 2 + 0.05, w + 0.6, 2.4, 0.3, WD, PURP, { uv: [3.5, 1.75] }); a.box(0, 9.4, d / 2 + 0.05, w + 1.0, 0.25, 0.5, WD2, GOLD);       // a false front over the roof line
        a.sign('HALL OF MIRRORS', 0, 7.5, d / 2 + 0.22, w - 0.6, 1.5, '#f6ecff', '#3a2450', 'rye', { glow: 0.55 }); a.box(-w / 2 + 0.3, 9.25, d / 2 + 0.24, 0.1, 0.1, 0.06, null, 0xffe8a8, { glow: 1, n: Math.floor((w - 0.6) / 0.4) + 1, step: [0.4, 0, 0] });
        { const X = -(w / 2 + 0.1), Z = d / 2 + 0.1; gores(a, 0, 0.95, 0.95, 9.0, 8, PURP, CREAM, { seg: 16 }, null, X, Z); a.cyl(X, 9.0, Z, 1.3, 2.6, CV(), GOLD, { r2: 0.02, seg: 12 }); flagpole(a, X, Z, 13.2, TEAL); }
        a.box(door.lx, 2.35, d / 2 + 0.12, door.cw + 1.4, 0.9, 0.2, WD, RED, { uv: [1.75, 1.75] }); a.sign('THIS WAY IN', door.lx, 2.5, d / 2 + 0.24, door.cw + 1.0, 0.6, '#f8e6a8', '#7a1c18', 'rye', { glow: 0.5 });
        a.box(door.lx - door.cw / 2 - 0.6, 3.3, d / 2 + 0.26, 0.1, 0.1, 0.06, null, 0xfff0c0, { glow: 1, n: 12, step: [0.3, 0, 0] });
        stripesZ(a, -d / 2, d / 2, 0, 7, w / 2 + 0.09, 0x8a6ab0); stripesZ(a, -d / 2, d / 2, 0, 7, -w / 2 - 0.09, 0x8a6ab0);
        /* THE HALL'S BLANK SIDES (2026-12-28, the bare edges): its back was a bare dark plank wall beside the east road, the first thing you see of the Circus. Sideshow
           paintings in gilt frames with bulbs: the mirrored moon lady on the back, the open hand on the east side, the tiger over the west (the Mandela Room's door stays clear). */
        for (const q of a.P) if (!q.glow && (q.key === WD || q.key === WD2)) { q.gain = 2.3; q.glow = 0.08; }
        a.box(-w / 2 + 0.44, 0, -d / 2 - 0.09, 0.875, 7, 0.05, WD, 0x8a6ab0, { n: Math.round(w / 1.75), step: [1.75, 0, 0], gain: 2.3, glow: 0.08 });
        banner(a, 'circus_face', 0, 0.55, -d / 2 - 0.16, 10.6, 180); banner(a, 'circus_hand', w / 2 + 0.16, 1.0, 0, 9.2, 270); banner(a, 'circus_tiger', -w / 2 - 0.16, 3.05, 0.6, 6.4, 90);
        /* ── INSIDE (pass 2): a mirror maze on the square lines, mirrors on every wall, a low lit ceiling ── */
        const iw = w / 2 - 0.36, il = d / 2 - 0.36, MT = [0xe2f0fa, 0xf6e2f0, 0xe2f8ea, 0xf8f2dc], LX = i => -w / 2 + i * 3.5, LZ = j => -d / 2 + j * 3.5, mir = (x, z, alongX, k) => {
            a.box(x, 0.12, z, alongX ? 3.0 : 0.05, 3.2, alongX ? 0.05 : 3.0, GLS, MT[k % 4], { glow: 0.7, uv: 'fit', kind: 'wall', win: 'keep' }); a.box(x, 0, z, alongX ? 3.3 : 0.03, 3.5, alongX ? 0.03 : 3.3, 'gold', 0xffffff, { glow: 0.5, uv: [1.75, 1.75] }); };
        a.box(0, 0, 0, 2 * iw, 0.05, 2 * il, 'checkerboard', 0xffffff, { sides: false, glow: 0.5, uv: [3.5, 3.5] });
        for (let i = 0; i < 4; i++) { mir(LX(i) + 1.75, -il, true, i); if (i !== 1) mir(LX(i) + 1.75, il, true, i + 1); }
        for (let j = 0; j < 5; j++) for (const sd of [-1, 1]) mir(sd * iw, LZ(j) + 1.75, false, j + (sd > 0 ? 2 : 0));
        mazeWalls(w, d).forEach((q, k) => { const ax = q[1] === q[3], x = (q[0] + q[2]) / 2, z = (q[1] + q[3]) / 2;
            a.box(x, 0, z, ax ? 3.5 : 0.16, 3.5, ax ? 0.16 : 3.5, 'gold', 0xffffff, { glow: 0.5, uv: [1.75, 1.75] }); for (const sd of [-1, 1]) a.box(x + (ax ? 0 : sd * 0.09), 0.14, z + (ax ? sd * 0.09 : 0), ax ? 3.1 : 0.02, 3.2, ax ? 0.02 : 3.1, GLS, MT[(k + (sd > 0 ? 1 : 0)) % 4], { glow: 0.7, uv: 'fit', kind: 'wall', win: 'keep' }); });
        a.box(0, 3.9, 0, 2 * iw, 0.02, 2 * il, 'diamond', 0x9a78c8, { sides: false, top: false, under: true, glow: 0.5, uv: [3.5, 3.5] });
        for (let j = 0; j < 5; j++) a.box(LX(0) + 1.75, 3.78, LZ(j) + 1.75, 0.1, 0.1, 0.1, null, 0xfff0c0, { glow: 1, n: 4, step: [3.5, 0, 0] });
        for (const sd of [-1, 1]) a.box(sd * iw, 3.5, 0, 0.04, 0.4, 2 * il, PLAS, PURP, { glow: 0.5 }); for (const sd of [-1, 1]) a.box(0, 3.5, sd * il, 2 * iw, 0.4, 0.04, PLAS, PURP, { glow: 0.5 });
        lift(a); });

    /* THE PENNY ARCADE (the Midway) and THE SIDESHOW (by the Lady Who Knows): two cloth halls you walk in */
    ARCADE = building('arcade', [20, 12, 24, 16, 'W'], 3.6, { leaf: 'leaf_frame_only', leafDouble: true, keyIn: PLAS, floorIn: PLANK }, (a, w, d, door) => { marquee(a, w, d, door, { name: 'PENNY ARCADE', tint: BLUE, h: 3.6, ink: '#fff2b0', board: '#16305a' });
        const I = tentInside(a, 'arcade', w, d, 3.6, door, BLUE);
        I.solid(I.X(0), I.Z(3), 2.7, 0.8, 1.02, WD, 0xb08a60, { keyTop: WD2, tintTop: 0xe8d0a0 }); a.box(I.X(0), 0.02, I.Z(3) - 0.42, 2.7, 0.98, 0.03, PLAS, BLUE, { glow: I.g });    // the change counter (square 0, 3)
        a.sign('PRIZES', -I.iw + 0.06, 3.0, I.Z(3), 2.2, 0.3, '#fff2b0', '#16305a', 'rye', { ry: 90 });
        lift(a); });
    SIDESHOW = building('sideshow', [26, 33, 31, 36, 'N'], 3.6, { leaf: 'leaf_frame_only', leafDouble: true, keyIn: PLAS, floorIn: PLANK }, (a, w, d, door) => { marquee(a, w, d, door, { name: 'SIDESHOW', tint: PURP, h: 3.6, ink: '#fff2b0', board: '#3a2450', signW: 6 });
        const I = tentInside(a, 'sideshow', w, d, 3.6, door, PURP);
        for (let i = 0; i < 5; i++) { a.box(I.X(i), 0, I.Z(0) - 0.3, 2.7, 0.3, 2.2, WD, 0xa84038, { glow: I.g, keyTop: PLANK, tintTop: 0xdcc8a0, uv: [1.75, 1.75] }); a.box(I.X(i), 0.3, I.Z(0) + 0.78, 2.7, 0.04, 0.05, WD2, GOLD, { glow: 0.6 });
            a.box(I.X(i), 0.34, -I.il + 0.06, 2.5, 2.7, 0.03, 'damask', [0x8a4a6a, 0x5a4a8a, 0x8a3a3a, 0x4a6a8a, 0x6a5a3a][i], { glow: I.g, uv: [1.75, 1.75] }); }
        a.sign('ODDITIES', 0, 3.02, -I.il + 0.1, 5.2, 0.28, '#fff2b0', '#3a2450', 'rye');
        lift(a); });
};

exports.furnish = ctx => { bind(ctx);
    /* a prop inside wears `floor: true` (without it a prop by a wall or a ghost block stands on top of it); `y` under 1 m lifts */
    const inn = (B, key, lx, lz, o) => put(B, key, lx, lz, Object.assign({ floor: true }, o || {}));
    const sqx = (B, i) => -B.fw / 2 + (i + 0.5) * 3.5, sqz = (B, j) => -B.fd / 2 + (j + 0.5) * 3.5, at = (B, key, i, j, o) => inn(B, key, sqx(B, i), sqz(B, j), o);
    fitGhosts(ARCADE, 'arcade'); fitGhosts(SIDESHOW, 'sideshow');
    mazeWalls(MIRRORS.fw, MIRRORS.fd).forEach(q => { const p = MIRRORS.at(q[0], q[1]), e = MIRRORS.at(q[2], q[3]); ghost(p[0], p[1], e[0], e[1], 3.5, 0.2); });

    /* THE BIG TOP: the ring's tubs and ball, the cannon, the band on its stand, two follow spots by the way in, ropes at the door */
    inn(BIGTOP, 'rug_round', 0, 0, { y: 0.08 }); put(BIGTOP, 'mirror_ball', 0, 0, { y: 11.5 });
    inn(BIGTOP, 'decor_armour_plinth', 2.6, 1.6, {}); inn(BIGTOP, 'decor_armour_plinth', -2.6, 1.6, {}); inn(BIGTOP, 'decor_armour_plinth', 0, -3.1, {}); inn(BIGTOP, 'beach_ball', 2.6, 1.6, { y: 0.68 });
    /* (THE PLACEMENT PASS 12-25: the cannon, its barrel, the ball cart, the ladder and the straw stood inside the bleachers; they are in the open aisles) */
    inn(BIGTOP, 'ship_cannon', -1.3, -8.6, { face: 165 }); inn(BIGTOP, 'psx_metal_barrel_mp_1', -1.7, -11.3, {}); inn(BIGTOP, 'hw_straw', 1.9, -10.2, { face: 30 }); inn(BIGTOP, 'hw_straw_2', 2.3, -11.5, { face: 100 });
    inn(BIGTOP, 'drum_kit', 0.2, -14.5, { y: 0.5, face: 180 }); inn(BIGTOP, 'instrument_drum', 2.6, -13.6, { y: 0.5, face: 200 }); inn(BIGTOP, 'decor_piano', -2.6, -14.8, { y: 0.5, face: 180 });
    inn(BIGTOP, 'music_stand', 1.6, -13.4, { y: 0.5, face: 180 }); inn(BIGTOP, 'meshy_trumpet', 3.2, -14.9, { y: 0.55 }); inn(BIGTOP, 'pa_speaker', -4.9, -12.9, { face: 180, noLight: true }); inn(BIGTOP, 'pa_speaker', 4.9, -12.9, { face: 180, noLight: true });
    inn(BIGTOP, 'followspot', 4.6, 14.6, { face: 20, noLight: true }); inn(BIGTOP, 'followspot', -4.6, 14.6, { face: 340, noLight: true });
    for (const z of [14.0, 11.5, 9.0]) for (const x of [-2.6, 2.6]) inn(BIGTOP, 'rope_stanchion', x, z, {});
    inn(BIGTOP, 'library_ladder', 8.6, -13.4, { face: 90 }); inn(BIGTOP, 'ball_cart', 3.0, -6.4, {});
    /* THE MODEL PASS: eight bleacher stands in two banks (in place of the drawn banks), the trapeze rig over the ring, the acts' things */
    for (const c of [180, 0]) for (const da of [-48.75, -16.25, 16.25, 48.75]) { const t = (c + da) * Math.PI / 180, f = Math.round(Math.atan2(-Math.cos(t), Math.sin(t)) * 180 / Math.PI + 360) % 360; inn(BIGTOP, 'bleacher_stand', Math.cos(t) * 10.5, Math.sin(t) * 10.5, { face: f }); }
    inn(BIGTOP, 'trapeze_rig', 0, 0, {}); inn(BIGTOP, 'ring_of_fire', 3.1, -2.2, { face: 200, noLight: true }); inn(BIGTOP, 'unicycle', -3.2, -2.0, { face: 140 }); inn(BIGTOP, 'juggling_pins', -1.3, 3.2, {}); inn(BIGTOP, 'top_hat', 0, -3.1, { y: 0.68 });
    inn(BIGTOP, 'gong', 3.4, -14.9, { y: 0.5, face: 180 }); inn(BIGTOP, 'balloons', 5.6, 15.2, {}); inn(BIGTOP, 'wooden_ladder', -13.6, -9.0, { face: 90 }); inn(BIGTOP, 'hay_bale', 13.4, -8.2, {}); inn(BIGTOP, 'hay_bale', 14.0, -7.0, { face: 60 }); inn(BIGTOP, 'wooden_barrel', -14.2, 6.0, {});

    /* THE PENNY ARCADE (4 x 4): a machine on the middle of each wall square; the door square (1, 3), the middle and the aisle stay clear */
    at(ARCADE, 'arcade_cabinet', 0, 0, { face: 180, noLight: true }); at(ARCADE, 'pinball_machine', 1, 0, { face: 180, noLight: true }); at(ARCADE, 'arcade_cabinet', 2, 0, { face: 180, noLight: true }); at(ARCADE, 'claw_machine', 3, 0, { face: 180, noLight: true });
    at(ARCADE, 'pinball_machine', 0, 1, { face: 90, noLight: true }); at(ARCADE, 'jukebox', 0, 2, { face: 90, noLight: true }); at(ARCADE, 'slot_machine', 3, 1, { face: 270, noLight: true }); at(ARCADE, 'money_wheel', 3, 2, { face: 270, noLight: true });
    at(ARCADE, 'air_hockey_table', 2, 1, {}); at(ARCADE, 'claw_machine', 3, 3, { face: 270, noLight: true });
    inn(ARCADE, 'plush_prizes', -ARCADE.fw / 2 + 0.7, sqz(ARCADE, 3) - 0.2, { face: 90 }); inn(ARCADE, 'dartboard', 0, -ARCADE.fd / 2 + 0.5, { y: 1.5, face: 180 }); inn(ARCADE, 'balloons', sqx(ARCADE, 2) + 1.2, sqz(ARCADE, 3) + 1.0, {});
    inn(ARCADE, 'cash_register', sqx(ARCADE, 0) + 0.5, sqz(ARCADE, 3), { y: 1.03, face: 0 }); inn(ARCADE, 'bar_stool', sqx(ARCADE, 0) - 0.3, sqz(ARCADE, 3) + 0.9, {}); inn(ARCADE, 'trash_bin', sqx(ARCADE, 2) - 1.2, sqz(ARCADE, 3) + 1.1, {});

    /* THE SIDESHOW (5 x 3): five things on a red step along the back row, one to a square; two more on the end squares; ropes before them */
    at(SIDESHOW, 'specimen_shelf', 0, 0, { y: 0.3, face: 180 }); at(SIDESHOW, 'anatomy_skeleton', 1, 0, { y: 0.3, face: 180 }); at(SIDESHOW, 'trap_iron_maiden', 2, 0, { y: 0.3, face: 180 }); at(SIDESHOW, 'dream_eye', 3, 0, { y: 0.3, face: 180, noLight: true }); at(SIDESHOW, 'museum_vitrine', 4, 0, { y: 0.3, face: 180 });
    inn(SIDESHOW, 'skull', sqx(SIDESHOW, 4), sqz(SIDESHOW, 0), { y: 1.3 }); at(SIDESHOW, 'meshy_tesla_coil', 0, 1, { noLight: true }); at(SIDESHOW, 'giant_hourglass', 4, 1, {}); at(SIDESHOW, 'bird_cage', 4, 2, {}); inn(SIDESHOW, 'crow', sqx(SIDESHOW, 4), sqz(SIDESHOW, 2), { y: 0.9 });
    for (let i = 0; i < 5; i++) inn(SIDESHOW, 'rope_stanchion', sqx(SIDESHOW, i) - 1.3, sqz(SIDESHOW, 0) + 1.55, {}); inn(SIDESHOW, 'rope_stanchion', sqx(SIDESHOW, 4) + 1.3, sqz(SIDESHOW, 0) + 1.55, {});
    inn(SIDESHOW, 'mugshot_wall', sqx(SIDESHOW, 0) - 1.3, sqz(SIDESHOW, 2) + 0.4, { face: 90 }); inn(SIDESHOW, 'candelabra', sqx(SIDESHOW, 1) - 1.2, sqz(SIDESHOW, 2) + 1.1, { noLight: true });

    /* THE MODEL PASS: a funhouse mirror against a shut side of every square of the maze (not the door's square), two by the way in outside */
    { const open = new Set(); MAZE_OPEN.forEach(e => { const q = e.split('-'); open.add(q[0] + '>' + q[1]); open.add(q[1] + '>' + q[0]); });
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { if (i === 1 && j === 4) continue; const D = [[-1, 0, 90], [1, 0, 270], [0, -1, 180], [0, 1, 0]].filter(v => !open.has(i + ',' + j + '>' + (i + v[0]) + ',' + (j + v[1])));
        const v = D[(i * 3 + j) % D.length]; if (v) inn(MIRRORS, 'funhouse_mirror', sqx(MIRRORS, i) + v[0] * 1.2, sqz(MIRRORS, j) + v[1] * 1.2, { face: v[2] }); }
      put(MIRRORS, 'funhouse_mirror', -4.6, MIRRORS.fd / 2 + 0.6, { face: 180 }); put(MIRRORS, 'funhouse_mirror', 2.9, MIRRORS.fd / 2 + 0.6, { face: 180 }); inn(MIRRORS, 'cheval_mirror', sqx(MIRRORS, 3) + 1.1, sqz(MIRRORS, 0) - 1.1, { face: 225 }); }
    /* THE HALL OF MIRRORS: the last square of the maze */
    at(MIRRORS, 'dream_eye', 3, 0, { noLight: true }); put(MIRRORS, 'mirror_ball', sqx(MIRRORS, 3), sqz(MIRRORS, 0), { y: 3.1 }); inn(MIRRORS, 'lava_lamp_floor', sqx(MIRRORS, 2) + 1.1, sqz(MIRRORS, 2) - 1.1, { noLight: true });
};

exports.ground = ctx => { bind(ctx);
    /* ── THE CIRCUS (the old carnival, HQ Room 1893, moved out here: its pieces, its people and their own lines) ── */
    /* THE GROUND: the midway is a four-square dirt street, the stalls and the rides stand on planks */
    for (let y = 12; y < 24; y++) { setPaint(16, y, 'dirt_2'); setPaint(19, y, 'dirt_2'); }
    for (let x = 19; x < 25; x++) for (const y of [16, 19]) setPaint(x, y, 'dirt_2');
    for (let x = 43; x < 48; x++) for (let y = 30; y < 31; y++) setPaint(x, y, 'dirt_2');
    for (let x = 39; x < 46; x++) for (let y = 0; y < 4; y++) setPaint(x, y, PLANK);
    for (let x = 43; x < 48; x++) for (let y = 13; y < 17; y++) setPaint(x, y, PLANK);

    /* THE WHEEL (it faces the grounds now) and THE HORSES */
    Pm('ferris_wheel_big', gx(42), gx(2.1), { face: 0 }); setRect(39, 0, 45, 4, 'B');   // the model pass: the 18 m wheel (the 6.5 m code wheel is gone)
    stall('wheel', 38, 4, 1, 'S', 'WHEEL', TEAL, { plush: false });
    Pm('carousel', gx(45.5), gx(15), {}); setRect(43, 13, 48, 17, 'B');
    stall('horses', 44, 18, 1, 'W', 'RIDE', TEAL, { plush: false });

    /* THE ANIMALS: the horse ring, the big animals' yard, the lion's cage wagon */
    pen(13, 0, 16, 3); pen(19, 0, 22, 3); P('horse', 14, 1, { face: 150 }); P('horse_black', 15, 2, { face: 250 }); P('elephant', 20, 1, { face: 200 }); P('giraffe', 21, 2, { face: 160 });
    Pm('cage_wagon', gx(14), gc(8), { face: 0 }); pen(15, 7, 16, 10); Pm('lion', gx(16), gx(9), { face: 200 }); board('lion', gx(14), gc(8) + 2.2, 0, 'THE LION', 2.8, RED, 0.5);   // the model pass: the cage wagon model (the drawn cage is gone)
    dec('psx_wooden_crate_2', 17, 2); dec('meshy_burlap_sack', 18, 3);

    /* THE WAGONS */
    Pm('carnival_tent', gx(26), gx(2), { face: 180 }); Pm('carnival_tent', gx(34), gx(2), { face: 180 }); Pm('trailer_home_6', gx(30), gx(4) - 0.5, { face: 0 }); dec('psx_wooden_crate_3', 29, 7); dec('instrument_tambourine', 30, 9);

    /* THE MIDWAY: stalls both sides of the dirt street, the food carts by the big top's way in */
    const S_RING = stall('ringtoss', 15, 12, 2, 'E', 'RING TOSS', RED), S_BOT = stall('bottles', 15, 14, 2, 'E', 'BOTTLE TOSS', BLUE), S_CANDY = stall('candy', 15, 19, 2, 'E', 'CANDY', PURP, { plush: false });
    const S_CANS = stall('cans', 20, 19, 2, 'N', 'CAN TOSS', TEAL), S_LUCK = stall('wheel2', 22, 19, 2, 'N', 'LUCKY WHEEL', RED), S_LEMON = stall('lemonade', 37, 29, 2, 'S', 'LEMONADE', GOLD, { board: 0x6a4a10, plush: false }), S_BOX = stall('boxing', 37, 7, 1, 'E', 'BOXING', RED, { plush: false });
    dress({ S_RING, S_BOT, S_CANDY, S_CANS, S_LUCK, S_LEMON });
    P('popcorn_cart', 15, 17, { face: 90, noLight: true }); P('hot_dog_stand', 21, 16, { face: 180 });
    Pm('carnival_tent', gx(14), gx(23), { face: 90 }); P('high_striker', 19, 22, { h: 6.5, face: 270 });
    P('park_bench', 16, 16, { face: 90 }); P('park_bench', 23, 16, { face: 180 }); dec('trash_bin', 16, 18); dec('beach_ball', 19, 20);

    /* THE TICKET BOOTH and THE LADY WHO KNOWS */
    Pm('ticket_booth', gc(15), gc(29), { h: 3.0, face: 180 });
    Pm('fortune_tent', gc(27), gc(27), { h: 5.2, face: 180 }); feat({ k: 'pool', x: gx(33), z: gx(28), r: 3.4, rz: 3.4, y: -0.2, depth: 1.4, key: 'water', bank: 0.8 }); pen(31, 26, 34, 29);
    P('park_bench', 36, 28, { face: 270 }); dec('trash_bin', 38, 25); Pm('paper_lantern', gc(27) + 1.5, gx(30) + 0.3, { y: 1.72, floor: true });   /* (12-25: it hung on nothing over the open ground; under the lady's board now) */

    /* THE GATE (12-25, mondo's yes: it stood on the forecourt, where no road goes through): over the east road in from Giza, at the front corner of the
       Hall of Mirrors; each tower fills its own square beside the road's two */
    { const a = sheet(), X = 5.25;
      for (const s of [-1, 1]) { gores(a, 0, 1.4, 1.4, 7, 8, RED, CREAM, { seg: 16 }, null, s * X, 0);
        a.cyl(s * X, 7, 0, 1.9, 2.8, CV(), GOLD, { r2: 0.02, seg: 12 }); a.cyl(s * X, 6.7, 0, 1.6, 0.3, WD2, GOLD, { seg: 12 }); flagpole(a, s * X, 0, 12.4, s > 0 ? RED : BLUE);
        a.box(s * X, 1.2, 1.42, 1.0, 1.1, 0.06, GLS, 0x20262c, { uv: 'fit' }); a.sign('TICKETS', s * X, 2.4, 1.44, 1.9, 0.5, '#fbeeb8', '#4a1614', 'rye'); }
      a.box(0, 5.0, 0, 2 * X - 2.6, 1.9, 0.36, WD, RED, { uv: [1.75, 1.75] }); a.box(0, 6.9, 0, 2 * X - 2.2, 0.2, 0.5, WD2, GOLD); a.box(0, 4.8, 0, 2 * X - 2.2, 0.2, 0.5, WD2, GOLD);
      a.sign('CIRCUS', 0, 5.15, 0.2, 2 * X - 3.4, 1.6, '#f8e6a8', '#7a1c18', 'rye', { glow: 0.55 }); a.sign('CIRCUS', 0, 5.15, -0.2, 2 * X - 3.4, 1.6, '#f8e6a8', '#7a1c18', 'rye', { ry: 180, glow: 0.55 });
      for (const z of [0.2, -0.2]) a.box(-X + 1.6, 7.1, z, 0.1, 0.1, 0.08, null, 0xfff0c0, { glow: 1, n: 23, step: [0.33, 0, 0] });
      arch('gate', gc(43), gx(24), 270, a);
      for (const sy of [22, 25]) ghost(gc(43), gc(sy) - 1.4, gc(43), gc(sy) + 1.4, 7, 2.8); }

    /* THE FENCE round the grounds (a ranch rail on the block's edge; the gate east, the back gate west) and its flag poles */
    { const e = 0.35, x0 = gx(12) + e, x1 = gx(48) - e, z0 = gx(0) + e, z1 = gx(36) - e, rail = (xa, za, xb, zb) => feat({ k: 'rail', x0: r2(xa), z0: r2(za), x1: r2(xb), z1: r2(zb), model: 'ranch' });
      rail(x0, z0, x1, z0); rail(x1, z0, x1, gx(25)); rail(x1, gx(30), x1, z1);
      rail(x1, z1, gx(31), z1); rail(gx(26), z1, x0, z1); rail(x0, z1, x0, gx(33)); rail(x0, gx(31), x0, z0);
      const a = sheet(), OX = gx(12), OZ = gx(0), T = [RED, GOLD, BLUE, TEAL];
      let k = 0; for (let x = 12; x <= 48; x += 6) { flagpole(a, gx(x === 24 ? 22.4 : x) - OX + (x === 12 ? e : x === 48 ? -e : 0), e, 7.5, T[k++ % 4]);   /* (2026-11-22, THE ROAD FROM THE GATE: the north fence's third pole stood in the middle of the Badlands Highway's gate road; it stands beside it) */ flagpole(a, gx(x) - OX + (x === 12 ? e : x === 48 ? -e : 0), gx(36) - OZ - e, 7.5, T[k++ % 4]); }
      for (let y = 6; y <= 24; y += 6) { flagpole(a, e, gx(y) - OZ, 7.5, T[k++ % 4]); flagpole(a, gx(48) - OX - e, gx(y === 24 ? 23 : y) - OZ, 7.5, T[k++ % 4]); }   // (the east fence's fourth pole likewise: beside the east gate's road, not on its yellow line)
      arch('flags', OX, OZ, 0, a); }

    /* THE BUNTING over the midway and the road in (cords of pennants on poles) */
    { const a = sheet(), OX = gx(12), OZ = gx(0), X = v => gx(v) - OX, Z = v => gx(v) - OZ, pole = (x, z) => a.cyl(x, 0, z, 0.08, 5.4, WD2, 0xd8d0c0, { seg: 6 });
      const YS = [12, 14.4, 16.85, 19.15, 21.6, 24];
      YS.forEach((y, i) => { pole(X(16.15), Z(y)); pole(X(19.85), Z(y)); bunting(a, X(16.15), Z(y), X(19.85), Z(y), 4.9);
        if (i) { bunting(a, X(16.15), Z(YS[i - 1]), X(16.15), Z(y), 4.9, [GOLD, TEAL, RED]); bunting(a, X(19.85), Z(YS[i - 1]), X(19.85), Z(y), 4.9, [BLUE, RED, GOLD]); } });
      for (let x = 34; x <= 46; x += 4) { pole(X(x), Z(30.85)); pole(X(x), Z(33.15)); bunting(a, X(x), Z(30.85), X(x), Z(33.15), 4.9); if (x < 46) { bunting(a, X(x), Z(30.85), X(x + 4), Z(30.85), 4.9, [GOLD, TEAL, RED]); bunting(a, X(x), Z(33.15), X(x + 4), Z(33.15), 4.9, [BLUE, RED, GOLD]); } }
      arch('bunting', OX, OZ, 0, a); }

    /* THE SLEEPING CLOWN (2026-12-28, the bare edges): the empty sand north of the east road, the first thing past the arch. An old plaster carnival head, tipped over and asleep, with
       carousel horses sunk in the sand round it, the midway's rubbish drifted against it and a string of lights somebody still keeps lit. */
    { const X = gx(41), Z = gx(20); Pm('edge_clown', X, Z, { face: 125, y: -0.22, floor: true });
        Pm('decor_carousel_horse', X + 6.1, Z - 3.4, { face: 60, y: -0.55, floor: true, h: 1.9 }); Pm('decor_carousel_horse', X - 5.6, Z + 1.9, { face: 205, y: -0.7, floor: true, h: 1.9 }); Pm('decor_carousel_horse', X - 4.2, Z - 4.6, { face: 320, y: -0.4, floor: true, h: 1.9 });
        Pm('beach_ball', X + 3.9, Z + 2.9, { h: 0.7 }); Pm('juggling_pins', X + 2.4, Z + 3.7, { face: 40 }); Pm('top_hat', X - 3.1, Z + 3.9, { face: 20 }); Pm('unicycle', X - 4.6, Z - 1.2, { face: 100 }); Pm('balloons', X - 4.0, Z + 3.4, {}); Pm('balloons', X + 4.6, Z - 1.6, {});
        Pm('lamp_light', X + 2.6, Z + 3.0, { y: 2.6, light: { color: 0xff8ab0, intensity: 1, dist: 12, y: 0 } });
        const a = sheet(); for (const q of [[-5.2, 4.6], [5.6, 4.6], [6.8, -5.6]]) a.cyl(q[0], 0, q[1], 0.07, 4.4, WD2, 0xe0d8c8, { seg: 6 });
        bunting(a, -5.2, 4.6, 5.6, 4.6, 3.9, [TEAL, GOLD, PURP]); bunting(a, 5.6, 4.6, 6.8, -5.6, 3.9, [RED, GOLD, TEAL]); a.box(-4.9, 3.8, 4.6, 0.09, 0.09, 0.09, null, 0xffc8e0, { glow: 1, n: 24, step: [0.44, 0, 0] });
        arch('clown', X, Z, 0, a); }
    flushYard();
    native('ringmaster', 23, 17, 270, sayOf(O_CARN, 'ringmaster')); native('clown', 22, 30, 200); native('giant', 19, 21, 270, sayOf(O_CARN, 'giant')); native('fortune teller', 27, 29, 180, sayOf(O_CARN, 'fortune teller'));
    native('mermaid', 35, 27, 270, sayOf(O_CARN, 'mermaid')); native('gnome', 40, 5, 180, sayOf(O_CARN, 'gnome')); native('catgirl', 16, 22, 90, sayOf(O_CARN, 'catgirl'));
};

exports.doors = ctx => { bind(ctx);
    doors.push({ id: 'tunnel', wall: 'free', x: gc(13), z: gc(29), face: 180, leaf: 'leaf_barn', label: 'THE TUNNEL', sub: 'ROOM 1893 · BACK TO THE PLATFORM', action: { room: 'tunnel', at: 'carnival' },
        desc: 'A barn door standing by the ticket booth with nothing behind it but sand. Back to the platform. The train will still be there.' });
    doors.push({ id: 'mirrors', wall: 'free', x: r2(gx(44) - 0.45), z: gx(28), face: 270, leaf: 'leaf_frame_only', label: 'THE MANDELA ROOM', sub: 'ROOM * · IT IS DIFFERENT IN THERE', action: { room: 'mandela', at: 'mirrors' },
        desc: 'The hall of mirrors. It is not a hall and there are no mirrors; it is a room, and it is never the room it was.' });
};
