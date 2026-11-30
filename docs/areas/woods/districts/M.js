/* THE WOODS · DEAD MAN'S CAVE (district M, plots x 3..5 · y 3..5, the south-east, levels 0 to 1: the low wet ground) — this district's own content, split out of bake-woods.js on
   2026-11-16 (mondo: "every single zone needs to be like that. now. so we can work in parallel"). One thread = this one file.
   Repo tooling only: nothing here ships; the room is baked into data.js (site_prebuilt_fairy_forest_plots, WOODS36-BEGIN / END).

   MONDO'S BRIEF (2026-11-16, his words; it outranks the plan's brick channel below): "dead man's cave is just this nickname for this spot in the woods by the high
   school I went to ... there is dry creek, but it is pretty steep, so there are two cliffs basically facing each other with dry riverbed in between, steep walls. And
   then at the end of the riverbed is a big sewer mouth ... that leads into a tunnel into the sewers. so this part of the woods needs to have a corresponding plot in
   the sewers". So: the creek bed through this district is DRY and cut deep between two rock walls; it ends (the Outfall, link sewers_drain) at one big sewer mouth.
   BUILT 2026-11-16 (the exterior pass, his answers the same day: the bed is walked; "the mouth is the cave"; no pool here; a way out underground "should
   just be blackness"): THE CULVERT takes the creek's water under the trail (a brick head, a black pipe) and the bed below is DRY bare rock; THE RAVINE
   (plots P04-04 / P05-04, room squares 56..71 x 54..55) is cut 3.5 m down between rock walls, its bed DIRT with a concrete apron at the end, a dirt path along each rim, a ramp down from the trail, and ends at THE SEWER
   MOUTH (the cave: a brick head with blackness in its arch, link sewers_drain). The Storm Drain and the Tunnel Way end in the same black mouths. The Pool
   is gone. The crag stands on its plan squares as a rock gate over the north trail and wears no drain. The lists below are older than this.
   THE LOOK: rot and thorns, "where things get dumped". Bare trees, thorn vine, gas plants, spore caps, dead snags with crows; ash in the air.
   THE PLOTS AND WHAT STANDS THERE TODAY
     P03-03 The Culvert (L1)         warning tape, a garbage bag, a dead snag.
     P04-03 The Channel, upper (L1)  garbage bags, a sack, a dead snag.
     P05-03 The Storm Drain (L0)     warning tape, a flashlight, a dead snag. The link streets_drain (up to Disaster City) is east.
     P03-04 The Cave Mouth (L0)      LANDMARK: the crag (14 x 7 m, 5.25 m high) with the culvert mouth in its face, a graffiti wall, torch, wet floor
                                     sign, a skull pile, skulls, a cobweb; natives: ghoul, flesheater.
     P04-04 The Channel, lower (L0)  two half-buried coffins, a lid, a dead snag, a frog.
     P05-04 The Outfall (L0)         a fish skeleton, two barrels, a dead snag, a frog. The link sewers_drain (the city sewers) is east.
     P03-05 The Gully (L0)           the yard (tailor below): the trailer home, the school bus, THE CABIN (a walk-in building: one hollow texbuilding
                                     woods:cabin + one arch row, furnished), a garbage bag, a bear trap, a sack.
     P04-05 The Hollow (L0)          no pool since 11-16 (grass); natives: swamp monster, mothman; a dead snag.
     P05-05 The Tunnel Way (L0)      a sarcophagus box, a skull, a dead snag. The link woods_sewer (the HQ tunnel, secret) is east.
   KNOWN MISSING / WAITING FOR MONDO
     - The life pass and the horror pass are live but wait for his look (the board).
     - THE CABIN HAS NO GAME ROLE: mondo, "Nothing yet". Do not tie a rest spot, a shop, a story beat or an NPC to it until he says what it is for.
     - THE CAVE IS THE SEWER MOUTH (mondo 11-16); its inside is the tunnel to the Sewers: that zone's plot (the Sewers thread, a board note asks for it).
     - The Tunnel Way's trail ends at a black mouth now (mondo: "it should just be blackness"); the link itself is still `secret` in the tool.
     - The plan's brick channel is dropped: his brief makes it a dry rock bed. Plots renamed plainly 11-16 (his rule): The Rocks, The Dry Creek upper / lower, The Sewer Mouth, The Hollow.
     - The thorn vine model lives in this district only (it is wrong for the other woods).
     - The trees are closed ("Good, keep them"): do not change tree kinds unasked.

   THE HOOKS (bake-woods.js "THE DISTRICT FILES" calls them; each one is optional):
     tailor(ctx)                          before the levels are read: change this district's squares in ctx.cell[cy][cx]
                                          (t trees, g grass, p path, s snow, r rock, w water, b bridge)
     dress(ctx), horror(ctx), life(ctx)   the three passes as they were built, run in this order; each starts on its own recorded dice,
                                          so an edit here never moves another district's pieces
     late(ctx)                            after everything is set down: square changes that must not move a piece (THE BED YOU FOLLOW, below)
     build(ctx)                           after all three: NEW work goes here first (its own dice; nothing that stands is thrown again)
                                          (a sow's seed is the count of feature rows before it: a feature row added in an old pass
                                          re-throws every later scatter of the room, one added in build moves nothing)
     wood, treeZones(ctx), airZones(ctx)  this district's forest mass and its air
   ctx: put / dec / tree / native (plot id, ..., dx, dy) stand a thing on the free square nearest the plot's clearing middle + (dx, dy) and claim
   the square (put = a blocker on the square's middle, dec = a small thing off it); hput / hdec = the same, skipped when the plot is full;
   life / fly = a small thing on a random open square (claims none); sow = a scatter row over a disc; centre(plot id) = the clearing's middle
   square; freeSquares(plot id); features / props (push your own rows), doors (read only), taken, cell; gx / gc = a square's line / middle in
   metres; ground(x, z) = the height there; rnd; h0 (horror only: props.length before the pass). A helper given another district's plot throws.
   NOT YOURS: the terrain, the levels, the trails and paths, the creek and the pools, the doors and link ends, the sky, the tree kinds
   (the trees row on the board), the particle engine. Those are the tool's: a note on the board first (docs/notes/claims.md).
   Rules for district threads: docs/notes/areas-complexes.md "THE WOODS, THE DISTRICT FILES". Bake: node bake-woods.js (--dry-run = counts only). */
'use strict';
/* arch parts (data.js THE ARCHITECTURE ROW): p = the foot's middle in the row's frame; a tint MULTIPLIES its sheet */
const R2 = v => Math.round(v * 100) / 100;
const box = (x, y, z, w, h, d, key, tint, o) => Object.assign({ s: 'box', p: [R2(x), R2(y), R2(z)], size: [R2(w), R2(h), R2(d)], key, tint }, o || {});
const cyl = (x, y, z, r, h, key, tint, o) => Object.assign({ s: 'cyl', p: [R2(x), R2(y), R2(z)], r: R2(r), h: R2(h), key, tint }, o || {});
const ROCK = 'rocks_5', BRICK = 'urban:BrickMasonry1a', BRICK2 = 'urban:BrickUrban3a', CONC = 'urban:ConcreteWoodFormed1a';
const T_ROCK = 0xd6d2c4, T_ROCK2 = 0xbcb9aa, T_BRICK = 0xb39a8a, T_BRICK2 = 0x9c8f84, T_CONC = 0xb4b6ac, BLACK = 0x000000;
const rock = (x, y, z, r, h, top, seg, tint) => cyl(x, y, z, r, h, ROCK, tint || T_ROCK, { r2: top, seg, uv: [3.5, 3.5] });
/* THE RAVINE (mondo 11-16): the bed's squares, cut 3.5 m down, in room squares [col0, col1, row0, row1]: two squares wide from the trail to the east wall.
   Four of them were forest squares: opened in cut() (bake-woods.js THE CUT keeps the forest's dice where they were). */
