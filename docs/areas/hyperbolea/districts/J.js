/* HYPERBOLEA, district J: THE MUSHROOM JUNGLE (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the
   dressing thread adds to this file. The jungle itself (trees, palms, giant caps on every bank) is the bake's, not this file's.
   The Hunters' Glade (x 4..9, y 27..31) · the River with the Falls at its head (x 17..19, y 24) and the rope bridge · the Ruin (x 21..22,
   y 25..26, door south) · the idol shelf (x 10, y 37..38) · THE SERPENT TEMPLE's court (x 1..10, y 39..46): the Serpent Arch (hb_serpent_arch)
   on row 40, the temple (x 4..8, y 42..45, door north). */
'use strict';
const MOSS = 0x7c8a6a, MOSS2 = 0x5c6a50, GOLD = 0xd8a840;
module.exports = {
    reach: [[6, 29, 'the Hunters’ Glade'], [21, 27, 'the Ruin’s door'], [6, 41, 'the Serpent Temple’s door'], [6, 39, 'through the Serpent Arch'], [10, 37, 'the idol shelf'], [15, 30, 'the river’s west bank']],
    build(ctx) {
        const { gx, gz, r2, TX, BRONZE } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* ── THE FALLS: the river comes out of the rock at its head ── */
        ctx.feat({ k: 'fall', key: 'water', x: gx(18.5), z: r2(gz(24) + 0.05), face: 180, w: 10.5, y0: r2(ctx.h(18, 23) - 0.3), y1: r2(ctx.lv(18, 24) * ctx.LV - 0.35) });
        /* ── THE HUNTERS' GLADE ── */
        P('canvas_tent', 3, 28, { face: 120 }); P('campfire', 7, 28); D('fallen_log', 7, 29, { face: 40 }); D('fur_rug', 4, 30); P('hb_trophy_rack', 8, 27, { face: 0 }); D('mh_sack', 4, 30); D('spear', 7, 30);
        /* ── THE RUIN: one room of an older people's stone, the jungle on its roof ── */
        const ruin = ctx.building('ruin', [21, 25, 23, 27, 'S'], 3.4, { keyIn: TX.dark, floorIn: TX.crag, leaf: 'leaf_frame_only' }, (a, w, d, door) => {
            a.shell(w, 3.4, d, TX.crag, MOSS, door, [1.75, 1.75], 1.3); a.frame(door, d, TX.dark, MOSS2);
            a.box(0, 3.4, 0, w + 0.5, 0.5, d + 0.5, TX.crag, MOSS2, { roof: true, uv: [1.75, 1.75] }); a.box(0, 3.9, -0.6, w * 0.6, 0.35, d * 0.5, TX.jungle, 0x6a9a50, { roof: true });
            for (const s of [-1, 1]) a.box(s * (w / 2 + 0.1), 0, d / 2 + 0.1, 0.7, 4.3 + s * 0.5, 0.7, TX.crag, MOSS); });
        ctx.put(ruin, 'stone_urn', -2.2, -2.2); ctx.put(ruin, 'mh_chest', 2.0, -2.4, { face: 0 }); ctx.put(ruin, 'skull', 0.6, -2.0, { noBlock: true });
        D('fallen_column', 20, 27, { face: 70 }); D('woods_glowcap', 23, 27);
        /* ── the idol shelf ── */
        if (ctx.open(10, 37)) { ctx.at('stone_altar', 10.5, 37.4, { face: 90 }); ctx.at('golden_idol', 10.5, 37.4, { y: r2(ctx.h(10, 37) + 0.95), face: 90, noBlock: true }); ctx.take(10, 37); }
        /* ── THE SERPENT TEMPLE: the arch on row 40 (its pillars stand on squares 4..5 and 7..8; you walk under it on 6), the temple behind ── */
        ctx.piece('serpent_arch', 6.5, 40.5, { face: 0, noBlock: true }); ctx.solid(4, 40, 5, 40, 8); ctx.solid(7, 40, 8, 40, 8); ctx.take(6, 40); ctx.take(6, 41); ctx.take(6, 39);
        const T = ctx.building('serpent', [4, 42, 9, 46, 'N'], 6, { keyIn: TX.dark, floorIn: TX.crag, leaf: 'leaf_frame_only' }, (a, w, d, door) => {
            a.shell(w, 6, d, TX.crag, MOSS, door, [1.75, 1.75], 1.3); a.frame(door, d, TX.bronze, BRONZE);
            /* three steps of roof, a bronze serpent's coil on top */
            a.box(0, 6, 0, w + 0.8, 0.6, d + 0.8, TX.crag, MOSS2, { roof: true, uv: [1.75, 1.75] }); a.box(0, 6.6, 0, w * 0.74, 1.6, d * 0.74, TX.crag, MOSS, { roof: true, uv: [1.75, 1.75] }); a.box(0, 8.2, 0, w * 0.46, 1.4, d * 0.46, TX.crag, MOSS2, { roof: true, uv: [1.75, 1.75] });
            a.cyl(0, 9.6, 0, 1.5, 0.5, TX.bronze, BRONZE, { seg: 12 }); a.cyl(0, 10.1, 0, 1.0, 0.5, TX.bronze, BRONZE, { seg: 12 }); a.cyl(0, 10.6, 0, 0.5, 0.9, TX.bronze, GOLD, { seg: 8 });
            /* two pilasters a side of the door, a bronze band over it */
            for (const s of [-1, 1]) for (const k of [1.6, 5.2]) a.box(door.lx + s * k, 0, d / 2 + 0.2, 0.8, 6, 0.4, TX.crag, MOSS2, { uv: [1.75, 1.75] });
            a.box(0, 4.6, d / 2 + 0.12, w + 0.2, 0.5, 0.2, TX.bronze, BRONZE); });
        ctx.put(T, 'stone_altar', 0, -T.fd / 2 + 1.6, { face: 0 }); ctx.put(T, 'golden_idol', 0, -T.fd / 2 + 1.6, { y: r2(T.g + 0.95), face: 0, noBlock: true });
        for (const s of [-1, 1]) { ctx.put(T, 'brazier', s * 3.2, -T.fd / 2 + 1.8); ctx.put(T, 'jackal_statue', s * 6.6, -1.5, { face: s > 0 ? 270 : 90 }); ctx.put(T, 'brazier', s * 6.4, 4.4); }
        ctx.put(T, 'holy_carpet', 0, 1.2, { face: 0, noBlock: true });
        P('brazier', 3, 41); P('brazier', 9, 41); P('jackal_statue', 2, 43, { face: 90 }); D('woods_glowcap', 1, 40); D('woods_glowcap', 10, 45);
        /* ── glow caps and ferns in the glades, thin ── */
        for (let y = 24; y < 47; y++) for (let x = 1; x < 24; x++) { if (ctx.district(x, y) !== 'J' || ctx.tile(x, y) !== 'j' || !ctx.free(x, y)) continue; const v = ctx.hash(x * 9 + 2, y * 7 + 9);
            if (v < 0.03) P(v < 0.015 ? 'fae_mushroom' : 'mushroom', x, y, { h: 2.2 + v * 60 }); else if (v < 0.1) D(v < 0.06 ? 'woods_glowcap' : 'fern', x, y); }
    }
};
