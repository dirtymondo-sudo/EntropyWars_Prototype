/* THE NORTH HOLE · the plan of the North Pole room's two new columns (2026-12-01, thread "Build the North Pole hole").
   mondo 12-01: "i want to make an entry point into the earth at the north pole and in antarctica"; his OK of the connected underground plan
   (layout A: the North Hole leads down to Agartha; https://claude.ai/artifact/T5tMofwgWzsXi2JE6KmMKi, docs in /mnt/project-files/underground-plan/).
   The North Pole room (`site_prebuilt_northpole_plots`, bake-mountains.js) grows two plot columns EAST (8 plots, room squares x 48..71); the village
   does not move. In them: a round hole about 60 m across, a fence round it with one gate, a checkpoint at the gate, watch towers with searchlights.
   A ledge winds down the hole's wall one turn, 16 levels (28 m), to a tunnel mouth: the way down to Agartha's north gate.

   This file is THE PLAN (the squares and the heights), read by bake-mountains.js and by the plan picture (draw-hole.js); what STANDS on it
   (fence, towers, the checkpoint, the dressing) is the district file H.js.
   Squares: room frame, x 0..71 west to east, y 0..47 north to south. The hole's middle is the CORNER (CX, CY). */
'use strict';
const X0 = 48, W = 24, H = 48, CX = 60, CY = 20;
const R_VOID = 5.5, R_LEDGE = 7.5, R_FACE = 8.5, R_RIM = 10, R_FENCE = 11, R_YARD = 12.6;
const RIM = 10, DROP = 16, TURN = 330, SEAM = 22;   // the ledge: from RIM at the entry, DROP levels down over TURN degrees; the last SEAM degrees before the entry are rock
const BOTTOM = RIM - DROP, DEEP = RIM - DROP - 30;   // the ledge's foot; the hole's floor (never walked, never seen lit)
/* the angle of a point, CLOCKWISE (seen from above, north up) from the hole's SOUTH point: the entry is at 0, the ledge runs west, north, east */
const theta = (x, y) => { const a = Math.atan2(y - CY, x - CX) * 180 / Math.PI; return ((a - 90) % 360 + 360) % 360; };
const rad = (x, y) => Math.hypot(x - CX, y - CY);
const ledgeLevel = t => RIM - DROP * Math.min(1, t / TURN);
const ENTRY = 16;   // degrees either side of 0 where the face is open (the step from the rim onto the ledge's top)
/* the square (sx, sy) in room squares -> its letter (the layout's legend + `v`, the hole: not walked) */
function cellBase(sx, sy) {
    const x = sx + 0.5, y = sy + 0.5, r = rad(x, y), t = theta(x, y);
    if (r < R_VOID) return 'v';
    if (r < R_LEDGE) return t > 360 - SEAM ? 'r' : 'o';                     // the ledge (packed snow), the rock seam between its foot and its top
    if (r < R_FACE) return t < ENTRY ? 'o' : 'r';                              // the hole's wall; open only at the entry (the ledge's top meets the rim)
    /* the road in from the west (the Sleigh Road's port, rows 29-30) to the gate: packed snow, two squares wide */
    if (sy >= 29 && sy <= 30 && sx >= 48 && sx <= 53) return 'o';
    if (sy >= 31 && sy <= 32 && sx >= 52 && sx <= 61) return 'o';
    if (sx >= 59 && sx <= 60 && sy >= 30 && sy <= 32) return 'o';
    if (r < R_LINE + 1.5 && (sy >= 27 || r < R_LINE + 0.8)) return 's';      // the rim (the patrol walk inside the fence) and the fence's own line; outside it north of the yard, drift
    if (sy >= 31 && sy <= 41 && sx >= 50 && sx <= 69) return 's';          // the checkpoint's yard south of the fence
    return 'k';
}
/* THE SHEER WALLS: a height is kept at a square's corners, so two walked squares that touch only at a corner share it. A rim square that touches a
   ledge square (even corner to corner), or the ledge's foot that touches its top, would be pulled into one tilted square: such a square is rock. */
