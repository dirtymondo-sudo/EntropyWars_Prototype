/* HOLLOW EARTH, THE ROOM DESIGN (2026-11-20, world polish thread 9; one thread a file). Read by `node bake-ug.js hollow`.
   THE ROOM IS THE PLAN: docs/plans/world-polish/plans/ug-hollow-earth.js (APPROVED by mondo 11-20), 6 x 4 plots, levels 72 down to 0 over the
   Inner Sun (126 m): the bottom half of the underground, the Inner Sun its lowest place. bake-ug.js lays its squares, ladders, falls and pools.
   mondo 11-20: "its hollow earth its supposed to be like a paradise or oasis inside earth, its okay if the water is blue for hollow earth".
   So it is NOT the Cavern: no rock roof (open up to the crust, lit by the sun that never sets), the walls between the passages are JUNGLE
   (the plan's closed squares grow jungle trees and palms), meadows in the chambers, clear blue water, the waterfalls blue. The labyrinth is the
   same plan: terraces and cliffs falling toward the Sun, so the Sun is always downhill and in sight over the trees.
   THE GROUND (mondo 11-20: no calm sheets; the horror and urban packs have no grass): the game's own pixel grass (`grass` on the trails,
   `grass_3` the flowered meadow in the chambers, `leaves` the jungle floor), horror-pack sand (`hz_stone_13`) on the Sun's shore, mossy horror
   rock (`hz_stone_06`) on every cliff.
   THE PLACES (each was a place of the old Hollow Earth, set on the plan's chamber that fits it):
     THE LANDING          chamber 3,0 · 72 · the foot of the long way down from the Cavern's Mouth (the spawn); a spring on its east side.
     THE CRYSTAL FOREST   chamber 0,0 · 57 · crystals taller than a man, glowcaps, a spring.
     THE MUSHROOM SHELF   chamber 1,2 · 46 · giant caps, a pool.
     THE GIANT'S SEAT     chamber 3,2 · 46 · the giant's throne and his foot, the old trees, a pool.
     THE NESTING GROUND   chamber 5,3 · 10 · the dinosaurs, their nests, the hot spring.
     THE SHORE            chamber 5,0 · 0 · the lake shore under the Sun (its Polar Opening moved to the South Landing, 12-01).
     THE SOUTH LANDING    the Inner Sun's south-east corner · 0 · the adit to THE SOUTH SHAFT, up to Antarctica's South Hole (2026-12-01).
     THE INNER SUN        chamber 5,1 · 0 · the sun on its spire, the altar facing it (the plan's landmark).
   THE PITS (the plan's dead ends, two levels down, a ladder out) are paradise ones: fossil beds, nests, crystal pockets, an explorer's camp
   (Admiral Byrd's, the old room's story), flowered clefts, spring pools; two dead ends keep a chest. */
'use strict';
const CH = { landing: [38, 2, 45, 9], crystal: [2, 2, 9, 9], shelf: [14, 26, 21, 33], seat: [38, 26, 45, 33], nest: [62, 38, 69, 45], shore: [62, 2, 69, 9], sun: [62, 14, 69, 21] };
const inR = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
/* the plan's pits (the square named by its branch) and what each holds here */
const PITS = [[8, 17, 'fossil'], [27, 17, 'fossil'], [56, 29, 'fossil'], [3, 29, 'nest'], [29, 39, 'nest'], [63, 29, 'nest'], [3, 41, 'crystal'], [41, 20, 'crystal'],
    [17, 20, 'camp'], [41, 44, 'camp'], [17, 44, 'cleft'], [53, 3, 'cleft'], [29, 3, 'spring'], [56, 17, 'spring']];
