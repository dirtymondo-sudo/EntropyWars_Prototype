/* HYPERBOLEA, district G: THE FALLEN GIANT (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the dressing
   thread adds to this file. A giant fell here before the Flood and the land grew over it:
   THE SKULL TEMPLE (x 52..56, y 2..5): the giant's skull (hb_giant_skull), its maw the doorway on the south line; you walk in through the
   teeth to the altar under the brow (squares 54, 3..5; the rest of its squares are bone, an unseen wall) · THE RIB CAGE: two arches of ribs and two lone ones
   over the Giant's Road (x 38..47, y 16..18) · THE BRONZE HAND (57, 17): a fallen colossus' hand, palm to the road · the bone pit by
   the thin trail (x 42, y 19..22). */
'use strict';
module.exports = {
    reach: [[54, 4, 'inside the Skull Temple'], [54, 6, 'the Skull Temple’s maw'], [42, 17, 'the Rib Cage'], [56, 17, 'the Bronze Hand'], [42, 21, 'the bone pit'], [54, 13, 'the Giant’s shoulder']],
    build(ctx) {
        const { C } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* ── THE SKULL TEMPLE: the skull is 17.2 m long; its teeth stand on the line between rows 5 and 6 ── */
        ctx.piece('giant_skull', 54.5, 6 - 8.6 / C, { face: 180, noBlock: true });
        ctx.solid(52, 2, 53, 5, 12); ctx.solid(55, 2, 56, 5, 12); ctx.solid(54, 2, 54, 2, 12);
        ctx.take(54, 3); ctx.take(54, 4); ctx.take(54, 5); ctx.take(54, 6);
        ctx.at('stone_altar', 54.5, 3.35, { face: 0 }); ctx.at('golden_idol', 54.5, 3.35, { y: 0.95, face: 0, noBlock: true }); ctx.at('skull', 54.15, 3.4, { y: 0.95, noBlock: true }); ctx.at('skull', 54.85, 3.4, { y: 0.95, noBlock: true });
        P('brazier', 51, 4); P('brazier', 57, 4); P('brazier', 53, 7); P('brazier', 56, 7); D('skull_pile', 51, 3); D('skull_pile', 58, 5);
        /* ── THE RIB CAGE over the Giant's Road: a rib stands on its foot and leans 10 m to its head (face 90 leans it south, 270 north) ── */
        { const RH = 12, RW = 10.05; for (const fx of [41.5, 44.3]) { ctx.piece('giant_rib', fx, 17.5 - RW / C, { h: RH, face: 90, noBlock: true }); ctx.piece('giant_rib', fx, 17.5 + RW / C, { h: RH, face: 270, noBlock: true }); }
          for (const fx of [38.6, 47.2]) ctx.piece('giant_rib', fx, 17.5 - RW / C, { h: RH, face: 90, noBlock: true }); }   // the cage's two ends: one rib each, its mate fallen (the roads south of the Giant's Road stay clear of a foot)
        /* ── THE BRONZE HAND at the road's east end, braziers at its wrist ── */
        if (ctx.free(57, 17)) { ctx.take(57, 17); ctx.piece('bronze_hand', 57.5, 17.5, { h: 10, face: 270 }); }
        P('brazier', 58, 16); P('brazier', 58, 18);
        /* ── the bone pit by the thin trail, the giant's shoulder (x 51..56, y 12..14) ── */
        D('skull_pile', 41, 20); D('skull_pile', 43, 21); D('skull', 43, 20); D('cattle_skull', 41, 22); P('mh_chest', 44, 22, { face: 180 }); D('skull_pile', 55, 20); D('fallen_column', 57, 21, { face: 20 });
        /* ── bones in the ash, thin ── */
        for (let y = 1; y < 23; y++) for (let x = 36; x < 59; x++) { if (ctx.district(x, y) !== 'G' || !ctx.free(x, y) || ctx.tile(x, y) !== 'b') continue; const v = ctx.hash(x * 5 + 1, y * 13 + 7);
            if (v < 0.06) D(v < 0.03 ? 'skull' : v < 0.045 ? 'cattle_skull' : 'sword', x, y); }                 // (nothing that blocks: the ash flats are a fight's ground)
    }
};
