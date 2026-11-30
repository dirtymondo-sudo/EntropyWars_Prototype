/* HYPERBOLEA, THE ROOM, SQUARE BY SQUARE (2026-11-30, the thread "Build Hyperbolea, the room").
   mondo 11-30: a sword-and-sorcery land, "fantastical, almost alien", the age "when ancestors were heroes fighting monsters"; the plan doc
   "Sword and sorcery area plan" (his ten answers 11-30: Hollow Earth yes, 20 plots, the name Hyperbolea, the sealed door, the hidden way).
   The land the Flood never reached, under the Inner Sun: no advanced civilization (that is AGARTHA, and the two are never linked), only
   lawlessness, monsters, heroes and sorcerers. The genre only: no name, character or look from the films, comics or toys.
       node docs/plans/world-polish/draw-plan.js docs/plans/world-polish/plans/hyperbolea.js
   5 x 4 plots = 60 x 48 squares (210 x 168 m). You come in at the TOP on the highest ground (the Bone Gate, 12) and see the whole land: it falls
   to the Wicked City in the middle (the Pit's sand is the bottom, 1) and climbs again to the Skull Crag (the Black Tower's court, 16).
   THE GROUND IS TERRACES: every open square stands on a whole level; where two levels meet is a straight face you hop DOWN (owner-rules: the
   ground goes straight up beside a wall or an edge). You walk UP by the roads' ramps (rock stands on both sides of every ramp), by the crag's
   cut stairs (orange bars) and by the found climbs (green). DATA ONLY; the room is baked from it by bake-hyperbolea.js. */
