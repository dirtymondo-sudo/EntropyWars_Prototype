/* R12 THE STONE PATH: THE RUIN ON THE LAKE (2026-11-29, mondo: three screenshots, "the third one would be somewhere in camelot or maybe some ruins ...
   bring these images to life inside the game ... so that when it comes time to make cutscenes, these locations are already in the game and ready").
   His picture: an ivy-grown ruin of blue-grey stone (a square tower, a wall with a dark round-headed doorway, open arches over it), big skulls lying on
   its ledges, a wood in red, orange and gold falling to a blue lake, and A BLACK CUBE hanging over the water with its shadow under it.
   Where: the meadow west of the path, in the room's two south-west plots (the path itself is not touched). Everything is made of the game's own pieces:
     THE LAKE     a `pool` row, waded, in the south-west plot's meadow (the lone scarecrow and its pumpkins moved four squares south, to its shore)
     THE RUIN     `arch` rows in Came A Lot's own stone sheet (`castle_wall`) tinted blue-grey, ivy = the hedge sheet in patches (the city's ivy); it stands
                  on whole squares on the lake's east shore, facing east: a 2 x 2 tower, a five-square wall with the doorway in its middle square (you
                  walk through it into the roofless court and out onto the shore), a pier with a skull on it. Ghost walls give the walker its stone
     THE SKULLS   the game's `skull` at four times its size, on the gallery, the pier and the ground
     THE WOOD     the painted trees in autumn colours (`maple`, `autumn_amber`, `autumn_gold`, `autumn_gold_tall`) with spruce among them, round the
                  lake and on the land past the west line
     THE CUBE     `black_cube` flat over the lake's middle, its shadow on the water
   THE CUTSCENE'S VIEW: stand at squares (19.5, 23.5) and look west-south-west: the ruin on the left, the wood on the right, the lake and the cube between.
   Squares: the room is 36 x 36; x east, y south. */
