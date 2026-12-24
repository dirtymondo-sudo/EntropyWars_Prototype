/* ANTARCTICA, PLOT PLAN 2 (2026-11-16, second side, the Antarctica zone thread) — the REDESIGN mondo ordered 11-16 ("most of them I want
   completely redesigned/reimagined with plots and districts etc. like we did for disaster city or Camelot"). Built without waiting for his OK
   (his standing order); his word on this picture wins and the zone is reworked.
   `node docs/plans/world-zones/draw-antarctica.js` writes:
     docs/plans/world-zones/antarctica-layout-2.json   every plot (name, district, level, what stands on it, where the name comes from, ways) + the square map
     docs/plans/world-zones/antarctica_plot_plan_2.png the picture (an SVG shot with playwright; without playwright the .svg stays)
     docs/areas/antarctica/layout.json                 the same plan, the copy `bake-antarctica.js` reads
   Plan 1 (4 x 3, one district; antarctica-layout.json + antarctica_plot_plan.png) stays beside it as history.

   THE IDEA: the frozen end of the world, walked from the sea to what is behind the wall. South to north, each row one idea:
     the sea and the shelf ice · the station · the crevasse right across the traverse · the Ice Wall · the hull in the ice behind it.
   Squares: 72 x 72 of 3.5 m (252 m a side), 36 plots of 12 x 12. Square (0,0) is the north-west corner. */
'use strict';
const fs = require('fs'), path = require('path');
const N = 12, G = 6, W = N * G;

