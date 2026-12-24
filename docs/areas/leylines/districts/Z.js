/* LEYLINES · district Z · TENOCHTITLAN (15 plots: P04..P08 x rows 04..06; home squares x 48..107, y 48..83). One thread a file.
   THE PAINTED CITY (2026-12-24, mondo: "Yes, build Tenochtitlan" = "the painted Aztec city: tall pyramid, two shrines, houses, ball court, canals, all on whole squares").
   The real city on its lake: red, turquoise, ochre and cream PAINT; fire is the only light. Never neon, a screen, a gear or a machine (mondo: the "Techno" in the old name was a typo).
   THE MODELS are built in code by `python3 bake-tenochtitlan.py` (pyramid + shrines, ball court, star tower, houses, skull rack); four are Meshy (serpent head, Sun Stone, chacmool, eagle statue).
   THE GRID: every ledge, landing, roof and bridge is whole squares at a whole level; what is solid fills whole squares (ctx.sq). Notes: areas-complexes.md "TENOCHTITLAN, THE PAINTED CITY".
   SQUARES below are the CITY's own, u 0..59 (west to east) and v 0..35 (north to south): x(u), y(v) turn one into a home square.
     v 1..2, 34..35 the lake   u 0 the shore   u 1..7 the garden islets   u 9..20 the west quarter (court, star tower)   u 21..22 the canal   u 23..30 the plaza
     u 31..43 the great stair (v 16..21, its walls on v 15 and 22)   u 37..58 x v 8..29 the pyramid (eight ledges, 28 m)   u 59 the lake */
'use strict';
const L = 1.75, OX = 48, OY = 48, x = u => u + OX, y = v => v + OY, PU = 48, PV = 19, TURQ = 0x3f9a90, RED = 0xa8402e, CREAM = 0xe8d8b8;
const ISLETS = [[1, 2, 3, 3], [5, 2, 3, 3], [1, 6, 3, 3], [5, 6, 3, 3], [1, 10, 3, 3], [5, 10, 3, 3], [1, 14, 3, 2], [5, 14, 3, 2], [1, 22, 3, 3], [5, 22, 3, 3], [1, 26, 3, 3], [5, 26, 3, 3], [1, 30, 3, 3], [5, 30, 3, 3]];   // floating gardens: u, v, w, d
const PLANKS = [[4, 7, 1, 0], [8, 7, 1, 0], [4, 27, 1, 0], [8, 27, 1, 0], [6, 5, 0, 1], [6, 9, 0, 1], [2, 13, 0, 1], [6, 25, 0, 1], [2, 29, 0, 1], [6, 29, 0, 1]];                                                             // planks, a square each: u, v, runs east, runs south
/* the houses: model, u, v, squares along the street, deep, the way the front looks */
const HOUSES = [['open_cream', 10, 3, 3, 2, 180], ['red', 14, 3, 2, 2, 180], ['tall', 17, 3, 3, 2, 180], ['cream', 18, 22, 2, 2, 270], ['open_red', 18, 25, 2, 3, 270], ['garden', 18, 29, 2, 2, 270], ['open_red', 10, 33, 3, 1, 0], ['cream', 14, 33, 2, 1, 0],
    ['open_red', 23, 3, 3, 2, 180], ['garden', 27, 3, 2, 2, 180], ['tall', 36, 3, 3, 2, 180], ['red', 40, 3, 2, 2, 180], ['open_cream', 43, 3, 3, 2, 180], ['cream', 47, 3, 2, 2, 180], ['open_red', 50, 3, 3, 2, 180], ['garden', 54, 3, 2, 2, 180], ['red', 57, 3, 2, 2, 180],
    ['open_cream', 23, 32, 3, 2, 0], ['red', 27, 32, 2, 2, 0], ['open_red', 36, 32, 3, 2, 0], ['garden', 43, 32, 2, 2, 0], ['open_cream', 49, 32, 3, 2, 0], ['cream', 53, 32, 2, 2, 0], ['red', 56, 32, 2, 2, 0]].filter(h => h[4] > 1);
