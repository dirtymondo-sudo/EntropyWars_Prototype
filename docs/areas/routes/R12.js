/* R12 THE STONE PATH: THE RUIN ON THE LAKE (2026-11-29, mondo: three screenshots, "the third one would be somewhere in camelot or maybe some ruins ...
   bring these images to life inside the game ... so that when it comes time to make cutscenes, these locations are already in the game and ready").
   His picture: an ivy-grown ruin of blue-grey stone (a square tower, a wall with a dark round-headed doorway, open arches over it), big skulls lying on
   its ledges, a wood in red, orange and gold falling to a blue lake, and A BLACK CUBE hanging over the water with its shadow under it.
   Where: the meadow west of the path, in the room's two south-west plots (the path itself is not touched). Everything is made of the game's own pieces:
     THE LAKE     a `pool` row, waded, in the south-west plot's meadow (the lone scarecrow and its pumpkins moved four squares south, to its shore)
     THE RUIN     `arch` rows in Came A Lot's own stone sheet (`castle_wall`) tinted blue-grey, ivy = the hedge sheet in patches (the city's ivy); it stands
                  on whole squares on the lake's east shore, facing east: a 2 x 2 tower, a five-square wall with the doorway in its middle square (you
                  walk through it into the roofless court and out onto the shore), a pier with a skull on it. Ghost walls give the walker its stone
     THE SKULLS   the game's `skull` at four times its size, on the gallery, the pier and the ground
     THE WOOD     the painted trees in autumn colours (`maple`, `autumn_amber`, `autumn_gold`, `autumn_gold_tall`) with spruce among them, round the
                  lake and on the land past the west line
     THE CUBE     `black_cube` flat over the lake's middle, its shadow on the water
   THE CUTSCENE'S VIEW: stand at squares (19.5, 23.5) and look west-south-west: the ruin on the left, the wood on the right, the lake and the cube between.
   Squares: the room is 36 x 36; x east, y south. */
