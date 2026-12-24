/* THE SEWERS, PLAN 2 (2026-12-24, the visual rebuild): plans/ug-sewers.js (mondo's approved maze, 11-20) with SEVEN of its places dug bigger and
   given whole-square architecture. Every way, ladder, fall, pit, door and level of plan 1 stays. mondo 12-24: "Build all of it". The Sewers are baked from this plan.
       node docs/plans/world-polish/draw-plan.js docs/plans/world-polish/plans/ug-sewers-2.js */
'use strict';
const P1 = require('./ug-sewers.js');
const S = [], SOLID = [];   // SOLID: [x0, y0, x1, y1, what] whole squares something stands on
const hall = (x0, y0, x1, y1, lv, t, skip) => { const no = new Set(); (skip || []).forEach(r => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) no.add(x + ',' + y); if (r[4]) SOLID.push(r); });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!no.has(x + ',' + y)) S.push(['area', x, y, x, y, t, lv]); };
/* 1 THE GREAT SHAFT: the 42 m fall's slot becomes a round shaft 8 x 8 (corners stay brick), a balcony 2 x 6 at the top, the Fall Pool at its foot */
[[1, 30, 33], [2, 29, 34], [3, 28, 35], [4, 28, 35], [5, 28, 35], [6, 28, 35], [7, 28, 34], [8, 31, 33]].forEach(([y, a, b]) => hall(a, y, b, y, 120, 'c'));
hall(36, 2, 37, 7, 144, 'g');
/* 2 THE STORM HALL: the Storm Drain and the Outfall are one hall 8 x 20, two rows of pillars 1 x 2 (a pillar is a prop on open squares: SOLID) */
[6, 10, 14, 19].forEach(y => { SOLID.push([87, y, 87, y + 1, 'pillar', 17], [92, y, 92, y + 1, 'pillar', 17]); });
hall(86, 2, 93, 21, 137, 'c', [[89, 2, 90, 3], [86, 17, 87, 18]]);
/* 3 THE CISTERN: 8 x 10, columns 1 x 1 in shallow water, dry walks through it */
[[51, 13], [56, 13], [51, 15], [56, 15], [51, 18], [56, 18], [51, 20], [56, 20]].forEach(q => SOLID.push([q[0], q[1], q[0], q[1], 'column', 7]));
hall(50, 12, 57, 21, 138, 'c', [[53, 14, 54, 15]]);
/* the Ghost Station's sunken track: half a level (0.875 m) under the platforms, over it a crossing two squares wide */
hall(50, 41, 55, 42, 135.5, 'c');
/* 4 THE HOLDING CELLS: a block 8 x 8, a corridor four wide, five barred cells 2 x 2 and the pit as the sixth */
hall(14, 38, 21, 45, 128, 'c', [[16, 38, 16, 39], [19, 38, 19, 39], [16, 44, 17, 45], [17, 38, 18, 39]]);
/* what stands on whole squares in the chambers of plan 1 */
SOLID.push([65, 4, 66, 5, 'the main riser', 11], [87, 51, 89, 53, 'tank', 7.5], [87, 55, 89, 57, 'tank', 7.5], [50, 41, 54, 41, 'the train', 3.5], [38, 66, 42, 66, 'the wreck', 4], [78, 4, 79, 5, 'the fatberg', 3]);
module.exports = Object.assign({}, P1, { approved: 'mondo 2026-12-24: "Build all of it"', thread: '12-24', title: 'THE SEWERS, PLAN 2', steps: P1.steps.slice(0).concat(S), solid2: SOLID,
    flats: P1.flats.concat([{ name: 'The Storm Hall', rect: [86, 2, 93, 21], why: 'one hall of pillars' }, { name: 'The Cistern', rect: [50, 12, 57, 21], why: 'a columned cistern' }, { name: 'The Great Shaft', rect: [28, 1, 35, 8], why: 'the shaft\'s foot' }, { name: 'The Holding Cells', rect: [14, 38, 21, 45], why: 'the cell block' }]) });