const DIST = {
    H: { name: 'The Hull in the Ice', col: '#5d6f8f', file: 'docs/areas/antarctica/districts/H.js' },
    W: { name: 'The Ice Wall', col: '#3f9fc8', file: 'docs/areas/antarctica/districts/W.js' },
    C: { name: 'The Crevasse', col: '#2b4f9a', file: 'docs/areas/antarctica/districts/C.js' },
    S: { name: 'The Station', col: '#c8643c', file: 'docs/areas/antarctica/districts/S.js' },
    O: { name: 'The Admiral\'s Tunnel', col: '#3f9a6a', file: 'docs/areas/antarctica/districts/O.js' },
    F: { name: 'The Shelf Ice', col: '#8fb8c8', file: 'docs/areas/antarctica/districts/F.js' },
};
const MINE = ' (label mine)';
/* x, y = the plot's place. L = its level (1 = 1.75 m over the sea). from = where the name comes from. */
const PLOTS = [
    /* row 0: BEHIND THE WALL */
    { x: 0, y: 0, d: 'H', L: 12, name: 'The Drift', what: 'deep snow in the lee of the wall, a snow cave', from: 'plan 1: The Drift' + MINE },
    { x: 1, y: 0, d: 'H', L: 11, name: 'The Dig Camp' + MINE, what: 'the diggers\' tents, fires and spoil', from: 'The Station: the four tents and the campfires by the hull' },
    { x: 2, y: 0, d: 'H', L: 10, name: 'The Hull in the Ice', what: 'LANDMARK: a ship\'s hull rising out of the ice, the dig trench along it', from: 'The Station: THE HULL IN THE ICE' },
    { x: 3, y: 0, d: 'H', L: 10, name: 'The Collar', what: 'the dock on the hull: the airlock door of the Spaceship', from: 'The Station: THE COLLAR', way: ['The Spaceship: the Airlock', 'open'] },
    { x: 4, y: 0, d: 'H', L: 11, name: 'The Survey Line' + MINE, what: 'the 1947 survey\'s stakes and markers across the buried hull', from: 'The Station: the Man in Black\'s line ("The 1947 survey marked the hull")' },
    { x: 5, y: 0, d: 'H', L: 12, name: 'The Blue Ice' + MINE, what: 'bare blue ice swept clean by the wind, a lookout', from: 'new plot' },
    /* row 1: THE ICE WALL */
    { x: 0, y: 1, d: 'W', L: 11, name: 'The Ice Wall, far west' + MINE, what: 'the wall\'s foot, fallen blocks', from: 'The Station: THE ICE WALL' },
    { x: 1, y: 1, d: 'W', L: 11, name: 'The Ice Wall, west', what: 'the wall\'s foot, the west face', from: 'The Station: THE ICE WALL; plan 1' },
    { x: 2, y: 1, d: 'W', L: 11, name: 'The Gap' + MINE, what: 'the one cut through the wall, two squares wide, a gate post each side', from: 'new plot: the way to what is behind the wall' },
    { x: 3, y: 1, d: 'W', L: 11, name: 'The Ice Wall', what: 'LANDMARK: the wall at the end of the world, 35 m sheer; the watch post under it', from: 'The Station: THE ICE WALL' },
    { x: 4, y: 1, d: 'W', L: 11, name: 'The Ice Wall, east', what: 'the wall\'s foot, the floodlit face', from: 'The Station: THE ICE WALL; plan 1' },
    { x: 5, y: 1, d: 'W', L: 11, name: 'The Ice Wall, far east' + MINE, what: 'the wall\'s foot, the icefall', from: 'The Station: THE ICE WALL' },
    /* row 2: THE CREVASSE */
    { x: 0, y: 2, d: 'C', L: 10, name: 'The Ice Bridge' + MINE, what: 'the west crossing: a bridge of old ice', from: 'new plot' },
    { x: 1, y: 2, d: 'C', L: 10, name: 'The Crevasse, west', what: 'the crack, roped off', from: 'The Station: THE CREVASSE' },
    { x: 2, y: 2, d: 'C', L: 10, name: 'The Plank', what: 'the one way over that the station built', from: 'The Station: "the only way over it is a plank"' },
    { x: 3, y: 2, d: 'C', L: 10, name: 'The Crevasse', what: 'LANDMARK: the crack at its widest, the lowering rig over it', from: 'The Station: THE CREVASSE' },
    { x: 4, y: 2, d: 'C', L: 10, name: 'The Snow Bridge' + MINE, what: 'the east crossing: drifted snow over the crack', from: 'new plot' },
    { x: 5, y: 2, d: 'C', L: 10, name: 'The Crevasse, east', what: 'the crack runs out under the east ridge', from: 'The Station: THE CREVASSE' },
    /* row 3: THE STATION (north) + the openings */
    { x: 0, y: 3, d: 'O', L: 6, name: 'The Admiral\'s Tunnel', what: 'the tunnel mouth in the west ice: its gallery runs east under the station and comes out on the ledge inside the South Hole (PLAN 3; its old link to Agartha was cut 11-20)', from: 'link antarctica_polar: THE POLAR OPENING · THE ADMIRAL\'S TUNNEL' },
    { x: 1, y: 3, d: 'S', L: 6, name: 'The Ice Core', what: 'the drill rig and the core store', from: 'The Station\'s tape: THE ICE CORE' },
    { x: 2, y: 3, d: 'S', L: 6, name: 'The Tunnel Ledge', what: 'the hole\'s west rim: the bunk hut, the cut stair down the wall to the ledge where the Admiral\'s Tunnel comes out', from: 'PLAN 3 (12-01, mondo: the Admiral\'s Tunnel out onto a ledge in the pit)' },
    { x: 3, y: 3, d: 'S', L: 6, name: 'The Gantry', what: 'the winch gantry and the lift cage on the hole\'s north rim: the lift down THE SOUTH SHAFT to Hollow Earth', from: 'PLAN 3 (12-01): the base set up around the hole', way: ['The South Shaft: down to Hollow Earth', 'hidden'] },
    { x: 4, y: 3, d: 'S', L: 6, name: 'The Garage' + MINE, what: 'the vehicle shed (walk-in), the truck and the SUV', from: 'The Station: the truck, the SUV' },
    { x: 5, y: 3, d: 'S', L: 6, name: 'The Huts', what: 'the mess hut, the radio hut, the radio mast, moved off the hole (was the Polar Opening, a door in the east wall)', from: 'The Station: THE HUTS (PLAN 3 moved them here)' },
    /* row 4: THE STATION (south) + the openings' approaches */
    { x: 0, y: 4, d: 'O', L: 4, name: 'The Fuel Drums', what: 'the fuel dump the tunnel starts behind', from: 'link antarctica_polar: "it starts behind the fuel drums on the station\'s west side"' },
    { x: 1, y: 4, d: 'S', L: 4, name: 'The Tank Farm' + MINE, what: 'the five tanks, the generator shed', from: 'The Station: the five tanks, the boiler' },
    { x: 2, y: 4, d: 'S', L: 4, name: 'The South Hole', what: 'LANDMARK: a round pit about 70 m across in the ice, steam and a glow coming up; an ice lip and a rail round it', from: 'mondo 12-01: "an entry point into the earth ... in antarctica this is what their base and equipment would be set up around"' },
    { x: 3, y: 4, d: 'S', L: 4, name: 'The Safety Line', what: 'the flag line, now the safety line round the rim: flags on a rope, floodlights, cable reels', from: 'plan 1: The Flag Line; PLAN 3' },
    { x: 4, y: 4, d: 'S', L: 4, name: 'The Station Yard', what: 'the door of DOOR HQ standing in the snow, sledges, crates, the sign post (moved off the hole)', from: 'The Station: THE STATION YARD (the bay door, the arena marker)', way: ['DOOR HQ: Bay 3, door 90S', 'hq'] },
    { x: 5, y: 4, d: 'S', L: 4, name: 'The Weather Field', what: 'instrument masts, the telescope, the balloon shed, behind the east berm (moved off the hole)', from: 'The Station: the brass telescope' },
    /* row 5: THE SHELF ICE */
    { x: 0, y: 5, d: 'F', L: 1, name: 'The Shelf Ice', what: 'flat ice to the sea', from: 'plan 1: The Shelf Ice' + MINE },
    { x: 1, y: 5, d: 'F', L: 1, name: 'The Seal Beach' + MINE, what: 'seals hauled out on the ice foot', from: 'new plot' },
    { x: 2, y: 5, d: 'F', L: 1, name: 'The Ice Pier' + MINE, what: 'a tongue of ice into the sea where the icebreaker ties up', from: 'the bay door\'s plate: "Customs by icebreaker"' },
    { x: 3, y: 5, d: 'F', L: 1, name: 'The Landing' + MINE, what: 'cargo off the ship: containers, pallets, sledges', from: 'new plot' },
    { x: 4, y: 5, d: 'F', L: 1, name: 'The Floes' + MINE, what: 'broken shelf: floes you walk between leads of open water', from: 'new plot' },
    { x: 5, y: 5, d: 'F', L: 1, name: 'The Calving Face' + MINE, what: 'the shelf\'s broken edge, bergs off it', from: 'new plot' },
];
const pid = (x, y) => 'P0' + x + '-0' + y;
PLOTS.forEach(p => { p.id = pid(p.x, p.y); });

