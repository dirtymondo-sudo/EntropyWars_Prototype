/* CAMELOT KINGDOM · THE CASTLE (district K, 8 plots) — the castle's OUTSIDE, on the kingdom's own plots.
   Repo tooling only: bake-camelot.js calls `first(ctx)` right after it has written the hill, before the moat and the town wall.

   THE PLOTS: P02-03 The Keep · P03-03 The Orchard · P04-03 The Great Hall · P05-03 The Kitchen · P02-04 The Stables · P03-04 The Bailey ·
   P04-04 The Lists · P05-04 The Barracks (squares x 24..72, y 36..60). The castle's own ground is wider than its plots: the hill is
   layout.json `castle.hill` [28, 32, 68, 58] (the plan's letter Q), with the Grand Stair south of it and the back stair north.

   WHAT STANDS HERE TODAY (redesign 2, mondo's OK on docs/plans/camelot/camelot_castle_redesign_2.png): the Keep (solid here, 28 m, the
   portal between two turrets, the great window, four corner towers, the Great Spire), the West Wing and the East Wing (solid, a tower on
   each outer corner), the Stables and the Armoury in the lower court (both walked into, furnished), the hill's drums and the stairs'
   cheek walls and gate piers, the Lists (two plank tilt barriers on sand), the royal banners (the kit's sheet().banner, one design everywhere), the courts' dressing (the sword in the stone, braziers, lions,
   fountains, tents, the orchard rows), four doors (portal, kitchen, guard, postern: all into the palace room), four natives.

   NOT HERE: the castle's INSIDE is its own room, `site_prebuilt_camelot_palace`, written by bake-camelot-castle.js. Both belong to the
   castle thread (the board's K row), like this file. The hill itself (plateau, stairs, parapets) is the tool's.

   MISSING / WAITING (from the notes and the board): THE CASTLE IN THE SKY is still the old room and waits mondo (the hatch to it is drawn
   shut in the palace room). Merlin's Undercroft is reached by the postern here and built in the palace room. No anvil, archery target or
   lamp post model exists on R2 (tents, crates, armour stands stand in). The kingdom room's castle has been seen on screen only in part.

   THE HOOKS (bake-camelot.js "THE DISTRICT FILES" lists the whole ctx): squares are the kingdom's (kx, ky), 0..96, a plot = 12 x 12 of them,
   plot Pxx-yy = squares xx*12.. , yy*12.. . gx(k) = a square's west / north edge in metres, gc(k) = its middle. feat(row) writes a terrain row,
   note(text) a heading. put(key, x, y, o, on) stands a catalogue prop on a square's middle; dec(...) the same, scattered and turned by the
   dice; tree(kind, h, x, y, r); native(race, x, y, face, say). They take FREE ground only (grass, snow, marble; `on` names another plan
   letter) and never one square twice: the tool stops and names the square. sheet() = a parts list (box, cyl, roof, shell, crown, tower, banner);
   building(id, [x0, y0, x1, y1], side, h, o, parts) = a texbuilding + its drawn look, returns its frame; inside(B, key, lx, lz, o) = furniture
   in that frame; flushArch() writes the looks made so far.
   Here `put` is inside(): furniture in a building's frame. Layout squares of every piece: ctx.Q (layout.json `castle`); west and east are
   mirror images about square 48 (MX).
   RULES (docs/notes/areas-complexes.md "CAMELOT, THE DISTRICT FILES"): one thread = this one file. Not yours: bake-camelot.js, layout.json,
   the other district files, the hill, the town wall, the moat, the roads, the doors out of the zone, the room's sky and shell (a note on
   the board first: docs/notes/claims.md). After any edit: `node bake-camelot.js`, `node --check data.js`, commit the file AND data.js. */
