/* CAMELOT KINGDOM · THE VILLAGE (district T, 28 plots) — everything inside the town wall that is not the castle.
   Repo tooling only: bake-camelot.js calls `build(ctx)` after the shared pieces stand (the hill, the moat, the town wall, the open ground).
   TWO FILES: this one (the three buildings walked into, their insides, the village's ground) and T-houses.js (the 43 houses, five kinds).
   The houses are most of the village's code and a job of their own (looks, later insides), so a second thread can hold T-houses.js while
   this file's holder dresses the streets; the tool loads only T.js, which calls T-houses.js at the one place the houses are written.

   THE PLOTS: P01-01 The North-West Tower · P02-01 North Row, west · P03-01 The North Gate · P04-01 North Row · P05-01 North Row, east ·
   P06-01 The North-East Tower · P01-02 West Row, north · P02-02 North Street, west · P03-02 North Street · P04-02 North Street, east ·
   P05-02 The Postern Lane · P06-02 East Row, north · P01-03 The West Gate · P06-03 The East Gate · P01-04 West Row · P06-04 East Row ·
   P01-05 West Row, south · P02-05 The Chapel · P03-05 The Market · P04-05 The Inn · P05-05 The Smithy · P06-05 East Row, south ·
   P01-06 The South-West Tower · P02-06 South Row, west · P03-06 The Drawbridge · P04-06 South Row · P05-06 South Row, east ·
   P06-06 The South-East Tower (the ring x 12..84, y 12..84 round the castle's eight plots). The village's own ground is INSIDE the town
   wall (squares x 18.5..77.5, y 21.5..73.5); the wall, its towers and gates, the moat and the four bridges stand on these plots but are
   the tool's. Outside the moat the same plots are woods: north of it The Snowy Pines' (N.js), south The Forest's (W.js).

   WHAT STANDS HERE TODAY (the list below is the first build's; the passes' notes have today's): the Chapel, the Smithy and the Inn
   (walked into, furnished: layout.json `walkins`); 43 houses (T-houses.js; walked into since pass 2b); the Market either side of the Grand Stair (eight tents, the well, the stocks, bread racks, crates, a signpost); the
   graveyard by the Chapel (seven crosses); the green behind the castle hill (a cow, chickens, sheep); a horse and sacks by the Inn; the
   gate braziers and two knights at the Drawbridge gate; signposts at the gates; ten street trees; a bench and a planter on North Street.

   MISSING / WAITING (the first build's list; all but the people is done since): no house walked into, no anvil, market stall or lamp post
   model, no street lamps, no people but the two gate knights.
   The Village pilot thread (2026-11-16) ran five passes on both files and freed the row; where it stands and what is open:
   docs/notes/areas-complexes.md "CAMELOT, THE VILLAGE" (the kit for the other districts: "CAMELOT, THE ZONE KIT"). Passes: 1 exteriors (in), 2 interiors (in: THE INSIDES below + T-houses.js), 3 dressing (in: THE VILLAGE'S GROUND), 4 atmosphere (in: chimney smoke, the night look), 5 polish.
   PEOPLE WAIT MONDO: only the two gate knights stand here; who lives in the village is his call (docs/notes/npc-system.md).
   THE MODEL PASS (2026-11-16, mondo: "these are models that were added ... use these ones"; docs/plans/WISHLIST_MODELS_ADDED.md): every item of the
   needs-a-model list is IN, and what stood in for it is out: `anvil` (the Smithy's drawn block), `forge` + `bellows` + `grindstone` + `ore_heap`
   (the drawn brick hearth, hood and coal bin), `water_trough` (two drawn troughs), `wooden_barrel` (every drawn barrel: halls, houses in and out),
   `trestle_table` (the Inn's drawn tables; `span` 2.45, the model is giant as made), `floor_runner` (the Chapel's drawn runner; `span` 4.1, four
   lengths), `market_stall` (four of the eight stalls; the other four stay drawn for their goods), `lantern_post` (the drawn post and arm with the
   hanging lantern), `fence_with_gate` (the green is a pen), `hand_cart`, `hay_cart`, `hay_rack`, `hay_bale`, `hitching_rail` (the old key), `kennel`,
   `firewood_stack`, `axe_chopping_block`, `outhouse`, `plough`, `milestone`, `beehive`, `wheelbarrow`, `sunflowers`, `pitchfork`, `woven_baskets`,
   `weeping_angel`, `raven_perch`, `antler_trophy`, `fur_rug`, `pig`, `goat`, `rooster`. Tried and left out: `beer_taps` (chrome taps and pint
   glasses: modern), `wild_flowers` (a dark clump under this light), `dartboard` (did not show on the wall). NEEDS A MODEL now: nothing.
   Still drawn (no model in the list): the plank benches on North Street, the houses' beds, tables and stools, the garden beds' cabbages, the Inn's bar.

   THE HOOKS (bake-camelot.js "THE DISTRICT FILES" lists the whole ctx): squares are the kingdom's (kx, ky), 0..96, a plot = 12 x 12 of them,
   plot Pxx-yy = squares xx*12.. , yy*12.. . gx(k) = a square's west / north edge in metres, gc(k) = its middle. feat(row) writes a terrain row,
   note(text) a heading. put(key, x, y, o, on) stands a catalogue prop on a square's middle; dec(...) the same, scattered and turned by the
   dice; tree(kind, h, x, y, r); native(race, x, y, face, say). They take FREE ground only (grass, snow, marble; `on` names another plan
   letter) and never one square twice: the tool stops and names the square. sheet() = a parts list (box, cyl, roof, shell, crown, tower, banner);
   building(id, [x0, y0, x1, y1], side, h, o, parts) = a texbuilding + its drawn look, returns its frame; inside(B, key, lx, lz, o) = furniture
   in that frame; flushArch() writes the looks made so far.
   ctx.WALKIN = { chapel, smithy, inn } as [x0, y0, x1, y1, front]; ctx.HOUSES = every other run of the plan's `B` as { x0, y0, x1, y1 }.
   A building's squares come from the plan (layout.json `cells` / `walkins`), which is the tool's: ask on the board to move one.
   RULES (docs/notes/areas-complexes.md "CAMELOT, THE DISTRICT FILES"): one thread = this one file. Not yours: bake-camelot.js, layout.json,
   the other district files, the hill, the town wall, the moat, the roads, the doors out of the zone, the room's sky and shell (a note on
   the board first: docs/notes/claims.md). After any edit: `node bake-camelot.js`, `node --check data.js`, commit the file AND data.js.
   The same rules hold for T-houses.js. */
'use strict';
const HOUSES_FILE = require('./T-houses.js');
const U = n => 'urban:' + n, STUCCO = U('PlasterWallStucco2a'), G_TALL = U('GlassWindowTall1a'), SLATE = U('MetalRoofTiles1a'), WOODK = 'wood_planks', WOODD = 'wood';
const STONE = 0xc4c0b8, STONE2 = 0xaeaaa6, STONE3 = 0xd2ccc0, GLASS = 0xa8c4ec, TIMBER = 0x4a3626;
/* a walked-into building's stone foot: four strips round the walls, the front one broken at the doorway. (The first build drew the foot as ONE
   box with a top over the whole plan: a stone lid 1 m above the Chapel's and the Smithy's floors, across their doorways too. Seen in the
   probe as a floor at waist height that buried the furniture.) */
const foot = (a, w, d, door, h, out, key, tint) => { const t = out + 0.05;
    a.box(0, 0, -(d / 2 + t / 2), w + 2 * t, h, t, key, tint); for (const s of [-1, 1]) a.box(s * (w / 2 + t / 2), 0, 0, t, h, d, key, tint);
    const x0 = -(w / 2 + t), x1 = w / 2 + t, a0 = door.lx - door.cw / 2 - 0.12, a1 = door.lx + door.cw / 2 + 0.12;
    a.box((x0 + a0) / 2, 0, d / 2 + t / 2, a0 - x0, h, t, key, tint); a.box((a1 + x1) / 2, 0, d / 2 + t / 2, x1 - a1, h, t, key, tint); };
/* a hanging sign: an iron bracket out of the front wall at x, a board across the street's length, its word on both faces (a drawn `txt:` sheet:
   plain trade words only, never a made-up name) */
