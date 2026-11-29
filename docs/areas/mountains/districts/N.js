/* THE MOUNTAINS · THE NORTH POLE VILLAGE (district N, 16 plots of room `site_prebuilt_northpole_plots`)
   One of the six district files of bake-mountains.js (THE DISTRICT FILES there; rules: docs/notes/areas-complexes.md "THE MOUNTAINS, THE DISTRICT FILES").
   One thread = this one file. Never edit bake-mountains.js, layout.json or another district's file without a note on the board (docs/notes/claims.md).
   After an edit: `node bake-mountains.js` (writes data.js between MOUNTAINS-BEGIN / END; `--dry-run` prints the counts only), then RULE #1.

   THE PLOTS (id, name, level; a level is 1.75 m; the plan's squares are layout.json, the tool's file):
     P00-00 The Drift (10)                   P01-00 The Pole (10)                    P02-00 The Workshop (10)
     P03-00 The Village, north (10)          P00-01 The Drift, south (10)            P01-01 The Village, west (10)
     P02-01 The Village (10)                 P03-01 The Village, east (10)           P00-02 The Frozen Lake, north (9)
     P01-02 The Frozen Lake, east (9)        P02-02 The Sleigh Road (9)              P03-02 The Sleigh Road, east (9)
     P00-03 The Frozen Lake, south (9)       P01-03 The Snowline, west (9)           P02-03 The Snowline (9)
     P03-03 The Snowline, east (9)

   WHAT STANDS HERE TODAY (seen on screen 11-16, the district thread's first look + the exteriors pass)
   - THE WORKSHOP (P02-00, walked into, door east): red boards on a stone foot, snow roof, white trim, lit windows, its board over the door, hearth, two work
     tables, gifts. Its hearth is the link `northpole_haunted` (ctx.anchor('hearth'))
   - 16 COTTAGES, each a walked-in building (COTTAGES below: one row a house; 7 x 7 m, a door, lit windows, a snow roof, lights along the front). Five wear a
     plain board (POST OFFICE, BAKERY, TOY SHOP, STABLE, COAL): plain labels, waiting for mondo's word.
   - THE INSIDES (build, "THE INSIDES"): every house is lit and furnished ON THE FIGHT'S SQUARES (pass 6: a blocker on a whole square's middle, the door's
     square + one more always free; the rule is written at `SQ`): eleven homes on two plans (a bed home, a table home; brick hearths with a real flame where
     the house has a chimney), the Post Office (the counter across the back, the sorting wall), the Bakery (oven, bread, till), the Toy Shop (two cabinets,
     toys), the Stable (a sleigh, straw), the Coal store (the heap, the scale). The Workshop: six benches in two lines down a centre aisle, the loft with the
     wrapping and its ladder (the yeti's line), the bell by the chimney (the gnome's line), tools, lamps
   - THE POLE (P01-00): a striped pole with a gilt ball on a stone ring, four lamps and two benches round it. The village tree, a fire, Santa Clause (P02-01),
     a gnome (P03-00), the yeti in the Drift (P00-00), all with their old lines
   - THE DRESSING (pass 3; build, "THE DRESSING"): 31 candy-striped lamp posts (`lampPost`, a look on a square's middle), lights strung from the square's four
     lamps to the tree, the well on the west lane, the shop fronts' freight, wood by the doors, a sleigh being loaded at the Workshop, the Coal store's heap,
     the yeti's stones and fire, a bench and a snowman at the lake, freight and a camp on the Sleigh Road, hares, crows, a dog
   - THE FROZEN LAKE: walked and skated on, a pipe grind rail round its north shore
   - Night sky, snow pines in the plan's tree squares (the tool's tree zones)

   - THE ATMOSPHERE (pass 4): a real flame (`hearth_fire`) in every hearth, braziers at the Pole, the lake, the Sleigh Road and the two south ways out

   - THE PEOPLE (pass 8, mondo "figure it out whatever fits"): `exports.encounters` = the roster's four `polar` units + the gnome (yeti common; Krampus,
     gnome uncommon; Santa Clause, the Ice Queen one of a kind), 3 to 5 walking. Standing: Santa Clause, the gnome, the yeti (old lines), the Ice Queen on
     the lake and Krampus by the Coal store (no lines). Chimneys smoke (`chimney_smoke`)
   - THE SIGNS (pass 8): `board()` = the words in a face per trade (WORKSHOP `xmas`, POST OFFICE `marc`, Bakery `pacifico`, TOY SHOP `bangers`, STABLE `rye`,
     COAL `stencil`), a white frame, snow on the top edge
   - THE OUTSIDE LAYERS (passes 7 + 8; `winter`, `dado`): belt board, drifts, icicles, sill snow, wood stacks, gutters + downpipes, a ridge board, shingled
     gables, a darker band of boards over the stone foot, a lantern by every door

   KNOWN MISSING OR WRONG
   - Nobody stands inside a house (Santa's old line: "The workshop is empty because everyone is on the list.")
   - The five boards (POST OFFICE, BAKERY, TOY SHOP, STABLE, COAL) are plain labels: waiting for mondo's word
   - The world plan's Ice Wall is still open with mondo: do not build it without his word
   - NOT A DISTRICT FILE'S TO FIX (the tool's or the engine's; asked of mondo 11-16): no falling snow, no sound bed and no aurora (the walked rooms have
     no hook for any of the three); the lake's ice reads like the snow at night (the tool's paint: `ice_1` beside `ice`); one tree-zone kind (`xmas_pine`)
     is a bright green summer tree; the zone pines' skirts are 4 m wide and blurred up close and one covers half the Sleigh Road's trail

   NEEDS A MODEL (nothing in the catalogue fits; no stand-in is placed)
   - a reindeer (the Stable has a horse in its yard), a standing penguin (the pack's is a swimmer), a mail box for outside the Post Office, a sled, an axe
     and a chopping block, a snow heap for the ground (the pack's snow pieces are roof sheets)

   THE TOOL'S, NOT YOURS (shared pieces that stand in this district)
   - The Pass Gate door `pass` (P03-01, east wall), the sleigh road's way out to Camelot (P03-03, south wall; link `northpole_camelot`), DOOR HQ's bay door (P01-03, south wall)
   - The heights, the paint, the tree zones, the sky, the edges

   THE HOOKS (export any of them; ctx is described in bake-mountains.js "THE DISTRICT FILES")
   - tailor(t)   before the trails are cut: t.set(plotId, lx, ly, ch) / t.get(plotId, lx, ly) change a square of YOUR plots (the letters: layout.json `legend`)
   - apply(ctx)  the standing things: buildings you walk into (ctx.building), anything that takes squares before the dressing
   - build(ctx)  the dressing: put (a blocker on a square's middle), dec (decor, jittered), tree, native, look (an `arch` parts list), feat (any terrain row)
   Squares are S(plotId, lx, ly), 0..11 in a plot, x east, y south. S() throws on a plot that is not this district's. Your own random stream: ctx.rnd.
   A blocker stands centred on a whole 3.5 m square (owner-rules.md); the tool throws on a piece in the rock or on a taken square. */
'use strict';

