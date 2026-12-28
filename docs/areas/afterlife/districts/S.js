/* THE VATICAN · S · THE SQUARE (8 plots: columns 4-5 of room `site_prebuilt_vatican_plots`, sx 48-71)
   One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js.
   THE IDEA: the oval of marble before the Basilica: two arcs of columns round its north and south ends (the plan's `k` squares), the obelisk
   in the middle (its plinth: squares 59-60 x 23-24), a fountain north and south (the two basins), the gate in the east wall.
   STANDS TODAY (the first build): the columns, the obelisk, the two fountains, the closed gate, lamp posts, benches, four people.
   NOT YET: the colonnade's roof and the 140 figures on it, paving bands (the oval's spokes), the gate's own house, flags, pilgrims' barriers.
   The gate: Disaster City's Civic Center gate is on the other side (owner side). It is CLOSED: no link, a note on the board. */
'use strict';
const KIT = require('../vatican-kit.js'), r2 = v => Math.round(v * 100) / 100;
exports.build = ctx => { const { gx, gz, wall, look } = ctx;
    KIT.cityWall(ctx);
    /* THE GATEHOUSE: a walk-in guard house of 4 x 2 squares inside the east gate, its door on the way out */
    ctx.building('gatehouse', [67, 20, 71, 22, 'S'], 4.9, { keyIn: 'marble_light' }, () => {}); ctx.ARCH.pop();
    KIT.look(ctx, 'gatehouse', gx(69), gz(21), 0, 0, a => { KIT.house(a, 14, 7, 4.9, ctx.BUILT.gatehouse.door.lx, { m: 'ash', roof: 2.6 }); a.P.push({ s: 'quad', flat: true, p: [0, 0.07, 0], size: [13.3, 6.3], key: 'wood_planks', uv: 3.5 }); });
    /* THE GATE IS OPEN (2026-11-17, One World: the River Road, route R1, goes out of it over the Tiber; was shut, a ghost wall) */
    /* THE OBELISK: a needle of red granite on a marble pedestal, a gilt cross on its tip (the catalogue's `obelisk` is a black monolith with eyes: not this one) */
    look('obelisk', gx(60), gz(24), 0, 0.9, a => { a.box(0, 0, 0, 4.4, 1.2, 4.4, 'hz_wall_01', 0xffffff); a.box(0, 1.2, 0, 3.2, 3, 3.2, 'hz_wall_01', 0xffffff); a.box(0, 4.2, 0, 3.8, 0.5, 3.8, 'hz_wall_01', 0xffffff);
        a.cyl(0, 4.7, 0, 1.75, 19, 'hz_stone_13', 0xffb8a4, { r2: 1.15, seg: 4, a0: 45, glow: 0.35 }); a.cyl(0, 23.7, 0, 1.15, 1.6, 'hz_stone_13', 0xffb8a4, { r2: 0, seg: 4, a0: 45, glow: 0.35 });
        a.box(0, 25.3, 0, 0.14, 1.5, 0.14, 'gold'); a.box(0, 26.2, 0, 0.9, 0.14, 0.14, 'gold'); });
    look('gate', gx(71.5), gz(24), 0, 0, a => {
        for (let i = -1; i <= 1; i += 2) { a.box(-1.85, 0, i * 3.25, 3.3, 6.4, 0.3, 'urban:MetalCorrugated1a', 0x3a2f22);   // the two bronze leaves, swung in against the jambs
            a.box(-1.85, 0.4, i * 3.03, 2.6, 5.4, 0.12, 'gold', 0x8a6a2a); }
        a.box(0, 6.4, 0, 3.6, 2.4, 7.6, 'marble_light', 0xe2d6bc); a.roof('gable', 0, 8.8, 0, 7.6, 2, 3.6, 'marble_light', 0xd9cdb2, { ry: 90 });
    });
};
/* THE COLONNADE: two round arcs under one tiled roof. The roof is a true curve; the columns stand in pairs, each pair on ONE whole square (the squares nearest two
   circles, 9 and 11.4 squares from the arc's middle, mirrored east to west), so a fight on the grid finds free squares and taken ones, never half. The walk runs between. */
const pairSquares = (R, sg) => { const cy = sg < 0 ? 14 : 34, out = [], seen = new Set();
    for (let i = 1; i <= 8; i++) { const t = Math.PI * i / 16; [9.05, 11.35].forEach(r => { let best = null;
            for (let X = 48; X < 60; X++) for (let k = 0; k < 13; k++) { const dx = 60 - (X + 0.5), dy = k + 0.5, rr = Math.hypot(dx, dy), da = Math.abs(Math.atan2(dy, dx) - t) * r, e = Math.abs(rr - r) * 2.2 + da; if (!best || e < best.e) best = { e, X, k }; }
            const y = sg < 0 ? cy - 1 - best.k : cy + best.k; [best.X, 119 - best.X].forEach(x => { const id = x + ':' + y; if (seen.has(id) || !R.walk(x, y)) return; seen.add(id); out.push([x, y]); }); }); }
    return out; };
