/* R11 THE DELTA CAUSEWAY, by hand (2026-12-24, the roads thread; plan OK'd by mondo 12-24). Squares: 48 x 36. The road comes in from Giza on rows 10..13 and
   climbs onto a stone causeway four squares wide, one level over the reed flats' water, to a platform; the road goes on east to Goebekli Tepe on rows 6..9.
   Steps go down south to the marsh, where a stone island carries a king. Everything solid stands on whole squares; no new model. */
'use strict';
const K = require('./south-kit.js');
const LV = 1.75, STONE = 'calm_sandstone';
module.exports = { dress(ctx) {
    const { at, mx, mz } = K, X = s => mx(ctx, s), Z = s => mz(ctx, s), C = ctx.C;
    const pave = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) ctx.setPaint(x, y, 'calm_sandstone'); };
    ctx.clear(2, 1, 23, 22); ctx.clear(25, 13, 46, 34);
    /* the flats lie flat: the water's edge is one low bank all round */
    ctx.flat(0, 0, 24, 24, 0, 2); ctx.flat(23, 12, 48, 36, 0, 2);
    /* the water: north of the deck, south of it, and the open flats in the south-east */
    [[8.5, 5.2, 5, 3], [10, 18.8, 7.6, 2.9], [36, 16.5, 8, 2.9], [42.6, 23, 3, 8.4], [36, 29.6, 8.4, 3], [29.4, 19.2, 3, 2.1], [29.4, 26.8, 3, 2.1]].forEach(p => ctx.feat({ k: 'pool', x: X(p[0]), z: Z(p[1]), r: p[2] * C, rz: p[3] * C, y: -0.3, depth: 0.4, key: 'water', bank: 2.0 }));
    /* the causeway: four squares wide; ramp up, deck, platform, ramp down */
    ctx.level(6, 10, 14, 14, LV); ctx.level(14, 5, 20, 14, LV);
    ctx.level(3, 10, 6, 14, 0, LV, 'x'); ctx.level(20, 6, 23, 10, LV, 0, 'x'); ctx.level(16, 14, 18, 17, LV, 0, 'y');
    pave(3, 10, 14, 14); pave(14, 5, 20, 14); pave(20, 6, 23, 10); pave(16, 14, 18, 17);
    /* the drowned court: a stone island in the flats, six squares by six, a colossus on it */
    ctx.level(33, 20, 39, 26, LV); pave(33, 20, 39, 26);
    ctx.level(31, 22, 33, 24, 0.05, LV, 'x');
    ctx.level(24, 22, 31, 24, 0.05); pave(24, 22, 33, 24);
    /* the stone facing: a course of blocks down every side of the deck, the platform, the steps and the court, a hand proud of the paving (the kerb).
       [x0, y0, x1, y1, height at the first end, height at the second] in squares along one side */
    const wall = (list, id) => { const P = [], T = 0.6, UP = 0.16, DOWN = 0.9;
        list.forEach(q => { const [x0, y0, x1, y1, a, b] = q, ew = y0 === y1, L = ctx.r2(Math.hypot(x1 - x0, y1 - y0) * C), up = b >= a, rise = ctx.r2(Math.abs(b - a)), hh = ctx.r2(LV + UP + DOWN);
            P.push(Object.assign({ s: 'box', p: [X((x0 + x1) / 2), ctx.r2(Math.min(a, b) + UP - hh), Z((y0 + y1) / 2)], ry: (ew ? 270 : 0) + (up ? 0 : 180), size: [T, hh, ctx.r2(L + (rise ? 0 : T))], key: 'bricks_1', tint: 0xe2cfa6, uv: [1.75, 1.75] }, rise ? { shear: [rise, L] } : null)); });
        ctx.feat({ k: 'arch', id: 'ow:r11:' + id, x: 0, z: 0, y: 0, parts: P }); };
    wall([[6, 10, 14, 10, LV, LV], [6, 14, 16, 14, LV, LV], [18, 14, 20, 14, LV, LV], [14, 5, 14, 10, LV, LV], [14, 5, 20, 5, LV, LV], [20, 5, 20, 6, LV, LV], [20, 10, 20, 14, LV, LV],
        [3, 10, 6, 10, 0, LV], [3, 14, 6, 14, 0, LV], [20, 6, 23, 6, LV, 0], [20, 10, 23, 10, LV, 0], [16, 14, 16, 17, LV, 0], [18, 14, 18, 17, LV, 0]], 'causeway');
    wall([[33, 20, 39, 20, LV, LV], [33, 26, 39, 26, LV, LV], [39, 20, 39, 26, LV, LV], [33, 20, 33, 22, LV, LV], [33, 24, 33, 26, LV, LV], [31, 22, 33, 22, 0.05, LV], [31, 24, 33, 24, 0.05, LV]], 'court');
    at(ctx, 'pharaoh_statue', 37, 23, { face: 270, y: LV, h: 11 });
    [[33.5, 20.5], [35.5, 20.5], [38.5, 20.5], [33.5, 25.5], [38.5, 25.5]].forEach(q => at(ctx, 'papyrus_column', q[0], q[1], { y: LV })); at(ctx, 'fallen_column', 35.5, 27.5, { face: 25 });
    /* two sphinxes at the Giza end (2 x 6 squares each) and pairs of columns beside the deck */
    at(ctx, 'sphinx', 5, 8, { face: 270 }); at(ctx, 'sphinx', 5, 16, { face: 270 });
    [9.5, 12.5].forEach(x => { at(ctx, 'papyrus_column', x, 9.5, { h: 8 }); if (x < 10) at(ctx, 'papyrus_column', x, 14.5, { h: 8 }); else at(ctx, 'fallen_column', x, 15.5, { face: 65 }); });
    at(ctx, 'pharaoh_statue', 14.5, 5.5, { face: 270, y: LV, h: 6 }); at(ctx, 'pharaoh_statue', 19.5, 13.5, { face: 270, y: LV, h: 6 });
    at(ctx, 'jackal_statue', 20.5, 5.5, { face: 90, h: 2.6 }); at(ctx, 'jackal_statue', 20.5, 10.5, { face: 90, h: 2.6 });
    /* the flats: reeds round the water in beds, lotus on it, canoes, herons */
    const bed = (cx, cy, rx, ry, n, gap) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; if (gap && gap(a)) continue; for (let k = 0; k < 3; k++) at(ctx, 'reeds', cx + Math.cos(a) * rx + Math.cos(k * 2.1 + i) * 0.6, cy + Math.sin(a) * ry + Math.sin(k * 2.1 + i) * 0.6, { face: (i * 67 + k * 110) % 360, h: ctx.r2(2.5 + (i + k) % 3 * 0.45), y: -0.75, sunk: true, noSeat: true, noBlock: true }); } };
    bed(9, 4.4, 5.4, 3.2, 12, a => Math.sin(a) > 0.6); bed(11, 19.4, 8.4, 3, 16, a => Math.sin(a) < -0.5); bed(35.5, 23.5, 9.2, 8.6, 26, a => Math.abs(a - 3.14) < 0.25);
    [[7, 4], [10, 3], [12, 5], [7, 19], [10, 20], [14, 18.4], [30, 19], [32, 29], [41, 21], [42, 27], [36, 30], [31.5, 26.5]].forEach((q, i) => { for (let k = 0; k < 3; k++) at(ctx, 'fl_lotus', q[0] + k * 0.35, q[1] + (k % 2) * 0.4, { y: -0.28, face: i * 50 + k * 100 }); });
    at(ctx, 'dugout_canoe', 11.4, 17.4, { y: -0.25, face: 70 }); at(ctx, 'dugout_canoe', 11.4, 7.2, { y: -0.25, face: 100 }); at(ctx, 'heron', 8, 21, { face: 40 }); at(ctx, 'heron', 30.6, 20.6, { face: 200 });
    /* DECKS + SEA (2026-12-28): THE SUN BARQUE afloat on the south flats, on its way to nowhere, a lamp under its canopy; lotus in rafts round it; lamps at the king's feet and in the reeds */
    at(ctx, 'sun_barque', 36.4, 30, { y: -1.25, face: 8, sunk: true, noSeat: true });
    [[36.4, 29.6, 3.2, 0xffa040, 1.8, 20], [34.4, 23, 3.4, 0x40e0d0, 1.5, 16], [17, 9.5, 4.6, 0xffb060, 1.4, 18], [10, 19.4, 1.4, 0x8a6cff, 1.2, 14]].forEach(q => at(ctx, 'light_glow', q[0], q[1], { y: q[2], noBlock: true, noSeat: true, light: { color: q[3], intensity: q[4], dist: q[5], y: 0 } }));
    [[32.4, 30.6], [40.2, 29.4], [38, 31.4], [34, 28.6], [42.4, 19], [9, 19.6], [8, 5]].forEach((q, i) => { for (let k = 0; k < 6; k++) { const a = k * 2.4, d = 0.18 * Math.sqrt(k + 1) * 1.6; at(ctx, 'fl_lotus', q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, { y: -0.28, face: i * 50 + k * 71 }); } });
    /* the room's eight places on the way, set down where the water leaves them room */
    K.place(ctx, 'bench', 16, 5, { y: LV }); [['wreck', 3, 22], ['tower', 21, 19], ['scarecrow', 26, 14], ['minecart', 22, 22], ['reedbed', 24, 17], ['cross', 25, 31], ['totem', 45, 34]].forEach(q => K.place(ctx, q[0], q[1], q[2]));
} };