exports.apply = ctx => {
    const R = ctx, { put, dec, tree, native, building, look, flat, cabin, say, S, mx, mz, gx, gz, props, feat, cell, N, C, r2, U, WD, WD2, SHG, FLR, GLS, DOORWORDS } = ctx;
  /* THE WORKSHOP (walked into): red boards on a stone foot, a snow roof, lit windows; its door on the east side, off the village lane */
  const SHOP = BUILT.workshop = building('workshop', 'P02-00', [3, 3, 9, 8, 'E'], 5.25, { keyIn: WD, floorIn: 'wood_planks' }, (a, w, d, dr) => {
      a.shell(w, 5.25, d, WD, 0xb84438, dr, [3.5, 1.75]); a.box(0, 0, 0, w + 0.4, 0.9, d + 0.4, 'rocks_5', 0xa8a8b0, { faces: 'blr', top: false });
      a.box(0, 0, 0, w - 0.1, 0.16, d - 0.1, FLR, 0x8c7a62, { uv: [1.75, 1.75], glow: 0.7 });
      a.roof('gable', 0, 5.25, 0, w + 1.8, 3.8, d + 1.8, 'ice', 0xf4f8ff, { keyEnd: WD, tintEnd: 0xb84438 });
      for (const x of [-7, -3.6, 5.2, 8.2]) pane(a, x, 1.3, d / 2 + 0.08, 1.4, 1.7, false, 0x3f6b4a, ctx);
      for (const s of [-1, 1]) for (const z of [-6, 0, 6]) pane(a, z, 1.3, s * (w / 2 + 0.08), 1.4, 1.7, true, 0x3f6b4a, ctx);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) a.box(dr.lx + s * (dr.cw / 2 + 0.14), i * 0.5, d / 2 + 0.12, 0.26, 0.5, 0.26, 'marble_light', i % 2 ? TRIM : 0xc83030);   // candy posts at the door
      a.box(dr.lx, 2.5, d / 2 + 0.12, dr.cw + 0.8, 0.22, 0.26, 'marble_light', TRIM); a.box(dr.lx, 0, d / 2 + 0.7, dr.cw + 1.6, 0.14, 1.3, 'rocks_5', 0xb8b8c0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * w / 2, 0, sz * d / 2, 0.4, 5.25, 0.4, 'marble_light', TRIM);
      board(a, 'WORKSHOP', dr.lx, 3.15, d / 2 + 0.16, 7.0, 1.5, '#f6efd8', '#1f4a2a', 'xmas', null); bulbs(a, -w / 2 + 0.4, w / 2 - 0.4, 5.05, d / 2 + 0.16);
      a.box(w / 2 - 1.6, 5.25, -d / 2 + 1.2, 1.3, 5.2, 1.3, 'bricks_2', 0xb86a54, { roof: true });                       // the chimney over the hearth
      winter(a, w, 5.25, d, dr, false, WD2, 1); dado(a, w, d, dr, 0xb84438, WD2); hearth(a, w / 2 - 1.6, d, 5.25 - 0.36, 1.4, WD2); lit(a, w, 5.25, d, dr, WD, 0xd8b088, 0.9, ctx);   // the hearth inside (its fire: build), the lit inside
      /* THE LOFT (the yeti's line: "The loft is where the wrapping is kept. I am not allowed up the ladder."): a deck over the back left corner, a ladder, a rail */
      a.box(-5.1, 2.9, -6.85, 6.7, 0.18, 6.7, FLR, 0x8c7a62, { uv: [1.75, 1.75], glow: 0.7 }); for (const x of [-1.75, -5.25]) a.box(x, 0, -3.5, 0.24, 2.9, 0.24, WD2, 0x5a4030);   // (the posts on the squares' corners)
      a.box(-5.1, 3.9, -3.46, 6.7, 0.1, 0.1, WD2, 0x5a4030); for (let x = -8.3; x <= -1.75; x += 1.09) a.box(x, 3.08, -3.46, 0.08, 0.82, 0.08, WD2, 0x5a4030);
      for (const z of [-7.3, -6.8]) a.box(-1.62, 0, z, 0.07, 3.6, 0.07, WD2, 0x6a4a34); for (let y = 0.35; y < 3.5; y += 0.35) a.box(-1.62, y, -7.05, 0.05, 0.05, 0.5, WD2, 0x6a4a34);   // the ladder, on the deck's edge
      for (const z of [-6, 0, 6]) for (const x of [-4.4, 4.4]) lamp(a, x, 5.25 - 0.32, z); });                                      // the hearth inside, on the back wall
  onFloor(SHOP);
  SHOP.put('xmas_stocking', 6.5, -8.86, { y: 1.5, face: 180 }); SHOP.put('xmas_stocking_2', 7.8, -8.86, { y: 1.5, face: 180 }); SHOP.put('hearth_fire', SHOP.fw / 2 - 1.6, -SHOP.fd / 2 + 0.8, { w: 1.2, h: 1.05 }); SHOP.put('xmas_garland', 0, -10.12, { mount: 0, y: 5.3, face: 180 }); SHOP.put('xmas_wreath', 1.5, -10.12, { mount: 0, y: 4.5, face: 180 });   // (hung on the wall: see WALL() in build)
  R.anchor('hearth', { x: SHOP.at(SHOP.fw / 2 - 1.6, -SHOP.fd / 2 + 1.25)[0], z: SHOP.at(SHOP.fw / 2 - 1.6, -SHOP.fd / 2 + 1.25)[1], face: SHOP.face(180) });   // the fireplace: the link `northpole_haunted`
  /* THE COTTAGES (the exteriors pass, 11-16): the first look showed sixteen copies of one white town house prop, too wide for their squares. Each run of
     the plan's `B` squares is now a built house of its own you can walk into: [id, plot, lx, ly, front, wall tint, opts]. */
  COTTAGES.forEach(([id, plot, lx, ly, side, tint, q]) => { q = Object.assign({ h: 3.3, rh: 2.6, tint }, q);
      BUILT[id] = building(id, plot, [lx, ly, lx + 2, ly + 2, side], q.h, { keyIn: q.wood ? WD : 'urban:PlasterWallPainted1a', floorIn: 'wood_planks' }, (a, w, d, dr) => cottage(a, w, d, dr, q, ctx)); onFloor(BUILT[id]).q = q; R.count.cottages = (R.count.cottages || 0) + 1; });
};
/* THE VILLAGE'S PEOPLE (mondo 11-16: "Is there not already units tagged with North Pole or ice? yeti, Santa clause, etc figure it out whatever fits").
   The roster's `polar` biome (data.js RACE_PROFILES) is exactly four units: yeti, santa clause, ice queen, krampus; the gnome is the old room's third
   native. The yeti is the common walker (the drifts are its), Krampus and the gnome the uncommon, Santa Clause and the Ice Queen one of a kind.
   `spots: false`: the five who STAND in the village keep their own places and lines. No levels: THE NPC SPAWN SYSTEM (docs/notes/npc-system.md) sets those. */
exports.encounters = { list: [{ race: 'yeti', w: 7 }, { race: 'krampus', w: 2 }, { race: 'gnome', w: 2 }, { race: 'santa clause', w: 1 }, { race: 'ice queen', w: 1 }], walkers: [3, 5], spots: false };
exports.tailor = t => { t.set('P03-00', 7, 8, 's'); t.set('P03-00', 7, 9, 's'); };   // the plan's sixteenth house (P03-00 8,8) was cut off by one drift square: these two squares are its way in

/* ── a cottage's look. Parts frame: the house's middle, x along the front, +z out of the front. ── */
/* every prop of a walk-in is `floor: true` (the city's INTERIOR POLISH: without it a prop within a body's reach of a wall stands on the wall's TOP) */
const onFloor = B => { const p = B.put; B.put = (key, lx, lz, q) => p(key, lx, lz, Object.assign({ floor: true }, q || {})); return B; };
const BUILT = {};   // id -> the built house (its frame: x along the front, +z out of the front, the back wall at -3.5), for the insides
const TRIM = 0xf6f6f2, PANE = 0xffc070, BULBS = [0xff3828, 0x38d058, 0xffc030, 0x4890ff];
const pane = (a, x, y, z, w, h, ew, shut, ctx, inn) => {   // a lit window: a warm pane, a white frame and cross, shutters (ew: on a side wall; inn: seen from inside, the night in it)
    const B = (px, py, pz, bw, bh, bd, key, tint, q) => ew ? a.box(pz, py, px, bd, bh, bw, key, tint, q) : a.box(px, py, pz, bw, bh, bd, key, tint, q), o = (z < 0 ? -1 : 1) * (inn ? -1 : 1);
    B(x, y, z, w, h, 0.06, 'marble_light', inn ? 0x24344c : PANE, { glow: inn ? 0.5 : 1.0 }); B(x, y, z + o * 0.03, 0.07, h, 0.08, 'marble_light', TRIM); B(x, y + h / 2 - 0.035, z + o * 0.03, w, 0.07, 0.08, 'marble_light', TRIM);
    B(x, y - 0.1, z + o * 0.05, w + 0.3, 0.1, 0.16, 'marble_light', TRIM); B(x, y + h, z + o * 0.05, w + 0.3, 0.1, 0.16, 'marble_light', TRIM);
    if (!inn) { B(x, y, z + o * 0.1, w + 0.34, 0.07, 0.14, 'ice', 0xf4f8ff); B(x, y + h + 0.1, z + o * 0.06, w + 0.34, 0.05, 0.18, 'ice', 0xf4f8ff); }   // snow on the sill and the head
    if (shut != null) for (const s of [-1, 1]) B(x + s * (w / 2 + 0.2), y, z + o * 0.02, 0.34, h, 0.06, ctx.WD, shut); };
const bulbs = (a, x0, x1, y, z) => { const n = Math.max(2, Math.round((x1 - x0) / 0.7)); for (let i = 0; i <= n; i++) a.box(x0 + (x1 - x0) * i / n, y - (i % 2 ? 0.1 : 0), z, 0.13, 0.13, 0.13, 'marble_light', BULBS[i % 4], { glow: 1.6 }); };
const lamp = (a, x, top, z) => { a.box(x, top - 0.5, z, 0.03, 0.5, 0.03, 'marble_light', 0x2a2a2a); a.cyl(x, top - 0.52, z, 0.2, 0.05, 'marble_light', 0x2a2a2a, { seg: 8 }); a.cyl(x, top - 0.74, z, 0.11, 0.22, 'marble_light', 0xffb050, { seg: 10, glow: 1.2 }); a.cyl(x, top - 0.78, z, 0.13, 0.04, 'marble_light', 0x2a2a2a, { seg: 10 }); };
/* a hearth against the back wall (cx along it, k = its size): two piers, a head, a dark back, a shelf, the breast up to the ceiling. Its mouth is OPEN:
   the fire is the catalogue's `hearth_fire` (the battle's flame on three logs, a real light), put in by build at z -d/2 + 0.78 (nearer the wall it would stand on the wall: see WALL()) */
const hearth = (a, cx, d, top, k, WD2) => { const z0 = -d / 2 + 0.3, zc = z0 + 0.45 * k, B = 'bricks_2', T = 0xb86a54, g = { glow: 0.8 };
    for (const s of [-1, 1]) a.box(cx + s * 0.75 * k, 0, zc, 0.4 * k, 1.1 * k, 0.9 * k, B, T, g); a.box(cx, 1.1 * k, zc, 1.9 * k, 0.4 * k, 0.9 * k, B, T, g);
    a.box(cx, 0, z0 + 0.04, 1.1 * k, 1.1 * k, 0.06, B, 0x241a16, g); a.box(cx, 0.16, zc, 1.1 * k, 0.04, 0.9 * k, B, 0x4a3a34, g);
    a.box(cx, 1.5 * k, zc + 0.04, 2.2 * k, 0.14, 0.9 * k + 0.16, WD2, 0x6a4a34, { glow: 0.8, gain: 1.4 }); a.box(cx, 1.5 * k + 0.14, z0 + 0.2, 1.3 * k, top - 1.5 * k - 0.14, 0.4, B, T, g); };
/* the lit inside (the first look inside: a room with a lamp was as dark as the night outside; the walls a building draws take no light of their own):
   the four walls, the floor and the ceiling again, a hand inside the building's own, each with `glow` (a part with glow is drawn UNLIT at tint x glow: 0.8 is a lit room, 0.25 was darker than no glow at all) */