/* ── THE SQUARE MAP ── s snow · i blue ice · p packed track · f timber / steel pad · b plank · x the Ice Wall · r ice ridge · k deep drift · a the crevasse · z the sea · h the hull */
const cell = []; for (let y = 0; y < W; y++) cell.push(new Array(W).fill('s'));
const set = (x, y, ch) => { if (x >= 0 && y >= 0 && x < W && y < W) cell[y][x] = ch; };
const rect = (x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, ch); };
const rnd = (() => { let v = 90 >>> 0; return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 4294967296; }; })();
const blob = (cx, cy, r, ch, only) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, (y - cy) * 1.15) + (Math.sin(x * 1.7 + y * 2.3) * 0.5); if (d <= r && (!only || (cell[y] && only.includes(cell[y][x])))) set(x, y, ch); } };

/* the sea and the shelf's edge (south) */
const shore = x => 67.2 + 1.6 * Math.sin(x / 5.3) + 0.9 * Math.sin(x / 2.1 + 1.3);
for (let x = 0; x < W; x++) for (let y = 60; y < W; y++) { if (y >= shore(x)) set(x, y, 'z'); else if (y >= 61) set(x, y, 'i'); }
rect(30, 62, 31, 70, 'i'); rect(29, 68, 32, 70, 'i');                         // The Ice Pier: a tongue two squares wide, a head four wide
blob(52, 68, 2.6, 'i', 'z'); blob(57, 69, 2.2, 'i', 'z'); blob(49, 70, 1.6, 'i', 'z'); set(54, 67, 'i'); set(55, 68, 'i'); set(50, 69, 'i'); set(51, 69, 'i');   // The Floes, joined by necks
blob(53, 64, 1.2, 'z'); blob(58, 65, 1.4, 'z'); rect(55, 63, 55, 65, 'z');                                                              // leads of open water in the shelf
blob(66, 66, 2.4, 'z'); blob(63, 68.5, 1.5, 'i', 'z');                                                                                     // The Calving Face: a bite out of the shelf, a berg off it
/* ── PLAN 4 (2026-12-24, mondo: "rebuild all of the ones you pointed out", then "Build all of it" on the plan page): THE WALL IS TWO TIERS, THE CREVASSE
   IS A CANYON YOU WALK, THE HULL IS HIS SPACESHIP, AN ICEBREAKER LIES IN A DOCK. The numbers a tool needs (towers, bridges, stairs, peaks, bergs)
   go into the layout as `wall`, `canyon`, `rocks`, `seracs`, `bergs`, `dock`, `hull`; bake-antarctica.js + districts/room.js stand them. ── */
/* THE WALL, rows 10 to 17: `X` the upper tier (rows 10-12, top 89.25 m, 70 m over its foot) · `x` the lower tier (rows 13-17, top 54.25 m) with the walk
   `t` (rows 13-14, two squares wide, right across) on it · `w` THE WINDOW, a passage through the upper tier over the ship · the Gap, three squares */
const WALL = { y0: 10, yU: 12, y1: 17, foot: 19.25, ledge: 54.25, top: 89.25, gap: [30, 32], window: [37, 39],
    towers: [[14, 6, 2], [25, 5, 2], [33, 5, 2], [41, 7, 2], [51, 5, 1], [57, 4, 2]] };                       // [first column, squares wide, squares deep south of row 17]
rect(0, 10, W - 1, 12, 'X'); rect(0, 13, W - 1, 17, 'x');
WALL.towers.forEach(([x0, w, d]) => rect(x0, 18, x0 + w - 1, 17 + d, 'x'));
rect(13, 17, 13, 17, 's'); rect(5, 13, 66, 14, 't'); rect(66, 15, 66, 17, 't'); rect(3, 18, 12, 18, 'x'); rect(37, 10, 39, 12, 'w');
rect(30, 10, 32, 19, 'i');
/* THE BLUE CANYON, right across: 5 squares wide, 7 at the widest, its floor flat at level 2 (3.5 m), 14 m under its lips; two stairs down, each two
   squares wide and eight long, one level a square: the west one on the south lip, the east one on the north lip */
const canyon = x => Math.round(29.8 + 1.6 * Math.sin(x / 8.5) + 0.5 * Math.sin(x / 3.4 + 1));
const CANYON = { floor: 3.5, lip: 17.5, bridges: [], stairs: [] };
for (let x = 1; x < W - 1; x++) { const m = canyon(x), h = (x >= 37 && x <= 47) ? 3 : 2; for (let y = m - h; y <= m + h; y++) set(x, y, 'v'); }
const down = (x0, dir, side) => { let y = side > 0 ? 0 : 99; for (let i = 0; i < 8; i++) { const m = canyon(x0 + dir * i); y = side > 0 ? Math.max(y, m + 2) : Math.min(y, m - 2); }   // the stair is straight: its two rows clear of the canyon's wander
    const ya = side > 0 ? y + 1 : y - 2; for (let i = 0; i < 8; i++) { const x = x0 + dir * i; for (let k = 0; k < 2; k++) set(x, ya + k, 'd'); }
    for (let k = 0; k < 2; k++) { const x = x0 + dir * 8; for (let yy = Math.min(ya + k, canyon(x)); yy <= Math.max(ya + k, canyon(x)); yy++) set(x, yy, 'v'); set(x + dir, ya + k, 'v'); }   // the foot opens onto the floor
    CANYON.stairs.push({ x0, dir, y0: ya, len: 8, w: 2 }); };