const SUN = [66, 18];
module.exports = {
    room: {
        world: { hub: 'cavern', layer: 'under', wx: -8, wy: 10 },   // THE ONE WORLD: right under the Cavern, where the old room's south half stood (one row more)
        label: 'HOLLOW EARTH',
        sub: 'THE LANDING · THE CRYSTAL FOREST · THE GIANT\'S SEAT · THE NESTING GROUND · THE INNER SUN',
        parti: 'A whole country inside the earth, 126 metres from the top terrace to the Sun: jungle terraces and cliffs fall away under a sun that never sets, waterfalls drop through the trees, and at the bottom the Sun stands over a lake shore where the dinosaurs nest.',
        roof: false, look: 'mountain', fogColor: '0xb8c8a0',
        ladderLook: 'ropeladder',   // mondo 11-20: rope ladders (two ropes, wooden rungs), the explorers' own
        spawn: [41, 3], spawnFace: 180,
        mood: { light: 0xfff0c8, ambient: 0.5, hero: false },
        fallKey: 'water', sumpKey: 'deep_water',
        tex: { floor: 'grass', wall: 'hz_stone_08', dado: 'hz_stone_08', trim: 'hz_stone_08', ceiling: 'hz_stone_01', cliff: 'hz_stone_08', path: 'grass' },   // the rock between the trails: dark earthy moss (Stone_06 read as pale wallpaper)
        /* the paint: 1 the flowered meadow (the chambers) · 2 the jungle floor (the pits, the trails' edges) · 3 sand (the Sun's shore) · 4 mineral stone (the crystals) */
        pal: ['grass_3', 'leaves', 'hz_stone_13', 'hz_stone_06'],
        /* THE JUNGLE IS THE WALL: every square that is not a `space` grows jungle trees and palms (the House Trail's dead woods are the pattern) */
        gen: { flatFoot: { fae_bloom_tree: [2.6, 'tree_52'], fl_jungle_tree: [1.7, 'palm'] }, kind: 'plan', look: 'trees', seed: 31, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 24.5, maxTrees: 3200, treeH: [6, 11],   /* (mondo 11-20: "let's see the inner sun": a lower jungle, the Sun seen over it from the terraces) */
               kinds: ['fl_jungle_tree', 'palm', 'fl_jungle_tree', 'tree_52', 'fae_bloom_tree', 'palm'],
               /* THE SUN'S CLEARING: the three plots round the Inner Sun (5,0 to 5,2) grow only low palms, so the Sun stands over them in sight */
               zones: [...PITS.filter(p => p[2] === 'nest').map(p => ({ x0: (p[0] - 35.5) * 3.5 - 8.75, z0: (p[1] - 23.5) * 3.5 - 8.75, x1: (p[0] - 35.5) * 3.5 + 8.75, z1: (p[1] - 23.5) * 3.5 + 8.75, kinds: ['palm'], treeH: [5, 9] })),   // round a nest pit: palms only (a giant flower's mound stood on the nest)
                       { x0: 108, z0: -7, x1: 123, z1: 0, none: true },   // the South Shaft's door: no palm leans over its sign
                       { x0: 77, z0: -84, x1: 126, z1: 42, kinds: ['palm'], treeH: [3.5, 6] }] },
        plotNames: { '3,0': 'The Landing', '0,0': 'The Crystal Forest', '1,2': 'The Mushroom Shelf', '3,2': 'The Giant\'s Seat', '5,3': 'The Nesting Ground', '5,0': 'The Shore', '5,1': 'The Inner Sun',
            '4,1': 'The Great Fall', '3,1': 'The High Terrace', '2,0': 'The Upper Terrace', '1,0': 'The Fern Walk', '0,1': 'The Spring Steps', '1,1': 'The Old Trees', '2,1': 'The Vine Walk',
            '0,2': 'The Lower Terrace', '2,2': 'The Garden Steps', '4,2': 'The Long Drop', '5,2': 'The Sun Steps', '0,3': 'The Fossil Beds', '1,3': 'The Low Walk', '2,3': 'The Sunken Garden', '3,3': 'The Reed Walk', '4,3': 'The Warm Walk', '4,0': 'The Deep Steps' },
        lines: [
            '“The sun does not set.” “It is not allowed.”',
            '“The floor on the far side is the ceiling.” “Mind your head, in a while.”',
            '“The sun does not move.” “Neither do we, much.”',
            '“Which way is down?” “Toward the light.” “That is not how down works.” “It is here.”',
            '“The water is warm.” “All of it?” “All of it.”',
            '“The admiral wrote that it was beautiful.” “And then?” “And then he wrote nothing.”',
        ],
    },
    /* the plan's door: 0 = the Cavern (the Mouth, 16 levels up) */
    doors: {
        0: { id: 'ug_hollow_cavern', label: 'THE CAVERN', sub: 'THE LONG WAY UP · 16 LEVELS · THE MOUTH', action: { room: 'site_prebuilt_hollow_earth_ug_cavern', at: 'ug_cavern_hollow' }, desc: 'The way back up into the dark. The light stops a few steps in.' },
    },
    /* the ways in that stood in the old Hollow Earth */
    extraDoors: [
        { at: [68, 21], side: 's', link: 'south_shaft', end: 'a' },   // THE SOUTH LANDING (2026-12-01, the Antarctic hole): the adit up the South Shaft to the South Hole (was the Shore's Polar Opening, link hollow_byrd)
    ],
    paint(ctx, x, y) {
        for (const [px, py, what] of PITS) if (Math.abs(x - px) <= 1 && Math.abs(y - py) <= 1 && ctx.lv(x, y) < ctx.lv(px, py) + 0.5) return what === 'crystal' ? 4 : 2;
        if (inR(CH.shore, x, y) || (inR(CH.sun, x, y) && (x >= 68 || y <= 15))) return 3;
        if (inR(CH.crystal, x, y) && (x * 7 + y * 3) % 4 === 0) return 4;
        for (const k of ['landing', 'crystal', 'shelf', 'seat', 'nest', 'sun']) if (inR(CH[k], x, y)) return 1;
        return ((x * 13 + y * 7) % 9 === 0) ? 2 : 0;   // the trails: grass with a little jungle floor
    },
    suns(ctx) {
        const at = (x, y, dy, color, intensity, dist, decay) => ({ x: ctx.gcx(x), y: ctx.r2(ctx.h(x, y) + dy), z: ctx.gcz(y), color, intensity, dist, decay });
        return [
            at(SUN[0], SUN[1], 33, 0xffe2a8, 2.6, 260, 1),   // THE INNER SUN: it never sets
            at(18, 14, 26, 0xfff0d0, 1.0, 140, 1.2),          // its light up on the high terraces (the west)
            at(41, 6, 22, 0xfff0d0, 0.9, 120, 1.2),           // and on the Landing
            at(66, 42, 10, 0xffb070, 0.8, 50, 1.4),           // THE HOT SPRING's glow at the Nesting Ground
        ];
    },
    dress(ctx) {
        const { r2, rnd } = ctx, PUT = (key, x, y, o) => { if (ctx.free(x, y)) ctx.P(key, x, y, o); }, DEC = (key, x, y, o) => { if (ctx.open(x, y)) ctx.dec(key, x, y, o); };
        const tree = (x, y, kind, h) => { if (!ctx.free(x, y)) return; ctx.taken.add(x + ',' + y); ctx.feat({ k: 'tree', x: ctx.gcx(x), z: ctx.gcz(y), kind, h: r2(h), r: 0.8 }); };
        /* THE WALL'S FOOT (2026-12-25): a small thing on a trail stands against the rock beside it, off the walking line; a log lies along the rock.
           `n` = which of the square's rock sides; no rock beside it = the middle's edge */
        const hug = (key, x, y, o, n) => { if (!ctx.open(x, y)) return; const sd = ctx.rockSides(x, y), s = sd[(n || 0) % Math.max(1, sd.length)], off = (o && o.in) || 1.15, j = (rnd() - 0.5) * 1.4, d = { n: [j, -off], s: [j, off], w: [-off, j], e: [off, j] }[s] || [off * 0.8, j], q = Object.assign({ x: r2(ctx.gcx(x) + d[0]), z: r2(ctx.gcz(y) + d[1]) }, o || {}); delete q.in;
            if (key === 'fallen_log') q.face = (s === 'w' || s === 'e') ? 90 : 0; ctx.dec(key, x, y, q); };
        const at = (key, x, y, dx, dz, face, o) => { if (ctx.open(x, y)) ctx.dec(key, x, y, Object.assign({ x: r2(ctx.gcx(x) + dx), z: r2(ctx.gcz(y) + dz), face }, o || {})); };
        const eggs = (x, y, face) => PUT('dino_nest', x, y, { face: face % 360 });   // a nest: speckled eggs in a ring of branches, its own model (it was the Bug Colony's egg pile)
        /* ── THE INNER SUN: a column of rock, and the sun over it (the old Hollow Earth's own, on the plan's landmark square) ── */
        { const [x, y] = SUN, b = ctx.h(x, y); ctx.taken.add(x + ',' + y);
          ctx.feat({ k: 'arch', id: 'ug:hollow:sun', x: ctx.gcx(x), z: ctx.gcz(y), rot: 0, base: b, parts: [
              { s: 'cyl', p: [0, 0, 0], r: 2.4, r2: 0.7, h: 22, seg: 10, key: 'hz_stone_06', tint: 0xe8e0d0, uv: 3 },
              { s: 'dome', p: [0, 0, 0], r: 3.4, h: 1.0, seg: 12, rings: 3, key: 'hz_stone_06', tint: 0xd8d0c0, uv: 3 },
              { s: 'cyl', p: [0, 22, 0], r: 0.7, r2: 0.35, h: 6.5, seg: 8, key: 'hz_stone_06', tint: 0xe8e0d0, uv: 3 },
              { s: 'dome', p: [0, 34, 0], r: 9, h: 9, seg: 28, rings: 10, tint: 0xffd98a, glow: 0.9, ds: true }, { s: 'dome', p: [0, 34, 0], r: 9, h: -9, seg: 28, rings: 10, tint: 0xffcf78, glow: 0.9, ds: true } ] });   // (the Sun: 18 m across, 34 m up, over the trees)
          ctx.feat({ k: 'wall', x0: r2(ctx.gcx(x) - 1), z0: ctx.gcz(y), x1: r2(ctx.gcx(x) + 1), z1: ctx.gcz(y), h: 3, t: 2, ghost: true }); }
        PUT('stone_altar', 66, 20, { face: 0 }); PUT('brazier', 65, 20); PUT('brazier', 67, 20); at('hw_candles', 66, 20, 0.9, 0.9, 20); hug('reeds', 69, 16); hug('reeds', 62, 19); // the braziers stand even about the altar, the adit's door is clear
        /* ── THE SOUTH LANDING (2026-12-01): the adit's timber mouth in the rock south of the Sun, a sign, the miners' stores ── */
        ctx.feat({ k: 'arch', id: 'ug:hollow:southlanding', x: ctx.gx(69), z: ctx.gz(22), rot: 0, y: ctx.h(68, 21), parts: [
            { s: 'box', p: [-2.3, 0, -0.95], size: [0.4, 3.4, 0.4], key: 'wood_planks', tint: 0x8a6a48 }, { s: 'box', p: [2.3, 0, -0.95], size: [0.4, 3.4, 0.4], key: 'wood_planks', tint: 0x8a6a48 },
            { s: 'box', p: [0, 3.4, -0.95], size: [5.2, 0.45, 0.5], key: 'wood_planks', tint: 0x7a5a38 },
            { s: 'quad', p: [0, 3.95, -1.22], size: [3.6, 0.5], ry: 180, key: 'txt:THE SOUTH SHAFT · UP TO THE ICE|#f4f0e6|#23262b|7.2||stencil', uv: 'fit', kind: 'wall' } ] });
        at('cable_drum', 69, 19, 0.9, -0.5, 90); at('psx_supply_crate_1', 69, 19, 1.0, 0.9, 80); at('psx_supply_crate_1', 69, 19, 0.3, 1.1, 15); at('ship_lantern', 69, 21, 1.2, 1.1, 0, { noLight: true });   // the stores against the east rock, the lamp at the door's side
        /* ── THE SHORE: palms on the sand, a rowboat drawn up, the jetty's posts ── */
        [[62, 3], [62, 8], [68, 8], [63, 6]].forEach(([x, y], i) => tree(x, y, 'palm', 4 + i * 0.6));
        PUT('rowboat', 65, 3, { face: 0 }); at('mooring_bollard', 64, 2, -0.9, -1.0, 0); at('mooring_bollard', 67, 2, 0.9, -1.0, 0); hug('reeds', 63, 2); hug('reeds', 68, 2); hug('lake_rock', 69, 5); at('lake_rock', 69, 6, 1.2, -0.6, 200, { span: 0.9 }); at('psx_fish_skeleton_mp_1', 65, 4, 1.2, 0.9, 40);
        /* ── THE LANDING: the foot of the long way down; a campfire, the signpost, the spring ── */
        PUT('signpost', 43, 4, { face: 180 }); PUT('campfire', 40, 7, { noLight: true }); at('fallen_log', 40, 8, 0, -0.7, 0); at('stump', 39, 7, 0.8, 0.3, 90); hug('firewood_stack', 38, 8, { face: 90 }); at('backpack', 41, 8, 0.4, -0.6, 30); DEC('reeds', 45, 5); DEC('reeds', 45, 6);
        [[38, 2], [45, 9], [38, 5]].forEach(([x, y], i) => tree(x, y, i ? 'palm' : 'fl_jungle_tree', 8 + i * 2));
        /* ── THE CRYSTAL FOREST ── */
        /* five groves of it in the corners and along the west rock (tallest at the rock, small ones in front), solid; the ways through from the north
           (squares 5-6), the east (4-6) and the south (6-8) meet in an open floor (2026-12-25: it was a dice throw, crystals in the ways in) */
        [[2, 2, 6.8], [3, 2, 4.6], [2, 3, 5.2], [4, 2, 2.4], [3, 3, 1.7, 1], [2, 5, 3.0], [2, 6, 5.8], [2, 9, 7.0], [3, 9, 5.0], [2, 8, 4.4], [4, 9, 2.8], [3, 8, 1.9, 1],
         [9, 2, 6.4], [8, 2, 4.2], [9, 3, 2.6], [8, 3, 1.5, 1], [9, 9, 5.6], [9, 8, 3.4]].forEach(([x, y, h, c], i) => PUT(c ? 'crystal_cluster' : 'meshy_crystal_shards', x, y, { h, face: (i * 67) % 360 }));
        [[4, 3], [3, 4], [2, 4], [3, 5], [3, 6], [2, 7], [3, 7], [4, 8], [5, 9], [7, 2], [7, 3], [9, 4], [8, 8], [8, 9]].forEach(([x, y]) => DEC('woods_glowcap', x, y));
        /* ── THE MUSHROOM SHELF: giant caps ── */
        [[14, 26], [21, 26], [14, 33], [21, 33], [16, 29], [19, 31], [15, 31]].forEach(([x, y], i) => tree(x, y, i % 2 ? 'fae_cap_2' : 'fae_cap', 4 + (i % 3) * 2));
        ctx.squares(14, 26, 21, 33).filter(() => rnd() < 0.25).forEach(([x, y]) => DEC(rnd() < 0.5 ? 'mushroom2' : 'woods_glowcap', x, y));
        /* ── THE GIANT'S SEAT: the throne, the foot, the old trees ── */
        PUT('royal_throne', 41, 28, { h: 5.5, face: 180 }); PUT('meshy_giant_foot', 44, 30, { h: 3.4 });
        [[38, 26], [45, 26], [38, 33], [45, 33], [39, 31]].forEach(([x, y], i) => tree(x, y, i % 2 ? 'tree_3' : 'tree_52', 12 + i * 1.5));
        at('fallen_log', 40, 33, 0, 0.9, 0); PUT('hollow_tree', 43, 33);
        /* ── THE NESTING GROUND: the dinosaurs' nests, a skeleton, the hot spring ── */
        PUT('dinosaur_skeleton', 64, 41, { face: 60, sunk: true, y: r2(ctx.h(64, 41) - 0.5) }); eggs(63, 44, 20); eggs(68, 39, 140); eggs(68, 45, 250);   // (the skeleton's museum plinth is sunk in the ground)
        PUT('anthill', 62, 38, { h: 3.2 }); DEC('ant', 63, 39); DEC('ant', 62, 40); hug('lake_rock', 69, 44); hug('lake_rock', 64, 45);
        [[69, 38], [62, 45]].forEach(([x, y], i) => tree(x, y, i ? 'palm' : 'fl_jungle_tree', 9 + i * 2));
        /* ── THE PITS ── */
        PITS.forEach(([px, py, what]) => { const sq = ctx.squares(px - 1, py - 1, px + 1, py + 1).filter(([x, y]) => ctx.lv(x, y) === ctx.lv(px, py) && !(x === px && y === py)), at = i => sq[i % Math.max(1, sq.length)] || [px, py];
            const h = (key, i, o) => hug(key, ...at(i), o, i);
            if (what === 'fossil') { const f = 20 + (px * 7) % 140; ctx.dec('hb_giant_rib', ...at(0), { h: 2.4, face: f }); ctx.dec('hb_giant_rib', ...at(2), { h: 1.9, face: f }); h('cattle_skull', 1); h('psx_fish_skeleton_mp_1', 2); h('psxg_rock_2', 4, { h: 0.9 }); }   // (no `femur`: half a million triangles each)
            if (what === 'nest') { eggs(...at(0), px * 40); if (sq.length > 1) { const o = i => 1 + i % (sq.length - 1); h('moss_clump', o(1)); h('fae_toadstool', o(0)); h('fae_toadstool', o(3)); } }   // (never on the nest's own square: a toadstool stood in the eggs)
            if (what === 'crystal') { h('meshy_crystal_shards', 0, { h: 1.8, in: 0.9 }); h('crystal_cluster', 1); h('woods_glowcap', 2); }
            if (what === 'camp') { const [x, y] = at(0), g = (key, dx, dz, face, o) => ctx.dec(key, x, y, Object.assign({ x: r2(ctx.gcx(x) + dx), z: r2(ctx.gcz(y) + dz), face }, o || {})); g('sleeping_bag', 0, -0.6, 0); g('ship_lantern', 1.3, -0.9, 0, { noLight: true }); g('psx_flashlight_1', 1.2, -0.2, 70); g('paper_sheet', 0.5, 0.5, 25, { y: r2(ctx.h(x, y) + 0.02) }); g('backpack', -1.3, -0.4, 60); }   // one camp: the bedroll, the lamp and the pages at its head
            if (what === 'cleft') { h('woods_glowcap', 0); h('fae_toadstool', 1); h('mushroom2', 2); h('woods_glowcap', 4); }
            if (what === 'spring') { h('reeds', 0); h('reeds', 1); DEC('meshy_frog', ...at(2)); h('lake_rock', 3); } });
        /* THE TWO SECRETS (the plan's dead ends that keep something) */
        PUT('sea_chest', 16, 16, { face: 90 }); PUT('sea_chest', 52, 4, { face: 180 });
        /* ── along the trails: ferns and mushrooms, a frog by the water, a torch-free light: the glowcaps ── */
        const walls = ctx.walled(0, 0, ctx.W - 1, ctx.H - 1, 1).filter(([x, y]) => !ctx.chamberAt.has(x + ',' + y));
        for (let i = 0; i < 90 && walls.length; i++) { const [x, y] = walls[Math.floor(rnd() * walls.length)], k = rnd();   // against the rock (`hug`), never in the walking line
            hug(k < 0.35 ? 'woods_glowcap' : k < 0.6 ? 'mushroom2' : k < 0.75 ? 'reeds' : k < 0.85 ? 'psxg_rock_2' : k < 0.93 ? 'fae_toadstool' : 'fallen_log', x, y); }
    },
    people(ctx) {
        ctx.npc('giant', 42, 30, 180, '“The sun does not set. It is not allowed.”');
        ctx.npc('reptilian', 66, 7, 30, '“The floor on the far side is the ceiling. Mind your head, in a while.”');
        ctx.npc('gnome', 44, 6, 180); ctx.npc('goblin', 18, 29, 180); ctx.npc('mushroom girl', 17, 31, 90);
        ctx.npc('dinosaur', 65, 40, 90); ctx.npc('dinosaur', 68, 43, 200); ctx.npc('dinosaur', 63, 17, 120);
        ctx.npc('antperson', 64, 39, 0); ctx.npc('mole man', 5, 6, 270);
    },
};