/* THE ONE WORLD MOVE (2026-11-17, the test slice): on the One World map the Dry Creek's lower plot and the Sewer Mouth no longer touch (the Hollow and the Gully
   stand between them), and the ramp lay across their line. The whole cut stands on the Sewer Mouth's own plot now: its first square is a level landing, the ramp
   runs down the next four (RAMP), the deep bed is the last seven (RAVINE). BED = every square of the bed, cut or not (dirt, walked). */
const BED = [56, 71, 54, 55], RAMP = [61, 65], DEEP = -3.5;
/* THE BED YOU FOLLOW (2026-11-17, mondo after the test slice: "Dead Man's Cave: the design pass, a sunk creek bed you follow through the Hollow and the Gully,
   the cabin moved off the line, and give the Rocks' gate somewhere to lead"). On the One World map the creek's plots stand in one row, west to east: the Culvert,
   the Dry Creek upper and lower, the Hollow, the Gully, the Sewer Mouth. The bed is the two squares 6 and 7 (of 0..11, north to south) of every one of them:
     THE DRY CREEK, UPPER   out of the dry pipe, east along the trail's south side, level, a sag in the ground (the old line ran off the plot's south side)
     THE DRY CREEK, LOWER   straight east; on its last four squares it goes down 1.75 m (the ramp: the one way into the bed and out of it)
     THE HOLLOW, THE GULLY  sunk 1.75 m between two rock walls, a dirt rim along each side (squares 5 and 8) as on the ravine
     THE SEWER MOUTH        down again from 1.75 to 3.5 m on its first five squares, then the deep ravine to the mouth, as it was
   The district's files and pieces stand in THE HOME FRAME (where the plots stood before the move), so everything here is written a plot at a time. A sunk piece
   reaches half a metre past its plot's west and east sides so two pieces meet without a sill (the tool prints them as strays: answered in the notes). */