down(14, 1, 1); down(67, -1, -1);
[[30, 2, 'plank', 'The Plank'], [7, 2, 'ice', 'The Ice Bridge'], [54, 2, 'snow', 'The Snow Bridge']].forEach(([x0, w, kind, name]) => { let y0 = 99, y1 = 0;
    for (let x = x0; x < x0 + w; x++) for (let y = 20; y < 40; y++) if ('vd'.includes(cell[y][x])) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let x = x0; x < x0 + w; x++) for (let y = y0; y <= y1; y++) set(x, y, 'v');
    CANYON.bridges.push({ x0, w, y0, y1, kind, name }); });
/* the rim: ridges west, east and north (the land past them is the range) */
rect(0, 0, W - 1, 0, 'r'); for (let y = 0; y < 66; y++) { if (cell[y][0] !== 'x') set(0, y, 'r'); if (cell[y][W - 1] !== 'x') set(W - 1, y, 'r'); }
for (let y = 1; y < 62; y++) { if (cell[y][1] === 's' && Math.sin(y / 3.3) > 0.2) set(1, y, 'r'); if (cell[y][W - 2] === 's' && Math.sin(y / 2.9 + 1) > 0.2) set(W - 2, y, 'r'); }
/* BEHIND THE WALL: the Spaceship in the ice (its mound of broken ice `h`, the slot under its belly to the collar, the dig trench), the drifts in the corners */
const HULL = [21, 0, 45, 5];
rect(21, 0, 45, 5, 'h'); rect(36, 0, 37, 5, 'f'); rect(26, 6, 45, 6, 'f');
blob(4, 3, 3.2, 'k', 's'); blob(9, 8, 1.8, 'k', 's'); blob(66, 3, 2.6, 'r', 's'); blob(60, 8, 1.6, 'r', 's'); blob(17, 2, 1.8, 'r', 's');
rect(61, 4, 66, 8, 'i');                                                       // The Blue Ice
/* THE STATION: the berms that part it from the openings, the pads, the tracks */
for (let y = 37; y < 60; y++) { if (!(y >= 46 && y <= 49)) { set(11, y, 'r'); if (Math.sin(y / 2.3) > -0.2) set(12, y, 'r'); set(60, y, 'r'); if (Math.sin(y / 2.7 + 2) > -0.2) set(59, y, 'r'); } }
blob(20, 42, 1.5, 'r', 's'); blob(43, 53, 1.4, 'r', 's'); blob(17, 56, 1.6, 'r', 's'); blob(52, 39, 1.3, 'r', 's'); blob(40, 44, 1.1, 'r', 's');
blob(5, 40, 2.2, 'r', 's'); blob(4, 54, 1.8, 'r', 's'); blob(66, 43, 2.0, 'r', 's'); blob(67, 55, 1.8, 'r', 's');
blob(15, 21.5, 1.3, 'r', 's'); blob(47, 22, 1.2, 'r', 's'); blob(63, 21, 1.5, 'r', 's'); blob(62, 34, 1.3, 'r', 's'); blob(14, 64, 1.3, 'r', 'i'); blob(40, 63.5, 1.1, 'r', 'i'); blob(7, 63, 1.2, 'r', 'i');
/* (PLAN 3, 12-01: the Polar Opening's warm ice round its east-wall door is gone with the door; its plot holds the huts) */
const track = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ('sikr'.includes(cell[y][x])) set(x, y, 'p'); };
track(30, 6, 31, 61);                                                          // the Traverse: the pier, the yard, the Plank, the Gap, the hull
track(2, 47, 69, 48);                                                          // the station's cross track, berm to berm and on to the openings
track(2, 20, 69, 21);                                                          // the track along the wall's foot
track(8, 22, 9, 42); track(5, 41, 7, 42); track(55, 22, 56, 46);   // (PLAN 3: the west crossing's track turns onto the tunnel track at row 41, clear of the Admiral's Tunnel)                                    // up to the two other crossings
track(14, 7, 54, 8);                                                           // behind the wall, along the dig
track(3, 39, 4, 46); track(65, 42, 66, 46);                                    // to the tunnel mouth, to the opening
track(42, 49, 43, 61); track(18, 49, 19, 61);                                  // the Flag Line, the seal track
/* PLAN 3 (12-01): the pads of the huts on the hole moved: the bunk hut stays west of the rim, the garage steps east, the mess + radio go to the Huts plot
   (was the Polar Opening), the yard to the old Weather Field, the balloon shed + weather masts behind the east berm */
const PADS = [[21, 38, 24, 43], [61, 36, 69, 46], [47, 38, 54, 44], [14, 38, 18, 42], [14, 51, 22, 56], [61, 50, 66, 55], [49, 50, 57, 57], [15, 9, 22, 10]];
PADS.forEach(q => { for (let y = q[1]; y <= q[3]; y++) for (let x = q[0]; x <= q[2]; x++) if ('sr'.includes(cell[y][x])) set(x, y, 'f'); });

