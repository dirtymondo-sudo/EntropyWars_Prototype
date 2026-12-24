/* AGARTHA, THE SQUARE PLAN (2026-12-24; mondo picked "Yes, build all of it": "Agartha becomes one open crystal city").
   60 x 48 squares of 3.5 m; one level = 1.75 m; level 110 = the room's y 0. Read by `node bake-agartha.js` (the room) and, through agartha-cells.json, by
   `python3 bake-agartha-city.py` (the drawn city and its cavern). Change a square here, then run all three steps (bake-agartha.js, its header).
   THE CITY steps down round a lake: the High Terrace 134 (north-west, the way in from the Mountains), the West Terrace 126, the East and South Terraces 124, the Low Street
   118, the Quay 114 round the lake, the Spire on its island. THE GRID: every solid thing fills whole squares; a square a round wall cuts is `c` (never a fight's square). */
'use strict';
const W = 60, H = 48, ROCK = -1, inG = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const L = Array.from({ length: H }, () => new Array(W).fill(ROCK)), K = Array.from({ length: H }, () => new Array(W).fill(''));   // K: '' floor, w water, s stair, b building, r bridge, c cut by a round wall, t passage or cave
/* THE ROUND WALLS: the quay's outer wall, the lake's rim (centre and half axes in squares) */
const LAKE = { x: 37.5, y: 24 }, E1 = { rx: 13.1, ry: 11.6 }, E2 = { rx: 9.2, ry: 7.9 };
const inE = (e, x, y) => ((x - LAKE.x) / e.rx) ** 2 + ((y - LAKE.y) / e.ry) ** 2 < 1;
const corners = (e, x, y) => [[0, 0], [1, 0], [0, 1], [1, 1]].filter(c => inE(e, x + c[0], y + c[1])).length;
const inside = (x, y) => Math.abs((x + 0.5 - 30) / 28.6) ** 3.2 + Math.abs((y + 0.5 - 24) / 22.2) ** 3.2 < 1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!inside(x, y)) continue;
    let l = 118; if (x >= 52 && y >= 14) l = 124; if (y >= 37 && x >= 14) l = 124; if (x <= 13) l = 126; if (x <= 20 && y <= 13) l = 134;
    const a = corners(E1, x, y), b = corners(E2, x, y);
    if (a) { l = 114; if (a < 4) K[y][x] = 'c'; } if (b) { K[y][x] = b < 4 ? 'c' : 'w'; if (b === 4) l = 112; }
    L[y][x] = l; }
const set = (x0, y0, x1, y1, l, k) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { L[y][x] = l; K[y][x] = k || ''; } };
const ISLE = [34, 21, 40, 26], BRIDGES = [[36, 15, 38, 20], [36, 27, 38, 32], [27, 23, 33, 25], [41, 23, 47, 25]];
set(...ISLE, 114);
BRIDGES.forEach(r => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if (K[y][x] === 'w' || K[y][x] === 'c') { L[y][x] = 114; K[y][x] = 'r'; } });
/* THE STAIRS, three squares wide, one level a square: [x, y, dx, dy (the way down), the level at the top, steps] */
const STAIRS = [[6, 14, 0, 1, 134, 8], [13, 23, 1, 0, 126, 8], [22, 23, 1, 0, 118, 4], [13, 41, 1, 0, 126, 2], [19, 37, 0, -1, 124, 6], [36, 8, 0, 1, 118, 4], [53, 19, 0, -1, 124, 6]];
STAIRS.forEach(([x, y, dx, dy, top, n]) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const X = x + dx * i + (dy ? k : 0), Y = y + dy * i + (dx ? k : 0); L[Y][X] = top - 1 - i; K[Y][X] = 's'; } });
set(26, 23, 26, 25, 114); set(36, 12, 38, 14, 114);   // the two landings on the quay
/* THE WAYS IN (level) and THE CAVES in the rock: what the old maze kept */
const WAYS = [[2, 0, 3, 4, 134], [3, 4, 8, 7, 134], [38, 0, 39, 2, 118], [43, 44, 44, 47, 124], [4, 41, 5, 43, 126], [55, 40, 56, 43, 124], [50, 5, 56, 6, 118], [55, 4, 56, 4, 118], [22, 44, 23, 44, 124]];
const CAVES = { camp: [1, 44, 4, 46, 126], bones: [55, 44, 58, 46, 124], pocket: [55, 1, 58, 3, 118], kept: [21, 45, 24, 46, 124] };
WAYS.concat(Object.values(CAVES)).forEach(([x0, y0, x1, y1, l]) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (L[y][x] === ROCK || !inside(x, y)) { L[y][x] = l; K[y][x] = 't'; } });
const DOORS = { lemuria: [2, 0], north: [38, 0], long: [43, 47] };
/* THE BUILDINGS: [id, x0, y0, x1, y1, kind] (squares, both ends in) */
const B = [['spire', 35, 22, 38, 25, 'spire'], ['crystal', 9, 8, 10, 9, 'crystal'], ['hall', 14, 3, 19, 7, 'hall'], ['temple', 44, 3, 49, 6, 'temple'], ['gatehouse', 46, 43, 48, 45, 'dome'], ['fountain', 29, 39, 30, 40, 'fountain']];
/* the homes: x, y, squares across, 1 = a tower. Three across = walked into; two across = windows, no door */
[[2, 24, 2], [2, 28, 3], [2, 33, 2, 1], [3, 37, 3], [10, 15, 3], [10, 28, 2, 1], [10, 33, 3], [20, 42, 2], [27, 43, 3], [25, 43, 2, 1], [33, 43, 3], [38, 43, 2], [56, 21, 2, 1], [55, 26, 3], [56, 32, 2], [54, 36, 3], [24, 3, 3], [29, 3, 2, 1], [33, 2, 3], [51, 8, 3], [24, 8, 2]]
    .forEach(([x, y, w, t], i) => B.push(['home' + i, x, y, x + w - 1, y + w - 1, t ? 'tower' : w === 3 ? 'dome' : 'small']));
