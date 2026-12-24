/* LEYLINES · district T · BABEL (12 plots: P00..P03 x rows 04..06; home squares x 0..47, y 48..83). One thread a file.
   THE HOLLOW TOWER (2026-12-24, mondo: "okay yes we can rebuild all of the ones you pointed out ... compatible with the square battle grid", then "Yes, but the
   tower first"). The square ziggurat is gone; a round tower 150 m high stands in its place, its unfinished top in the clouds. The Line runs in through the
   gate in its west side and ends in the hall; the hoist goes up the hollow to the lookout.
   THE MODELS are built in code by `python3 bake-babel.py` (tower, crown, clouds, far copy, kiln, brick stack); it also writes docs/areas/leylines/babel-foot.json:
   which squares are walked, at which level, which are solid. This file lays those squares (ctx.sq), the flights, the crossings, the hoist and the town.
   SQUARES below are the ROOM's own (Babel's block stands 36 squares east and 48 north of the home frame): s(x), t(y) turn one into a home square. */
'use strict';
const FOOT = require('../babel-foot.json'), L = 1.75, OX = 36, OY = 48, s = x => x - OX, t = y => y + OY;
const TX = 60, TY = 18, TOP = 130.2;                                       // the tower's middle (a corner of four squares); the lookout's floor
const KILN = [38, 6, 45, 13], STACKS = [[38, 1], [42, 1], [47, 2], [48, 5]], CRANE = [74, 0, 80, 7], PITS = [[37, 24, 42, 29], [40, 30, 44, 34]];
const HOUSES = [['small', 76, 9, 2, 1], ['row', 76, 12, 4, 1], ['small', 77, 19, 2, 1], ['stair', 76, 23, 2, 1], ['yard', 76, 27, 3, 1], ['small', 76, 32, 2, 1],
    ['stair', 81, 9, 2, 0], ['small', 81, 13, 2, 0], ['yard', 81, 18, 3, 0], ['row', 81, 23, 4, 0], ['small', 81, 29, 2, 0], ['small', 81, 32, 2, 0]];
exports.plan = ctx => { const { setRect } = ctx;
    setRect(0, 48, 48, 84, 'd'); setRect(s(36), t(17), s(56), t(19), 'G');                             // sand; the Line runs in
    setRect(s(78), t(8), s(81), t(36), 'o'); setRect(s(72), t(8), s(78), t(9), 'o');                     // the town's street
    setRect(s(38), t(5), s(46), t(6), 'k'); setRect(s(45), t(5), s(46), t(15), 'k'); setRect(s(42), t(24), s(45), t(25), 'k'); };