/* ── PLAN 3 (2026-12-01, mondo: "an entry point into the earth ... in antarctica this is what their base and equipment would be set up around"):
   THE SOUTH HOLE. A round pit 70 m across (20 squares) in the middle of the Station, on the four plots that were the huts, the mast, the yard and
   the flag line. Rings, out from the middle: the pit `o` (not walked; its floor is a black glowing hole 13 m down, under steam) · the ice lip `i`
   (one square, the rail on its inner edge) · the rim road `p` (the flag line become the safety line). The rim stands as one level (`PIT.rim`):
   the spoil and the ice pushed up round the hole. THE LEDGE `q` on the west wall (PIT.ledge) where the Admiral's Tunnel comes out, and THE CUT RAMP
   `e` up the wall from its north end to the lip. THE ADMIRAL'S TUNNEL: a timber gallery `g` from its mouth in the west ice (x 5) east under the
   station to the ledge, between snow-covered walls `k`; the rim road crosses it on a timber deck. Heights: bake-antarctica.js (layout `pit`). ── */
const PIT = { cx: 36, cy: 46, r: 10, lip: 1, road: 1.6, rim: 14, floor: 1.2, ledge: 7, mouth: 5, tunnel: [44, 45], ledgeArc: [158, 206], rampArc: [122, 158], ledgeIn: 7.0, rampIn: 8.0 };
const pd = (x, y) => Math.hypot(x + 0.5 - PIT.cx, y + 0.5 - PIT.cy), pang = (x, y) => (Math.atan2(-(y + 0.5 - PIT.cy), x + 0.5 - PIT.cx) * 180 / Math.PI + 360) % 360;
for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const d = pd(x, y), a = pang(x, y);
    if (d < PIT.r) set(x, y, a >= PIT.ledgeArc[0] && a < PIT.ledgeArc[1] && d >= PIT.ledgeIn ? 'q' : a >= PIT.rampArc[0] && a < PIT.rampArc[1] && d >= PIT.rampIn ? 'e' : 'o');
    else if (d < PIT.r + PIT.lip) set(x, y, 'i');
    else if (d < PIT.r + PIT.lip + PIT.road) set(x, y, 'p'); }
/* the Admiral's Tunnel: the gallery from the mouth to the ledge, its two walls of drifted snow (west of the rim; the bunk hut's south wall is a wall too) */
for (let x = PIT.mouth; x < W; x++) { let inPit = false; for (const y of PIT.tunnel) { if (cell[y][x] === 'q') { inPit = true; continue; } set(x, y, 'g'); } if (inPit) break;
    for (const y of [PIT.tunnel[0] - 1, PIT.tunnel[1] + 1]) if (x > PIT.mouth && pd(x, y) >= PIT.r + PIT.lip + PIT.road && 'spfri'.includes(cell[y][x])) set(x, y, 'k'); }

/* PLAN 4: what stands on whole squares of its own, each a Meshy model (bake: districts/room.js). [x0, y0, x1, y1], both ends counted */
const ROCKS = [[3, 6, 6, 9], [54, 1, 57, 4], [2, 55, 5, 58], [62, 56, 64, 58], [14, 58, 16, 60]];
const SERACS = [[61, 22, 62, 23], [67, 22, 68, 23], [2, 23, 3, 24], [12, 23, 13, 24], [46, 22, 47, 23], [23, 23, 24, 24]];
const BERGS = { flat: [[3, 67, 8, 70], [12, 69, 14, 71], [50, 69, 54, 71]], arch: [64, 60, 69, 63] };
const DOCK = { water: [33, 60, 38, 71], ship: [34, 60, 37, 71] };
ROCKS.forEach(q => rect(...q, 'n')); SERACS.forEach(q => rect(...q, 'S'));
rect(...DOCK.water, 'z'); rect(...DOCK.ship, 'Q'); rect(39, 61, 40, 71, 'i');
BERGS.flat.forEach(q => rect(...q, 'B')); { const [x0, y0, x1, y1] = BERGS.arch; rect(x0, y0, x1, y1, 'B'); rect(x0 + 2, y0, x1 - 2, y1, 'A'); rect(x0 - 1, y1 + 1, x1 + 1, y1 + 2, 'i'); rect(x0, y0 - 1, x1, y0 - 1, 'i'); }
/* the wind bares the ice in long tongues (soft shapes, not blocks) */
for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (cell[y][x] === 's') { const n = Math.sin(x / 5.1 + y / 9) + Math.sin(y / 4.3 - x / 11); if (n > 1.2) cell[y][x] = 'i'; }

/* every plot's ports: the sides it is walked out of */
const MASS = 'xXrkzhoQBSn', OVER = 'tw', open = (x, y) => x >= 0 && y >= 0 && x < W && y < W && !MASS.includes(cell[y][x]) && !OVER.includes(cell[y][x]);
PLOTS.forEach(p => { const x0 = p.x * N, y0 = p.y * N, s = [];
    for (let i = 0; i < N; i++) { if (p.y > 0 && open(x0 + i, y0) && open(x0 + i, y0 - 1) && !s.includes('N')) s.push('N'); if (p.y < G - 1 && open(x0 + i, y0 + N - 1) && open(x0 + i, y0 + N) && !s.includes('S')) s.push('S');
        if (p.x > 0 && open(x0, y0 + i) && open(x0 - 1, y0 + i) && !s.includes('W')) s.push('W'); if (p.x < G - 1 && open(x0 + N - 1, y0 + i) && open(x0 + N, y0 + i) && !s.includes('E')) s.push('E'); }
    p.ports = s; });
