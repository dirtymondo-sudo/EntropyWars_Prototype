/* DISASTER CITY, THE FLORIDA PACK ON THE BEACH (2026-11-30, mondo: "i have this beach pack to dress the beach and shores ... utilize this asset pack
   along with whats already there").
   Read by docs/disaster-city/spread.js as its last step, after the Harbour (so by `node bake-disaster-city.js`). It works on the FINISHED room, in the
   room's own metres (the Shore, the open sand under the avenue's end and Bayside's beach lie in three different frames before the spread: here they
   are one beach). Notes: docs/notes/areas-complexes.md "THE BEACH, THE FLORIDA PACK"; the pieces: docs/notes/models-assets.md "THE PSX FLORIDA
   BEACHFRONT PACK" (data.js HQ_CATALOGUE_ALL `fl_*`). `DC_NO_FLORIDA=1` = the beach without it.

   WHAT IT DOES. It ADDS, and swaps a few like for like; nothing of the beach is taken away:
     1. THE SHORE (z -250 .. -86): three more sunbathing sets (the pack's umbrella + its canvas loungers) between the ones that stand there, boards
        lying on the sand by the surf hut, balls, a flamingo ring adrift.
     2. THE SEA BREEZE SAND (z -84 .. -44, the 42 m of open sand the spread left between the Shore and the mole: nothing stood on it): the pack's
        show piece. A beach club's two rows of sunshades (the pack's coral umbrella turn about with the game's own `pool_umbrella`, each with its own
        loungers), THE CABANA at the back of the sand (the pink hotel wall, its window pieces and round corners, a terrazzo floor, a drawn flat roof;
        open to the sea) with a pink paved sun terrace before it (the pool deck, the pool loungers), a row of the pack's short palms along the back,
        a lifeguard's chair, coolers, towels, balls, boards, flamingo rings in the shallows.
     3. BAYSIDE'S BEACH (z 12 .. 88): every second sunbathing set is the pack's (the umbrella and the two loungers, at the same squares); balls, a
        board and towels on the sand, two flamingo rings off it. The lounger that lay inside the south lifeguard's chair is gone.
     4. THE FLORIDA HYDRANTS: `HYDRANTS` below.

   HOW A PIECE STANDS (three-renderer.js: a model's front, +z, looks north at face 0, east at 90, south at 180, west at 270):
     fl_beach_lounger   long along its x, the raised head at -x: face 180 = the feet to the east (the sea)
     fl_pool_lounger    long along its z, the head at -z: face 90 = the feet to the east
     fl_hotel_wall_*    the pink outside is +z: face 270 = the outside to the west
     a flat slab        0.2 m thick: `y: -0.18` lays it in the sand as paving (the sand must be level there)
     afloat             `y: -1.95, hover` (the city's sea stands at -1.45; a thing that is not a `float` prop rides it as sea - 0.5 + hover) */
'use strict';
const r3 = v => Math.round(v * 1000) / 1000;
const SEA_Y = -1.95;

/* ── 2. THE SEA BREEZE SAND ── */
/* the club's rows: [x, z, 'fl' | 'pool'] an umbrella; its two loungers lie 1.15 m either side, feet to the sea */
const CLUB = [
    [337.75, -78.75, 'fl'], [337.75, -71.75, 'pool'], [337.75, -64.75, 'fl'], [337.75, -57.75, 'pool'], [337.75, -50.75, 'fl'],
    [327.25, -75.25, 'fl'], [327.25, -68.25, 'fl'], [327.25, -61.25, 'fl'], [327.25, -54.25, 'fl'],
];
/* THE CABANA: the back wall on x = CAB.x (its pink face to the boardwalk), 6 m long; the side walls 4 m; open to the sea */
const CAB = { x: 300, z: -64.75 };
/* the pack's short palms along the back of the sand, and two by the cabana */
const PALMS = [[294.2, -80.6, 20], [294.6, -73.4, 140], [294.1, -56.2, 250], [294.7, -49.3, 75], [299.2, -70.6, 310], [299.4, -58.7, 190]];

/* ── 1. THE SHORE ── */
const SHORE_SETS = [[327.25, -124.25], [341.25, -103.25], [316.75, -99.75]];

/* ── 3. BAYSIDE: the sets that become the pack's (the umbrella's place in the room) ── */
const BAY_SWAP = [[302.75, 47.25], [292.25, 54.25], [299.25, 82.25]];

/* ── 4. THE FLORIDA HYDRANTS (x, z): the sea front's yellow hydrants; the city's own red ones stay where they are ── */
const HYDRANTS = [[266.7, 19.25], [266.7, 43.75], [266.7, 82.25]];   // (Bayside: the coast road's east kerb, 0.7 m in on the boardwalk's planks)

