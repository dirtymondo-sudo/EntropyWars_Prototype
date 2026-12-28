/* R5 THE POLAR TRAIL, by hand (2026-12-24, the roads thread). Squares: the room is 156 x 84; the trail runs east on row 60 (x 12..78), north on
   x 78 (rows 60..12), east on row 12. Real snow with a packed trail in it, drifts for relief, and three sights: the whale's bones the trail goes
   through, the frozen lake with its fishing huts, and the ice gate at the turn north. */
'use strict';
const K = require('./south-kit.js');
module.exports = { dress(ctx) {
    const { at, mx, mz } = K, X = s => mx(ctx, s), Z = s => mz(ctx, s), C = ctx.C, h = (x, y) => ctx.r2(Math.max(0, ctx.hAt(x, y)));
    /* snow off the trail, the old ice sheet stays as the trail and the lake */
    for (let y = 0; y < ctx.D; y++) for (let x = 0; x < ctx.W; x++) if ('gv'.includes(ctx.cell[y][x])) ctx.setPaint(x, y, 'calm_snow'); else if (ctx.cell[y][x] === 'p' && x > 8 && x < 148) ctx.setPaint(x, y, 'ice_1');
    const drift = (sx, sy, r, rz, hh) => ctx.feat({ k: 'hill', x: X(sx), z: Z(sy), r: r * C, rz: rz * C, h: hh });
    /* THE WHALE'S BONES: seven pairs of ribs, the trail between them, the skull end sunk in a drift */
    ctx.clear(18, 50, 40, 68);
    for (let i = 0; i < 7; i++) { const x = 21.5 + i * 2, hh = [6, 8, 9.5, 10, 9.2, 7.4, 5.4][i]; at(ctx, 'hb_giant_rib', x, 56.5, { face: 0, h: hh }); at(ctx, 'hb_giant_rib', x, 63.5, { face: 180, h: hh }); }
    drift(24, 53, 7, 2.4, 1.2); drift(31, 66.5, 7, 2.2, 1.1);
    /* THE FROZEN LAKE south of the trail: ice, three huts, holes */
    ctx.clear(44, 62, 70, 72);
    for (let y = 60; y < 72; y++) for (let x = 40; x < 74; x++) { const d = Math.hypot((x + 0.5 - 57) / 13, (y + 0.5 - 67) / 4.6); if (d < 1 && ctx.cell[y] && 'gv'.includes(ctx.cell[y][x])) ctx.setPaint(x, y, 'ice_1'); }
    [[50, 66, 160], [56, 68, 200], [62, 65.5, 170]].forEach(q => { at(ctx, 'canvas_tent', q[0], q[1], { face: q[2] }); at(ctx, 'ice_fishing_hole', q[0] + 1.6, q[1] - 1.4, {}); at(ctx, 'snow_sled', q[0] - 1.6, q[1] - 1.2, { face: q[2] - 60 }); });
    at(ctx, 'rescue_sled', 59, 63.8, { face: 80 }); at(ctx, 'snowmobile', 53.5, 64, { face: 110 });
    /* THE ICE GATE: two towers of old ice, four squares by four each, where the trail turns north */
    ctx.clear(70, 34, 86, 52);
    at(ctx, 'ant_ice_tower', 74, 44, { h: 26, face: 0 }); at(ctx, 'ant_ice_tower', 82.5, 42.5, { h: 31, face: 180 });
    at(ctx, 'ant_serac', 73.5, 49.5, { face: 40, h: 7 }); at(ctx, 'ant_serac', 83.5, 48.5, { face: 130, h: 6 }); at(ctx, 'ant_serac', 83.5, 36.5, { face: 250, h: 8 });
    drift(73, 40, 3, 4, 1.4); drift(84, 46, 2.6, 4, 1.4);
    /* drifts all the way */
    for (let i = 0; i < ctx.PLOTS.length; i++) { const p = ctx.PLOTS[i], x0 = (p[0] - ctx.BX0) * 12, y0 = (p[1] - ctx.BY0) * 12; for (let k = 0; k < 2; k++) { const sx = x0 + 3 + ctx.rnd() * 6, sy = y0 + 3 + ctx.rnd() * 6; if (ctx.nearPath(Math.floor(sx), Math.floor(sy), 4)) continue; drift(ctx.r2(sx), ctx.r2(sy), 3 + ctx.rnd() * 2, 2.4 + ctx.rnd() * 1.5, ctx.r2(0.7 + ctx.rnd() * 0.9)); } }
    /* THE SNOW FIELDS (2026-12-28): the hero, the lights and the drifts of the empty snow, docs/areas/snow-dress.js */
    { const q = v => Math.floor((v + ctx.W * C / 2) / C), qz = v => Math.floor((v + ctx.D * C / 2) / C); require('../snow-dress.js').dress('site_ow_r5', { prop: p => ctx.props.push(p), props: ctx.props, free: (x, z) => { const a = q(x), b = qz(z); return a > 0 && b > 0 && a < ctx.W - 1 && b < ctx.D - 1 && 'gv'.includes(ctx.cell[b][a]) && !ctx.nearPath(a, b, 1); } }); }
} };
