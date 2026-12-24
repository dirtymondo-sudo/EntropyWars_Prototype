/* THE INSIDE OF THE GIANT TREE, the plan (2026-12-24, step 4 of the Bug Colony; mondo: "a big tree that you can go into and the deeper you go its like the
   ant colony underground"). Read by bake-bug-nest.js (the room) and, through nest-cells.json, by bake-bug-nest.py (the drawn walls and roofs).
   Metres, the trunk's middle = 0, 0, north = -z. Heights: 0 = the floor of the Deepest Chamber, G = the ground outside (the trunk hall's floor).
   THE RULE: the engine holds one floor a spot. So no tunnel crosses over another; only the hall's floor (a round slab) lies over the Deepest Chamber,
   and the shaft in its middle joins the two. The nest winds once round the trunk: west, south-west, north-west, north, north-east, south-east, and in under it. */
'use strict';
const G = 42;
/* the chambers: middle x, z, radii (the open squares), floor, roof over the floor */
const CH = {
    gallery: { n: 'The Root Gallery', x: -53, z: 34, r: 17, h: 35, roof: 10 },
    fungus: { n: 'The Fungus Garden', x: -52, z: -40, r: 21, h: 21, roof: 14 },
    nursery: { n: 'The Nursery', x: 40, z: -56, r: 18, h: 28, roof: 10.5 },
    larder: { n: 'The Larder', x: 0, z: -66, r: 12, h: 24.5, roof: 12 },
    den: { n: 'The Web Den', x: 50, z: 46, r: 21, h: 14, roof: 14 },
    cellar: { n: 'The Cicada Cellar', x: 14, z: 68, r: 11, h: 8, roof: 9 },
    deep: { n: 'The Deepest Chamber', x: 0, z: 0, r: 21.4, h: 0, roof: 24 },
    seat: { n: 'The Mantid\'s Seat', x: 0, z: -24, r: 13, h: 0, roof: 15 },
};
/* the tunnels: [x, z, floor] points, w = open width, roof; z1 / x1 = where the room ends (the drawn tunnel goes on behind the way out's light) */
const TU = [
    { id: 'down', w: 10.5, roof: 6.6, p: [[-17.5, 0, G], [-28, 0, G], [-45, 6, 38], [-52, 20, 35]] },
    { id: 'west', w: 10.5, roof: 6.6, p: [[-60, 34, 35], [-74, 22, 33.6], [-76, 2, 29], [-72, -20, 23.6], [-60, -34, 21]] },
    { id: 'north', w: 10.5, roof: 6.6, p: [[-40, -52, 21], [-26, -66, 22.4], [-10, -66, 24.5]] },
    { id: 'north2', w: 10.5, roof: 6.6, p: [[8, -66, 24.5], [18, -64, 26], [28, -60, 28]] },
    { id: 'hill', w: 9, roof: 6.2, p: [[54, -58, 28], [70, -48, 29.6], [82, -30, 33], [86, -8, 37.4], [86, 12, G], [86, 27, G], [86, 40, G]], z1: 31.5 },
    { id: 'east', w: 10.5, roof: 6.6, p: [[38, -42, 28], [37, -26, 25.4], [37, -4, 20], [42, 16, 15.2], [46, 28, 14]] },
    { id: 'south', w: 10.5, roof: 6.6, p: [[44, 62, 14], [34, 74, 11.6], [22, 72, 8], [10, 66, 8]] },
    { id: 'in', w: 9, roof: 7, p: [[14, 60, 8], [14, 46, 5.2], [15.5, 30, 1.4], [12, 17, 0]] },
    { id: 'gate', w: 10.5, roof: 9.5, p: [[0, 17.5, G], [0, 35, G]] },
    { id: 'out', w: 9, roof: 6.2, p: [[66, 50, 14], [80, 57, 14], [96, 57, 14], [110, 57, 14]], x1: 101.5 },
];
/* THE WAYS THROUGH: no solid thing on a square within 2.6 m of one */
const LANES = [[[0, 35], [0, 18]], [[-18, 0], [-28, 0], [-45, 6], [-52, 20], [-54, 30], [-60, 34], [-74, 22]], [[-72, -20], [-60, -34], [-60.5, -38.5], [-59, -44], [-50, -48], [-44, -50], [-40, -52]], [[-10, -66], [8, -66]],
    [[28, -60], [38, -56], [54, -57], [70, -48]], [[38, -56], [38, -42], [37, -26]], [[46, 28], [44, 46], [44, 62]], [[44, 46], [60, 48], [66, 50]], [[22, 72], [14, 66], [14, 46]], [[12, 17], [8, 8], [0, -8], [0, -26]]];
const HALL = [[[0, 35], [0, 15], [-6, 10.5], [-11, 3], [-22, 0]], [[0, 15], [8, 13.5]], [[11, -9], [-10, -9], [-11, 3]]];
/* THE HIVE (step 5): three halls of comb outside the trunk's east side, over solid earth where nothing of the nest lies but the east way (the guard hall is a
   slab over it; the other two stand on the room's own ground, raised). Floors: guard 70 (the ledge's landing), queen + 3.5, honey + 7; two squares of slope between.
   The same frame outside: bake-bug-hive.py hangs the hive's outside there (outside height = inside height - G). */
const HIVE = { y: G + 28, lift: 3.5, ends: [73.5, 77],
    neck: { x0: 17.5, x1: 24.5, z0: -3.5, z1: 7, roof: 8.5 },
    guard: { n: 'The Guard Hall', x: 33.25, z: 1.75, r: 13, roof: 13 }, queen: { n: 'The Queen\'s Court', x: 62, z: 3.5, r: 12.6, roof: 22 }, honey: { n: 'The Honey Nursery', x: 57.75, z: -21, r: 11, roof: 14 },
    lanes: [[[17, 1.75], [33, 1.75], [48, 3.5], [58, 3.5], [76, 3.5]], [[60, 3.5], [60, -20]]] };
module.exports = { HIVE, LANES, HALL, G, CH, TU, R: { hall: 17.2, shaft: 6, deck: 19.6 } };
