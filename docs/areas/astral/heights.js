/* THE ASTRAL REALM, THE HEIGHTS (2026-12-25, mondo: "i think the astral realm could be weirder and have more verticality/elevation changes").
   Read by bake-astral.js before anything is placed. LEVELS = every island's own height (1 level = 1.75 m): the Library climbs to 58, the Nightmare
   sinks to 1, a hundred metres between the Stacks and the Maw. Two joined islands stand up to eight levels apart: the walk between them is one flight
   as long as the climb, a level a square, two squares wide, cut into the higher island and landing on the lower one.
   QUADS = the four corners between an island's walks: +4 / +2 a terrace you climb, -4 / -2 a garden you go down into. A corner is 4 x 4 whole squares:
   its stair is one square wide along the walk (then round the outer side for 4), the rest is flat. */
'use strict';
exports.LEVELS = { 'P02-00': 32, 'P03-00': 36, 'P04-00': 30, 'P05-00': 38, 'P02-01': 28, 'P03-01': 34, 'P03-02': 42, 'P02-02': 21, 'P02-03': 26, 'P03-03': 32, 'P02-04': 30, 'P03-04': 25, 'P03-05': 18, 'P02-05': 37, 'P01-05': 29, 'P00-05': 22,
    'P01-01': 42, 'P01-00': 46, 'P00-00': 52, 'P00-01': 58, 'P00-02': 52, 'P01-02': 46, 'P00-03': 45, 'P01-03': 40, 'P00-04': 38, 'P01-04': 34,
    'P04-01': 22, 'P05-01': 19, 'P04-02': 18, 'P05-02': 14, 'P04-03': 12, 'P05-03': 8, 'P04-04': 7, 'P05-04': 6, 'P04-05': 3, 'P05-05': 1 };
exports.CROSS = { B: [31, 34, 37, 40], D: [31, 28, 25] };   // the Cloud Bridge's and the Way Down's own plots, in walking order
exports.QUADS = {
    'P02-00': { SW: 4, SE: -2 }, 'P03-00': { SW: 2, SE: 4 }, 'P04-00': { NW: 4, NE: 2 }, 'P05-00': { NE: 4 }, 'P02-01': { NW: 4, SE: -4, SW: 2 }, 'P03-01': { SW: 4, NW: 2, SE: -2 }, 'P03-02': { NW: 2, SE: 4 },
    'P02-03': { NW: 2, NE: -2, SW: -4, SE: 4 }, 'P03-03': { SW: 4, SE: 2, NW: -2 }, 'P02-04': { NE: 4, SE: 2, SW: -2 }, 'P03-04': { NE: 4, SE: 2 }, 'P02-05': { NW: 2 }, 'P03-05': { NE: 2 }, 'P00-05': { NW: 4, SE: 2 }, 'P01-05': { NW: 4, NE: 2 },
    'P00-02': { NW: 4, SE: 4, NE: 2 }, 'P01-02': { SW: 4, NE: 2, SE: -2 }, 'P01-01': { NW: 4, SW: 2 }, 'P00-00': { NW: 4, NE: 2 }, 'P01-00': { NE: 4, SE: 2 }, 'P00-03': { SW: 4, NW: 2 }, 'P01-03': { SE: 4, NE: -2 }, 'P00-04': { NW: 4 }, 'P01-04': { NW: 2, SE: 4 },
    'P04-01': { NE: -4, SW: 2 }, 'P05-01': { SE: -4, NE: 2 }, 'P04-02': { SE: -4, SW: 2 }, 'P05-02': { NE: -2, SE: 4 }, 'P04-03': { NW: 4, SE: -4 }, 'P04-04': { NW: -4, SE: 2 }, 'P05-04': { NE: 4 }, 'P04-05': { NE: 4 } };
/* a corner's squares: [u, v, level, climbs along 'u' | 'v' | null, from, to], u / v = squares out from the walks */
exports.corner = n => { const s = Math.sign(n), out = [], put = (u, v, L, ax, a, b) => out.push([u, v, s * L, ax || null, s * (a || 0), s * (b || 0)]);
    put(0, 0, 0); put(1, 0, 0, 'u', 0, 1); put(2, 0, 0, 'u', 1, 2); put(3, 0, 2);
    if (Math.abs(n) === 2) { for (let v = 1; v < 4; v++) for (let u = 0; u < 4; u++) put(u, v, 2); return out; }
    put(3, 1, 0, 'v', 2, 3); put(3, 2, 0, 'v', 3, 4); put(3, 3, 4); for (let v = 1; v < 4; v++) for (let u = 0; u < 3; u++) put(u, v, 4); return out; };