/* check: every plot is walked to from the Station Yard */
{ const seen = new Uint8Array(W * W), st = [[30, 54]]; seen[54 * W + 30] = 1;
  while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (open(X, Y) && !seen[Y * W + X]) { seen[Y * W + X] = 1; st.push([X, Y]); } } }
  const cold = PLOTS.filter(p => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (seen[(p.y * N + y) * W + p.x * N + x]) return false; return true; });
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (open(x, y) && !seen[y * W + x]) cell[y][x] = y >= 60 ? 'z' : 'r';   // PLAN 4: a pocket nobody walks to is ridge (or water)
  let un = 0; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (open(x, y) && !seen[y * W + x]) un++;
  console.log('plots not reached: ' + (cold.map(p => p.id).join(' ') || 'none') + ' · open squares not reached: ' + un); }

const LEGEND = { o: 'THE SOUTH HOLE (not walked; 13 m down to a black glowing floor)', q: 'the ledge inside the hole (the Admiral\'s Tunnel comes out here)', e: 'the cut ramp up the hole\'s wall', g: 'the Admiral\'s Tunnel (a timber gallery)', s: 'snow', i: 'blue ice', p: 'packed track', f: 'packed snow / steel pad', x: 'the Ice Wall, lower tier (top 35 m over its foot)', X: 'the Ice Wall, upper tier (top 70 m)', t: 'THE LEDGE WALK on the wall (35 m up)', w: 'THE WINDOW through the upper tier, over the ship', v: 'THE BLUE CANYON (walked; 14 m down)', d: 'a stair down into the canyon', n: 'black rock peak', S: 'serac (a block of fallen ice)', B: 'iceberg', A: 'the way through the arch berg', Q: 'the icebreaker', r: 'ice ridge (cannot walk)', k: 'deep drift (cannot walk)', z: 'the sea', h: 'the ice round the Spaceship (cannot walk)' };
const WAYS = [
    { plot: 'P03-00', sq: [0.5, 0], side: 'T', kind: 'open', to: 'THE SPACESHIP · the Airlock', how: 'the collar on the hull (link antarctica_derelict)' },
    { plot: 'P03-03', sq: [4, 0.5], side: 'R', kind: 'hidden', to: 'THE SOUTH SHAFT · down to Hollow Earth', how: 'the lift cage under the gantry on the hole\'s north rim (link hollow_byrd, PLAN 3)' },
    { plot: 'P04-04', sq: [5, 4.5], side: 'B', kind: 'hq', to: 'DOOR HQ · Bay 3', how: 'door 90S, standing in the Station Yard' },
];
const layout = { area: 'Antarctica', version: 'plan-4', approved: 'PLAN 4 (the 70 m wall, the canyon, the Spaceship, the dock): mondo 12-24, "Build all of it"; plan 2 built on his 11-16 standing order; PLAN 3 (the South Hole) from the connected underground plan mondo approved 12-01', pit: PIT, wall: WALL, canyon: CANYON, hull: HULL, rocks: ROCKS, seracs: SERACS, bergs: BERGS, dock: DOCK, squareMeters: 3.5, plotCells: N, cols: G, rows: G, levelMeters: 1.75,
    districts: Object.fromEntries(Object.entries(DIST).map(([k, d]) => [k, d.name])), legend: LEGEND,
    rooms: [{ room: 'Antarctica', cols: G, rows: G, plots: PLOTS.map(p => ({ id: p.id, name: p.name, district: DIST[p.d].name, d: p.d, level: p.L, what: p.what, from: p.from, ports: p.ports, exit: p.way || null })), cells: cell.map(r => r.join('')) }],
    ways: WAYS };