'use strict';
const A = (x0, y0, x1, y1, t, l) => ['area', x0, y0, x1, y1, t, l];
module.exports = {
    zone: 'Hyperbolea', thread: 'Build Hyperbolea, the room', room: 'site_prebuilt_hollow_earth_ug_hyperbolea',
    title: 'HYPERBOLEA: the land the Flood never reached, every square (levels 1 to 16, 1 level = 1.75 m)',
    build: { frame: 'room', file: 'docs/areas/hyperbolea/districts/<S G J C K>.js' },
    mass: 'the cavern\'s rock (jungle trees in the Mushroom Jungle)', massHeight: 6,
    grid: { w: 60, h: 48, n: 12 },             // 5 x 4 plots; plot 0,0 = world plot -27,8 (surface since 11-30), straight south of Came A Lot's Forest
    start: [30, 2],                            // the Bone Gate: the walk in from Came A Lot's Forest
    numbers: { leg: 8, why: 'section A as it stands' },
    districts: {
        S: { name: 'The Red Steppe', color: '#e8b04a' }, G: { name: 'The Fallen Giant', color: '#e9e2c8' }, J: { name: 'The Mushroom Jungle', color: '#7fd8a0' },
        C: { name: 'The Wicked City', color: '#ff9a5a' }, R: { name: 'The Skull Crag', color: '#b48cff' } },
    tiles: {
        t: ['red steppe grass', true, [110, 52, 34], [226, 150, 96]], j: ['jungle floor', true, [38, 92, 60], [130, 214, 150]],
        b: ['bone dust and ash (the giant\'s ground)', true, [104, 98, 84], [226, 220, 196]], h: ['the crag\'s rock shelf', true, [70, 62, 92], [176, 162, 214]],
        s: ['the Pit\'s sand', true, [150, 120, 70], [226, 196, 130]], c: ['mud brick paving, packed earth (the city)', true, [112, 96, 80], [206, 184, 150]],
        f: ['the city wall', false, [84, 56, 40], [84, 56, 40]], r: ['rock (an outcrop, a lip, a ramp\'s flank)', false, [86, 80, 78], [86, 80, 78]] },
    /* [box x, box y, name, district, level today (null = new), level planned, { flat | relief }] */
    plots: [
        [0, 0, 'The Herd Plain', 'S', null, 8], [1, 0, 'The Standing Stones', 'S', null, 10], [2, 0, 'The Bone Gate', 'S', null, 12], [3, 0, 'The Old Battlefield', 'S', null, 10, { flat: 'a battlefield: level, a board fits' }], [4, 0, 'The Skull Temple', 'G', null, 9],
        [0, 1, 'The Hide Camp', 'S', null, 7], [1, 1, 'The Proving Ring', 'S', null, 8, { flat: 'the tribe\'s ring: level on purpose' }], [2, 1, 'The Brass Gate', 'C', null, 4], [3, 1, 'The Fallen Giant', 'G', null, 5], [4, 1, 'The Giant\'s Hand', 'G', null, 7],
        [0, 2, 'The Mushroom Jungle', 'J', null, 6], [1, 2, 'The Falls', 'J', null, 5], [2, 2, 'The Bazaar', 'C', null, 3, { flat: 'the market square' }], [3, 2, 'The Crag\'s Foot', 'R', null, 6], [4, 2, 'The Harpy Nests', 'R', null, 13],
        [0, 3, 'The Serpent Temple', 'J', null, 3], [1, 3, 'The Thieves\' Quarter', 'C', null, 3], [2, 3, 'The Pit', 'C', null, 1], [3, 3, 'The Crag Stair', 'R', null, 10], [4, 3, 'The Black Tower', 'R', null, 16]],
    steps: [
        ['doors'],
        /* ══ THE RED STEPPE (S) ══ THE HERD PLAIN (8): open grass, a watering hole, an outcrop */
        A(1, 1, 11, 7, 't', 8), A(1, 8, 7, 11, 't', 8), A(8, 8, 11, 8, 'r', 10), A(8, 2, 10, 3, 'r', 10), A(2, 2, 3, 3, 'w', 8),
        ['label', 5.5, 6.2, 'THE HERD PLAIN', 'place'], ['label', 2.5, 4.4, 'watering hole', 'note'],
        /* THE STANDING STONES (10): the stone ring on its terrace, a board fits inside the ring */
        A(12, 2, 19, 11, 't', 10), A(20, 2, 23, 7, 't', 10), A(20, 8, 20, 11, 'r', 12),
        ['label', 16, 5.6, 'THE STANDING STONES', 'mark'], ['label', 16, 6.8, 'the ring · level, a board fits', 'note'],
        /* THE BONE GATE (12): the cleft from Hollow Earth, the ribs over it, THE OVERLOOK: the whole land at once */
        A(28, 3, 35, 10, 't', 12), A(24, 11, 35, 11, 'r', 13),
        ['label', 31.5, 2.3, 'THE BONE GATE', 'mark'], ['label', 32, 8, 'THE OVERLOOK', 'place'], ['label', 32, 9.2, 'you see the whole land · a board fits', 'note'],
        /* THE OLD BATTLEFIELD (10): level, rusted blades and old dead */
        A(36, 2, 46, 11, 'b', 10), A(47, 2, 47, 4, 'r', 12), A(47, 8, 47, 11, 'r', 12),
        ['label', 41, 4.6, 'THE OLD BATTLEFIELD', 'place'], ['label', 41, 5.8, 'level, a board fits', 'note'],
        /* THE HIDE CAMP (7): the tribe's tents round the fire, under the ridge of the plain */
        A(1, 15, 11, 22, 't', 7), A(1, 13, 3, 14, 't', 7), A(9, 13, 11, 14, 't', 7), A(1, 12, 4, 12, 'r', 10), A(8, 12, 11, 12, 'r', 10), A(4, 13, 4, 14, 'r', 10), A(8, 13, 8, 14, 'r', 10),
        A(12, 13, 12, 23, 'r', 10), ['set', 12, 16, 't', 8], A(10, 20, 11, 22, 'k', 7), ['label', 10.5, 21.4, 'chief\'s hall', 'note'], A(1, 23, 4, 23, 'r', 9), A(7, 23, 11, 23, 'r', 9),
        ['label', 6, 19, 'THE HIDE CAMP', 'place'], ['label', 6, 20.2, 'the fire · level, a board fits', 'note'],
        /* THE PROVING RING (8): where the Barbarian calls you out */
        A(14, 13, 23, 22, 't', 8), A(13, 13, 13, 16, 't', 8), A(13, 20, 13, 22, 't', 8), A(13, 17, 13, 19, 'r', 10), A(14, 12, 20, 12, 't', 8),
        A(13, 23, 23, 23, 'r', 10), A(24, 15, 27, 18, 'r', 10), A(24, 19, 24, 22, 'r', 10),
        ['label', 18, 17.4, 'THE PROVING RING', 'place'], ['label', 18, 18.6, 'level, a board fits', 'note'],
        /* ══ THE WICKED CITY (C) ══ THE BRASS GATE (4): the caravan yard outside the wall, the gate between its two towers */
        A(25, 19, 35, 21, 'c', 4), A(25, 22, 28, 22, 'c', 4), A(34, 22, 35, 22, 'c', 4), A(32, 12, 35, 18, 'c', 4), A(31, 12, 31, 18, 'r', 8),
        A(24, 23, 28, 23, 'f', 7), A(34, 23, 35, 23, 'f', 7), A(29, 22, 29, 23, 'f', 9), A(33, 22, 33, 23, 'f', 9), ['set', 26, 23, 'c', 4],
        A(33, 13, 35, 16, 'k', 4), ['label', 34, 14.6, 'caravanserai', 'note'], ['label', 31, 21.6, 'THE BRASS GATE', 'mark'], ['label', 26, 22.7, 'postern', 'note'],
        /* THE BAZAAR (3): the market square, the tavern, the counting house; the north stands of the Pit */
        A(25, 24, 34, 31, 'c', 3), A(29, 32, 34, 35, 'c', 3), A(24, 24, 24, 35, 'f', 6), A(35, 24, 35, 26, 'f', 6), A(35, 30, 35, 35, 'f', 6), A(28, 32, 28, 35, 'f', 5),
        A(33, 24, 34, 26, 'k', 3), A(33, 30, 34, 32, 'k', 3), ['label', 28.5, 28, 'THE BAZAAR', 'place'], ['label', 28.5, 29.2, 'the square · a board fits', 'note'],
        ['label', 34, 25.4, 'counting house', 'note'], ['label', 34, 31.4, 'tavern', 'note'],
        /* THE PIT (1): the arena's sand two levels under its stands, the beast cages under the south stands (the hidden shaft is inside) */
        A(25, 36, 33, 43, 's', 1), A(24, 37, 24, 43, 'c', 3), A(34, 36, 34, 43, 'c', 3), A(35, 36, 35, 46, 'f', 6), ['set', 24, 36, 'f', 6],
        A(27, 44, 32, 45, 'k', 1), ['label', 29.5, 39.6, 'THE PIT', 'mark'], ['label', 29.5, 40.8, 'the sand · a board fits', 'note'], ['label', 30, 45.2, 'beast cages', 'note'], ['label', 30, 46.4, 'hidden: up to the Colosseum', 'door'],
        /* THE THIEVES' QUARTER (3): alleys and flat roofs inside the wall */
        A(13, 37, 23, 46, 'c', 3), A(12, 36, 23, 36, 'f', 6), A(12, 37, 12, 46, 'f', 6),
        A(13, 37, 15, 39, 'k', 3), A(17, 37, 19, 38, 'k', 3), A(13, 42, 15, 45, 'k', 3), A(20, 43, 23, 45, 'k', 3), ['label', 19, 41.6, 'THE THIEVES\' QUARTER', 'place'],
        /* ══ THE FALLEN GIANT (G) ══ THE RIB FIELD (5): the rib cage lies east to west, you walk under it */
        A(38, 12, 47, 22, 'b', 5), A(36, 12, 37, 18, 'r', 7), A(36, 22, 37, 23, 'r', 7), A(38, 23, 47, 23, 'r', 8),
        ['label', 42.5, 15, 'THE FALLEN GIANT', 'mark'], ['label', 42.5, 16.1, 'walk under the ribs · a board fits', 'note'],
        /* THE GIANT'S HAND (7): the bronze idol on its terrace */
        A(52, 19, 58, 22, 'b', 7), A(56, 16, 58, 18, 'b', 7), A(48, 12, 51, 18, 'r', 9), A(48, 22, 51, 23, 'r', 9), A(55, 15, 58, 15, 'r', 11), A(55, 16, 55, 18, 'r', 9), A(58, 12, 58, 14, 'r', 11),
        A(52, 23, 58, 23, 'r', 9), A(53, 23, 54, 23, 'b', 7), ['label', 57, 17.4, 'THE HAND', 'mark'],
        /* THE SKULL TEMPLE (9): the giant's head, a temple inside it (the sealed door is in there) */
        A(49, 6, 58, 10, 'b', 9), A(57, 2, 58, 5, 'b', 9), A(49, 2, 51, 4, 'b', 9), A(49, 5, 51, 5, 'b', 9), A(52, 2, 56, 5, 'k', 9), ['label', 54, 3.6, 'THE SKULL TEMPLE', 'mark'],
        /* ══ THE MUSHROOM JUNGLE (J) ══ the glade (6), the Falls (5): pool, river in its gorge, rope bridge, the ruin; the Serpent Temple (3) */
        A(3, 27, 8, 31, 'j', 6), ['label', 5.5, 29.4, 'the hunters\' glade', 'note'],
        A(13, 27, 17, 32, 'j', 5), A(13, 24, 16, 26, 'j', 5), A(20, 24, 22, 33, 'j', 5), A(21, 25, 22, 26, 'k', 5),
        A(17, 24, 19, 26, 'w', 5), A(18, 27, 19, 32, 'w', 5), A(12, 33, 19, 34, 'w', 5), A(7, 33, 11, 34, 'w', 5), A(7, 35, 8, 35, 'w', 5), A(6, 36, 9, 38, 'w', 3),
        ['label', 18, 23.5, 'THE FALLS', 'mark'], ['label', 18.5, 29.6, 'ROPE BRIDGE', 'note'], ['label', 21.5, 24.6, 'ruin', 'note'], ['label', 7.5, 35.6, 'fall', 'note'],
        A(1, 39, 10, 41, 'c', 3), A(1, 42, 3, 46, 'c', 3), A(9, 42, 10, 46, 'c', 3), A(4, 46, 8, 46, 'c', 3), A(4, 42, 8, 45, 'k', 3), A(10, 37, 10, 38, 'j', 6),
        ['label', 6, 43.6, 'THE SERPENT TEMPLE', 'mark'], ['label', 10, 36.6, 'idol shelf', 'note'],
        /* ══ THE SKULL CRAG (K) ══ the foot (6) and its hanging cages, the cut stair (8, 10, 12, 14), the tower's court (16), the harpies' ledges (13, 11, 9) */
        A(39, 32, 46, 35, 'h', 6), A(43, 26, 46, 31, 'h', 6), A(47, 32, 47, 34, 'h', 6), A(36, 26, 38, 26, 'r', 8), A(36, 30, 38, 31, 'r', 8), A(42, 26, 42, 31, 'r', 8),
        ['label', 44.5, 33.4, 'THE CRAG\'S FOOT', 'place'], ['label', 44.5, 28.4, 'hanging cages', 'note'],
        A(39, 36, 41, 36, 'h', 10), A(43, 36, 47, 38, 'h', 8), A(37, 37, 42, 41, 'h', 10), A(37, 42, 43, 45, 'h', 12), A(44, 42, 47, 45, 'h', 14),
        ['label', 39.5, 39.4, 'THE CRAG STAIR', 'mark'], ['label', 45.5, 43.9, 'forecourt', 'note'],
        A(48, 37, 58, 46, 'h', 16), A(53, 36, 54, 36, 'h', 16), A(56, 37, 58, 39, 'k', 16), ['label', 57, 38.4, 'THE BLACK TOWER', 'mark'], ['label', 52, 42, 'the court · a board fits', 'note'],
        A(48, 32, 57, 35, 'h', 13), A(53, 31, 54, 31, 'h', 13), A(50, 28, 57, 30, 'h', 11), A(53, 27, 54, 27, 'h', 11), A(52, 25, 55, 26, 'h', 9), A(53, 24, 54, 24, 'h', 9),
        ['label', 53.5, 33.6, 'THE HARPY NESTS', 'place'], ['label', 53.5, 29.4, 'ledges: the fast way down', 'note'],
        /* ══ THE WAYS ══ */
        ['main', [[30, 0, 12], [30, 5, 12], [22, 5, 10], [22, 13, 8], [29, 13, 6], [29, 20, 4], [31, 20, 4], [31, 25, 3], [28, 25, 3], [28, 30, 3], [26, 30, 3], [26, 37, 1]], { name: 'The Tribute Road: the Bone Gate down to the Brass Gate, through the Bazaar, into the Pit' }],
        ['main', [[13, 10, 10], [6, 10, 8], [6, 16, 7]], { name: 'The Herd Road: the Stones down to the Hide Camp' }],
        ['main', [[34, 20, 4], [39, 20, 5], [39, 17, 5], [46, 17, 5], [46, 20, 5], [53, 20, 7], [53, 13, 9], [56, 13, 9], [56, 9, 9], [51, 9, 9], [51, 6, 9], [45, 6, 10]], { name: 'The Giant\'s Road: the caravan yard, under the ribs, the Hand, the Skull, the Battlefield' }],
        ['main', [[44, 6, 10], [37, 6, 10]], { name: 'The Battle Road' }],
        ['main', [[33, 28, 3], [40, 28, 5], [40, 33, 6]], { name: 'The Crag Road: out of the east gate to the Crag\'s Foot' }],
        ['main', [[23, 40, 3], [17, 40, 3], [17, 44, 3]], { name: 'Thieves\' Row' }],
        ['lane', [[5, 22, 7], [5, 28, 6]], { to: 'the Mushroom Jungle: the hunters\' path down from the camp' }],
        ['thin', [[8, 30, 6], [14, 30, 5]], { to: 'the Falls: the pool, the rope bridge, the ruin' }],
        ['lane', [[2, 31, 6], [2, 39, 3]], { to: 'the Serpent Temple, down the old processional' }],
        ['thin', [[21, 32, 5], [21, 38, 3]], { to: 'the Thieves\' Quarter, through a breach in the city wall' }],
        ['thin', [[10, 18, 7], [15, 18, 8]], { to: 'the Proving Ring, up the bank from the camp' }],
        ['thin', [[7, 5, 8], [4, 5, 8]], { to: 'the watering hole, where the herd drinks' }],
        ['thin', [[42, 19, 5], [42, 22, 5]], { to: 'the giant\'s hip: a bone pit (a dead end with something in it)' }],
        ['thin', [[44, 31, 6], [44, 27, 6]], { to: 'the hanging cages under the crag' }],
        ['label', 30.6, 1, 'from Came A Lot\'s Forest, over the pass', 'door'],
    ],
    doors: [[30, 0, 'N', 'Came A Lot\'s Forest, the Old Oak (on the surface since 11-30)', 12], [30, 45, 'S', 'the Colosseum (hidden: the beast shaft)', 1]],
    bridges: [[[17, 29], [20, 29]]],
    /* the crag's CUT STAIRS and the bone steps (real stair pieces, two wide, walked both ways) */
    stairs: [[[35, 6], [36, 6]], [[35, 7], [36, 7]],                 // the overlook down to the battlefield
        [[24, 39], [25, 39]], [[24, 40], [25, 40]],                  // the west stands down onto the Pit's sand
        [[45, 35], [45, 36]], [[46, 35], [46, 36]], [[43, 37], [42, 37]], [[43, 38], [42, 38]], [[39, 41], [39, 42]], [[40, 41], [40, 42]], [[43, 43], [44, 43]], [[43, 44], [44, 44]], [[47, 43], [48, 43]], [[47, 44], [48, 44]]],
    landmarks: [
        { name: 'The Bone Gate', at: [30, 2], tall: 6 }, { name: 'The Standing Stones', at: [16, 6], tall: 3 }, { name: 'The Giant\'s Skull', at: [54, 5], tall: 8 }, { name: 'The Giant\'s Hand', at: [57, 17], tall: 5 },
        { name: 'The Serpent Temple', at: [6, 43], tall: 5 }, { name: 'The Brass Gate', at: [31, 23], tall: 6 }, { name: 'The Pit', at: [29, 40], tall: 2 }, { name: 'The Black Tower', at: [57, 38], tall: 14 }],
    lookouts: [
        { name: 'the Overlook', at: [31, 10], sees: 'The Black Tower', next: 'C' },
        { name: 'the Skull\'s court', at: [54, 10], sees: 'The Giant\'s Skull', next: 'S' },
        { name: 'the idol shelf', at: [10, 37], sees: 'The Serpent Temple', next: 'C' },
        { name: 'the caravan yard', at: [30, 19], sees: 'The Brass Gate', next: 'G' },
        { name: 'the court\'s north lip, over the nests', at: [53, 36], sees: 'The Black Tower', next: 'G' }],
    found: [
        { name: 'a scramble up the bank behind the camp', from: [11, 16], to: [12, 16], kind: 'climb' },
        { name: 'handholds up to the Stones', from: [16, 12], to: [16, 11], kind: 'climb' },
        { name: 'a climb up the bone pile to the Overlook', from: [36, 9], to: [35, 9], kind: 'climb' },
        { name: 'the giant\'s shin bone, up to the Battlefield', from: [42, 12], to: [42, 11], kind: 'climb' },
        { name: 'a vine up to the idol shelf', from: [10, 39], to: [10, 38], kind: 'climb' },
        { name: 'the fighters\' ladder, sand to stands', from: [33, 40], to: [34, 40], kind: 'ladder' },
        { name: 'a rope up to the postern', from: [26, 24], to: [26, 23], kind: 'climb' },
        { name: 'a rusted chain up from the cages', from: [40, 35], to: [40, 36], kind: 'climb' },
        { name: 'the harpies\' rope', from: [47, 33], to: [48, 33], kind: 'climb' },
        { name: 'handholds in the tower\'s rock', from: [53, 35], to: [53, 36], kind: 'climb' }],
    flats: [
        { name: 'The Overlook', rect: [28, 3, 35, 10], why: 'the first sight of the land: open and level', board: true },
        { name: 'The Standing Stones', rect: [12, 2, 19, 9], why: 'the ground inside the stone ring', board: true },
        { name: 'The Old Battlefield', rect: [37, 2, 44, 9], why: 'a battlefield', board: true },
        { name: 'The Hide Camp', rect: [2, 15, 9, 22], why: 'the camp round its fire', board: true },
        { name: 'The Proving Ring', rect: [14, 14, 21, 21], why: 'the tribe\'s fighting ring', board: true },
        { name: 'The Rib Field', rect: [38, 13, 45, 20], why: 'the fight under the ribs', board: true },
        { name: 'The Bazaar', rect: [25, 24, 32, 31], why: 'the market square', board: true },
        { name: 'The Pit', rect: [26, 36, 33, 43], why: 'the arena\'s sand', board: true },
        { name: 'The hunters\' glade', rect: [3, 27, 8, 31], why: 'a camp glade in the jungle' },
        { name: 'The Tower\'s court', rect: [48, 38, 55, 45], why: 'the last fight, under the Black Tower', board: true }],
    buildings: [
        { name: 'The Skull Temple', rect: [52, 2, 56, 5], door: 'S', tall: 8, inside: 'the giant\'s skull, hollow: an altar, the tribe\'s offerings, a sealed door at the back' },
        { name: 'The Chief\'s Hall', rect: [10, 20, 11, 22], door: 'W', tall: 3, inside: 'a long hall of timber, hide and bone: the fire, furs, the tribe\'s trophies' },
        { name: 'The Caravanserai', rect: [33, 13, 35, 16], door: 'S', tall: 3, inside: 'one mud-brick hall: stalls for beasts, sleeping mats, a well' },
        { name: 'The Counting House', rect: [33, 24, 34, 26], door: 'W', tall: 3, inside: 'one room: scales, strongboxes, the money changer\'s table' },
        { name: 'The Tavern', rect: [33, 30, 34, 32], door: 'W', tall: 3, inside: 'one room: a bar, tables, a stew pot' },
        { name: 'The Beast Cages', rect: [27, 44, 32, 45], door: 'N', tall: 2, inside: 'the vault under the south stands: cages, chains, the shaft up to the Colosseum' },
        { name: 'The Fence\'s House', rect: [13, 37, 15, 39], door: 'S', tall: 3, inside: 'one room: stolen goods to the roof' },
        { name: 'The Watch House', rect: [17, 37, 19, 38], door: 'S', tall: 3, inside: 'one room: the city guard\'s post, a cell' },
        { name: 'The Den', rect: [13, 42, 15, 45], door: 'E', tall: 3, inside: 'one room: cushions, pipes, a back table' },
        { name: 'The Smoke House', rect: [20, 43, 23, 45], door: 'N', tall: 3, inside: 'one room: hung meat, a fire pit' },
        { name: 'The Ruin', rect: [21, 25, 22, 26], door: 'S', tall: 2, inside: 'a roofless shrine you walk into' },
        { name: 'The Serpent Temple', rect: [4, 42, 8, 45], door: 'N', tall: 5, inside: 'one hall: the serpent\'s ring in the floor, braziers, the idol' },
        { name: 'The Black Tower', rect: [56, 37, 58, 39], door: 'S', tall: 14, inside: 'three floors, a stair inside: the servants, the pact-bound, the Sorcerer' }],
    picture: { S: 26 },
};