'use strict';
function first(ctx) {
const MX_SQ = 48;
const { Q, T1, T2, MX, C, WALL, r2, g, mid, feat, note, arch, marks, props, doors, npc, sheet, solid, flushArch, say, raw, J } = ctx, kq = ctx.building, put = ctx.inside;
const U = n => 'urban:' + n, G_TALL = U('GlassWindowTall1a'), SLATE = U('MetalRoofTiles1a'), WOODK = 'wood_planks', WOODD = 'wood';
const STONE = 0xf0e6d4, STONE2 = 0xb8b0a4, STONE3 = 0xfff6e4, PALE = 0xfaf0de, BLUE = 0x4a6cb8, GLASS = 0xa8c4ec, WARM = 0xf0d890, BANNER = 0xb02c36, GOLD = 0xd8b050, TIMBER = 0x4a3626;
note('THE PALACE: the Keep (the Throne Hall), the two wings, the eight towers, the Great Spire');
/* THE KEEP — the tall middle block: the Throne Hall is its ground floor (14 m to its ceiling), 28 m of pale stone to the battlements, a
   blue hipped roof, a tower on each corner, the portal between two turrets under the great window, THE GREAT SPIRE out of the roof */
const KH = 28;
/* (ONE STACKED BUILDING, 2026-11-15: the palace is walked into in its OWN room, site_prebuilt_camelot_palace, bake-camelot-castle.js. Here the
   Keep and the wings are solid: their doors are this room's doors, and the wicket in each is shut by a drawn leaf behind the door's own.) */
const KEEP = kq('keep', Q.keep, 'S', 14, { hollow: false, leaf: undefined, leafDouble: undefined, keyIn: undefined, floorIn: undefined }, (a, w, d, door) => {
    a.box(door.lx, 0, d / 2 + 0.02, door.cw, 2.2, 0.06, WOODK, TIMBER);
    a.shell(w, 14, d, WALL, PALE, door); a.box(0, 14, 0, w + 0.1, KH - 14, d + 0.1, WALL, PALE, { top: false, under: true });
    a.box(0, 0, 0, w + 0.8, 1.2, d + 0.8, WALL, STONE2, { faces: 'blr' });
    for (const y of [13.6, 20.8]) a.box(0, y, 0, w + 0.6, 0.5, d + 0.6, WALL, STONE3, { under: true });
    a.box(0, KH - 0.7, 0, w + 1.1, 0.7, d + 1.1, WALL, STONE3, { under: true }); a.box(0, KH, 0, w + 0.6, 0.3, d + 0.6, WALL, 0x8c8a88, { roof: true }); a.crown(w + 0.6, d + 0.6, KH + 0.3, WALL, PALE);
    a.roof('hip', 0, KH + 0.3, 0, w - 3, 11, d - 3, SLATE, BLUE);
    /* the lights: three rows on the front and the back, the sides where the wings leave the wall free */
    const light = (x, y, z, h, side) => { a.lancet(side ? Math.sign(x) * (w / 2 + 0.05) : x, y, side ? z : Math.sign(z) * (d / 2 + 0.05), side ? (x > 0 ? 'r' : 'l') : (z > 0 ? 'f' : 'b'), 1.7, h); return; if (side) { a.box(x, y, z, 0.12, h, 1.5, G_TALL, WARM, { glow: 0.55 }); a.box(x, y + h, z, 0.4, 0.4, 2.0, WALL, STONE3); } else { a.box(x, y, z, 1.5, h, 0.12, G_TALL, WARM, { glow: 0.55 }); a.box(x, y + h, z, 2.0, 0.4, 0.4, WALL, STONE3); } };
    for (const [y, h] of [[3, 6], [15.2, 5], [22.4, 3.6]]) { for (const x of [12, 18]) for (const s of [-1, 1]) light(s * x, y, d / 2 + 0.08, h);
        for (const x of [-18, -12, -6, 0, 6, 12, 18]) light(x, y, -d / 2 - 0.08, h);
        for (const s of [-1, 1]) for (const z of (y > 20 ? [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5] : [-17.5, 17.5])) light(s * (w / 2 + 0.08), y, z, h, true); }
    const butt = (x, z, sg, hh) => { a.box(x, 0, z + sg * 0.75, 1.5, hh * 0.42, 1.5, WALL, STONE2); a.box(x, 0, z + sg * 0.5, 1.3, hh * 0.72, 1.0, WALL, STONE); a.box(x, 0, z + sg * 0.35, 1.1, hh, 0.7, WALL, STONE3); a.roof('pyramid', x, hh, z + sg * 0.35, 1.2, 3.4, 1.0, WALL, STONE3); };
    for (const x of [-21, -10.9, 10.9, 21]) butt(x, d / 2, 1, KH + 0.6);                    // the front's buttresses
    for (const x of [-21, -15, -9, -3, 3, 9, 15, 21]) a.box(x, 0, -d / 2 - 0.35, 1.2, KH - 1.2, 0.7, WALL, STONE3);
    for (const s of [-1, 1]) a.banner(s * 15, 7.5, d / 2 + 0.95, 2.4, 7.5);
    /* the portal: two turrets, the gatehouse block over the way in, the great doors (the doorway itself is the wicket in them), the great window */
    for (const s of [-1, 1]) a.tower(s * 7, d / 2, 3.4, 0, 22, 9, PALE);
    a.P.push({ s: 'archw', p: [0, 0, d / 2 + 1.5], size: [8.4, 12.2, 3.0], hole: [5.6, 4.2, 0], rise: 4.6, seg: 10, rim: [0.5, 0.25], tintRim: STONE3, key: WALL, tint: PALE, tintIn: STONE2, gain: 2.55, uv: 2.8 });
    a.P.push({ s: 'archw', p: [0, 0, d / 2 + 0.35], size: [6.6, 9.6, 0.5], hole: [4.4, 3.6, 0], rise: 3.8, seg: 10, rim: [0.3, 0.15], tintRim: STONE3, key: WALL, tint: STONE2, gain: 2.55, uv: 2.8 });
    a.box(0, 12.2, d / 2 + 1.5, 8.6, 0.5, 3.3, WALL, STONE3, { under: true }); a.crown(8.6, 3.2, 12.7, WALL, PALE);
    a.P.slice(-4).forEach(p => { p.p = [p.p[0], p.p[1], r2(p.p[2] + d / 2 + 1.5)]; });
    a.box(0, 2.2, d / 2 + 0.07, 5.4, 5.4, 0.1, WOODK, 0x8a5a34); for (const s of [-1, 1]) a.box(door.lx + s * (door.cw / 2 + 0.95), 0, d / 2 + 0.07, 1.9, 2.3, 0.1, WOODK, 0x8a5a34);
    for (const s of [-1, 1]) for (const y of [1.2, 3.0, 4.8]) a.box(door.lx + s * (door.cw / 2 + 0.95), y, d / 2 + 0.13, 1.9, 0.14, 0.04, null, 0x2a2c30);
    a.lancet(0, 14.9, d / 2 + 0.05, 'f', 5.6, 10.2, { rise: 5.2, fr: 0.9, glow: 1.0 });
    /* the four corner towers */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.tower(sx * w / 2, sz * d / 2, 3.4, 0, 34, 12, PALE);
    /* THE GREAT SPIRE: a round tower out of the roof's middle, four bartizans on it, the tallest cone in the kingdom */
    a.tower(0, 0, 5.5, KH + 2, 22, 20, PALE);
    a.cyl(0, KH + 14, 0, 1.3, 10, WALL, PALE, { seg: 10, ring: { n: 4, r: 5.7, a0: 45 }, roof: true }); a.cyl(0, KH + 23.75, 0, 1.75, 0.25, WOODD, 0x4a3626, { seg: 10, ring: { n: 4, r: 5.7, a0: 45 }, roof: true }); a.cyl(0, KH + 24, 0, 1.75, 5.5, SLATE, BLUE, { seg: 10, r2: 0, roof: true, ring: { n: 4, r: 5.7, a0: 45 } });
    a.box(0, KH + 12, 0, 1.4, 3.4, 0.12, G_TALL, 0xf4dc98, { glow: 0.8, ring: { n: 4, r: 5.53, a0: 0 }, roof: true });
});
/* A WING — two tall storeys of hall under a steep blue roof, a tower on each outer corner (the rear one the taller, so all eight show from
   the Market); `out` = which side is its free end (-1 west, 1 east), so the two are mirror images */
const wing = (id, q, out, o) => kq(id, q, 'S', 7, o, (a, w, d, door) => {
    a.box(door.lx, 0, d / 2 + 0.02, door.cw, 2.2, 0.06, WOODK, TIMBER);
    a.shell(w, 7, d, WALL, STONE, door); a.box(0, 7, 0, w + 0.1, 7, d + 0.1, WALL, STONE, { top: false, under: true });
    a.box(0, 0, 0, w + 0.7, 1.1, d + 0.7, WALL, STONE2, { faces: 'blr' }); a.box(0, 6.7, 0, w + 0.5, 0.45, d + 0.5, WALL, STONE3, { under: true });
    a.box(0, 13.4, 0, w + 0.9, 0.6, d + 0.9, WALL, STONE3, { under: true }); a.box(0, 14, 0, w + 0.5, 0.3, d + 0.5, WALL, 0x8c8a88, { roof: true }); a.crown(w + 0.5, d + 0.5, 14.3, WALL, STONE);
    a.roof('hip', 0, 14.3, 0, w - 2.4, 9, d - 2.4, SLATE, BLUE);
    for (const [y, h] of [[2.4, 3.4], [8.6, 3.6]]) { for (const x of [-10.2, -6.4, 6.4, 10.2]) { a.lancet(x, y, d / 2 + 0.05, 'f', 1.6, h); a.lancet(x, y, -d / 2 - 0.05, 'b', 1.6, h); }
        for (const z of [-7, 0, 7]) a.lancet(out * (w / 2 + 0.05), y, z, out > 0 ? 'r' : 'l', 1.6, h); }
    for (const x of [-12.2, -8.3, 8.3, 12.2]) a.box(x, 0, d / 2 + 0.3, 1.0, 13.2, 0.6, WALL, STONE2);
    a.box(door.lx, 2.3, d / 2 + 0.5, 4.6, 0.5, 1.2, WALL, STONE3, { under: true }); for (const s of [-1, 1]) a.box(door.lx + s * 2.0, 0, d / 2 + 0.6, 0.6, 2.3, 0.6, WALL, STONE3);
    for (const s of [-1, 1]) a.banner(door.lx + s * 3.6, 3.0, d / 2 + 0.28, 1.5, 4.6);
    a.box(-out * (w / 2 - 3), 14.3, -d / 2 + 3, 2.2, 10.5, 2.2, WALL, STONE2, { roof: true }); a.box(-out * (w / 2 - 3), 24.8, -d / 2 + 3, 2.7, 0.5, 2.7, WALL, STONE3, { roof: true });
    a.tower(out * w / 2, d / 2, 3.4, 0, 24, 11, PALE); a.tower(out * w / 2, -d / 2, 3.4, 0, 30, 10, PALE);
});
const WEST = wing('west_wing', Q.westWing, -1, { hollow: false, leaf: undefined, leafDouble: undefined, keyIn: undefined, floorIn: undefined }), EAST = wing('east_wing', Q.eastWing, 1, { hollow: false, leaf: undefined, leafDouble: undefined, keyIn: undefined, floorIn: undefined });
/* what the towers weigh */
[[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((c, i) => solid('keep_tower_' + i, KEEP.at(c[0] * KEEP.fw / 2, c[1] * KEEP.fd / 2), 4.4, 3));
[-1, 1].forEach((s, i) => solid('door_turret_' + i, KEEP.at(s * 7, KEEP.fd / 2), 4.8, 3));
[[WEST, -1], [EAST, 1]].forEach(([B, out], i) => { solid('wing_tower_f' + i, B.at(out * B.fw / 2, B.fd / 2), 4.6, 3); solid('wing_tower_r' + i, B.at(out * B.fw / 2, -B.fd / 2), 4.6, 3); });

/* ... and the whole squares they take on the battle board: two by two each */
{ const two = (x, y) => ctx.BLOCK(x - 1, y - 1, x + 1, y + 1), k = Q.keep, w = Q.westWing, e = Q.eastWing;
  for (const x of [k[0], k[2]]) for (const y of [k[1], k[3]]) two(x, y); for (const y of [w[1], w[3]]) { two(w[0], y); two(e[2], y); } two(MX_SQ - 2, k[3]); two(MX_SQ + 2, k[3]); }

note('THE LOWER COURT: the Stables (west) and the Armoury (east), a mirrored pair');
/* the pair: a stone block under a blue gable, the same on both sides; the Stables keep their stable door and their hay loft's hatch, the Armoury its shields */
const lodge = (id, q, side, o, extra) => kq(id, q, side, 5.25, o, (a, w, d, door) => {
    a.shell(w, 5.25, d, WALL, STONE, door); a.box(0, 0, 0, w + 0.5, 1.0, d + 0.5, WALL, STONE2, { faces: 'blr', top: false });   // `top: false` (2026-12-25): its lid lay a metre up right across the inside, over the horses' legs
    for (const s of [-1, 1]) for (const z of [-7, 0, 7]) a.lancet(s * (w / 2 + 0.05), 1.7, z, s > 0 ? 'r' : 'l', 1.1, 2.3);
    a.roof('gable', 0, 5.25, 0, d + 1.6, 4.2, w + 1.6, SLATE, BLUE, { ry: 90, keyEnd: WALL, tintEnd: STONE });
    a.box(0, 4.95, 0, w + 0.7, 0.35, d + 0.7, WALL, STONE3, { under: true, top: false });
    for (const s of [-1, 1]) { a.box(s * (w / 2 - 0.5), 0, d / 2 + 0.3, 1.0, 4.9, 0.6, WALL, STONE2); a.box(s * 4.2, 1.6, d / 2 + 0.08, 1.3, 2.0, 0.12, G_TALL, WARM, { glow: 0.45 }); }
    a.box(door.lx, 2.3, d / 2 + 0.45, 3.6, 0.45, 1.0, WALL, STONE3, { under: true });
    extra(a, w, d, door);
});
const STABLES = lodge('stables', Q.stables, 'E', { leaf: 'leaf_stable', leafDouble: false, keyIn: WOODK, floorIn: 'dirt_2' }, (a, w, d, door) => {
    a.box(door.lx, 5.6, d / 2 + 0.1, 1.6, 1.8, 0.1, WOODK, TIMBER); a.box(door.lx, 7.6, d / 2 + 0.7, 0.2, 0.2, 1.4, WOODD, TIMBER); });
const ARMOURY = lodge('armoury', Q.armoury, 'W', { leafDouble: false }, (a, w, d, door) => {
    a.box(door.lx, 5.7, d / 2 + 0.1, 0.16, 1.9, 0.06, null, 0xb8bcc4); a.box(door.lx, 6.2, d / 2 + 0.1, 0.9, 0.14, 0.06, null, 0xb8bcc4); });

/* ── THE HILL'S OWN LOOK (a row with its foot on the village's ground): the drums on its four corners and beside the Grand Stair, the
   stair's cheek walls, the tilt's rails, the gate piers of the three stairs ── */
{ const a = sheet(), cx = MX, cz = g(45.5), L = (x, z) => [r2(x - cx), r2(z - cz)];
  /* `round` (2026-11-22, THE STRAIGHT RAISE; mondo: "no tiny crevices ... where there is no room to get out"): a drum that stands half on the hill and half off it
     weighs as a SOLID ROUND (hqRoundBlock, unseen: this sheet draws it), its top the walked top. As a `solid` box its roof slab did not hold over the hill's
     edge and the walker fell through the top into the drum, shut in by its four walls (find-softlocks.js: a TRAP at each stair drum). */
  ctx.RAILS.splice(0).forEach(q => ctx.stoneRail(a, q, cx, cz));
  const drum = (id, x, z, r, h, side, round) => { const p = L(x, z); a.cyl(p[0], 0, p[1], r, h, WALL, STONE2, { seg: 18 }); a.cyl(p[0], h - 0.5, p[1], r + 0.3, 0.5, WALL, STONE3, { seg: 18 });
      a.box(p[0], h, p[1], 0.9, 0.9, 0.45, WALL, STONE2, { ring: { n: Math.round(r * 2.6), r: r - 0.1 } });
      if (round) raw('...hqRoundBlock(' + J({ id: 'cam_' + id, x: r2(x), z: r2(z), r, y: h }) + ').map(w => Object.assign(w, { ghost: true }))'); else solid(id, [r2(x), r2(z)], side, 1); };
  [[Q.hill[0], Q.hill[1]], [Q.hill[2], Q.hill[1]], [Q.hill[0], Q.hill[3]], [Q.hill[2], Q.hill[3]]].forEach((c, i) => drum('hill_drum_' + i, g(c[0]), g(c[1]), 3.4, T1 + 0.1, 5.6)); for (const c of [[Q.hill[0], Q.hill[1]], [Q.hill[2], Q.hill[1]], [Q.hill[0], Q.hill[3]], [Q.hill[2], Q.hill[3]], [Q.grandStair[0] - 1, Q.hill[3]], [Q.grandStair[2] + 1, Q.hill[3]]]) ctx.BLOCK(c[0] - 1, c[1] - 1, c[0] + 1, c[1] + 1);
  const sx0 = g(Q.grandStair[0]), sx1 = g(Q.grandStair[2]), sz = g(Q.hill[3]);
  [sx0 - 3.5, sx1 + 3.5].forEach((x, i) => { drum('stair_drum_' + i, x, sz, 3.2, T1 + 0.1, 4.2, true); const p = L(x, sz);
      a.cyl(p[0], T1 + 0.1, p[1], 0.1, 6.4, null, 0x403830, { seg: 6 }); a.banner(p[0], T1 + 1.6, p[1] + 0.22, 1.5, 4.6); });
  const NU = Q.upperStair[3] - Q.upperStair[1];
  { const ux0 = g(Q.upperStair[0]), ux1 = g(Q.upperStair[2]), uz = g(Q.upper[3]);
    for (const x of [ux0 - 0.1, ux1 + 0.1]) { const p = L(x, uz); 
        const q = L(x, uz + NU * 3.5 + 0.4); a.box(q[0], T1, q[1], 1.2, 2.6, 1.2, WALL, STONE3); a.roof('pyramid', q[0], T1 + 2.6, q[1], 1.4, 0.8, 1.4, WALL, STONE2); } }
  /* THE LISTS: a tilt rail either side of the middle line (red and white, the lances' side), on sand */
  for (const s of [-1, 1]) { const p = L(MX + s * 24.5, g(55)); 
      feat({ k: 'wall', x0: r2(MX + s * 24.5 - 10.5), z0: g(55), x1: r2(MX + s * 24.5 + 10.5), z1: g(55), h: 1.15, t: 0.22, key: 'wood' });   // THE TILT: a plank barrier (the engine's own rail is a modern handrail)
      a.box(p[0] - 10.5, T1, p[1], 0.3, 1.5, 0.3, WOODD, TIMBER, { n: 7, step: [3.5, 0, 0] });
      marks.push({ k: 'rect', x: r2(MX + s * 24.5), z: g(55), w: 24.5, d: 7, color: 0xc8b088, a: 0.85 }); }
  arch.push({ k: 'arch', id: 'cam:hill', x: cx, z: cz, y: 0, rot: 0, parts: a.P });
  /* THE STONE STEPS of the three flights (ctx.STEPS): a block a riser, the runner on them; drawn only, the hidden slope under them is what is walked */
  const b = sheet(); ctx.STEPS.forEach(s => { const n = Math.round((s.h1 - s.h0) / 0.175), dz = (s.z1 - s.z0) / n, dy = (s.h1 - s.h0) / n, p = L(s.x, s.z0 + dz / 2), D = Math.abs(dz), st = [0, dy, dz], rw = Math.min(5, s.w * 0.34);
      b.box(p[0], s.h0 + dy - 0.62, p[1], s.w, 0.62, D + 0.06, WALL, STONE3, { n, step: st, uv: 3.5 });
      b.box(p[0], s.h0 + dy - 0.17, p[1] - Math.sign(dz) * 0.015, rw, 0.185, D + 0.07, 'calm_carpet', 0xff7070, { n, step: st, gain: 1.7, uv: 3.5 });
      const m = Math.max(2, Math.round((s.h1 - s.h0) / 0.875)), cz1 = (s.z1 - s.z0) / m, cy = (s.h1 - s.h0) / m;   // the cheek walls, a stone step for every five risers
      for (const q of [-1, 1]) for (let i = 0; i < m; i++) b.box(p[0] + q * (s.w / 2 + 0.35), s.h0 - 0.05, L(0, s.z0 + cz1 * (i + 0.5))[1], 0.7, r2(cy * (i + 0.5) + 1.15), Math.abs(cz1), WALL, STONE3);
      for (const q of [-1, 1]) b.box(p[0] + q * (rw / 2 + 0.07), s.h0 + dy - 0.17, p[1] - Math.sign(dz) * 0.015, 0.14, 0.187, D + 0.07, null, GOLD, { n, step: st }); });
  /* THE TERRACE WALLS: the raised ground's edge is a slope 1.75 m deep INSIDE its squares; a straight stone face on the squares' own line and a coping back over the slope */
  for (const [q, y0, h] of [[Q.hill, 0, T1], [Q.upper, T1, T2 - T1]]) { const x0 = g(q[0]), x1 = g(q[2]), z0 = g(q[1]), z1 = g(q[3]), m = L((x0 + x1) / 2, (z0 + z1) / 2), w = x1 - x0, d = z1 - z0, y = y0 + h;
      const bx0 = g(Q.backStair[0]), bx1 = g(Q.backStair[2]);   // the back stair comes up through the north side: open there
      for (const [a0, a1, s] of [[x0, x1, 1], [x0, bx0, -1], [bx1, x1, -1]]) { const lx = r2((a0 + a1) / 2 - cx), lw = a1 - a0 + 0.1; b.box(lx, y0, r2(m[1] + s * (d / 2 - 0.2)), lw, h, 0.5, WALL, STONE2); b.box(lx, y - 0.22, r2(m[1] + s * (d / 2 - 0.85)), lw, 0.26, 2.0, WALL, STONE3); }
      for (const s of [-1, 1]) { b.box(r2(m[0] + s * (w / 2 - 0.2)), y0, m[1], 0.5, h, d - 0.6, WALL, STONE2);
          b.box(r2(m[0] + s * (w / 2 - 0.85)), y - 0.22, m[1], 2.0, 0.26, d - 3.7, WALL, STONE3); } }
  arch.push({ k: 'arch', id: 'cam:steps', x: cx, z: cz, y: 0, rot: 0, solid: false, parts: b.P }); }
flushArch();

/* ── THE INSIDES ── */
/* (the Throne Hall, the Kitchen and the Barracks are furnished in the palace's own room) */
/* the Stables and the Armoury are furnished by insides() below, with the village's own hall kit (T.js calls it) */
BUILT.STABLES = STABLES; BUILT.ARMOURY = ARMOURY;

/* ── THE COURTS (every piece mirrored about the middle line) ── */
const P = (key, kx, ky, o) => props.push(Object.assign({ key, x: g(kx), z: g(ky) }, o || {}));
const both = (key, off, ky, o) => { P(key, 48 - off, ky, o); P(key, 48 + off, ky, o && o.face != null ? Object.assign({}, o, { face: (360 - o.face) % 360 }) : o); };
P('sword_stone', 48, 56.5, { face: 90, h: 2.8, floor: true });
both('brazier', 3.4, 57.4); both('brazier', 2.4, 55.4); both('brazier', 1.6, 51.5); both('lion_statue', 4.4, 50.2, { face: 180 }); both('lion_statue', 3.6, 61.4, { face: 180 });
both('fountain', 11, 50.5); both('iron_garden_bench', 13.2, 50.5, { face: 270 }); both('planter', 8.5, 51.4); both('planter', 14.5, 49.8); both('planter', 5.5, 51.4);
both('armour_stand', 4.6, 57.2, { face: 180 }); both('camping_tent', 9, 53.2, { face: 180 }); both('armour_stand', 6, 53.2, { face: 180 }); both('stocks', 10.5, 57.2, { face: 180 });
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) feat({ k: 'tree', x: g(48 + s * 18.5), z: g(35.5 + i * 3.2), kind: i % 2 ? 'tree_4' : 'tree_2', h: r2(4.6 + (i % 3) * 0.3), r: 0.5 });   // THE ORCHARD, a row down each side of the upper court's foot
/* THE LAWNS (2026-12-24): grass let into the paving, whole squares, a flower bed at every corner, two clipped trees */
for (const s of [-1, 1]) { const lawn = (a0, y0, a1, y1) => { const x0 = s < 0 ? 48 - a1 : 48 + a0, x1 = s < 0 ? 48 - a0 : 48 + a1; ctx.LAWN.push([x0, y0, x1, y1]);
      const FL = ['hp_bluebell', 'hp_daisy_bunch', 'hp_purple_flower', 'hp_orange_flower']; let i = 0;
      for (const cx of [x0 + 0.35, x1 - 0.35]) for (const cy of [y0 + 0.35, y1 - 0.35]) for (const [dx, dy] of [[0, 0], [0.32, 0], [0, 0.32], [0.3, 0.3]]) P(FL[i++ % 4], cx + dx * (cx < (x0 + x1) / 2 ? 1 : -1), cy + dy * (cy < (y0 + y1) / 2 ? 1 : -1), { face: i * 70 % 360 }); };
  lawn(8, 48, 16, 49); lawn(5, 54, 9, 57); }
both('planter', 1.6, 33); both('brazier', 1.6, 35);

/* ── THE WAYS (the Great Stair and the sally port are doors of this room; the wardrobe and the well are DOOR_HQ.links rows that end here) ── */
{ const PAL = 'site_prebuilt_camelot_palace', way = (id, B, label, sub, desc) => { const p = B.at(B.door.lx, B.fd / 2 + 0.3); doors.push({ id, wall: 'free', x: p[0], z: p[1], face: 180, leaf: 'leaf_shabby_wood', label, sub, action: { room: PAL, at: id }, desc }); };
  way('portal', KEEP, 'CAME A LOT CASTLE', 'THE PORTAL · THE THRONE HALL · THE GREAT STAIR', 'The great doors of the Keep, and the man-sized door in them. Everything the castle has is behind this one: the hall, the stair, the king.');
  way('kitchen', WEST, 'CAME A LOT CASTLE', 'THE KITCHEN DOOR · THE WEST WING', 'The kitchen door in the West Wing. It smells of bread from here.');
  way('guard', EAST, 'CAME A LOT CASTLE', 'THE GUARD DOOR · THE EAST WING', 'The guard room door in the East Wing. Somebody inside is sharpening something.');
  doors.push({ id: 'postern', wall: 'free', x: g(41.5), z: r2(g(Q.hill[3]) + 0.45), face: 180, leaf: 'leaf_shabby_wood', label: 'MERLIN’S UNDERCROFT', sub: 'THE SALLY PORT · UNDER THE HILL',
      action: { room: PAL, at: 'postern' }, desc: 'A low door in the foot of the castle hill, beside the Grand Stair. It goes down under the castle, which the besiegers should have found suspicious.' }); }

/* ── who stands here: the old ward's four, with their own lines, in their new places; a knight in the barracks, two at the stair's head ── */
npc.push({ x: g(44.6), z: g(57.4), face: 180, race: 'knight', say: say('knight') }); npc.push({ x: g(51.4), z: g(57.4), face: 180, race: 'knight' });
npc.push({ x: g(49.6), z: g(56.9), face: 300, race: 'swordfighter', say: say('swordfighter') });
npc.push({ x: g(56.5), z: g(54.2), face: 240, race: 'robinhood', say: say('robinhood') });

}
/* ══ THE TWO HALLS OF THE LOWER COURT (2026-12-25, mondo: "what about the other interiors of the castle ... i want those updated too"). Four squares by seven each, the door in the front
   (+z), an aisle two squares wide down the middle, one thing a square down each side. The same four horses, harness, racks, table, chest and crates as before, set out. ══ */
function insides(ctx, hall) {
    const { WALL } = ctx, OAK = 'urban:WoodFlooring1a', PLASTER = 'urban:PlasterWallStucco2a', WOODK = 'wood_planks', PALE = 0xfff6e4, r2 = ctx.r2;
    /* a pointed stone bay round lit glass, on the left / right wall, where the outside has its lancet */
    const windows = H => { for (const s of [-1, 1]) for (const z of [-7, 0, 7]) { H.light(s < 0 ? 'l' : 'r', z, 1.8, 1.1, 2.2, 0xffe6b0, 1.0, WALL, PALE);
        H.a.P.push({ s: 'archw', p: [r2(s * (H.W2 - 0.5)), 1.6, z], size: [2.0, 2.9, 0.26], hole: [1.1, 1.3, 0], rise: 0.9, seg: 6, ry: s < 0 ? 270 : 90, faces: 'f', rim: [0.16, 0.08], tintRim: PALE, key: WALL, tint: PALE, gain: 2.5, uv: 2.8, glow: 0.2 }); } };
    { /* THE STABLES: a stall a square, boarded at the sides, a post at each corner; hay, water, tack */
        const H = hall(BUILT.STABLES, 'stables', { top: 4.7 }), a = H.a, W2 = H.W2;
        H.coat(PLASTER, 0xf0e2c4, 4.7, { gain: 1.5, glow: 0.12 }); H.coat(WOODK, 0xa87a4c, 1.4, { gain: 1.5, glow: 0.12 }, 0.336); H.ceiling(WOODK, 0xb89468, 0.6, 0x5a4230, [-7, 0, 7]); H.floor('cobblestone', 0xd8c8b0); windows(H);
        for (const s of [-1, 1]) { for (let j = 1; j < 7; j++) { const z = -H.D2 + j * 3.5, x = s * (W2 - 1.75);
                a.box(x, 0.12, z, 3.1, 1.35, 0.12, OAK, 0xd8a070, { gain: 1.8, glow: 0.2, uv: 1.75 }); a.box(x, 1.47, z, 3.2, 0.12, 0.2, OAK, 0xb07a48, { gain: 1.8, glow: 0.2, uv: 1.75 }); a.box(s * (W2 - 3.4), 0, z, 0.26, 4.4, 0.26, OAK, 0xb07a48, { gain: 1.8, glow: 0.2, uv: 1.75 });
                H.block(s * (W2 - 3.3), z, s * (W2 - 0.4), z, 0.2, 1.6); }
            a.box(s * (W2 - 1.8), 0.05, -1.75, 2.8, 0.03, 16.8, 'dirt_2', 0xd8b878, { gain: 1.6, glow: 0.12 }); }
        for (const [k, i, j] of [['horse', 0, 2], ['horse_brown', 3, 2], ['horse_black', 0, 4], ['horse_brown', 3, 4]]) { const q = H.sq(i, j); H.put(k, q[0], q[1], i ? 270 : 90); }
        for (const [i, j] of [[0, 1], [3, 1], [0, 3], [3, 3]]) { const q = H.sq(i, j), s = i ? 1 : -1; H.put('hay_bale', q[0] + s * 0.7, q[1] - 0.8, 0); H.put('hay_bale', q[0] + s * 0.7, q[1] + 0.35, 8); H.put('hay_bale', q[0] + s * 0.75, q[1] - 0.25, 90, { y: 0.62 }); H.put('hw_straw', q[0] - s * 0.6, q[1] + 0.7, 30 * j); }
        for (const s of [-1, 1]) { H.put('water_trough', s * 5.4, 5.25, 90); H.put('hay_rack', s * 1.75, -11.4, 180); }
        H.put('saddle', -5.6, 8.0, 90); H.put('saddle', -5.6, 9.4, 90); H.put('meshy_burlap_sack', 5.6, 8.2, 0); H.put('meshy_burlap_sack', 5.3, 9.3, 70); H.put('psx_wooden_crate_3', -5.6, 10.8, 0); H.put('wooden_barrel', 5.7, 10.9, 0); H.put('wooden_bucket', 4.6, 6.7, 0); H.put('pitchfork', 3.3, -11.7, 180);
        for (const z of [-5.25, 5.25]) { H.torch('l', z + 1.75, 2.6); H.torch('r', z + 1.75, 2.6); }
    }
    { /* THE ARMOURY: eight harnesses under the windows, the racks and the arms wall at the back, the quartermaster's table */
        const H = hall(BUILT.ARMOURY, 'armoury', { top: 4.7 }), a = H.a, W2 = H.W2, D2 = H.D2;
        H.coat(WALL, PALE, 4.7, { gain: 1.45, glow: 0.1, uv: 2.8 }); H.coat(WOODK, 0x8a5a34, 1.3, { gain: 1.5, glow: 0.12 }, 0.336); H.ceiling(WOODK, 0xa88458, 0.6, 0x4a3626, [-7, 0, 7]); H.floor('cobblestone', 0xe8dcc8); windows(H);
        a.box(0, 0.05, 1.2, 3.2, 0.02, 20, 'px:gold', 0xd8b050, { gain: 1.2 }); a.box(0, 0.06, 1.2, 2.9, 0.022, 19.7, 'calm_carpet', 0xff7070, { gain: 1.7, uv: 3.5, glow: 0.1 });
        for (const j of [1, 2, 4, 5]) for (const i of [0, 3]) { const q = H.sq(i, j), s = i ? 1 : -1; a.box(q[0] + s * 0.55, 0.04, q[1], 1.8, 0.22, 1.8, WALL, PALE, { gain: 2.4, glow: 0.14, uv: 2.8 }); H.put('armour_stand', q[0] + s * 0.55, q[1], i ? 270 : 90, { y: 0.26 }); }
        for (const i of [0, 3]) { const q = H.sq(i, 0); H.put('dojo_weapon_rack', q[0], -D2 + 0.9, 180); const m = H.sq(i, 3), s = i ? 1 : -1; H.put('dojo_weapon_rack', m[0] + s * 0.9, m[1], i ? 270 : 90); }
        /* the arms wall: a long board, shields and swords on it, the kingdom's cloth over the table */
        a.banner(0, 1.7, -D2 + 0.5, 1.9, 2.8); H.put('map_table', 0, -10.5, 0);
        for (const s of [-1, 1]) { H.on('spell_shield', s * 1.75, -D2 + 0.5, 2.0, 180); H.on('spell_shield', s * 5.25, -D2 + 0.5, 2.6, 180); }
        H.put('sea_chest', -5.2, 10.6, 90); H.put('psx_wooden_crate_2', 5.3, 10.6, 0); H.put('mh_chest', 5.3, 9.2, 270); H.put('brazier', -5.25, 8.9, 0);
        for (const z of [-3.5, 3.5]) { H.torch('l', z, 2.6); H.torch('r', z, 2.6); }
    }
}
const BUILT = {};
module.exports = { first, insides };
