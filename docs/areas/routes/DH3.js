/* DH3 THE DESERT HIGHWAY, Area 51 to Giza: the places by hand (One World BUILD_PLAN phase 4.2, 2026-11-17). The design page: "wells and a caravan
   stop on it": THE CARAVAN STOP is here, south of the road in the dunes (plots 7,34 and 8,34): camels, a covered wagon, a tent, a fire ring and the
   well (an idea of Claude's for the page's words, of catalogue pieces).
   Squares: the room is 84 x 48; the highway runs east on row 36, north on square x 48, east on row 12.5. */
'use strict';
const K = require('./south-kit.js'), DD = require('./desert-dress.js');
module.exports = { dress(ctx) {
    const { gantry, at } = K;
    /* THE FLYOVER (2026-11-22, mondo: the Badlands Highway "should be the standard for how the rest of the highways get built"; DH3.json `raised`, ow-raised.js):
       the first east to west run (row 36) is on ramps (columns 16-25 and 33-42) and a deck 5.5 m up (columns 25-33) over a road on columns 28 and 29 that runs on past the room both ways. The caravan stop's east half moved six squares east to let that road through.
       The leg's straight is too short for an exit (about 30 squares; an exit needs 64), so this is ramps and a deck over a road, to the same standard
       otherwise: barriers, joints, the city's lamps, the telephone line, the city's adverts, mile markers counted on round the Desert Highway. */
    const { cityBoard, poleLine, mileMarker } = K, R = ctx.RAISED, H = R.H;
    ctx.clear(13, 41, 40, 46);
    at(ctx, 'covered_wagon', 17.5, 43.6, { face: 90 }); at(ctx, 'camel', 21.4, 42.6, { face: 250 }); at(ctx, 'camel', 23.2, 44.8, { face: 200 }); at(ctx, 'camel', 25.6, 42.4, { face: 300 });
    at(ctx, 'canvas_tent', 35.5, 43.8, { face: 0 }); at(ctx, 'meshy_campfire_ring', 33.2, 44.6, {}); at(ctx, 'ancient_well', 38.4, 42.6, {});
    at(ctx, 'wooden_barrel', 39.2, 44.6, { face: 30 }); at(ctx, 'wooden_bucket', 37.4, 42.0, {}); at(ctx, 'firewood_stack', 36.6, 45.6, { face: 90 });
    gantry(ctx, 22, 38, 'E', 'GIZA · THE PYRAMIDS', { y: R.hMain(22) });   // (on the ramp now)
    /* THE ROADSIDE */
    poleLine(ctx, 27.5, 18, 42, { step: 8, ew: true });
    cityBoard(ctx, 19, 46.9, 'E', 'ICARUS AEROSPACE', { lift: 9 }); cityBoard(ctx, 44, 46.9, 'W', 'PANDORA SHIPPING', { lift: 9 });
    [18, 30, 42].forEach((x, k) => { const up = x > R.U0 && x < R.D1; if (up) mileMarker(ctx, x, R.at + R.E / ctx.C, 25 + k, { rot: 90, y: ctx.r2(R.hMain(x) + 0.9) }); else mileMarker(ctx, x, R.at + 5.1, 25 + k, { rot: 90 }); });
    mileMarker(ctx, 53.1, 24, 28); mileMarker(ctx, 60, 17.6, 29, { rot: 90 }); mileMarker(ctx, 72, 17.6, 30, { rot: 90 });
    gantry(ctx, 70, 10.5, 'W', 'AREA 51 · WESTERN TOWN');
    /* ── THE SIGHTS (2026-12-28, the weak-visuals sweep; desert-dress.js) ── */
    DD.begin(ctx);
    /* THE PINK DINOSAUR north of the road, in front of the ramp: concrete, twelve metres, chipped */
    ctx.clear(34, 28, 42, 31); at(ctx, 'hwy_bronto', 38, 29.6, { face: 270, h: 12 });
    /* THE SLEEPER: the great stone head asleep in the dunes before Giza, sand to its chin */
    ctx.clear(62, 18, 72, 23); at(ctx, 'sleeping_head', 67, 20.9, { face: 350, h: 14, y: -1.6 });
    /* THE OBELISKS, two rows down the last of the road; one is down */
    ctx.clear(69, 5, 83, 8); ctx.clear(73, 18, 83, 20);
    [73.5, 77, 80.5].forEach((x, i) => { at(ctx, 'obelisk', x, 6.4, { h: 9, face: 0 }); at(ctx, 'obelisk', x, 18.8, i === 1 ? { h: 9, face: 20, pose: [0, 0, 1.5], mid: 0, y: 0.75 } : { h: 9, face: 0 }); });
    ctx.clear(39, 1, 45, 7); ctx.clear(55, 1, 61, 7); at(ctx, 'wdes_canyon_rock', 42, 4, { h: 6.5, face: 120 }); at(ctx, 'wdes_canyon_rock', 58, 4, { h: 5.5, face: 290 });
    DD.patch(ctx, 50, 4, 4, 'mars_2'); ctx.clear(47, 1, 53, 7); DD.hoodoos(ctx, [[48.4, 3.2, 12, 40], [51.6, 5, 7.5, 190]]);
    DD.scrub(ctx, { keep: [[12, 40, 41, 47], [61, 18, 83, 23], [34, 27, 42, 32]] });
} };
