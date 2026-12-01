/* THE SOUTH SHAFT, SQUARE BY SQUARE (2026-12-01; the connected underground, layout A, approved by mondo 12-01: "okay that all looks good ...
   the rest of your questions go with the recommended"; plan https://claude.ai/artifact/T5tMofwgWzsXi2JE6KmMKi, thread 1 "Build the Antarctic hole").
       node docs/plans/world-polish/draw-plan.js docs/plans/world-polish/plans/ug-south-shaft.js
   The way down from the South Hole (Antarctica's Station, the lift cage on the pit's north lip) to Hollow Earth: one small room, 2 x 2 plots, a
   square well 28 m across and 112 m deep (level 64 at the head, 0 at the foot = the Inner Sun's own level). FOUR LEDGES spiral down its walls,
   16 levels apart (N 64, E 48, S 32, W 16), each joined to the next by a SCAFFOLD STAIR at a corner (a steel ladder in a scaffold tower: no
   flight over 16 levels, the brief); the W ledge's stair lands on THE FOOT (the well's floor, level 0, a board fits). THE LIFT: a cage on guide
   ropes from the head ledge's lip straight down to the foot and back (a mover, it carries you). The head's door is the cage from the Station
   (link hollow_byrd); the foot's door is a short adit west to Hollow Earth's Inner Sun (link south_shaft). Every square that is not a ledge or
   the foot is rock; the well is open to the sky at the top (the Station's hole). Small and schematic: the room is one well, not a district. */
'use strict';
module.exports = {
    zone: 'The Underground', thread: 'the Antarctic hole',
    schematic: 'THE SOUTH SHAFT: four ledges spiral down a 112 m well, a scaffold stair at each corner (16 levels a flight), the lift cage straight down the middle; the foot opens west to Hollow Earth.',
    title: 'THE SOUTH SHAFT: the well from the South Hole down to Hollow Earth, levels 64 to 0',
    noBuildings: 'a mine shaft: its ledges and scaffolds are the architecture', newRoom: 'a new small room (the well under the South Hole)',
    build: { frame: 'room', file: 'docs/areas/cavern/districts/shaft-room.js' },
    mass: 'rock', massHeight: 6,
    tiles: { g: ['a ledge (the number is its level)', true, [90, 80, 10], [255, 240, 150]], c: ['the well\'s floor', true, [96, 100, 110], [206, 210, 220]] },
    grid: { w: 24, h: 24, n: 12 }, start: [10, 7],
    districts: { Z: { name: 'The South Shaft', color: '#9fe0ff' } },
    plots: [
        [0, 0, 'The Head', 'Z', null, 64],
        [1, 0, 'The East Ledge', 'Z', null, 48],
        [0, 1, 'The West Ledge', 'Z', null, 16],
        [1, 1, 'The South Ledge', 'Z', null, 32]],
    steps: [
        ['area', 6, 6, 15, 7, 'g', 64],      // THE HEAD LEDGE (north wall): the cage from the Station, the lift's head
        ['area', 16, 6, 17, 15, 'g', 48],    // THE EAST LEDGE
        ['area', 8, 16, 17, 17, 'g', 32],    // THE SOUTH LEDGE
        ['area', 6, 12, 7, 17, 'g', 16],     // THE WEST LEDGE
        ['area', 8, 8, 15, 15, 'c', 0],      // THE FOOT (the well's floor)
        ['label', 10.5, 6.6, 'THE HEAD (64)', 'mark'],
        ['label', 16.2, 10.6, 'EAST (48)', 'note'],
        ['label', 11, 17.6, 'SOUTH (32)', 'note'],
        ['label', 6.1, 14.6, 'WEST (16)', 'note'],
        ['label', 11.5, 12.6, 'THE FOOT (0)', 'mark']],
    /* the four scaffold stairs, 16 levels each (head -> east -> south -> west -> the foot) */
    stairs: [[[15, 6], [16, 6]], [[17, 15], [17, 16]], [[8, 17], [7, 17]], [[7, 13], [8, 13]]],
    doors: [[8, 6, 'N', 'Antarctica: the lift cage up to the South Hole', 64], [8, 10, 'W', 'Hollow Earth: the adit to the Inner Sun', 0]],
    landmarks: [{ name: 'The Lift', at: [12, 8], tall: 4 }],
    flats: [{ name: 'The Foot', rect: [8, 8, 15, 15], why: 'the well\'s floor: level, a board fits', board: true }],
    buildings: [],
    picture: { S: 26 },
};