const sign = (a, x, zf, word) => { const wd = Math.max(1.3, word.length * 0.3), key = 'txt:' + word + '|#f0d890||' + (Math.round(wd * 0.82 / 0.42 * 100) / 100);
    a.box(x, 3.05, zf + 0.9, 0.1, 0.1, 1.8, null, 0x2a2c30); a.box(x, 2.25, zf + 1.1, 0.08, 0.7, wd, WOODK, 0x6a4628, { gain: 1.4 }); for (const s of [-1, 1]) a.box(x, 2.95, zf + 1.1 + s * (wd / 2 - 0.15), 0.04, 0.12, 0.04, null, 0x2a2c30);
    a.P.push({ s: 'quad', p: [x + 0.05, 2.39, zf + 1.1], size: [wd * 0.82, 0.42], ry: 270, key, tint: 0xffffff, uv: 'fit', kind: 'over' }, { s: 'quad', p: [x - 0.05, 2.39, zf + 1.1], size: [wd * 0.82, 0.42], ry: 90, key, tint: 0xffffff, uv: 'fit', kind: 'over' }); };
function build(ctx) {
const { WALL, r2, gc, note, props, inside, flushArch, put, dec, tree, native } = ctx, WALKIN = ctx.WALKIN;
const kb = (id, q, h, o, parts) => ctx.building(id, q, q[4], h, o, parts);
note('THE VILLAGE: the Chapel, the Smithy, the Inn (walked into), the houses');
/* THE CHAPEL — stone, buttressed, lancets, a steep slate roof, a bell tower over the door */
const CHAPEL = kb('chapel', WALKIN.chapel, 7, { floorIn: 'marble' }, (a, w, d, door) => {
    a.shell(w, 7, d, WALL, STONE3, door); foot(a, w, d, door, 1.0, 0.25, WALL, STONE2);
    a.roof('gable', 0, 7, 0, d + 1.4, 6, w + 1.4, SLATE, 0x5a6c96, { ry: 90, keyEnd: WALL, tintEnd: STONE });
    a.box(0, 9.5, d / 2 - 1.4, 2.8, 5.5, 2.8, WALL, STONE, { roof: true }); a.roof('pyramid', 0, 15, d / 2 - 1.4, 3.4, 3.6, 3.4, SLATE, 0x5a6c96);
    for (const s of [-1, 1]) { a.box(s * (w / 2 + 0.45), 0, -d / 2 + 2.2, 0.9, 5.6, 1.2, WALL, STONE2, { n: 4, step: [0, 0, (d - 4.4) / 3] }); a.box(s * (w / 2 + 0.07), 2.2, -d / 2 + 4.1, 0.1, 3.4, 1.1, G_TALL, 0xd8a8e0, { n: 3, step: [0, 0, (d - 4.4) / 3], glow: 0.5 }); }
    a.box(0, 3.6, d / 2 + 0.07, 1.6, 2.4, 0.1, G_TALL, 0xd8a8e0, { glow: 0.5 });
    a.box(0, 2.5, -d / 2 - 0.07, 2.4, 3.5, 0.1, G_TALL, 0xd8a8e0, { glow: 0.5 });   // the east window behind the altar
});
/* THE SMITHY — timber on a stone foot, an open-fronted forge under a lean-to, the chimney */
const SMITHY = kb('smithy', WALKIN.smithy, 5.25, { leafDouble: false, leaf: 'leaf_stable', keyIn: WOODK, floorIn: 'dirt_2' }, (a, w, d, door) => {
    a.shell(w, 5.25, d, WOODK, 0xb89468, door); foot(a, w, d, door, 1.2, 0.2, WALL, STONE2);
    a.roof('gable', 0, 5.25, 0, w + 1.6, 3.4, d + 1.6, WOODD, 0x6a4a34, { keyEnd: WOODK, tintEnd: 0xa88458 });
    a.box(-w / 2 + 1.2, 0, -d / 2 - 0.6, 1.8, 9.5, 1.8, WALL, STONE, {}); a.box(-w / 2 + 1.2, 9.5, -d / 2 - 0.6, 2.2, 0.5, 2.2, WALL, STONE2, { roof: true });
    sign(a, door.lx - 2.2, d / 2, 'SMITHY'); a.roof('shed', 3, 3.2, d / 2 + 1.6, 6, 1.2, 3.2, WOODK, 0x8a6a48, { ry: 180, under: true, gain: 1.5 }); for (const x of [0.3, 5.7]) a.box(x, 0, d / 2 + 2.9, 0.3, 3.2, 0.3, WOODD, TIMBER);
});
/* THE INN — two storeys, plaster over a stone ground floor, a jettied upper floor on timber, the sign */
const INN = kb('inn', WALKIN.inn, 7, { keyIn: STUCCO, floorIn: 'wood_planks' }, (a, w, d, door) => {
    a.shell(w, 3.5, d, WALL, STONE3, door); a.box(0, 3.5, 0, w + 0.9, 3.5, d + 0.9, STUCCO, 0xe6dcc4, { top: false, gain: 1.6 });
    for (const s of [-1, 1]) { a.box(0, 3.5, s * (d / 2 + 0.2), w + 0.9, 0.04, 0.5, STUCCO, 0xe6dcc4, { under: true, gain: 1.6 }); a.box(s * (w / 2 + 0.2), 3.5, 0, 0.5, 0.04, d + 0.9, STUCCO, 0xe6dcc4, { under: true, gain: 1.6 }); }   // (2026-12-25) the jetty's underside is its overhang only: whole, it was a black lid over the taproom
    /* the timber frame: posts every bay and two plates on all four sides (each side wall was ONE timber sheet: a black slab on screen) */
    for (const s of [-1, 1]) { for (const y of [3.5, 6.7]) { a.box(0, y, s * (d / 2 + 0.4), w + 1.0, 0.3, 0.25, WOODD, TIMBER); a.box(s * (w / 2 + 0.4), y, 0, 0.25, 0.3, d + 1.0, WOODD, TIMBER); }
        for (let x = -w / 2 - 0.38; x <= w / 2 + 0.39; x += (w + 0.76) / Math.round(w / 3.5)) a.box(x, 3.5, s * (d / 2 + 0.4), 0.25, 3.5, 0.25, WOODD, TIMBER);
        for (let z = -d / 2 - 0.38; z <= d / 2 + 0.39; z += (d + 0.76) / Math.round(d / 3.5)) a.box(s * (w / 2 + 0.4), 3.5, z, 0.25, 3.5, 0.25, WOODD, TIMBER);
        a.box(s * (w / 2 + 0.47), 4.6, 0, 0.1, 1.3, 1.0, G_TALL, 0xf0d890, { glow: 0.5 }); }
    a.box(-w / 2 + 1.5, 4.6, d / 2 + 0.47, 1.0, 1.3, 0.1, G_TALL, 0xf0d890, { n: Math.max(2, Math.floor(w / 3.5)), step: [(w - 3) / Math.max(1, Math.floor(w / 3.5) - 1), 0, 0], glow: 0.5 });
    for (const x of [-8.75, -5.25, 5.25, 8.75]) { a.box(x, 1.4, d / 2 + 0.07, 1.0, 1.2, 0.1, G_TALL, 0xf0d890, { glow: 0.5 }); a.box(x, 2.6, d / 2 + 0.09, 1.3, 0.14, 0.16, WOODD, TIMBER); a.box(x, 1.26, d / 2 + 0.09, 1.3, 0.14, 0.2, WOODD, TIMBER); }   // the taproom's windows (the insides' lit ones)
    a.roof('gable', 0, 7, 0, w + 1.8, 4.4, d + 1.8, SLATE, 0x692e26, { keyEnd: STUCCO, tintEnd: 0xe6dcc4, gain: 1.6 });   // the roof's tint is 0xa84a3c divided by the gain (T-houses.js dimBy)
    sign(a, door.lx + 2.4, d / 2, 'INN');
    a.box(w / 2 - 1.4, 5.25, -d / 4, 1.1, 5, 1.1, 'bricks_2', 0xb86a54, { roof: true });
});
const HOUSE_LIST = HOUSES_FILE.houses(ctx, kb);
flushArch();
/* ── THE INSIDES (PASS 2, 2026-11-16, the Village pilot thread). The first build's halls had a black ceiling, bare walls, no light, garden
   benches for inn seats and the Chapel's carpet standing upright. Each hall now has ONE arch row `cam:<id>:in` (a lit timber ceiling, a wall
   coat, the drawn furniture) + catalogue props with `floor: true` (a prop by a wall otherwise stands on the wall's top) + real lights (wall
   torches, hearth fires, candle rings).
   THE SQUARES (mondo's rule, the city's F-inside.js): a hall is whole 3.5 m squares; sq(i, j) = the middle of square i along the front (from
   the left, seen from inside looking at the door: x), j from the back wall. What BLOCKS (counter, table, forge, pew, bench) stands on
   squares' middles with a ghost wall (`block`); decor stands off the middles; the door's column stays clear to the back.
   Frame: x along the front, +z out of the front (the door is at z = +d/2), y up. `put` faces: 0 = to the back wall, 180 = to the door. ── */
const r3 = v => Math.round(v * 1000) / 1000, GILT = 'gold', WARM = 0xffe2a8, PEWTER = 0x9a9ca0;
const hall = (B, id, o) => {
    const a = ctx.sheet(), P = a.P, c = B.at(0, 0), w = B.fw, d = B.fd, E = 0.33, W2 = w / 2, D2 = d / 2, lx = B.door.lx, dw = B.door.cw + 0.12;
    if (!o.noRow) ctx.arch.push({ k: 'arch', id: 'cam:' + id + ':in', x: c[0], z: c[1], rot: B.face(0), parts: P });   // `noRow`: the caller gathers the parts itself (T-houses.js: one row for all the houses)
    const quad = (x, y, z, qw, qh, ry, key, tint, x2) => P.push(Object.assign({ s: 'quad', p: [r3(x), r3(y), r3(z)], size: [r3(qw), r3(qh)], ry, kind: 'wall' }, key ? { key } : {}, { tint }, x2 || {}));
    const H = {
        a, w, d, W2, D2, E, top: o.top,
        sq: (i, j) => [r3(-W2 + (i + 0.5) * 3.5), r3(-D2 + (j + 0.5) * 3.5)],
        put: (key, x, z, face, x2) => inside(B, key, r3(x), r3(z), Object.assign({ face: face || 0, floor: true }, x2 || {})),
        /* a thing set ON something (a candle on a table, a fire on the forge): `y` of 1 m or more is a height from the floor, under 1 m a lift */
        on: (key, x, z, y, face, x2) => inside(B, key, r3(x), r3(z), Object.assign({ face: face || 0, y: r3(y) }, x2 || {})),
        /* a torch on wall 'b' back | 'f' front | 'l' left | 'r' right, `along` that wall, its foot `y` up */
        torch: (wall, along, y) => { const q = wall === 'b' ? [along, -D2 + 0.5, 180] : wall === 'f' ? [along, D2 - 0.5, 0] : wall === 'l' ? [-W2 + 0.5, along, 90] : [W2 - 0.5, along, 270];
            inside(B, 'wall_torch', r3(q[0]), r3(q[1]), { face: q[2], y: y || 2.2, floor: true }); },   // `floor`: without it a prop by a wall stands on the wall's TOP (these hung over the roofs)
        /* what the walker and a fight cannot cross: a ghost wall from (x0, z0) to (x1, z1), `t` thick, `h` high */
        block: (x0, z0, x1, z1, t, h) => { const p = B.at(x0, z0), q = B.at(x1, z1); ctx.feat({ k: 'wall', x0: p[0], z0: p[1], x1: q[0], z1: q[1], t: t || 0.9, h: h || 1.1, ghost: true, rail: false }); },
        /* the lining: a coat on the four walls to the ceiling (the front one cut at the doorway), a dado to `dh`, the lit ceiling deck, beams */
        /* (2026-12-25, mondo: "what about the other interiors ... i want those updated too") every hall is lit like the palace: brighter coats, a light of their own */
        coat: (key, tint, h, x2, e) => { e = e || E; x2 = Object.assign({}, x2 || {}); x2.gain = r3(Math.min(3, (x2.gain || 1) * 1.7)); x2.glow = r3((x2.glow || 0) + 0.16); quad(0, 0, -D2 + e, w - 2 * e, h, 0, key, tint, x2); quad(0, 0, D2 - e, w - 2 * e, h, 180, key, tint, Object.assign({ hole: [r3(-lx), r3(dw), Math.min(2.25, h)] }, x2 || {}));
            quad(-W2 + e, 0, 0, d - 2 * e, h, 270, key, tint, x2); quad(W2 - e, 0, 0, d - 2 * e, h, 90, key, tint, x2); },
        floor: (key, tint, gain, uv) => a.box(0, 0.032, 0, w - 2 * E, 0.012, d - 2 * E, key, tint, { gain: gain || 1.8, glow: 0.16, uv: uv || 3.5, sides: false }),
        ceiling: (key, tint, glow, beamTint, girders) => { const y = o.top;
            a.box(0, y, 0, w - 2 * E, 0.06, d - 2 * E, key, tint, { sides: false, top: false, under: true, glow, gain: 1.7 });
            for (let x = -W2 + 3.5; x < W2 - 0.1; x += 3.5) a.box(x, y - 0.3, 0, 0.3, 0.3, d - 2 * E, WOODD, beamTint, { glow: 0.3, gain: 1.4 });
            for (const z of girders || []) a.box(0, y - 0.55, z, w - 2 * E, 0.28, 0.34, WOODD, beamTint, { glow: 0.3, gain: 1.4 }); },
        /* a lit window seen from inside: flat on wall 'b' | 'f' | 'l' | 'r', its foot `y` up, in a frame of `fk` */
        light: (wall, along, y, ww, hh, tint, glow, fk, ft) => { const e = E + 0.03, al = wall === 'l' || wall === 'r', s = (wall === 'b' || wall === 'l') ? -1 : 1, x = al ? s * (W2 - e) : along, z = al ? along : s * (D2 - e);
            a.box(x, y, z, al ? 0.04 : ww, hh, al ? ww : 0.04, G_TALL, tint, { glow: glow == null ? 0.9 : glow });
            a.box(x, y + hh, z, al ? 0.12 : ww + 0.3, 0.16, al ? ww + 0.3 : 0.12, fk, ft); a.box(x, y - 0.16, z, al ? 0.16 : ww + 0.3, 0.16, al ? ww + 0.3 : 0.16, fk, ft); },
        /* a trestle table `len` long along x on (x, z) with a bench either side: the whole of its squares is shut */
        trestle: (x, z, len) => { a.box(x, 0.74, z, len, 0.07, 0.95, WOODK, 0x9a7244, { gain: 1.4, glow: 0.12 }); for (const s of [-1, 1]) { a.box(x + s * (len / 2 - 0.55), 0, z, 0.12, 0.74, 0.8, WOODD, 0x5a4230); a.box(x, 0.42, z + s * 0.9, len - 0.3, 0.06, 0.34, WOODK, 0x7a5632);
                for (const t of [-1, 1]) a.box(x + t * (len / 2 - 0.5), 0, z + s * 0.9, 0.1, 0.42, 0.3, WOODD, 0x5a4230); }
            a.box(x, 0.28, z, len - 1.2, 0.08, 0.1, WOODD, 0x5a4230); H.block(x - len / 2, z, x + len / 2, z, 2.2, 0.8); },
        barrel: (x, z, rr, hh) => { rr = rr || 0.4; hh = hh || 1.0; a.cyl(x, 0, z, rr, hh, WOODK, 0x8a5a34, { seg: 10 }); for (const y of [0.18, hh - 0.24]) a.cyl(x, y, z, rr + 0.02, 0.06, null, 0x3a3230, { seg: 10 }); a.cyl(x, hh, z, rr - 0.04, 0.02, WOODK, 0x6a4628, { seg: 10 }); },
        /* a wagon-wheel light hung on a chain: the wheel is drawn, six fat candles stand on its rim (mondo's PSX candles; the first carries the wheel's real light) */
        wheel: (x, z, y) => { a.cyl(x, y, z, 1.0, 0.08, WOODD, 0x7a5a3c, { seg: 14, glow: 0.3, gain: 1.4 }); a.box(x, y + 0.08, z, 0.05, o.top - y - 0.08, 0.05, null, 0x2a2c30);
            for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + 0.3; inside(B, 'cnd_candle_fat', r3(x + Math.cos(an) * 0.86), r3(z + Math.sin(an) * 0.86), Object.assign({ face: i * 60, y: r3(y + 0.08) }, i ? { noLight: true } : { light: { color: 0xffb060, intensity: 0.7, dist: 6, y: 0.2 } })); } },
        tankards: (x, z, n, step, y) => a.cyl(x, y || 0.81, z, 0.05, 0.14, null, PEWTER, { seg: 8, n, step: [step, 0, 0] }),
    };
    return H;
};

