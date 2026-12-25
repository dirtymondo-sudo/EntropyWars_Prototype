/* AGARTHA'S PVP MAP, THE SQUARE PLAN (2026-12-25): the round plaza in the lake, 13 x 13 board, corner starts; the city, the Spire and the cavern drawn round it.
   Read by `python3 bake-agartha-city.py <out dir> --plan pvp-plan` (the two models + pvp-city.json) and by docs/areas/pvp/agartha.js (the room). The same words as plan.js:
   L = a square's level (110 = y 0, 1.75 m a level), K = what is on it; new here: 'p' = the plaza (drawn by its own block of the tool, round), 'z' = cut by the plaza's rim (water, some paving).
   THE BOARD is the letter plan BOARD: change a letter AND its half turn. Nothing off the board is ever stood on, so there the curves are free. */
'use strict';
const W = 54, H = 54, ROCK = -1, inG = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const L = Array.from({ length: H }, () => new Array(W).fill(ROCK)), K = Array.from({ length: H }, () => new Array(W).fill(''));
/* . paving · 1 2 levels · w pool (2 x 2) · C a crystal on its round step · G a round garden · g a garden of two squares · P a column */
const HALF = ['221...G......', '221..........', '111..ww..C...', '.....ww...gg.', '..C.P...P....', 'G............'], MID = '...C.....C...';
const BOARD = HALF.concat([MID], HALF.map(r => r.split('').reverse().join('')).reverse()), BU = 24, BV = 24, N = 13;
const LAKE = { x: 26, y: 26 }, E1 = { rx: 19, ry: 19 }, E2 = { rx: 17, ry: 17 }, PLAZA = { x: 30.5, y: 30.5, r: 10.2 }, SPIRE = [15.5, 23];
const near = (cx, cy, r, x, y) => [[0, 0], [1, 0], [0, 1], [1, 1]].filter(c => Math.hypot(x + c[0] - cx, y + c[1] - cy) < r).length;
const inside = (x, y) => Math.abs((x + 0.5 - 27) / 25.6) ** 3 + Math.abs((y + 0.5 - 27) / 25.6) ** 3 < 1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!inside(x, y)) continue;
    let l = 118; if (x >= 47 || y >= 47) l = 124; if (x <= 5 || y <= 5) l = 124;
    if ((x < 49 && y > 26 && y < 34) || (y < 49 && x > 26 && x < 34)) if (x > 20 && y > 20) l = 118;   // (a court at the head of each flight)
    const a = near(LAKE.x, LAKE.y, 19, x, y), b = near(LAKE.x, LAKE.y, 17, x, y), p = near(PLAZA.x, PLAZA.y, PLAZA.r, x, y);
    if (a) { l = 114; if (a < 4) K[y][x] = 'c'; } if (b) { K[y][x] = b < 4 ? 'c' : 'w'; if (b === 4) l = 112; }
    if (p === 4) { l = 114; K[y][x] = 'p'; } else if (p && b === 4) K[y][x] = 'z';
    L[y][x] = l; }
/* the bridges from the plaza to the quay, east and south (three squares wide), and the flights up from the quay */
const BRIDGES = [[40, 29, 43, 31], [29, 40, 31, 43]];
BRIDGES.forEach(r => { for (let y = r[1]; y <= r[3]; y++) for (let x = r[0]; x <= r[2]; x++) if ('wcz'.includes(K[y][x] || '-')) { L[y][x] = 114; K[y][x] = 'r'; } });
const STAIRS = [[47, 29, -1, 0, 118, 4], [29, 47, 0, -1, 118, 4]];
STAIRS.forEach(([x, y, dx, dy, top, n]) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const X = x - (dx ? 1 : 0) + dx * i + (dy ? k : 0), Y = y - (dy ? 1 : 0) + dy * i + (dx ? k : 0); L[Y][X] = top - 1 - i; K[Y][X] = 's'; } });
STAIRS.forEach(s => { if (s[2]) s[0]--; else s[1]--; });
/* THE BUILDINGS (plan.js: [id, x0, y0, x1, y1, kind]) */
const B = [['hall', 19, 2, 24, 6, 'hall'], ['temple', 34, 3, 39, 6, 'temple']];
[[28, 2, 3], [31, 3, 2, 1], [42, 7, 3], [40, 4, 2, 1], [11, 4, 3], [14, 4, 2, 1], [8, 8, 2], [4, 11, 3], [3, 15, 2, 1], [3, 19, 3], [2, 23, 2], [2, 33, 3], [3, 37, 2, 1], [6, 41, 3], [9, 45, 2, 1], [13, 46, 3], [18, 49, 2], [22, 49, 3], [35, 49, 3], [38, 49, 2, 1], [41, 47, 3], [46, 44, 2, 1], [44, 42, 2], [49, 38, 3], [50, 35, 2, 1], [49, 23, 3], [49, 19, 2, 1], [48, 14, 3], [47, 11, 2, 1]]
    .forEach(([x, y, w, t], i) => B.push(['home' + i, x, y, x + w - 1, y + w - 1, t ? 'tower' : w === 3 ? 'dome' : 'small']));
[[43, 12, 44, 13], [35, 47, 36, 47], [47, 35, 47, 36], [23, 47, 25, 47], [47, 23, 47, 25], [30, 48, 30, 48], [48, 30, 48, 30]].forEach((r, i) => B.push(['garden' + i, ...r, 'garden']));
B.push(['basin_w', 2, 27, 4, 29, 'basin'], ['basin_n', 45, 5, 47, 7, 'basin']);
const FALLS = [{ id: 'basin_w', x: 2.4, y: 28.5, face: 90, up: 30 }, { id: 'basin_n', x: 46.5, y: 5.4, face: 180, up: 27 }];
B.forEach(([id, x0, y0, x1, y1]) => { let l = ROCK; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) l = Math.max(l, inG(x, y) ? L[y][x] : ROCK);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!inG(x, y) || L[y][x] !== ROCK && K[y][x] !== '') throw new Error('the plan: ' + id + ' stands on ' + x + ',' + y + ' (' + (L[y] || [])[x] + ' ' + (K[y] || [])[x] + ')'); L[y][x] = l; K[y][x] = 'b'; } });
/* the board's own word */
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = BOARD[y][x], t = BOARD[N - 1 - y][N - 1 - x]; if (c !== t) throw new Error('the board: ' + x + ',' + y + ' ' + c + ' has the twin ' + t); if (K[BV + y][BU + x] !== 'p') throw new Error('the board leaves the plaza at ' + x + ',' + y); }
module.exports = { W, H, ROCK, L, K, LAKE, E1, E2, BRIDGES, STAIRS, WAYS: [], CAVES: {}, B, FALLS, PLAZA, SPIRE, BOARD, BU, BV, N, inside, inG, ZERO: 110, C: 3.5, LV: 1.75, CUT: 0.9, OUT: 'pvp-city.json', PRE: 'agartha_pvp', RING: 72,
    POSTS: [[45, 27], [45, 33], [27, 45], [33, 45], [46, 20], [20, 46], [38, 9], [30, 8], [22, 8], [12, 11], [7, 17], [6, 25], [6, 32], [10, 39], [15, 43], [40, 45], [45, 40], [44, 16], [46, 36], [36, 46]] };
if (require.main === module) { console.log(BOARD.join('\n')); console.log(L.map((r, y) => r.map((l, x) => l === ROCK ? ' ' : K[y][x] || ({ 124: 'S', 118: 'L', 114: 'q' })[l] || '?').join('')).join('\n')); }