const lit = (a, w, h, d, dr, key, tint, g, ctx) => { const top = h - 0.36, i = 0.3, t = 0.04, q = { glow: g, gain: 1.7 }, x0 = dr.lx - dr.cw / 2, x1 = dr.lx + dr.cw / 2, e = w / 2 - i;   // (thin boxes: a `quad` there lost to the building's own wall)
    a.box(0, 0, -(d / 2 - i), w - 2 * i, top, t, key, tint, q); for (const s of [-1, 1]) a.box(s * (w / 2 - i), 0, 0, t, top, d - 2 * i, key, tint, q);
    a.box((-e + x0) / 2, 0, d / 2 - i, x0 + e, top, t, key, tint, q); a.box((x1 + e) / 2, 0, d / 2 - i, e - x1, top, t, key, tint, q); a.box(dr.lx, 2.2, d / 2 - i, dr.cw, top - 2.2, t, key, tint, q);
    a.box(0, top - 0.1, 0, w - 2 * i, 0.02, d - 2 * i, ctx.WD2, 0x8a6a48, { sides: false, top: false, under: true, glow: g * 0.75, gain: 1.6 }); };
/* THE SECOND LAYER outside (pass 7, 11-16; the city's F-detail.js for a snow village): a white belt board under the roof, snow drifted against the three
   walls without the door and beside the step, icicles along the eaves (`front`: the gable is over the door, so the eaves are the two sides), a wood stack */
const SNOWC = 0xf4f8ff, ICE = 0xdcecff;
const winter = (a, w, h, d, dr, front, WD2, wood) => {
    a.box(0, h - 0.18, 0, w + 0.14, 0.18, d + 0.14, 'marble_light', TRIM, { top: false });
    a.box(0, 0, -(d / 2 + 0.4), w + 1.3, 0.32, 0.6, 'ice', SNOWC); for (const s of [-1, 1]) a.box(s * (w / 2 + 0.4), 0, 0, 0.6, 0.32, d + 0.3, 'ice', SNOWC);
    { const x0 = dr.lx - dr.cw / 2 - 0.55, x1 = dr.lx + dr.cw / 2 + 0.55, e = w / 2 + 0.2; if (x0 + e > 0.4) a.box((x0 - e) / 2, 0, d / 2 + 0.3, x0 + e, 0.24, 0.5, 'ice', SNOWC); if (e - x1 > 0.4) a.box((x1 + e) / 2, 0, d / 2 + 0.3, e - x1, 0.24, 0.5, 'ice', SNOWC); }
    const L = i => 0.18 + 0.34 * (((i * 7919) % 13) / 13), ic = (x, z, i) => a.box(x, h - L(i) + 0.02, z, 0.05, L(i), 0.05, 'ice', ICE, { roof: true, glow: 0.7 });
    if (front) { for (const s of [-1, 1]) for (let i = 0, z = -d / 2 - 0.5; z <= d / 2 + 0.5; z += 0.45, i++) if (i % 5 !== 3) ic(s * (w / 2 + 0.74), z, i + (s > 0 ? 3 : 0)); }
    else for (const s of [-1, 1]) for (let i = 0, x = -w / 2 - 0.5; x <= w / 2 + 0.5; x += 0.45, i++) if (i % 5 !== 3) ic(x, s * (d / 2 + 0.74), i + (s > 0 ? 3 : 0));
    /* gutters under the eaves, a downpipe at the back corner, a ridge board with its two ends, a lantern by the door */
    const G = 'gunmetal', GT = 0x4a5058;
    if (front) { for (const s of [-1, 1]) { a.box(s * (w / 2 + 0.7), h - 0.06, 0, 0.12, 0.1, d + 1.5, G, GT, { roof: true }); a.box(s * (w / 2 + 0.06), 0.32, -d / 2 + 0.2, 0.09, h - 0.38, 0.09, G, GT); } }
    else { for (const s of [-1, 1]) a.box(0, h - 0.06, s * (d / 2 + 0.7), w + 1.5, 0.1, 0.12, G, GT, { roof: true }); for (const s of [-1, 1]) a.box(s * (w / 2 - 0.2), 0.32, -d / 2 - 0.06, 0.09, h - 0.38, 0.09, G, GT); }
    a.box(dr.lx + dr.cw / 2 + 0.5, 1.75, d / 2 + 0.16, 0.18, 0.26, 0.18, 'marble_light', 0xffb050, { glow: 1.3 }); a.box(dr.lx + dr.cw / 2 + 0.5, 2.01, d / 2 + 0.16, 0.24, 0.05, 0.24, G, GT); a.box(dr.lx + dr.cw / 2 + 0.5, 1.7, d / 2 + 0.1, 0.06, 0.05, 0.12, G, GT);
    if (wood) { const x = Math.sign(wood) * (w / 2 + 0.36); a.box(x, 0, -d / 2 + 1.5, 0.5, 0.95, 2.0, WD2, 0x8a6444, { gain: 1.4 }); a.box(x, 0.95, -d / 2 + 1.5, 0.62, 0.1, 2.1, 'ice', SNOWC); } };
/* a second sheet on the lower wall: a band of darker boards from the stone foot to the sills, proud of the wall, the door left open */
const dark = (t, k) => (Math.round(((t >> 16) & 255) * k) << 16) | (Math.round(((t >> 8) & 255) * k) << 8) | Math.round((t & 255) * k);
const dado = (a, w, d, dr, tint, WD2) => { const t = dark(tint, 0.68), q = { gain: 1.9 }, y = 0.8, hh = 0.22, e = 0.07;
    a.box(0, y, -(d / 2 + e / 2), w + 2 * e, hh, e, WD2, t, q); for (const s of [-1, 1]) a.box(s * (w / 2 + e / 2), y, 0, e, hh, d, WD2, t, q);
    const x0 = dr.lx - dr.cw / 2 - 0.22, x1 = dr.lx + dr.cw / 2 + 0.22, E = w / 2 + e; a.box((x0 - E) / 2, y, d / 2 + e / 2, x0 + E, hh, e, WD2, t, q); a.box((x1 + E) / 2, y, d / 2 + e / 2, E - x1, hh, e, WD2, t, q); };
/* a painted board: the words (THE SIGN FONTS: one face a trade), a white frame round it, snow lying on its top edge */
const board = (a, words, x, y, z, w, h, fg, bg, font, q) => { a.sign(words, x, y, z, w, h, fg, bg, font, q);
    const f = (px, py, bw, bh) => a.box(px, py, z - 0.02, bw, bh, 0.06, 'marble_light', TRIM, q || null); f(x, y - 0.07, w + 0.14, 0.07); f(x, y + h, w + 0.14, 0.07); for (const s of [-1, 1]) f(x + s * (w / 2 + 0.035), y, 0.07, h);
    a.box(x, y + h + 0.07, z, w + 0.2, 0.08, 0.16, 'ice', 0xf4f8ff, q || null); };
