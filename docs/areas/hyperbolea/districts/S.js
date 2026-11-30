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
        /* ── THE PLAIN: rocks, bones and dead trees, thin ── */
        for (let y = 1; y < 23; y++) for (let x = 1; x < 36; x++) { if (ctx.district(x, y) !== 'S' || ctx.tile(x, y) !== 't' || !ctx.free(x, y)) continue; const v = ctx.hash(x * 7 + 3, y * 11 + 5);
            if (x >= 13 && x <= 22 && y >= 13 && y <= 22) continue;                                         // the Proving Ring stays bare
            if (v < 0.012) ctx.tree(v < 0.006 ? 'tree_5' : 'tree_6', x, y, 4.5 + v * 200); else if (v < 0.03) P(v < 0.02 ? 'wdes_rock_1_red' : 'wdes_rock_2_red', x, y, { face: Math.round(v * 9000) % 360, h: v < 0.02 ? 1.3 : 2.4 }); else if (v < 0.045) D(v < 0.037 ? 'cattle_skull' : 'wdes_bison_skull', x, y); }
        void mx;
    }
};