[[33, 39, 35, 40], [22, 39, 24, 40], [29, 8, 31, 9], [18, 17, 19, 19], [18, 29, 19, 30], [47, 38, 49, 39], [23, 34, 24, 35]].forEach((r, i) => B.push(['garden' + i, ...r, 'garden']));
/* THE TWO FALLS: a basin at the rock's foot, the water out of a hole high over it: [id, x0, y0, x1, y1, kind], FALLS = the lip (x, z in squares), the way it falls, metres over the basin */
B.push(['basin_e', 55, 10, 57, 12, 'basin'], ['basin_s', 16, 43, 18, 45, 'basin']);
const FALLS = [{ id: 'basin_e', x: 57.6, y: 11.5, face: 270, up: 30 }, { id: 'basin_s', x: 17.5, y: 45.6, face: 0, up: 26 }];
/* (a building may stand half in the rock: those squares are dug out for it) */
B.forEach(([id, x0, y0, x1, y1]) => { let l = ROCK; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l = Math.max(l, inG(x, y) ? L[y][x] : ROCK);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!inG(x, y) || L[y][x] !== ROCK && (K[y][x] !== '' || L[y][x] !== l)) throw new Error('the plan: ' + id + ' stands on ' + x + ',' + y + ' (' + (L[y] || [])[x] + ' ' + (K[y] || [])[x] + ')'); L[y][x] = l; K[y][x] = 'b'; } });
/* the plots (12 x 12 squares) by name: 5 across, 4 down (the map, the residents' `@A:<name>`) */
const NAMES = [['The Adit Square', 'The Hall of Records', 'The North Street', 'The North Gate', 'The Temple'], ['The West Stair', 'The West Gardens', 'The Quay', 'The Spire', 'The East Stair'],
    ['The West Homes', 'The Low Street', 'The Lake', 'The Long Quay', 'The East Terrace'], ['The Old Camp', 'The Kept Room', 'The Plaza', 'The Inner Gate', 'The Bone Pit']];
module.exports = { W, H, ROCK, L, K, LAKE, E1, E2, ISLE, BRIDGES, STAIRS, WAYS, CAVES, DOORS, B, FALLS, NAMES, inside, inG, ZERO: 110, C: 3.5, LV: 1.75 };
/* (each flight stands between its two floors: the squares over its head and at its foot are at their levels) */
STAIRS.forEach(([x, y, dx, dy, top, n], i) => { for (let k = 0; k < 3; k++) [[-1, top], [n, top - n]].forEach(([d, l]) => { const a = x + dx * d + (dy ? k : 0), b = y + dy * d + (dx ? k : 0); if (L[b][a] !== l || K[b][a] !== '') throw new Error('the plan: stair ' + i + ' meets ' + a + ',' + b + ' (' + L[b][a] + ' ' + K[b][a] + '), wants ' + l); }); });
if (require.main === module) { const ok = (x, y) => inG(x, y) && L[y][x] !== ROCK && !'wbc'.includes(K[y][x] || '-'), seen = new Set(['2,0']), q = [[2, 0]]; for (const [x, y] of q) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy, k = a + ',' + b; if (ok(a, b) && !seen.has(k) && Math.abs(L[b][a] - L[y][x]) <= 1) { seen.add(k); q.push([a, b]); } });
    let n = 0; const miss = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ok(x, y)) { n++; if (!seen.has(x + ',' + y)) miss.push(x + ',' + y); } console.log('whole squares', n, 'not reached', miss.length, miss.join(' '));
    console.log(L.map((r, y) => r.map((l, x) => l === ROCK ? ' ' : K[y][x] || ({ 134: 'H', 126: 'W', 124: 'S', 118: 'L', 114: 'q' })[l] || '?').join('')).join('\n')); }