const cottage = (a, w, d, dr, q, ctx) => { const { WD, WD2, FLR } = ctx, h = q.h;
    a.shell(w, h, d, WD, q.tint, dr, [3.5, 1.75]); a.P.slice(-2).forEach(p => { p.gain = 1.7; });   // (gain: the boards' paint read as near black at night under the brown sheet)
    a.box(0, 0, 0, w + 0.4, 0.8, d + 0.4, 'rocks_5', 0xa8a8b0, { faces: 'blr', top: false });
    a.box(0, 0, 0, w - 0.1, 0.16, d - 0.1, FLR, 0x8c7a62, { uv: [1.75, 1.75], glow: 0.7 });
    if (q.wood) lit(a, w, h, d, dr, WD, 0xd8b088, 0.85, ctx); else lit(a, w, h, d, dr, 'urban:PlasterWallPainted1a', q.wall || 0xffe2b8, 0.85, ctx);
    if (q.inside) q.inside(a, w, d);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * w / 2, 0, sz * d / 2, 0.3, h, 0.3, 'marble_light', TRIM);
    if (q.front) a.roof('gable', 0, h, 0, d + 1.6, q.rh, w + 1.6, 'ice', 0xf4f8ff, { ry: 90, keyEnd: ctx.SHG, tintEnd: q.tint, gain: 1.9 });      // the gable over the door (shingles in the house's paint)
    else a.roof('gable', 0, h, 0, w + 1.6, q.rh, d + 1.6, 'ice', 0xf4f8ff, { keyEnd: ctx.SHG, tintEnd: q.tint, gain: 1.9 });                      // the eaves over the door
    dado(a, w, d, dr, q.tint, WD2); if (q.front) a.box(0, h + q.rh - 0.04, 0, 0.2, 0.16, d + 1.9, WD2, 0x4a3626, { roof: true }); else a.box(0, h + q.rh - 0.04, 0, w + 1.9, 0.16, 0.2, WD2, 0x4a3626, { roof: true });   // the ridge board
    /* the door: white posts and head, a step, the lights */
    for (const s of [-1, 1]) a.box(dr.lx + s * (dr.cw / 2 + 0.1), 0, d / 2 + 0.1, 0.2, 2.4, 0.2, 'marble_light', TRIM); a.box(dr.lx, 2.25, d / 2 + 0.1, dr.cw + 0.5, 0.2, 0.2, 'marble_light', TRIM);
    a.box(dr.lx, 0, d / 2 + 0.55, dr.cw + 0.9, 0.14, 1.0, 'rocks_5', 0xb8b8c0);
    bulbs(a, -w / 2 + 0.3, w / 2 - 0.3, Math.min(h - 0.12, 3.05), d / 2 + 0.14);
    /* the windows: one beside the door, one a side, one at the back */
    const wx = dr.lx < 0 ? w / 4 + 0.2 : -w / 4 - 0.2; pane(a, wx, 1.05, d / 2 + 0.08, 1.2, 1.3, false, q.shut, ctx);
    for (const s of [-1, 1]) pane(a, 0.4 * s, 1.05, s * (w / 2 + 0.08), 1.2, 1.3, true, q.shut, ctx);
    if (!q.chimney && !q.flue) { pane(a, 0, 1.05, -d / 2 - 0.08, 1.2, 1.3, false, q.shut, ctx); if (!q.inside) pane(a, 0, 1.05, -d / 2 + 0.35, 1.2, 1.3, false, null, ctx, true); }
    pane(a, wx, 1.05, d / 2 - 0.35, 1.2, 1.3, false, null, ctx, true); for (const s of [-1, 1]) pane(a, 0.4 * s, 1.05, s * (w / 2 - 0.35), 1.2, 1.3, true, null, ctx, true);
    if (q.front) a.box(0, h + 0.75, d / 2 + 0.84, 0.7, 0.7, 0.06, 'marble_light', PANE, { glow: 1.0, roof: true });                   // the loft's light in the gable
    if (q.chimney || q.flue) { const cx = q.chimney || q.flue; a.box(cx, 0, -d / 2 - 0.35, 1.3, h + q.rh + 0.7, 0.9, 'bricks_2', 0xb86a54, { roof: true }); a.box(cx, h + q.rh + 0.7, -d / 2 - 0.35, 1.5, 0.22, 1.1, 'ice', 0xf4f8ff, { roof: true });
        if (q.chimney) hearth(a, cx, d, h - 0.36, 1, WD2); }   // (`flue`: a chimney outside with no hearth inside: the Bakery's oven stands under it)
    lamp(a, 0, h - 0.32, 0.3);                                                                                                        // the lamp inside, hung from the ceiling
    if (q.coal) { a.dome(-1.75, 0.1, -1.75, 1.3, 0.95, 'obsidian', 0x3a3a40); }   // the heap
    winter(a, w, h, d, dr, !!q.front, WD2, q.chimney || 0);
    if (q.porch) { a.box(0, 0, d / 2 + 1.2, w, 0.16, 2.3, FLR, 0x8c7a62); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) a.box(s * (w / 2 - 0.2), i * 0.52, d / 2 + 2.15, 0.2, 0.52, 0.2, 'marble_light', i % 2 ? TRIM : 0xc83030);   // candy posts
        a.roof('shed', 0, 2.6, d / 2 + 1.25, w + 0.4, 0.6, 2.6, 'ice', 0xf4f8ff); }
    if (q.name) board(a, q.name, 0, q.front ? h - 0.12 : 2.5, d / 2 + (q.porch ? 2.5 : q.front ? 0.86 : 0.16), Math.min(w - 1.0, q.name.length * 0.5 + 1.6), 0.86, q.ink || '#f6efd8', q.board || '#7a1f1f', q.font || 'fell', (q.front || q.porch) ? { roof: true } : null); };
const RED = 0xb84438, GREEN = 0x3f6b4a, CREAM = 0xd8c8a8, BLUE = 0x5a7890, GINGER = 0x9a6238, PLUM = 0x7a4a6a, LOG = 0x7a5a40;
const COTTAGES = [
    /* the village square (P02-01), round the tree */
    ['post', 'P02-01', 2, 2, 'E', BLUE, { name: 'POST OFFICE', board: '#1f3a5a', font: 'marc', front: true, shut: 0xf6f6f2, inside: (a, w, d) => a.box(-0.65, 0, -d / 2 + 0.47, 3.6, 2.2, 0.4, 'urban:WoodGeneric1a', 0x9a7450, { glow: 0.85, gain: 1.5 }) }],   // (the sorting wall the mail boxes hang on)
    ['bakery', 'P02-01', 8, 3, 'W', GINGER, { name: 'Bakery', board: '#f6efd8', ink: '#7a2a1a', font: 'pacifico', flue: -1.75, porch: true, h: 3.5, shut: 0xf6f6f2 }],
    ['toys', 'P02-01', 3, 8, 'N', RED, { name: 'TOY SHOP', board: '#1f4a2a', ink: '#ffd84a', font: 'bangers', front: true, h: 3.6, rh: 3.0, shut: 0x3f6b4a }],
    ['square4', 'P02-01', 8, 8, 'N', GREEN, { chimney: -1.8, shut: 0xb84438 }],
    /* the west lane (P01-01), homes */
    ['west1', 'P01-01', 2, 2, 'E', CREAM, { chimney: 1.8, shut: 0xb84438 }],
    ['west2', 'P01-01', 8, 3, 'W', RED, { front: true, shut: 0xf6f6f2 }],
    ['west3', 'P01-01', 3, 8, 'N', GREEN, { front: true, h: 3.5, shut: 0xf6f6f2, porch: true }],
    ['west4', 'P01-01', 8, 8, 'N', PLUM, { chimney: 1.8, shut: 0xf6f6f2 }],
    /* the east lane (P03-01), by the Pass Gate */
    ['stable', 'P03-01', 2, 2, 'E', LOG, { name: 'STABLE', board: '#3a2a20', ink: '#e8d8b0', font: 'rye', front: true, h: 3.8, rh: 2.8, wood: true }],
    ['east2', 'P03-01', 8, 3, 'W', BLUE, { chimney: -1.8, shut: 0xf6f6f2 }],
    ['east3', 'P03-01', 3, 8, 'N', CREAM, { front: true, shut: 0x3f6b4a }],
    ['east4', 'P03-01', 8, 8, 'N', RED, { chimney: 1.8, shut: 0x3f6b4a, porch: true }],
    /* the north end (P03-00), under the rock */
    ['north1', 'P03-00', 2, 2, 'S', GREEN, { front: true, shut: 0xf6f6f2 }],
    ['north2', 'P03-00', 8, 3, 'W', GINGER, { chimney: 1.8, shut: 0xb84438 }],
    ['north3', 'P03-00', 8, 8, 'W', PLUM, { chimney: -1.8, shut: 0xf6f6f2 }],   // (the plan's sixteenth house: its two squares were cut off by one drift square until `tailor` opened it)
    ['coal', 'P03-00', 3, 8, 'N', 0x4a4a52, { name: 'COAL', board: '#1a1a1e', ink: '#d8d8d8', font: 'stencil', front: true, h: 3.0, rh: 2.4, wood: true, coal: true }],
];