const out = JSON.stringify(layout, null, 0).replace(/\{"id"/g, '\n{"id"').replace(/"cells":\[/, '\n"cells":[\n').replace(/","(?=[a-zA-Z]{72})/g, '",\n"') + '\n';
fs.writeFileSync(path.join(__dirname, 'antarctica-layout-2.json'), out);
fs.mkdirSync(path.join(__dirname, '../../areas/antarctica/districts'), { recursive: true });
fs.writeFileSync(path.join(__dirname, '../../areas/antarctica/layout.json'), out);

/* ── THE PICTURE ── */
const C = { bg: '#0d1218', ink: '#f2f5f8', dim: '#9aa6b2', id: '#c9d3dc', open: '#ffd24a', hidden: '#c58cff', hq: '#ff8a5c' };
const GROUND = { o: '#05070a', q: '#7a5a3a', e: '#b58cff', g: '#5a4630', s: '#eef3f7', i: '#a9d8ee', p: '#cfd6dc', f: '#a87f55', x: '#5fb0dc', X: '#2f86b8', t: '#f4f8fb', w: '#ffd24a', v: '#2a6fc0', d: '#b58cff', n: '#23262b', S: '#58a8d8', B: '#8fd0ea', A: '#ffffff', Q: '#c23a2a', r: '#7fb4d0', k: '#dfe6ee', z: '#1d4a66', h: '#2b2f38' };
const S = 150, c = S / N, MX = 330, MY = 160, MW = G * S, MH = G * S, LEGX = MX + MW + 250, Wd = LEGX + 640, TBY = MY + MH + 120, ROW = 19, Ht = TBY + 60 + PLOTS.length * ROW + 30;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const o = [], txt = (x, y, s, sz = 12, fill = C.ink, w = 400) => o.push(`<text x="${x}" y="${y}" font-size="${sz}" fill="${fill}" font-weight="${w}">${esc(s)}</text>`);
const tw = (s, sz) => s.length * sz * 0.58;
const wrap = (s, n) => { const ws = s.split(' '), ls = []; let l = ''; ws.forEach(w => { if ((l + ' ' + w).length > n) { ls.push(l); l = w; } else l = l ? l + ' ' + w : w; }); if (l) ls.push(l); return ls; };
txt(30, 44, 'ANTARCTICA · PLOT PLAN 4 (36 plots, six districts)', 24, C.ink, 700);
txt(30, 70, 'North is up. One square = 3.5 m, one plot = 12 x 12 squares, the zone = 252 m a side. L = level (1.75 m each) over the sea: the land climbs from the shelf (L1) to the foot of the wall (L11). Plan 4 (the 70 m wall, the canyon, the Spaceship, the dock) approved by mondo 12-24.', 12.5, C.dim);
for (const p of PLOTS) { const X = MX + p.x * S, Y = MY + p.y * S;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) o.push(`<rect x="${X + x * c}" y="${Y + y * c}" width="${c + 0.4}" height="${c + 0.4}" fill="${GROUND[cell[p.y * N + y][p.x * N + x]]}"/>`);
    o.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="${DIST[p.d].col}" fill-opacity=".16"/>`, `<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="none" stroke="#000" stroke-opacity=".45"/>`); }
const at = {}; PLOTS.forEach(p => { at[p.id] = p; });
for (const p of PLOTS) { const X = MX + p.x * S, Y = MY + p.y * S, nb = (dx, dy) => { const q = at[pid(p.x + dx, p.y + dy)]; return q && q.d === p.d; };
    const ln = (x1, y1, x2, y2) => o.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${DIST[p.d].col}" stroke-width="4"/>`, `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#000" stroke-width="1"/>`);
    if (!nb(0, -1)) ln(X, Y, X + S, Y); if (!nb(0, 1)) ln(X, Y + S, X + S, Y + S); if (!nb(-1, 0)) ln(X, Y, X, Y + S); if (!nb(1, 0)) ln(X + S, Y, X + S, Y + S); }
const label = (x, y, s, sz, fill, w = 700) => o.push(`<text x="${x}" y="${y}" font-size="${sz}" fill="${fill}" font-weight="${w}" stroke="#000" stroke-width="3.5" stroke-opacity=".9" paint-order="stroke">${esc(s)}</text>`);
for (const p of PLOTS) { const X = MX + p.x * S, Y = MY + p.y * S, ls = wrap(p.name.replace(MINE, ''), 19); ls.forEach((l, i) => label(X + 6, Y + 18 + i * 15, l, 12.5, C.ink)); label(X + 6, Y + 20 + ls.length * 15, `${p.d} · ${p.id} · L${p.L}`, 10, C.id, 600); }
for (const w of WAYS) { const p = at[w.plot], X = MX + p.x * S + w.sq[0] * c, Y = MY + p.y * S + w.sq[1] * c, col = C[w.kind], lw = Math.max(tw(w.to, 12), tw(w.how, 10.5)) + 14; let lx, ly, ax, ay;
    if (w.side === 'L') { lx = MX - 22 - lw; ly = Y - 16; ax = lx + lw; ay = ly + 17; } if (w.side === 'R') { lx = MX + MW + 22; ly = Y - 16; ax = lx; ay = ly + 17; }
    if (w.side === 'T') { lx = X - lw / 2; ly = MY - 62; ax = X; ay = ly + 34; } if (w.side === 'B') { lx = X - lw / 2 + 170; ly = MY + MH + 26; ax = lx + 20; ay = ly; }
    o.push(`<line x1="${X}" y1="${Y}" x2="${ax}" y2="${ay}" stroke="${col}" stroke-width="1.8"/>`, `<circle cx="${X}" cy="${Y}" r="8.5" fill="${col}" stroke="#000" stroke-width="2"/>`, `<rect x="${lx}" y="${ly}" width="${lw}" height="34" fill="#000" stroke="${col}" stroke-width="1.2"/>`);
    txt(lx + 7, ly + 14, w.to, 12, col, 700); txt(lx + 7, ly + 28, w.how, 10.5, '#d9dde0'); }
