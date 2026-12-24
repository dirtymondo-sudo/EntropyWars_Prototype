/* THE VATICAN · P · THE PALACE (3 plots: P01-00 the Observatory, P02-00 the Archive, P03-00 the Courtyard; room `site_prebuilt_vatican_plots`)
   One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js.
   THE IDEA: the palace north of the Basilica. THE OBSERVATORY is a mount of two tiers (5.25 m and 10.5 m) climbed by the Dome Stair's two
   flights; the telescope on top is the way up to Heaven (link `observatory_stair`, the tool's). THE ARCHIVE is one walk-in hall (squares
   25-35 x 2-9, its door south): the stacks, the index desk; the Vatican's bay door stands on the lane before it. THE COURTYARD is an arcade
   (`k`) round a cobbled yard, the Terrace on its north side (1.75 m up) and the Pilgrim Stair's gate in the wall behind it (link
   `vatican_olympus`, the tool's).
   STANDS TODAY (the first build): the mount + its rails, columns and braziers on top; the Archive's hall with its stacks; the arcade.
   NOT YET: the observatory's dome, the Archive's gallery + reading tables + windows, the Terrace's balustrade and statues, the palace front. */
'use strict';
const KIT = require('../vatican-kit.js'), r2 = v => Math.round(v * 100) / 100;
exports.build = ctx => { const { gx, gz, rail, building, U } = ctx;
    rail(gx(14), gz(3), gx(20), gz(3), 10.5); rail(gx(14), gz(3), gx(14), gz(7), 10.5); rail(gx(20), gz(3), gx(20), gz(7), 10.5); rail(gx(14), gz(7), gx(16), gz(7), 10.5); rail(gx(18), gz(7), gx(20), gz(7), 10.5);
    rail(gx(13), gz(2), gx(21), gz(2), 5.25); rail(gx(13), gz(2), gx(13), gz(11), 5.25); rail(gx(13), gz(11), gx(21), gz(11), 5.25); rail(gx(21), gz(2), gx(21), gz(5), 5.25); rail(gx(21), gz(7), gx(21), gz(11), 5.25);
    building('archive', [25, 2, 36, 10, 'S'], 10.5, { keyIn: 'wood', floorIn: 'wood_planks', door: 11 }, () => {}); ctx.ARCH.pop();
    /* THE PALACE FRONT: a rusticated ground storey of round arches, a noble floor of pedimented windows, a loggia over it, the great cornice, a tiled roof */
    KIT.look(ctx, 'palace', gx(30.5), gz(6), 0, 0, a => { const W = 38.5, D = 28, H = 19, door = ctx.BUILT.archive.door.lx;
        [[0, D / 2, 0, 1, W], [0, -D / 2, 0, -1, W], [W / 2, 0, 1, 0, D], [-W / 2, 0, -1, 0, D]].forEach((q, k) => { const F = a.wall(q[0], q[1], q[2], q[3]), L = q[4], n = Math.round(L / 3.5), bw = L / n, front = k === 0;
            for (let i = 0; i < n; i++) { const u = -L / 2 + (i + 0.5) * bw, isD = front && Math.abs(u - door) < 1.2;
                F.arch(u, 0, 0.35, bw, 5.6, 0.75, isD ? [2.3, 3.1] : [2.1, 3.1], 'rust', { seg: 8 }); if (!isD) { F.box(u, 0, 0.12, bw, 1.1, 0.4, 'smo'); F.quad(u, 1.1, 0.12, 2.2, 3.2, 'glass'); } else F.quad(u, 2.7, 0.1, 2.3, 1.7, 'warm');
                F.win(u, 7.2, 1.5, 3.1, i % 2 ? 'g' : 'f'); F.arch(u, 12.6, 0.2, bw, 4.6, 0.5, [2.3, 2.6], 'ocre', { seg: 8 }); F.quad(u, 12.6, 0.02, 2.3, 3.8, 'dark'); F.bal(u, 12.6, 0.15, 2.3, 9); }
            F.box(0, 0, -0.1, L, 5.6, 0.2, 'rust'); F.box(0, 5.6, 0.45, L + 1.2, 0.5, 1.1, 'smo', { under: true }); F.box(0, 6.1, 0, L, 6.2, 0.6, 'ocre'); F.box(0, 12.1, 0.35, L + 0.9, 0.5, 0.9, 'smo', { under: true });
            for (let i = 0; i <= n; i++) F.box(-L / 2 + i * bw, 12.6, 0.3, 0.6, 4.6, 0.6, 'smo'); [-1, 1].forEach(s => { for (let y = 0; y < 12; y += 1) F.box(s * (L / 2 - 0.5), 0.1 + y, 0.4, y % 2 ? 1.5 : 1.1, 0.9, 0.8, 'smo'); }); F.cor(0, 17.1, L + 0.6, 1); });
        a.roof('hip', 0, H + 0.3, 0, W + 2.6, 4.4, D + 2.6, 'tile');
        const F = a.wall(0, D / 2, 0, 1); F.col(door - 1.9, 0, 1.2, 0.42, 5, 'rose', { seg: 10 }); F.col(door + 1.9, 0, 1.2, 0.42, 5, 'rose', { seg: 10 }); F.box(door, 5, 1.1, 5.4, 0.7, 1.8, 'smo', { under: true }); F.sign('ARCHIVVM', door, 5.05, 2.02, 4, 0.6, '#5a4a34', '#efe6d2'); F.bal(door, 5.7, 1.7, 5.2, 9);
    });
    /* THE OBSERVATORY: the mount wears stone (blind arches between piers), four arches carry the dome, its slit open to the north-east sky */
    const clad = (id, x0, y0, x1, y1, h0, h1) => KIT.look(ctx, id, gx((x0 + x1) / 2), gz((y0 + y1) / 2), 0, h0, a => { const W = (x1 - x0) * 3.5, D = (y1 - y0) * 3.5, H = h1 - h0; [[0, D / 2, 0, 1, W, 'S'], [0, -D / 2, 0, -1, W, 'N'], [W / 2, 0, 1, 0, D, 'E'], [-W / 2, 0, -1, 0, D, 'W']].forEach(q => { const F = a.wall(q[0], q[1], q[2], q[3]), n = Math.round(q[4] / 3.5); for (let i = 0; i < n; i++) { const u = -q[4] / 2 + (i + 0.5) * 3.5; if (id === 'mount1' && q[5] === 'E' && i >= n - 6 && i < n - 4) continue; if (id === 'mount2' && q[5] === 'S' && i >= 2 && i < 4) continue; F.arch(u, 0, 0.25, 3.5, H, 0.6, [2.3, H - 2.6], 'rust', { seg: 8, ends: true }); F.quad(u, 0, 0.42, 2.4, H - 1, 'ocre'); F.box(u, H - 0.45, 0.4, 3.6, 0.45, 0.95, 'smo', { under: true }); } }); });
    clad('mount1', 13, 2, 21, 11, 0, 5.25); clad('mount2', 14, 3, 20, 7, 5.25, 10.5);
    KIT.look(ctx, 'observatory', gx(17), gz(5), 0, 10.5, a => { const S = 7; [[0, S, 0, 1], [0, -S, 0, -1], [S, 0, 1, 0], [-S, 0, -1, 0]].forEach(q => { const F = a.wall(q[0], q[1], q[2], q[3]); F.arch(0, 0, -0.6, 14, 8.6, 1.2, [7, 3.9], 'ash', { seg: 14 }); [-5.2, 5.2].forEach(u => { F.pil(u, 0, 1.1, 8.6); }); F.cor(0, 8.4, 14.4, 0.8); });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(q => a.box(q[0] * 5.25, 0, q[1] * 5.25, 3.3, 8.6, 3.3, 'ash')); a.cyl(0, 10.3, 0, 7, 2.6, 'smo', { ri: 6.5, seg: 28 }); a.cyl(0, 12.9, 0, 7.4, 0.5, 'dent', { ri: 6.5, seg: 28, uv: [1, 0.5] });
        a.dome(0, 13.4, 0, 6.9, 7.2, 'lead', { arc: 316, a0: -23, seg: 28, rings: 10, ds: true }); for (let i = 0; i < 9; i++) a.dome(0, 13.4, 0, 7.05, 7.35, 'gold', { arc: 3, a0: 293 - i * 39.5 + 0, seg: 6, rings: 10, ds: true }); a.cyl(0, 20.5, 0, 0.8, 0.9, 'gold', { r2: 0, seg: 10 });
        const t = -45 * Math.PI / 180; for (let k = 0; k < 6; k++) { const d = 1.5 + k * 1.25; a.cyl(Math.cos(t) * d * 0.8, 12.9 + k * 0.95, Math.sin(t) * d * 0.8, 0.75 - k * 0.05, 1.25, 'gold', { seg: 10 }); } });
    /* THE COURTYARD's arcade: round arches on slim columns on three sides, a tiled lean-to */
    KIT.look(ctx, 'courtarcade', gx(42), gz(8), 0, 0, a => { const run = (x, z, nx, nz, n, skip) => { const F = a.wall(x, z, nx, nz); for (let i = 0; i < n; i++) { const u = (i + 0.5 - n / 2) * 3.5; F.arch(u, 3.6, 0, 3.5, 2.6, 0.6, [2.8, 0.05], 'ocre', { seg: 10, rim: [0.25, 0.1], tintRim: 0xffffff }); } for (let i = 0; i <= n; i++) F.col((i - n / 2) * 3.5, 0, 0, 0.3, 3.65, 'smo', { seg: 8 }); F.box(0, 6.2, 0, n * 3.5 + 0.8, 0.35, 1, 'smo', { under: true }); const q = F.at(0, -1.75); a.P.push({ s: 'roof', form: 'shed', p: [r2(q[0]), 6.5, r2(q[1])], size: [n * 3.5 + 0.8, 1.5, 4.2], ry: F.ry, key: KIT.M.tile[0], tint: 0xffb080, gain: 2, uv: 3.5, glow: 0.12, under: true, ds: true }); };
        run(0, 7, 0, -1, 8); run(-14, 0, 1, 0, 4); run(14, 0, -1, 0, 4); });
};
exports.dress = ctx => { const { P, put, BUILT, cell, W, H } = ctx;
    [].forEach(q => P('greek_column', q[0], q[1], { h: 5 })); P('brazier', 15, 5); P('brazier', 19, 5); P('lectern', 18, 4, { face: 270 }); P('angel_statue', 16, 3, { face: 180 });
    const B = BUILT.archive;   // the hall: 38.5 m wide (x), 28 m deep (z, the door at +z)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { if (c === 3 || c === 4) continue; put(B, r % 2 ? 'library_shelf' : 'library_shelf_full', -15.75 + c * 4.5, -11 + r * 5.25, { face: 0 }); }
    put(B, 'conference_table', 0, 2, { face: 0 }); put(B, 'lectern', 0, 8, { face: 0 }); put(B, 'cnd_floor_brass', -3, 9); put(B, 'cnd_floor_brass', 3, 9); put(B, 'library_chandelier', 0, 0, { y: 7.2 });
    P('angel_statue', 38, 2, { face: 180 }); P('angel_statue', 45, 2, { face: 180 }); P('brazier', 40, 2); P('brazier', 44, 2); P('park_bench', 39, 8, { face: 90 }); P('park_bench', 45, 8, { face: 270 });
};
exports.people = ctx => { const { native, say, npc, BUILT } = ctx, B = BUILT.archive;
    native('watcher', 18, 6, 300, say('vatican_observatory', 'watcher'));
    native('priest', 42, 8, 180, say('vatican_courtyard', 'priest', 0, 'female'), { gender: 'female' });
    [['male', 4, 6, 270], ['female', -6, -4, 90]].forEach(q => { const p = B.at(q[1], q[2]); npc.push({ x: p[0], z: p[1], face: q[3], race: 'priest', gender: q[0], say: say('vatican_library', 'priest', 0, q[0]) }); });
};