const SHALLOW = -1.75, BEDROWS = [6, 7];
module.exports = {
    id: 'M', name: 'Dead Man\'s Cave',
    ground: 'grass_dark_fantasy',   // THE GROUND BY DISTRICT (bake-woods.js): the dark forest floor, not the room's lawn (mondo's rule: forest floor = grass_dark_fantasy / dirt_2)
    bare: [70, 63, 127, 70],   // the ravine's bed and its concrete apron: no scatter piece lands there (bake-woods.js BARE GROUND; this file's own sow rows carry it as `off`)
    /* the forest mass: the feature trees planted deep in this district's tree squares [kind, height m, chance a deep square] (plots of level 6 up get pines, the tool's rule) */
    wood: ['tree_6', 7, 0.05],   // bare trees (was `dead_tree`, no such kind: nothing was planted)
    /* THE TREE ZONES (terrain.gen.zones, the thicket by district) and THE AIR BY DISTRICT (shell.atmos.zones): boxes in plots, zoneOf(x0, y0, x1, y1) */
    treeZones: ctx => [Object.assign(ctx.zoneOf(3, 3, 6, 6), { kinds: ['tree_5', 'tree_6', 'tree_5', 'tree_6', 'tree_55'], treeH: [6, 8.5] })],               // bare
    airZones: ctx => [Object.assign(ctx.zoneOf(3, 3, 6, 6), { kind: 'ash', color: 0x8a9484, speed: 0.5, n: 240 })],
    /* THE GROUND: this district's own changes to the plan's squares, before the levels and the open ground are read */
    /* THE WATER (bake-woods.js THE WATER BY DISTRICT): the creek's water ends at the culvert's head on the Culvert plot (north edge of the trail, x 21 · z 17.5);
       below it the bed is dry. No pool here (mondo: "this is dead man's cave"). */
    water(row) {
        if (row.k === 'pool') return (row.x > 0 && row.z > 0) ? null : row;
        if (row.k !== 'stream') return row;
        const pts = row.pts.filter(q => !(q[0] > 21.01 && q[1] > 17.51)); return pts.length === row.pts.length ? row : pts.length >= 2 ? Object.assign({}, row, { pts }) : null;
    },
    tailor(ctx) {
        const { plot, cell, N, C, W, PL, HALF, gx, gc, r2, rnd, features, props, doors, taken, count, h0, centre, put, dec, tree, native, hput, hdec, life, fly, sow, softAt, DIST } = ctx;
        { const p = plot['P03-05']; for (let ly = 9; ly <= 10; ly++) for (let lx = 1; lx <= 10; lx++) cell[p.y * N + ly][p.x * N + lx] = 'g';
          for (let ly = 5; ly <= 8; ly++) for (let lx = 8; lx <= 10; lx++) cell[p.y * N + ly][p.x * N + lx] = 'g';
          for (let lx = 4; lx <= 7; lx++) if (cell[p.y * N + 6][p.x * N + lx] === 't') cell[p.y * N + 6][p.x * N + lx] = 'p'; }   // the alley from the plot's path to the cabin porch
    },
    /* THE CUT (bake-woods.js): this district's later changes to its squares */
    cut(ctx) {
        const { cell } = ctx;
        /* THE DRY BED (mondo 11-16): below the culvert the creek's squares are bare rock (r), the plank decks are plain trail again (no water to cross),
           the Pool's squares are grass. No tree square is touched. */
        for (let cy = 36; cy < 72; cy++) for (let cx = 36; cx < 72; cx++) { const ch = cell[cy][cx], pool = cx >= 50 && cx <= 58 && cy >= 62 && cy <= 70;
            if (ch === 'w') cell[cy][cx] = pool ? 'g' : (cy <= 40 && cx <= 42) ? 'w' : 'p'; else if (ch === 'b') cell[cy][cx] = 'p'; }   // the bed is DIRT (mondo 11-16: "the riverbed is supposed to be dirt")
        [BED].forEach(q => { for (let cy = q[2]; cy <= q[3]; cy++) for (let cx = q[0]; cx <= q[1]; cx++) { cell[cy][cx] = 'p'; } });
        /* THE RIMS (mondo 11-16: "I still need to be able to walk along the edges of the creek"): one square of dirt along each rim of the ravine, trail to east wall */
        for (let cx = 56; cx <= 71; cx++) for (const cy of [53, 56]) if (cell[cy][cx] === 't') cell[cy][cx] = 'p';
    },
    /* THE LATE CUT (bake-woods.js, 2026-11-17): square changes made AFTER every piece is set down, so no piece moves (the helpers stand things on a plot's
       grass squares: a grass square changed in `cut` would re-seat every piece of its plot). THE BED YOU FOLLOW's squares, the cabin's new ground, the ledge
       behind the Rocks; the two stubs of the old bed line go back to forest. */
    late(ctx) {
        const { plot, cell, N } = ctx, set = (id, lx, ly, ch, only) => { const p = plot[id], x = p.x * N + lx, y = p.y * N + ly; if (!only || only.indexOf(cell[y][x]) >= 0) cell[y][x] = ch; };
        for (const id of ['P04-05', 'P03-05']) for (let lx = 0; lx < N; lx++) { BEDROWS.forEach(ly => set(id, lx, ly, 'p')); set(id, lx, 5, 'p', 't'); set(id, lx, 8, 'p', 't'); }   // the Hollow, the Gully: the bed and its two rims
        for (let lx = 0; lx < 8; lx++) BEDROWS.forEach(ly => set('P04-04', lx, ly, 'p'));                                             // the Dry Creek, lower: straight east to the ramp
        for (let lx = 1; lx <= 7; lx++) { set('P04-03', lx, 8, 'p'); if (lx >= 3) set('P04-03', lx, 9, 'p'); }                          // the Dry Creek, upper: out of the pipe, east
        set('P04-03', 8, 8, 'p'); set('P04-03', 8, 7, 'p'); for (let lx = 8; lx < N; lx++) BEDROWS.forEach(ly => set('P04-03', lx, ly, 'p'));
        for (let lx = 3; lx <= 5; lx++) for (const ly of [10, 11]) set('P04-03', lx, ly, 't', 'p');                                  // the old line's stubs: forest again
        for (let lx = 5; lx <= 6; lx++) for (const ly of [0, 1, 2]) set('P04-04', lx, ly, 't', 'p');
        for (let lx = 8; lx <= 10; lx++) for (const ly of [0, 1, 2]) set('P03-05', lx, ly, 'g');                                       // THE CABIN's new ground: the Gully's north-east corner, off the bed's line
        for (let lx = 3; lx <= 8; lx++) set('P03-04', lx, 0, 'r'); set('P03-04', 5, 2, 'r');   // (and the square before the gate: the old trail's leg north went back to forest with the move, so the gate could not be reached)                                                                    // THE BACK OF THE ROCKS: bare rock behind the crag, through the gate
    },
    /* THE DRESSING: the landmark, the set pieces and the natives (ported from the old rooms) */
    dress(ctx) {
        const { plot, cell, N, C, W, PL, HALF, gx, gc, r2, rnd, features, props, doors, taken, count, h0, centre, put, dec, tree, native, hput, hdec, life, fly, sow, softAt, DIST } = ctx;
        for (let cx = 56; cx <= 71; cx++) { taken.add(cx + ':54'); if (cx <= RAMP[1] || cx >= 69) taken.add(cx + ':55'); }   // THE RAVINE: the ramp, a clear lane down the bed and the mouth's apron hold no piece
        { /* THE CRAG (2026-11-16): mondo, "the mouth is the cave": the sewer mouth at the ravine's end is the district's cave, so the crag wears no drain
             mouth any more. It stands on the plan's own rock squares now (row 1 of the plot + the two arms on row 2), a horseshoe open to the clearing
             with the north trail walking through its back; it stood two squares south before, across the alley. ONE feature row stays here (an old
             pass keeps its count of feature rows); the rest is build(). */
          const p = plot['P03-04'], X = p.x * N, Y = p.y * N;
          features.push({ k: 'plateau', x: gx(X + 7), z: gc(Y + 1), w: 7, d: 3.5, h: 6.5, edge: 0.08 });
          props.push({ key: 'graffiti_wall', x: r2(gx(X + 7) + 1), z: r2(gx(Y + 2) + 0.1), face: 180 });
          [[3, 2], [4, 1], [6, 1], [7, 1], [8, 2], [7, 2]].forEach(q => taken.add((X + q[0]) + ':' + (Y + q[1]))); put('P03-04', 'cave_torch', 2, -1); dec('P03-04', 'wet_floor_sign', -1, 1); }
        native('P04-05', 'swamp monster', -1, 1, 60); native('P04-05', 'mothman', 1, -1, 300);   // THE HORROR PASS: the thing in the Pool, and the one above it
    },
    /* THE HORROR PASS (mondo 11-15): it gets worse the farther you walk from the Stair */
    horror(ctx) {
        const { plot, cell, N, C, W, PL, HALF, gx, gc, r2, rnd, features, props, doors, taken, count, h0, centre, put, dec, tree, native, hput, hdec, life, fly, sow, softAt, DIST } = ctx;
        hdec('P03-03', 'warning_tape', 0, 0, { y: 0.01 }); hdec('P03-03', 'garbage_bag', 1, 1);
        hdec('P04-03', 'garbage_bags', 0, 0); hdec('P04-03', 'garbage_bags', 1, 1); hdec('P04-03', 'meshy_burlap_sack', -1, 1);
        hdec('P05-03', 'warning_tape', 0, 0, { y: 0.01 }); hdec('P05-03', 'psx_flashlight_1', 1, 0);
        hput('P03-04', 'skull_pile', 2, 2); hdec('P03-04', 'skull', 0, 2); hdec('P03-04', 'skull', -2, 1); hdec('P03-04', 'psx_cobweb_1', 1, 0, { y: 1.4 }); native('P03-04', 'ghoul', -2, 2, 60); native('P03-04', 'flesheater', 3, 1, 300);
        hput('P04-04', 'trap_coffin_wood', 0, 0, { y: -0.28, face: 30 }); hput('P04-04', 'trap_coffin_wood', 2, 1, { y: -0.34, face: 300 }); hdec('P04-04', 'trap_coffin_lid', 1, -1);
        hdec('P05-04', 'psx_fish_skeleton_mp_1', 0, 0, { y: 0.02 }); hput('P05-04', 'psx_metal_barrel_mp_1', 1, 1); hput('P05-04', 'psx_metal_barrel_mp_1', -1, 1);
        { const p = plot['P03-05'], X = p.x * N, Y = p.y * N, tk = (x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) taken.add((X + x) + ':' + (Y + y)); };   // THE GULLY's yard
          props.push({ key: 'trailer_home_4', x: r2(gx(X + 1) + 8.75), z: gx(Y + 10), face: 0 }); tk(1, 5, 9, 10);          // 5 x 2 squares
          props.push({ key: 'school_bus', x: gc(X + 8), z: gc(Y + 9), face: 90 }); tk(7, 9, 9, 9);                             // 3 x 1 squares, nose east
          /* THE CABIN (2026-11-15, mondo: "would rather you architect a wooden cabin like the building's in disaster city so i can actually walk inside of it"):
             a walk-in building made the city's way = one hollow `texbuilding` (skin off: the walls you bump into, the doorway, the swinging leaf, the inside's
             wall / floor / ceiling) + one `k: 'arch'` row for the look. 3 squares along its front x 2 deep, its front to the WEST (the path), a porch on the
             square row before it. Row frame: +x along the front, +z out of the front. The Meshy `woods_cabin` model stays in the catalogue, unused here. */
          { const cx = gx(X + 10), cz = r2(gx(Y) + 5.25) /* (2026-11-17, THE BED YOU FOLLOW: the cabin stood on squares 5 to 7, the bed's line; it stands on 0 to 2 now, its porch on the north bank's path) */, w = 10.5, d = 7, H = 3.5, E = 0.05, WD = 'urban:WoodGeneric1b', WD2 = 'urban:WoodGeneric1a', SH = 'urban:WoodGeneric2a', FL = 'urban:WoodFlooring1d';
            const LOG = 0xcdbb9f, DARK = 0x7d6c58, MOSS = 0x9fb089, STONE = 0xd6d2c4;   // lifted 11-16 (the interior pass): a tint multiplies the sheet and the building tint, the old ones drew near black
            const row = { k: 'texbuilding', id: 'woods:cabin', x: cx, z: cz, w, d, rot: 90, storeys: 1, seed: 1, skin: false, hollow: true, leaf: 'leaf_shabby_wood', keyIn: WD2, floorIn: FL };
            features.push(row);
            const L = w - 0.12, cols = Math.round(L / 1.75), cw = L / cols, lx = r2(-L / 2 + (Math.floor((cols - 1) / 2) + 0.5) * cw);   // data.js hqTexbDoor: the doorway's middle along the front
            const box = (x, y, z, sw, sh, sd, key, tint, o) => Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(sw), r2(sh), r2(sd)], key, tint }, o || {});
            const parts = [
                box(0, 0, 0, w + 2 * E, H, d + 2 * E, WD, LOG, { faces: 'blr', top: false, uv: [3.5, 1.75], gain: 1.5 }),                                     // the three blind log walls
                { s: 'quad', p: [0, 0, r2(d / 2 + E)], size: [r2(w + 2 * E), H], key: WD, tint: LOG, uv: [3.5, 1.75], gain: 1.5, hole: [lx, r2(cw), 2.2] },   // the front, its doorway cut
                { s: 'roof', form: 'gable', p: [0, H, 0], size: [w + 1.6, 2.7, d + 1.4], key: SH, tint: MOSS, keyEnd: WD, tintEnd: LOG, over: 0.5, roof: true },   // mossy shingles, the ridge along the front
                box(-w / 2, 0, d / 2, 0.42, H, 0.42, WD2, DARK), box(w / 2, 0, d / 2, 0.42, H, 0.42, WD2, DARK), box(-w / 2, 0, -d / 2, 0.42, H, 0.42, WD2, DARK), box(w / 2, 0, -d / 2, 0.42, H, 0.42, WD2, DARK),   // the corner logs
                box(0, 0, d / 2 + 0.08, w + 0.3, 0.3, 0.2, WD2, DARK), box(0, H - 0.28, d / 2 + 0.08, w + 0.3, 0.28, 0.2, WD2, DARK),                // the sill log and the top plate
                box(lx - cw / 2 - 0.1, 0, d / 2 + 0.1, 0.2, 2.35, 0.2, WD2, DARK), box(lx + cw / 2 + 0.1, 0, d / 2 + 0.1, 0.2, 2.35, 0.2, WD2, DARK), box(lx, 2.2, d / 2 + 0.1, cw + 0.4, 0.2, 0.2, WD2, DARK),   // the door frame
                /* two boarded windows on the front, one on each end wall */
                ...[-3.6, 3.3].flatMap(x => [box(x, 1.05, d / 2 + 0.06, 1.3, 1.2, 0.08, 'urban:GlassWindowResidentialShutter1', 0x8a8a80, { uv: 'fit', faces: 'f', top: false }),
                    box(x, 1.25, d / 2 + 0.14, 1.7, 0.22, 0.06, WD2, 0x8a7d68), box(x, 1.75, d / 2 + 0.14, 1.7, 0.22, 0.06, WD2, 0x7a6e5c)]),
                ...[-1, 1].flatMap(sd => [box(sd * (w / 2 + 0.06), 1.05, 0.6, 0.08, 1.2, 1.3, 'urban:GlassWindowResidentialShutter1', 0x8a8a80, { uv: 'fit', faces: sd > 0 ? 'r' : 'l', top: false }),
                    box(sd * (w / 2 + 0.14), 1.45, 0.6, 0.06, 0.22, 1.7, WD2, 0x8a7d68)]),
                /* the porch: boards on the ground, four posts, a lean-to roof */
                /* THE FLOOR (mondo 11-15 "the cabin has a grass floor"): the ground rolls a few cm under the cabin and came up through the building's own thin floor,
                   so the boards are a real slab now, 16 cm proud of the ground, wall to wall; the porch boards sit at the same height */
                box(0, 0, 0, w - 0.1, 0.16, d - 0.1, FL, 0xc9b9a0, { uv: [1.75, 1.75] }),
                box(0, 0, d / 2 + 1.75, w, 0.16, 3.3, FL, 0xc9b9a0), ...[-w / 2 + 0.3, -1.9, 1.9, w / 2 - 0.3].map(x => box(x, 0, d / 2 + 3.2, 0.22, 2.55, 0.22, WD2, DARK)),
                { s: 'roof', form: 'shed', p: [0, 2.55, r2(d / 2 + 1.85)], size: [w + 1.0, 0.95, 3.9], key: SH, tint: MOSS, roof: true },
                /* the stone chimney up the back wall, its hearth inside */
                box(3.4, 0, -d / 2 - 0.5, 1.6, 6.6, 1.1, 'rocks_5', STONE, { roof: true }), box(3.4, 0, -d / 2 + 0.75, 2.2, 1.5, 0.9, 'rocks_5', STONE), box(3.4, 1.5, -d / 2 + 0.75, 2.6, 0.18, 1.0, WD2, DARK),
                /* THE INTERIOR PASS (2026-11-16): the hollow building's own ceiling draws black, so the room gets a LIT plank ceiling (drawn glow, no light) on four
                   dark beams, a warm wall coat, a mantel shelf, wall shelves, a plank bed frame and a firewood stack */
                box(0, H - 0.62, 0, w - 0.5, 0.05, d - 0.5, WD, 0xe8dcc0, { uv: [3.5, 1.75], glow: 0.55, under: true, roof: true }),   // under the building's own ceiling (3.18 m), or that one hides it
                box(-3.5, H - 0.88, 0, 0.26, 0.28, d - 0.5, WD2, DARK, { n: 3, step: [3.5, 0, 0], roof: true }), box(0, H - 0.92, 0, w - 0.5, 0.2, 0.22, WD2, DARK, { roof: true }),
                box(0, 0.16, -d / 2 + 0.3, w - 0.6, 1.0, 0.05, WD2, 0xa89478, { uv: [1.75, 1.0] }), box(-w / 2 + 0.3, 0.16, 0, 0.05, 1.0, d - 0.6, WD2, 0xa89478, { uv: [1.75, 1.0] }), box(w / 2 - 0.3, 0.16, 0, 0.05, 1.0, d - 0.6, WD2, 0xa89478, { uv: [1.75, 1.0] }),   // a boarded dado on three walls
                box(-1.2, 1.5, -d / 2 + 0.42, 2.4, 0.06, 0.34, WD2, DARK), box(-1.2, 2.05, -d / 2 + 0.42, 2.4, 0.06, 0.34, WD2, DARK),                                   // two wall shelves on the back wall
                box(3.4, 0.16, -d / 2 + 0.72, 1.1, 0.75, 0.5, null, 0x050505), box(3.4, 0.2, -d / 2 + 0.95, 0.7, 0.22, 0.2, null, 0xff7a20, { glow: 1 }),                // the hearth's mouth and its embers
                box(1.35, 0.16, -d / 2 + 0.55, 0.9, 0.5, 0.45, WD2, 0x8a7458, { uv: [0.3, 0.3] }),                                                                      // the firewood stack
                box(-3.5, 0.16, -1.75, 2.2, 0.3, 1.25, WD2, DARK),                                                                                                       // the bed's plank frame under the cot
                box(lx, 0.165, d / 2 - 1.0, 1.5, 0.02, 0.9, 'urban:CarpetPlain1c', 0x7a4a3a, { sides: false }),                                                          // the door mat
                /* a table built from parts by the front window */
                box(3.5, 0.74, 1.75, 1.5, 0.08, 0.9, WD2, 0x7a6a55), ...[[2.85, 1.4], [4.15, 1.4], [2.85, 2.1], [4.15, 2.1]].map(q => box(q[0], 0, q[1], 0.09, 0.74, 0.09, WD2, DARK)),
            ];
            features.push({ k: 'arch', id: 'woods:cabin:arch', x: cx, z: cz, rot: 90, parts });
            /* the inside (a row-frame spot to the room: rot 90 puts +x of the row on the room's +z, +z of the row on its -x) */
            const at = (rx, rz) => ({ x: r2(cx - rz), z: r2(cz + rx) });
            const inP = (key, rx, rz, o) => props.push(Object.assign({ key }, at(rx, rz), o || {}));
            inP('cot', -3.5, -1.75, { face: 0, y: 0.46 }); inP('sea_chest', -2.1, -1.75, { face: 90 }); inP('rocking_chair', 0.4, -2.1, { face: 20 }); inP('retro_radio', -4.6, -0.6, { y: 0.8 }); inP('rug_round', -0.9, 0.2, { y: 0.01 });
            inP('cauldron', 3.4, -1.5); inP('skull', 3.2, 1.75, { y: 0.83, face: 250 }); inP('candle', 3.9, 1.6, { y: 0.83 }); inP('psx_vhs_tape_1', 3.5, 2.0, { y: 0.83 }); inP('psx_hand_saw_1', 1.9, -2.9, { y: 0.02 });
            inP('psx_cobweb_1', -4.9, -3.1, { y: 2.3 }); inP('psx_cobweb_2', 4.9, 3.1, { y: 2.3 }); inP('trap_bear_shut', 1.6, 2.6); inP('meshy_burlap_sack', -1.8, -2.8); inP('wooden_bucket', 1.2, -2.9);
            inP('railway_lantern', lx + 1.6, d / 2 + 2.4);   // on the porch boards
            /* THE INTERIOR PASS: lived in, then left. Blockers on the squares' middles (the cot, the table), the rest against the walls or off the middles;
               the door's square and the way to the hearth stay clear. Every lit piece carries noLight (the room's real lights are the torches and fires). */
            inP('psx_wardrobe_mp_1', -4.55, 1.1, { face: 90 }); inP('psx_bedside_table_1', -4.6, -0.35, { face: 90 }); inP('psx_lamp_1_on', -4.6, -0.35, { y: 0.8, noLight: true });
            inP('psx_armchair_1', 1.5, -1.3, { face: 60 }); inP('psx_carpet_mp_1', 1.9, -0.9, { y: 0.17, face: 90 }); inP('psx_shelf_mp_3', 4.75, -0.6, { face: 270 });
            inP('psx_canned_food_mp_1', -1.9, -3.08, { y: 1.72 }); inP('psx_canned_food_mp_1', -1.6, -3.08, { y: 1.72 }); inP('psx_tin_can_mp_1_rusty', -0.7, -3.08, { y: 1.72 }); inP('psx_book_mp_1', -1.0, -3.08, { y: 2.27 }); inP('psx_clock_1', -1.9, -3.08, { y: 2.27 });
            inP('psx_painting_1', -w / 2 + 0.36, -1.9, { y: 1.9, face: 90 }); inP('wall_chains', 4.9, 2.4, { face: 270 }); inP('psx_butcher_knife_mp_1', 3.1, 2.05, { y: 0.83, face: 40 }); inP('psx_plate_mp_1', 3.8, 1.9, { y: 0.83 });
            inP('psx_wooden_crate_2', -1.6, 2.75); inP('psx_jerrycan_1', -0.9, 2.95); inP('psx_glass_bottle_1', 3.4, -2.75, { y: 1.86 }); inP('hw_candles', 4.0, -2.75, { y: 1.86 }); inP('psx_ceiling_lamp_1_on', 0, 0, { y: 2.42, noLight: true });
            inP('psx_old_mattress_mp_1', -3.5, 2.5, { face: 90, y: 0.17 }); inP('psx_pillow_mp_1', -4.3, -1.75, { y: 0.78 });
            /* THE PACK PASS (2026-11-30, mondo: "use those and these to dress the woods"): the medieval hut pack (`mh_*`), the western pack (`west_*`) and the
               melee pack (`mel_*`, tools as decor). Row frame here: the back wall (row -z) is the room's +x, so a `_lean` tool or a wall piece facing the room
               wears face 270. Every piece against a wall or on a top, the door's square and the way to the hearth clear. */
            inP('mel_axe_lean', 0.55, -3.12, { face: 270, y: 0.16 });                                                     // the hatchet against the back wall by the firewood
            inP('mel_frying_pan', 3.1, -2.75, { face: 200, y: 1.68, floor: true }); inP('west_stew_pot', 3.75, -2.75, { y: 1.68, floor: true });   // on the hearth's mantel
            inP('west_deer_head', 1.6, -3.22, { face: 270, y: 1.7, h: 1.0, floor: true });                                       // a stag over the firewood
            inP('mh_kerosene_lantern_lit', 4.25, 1.45, { y: 0.83, noLight: true }); inP('mel_hammer', 2.95, 1.4, { y: 0.83, face: 75 });   // on the table
            inP('mh_stool', 3.5, 0.7, { face: 15, y: 0.16 });                                                              // pulled up to the table
            inP('mel_sickle', -0.5, -3.08, { y: 2.11, face: 90, floor: true }); inP('mh_pottery', -2.1, -3.08, { y: 2.11, floor: true });   // the top wall shelf
            inP('mh_sack', -4.75, 2.85, { face: 30, y: 0.16 }); inP('mh_crate', 4.65, 3.0, { y: 0.16 });                   // the front corners
            inP('mel_spade_lean', 2.3, 3.78, { face: 270, y: 0.16 }); inP('mel_pitchfork_lean', 2.95, 3.78, { face: 260, y: 0.16 }); inP('mh_barrel', -4.4, 4.1, { y: 0.16 });   // the porch: tools against the front wall, a rain barrel
            tk(8, 10, 5, 7); }
          hdec('P03-05', 'garbage_bag', 3, 2); hdec('P03-05', 'trap_bear_open', 2, -1); hdec('P03-05', 'meshy_burlap_sack', 0, 3); }
        hput('P05-05', 'trap_sarcophagus_box', 0, 0, { face: 90 }); hdec('P05-05', 'skull', 1, 1);
    },
    /* THE LIFE PASS (mondo 11-15): this district's own wood, its plants and its small animals */
    life(ctx) {
        const { plot, cell, N, C, W, PL, HALF, gx, gc, r2, rnd, features, props, doors, taken, count, h0, centre, put, dec, tree, native, hput, hdec, life, fly, sow, softAt, DIST } = ctx;
        const OFF = { off: [70, 63, 127, 70] };   // nothing grows in the ravine's bed or on the apron
        sow('woods_thornvine', 26, [54, 54], 58, Object.assign({ h: 1.3, r0: 0.5 }, OFF)); sow('woods_gasplant', 14, [54, 54], 58, Object.assign({ h: 1.1, r0: 0.4 }, OFF)); sow('mushroom2', 12, [54, 54], 58, Object.assign({ h: 0.38, r0: 0.25 }, OFF)); sow('stump', 12, [54, 54], 58, OFF);
        [['P03-03', 2, 2], ['P04-03', -2, 2], ['P05-03', 2, -2], ['P04-04', -2, -2], ['P05-04', 2, 2], ['P04-05', 3, 2], ['P05-05', -2, 2]].forEach(d => { const q = hput(d[0], 'dead_snag', d[1], d[2], { face: Math.round(rnd() * 360) });
            if (q && rnd() < 0.6) props.push({ key: 'crow', x: gc(q[0]), z: gc(q[1]), y: 4.5, face: Math.round(rnd() * 360) }); });
        DIST('M').forEach((id, i) => { life(id, 'woods_gasplant', { h: 1.3 }); if (i % 2) life(id, 'crow'); });
        /* (the five frogs went with the water, 2026-11-16) */
    },
    /* THE EXTERIOR PASS (2026-11-16, the pilot thread, on mondo's brief at the top of this file). New rows only, on this district's own dice. */
    build(ctx) {
        const { plot, N, gx, gc, r2, features, props, rnd } = ctx;
        /* ── THE CRAG: the west block and the two arms, the rock skin, the lintel over the trail's way through ── */
        { const p = plot['P03-04'], X = p.x * N, Y = p.y * N, ox = gc(X + 5), oz = gc(Y + 1);   // the row's origin = the way through (plot square 5, 1)
          features.push({ k: 'plateau', x: gc(X + 4), z: gc(Y + 1), w: 3.5, d: 3.5, h: 6, edge: 0.08 }, { k: 'plateau', x: gc(X + 3), z: gc(Y + 2), w: 3.5, d: 3.5, h: 3.5, edge: 0.08 },
              { k: 'plateau', x: gc(X + 8), z: gc(Y + 2), w: 3.5, d: 3.5, h: 3.5, edge: 0.08 });
          const sk = (x, z, w, d, h, t) => box(x, 0, z, w + 0.12, h + 0.06, d + 0.12, ROCK, t, { uv: [3.5, 3.5] });
          features.push({ k: 'arch', id: 'woods:M:crag', x: ox, z: oz, parts: [
              sk(-3.5, 0, 3.5, 3.5, 6, T_ROCK), sk(5.25, 0, 7, 3.5, 6.5, T_ROCK), sk(-7, 3.5, 3.5, 3.5, 3.5, T_ROCK2), sk(10.5, 3.5, 3.5, 3.5, 3.5, T_ROCK2),
              box(0, 4.1, 0, 3.8, 2.6, 4.1, ROCK, T_ROCK2, { uv: [3.5, 3.5], under: true }),
              rock(-3.6, 6, 0.2, 2.5, 2.2, 1.1, 6), rock(4.2, 6.5, -0.2, 3.2, 3.0, 1.2, 7), rock(7.4, 6.5, 0.4, 2.2, 1.7, 0.8, 5, T_ROCK2), rock(0.2, 6.7, 0, 2.3, 1.5, 0.9, 6, T_ROCK2),
              rock(-7, 3.5, 3.4, 2.3, 1.6, 0.8, 5), rock(10.5, 3.5, 3.5, 2.4, 1.9, 0.9, 6), rock(-7.4, 0, 0.1, 2.9, 5.0, 1.3, 6, T_ROCK2), rock(11.2, 0, 0.2, 3.1, 5.4, 1.4, 7, T_ROCK2),
              rock(-5.2, 0, -2.6, 2.4, 3.4, 1.0, 5, T_ROCK2), rock(6.5, 0, -2.8, 2.9, 4.2, 1.2, 6, T_ROCK2), rock(-9.4, 0, 4.2, 1.7, 2.2, 0.7, 5), rock(13, 0, 4.4, 1.9, 2.6, 0.8, 5),
          ] }); }
        /* ── THE BED YOU FOLLOW (the top of this file): the cut, the two ramps, the rock on the walls and the rims. A cut is a sunk plateau at its deepest and a ramp
              laid in it (a ramp only ever RAISES the ground: until 2026-11-17 the ravine's ramp lay on uncut ground and did nothing; the bed ended at a 3.5 m drop) ── */
        { const SUNK = [['P04-04', 8, 11, SHALLOW, 0, 0.5], ['P04-05', 0, 11, SHALLOW, 0.5, 0.5], ['P03-05', 0, 11, SHALLOW, 0.5, 0.5], ['P05-04', 0, 11, DEEP, 0.5, 1]];   // [plot, first square, last, depth, past its west side m, past its east]
          const SLOPE = { 'P04-04': [8, 12, 0, SHALLOW, 0], 'P05-04': [0, 5, SHALLOW, DEEP, 0.5] };                                        // the two ramps: [from square line, to, depth there, depth here, start past the west side m]
          const depthAt = (id, lx) => { const sl = SLOPE[id], dp = SUNK.find(q => q[0] === id)[3]; if (!sl) return dp; const t = Math.max(0, Math.min(1, (lx + 1 - sl[0]) / (sl[1] - sl[0]))); return sl[2] + (sl[3] - sl[2]) * t; };   // at a square's east (deeper) line
          SUNK.forEach(q => { const p = plot[q[0]], X = p.x * N, Y = p.y * N, x0 = gx(X + q[1]) - q[4], x1 = gx(X + q[2] + 1) + q[5];
              features.push({ k: 'plateau', x: r2((x0 + x1) / 2), z: gx(Y + 7), w: r2(x1 - x0), d: 7, h: q[3], absY: true, sink: true, edge: 0.25 }); });
          Object.keys(SLOPE).forEach(id => { const sl = SLOPE[id], p = plot[id], X = p.x * N, Y = p.y * N;
              features.push({ k: 'ramp', x0: gx(X + sl[0]) - sl[4], z0: gx(Y + 7), x1: gx(X + sl[1]), z1: gx(Y + 7), w: 7, h0: sl[2], h1: sl[3], edge: 0.05, absY: true }); });
          /* the walls' rock skin, a plot a row: one slab a square of wall, from the bed to a little over the rim; small stones on the lip (the rims are walked); loose stone on the bed */
          SUNK.forEach(q => { const id = q[0], p = plot[id], X = p.x * N, Y = p.y * N, ox = gx(X + 6), oz = gx(Y + 7), P = [], mouth = id === 'P05-04';
              for (let lx = q[1]; lx <= q[2]; lx++) { const top = depthAt(id, lx); if (top > -0.4) continue; const apron = mouth && lx >= 9;
                  [-1, 1].forEach(sd => { const x = gc(X + lx) - ox, z = sd * 3.55;
                      P.push(box(x, top - 0.3, z, 3.6, 0.42 - top, 0.3, apron ? CONC : ROCK, apron ? T_CONC : (lx + (sd > 0 ? 1 : 0)) % 2 ? T_ROCK : T_ROCK2, { uv: [3.5, 3.5] }));
                      if (!apron && rnd() < 0.45) { const r = 0.3 + rnd() * 0.35; P.push(rock(x + (rnd() - 0.5) * 2.6, 0, z + sd * 0.1, r, 0.25 + rnd() * 0.45, r * 0.5, 5, rnd() < 0.5 ? T_ROCK : T_ROCK2)); } }); }
              const n = mouth ? 9 : 5, bx0 = mouth ? gx(X + 5) : gx(X + q[1]), bw = mouth ? 13 : (q[2] - q[1] + 1) * 3.5;
              for (let i = 0; i < n; i++) P.push(rock(bx0 + rnd() * bw - ox, mouth ? DEEP : q[3], (rnd() - 0.5) * 2.4 + (rnd() < 0.5 ? -1.6 : 1.6), 0.35 + rnd() * 0.5, 0.3 + rnd() * 0.5, 0.2, 5, T_ROCK2));
              /* the last three squares before the mouth are a concrete apron (mondo: "a little part at the end that turns into concrete") */
              if (mouth) P.push(box(gx(69) + 5.25 - ox, DEEP - 0.1, 0, 10.6, 0.16, 7.1, CONC, T_CONC, { uv: [3.5, 3.5] }), box(gx(69) - ox, DEEP - 0.1, 0, 0.35, 0.22, 7.1, CONC, T_CONC));
              features.push({ k: 'arch', id: mouth ? 'woods:M:ravine' : 'woods:M:bed:' + id, x: ox, z: oz, y: 0, parts: P }); });
          /* the dry wash above the cut: the bed's line sags a little, so the dirt reads as a bed (re-laid 2026-11-17 along the new line: the pipe, east, east) */
          [[49, 28.5], [56, 31.5], [63, 31.5], [70, 30], [77.5, 26.5], [47, 66.5], [54.5, 66.5], [62, 66.5]].forEach(q => features.push({ k: 'dip', x: q[0], z: q[1], r: 3.2, rz: 3.2, h: 0.7 })); }
        /* ── THE MOUTHS: a way out of the woods underground is a masonry head with BLACKNESS in its arch (mondo 11-16: "it should just be blackness").
              West-facing, on the east wall; the links' own ends are the tool's and stand where they stood. `y` = the foot (the ravine's bed for the sewer mouth). ── */
        const mouth = (id, z, y, ow, hs, H, Wd, key, tint) => { const fan = (x, r, k, t) => ({ s: 'roof', form: 'barrel', p: [x, hs, 0], size: [0.1, r, 2 * r], key: k, tint: t, keyEnd: k, tintEnd: t, uv: [1.75, 1.75], seg: 14 });
            features.push({ k: 'arch', id: 'woods:M:' + id, x: 123.6, z, y, parts: [
                box(1.3, 0, 0, 2.4, H, Wd, key, tint, { uv: [1.75, 1.75] }), box(1.3, H, 0, 2.9, 0.3, Wd + 0.6, CONC, T_CONC),
                fan(0, ow / 2 + 0.55, BRICK2, T_BRICK2), box(0.02, 0, -(ow / 2 + 0.28), 0.14, hs, 0.55, BRICK2, T_BRICK2, { uv: [1.75, 1.75] }), box(0.02, 0, ow / 2 + 0.28, 0.14, hs, 0.55, BRICK2, T_BRICK2, { uv: [1.75, 1.75] }),
                fan(-0.08, ow / 2, null, BLACK), box(-0.08, 0, 0, 0.1, hs, ow, null, BLACK),
                box(-1.6, 0, -(Wd / 2 + 1.1), 3.6, H * 0.6, 0.6, key, tint, { ry: 150, uv: [1.75, 1.75] }), box(-1.6, 0, Wd / 2 + 1.1, 3.6, H * 0.6, 0.6, key, tint, { ry: 30, uv: [1.75, 1.75] }),
            ] }); };
        mouth('sewermouth', 66.5, DEEP, 5.4, 2.1, 6.2, 9.5, BRICK, T_BRICK);      // THE CAVE: the big sewer mouth at the end of the dry bed (link sewers_drain)
        mouth('stormdrain', 14, null, 4.6, 2.2, 5.6, 9, CONC, T_CONC);            // the Storm Drain: up to the street (link streets_drain)
        mouth('tunnelway', 115.5, null, 4.4, 2.0, 5.2, 8.5, BRICK, T_BRICK2);     // the Tunnel Way (link woods_sewer)
        /* ── THE DRESSING PASS (2026-11-16): "where things get dumped", and where the kids from the school hang out. Blockers on a square's middle (hput), small
              things off it (hdec); the bed's pieces stand at its edges, the middle and the ramp stay clear; nothing on the concrete apron; every glow noLight. ── */
        { const { hput, hdec } = ctx, B = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z), face: Math.round(rnd() * 360) }, o || {}));
          /* the Rocks: the fire ring under the crag */
          hput('P03-04', 'campfire', 0, 1, { noLight: true }); hdec('P03-04', 'fallen_log', -1, 2); hdec('P03-04', 'fallen_log', 1, 2); hdec('P03-04', 'psx_glass_bottle_1', 1, 1); hdec('P03-04', 'psx_glass_bottle_2', -1, 1);
          hdec('P03-04', 'psx_tin_can_mp_1_rusty', 0, 2); hdec('P03-04', 'skateboard', 2, 2); hdec('P03-04', 'garbage_bag', -2, 3);
          /* the Gully's yard */
          hput('P03-05', 'crashed_car', -2, 2); hput('P03-05', 'dumpster', 3, 3); hdec('P03-05', 'tire_stack', 1, 3); hdec('P03-05', 'tire_stack', -3, 3); hdec('P03-05', 'ebd_house_washer', 2, 4); hdec('P03-05', 'mini_fridge', 0, 4);
          hdec('P03-05', 'psx_old_mattress_mp_1', -1, 4); hdec('P03-05', 'psx_metal_barrel_mp_2', 4, 2); hdec('P03-05', 'psx_jerrycan_1', -4, 4); hdec('P03-05', 'metal_trash_can', 4, 4); hdec('P03-05', 'psx_car_battery_1', -2, 4);
          /* the Culvert, the Storm Drain, the Tunnel Way, the Hollow, the Sewer Mouth's bank */
          hdec('P03-03', 'psxg_rock_1', -1, 0); hdec('P03-03', 'psxg_rock_3', 0, 1); hdec('P03-03', 'fallen_log', 1, -1); hdec('P03-03', 'psx_tin_can_mp_1_rusty', 0, 0);
          hdec('P05-03', 'traffic_barrel', 0, 1); hdec('P05-03', 'traffic_barrel', 1, 0); hdec('P05-03', 'metal_trash_can', -1, 1); hdec('P05-03', 'psxg_dead_bush_1', 1, 1);
          hdec('P05-05', 'psx_metal_barrel_mp_3', -1, 0); hdec('P05-05', 'psx_wooden_crate_3', 1, -1); hdec('P05-05', 'garbage_bags', 0, 1); hdec('P05-05', 'psxg_dead_bush_2', -2, 1); hdec('P05-05', 'psxg_dead_bush_1', 2, 0);
          hdec('P04-05', 'meshy_rowboat', 0, 0); hdec('P04-05', 'psxg_dead_bush_1', -2, 0); hdec('P04-05', 'psxg_dead_bush_2', 2, 1); hdec('P04-05', 'psxg_dead_bush_1', 1, -2); hdec('P04-05', 'psxg_rock_1', -1, 2); hdec('P04-05', 'psxg_rock_2', 2, -1); hdec('P04-05', 'fallen_log', -2, -2);
          hput('P05-04', 'dumpster', -2, -1); hdec('P05-04', 'tire_stack', 1, -1); hdec('P05-04', 'garbage_bags', -1, 0); hdec('P05-04', 'psx_glass_bottle_1', 0, 1); hdec('P05-04', 'fallen_log', 2, 0);
          hdec('P04-04', 'psxg_dead_bush_2', -1, 1); hdec('P04-04', 'psx_tin_can_mp_1_rusty', 0, 0); hdec('P04-03', 'psxg_rock_2', 0, 0); hdec('P04-03', 'psxg_dead_bush_1', 1, 0);
          /* the upper bed: a car that never made it out, tyres, a mattress */
          /* (2026-11-17, THE BED YOU FOLLOW: all of these lay on the old line, which ran south off the upper plot; each is moved onto the new line on its own plot) */
          props.push({ key: 'crashed_car_2', x: gc(54), z: gc(45), face: 250 }); B('tire_stack', 64.4, 34.4); B('psx_old_mattress_mp_1', 59.8, 33.9); B('psx_glass_bottle_2', 50.2, 68.9); B('psxg_rock_2', 51.2, 29.4); B('psxg_rock_3', 53.3, 65.2);
          /* the ravine's bed: a sofa and a television against the south wall, barrels and a crate on the north, tags on both walls */
          B('garbage_bags', 85.2, 68.9); B('psx_sofa_1', 89.5, 68.9, { face: 0 }); B('psx_tv_mp_1', 91.9, 69.0, { face: 300 }); B('psx_glass_bottle_1', 88.1, 68.2); B('psx_glass_bottle_2', 90.6, 67.9); B('psx_tin_can_mp_1_rusty', 89.9, 68.1);
          B('psx_metal_barrel_mp_2', 95.6, 64.1); B('psx_metal_barrel_mp_3', 96.7, 64.3); B('psx_wooden_crate_3', 93.4, 64.2); B('tire_stack', 102.3, 68.9); B('psx_old_mattress_mp_1', 106.4, 64.4, { face: 80 }); B('skateboard', 109.2, 68.6);
          B('psxg_rock_2', 99.4, 64.0); B('psxg_rock_4', 111.6, 68.9); B('traffic_barrel', 114.6, 64.0);
          props.push({ key: 'graffiti_wall', x: 100.5, z: 63.3, face: 180 }, { key: 'graffiti_wall', x: 108, z: 69.7, face: 0 }, { key: 'graffiti_wall', x: 45.5, z: 28.1, face: 180 }); }
        /* ── THE MODEL LIST PASS (2026-11-16, mondo's rule THE MODEL LIST FIRST: the first dressing was built from the catalogue rows I already knew). Found in
              MODEL_LIST.md and missed: the Halloween pack's corpses and body parts (`hw_body*`, `hw_part*`: the dead man of Dead Man's Cave), the bones
              (`femur`, `ulna`), the bats, the stray cat, the playground's swing, the party's cups and cooler, cinder blocks, bricks, sandbags, cones,
              the camping tent, the full skip. ── */
        { const { hput, hdec } = ctx, B = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z), face: Math.round(rnd() * 360) }, o || {}));
          /* the dead man: in the bed, a few steps short of the mouth, with what is left near him; more of it where the ghoul and the flesheater stand */
          B('hw_body', 112.4, 68.6, { face: 70 }); B('hw_part_3', 110.9, 68.9); B('hw_part_6', 113.6, 67.9); B('femur', 108.4, 64.2); B('ulna', 107.6, 64.6); B('psx_flashlight_1', 111.5, 67.8);
          hdec('P03-04', 'hw_part_2', -3, 1); hdec('P03-04', 'hw_part_7', 3, 2); hdec('P03-04', 'femur', -2, 2); hdec('P04-05', 'hw_body_2', 1, 1); hdec('P04-05', 'hw_part_4', 0, 2); hdec('P04-05', 'ulna', -1, 1);
          /* bats over the three mouths (small things in the air: no square) */
          [[121, 66.5, -1.2], [120, 65, 0.4], [121.5, 68, 1.6], [121, 14, 3.4], [120.5, 15.5, 4.1], [121, 115.5, 3.2], [120.4, 114, 3.9]].forEach((q, i) => B(i % 2 ? 'bat_brown' : 'bat_black', q[0], q[1], { y: q[2] }));
          /* the party under the crag, the stray in the yard, the swing nobody uses in the Hollow, a camp by the Tunnel Way */
          hdec('P03-04', 'solo_cup', 1, 1); hdec('P03-04', 'solo_cup', 0, 2); hdec('P03-04', 'solo_cup', -1, 1); hdec('P03-04', 'beach_cooler', 1, 2); hdec('P03-04', 'meshy_cinder_block', -1, 2);
          hdec('P03-05', 'cat', 2, 3); hput('P03-05', 'ind_skip_full', -4, 3); hdec('P03-05', 'meshy_cinder_block', 1, 4); hdec('P03-05', 'hw_bricks', 3, 4); hdec('P03-05', 'traffic_cone', -1, 3);
          hput('P04-05', 'play_swing', -1, -1); hput('P05-05', 'camping_tent', -1, -1); hdec('P05-05', 'solo_cup', 0, 0); hdec('P05-05', 'meshy_cinder_block', 1, 0);
          B('meshy_sandbags', 116.2, 69.2, { face: 90 }); B('traffic_cone', 115.2, 63.9); B('hw_bricks', 97.8, 68.9); B('meshy_cinder_block', 94.3, 68.8); B('solo_cup', 90.2, 68.4); B('solo_cup', 88.6, 67.7);
          B('meshy_cinder_block', 67.5, 28.6); B('hw_bricks', 57.4, 69.3); B('hw_part_9', 65.2, 34.2); }   // (moved with the car, above)
        /* ── THE BACK OF THE ROCKS (2026-11-17, mondo: "give the Rocks' gate somewhere to lead"; THE NAME AND THE PLACE ARE AN IDEA OF CLAUDE'S, plain on purpose,
              with no role in the game). On the One World map nothing stands north of the Rocks, so the trail through the crag's gate ended at the trees. Behind
              the crag is a ledge of bare rock now (six squares, `late` above), where somebody has been sleeping: catalogue pieces only, all new, nothing moved. ── */
        { const B = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z), face: Math.round(rnd() * 360) }, o || {}));
          B('psx_old_mattress_mp_1', 12.6, 43.7, { face: 90 }); B('psx_pillow_mp_1', 11.4, 43.7); B('hw_candles', 14.6, 44.7); B('psx_glass_bottle_1', 15.6, 43.1); B('psx_canned_food_mp_1', 16.2, 44.2);
          B('railway_lantern', 22.4, 44.9, { noLight: true }); B('solo_cup', 24.3, 43.3); B('skull', 29.4, 43.4); B('psx_wooden_crate_3', 30.2, 44.4);
          props.push({ key: 'graffiti_wall', x: 26, z: 45.4, face: 0 }); }
        /* ── THE CULVERT: where the creek's water goes under the trail for good, and the dry pipe it once came out of ── */
        { const head = (id, x, z, sd) => features.push({ k: 'arch', id: 'woods:M:' + id, x, z, hug: true, parts: [
              box(0, -1.4, 0, 7, 2.3, 0.6, BRICK, T_BRICK, { uv: [1.75, 1.75] }), box(0, 0.9, 0, 7.4, 0.16, 0.85, CONC, T_CONC), box(-3.8, -1.4, 0, 1, 2.7, 1, BRICK2, T_BRICK2, { uv: [1.75, 1.75] }), box(3.8, -1.4, 0, 1, 2.7, 1, BRICK2, T_BRICK2, { uv: [1.75, 1.75] }),
              box(0, -1.4, sd * 0.31, 2.6, 1.0, 0.06, null, BLACK), { s: 'roof', form: 'barrel', p: [0, -0.4, sd * 0.31], ry: 90, size: [0.06, 1.3, 2.6], key: null, tint: BLACK, keyEnd: null, tintEnd: BLACK, seg: 12 },
          ] });
          head('culvert:in', 21, 17.9, -1); head('culvert:out', 45.5, 27.7, 1); }
    },
};
