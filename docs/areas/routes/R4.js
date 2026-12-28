/* ROUTE R4, THE OLD ROAD — the wood past its north line (bake-route.js THE ROUTE KIT hook; 2026-12-24, the Bug Colony's grounds).
   North of the road's west half lie the Bug Colony's plots, inside this room's own box: nobody walks them from here, and the kit's trees stop 5 m past the
   line, so a bare lawn ran from the road to the giant tree. The wood stands on over them, thinner the farther from the road, with a lane where the trail goes
   (`trailOn` in R4.json paints it). The sight gaps (data.js HQ_VISTAS.weenies) still lower the trees before the tree. */
'use strict';
module.exports = {
    dress(ctx) {
        const { C, W, D, r2, feat, plotOf } = ctx, HX = W * C / 2, HZ = D * C / 2, LANE = 46.5;
        const KINDS = ['tree_53', 'tree_55', 'tree_52', 'tree_53', 'tree_56', 'tree_55']; let n = 0, seed = 411; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // (its own dice: the kit's scatter stays as it was)
        for (let y = 33.4; y > 12; y -= 2.1) for (let x = 13; x < 74; x += 2.1) {
            const fx = x + (rnd() - 0.5) * 1.5, fy = y + (rnd() - 0.5) * 1.5, far = (34 - fy) / 22, q = rnd(), k = rnd(), h = rnd();
            if (plotOf(Math.floor(fx), Math.floor(fy)) >= 0 || Math.abs(fx - LANE) < 2.4 || q > 0.92 - far * 0.45) continue;
            feat({ k: 'tree', x: r2(fx * C - HX), z: r2(fy * C - HZ), kind: KINDS[Math.floor(k * KINDS.length)], h: r2(6 + h * 3.5), r: 0.6 }); n++;
        }
        console.log('the wood past the north line: ' + n + ' trees');
        /* ── THE SCENES (2026-12-28, wood-kit.js; squares: 132 x 60, the road along rows 44 to 53, then north up columns 103 to 110) ── */
        const K = require('./wood-kit.js')(ctx); K.bushes();
        const T = K.tv(34, 53, ['violet', 'pink']); K.grove(T.sx, T.sy, ['cherry_2', 'cherry', 'cherry_3'], 5, 9.5, 7);   // the shrine of televisions, seen down the whole west straight
        const V = K.caravans(60, 39, 2, ['gold', 'red']); K.lanterns(V, 6);                                                    // two painted wagons on the verge before the inn
        const A = K.giant(80, 56, ['pink', 'violet'], 1); K.grove(A.sx, A.sy, ['cherry', 'cherry_2'], 4, 11.5, 6.5);
        K.stones(33, 39, 'blue'); K.parlour(22, 38, 'violet');
        const C2 = K.caps(115, 24, ['blue', 'violet']); K.lanterns(C2, 6);
        const G = K.grotto(104, 4, ['white', 'violet']); K.grove(G.sx, G.sy, ['cherry', 'cherry_2'], 4, 10.5, 7); K.geode(101, 36, 'violet'); K.stones(114, 36, 'blue'); K.piano(123, 4, ['white', 'pink']);
        [[14, 50, 'violet', 0], [48, 55, 'pink', 175], [29, 42, 'gold', 5], [45, 37, 'blue', 90], [70, 42, 'red', 0], [90, 56, 'violet', 175], [100, 22, 'pink', 88], [113, 14, 'gold', 92], [101, 50, 'blue', 90],
         [116, 47, 'violet', 90], [120, 21, 'blue', 0], [22, 57, 'blue', 0]].forEach(q => K.drift(q[0], q[1], { mix: q[2], n: 78, len: 18, wid: 5, a: q[3] }));
        K.verges({ mix: ['violet', 'pink', 'gold', 'blue'], gap: 17, off: 2, n: 30 });
    },
};
