/* THE VATICAN · C · THE CLOISTER (3 plots: P01-03 the Cloister, P02-03 the Cistern, P03-03 the Fountain; room `site_prebuilt_vatican_plots`)
   One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js.
   THE IDEA: the quiet south side of the Basilica. THE CLOISTER: an arcade (`k`) round a garth of lawn with a cross of walks. THE CISTERN:
   "consecrated once, then drained, then a rope": the well down to the Catacombs (door `well`, the tool's) in a ring of marble. THE FOUNTAIN:
   the fountain that "runs on consecrated water" in a garden court; the gardener.
   STANDS TODAY (the first build): the arcade's columns, the garth's four pines, the well, the fountain, benches, the gardener.
   NOT YET: the arcade's roof and its back wall, the lanes' walls and gates, flower beds, the gardener's shed ("a gardener's door"). */
'use strict';
const KIT = require('../vatican-kit.js'), r2 = v => Math.round(v * 100) / 100;
exports.build = ctx => { const { gx, gz } = ctx;
    /* THE GARDENER'S SHED: a walk-in lean of 4 x 2 squares at the south of the fountain court */
    ctx.building('shed', [37, 44, 41, 46, 'N'], 3.85, { keyIn: 'wood', floorIn: 'wood_planks' }, () => {}); ctx.ARCH.pop();
    KIT.look(ctx, 'shed', gx(39), gz(45), 180, 0, a => KIT.house(a, 14, 7, 3.85, ctx.BUILT.shed.door.lx, { m: 'ocre', roof: 2.4 }));
};
exports.dress = ctx => { const { P, at, tree, cell, gx, gz, put } = ctx;
    { const B = ctx.BUILT.shed; put(B, 'cot', 5.25, -1.9, { face: 90 }); put(B, 'mh_table', -5.25, -2.1, { face: 0 }); put(B, 'psx_planter_pot_mp_1_empty', -6.3, 0.4, {}); put(B, 'psx_planter_pot_mp_1_full', -6.3, 1.3, {}); put(B, 'home_metal_round_watering_can', -4, -2.9, {}); put(B, 'con_garden_hoe', -1.2, -3.1, { face: 0 }); put(B, 'con_shovel_01', -0.4, -3.1, { face: 0 }); put(B, 'wheelbarrow', 1.75, -1.9, { face: 60 }); put(B, 'wooden_bucket', 0.4, -2.9, {}); put(B, 'cnd_floor_brass', 6.3, 2.2, { light: { color: 0xffd090, intensity: 1, dist: 11, y: 1.4 } }); }

    /* THE CLOISTER: a walk one square wide round the garth, round arches on twin columns, a tiled lean-to, a back wall with windows, the garth in four beds round a font */
    KIT.look(ctx, 'cloister', gx(18.5), gz(41.5), 0, 0, a => { const run = (x, z, nx, nz, n) => { const F = a.wall(x, z, nx, nz), m = (n - 1) / 2;
            for (let i = 0; i < n; i++) { const u = (i - m) * 3.5, way = i === m; F.arch(u, 3.1, 0, 3.5, 2.5, 0.7, [2.7, 0.05], 'ash', { seg: 10 }); if (!way) { F.box(u, 0, 0, 3.5, 0.8, 0.8, 'ash'); F.box(u, 0.8, 0, 3.6, 0.16, 1, 'smo'); } }
            for (let i = 0; i <= n; i++) [-0.24, 0.24].forEach(d => F.col((i - n / 2) * 3.5, 0.8, d, 0.17, 2.35, i % 2 ? 'rose' : 'smo', { seg: 8 })); F.box(0, 5.6, 0, n * 3.5 + 0.9, 0.35, 1.2, 'smo', { under: true });
            const q = F.at(0, -1.75), w = (n + 2) * 3.5; a.P.push({ s: 'roof', form: 'shed', p: [r2(q[0]), 5.95, r2(q[1])], size: [w, 1.6, 4.4], ry: F.ry, key: KIT.M.tile[0], tint: 0xffb080, gain: 2, uv: 3.5, glow: 0.12, under: true, ds: true });
            [-1, 1].forEach(s => { const L = w / 2 - 1.75; F.box(s * (1.75 + L / 2), 0, -3.5, L, 7.6, 0.5, 'ocre'); for (let k = 0; k < Math.floor(L / 3.5); k++) { const e = F.at(s * (3.9 + k * 3.5), -3.22); a.P.push({ s: 'quad', p: [r2(e[0]), 2.2, r2(e[1])], size: [1.2, 2], ry: F.ry, key: 'urban:GlassWindowTall1a-Glow', tint: 0xffd890, gain: 1.2, glow: 0.7, win: 'keep', uv: [1.2, 2] }); } }); F.arch(0, 0, -3.5, 3.5, 7.6, 0.5, [2.4, 2.4], 'ocre', { seg: 10 }); };
        run(0, 12.25, 0, -1, 9); run(0, -12.25, 0, 1, 9); run(-15.75, 0, 1, 0, 7); run(15.75, 0, -1, 0, 7);
        a.flat(0, 0.04, 0, 3.3, 24, 'smo'); a.flat(0, 0.05, 0, 31, 3.3, 'smo'); a.cyl(0, 0, 0, 2.6, 0.35, 'smo', { seg: 16 }); a.cyl(0, 0.35, 0, 0.5, 0.9, 'smo', { seg: 10 }); a.cyl(0, 1.25, 0, 0.7, 0.35, 'rose', { r2: 1.5, seg: 16 }); });
    [[14, 38], [22, 38], [14, 44], [22, 44]].forEach(q => P('cypress_tree', q[0], q[1])); [[16, 39], [20, 39], [16, 43], [20, 43]].forEach((q, i) => P('rose_bed', q[0], q[1], { face: i % 2 ? 0 : 90 })); P('iron_garden_bench', 16, 40, { face: 180 }); P('iron_garden_bench', 20, 42, { face: 0 });
    /* THE CISTERN's little round temple: eight columns on their own squares round the well, a drum, a dome */
    const TS = [[29, 39], [31, 39], [28, 40], [32, 40], [28, 42], [32, 42], [29, 43], [31, 43]]; TS.forEach(q => KIT.block(ctx, q[0], q[1], 1, 1, 0, 5));   // (2 and 1 squares off the middle both ways: 7.8 m, a true ring)
    KIT.look(ctx, 'tempietto', gx(30.5), gz(41.5), 0, 0, a => { TS.forEach(q => a.col((q[0] - 30) * 3.5, 0, (q[1] - 41) * 3.5, 0.5, 6, 'smo', { seg: 12 }));
        a.cyl(0, 6, 0, 8.6, 0.7, 'smo', { ri: 6.9, seg: 32 }); a.cyl(0, 6.7, 0, 8.4, 0.7, 'dent', { ri: 6.9, seg: 32, uv: [1.6, 0.7] }); a.cyl(0, 7.4, 0, 9.1, 0.35, 'smo', { ri: 5.2, seg: 32 }); a.cyl(0, 7.75, 0, 5.8, 2.6, 'ash', { ri: 5.4, seg: 24 }); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; a.wall(Math.cos(t) * 5.75, Math.sin(t) * 5.75, Math.cos(t), Math.sin(t)).quad(0, 8.1, 0.06, 1.3, 1.8, 'glass'); } a.cyl(0, 10.35, 0, 6.2, 0.4, 'smo', { ri: 5.3, seg: 24 });
        a.dome(0, 10.75, 0, 5.8, 5.4, 'lead', { seg: 24, rings: 8, ds: true }); for (let i = 0; i < 8; i++) a.dome(0, 10.75, 0, 5.92, 5.5, 'smo', { arc: 6, a0: i * 45 + 19.5, seg: 6, rings: 8, ds: true }); a.cyl(0, 16.1, 0, 0.9, 0.4, 'smo', { seg: 10 }); a.cyl(0, 16.5, 0, 0.6, 1.4, 'gold', { r2: 0, seg: 8 }); });
    P('brazier', 27, 38); P('brazier', 34, 38); P('park_bench', 27, 44, { face: 0 }); P('stone_urn', 33, 44); P('wooden_cross', 30, 38, { face: 180 });
    at('fountain', gx(42.5), gz(41.5), { h: 5 }); [[38, 38], [46, 38], [44, 45], [46, 45]].forEach(q => tree(q[0], q[1], 'pine', 8));
    P('park_bench', 40, 39, { face: 135 }); P('park_bench', 45, 44, { face: 315 }); P('angel_statue', 38, 42, { face: 45 }); P('angel_statue', 46, 40, { face: 225 });
};
exports.people = ctx => { const { native, say } = ctx;
    native('priest', 40, 43, 45, say('vatican_courtyard', 'priest', 0, 'male'), { gender: 'male' });   // the gardener
    native('priest', 19, 40, 180, null, { gender: 'female' }); native('gargoyle', 31, 44, 0);
};