exports.build = ctx => {
    const { sq, feat, look, stair, gx, gz, cx, cz, C, BRICK, taken, sheet } = ctx, X = gx(s(TX)), Z = gz(t(TY)), hx = x => gx(s(x)), hz = y => gz(t(y));
    FOOT.walk.forEach(([i, j, l]) => { if (l) sq(s(TX + i), t(TY + j), l * L, false, true); }); FOOT.solid.forEach(([i, j, l]) => { sq(s(TX + i), t(TY + j), l * L, true, true); taken.add(s(TX + i) + ':' + t(TY + j)); });
    /* the flights, three squares wide and three long: the south one to terrace 1, the east one on to terrace 2 */
    stair(X + 1.75, Z + 56, X + 1.75, Z + 45.5, 10.5, 0, 0, 'cobblestone'); stair(X + 42, Z + 1.75, X + 31.5, Z + 1.75, 10.5, 0, 0, 'cobblestone');   // (a flight's ends are read over the squares they touch: 0 over 0 to 0 over 7 = the terrace)
    /* the two crossings over the gate's passage (walked; the tower's model draws them) */
    const deck = (id, x0, x1, y) => feat({ k: 'bridge', id: 'ley:babel:' + id, x0: X + (x0 + x1) / 2, z0: Z - 7, x1: X + (x0 + x1) / 2, z1: Z + 7, w: x1 - x0, y, thick: 0.5, rails: false, plain: true, hide: true });
    deck('cross1', -45.5, -38.5, 7.03); deck('cross2', -35, -28, 14.03);
    /* THE HOIST: up the middle of the hollow, its cage open west and east */
    feat({ k: 'bridge', id: 'ley:babel:hoist', x0: X + 3.6, z0: Z + 5.25, x1: X + 6.9, z1: Z + 5.25, w: 3.3, y: 0.24, thick: 0.2, rails: false, plain: true, hide: true, mover: { to: [0, TOP - 0.24, 0], travel: 24, dwell: 9, phase: 0, look: 'cage', wood: true } });
    /* THE LOOKOUT: fifteen squares round the hoist's */
    feat({ k: 'bridge', id: 'ley:babel:top1', x0: X, z0: Z - 7, x1: X, z1: Z + 3.5, w: 14, y: TOP, thick: 0.5, rails: false, plain: true, hide: true });
    feat({ k: 'bridge', id: 'ley:babel:top2', x0: X - 7, z0: Z + 5.25, x1: X + 3.5, z1: Z + 5.25, w: 3.5, y: TOP, thick: 0.5, rails: false, plain: true, hide: true });
    [[-7, -7, 7, -7], [7, -7, 7, 7], [7, 7, -7, 7], [-7, 7, -7, -7]].forEach((r, n) => feat({ k: 'wall', id: 'ley:babel:rail' + n, x0: X + r[0], z0: Z + r[1], x1: X + r[2], z1: Z + r[3], y0: TOP, y: TOP + 3, h: 3, t: 0.1, ghost: true, rail: false }));   // the breast wall is low to look over: nobody walks or jumps off
    /* the Line's own light, in from the west and on into the hall */
    look('babel:line', hx(36) + 35, Z, 0, a => { a.box(0, 0.02, 0, 70, 0.05, 2.4, 'gold', 0xffe08a, { glow: 1.1, sides: false }); [-3.2, 3.2].forEach(q => a.box(-13.75, 0.02, q, 42.5, 0.04, 0.22, 'gold', 0xffc850, { glow: 1.1, sides: false })); }, 0);
    /* THE KILN and THE BRICK STACKS stand on whole squares */
    const solid = (x0, y0, x1, y1, h) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { sq(s(x), t(y), h || 0, true); taken.add(s(x) + ':' + t(y)); } };
    solid(...KILN); STACKS.forEach(q => solid(q[0], q[1], q[0] + 3, q[1] + 2));
    [[42, 15], [42, 20]].forEach(q => solid(q[0], q[1], q[0] + 2, q[1] + 1));                             // the two gate guardians
    /* THE CLAY PITS: one level down, a two-square ramp up out of each */
    PITS.forEach((p, k) => { for (let y = p[1]; y < p[3]; y++) for (let x = p[0]; x < p[2]; x++) sq(s(x), t(y), -L); const ry = p[1] + 2, r = p[2] - 2; [0, 1].forEach(i => { const a = -L + i * L / 2, b = a + L / 2; sq(s(r + i), t(ry), [a, b, a, b]); }); });
    /* THE CRANE YARD: a platform two levels up, its flight on the west */
    { const [x0, y0, x1, y1] = CRANE; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) sq(s(x), t(y), 2 * L); stair(hx(x0 - 3), hz(3) + C, hx(x0), hz(3) + C, 7, 0, 0, 'cobblestone');
      look('babel:yard', (hx(x0) + hx(x1)) / 2, (hz(y0) + hz(y1)) / 2, 0, a => { const w = (x1 - x0) * C, d = (y1 - y0) * C; a.box(0, 0, 0, w + 0.12, 2 * L + 0.03, d + 0.12, BRICK, 0xd8a878); a.box(0, 0, 0, w + 0.5, 0.5, d + 0.5, BRICK, 0xa87848);
          for (let k = 0; k <= x1 - x0; k++) [-1, 1].forEach(q => a.box(-w / 2 + k * C, 0, q * (d / 2 + 0.15), 0.8, 2 * L - 0.3, 0.5, BRICK, 0xb88458, { top: true })); for (let k = 0; k <= y1 - y0; k++) a.box(w / 2 + 0.15, 0, -d / 2 + k * C, 0.5, 2 * L - 0.3, 0.8, BRICK, 0xb88458, { top: true }); }, 0); }
    /* the drying field: rows of wet bricks by the pits (flat: walked over) */
    look('babel:drying', (hx(43) + hx(46)) / 2, (hz(26) + hz(29)) / 2, 0, a => { for (let i = 0; i < 7; i++) for (let j = 0; j < 9; j++) if ((i * 5 + j * 3) % 11) a.box(-4.4 + i * 1.45, 0, -4.6 + j * 1.15, 0.85, 0.13, 0.5, BRICK, (i + j) % 3 ? 0xb07c54 : 0x8c6040, { top: true }); }, 0);
};
exports.paint = ctx => { const { stamp, gx, gz } = ctx, X = gx(s(TX)), Z = gz(t(TY)), n = (x, z) => Math.sin(x * 0.21 + 1.7) * Math.cos(z * 0.17) + 0.6 * Math.sin(x * 0.07 - z * 0.11);
    stamp((x, z) => { const d = Math.hypot(x - X, z - Z), sx = (x - gx(s(36))) / 3.5 + 36, sy = (z - gz(t(0))) / 3.5; if (sx > 77.9 && sx < 81.1 && sy > 8 || Math.abs(z - Z) < 7 && x < X) return null;
        if (d < 19) return 'cobblestone'; if (d < 60 + 1.6 * n(x, z)) return 'dirt_2';                      // the trodden ring round the tower
        if (sx >= 36 && sx < 46 && sy < 14) return n(x, z) > 0.2 ? 'bricks_1' : 'dirt_2'; if (sx < 47 && sy > 23 && sy < 35 && Math.hypot(sx - 41, sy - 29) < 7) return 'dirt_2';
        return n(x * 1.6, z * 1.6) > 0.75 ? 'wasteland' : null; }); };