'use strict';
const K = require('./south-kit.js');
module.exports = {
    dress(ctx) {
        const { mx, mz } = K, r2 = ctx.r2, X = s => mx(ctx, s), Z = s => mz(ctx, s), rnd = ctx.rnd;
        /* the lone scarecrow and its pumpkins move to the south shore (nothing of the kit's place is lost) */
        ctx.props.forEach(p => { if (/^hw_(scarecrow|pumpkin)/.test(p.key) && p.x < X(8) && p.z > Z(28) && p.z < Z(31.5)) p.z = r2(p.z + 14); });
        ctx.clear(1, 17, 10, 31); ctx.clear(11, 22, 17, 31);
        /* THE LAKE */
        const LX = X(5.5), LZ = Z(24.5), g0 = ctx.hAt(5.5, 24.5);
        ctx.feat({ k: 'pool', x: LX, z: LZ, r: 15.5, rz: 21, y: -0.3, depth: 1.0, key: 'water', bank: 2.0 });
        for (let y = 18; y <= 31; y++) for (let x = 1; x <= 10; x++) ctx.taken.add(x + ':' + y);
        [[2, 17], [9, 17.6], [10.6, 21], [10.7, 29], [8.5, 31.6], [2.2, 31.5], [5, 17.3], [10.9, 25]].forEach(([x, y], i) => ctx.props.push({ key: i % 3 === 2 ? 'lake_rock' : 'reeds', x: r2(X(x)), z: r2(Z(y)), face: (i * 71) % 360 }));
        /* THE CUBE over the water */
        ctx.props.push({ key: 'black_cube', x: LX, z: LZ, y: r2(Math.max(1, g0) + 13), size: 8, halo: 0.5, shade: 13.1, spin: 1.2, bob: 0.4, floor: false });
        /* THE RUIN (rebuilt 11-29 on mondo's word: "surely we have some greek columns for the ruins, and ... some modular castle wall pieces"): every piece is a
           model the game had. The Castle and Fort pack's tower, gate and RUINED walls (a piece is `k` times its file's size, long along z), the Greek column
           standing in a broken colonnade with one fallen, a stone arch, moss on the tops. Its front faces east; its own x runs north: a point (lx, lz) of its
           frame stands at room (CX + lz, CZ - lx). */
        const CX = X(14.5), CZ = Z(27), gy = ctx.hAt(14.5, 27), k = 3.5;
        const R = (lx, lz) => [r2(CX + lz), r2(CZ - lx)];
        const put = (key, lx, lz, o) => { const q = R(lx, lz); o = o || {}; const up = o.up || 0; delete o.up; ctx.props.push(Object.assign({ key, x: q[0], z: q[1] }, up > 0.5 ? { y: r2(Math.max(1, gy + up)), floor: false, noBlock: true } : {}, /gate|moss|arch/.test(key) ? { noBlock: true } : {}, o)); };   // a ground piece blocks by its own footprint (its catalogue row); no unseen wall under a piece, or the piece stands on top of it
        put('castle_tower_door', -10.5, -1.75, { h: 2 * k, face: 90 }); put('castle_tower', -10.5, -1.75, { h: 2 * k, up: 7 }); put('castle_tower_ruined', -10.5, -1.75, { h: 2 * k, up: 14, face: 90 });   // the tower: 7 x 7 m, three storeys, its top broken
        put('castle_gate_open', 0, 0.7, { h: 2.05 * k });                                                                              // the wall with its arched way through, 14 m
        put('castle_wall_2_ruined', 10.5, 0.7, { h: 2 * k });                                                                          // the broken wall north of it
        put('castle_wall_ruined', 14, -6.3, { h: 2 * k, face: 90 });                                                                   // and its return, toward the lake
        [17.5, 21, 28].forEach((lx, i) => put('greek_column', lx, 0.7, { h: 6.5, face: i * 40 }));                                    // the colonnade going on north: three stand,
        put('fallen_column', 24.5, 3.2, { span: 6.5, face: 20 });                                                                      // one lies where it fell
        put('greek_column', -5.25, 7, { h: 3.2 }); put('decor_stone_arch', 7, 9.5, { h: 4.6, face: 90 });                             // a stump before the wall, a free arch on the court
        [[-10.5, -1.75, 21, 2.6], [-3, 0.7, 7.1, 2.2], [3.5, 0.7, 7.1, 1.8], [10.5, 0.7, 5, 1.6], [14, -6.3, 5, 1.8]].forEach(([lx, lz, up, span]) => put('moss_clump', lx, lz, { span, up }));   // moss on the tops
        [[-6.5, 2.2], [6.2, 2.0], [-13.5, 2.4], [12, 2.6], [19, 2], [-2.6, -1.6]].forEach(([lx, lz], i) => put('moss_clump', lx, lz, { span: 1.8 + (i % 3) * 0.5, face: i * 70 }));   // moss at its foot
        const wall = (a, b, t, h) => ctx.feat({ k: 'wall', x0: a[0], z0: a[1], x1: b[0], z1: b[1], t, h, ghost: true, rail: false });
        wall(R(-7, 0.7), R(-2.6, 0.7), 1.9, 7); wall(R(2.6, 0.7), R(7, 0.7), 1.9, 7);                                                // the gate's two sides (its own middle is the way through)
        for (let y = 19; y <= 30; y++) for (let x = 11; x <= 17; x++) ctx.taken.add(x + ':' + y);
        /* THE SKULLS (the game's skull, four times its size): on the gate's top, on the stump, two on the ground by the way through */
        const skull = (lx, lz, up, face, h) => { const q = R(lx, lz); ctx.props.push(Object.assign({ key: 'skull', x: q[0], z: q[1], h: h || 0.95, face }, up > 0.9 ? { y: r2(gy + up), floor: false } : { y: r2(up) })); };
        skull(-4.4, 1.0, 7.2, 100, 1.0); skull(-5.25, 7, 3.2, 70, 1.05); skull(2.6, 3.6, 0.02, 60, 0.9); skull(-2.9, 4.4, 0.02, 120, 0.85);
        /* THE WOOD: autumn round the water. [square x, square y] rows; a tall one now and then, a spruce among them */
        const AUT = ['autumn_red', 'autumn_amber', 'autumn_gold', 'autumn_amber', 'maple', 'autumn_gold_tall', 'autumn_red', 'autumn_gold', 'autumn_amber', 'rf_fir_2'];
        let n = 0;
        const plant = (x, y, i, h) => { const kind = AUT[i % AUT.length]; const hh = r2(h || (kind === 'autumn_gold_tall' ? 11 : 6.5 + rnd() * 3.5)); ctx.feat({ k: 'tree', x: r2(X(x)), z: r2(Z(y)), kind, h: hh, r: 0.7 }); if (x >= 0) ctx.taken.add(Math.floor(x) + ':' + Math.floor(y)); };
        [[1.5, 16.5], [3.5, 15.6], [5.6, 16.4], [10.4, 17.2], [12.5, 18.4], [11.6, 20.2], [13.6, 20.6], [15.5, 19.4], [17.6, 20.4], [16.4, 17.6], [14.2, 16.6], [18.6, 18.2],     // the north shore and the right of the view
         [1.4, 32.6], [3.4, 33.4], [7.6, 32.8], [9.6, 33.6], [11.5, 32.4], [13.4, 33.2], [15.5, 32.2], [17.4, 31.0], [18.4, 28.6], [18.6, 33.4],                                 // the south shore, behind the tower
         [-1.2, 18], [-2.6, 20.6], [-1.4, 23], [-3.4, 24.6], [-1.6, 26.6], [-2.8, 29], [-1.2, 31], [-4.6, 21.6], [-5.2, 27.4], [-4.2, 31.6], [-6.6, 24], [-2.2, 15.4], [-3.6, 33.6],   // past the west line: the far bank
         [-7.6, 19.4], [-8.2, 29.6], [-9.6, 24.6]].forEach(([x, y]) => plant(x, y, n++, x < 0 ? 9 + rnd() * 5 : 0));
        /* ── THE SCENES (2026-12-28, wood-kit.js; the path runs down column 6, across row 13 and down column 28). The ruin, the lake and the cube stay as they are. ── */
        const S = require('./wood-kit.js')(ctx); S.bushes();
        S.stones(12, 4, ['blue', 'white']); S.stones(3, 11, 'blue');                                                                          // the eye stones on the plain, by the standing stones
        const G = S.giant(24, 24, ['violet', 'blue']); S.grove(G.sx, G.sy, ['autumn_gold', 'cherry_2'], 3, 11, 7);
        const Cp = S.caps(32, 24, ['violet', 'pink'], 1); S.lanterns(Cp, 4); S.geode(31, 15, 'violet');
        [[9, 7, 'blue', 90], [15, 10, 'white', 20], [18, 16, 'violet', 10], [25, 19, 'red', 85], [31, 29, 'gold', 90], [22, 31, 'violet', 0], [25, 33, 'red', 0]].forEach(q => S.drift(q[0], q[1], { mix: q[2], n: 78, len: 17, wid: 5, a: q[3] }));
        S.verges({ mix: ['blue', 'violet', 'red'], gap: 13, off: 1 });
    },
};