/* THE INN: the bar across the back (the kegs and the bottle shelves behind it), the hearth on the right wall under the chimney, two long
   trestle tables, two wagon-wheel lights. Six squares by five; the door's column (i = 2) and the row before the bar are the walkways. */
{ const H = hall(INN, 'inn', { top: 4.4 }), a = H.a, W2 = H.W2, D2 = H.D2, TT = 0.86;
    H.coat(STUCCO, 0xe6dcc4, 4.4, { gain: 1.5, glow: 0.12 }); H.coat(WOODK, 0x8a6a48, 1.2, { glow: 0.16, gain: 1.4 }, 0.336); H.ceiling(WOODK, 0xb89468, 0.65, 0x5a4230, [-5.25, 1.75]); H.floor(U('WoodFlooring1a'), 0xd0986a);
    for (const x of [-8.75, -5.25, 5.25, 8.75]) H.light('f', x, 1.4, 1.0, 1.2, 0xf0d890, 0.9, WOODD, TIMBER);
    /* the bar on squares (1..3, 1) */
    a.box(-1.75, 0, -3.5, 10.5, 1.05, 0.8, WOODK, 0x8a5e3a, { gain: 1.4, glow: 0.12 }); a.box(-1.75, 1.05, -3.5, 10.7, 0.08, 1.0, WOODK, 0xb88c58, { gain: 1.5, glow: 0.15 }); a.box(-1.75, 0.18, -3.05, 10.5, 0.06, 0.08, null, 0x8a6a30); H.block(-7, -3.5, 3.5, -3.5, 0.9, 1.1);
    H.tankards(-5.6, -3.4, 5, 0.22); H.tankards(0.8, -3.6, 4, 0.2); a.cyl(-0.6, 1.13, -3.5, 0.3, 0.55, WOODK, 0x8a5a34, { seg: 10 }); a.box(2.6, 1.13, -3.5, 0.7, 0.04, 0.42, WOODK, 0x9a6a3c); for (const q of [-0.2, 0.02, 0.24]) a.box(2.6 + q, 1.17, -3.5, 0.18, 0.12, 0.3, null, 0xc89a58);
    /* behind it: four kegs on the floor, three shelves of bottles on the back wall */
    for (const x of [-6.6, -5.6, 1.6, 2.6]) H.put(x === -5.6 || x === 1.6 ? 'mh_barrel' : 'wooden_barrel', x, -7.85, 0);   // THE MODEL PASS: the kegs are the wish list's oak barrel (were drawn cylinders); THE MEDIEVAL HUT PACK: every other keg is the pack's
    /* THE MEDIEVAL HUT PACK (2026-11-30, mondo's pack for Came A Lot's insides): four stools pulled up to the bar (tight to it, on the bar's own
       squares, off the door's column), jugs and a lit lantern on the bar top, a jug on each long table, the wash tub and sacks in the kitchen
       corner, a crate and a sack by the door, a straw mat and a stool in the minstrels' corner. */
    for (const x of [-6.2, -4.9, 1.1, 2.4]) H.put('mh_stool', x, -2.72, (x * 40) % 360, { noBlock: true });
    H.put('mh_pottery', -3.1, -3.45, 30, { y: 1.13 }); H.put('mh_pottery', -2.75, -3.62, 200, { y: 1.13, h: 0.26 }); H.put('mh_lantern_lit', -6.7, -3.5, 0, { y: 1.13 }); H.put('mh_lantern_lit', 3.2, -3.3, 0, { y: 1.13 });
    H.put('mh_tub_water', 7.7, -8.0, 0); H.put('mh_sack', 9.6, -5.6, 30); H.put('mh_sack_laying', 9.4, -6.5, 160);
    H.put('mh_crate', 9.4, 6.6, 12); H.put('mh_sack_laying', 8.3, 8.1, 250); H.put('mh_carpet_3_woven', -8.5, 6.9, 0, { y: 0.04, span: 2.4 }); H.put('mh_stool', -7.3, 6.5, 30, { noBlock: true });
    for (const s of [-1, 1]) H.on('mh_pottery', s * 7 + 0.55, 3.35, TT, 90 + s * 40);
    for (const y of [1.5, 2.1, 2.7]) { a.box(-1.75, y, -D2 + 0.55, 6.4, 0.05, 0.36, WOODK, 0x7a5632); a.cyl(-4.6, y + 0.05, -D2 + 0.55, 0.05, 0.28, null, [0x3a6a3a, 0x7a4a24, 0xb08a30][Math.round(y * 10) % 3], { seg: 6, n: 20, step: [0.3, 0, 0], glow: 0.08 }); }
    a.box(-4.95, 1.2, -D2 + 0.55, 0.08, 1.9, 0.36, WOODD, 0x5a4230, { n: 2, step: [6.4, 0, 0] });
    /* the kitchen corner (the back right squares) */
    H.put('cauldron', 8.75, -7, 0); H.put('stock_pots', 6.5, -8.0, 180); H.put('bread_rack', 4.9, -8.05, 180);
    /* the hearth on the right wall, under the chimney */
    for (const s of [-1, 1]) a.box(W2 - 0.85, 0, -3.5 + s * 1.25, 1.05, 2.0, 0.5, WALL, STONE2);
    a.box(W2 - 0.85, 2.0, -3.5, 1.2, 0.5, 3.1, WALL, STONE3); a.box(W2 - 0.75, 2.5, -3.5, 0.85, 1.9, 2.4, WALL, STONE); a.box(W2 - 0.4, 0, -3.5, 0.12, 2.0, 2.0, null, 0x1c1614); a.box(W2 - 0.85, 0, -3.5, 1.3, 0.1, 3.0, WALL, STONE2);
    H.put('hearth_fire', W2 - 0.95, -3.5, 270, { y: 0.1 }); H.block(W2 - 0.85, -5.0, W2 - 0.85, -2.0, 1.1, 2.0); H.put('dog', 6.3, -1.5, 300); H.put('meshy_burlap_sack', 9.2, -0.9, 0); H.put('psx_wooden_crate_2', 9.3, 0.4, 0);
    /* the tables on squares (0..1, 3) and (4..5, 3) */
    /* THE MODEL PASS: the tables are the wish list's `trestle_table` (a table with its two benches), one a square, two a side; the drawn table
       (`hall().trestle`) is out of the Inn. As made the model's top is 1.22 m up and its seats 0.75 (measured in the file): `span` 2.45 brings
       them to 0.86 and 0.52. TT = the table top. */
    for (const s of [-1, 1]) { for (const x of [5.25, 8.75]) H.put('trestle_table', s * x, 3.5, 0, { span: 2.45 }); H.tankards(s * 7 - 1.6, 3.3, 3, 0.9, TT); H.on('candle', s * 7, 3.5, TT, 0); a.cyl(s * 7 + 1.2, TT, 3.7, 0.16, 0.02, null, PEWTER, { seg: 10 }); a.box(s * 7 + 1.2, TT + 0.02, 3.7, 0.2, 0.08, 0.14, null, 0xc89a58); H.wheel(s * 5.25, 1.75, 3.2); }
    /* THE MODEL LIST PASS (2026-11-16, mondo's rule "the model list first"): pieces the game already had and the first passes missed.
       The minstrels' corner by the door (the orchestral pack's harp, drum, a fiddle left on the table, a whistle), plates, a candelabra. */
    H.put('instrument_harp', -9.2, 6.7, 120); H.put('instrument_drum', -8.1, 7.7, 0); H.on('instrument_violin_lying', -8.3, 3.45, TT, 30); H.on('instrument_whistle', -5.6, 3.6, TT, 80);
    for (const q of [[-6.4, 3.3], [-7.6, 3.75], [6.0, 3.3], [8.2, 3.7]]) H.on('psx_plate_mp_1', q[0], q[1], TT, 0); H.put('candelabra', 4.5, -3.5, 0);
    H.torch('l', -3.5, 2.2); H.torch('r', 3.5, 2.2); H.torch('f', 5.25 + 1.75, 2.9); H.put('wooden_barrel', -9.6, 7.9, 0); H.put('wooden_barrel', -8.7, 8.1, 40); H.put('meshy_burlap_sack', 9.3, 7.8, 40);
    /* THE MODEL PASS: antlers on the chimney breast, a bear skin before the fire */
    H.on('antler_trophy', W2 - 1.32, -3.5, 2.75, 270); H.put('fur_rug', 7.4, -3.4, 90, { y: 0.04 });
    /* THE WESTERN PACK (2026-11-30, mondo: "Go ahead and add these to those other places you said"; data.js `west_*`; only the pieces that belong in a
       village inn, no tins and no smokes): the crockery dresser on the left wall by the bar's end, the stew pot by the hearth, soup and plates of food on the
       long tables, two glasses on the bar. */
    H.put('west_dresser', -W2 + 0.75, 0.4, 90); H.put('west_stew_pot', W2 - 2.0, -1.55, 40, { noBlock: true });
    for (const s of [-1, 1]) { H.on('west_soup_bowl', s * 7 - 0.7, 3.72, TT, 0); H.on('west_soup_bowl', s * 7 + 2.1, 3.3, TT, 0); H.on(s < 0 ? 'west_dish_beans' : 'west_dish_zucchini', s * 7 - 2.3, 3.7, TT, 0); H.on('west_dish', s * 7 + 0.3, 3.2, TT, 0); }
    H.put('west_glass', -4.1, -3.6, 0, { y: 1.13 }); H.put('west_glass', 1.9, -3.4, 0, { y: 1.13 });
}
/* THE CHAPEL: the nave (twelve pews either side of the aisle), the chancel on a marble step (the altar, the gilt cross, the east window, two
   angels), the pulpit, the lancets seen from inside. Five squares by six; the aisle is the door's column (i = 2). */
{ const H = hall(CHAPEL, 'chapel', { top: 6.45 }), a = H.a, W2 = H.W2, D2 = H.D2, d = H.d, ROSE = 0xd8a8e0;
    H.coat(WALL, STONE3, 6.45, { gain: 1.45, glow: 0.1 }); H.ceiling(WOODK, 0xa88458, 0.6, 0x4a3626, [-7, 0, 7]); H.floor(U('TileMarble1a'), 0xfff4e0, 1.6);
    const bay = (x, y, z, ry, w, h) => a.P.push({ s: 'archw', p: [r3(x), y, r3(z)], size: [w + 1.0, h + 0.7, 0.3], hole: [w, r3(h * 0.6), 0], rise: r3(h * 0.38), seg: 6, ry, faces: 'f', rim: [0.18, 0.1], tintRim: 0xfff6e4, key: WALL, tint: 0xfff6e4, gain: 2.5, uv: 2.8, glow: 0.2 });   // the castle's own pointed stone bay round each window
    for (let k = 0; k < 3; k++) for (const s of [-1, 1]) bay(s * (W2 - 0.5), 2.0, -D2 + 4.1 + k * (d - 4.4) / 3, s < 0 ? 270 : 90, 1.1, 3.7); bay(0, 2.3, -D2 + 0.5, 0, 2.4, 3.6);
    for (const z of [-7, 0, 7]) for (const s of [-1, 1]) { a.box(s * (W2 - 0.55), 0, z, 0.5, 5.6, 0.7, WALL, 0xfff6e4, { gain: 2.4, glow: 0.18, uv: 2.8 }); a.box(s * (W2 - 0.6), 0, z, 0.7, 0.6, 0.95, WALL, STONE2, { gain: 2.4, glow: 0.12, uv: 2.8 }); }
    a.box(0, 3.3, -D2 + 0.4, 2 * W2 - 0.7, 0.18, 0.16, WALL, STONE2); for (const s of [-1, 1]) a.box(s * (W2 - 0.4), 5.7, 0, 0.16, 0.18, d - 0.7, WALL, STONE2);
    for (let k = 0; k < 3; k++) for (const wl of ['l', 'r']) H.light(wl, -D2 + 4.1 + k * (d - 4.4) / 3, 2.2, 1.1, 3.4, ROSE, 1.0, WALL, STONE2);
    H.light('b', 0, 2.5, 2.4, 3.5, ROSE, 1.0, WALL, STONE2); a.box(0, 2.5, -D2 + 0.38, 0.1, 3.5, 0.06, WALL, STONE2); a.box(0, 4.6, -D2 + 0.38, 2.4, 0.1, 0.06, WALL, STONE2);
    /* the chancel: a marble step across the back row, the altar on it */
    a.box(0, 0.036, -D2 + 2.2, 2 * W2 - 0.8, 0.06, 3.7, 'marble', 0xf0e8d8, { faces: 'f', gain: 1.3 }); H.put('stone_altar', 0, -8.75, 180);
    a.box(0, 1.0, -8.75, 0.08, 0.9, 0.08, GILT, 0xffffff, { gain: 1.5 }); a.box(0, 1.55, -8.75, 0.5, 0.08, 0.08, GILT, 0xffffff, { gain: 1.5 }); a.box(0, 0.96, -8.75, 0.3, 0.05, 0.2, GILT, 0xffffff, { gain: 1.5 });
    for (const s of [-1, 1]) { H.on('candle', s * 0.75, -8.75, 1.0, 0); H.put('angel_statue', s * 7, -8.75, 180); H.put('cave_torch', s * 3.5, -8.75, 0); }
    H.put('church_podium', -3.5, -5.25, 180); H.on('meshy_bible', -3.5, -5.25, 1.32, 180);
    /* THE MODEL LIST PASS: the confessional in the front corner, a candelabra either side of the altar, a tapestry either side of the door */
    H.put('confessional_booth', 7, 8.75, 270); for (const s of [-1, 1]) { H.put('candelabra', s * 1.9, -7.2, 0); H.put('holy_tapestry', s * 5.6, D2 - 0.45, 0, { h: 3, mount: 2.3 }); }
    /* the aisle's runner: crimson, a gold edge */
    for (let k = 0; k < 4; k++) H.put('floor_runner', 0, -4.65 + k * 4.1, 90, { span: 4.1, y: 0.04 });   // THE MODEL PASS: the wish list's woven runner, four lengths end to end (was a drawn crimson strip)
    for (const j of [2, 3, 4]) for (const i of [0, 1, 3, 4]) { const q = H.sq(i, j); H.put('catholic_pew', q[0], q[1], 0); }
    for (const z of [-3.6, 1.9]) { H.torch('l', z, 2.4); H.torch('r', z, 2.4); }
    /* THE MEDIEVAL HUT PACK: tallow candles at the angels' feet, a clay jug either end of the chancel step */
    for (const s of [-1, 1]) { H.put('mh_candle_l', s * 6.15, -7.75, 0); H.put('mh_candle_m', s * 6.4, -7.5, 0); H.put('mh_candle_l', s * 7.7, -7.6, 0); H.put('mh_pottery', s * 4.7, -7.3, s * 60 + 90); }
    H.put('stone_urn', 3.3, 9.0, 0); H.put('hw_candles', -3.2, 9.4, 0); H.put('hw_candles', -1.2, -7.4, 0); H.put('hw_candles', 1.2, -7.4, 0);
    H.light('f', 0, 3.6, 1.6, 2.4, ROSE, 1.0, WALL, STONE2); bay(0, 3.4, D2 - 0.5, 180, 1.6, 2.6);
}
/* THE SMITHY: the forge in the back left corner under the chimney (stone hearth, a bed of coals, the hood), the quench trough, the bench
   along the right wall, the block that waits for its anvil (NEEDS A MODEL: no anvil on R2), armour and weapon racks. Five squares by five. */
{ const H = hall(SMITHY, 'smithy', { top: 4.7 }), a = H.a, W2 = H.W2, D2 = H.D2;
    H.coat(WOODK, 0xb08a5c, 4.7, { gain: 1.5, glow: 0.2 }); H.ceiling(WOODK, 0x9a7650, 0.55, 0x4a3626, [0]); H.coat(WALL, STONE3, 1.2, { gain: 1.5, glow: 0.08, uv: 2.8 }, 0.336); H.floor('cobblestone', 0xd8c8b0);
    /* the forge on square (0, 0) */
    H.put('forge', -7, -7, 0);   // THE MODEL PASS: the wish list's coal forge (was a drawn brick hearth and hood)
    H.put('bellows', -4.9, -7.3, 180); H.on('hearth_fire', -6.5, -7, 0.9, 0, { noLight: true });
    /* the quench trough and the water butt beside it (the wish list's `water_trough` and `wooden_barrel`; by the wall) */
    H.put('water_trough', -2.6, -8.0, 0); H.put('wooden_barrel', -0.9, -8.0, 0);
    /* THE MODEL PASS: the anvil on its stump on square (1, 1), the grindstone on square (3, 1) */
    H.put('anvil', -3.5, -3.5, 0); H.put('grindstone', 3.5, -3.5, 0);
    /* the bench along the right wall on squares (4, 1..2) */
    a.box(7.7, 0.85, -1.75, 1.1, 0.1, 6.4, WOODK, 0x8a6238); for (const z of [-4.6, -1.75, 1.1]) a.box(7.7, 0, z, 0.9, 0.85, 0.14, WOODD, 0x5a4230); a.box(7.7, 0.3, -1.75, 0.9, 0.06, 6.0, WOODK, 0x6a4a30); H.block(7.7, -4.95, 7.7, 1.45, 1.1, 0.95);
    H.on('meshy_tongs', 7.7, -2.9, 0.96, 40); H.on('spell_shield', 7.75, 0.6, 0.96, 250); H.put('spell_shield', 5.6, -7.9, 180); H.put('sword', 6.0, -7.6, 200);   // THE MODEL LIST PASS: the smith's tongs on the forge, shields and a sword by the stands
    H.on('psx_sword_mp_1', 7.7, -3.6, 0.96, 20); H.on('psx_sword_mp_1', 7.6, -0.4, 0.96, 160); a.box(7.9, 0.95, -2.2, 0.5, 0.3, 0.4, WOODK, 0x6a4a30);
    for (const y of [1.7, 2.3]) a.box(W2 - 0.5, y, -1.75, 0.3, 0.05, 5.2, WOODK, 0x7a5632);
    a.box(W2 - 0.5, 1.75, -3.4, 0.2, 0.34, 0.2, null, 0x3a3230, { n: 4, step: [0, 0, 0.9] }); a.box(W2 - 0.5, 2.35, -3.0, 0.16, 0.2, 0.5, null, 0x6a6c70, { n: 3, step: [0, 0, 1.2] });
    H.put('armour_stand', 3.5, -7, 180); H.put('armour_stand', 7, -7, 180); H.put('dojo_weapon_rack', 7.75, 5.25, 270); H.put('sea_chest', -7, 3.5, 90);
    H.put('mh_crate', -7.7, 7.6, 0); H.put('psx_wooden_crate_1', -6.4, 7.9, 30); H.put('meshy_burlap_sack', -7.9, 0.4, 0); H.put('mh_sack', -7.3, -0.5, 60); H.put('wooden_bucket', -5.4, -5.6, 0);
    /* THE MEDIEVAL HUT PACK (2026-11-30): the big crate and a sack (above, mixed with the old ones), the smith's stool at his bench, a lit lantern
       and a jug on the bench, a second water tub by the quench trough, a tanned hide on the boards by the chest, a sack on its side */
    H.put('mh_stool', 6.7, 0.5, 20, { noBlock: true }); H.put('mh_lantern_lit', 7.75, -4.4, 0, { y: 0.96 }); H.put('mh_pottery', 7.9, 1.0, 100, { y: 0.96 }); H.put('mh_tub_water', 0.35, -8.0, 0);
    H.put('mh_carpet_1_leather', -5.3, 3.5, 90, { y: 0.04 }); H.put('mh_sack_laying', -7.6, 1.4, 20);
    /* the tool wall (back wall, right of the forge): two rails, hammers and tongs hung on them; the coal heap; a horse in for shoeing */
    for (const y of [1.6, 2.2]) a.box(1.75, y, -D2 + 0.42, 6.0, 0.08, 0.08, WOODD, 0x5a4230, { gain: 1.4 });
    for (let k = 0; k < 6; k++) { const x = -0.9 + k * 1.05; a.box(x, 1.2 + (k % 2) * 0.6, -D2 + 0.48, 0.05, 0.46, 0.05, WOODK, 0x8a6238); a.box(x, 1.56 + (k % 2) * 0.6, -D2 + 0.48, k % 3 ? 0.26 : 0.16, 0.1, 0.1, null, 0x4a4c50); }
    H.put('ore_heap', -7, -3.5, 0);   // THE MODEL PASS: the coal and ore heap by the forge (was a drawn coal bin)
    H.put('horse_black', 3.5, 3.5, 100); H.put('hw_straw', 0.6, 6.9, 20); H.put('hw_straw', 6.9, 7.6, 80); H.put('wooden_bucket', 2.2, 4.6, 0);
    H.torch('r', 3.4, 2.2); H.torch('l', 4.5, 2.2); H.torch('l', -3.4, 2.2); H.torch('f', 5.25, 2.6);
}
require('./K.js').insides(ctx, hall);   // the castle's own two halls in the lower court: the Stables, the Armoury (K.js)
HOUSES_FILE.insides(ctx, hall, HOUSE_LIST);   // the 43 houses, furnished by kind (T-houses.js)
flushArch();