exports.dress = ctx => {
    const { P, Pm, dec, tree, gx, gz, cx, cz, C, taken, rnd } = ctx, X = gx(s(TX)), Z = gz(t(TY)), at = (x, y) => [cx(s(x)), cz(t(y))], p = (k, x, y, o) => P(k, s(x), t(y), o), d = (k, x, y, o) => dec(k, s(x), t(y), o), m = (k, x, y, o) => Pm(k, gx(s(x)), gz(t(y)), o);
    Pm('babel_tower', X, Z, { y: -2, sunk: true, face: 180 }); Pm('babel_crown', X, Z, { y: 128, sunk: true, face: 180 }); Pm('babel_clouds', X, Z, { y: 100, sunk: true, face: 180 });
    m('babel_kiln', 41.5, 9.5, { face: 0 }); STACKS.forEach((q, i) => m('babel_brick_stack', q[0] + 1.5, q[1] + 1, { face: i % 2 ? 180 : 0 }));
    m('babel_guardian', 43, 15.5, { face: 270 }); m('babel_guardian', 43, 20.5, { face: 270 });
    /* palms down both sides of the Line, fires at the gate and the flights */
    [[37, 14], [40, 13], [37, 21], [40, 22]].forEach((q, i) => tree(s(q[0]), t(q[1]), 'palm', 6.5 + i * 0.5));
    p('brazier', 43, 16); p('brazier', 43, 19); p('brazier', 57, 35); p('brazier', 63, 35); m('brazier', 73.3, 16.5, { y: 7.03 }); m('brazier', 73.3, 20.5, { y: 7.03 });
    /* THE HALL: fires round the ring, jars, the builders' things */
    [[57, 15], [62, 15], [57, 20]].forEach(q => p('brazier', q[0], q[1])); m('sea_chest', 59.5, 14.6, { face: 0 }); m('greek_amphora', 58.4, 14.4, { face: 20 }); m('greek_amphora', 58.0, 14.7, { face: 80 }); m('woven_baskets', 60.6, 14.5, { face: 10 }); m('wheelbarrow', 62.6, 20.7, { face: 130 }); m('meshy_burlap_sack', 63.4, 19.4, { face: 40 }); m('meshy_burlap_sack', 63.5, 18.6, { face: 200 });
    /* the lookout */
    m('sea_chest', 58.5, 16.5, { y: TOP, face: 45 }); m('brazier', 61.5, 16.5, { y: TOP }); m('wooden_bucket', 58.4, 19.5, { y: TOP, face: 0 });
    /* THE FOUNDATION SHAFT, by the south flight */
    p('ancient_well', 54, 34, { h: 1.6 }); p('signpost', 56, 35, { face: 200 });
    /* the kiln's yard, the pits */
    d('wheelbarrow', 46, 9); d('wheelbarrow', 46, 13); m('hand_cart', 47.4, 6.4, { face: 40 }); d('psx_wooden_crate_1', 37, 13); p('campfire', 46, 4); d('hw_shovel', 40, 25); d('pickaxe', 38, 27); d('wooden_bucket', 41, 32); d('wheelbarrow', 38, 25); d('wooden_bucket', 43, 25); m('hand_cart', 44.4, 24.4, { face: 300 }); d('hw_shovel', 42, 31);
    /* THE CRANE YARD */
    m('babel_crane', 77.5, 3.5, { y: 3.5, face: 0 }); m('sea_chest', 75.4, 5.6, { y: 3.5, face: 90 }); m('cardboard_boxes', 78.8, 5.6, { y: 3.5, face: 15 }); m('babel_brick_stack', 77, 7.9, { h: 1.3, face: 0 }); p('signpost', 72, 5, { face: 0 });
    /* THE WORKERS' TOWN: the old room's houses down the street (each fills whole squares; front to the street), the market in it */
    HOUSES.forEach(([k, x, y, n, west]) => { m('babel_house_' + k, x + 1, y + n / 2, { face: west ? 90 : 270, floor: true }); for (let j = 0; j < n; j++) { taken.add(s(x) + ':' + t(y + j)); taken.add(s(x + 1) + ':' + t(y + j)); } });
    m('market_stall', 80.5, 11.5, { face: 270 }); m('market_stall', 80.5, 16.5, { face: 270 }); m('market_stall', 80.5, 21.5, { face: 270 }); m('market_stall', 76.5, 21.5, { face: 90 }); m('hay_cart', 76.9, 17.4, { face: 90 }); m('hand_cart', 81.6, 27.5, { face: 250 });
    m('woven_baskets', 80.7, 12.4, { face: 30 }); m('woven_baskets', 80.6, 17.5, { face: 200 }); m('greek_amphora', 80.7, 22.4, { face: 0 }); m('greek_amphora', 77.7, 22.4, { face: 50 }); m('stone_urn', 78.3, 14.2, { face: 0 }); m('stone_urn', 80.8, 28.4, { face: 0 }); m('greek_amphora', 78.2, 26.6, { face: 0 }); m('meshy_burlap_sack', 80.7, 15.6, { face: 0 });
    p('campfire', 82, 16); p('brazier', 80, 35); p('brazier', 75, 34); p('signpost', 80, 26, { face: 90 });
    [[83, 8], [83, 12], [83, 16], [83, 22], [83, 28], [75, 30], [72, 34], [50, 34], [47, 34], [37, 35], [46, 23], [71, 1], [54, 1], [66, 1], [83, 34]].forEach((q, i) => { if (!taken.has(s(q[0]) + ':' + t(q[1]))) tree(s(q[0]), t(q[1]), 'palm', 6 + (i % 3)); });
};
exports.people = ctx => { const { native, sayOf, OLD } = ctx;
    native('giant', s(72), t(2), 250, sayOf(OLD.babel, 'giant')); native('golem', s(47), t(11), 270, sayOf(OLD.babel, 'golem')); native('conspiracy theorist', s(79), t(32), 320, sayOf(OLD.babel, 'conspiracy theorist')); };
exports.airZones = () => [{ sx0: 0, sy0: 48, sx1: 48, sy1: 84, kind: 'dust', color: 0xe8c898, n: 90 }];
