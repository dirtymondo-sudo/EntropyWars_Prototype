/* THE CATACOMBS · K (all 6 plots of room `site_prebuilt_vatican_under`: the Loculi, the Crypt, the Font / the Cistern, the Descent, the Warm Wall)
   One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js.
   THE IDEA: the dungeon under the Basilica. THE CRYPT (3.5 m over the galleries; the stair up to the white door behind the altar is in its
   north wall), THE DESCENT ("two flights down and you are level with the dead"), THE LOCULI ("little places": galleries round four blocks
   of graves), THE CISTERN's foot (the rope), THE FONT ("consecrated and cold"), THE WARM WALL (its east wall is Hell's: link `vatican_hell`).
   STANDS TODAY (the first build): the old Catacombs' own pieces on the new plan + four people with their lines.
*/
'use strict';
/* THE BARE INSIDES PASS (2026-12-28): every wall wears its own district's stone, every way has a vault over it, five lights in five colours:
   the Crypt (three naves under oxblood vaults, a dado of bones, the bone chandelier), the Loculi (orange tuff, shelves of the dead along every
   gallery), the Cistern (a tiled dome over green water), the Font (a vault of stars, blue), the Warm Wall (red). New pieces: loculus, bone_wall,
   bone_chandelier (Meshy). The walls' ground, the levels, the ways and the people are as they were. */