exports.plan = ctx => { const { cell } = ctx, set = (u0, v0, u1, v1, ch) => ctx.setRect(x(u0), y(v0), x(u1 + 1), y(v1 + 1), ch);
    set(0, 1, 59, 35, 'w'); set(0, 0, 59, 0, 'g'); set(0, 0, 0, 35, 'g');
    ISLETS.forEach(([u, v, w, d]) => set(u, v, u + w - 1, v + d - 1, 'r'));
    set(9, 3, 20, 33, 'o'); set(23, 3, 58, 33, 'o'); set(0, 17, 30, 20, 'c');                          // the two quarters; the causeway, the main street and its bridge, four squares wide, on the stair's axis
    set(21, 6, 22, 7, 'o'); set(21, 30, 22, 31, 'o');                                                  // the two small bridges over the canal
    set(31, 0, 34, 3, 'o'); set(31, 33, 34, 35, 'o');                                                  // the north causeway from the trail, the south one to Room 2012's gate
    set(23, 14, 30, 23, 'c'); set(33, 25, 36, 28, 'g'); set(13, 15, 17, 16, 'o'); };                   // the plaza before the stair; the temple garden
exports.build = ctx => {
    const { sq, feat, look, gx, gz, C, taken, cell } = ctx, X = gx(x(PU)), Z = gz(y(PV)), hu = u => gx(x(u)), hv = v => gz(y(v));
    const sol = (u0, v0, u1, v1, l, low) => { for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) { sq(x(u), y(v), (l || 0) * L, true, !!low); taken.add(x(u) + ':' + y(v)); } };
    const flight = (u0, v0, u1, v1, w) => feat({ k: 'ramp', x0: hu(u0), z0: hv(v0), x1: hu(u1), z1: hv(v1), w, h0: 0, h1: 0, stairs: true, built: true, hide: true, edge: 0.05, key: 'marble_light' });   // (its ends stand on their squares' own levels; the model draws the steps)
    /* THE PYRAMID: eight ledges, each one square wide, two levels over the next; the top is 8 x 8 squares */
    for (let v = 8; v <= 29; v++) for (let u = 37; u <= 58; u++) { const k = Math.min(u - 37, 58 - u, v - 8, 29 - v, 7); sq(x(u), y(v), (k + 1) * 2 * L, false, true); }
    /* THE GREAT STAIR: six squares wide, two flights of six and a landing between them at 14 m; a wall a square thick down each side */
    for (let v = 16; v <= 21; v++) for (let u = 31; u <= 43; u++) sq(x(u), y(v), u < 37 ? 0 : 8 * L, false, u >= 37);
    flight(31, 19, 37, 19, 21); flight(38, 19, 44, 19, 21);
    [15, 22].forEach(v => { for (let u = 31; u <= 43; u++) sol(u, v, u, v, u < 32 ? 0 : u < 37 ? Math.ceil((u - 30) * 1.34) : u < 38 ? 9 : Math.round(8 + (u - 37) * 1.34), true); });
    /* THE TWO SHRINES: 3 x 3 squares each, walls a square thick, a chamber one wide and two deep */
    [15, 20].forEach(v => { sol(47, v, 49, v, 16, true); sol(47, v + 2, 49, v + 2, 16, true); sol(49, v + 1, 49, v + 1, 16, true); });
    sol(29, 14, 30, 15); sol(29, 22, 30, 23);                                                           // the serpents' heads
    /* THE BALL COURT: sunk one level, two walls of 5 x 2, an end field at each end; two ramps of two squares down from the street */
    for (let v = 6; v <= 13; v++) for (let u = 11; u <= 19; u++) { if (u >= 13 && u <= 17 && (v < 8 || v > 11)) sol(u, v, u, v, -1); else sq(x(u), y(v), -L); }
    [11, 12, 18, 19].forEach(u => { sq(x(u), y(14), [-L, -L, -L / 2, -L / 2]); sq(x(u), y(15), [-L / 2, -L / 2, 0, 0]); });
    look('court:cheeks', hu(15.5), hv(15), 0, a => [-15.75, -8.75, 8.75, 15.75].forEach((q, i) => { const o = i % 2 ? 0.14 : -0.14; a.box(q - o, -1.6, -1.75, 0.3, 1.75, 3.5, 'marble_light', CREAM); a.box(q - o, -1.6, 1.75, 0.3, 1.75, 3.5, 'marble_light', CREAM); a.box(q - o, 0.1, 0, 0.36, 0.08, 7, null, RED); }), 0);
    /* THE STAR TOWER: a platform of 7 x 9 squares two levels up, the round tower on 3 x 3 of them, its lookout three levels over it */
    for (let v = 24; v <= 32; v++) for (let u = 10; u <= 16; u++) sq(x(u), y(v), 2 * L, false, true);
    flight(13.5, 22, 13.5, 24, 3.4); for (let v = 25; v <= 27; v++) sq(x(13), y(v), 2 * L, false, true); flight(13.5, 25, 13.5, 28, 3.4);
    for (let v = 28; v <= 30; v++) for (let u = 12; u <= 14; u++) { const corner = u !== 13 && v !== 29; sq(x(u), y(v), 5 * L, corner, true); if (corner) taken.add(x(u) + ':' + y(v)); }
    /* the lake's bed: every water square stands 0.6 m down, so no lump of ground is left where two channels meet */
    for (let v = 0; v <= 35; v++) for (let u = 0; u <= 59; u++) if (cell[y(v)][x(u)] === 'w') sq(x(u), y(v), -0.6);
    /* THE HOUSES: a shut one is solid, squares and all; an open one is walked into (data.js HQ_WALK_IN_PROPS) */
    HOUSES.forEach(([k, u, v, w, d]) => { if (!/^open/.test(k)) sol(u, v, u + w - 1, v + d - 1); else for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) taken.add(x(u + i) + ':' + y(v + j)); });
    sol(32, 10, 36, 10);                                                                                // the skull rack
    PLANKS.forEach(([u, v, e, sth], i) => feat({ k: 'bridge', absY: true, id: 'ley:tn:plank' + i, x0: e ? hu(u) - 0.5 : hu(u + 0.5), z0: sth ? hv(v) - 0.5 : hv(v + 0.5), x1: e ? hu(u + 1) + 0.5 : hu(u + 0.5), z1: sth ? hv(v + 1) + 0.5 : hv(v + 0.5), w: 3.3, y: 0.16, thick: 0.22, rails: false, key: 'urban:WoodGeneric1b' }));
    /* THE QUAYS: a stone coping and a painted line wherever paving meets water; a woven fence round each islet */
    const at = (u, v) => u < 0 || v < 0 || u > 59 || v > 35 ? null : cell[y(v)][x(u)], runs = [];
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const along = dx ? 36 : 60, across = dx ? 60 : 36;
        for (let a = 0; a < across; a++) { let s = null; for (let b = 0; b <= along; b++) { const u = dx ? a : b, v = dx ? b : a, c = b < along ? at(u, v) : null, on = c && 'ocr'.includes(c) && at(u + dx, v + dy) === 'w' ? (c === 'r' ? 'r' : 'o') : null;
            if (on !== s && s) { const b0 = runs.start; runs.push([dx, dy, a, b0, b, s]); } if (on !== s) runs.start = b; s = on; } } });
    look('quays', hu(30), hv(18), 0, a => runs.forEach(([dx, dy, k, b0, b1, kind]) => { const len = (b1 - b0) * C, mid = (b0 + b1) / 2, e = k + (dx + dy > 0 ? 1 : 0), px = dx ? (e - 30) * C : (mid - 30) * C, pz = dx ? (mid - 18) * C : (e - 18) * C, io = -(dx + dy);
        const put = (off, y0, h, t, key, tint) => a.box(px + (dx ? off * io : 0), y0, pz + (dx ? 0 : off * io), dx ? t : len, h, dx ? len : t, key, tint);
        if (kind === 'o') { put(-0.1, -1.1, 1.18, 1.5, 'marble_light', CREAM); put(-0.88, -0.13, 0.16, 0.1, null, (b0 + k) % 2 ? RED : TURQ); }
        else { put(-0.3, -1.1, 1.16, 0.9, 'dirt_2', 0x8a7458); put(-0.78, -1.1, 1.34, 0.16, ctx.WD, 0xb89468); } }), 0);
    /* the painted lines of the plaza and the main street */
    look('lines', hu(30), hv(19), 0, a => { const line = (u0, v0, u1, v1, col, w) => a.box(((u0 + u1) / 2 - 30) * C, 0.02, ((v0 + v1) / 2 - 19) * C, Math.max(w || 0.35, (u1 - u0) * C), 0.03, Math.max(w || 0.35, (v1 - v0) * C), null, col, { sides: false });
        [17.12, 20.88].forEach(v => { line(1, v, 23, v, RED); }); [14.1, 23.9].forEach(v => line(23, v, 29, v, TURQ)); [23.1].forEach(u => { line(u, 14.1, u, 17, TURQ); line(u, 21, u, 23.9, TURQ); }); }, 0);
};
exports.paint = ctx => { const { stamp, gx, gz } = ctx, x0 = gx(x(0)), z0 = gz(y(0));
    stamp((xm, zm) => { const u = (xm - x0) / 3.5, v = (zm - z0) / 3.5;
        if (u > 23 && u < 31 && v > 14 && v < 24) { const d = Math.hypot(u - 26, v - 19); return d < 2.6 ? 'cobblestone' : null; }                    // a dark ring round the Sun Stone
        if (u > 32 && u < 37 && v > 9 && v < 12 || u > 23 && u < 31 && v > 8 && v < 14) return 'bricks_1';                                         // the rack's court, the market
        return null; }); };
