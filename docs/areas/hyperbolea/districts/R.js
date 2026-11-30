/* HYPERBOLEA, district R: THE SKULL CRAG (was K until 11-30: K is The Cavern's letter in the zone's map, and the map named the Crag "The Cavern") (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the dressing
   thread adds to this file. The Crag's Foot (x 43..46, y 26..31): the gibbet and its cage · the Crag Stair up the ledges (x 37..47,
   y 36..45), THE SKULL (hb_skull_cliff, 15 m): the crag's face over the stair's first landing (x 43..47, y 36..38); it
   stands in the rock south of the landing (x 43..47, y 39..41) by its own height (`y`), its crown through the top terrace · the Sorcerer's Shelf (x 48..58, y 36..46) and THE BLACK TOWER (x 56..58, y 37..39, door south): a
   walk-in hall of black stone, drawn 24.5 m tall (the plan's 14 levels) with a crown of spikes and a violet light in its slits. */
'use strict';
const VIOLET = 0xb070ff, NIGHT = 0x2a2630, NIGHT2 = 0x1c1a22;
module.exports = {
    reach: [[44, 29, 'the Crag’s Foot'], [45, 33, 'the foot of the Crag Stair'], [40, 40, 'the Crag Stair'], [50, 42, 'the Sorcerer’s Shelf'], [57, 40, 'the Black Tower’s door'], [57, 38, 'inside the Black Tower']],
    build(ctx) {
        const { C, LV, r2, TX, BONE, TIMBER } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* ── THE SKULL in the cliff ── */
        { const SH = 15, SD = 35.3 * SH / 30; ctx.piece('skull_cliff', 45.5, 39 + SD / 2 / C, { h: SH, face: 0, y: r2(8 * LV), noBlock: true }); ctx.solid(44, 42, 47, 43, 5); }   // its crown comes up through the top terrace's north half: rock there
        /* ── THE CRAG'S FOOT: a gibbet, a cage hung from its arm, bones under it ── */
        if (ctx.free(46, 30)) { const g = ctx.h(46, 30); ctx.solid(46, 30, 46, 30, 5.5);
            ctx.look('gibbet', 46.5, 30.5, 0, a => { a.box(0, 0, 0, 0.35, 5.6, 0.35, TX.wood, TIMBER); a.box(0, 5.25, -1.75, 0.3, 0.3, 4.2, TX.wood, TIMBER); a.box(0, 3.9, -0.9, 0.2, 0.2, 2.1, TX.wood, TIMBER, { rx: 45 }); a.box(0, 4.6, -3.5, 0.06, 0.7, 0.06, TX.dark, 0x2a2420); });
            ctx.at('hb_hanging_cage', 46.5, 29.5, { y: r2(g + 2.3), noBlock: true }); D('skull_pile', 46, 29); D('skull', 45, 30); }
        P('gallows', 43, 27, { face: 90 }); P('cave_torch', 43, 31); P('cave_torch', 46, 26);
        /* ── up the stair: torches and warnings ── */
        [[42, 32], [47, 34], [39, 35], [43, 38], [37, 41], [43, 43], [47, 44], [48, 41]].forEach(([x, y]) => P('cave_torch', x, y));
        [[42, 34], [40, 38], [38, 43], [45, 42], [49, 44]].forEach(([x, y], i) => { D(i % 2 ? 'skull_pile' : 'spear', x, y); D('skull', x, y); });
        P('demon_statue', 50, 39, { face: 270 }); P('demon_statue', 50, 43, { face: 270 }); P('hooded_statue', 56, 40, { face: 180 }); P('hooded_statue', 58, 40, { face: 180 });
        D('meshy_crystal_shards', 52, 37); D('meshy_crystal_shards', 54, 45); D('crystal_cluster', 49, 46);
        /* ── THE BLACK TOWER ── */
        const TH = 24.5, T = ctx.building('tower', [56, 37, 59, 40, 'S'], 7, { keyIn: TX.dark, floorIn: TX.dark, leaf: 'leaf_shabby_wood' }, (a, w, d, door) => {
            a.shell(w, TH, d, TX.dark, NIGHT, door, [1.75, 1.75], 1.2); a.frame(door, d, TX.bone, BONE);
            a.box(0, 0, 0, w + 1.0, 1.2, d + 1.0, TX.dark, NIGHT2, { top: false, faces: 'blr', uv: [1.75, 1.75] });                                  // the foot (open at the door's side)
            for (const k of [7, 14, 21]) a.box(0, k, 0, w + 0.5, 0.5, d + 0.5, TX.dark, NIGHT2, { roof: true, top: false });                         // three bands
            a.box(0, TH, 0, w + 1.6, 1.2, d + 1.6, TX.dark, NIGHT2, { roof: true, uv: [1.75, 1.75] });                                                // the crown
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.roof('pyramid', sx * (w / 2 + 0.3), TH + 1.2, sz * (d / 2 + 0.3), 1.6, 4.5, 1.6, TX.dark, NIGHT, { roof: true });
            a.roof('pyramid', 0, TH + 1.2, 0, w * 0.7, 9, d * 0.7, TX.dark, NIGHT, { roof: true }); a.box(0, TH + 1.2, 0, w * 0.5, 1.4, d * 0.5, TX.dark, VIOLET, { glow: 1.6, roof: true });
            /* the violet slits, every side, every storey */
            for (const k of [9, 16, 22]) { for (const s of [-1, 1]) { a.box(s * (w / 2 + 0.03), k, 0, 0.06, 2.6, 0.5, TX.dark, VIOLET, { glow: 1.5 }); a.box(0, k, s * (d / 2 + 0.03), 0.5, 2.6, 0.06, TX.dark, VIOLET, { glow: 1.5 }); } }
            /* a skull over the door, horns of bone */
            a.box(door.lx, 2.6, d / 2 + 0.3, 0.9, 0.8, 0.5, TX.bone, BONE); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a.box(door.lx + s * (0.6 + i * 0.3), 3.0 + i * 0.35, d / 2 + 0.3, 0.2, 0.45, 0.2, TX.bone, BONE); });
        ctx.put(T, 'rug_round', 0, 0, { noBlock: true }); ctx.put(T, 'lectern', 0, -3.0, { face: 0 }); ctx.put(T, 'cauldron', -3.2, -3.0); ctx.put(T, 'crystalBall', 3.2, -3.2); ctx.put(T, 'candelabra', -3.8, 2.6); ctx.put(T, 'candelabra', 3.8, 2.6);
        ctx.put(T, 'floating_orb', 0, 0, { y: r2(T.g + 3.6), noBlock: true }); ctx.put(T, 'meshy_crystal_shards', 3.8, -0.4, { noBlock: true }); ctx.put(T, 'royal_throne', 0, -4.2, { face: 0 });
        void C;
    }
};