/* PASS 4, THE ATMOSPHERE: smoke off the Inn's and the Smithy's chimneys (the catalogue's `chimney_smoke`, at each chimney's mouth) */
inside(INN, 'chimney_smoke', r3(INN.fw / 2 - 1.4), r3(-INN.fd / 4), { y: 10.3, rise: 6 }); inside(SMITHY, 'chimney_smoke', r3(-SMITHY.fw / 2 + 1.2), r3(-SMITHY.fd / 2 - 0.6), { y: 10.05, rise: 6 });
/* ── THE VILLAGE'S GROUND ── */
note('THE VILLAGE: the market, the graveyard, the green, the gates');
/* PASS 3, THE DRESSING (2026-11-16, the Village pilot thread). Everything DRAWN on the village's ground is ONE arch row `cam:village:street`
   in the room's own frame (x east, z south, metres; `y: 0`: the room's middle is the hill's top), so the stalls, lanes, beds and benches
   share their meshes (the zone kit: meshes are the frame's price). Catalogue props still go through put / dec (the tool's free-ground check).
   OUT: the eight camping tents, the park bench, the planter (not medieval). No market stall, lamp post, hand cart or trough model exists:
   the stalls and the trough are drawn in the kit's sheets; the lamp post and the cart stay on the NEEDS A MODEL list. */
