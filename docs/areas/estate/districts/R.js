/* THE ESTATE · THE RANCH (district R, the south-east nine: plots x 3..5 · y 3..5, squares sx 36..71 · sy 36..71, level 1, the
   Windmill 2). Repo tooling only: bake-estate.js loads this file through its one hook (THE DISTRICT FILES) and writes the room
   `site_prebuilt_skinwalker_estate` into data.js. One thread works this file; nobody else edits it.
   THE PLOTS (docs/areas/estate/layout.json):
     P03-03  The Pasture            level 1  open grass, cows
     P04-03  The Windmill           level 2  LANDMARK: the windmill
     P05-03  The Hay Field          level 1  bales
     P03-04  The Paddock            level 1  fenced ring, horses
     P04-04  The Barn               level 1  the barn (inside: new)
     P05-04  The Farmhouse          level 1  the farmhouse, porch (inside: new)
     P03-05  The Ranch Gate         level 1  gate, cattle grid
     P04-05  The Yard               level 1  chicken coop, trough
     P05-05  The Cow Field          level 1  cows, a fence out to the desert road
   WHAT STANDS HERE TODAY (4 passes + the model pass live; STOPPED 2026-11-16, waits mondo's look; notes: docs/notes/areas-complexes.md "THE ESTATE, DISTRICT R"):
     THE BARN (walk-in: a gambrel tin roof, barn red boards on a stone footing, white trim, sliding doors, the hayloft door under its hoist beam, a cupola
     and weathervane, a lean-to on posts down the east wall with the mower under it), the grain silo beside it (`ind_silo`), THE FARMHOUSE (walk-in: white
     boards, green shingles, a gable over the door, sashed windows with shutters, a railed porch, a smoking chimney), the Yard's hen house and its picket hen
     run, the water tower (`water_tower_west`), the trough and hand pump, THE WINDMILL (`decor_windpump_tower` + wheel) and its stock tank, the Paddock's ring
     rail with its gate, three horses and a trough, the Pasture's cows, trough and a trailer, the Hay Field's bales + a truck + a scarecrow, the kitchen garden
     and the picket fence by the farmhouse, THE RANCH GATE (two posts, a beam, the board RANCH, two leaves swung back) on the track from the
     house (squares 36 x 63..64), two trailers, the Cow Field's fence, tank, cows and the COW SHED (walked into), chickens, a sheep pen, a woodpile, power poles, an outhouse, the trailers' camp, eight lamp posts, five people: two cowboys, a goatman, a conspiracy
     theorist, a grey.
   MISSING / WAITING:
     - INSIDE (pass 2): the Barn has a hayloft (seen, not climbed: no stair model fits and no procedural stairs), stalls, pens, a feed store, a wagon;
       the Farmhouse a kitchen, a dining corner, a living room by the hearth and a bedroom. Neither has an upstairs.
     - no cattle grid at the gate (the plan names one): drawn flat it lay under the track; it wants a model.
     - the cowboy has no line (his old line named the three gates, which are gone); the goatman has none (lines are mondo's).
     - the Cow Field's "fence out to the desert road" leads nowhere: no door to the Desert exists (a way out = the tool's, mondo's call; not added).
     - Room 512's stable door `bay` (the Yard's south wall) and the Lodge's saloon door by the farmhouse porch are the tool's.
     - no residents with routines, no encounter table (mondo's baked tables), night seen (pass 4).
     - THE MODEL PASS (mondo 11-16, the wish-list models): PLACED: tractor, plough, wheelbarrow, pitchfork, saddle, pig (a pig pen), goat, rooster, duck,
       beehive, kennel, mailbox, clothes_line, sunflowers, cattle_skull, water_trough, braced_gate, + hay_cart, hay_rack, fence_with_gate, iron_lamp_post,
       outhouse, wooden_ladder, wooden_barrel, firewood_stack, axe_chopping_block, anvil, grindstone, antenna_dish, picnic_table, bbq_grill, wood_stove,
       oil_lamp, antler_trophy, tyre_swing, rose_bed, leafy_bush, bird_bath, wild_flowers, hawk, owl_perched.
     - STILL NEEDS A MODEL: a cattle grid, a round stock tank, a hand pump, wheat (the wheat patch was not made).
   THE HOOKS (bake-estate.js "THE DISTRICT FILES"; a file exports any of these, each is called with this district's own ctx):
     plan(ctx)    first of all: change the plan's squares (ctx.setRect(x0, y0, x1, y1, ch); 'c' = corn, anything else is walked).
     houses(ctx)  the main buildings (ctx.building: a hollow texbuilding + its drawn look; ctx.put: a prop in a building's own frame).
     sheds(ctx)   the out-buildings (same helpers).
     pieces(ctx)  drawn pieces on open ground (ctx.look) + their rows; ctx.flat(x0, y0, x1, y1) levels the ground under one.
     water(ctx)   pools, decks, rocks in the water.
     dress(ctx)   everything else: props (ctx.P on a square, ctx.dec off its middle), trees, rails, people (ctx.native), animals.
   ctx = { d, C, N, G, W, HALF, gx, gc, r2, PLAN, plot, cell, setRect, open, distAt, feat, props, npc, taken, building, put, look, sheet,
           windows, SOLID, U, WD, WD2, SHG, FLR, GLS, COR, BRK, SHUT, P, dec, tree, native, rail, rnd, flat, sayOf, O_FIELDS, O_GROUNDS, BUILT }.
   Squares are (sx 0..72 west to east, sy 0..72 north to south); gx() = a square's west / north line in metres, gc() = its middle.
   ctx.rnd / ctx.dec throw THIS district's own dice, so nothing here moves another district's pieces. Row ids start 'est:'.
   NOT YOURS (the tool's, shared: a note on docs/notes/claims.md before anyone touches them): the corn wall and the pines on it, the levels,
   the paint rule, the sky and shell, the ways out (the Woods gate, the house's front door, `bay`, `bay13`, the well, the Lodge door).
   Rules for district threads: docs/notes/areas-complexes.md "THE ESTATE, THE DISTRICT FILES". Rebake: `node bake-estate.js`. */
'use strict';
let BARN = null, FARM = null;   // the two walk-ins' handles (houses), used again by dress
/* THE LOOK (zone kit, district H's rules): white woodwork = no sheet + a pale colour (a tint only darkens a sheet), iron 0x1c1c20, lamps amber 0xff9a30 at glow 0.7,
   lit windows 0xf0c868 at 0.6, dark ones 0x2a3040. The Ranch's own: barn red on boards with `gain`, tin roofs, weathered grey timber for the yard's fittings. */
