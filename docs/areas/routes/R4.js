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
    },
};