const MK = 'c';   // the market's pieces stand on its cobbles (rows 58-61, either side of the Grand Stair), clear of the street (62-63)
const S = ctx.sheet(), SW = { gain: 1.4 }, SWT = 0x8a6238, CLOTH = { gain: 1.5, under: true };
const blockW = (x0, z0, x1, z1, t, h) => ctx.feat({ k: 'wall', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), t, h, ghost: true, rail: false });
/* a market stall on square (kx, ky), its counter to the south (the street): four posts, a counter on a boarded front, a back shelf, a striped
   canvas awning (strips of two colours, a scalloped valance: mondo's pin on cloth, no plain rectangle), its goods by `kind` */
const STRIPE = [[0xb03a3a, 0xf0e8d8], [0x3a5a9a, 0xf0e8d8], [0x3a7a4a, 0xf0e8d8], [0xc89a30, 0x7a3a2a]];
const stall = (kx, ky, kind) => { const x = gc(kx), z = gc(ky), col = STRIPE[kind % 4];
    for (const s of [-1, 1]) for (const t of [-1, 1]) S.box(x + s * 1.35, 0, z + t * 0.95, 0.12, t > 0 ? 2.2 : 2.7, 0.12, WOODK, SWT, SW);
    S.box(x, 0.85, z + 0.6, 2.9, 0.08, 0.85, WOODK, SWT, SW); S.box(x, 0, z + 1.0, 2.8, 0.85, 0.06, WOODK, SWT, SW); S.box(x, 1.25, z - 0.85, 2.8, 0.06, 0.4, WOODK, SWT, SW); S.box(x, 0, z - 0.98, 2.8, 1.9, 0.05, WOODK, SWT, SW);
    for (let k = 0; k < 6; k++) { const sx = x - 1.25 + k * 0.5; S.P.push(Object.assign({ s: 'roof', form: 'shed', p: [sx, 2.2, z], size: [0.5, 0.5, 2.3], key: STUCCO, tint: col[k % 2] }, CLOTH));
        S.box(sx, 1.98 - (k % 2) * 0.06, z + 1.15, 0.5, 0.22 + (k % 2) * 0.06, 0.03, STUCCO, col[(k + 1) % 2], { gain: 1.5, ds: true }); }
    if (kind % 3 === 0) for (let k = 0; k < 3; k++) { const bx = x - 0.9 + k * 0.9, veg = (kx + k) % 2; S.cyl(bx, 0.93, z + 0.6, 0.3, 0.2, WOODK, 0xb89460, { seg: 10, gain: 1.3 });   // baskets of apples and cabbages
        for (const q of [[-0.12, -0.08], [0.12, -0.06], [0, 0.12], [0, 0]]) S.P.push({ s: 'dome', p: [bx + q[0], 1.1, z + 0.6 + q[1]], r: veg ? 0.12 : 0.09, seg: 8, tint: veg ? 0x6a9a4a : 0xb83a34 }); }
    else if (kind % 3 === 1) { S.box(x, 0.93, z + 0.6, 2.4, 0.04, 0.5, WOODK, 0x9a6a3c, SW); for (let k = 0; k < 7; k++) S.box(x - 1.0 + k * 0.33, 0.97, z + 0.6, 0.2, 0.13, 0.34, STUCCO, 0xc89a58, { gain: 1.5 }); for (let k = 0; k < 4; k++) S.cyl(x - 0.9 + k * 0.6, 1.31, z - 0.85, 0.11, 0.24, STUCCO, 0xa8683a, { seg: 8, gain: 1.4 }); }   // loaves, jars on the shelf
    else { for (let k = 0; k < 4; k++) S.box(x - 0.95 + k * 0.62, 0.93, z + 0.6, 0.5, 0.16 + (k % 2) * 0.1, 0.6, STUCCO, [0x7a3a2a, 0x3a5a7a, 0xc8a850, 0x4a6a3a][(kx + k) % 4], { gain: 1.6 }); for (let k = 0; k < 3; k++) S.cyl(x - 0.7 + k * 0.7, 1.31, z - 0.85, 0.13, 0.3, STUCCO, 0x8a8c90, { seg: 8, gain: 1.4 }); }   // bolts of cloth, pewter jugs
    blockW(x - 1.4, z + 0.1, x + 1.4, z + 0.1, 2.0, 0.9); };
