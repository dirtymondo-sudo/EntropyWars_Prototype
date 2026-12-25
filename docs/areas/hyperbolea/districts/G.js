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
        const { C, TX, BONE, BRONZE, r2 } = ctx;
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
        /* ══ THE DRESSING PASS (the thread "Dress the steppe, the giant and the jungle", 2026-11-30) ══ */
        const g = (x, y) => ctx.h(x, y);
        const near = (x, y, r) => { for (let d = 0; d <= (r || 2); d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; const X = x + i, Y = y + j; if (ctx.free(X, Y) && ctx.district(X, Y) === 'G') return [X, Y]; } return null; };
        const pole = (fx, fy, tall) => { const x = Math.floor(fx), y = Math.floor(fy); if (!ctx.open(x, y)) return; const T = tall || 2.6;
            ctx.look('gpole' + fx + '_' + fy, fx, fy, Math.round(fx * 97 + fy * 31) % 360, a => { a.cyl(0, 0, 0, 0.07, T, TX.wood, 0x4a3424, { seg: 6 }); a.box(0.12, T - 1.45, 0, 0.04, 1.1, 0.34, TX.thatch, 0x7a4e30); });
            ctx.at('skull', fx, fy, { y: r2(g(x, y) + T - 0.02), face: Math.round(fx * 53) % 360, noBlock: true }); };
        /* ── THE SEALED DOOR of the Skull Temple, cut into the cavern's rock beside the skull, at the back of its yard (inside the skull the palate
           comes down to two metres past the altar: a door there is never seen). Nobody says what it is or what is behind it (the plan: never
           explained). A slab of dark stone in a frame of bone-white stone, three bronze bands across it, no ring, no handle, no keyhole: it does
           not open and is not drawn as a door that could (no leaf, no frame a walker reads). The tribe's offerings at its foot, as if to keep it shut. ── */
        const SX = 49, SY = 2, G2 = g(SX, SY);
        ctx.solid(SX, SY, SX, SY, 2.2);                                                                                       // its square: the offerings, two braziers
        ctx.look('sealed', SX + 0.5, SY, 0, a => {
            a.box(0, 0, -0.5, 5.2, 6.1, 1.0, TX.dark, 0x4c443e, { uv: [1.75, 1.75] });                                      // the dressed face of the rock (no higher than the rock)
            for (const s of [-1, 1]) a.box(s * 1.62, 0, 0.12, 0.5, 4.9, 0.5, TX.bone, BONE, { uv: [1.2, 1.2] });             // the jambs
            a.box(0, 4.9, 0.12, 4.0, 0.7, 0.62, TX.bone, BONE, { uv: [1.2, 1.2] }); a.box(0, 5.6, 0.05, 3.2, 0.35, 0.45, TX.bone, 0xd0c8b0);   // the lintel
            a.box(0, 0, 0.06, 2.74, 4.9, 0.3, TX.crag, 0x5e564c, { uv: [1.4, 1.4] });                                         // the slab
            a.box(0, 0.05, 0.22, 0.05, 4.8, 0.03, null, 0x141010);                                                             // its seam down the middle
            for (const yy of [0.9, 2.3, 3.7]) a.box(0, yy, 0.23, 2.76, 0.2, 0.06, TX.bronze, BRONZE);                           // three bronze bands across, riveted
            for (const yy of [0.9, 2.3, 3.7]) for (const xx of [-1.1, -0.4, 0.4, 1.1]) a.box(xx, yy + 0.06, 0.27, 0.08, 0.08, 0.04, TX.bronze, 0xe0a858);
            for (let i = 0; i < 7; i++) a.box(-1.5 + i * 0.5, 5.25, 0.44, 0.16, 0.34, 0.08, TX.bone, 0xf0e8d0);                  // a row of carved teeth under the lintel
            for (const [xx, yy, hh] of [[-0.9, 0.3, 1.2], [-0.75, 0.45, 0.9], [0.95, 0.2, 1.4], [0.8, 0.5, 0.7]]) a.box(xx, yy, 0.22, 0.04, hh, 0.02, null, 0x221c18);   // scratches low on the slab
        }, G2);   // (its foot named: on the square's edge the ground under it would be read off the rock behind)
        for (const fx of [SX + 0.05, SX + 0.5, SX + 0.95]) ctx.at('skull', fx, SY + 0.1, { y: r2(G2 + 5.42), face: 180, noBlock: true });
        ctx.at('brazier', SX + 0.17, SY + 0.6, { noBlock: true, floor: true }); ctx.at('brazier', SX + 0.83, SY + 0.6, { noBlock: true, floor: true });   // (`floor`: on the ground, not on the unseen wall's top)
        ctx.at('cnd_clump_4', SX + 0.33, SY + 0.35, { noLight: true, noBlock: true, floor: true }); ctx.at('cnd_clump_5', SX + 0.69, SY + 0.33, { noLight: true, noBlock: true, floor: true });
        ctx.at('mh_pottery', SX + 0.5, SY + 0.4, { noBlock: true, face: 0, floor: true }); ctx.at('skull_pile', SX + 0.5, SY + 0.75, { noBlock: true, face: 200, floor: true }); ctx.at('cattle_skull', SX + 0.25, SY + 0.8, { noBlock: true, face: 160, floor: true });
        /* ── the Skull Temple's yard: skulls on poles either side of the maw, dead trees in its corners ── */
        [[52.6, 6.3], [52.6, 7.6], [56.4, 6.3], [56.4, 7.6], [48.1, 3.1], [50.9, 3.1], [58.8, 4.2]].forEach(([fx, fy]) => pole(fx, fy, 3.0));
        { let q = near(48, 9, 1); if (q) ctx.P('burnt_tree', q[0], q[1], { h: 6.5, face: 30 }); q = near(58, 9, 1); if (q) ctx.P('burnt_tree', q[0], q[1], { h: 5.5, face: 200 }); }
        /* ── THE GIANT, ONE BODY (12-24): the hip bone, the spine along the foot of the battlefield's cliff and up over the rock toward the skull, a hand dug into the ground
           by the bronze one. Every bone fills whole squares: the hip 3 x 3, a spine bone 1 x 2, the hand 2 x 3 ── */
        ctx.solid(38, 13, 40, 15, 6); ctx.at('hb_giant_pelvis', 39.5, 14.5, { face: 90, y: r2(g(39, 14) - 0.5), sunk: true, noSeat: true, noBlock: true });
        [[42, 0], [44, 8], [46, -6]].forEach(([x, tw]) => { ctx.solid(x, 12, x, 13, 5); ctx.at('hb_giant_vertebra', x + 0.5, 13, { face: (90 + tw + 360) % 360, y: r2(g(x, 13) - 0.45), sunk: true, noSeat: true, noBlock: true }); });
        [[48.5, 13.5, 100], [50, 11.5, 60]].forEach(([fx, fy, f]) => ctx.at('hb_giant_vertebra', fx, fy, { face: f, y: r2(ctx.top(Math.floor(fx), Math.floor(fy)) - 0.4), sunk: true, noSeat: true, noBlock: true }));
        ctx.solid(55, 20, 56, 22, 2.6); ctx.at('hb_giant_hand', 56, 21.5, { face: 0, y: r2(g(55, 21) - 0.25), sunk: true, noSeat: true, noBlock: true });
        /* ── THE RIB CAGE: the necromancers' second sigil under the ribs, the dead's weapons ── */
        ctx.at('ritual_circle', 45.5, 14.5, { noBlock: true, face: 40 }); D('skull', 45, 15); D('mel_bonesaw', 39, 15); D('sword', 40, 19); D('arrow', 43, 19); D('mel_axe', 46, 20);
        /* ── THE BRONZE HAND: what pilgrims leave at its wrist ── */
        D('cnd_clump_5', 56, 16, { noLight: true }); D('cnd_clump_4', 56, 18, { noLight: true }); D('mh_pottery', 58, 17); D('woven_baskets', 56, 19); D('skull', 58, 19); D('golden_idol', 57, 19);
        /* ── bones in the ash, thin ── */
        for (let y = 1; y < 23; y++) for (let x = 36; x < 59; x++) { if (ctx.district(x, y) !== 'G' || !ctx.free(x, y) || ctx.tile(x, y) !== 'b') continue; const v = ctx.hash(x * 5 + 1, y * 13 + 7);
            if (v < 0.06) D(v < 0.03 ? 'skull' : v < 0.045 ? 'cattle_skull' : 'sword', x, y); }                 // (nothing that blocks: the ash flats are a fight's ground)
    }
};