exports.build = ctx => {
    const R = ctx, { put, dec, tree, native, building, look, flat, cabin, say, S, mx, mz, gx, gz, props, feat, cell, N, C, r2, U, WD, WD2, SHG, FLR, GLS, DOORWORDS } = ctx;
  /* ══ THE INSIDES (pass 2, 11-16). A house's frame: x along its front, +z out of the door, the back wall at z -3.5; `face` 180 looks out of the front, 0 at
     the back wall, 90 to +x, 270 to -x. A 7 m house has 6.4 m inside.
     A prop near a wall stood on the wall's top (seen 11-16: the mail boxes at y 6.7) until every inside prop got `floor: true` (onFloor). ══ */
  { const B = id => BUILT[id], T = 0.86, M = 1.75;
    /* A PROP'S `y` (three-renderer.js THE TIER HEIGHT, measured here 11-16): under 1 it is a lift over what is under the prop; from 1 up it is a height from
       the ROOM's floor, and the village stands 1.75 m over that, so UP(h) = h over a house's floor. A piece hung on a wall: WALL(h) (`mount: 0` = not the
       catalogue's own hanging height; every inside prop is `floor: true` through onFloor, so the wall beside it does not lift it). */
    const G = 1.9, UP = h => h < 1 ? h : r2(G + h), WALL = h => ({ mount: 0, y: UP(h) });
    /* THE SQUARES (pass 6, 11-16; the city's rule, F-inside.js): a house is 2 x 2 of the fight's 3.5 m squares, their middles at (+-1.75, +-1.75) in its
       frame: BL / BR at the back wall, FL (the door's square, always free) / FR at the front. A thing that BLOCKS (a bed, a table, a counter, an oven, a
       sofa, a wardrobe, a sleigh, the heap) stands on the MIDDLE of a whole square; what does nothing in a fight (a chair, a lamp, a rug, a sack, a tree
       in a corner, a small side table) stands OFF the middles; what hangs on a wall takes no square. Every house keeps FL + one more square free and
       joined edge to edge, so nobody is shut in. The hearth is a wall thing: its square stays free. */
    const SQ = { BL: [-M, -M], BR: [M, -M], FL: [-M, M], FR: [M, M] }, at = (h, sq, key, q) => h.put(key, SQ[sq][0], SQ[sq][1], q);
    const hearthSide = h => (h.q.chimney || 0);
    const xmas = (h, x, z) => { h.put('xmas_tree', x, z, { h: 1.7, floor: true }); h.put('xmas_gift', x - Math.sign(x) * 0.7, z - Math.sign(z) * 0.1, { face: 20 }); h.put('xmas_gift_3', x - Math.sign(x) * 0.2, z - Math.sign(z) * 0.7, { face: 70 }); };
    const smoke = (h, x, z, top) => h.put('chimney_smoke', x, z, { y: r2(1.75 + top), rise: 5 });   // (the catalogue's smoke, the Camelot pilot's piece; `y` = the chimney's top from the room's floor)
    const mantel = h => { const c = hearthSide(h); if (!c) return; smoke(h, c, -3.85, h.q.h + h.q.rh + 0.95); h.put('hearth_fire', c, -2.72, { w: 0.85, h: 0.75 }); h.put('xmas_stocking', c - 0.5, -2.2, { y: 1.05, face: 180 }); h.put('xmas_stocking_2', c + 0.5, -2.2, { y: 1.05, face: 180 }); h.put('xmas_garland', c, -2.18, { y: 1.66, face: 180 }); };
    /* a home with a bed. The bed on the back square away from the hearth. With the hearth on the left (or none) the wardrobe takes FR and BL + FL are the
       walk; with the hearth on the right the bed is on BL, so FR stays free (a wardrobe there would shut BR in) and an armchair sits in its corner */
    const bedHome = (h, tree) => { const c = hearthSide(h), s = c > 0 ? -1 : 1, back = s > 0 ? 'BR' : 'BL';
        at(h, back, 'psx_bed_1', { face: 180 }); h.put('psx_bedside_table_1', s * 0.45, -2.85, { face: 180 }); h.put('table_lamp', s * 0.45, -2.85, { y: 0.64 });
        if (s > 0) at(h, 'FR', 'psx_wardrobe_mp_1', { face: 270 }); else h.put('psx_armchair_1', 2.6, 2.55, { face: 315 });
        h.put('rug_round', -s * 0.9, 0.2); if (c) h.put('rocking_chair', c + s * 0.75, -1.0, { face: 0 }); else h.put('psx_armchair_1', -2.6, -2.55, { face: 135 });
        mantel(h); if (tree) xmas(h, s > 0 ? -2.6 : 2.6, s > 0 ? 0.3 : -0.2); h.put('xmas_wreath', s * 1.75, -3.12, Object.assign({ face: 180 }, WALL(2.0))); };
    /* a home with a table: the table on the back square away from the hearth, its chairs in the same square; a sofa on FR only where BR is not shut in by it */
    const tableHome = (h, tree) => { const c = hearthSide(h), s = c > 0 ? -1 : 1, back = s > 0 ? 'BR' : 'BL';
        at(h, back, 'psx_dinner_table_1'); h.put('psx_chair_mp_3', s * M, -0.72, { face: 0 }); h.put('psx_chair_mp_3', s * M, -2.78, { face: 180 });
        h.put('xmas_turkey', s * M, -1.75, { y: T }); h.put('xmas_punch', s * M - 0.45, -2.05, { y: T }); h.put('psx_glass_bottle_1', s * M + 0.5, -1.45, { y: T }); h.put('xmas_cocoa', s * M - 0.3, -1.3, { y: T }); h.put('xmas_cookies', s * M + 0.35, -2.1, { y: T });
        if (s > 0) at(h, 'FR', 'psx_sofa_1', { face: 270 }); else h.put('psx_armchair_1', 2.6, 2.55, { face: 315 });
        h.put('rug_round', -s * 0.7, 0.3); mantel(h); if (tree) xmas(h, s > 0 ? -2.6 : 2.6, s > 0 ? 0.3 : -0.2);
        h.put('psx_painting_1', -s * 3.12, 1.9, Object.assign({ face: s > 0 ? 90 : 270 }, WALL(1.7))); };
    bedHome(B('square4'), true); tableHome(B('west1'), true); bedHome(B('west2'), false); tableHome(B('west3'), false); bedHome(B('west4'), true);
    tableHome(B('east2'), false); bedHome(B('east3'), true); tableHome(B('east4'), true); bedHome(B('north1'), false); tableHome(B('north2'), true); bedHome(B('north3'), true);
    /* THE POST OFFICE: the counter across the two back squares, the sorting wall behind it; the two front squares are the public's */
    { const h = B('post'); at(h, 'BL', 'form_counter', { face: 180 }); at(h, 'BR', 'form_counter', { face: 180 }); h.put('mailbox_bank', -1.6, -2.58, { y: 0.9, face: 180 }); h.put('mailbox_bank', 0.3, -2.58, { y: 0.9, face: 180 });
      h.put('wall_clock', 2.3, -3.14, Object.assign({ face: 180 }, WALL(2.2))); h.put('notice_board', 3.1, 2.3, Object.assign({ face: 270 }, WALL(1.1)));
      h.put('meshy_burlap_sack', 2.75, 2.7); h.put('meshy_burlap_sack', 2.7, 0.55, { face: 80 }); h.put('meshy_burlap_sack', 2.2, 2.85, { face: 200 }); h.put('newspaper_bundles', -2.8, 0.5);
      h.put('xmas_gift_2', -2.7, -2.6); h.put('xmas_gift', 2.6, -2.6, { face: 40 }); h.put('xmas_gift_4', 1.9, -2.75); }
    /* THE BAKERY: the oven under the chimney on BL, the bread on BR, the till on a side table by the right wall; the two front squares are the shop */
    { const h = B('bakery'); smoke(h, h.q.flue, -3.85, h.q.h + h.q.rh + 0.95); at(h, 'BL', 'deck_oven', { face: 180 }); at(h, 'BR', 'bread_rack', { face: 180 }); h.put('psx_bedside_table_1', 2.75, 0.5, { face: 270 }); h.put('cash_register', 2.75, 0.5, { y: 0.64, face: 270 });
      h.put('psx_tv_table_1', 2.7, 2.6, { face: 270 }); h.put('xmas_carvery', 2.75, 2.2, { y: 0.74 }); h.put('xmas_cookies', 2.7, 2.6, { y: 0.74 }); h.put('xmas_gingerbread', 2.55, 2.9, { y: 0.74 }); 
      h.put('meshy_burlap_sack', -2.8, 0.5); h.put('meshy_burlap_sack', -2.75, -0.3, { face: 120 }); h.put('xmas_wreath', 1.75, -3.12, Object.assign({ face: 180 }, WALL(2.1))); h.put('wall_clock', -3.14, 2.4, Object.assign({ face: 90 }, WALL(2.1))); }
    /* THE TOY SHOP: a cabinet on each back square, the toys round the front squares' edges, the till on a side table */
    { const h = B('toys'); at(h, 'BL', 'psx_display_cabinet_mp_1', { face: 180 }); at(h, 'BR', 'psx_display_cabinet_mp_2', { face: 180 });
      h.put('decor_carousel_horse', 2.6, 2.6, { h: 0.95, face: 225 }); h.put('xmas_santa_2', -2.75, 0.5, { h: 1.0, face: 90 }); h.put('beach_ball', -0.6, -0.4); h.put('psx_lollipop_mp_1', 2.6, 0.35, { y: 0.64 }); h.put('psx_lollipop_mp_1_2', 2.9, 0.6, { y: 0.64 }); h.put('xmas_baubles', 0.9, -2.9); h.put('football', 0.1, -0.5); h.put('psx_bedside_table_1', 2.75, 0.5, { face: 270 }); h.put('cash_register', 2.75, 0.5, { y: 0.64, face: 270 });
      h.put('xmas_gift', -2.7, 2.7); h.put('xmas_gift_2', -2.75, 1.9, { face: 30 }); h.put('xmas_gift_3', -2.7, 2.7, { y: 0.49 }); h.put('xmas_gift_4', 0.2, -2.9, { face: 60 }); h.put('xmas_garland_2', 0, -3.12, Object.assign({ face: 180 }, WALL(2.3))); }
    /* THE STABLE: the sleigh on BR, the straw on BL (no reindeer in the catalogue: NEEDS A MODEL) */
    { const h = B('stable'); at(h, 'BR', 'sleigh', { face: 180 }); h.put('hw_straw', -M, -M - 0.36); h.put('hw_straw', -M, -M + 0.36); h.put('hw_straw', -M, -M, { y: 0.86 });
      h.put('wooden_bucket', -2.8, 0.5, { h: 0.34 }); h.put('broom', 2.9, 2.8); h.put('railway_lantern', -2.8, 2.8, { y: 0 }); h.put('meshy_burlap_sack', 2.7, 0.4); }
    /* THE COAL STORE: the heap on BL (its look; a ghost wall stops the walker), the scale on BR, sacks round the front */
    { const h = B('coal'); at(h, 'BR', 'platform_scale', { face: 180 }); h.put('meshy_burlap_sack', 2.75, 0.4); h.put('meshy_burlap_sack', 2.7, 2.75, { face: 70 }); h.put('meshy_burlap_sack', 2.1, 2.85, { face: 150 }); h.put('meshy_burlap_sack', -2.8, 0.45, { face: 30 });
      h.put('railway_lantern', -2.8, 2.8, { y: 0 }); h.put('wooden_bucket', 0.2, -0.4, { h: 0.34 });
      const a0 = h.at(-M - 0.7, -M), a1 = h.at(-M + 0.7, -M); R.feat({ k: 'wall', x0: a0[0], z0: a0[1], x1: a1[0], z1: a1[1], t: 1.6, h: 0.9, ghost: true, rail: false }); }
    /* THE WORKSHOP (5 x 6 squares, their middles at x -7 .. 7, z -8.75 .. 8.75): the aisle from the door down column 0, three benches a side on columns
       -3.5 and 3.5, the side aisles along the walls for the tools and the freight, the hearth's square and the door's square free */
    { const h = B('workshop'); smoke(h, h.fw / 2 - 1.6, -h.fd / 2 + 1.2, 10.5); for (const x of [-3.5, 3.5]) for (const z of [-1.75, 1.75, 5.25]) h.put('psx_table_large_3', x, z, { face: 90 });
      h.put('psx_hand_saw_1', -3.6, -1.1, { y: 0.91 }); h.put('psx_screwdriver_mp_1', -3.3, 1.2, { y: 0.91 }); h.put('psx_nails_1', -3.7, 1.9, { y: 0.91 }); h.put('psx_screwdriver_mp_2', 3.6, 5.2, { y: 0.91 }); h.put('psx_hand_saw_1', 3.3, -1.3, { y: 0.91, face: 70 }); h.put('xmas_baubles', 3.7, 1.3, { y: 0.91 }); h.put('xmas_hat', -3.3, 4.7, { y: 0.91 }); h.put('xmas_hammer', -3.5, -1.5, { y: 0.82 }); h.put('xmas_gingerbread', -3.8, -2.2, { y: 0.91 }); h.put('beach_ball', -3.5, 1.5, { y: 0.91 }); h.put('xmas_gift_3', -3.7, 2.2, { y: 0.91 }); h.put('xmas_hammer_2', -3.4, 5.6, { y: 0.82 }); h.put('xmas_cocoa', -3.8, 4.9, { y: 0.91 });
      h.put('football', 3.4, -2.1, { y: 0.91 }); h.put('xmas_gift_4', 3.6, -1.4, { y: 0.91 }); h.put('decor_carousel_horse', 3.5, 1.75, { y: 0.91, h: 0.7, face: 250 }); h.put('railway_lantern', 3.3, 4.9, { y: 0.91 }); h.put('xmas_gift_2', 3.6, 5.6, { y: 0.91, face: 30 });
      h.put('tool_chest', -7, 5.25, { face: 90 }); h.put('psx_wooden_crate_2', 7, 5.25); h.put('psx_wooden_crate_3', 7, 1.75, { face: 20 }); h.put('xmas_tree', 7, 8.75, { h: 3.2, floor: true }); h.put('xmas_gift_4', 5.9, 9.3, { face: 60 });
      h.put('tool_pegboard', -8.38, 0.5, Object.assign({ face: 90 }, WALL(1.2))); h.put('tool_pegboard', -8.38, 3.0, Object.assign({ face: 90 }, WALL(1.2))); h.put('ships_bell', 4.6, -10.1, Object.assign({ face: 180 }, WALL(3.0)));
      h.put('cardboard_boxes', -7.9, 8.9); h.put('cardboard_box', -6.2, 9.5, { face: 40 }); h.put('sea_chest', 8.0, -3.5, { face: 270 });
      h.put('xmas_gift', -7.9, -9.4); h.put('xmas_gift_2', -5.6, -9.5, { face: 30 }); h.put('xmas_gift_3', -7.9, -6.9);                                    // under the loft
      h.put('xmas_gift', -7.6, -9.2, { y: UP(3.08) }); h.put('xmas_gift_2', -6.4, -9.4, { y: UP(3.08), face: 30 }); h.put('xmas_gift', -5.0, -9.3, { y: UP(3.08), face: 60 }); h.put('xmas_gift_4', -7.8, -7.6, { y: UP(3.08) }); h.put('cardboard_boxes', -3.6, -9.2, { y: UP(3.08) });
      h.put('cardboard_box', -7.6, -6.0, { y: UP(3.08), face: 40 }); h.put('xmas_gift_3', -6.4, -9.4, { y: UP(3.56) }); h.put('xmas_garland_2', -5.2, -10.12, Object.assign({ face: 180 }, WALL(4.3))); }
  }

  /* THE POLE (the landmark): a striped pole on a cairn */
  { const q = S('P01-00', 7, 6); look('thepole', mx(q[0]), mz(q[1]), a => { a.cyl(0, 0, 0, 1.5, 0.5, 'rocks_5', 0xa8a8b0, { seg: 12 }); a.cyl(0, 0.5, 0, 1.1, 0.3, 'ice', 0xf4f8ff, { seg: 12 });
        for (let i = 0; i < 8; i++) a.cyl(0, 0.8 + i * 0.8, 0, 0.32, 0.8, 'marble_light', i % 2 ? 0xf4f4f4 : 0xc83030, { seg: 10 }); a.cyl(0, 7.2, 0, 0.42, 0.12, 'marble_light', 0xf4f4f4, { seg: 10 }); a.dome(0, 7.32, 0, 0.55, 0.55, 'gold_2', 0xffe9a0, { glow: 0.25 }); });
    R.taken.add(q[0] + ':' + q[1]);
    put('P01-00', 'signpost', 5, 8, { face: 200 }); dec('P01-00', 'xmas_gift_3', 8, 5); }
  /* THE VILLAGE: the tree on the square, the fire, the snowmen, the presents */
  put('P02-01', 'xmas_tree', 5, 5, { h: 4.6, floor: true }); dec('P02-01', 'xmas_gift', 6, 6); dec('P02-01', 'xmas_gift_2', 4, 6); dec('P02-01', 'xmas_gift_3', 6, 4); dec('P02-01', 'xmas_gift_4', 4, 4);
  put('P02-01', 'park_bench', 3, 5, { face: 90 }); put('P02-01', 'campfire', 7, 6); native('P02-01', 'santa clause', 5, 7, 180, say('pole', 'santa clause'));
  put('P01-01', 'xmas_snowman', 5, 4); put('P01-01', 'xmas_tree_plain', 7, 5, { h: 4.2, floor: true }); dec('P01-01', 'xmas_gift_2', 6, 6); put('P01-01', 'xmas_snowman_3', 4, 6);
  put('P03-01', 'xmas_snowman_2', 5, 4); put('P03-01', 'xmas_tree_plain', 4, 6, { h: 4.2, floor: true }); dec('P03-01', 'xmas_gift_4', 6, 5); put('P03-01', 'signpost', 9, 5, { face: 90 });
  put('P03-00', 'xmas_tree', 5, 5, { h: 3.6, floor: true }); native('P03-00', 'gnome', 3, 5, 270, say('pole', 'gnome')); dec('P03-00', 'xmas_gift', 6, 4); dec('P03-00', 'cardboard_boxes', 6, 6);
  /* THE DRIFT: the yeti's end of the valley */
  native('P00-00', 'yeti', 5, 7, 90, say('pole', 'yeti')); put('P00-00', 'xmas_snowman', 4, 6); dec('P00-00', 'sea_chest', 6, 8); tree('P00-01', 'xmas_snow_pine', 6.5, 5, 5); put('P00-01', 'fallen_log', 6, 6);
  /* THE SLEIGH ROAD and THE SNOWLINE */
  put('P02-02', 'sleigh', 5, 5, { face: 90 }); put('P02-02', 'sleigh', 6, 7, { face: 60 }); dec('P02-02', 'xmas_gift', 4, 6); put('P03-02', 'signpost', 6, 6, { face: 0 }); put('P03-02', 'campfire', 5, 7);
  put('P01-03', 'xmas_snowman_2', 6, 5); tree('P02-03', 'xmas_snow_pine_2', 6, 4, 6); put('P03-03', 'xmas_tree_plain', 7, 6, { h: 3.8, floor: true }); dec('P03-03', 'xmas_gift_3', 6, 7); put('P02-03', 'fallen_log', 5, 7);
  /* THE FROZEN LAKE: you walk (and skate) on it; a pipe rail round the north shore to grind */
  { const q = S('P00-02', 9, 6); R.feat({ k: 'rail', arc: { x: mx(q[0]), z: mz(q[1]), r: 24, a0: 300, a1: 60 }, model: 'pipe', block: false }); }
  dec('P00-03', 'cave_stone', 4, 5); dec('P01-02', 'stump', 6, 5);

  /* ══ THE DRESSING (pass 3, 11-16): the lanes' lamps, the shop fronts, the yards, the lake's edge, the road. Blockers stand on a square's middle (put,
     lampPost); the small things lie off it (dec). The two-wide trails (`o`) and the squares in front of doors stay clear. ══ */
  { const lampPost = (id, lx, ly, turn) => { const q = S(id, lx, ly), k = q[0] + ':' + q[1]; if (!R.open(q[0], q[1]) || R.cell[q[1]][q[0]] === 'B' || R.taken.has(k)) throw new Error('lamp post on a square that is not free: ' + id + ' ' + lx + ',' + ly);
        R.taken.add(k); const sx = turn ? -1 : 1;
        look('lamp:' + id + ':' + lx + ':' + ly, mx(q[0]), mz(q[1]), a => { a.cyl(0, 0, 0, 0.17, 0.3, 'rocks_5', 0xa8a8b0, { seg: 8 }); for (let i = 0; i < 6; i++) a.cyl(0, 0.3 + i * 0.45, 0, 0.07, 0.45, 'marble_light', i % 2 ? 0xf4f4f4 : 0xc83030, { seg: 8 });
            a.box(sx * 0.25, 2.95, 0, 0.62, 0.06, 0.06, 'marble_light', 0x2a2a2a); a.box(sx * 0.5, 2.55, 0, 0.26, 0.36, 0.26, 'marble_light', 0xffb050, { glow: 1.3 }); a.box(sx * 0.5, 2.91, 0, 0.36, 0.06, 0.36, 'marble_light', 0x2a2a2a); a.box(sx * 0.5, 2.97, 0, 0.32, 0.06, 0.32, 'ice', 0xf4f8ff); }); };
    /* THE SQUARE (P02-01): a lamp at each corner, lights strung from them to the tree, benches, the shop fronts */
    for (const [lx, ly, t] of [[1, 1, 0], [9, 1, 1], [1, 7, 0], [9, 7, 1]]) lampPost('P02-01', lx, ly, t);
    { const c = S('P02-01', 5, 5); look('square:strings', mx(c[0]), mz(c[1]), a => { for (const [lx, ly, t] of [[1, 1, 0], [9, 1, 1], [1, 7, 0], [9, 7, 1]]) { const ex = (lx - 5) * C + (t ? -0.5 : 0.5), ez = (ly - 5) * C, n = Math.round(Math.hypot(ex, ez) / 0.8);
            for (let i = 2; i < n; i++) { const u = i / n; a.box(ex * u, 4.3 + (2.62 - 4.3) * u - 0.9 * Math.sin(Math.PI * u), ez * u, 0.12, 0.12, 0.12, 'marble_light', BULBS[i % 4], { glow: 1.6 }); } } }); }
    put('P02-01', 'park_bench', 7, 4, { face: 270 }); put('P02-01', 'park_bench', 5, 3, { face: 180 }); dec('P02-01', 'xmas_gift_2', 6, 5); dec('P02-01', 'xmas_gift_3', 4, 5);
    dec('P02-01', 'meshy_burlap_sack', 4, 4); dec('P02-01', 'newspaper_bundles', 4, 1); put('P02-01', 'psx_wooden_crate_2', 10, 3); put('P02-01', 'psx_wooden_crate_6', 10, 4); dec('P02-01', 'meshy_burlap_sack', 10, 5);
    dec('P02-01', 'decor_carousel_horse', 2, 8, { h: 1.3 }); put('P02-01', 'xmas_snowman_3', 7, 8); dec('P02-01', 'xmas_gift_4', 6, 8); dec('P02-01', 'stump', 6, 9); dec('P02-01', 'rabbit', 2, 6);
    /* THE WEST LANE (P01-01): the well, a dog, the wood for the fires */
    for (const [lx, ly, t] of [[4, 1, 0], [9, 2, 1], [2, 4, 0], [8, 7, 1]]) lampPost('P01-01', lx, ly, t);
    put('P01-01', 'ancient_well', 5, 5); dec('P01-01', 'wooden_bucket', 6, 5, { h: 0.34 }); dec('P01-01', 'dog', 4, 3); put('P01-01', 'fallen_log', 10, 3, { face: 90 }); dec('P01-01', 'stump', 10, 4); put('P01-01', 'park_bench', 7, 3, { face: 180 });
    dec('P01-01', 'rabbit', 6, 1); dec('P01-01', 'psx_wooden_crate_1', 5, 8); dec('P01-01', 'xmas_gift', 7, 8);
    /* THE EAST LANE (P03-01): the Stable's yard, the last lamp before the Pass Gate */
    for (const [lx, ly, t] of [[8, 2, 1], [2, 5, 0], [10, 4, 1], [7, 7, 0]]) lampPost('P03-01', lx, ly, t);
    put('P03-01', 'hw_straw', 2, 4); dec('P03-01', 'wooden_bucket', 3, 4, { h: 0.34 }); put('P03-01', 'sleigh', 6, 2, { face: 90 }); dec('P03-01', 'hw_straw_2', 4, 4); put('P03-01', 'park_bench', 7, 5, { face: 270 }); dec('P03-01', 'rabbit', 6, 8); put('P03-01', 'fallen_log', 5, 9);
    /* THE NORTH END (P03-00): the Coal store's yard in the nook, wood by the doors */
    for (const [lx, ly, t] of [[1, 4, 0], [7, 5, 1], [6, 2, 1]]) lampPost('P03-00', lx, ly, t);
    { const q = S('P03-00', 5, 8); look('coal:yard', mx(q[0]), mz(q[1]), a => { a.dome(0, 0, 0, 1.35, 0.95, 'obsidian', 0x3a3a40); a.dome(0.9, 0, 0.9, 0.6, 0.4, 'obsidian', 0x3a3a40); }); R.taken.add(q[0] + ':' + q[1]); }
    put('P03-00', 'psx_wooden_crate_2', 2, 8); dec('P03-00', 'meshy_burlap_sack', 6, 8); dec('P03-00', 'meshy_burlap_sack', 5, 9); put('P03-00', 'fallen_log', 1, 3, { face: 90 }); dec('P03-00', 'stump', 0, 4); dec('P03-00', 'crow', 6, 7); dec('P03-00', 'xmas_gift_2', 4, 6);
    /* THE WORKSHOP'S YARD (P02-00): a lamp each side of the door, a sleigh being loaded, the crates */
    lampPost('P02-00', 9, 3, 1); lampPost('P02-00', 9, 6, 1); put('P02-00', 'sleigh', 9, 2, { face: 200 }); dec('P02-00', 'xmas_gift', 8, 2); dec('P02-00', 'xmas_gift_2', 7, 2); dec('P02-00', 'xmas_gift_4', 8, 1);
    put('P02-00', 'psx_wooden_crate_3', 10, 3); dec('P02-00', 'cardboard_boxes', 10, 4); put('P02-00', 'psx_wooden_crate_6', 10, 5); put('P02-00', 'xmas_tree_plain', 6, 1, { h: 4.0, floor: true });
    /* THE POLE (P01-00): four lamps round it, benches to look at it from */
    for (const [lx, ly, t] of [[5, 4, 0], [9, 4, 1], [4, 7, 0], [9, 8, 1]]) lampPost('P01-00', lx, ly, t);
    put('P01-00', 'park_bench', 7, 3, { face: 180 }); put('P01-00', 'park_bench', 10, 6, { face: 270 }); dec('P01-00', 'xmas_gift', 6, 7); dec('P01-00', 'xmas_gift_4', 8, 7); put('P01-00', 'xmas_snowman', 6, 8);
    /* THE DRIFT (P00-00, P00-01): the yeti's end: stones, a fire, what the snow left */
    put('P00-00', 'hw_stone_3', 3, 6); dec('P00-00', 'hw_stone', 3, 8); dec('P00-00', 'psxg_rock_1', 4, 5); put('P00-00', 'fallen_log', 6, 5); put('P00-00', 'campfire', 6, 7); dec('P00-00', 'stump', 7, 8); dec('P00-00', 'crow', 5, 9);
    lampPost('P00-01', 8, 4, 1); dec('P00-01', 'stump', 4, 5); dec('P00-01', 'rabbit', 7, 7); dec('P00-01', 'psxg_rock_2', 5, 3); dec('P00-01', 'hw_stone_2', 7, 4);
    /* THE FROZEN LAKE: a snowman on the ice, a bench and a lamp at the east edge, stumps to sit on */
    put('P00-02', 'xmas_snowman_2', 5, 4); dec('P00-02', 'stump', 3, 3); dec('P00-02', 'stump', 4, 3); lampPost('P01-02', 9, 4, 1); put('P01-02', 'park_bench', 9, 6, { face: 270 }); dec('P01-02', 'xmas_gift_3', 8, 6);
    put('P00-03', 'xmas_snowman', 3, 4); dec('P00-03', 'stump', 6, 6); lampPost('P00-03', 8, 5, 1); dec('P00-03', 'rabbit', 5, 7);
    /* THE SLEIGH ROAD (P02-02, P03-02): freight for the sleighs, a camp at the turn */
    lampPost('P02-02', 3, 5, 0); lampPost('P02-02', 7, 6, 1); put('P02-02', 'psx_wooden_crate_2', 4, 4); dec('P02-02', 'cardboard_boxes', 6, 4); put('P02-02', 'signpost', 5, 8, { face: 180 });   // (4,7 stood inside the skirt of a tree-zone pine) dec('P02-02', 'meshy_burlap_sack', 3, 6); dec('P02-02', 'xmas_gift_2', 6, 6);
    lampPost('P03-02', 8, 6, 1); put('P03-02', 'fallen_log', 7, 7); dec('P03-02', 'stump', 4, 7); put('P03-02', 'sleigh', 7, 8, { face: 200 }); dec('P03-02', 'xmas_gift', 6, 8);
    /* THE SNOWLINE (P01-03, P02-03, P03-03): the last lamps before the ways out */
    lampPost('P01-03', 4, 6, 0); lampPost('P01-03', 8, 4, 1); dec('P01-03', 'xmas_gift_3', 5, 4); put('P01-03', 'signpost', 7, 6, { face: 180 });
    lampPost('P02-03', 2, 7, 0); put('P02-03', 'xmas_snowman', 6, 6); dec('P02-03', 'stump', 3, 8); dec('P02-03', 'rabbit', 5, 6);
    lampPost('P03-03', 9, 7, 1); lampPost('P03-03', 5, 6, 0); put('P03-03', 'signpost', 8, 8, { face: 180 }); put('P03-03', 'xmas_snowman_3', 6, 9); put('P03-03', 'fallen_log', 8, 6);
    /* ── THE ATMOSPHERE (pass 4): warm light in the cold. Braziers (real lights) where people would stand at night ── */
    put('P01-00', 'brazier', 6, 6); put('P01-00', 'brazier', 8, 6); put('P01-02', 'brazier', 8, 5); put('P02-02', 'brazier', 7, 5); put('P01-03', 'brazier', 6, 4); put('P03-03', 'brazier', 7, 8);
    /* ── THE TWO WHO WERE MISSING (pass 8): the Ice Queen out on her lake, Krampus at the Coal store's door. No lines: nobody wrote them any (a native
       without a line walks). All five stand since THE CROWD CAP no longer halves a plot-built outdoor area (data.js HQ_CROWD_RULES.areaMax, mondo 11-16) ── */
    native('P03-00', 'krampus', 6, 6, 200);     native('P00-02', 'ice queen', 7, 4, 90);
    /* ── THE MODEL LIST FIRST (pass 9, mondo 11-16: "look at the model list right now to see what else they could add"). What the list had that this
       file had not used: the Ocean pack's seals (the ice), the wolf (the drifts), the horse (the Stable had no animal), the Playground
       pack's slide and swing, the Christmas file's star (no catalogue row until now), the pack's feast food, the PSX pack's tools ── */
    put('P03-01', 'horse_brown', 5, 3, { face: 200 });                                                                                     // the Stable's yard
    dec('P00-02', 'ocean_seal_resting', 6, 5); dec('P00-03', 'ocean_seal_resting', 4, 6); dec('P01-02', 'ocean_seal_resting', 4, 4);      // hauled out on the ice
    /* (the Ocean pack's penguin is a swimmer: stood on the ice it lies flat, a black smear, seen 11-16. Not placed) */
    dec('P00-00', 'wolf', 5, 6); dec('P00-01', 'wolf', 6, 4); dec('P02-03', 'wolf', 4, 7); dec('P03-02', 'wolf', 6, 8);
    put('P01-01', 'play_slide', 6, 7); put('P01-01', 'play_swing', 4, 7, { face: 90 });                                                    // the west lane's playground
    { const q = S('P01-00', 7, 6); props.push({ key: 'xmas_star', x: mx(q[0]), z: mz(q[1]), y: r2(1.75 + 7.95), h: 1.0, floor: true }); }   // the star on the Pole
    /* (the Christmas file's `Snow.*` pieces are the snow sheets of its house's roof: on the ground they are flat tilted slabs, seen 11-16. Not placed, no row) */
  }
  picture(ctx);
};

