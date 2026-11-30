/* HYPERBOLEA, district C: THE WICKED CITY (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the dressing
   thread adds to this file. Mud brick, flat roofs, bronze: a city of thieves, slavers and sell-swords behind one wall.
   THE CARAVAN YARD (x 24..34, y 19..21) with the Caravanserai (x 33..35, y 13..16, door south) · THE BRASS GATE (the ramp x 30..32,
   y 22..23, between the wall's two towers) · THE BAZAAR (x 25..34, y 24..35): the Counting House (x 33..34, y 24..26, door west), the
   Tavern (x 33..34, y 30..32, door west); its middle (x 25..32, y 24..31) is a fight's ground and stays clear · THE THIEVES' QUARTER
   (x 13..23, y 37..46): the Fence's House, the Watch House, the Den, the Smoke House · THE PIT (x 25..33, y 36..43, sunk two levels): the
   Beast Cages (x 27..32, y 44..45, door north) hold the hidden way to the Colosseum's beast cages (the bake's link `colosseum_pit`).
   Every house is walked into: a hollow building with a swinging door. */
'use strict';
const RED = 0x9a3a2a, BLUE = 0x3a5a7a, OCHRE = 0xc89040, SAND = 0xd8b888, DUSK = 0xa87858;
module.exports = {
    reach: [[34, 17, 'the Caravanserai’s door'], [31, 21, 'the Brass Gate'], [32, 25, 'the Counting House’s door'], [32, 31, 'the Tavern’s door'], [28, 28, 'the Bazaar'], [14, 40, 'the Fence’s door'], [18, 39, 'the Watch House’s door'],
        [16, 44, 'the Den’s door'], [22, 42, 'the Smoke House’s door'], [30, 40, 'the Pit'], [30, 43, 'the Beast Cages’ door'], [30, 45, 'inside the Beast Cages']],
    build(ctx) {
        const { gx, gz, r2, TX, MUD, MUD2, BRONZE, TIMBER } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* a mud-brick house: plain walls, a flat roof behind a parapet, beam ends under it, a bronze-bound door frame, a cloth awning on two posts */
        const mud = (a, w, h, d, door, o) => { o = o || {}; const tint = o.tint != null ? o.tint : MUD, t2 = o.tint2 != null ? o.tint2 : MUD2;
            a.shell(w, h, d, TX.plaster, tint, door, [1.75, 1.75], 1.5); a.frame(door, d, TX.bronze, BRONZE);
            a.box(0, h, 0, w + 0.3, 0.3, d + 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75] });
            for (const s of [-1, 1]) { a.box(0, h + 0.3, s * (d / 2), w + 0.3, 0.6, 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75] }); a.box(s * (w / 2), h + 0.3, 0, 0.3, 0.6, d + 0.3, TX.brick, t2, { roof: true, uv: [1.75, 1.75] }); }
            const n = Math.max(2, Math.round(w / 1.75)); for (let i = 0; i < n; i++) a.box(-w / 2 + (i + 0.5) * (w / n), h - 0.6, d / 2 + 0.18, 0.22, 0.22, 0.4, TX.wood, TIMBER);
            if (o.awning) { a.roof('shed', door.lx, 2.55, d / 2 + 0.85, 3.2, 0.45, 1.7, TX.thatch, o.awning, { ry: 180, gain: 1.5 }); for (const s of [-1, 1]) a.cyl(door.lx + s * 1.45, 0, d / 2 + 1.55, 0.08, 2.6, TX.wood, TIMBER, { seg: 6 }); }
            if (o.upper) { a.box(0, h + 0.3, -d * 0.18, w * 0.6, o.upper, d * 0.5, TX.plaster, tint, { roof: true, uv: [1.75, 1.75] }); a.box(0, h + 0.3 + o.upper, -d * 0.18, w * 0.6 + 0.3, 0.25, d * 0.5 + 0.3, TX.brick, t2, { roof: true }); }
            if (o.dome) a.dome(0, h + 0.3, 0, Math.min(w, d) * 0.3, Math.min(w, d) * 0.26, TX.bronze, BRONZE, { roof: true }); };
        const IN = { keyIn: TX.plaster, floorIn: TX.boards };
        /* ── THE CARAVAN YARD ── */
        const inn = ctx.building('caravanserai', [33, 13, 36, 17, 'S'], 4.6, IN, (a, w, d, door) => mud(a, w, 4.6, d, door, { awning: RED, upper: 2.2 }));
        for (const [lx, lz, f] of [[-3.6, -5.4, 0], [0, -5.4, 0], [3.6, -5.4, 0]]) ctx.put(inn, 'mh_bed', lx, lz, { face: f });
        ctx.put(inn, 'mh_carpet_3_woven', 0, 0, { noBlock: true }); ctx.put(inn, 'mh_table', -3.4, 1.5); ctx.put(inn, 'mh_stool', -3.4, 2.9, { noBlock: true }); ctx.put(inn, 'mh_barrel', 4.2, 5.6); ctx.put(inn, 'mh_sack', 4.0, 3.2, { noBlock: true }); ctx.put(inn, 'mh_lantern_lit', -3.4, 1.5, { y: r2(inn.g + 0.8), noBlock: true });
        P('covered_wagon', 26, 20, { face: 90 }); P('cage_wagon', 34, 22, { face: 90 }); D('water_trough', 25, 19); D('hay_bale', 25, 21); D('hay_bale', 26, 21); P('wooden_barrel', 33, 18); D('mh_sack', 35, 18); P('tiki_torch', 28, 22); P('tiki_torch', 35, 22);
        /* ── THE BRASS GATE: a bronze lintel between the towers, its two leaves swung open against them ── */
        ctx.look('brassgate', 31.5, 23, 0, a => { for (const s of [-1, 1]) { a.box(s * 4.95, 0, 0.9, 0.3, 5.2, 3.4, TX.bronze, BRONZE, { uv: [1.2, 1.2] }); for (let i = 0; i < 3; i++) a.box(s * 4.76, 0.9 + i * 1.6, 0.9, 0.1, 0.25, 3.5, TX.dark, 0x4a3a2a); }
            a.box(0, 5.2, 0, 10.5, 1.5, 2.4, TX.brick, MUD2, { uv: [1.75, 1.75] }); a.box(0, 4.9, 0, 10.6, 0.35, 2.6, TX.bronze, BRONZE); a.box(0, 6.7, 0, 3.2, 1.4, 0.5, TX.bronze, BRONZE); }, 3 * ctx.LV + 0.35);
        /* ── THE BAZAAR ── */
        const bank = ctx.building('counting', [33, 24, 35, 27, 'W'], 4.2, IN, (a, w, d, door) => mud(a, w, 4.2, d, door, { tint: SAND, dome: true }));
        ctx.put(bank, 'mh_table', 0, -1.2); ctx.put(bank, 'mh_chest', -3.6, -2.4, { face: 0 }); ctx.put(bank, 'mh_chest', 3.6, -2.4, { face: 0 }); ctx.put(bank, 'psx_gold_bar_pcs_1', 0, -1.2, { y: r2(bank.g + 0.8), noBlock: true }); ctx.put(bank, 'mh_stool', 0, -2.5, { noBlock: true }); ctx.put(bank, 'mh_carpet_3_woven', 0, 1.2, { noBlock: true });
        const tav = ctx.building('tavern', [33, 30, 35, 33, 'W'], 4.2, IN, (a, w, d, door) => mud(a, w, 4.2, d, door, { awning: BLUE, tint: DUSK }));
        ctx.put(tav, 'mh_table', -3.0, -1.0); ctx.put(tav, 'mh_table', 3.0, -1.0); for (const [lx, lz] of [[-3.0, 0.4], [-1.7, -1.0], [3.0, 0.4], [1.7, -1.0]]) ctx.put(tav, 'mh_stool', lx, lz, { noBlock: true });
        ctx.put(tav, 'mh_barrel', -4.2, -2.6); ctx.put(tav, 'mh_barrel', -3.0, -2.7); ctx.put(tav, 'mh_barrel', 4.2, -2.6); ctx.put(tav, 'mh_lantern_lit', 3.0, -1.0, { y: r2(tav.g + 0.8), noBlock: true });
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
        P('hb_hanging_cage', 25, 43); P('hb_trophy_rack', 25, 41, { face: 90 }); P('tiki_torch', 26, 43); P('tiki_torch', 33, 43); D('skull_pile', 34, 42); D('skull', 29, 39); D('sword', 31, 41);
        void gx; void gz;
    }
};