'use strict';
const K = require('./south-kit.js');
module.exports = {
    dress(ctx) {
        const { mx, mz } = K, r2 = ctx.r2, X = s => mx(ctx, s), Z = s => mz(ctx, s), rnd = ctx.rnd;
        /* the lone scarecrow and its pumpkins move to the south shore (nothing of the kit's place is lost) */
        ctx.props.forEach(p => { if (/^hw_(scarecrow|pumpkin)/.test(p.key) && p.x < X(8) && p.z > Z(28) && p.z < Z(31.5)) p.z = r2(p.z + 14); });
        ctx.clear(1, 17, 10, 31); ctx.clear(11, 22, 17, 31);
        /* THE LAKE */
        const LX = X(5.5), LZ = Z(24.5), g0 = ctx.hAt(5.5, 24.5);
        ctx.feat({ k: 'pool', x: LX, z: LZ, r: 15.5, rz: 21, y: -0.3, depth: 1.0, key: 'water', bank: 2.0 });
        for (let y = 18; y <= 31; y++) for (let x = 1; x <= 10; x++) ctx.taken.add(x + ':' + y);
        [[2, 17], [9, 17.6], [10.6, 21], [10.7, 29], [8.5, 31.6], [2.2, 31.5], [5, 17.3], [10.9, 25]].forEach(([x, y], i) => ctx.props.push({ key: i % 3 === 2 ? 'lake_rock' : 'reeds', x: r2(X(x)), z: r2(Z(y)), face: (i * 71) % 360 }));
        /* THE CUBE over the water */
        ctx.props.push({ key: 'black_cube', x: LX, z: LZ, y: r2(Math.max(1, g0) + 13), size: 8, halo: 0.5, shade: 13.1, spin: 1.2, bob: 0.4, floor: false });
        /* THE RUIN: the row's front (+z) faces east; its own x runs north. A point of its frame (lx, lz) stands at room (CX + lz, CZ - lx) */
        const CX = X(14.5), CZ = Z(27), ST = 'marble_light', S1 = 0x8aa4ea, S2 = 0x7088cc, S3 = 0xa8c0ff, IVY = 'calm_hedge', P = [];
        const box = (x, y, z, w, h, d, key, tint, q) => P.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], key, tint, uv: 2.2 }, q || {}));
        const ivy = (x, y, z, w, h, d) => P.push({ s: 'dome', p: [r2(x), r2(y), r2(z)], r: r2(Math.max(0.3, w * 0.62)), h: r2(h), rz: r2(Math.max(0.3, d * 0.62)), seg: 7, rings: 3, key: IVY, tint: [0x9be860, 0x7fd24a, 0xb4f070][Math.floor(rnd() * 3)], uv: 1.6 });   // a leaf clump: a low round mound against the stone
        /* ivy down a face that looks out along +z at `zf`: a ragged fall of leaf patches from `top`, between x0 and x1 */
        const fall = (x0, x1, top, low, zf, n) => { for (let i = 0; i < n; i++) { const w = 1.0 + rnd() * 2.0, h = 0.5 + rnd() * 0.9, x = x0 + rnd() * (x1 - x0), t = rnd(), y = top - (top - low) * t * t - h; ivy(x, Math.max(0, y), zf, w, h, 0.7 + rnd() * 0.5); } };
        const fallX = (z0, z1, top, low, xf, n, sgn) => { for (let i = 0; i < n; i++) { const w = 1.0 + rnd() * 2.0, h = 0.5 + rnd() * 0.9, z = z0 + rnd() * (z1 - z0), t = rnd(), y = top - (top - low) * t * t - h; ivy(xf, Math.max(0, y), z, 0.7 + rnd() * 0.5, h, w); } };
        box(0, 0, -4.2, 21, 0.14, 10.5, 'cobblestone', 0x8a98a8, { uv: 3.5, sides: false });                                   // the court's flagstones, behind the wall
        box(0, 0, 2.6, 6, 0.3, 2.4, ST, S3); box(0, 0.3, 2.0, 4.6, 0.3, 1.4, ST, S3);                                             // two steps up to the doorway
        /* the tower: 7 x 7 m, 14 m, its top broken */
        box(-10.5, 0, -1.75, 7, 14, 7, ST, S1); box(-10.5, 5.6, -1.75, 7.4, 0.5, 7.4, ST, S3); box(-10.5, 0, -1.75, 7.5, 0.9, 7.5, ST, S2);
        box(-12.2, 14, -1.75, 3.6, 2.2, 7, ST, S1); box(-9.4, 14, -3.4, 2.2, 1.1, 3.7, ST, S2); box(-12.9, 16.2, -3.0, 2.2, 0.9, 3.4, ST, S2);
        box(-10.5, 8.2, 1.78, 1.0, 2.4, 0.1, 'obsidian', 0x10141e); box(-10.5, 2.0, 1.78, 0.8, 1.6, 0.1, 'obsidian', 0x10141e);   // its two slits
        /* the wall: a doorway in its middle square, a dark way through; carved panels beside it */
        P.push({ s: 'archw', p: [0, 0, 0.7], size: [17.5, 5.6, 1.4], hole: [3.0, 2.7, 0], key: ST, tint: S1, uv: 2.2, keyIn: ST, tintIn: 0x39445e, rim: [0.5, 0.14], keyRim: ST, tintRim: S3, faces: 'fb', top: true, ends: true });
        box(0, 5.6, 0, 17.9, 0.45, 1.8, ST, S3);
        for (const x of [-3.1, 3.1]) { box(x, 0.9, 0.72, 1.2, 1.9, 0.1, ST, S2); box(x, 1.3, 0.76, 0.7, 1.1, 0.08, ST, 0x55648a); }
        /* the gallery over it: two whole arches and the stub of a third */
        P.push({ s: 'archw', p: [-4.4, 6.05, 0.5], size: [5.6, 5.0, 1.0], hole: [2.8, 2.0, 0], key: ST, tint: S1, uv: 2.2, rim: [0.35, 0.1], keyRim: ST, tintRim: S3, faces: 'fb', top: true, ends: true });
        P.push({ s: 'archw', p: [1.2, 6.05, 0.5], size: [5.6, 4.4, 1.0], hole: [2.8, 2.0, 0], key: ST, tint: S1, uv: 2.2, rim: [0.35, 0.1], keyRim: ST, tintRim: S3, faces: 'fb', top: true, ends: true });
        box(5.0, 6.05, 0, 1.6, 3.4, 1.0, ST, S2); box(5.7, 6.05, 0, 1.0, 1.6, 1.0, ST, S1); box(7.6, 6.05, 0, 1.6, 0.9, 1.0, ST, S2);
        /* the broken wall at the north end, and the pier in front */
        box(12.25, 0, -3.5, 1.2, 2.6, 10.5, ST, S1); box(12.25, 2.6, -5.6, 1.2, 1.3, 4.2, ST, S2); box(12.25, 2.6, -0.4, 1.2, 0.6, 2.0, ST, S2);
        box(-5.25, 0, 7, 1.7, 2.4, 1.7, ST, S1); box(-5.25, 2.4, 7, 2.0, 0.3, 2.0, ST, S3);
        /* THE IVY: down the tower's east and north faces, over the wall's top, on the pier */
        fall(-13.8, -7.2, 16, 1.5, 1.75, 34); fallX(-5.0, 1.5, 15, 3, -7.0, 22, 1); fall(-8.6, 8.6, 11.2, 3.2, 1.4, 30); fall(-8.6, 8.6, 6.1, 0.4, 1.4, 16);
        fall(-6.1, -4.4, 2.9, 0.2, 7.85, 5); fallX(-5.0, 1.0, 3.9, 0.2, 12.85, 7, 1);
        for (let i = 0; i < 9; i++) ivy(-8 + rnd() * 16, 0, 1.6 + rnd() * 2.2, 0.9 + rnd() * 1.2, 0.3, 0.9 + rnd());                  // and creeping over the ground at its foot
        ctx.feat({ k: 'arch', id: 'ow:r12:ruin', x: CX, z: CZ, rot: 270, parts: P });
        const R = (lx, lz) => [r2(CX + lz), r2(CZ - lx)], gy = ctx.hAt(14.5, 27);
        const wall = (a, b, t, h) => ctx.feat({ k: 'wall', x0: a[0], z0: a[1], x1: b[0], z1: b[1], t, h, ghost: true, rail: false });
        wall(R(-8.75, 0.7), R(-1.75, 0.7), 1.4, 5.6); wall(R(1.75, 0.7), R(8.75, 0.7), 1.4, 5.6);                                     // the wall, either side of the doorway
        wall(R(-14, -1.75), R(-7, -1.75), 7, 14); wall(R(12.25, -8.75), R(12.25, 1.75), 1.2, 2.6); wall(R(-6.1, 7), R(-4.4, 7), 1.7, 2.4);
        for (let y = 23; y <= 30; y++) for (let x = 11; x <= 16; x++) ctx.taken.add(x + ':' + y);
        /* THE SKULLS (the game's skull, four times its size): on the gallery's ledge, on the pier, two on the ground by the steps */
        const skull = (lx, lz, up, face, h) => { const q = R(lx, lz); ctx.props.push(Object.assign({ key: 'skull', x: q[0], z: q[1], h: h || 0.95, face }, up > 0.9 ? { y: r2(gy + up), floor: false } : { y: r2(up) })); };
        skull(-7.4, 1.0, 6.08, 100, 1.0); skull(-5.25, 7, 2.72, 70, 1.05); skull(2.6, 3.6, 0.02, 60, 0.9); skull(-2.9, 4.4, 0.02, 120, 0.85);
        /* THE WOOD: autumn round the water. [square x, square y] rows; a tall one now and then, a spruce among them */
        const AUT = ['autumn_red', 'autumn_amber', 'autumn_gold', 'autumn_amber', 'maple', 'autumn_gold_tall', 'autumn_red', 'autumn_gold', 'autumn_amber', 'rf_fir_2'];
        let n = 0;
        const plant = (x, y, i, h) => { const kind = AUT[i % AUT.length]; const hh = r2(h || (kind === 'autumn_gold_tall' ? 11 : 6.5 + rnd() * 3.5)); ctx.feat({ k: 'tree', x: r2(X(x)), z: r2(Z(y)), kind, h: hh, r: 0.7 }); if (x >= 0) ctx.taken.add(Math.floor(x) + ':' + Math.floor(y)); };
        [[1.5, 16.5], [3.5, 15.6], [5.6, 16.4], [10.4, 17.2], [12.5, 18.4], [11.6, 20.2], [13.6, 20.6], [15.5, 19.4], [17.6, 20.4], [16.4, 17.6], [14.2, 16.6], [18.6, 18.2],     // the north shore and the right of the view
         [1.4, 32.6], [3.4, 33.4], [7.6, 32.8], [9.6, 33.6], [11.5, 32.4], [13.4, 33.2], [15.5, 32.2], [17.4, 31.0], [18.4, 28.6], [18.6, 33.4],                                 // the south shore, behind the tower
         [-1.2, 18], [-2.6, 20.6], [-1.4, 23], [-3.4, 24.6], [-1.6, 26.6], [-2.8, 29], [-1.2, 31], [-4.6, 21.6], [-5.2, 27.4], [-4.2, 31.6], [-6.6, 24], [-2.2, 15.4], [-3.6, 33.6],   // past the west line: the far bank
         [-7.6, 19.4], [-8.2, 29.6], [-9.6, 24.6]].forEach(([x, y]) => plant(x, y, n++, x < 0 ? 9 + rnd() * 5 : 0));
    },
};