/* ══ THE PICTURE (2026-11-29, mondo: three screenshots, "the first one would be the north pole ... bring these images to life inside the game ... so that when it
   comes time to make cutscenes, these locations are already in the game and ready"). His picture: a snowed-in town at night, an ice castle on a hill behind
   it, ONE ENORMOUS WHITE TREE standing over the castle, slender beaded spires on the ridge to the left, flying saucers in a deep blue sky.
   All of it stands PAST THE VILLAGE'S NORTH LINE (nothing is walked, nothing in the village moved): it is the village's skyline, seen from every lane and
   best from the Snowline and the Sleigh Road looking north (the cutscene's view: stand at x 45, z 78, look north, a little up).
     THE HILL       a snow dome 50 m north of the line, the castle's ground
     THE CASTLE     pale ice-blue stone: a round curtain wall with eight towers, a keep with a great tower and four turrets, lit windows, a gate to the south
     THE SPIRES     five thin beaded needles on the ridge west of the castle
     THE WORLD TREE the tree kind `world_tree` (bake-trees.py --world-tree) behind the castle, its crown wider than the whole castle hill
     THE SAUCERS    the game's own saucer (`saucer_big`) seven times, far and near, each with a slow ring of lights (`saucer_lights`)
   A row here is drawn only (an `arch` look, a tree, props hung in the air): no walker reaches it. */