function lay(ctx) {
    const { room, T, count } = ctx, props = room.props, c = { props: 0, swapped: 0, removed: 0, rows: 0 };
    const add = (key, x, z, face, o) => { props.push(Object.assign({ key, x: r3(x), z: r3(z), face: ((Math.round(face || 0) % 360) + 360) % 360 }, o || {})); c.props++; };
    const near = (p, x, z, d) => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d;
    /* a sunbathing set: the umbrella on its square, a lounger either side of the pole, the feet to the sea */
    const set = (x, z, kind, turn) => {
        if (kind === 'fl') { add('fl_beach_umbrella', x, z, turn || 0); add('fl_beach_lounger', x + 0.25, z - 1.15, 180 + (turn || 0)); add('fl_beach_lounger', x + 0.25, z + 1.15, 180 - (turn || 0)); }
        else { add('pool_umbrella', x, z, 0); add('pool_lounger', x + 0.2, z - 1.25, 90); add('pool_lounger', x + 0.2, z + 1.25, 90); } };

    /* 1. THE SHORE */
    SHORE_SETS.forEach((q, i) => set(q[0], q[1], 'fl', [8, -6, 4][i]));
    add('fl_surfboard_short', 303.6, -152.4, 35); add('fl_surfboard_short', 305.1, -150.9, 62);                   // boards down on the sand by the surf hut's rack
    add('fl_beach_ball', 329.6, -122.3, 0); add('fl_beach_ball', 318.9, -101.6, 40); add('fl_beach_ball', 300.4, -230.3, 0);
    add('fl_surfboard_short', 343.4, -105.9, 110);
    add('fl_pool_float_flamingo', 366.4, -128.1, 250, { y: SEA_Y, hover: 0.5 });                                    // a flamingo ring adrift off the lifeguard's chair
    add('fl_pool_float_flamingo', 331.2, -238.6, 200, { noBlock: true });                                                             // and one left on the sand by the north umbrella

    /* 2. THE SEA BREEZE SAND */
    CLUB.forEach((q, i) => set(q[0], q[1], q[2], q[2] === 'fl' ? [6, 0, -8, 4, -5, 9, -4, 7, 0][i] : 0));
    add('lifeguard_chair', 346.5, -64.75, 90);
    add('beach_cooler', 339.3, -66.9, 20); add('beach_cooler', 328.9, -57.6, 300); add('beach_towel', 332.4, -78.2, 80, { y: 0.04 }); add('beach_towel', 332.8, -52.1, 100, { y: 0.04 }); add('beach_towel', 343.2, -73.6, 95, { y: 0.04 });
    add('fl_beach_ball', 331.9, -65.6, 0); add('fl_beach_ball', 342.6, -55.2, 30); add('fl_beach_ball', 320.3, -72.4, 60);
    add('fl_surfboard_short', 345.2, -80.1, 75); add('fl_surfboard_short', 346.1, -78.9, 98); add('fl_surfboard_short', 344.1, -48.9, 290);
    add('surfboard_long', 321.6, -79.9, 200); add('surfboard_fish', 322.5, -80.4, 160);                           // the game's own boards stood up in the sand beside the pack's lying ones
    add('fl_pool_float_flamingo', 349.1, -58.4, 250, { noBlock: true }); add('fl_pool_float_flamingo', 364.2, -70.3, 110, { y: SEA_Y, hover: 0.5 }); add('fl_pool_float_flamingo', 367.9, -55.8, 300, { y: SEA_Y, hover: 0.52 });
    add('beach_swim_ring', 365.6, -62.1, 0, { y: SEA_Y, hover: 0.53 }); add('fl_beach_ball', 362.9, -76.4, 0, { y: SEA_Y, hover: 0.58 });
    PALMS.forEach(q => add('fl_palm_christmas', q[0], q[1], q[2]));
    /* THE CABANA */
    { const X = CAB.x, Z = CAB.z, D = 2, FLUSH = -0.18, OUT = 0.24;   // (OUT: a window piece's box holds its eyebrow, so its middle lies 0.24 m outside the wall's)
      [-D, 0, D].forEach((dz, i) => add(i === 1 ? 'fl_hotel_wall_pink' : 'fl_hotel_wall_window', X - (i === 1 ? 0 : OUT), Z + dz, 270));          // the back wall: a window, plain, a window
      [1.1, 3.1].forEach((dx, i) => { add(i ? 'fl_hotel_wall_window' : 'fl_hotel_wall_pink', X + dx, Z - 3.1 - (i ? OUT : 0), 0); add(i ? 'fl_hotel_wall_window' : 'fl_hotel_wall_pink', X + dx, Z + 3.1 + (i ? OUT : 0), 180); });   // the two sides: plain, then a window by the open front
      add('fl_hotel_corner_round', X, Z - 3.1, 270); add('fl_hotel_corner_round', X, Z + 3.1, 180);                                               // the round corners at the back
      [1.1, 3.1].forEach(dx => [-D, 0, D].forEach(dz => add('fl_hotel_floor_terrazzo', X + dx, Z + dz, 0, { y: FLUSH })));                        // the terrazzo floor
      [5.1, 7.1].forEach(dx => [-D, 0, D].forEach(dz => add('fl_pool_deck_pink', X + dx, Z + dz, 0, { y: FLUSH })));                              // the sun terrace before it
      /* the flat roof and its two front posts (drawn: the sampler has no roof piece): the hotel's cream cornice colour on the painted sheet */
      T.features.push({ k: 'arch', id: 'dc:seabreeze-cabana:arch', x: r3(X + 2.1), z: Z, rot: 0, parts: [
          { s: 'box', p: [0.08, 2.98, 0], size: [4.86, 0.22, 6.9], key: 'urban:MetalCorrugatedPainted1a', tint: 0xfff0d8, gain: 2.9, under: true },   // (`under`: a box's underside is not drawn without it, and this one is the ceiling)
          { s: 'box', p: [1.9, 0, -3.1], size: [0.2, 2.98, 0.2], key: 'urban:MetalCorrugatedPainted1a', tint: 0xfff0d8, gain: 2.9 },
          { s: 'box', p: [1.9, 0, 3.1], size: [0.2, 2.98, 0.2], key: 'urban:MetalCorrugatedPainted1a', tint: 0xfff0d8, gain: 2.9 }] }); c.rows++;
      /* in the shade: the game's own cool box, chairs, towels and the radio; the pack's ball */
      add('beach_cooler', X + 0.9, Z - 2.2, 90); add('retro_radio', X + 0.9, Z - 2.2, 120, { y: 0.56 }); add('folding_chair', X + 1.7, Z - 1.0, 100); add('folding_chair', X + 1.5, Z + 1.3, 70);
      add('fl_beach_ball', X + 1.0, Z + 2.3, 0); add('beach_towel', X + 2.9, Z + 0.2, 90, { y: 0.05 });
      /* on the terrace: the pack's pool loungers, a flamingo ring, the pack's umbrella */
      add('fl_pool_lounger', X + 6.1, Z - 1.9, 90); add('fl_pool_lounger', X + 6.1, Z - 0.7, 90); add('fl_pool_lounger', X + 6.1, Z + 1.9, 90);
      add('fl_beach_umbrella', X + 5.3, Z + 0.7, 0); add('fl_pool_float_flamingo', X + 7.6, Z + 2.5, 60, { y: 0.03, noBlock: true });   // off the way in (the ring took a blocker in the middle of the terrace: the walker stopped at it)
      add('beach_shower', X + 2.1, Z + 4.6, 0); }

    /* 3. BAYSIDE */
    BAY_SWAP.forEach(q => {
        const u = props.find(p => p.key === 'pool_umbrella' && near(p, q[0], q[1], 0.5)); if (!u) throw new Error('THE FLORIDA PACK: Bayside\'s umbrella is not at ' + q + ' (districts/B.js beach() moved it: fix BAY_SWAP)');
        u.key = 'fl_beach_umbrella'; c.swapped++;
        props.filter(p => p.key === 'pool_lounger' && Math.abs(p.x - (q[0] + 3.5)) < 0.5 && p.z > q[1] - 0.5 && p.z < q[1] + 4).forEach(p => { p.key = 'fl_beach_lounger'; p.face = 180; p.x = r3(q[0] + 0.25); p.z = r3(p.z < q[1] + 1 ? q[1] - 1.15 : q[1] + 1.15); c.swapped++; }); });
    /* a lounger never lies inside a lifeguard's chair (the south chair was moved onto one's square by a later pass) */
    { const chairs = props.filter(p => p.key === 'lifeguard_chair');
      for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (/lounger$/.test(p.key) && chairs.some(q => near(q, p.x, p.z, 1.8))) { props.splice(i, 1); c.removed++; } } }
    add('fl_beach_ball', 296.9, 36.4, 0); add('fl_beach_ball', 305.6, 70.2, 50); add('fl_surfboard_short', 308.4, 24.6, 80); add('beach_towel', 297.6, 66.3, 85, { y: 0.04 }); add('beach_towel', 304.4, 40.2, 100, { y: 0.04 });
    add('fl_pool_float_flamingo', 331.6, 30.4, 250, { y: SEA_Y, hover: 0.5 }); add('fl_pool_float_flamingo', 325.3, 79.2, 120, { y: SEA_Y, hover: 0.52 });

    /* 4. THE HYDRANTS */
    HYDRANTS.forEach((q, i) => add('fl_fire_hydrant', q[0], q[1], q[2] == null ? 270 : q[2]));

    count.props = props.length; count.features = T.features.length; count.florida = c;
    if (Array.isArray(ctx.say)) ctx.say.push('THE FLORIDA PACK: ' + JSON.stringify(c)); else console.warn('[the florida pack]', JSON.stringify(c));
    if (!process.env.DC_NO_COASTPOLISH) require('./coast-hills-polish.js').lay(ctx);   // THE COAST + THE HILLS, THE PLACEMENT PASS (2026-12-25): it works on the finished room, this pack's pieces included
    return c;
}
module.exports = { lay, CLUB, CAB, PALMS, SHORE_SETS, BAY_SWAP, HYDRANTS };