exports.dress = ctx => {
    const { C, P, Pm, dec, tree, gx, gz, cx, cz, taken, rnd } = ctx, hu = u => gx(x(u)), hv = v => gz(y(v)), X = hu(PU), Z = hv(PV);
    const p = (k, u, v, o) => P(k, x(u), y(v), o), d = (k, u, v, o) => dec(k, x(u), y(v), o), m = (k, u, v, o) => Pm(k, hu(u), hv(v), o);
    Pm('tn_pyramid', X, Z, { y: -2, sunk: true, face: 180 }); m('tn_ball_court', 15.5, 10, { y: -2, sunk: true, face: 180 }); m('tn_star_tower', 13.5, 28.5, { y: -2, sunk: true, face: 180 });
    HOUSES.forEach(([k, u, v, w, dp, face]) => m('tn_house_' + k, u + w / 2, v + dp / 2, { face, floor: true }));
    m('tn_skull_rack', 34.5, 10.5, { face: 180, floor: true }); m('tn_sun_stone', 26, 19, { face: 180, y: 0.02 });
    m('tn_serpent_head', 30, 15, { face: 270, floor: true }); m('tn_serpent_head', 30, 23, { face: 270, floor: true });
    /* the top: the altar between the shrines, a chacmool before each door, fires; fires on the stair's four upright blocks */
    m('stone_altar', 48, 19, { y: 28, face: 90 }); m('brazier', 45.5, 18.5, { y: 28 }); m('brazier', 45.5, 19.5, { y: 28 }); m('tn_chacmool', 45.5, 15.5, { y: 28, face: 0 }); m('tn_chacmool', 45.5, 22.5, { y: 28, face: 180 });
    m('golden_idol', 48.6, 16.5, { y: 28, face: 270, h: 1.1 }); m('golden_idol', 48.6, 21.5, { y: 28, face: 270, h: 1.1 }); m('cnd_floor_iron', 48.3, 16.15, { y: 28 }); m('cnd_floor_iron', 48.3, 21.85, { y: 28 });
    [[36.77, 17.3], [43.63, 31]].forEach(([u, h]) => [15.5, 22.5].forEach(v => m('brazier', u, v, { y: h })));
    /* fires down the causeways and at the bridges */
    [2, 6, 10, 15, 20].forEach(u => { m('brazier', u + 0.5, 17.22); m('brazier', u + 0.5, 20.78); }); [[31.2, 1.5], [34.8, 1.5], [31.2, 34.5], [34.8, 34.5]].forEach(q => m('brazier', q[0], q[1]));
    m('tn_eagle_statue', 9.5, 16.5, { face: 270, floor: true }); m('tn_eagle_statue', 9.5, 21.5, { face: 270, floor: true }); m('tn_eagle_statue', 23.5, 16.5, { face: 270, floor: true }); m('tn_eagle_statue', 23.5, 21.5, { face: 270, floor: true });
    /* THE PLAZA: the obelisk, the four statues, the altars and the skull piles, as they always stood here */
    p('obelisk', 26, 25, { h: 8 }); p('demon_statue', 24, 14, { face: 90 }); p('demon_statue', 24, 23, { face: 90 }); p('demon_statue', 28, 14, { face: 270 }); p('demon_statue', 28, 23, { face: 270 });
    p('stone_altar', 28, 27, { face: 0 }); d('cnd_clump_5', 28, 28); d('ritual_circle', 26, 28, { y: 0.02 }); p('skull_pile', 24, 27); p('skull_pile', 24, 28); p('skull_pile', 24, 29); p('skull_pile', 32, 12); p('skull_pile', 36, 12); p('sarcophagus', 30, 28, { face: 90 });
    p('signpost', 30, 7, { face: 0 }); p('signpost', 9, 22, { face: 90 }); p('lion_statue', 12, 22, { face: 0 }); p('lion_statue', 14, 22, { face: 0 }); p('park_bench', 28, 7, { face: 180 });
    /* THE MARKET on the plaza's north side */
    [[24, 9], [27, 9], [30, 9], [24, 12], [27, 12]].forEach(([u, v], i) => p('market_stall', u, v, { face: v === 9 ? 180 : 0 }));
    [['woven_baskets', 25, 9], ['greek_amphora', 25, 12], ['meshy_burlap_sack', 26, 9], ['woven_baskets', 28, 12], ['hw_pumpkin', 28, 9], ['hw_pumpkin_3', 28, 9], ['mh_pottery', 26, 12], ['stone_urn', 29, 9], ['mh_sack', 29, 12], ['woven_baskets', 30, 12]].forEach(q => d(q[0], q[1], q[2]));
    p('taiko_drum', 30, 11, { h: 1.4 });
    /* the star tower: the telescope on its lookout, the fire below it */
    m('brass_telescope', 14.5, 29.5, { y: 5 * L, face: 90 }); m('brazier', 10.7, 24.7, { y: 2 * L }); m('brazier', 16.3, 24.7, { y: 2 * L }); m('brazier', 10.7, 32.3, { y: 2 * L }); m('brazier', 16.3, 32.3, { y: 2 * L }); p('campfire', 9, 24); d('folding_chair', 9, 26);
    /* the temple garden south of the stair */
    [[33, 25, 'rf_birch_2', 7], [36, 28, 'palm', 7], [36, 25, 'palm', 6]].forEach(q => tree(x(q[0]), y(q[1]), q[2], q[3])); p('agave', 34, 27); p('agave', 35, 26); [[33, 26], [34, 25], [35, 28], [33, 28], [36, 26], [34, 28]].forEach((q, i) => d(['hp_flameflower', 'fae_flower_small_pink', 'hp_orange_flower', 'woods_healflower', 'hp_purple_flower', 'fern'][i], q[0], q[1]));
    /* the streets: jars, baskets, sacks by the houses */
    [['greek_amphora', 26, 5], ['woven_baskets', 39, 5], ['stone_urn', 42, 5], ['mh_pottery', 46, 5], ['woven_baskets', 49, 5], ['greek_amphora', 53, 5], ['mh_sack', 56, 5], ['greek_amphora', 26, 31], ['woven_baskets', 39, 31], ['stone_urn', 45, 31], ['mh_pottery', 48, 31], ['woven_baskets', 55, 31], ['greek_amphora', 13, 5], ['woven_baskets', 16, 5], ['stone_urn', 17, 25], ['mh_sack', 17, 29]].forEach(q => d(q[0], q[1], q[2]));
    p('sea_chest', 52, 33, { face: 0 }); d('paper_sheet', 52, 32, { y: 0.01 }); p('hand_cart', 47, 31, { face: 60 }); p('brazier', 39, 33); p('brazier', 42, 33); p('brazier', 45, 33); p('brazier', 48, 33);
    /* THE GARDEN ISLETS: corn, squash, flowers, a slim tree on the corner of every other one */
    ISLETS.forEach(([u, v, w, dp], i) => { const kind = i % 4;
        if (!i || i === 11) { p('thatched_hut', u + 1, v + 1, { face: 90 }); }
        for (let b = 0; b < dp; b++) for (let a = 0; a < w; a++) { const U = u + a, V = v + b; if (taken.has(x(U) + ':' + y(V)) || PLANKS.some(q => Math.abs(q[0] - U) + Math.abs(q[1] - V) === 1) || (V === 6 || V === 7) && u === 1) continue;
            if (a === 0 && b === dp - 1 && i % 2) tree(x(U), y(V), 'rf_birch_' + (1 + i % 4), 8 + i % 3);
            else if (kind === 0 && b % 2 === 0) p('corn_row', U, V, { face: 0 }); else if (kind === 1 && a === 1) p('sunflowers', U, V); else if (kind === 2 && (a + b) % 2 === 0) { d('hw_pumpkin' + ['', '_2', '_3', '_4'][(a + b + i) % 4], U, V); d('hw_crop' + ['', '_2', '_3'][a % 3], U, V); }
            else if (kind === 3 && (a + b) % 3 === 0) p('agave', U, V); else d(['fern', 'woods_healflower', 'fae_flower_small_pink', 'hp_flameflower', 'fae_flower_small_blue', 'hp_orange_flower'][(a * 2 + b + i) % 6], U, V); } });
    /* boats on the lake and the canal; reeds; palms on the shore */
    [['dugout_canoe', 4.5, 11.5, 0], ['dugout_canoe', 8.5, 23.5, 5], ['dugout_canoe', 21.6, 11.5, 0], ['dugout_canoe', 22.3, 25.5, 184], ['dugout_canoe', 42.5, 34.8, 95], ['rowboat', 38.5, 1.9, 80], ['meshy_rowboat', 25.5, 2.0, 100], ['rowboat', 28.5, 34.8, 80], ['meshy_rowboat', 59.5, 17.5, 10]].forEach(q => m(q[0], q[1], q[2], { y: -0.12, face: q[3] }));
    [[4, 3], [4, 15], [8, 11], [8, 31], [4, 23], [59, 6], [59, 26]].forEach(q => p('reeds', q[0], q[1], { h: 2 }));
    [2, 10, 14, 23, 27, 31, 34].forEach((v, i) => tree(x(0), y(v), 'palm', 6 + i % 3));
};
exports.people = ctx => { const { native, npc, sayOf, OLD, gx, gz } = ctx;
    native('annunaki', x(26), y(15), 40, sayOf(OLD.temple, 'annunaki')); native('reptilian', x(20), y(15), 250, sayOf(OLD.temple, 'reptilian'));
    npc.push({ x: gx(x(12.5)), z: gz(y(29.5)), y: 5 * L, face: 180, race: 'annunaki', say: sayOf(OLD.temple, 'annunaki', 1) }); };
