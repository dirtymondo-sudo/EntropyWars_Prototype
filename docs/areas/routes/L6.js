/* L6 THE TRAIL TO THE SKI LODGE, by hand (2026-12-24, the roads thread). Squares: 36 x 72; the trail runs north up column 6 (row 72 to 6), then east on row 6. */
'use strict';
const K = require('./south-kit.js');
module.exports = { dress(ctx) {
    const { at, mx, mz } = K, X = s => mx(ctx, s), Z = s => mz(ctx, s), C = ctx.C;
    for (let y = 0; y < 38; y++) for (let x = 0; x < ctx.W; x++) if ('gv'.includes(ctx.cell[y][x])) ctx.setPaint(x, y, 'calm_snow');
    /* THE BRIDGE: a half-frozen beck across the trail at the snow line, a timber bridge four squares wide */
    ctx.clear(0, 40, 11, 46);
    ctx.feat({ k: 'stream', pts: [[X(-1), Z(43)], [X(4), Z(43)], [X(12.5), Z(43)]], w: 2 * C, y: -0.35, depth: 0.7, bank: 1.6, key: 'water' });
    ctx.feat({ k: 'bridge', x0: X(6), z0: Z(45), x1: X(6), z1: Z(41), w: 4 * C, y: 0.25, key: 'urban:WoodFlooring1d', rails: true });
    [[3.5, 40.5], [8.5, 40.5], [3.5, 45.5], [8.5, 45.5]].forEach(q => at(ctx, 'lantern_post', q[0], q[1], { face: q[0] < 6 ? 90 : 270 }));
    /* THE WARMING HUT: the woods cabin (two squares by two), its wood, its lamps */
    ctx.clear(0, 22, 4, 31); ctx.clear(8, 22, 11, 31);
    at(ctx, 'woods_cabin', 10, 26, { face: 270 }); at(ctx, 'firewood_stack', 9.5, 28.5, { face: 90 }); at(ctx, 'ski_rack', 8.5, 23.5, { face: 270 }); at(ctx, 'rescue_sled', 9, 30, { face: 40 }); at(ctx, 'prayer_flags', 3, 26, { face: 90 });
    /* THE FOOT OF THE PISTE: the groomer parked, three snow guns, red netting, lamps to the lodge's gate */
    ctx.clear(12, 0, 34, 11);
    at(ctx, 'piste_groomer', 17, 2.5, { face: 90 }); [[21.5, 2.5], [25.5, 2.5], [29.5, 2.5]].forEach(q => at(ctx, 'snow_gun', q[0], q[1], { face: 160 }));
    for (let x = 14.5; x < 33; x += 2) at(ctx, 'safety_netting', x, 9.5, { face: 0 }); [15.5, 20.5, 25.5, 30.5].forEach(x => { at(ctx, 'lantern_post', x, 3.5, { face: 180 }); at(ctx, 'lantern_post', x, 8.5, { face: 0 }); });
    /* THE SNOW FIELDS (2026-12-28): the hero, the lights and the drifts of the empty snow, docs/areas/snow-dress.js */
    { const q = v => Math.floor((v + ctx.W * C / 2) / C), qz = v => Math.floor((v + ctx.D * C / 2) / C); require('../snow-dress.js').dress('site_ow_l6', { prop: p => ctx.props.push(p), props: ctx.props, free: (x, z) => { const a = q(x), b = qz(z); return a > 0 && b > 0 && a < ctx.W - 1 && b < ctx.D - 1 && 'gv'.includes(ctx.cell[b][a]) && !ctx.nearPath(a, b, 1); } }); }
} };
