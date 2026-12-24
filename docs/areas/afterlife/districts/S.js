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
exports.colonnade = ctx => { const { gx, gz } = ctx, N = 17;
    [[14, -1], [34, 1]].forEach(([cy, sg]) => { const cx = gx(60), cz = gz(cy), path = []; for (let i = 0; i <= 48; i++) { const t = Math.PI * i / 48 * (sg < 0 ? 1 : 1) + (sg < 0 ? Math.PI : 0); path.push([r2(Math.cos(t)), r2(Math.sin(t)), Math.round(Math.cos(t) * 1e4) / 1e4, Math.round(Math.sin(t) * 1e4) / 1e4]); path[i][0] = path[i][2]; path[i][1] = path[i][3]; }
        const I = 30.4, O = 42.4, H = 10.6;
        KIT.look(ctx, 'colonnade' + (sg < 0 ? 'N' : 'S'), cx, cz, 0, 0, a => {
            for (let i = 0; i < N; i++) { const t = Math.PI * i / (N - 1) + (sg < 0 ? Math.PI : 0), c = Math.cos(t), s = Math.sin(t); [31.4, 33.6, 39.2, 41.4].forEach(r => a.col(c * r, 0, s * r, 0.78, H, 'smo', { seg: 10 })); }
            a.sweep('o', [[I, H], [I, H + 0.8], [I + 0.2, H + 0.8], [I + 0.2, H + 1.5], [I - 0.5, H + 1.7], [I - 0.5, H + 2.2], [O + 0.3, H + 2.2], [O + 0.3, H + 1.7], [O - 0.2, H + 1.5], [O - 0.2, H + 0.8], [O, H + 0.8], [O, H]].map(q => [q[0] - 1, q[1]]), 'smo', { ud: 36 });
            a.sweep('o', [[O - 1, H], [I - 1, H]], 'coff', { ud: 36, tint: 0xf0e0c0, gain: 1.7, uv: 3.5 });
            a.sweep('o', [[I - 0.2, H + 2.2], [I - 0.2, H + 3.3], [I + 0.3, H + 3.3], [I + 0.3, H + 2.2]].map(q => [q[0] - 1, q[1]]), 'ash', { ud: 32 });
            a.sweep('o', [[I + 0.3, H + 2.25], [36, H + 4.2], [O - 0.2, H + 2.25]].map(q => [q[0] - 1, q[1]]), 'tile', { ud: 36 });
            for (let i = 0; i < N; i++) { const t = Math.PI * i / (N - 1) + (sg < 0 ? Math.PI : 0); a.box(Math.cos(t) * (I + 0.05), H + 2.2, Math.sin(t) * (I + 0.05), 1.3, 1.8, 1.3, 'smo', { ry: r2(-t * 180 / Math.PI) }); }
            [-1, 1].forEach(e => { const F = a.wall(e * 36.4, 0, 0, -sg); [-5, -2, 2, 5].forEach(u => F.col(u, 0, 1, 0.78, H, 'smo', { seg: 12 })); F.box(0, H, 0.6, 13, 1.5, 2.6, 'smo', { under: true }); F.box(0, H + 1.5, 0.8, 13.8, 0.7, 3.2, 'dent', { under: true, uv: [1.6, 0.7] }); F.gable(0, H + 2.2, 0.8, 14.4, 3, 3.2, 'smo', { keyEnd: KIT.M.ash[0] }); });
        }).paths = { o: path };
        for (let i = 0; i < N; i++) { const t = Math.PI * i / (N - 1) + (sg < 0 ? Math.PI : 0); ctx.at(['god_statue', 'hooded_statue', 'angel_statue'][i % 3], cx + Math.cos(t) * (I + 0.05), cz + Math.sin(t) * (I + 0.05), { y: H + 4, h: 3, face: Math.round((sg < 0 ? 180 : 0) + 0), noBlock: true }); }
    });
    /* the oval's paving: travertine spokes from the obelisk, a ring round it, a border along the arcs */
    KIT.look(ctx, 'paving', gx(60), gz(24), 0, 0, a => { for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, L = Math.abs(Math.sin(t)) > 0.9 ? 24 : 34; a.box(Math.cos(t) * (8 + L / 2), -0.03, Math.sin(t) * (8 + L / 2), L, 0.07, i % 2 ? 0.6 : 1.3, 'smo', { ry: r2(t * 180 / Math.PI), sides: false }); }
        [[8, 1.2], [20, 0.8], [30, 0.8]].forEach(q => a.cyl(0, -0.03, 0, q[0] + q[1], 0.07, 'smo', { ri: q[0], seg: 48 })); });
};
exports.dress = ctx => { const { P, at, dec, cell, gx, gz, W, H } = ctx;
    /* THE COLONNADE: a column on every other `k` square of the arcs' inner and outer rows (the row between them is the walk) */
    exports.colonnade(ctx);
    at('fountain', gx(60), gz(13), { h: 4.6 }); at('fountain', gx(60), gz(35), { h: 4.6 });
    [[52, 20], [52, 27], [57, 20], [57, 27], [63, 20], [63, 27], [68, 20], [68, 27]].forEach(q => P('iron_lamp_post', q[0], q[1]));
    [[55, 14], [65, 14], [55, 33], [65, 33]].forEach((q, i) => P('iron_garden_bench', q[0], q[1], { face: i < 2 ? 180 : 0 }));
    [[49, 2], [69, 4], [49, 45], [69, 43]].forEach(q => P('angel_statue', q[0], q[1]));
};
exports.people = ctx => { const { native, say } = ctx;
    native('priest', 56, 22, 90, say('vatican_courtyard', 'priest', 0, 'female'), { gender: 'female' });
    native('gargoyle', 69, 22, 270); native('priest', 62, 30, 0, null, { gender: 'male' }); native('gargoyle', 53, 6, 135);
};