/* THE MODEL PASS: every second stall is the wish list's `market_stall` (a cloth awning on poles, pots and rugs: the traders from far off); the drawn ones keep the bread, the greens and the cloth */
[32, 36, 60, 64].forEach((x, k) => stall(x, 60, [0, 1, 6, 3][k])); [34, 38, 58, 62].forEach(x => put('market_stall', x, 60, { face: 0 }, MK)); put('ancient_well', 40, 60, {}, MK); put('stocks', 56, 60, { face: 0 }, MK);
put('bread_rack', 33, 59, { face: 180 }, MK); put('bread_rack', 63, 59, { face: 180 }, MK); put('psx_wooden_crate_2', 37, 59, {}, MK); put('psx_wooden_crate_2', 59, 59, {}, MK); dec('meshy_burlap_sack', 35, 59, {}, MK); dec('meshy_burlap_sack', 61, 59, {}, MK);
put('hand_cart', 65, 59, { face: 20 }, MK); put('wooden_barrel', 31, 59, {}, MK); put('wooden_barrel', 52, 59, {}, MK); dec('woven_baskets', 39, 59, {}, MK); dec('woven_baskets', 57, 59, {}, MK);   // THE MODEL PASS
[[31, 58], [43, 58], [52, 58], [64, 58]].forEach(q => put('cave_torch', q[0], q[1], {}, MK));   // a standing torch at each corner of the two market squares
/* a flagged lane: a strip of the paths' cobbles from (x0, y0) to (x1, y1) in squares' edges */
const lane = (x0, y0, x1, y1, wd) => { const ax = ctx.gx(x0), az = ctx.gx(y0), bx = ctx.gx(x1), bz = ctx.gx(y1), ns = Math.abs(bz - az) > Math.abs(bx - ax);
    S.box((ax + bx) / 2, 0, (az + bz) / 2, ns ? wd : Math.abs(bx - ax) + wd, 0.05, ns ? Math.abs(bz - az) : wd, 'cobblestone', 0xc8c4bc, { sides: false }); };