function picture(ctx) {
    const { sheet, ARCH, props, feat, r2 } = ctx;
    const STONE = 'marble_light', WALL = 0xc4d8f6, PALE = 0xe2eeff, ROOF = 0x6f9be0, DEEP = 0x4f78c8, WARM = 0xffc070, SNOW = 0xf4f8ff;
    const CX = 24, CZ = -134;                                                              // the castle's middle, room metres (the north line is z -84)
    /* THE HILL */
    { const a = sheet(); a.dome(0, 0, 0, 52, 14, 'ice', SNOW, { rz: 44, uv: 7 }); a.dome(-46, 0, 10, 30, 8, 'ice', SNOW, { rz: 24, uv: 7 }); a.dome(44, 0, 14, 26, 6, 'ice', SNOW, { rz: 22, uv: 7 });
      ARCH.push({ k: 'arch', id: 'np:picture:hill', x: CX, z: CZ, rot: 0, y: -0.6, parts: a.P }); }
    /* THE CASTLE */
    { const a = sheet(), Y = 12.2;
      a.cyl(0, Y - 3.4, 0, 25, 3.6, 'rocks_5', 0xb4c6e4, { seg: 28, uv: 3.5 });                                                    // the rock it stands on
      a.cyl(0, Y, 0, 22, 7.5, STONE, WALL, { seg: 28, ri: 20.8, uv: 3.5, glow: 0.22 });                                             // the curtain wall
      a.cyl(0, Y + 7.5, 0, 22.3, 0.9, STONE, PALE, { seg: 28, ri: 20.5, uv: 3.5, glow: 0.3 });                                      // its walk
      a.cyl(0, Y, 0, 2.7, 12.5, STONE, PALE, { seg: 10, uv: 3.5, glow: 0.25, ring: { n: 8, r: 22, a0: 22.5 } });                    // eight wall towers
      a.cyl(0, Y + 12.5, 0, 3.3, 6.5, 'ice', ROOF, { seg: 10, r2: 0, glow: 0.2, ring: { n: 8, r: 22, a0: 22.5 } });
      a.box(0, Y + 6.2, 2.75, 0.7, 1.5, 0.12, STONE, WARM, { glow: 1.0, ring: { n: 8, r: 22, a0: 22.5 } });                          // a lit slit in each
      a.box(0, Y, 20.5, 9, 11, 5, STONE, PALE, { uv: 3.5, glow: 0.25 }); a.roof('gable', 0, Y + 11, 20.5, 9.6, 4.5, 5.6, 'ice', ROOF, { glow: 0.2 });   // the gatehouse, south
      a.box(0, Y, 23.05, 3.6, 5.2, 0.12, 'obsidian', 0x101826); a.box(0, Y + 7, 23.05, 1.2, 1.8, 0.12, STONE, WARM, { glow: 1.0 });
      a.box(0, Y, -1, 15, 15, 13, STONE, WALL, { uv: 3.5, glow: 0.24 }); a.roof('hip', 0, Y + 15, -1, 16.4, 8, 14.4, 'ice', ROOF, { glow: 0.2 });       // the keep
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { a.cyl(sx * 7.5, Y, -1 + sz * 6.5, 2.1, 24, STONE, PALE, { seg: 10, uv: 3.5, glow: 0.25 }); a.cyl(sx * 7.5, Y + 24, -1 + sz * 6.5, 2.7, 8, 'ice', DEEP, { seg: 10, r2: 0, glow: 0.2 }); }
      a.cyl(3.5, Y, -4.5, 4.3, 33, STONE, PALE, { seg: 12, uv: 3.5, glow: 0.26 }); a.cyl(3.5, Y + 33, -4.5, 5.2, 1.2, STONE, PALE, { seg: 12, glow: 0.3 });   // the great tower
      a.cyl(3.5, Y + 34.2, -4.5, 4.9, 13, 'ice', ROOF, { seg: 12, r2: 0, glow: 0.2 });
      for (let i = 0; i < 4; i++) a.box(-5.25 + i * 3.5, Y + 4.5, 5.56, 1.1, 2.4, 0.12, STONE, WARM, { glow: 1.0 });                // the keep's windows, south
      for (let i = 0; i < 4; i++) a.box(-5.25 + i * 3.5, Y + 9.6, 5.56, 1.1, 2.4, 0.12, STONE, WARM, { glow: 1.0 });
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) a.box(sx * 7.56, Y + 7, -4.5 + i * 3.5, 0.12, 2.4, 1.1, STONE, WARM, { glow: 1.0 });
      for (const h of [14, 20, 26]) a.box(3.5, Y + h, -0.14, 1.0, 2.0, 0.12, STONE, WARM, { glow: 1.0 });                            // the great tower's, one over another
      a.box(-13, Y, 8, 7, 8, 9, STONE, WALL, { uv: 3.5, glow: 0.24 }); a.roof('gable', -13, Y + 8, 8, 7.8, 4, 9.8, 'ice', DEEP, { glow: 0.2 });         // a hall and a chapel in the ward
      a.box(12.5, Y, 9, 6, 6.5, 11, STONE, WALL, { uv: 3.5, glow: 0.24 }); a.roof('gable', 12.5, Y + 6.5, 9, 6.8, 3.6, 11.8, 'ice', ROOF, { glow: 0.2 });
      for (const z of [5, 8, 11]) { a.box(-9.44, Y + 3, z, 0.12, 2.0, 0.9, STONE, WARM, { glow: 1.0 }); a.box(9.44, Y + 2.6, z + 1, 0.12, 1.8, 0.9, STONE, WARM, { glow: 1.0 }); }
      ARCH.push({ k: 'arch', id: 'np:picture:castle', x: CX, z: CZ, rot: 0, y: -0.6, parts: a.P }); }
    /* THE SPIRES on the west ridge: thin needles, each with three beads and a point */
    { const a = sheet();
      [[-58, 6, 34], [-50, -2, 40], [-43, 8, 30], [-36, -6, 37], [-66, -4, 28]].forEach(([x, z, h], i) => {
          a.cyl(x, 5, z, 1.5, 3, 'rocks_5', 0xb4c6e4, { seg: 8 }); a.cyl(x, 8, z, 0.85, h, STONE, PALE, { seg: 8, r2: 0.45, glow: 0.3 });
          for (const t of [0.42, 0.62, 0.8]) a.cyl(x, 8 + h * t, z, 1.5 - t * 0.6, 0.9, STONE, i % 2 ? 0xa8c8ff : 0xbfe8e0, { seg: 8, glow: 0.55 });
          a.cyl(x, 8 + h, z, 0.75, 5, 'ice', ROOF, { seg: 8, r2: 0, glow: 0.3 }); a.box(x, 8 + h * 0.3, z + 0.86, 0.5, 1.2, 0.1, STONE, WARM, { glow: 1.0 }); });
      ARCH.push({ k: 'arch', id: 'np:picture:spires', x: CX, z: CZ, rot: 0, y: -0.6, parts: a.P }); }
    /* THE WORLD TREE, behind the castle */
    feat({ k: 'tree', x: CX + 12, z: CZ - 58, kind: 'world_tree', h: 54, r: 5 });
    /* THE SAUCERS: [x, z, height, span], each with its ring of lights */
    [[-70, -150, 74, 24], [-128, -96, 52, 26], [-20, -230, 96, 15], [-96, -210, 70, 12], [-150, -170, 60, 10], [96, -200, 88, 9], [118, -120, 66, 8]].forEach(([x, z, y, span], i) =>
        { props.push({ key: 'saucer_big', x, z, y, span, face: (i * 67) % 360, floor: false, noBlock: true });
          props.push({ key: 'saucer_lights', x, z, y: r2(y + span * 0.2), r: r2(span * 0.43), n: span > 14 ? 16 : 10, floor: false }); });
}
