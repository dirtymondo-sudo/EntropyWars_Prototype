/* HYPERBOLEA, district S: THE RED STEPPE (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). Squares are the PLAN's
   (docs/plans/world-polish/plans/hyperbolea.js; x east, y south). BASE DRESSING: the dressing thread adds to this file.
   The Bone Gate (two arches of giant ribs over the Tribute Road, x 29..31, y 1..3) · the Overlook (x 27..34, y 7..10; its south edge stays
   clear: the whole land is seen from it) · the Watering Hole (x 2..3, y 2..3) · the Standing Stones (x 12..19, y 2..9) · the Old
   Battlefield (x 36..46, y 2..10) · the Hide Camp (x 1..11, y 13..22) with the Chief's Hall (x 10..11, y 20..22, door west) · the Proving
   Ring (x 13..22, y 13..22). */
'use strict';
const HIDE = 0x9a6a44, HIDE2 = 0x7a4e30;
module.exports = {
    reach: [[30, 9, 'the Overlook'], [16, 6, 'the Standing Stones'], [3, 4, 'the Watering Hole'], [41, 6, 'the Old Battlefield'], [5, 19, 'the Hide Camp'], [9, 21, 'the Chief’s Hall door'], [17, 17, 'the Proving Ring']],
    build(ctx) {
        const { C, mx, TX, BONE, TIMBER } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* ── THE BONE GATE: two arches of a giant's ribs over the Tribute Road (a rib stands on its foot at its own middle and leans 10 m to its head: `face` 0 leans it east, 180 west) ── */
        { const RH = 10, RW = 10.05 * RH / 12; for (const fy of [1.4, 3.1]) { ctx.piece('giant_rib', 30.5 - RW / C, fy, { h: RH, face: 0, noBlock: true }); ctx.piece('giant_rib', 30.5 + RW / C, fy, { h: RH, face: 180, noBlock: true }); } }
        ctx.fence(27, 35, 11, 's');   // the Overlook's edge (12-24, in place of the stone kerb)
        P('tiki_torch', 28, 3); P('tiki_torch', 32, 3); D('skull_pile', 32, 4); D('skull_pile', 28, 7);
        /* ── THE OVERLOOK: two totems at its back, skulls on spears; nothing along its south edge ── */
        P('carved_totem_pole', 29, 7, { face: 0 }); P('carved_totem_pole', 35, 7, { face: 0 }); D('spear', 28, 8); D('skull', 28, 8); D('spear', 35, 8); D('skull', 35, 8);
        /* ── THE STANDING STONES: a ring of menhirs round an altar ── */
        [[12, 2], [19, 2], [13, 8], [19, 9], [15, 2], [16, 9], [12, 5], [19, 6]].forEach(([x, y], i) => P('menhir', x, y, { h: 3.6 + (i % 3) * 0.7, face: i * 47 }));
        P('stone_altar', 16, 5, { face: 0 }); D('skull', 15, 5); D('cattle_skull', 14, 4); D('cattle_skull', 17, 7);
        /* ── THE WATERING HOLE ── */
        D('cattle_skull', 4, 2); D('wdes_bison_skull', 1, 4); ctx.tree('tree_5', 5, 3, 5.5); ctx.tree('tree_6', 1, 1, 4.8); P('wdes_rock_1_red', 4, 4);
        /* ── THE OLD BATTLEFIELD: what is left of a host, on the ground (nothing here blocks: the field is a fight's ground) ── */
        [[37, 2], [39, 4], [42, 3], [45, 2], [38, 9], [41, 8], [44, 10], [46, 9], [40, 3], [43, 9]].forEach(([x, y], i) => { D(i % 2 ? 'sword' : 'spear', x, y); if (i % 3 === 0) D('skull', x, y); });
        D('dinosaur_skeleton', 43, 3); D('skull_pile', 37, 10); D('wdes_bison_skull', 45, 8);
        /* ── THE HIDE CAMP: four hide tents round a fire, the Chief's Hall on its east side ── */
        [[2, 16, 100], [2, 20, 70], [9, 15, 250], [8, 18, 290]].forEach(([x, y, f]) => P('hb_hide_tent', x, y, { face: f }));
        P('campfire', 5, 18); D('fallen_log', 4, 17, { face: 30 }); D('fallen_log', 6, 19, { face: 120 }); D('fur_rug', 3, 18); P('hb_trophy_rack', 9, 19, { face: 270 }); P('carved_totem_pole', 9, 22, { face: 90 });
        D('mh_sack', 3, 21); D('mh_pottery', 8, 16); P('tiki_torch', 4, 15); P('tiki_torch', 1, 18);
        const hall = ctx.building('chief', [10, 20, 12, 23, 'W'], 4.4, { keyIn: TX.wood, floorIn: TX.boards, leaf: 'leaf_shabby_wood' }, (a, w, d, door) => {
            a.shell(w, 3.2, d, TX.wood, TIMBER, door, [1.75, 1.75], 1.5); a.frame(door, d, TX.bone, BONE);
            a.roof('gable', 0, 3.2, 0, w + 1.8, 2.6, d + 1.8, TX.thatch, HIDE, { gain: 1.5, uv: [1.4, 1.4] }); a.box(0, 3.05, 0, w + 1.9, 0.16, d + 1.9, TX.thatch, HIDE2, { top: false, roof: true });
            /* two tusks crossed over the door, a skull between them; a hide stretched each side */
            for (const s of [-1, 1]) { a.cyl(door.lx + s * 1.5, 0, d / 2 + 0.4, 0.13, 3.6, TX.bone, BONE, { seg: 6 }); a.quad(s * (w / 2 - 2.0), 0.7, d / 2 + 0.08, 1.9, 1.8, TX.thatch, HIDE2); }
            a.box(door.lx, 3.3, d / 2 + 0.4, 3.6, 0.2, 0.2, TX.bone, BONE); });                                            // two bone posts and a lintel before the door, a hide stretched each side
        ctx.put(hall, 'royal_throne', 0, -hall.fd / 2 + 1.1, { face: 0 }); ctx.put(hall, 'fur_rug', 0, 0.4, { face: 0 }); ctx.put(hall, 'brazier', -3.4, -1.6); ctx.put(hall, 'brazier', 3.4, -1.6);
        ctx.put(hall, 'antler_trophy', -3.8, 1.8); ctx.put(hall, 'mh_chest', 3.9, 2.0, { face: 270 });
        /* ── THE PROVING RING: four totems, torches between them, the trophies of the last bout ── */
        [[14, 13], [21, 13], [14, 22], [21, 22]].forEach(([x, y], i) => P('carved_totem_pole', x, y, { face: i * 90 + 45 })); [[17, 13], [13, 17], [22, 18], [18, 22]].forEach(([x, y]) => P('tiki_torch', x, y));
        P('hb_trophy_rack', 16, 12, { face: 0 }); D('skull_pile', 19, 12);
        /* ══ THE DRESSING PASS (the thread "Dress the steppe, the giant and the jungle", 2026-11-30): the packs (mh_ mel_ wdes_ cnd_) and the
           drawn pieces below. A blocker goes only on a free square (`near` looks round the spot it was meant for); the fight grounds (the
           Overlook's south edge, the Standing Stones' ring, the Old Battlefield, the Proving Ring's middle) get only things you walk over. ══ */
        const g = (x, y) => ctx.h(x, y);
        const near = (x, y, r) => { for (let d = 0; d <= (r || 2); d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; const X = x + i, Y = y + j; if (ctx.free(X, Y) && ctx.district(X, Y) === 'S') return [X, Y]; } return null; };
        /* a skull on a pole, a strip of hide under it (thin: walked past, never round) */
        const pole = (fx, fy, tall) => { const x = Math.floor(fx), y = Math.floor(fy); if (!ctx.open(x, y)) return; const T = tall || 2.6;
            ctx.look('pole' + fx + '_' + fy, fx, fy, Math.round(fx * 97 + fy * 31) % 360, a => { a.cyl(0, 0, 0, 0.07, T, TX.wood, TIMBER, { seg: 6 }); a.box(0.12, T - 1.45, 0, 0.04, 1.1, 0.34, TX.thatch, HIDE2); a.box(0, T - 0.55, 0, 0.5, 0.06, 0.06, TX.bone, BONE); });
            ctx.at('skull', fx, fy, { y: r2(g(x, y) + T - 0.02), face: Math.round(fx * 53) % 360, noBlock: true }); };
        /* a drying rack: two posts, a pole across, two hides hung on it (one square, a blocker) */
        const rack = (x, y, face) => { const q = near(x, y); if (!q) return; ctx.solid(q[0], q[1], q[0], q[1], 2.3);
            ctx.look('rack' + q[0] + '_' + q[1], q[0] + 0.5, q[1] + 0.5, face || 0, a => { for (const s of [-1, 1]) a.box(s * 1.25, 0, 0, 0.14, 2.3, 0.14, TX.wood, TIMBER); a.box(0, 2.05, 0, 2.8, 0.1, 0.1, TX.wood, TIMBER);
                a.box(-0.6, 0.7, 0, 0.95, 1.3, 0.05, TX.thatch, HIDE); a.box(0.55, 0.9, 0, 0.8, 1.1, 0.05, TX.thatch, 0xb0805a); a.box(0.55, 0.62, 0, 0.5, 0.3, 0.05, TX.thatch, 0xb0805a); }); };
        const { r2 } = ctx;
        /* ── THE BONE GATE: skulls on poles where the road comes through the rock, a cage hung on a bone frame at the Overlook's corner ── */
        [[28.15, 3.2], [28.2, 3.85], [32.85, 3.2], [32.8, 3.85], [31.85, 4.2], [33.9, 4.15], [19.9, 7.2], [19.9, 9.2], [23.1, 8.2], [23.1, 10.2]].forEach(([fx, fy]) => pole(fx, fy));
        { const q = near(34, 4, 1); if (q) { const G0 = g(q[0], q[1]); ctx.solid(q[0], q[1], q[0], q[1], 5);
            ctx.look('gatecage', q[0] + 0.5, q[1] + 0.5, 90, a => { a.box(0, 0, 0, 0.3, 5.2, 0.3, TX.bone, BONE); a.box(0, 4.95, -1.2, 0.26, 0.26, 2.7, TX.bone, BONE); a.box(0, 4.3, -1.2, 0.04, 0.7, 0.04, TX.dark, 0x2a2420); a.box(0, 3.6, 0, 0.36, 0.36, 0.36, TX.thatch, HIDE2); });
            ctx.at('hb_hanging_cage', q[0] + 0.5, q[1] + 0.5 - 1.2 / C, { y: r2(G0 + 1.9), noBlock: true }); D('skull_pile', q[0], q[1] + 1); } }
        /* ── THE HERD PLAIN: a herders' rack and a salt stone by the water, brush and bones ── */
        rack(8, 3, 20); P('wdes_canyon_rock', 9, 9, { face: 60, h: 2.6 }); D('wdes_bison_skull', 9, 10); D('mh_sack_laying', 7, 3);
        /* ── THE STANDING STONES: offerings left at the ring's foot (the ring itself stays a fight's ground) ── */
        D('mh_pottery', 17, 5); D('cnd_clump_4', 15, 4, { noLight: true }); D('cnd_candle_stub', 16, 6, { noLight: true });
        /* ── THE OLD BATTLEFIELD: the host's weapons where they fell, two torn standards, and the necromancers' sigil (the dead here did not stay down) ── */
        ctx.at('ritual_circle', 40.5, 5.5, { noBlock: true, face: 15 }); D('skull', 39, 5); D('skull', 40, 4);
        [['mel_axe_bloody', 38, 3], ['mel_machete', 44, 4], ['mel_sledgehammer', 37, 7], ['mel_sickle_bloody', 42, 9], ['mel_axe', 45, 6], ['mel_machete_bloody', 39, 10], ['arrow', 38, 5], ['arrow', 43, 7], ['arrow', 46, 3],
         ['arrow', 41, 10], ['sword', 44, 9], ['mel_sledgehammer_bloody', 46, 7], ['wdes_bison_skull', 37, 4]].forEach(([k, x, y]) => D(k, x, y));
        for (const [fx, fy] of [[36.3, 2.3], [46.7, 10.6]]) { const x = Math.floor(fx), y = Math.floor(fy); if (!ctx.open(x, y)) continue;
            ctx.look('standard' + x, fx, fy, x * 41 % 360, a => { a.cyl(0, 0, 0, 0.08, 4.2, TX.wood, TIMBER, { seg: 6 }); a.box(0, 3.95, 0, 1.3, 0.08, 0.08, TX.wood, TIMBER); a.box(0.15, 2.4, 0, 1.1, 1.55, 0.04, TX.thatch, 0x7a3a2a); a.box(-0.32, 2.05, 0, 0.36, 0.4, 0.04, TX.thatch, 0x7a3a2a); a.box(0, 4.15, 0, 0.3, 0.3, 0.3, TX.bone, BONE); }); }
        /* ── THE HIDE CAMP: the camp's work (racks, the butcher's stump, the bone-smith, the war drums, the stores), round the fire's edge ── */
        rack(3, 14, 90); rack(10, 14, 0); rack(1, 22, 90);
        { const q = near(7, 16); if (q) { ctx.P('stump', q[0], q[1], { face: 30 }); ctx.at('mel_meat_cleaver', q[0] + 0.5, q[1] + 0.5, { y: r2(g(q[0], q[1]) + 1.0), face: 70, noBlock: true }); } }
        { const q = near(6, 21); if (q) { ctx.P('anvil', q[0], q[1], { face: 90 }); ctx.at('mel_hammer', q[0] + 0.62, q[1] + 0.45, { y: r2(g(q[0], q[1]) + 1.0), face: 200, noBlock: true }); } }
        { const q = near(7, 22); if (q) ctx.P('grindstone', q[0], q[1], { face: 0 }); }
        { const q = near(10, 17); if (q) ctx.P('firewood_stack', q[0], q[1], { face: 0 }); }
        { const q = near(1, 15); if (q) ctx.P('meat_hook', q[0], q[1], { face: 90 }); }
        [[9, 21.1], [8.2, 21.15]].forEach(([fx, fy]) => { const x = Math.floor(fx), y = Math.floor(fy); if (ctx.free(x, y - 1)) { ctx.take(x, y - 1); ctx.at('instrument_drum', fx, fy - 1, { face: 270 }); } });
        D('cauldron', 6, 18); D('woven_baskets', 3, 19); D('mh_pottery', 4, 19); D('mh_tub_water', 7, 19); D('mh_sack', 3, 17); D('mh_sack_laying', 8, 17);
        [[3, 16], [3, 20], [8, 15], [7, 18]].forEach(([x, y]) => D('mh_carpet_2_fur', x, y, { face: 0 }));
        D('mel_axe', 6, 17); D('spear', 4, 21); D('cattle_skull', 2, 13);
        /* the Chief's Hall inside: his bed of furs, the long table with its bowls and a candle, an axe laid by */
        ctx.put(hall, 'mh_bed', -4.2, -0.6, { face: 90 }); ctx.put(hall, 'mh_carpet_2_fur', -4.1, -0.6, { face: 90, noBlock: true });
        ctx.put(hall, 'mh_table', 3.7, -0.4, { face: 90 }); ctx.put(hall, 'mh_stool', 2.85, -0.9); ctx.put(hall, 'mh_stool', 2.85, 0.2);
        ctx.put(hall, 'mh_pottery', 3.6, -0.8, { y: 0.84, noBlock: true }); ctx.put(hall, 'mel_axe', 3.8, 0.1, { y: 0.84, face: 30, noBlock: true }); ctx.put(hall, 'woven_baskets', -4.4, 2.6);
        /* ── THE PROVING RING: the war drums at its head, the last bout's weapons in the sand ── */
        { const q = near(18, 12, 1); if (q) ctx.P('instrument_drum', q[0], q[1], { face: 180 }); }
        D('mel_axe_bloody', 16, 16); D('mel_sledgehammer', 19, 19); D('fallen_log', 12, 17, { face: 90 }); D('fallen_log', 23, 17, { face: 90 });
        /* ── THE PLAIN: rocks, bones and dead trees, thin ── */
        for (let y = 1; y < 23; y++) for (let x = 1; x < 36; x++) { if (ctx.district(x, y) !== 'S' || ctx.tile(x, y) !== 't' || !ctx.free(x, y)) continue; const v = ctx.hash(x * 7 + 3, y * 11 + 5);
            if (x >= 13 && x <= 22 && y >= 13 && y <= 22) continue;                                         // the Proving Ring stays bare
            if (v < 0.012) ctx.tree(v < 0.006 ? 'tree_5' : 'tree_6', x, y, 4.5 + v * 200); else if (v < 0.03) P(v < 0.02 ? 'wdes_rock_1_red' : 'wdes_rock_2_red', x, y, { face: Math.round(v * 9000) % 360, h: v < 0.02 ? 1.3 : 2.4 }); else if (v < 0.045) D(v < 0.037 ? 'cattle_skull' : 'wdes_bison_skull', x, y);
            else if (v < 0.11 && !(x >= 11 && x <= 20 && y <= 9) && !(x >= 27 && y >= 8)) D('wdes_bush_' + (1 + Math.floor(v * 1000) % 4), x, y, { h: r2(0.6 + v * 4) }); }   // the steppe's brush (the dressing pass; not on the fight grounds)
        void mx;
    }
};