o.push(`<rect x="${MX}" y="${MY}" width="${MW}" height="${MH}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>`);
txt(MX - 4, MY + MH + 92, 'past the west, north and east lines: the range (mountains with snow)   ·   past the south line: the open sea', 11.5, C.dim);
let ly = MY - 40; const LX = LEGX;
const head = s => { txt(LX, ly, s, 14.5, C.ink, 700); ly += 22; };
const para = (s, n = 88, fill = '#d9dde0', sz = 11.8) => { wrap(s, n).forEach(l => { txt(LX, ly, l, sz, fill); ly += 15.5; }); };
const sw = (col, s, extra) => { o.push(`<rect x="${LX}" y="${ly - 11}" width="15" height="13" fill="${col}" stroke="#fff" stroke-opacity=".7"/>`); txt(LX + 24, ly, s, 12); if (extra) txt(LX + 24, ly + 14, extra, 10.5, C.dim); ly += extra ? 34 : 20; };
head('DISTRICTS  (one file each)');
for (const [k, d] of Object.entries(DIST)) sw(d.col, `${k} · ${d.name}  (${PLOTS.filter(p => p.d === k).length} plots)`, d.file);
txt(LX, ly, 'Shared: docs/areas/antarctica/layout.json + bake-antarctica.js (plan, heights, ways out, sky).', 10.5, C.dim); ly += 26;
head('GROUND'); Object.keys(LEGEND).forEach(k => sw(GROUND[k], LEGEND[k])); ly += 6;
head('WAYS  (all four are in the game today; none is new)');
const dot = (col, s) => { o.push(`<circle cx="${LX + 7}" cy="${ly - 4}" r="7" fill="${col}" stroke="#000" stroke-width="2"/>`); txt(LX + 24, ly, s, 12); ly += 20; };
dot(C.open, 'open'); dot(C.hidden, 'hidden, found later'); dot(C.hq, 'a DOOR HQ door'); ly += 8;
head('WHAT CHANGED FROM PLAN 1  (4 x 3, one district)');
['A zone of its own size: 36 plots in six districts (plan 1: 12 plots, one district). Each row is one idea, so you always know how far south you are.',
 'The Ice Wall is a real wall right across the zone, 35 m sheer, with ONE cut through it (the Gap). Plan 1 had it as three plots on the north edge.',
 'What is behind the wall is the hull: the Spaceship\'s collar moved from the station to the far side of the wall, the last thing you reach.',
 'The crevasse runs across the whole traverse (the old room\'s own idea) with three crossings: the Plank, an ice bridge, a snow bridge.',
 'The two ways down (the Admiral\'s Tunnel, the Polar Opening) stand where their own text puts them: behind the fuel drums west of the station, behind the east berm.',
 'New: the shelf ice and the sea on the south side (pier, landing, seals, floes). No front door of DOOR HQ, no reveal, no story gate: built like any zone.',
].forEach(s => { wrap(s, 86).forEach((l, i) => { txt(LX + (i ? 12 : 0), ly, (i ? '' : '· ') + l, 11.5, '#d9dde0'); ly += 15; }); ly += 3; });
ly += 8; head('NAMES + WHO LIVES HERE');
para('Names with "(label mine)" in the table are plain labels, yours to rename; the others are the old room\'s own words. Nordic, Yeti and Kaiju have Antarctica as their point of entry; the old room\'s Yeti and two Men in Black keep their lines.');
txt(30, TBY, 'EVERY PLOT  ·  what stands on it  ·  where the name comes from', 15, C.ink, 700);
const COLX = [30, 106, 356, 392, 1010];
['plot', 'name', 'L', 'what stands on it', 'comes from'].forEach((h, i) => txt(COLX[i], TBY + 26, h, 11, C.dim, 700));
PLOTS.forEach((p, i) => { const Y = TBY + 48 + i * ROW; if (i % 2 === 0) o.push(`<rect x="22" y="${Y - 14}" width="${Wd - 44}" height="${ROW}" fill="#fff" fill-opacity=".035"/>`);
    o.push(`<rect x="${COLX[0]}" y="${Y - 10}" width="10" height="11" fill="${DIST[p.d].col}" stroke="#fff" stroke-opacity=".6"/>`);
    txt(COLX[0] + 16, Y, p.id, 11.5, C.id); txt(COLX[1], Y, `${p.d} · ${p.name}`, 11.5, C.ink, 600); txt(COLX[2], Y, String(p.L), 11.5); txt(COLX[3], Y, p.what, 11.5); txt(COLX[4], Y, p.from, 11.5, '#cfd4d8'); });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Ht}" viewBox="0 0 ${Wd} ${Ht}" font-family="DejaVu Sans, Arial, sans-serif">${o.join('')}</svg>`;
const svgPath = path.join(__dirname, 'antarctica_plot_plan_2.svg'); fs.writeFileSync(svgPath, svg);
console.log(`antarctica plan 2: ${PLOTS.length} plots (${Object.keys(DIST).map(k => k + ' ' + PLOTS.filter(p => p.d === k).length).join(', ')}), ${Wd} x ${Ht}`);
(async () => {
    let pw; try { pw = require('playwright'); } catch (e) { try { pw = require('/opt/node-tools/node_modules/playwright'); } catch (e2) { console.log('no playwright: open the .svg in a browser and save a PNG'); return; } }
    const exe = '/opt/pw-browsers/chromium'; const b = await pw.chromium.launch(fs.existsSync(exe) ? { executablePath: exe, args: ['--headless', '--no-sandbox'] } : {});
    const pg = await b.newPage({ viewport: { width: Wd, height: Ht } });
    await pg.setContent(`<body style="margin:0;background:${C.bg}">${svg}</body>`); await pg.screenshot({ path: path.join(__dirname, 'antarctica_plot_plan_2.png') }); await b.close(); fs.unlinkSync(svgPath);
    console.log('wrote antarctica_plot_plan_2.png');
})();