const WHITE = 0xece6d8, IRON = 0x1c1c20, AMBER = 0xff9a30, LIT = 0xf0c868, DARK = 0x2a3040, TIMBER = 0x9a8468, TINC = 0xb4babc, WATER = 0x4a7890;
const LAMP = { glow: 0.7 }, GW = { gain: 1.9 };   // GW: weathered timber = the board sheet lifted (the trim sheet draws near black)
module.exports = {
    /* THE PLAN: dirt under the barn's lean-to and the cow shed, a worn path from the barn's track to the farmhouse door */
    plan(ctx) { const { setRect } = ctx;
        setRect(36, 63, 38, 65, 'p'); setRect(58, 51, 60, 55, 'p'); setRect(67, 70, 70, 72, 'p'); setRect(55, 58, 66, 59, 'p'); setRect(65, 57, 66, 58, 'p');
    },
    /* THE AIR over the Ranch (bake-estate.js THE AIR BY DISTRICT; pass 4): chaff over the Hay Field, the Yard's and the barn's dust, pollen over the Pasture and
       the Paddock; the Cow Field, the Farmhouse and the gate keep the zone's fireflies */
    airZones() { return [{ sx0: 60, sy0: 36, sx1: 72, sy1: 48, kind: 'dust', color: 0xe0cc8a, n: 100, speed: 0.28 }, { sx0: 48, sy0: 48, sx1: 60, sy1: 72, kind: 'dust', color: 0xc8b494, n: 110, speed: 0.2 },
        { sx0: 36, sy0: 36, sx1: 48, sy1: 60, kind: 'motes', color: 0xfff2b8, n: 80, speed: 0.3 }]; },
    houses(ctx) { const { building, put, feat, r2, WD, WD2, SHG, FLR, GLS, COR, BRK, SHUT } = ctx;
        const TB = 0xa08a6a;                                                                                                   // the insides' timber
        const inb = (B, key, lx, lz, o) => put(B, key, lx, lz, Object.assign({ floor: true }, o || {}));                         // a prop on a walk-in's own floor
        const wallIn = (B, x0, z0, x1, z1, h) => { const p = B.at(x0, z0), q = B.at(x1, z1); feat({ k: 'wall', x0: p[0], z0: p[1], x1: q[0], z1: q[1], t: 0.25, h: h || 1.5, ghost: true, rail: false }); };   // the walker's block under a drawn partition
        const G1 = 1.75;                                                                                                       // the Ranch's ground over level 0 (a row's y of 1 m and over is a height over level 0)
        /* THE BARN (walk-in). PASS 1: a GAMBREL roof (two steep tin slopes + a low cap, the ridge front to back), barn red boards on a stone footing, white corner
           boards and belts, two big sliding doors on their rail, the hayloft door under a hoist beam, a louvre in the peak, windows down both long walls, a cupola with
           a weathervane, a lean-to on posts down the east wall. */
        BARN = building('barn', [51, 50, 58, 56, 'S'], 5.25, { leaf: 'leaf_barn', leafDouble: true, floorIn: 'dirt_2', keyIn: WD, storeys: 1 }, (a, w, d, door) => {
            const RED = 0xb8402f, DRED = 0x8a3226, TIN = 0x6a6e70, G = { gain: 1.7 }, f = d / 2, h2 = w / 2, lx = door.lx, H = 5.25, BX = 6.6, LOW = 4.6, CAP = 2.6;
            a.shell(w, H, d, WD, RED, door, [3.5, 1.75], G);
            a.box(0, 0, 0, w + 0.3, 0.5, d + 0.3, 'castle_wall', 0x8a8478, { faces: 'blr', top: false });                                          // the stone footing, open across the doors
            for (const s of [-1, 1]) { const x0 = s < 0 ? -h2 - 0.15 : lx + 3.6, x1 = s < 0 ? lx - 3.6 : h2 + 0.15; a.box((x0 + x1) / 2, 0, f + 0.1, x1 - x0, 0.5, 0.12, 'castle_wall', 0x8a8478); }
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * h2, 0.5, sz * f, 0.36, H - 0.5, 0.36, null, WHITE);                      // corner boards
            for (const sz of [-1, 1]) a.box(0, H - 0.12, sz * (f + 0.08), w + 0.3, 0.24, 0.14, null, WHITE);                                        // the belt under the gable
            /* the gambrel: the two steep slopes (a shed each, its high edge to the middle), the wall between them front and back, the low cap */
            const half = h2 + 0.4, span = half - BX;
            a.roof('shed', -(half + BX) / 2, H, 0, d + 0.12, LOW, span, COR, TIN, Object.assign({ ry: 90, keyEnd: WD, tintEnd: RED }, G));
            a.roof('shed', (half + BX) / 2, H, 0, d + 0.12, LOW, span, COR, TIN, Object.assign({ ry: 270, keyEnd: WD, tintEnd: RED }, G));
            a.box(0, H, 0, BX * 2, LOW, d + 0.12, WD, RED, Object.assign({ faces: 'fb', top: false, uv: [3.5, 1.75], roof: true }, G));
            a.roof('gable', 0, H + LOW, 0, d + 0.12, CAP, BX * 2 + 0.5, COR, TIN, Object.assign({ ry: 90, keyEnd: WD, tintEnd: RED }, G));
            for (const sz of [-1, 1]) a.box(0, H + LOW - 0.1, sz * (f + 0.1), BX * 2 + 0.3, 0.2, 0.12, null, WHITE, { roof: true });               // the belt at the roof's break
            /* the two sliding doors, run back either side of the doorway on their rail: red boards in white frames */
            for (const sd of [-1, 1]) { const cx = lx + sd * 2.2, z = f + 0.07;
                a.box(cx, 0.05, z, 2.3, 3.0, 0.08, WD, DRED, G);
                for (const y of [0.05, 1.5, 2.93]) a.box(cx, y, z + 0.05, 2.3, 0.14, 0.06, null, WHITE);
                for (const dx of [-1.08, 1.08]) a.box(cx + dx, 0.05, z + 0.05, 0.14, 3.0, 0.06, null, WHITE); }
            a.box(lx, 3.1, f + 0.16, 7.4, 0.12, 0.12, null, IRON); a.frame(door, d, null, WHITE);
            /* the hayloft door, its hoist beam and hook, the louvre in the peak */
            a.box(lx, H + 0.5, f + 0.09, 2.3, 2.5, 0.08, WD, DRED, Object.assign({ roof: true }, G));
            for (const y of [H + 0.45, H + 1.7, H + 2.95]) a.box(lx, y, f + 0.14, 2.5, 0.14, 0.07, null, WHITE, { roof: true });
            for (const dx of [-1.2, 0, 1.2]) a.box(lx + dx, H + 0.45, f + 0.14, 0.14, 2.6, 0.07, null, WHITE, { roof: true });
            a.box(lx, H + 3.5, f + 0.8, 0.24, 0.24, 1.9, WD2, 0x6a5038, { roof: true }); a.cyl(lx, H + 2.9, f + 1.55, 0.03, 0.6, null, IRON, { roof: true }); a.box(lx, H + 2.75, f + 1.55, 0.18, 0.16, 0.08, null, IRON, { roof: true });
            a.box(lx, H + LOW + 0.5, f + 0.09, 1.1, 1.1, 0.08, SHUT, 0xd8d2c4, { uv: 'fit', faces: 'f', top: false, roof: true });
            a.box(lx, H + LOW + 0.4, f + 0.13, 1.4, 0.12, 0.1, null, WHITE, { roof: true }); a.box(lx, H + LOW + 1.6, f + 0.13, 1.4, 0.12, 0.1, null, WHITE, { roof: true });
            /* windows: two on the front, four down each long wall (dark glass in white frames) */
            const winF = (x, y, sz) => { a.box(x, y, sz * (f + 0.06), 1.1, 1.1, 0.08, GLS, DARK, { glow: 0.05 }); for (const dy of [-0.12, 1.1]) a.box(x, y + dy, sz * (f + 0.1), 1.4, 0.12, 0.12, null, WHITE); for (const dx of [-0.6, 0, 0.6]) a.box(x + dx, y, sz * (f + 0.1), 0.1, 1.1, 0.1, null, WHITE); };
            const winS = (z, y, sx) => { a.box(sx * (h2 + 0.06), y, z, 0.08, 1.1, 1.1, GLS, DARK, { glow: 0.05 }); for (const dy of [-0.12, 1.1]) a.box(sx * (h2 + 0.1), y + dy, z, 0.12, 0.12, 1.4, null, WHITE); for (const dz of [-0.6, 0, 0.6]) a.box(sx * (h2 + 0.1), y, z + dz, 0.1, 1.1, 0.1, null, WHITE); };
            winF(-8.75, 1.5, 1); winF(8.75, 1.5, 1); winF(-6.1, 1.5, -1); winF(6.1, 1.5, -1);
            for (const z of [-7, -2.33, 2.33, 7]) { winS(z, 1.6, -1); if (Math.abs(z) > 7.5) winS(z, 1.6, 1); }
            a.box(0, 0.05, -f - 0.07, 3.2, 3.0, 0.08, WD, DRED, G); for (const y of [0.05, 1.5, 2.93]) a.box(0, y, -f - 0.12, 3.2, 0.14, 0.06, null, WHITE); for (const dx of [-1.55, 0, 1.55]) a.box(dx, 0.05, -f - 0.12, 0.14, 3.0, 0.06, null, WHITE);   // the back doors (shut)
            /* the cupola on the ridge and its weathervane */
            const RY = H + LOW + CAP;
            a.box(0, RY - 0.5, 0, 1.9, 1.7, 1.9, null, WHITE, { roof: true }); a.box(0, RY + 0.1, 0, 2.0, 0.8, 1.2, SHUT, 0xd8d2c4, { uv: 'fit', top: false, roof: true }); a.box(0, RY + 0.1, 0, 1.2, 0.8, 2.0, SHUT, 0xd8d2c4, { uv: 'fit', top: false, roof: true });
            a.roof('pyramid', 0, RY + 1.2, 0, 2.6, 1.3, 2.6, COR, TIN, G); a.cyl(0, RY + 2.5, 0, 0.04, 1.1, null, IRON, { roof: true }); a.box(0, RY + 3.3, 0, 1.0, 0.07, 0.05, null, IRON, { roof: true }); a.box(0.35, RY + 3.25, 0, 0.3, 0.3, 0.04, null, IRON, { roof: true });
            /* the lean-to down the east wall: a tin roof on five posts, open on three sides (squares 58..59 x 51..54) */
            const LX = h2 + 3.5, LZ = -1.75;
            a.roof('shed', LX, 3.0, LZ, 14.4, 1.3, 7.2, COR, TIN, Object.assign({ ry: 270 }, G));
            a.box(h2 + 6.75, 0, LZ - 7, 0.26, 3.0, 0.26, WD, TIMBER, { n: 5, step: [0, 0, 3.5], gain: 1.9 }); a.box(h2 + 6.75, 2.85, LZ, 0.2, 0.22, 14.4, WD, TIMBER, GW);
            a.box(LX, 2.9, LZ - 7, 7.0, 0.16, 0.16, WD, TIMBER, { n: 5, step: [0, 0, 3.5], gain: 1.9 });
            /* THE INSIDE (pass 2): a lit plank ceiling under the black one, tie beams, the HAYLOFT over the back two rows of squares on four posts with its rail,
               three stalls down the west wall and two pens down the east (partitions on the squares' lines, half-open gates), mangers, lanterns on the posts */
            a.box(0, 4.85, 0, w - 0.3, 0.06, d - 0.3, FLR, 0xc8b490, { sides: false, top: false, under: true, glow: 0.5, gain: 1.6 });   // under the walk-in's own (black) ceiling, which hangs some 0.3 m under the wall's top
            a.box(0, 4.55, -7, w - 0.3, 0.28, 0.28, WD, TB, { n: 5, step: [0, 0, 3.5], gain: 1.9 });
            a.box(0, 2.9, -6.95, w - 0.3, 0.16, 6.9, FLR, 0x9a8468, { under: true }); a.box(0, 2.72, -3.5, w - 0.3, 0.32, 0.26, WD, TB, GW);
            for (const x of [-8.75, -5.25, 5.25, 8.75]) { a.box(x, 0, -3.5, 0.28, 2.72, 0.28, WD, TB, GW); a.box(x, 2.0, -3.28, 0.16, 0.24, 0.16, null, AMBER, LAMP); a.box(x, 2.24, -3.28, 0.2, 0.05, 0.2, null, IRON); }
            for (const x of [-8.75, 8.75]) a.box(x, 0, 3.5, 0.28, H - 0.2, 0.28, WD, TB, GW);
            a.box(0, 3.96, -3.5, w - 0.3, 0.08, 0.1, WD, TB, GW); a.box(-11.9, 3.06, -3.5, 0.08, 0.9, 0.08, WD, TB, { n: 18, step: [1.4, 0, 0], gain: 1.9 });
            for (const sx of [-1, 1]) { const zs = sx < 0 ? [-7, -3.5, 0, 3.5] : [-7, -3.5, 0];
                for (const z of zs) a.box(sx * 10.5, 0, z, 3.4, 1.5, 0.12, WD, TB, GW);
                for (let i = 0; i < zs.length - 1; i++) { const z0 = zs[i]; a.box(sx * 8.75, 0, z0 + 1.1, 0.12, 1.5, 2.2, WD, TB, GW); a.box(sx * 8.15, 0.2, z0 + 2.3, 1.2, 1.1, 0.07, WD, TB, GW);
                    a.box(sx * 11.85, 0.55, z0 + 1.75, 0.5, 0.35, 1.7, WD, TB, GW); } }
        });
        { const zsW = [-7, -3.5, 0, 3.5], zsE = [-7, -3.5, 0];
          for (const z of zsW) wallIn(BARN, -12.2, z, -8.75, z); for (const z of zsE) wallIn(BARN, 8.75, z, 12.2, z);
          for (let i = 0; i < 3; i++) wallIn(BARN, -8.75, zsW[i], -8.75, zsW[i] + 2.2); for (let i = 0; i < 2; i++) wallIn(BARN, 8.75, zsE[i], 8.75, zsE[i] + 2.2); }
        /* the Barn's things: horses in two stalls, straw in the third, the hay store in the north-west corner, cows in the two pens, the feed store, the tools,
           a wagon under the loft, bales up on the loft, the ladder, a hoist, the one real lamp */
        inb(BARN, 'horse_brown', -10.4, -5.25, { face: 90 }); inb(BARN, 'horse', -10.4, -1.75, { face: 90 }); inb(BARN, 'hw_straw', -11.2, 1.2, { face: 90 }); inb(BARN, 'hw_straw_2', -10.6, 2.6); inb(BARN, 'wooden_bucket', -9.5, 2.9);
        for (const q of [[-11.5, -9.8, 0, 0], [-10.1, -9.8, 0, 0], [-11.5, -9.1, 0, 0], [-10.1, -9.1, 0, 0], [-11.5, -8.2, 0, 90], [-10.8, -9.5, 0.86, 0], [-10.8, -8.8, 0.86, 0]]) put(BARN, q[2] ? 'hw_straw_2' : 'hw_straw', q[0], q[1], q[2] ? { y: G1 + q[2], face: q[3] } : { floor: true, face: q[3] });
        inb(BARN, 'cow', 10.4, -5.25, { face: 270 }); inb(BARN, 'cow', 10.4, -1.75, { face: 270 });
        inb(BARN, 'meshy_burlap_sack', 10.4, 1.2); inb(BARN, 'meshy_burlap_sack', 11.4, 2.0); inb(BARN, 'meshy_burlap_sack', 10.6, 2.9); inb(BARN, 'psx_supply_crate_1', 11.3, 3.9);
        inb(BARN, 'wooden_barrel', 11.3, 5.6); inb(BARN, 'wooden_barrel', 10.2, 6.2); inb(BARN, 'psx_wooden_crate_1', 9.6, 8.6); inb(BARN, 'psx_wooden_crate_2', 11.0, 8.9); inb(BARN, 'psx_wooden_crate_4', 10.3, 7.6); inb(BARN, 'platform_scale', 9.4, 4.4, { face: 270 });
        inb(BARN, 'tool_chest', 11.3, -9.4, { face: 270 }); inb(BARN, 'tire_stack', 9.6, -9.6); inb(BARN, 'psx_jerrycan_1', 9.3, -8.4); inb(BARN, 'psx_car_battery_1', 10.4, -8.2); inb(BARN, 'covered_wagon', 1.6, -8.0, { face: 0 }); inb(BARN, 'hw_shovel', -3.6, -9.6, { face: 30 });
        inb(BARN, 'broom', -7.9, 9.9); inb(BARN, 'anvil', -5.6, 9.5); inb(BARN, 'grindstone', -3.9, 9.5); inb(BARN, 'wooden_ladder', 6.9, -3.2, { face: 0 }); inb(BARN, 'cat', 3.4, 6.2, { face: 220 }); inb(BARN, 'chicken', -3.2, 4.4, { face: 60 }); inb(BARN, 'chicken', 5.2, 1.6, { face: 300 });
        for (let i = 0; i < 9; i++) { const x = -10.4 + i * 2.5; put(BARN, i % 2 ? 'hw_straw_2' : 'hw_straw', x, -8.9, { y: G1 + 3.06, face: 0 }); if (i % 3 !== 1) put(BARN, 'hw_straw', x + 0.3, -7.9, { y: G1 + 3.06, face: 90 }); if (i % 2 === 0) put(BARN, 'hw_straw_2', x, -8.9, { y: G1 + 3.92, face: 0 }); }
        put(BARN, 'chain_hoist', 1.4, -3.0, { y: G1 + 2.6 }); put(BARN, 'psx_ceiling_lamp_1_on', 0, 3.5, { y: G1 + 4.38 }); put(BARN, 'bare_bulb', 0, -0.4, { y: G1 + 4.5 });   // the real light: a bare bulb (it casts no cube shadow) put(BARN, 'psx_cobweb_1', -11.4, 9.6, { y: G1 + 4.2 }); put(BARN, 'psx_cobweb_2', 11.4, 9.4, { y: G1 + 4.2 });
        /* THE FARMHOUSE (walk-in). PASS 1: white boards on a stone footing, a green shingle roof with a gable over the door, sashed windows with green shutters (three
           lit), white porch posts and rails, a brick chimney that smokes. */
        FARM = building('farmhouse', [63, 51, 69, 56, 'S'], 3.5, { leaf: 'leaf_white_wood', keyIn: WD }, (a, w, d, door) => {
            const WALL = 0xe6e0d0, GREEN = 0x4a6048, SHUTC = 0x3a5a44, f = d / 2, h2 = w / 2, lx = door.lx;
            a.shell(w, 3.5, d, WD, WALL, door, [3.5, 1.75], { gain: 2.2 });
            a.box(0, 0, 0, w - 0.1, 0.16, d - 0.1, FLR, 0x8c7a62, { uv: [1.75, 1.75] });
            a.box(0, 0, 0, w + 0.24, 0.4, d + 0.24, 'castle_wall', 0x8a8478, { faces: 'blr', top: false });
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * h2, 0, sz * f, 0.3, 3.5, 0.3, null, WHITE);
            a.roof('gable', 0, 3.5, 0, w + 1.0, 3.2, d + 1.0, SHG, GREEN, { keyEnd: WD, tintEnd: WALL });
            a.roof('gable', lx, 3.5, f - 1.2, 5.4, 2.0, 5.6, SHG, GREEN, { ry: 90, keyEnd: WD, tintEnd: WALL });                                       // the gable over the door
            a.box(lx, 3.75, f + 1.53, 0.9, 0.9, 0.06, GLS, LIT, { glow: 0.6, roof: true }); a.box(lx, 3.65, f + 1.56, 1.2, 0.1, 0.08, null, WHITE, { roof: true }); a.box(lx, 4.65, f + 1.56, 1.2, 0.1, 0.08, null, WHITE, { roof: true });
            a.frame(door, d, null, WHITE);
            /* a sash window on a face: glass, white frame and bars, green shutters */
            const win = (face, u, lit) => { const fb = face === 'f' || face === 'b', sg = (face === 'f' || face === 'r') ? 1 : -1, base = fb ? f : h2, y = 1.0, hh = 1.5, ww = 1.2;
                const B = (du, y0, dn, su, sh, sn, key, tint, x) => fb ? a.box(u + du, y0, sg * (base + dn), su, sh, sn, key, tint, x) : a.box(sg * (base + dn), y0, u + du, sn, sh, su, key, tint, x);
                B(0, y, 0.07, ww, hh, 0.08, GLS, lit ? LIT : DARK, { glow: lit ? 0.6 : 0.05 }); B(0, y - 0.12, 0.13, ww + 0.4, 0.12, 0.26, null, WHITE); B(0, y + hh, 0.11, ww + 0.3, 0.14, 0.2, null, WHITE);
                B(-ww / 2 - 0.05, y, 0.1, 0.1, hh, 0.1, null, WHITE); B(ww / 2 + 0.05, y, 0.1, 0.1, hh, 0.1, null, WHITE); B(0, y, 0.12, 0.05, hh, 0.04, null, WHITE); B(0, y + hh * 0.5, 0.12, ww, 0.05, 0.04, null, WHITE);
                B(-ww / 2 - 0.38, y, 0.1, 0.46, hh, 0.06, WD, SHUTC); B(ww / 2 + 0.38, y, 0.1, 0.46, hh, 0.06, WD, SHUTC); };
            [-8.75, -5.25, 3.5, 7.0].forEach((x, i) => win('f', x, i === 1 || i === 2)); [-7, -2.33, 2.33].forEach(x => win('b', x, false));
            [-5.25, 0, 5.25].forEach((z, i) => { win('l', z, i === 0); win('r', z, false); });
            /* the porch: its floor, white posts and rails (open at the door's bay), its own roof */
            a.box(0, 0, f + 1.75, w, 0.16, 3.4, FLR, 0x8c7a62);
            const px = i => -h2 + 0.25 + i * (w - 0.5) / 6;
            for (let i = 0; i <= 6; i++) { if (Math.abs(px(i) - lx) < 0.9) continue; a.box(px(i), 0, f + 3.25, 0.2, 2.8, 0.2, null, WHITE); }
            for (const i of [0, 1, 4, 5]) { const x0 = px(i), x1 = px(i + 1), L = x1 - x0; a.box((x0 + x1) / 2, 0.95, f + 3.25, L, 0.08, 0.1, null, WHITE); a.box((x0 + x1) / 2, 0.3, f + 3.25, L, 0.06, 0.08, null, WHITE);
                a.box(x0 + 0.28, 0.3, f + 3.25, 0.05, 0.65, 0.05, null, WHITE, { n: Math.floor(L / 0.28) - 1, step: [0.28, 0, 0] }); }
            for (const s of [-1, 1]) { a.box(s * (h2 - 0.25), 0.95, f + 1.7, 0.1, 0.08, 3.1, null, WHITE); a.box(s * (h2 - 0.25), 0.3, f + 1.7, 0.08, 0.06, 3.1, null, WHITE); a.box(s * (h2 - 0.25), 0.3, f + 0.4, 0.05, 0.65, 0.05, null, WHITE, { n: 10, step: [0, 0, 0.28] }); }
            a.roof('shed', 0, 2.8, f + 1.85, w + 0.6, 0.7, 3.8, SHG, GREEN);
            a.box(lx, 2.3, f + 3.1, 0.2, 0.3, 0.2, null, AMBER, LAMP); a.cyl(lx, 2.6, f + 3.1, 0.02, 0.25, null, IRON);                               // the porch lamp
            a.box(6.6, 0, -f - 0.5, 1.6, 7.4, 1.1, BRK, 0x9a6a58, { roof: true }); a.box(6.6, 0, -f + 0.75, 2.2, 1.5, 0.9, BRK, 0x9a6a58); a.box(6.6, 7.4, -f - 0.5, 1.8, 0.2, 1.3, 'castle_wall', 0x8a8478, { roof: true });   // the chimney, its hearth inside
            /* THE INSIDE (pass 2): a white ceiling under the black one, the bedroom's two walls (east front corner, its doorway the square by the front wall), the
               kitchen's wall and counter (west back corner), the mantel over the hearth, ceiling beams */
            const PW = 0xd8d0bc, PG = { gain: 2.0 };
            a.box(0, 3.06, 0, w - 0.3, 0.06, d - 0.3, null, 0xe8e2d4, { sides: false, top: false, under: true, glow: 0.25 });
            a.box(0, 2.85, -5.25, w - 0.3, 0.22, 0.22, WD, TB, { n: 4, step: [0, 0, 3.5], gain: 1.9 });
            a.box(3.5, 0, 3.5, 0.14, 3.06, 3.5, WD, PW, PG); a.box(7.0, 0, 1.75, 7.0, 3.06, 0.14, WD, PW, PG);
            a.box(-8.75, 0, -1.75, 3.5, 3.06, 0.14, WD, PW, PG); a.box(-5.25, 0, -1.75, 3.5, 0.95, 0.6, WD, TB, GW); a.box(-5.25, 0.95, -1.75, 3.6, 0.06, 0.7, 'castle_wall', 0xb8b2a6);
            a.box(6.6, 1.5, -f + 1.3, 2.8, 0.12, 0.5, WD, TB, GW); a.box(6.6, 0, -f + 1.25, 2.4, 0.06, 1.0, 'castle_wall', 0x8a8478);
        });
        wallIn(FARM, 3.5, 1.75, 3.5, 5.25, 3); wallIn(FARM, 3.5, 1.75, 10.4, 1.75, 3); wallIn(FARM, -10.4, -1.75, -7, -1.75, 3); wallIn(FARM, -7, -1.75, -3.5, -1.75, 1);
        /* the Farmhouse's things. KITCHEN (west back): range, sink, shelf, a work table, the bread rack, pots; DINING (west front): the table and four chairs, a
           cabinet, the radio; LIVING (by the hearth): the fire, a sofa, two armchairs, a low table, the TV, shelves; BEDROOM (east front): bed, wardrobe, carpet */
        inb(FARM, 'kitchen_range', -9.6, -8.0, { face: 0 }); inb(FARM, 'sink', -7.8, -8.15, { face: 0 }); inb(FARM, 'psx_shelf_mp_2', -5.4, -8.2, { face: 0 }); inb(FARM, 'bread_rack', -9.9, -4.2, { face: 90 }); inb(FARM, 'psx_table_large_2', -6.6, -5.0);
        put(FARM, 'stock_pots', -5.25, -1.75, { y: G1 + 1.01 }); put(FARM, 'pot_rack', -7.6, -6.2, { y: G1 + 2.4 }); inb(FARM, 'psx_plate_mp_1', -6.9, -5.1, { y: 0.8 }); inb(FARM, 'broom', -10.1, -2.4);
        inb(FARM, 'west_table', -7.0, 3.5, { h: 0.86 }); inb(FARM, 'west_chair', -7.0, 2.4, { face: 180 }); inb(FARM, 'west_chair', -7.0, 4.6, { face: 0 }); inb(FARM, 'west_chair', -8.1, 3.5, { face: 90 }); inb(FARM, 'west_chair', -5.9, 3.5, { face: 270 });   // THE WESTERN PACK (11-30): the pack's plank table and chairs for the PSX set
        inb(FARM, 'west_dresser', -9.85, 0.4, { face: 90 }); inb(FARM, 'retro_radio', -9.8, 7.6); inb(FARM, 'west_dish_beans', -7.3, 3.3, { y: 0.87 }); inb(FARM, 'west_soup_bowl', -6.7, 3.75, { y: 0.87 });   // THE WESTERN PACK: the crockery dresser for the glass cabinet, supper on the table
        inb(FARM, 'hearth_fire', 6.6, -7.75, { noLight: true });   // noLight: the room's FIRST lit torch / hearth / campfire row casts the cube shadow (six more passes of everything); a walk-in's rows come first inb(FARM, 'psx_sofa_1', 6.6, -3.2, { face: 180 }); inb(FARM, 'psx_armchair_1', 3.2, -5.6, { face: 90 }); inb(FARM, 'psx_armchair_2', 9.7, -5.6, { face: 270 }); inb(FARM, 'psx_coffee_table_1', 6.6, -5.3); inb(FARM, 'rug_round', 6.6, -5.2, { y: 0.17 });
        inb(FARM, 'psx_tv_table_1', 0.2, -8.1, { face: 0 }); inb(FARM, 'psx_tv_mp_1', 0.2, -8.1, { y: 0.62, face: 0 }); inb(FARM, 'west_bookcase', -2.4, -8.1, { face: 180 }); inb(FARM, 'cat', 4.6, -6.6, { face: 140 }); inb(FARM, 'footlocker', 9.8, -1.0, { face: 90 });
        put(FARM, 'hw_candle_2', 5.9, -7.45, { y: G1 + 1.63 }); put(FARM, 'psx_clock_1', 7.3, -7.45, { y: G1 + 1.63 }); inb(FARM, 'doormat', -0.87, 7.9); inb(FARM, 'umbrella_stand', 0.9, 8.2); inb(FARM, 'rifle_rack', 2.9, -1.2, { face: 90 });
        inb(FARM, 'psx_bed_1', 8.4, 5.6, { face: 270 }); inb(FARM, 'psx_bedside_table_1', 9.8, 3.0); inb(FARM, 'psx_lamp_1_on', 9.8, 3.0, { y: 0.62, noLight: true }); inb(FARM, 'psx_wardrobe_mp_1', 4.6, 2.5, { face: 0 }); inb(FARM, 'psx_carpet_mp_1', 6.6, 5.9, { y: 0.17 }); inb(FARM, 'footlocker', 6.4, 8.0);
        put(FARM, 'psx_ceiling_lamp_1_on', 0, 0, { y: G1 + 2.9 }); put(FARM, 'bare_bulb', 0.6, 0.4, { y: G1 + 2.85 }); put(FARM, 'psx_ceiling_lamp_1_on', -7, -5.2, { y: G1 + 2.9, noLight: true });
        put(FARM, 'rocking_chair', -7.6, 10.4, { face: 180 }); put(FARM, 'dog', 5.2, 10.6, { face: 200 }); put(FARM, 'railway_lantern', 9.4, 10.2);
        /* THE MEDIEVAL HUT PACK (2026-11-30, mondo: "Go ahead and add these to those other places you said"; data.js HQ_CATALOGUE_ALL `mh_*`, notes models-assets.md
           "THE MEDIEVAL HUT PACK"). Rows ADDED among the Ranch's own, nothing above moved. THE BARN: more sacks, a barrel and a crate in the feed store, a water tub
           before the horses' stalls, a milking stool and a pail by the cows, an oil lamp by the anvil. THE FARMHOUSE: an oil lamp and a jug on the kitchen counter,
           a wash tub by the kitchen wall, a jug on the mantel, a plank chest by the bed, freight on the porch. */
        inb(BARN, 'mh_sack', 9.6, 1.9, { face: 30 }); inb(BARN, 'mh_sack_laying', 9.4, 3.0, { face: 80 }); inb(BARN, 'mh_barrel', 11.5, 7.0); inb(BARN, 'mh_crate', 9.5, 7.3, { face: 15 });
        inb(BARN, 'mh_tub_water', -8.1, -3.5); inb(BARN, 'mh_stool', 8.2, -4.4, { face: 20 }); inb(BARN, 'mh_tub', 8.3, -5.4); inb(BARN, 'mh_kerosene_lantern_lit', -4.8, 9.7);
        put(FARM, 'mh_kerosene_lantern_lit', -4.3, -1.75, { y: G1 + 1.01 }); put(FARM, 'mh_pottery', -6.25, -1.7, { y: G1 + 1.01 }); inb(FARM, 'mh_tub_water', -8.9, -2.6);
        put(FARM, 'mh_pottery', 6.6, -7.45, { y: G1 + 1.63 }); inb(FARM, 'mh_chest', 8.4, 8.05, { face: 180 }); put(FARM, 'mh_crate', 8.3, 9.7, { face: 10 }); put(FARM, 'mh_sack', 7.5, 9.6, { face: 50 });
        /* THE WESTERN PACK (2026-11-30, mondo: "Go ahead and add these to those other places you said, except the woods and haunted house"; data.js `west_*`, notes
           models-assets.md "THE PSX WESTERN INTERIOR PACK"): above, the pack's table, chairs, crockery dresser and bookcase stand in for four PSX pieces. Here: three small
           pictures on the living room's right wall, the lady over the bed, the stew pot beside the kitchen stove, a tonic and a beer on the kitchen counter, a fern on the porch. */
        put(FARM, 'west_painting_trio', 10.0, -4.4, { y: 3.5 + 1.8, face: 270, floor: true, noBlock: true }); put(FARM, 'west_painting_lady', 10.0, 5.6, { y: 3.5 + 1.95, face: 270, floor: true, noBlock: true });   // `floor`: beside a wall a row without it stands on the wall's top; a `floor` row's y from 1 m is the world's height, and the house's floor is 3.5 up (seen in the probe)
        /* THE FACE of a `west_*` piece here is the world's (its front looks: 180 south to the door, 0 north, 90 east, 270 west); the PSX pieces beside them were set by eye. */
        inb(FARM, 'west_stew_pot', -8.8, -6.4, { face: 30, noBlock: true }); put(FARM, 'west_tonic_green', -4.8, -1.8, { y: G1 + 1.01 }); put(FARM, 'west_beer_bottle', -5.7, -1.65, { y: G1 + 1.01 });
        put(FARM, 'west_potted_fern', -4.4, 9.5, { y: 0.16 });
        /* THE HOME PACK (2026-12-02, mondo: "use it throughout the entire game in any interiors or rooms it would be appropriate"; data.js `home_*`, notes
           models-assets.md "THE PSX HOME INTERIOR PACK"). Rows ADDED, nothing above moved; faces are the world's like the west pieces'. A wall piece stands on the
           floor row and rises by `mount` (a `y` would be a height over level 0). The tapes by the TV, a grandfather clock beside it, a floor lamp at the sofa's end,
           the coat rack by the front door, a clock over the kitchen range, the wall phone by the dresser, a mirror in the bedroom, the bread basket, a watering can out front. */
        inb(FARM, 'home_vhs_02', 0.75, -8.0, { y: 0.62, face: 200, noBlock: true }); inb(FARM, 'home_vhs_04', 0.85, -7.85, { y: 0.65, face: 170, noBlock: true });
        inb(FARM, 'home_old_wooden_dark_grandfather_clock', -1.1, -8.35, { face: 180 }); inb(FARM, 'home_floor_lamp_03', 8.5, -2.9, { face: 200, noBlock: true });
        inb(FARM, 'home_wooden_coat_rack', 2.1, 8.3, { face: 180, noBlock: true }); inb(FARM, 'home_old_wooden_brown_round_wall_clock', -7.8, -8.66, { mount: 2.25, face: 180, noBlock: true });
        inb(FARM, 'home_rotatory_wall_dial_phone', -10.3, 2.1, { mount: 1.35, face: 90, noBlock: true }); inb(FARM, 'home_wall_mirror_02', 3.62, 4.3, { mount: 1.0, face: 90, noBlock: true });
        inb(FARM, 'home_wicker_basket_01', -9.7, -5.7, { face: 60, noBlock: true }); put(FARM, 'home_metal_round_watering_can', -3.8, 9.8, { y: 0.16, face: 160 });
        put(FARM, 'chimney_smoke', 6.6, -9.25, { y: 1.75 + 7.7 });
    },
    sheds(ctx) { const { building, SOLID, WD, WD2, COR, SHUT, GLS } = ctx;
        /* THE COOP: the hen house in the Yard (a low shed, not walked into). PASS 1: pale boards, a red door, white trim, wire windows, the hens' hatch and its ramp */
        building('coop', [56, 67, 59, 70, 'W'], 2.8, SOLID, (a, w, d) => { const f = d / 2, BOARD = 0xd8c8a0, G = { gain: 2.1 };
            a.box(0, 0, 0, w + 0.1, 2.8, d + 0.1, WD, BOARD, Object.assign({ top: false, uv: [3.5, 1.75] }, G)); a.roof('shed', 0, 2.8, 0, w + 0.8, 1.2, d + 0.8, COR, 0x6a6e70, { ry: 180, keyEnd: WD, tintEnd: BOARD, gain: 1.7 });
            for (const sx of [-1, 1]) a.box(sx * w / 2, 0, f, 0.26, 2.8, 0.26, null, WHITE);
            a.box(-3.0, 0, f + 0.07, 1.1, 2.1, 0.08, WD, 0x8a3226, G); for (const y of [0, 1.0, 2.0]) a.box(-3.0, y, f + 0.12, 1.1, 0.12, 0.06, null, WHITE); for (const dx of [-0.55, 0.55]) a.box(-3.0 + dx, 0, f + 0.12, 0.1, 2.1, 0.06, null, WHITE);   // the keeper's door (shut)
            a.box(1.2, 0.45, f + 0.07, 0.8, 0.8, 0.08, null, 0x1a1410); a.box(1.2, 0, f + 0.9, 0.8, 0.42, 1.7, WD, TIMBER, GW);                        // the hens' hatch and its ramp block
            for (const x of [-0.6, 3.6]) { a.box(x, 1.5, f + 0.06, 1.3, 0.8, 0.08, SHUT, 0xc8c0b0, { uv: 'fit', faces: 'f', top: false }); a.box(x, 1.38, f + 0.11, 1.6, 0.12, 0.14, null, WHITE); a.box(x, 2.3, f + 0.11, 1.6, 0.12, 0.14, null, WHITE); }
            a.box(3.4, 0.6, f + 0.5, 2.6, 0.7, 0.9, WD, BOARD, G); a.roof('shed', 3.4, 1.3, f + 0.5, 2.8, 0.3, 1.1, COR, 0x6a6e70, { gain: 1.7 }); a.box(2.3, 0, f + 0.5, 0.1, 0.6, 0.1, WD, TIMBER, { n: 2, step: [2.2, 0, 0], gain: 1.9 });   // the nest box on its legs
        });
    },
    pieces(ctx) { const { gx, gc, r2, feat, sheet, look, taken, props, WD, WD2, COR, GLS } = ctx;
        const blk = (x0, z0, x1, z1, t, h) => feat({ k: 'wall', x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), t: t || 0.3, h: h || 1.1, ghost: true, rail: false });
        /* THE FITTINGS: every small drawn piece of the yards in ONE row (a handful of draw calls); `hug` lays each corner on the ground under it, so a piece on the
           Windmill's slope or at the gate stands right. Parts are written in the room's own metres. */
        const a = sheet(), OX = gc(54), OZ = gc(62), X = v => r2(v - OX), Z = v => r2(v - OZ);
        const box = (x, y, z, w, h, d, key, tint, o) => a.box(X(x), y, Z(z), w, h, d, key, tint, o), cyl = (x, y, z, r, h, key, tint, o) => a.cyl(X(x), y, Z(z), r, h, key, tint, o);
        const water = (x, y, z, w, d) => a.P.push({ s: 'quad', flat: true, p: [X(x), y, Z(z)], size: [w, d], key: GLS, tint: WATER, glow: 0.12 });
        /* THE MODEL PASS (mondo 11-16, the wish-list models): the troughs, the gate leaves and the lamp posts were DRAWN stand-ins; they are the models now
           (`water_trough`, `braced_gate`, `fence_with_gate`, `iron_lamp_post`), placed as props (a prop stands on its own ground). The stock tanks, the hand
           pump and the Ranch Gate's posts, beam and board stay drawn: no model of those was made. */
        const trough = (x, z, al) => { props.push({ key: 'water_trough', x: r2(x), z: r2(z), face: al === 'x' ? 0 : 90 }); if (al === 'x') blk(x - 1.1, z, x + 1.1, z, 0.6, 0.6); else blk(x, z - 1.1, x, z + 1.1, 0.6, 0.6); };
        /* a round galvanised stock tank, 2.6 m across; it blocks */
        const tank = (x, z, r) => { cyl(x, 0, z, r, 0.75, COR, TINC, { ri: r - 0.07, seg: 18, cap: false }); cyl(x, 0, z, r - 0.07, 0.6, GLS, WATER, { glow: 0.12, seg: 18 }); cyl(x, 0.72, z, r + 0.03, 0.05, COR, TINC, { ri: r - 0.09, seg: 18 });
            blk(x - r, z, x + r, z, r * 1.7, 0.8); };
        const post = (x, z, h, t) => box(x, 0, z, t, h, t, WD, 0x8a7052, GW);
        /* THE RANCH GATE on the district's line (the track from the house comes in on squares 34..35 x 63..64, so the gate stands at 36 x 63..64): two tall posts, the beam over the track with its board, the two leaves swung back
           along the rail. NO CATTLE GRID: drawn flat on the ground it lay UNDER the track here (the drawn ground by the corn's bank stands some 0.6 m over the
           height a hugging row is given); it wants a model or a level site (listed) */
        { const GX = gx(36), Z0 = gx(63), Z1 = gx(65), ZM = gx(64);
          post(GX, Z0, 5.4, 0.42); post(GX, Z1, 5.4, 0.42); box(GX, 4.9, ZM, 0.34, 0.34, 8.2, WD, 0x8a7052, GW); box(GX, 5.24, ZM, 0.5, 0.08, 8.6, WD, 0x7a6a54, GW);
          for (const s of [-1, 1]) { cyl(GX, 4.25, ZM + s * 1.5, 0.02, 0.65, null, IRON); }
          box(GX, 3.45, ZM, 0.1, 0.85, 3.7, WD, 0x7a6048, GW);
          a.sign('RANCH', X(GX - 0.06), 3.5, Z(ZM), 3.5, 0.75, '#efe6d0', '#5a4028', 'fell', { ry: 90 }); a.sign('RANCH', X(GX + 0.06), 3.5, Z(ZM), 3.5, 0.75, '#efe6d0', '#5a4028', 'fell', { ry: 270 });
          props.push({ key: 'braced_gate', x: r2(GX + 0.4), z: r2(Z0 - 1.75), face: 90 }, { key: 'braced_gate', x: r2(GX + 0.4), z: r2(Z1 + 1.75), face: 90 });
          blk(GX, Z0 - 0.2, GX, Z0 + 0.2, 0.45, 2); blk(GX, Z1 - 0.2, GX, Z1 + 0.2, 0.45, 2); }
        /* THE YARD: the trough with its hand pump by the hen run, the chopping place */
        { trough(gc(51), gc(63), 'x'); const px = gc(51) + 1.75, pz = gc(63);
          cyl(px, 0, pz, 0.07, 1.0, null, IRON); box(px, 1.0, pz, 0.16, 0.22, 0.16, null, IRON); box(px - 0.22, 1.02, pz, 0.34, 0.06, 0.06, null, IRON); box(px + 0.3, 1.16, pz, 0.6, 0.05, 0.05, null, IRON); box(px, 0, pz, 0.7, 0.06, 0.7, 'castle_wall', 0x8a8478);
          taken.add('51:63'); }
        /* THE PADDOCK: its gate (one square, the leaf swung in), a trough inside the ring */
        { props.push({ key: 'fence_with_gate', x: gc(42), z: gc(58), face: 0 }); trough(gc(45), gc(54), 'z'); taken.add('45:54'); }
        /* THE WINDMILL's stock tank and the pipe from the pump; THE COW FIELD's tank; THE PASTURE's trough */
        { tank(gc(56), gc(42), 1.3); box(gx(55) + 0.2, 0.3, gc(41) + 0.6, 3.2, 0.07, 0.07, null, IRON); cyl(gx(55) + 1.75, 0, gc(41) + 0.6, 0.04, 0.34, null, IRON); taken.add('56:42');
          tank(gc(62), gc(66), 1.3); taken.add('62:66'); trough(gc(43), gc(41), 'x'); taken.add('43:41'); }
        /* the eight lamp posts (`iron_lamp_post`; they glow only, no collision: each hugs a square's edge) */
        [[gx(48) + 0.3, gc(62)], [gx(60) - 0.3, gc(62)], [gx(53) - 0.3, gx(58)], [gc(61), gx(58) - 0.3], [gx(38) + 0.3, gx(65) + 0.4], [gc(52), gc(43)], [gx(44) + 0.4, gc(59)], [gx(67) - 0.3, gx(70) - 0.4]]
            .forEach((q, i) => props.push({ key: 'iron_lamp_post', x: r2(q[0]), z: r2(q[1]), face: i * 90, noBlock: true, noLight: true }));
        feat({ k: 'arch', id: 'est:ranchfittings:look', x: OX, z: OZ, rot: 0, hug: true, parts: a.P });
        /* THE COW SHED in the Cow Field (squares 67..69 x 70..71): three boarded walls, a tin roof, open to the north; walked into */
        { const cx = gx(68.5), cz = gx(71), w = 10.5, d = 7;
          look('cowshed', cx, cz, 0, s => { const BOARD = 0xb89a70, G = { gain: 2.0 };
              s.box(0, 0, d / 2 - 0.08, w, 2.5, 0.16, WD, BOARD, Object.assign({ uv: [3.5, 1.75] }, G)); for (const sx of [-1, 1]) s.box(sx * (w / 2 - 0.08), 0, 0, 0.16, 2.9, d, WD, BOARD, Object.assign({ uv: [3.5, 1.75] }, G));
              s.box(-w / 2 + 0.13, 0, -d / 2 + 0.13, 0.26, 3.3, 0.26, WD, TIMBER, { n: 4, step: [(w - 0.26) / 3, 0, 0], gain: 1.9 }); s.box(0, 3.2, -d / 2 + 0.13, w, 0.2, 0.22, WD, TIMBER, GW);
              s.roof('shed', 0, 2.5, 0, w + 0.8, 1.0, d + 0.9, COR, 0x6a6e70, { gain: 1.7, keyEnd: WD, tintEnd: BOARD }); });
          blk(cx - w / 2, cz + d / 2, cx + w / 2, cz + d / 2, 0.3, 2.4); blk(cx - w / 2, cz - d / 2, cx - w / 2, cz + d / 2, 0.3, 2.4); blk(cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2, 0.3, 2.4); }
    },
    dress(ctx) { const { gx, gc, r2, feat, props, taken, put, P, dec, tree, native, rail, rnd, flat } = ctx;
        props.push({ key: 'decor_windpump_tower', x: gx(54), z: gx(41), h: 11 }, { key: 'decor_windpump_wheel', x: gx(54), z: r2(gx(41) + 0.9), y: 10.2, span: 4.2 });   // THE WINDMILL (the landmark)
        [[53, 40], [54, 40], [53, 41], [54, 41]].forEach(q => taken.add(q[0] + ':' + q[1])); dec('wooden_bucket', 55, 41); P('cave_torch', 51, 44, { noLight: true });
        [[38, 40, 60], [42, 44, 200], [45, 38, 300], [43, 46, 120], [46, 45, 20]].forEach(q => P('cow', q[0], q[1], { face: q[2] })); dec('grasshopper', 42, 41); dec('grasshopper_jump', 44, 46); dec('butterfly', 40, 43);
        tree(37, 37, 'tree_2', 8); tree(47, 47, 'tree', 7.5); props.push({ key: 'trailer_home_2', x: r2(gx(38) + 8.75), z: gx(39), face: 0 }); for (let y = 38; y < 40; y++) for (let x = 38; x < 43; x++) taken.add(x + ':' + y);
        P('car_truck', 64, 41, { face: 180, span: 6.8 }); dec('meshy_burlap_sack', 66, 43); dec('meshy_burlap_sack', 62, 44); dec('crow', 68, 38); dec('crow', 61, 46); dec('grasshopper_brown', 69, 45);
        { const O = [[40, 50], [44, 50], [46, 52], [46, 56], [44, 58], [40, 58], [38, 56], [38, 52]];   // THE PADDOCK: the ring's rail on the plan's line, its gate in the south side
          O.forEach((a, i) => { const b = O[(i + 1) % O.length]; if (i === 4) { feat({ k: 'rail', x0: gc(44), z0: gc(58), x1: gc(43) + 1.75, z1: gc(58), model: 'ranch' }); feat({ k: 'rail', x0: gc(41) - 1.75, z0: gc(58), x1: gc(40), z1: gc(58), model: 'ranch' });
                  feat({ k: 'rail', x0: gx(43), z0: gc(58), x1: gx(44), z1: gc(58), model: 'ranch' }); feat({ k: 'rail', x0: gx(41), z0: gc(58), x1: gx(42), z1: gc(58), model: 'ranch' }); }   // the gap is one square: the gate (pieces)
              else feat({ k: 'rail', x0: gc(a[0]), z0: gc(a[1]), x1: gc(b[0]), z1: gc(b[1]), model: 'ranch' }); }); }
        P('horse_brown', 41, 53, { face: 75 }); P('horse_black', 43, 55, { face: 250 }); P('horse', 42, 51, { face: 15 }); dec('wooden_bucket', 40, 56);
        P('cave_torch', 50, 57); P('cave_torch', 59, 57, { noLight: true }); dec('psx_wooden_crate_1', 59, 55); P('psx_metal_barrel_mp_1', 50, 55);
        P('signpost', 38, 62, { face: 90 }); P('cave_torch', 37, 67, { noLight: true }); rail(36, 60, 36, 65); rail(36, 68, 36, 72);   /* (11-22, the zone entrances thread: in One World this fence stands on the House's east line, at the graveyard's back gate; its gap was two squares north of the gate's three, so the gate could not be walked. The gap is the gate's squares now.) */
                                // THE RANCH GATE: the rail on the district's line, the gap on the track
        props.push({ key: 'trailer_home_4', x: r2(gx(39) + 8.75), z: gx(62), face: 0 }, { key: 'trailer_home_6', x: r2(gx(39) + 8.75), z: gx(70), face: 180 });   // the old Corn Fields' three trailers stand on the ranch now
        for (const y0 of [61, 69]) for (let y = y0; y < y0 + 2; y++) for (let x = 39; x < 44; x++) taken.add(x + ':' + y);
        [[52, 62, 200], [54, 67, 120], [55, 69, 300], [49, 64, 40], [53, 66, 250], [54, 68, 30], [55, 67, 210], [53, 69, 80], [57, 65, 160]].forEach(q => dec('chicken', q[0], q[1], { face: q[2] })); P('campfire', 50, 61, { noLight: true }); dec('cardboard_boxes', 51, 62); dec('anthill', 49, 70); dec('ant', 50, 70);
        P('psx_metal_barrel_mp_2', 52, 70); dec('wooden_bucket', 55, 68); P('cave_torch', 48, 66, { noLight: true });
        { /* THE HEN RUN before the coop (squares 53..55 x 67..69): the pack's pickets on the squares' lines, its gate a gap on the west side */
          for (let i = 0; i < 6; i++) for (const z of [gx(67), gx(70)]) props.push({ key: 'hw_fence', x: r2(gx(53) + 0.875 + i * 1.75), z, face: 0 });
          for (let i = 0; i < 6; i++) { if (i === 2 || i === 3) continue; props.push({ key: 'hw_fence', x: gx(53), z: r2(gx(67) + 0.875 + i * 1.75), face: 90 }); } }
        /* PASS 1: the grain silo by the barn, the water tower over the Yard, what stands under the lean-to */
        P('ind_silo', 49, 52); props.push({ key: 'water_tower_west', x: gx(50), z: gx(69), face: 0 }); for (const q of ['49:68', '50:68', '49:69', '50:69']) taken.add(q);
        P('ride_on_mower', 58, 52, { face: 80 }); P('tire_stack', 59, 51); P('psx_metal_barrel_mp_2', 59, 54); dec('psx_jerrycan_1', 59, 53); dec('cinder_block', 58, 54); dec('tire_stack', 58, 51);
        rail(60, 60, 64, 60); rail(67, 60, 72, 60); rail(60, 60, 60, 65); rail(60, 67, 60, 72);                                            // THE COW FIELD's fence, a gap on each side
        [[63, 63, 270], [66, 66, 300], [69, 62, 0], [64, 69, 90]].forEach(q => P('cow', q[0], q[1], { face: q[2] })); dec('grasshopper', 67, 64); tree(71, 67, 'tree_2', 8); tree(61, 70, 'tree', 7);
        { /* THE HAY FIELD: straw bales in rows (the Halloween pack's), a stack by the truck, a scarecrow over them */
          for (let y = 37; y <= 46; y += 3) for (let x = 61; x <= 70; x += 3) { if (taken.has(x + ':' + y) || (x === 64 && y === 40)) continue; P(rnd() < 0.5 ? 'hw_straw' : 'hw_straw_2', x, y, { face: rnd() < 0.7 ? 0 : 90 }); }
          props.push({ key: 'hw_straw', x: gc(67), z: gc(41), face: 0 }, { key: 'hw_straw', x: r2(gc(67) + 1.5), z: gc(41), face: 0 }, { key: 'hw_straw_2', x: r2(gc(67) + 0.7), z: gc(41), y: 0.86, face: 0 }); taken.add('67:41');
          P('hw_scarecrow_2', 66, 38, { face: 180 });
          P('hw_straw', 56, 57, { face: 90 }); P('hw_straw_2', 57, 57, { face: 0 }); props.push({ key: 'hw_straw', x: gc(56), z: gc(57), y: 0.86, face: 90 });
          /* THE KITCHEN GARDEN east of the farmhouse: two tilled beds, their crops, pumpkins */
          for (const x of [70, 71]) { props.push({ key: 'hw_farmland', x: gc(x), z: gx(53), face: 0, y: 0.02 }); for (let i = 0; i < 4; i++) props.push({ key: ['hw_crop', 'hw_crop_2', 'hw_crop_3'][(x + i) % 3], x: r2(gc(x) + (i % 2 ? 0.4 : -0.4)), z: r2(gx(53) - 1.4 + i * 0.95), y: 0.2 }); }
          for (let y = 51; y < 55; y++) for (const x of [70, 71]) taken.add(x + ':' + y); dec('hw_pumpkin_4', 70, 55); dec('hw_pumpkin', 71, 50); dec('hw_pumpkin_2', 69, 56);
          /* the picket fence before the farmhouse porch, a gap at the door */
          const dx = FARM.at(FARM.door.lx, 0)[0]; for (let x = gx(62) + 0.83; x < gx(69); x += 1.66) { if (Math.abs(x - dx) < 1.8) continue; props.push({ key: 'hw_fence', x: r2(x), z: gx(58), face: 0 }); } }
        { /* PASS 3, THE DRESSING (the lists read again first: notes "FITS THIS DISTRICT") */
          /* THE SHEEP PEN in the Pasture's south-west corner (squares 37..40 x 43..46): the ranch rail, a gap on the south side, the spell's sheep */
          rail(37, 43, 41, 43); rail(41, 43, 41, 47); rail(37, 43, 37, 47); rail(37, 47, 39, 47); rail(40, 47, 41, 47);
          [[38, 44], [39, 45], [38, 45], [40, 44], [39, 46], [40, 46], [37, 44]].forEach(q => dec('decor_sheep', q[0], q[1])); P('hw_straw', 38, 46, { face: 90 });
          dec('monarch', 44, 40, { y: 0.9 }); dec('bee', 45, 44, { y: 0.7 }); dec('bumblebee', 39, 41, { y: 0.6 }); dec('ladybug', 43, 37); dec('rabbit', 45, 47); dec('rabbit', 40, 38); P('fallen_log', 46, 40, { face: 60 }); P('stump', 44, 37);
          /* THE YARD: the woodpile and the chopping block, a hitching rail with a horse at it, three power poles down to the farmhouse */
          P('firewood_stack', 57, 61, { face: 90 }); props.push({ key: 'firewood_stack', x: r2(gc(57) + 0.75), z: gc(61), face: 90, noBlock: true }); P('axe_chopping_block', 58, 62); dec('hw_shovel', 58, 63); dec('psx_hand_saw_1', 58, 61);
          P('hitching_rail', 51, 58, { face: 0 }); P('horse_brown', 51, 59, { face: 0 }); P('power_pole', 47, 64); P('power_pole', 55, 59); P('power_pole', 62, 59);
          dec('garbage_bag', 56, 66); dec('cinder_block', 49, 67); dec('tire_stack', 48, 70); dec('psx_wooden_crate_4', 53, 70); dec('meshy_burlap_sack', 55, 66); dec('chicken', 51, 65, { face: 20 }); dec('chicken', 58, 64, { face: 250 });
          /* THE FARMHOUSE's grounds: the outhouse behind, the well, bins, a row of trees north of the house, pots and a bench on the porch, pumpkins, rabbits */
          P('outhouse', 62, 50, { face: 180 }); P('metal_trash_can', 62, 56); dec('garbage_bag', 62, 57);
          tree(63, 48, 'tree_2', 5.5); tree(65, 48, 'tree', 6); tree(67, 48, 'tree_2', 5.2); tree(69, 48, 'tree', 5.8); P('hw_scarecrow', 71, 49, { face: 180 });
          for (const x of [-9.4, -5.9, 5.0, 8.6]) put(FARM, 'psx_planter_pot_mp_1_full', x, 11.7, { y: 0.17 }); put(FARM, 'potted_plant', -2.7, 9.4, { y: 0.16 }); put(FARM, 'potted_plant', 1.0, 9.4, { y: 0.16 }); put(FARM, 'iron_garden_bench', 7.6, 9.5, { face: 180, y: 0.16 }); put(FARM, 'cat', -4.6, 11.2, { y: 0.16, face: 150 });
          dec('hw_pumpkin', 71, 56); dec('hw_pumpkin_3', 69, 58); dec('hw_pumpkin_2', 71, 59); dec('hw_pumpkin_4', 68, 59); dec('hw_pumpkin_3', 71, 57); dec('rabbit', 69, 59); dec('rabbit', 71, 58);
          /* THE TRAILERS by the gate: a camp (chairs, a cooler, bins, tyres, a mattress); the dog at the gate */
          P('metal_trash_can', 44, 61); dec('garbage_bags', 44, 62); dec('folding_chair', 46, 62); dec('folding_chair', 45, 63); dec('beach_cooler', 45, 62); dec('psx_old_mattress_mp_1', 44, 68);
          P('tire_stack', 38, 68); dec('cinder_block', 44, 69); dec('garbage_bag', 38, 67); dec('dog', 38, 66, { face: 250 });
          /* THE COW FIELD's shed: bales and a cow inside; THE HAY FIELD: crows on the bales */
          P('hw_straw', 67, 71, { face: 90 }); P('hw_straw_2', 68, 71); P('cow', 69, 70, { face: 340 }); dec('crow', 64, 37, { y: 0.87 }); dec('crow', 70, 43, { y: 0.87 }); dec('crow', 67, 46, { y: 0.87 });
        }
        { /* THE MODEL PASS (mondo 11-16: the wish-list models, docs/plans/WISHLIST_MODELS_ADDED.md): every piece the Ranch's NEEDS A MODEL list named, + what else fits */
          P('tractor', 54, 62, { face: 25 }); P('plough', 63, 44, { face: 90 }); P('hay_cart', 65, 44, { face: 10 }); dec('pitchfork', 66, 41); dec('wheelbarrow', 56, 60); dec('wheelbarrow', 69, 55);
          /* THE PIG PEN in the Yard (squares 49..50 x 66..67): the ranch rail, the gate panel on its north side, three pigs */
          rail(49, 66, 49, 68); rail(49, 68, 51, 68); rail(51, 66, 51, 68); rail(50, 66, 51, 66); props.push({ key: 'fence_with_gate', x: gc(49), z: gx(66), face: 0 });
          P('pig', 49, 67, { face: 70 }); P('pig', 50, 66, { face: 200 }); dec('pig', 50, 67, { noBlock: true });
          P('goat', 44, 39, { face: 120 }); P('goat', 44, 45, { face: 300 }); dec('rooster', 54, 69); dec('duck', 57, 42); dec('duck', 57, 43); dec('duck', 55, 43); P('hawk', 47, 50, { face: 200 });
          P('beehive', 64, 49); P('beehive', 68, 49); P('beehive', 70, 49); dec('bee', 69, 49, { y: 0.9 }); dec('bee', 65, 49, { y: 1.0 }); P('tyre_swing', 66, 49, { face: 0 });
          P('kennel', 61, 56, { face: 180 }); P('mailbox', 37, 62, { face: 270 }); P('clothes_line', 61, 53, { face: 90 }); for (const y of [51, 52, 53, 54]) P('sunflowers', 69, y, { face: y * 70 });
          P('rose_bed', 63, 57); P('rose_bed', 67, 57); P('leafy_bush', 62, 55); P('bird_bath', 69, 57); dec('wild_flowers', 60, 58); dec('wild_flowers', 66, 59); dec('wild_flowers', 41, 42); dec('wild_flowers', 45, 40); dec('wild_flowers', 47, 44); dec('wild_flowers', 62, 48);
          P('antenna_dish', 44, 60, { face: 200 }); P('picnic_table', 45, 64); P('bbq_grill', 46, 60); P('hay_rack', 65, 65); P('hay_rack', 40, 52, { face: 90 });
          put(BARN, 'cattle_skull', BARN.door.lx, BARN.fd / 2 + 0.2, { y: 1.75 + 3.6 }); put(BARN, 'saddle', -7.9, -6.0, { floor: true, face: 90 }); put(BARN, 'saddle', -7.9, -2.4, { floor: true, face: 90 }); put(BARN, 'pitchfork', -9.3, -9.0, { floor: true });
          put(BARN, 'wheelbarrow', -5.6, -8.6, { floor: true, face: 40 }); put(BARN, 'owl_perched', -11.4, -4.4, { y: 1.75 + 3.06, noBlock: true });
          put(FARM, 'wood_stove', -10.0, -6.2, { floor: true, face: 90 }); put(FARM, 'oil_lamp', -7.0, 3.5, { floor: true, y: 0.87 }); put(FARM, 'antler_trophy', 6.6, -7.45, { y: 1.75 + 1.63, noBlock: true }); put(FARM, 'firewood_stack', 9.1, -7.9, { floor: true }); }
        native('cowboy', 40, 64, 340); native('goatman', 44, 42, 200); native('cowboy', 47, 57, 250); native('conspiracy theorist', 46, 61, 200); native('grey', 67, 64, 300);
        native('farmer', 42, 64, 320); native('farmer', 45, 44, 200);   // 2026-11-19 THE COMING RACES: the farmers work the Ranch
        flat(53, 40, 55, 42);   // the ground levelled under the windmill
    },
};