/* the back lane between the two south rows (the five houses that turned from the town wall open on it), reached by two cuts from South Street */
lane(36, 64, 36, 69.5, 1.75); lane(35.2, 69.5, 36.9, 69.5, 1.75); lane(60, 64, 60, 69.5, 1.75); lane(56, 69.5, 65, 69.5, 1.75);
/* the graveyard by the Chapel: the crosses, headstones between them */
[[24, 66], [24, 68], [24, 70], [30, 66], [31, 68], [30, 70], [31, 71]].forEach(q => dec('cross', q[0], q[1]));
[[22, 67, 'psxg_tombstone_1'], [23, 69, 'psxg_tombstone_2'], [22, 71, 'psxg_tombstone_3'], [31, 66, 'psxg_tombstone_2'], [31, 70, 'psxg_tombstone_1'], [23, 71, 'hw_grave']].forEach(q => put(q[2], q[0], q[1], { face: 0 }));
put('hw_coffin', 22, 65, { face: 90 }); put('hw_shovel', 23, 66, { face: 40 }); put('psxg_iron_gate_1', 24, 64, { face: 0 }); dec('crow', 23, 67); dec('crow', 31, 67);   // THE MODEL LIST PASS: a coffin waiting, the sexton's shovel, the gate, crows
put('armour_stand', 65, 66, { face: 270 }); put('brazier', 65, 68); put('firewood_stack', 65, 67, { face: 90 }); put('plough', 72, 66, { face: 20 }); put('wooden_barrel', 72, 65);   // THE MODEL PASS: the Smithy's wood, a plough in for mending
put('weeping_angel', 30, 68, { face: 90 }); dec('raven_perch', 23, 70);
/* THE CHURCHYARD (2026-11-20, the world polish plan, thread 4): the two houses east of the Chapel are gone (the layout's squares 32..34 x 65..67 and
   70..71): the graves had a passage two squares wide between the Chapel's wall and a house. The yard runs from the Chapel to the back lane now:
   more graves in rows, two yews, a lantern post at its gate, a flagged path to the stair up the wall. `put` only (no dice of the kingdom's). */
