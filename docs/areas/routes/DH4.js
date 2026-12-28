/* DH4 THE DESERT HIGHWAY, Giza to the Circus: the places by hand (One World BUILD_PLAN phase 4.2, 2026-11-17). From the retired Highway room
   (bake-desert.js, where the road met the Giza road): its last signpost and two barrels, by the road at the Giza end.
   Squares: the room is 72 x 84; the highway runs north on square x 60 (54 at the end by Giza), west on square x 48, west on row 12.5. */
'use strict';
const K = require('./south-kit.js'), DD = require('./desert-dress.js');
module.exports = { dress(ctx) {
    const { gantry, at } = K;
    /* THE FLYOVER (2026-11-22, mondo: the Badlands Highway "should be the standard for how the rest of the highways get built"; DH4.json `raised`, ow-raised.js):
       the last east to west run (row 12.48) is on ramps (columns 14-23 and 31-40) and a deck 5.5 m up (columns 23-31) over a road on columns 26 and 27 that runs on past the room both ways.
       The leg's straight is too short for an exit (about 30 squares; an exit needs 64), so this is ramps and a deck over a road, to the same standard
       otherwise: barriers, joints, the city's lamps, the telephone line, the city's adverts, mile markers counted on round the Desert Highway. */
    const { cityBoard, poleLine, mileMarker } = K, R = ctx.RAISED, H = R.H;
    ctx.clear(63, 76, 70, 82);
    at(ctx, 'signpost', 65.5, 79.5, { face: 0 }); at(ctx, 'traffic_barrel', 64.6, 81.6, { face: 20 }); at(ctx, 'traffic_barrel', 67.2, 81.2, { face: 80 });
    gantry(ctx, 62, 62, 'N', 'THE CIRCUS · WESTERN TOWN');
    gantry(ctx, 58, 44, 'S', 'GIZA · THE PYRAMIDS');
    gantry(ctx, 32, 10.5, 'W', 'THE CIRCUS', { y: R.hMain(32) });   // (on the ramp now)
    /* THE ROADSIDE */
    poleLine(ctx, 4, 6, 46, { step: 8, ew: true });
    cityBoard(ctx, 17, 23.2, 'E', 'SNAKE EYES CASINO', { lift: 9 }); cityBoard(ctx, 37, 23.2, 'W', 'KABOOM! COLA', { lift: 9 });
    mileMarker(ctx, 65.1, 66, 31); mileMarker(ctx, 65.1, 51, 32); mileMarker(ctx, 53.1, 24, 33);
    [36, 24, 12].forEach((x, k) => { const up = x > R.U0 && x < R.D1; if (up) mileMarker(ctx, x, R.at - R.E / ctx.C, 34 + k, { rot: 90, y: ctx.r2(R.hMain(x) + 0.9) }); else mileMarker(ctx, x, R.at - 5.1, 34 + k, { rot: 90 }); });
    /* ── THE SIGHTS (2026-12-28, the weak-visuals sweep; desert-dress.js) ── */
    DD.begin(ctx);
    /* THE STONE ARCH over the whole highway, thirty-eight metres high: every car and walker between Giza and the Circus goes through it */
    ctx.clear(50, 53, 55, 60); ctx.clear(64, 53, 70, 60); at(ctx, 'hwy_stone_arch', 59.9, 57, { h: 38, face: 0 });
    /* THE HOODOO GARDEN on the bend, and a grand piano in the middle of it */
    ctx.clear(58, 25, 70, 41); DD.patch(ctx, 64.5, 32, 6, 'mars_2');
    DD.hoodoos(ctx, [[60.6, 27, 11, 30], [63.4, 26.2, 16, 100], [67.2, 27.6, 9, 220], [68.8, 31.4, 13, 300], [67.4, 35.8, 7, 60], [69.2, 39.2, 12, 170], [62.2, 30.4, 6, 10]]);
    at(ctx, 'grand_piano', 65, 31.6, { face: 215 }); at(ctx, 'cnd_floor_iron', 65.6, 30.9, {}); at(ctx, 'cnd_floor_iron', 64.2, 31.3, {}); at(ctx, 'cheval_mirror', 66.4, 32.6, { face: 250, h: 2.2 });
    /* THE DEAD FAIRGROUND by the Circus: the wheel, the horses, a string of lights */
    ctx.clear(3, 18, 15, 22); at(ctx, 'ferris_wheel_big', 8, 20.3, { face: 0 });
    [[12.2, 20.2, 60, 0.3], [13.4, 21.4, 200, -0.25], [14.2, 19.6, 330, 0.2]].forEach(q => at(ctx, 'decor_carousel_horse', q[0], q[1], { face: q[2], h: 2, pose: [0, 0, q[3]], mid: 0, y: -0.15 }));
    ctx.clear(30, 18, 34, 22); at(ctx, 'carousel', 32, 20.3, {});
    /* the west field and the north strip */
    ctx.clear(38, 35, 46, 46); DD.patch(ctx, 42, 40, 5, 'mars_2'); at(ctx, 'hwy_stone_arch', 42, 39.4, { h: 13, face: 55 }); DD.hoodoos(ctx, [[45.4, 43.4, 10, 130], [39, 44.6, 7, 260]]);
    ctx.clear(16, 0, 20, 7); at(ctx, 'wdes_canyon_rock', 18, 3.8, { h: 6.5, face: 200 }); ctx.clear(48, 1, 57, 9); DD.patch(ctx, 53, 5, 4.5, 'mars_2'); DD.hoodoos(ctx, [[51, 4, 14, 330], [54.6, 6.4, 8, 90], [56.4, 2.8, 10, 210]]);
    DD.scrub(ctx, { keep: [[63, 75, 71, 83], [2, 17, 15, 23], [63, 30, 67, 34], [50, 53, 70, 61]] });
} };