exports.colonnade = ctx => { const { gx, gz, mx, mz } = ctx, N = 17, SAINTS = ['vat_saint_keys', 'vat_saint_cross', 'vat_saint_sword'];
    [[14, -1], [34, 1]].forEach(([cy, sg]) => { const cx = gx(60), cz = gz(cy), path = []; for (let i = 0; i <= 40; i++) { const t = Math.PI * i / 40 + (sg < 0 ? Math.PI : 0), c = Math.round(Math.cos(t) * 1e4) / 1e4, s = Math.round(Math.sin(t) * 1e4) / 1e4; path.push([c, s, c, s]); }
        const I = 30, O = 42.6, H = 10.6, sq = pairSquares(ctx, sg);
        KIT.look(ctx, 'colonnade' + (sg < 0 ? 'N' : 'S'), cx, cz, 0, 0, a => {
            sq.forEach(q => { const x = mx(q[0]) - cx, z = mz(q[1]) - cz, l = Math.hypot(x, z), c = x / l, s = z / l; [-0.86, 0.86].forEach(d => a.col(x + c * d, 0, z + s * d, 0.58, H, 'smo', { seg: 10 })); });
            a.sweep('o', [[I, H], [I, H + 0.8], [I + 0.2, H + 0.8], [I + 0.2, H + 1.5], [I - 0.5, H + 1.7], [I - 0.5, H + 2.2], [O + 0.3, H + 2.2], [O + 0.3, H + 1.7], [O - 0.2, H + 1.5], [O - 0.2, H + 0.8], [O, H + 0.8], [O, H]].map(q => [q[0] - 1, q[1]]), 'smo', { ud: 36 });
            a.sweep('o', [[O - 1, H], [I - 1, H]], 'coff', { ud: 36, tint: 0xf0e0c0, gain: 1.7, uv: 3.5 });
            a.sweep('o', [[I - 0.2, H + 2.2], [I - 0.2, H + 3.3], [I + 0.3, H + 3.3], [I + 0.3, H + 2.2]].map(q => [q[0] - 1, q[1]]), 'ash', { ud: 32 });
            a.sweep('o', [[I + 0.3, H + 2.25], [36, H + 4.2], [O - 0.2, H + 2.25]].map(q => [q[0] - 1, q[1]]), 'tile', { ud: 36 });
            for (let i = 1; i < N - 1; i++) { const t = Math.PI * i / (N - 1) + (sg < 0 ? Math.PI : 0); a.box(Math.cos(t) * (I + 0.05), H + 2.2, Math.sin(t) * (I + 0.05), 1.7, 1.8, 1.7, 'smo', { ry: r2(-t * 180 / Math.PI) }); }
            /* the four ends: a temple front on two pairs, a way in two squares wide between them */
            [-1, 1].forEach(e => { const F = a.wall(e * 35, 0, 0, -sg); [-5.25, 5.25].forEach(u => [-0.86, 0.86].forEach(d => F.col(u + d, 0, 1.75, 0.62, H, 'smo', { seg: 12 }))); F.box(0, H, 1.2, 14.2, 1.5, 3.4, 'smo', { under: true }); F.box(0, H + 1.5, 1.4, 15, 0.7, 4, 'dent', { under: true, uv: [1.6, 0.7] }); F.gable(0, H + 2.2, 1.4, 15.4, 3, 4, 'smo', { keyEnd: KIT.M.ash[0] }); });
        }).paths = { o: path };
        const front = sg < 0 ? 14 : 33; [48, 51, 68, 71].forEach(x => { if (ctx.walk(x, front)) sq.push([x, front]); });
        sq.forEach(q => KIT.block(ctx, q[0], q[1], 1, 1, 0, 6));
        for (let i = 1; i < N - 1; i++) { const t = Math.PI * i / (N - 1) + (sg < 0 ? Math.PI : 0); ctx.at(SAINTS[i % 3], cx + Math.cos(t) * (I + 0.05), cz + Math.sin(t) * (I + 0.05), { y: H + 4, h: 3.2, face: Math.round(((180 - (t * 180 / Math.PI + 90)) % 360 + 540) % 360) % 360, noBlock: true }); }
    });
    /* the oval's paving: travertine spokes from the obelisk, a ring round it, a border along the arcs */
    KIT.look(ctx, 'paving', gx(60), gz(24), 0, 0, a => { for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, L = Math.abs(Math.sin(t)) > 0.9 ? 24 : i === 1 || i === 15 ? 17 : 34; a.box(Math.cos(t) * (8 + L / 2), -0.03, Math.sin(t) * (8 + L / 2), L, 0.07, i % 2 ? 0.6 : 1.3, 'smo', { ry: r2(t * 180 / Math.PI), sides: false }); }
        [[8, 1.2], [20, 0.8], [30, 0.8]].forEach(q => a.cyl(0, -0.03, 0, q[0] + q[1], 0.07, 'smo', { ri: q[0], seg: 48 })); });
};
exports.dress = ctx => { const { P, at, dec, cell, gx, gz, mx, mz, W, H } = ctx;
    /* THE COLONNADE: a column on every other `k` square of the arcs' inner and outer rows (the row between them is the walk) */
    exports.colonnade(ctx);
    at('fountain', gx(60), gz(13), { h: 4.6 }); at('fountain', gx(60), gz(35), { h: 4.6 });
    [[52, 20], [52, 27], [57, 20], [57, 27], [63, 20], [63, 27], [66, 19], [66, 28]].forEach(q => P('iron_lamp_post', q[0], q[1]));
    [[55, 14], [65, 14], [55, 33], [65, 33]].forEach((q, i) => P('iron_garden_bench', q[0], q[1], { face: i < 2 ? 180 : 0 }));
    [[49, 2], [69, 4], [49, 45], [69, 43]].forEach(q => P('angel_statue', q[0], q[1]));
    /* THE GATEHOUSE's inside (squares 67-70 x 20-21): a table, the keys, a cot */
    const B = ctx.BUILT.gatehouse; ctx.put(B, 'cot', 5.25, -1.9, { face: 90 }); ctx.put(B, 'mh_table', -5.25, -1.75, { face: 0 }); ctx.put(B, 'mh_stool', -5.25, -0.75, {}); ctx.put(B, 'key_rack', -2, -3.2, { y: 1.5, floor: true, face: 0 }); ctx.put(B, 'mh_crate', 1.75, -2.2, { face: 10 }); ctx.put(B, 'cnd_floor_brass', -6.3, 2.2); ctx.put(B, 'vat_crest', 1.75, -3.2, { y: 1.35, h: 1.6, face: 180, floor: true, noBlock: true });
    /* THE BARE EDGES (12-28): its walls were white and empty: the guard's painting over the cot, a locker, a kettle's corner, a rug, a lamp */
    ctx.put(B, 'mh_carpet_3_woven', 0, 0); ctx.put(B, 'painting_seascape', 5.25, -3.36, { y: 1.5, floor: true, face: 180 }); ctx.put(B, 'west_bookcase', 3.6, -3.1, { face: 0 }); ctx.put(B, 'wingback_chair', 6, 1.6, { face: 300 }); ctx.put(B, 'marble_bust', -6.3, 0.4, { face: 90 }); ctx.put(B, 'home_floor_lamp_02', 6.4, 0.2);
    at('vat_crest', gx(69) + B.door.lx, gz(22) + 0.5, { y: 3.15, h: 1.45, face: 180, noBlock: true });
    /* THE FOUR CORNERS: a row of pilgrims' stalls (north-west), the flags (north-east), a small fountain and its benches (south-west), the great bell in its frame (south-east) */
    [48, 50, 52].forEach(x => P('market_stall', x, 2, { face: 180 })); at('woven_baskets', gx(50), gz(4) - 0.6, {}); at('woven_baskets', gx(53) + 0.4, gz(3), {});
    [67, 70].forEach(x => { at('flag_pole', gx(x), mz(2), { face: 180 }); ctx.take(x - 1, 2); ctx.take(x, 2); });
    P('fountain', 51, 45, { h: 2.2 }); P('iron_garden_bench', 53, 45, { face: 270 }); P('stone_urn', 48, 44, { h: 1.4 });
    KIT.look(ctx, 'bellframe2', mx(69), mz(45), 0, 0, a => { [-1, 1].forEach(s => { a.box(s * 3.5, 0, 0, 3, 0.8, 3, 'rust'); a.box(s * 3.5, 0.8, 0, 2.2, 3.7, 2.2, 'ash'); a.box(s * 3.5, 4.5, 0, 2.7, 0.4, 2.7, 'smo', { under: true }); }); a.wall(0, 0, 0, 1).arch(0, 4.9, 0, 9.4, 2.6, 2.2, [4.4, 0.05], 'ash', { seg: 10, ends: true, top: true }); a.box(0, 7.5, 0, 10, 0.5, 2.9, 'smo', { under: true }); a.roof('gable', 0, 8, 0, 10.2, 1.9, 3.1, 'tile'); a.box(0, 0, 0, 3.4, 0.35, 3.2, 'smo'); });
    at('vat_great_bell', mx(69), mz(45), { y: 0.4, h: 4, noBlock: true }); KIT.block(ctx, 68, 45, 1, 1, 0, 5); KIT.block(ctx, 70, 45, 1, 1, 0, 5); KIT.block(ctx, 69, 45, 1, 1, 0, 1.2);
};
exports.people = ctx => { const { native, say } = ctx;
    native('priest', 56, 22, 90, say('vatican_courtyard', 'priest', 0, 'female'), { gender: 'female' });
    native('gargoyle', 66, 21, 270); native('priest', 62, 30, 0, null, { gender: 'male' }); native('gargoyle', 53, 6, 135);
};
