/* L3 THE TRAIL, THE SNOWLINE TO THE TREE LINE: THE CUBE OVER THE VALLEY (2026-11-29, mondo: three screenshots, "the second one would be somewhere in the
   mountains or desert ... bring these images to life inside the game ... so that when it comes time to make cutscenes, these locations are already in
   the game and ready"). His picture: an old engraving of a green mountain valley between tan crags, a great peak behind, and A HUGE BLACK CUBE hanging
   on one corner in the air over the valley.
   Where: the trail's foothill plot (the second from the top), on the west side of the path, where the land past the room's line is the map's own river
   meadow under the alpine slopes and the snow peaks. A short footpath leaves the trail to a ledge between two stands of crags:
     THE CRAGS    the game's six boulders (`edge_rock_sand_*` tan on the left, `edge_rock_gran_*` grey on the right) stood tall, as the tree kinds they are
     THE LEDGE    three small pines on a low sandstone shelf, a bench that looks out
     THE CUBE     `black_cube` on its corner, 34 m on an edge, 60 m up, 130 m past the west line; it turns very slowly
     THE PEAK     one far massif behind it (data.js HQ_VISTAS.rooms.site_ow_l3)
   THE CUTSCENE'S VIEW: stand at squares (3.5, 17.5) and look west and a little north, a little up.
   Squares: the room is 12 x 60; x east, y south; the foothill plot is rows 12..23. */
'use strict';
const K = require('./south-kit.js');
module.exports = {
    views: [{ side: 'w', at: -43.75, w: 20, fan: 0.45 }],   // THE VIEW CUT: no tree of the land between the ledge and the cube
    plan(ctx) { for (let x = 2; x <= 4; x++) for (let y = 17; y <= 18; y++) ctx.path(x, y); },   // the footpath off the trail to the ledge
    dress(ctx) {
        const { mx, mz } = K, r2 = ctx.r2, X = s => mx(ctx, s), Z = s => mz(ctx, s), rnd = ctx.rnd;
        ctx.clear(0, 12, 3, 23);
        const rock = (x, y, kind, h) => { ctx.feat({ k: 'tree', x: r2(X(x)), z: r2(Z(y)), kind, h, r: Math.max(0.8, r2(h * 0.16)) }); if (x >= 0 && y >= 0) ctx.taken.add(Math.floor(x) + ':' + Math.floor(y)); };
        /* the left stand (south): tan sandstone, the tallest spire nearest the view */
        [[0.5, 21.2, 'edge_rock_sand_b', 7], [1.5, 22.2, 'edge_rock_sand_a', 4], [0.4, 23.2, 'edge_rock_sand_b', 9], [2.4, 23.3, 'edge_rock_sand_c', 2.4], [2.5, 21.6, 'edge_rock_sand_c', 1.6],
         [-1.6, 22.4, 'edge_rock_sand_b', 11], [-3.4, 23.6, 'edge_rock_sand_a', 8], [-4.6, 22, 'edge_rock_sand_b', 6]].forEach(q => rock(...q));
        /* the right stand (north): grey granite, higher, a wall of it */
        [[0.5, 13.6, 'edge_rock_gran_b', 8], [1.5, 12.7, 'edge_rock_gran_a', 5], [0.4, 12.2, 'edge_rock_gran_b', 10], [2.5, 13.5, 'edge_rock_gran_c', 2.2], [2.5, 12.4, 'edge_rock_gran_c', 1.6],
         [-1.6, 12.8, 'edge_rock_gran_b', 12], [-3.6, 11.6, 'edge_rock_gran_a', 9], [-4.8, 13.2, 'edge_rock_gran_b', 6]].forEach(q => rock(...q));
        /* THE LEDGE between them: a low shelf at the line, three small pines on it, loose stones, the bench */
        [[0.4, 15.4, 'edge_rock_sand_c', 1.1], [0.4, 19.7, 'edge_rock_sand_c', 1.2]].forEach(q => rock(...q));
        [[-1.4, 19.6, 3.6], [-2.6, 20.2, 4.8], [-1.6, 15.2, 3.2]].forEach(([x, y, h]) => ctx.feat({ k: 'tree', x: r2(X(x)), z: r2(Z(y)), kind: 'pine', h, r: 0.6 }));
        ctx.P('park_bench', 1, 17, { face: 270 }); ctx.dec('psxg_rock_2', 2, 16); ctx.dec('psxg_rock_1', 2, 19); ctx.dec('wild_flowers', 3, 16); ctx.dec('wild_flowers', 3, 19);
        ctx.P('trail_sign', 5, 17, { face: 90 });
        /* THE CUBE, out over the valley */
        ctx.props.push({ key: 'black_cube', x: r2(X(0) - 150), z: r2(Z(17.5)), y: 58, size: 34, tilt: 'corner', spin: 0.8, bob: 1.2, halo: 0.12, floor: false });
        /* ── THE SCENES (2026-12-28, wood-kit.js; squares: 12 x 60, the path runs up the middle; the cube's view west of rows 15 to 20 stays open) ── */
        const S = require('./wood-kit.js')(ctx); S.bushes();
        const R = S.caps(3, 36, ['violet', 'blue'], 1); S.lanterns(R, 6); S.parlour(8, 48, 'violet'); S.stones(9, 28, 'blue'); S.geode(2, 24, 'violet'); S.geode(8, 6, null);
        [[8, 53, 'violet', 90], [3, 48, 'blue', 90], [9, 42, 'pink', 90], [8, 34, 'blue', 90], [3, 30, 'violet', 90], [8, 22, 'gold', 90]].forEach(q => S.drift(q[0], q[1], { mix: q[2], n: 78, len: 16, wid: 3.6, a: q[3] }));
        S.verges({ mix: ['violet', 'blue', 'pink'], gap: 11, off: 1 });
    },
};