const KIT = require('../vatican-kit.js'), V = require('../../../interiors/vaults.js'), r2 = v => Math.round(v * 100) / 100;
Object.assign(KIT.M, {
    ctuff: ['hz_wall_05', 0xffe0c4, { uv: 4, gain: 1.15, glow: 0.05 }], cfoot: ['hz_brick_12', 0xe0c8b0, { uv: 3.5, glow: 0.03 }], ctrim: ['hz_stone_13', 0xf0d8c4, { uv: 3, glow: 0.05 }], cvault: ['hz_brick_12', 0xffe4c8, { uv: 4, gain: 1.2, glow: 0.05 }],
    cochre: ['hz_wall_04', 0xffdcb0, { uv: 5, glow: 0.05 }], cox: ['hz_metal_01', 0xffb8a8, { uv: 5, gain: 1.1, glow: 0.06 }], cteal: ['hz_brick_13', 0xd8f4ec, { uv: 4, gain: 1.2, glow: 0.05 }], cgreen: ['hz_wall_13', 0xd8ecdc, { uv: 5, glow: 0.05 }],
    cstar: ['hz_stone_12', 0x3c58c8, { uv: 5, gain: 1.6, glow: 0.22 }], cpale: ['hz_wall_13', 0xc8d8ff, { uv: 5, glow: 0.05 }], cred: ['hz_brick_05', 0xffc8b0, { uv: 3.5, gain: 1.1, glow: 0.05 }], cember: ['hz_misc_15', 0xff9060, { uv: 4, gain: 1.2, glow: 0.9 }],
    ctile: ['hz_floor_11', 0xffd0b8, { uv: 3.5, glow: 0.04 }], cslab: ['hz_floor_13', 0xffe8d0, { uv: 3.5, glow: 0.04 }], cblue: ['hz_floor_12', 0xb8c8ff, { uv: 3.5, glow: 0.04 }], cmoss: ['hz_floor_14', 0xd8f0dc, { uv: 3.5, glow: 0.04 }],
});
let FACES = [];
const LAMP = (R, x, y, z, color, intensity, dist) => R.at('lamp_light', x, z, { y: r2(y), sunk: true, noBlock: true, light: { color, intensity, dist, y: 0 } });
/* which of the room's places a square belongs to */
const zone = (x, y) => y <= 11 && x <= 11 || (x === 10 || x === 11) && y <= 16 ? 'loc' : y <= 8 && x >= 14 && x <= 22 || y <= 1 ? 'crypt' : y <= 13 && x >= 26 ? (y <= 8 ? 'font' : 'fway') : y >= 14 && x >= 25 && x <= 33 ? 'warm' : y >= 14 && x <= 9 ? 'cis' : y >= 17 ? 'hall' : 'down';
exports.build = R => { const { gx, gz } = R, H = 6.98;
    const S = { loc: { wall: 'ctuff', foot: 'cfoot', trim: 'ctrim', top: H, course: 3.05 }, crypt: { wall: 'cochre', foot: 'cfoot', trim: 'ctrim', top: 10.45, course: 6.45 }, font: { wall: 'cpale', foot: 'cfoot', trim: 'ctrim', top: 10.45, course: 4.4 }, fway: { wall: 'cpale', foot: 'cfoot', trim: 'ctrim', top: H, course: 3.05 },
        warm: { wall: 'cred', foot: 'cfoot', trim: 'ctrim', top: 10.45, course: 4.4 }, cis: { wall: 'cteal', foot: 'cfoot', trim: 'ctrim', top: 10.45, course: 4.4 }, hall: { wall: 'ctuff', foot: 'cfoot', trim: 'ctrim', top: H, course: 3.05 }, down: { wall: 'ctuff', foot: 'cfoot', trim: 'ctrim', top: 10.45 } };
    const faces = FACES = V.faces(R, (x, y) => R.walk(x, y), zone); KIT.look(R, 'catskin', 0, 0, 0, 0, a => V.skin(R, a, faces, S));
    const X = i => gx(i), Z = i => gz(i), rib = (m, step, d) => ({ m, step, d });
    KIT.look(R, 'catvault', 0, 0, 0, 0, a => {
        /* THE GALLERIES: round vaults over every length between two crossings, a flat dark bay with a lamp hole over each crossing */
        [2, 6, 10].forEach(x => [[4, 6], [8, 10]].forEach(([p, q]) => V.barrel(a, 'z', X(x), Z(p), X(x + 2), Z(q), 3.2, 3.2, 'cvault', rib('ctrim', 7, 0.35))));
        [[2, 4], [6, 8]].forEach(([p, q]) => [[4, 6], [8, 10]].forEach(([l, r]) => V.barrel(a, 'x', X(l), Z(p), X(r), Z(q), 3.2, 3.2, 'cvault', rib('ctrim', 7, 0.35))));
        [[4, 6], [8, 10]].forEach(([l, r]) => V.barrel(a, 'x', X(l), Z(10), X(r), Z(11), 3.2, 1.7, 'cvault', rib('ctrim', 7, 0.25)));
        V.barrel(a, 'z', X(10), Z(11), X(12), Z(17), 3.2, 3.2, 'cvault', rib('ctrim', 7, 0.35)); V.barrel(a, 'x', X(12), Z(17), X(25), Z(19), 3.2, 3.2, 'cvault', rib('ctrim', 7.6, 0.35)); V.barrel(a, 'x', X(34), Z(17), X(36), Z(19), 3.2, 3.2, 'cvault', rib('ctrim', 7, 0.35));
        V.barrel(a, 'z', X(28), Z(9), X(30), Z(14), 3.2, 3.2, 'cstar', rib('ctrim', 6, 0.35)); V.barrel(a, 'x', X(34), Z(20), X(36), Z(22), 3.2, 3.2, 'cvault');
        a.flat(gx(7), 6.95, gz(6.5), 35, 31.5, 'cvault', { ds: true }); a.flat(gx(11), 6.95, gz(18), 7, 7, 'cvault', { ds: true });
        /* THE CRYPT: two rows of short columns, three naves */
        const cy = 3.5, sp = 6.75; [4, 7].forEach(z => { [14, 17, 20].forEach(x => V.arch(a, 'z', X(x + 1.5), Z(z), 10.5, cy, 5.35, 1.25, 10.45, 'cochre', { t: 0.8, in: 1, rim: 'ctrim' })); [17, 20].forEach(x => a.col(X(x), cy, Z(z), 0.42, 1.95, 'ctrim')); });
        V.barrel(a, 'x', X(14), Z(2), X(23), Z(4), sp, 3.3, 'cox', rib('ctrim', 10.5, 0.3)); V.barrel(a, 'x', X(14), Z(4), X(23), Z(7), sp, 3.6, 'cox', rib('ctrim', 10.5, 0.35)); V.barrel(a, 'x', X(14), Z(7), X(23), Z(9), sp, 3.3, 'cox', rib('ctrim', 10.5, 0.3));
        a.flat(X(18.5), 3.54, Z(5.5), 31.4, 10, 'ctile'); a.flat(X(19), 3.55, Z(3), 5, 7, 'ctile');
        /* THE FONT + THE WARM WALL: one wide low vault each on heavy ribs */
        V.barrel(a, 'x', X(26), Z(2), X(34), Z(9), 4.6, 5.6, 'cstar', rib('ctrim', 7, 0.6)); V.barrel(a, 'x', X(25), Z(14), X(34), Z(22), 4.6, 5.6, 'cred', rib('ctrim', 7.9, 0.6));
        /* THE CISTERN: a tiled dome */
        a.dome(X(6), 4.6, Z(18), 14.2, 5.7, 'cteal', { seg: 28, rings: 8, ds: true }); a.flat(X(6), 10.3, Z(18), 28, 28, 'cteal', { ds: true });
        [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => a.dome(X(6), 4.55, Z(18), 14, 5.6, 'ctrim', { arc: 3, a0: i * 45 + 21, seg: 2, rings: 8, ds: true }));
        /* the round openings between one place and the next */
        const way = (ax, x, z, w, y, top, sp2, m) => V.arch(a, ax, X(x), Z(z), w * 3.5, y, sp2 || y + 3.2, w * 1.75 - 0.35, top, m || 'ctrim', { t: 0.9, rim: 'ctrim' });
        way('x', 26, 5, 2, 0, 10.45, 3.6, 'cpale'); way('x', 23, 5, 2, 3.5, 10.45, 6.4, 'cochre'); way('z', 18, 9, 2, 3.5, 10.45, 6.4, 'cochre'); way('z', 19, 2, 2, 3.5, 10.45, 6.4, 'cochre'); way('z', 29, 9, 2, 0, 10.45, 3.2, 'cpale'); way('z', 29, 14, 2, 0, 10.45, 3.2, 'cred'); way('x', 25, 18, 2, 0, 10.45, 3.2, 'cred'); way('x', 34, 18, 2, 0, 10.45, 3.2, 'cred'); way('x', 34, 21, 2, 0, 10.45, 3.2, 'cred');
        way('x', 10, 18, 2, 0, 10.45, 3.2, 'cteal'); way('x', 12, 18, 2, 0, 7, 3.2); way('z', 11, 17, 2, 0, 7, 3.2); way('z', 11, 11, 2, 0, 7, 3.2); way('x', 12, 14, 2, 0, 10.45, 3.2, 'ctuff'); way('x', 15, 14, 2, 1.75, 10.45, 5, 'ctuff'); way('z', 18, 12, 2, 1.75, 10.45, 5, 'ctuff');
        /* the crossings' ribs */
        [2, 6, 10].forEach(x => [2, 6].forEach(z => { [[0, 'x'], [2, 'x']].forEach(([d]) => { const nx = x + d; if (R.walk(d ? nx : nx - 1, z)) V.arch(a, 'x', X(nx), Z(z + 1), 7, 0, 3.2, 3.1, 7, 'ctrim', { t: 0.6 }); }); [0, 2].forEach(d => { const nz = z + d; if (R.walk(x, d ? nz : nz - 1)) V.arch(a, 'z', X(x + 1), Z(nz), 7, 0, 3.2, 3.1, 7, 'ctrim', { t: 0.6 }); }); }));
        /* THE WATERS' KERBS: a round stone lip over the ground's cut edge */
        [[30, 5.5, 3.35, 5.1], [6, 18, 6.85, 6.85]].forEach(([cx, cz, rx, rz]) => { const n = 32, path = []; for (let i = 0; i < n; i++) { const t = Math.PI * 2 * i / n; path.push([r2(X(cx) + Math.cos(t) * rx), r2(Z(cz) + Math.sin(t) * rz), r2(Math.cos(t)), r2(Math.sin(t))]); }
            a.sweep(path, [[-0.35, -0.5], [-0.35, 0.16], [0.95, 0.16], [0.95, -0.1]], 'ctrim', { closed: true, ds: true }); a.sweep(path, [[0.95, 0.035], [2.9, 0.035]], cx > 20 ? 'cblue' : 'cmoss', { closed: true, ds: true, uv: 1.75 }); });
        /* the Warm Wall itself: cracks of fire behind an iron grille of stone bars */
        const E = a.wall(X(34), Z(15.5), -1, 0), E2 = a.wall(X(34), Z(19.6), -1, 0); [[E, 9.6], [E2, 3.4]].forEach(([F, L]) => { F.box(0, 0.7, 0.3, L, 3.5, 0.1, 'cember'); const n = Math.round(L / 1.2); for (let i = 0; i <= n; i++) F.box(-L / 2 + i * L / n, 0.6, 0.45, 0.28, 3.7, 0.4, 'cfoot'); F.box(0, 2.2, 0.45, L, 0.25, 0.42, 'cfoot'); F.box(0, 4.1, 0.45, L + 0.3, 0.3, 0.5, 'ctrim', { under: true }); });
        a.flat(X(29.5), 0.04, Z(18), 31, 27.5, 'cslab');
    });
};
exports.dress = ctx => { const { P, dec, at, gx, gz } = ctx, L = (x, y, z, c, i, d) => LAMP(ctx, gx(x), y, gz(z), c, i, d);
    P('stone_altar', 18, 5, { face: 0 }); P('wooden_cross', 18, 3, { face: 0 }); [[15, 3], [21, 3], [15, 7], [21, 7]].forEach(q => P('sarcophagus', q[0], q[1], { face: 90 })); P('cnd_floor_iron', 16, 5); P('cnd_floor_iron', 20, 5); P('confessional_booth', 22, 8, { face: 270 });
    [[2, 2], [11, 2], [2, 10], [11, 10], [6, 6], [7, 3], [3, 7]].forEach(q => P('skull_pile', q[0], q[1])); P('trap_coffin_open', 6, 2, { face: 0 }); P('hw_coffin', 3, 6, { face: 90 }); P('hw_coffin_2', 10, 7, { face: 90 }); P('psxg_coffin', 7, 10, { face: 0 });
    P('brazier', 27, 3); P('brazier', 33, 3); P('lectern', 30, 8, { face: 0 }); P('cnd_floor_iron', 28, 7); P('cnd_floor_iron', 32, 7);
    P('brazier', 26, 15); P('brazier', 26, 21); P('wall_chains', 33, 15); P('skull_pile', 33, 21); P('sarcophagus', 29, 20, { face: 0 });
    P('cnd_clump_5', 3, 16); P('cnd_clump_4', 8, 20); P('wooden_bucket', 8, 16); P('cave_torch', 12, 17); P('cave_torch', 20, 17); P('cave_torch', 16, 12); P('cave_torch', 10, 12);
    /* THE SHELVES OF THE DEAD: one bay a square along the galleries (3.4 x 2.6 m, its face 0.6 m off the wall); bones along the hall, the way down and the Crypt */
    const near = (x, z, r) => ctx.doors.some(d => Math.hypot((d.x || 0) - x, (d.z || 0) - z) < r);
    FACES.forEach(f => { const face = f.nz > 0 ? 180 : f.nz < 0 ? 0 : f.nx > 0 ? 90 : 270; for (let i = 0; i < f.n; i++) { const p = f.F.at(-f.L / 2 + (i + 0.5) * 3.5, 0), x = p[0], z = p[1], put = (k, d, o) => at(k, x + f.nx * d, z + f.nz * d, Object.assign({ face, noBlock: true, floor: true }, o));
        if (f.style === 'loc' && f.y === 0) put('loculus', 0.55, {}); else if (f.style === 'crypt' && z > gz(2)) { put('bone_wall', 0.42, { y: 4.1, sunk: true }); } else if ((f.style === 'hall' && x < gx(25)) || (f.style === 'down' && f.y === 1.75 && z < gz(15) && z > gz(12) - 1)) put('bone_wall', 0.42, { y: r2(f.y + 0.7), sunk: true }); } });
    /* THE CRYPT: the bone chandelier over the altar, candles, coloured glass lit from behind */
    at('bone_chandelier', gx(18.5), gz(5.5), { y: 7.1, h: 2.7, sunk: true, noBlock: true }); [16, 21].forEach(x => at('bone_chandelier', gx(x - 0.5 + (x > 18 ? 1 : 0)), gz(5.5), { y: 7.9, h: 1.7, sunk: true, noBlock: true }));
    L(18.5, 8.3, 5.5, 0xffb060, 2.6, 17); [[15, 3], [22, 3], [15, 8], [22, 8]].forEach(q => L(q[0], 6.2, q[1], 0xff5a48, 1.5, 11));
    /* THE LOCULI: oil light the whole way round, one bay gone green */
    [[3, 3], [7, 3], [11, 3], [3, 7], [7, 7], [11, 7], [3, 10.5], [11, 10.5], [11, 14.5]].forEach((q, i) => { L(q[0], 4.6, q[1], i === 6 ? 0x58ffb0 : 0xffa050, 2.1, 13); });
    [[5, 3.6], [9, 6.4], [5, 7.6], [9, 3.4]].forEach((q, i) => at(i % 2 ? 'cnd_clump_4' : 'cnd_clump_5', gx(q[0]), gz(q[1]) - 1.2 + (i % 2) * 2.4, { noBlock: true }));
    /* one shelf-keeper's television, still on, at the end of the last gallery */
    P('tube_tv', 2, 9, { face: 90, light: { color: 0x58ffb0, intensity: 1.2, dist: 8, y: 0.6 } });
    /* THE HALL + THE DESCENT: torch orange */
    [[14, 18], [18, 18], [22, 18]].forEach(q => L(q[0], 4.6, q[1], 0xff9040, 1.9, 13)); L(18, 5.2, 13.5, 0xff9040, 2.2, 15); L(18, 6.6, 10.5, 0xffb060, 1.4, 11); L(24.5, 6, 5, 0x8098ff, 1.5, 11); L(13.5, 4.2, 14, 0xff9040, 1.3, 10);
    /* THE CISTERN: the light comes up out of the water */
    [[4.8, 17], [7.2, 17], [4.8, 19.2], [7.2, 19.2]].forEach(q => L(q[0], 0.9, q[1], 0x30f0c0, 1.2, 15)); L(6, 6.5, 18, 0x2090a0, 1.8, 18); [[3, 19, 45], [8, 18, 270]].forEach(q => P('hooded_statue', q[0], q[1], { face: q[2] }));
    /* THE FONT: blue under the painted stars; two saints watch the water */
    [[29.6, 4.4], [30.4, 6.6]].forEach(q => L(q[0], 0.9, q[1], 0x60a0ff, 1.3, 15)); L(30, 6.6, 5.5, 0x7060ff, 2.4, 20); at('holy_tapestry', gx(30), gz(2) + 0.45, { face: 180, mount: 1.0, h: 4.4, noBlock: true }); [27.6, 32.4].forEach(x => { at('stained_glass', gx(x), gz(2) + 0.42, { face: 180, mount: 1.1, h: 3.4, noBlock: true }); L(x, 2.6, 2.6, 0x8060ff, 1.2, 8); }); P('vat_saint_cross', 27, 6, { face: 90 }); P('vat_saint_keys', 33, 5, { face: 270 });
    /* THE WARM WALL: red, and hot */
    [[33.2, 15.2], [33.2, 16.6], [33.2, 19.6]].forEach(q => L(q[0], 2.4, q[1], 0xff3a18, 2.6, 17)); L(28, 5.5, 18, 0xff6a30, 1.8, 18); P('hell_skull', 32, 20, { face: 300, h: 2.6 }); at('bone_chandelier', gx(29.5), gz(18), { y: 5.6, h: 3.2, sunk: true, noBlock: true }); L(29.5, 6.9, 18, 0xffa050, 1.8, 15);
};
exports.people = ctx => { const { native, say } = ctx;
    native('priest', 31, 16, 250, say('vatican_catacombs', 'priest', 0, 'female'), { gender: 'female' }); native('ghoul', 9, 3, 180, say('vatican_catacombs', 'ghoul'));
    native('priest', 20, 13, 250, say('vatican_catacombs', 'priest', 0, 'male'), { gender: 'male' }); native('vampire', 16, 8, 0);
};
