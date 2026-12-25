/* HYPERBOLEA, district C: THE WICKED CITY (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the dressing
   thread adds to this file. Mud brick, flat roofs, bronze: a city of thieves, slavers and sell-swords behind one wall.
   THE CARAVAN YARD (x 24..34, y 19..21) with the Caravanserai (x 33..35, y 13..16, door south) · THE BRASS GATE (the ramp x 30..32,
   y 22..23, between the wall's two towers) · THE BAZAAR (x 25..34, y 24..35): the Counting House (x 33..34, y 24..26, door west), the
   Tavern (x 33..34, y 30..32, door west); its middle (x 25..32, y 24..31) is a fight's ground and stays clear · THE THIEVES' QUARTER
   (x 13..23, y 37..46): the Fence's House, the Watch House, the Den, the Smoke House · THE PIT (x 25..33, y 36..43, sunk two levels): the
   Beast Cages (x 27..32, y 44..45, door north) are only the Pit's cages since 2026-12-25 (their hidden way to the Colosseum was cut, mondo).
   Every house is walked into: a hollow building with a swinging door.
   THE DRESSING (2026-11-30, the thread "Dress the Wicked City and the Skull Crag"): the Brass Gate's banners, a farrier and a hay cart in the
   yard, pennant lines high over the Bazaar (its middle stays clear), a soothsayer's tent and the Master's Box over the Pit on the north stands,
   the Tavern's bar (the western pack: hutch, tables, chairs, bottles), the Thieves' Guild House (a new walk-in, x 22..23, y 37..39, door
   south), a gambling table, washing lines and crows on the roofs, the fighters' racks and an iron maiden in the Beast Cages, a gong at the
   Pit's edge and its two torches moved off the sand to the stands' ends (the sand x 26..33, y 36..43 is a fight's board). */