let GRID = null;
function grid() { if (GRID) return GRID; const g = {};
    const base = (x, y) => cellBase(x, y), key = (x, y) => x + ',' + y;
    for (let y = -1; y <= H; y++) for (let x = X0 - 1; x <= X0 + W; x++) g[key(x, y)] = base(x, y);
    const isLedge = (x, y) => g[key(x, y)] === 'o' && rad(x + 0.5, y + 0.5) < R_FACE, th = (x, y) => theta(x + 0.5, y + 0.5);
    const hit = [];
    for (let y = 0; y < H; y++) for (let x = X0; x < X0 + W; x++) { const c = g[key(x, y)]; if (c !== 'o' && c !== 's') continue;
        const ledge = isLedge(x, y), r = rad(x + 0.5, y + 0.5);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy, n = g[key(X, Y)];
            if (!ledge && r >= R_FACE && isLedge(X, Y) && th(X, Y) > ENTRY + 4) hit.push([x, y]);                  // the rim beside the ledge below it
            if (ledge && th(x, y) > 180 && isLedge(X, Y) && th(X, Y) < 90) hit.push([x, y]); } }                      // the ledge's foot beside its top
    hit.forEach(([x, y]) => { g[key(x, y)] = 'r'; });
    /* THE FENCE LINE `F`: the first squares outside R_LINE that touch a square inside it, side or corner; not walked, level with the snow. The gate's
       two squares (GATE) stay open: the only way in. */
    for (let y = 0; y < H; y++) for (let x = X0; x < X0 + W; x++) { const r = rad(x + 0.5, y + 0.5); if (r < R_LINE || GATE.some(q => q[0] === x && q[1] === y)) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dy]) => rad(x + dx + 0.5, y + dy + 0.5) < R_LINE)) g[key(x, y)] = 'F'; }   // (corner neighbours too: no gap a walker slips through between two fence squares that meet at a corner)
    return (GRID = g); }
const R_LINE = 10.5, GATE = [[59, 30], [60, 30]];
function cellAt(sx, sy) { const g = grid()[sx + ',' + sy]; return g != null ? g : cellBase(sx, sy); }
const cells = () => { const out = []; for (let y = 0; y < H; y++) { let s = ''; for (let x = 0; x < W; x++) s += cellAt(X0 + x, y); out.push(s); } return out; };
/* the square's own level (walked squares only): the rim and the yard RIM, the ledge by its angle */
function levelOf(sx, sy) {
    const x = sx + 0.5, y = sy + 0.5, r = rad(x, y), ch = cellAt(sx, sy);
    if (ch === 'v' || ch === 'r' || ch === 'k') return null;
    if (r < R_FACE) return ledgeLevel(theta(x, y));
    return RIM;
}
/* a corner's height in LEVELS, or null = the tool's own rule (the corner is not the hole's): a corner that touches a walked square of the hole takes the
   mean of their levels (the ledge is a shelf, its wall a sheer face); a corner with only the hole round it is the floor DEEP; one with only rock: its
   highest walked neighbour two squares out (the wall stands straight up to the rim) */
function cornerLevel(cx, cy) {
    if (cx < X0 - 0 || Math.hypot(cx - CX, cy - CY) > R_FACE + 1.5) return null;
    const lv = [], k = []; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const sx = cx + dx, sy = cy + dy; k.push(cellAt(sx, sy)); const l = levelOf(sx, sy); if (l != null) lv.push(l); }
    if (lv.length) return lv.reduce((a, b) => a + b, 0) / lv.length;
    if (k.every(c => c === 'v')) return DEEP;
    if (k.includes('v')) return null;
    let hi = -1e9; for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 1; dx++) { const l = levelOf(cx + dx, cy + dy); if (l != null) hi = Math.max(hi, l); }
    return hi > -1e9 ? hi : RIM;
}
/* the eight new plots (ids in the room's grid: columns 4 + 5), their names and the sides they join */
const PLOTS = [
    ['P04-00', 'The North Fence', ['E', 'S']], ['P05-00', 'The North Tower', ['W', 'S']],
    ['P04-01', 'The Hole, west', ['E', 'N', 'S']], ['P05-01', 'The Hole, east', ['W', 'N', 'S']],
    ['P04-02', 'The Gate', ['E', 'N', 'W', 'S']], ['P05-02', 'The South Tower', ['W', 'N', 'S']],
    ['P04-03', 'The Checkpoint', ['E', 'N']], ['P05-03', 'The Motor Pool', ['W', 'N']],
].map(([id, name, ports]) => ({ id, name, district: 'The North Hole', level: RIM, what: 'the north hole', from: 'thread Build the North Pole hole, 2026-12-01', ports, exit: null }));
module.exports = { R_LINE, GATE, X0, W, H, CX, CY, R_VOID, R_LEDGE, R_FACE, R_RIM, R_FENCE, R_YARD, RIM, DROP, TURN, SEAM, BOTTOM, DEEP, ENTRY, theta, rad, ledgeLevel, cellAt, cells, levelOf, cornerLevel, PLOTS };