[[33, 65, 'cross'], [34, 67, 'psxg_tombstone_1'], [33, 68, 'cross'], [34, 70, 'psxg_tombstone_3'], [32, 70, 'cross'], [33, 71, 'psxg_tombstone_2'], [34, 65, 'psxg_tombstone_2']].forEach(q => put(q[2], q[0], q[1], { face: 0 }));
tree('pine_2', 7.5, 32, 66, 0.7); tree('pine_2', 6.5, 34, 69, 0.7); put('lantern_post', 32, 64, { face: 90 }); put('crow', 33, 67, { y: 0 });
lane(31.5, 64, 31.5, 72, 1.4);
/* ── THE WALL STAIRS (2026-11-20, the world polish plan, thread 4): three stone stairs up to the town wall's walk (7 m), each one square wide along the
   wall's inner face on the strip behind the houses, a landing of one square at its head where the parapet is open (the tool's WALL_STAIRS: the same
   squares). With the four corner towers the walk is a second way round the town with seven ways up. Rise 7 m on 21.4 m, the castle stairs' pitch.
   NORTH: from the gap between the houses at squares 39..40, west to its landing at 32. SOUTH-WEST: from the churchyard (32) east to 38.
   SOUTH-EAST: from the gap east of the Inn (55) west to 48. ── */
{ const gx = ctx.gx, C = ctx.C, feat = ctx.feat, sq = ctx.sq, TOP = 7, stair = (id, row, foot, head, land) => { const z = r2(gx(row) + C / 2), up = head < foot ? -1 : 1;
      feat({ k: 'ramp', id: 'cam:wallstair_' + id, x0: gx(foot), z0: z, x1: r2(gx(head) + up * 0.4), z1: z, w: C, h0: 0, h1: TOP, stairs: true, model: 'stone', edge: 0.2, key: 'cobblestone', side: WALL });
      /* the landing: a deck (a `bridge` row reads edge to edge; a one-square `plateau` is ONE point of the 1.75 m height grid, a pyramid), solid to the ground, 0.3 m into the wall */
      { const zw = row < 48 ? -0.15 : 0.15; feat({ k: 'bridge', id: 'cam:wallstair_' + id + '_landing', x0: gx(land), z0: r2(z + zw), x1: gx(land + 1), z1: r2(z + zw), w: C + 0.3, y: TOP, thick: TOP + 0.3, plain: true, rails: false, key: WALL }); }
      for (let x = Math.min(foot, head, land); x < Math.max(foot, head, land + 1); x++) sq(x, row); };
  stair('n', 22, 39, 33, 32); stair('sw', 72, 32, 38, 38); stair('se', 72, 55, 49, 48);
 }
/* the green behind the castle hill: the animals, hay, a water trough */
put('cow', 63, 31, { face: 60 }); dec('chicken', 62, 30); dec('chicken', 64, 30); dec('chicken', 65, 31); dec('decor_sheep', 61, 31); dec('decor_sheep', 66, 30);
put('hw_straw', 62, 31, { face: 20 }); put('hw_straw', 64, 31, { face: 100 }); dec('rabbit', 61, 30); dec('rabbit', 63, 30); dec('crow', 65, 30);
/* THE MODEL PASS: the green is a pen now: the wish list's fence (each length has a gate) between the two houses, the trough, a hay rack, a pig, a goat, a rooster; a hay cart on the verge */
props.push({ key: 'water_trough', x: r2(gc(65) + 0.9), z: r2(gc(30) - 0.6), face: 0 }, { key: 'pitchfork', x: r2(gc(62) + 1.1), z: r2(gc(31) + 0.5), face: 30 });
for (let x = 61; x <= 68; x++) put('fence_with_gate', x, 29, { face: 0 }); put('fence_with_gate', 60, 31, { face: 90 });
put('pig', 66, 31, { face: 250 }); put('goat', 68, 31, { face: 300 }); dec('rooster', 67, 31); put('hay_rack', 68, 30, { face: 90 }); put('hay_cart', 63, 28, { face: 0 }); dec('hay_bale', 65, 28);
/* the Inn's yard: the horse, a covered wagon, sacks */
put('horse_brown', 45, 66, { face: 90 }); dec('meshy_burlap_sack', 45, 68); put('covered_wagon', 45, 69, { face: 0 });
put('hitching_rail', 45, 65, { face: 0 }); put('water_trough', 46, 66, { face: 90 }); put('hay_rack', 46, 68, { face: 90 }); put('kennel', 44, 65, { face: 0 }); put('firewood_stack', 46, 70, { face: 0 }); put('axe_chopping_block', 45, 71); put('outhouse', 52, 71, { face: 0 });   // THE MODEL PASS: the rail the horse is tied to, its trough and rack, the dog's kennel, the Inn's firewood, the privy behind it
/* the gates: braziers and the two knights at the Drawbridge gate, a standing torch either side of the other three inside the wall, signposts */
put('brazier', 41, 70); put('brazier', 44, 70); put('signpost', 46, 24); put('signpost', 75, 46); put('signpost', 20, 46); put('signpost', 44, 61, {}, MK);
[[46, 23], [49, 23], [21, 46], [21, 49], [74, 46], [74, 49]].forEach(q => put('cave_torch', q[0], q[1]));
native('knight', 41, 71, 90); native('knight', 44, 71, 270);
put('milestone', 49, 24); put('milestone', 75, 49); put('milestone', 20, 49); put('firewood_stack', 20, 32, { face: 0 }); put('axe_chopping_block', 19, 32); put('firewood_stack', 74, 37, { face: 0 });   /* (11-22: was 76, 32, where the East Row gate's drum stands now) */   // THE MODEL PASS: a milestone inside each gate, the cottagers' wood
[[45, 30], [50, 30], [37, 31], [59, 31], [29, 30], [67, 30], [27, 46], [69, 46], [27, 61], [69, 61]].forEach((q, i) => tree(i % 2 ? 'tree_4' : 'tree_2', r2(5 + (i % 3) * 0.5), q[0], q[1], 0.6));
/* a plank bench on North Street, under the trees */
[[46, 29], [51, 29]].forEach(q => { const x = gc(q[0]), z = gc(q[1]) + 0.9; S.box(x, 0.42, z, 1.9, 0.07, 0.4, WOODK, SWT, SW); for (const s of [-1, 1]) S.box(x + s * 0.8, 0, z, 0.1, 0.42, 0.36, WOODK, SWT, SW); });
/* the kitchen gardens behind the north row's cottages, against the town wall: a bed of turned earth, two rows of cabbages */
ctx.HOUSES.forEach(h => { if (h.y0 !== 23 || (h.x1 - h.x0) < 3) return; const x = ctx.gx((h.x0 + h.x1) / 2), z = gc(22) + 0.2;
    S.box(x, 0, z, 6.0, 0.1, 2.0, 'dirt_2', 0x6a4a30, { gain: 1.2 }); for (const t of [-0.45, 0.45]) S.P.push({ s: 'dome', p: [x - 2.5, 0.1, z + t], r: 0.17, seg: 8, tint: 0x6a9a4a, n: 9, step: [0.62, 0, 0] }); });
/* THE MODEL LIST PASS: THE STREET LANTERNS. `meshy_hanging_lantern` was in the game all along (the first passes listed a street lantern
   as "needs a model"): each hangs from a drawn post and arm on a grass square beside its street; a lit core (`glow`) for the night. */
[[30, 25], [40, 25], [56, 25], [66, 25], [31, 64], [40, 64], [54, 64], [66, 64], [24, 34], [24, 40], [24, 55], [71, 34], [71, 40], [71, 55]].forEach(q => { const x = gc(q[0]), z = gc(q[1]);
    const f = q[1] < 48 ? 1 : -1; put('lantern_post', q[0], q[1], { face: f > 0 ? 0 : 180 }); S.cyl(gc(q[0]) + f * 0.234, 1.39, gc(q[1]), 0.1, 0.16, null, 0xffd890, { seg: 8, glow: 1 }); });   // the lit glass: the model has no light of its own, so a lit sleeve stands round its glass (1.39 to 1.55 m up, 0.234 m off the row's middle, 0.095 m in radius: measured in the file)   // THE MODEL PASS: the wish list's `lantern_post` (was the hanging lantern on a drawn post and arm)
/* the kitchen gardens' scarecrow and pumpkins; a dog and a cat in the streets */
put('beehive', 42, 22); put('beehive', 43, 22);   /* (11-20: off the wall stair's squares 32..39) */ dec('wheelbarrow', 45, 22); put('sunflowers', 55, 22); put('sunflowers', 65, 22);   // THE MODEL PASS
put('hw_scarecrow', 28, 22, { face: 180 }); dec('hw_pumpkin', 41, 22); dec('hw_pumpkin_2', 52, 22); dec('hw_pumpkin_3', 62, 22); dec('dog', 45, 64); dec('cat', 55, 25);
/* a torch either side of the three halls' doors (outside, on the front wall) */
[CHAPEL, INN, SMITHY].forEach(B => { for (const s of [-1, 1]) inside(B, 'wall_torch', r3(B.door.lx + s * (B.door.cw / 2 + 0.9)), r3(B.fd / 2 + 0.28), { face: 180, y: 2.1, floor: true }); });
ctx.arch.push({ k: 'arch', id: 'cam:village:street', x: 0, z: 0, rot: 0, y: 0, parts: S.P }); flushArch();
}
module.exports = { build };
