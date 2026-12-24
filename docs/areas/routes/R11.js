/* R11 THE DELTA CAUSEWAY, by hand (2026-12-24, the roads thread): a stone causeway one level up, three squares wide, over the reed flats' water.
   Squares: the room is 48 x 36. The road comes in on rows 10.5..13.5 (line y = 12), the causeway stands on x 6..24, its platform on x 24..30. */
'use strict';
const K = require('./south-kit.js');
const LV = 1.75, STONE = 'calm_sandstone';
module.exports = { dress(ctx) {
    const { at, mx, mz } = K, X = s => mx(ctx, s), Z = s => mz(ctx, s), C = ctx.C;
    const slab = (x0, y0, x1, y1, h) => ctx.feat({ k: 'plateau', x: (X(x0) + X(x1)) / 2, z: (Z(y0) + Z(y1)) / 2, w: (x1 - x0) * C, d: (y1 - y0) * C, h, edge: 0.05 });
    const pave = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) ctx.setPaint(x, y, 'calm_sandstone'); };
    ctx.clear(2, 1, 23, 22); ctx.clear(25, 13, 46, 34);
    /* the water: north of the deck, south of it, and the open flats in the south-east */
    [[9, 4.6, 5.6, 3.6], [11, 18.6, 8.6, 3.4], [35.5, 23.5, 9.6, 9]].forEach(p => ctx.feat({ k: 'pool', x: X(p[0]), z: Z(p[1]), r: p[2] * C, rz: p[3] * C, y: -0.3, depth: 0.7, key: 'water', bank: 2.0 }));
    /* the causeway: four squares wide; ramp up, deck, platform, ramp down */
    slab(6, 10, 14, 14, LV); slab(14, 5, 20, 14, LV);
    ctx.feat({ k: 'ramp', x0: X(3), z0: Z(12), x1: X(6), z1: Z(12), w: 4 * C, h0: 0, h1: LV, edge: 0.05 });
    ctx.feat({ k: 'ramp', x0: X(23), z0: Z(8), x1: X(20), z1: Z(8), w: 4 * C, h0: 0, h1: LV, edge: 0.05 });
    ctx.feat({ k: 'ramp', x0: X(17), z0: Z(17), x1: X(17), z1: Z(14), w: 2 * C, h0: 0, h1: LV, edge: 0.05 });
    pave(3, 10, 14, 14); pave(14, 5, 20, 14); pave(20, 6, 23, 10); pave(16, 14, 18, 17);
    /* the drowned court: a stone island in the flats, six squares by six, a colossus on it */
    slab(33, 20, 39, 26, 0.9); pave(33, 20, 39, 26);
    ctx.feat({ k: 'ramp', x0: X(31), z0: Z(23), x1: X(33), z1: Z(23), w: 2 * C, h0: 0, h1: 0.9, edge: 0.05 });
    slab(24, 22, 31, 24, 0.05); pave(24, 22, 33, 24);
    at(ctx, 'pharaoh_statue', 37, 23, { face: 270, y: 0.9, h: 11 });
    [[33.5, 20.5], [35.5, 20.5], [38.5, 20.5], [33.5, 25.5], [38.5, 25.5]].forEach(q => at(ctx, 'papyrus_column', q[0], q[1], { y: 0.9 })); at(ctx, 'fallen_column', 35.5, 27.5, { face: 25 });
    /* two sphinxes at the Giza end (2 x 6 squares each) and pairs of columns beside the deck */
    at(ctx, 'sphinx', 5, 8, { face: 270 }); at(ctx, 'sphinx', 5, 16, { face: 270 });
    [9.5, 12.5].forEach(x => { at(ctx, 'papyrus_column', x, 9.5, { h: 8 }); if (x < 10) at(ctx, 'papyrus_column', x, 14.5, { h: 8 }); else at(ctx, 'fallen_column', x, 15.5, { face: 65 }); });
    at(ctx, 'pharaoh_statue', 14.5, 5.5, { face: 270, y: LV, h: 6 }); at(ctx, 'pharaoh_statue', 19.5, 13.5, { face: 270, y: LV, h: 6 });
    at(ctx, 'jackal_statue', 20.5, 5.5, { face: 90, h: 2.6 }); at(ctx, 'jackal_statue', 20.5, 10.5, { face: 90, h: 2.6 });
    /* the flats: reeds round the water in beds, lotus on it, canoes, herons */
    const bed = (cx, cy, rx, ry, n, gap) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (gap && gap(a)) continue; for (let k = 0; k < 3; k++) at(ctx, 'reeds', cx + Math.cos(a) * rx + Math.cos(k * 2.1 + i) * 0.6, cy + Math.sin(a) * ry + Math.sin(k * 2.1 + i) * 0.6, { face: (i * 67 + k * 110) % 360, h: ctx.r2(1.9 + (i + k) % 3 * 0.4), noBlock: true }); } };
    bed(9, 4.4, 5.4, 3.2, 12, a => Math.sin(a) > 0.6); bed(11, 19.4, 8.4, 3, 16, a => Math.sin(a) < -0.5); bed(35.5, 23.5, 9.2, 8.6, 26, a => Math.abs(a - 3.14) < 0.25);
    [[7, 4], [10, 3], [12, 5], [7, 19], [10, 20], [14, 18.4], [30, 19], [32, 29], [41, 21], [42, 27], [36, 30], [31.5, 26.5]].forEach((q, i) => { for (let k = 0; k < 3; k++) at(ctx, 'fl_lotus', q[0] + k * 0.35, q[1] + (k % 2) * 0.4, { y: -0.28, face: i * 50 + k * 100 }); });
    at(ctx, 'dugout_canoe', 11.4, 17.4, { y: -0.25, face: 70 }); at(ctx, 'dugout_canoe', 11.4, 7.2, { y: -0.25, face: 100 }); at(ctx, 'heron', 8, 21, { face: 40 }); at(ctx, 'heron', 30.6, 20.6, { face: 200 });
} };