'use strict';
const RED = 0x9a3a2a, BLUE = 0x3a5a7a, OCHRE = 0xc89040, SAND = 0xd8b888, DUSK = 0xa87858;
module.exports = {
    reach: [[34, 17, 'the Caravanserai’s door'], [31, 21, 'the Brass Gate'], [32, 25, 'the Counting House’s door'], [32, 31, 'the Tavern’s door'], [28, 28, 'the Bazaar'], [14, 40, 'the Fence’s door'], [18, 39, 'the Watch House’s door'],
        [16, 44, 'the Den’s door'], [22, 42, 'the Smoke House’s door'], [22, 40, 'the Guild House’s door'], [30, 40, 'the Pit'], [30, 43, 'the Beast Cages’ door'], [30, 45, 'inside the Beast Cages']],
    build(ctx) {
        const { gx, gz, r2, rnd, TX, MUD, MUD2, BRONZE, TIMBER } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* a mud-brick house: plain walls, a flat roof behind a parapet, beam ends under it, a bronze-bound door frame, a cloth awning on two posts */
        const mud = (a, w, h, d, door, o) => { o = o || {}; const tint = o.tint != null ? o.tint : MUD, t2 = o.tint2 != null ? o.tint2 : MUD2;
            a.shell(w, h, d, TX.plaster, tint, door, [1.75, 1.75], 2.1); a.frame(door, d, TX.bronze, BRONZE);
            a.box(0, h, 0, w + 0.3, 0.3, d + 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75], gain: 1.6 });
            for (const s of [-1, 1]) { a.box(0, h + 0.3, s * (d / 2), w + 0.3, 0.6, 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75], gain: 1.6 }); a.box(s * (w / 2), h + 0.3, 0, 0.3, 0.6, d + 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75], gain: 1.6 }); }
            const n = Math.max(2, Math.round(w / 1.75)); for (let i = 0; i < n; i++) a.box(-w / 2 + (i + 0.5) * (w / n), h - 0.6, d / 2 + 0.18, 0.22, 0.22, 0.4, TX.wood, TIMBER);
            if (o.awning) { a.roof('shed', door.lx, 2.55, d / 2 + 0.85, 3.2, 0.45, 1.7, TX.thatch, o.awning, { ry: 180, gain: 1.5 }); for (const s of [-1, 1]) a.cyl(door.lx + s * 1.45, 0, d / 2 + 1.55, 0.08, 2.6, TX.wood, TIMBER, { seg: 6 }); }
            if (o.upper) { a.box(0, h + 0.3, -d * 0.18, w * 0.6, o.upper, d * 0.5, TX.plaster, tint, { roof: true, uv: [1.75, 1.75], gain: 1.6 }); a.box(0, h + 0.3 + o.upper, -d * 0.18, w * 0.6 + 0.3, 0.25, d * 0.5 + 0.3, TX.brick, t2, { roof: true }); }
            if (o.dome) a.dome(0, h + 0.3, 0, Math.min(w, d) * 0.3, Math.min(w, d) * 0.26, TX.bronze, BRONZE, { roof: true }); };
        const IN = { keyIn: TX.plaster, floorIn: TX.boards };
        /* ── THE CARAVAN YARD ── */
        const inn = ctx.building('caravanserai', [33, 13, 36, 17, 'S'], 4.6, IN, (a, w, d, door) => mud(a, w, 4.6, d, door, { awning: RED, upper: 2.2 }));
        for (const [lx, lz, f] of [[-3.6, -5.4, 0], [0, -5.4, 0], [3.6, -5.4, 0]]) ctx.put(inn, 'mh_bed', lx, lz, { face: f });
        ctx.put(inn, 'mh_carpet_3_woven', 0, 0, { noBlock: true }); ctx.put(inn, 'mh_table', -3.4, 1.5); ctx.put(inn, 'mh_stool', -3.4, 2.9, { noBlock: true }); ctx.put(inn, 'mh_barrel', 4.2, 5.6); ctx.put(inn, 'mh_sack', 4.0, 3.2, { noBlock: true }); ctx.put(inn, 'mh_lantern_lit', -3.4, 1.5, { y: r2(inn.g + 0.8), noBlock: true });
        ctx.put(inn, 'hay_bale', 4.2, -0.2, { noBlock: true }); ctx.put(inn, 'mh_tub_water', 3.4, 1.6, { noBlock: true }); ctx.put(inn, 'woven_baskets', -4.2, 4.2, { noBlock: true }); ctx.put(inn, 'mh_chest', -1.8, -5.6, { face: 0 });
        /* THE BROKEN COLOSSUS (12-24, mondo's yes on the plan): the two bronze legs of a statue nobody finished pulling down, two squares by two each, 16 m, the Tribute Road between them (its hand lies in the giant's ground) */
        ctx.solid(27, 20, 28, 21, 14); ctx.solid(34, 20, 35, 21, 14); ctx.at('hb_colossus_leg_r', 28, 21, { face: 0, y: ctx.h(28, 21), sunk: true, noSeat: true, noBlock: true }); ctx.at('hb_colossus_leg_l', 35, 21, { face: 0, y: ctx.h(34, 21), sunk: true, noSeat: true, noBlock: true });
        P('covered_wagon', 26, 20, { face: 90 }); P('cage_wagon', 34, 22, { face: 90 }); D('water_trough', 25, 19); D('hay_bale', 25, 21); D('hay_bale', 26, 21); P('wooden_barrel', 33, 18); D('mh_sack', 35, 18); P('tiki_torch', 28, 22); P('tiki_torch', 35, 22);
        /* ── THE BRASS GATE: a bronze lintel between the towers, its two leaves swung open against them ── */
        ctx.look('brassgate', 31.5, 23, 0, a => { for (const s of [-1, 1]) { a.box(s * 4.95, 0, 0.9, 0.3, 5.2, 3.4, TX.bronze, BRONZE, { uv: [1.2, 1.2] }); for (let i = 0; i < 3; i++) a.box(s * 4.76, 0.9 + i * 1.6, 0.9, 0.1, 0.25, 3.5, TX.dark, 0x4a3a2a); }
            a.box(0, 5.2, 0, 10.5, 1.5, 2.4, TX.brick, MUD2, { uv: [1.75, 1.75], gain: 1.6 }); a.box(0, 4.9, 0, 10.6, 0.35, 2.6, TX.bronze, BRONZE); a.box(0, 6.7, 0, 3.2, 1.4, 0.5, TX.bronze, BRONZE);
            /* the city's banners down the two towers' north faces (to the yard): red cloth, a bronze disc, a bronze rod at the top */
            for (const s of [-1, 1]) { a.box(s * 7, 5.0, -3.6, 1.6, 5.0, 0.06, TX.thatch, RED, { uv: [1.75, 1.75], gain: 1.6 }); a.box(s * 7, 9.95, -3.62, 2.0, 0.14, 0.14, TX.bronze, BRONZE); a.cyl(s * 7, 7.6, -3.66, 0.5, 0.06, TX.bronze, BRONZE, { seg: 12, rx: 90 }); a.box(s * 7, 5.0, -3.64, 1.6, 0.3, 0.04, TX.bronze, BRONZE); } }, 3 * ctx.LV + 0.35);
        /* ── THE BAZAAR ── */
        const bank = ctx.building('counting', [33, 24, 35, 27, 'W'], 4.2, IN, (a, w, d, door) => mud(a, w, 4.2, d, door, { tint: SAND, dome: true }));
        ctx.put(bank, 'mh_table', 0, -1.2); ctx.put(bank, 'mh_chest', -3.6, -2.4, { face: 0 }); ctx.put(bank, 'mh_chest', 3.6, -2.4, { face: 0 }); ctx.put(bank, 'psx_gold_bar_pcs_1', 0, -1.2, { y: r2(bank.g + 0.8), noBlock: true }); ctx.put(bank, 'mh_stool', 0, -2.5, { noBlock: true }); ctx.put(bank, 'mh_carpet_3_woven', 0, 1.2, { noBlock: true });
        ctx.put(bank, 'item_heart_scales', -0.6, -1.3, { y: r2(bank.g + 0.84), noBlock: true }); ctx.put(bank, 'psx_coin_mp_1', 0.5, -1.0, { y: r2(bank.g + 0.84), noBlock: true }); ctx.put(bank, 'mh_lantern_lit', 0.8, -1.5, { y: r2(bank.g + 0.84), noBlock: true }); ctx.put(bank, 'mh_crate', -4.4, 2.2);
        const tav = ctx.building('tavern', [33, 30, 35, 33, 'W'], 4.2, IN, (a, w, d, door) => mud(a, w, 4.2, d, door, { awning: BLUE, tint: DUSK }));
        ctx.put(tav, 'mh_table', -3.0, -1.0); ctx.put(tav, 'mh_table', 3.0, -1.0); for (const [lx, lz] of [[-3.0, 0.4], [-1.7, -1.0], [3.0, 0.4], [1.7, -1.0]]) ctx.put(tav, 'mh_stool', lx, lz, { noBlock: true });
        ctx.put(tav, 'mh_barrel', -4.2, -2.6); ctx.put(tav, 'mh_barrel', -3.0, -2.7); ctx.put(tav, 'mh_barrel', 4.2, -2.6); ctx.put(tav, 'mh_lantern_lit', 3.0, -1.0, { y: r2(tav.g + 0.8), noBlock: true });
        /* THE BAR (the western pack): the hutch of bottles on the back wall, two tables end to end as the counter, bottles and cups on it, chairs at the boards */
        ctx.put(tav, 'west_hutch', 0.6, -3.2, { face: 0 }); ctx.put(tav, 'west_table', -0.2, -1.6); ctx.put(tav, 'west_table', 1.4, -1.6);
        [['west_beer_bottle', -0.5, -1.5], ['west_tonic_purple', 0.1, -1.7], ['west_glass', 1.1, -1.4], ['west_beer_bottle', 1.7, -1.75], ['west_tonic_green', 1.95, -1.45]].forEach(([k, lx, lz]) => ctx.put(tav, k, lx, lz, { y: r2(tav.g + 0.8), noBlock: true }));
        ctx.put(tav, 'west_stew_pot', -3.0, -1.0, { y: r2(tav.g + 0.84), noBlock: true }); ctx.put(tav, 'west_soup_bowl', -2.4, -0.7, { y: r2(tav.g + 0.84), noBlock: true }); ctx.put(tav, 'west_soup_bowl', 2.6, -0.8, { y: r2(tav.g + 0.84), noBlock: true }); ctx.put(tav, 'cnd_candle_fat', 3.4, -1.2, { y: r2(tav.g + 0.84), noBlock: true });
        ctx.put(tav, 'west_chair', -4.2, -1.0, { face: 270, noBlock: true }); ctx.put(tav, 'west_chair', 4.2, -1.0, { face: 90, noBlock: true }); ctx.put(tav, 'mh_carpet_2_fur', 0, 1.6, { noBlock: true }); ctx.put(tav, 'west_stove', -4.6, 2.4, { face: 90 });
        P('market_stall', 34, 33, { face: 270 }); P('market_stall', 30, 35, { face: 180 }); P('market_stall', 33, 35, { face: 180 }); P('ancient_well', 31, 33); D('greek_amphora', 34, 34); D('mh_pottery', 31, 35); D('mh_sack', 29, 34); D('mh_carpet_3_woven', 32, 34, { face: 0 });
        D('mh_carpet_3_woven', 34, 28, { face: 0 }); D('mh_pottery', 34, 27); D('greek_amphora', 34, 29); P('tiki_torch', 25, 24); P('tiki_torch', 25, 31);
        /* ── THE THIEVES' QUARTER ── */
        const fence = ctx.building('fence', [13, 37, 16, 40, 'S'], 4.0, IN, (a, w, d, door) => mud(a, w, 4.0, d, door, { awning: OCHRE }));
        ctx.put(fence, 'mh_shelf', -3.6, -4.4, { face: 0 }); ctx.put(fence, 'mh_shelf', 0, -4.4, { face: 0 }); ctx.put(fence, 'mh_chest', 3.6, -4.2, { face: 0 }); ctx.put(fence, 'mh_table', 3.4, 0.5); ctx.put(fence, 'mh_crate', -4.0, 0.8); ctx.put(fence, 'mh_crate', -4.0, 2.2); ctx.put(fence, 'mh_carpet_1_leather', 0, 0, { noBlock: true });
        const watch = ctx.building('watch', [17, 37, 20, 39, 'S'], 5.4, IN, (a, w, d, door) => mud(a, w, 5.4, d, door, { tint: DUSK, upper: 2.6 }));
        ctx.put(watch, 'mh_table', 3.2, -1.6); ctx.put(watch, 'mh_stool', 3.2, -0.3, { noBlock: true }); ctx.put(watch, 'mh_bed', -3.6, -2.0, { face: 0 }); ctx.put(watch, 'mh_barrel', -4.2, 2.4);
        const den = ctx.building('den', [13, 42, 16, 46, 'E'], 4.0, IN, (a, w, d, door) => mud(a, w, 4.0, d, door, { tint: SAND }));
        ctx.put(den, 'mh_carpet_2_fur', 0, -1.0, { noBlock: true }); ctx.put(den, 'mh_table', -4.6, -3.6); ctx.put(den, 'mh_chest', 5.2, -4.2, { face: 0 }); ctx.put(den, 'mh_bed', 4.6, -1.0, { face: 0 }); ctx.put(den, 'mh_crate', -5.6, 3.0); ctx.put(den, 'mh_sack', -4.4, 3.4, { noBlock: true });
        const smoke = ctx.building('smoke', [20, 43, 24, 46, 'N'], 4.0, IN, (a, w, d, door) => mud(a, w, 4.0, d, door, { awning: RED, tint: DUSK, dome: true }));
        ctx.put(smoke, 'hookah', -3.6, -2.0); ctx.put(smoke, 'hookah', 3.8, -2.0); ctx.put(smoke, 'mh_carpet_3_woven', -3.6, -0.6, { noBlock: true }); ctx.put(smoke, 'mh_carpet_3_woven', 3.8, -0.6, { noBlock: true });
        for (const [lx, lz] of [[-5.0, -2.4], [-2.4, -3.0], [2.6, -3.0], [5.2, -2.4]]) ctx.put(smoke, 'psx_pillow_mp_1', lx, lz, { noBlock: true }); ctx.put(smoke, 'brazier', 0, -3.6);
        P('wooden_barrel', 16, 41); P('hand_cart', 19, 41, { face: 30 }); D('mh_crate', 17, 46); D('mh_sack', 22, 39); P('tiki_torch', 16, 37); P('tiki_torch', 23, 41); D('mh_pottery', 20, 40);
        /* ── THE PIT ── */
        const cages = ctx.building('cages', [27, 44, 33, 46, 'N'], 4.4, { keyIn: TX.dark, floorIn: TX.sand, leaf: 'leaf_cell' }, (a, w, d, door) => { mud(a, w, 4.4, d, door, { tint: 0x8a6a50, tint2: 0x6a5040 });
            for (let i = -4; i <= 4; i++) { if (Math.abs(i * 2.1 - door.lx) < 1.6) continue; a.box(i * 2.1, 1.0, d / 2 + 0.06, 1.2, 1.6, 0.08, TX.dark, 0x1a1614); for (let k = -2; k <= 2; k++) a.box(i * 2.1 + k * 0.26, 1.0, d / 2 + 0.1, 0.06, 1.6, 0.06, TX.bronze, BRONZE); } });
        ctx.put(cages, 'hb_hanging_cage', -8.0, -1.6); ctx.put(cages, 'hb_hanging_cage', 8.0, -1.6); ctx.put(cages, 'hay_bale', -5.4, -2.2, { noBlock: true }); ctx.put(cages, 'hay_bale', 5.4, -2.2, { noBlock: true }); ctx.put(cages, 'trap_chain_draped', -5.0, -3.2, { noBlock: true });
        P('hb_hanging_cage', 25, 43); P('hb_trophy_rack', 25, 41, { face: 90 }); P('tiki_torch', 24, 43); P('tiki_torch', 34, 43); D('skull_pile', 34, 42); D('skull', 29, 39); D('sword', 31, 41);
        /* ── THE DRESSING (2026-11-30) ── */
        /* the yard: a farrier at his forge, a hay cart, baskets and rope for the caravans */
        P('forge', 32, 19); P('anvil', 33, 20); P('hay_cart', 27, 19, { face: 90 }); D('woven_baskets', 29, 21); D('rope_coils', 32, 21); D('mh_sack', 30, 19); D('cattle_skull', 35, 19); D('mh_crate', 25, 20);
        /* the Bazaar: lines of pennants high over the square from the west wall to the east houses' roofs (nothing stands in its middle) */
        { const y0 = r2(ctx.h(28, 28) + 6.3), cols = [RED, OCHRE, BLUE, 0xd8d0b0, 0x6a8a3a];
          [25.6, 28.2, 30.8].forEach((fy, li) => ctx.look('pennants' + li, 29, fy, 0, a => { const L = 8.5 * ctx.C; a.box(0, 0, 0, L, 0.04, 0.04, TX.wood, TIMBER);
              const n = Math.floor(L / 1.15); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * (L / n); a.box(x, -0.55, 0, 0.42, 0.55, 0.02, TX.thatch, cols[(i + li) % cols.length]); } }, y0)); }
        /* the north stands: the soothsayer's tent, and THE MASTER'S BOX over the Pit (a chair under a canopy) */
        P('fortune_tent', 29, 35, { face: 90 }); D('woven_baskets', 29, 33); D('mh_pottery', 30, 32);
        if (P('royal_throne', 31, 35, { face: 180 })) ctx.look('masterbox', 31.5, 35.5, 0, a => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.cyl(sx * 1.45, 0, sz * 1.45, 0.09, 3.1, TX.bronze, BRONZE, { seg: 6 });
            a.box(0, 3.1, 0, 3.4, 0.12, 3.4, TX.thatch, RED, { roof: true }); for (const s of [-1, 1]) a.box(0, 2.75, s * 1.7, 3.4, 0.35, 0.04, TX.thatch, OCHRE); a.box(0, 0, 1.6, 3.2, 1.0, 0.08, TX.bronze, BRONZE); }, ctx.h(31, 35));
        D('mh_carpet_3_woven', 32, 35, { face: 0 }); P('tiki_torch', 34, 35);
        /* THE PIT: a gong at the sand's edge (struck before a bout), blood on the sand */
        P('gong', 25, 42, { face: 90 }); D('floor_stain', 28, 37, { face: 0 }); D('floor_stain', 31, 42, { face: 0 }); D('wp_gladiator_net', 32, 38);
        /* the Beast Cages: the fighters' racks, an iron maiden, chains and straw */
        ctx.put(cages, 'dojo_weapon_rack', 3.6, -3.0, { face: 0 }); ctx.put(cages, 'dojo_weapon_rack', 6.0, -3.0, { face: 0 }); ctx.put(cages, 'trap_iron_maiden', -9.6, -2.4, { face: 0 }); ctx.put(cages, 'wp_greatsword', 4.8, -2.4, { noBlock: true, face: 90 });
        ctx.put(cages, 'wp_gladius', 8.6, 1.4, { noBlock: true }); ctx.put(cages, 'spear', 9.6, 1.8, { noBlock: true, face: 30 }); ctx.put(cages, 'mh_tub_water', -7.6, 1.6, { noBlock: true }); ctx.put(cages, 'skull', -6.6, -2.6, { noBlock: true }); ctx.put(cages, 'cnd_floor_iron', 1.6, -3.0, { noBlock: true });
        /* THE THIEVES' GUILD HOUSE: two squares wide, three deep, its door on Thieves' Row */
        const guild = ctx.building('guild', [22, 37, 24, 40, 'S'], 4.6, IN, (a, w, d, door) => mud(a, w, 4.6, d, door, { tint: DUSK, awning: 0x3a3a3a }));
        ctx.put(guild, 'mh_table', 0, -2.2); ctx.put(guild, 'mh_stool', -1.0, -1.4, { noBlock: true }); ctx.put(guild, 'mh_stool', 1.0, -1.4, { noBlock: true }); ctx.put(guild, 'mh_chest', 0, -4.6, { face: 0 }); ctx.put(guild, 'west_bookcase', -2.6, -3.6, { face: 90 });
        ctx.put(guild, 'psx_coin_mp_1', -0.2, -2.1, { y: r2(guild.g + 0.84), noBlock: true }); ctx.put(guild, 'psx_open_book_mp_1', 0.4, -2.3, { y: r2(guild.g + 0.84), noBlock: true }); ctx.put(guild, 'cnd_candle_a', -0.5, -2.4, { y: r2(guild.g + 0.84), noBlock: true });
        ctx.put(guild, 'dojo_weapon_rack', 2.6, -3.4, { face: 270 }); ctx.put(guild, 'mel_machete', 2.4, 0.6, { noBlock: true }); ctx.put(guild, 'mel_sickle', -2.4, 1.2, { noBlock: true }); ctx.put(guild, 'mh_carpet_1_leather', 0, 0.2, { noBlock: true });
        /* the alleys: a gambling table, a well, washing hung out, crows on the parapets, a ladder up to a roof */
        P('mh_table', 19, 43); D('mh_stool', 18, 43); D('mh_stool', 19, 44); D('psx_coin_mp_1', 19, 43, { y: r2(ctx.h(19, 43) + 0.84) }); P('ancient_well', 16, 46); P('clothes_line', 21, 46, { face: 0 }); D('floor_stain', 20, 41, { face: 0 }); D('mh_sack_laying', 22, 41);
        [[14.2, 37.1, 'fence'], [18.6, 37.05, 'watch'], [21.6, 43.05, 'smoke'], [13.4, 44.8, 'den'], [23.6, 37.05, 'guild']].forEach(([fx, fy], i) => ctx.at('crow', fx, fy, { y: r2(ctx.h(Math.floor(fx), Math.floor(fy)) + (i === 1 ? 6.0 : 4.95)), face: Math.round(rnd() * 360), noBlock: true }));
        ctx.at('wooden_ladder', 20.2, 39.95, { y: ctx.h(20, 39), face: 0, noBlock: true });
        void gx; void gz;
    }
};
