#!/usr/bin/env node
/* bake-hyperbolea.js — HYPERBOLEA, THE ROOM (2026-11-30, the thread "Build Hyperbolea, the room"; repo-only tooling, never uploaded).

       node bake-hyperbolea.js [--dry-run]      writes the room between HYPERBOLEA-BEGIN / END in data.js, and its two link rows
       node bake-hyperbolea.js --check          reads the baked room back (load-data.js) and compares every open square's height with the plan

   mondo 11-30 (the plan doc "Sword and sorcery area plan", his ten answers): a sword-and-sorcery land joined to Hollow Earth, "the land the
   Flood never reached": no advanced civilization (that is AGARTHA, never linked to this), lawlessness, monsters, heroes and sorcerers. 20 plots.
   THE ROOM IS ITS HEIGHT PLAN: docs/plans/world-polish/plans/hyperbolea.js (60 x 48 squares of 3.5 m, levels 1 to 16, 1 level = 1.75 m), built
   and checked by the plan tool itself (draw-plan.js `build` + `check`: a FAIL stops the bake). `site_prebuilt_hollow_earth_ug_hyperbolea`,
   (MOVED 2026-11-30, mondo: on the SURFACE under a real sky, world plots -27..-23 x 8..11, straight south of Came A Lot's Forest; the walls are a
   natural ridge, THE NATURAL EDGE below. Was: under layer, -5..-1 x 14..17, south of Hollow Earth's Nesting Ground. The id keeps its old name.)

   WHAT THE TOOL LAYS (shared by the five districts):
   - THE GROUND: every open square of the plan is flat at its own level (terrain.slope.cells, four corners a square); two squares a level or
     more apart are a LEDGE you hop down. A way's RAMP squares tilt (one level over two squares). No `gen`: the room is open land under the
     cavern's sky, and what you cannot walk is HIGHER GROUND: every closed square (rock, the plan's mass) stands at least one whole level over
     every open square it touches (straight up: owner-rules "beside a wall or an edge the ground goes straight up"), and the rock rises away
     from the ways to the cavern's wall. In the Mushroom Jungle the mass is a bank under jungle trees and giant caps.
   - THE WATER (`w`): black-blue water 0.3 m under the lowest ground beside it, its bed 1.2 m under (bake-ug.js's sump numbers: the brim is
     under a step, nobody is trapped); a `fall` where the river drops to the Serpent Temple's pool and at the head of the Falls.
   - THE STAIRS: each `stairs` pair of the plan is one cut stone flight on its LOW square (two levels in one square, 45 degrees).
   - THE FOUND WAYS: each `found` row is a `climb` (vine, rope, chain, handholds, a ladder) on the low side of its ledge.
   - THE CITY WALL (`f`): the ground under it stays at the wall's foot; the wall is mud brick drawn in code with an unseen wall inside it.
   - THE WAYS IN: the Old Oak's trail (the room's `doors` row `ow_h_m25_8`, a walked seam with Came A Lot's Forest, its twin = bake-camelot.js OUT) and
     `colosseum_pit` (DOOR_HQ.links, between HYPERBOLEA-LINKS-BEGIN / END: a hidden draught, the Colosseum's beast cages <-> the Pit's cages).
   A DISTRICT FILE (docs/areas/hyperbolea/districts/<S G J C R>.js, one thread a file; R = the Skull Crag: K is The Cavern's letter in this zone's map) exports `build(ctx)`. Squares are the PLAN's (x east,
   y south). ctx: C, LV, r2, rnd, gx gz (a square's north-west corner, metres) mx mz (its middle), lv(x, y) h(x, y) tile(x, y) open(x, y)
   free(x, y) take(x, y) onWay(x, y) district(x, y); P(key, x, y, o) a blocker on a square's middle; dec(key, x, y, o) decor off the middle;
   at(key, fx, fy, o) decor at an exact point; tree(kind, x, y, h, o); feat(row); look(id, fx, fy, rot, fn, y) a drawn thing (fn gets the
   sheet: box cyl roof quad shell frame); building(id, [x0, y0, x1, y1, front], h, o, parts) a WALK-IN (hollow texbuilding + its drawn look;
   x1 / y1 one past the last square; front 'N' 'S' 'E' 'W' = the door's side); put(B, key, lx, lz, o) a prop inside a building;
   piece(name, key, fx, fy, o) one of the Meshy SET PIECES (docs/areas/hyperbolea/set-pieces.js names the keys; a piece with no key yet only
   keeps its squares clear, see `hold`); hold(name, x0, y0, x1, y1) squares kept clear for a later thread; solid(x0, y0, x1, y1, h) an unseen
   wall over whole squares; npc(race, x, y, face, say). `reach`: [[x, y, name]] squares the bake proves are walked to from the Bone Gate.
   Notes: docs/notes/areas-complexes.md "HYPERBOLEA, THE ROOM". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), CHECK = process.argv.includes('--check');
const DP = require('./docs/plans/world-polish/draw-plan.js');
const plan = require('./docs/plans/world-polish/plans/hyperbolea.js');
const ROOM = 'site_prebuilt_hollow_earth_ug_hyperbolea', SITE = 'prebuilt_hollow_earth', PART = 'ug_hyperbolea';
const C = 3.5, LV = 1.75;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");

/* ── the plan, built and checked by its own tool ── */
const B = DP.build(plan); DP.check(B, { noRoom: true });
if (B.FAIL.length) throw new Error('the plan fails draw-plan.js:\n  ' + B.FAIL.join('\n  '));
const W = B.W, H = B.H, N = B.N, T = B.T, L = B.L, RAMP = B.RAMP;
const DN0 = plan.doors[0][0];   // the Bone Gate's column (the trail north)
const HX = W * C / 2, HZ = H * C / 2;
const gx = c => r2(-HX + c * C), gz = c => r2(-HZ + c * C), mx = c => r2(-HX + (c + 0.5) * C), mz = c => r2(-HZ + (c + 0.5) * C);
const inG = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
const open = (x, y) => inG(x, y) && B.isOpen(x, y);
const isW = (x, y) => inG(x, y) && T[y][x] === 'w', isF = (x, y) => inG(x, y) && T[y][x] === 'f';
const rampOf = (x, y) => RAMP[x + ',' + y] || null;
const plotOf = (x, y) => B.plotOf(x, y), distOf = (x, y) => { const p = plotOf(x, y); return p ? p.d : null; };
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = D4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
let seed = 30112026; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/* ── THE SHEETS ── */
const U = n => 'urban:' + n;
const TX = { steppe: 'calm_redgrass', jungle: 'leaves', ash: 'calm_sand', crag: 'calm_scorched', sand: 'hz_stone_13', pave: 'hz_floor_13', road: 'dirt_2', rock: 'hz_stone_10',
    brick: 'hz_brick_12', bronze: 'copper', dark: 'hz_stone_02', wood: U('WoodGeneric1a'), wood2: U('WoodGeneric1b'), thatch: U('WoodGeneric2a'), boards: U('WoodFlooring1d'), plaster: U('PlasterWallStucco2a'), bone: 'hz_stone_05' };
const LANDY = 0;
const MUD = 0xf0d8b0, MUD2 = 0xd8b088, BRONZE = 0xc88a3a, BONE = 0xe8e0c8, BLACK = 0x3a3440, TIMBER = 0x4a3424;

/* ── THE WATER: each run of `w` squares on one plan level; its rim = the lowest dry ground beside it ── */
const RIM = new Map(), POOLS = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isW(x, y) || RIM.has(x + ',' + y)) continue; const comp = [[x, y]], seen = new Set([x + ',' + y]); let lo = Infinity;
    for (let i = 0; i < comp.length; i++) { const [a, b] = comp[i]; for (const [dx, dy] of D4) { const X = a + dx, Y = b + dy; if (open(X, Y)) lo = Math.min(lo, L[Y][X]); else if (isW(X, Y) && L[Y][X] === L[b][a] && !seen.has(X + ',' + Y)) { seen.add(X + ',' + Y); comp.push([X, Y]); } } }
    const rim = isFinite(lo) ? Math.min(lo, L[y][x]) : L[y][x]; comp.forEach(([a, b]) => RIM.set(a + ',' + b, rim)); POOLS.push({ rim, sq: comp }); }
const SUMP_TOP = 0.3, SUMP_DEPTH = 0.8, INSET = 0.5;   // the water is DRAWN 0.3 m under its rim (the engine sinks a sheet INSET under its row's y), 0.8 m deep; the squares stay at the rim and the row carves its own eased basin (data.js THE SHALLOW RIM), so the shore is a slope, never a step

/* ── THE GROUND: one height a square (metres), hard = flat with a straight face where it meets another height ── */
const hgt = new Float32Array(W * H).fill(NaN), hard = new Uint8Array(W * H), FOOT = new Float32Array(W * H).fill(NaN);   // FOOT: the level a closed square's neighbours must clear
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x;
    if (open(x, y)) { hgt[o] = L[y][x] * LV; hard[o] = 1; FOOT[o] = L[y][x] + (rampOf(x, y) ? 0.25 : 0); }
    else if (isW(x, y)) { const rim = RIM.get(x + ',' + y); hgt[o] = rim * LV; hard[o] = 1; FOOT[o] = rim; } }
/* the city wall's foot: the lowest open ground beside it (the city's side); a wall square with none takes its neighbour wall's */
{ let todo = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isF(x, y)) todo.push([x, y]);
  for (let pass = 0; pass < 8 && todo.length; pass++) { const next = [], got = [];
      todo.forEach(([x, y]) => { let lo = Infinity; for (const [dx, dy] of (pass ? D4 : D8)) { const X = x + dx, Y = y + dy; if (!inG(X, Y)) continue; if (pass ? (isF(X, Y) && !isNaN(hgt[Y * W + X])) : (open(X, Y) && !rampOf(X, Y))) lo = Math.min(lo, pass ? hgt[Y * W + X] / LV : L[Y][X]); }
          if (isFinite(lo)) got.push([x, y, lo]); else next.push([x, y]); });
      got.forEach(([x, y, lo]) => { const o = y * W + x; hgt[o] = lo * LV; hard[o] = 1; FOOT[o] = lo; }); todo = next; }
  todo.forEach(([x, y]) => { const o = y * W + x; hgt[o] = L[y][x] * LV; hard[o] = 1; FOOT[o] = L[y][x]; }); }
/* the rock and the mass: one whole level over everything walked beside it, an `r` square never under its plan level, rising away from the ways */
const HI = 16;
/* THE NATURAL EDGE (2026-11-30, mondo: "i'm not really feeling the big walls as the boundary of the room ... Mountains and rocks or skulls and
   bones or trees or whatever for natural boundaries"): the room is on the SURFACE now (south of Came A Lot's Forest, under a real sky), and the
   rock within three squares of its line is no cavern wall but a RIDGE: 4 to 9 levels over the ground it backs, rising and falling along the line
   (two slow waves, so it reads as peaks and saddles), lower on the north where it is the forest's wooded rise (3 to 5). Past the line the world
   map's own land carries on (`terrain.edges.world`): the ring of plots round the room is bare rock on the map, so mountains stand behind it. */
const ridgeLv = (x, y) => { const w = 0.5 + 0.25 * Math.sin(x * 0.37 + y * 0.29) + 0.25 * Math.sin(x * 0.11 - y * 0.17 + 1.3), north = y <= 3 && x > 3 && x < W - 4;
    return north ? 3 + 2 * w : 4 + 5 * w; };
/* THE LOW LIPS: the rock along a lookout's edge is a kerb 0.45 of a level high (over a step, under the eye), so the land is SEEN from it. (12-24: the kerb is gone: the lip is level ground, a bone fence on its outer edge, an unseen rail in the fence)
   THE SKULL'S SEAT: the rock between the Crag Stair's first landing and its top terrace stays one level over the ground beside it: the Skull Crag's face (hb_skull_cliff) stands in it (a thing past the room's edge is cut by the cavern's wall: the skull stands inside) */
const LIPS = [[27, 11, 35, 11], [48, 36, 52, 36], [55, 36, 58, 36]], SEAT = [[43, 39, 47, 41]], inRects = (R, x, y) => R.some(q => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3]);
const edgeDist = (x, y) => Math.min(x, y, W - 1 - x, H - 1 - y);
/* THE GATE'S MOUTH (2026-12-01, mondo: the Bone Gate's view north was a wall): the ridge either side of the trail north dips to a saddle, a level over
   the trail at its side, rising back to the ridge four squares out, so the land past the line lies at the gate's own height and the Forest is seen */
const mouthLv = (x, y) => (y <= 4 && Math.abs(x - DN0) <= 7) ? Math.max(0.6, (Math.abs(x - DN0) - 1.5) * 1.1 + y * 0.6) : Infinity;
{ const ring = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (!isNaN(hgt[o])) continue; let need = -Infinity;
      for (const [dx, dy] of D8) { const X = x + dx, Y = y + dy; if (inG(X, Y) && !isNaN(FOOT[Y * W + X])) need = Math.max(need, FOOT[Y * W + X] + 1); }
      if (need === -Infinity) continue; const jungle = distOf(x, y) === 'J' && T[y][x] !== 'r', edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
      let lv = Math.max(need, T[y][x] === 'r' ? L[y][x] : -Infinity); if (!jungle) lv += Math.min(mouthLv(x, y), hash(x, y) * 0.5 + (edge ? 3 + hash(y, x) * 2 : 0));
      if (inRects(LIPS, x, y)) { lv = need - 1 + 0.02; hard[o] = 1; } else if (inRects(SEAT, x, y)) lv = need;
      ring.push([x, y, lv]); }
  const BASE = new Float32Array(W * H).fill(NaN); ring.forEach(([x, y, lv]) => { BASE[y * W + x] = lv; });
  ring.forEach(([x, y, lv]) => { hgt[y * W + x] = lv * LV; });
  let q = ring.map(r => [r[0], r[1]]);
  while (q.length) { const next = [];
      q.forEach(([x, y]) => { for (const [dx, dy] of D4) { const X = x + dx, Y = y + dy; if (!inG(X, Y) || !isNaN(hgt[Y * W + X]) || next.some(n => n[0] === X && n[1] === Y)) continue; next.push([X, Y]); } });
      const vals = next.map(([x, y]) => { let s = 0, n = 0, m = -Infinity; for (const [dx, dy] of D8) { const X = x + dx, Y = y + dy; if (inG(X, Y) && !isNaN(hgt[Y * W + X]) && !open(X, Y) && !isW(X, Y) && !isF(X, Y)) { s += hgt[Y * W + X]; n++; m = Math.max(m, hgt[Y * W + X]); } }
          const jungle = distOf(x, y) === 'J', edge = x === 0 || y === 0 || x === W - 1 || y === H - 1;
          let base = -Infinity; for (const [dx, dy] of D8) { const X = x + dx, Y = y + dy; if (inG(X, Y) && !isNaN(BASE[Y * W + X])) base = Math.max(base, BASE[Y * W + X]); }
          /* inland the rock stays low (2.5 levels over the ground it stands by: the land is seen across it); within three squares of the room's edge it is THE NATURAL EDGE's ridge */
          const cap = inRects(SEAT, x, y) ? base * LV : edgeDist(x, y) <= 3 ? (base + Math.min(ridgeLv(x, y), mouthLv(x, y))) * LV : (base + 2.5) * LV;
          return [Math.min(cap, (n ? (s / n + m) / 2 : HI * LV) + (jungle ? 0.2 + hash(x, y) * 0.5 : (0.7 + hash(x, y) * 1.3) * LV) + (edge && !jungle && mouthLv(x, y) === Infinity ? 2 * LV : 0)), base]; });
      next.forEach(([x, y], i) => { hgt[y * W + x] = vals[i][0]; BASE[y * W + x] = vals[i][1]; }); q = next; } }
/* ══ THE NEW ROCK (2026-12-24, the rebuild): every rock square has a flat TOP on whole half-levels, mesa by mesa (slow noise picks each table's height);
   bake-hyperbolea-land.py cuts the cliffs (strata, basalt columns) round them from land.json, inside the squares the plan already closes. ══ */
const TOPM = new Float32Array(W * H).fill(NaN), isRock = (x, y) => inG(x, y) && !hard[y * W + x] && !inRects(LIPS, x, y);
{ const n2 = (x, y, s) => { const f = (a, b) => hash(a * 7 + s, b * 11 + 3 * s), X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, q = t => t * t * (3 - 2 * t); return (f(X, Y) * (1 - q(u)) + f(X + 1, Y) * q(u)) * (1 - q(v)) + (f(X, Y + 1) * (1 - q(u)) + f(X + 1, Y + 1) * q(u)) * q(v); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = y * W + x; if (!isRock(x, y)) continue; const d = distOf(x, y), e = edgeDist(x, y);
      /* the ground it stands by: the nearest walked squares' highest level */
      let base = -Infinity, dn = 99; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const X = x + i, Y = y + j; if (!inG(X, Y) || isNaN(FOOT[Y * W + X])) continue; const q = Math.max(Math.abs(i), Math.abs(j)); if (q < dn - 0.01) { dn = q; base = FOOT[Y * W + X]; } else if (q <= dn + 0.01) base = Math.max(base, FOOT[Y * W + X]); }
      if (base === -Infinity) base = hgt[o] / LV - 2;
      let lv;
      if (inRects(SEAT, x, y)) lv = base + 1;
      else if (d === 'J' && T[y][x] !== 'r') lv = base + 1.5;
      else { const t = n2(x / 4.2, y / 4.2, 5), step = t < 0.34 ? 1.5 : t < 0.6 ? 2.5 : 4; lv = base + step + (e <= 2 ? 1.5 + 5 * n2(x / 5, y / 5, 9) : 0) + (d === 'R' && e <= 3 ? 3 : 0); lv = Math.min(lv, base + Math.max(1, mouthLv(x, y))); }
      TOPM[o] = Math.round(lv * 2) / 2 * LV; hard[o] = 0; } }
const topAt = (x, y) => inG(x, y) ? TOPM[y * W + x] : NaN;
const hOf = (x, y) => isRock(x, y) ? r2(topAt(x, y)) : r2(hgt[y * W + x]);                 // a square's ground, metres (a ramp square: its middle)
/* a square's four corners: an open square is level (a ramp square tilts); a rock square stands straight up on its own lines (data.js THE SHEER SQUARES) to its table's top, never less
   than 2.2 m over the walked ground beside it, so nobody walks or drops onto it; the ground under it is drawn low (`low`): the cliffs' own model is what is seen */
const soft = (x, y) => inG(x, y) && !hard[y * W + x];
const WALKTOP = new Map(), walkTop = (x, y) => { const k = x + ',' + y; if (WALKTOP.has(k)) return WALKTOP.get(k); let t = isRock(x, y) ? topAt(x, y) : hgt[y * W + x];
    for (const [dx, dy] of D8) { const X = x + dx, Y = y + dy; if (inG(X, Y) && !isRock(X, Y)) t = Math.max(t, hgt[Y * W + X] + 2.2); } WALKTOP.set(k, t); return t; };
const LOWSQ = Buffer.alloc(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (isRock(x, y) && edgeDist(x, y) > 0) LOWSQ[y * W + x] = 1;   // (the room's own edge squares are drawn at their height: the land outside starts there)
const CORN = new Map(), slope = Buffer.alloc(W * H * 8);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 8, rp = open(x, y) ? rampOf(x, y) : null, sf = soft(x, y);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach((q, k) => { let h = sf ? walkTop(x, y) : hgt[y * W + x];
        if (rp) h = (L[y][x] + 0.25 * (rp[0] ? (q[0] ? 1 : -1) * rp[0] : (q[1] ? 1 : -1) * rp[1])) * LV;
        CORN.set(x + ',' + y + ',' + k, h); slope.writeInt16LE(Math.round(h * 100), o + k * 2); }); }

/* ── THE PAINT: one sheet a square ── */
const PAL = [TX.steppe, TX.jungle, TX.ash, TX.crag, TX.sand, TX.pave, TX.road, TX.rock], PF = 4, PR = C / PF, paint = new Uint8Array(W * PF * H * PF);
const WAYT = 'pPqQdD', GROUND = { S: TX.steppe, G: TX.ash, J: TX.jungle, C: TX.steppe, K: TX.crag, R: TX.crag };
const sheetOf = (x, y) => { const t = T[y][x], d = distOf(x, y);
    if (t === 't') return TX.steppe; if (t === 'j') return TX.jungle; if (t === 'b') return TX.ash; if (t === 'h') return TX.crag; if (t === 's') return TX.sand; if (t === 'c' || t === 'f') return TX.pave;
    if (WAYT.indexOf(t) >= 0) return TX.road; return GROUND[d] || TX.rock; };
/* THE SOFT EDGES (2026-12-24): four paint squares a square, each reading the ground a little way off (slow noise), so two grounds meet along a wandering line, never a stair-step; the city's paving keeps its laid edge */
{ const wob = (x, y, s) => 0.42 * (Math.sin(x * 1.7 + s + 1.3 * Math.sin(y * 1.1 + s)) + 0.6 * Math.sin(x * 3.9 - y * 2.3 + s * 2));
  for (let j = 0; j < H * PF; j++) for (let i = 0; i < W * PF; i++) { const fx = (i + 0.5) / PF, fy = (j + 0.5) / PF, x = Math.floor(fx), y = Math.floor(fy); let key = sheetOf(x, y);
      if (key !== TX.pave && key !== TX.sand) { const X = Math.max(0, Math.min(W - 1, Math.floor(fx + wob(fx, fy, 1)))), Y = Math.max(0, Math.min(H - 1, Math.floor(fy + wob(fy, fx, 4)))), k2 = sheetOf(X, Y); if (k2 !== TX.pave && k2 !== TX.sand) key = k2; }
      paint[j * W * PF + i] = PAL.indexOf(key) + 1; } }

/* ── the lists the room is written from ── */
const BLK = new Set(), F = [], ARCH = [], props = [], npc = [], taken = new Set(), errs = [], count = {}, HELD = [], PIECES_PUT = [];
const feat = row => { F.push(row); return row; };
const WAYSQ = new Set(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (WAYT.indexOf(T[y][x]) >= 0) WAYSQ.add(x + ',' + y);
(plan.doors || []).forEach(d => taken.add(d[0] + ',' + d[1]));

/* THE STAIRS: one cut flight a pair, on the low square, from its far edge up to the line between the two */
const STAIRSQ = new Map();
(plan.stairs || []).forEach(([a, b], i) => { const la = L[a[1]][a[0]], lb = L[b[1]][b[0]]; if (la === lb) return; const hi = la > lb ? a : b, lo = hi === a ? b : a, dx = hi[0] - lo[0], dy = hi[1] - lo[1];
    if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error('a stair between squares that do not touch: ' + a + ' / ' + b);
    const h0 = r2(Math.min(la, lb) * LV), h1 = r2(Math.max(la, lb) * LV); if ((h1 - h0) / C > 1.01) throw new Error('a stair too steep for one square: ' + a + ' / ' + b);
    const row = dx ? { x0: dx > 0 ? gx(lo[0]) : gx(lo[0] + 1), z0: mz(lo[1]), x1: dx > 0 ? gx(lo[0] + 1) : gx(lo[0]), z1: mz(lo[1]) } : { x0: mx(lo[0]), z0: dy > 0 ? gz(lo[1]) : gz(lo[1] + 1), x1: mx(lo[0]), z1: dy > 0 ? gz(lo[1] + 1) : gz(lo[1]) };
    feat(Object.assign({ k: 'ramp', id: 'hyp:stair' + i, absY: true }, row, { w: C, h0, h1, stairs: true, model: 'stone', edge: 0.01 }));
    STAIRSQ.set(lo[0] + ',' + lo[1], hi); taken.add(lo[0] + ',' + lo[1]); taken.add(hi[0] + ',' + hi[1]); });
count.stairs = STAIRSQ.size;

/* THE FOUND WAYS: a climb on the low side of its ledge, 1.05 m out from the line (bake-ug.js: nearer, it stands half inside the face) */
const LOOKS = [[/vine/i, 'vine'], [/chain/i, 'chain'], [/rope/i, 'rope'], [/ladder/i, 'ladder']], CLIMBS = [];
(plan.found || []).forEach((f, i) => { const a = f.from, b = f.to, la = L[a[1]][a[0]], lb = L[b[1]][b[0]], hi = la > lb ? a : b, lo = hi === a ? b : a, dx = hi[0] - lo[0], dy = hi[1] - lo[1];
    if (Math.abs(dx) + Math.abs(dy) !== 1 || la === lb) throw new Error('a found way that is no ledge: ' + f.name);
    const lineX = dx ? gx(Math.max(hi[0], lo[0])) : mx(lo[0]), lineZ = dy ? gz(Math.max(hi[1], lo[1])) : mz(lo[1]), face = dy < 0 ? 0 : dy > 0 ? 180 : dx > 0 ? 90 : 270;
    const look = (LOOKS.find(q => q[0].test(f.name)) || [0, 'wall'])[1];
    feat({ k: 'climb', id: 'hyp:found' + i, x: r2(lineX - dx * 1.05), z: r2(lineZ - dy * 1.05), face, look, y0: r2(Math.min(la, lb) * LV), y1: r2(Math.max(la, lb) * LV) });
    CLIMBS.push([lo, hi]); taken.add(lo[0] + ',' + lo[1]); taken.add(hi[0] + ',' + hi[1]); });
count.climbs = CLIMBS.length;

/* THE BRIDGES: a plank deck from one square over to another (the rope bridge over the river) */
(plan.bridges || []).forEach(([a, b], i) => { const ew = a[1] === b[1], y = r2(L[a[1]][a[0]] * LV), x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
    feat(ew ? { k: 'bridge', absY: true, id: 'hyp:bridge' + i, x0: r2(gx(x0 + 1) - 0.6), z0: mz(a[1]), x1: r2(gx(x1) + 0.6), z1: mz(a[1]), w: 2.4, y, key: 'wood_planks', rails: true }
            : { k: 'bridge', absY: true, id: 'hyp:bridge' + i, x0: mx(a[0]), z0: r2(gz(y0 + 1) - 0.6), x1: mx(a[0]), z1: r2(gz(y1) + 0.6), w: 2.4, y, key: 'wood_planks', rails: true });
    taken.add(a[0] + ',' + a[1]); taken.add(b[0] + ',' + b[1]); });

/* THE WATER'S SHEETS: one `stream` a rectangle of a pool, laid along the axis whose ends are rock; a `fall` where one water drops to another */
POOLS.forEach((p, pi) => { const set = new Set(p.sq.map(q => q[0] + ',' + q[1])), used = new Set(), top = r2(p.rim * LV - SUMP_TOP + INSET);
    p.sq.slice().sort((a, b) => a[1] - b[1] || a[0] - b[0]).forEach(([x, y]) => { if (used.has(x + ',' + y)) return; let w = 1; while (set.has((x + w) + ',' + y) && !used.has((x + w) + ',' + y)) w++;
        let h = 1; rows: for (;;) { for (let i = 0; i < w; i++) if (!set.has((x + i) + ',' + (y + h)) || used.has((x + i) + ',' + (y + h))) break rows; h++; }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add((x + i) + ',' + (y + j));
        let endsX = 0, endsY = 0; for (let j = 0; j < h; j++) { if (open(x - 1, y + j)) endsX++; if (open(x + w, y + j)) endsX++; } for (let i = 0; i < w; i++) { if (open(x + i, y - 1)) endsY++; if (open(x + i, y + h)) endsY++; }
        const horiz = endsX === endsY ? w >= h : endsX < endsY;
        feat({ k: 'stream', absY: true, key: 'water', pts: horiz ? [[r2(gx(x) + 0.2), r2(gz(y) + h * C / 2)], [r2(gx(x + w) - 0.2), r2(gz(y) + h * C / 2)]] : [[r2(gx(x) + w * C / 2), r2(gz(y) + 0.2)], [r2(gx(x) + w * C / 2), r2(gz(y + h) - 0.2)]]   /* (0.2 m in from each end: the water's squares are the ones its line walks, data.js hqFluidGrid) */, w: (horiz ? h : w) * C, y: top, depth: SUMP_DEPTH }); });
    /* where this water touches a lower water: the fall */
    const seenF = new Set(); p.sq.forEach(([x, y]) => { for (const [dx, dy] of D4) { const X = x + dx, Y = y + dy; if (!isW(X, Y) || set.has(X + ',' + Y)) continue; const rim2 = RIM.get(X + ',' + Y); if (rim2 >= p.rim) continue;
        const k = dx ? ('x' + Math.max(x, X)) : ('y' + Math.max(y, Y)); if (seenF.has(k)) continue; seenF.add(k);
        const run = p.sq.filter(q => (dx ? q[0] === x : q[1] === y) && isW(q[0] + dx, q[1] + dy) && !set.has((q[0] + dx) + ',' + (q[1] + dy)));
        const lo = Math.min(...run.map(q => dx ? q[1] : q[0])), hiq = Math.max(...run.map(q => dx ? q[1] : q[0]));
        feat({ k: 'fall', key: 'water', x: dx ? gx(Math.max(x, X)) : r2((gx(lo) + gx(hiq + 1)) / 2), z: dy ? gz(Math.max(y, Y)) : r2((gz(lo) + gz(hiq + 1)) / 2), face: dy > 0 ? 180 : dy < 0 ? 0 : dx > 0 ? 90 : 270, w: (hiq - lo + 1) * C, y0: r2(top - INSET - 0.05), y1: r2(rim2 * LV - SUMP_TOP - 0.1) }); } }); });
count.water = POOLS.length;

/* ── the drawn sheet (bake-katana.js's, the same part rows): box cyl roof quad + a building's shell and door frame ── */
function sheet() {
    const P = [];
    const add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; if (x) Object.assign(o, x); P.push(o); return o; };
    const A = { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h: r2(h) }, key, tint, o),
        dome: (x, y, z, r, h, key, tint, o) => add({ s: 'dome', p: [r2(x), r2(y), r2(z)], r, h: r2(h), seg: 12, rings: 4 }, key, tint, o),
        roof: (form, x, y, z, w, h, d, key, tint, o) => add({ s: 'roof', form, p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], roof: true }, key, tint, o),
        quad: (x, y, z, w, h, key, tint, o) => add({ s: 'quad', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h)] }, key, tint, o),
        /* a walk-in's four walls: three plain faces and the front with its doorway cut (the door's column of the hollow texbuilding under it) */
        shell(w, h, d, key, tint, door, uv, gain) { const e = 0.05, Wd = w + 2 * e, Dp = d + 2 * e, x = uv ? (gain ? { uv, gain } : { uv }) : null;
            add({ s: 'box', p: [0, 0, 0], size: [Wd, h, Dp], top: false, faces: 'blr' }, key, tint, x);
            add({ s: 'quad', p: [0, 0, r2(Dp / 2)], size: [Wd, h], ry: 0, hole: [r2(door.lx), r2(door.cw), 2.2] }, key, tint, x); },
        frame(door, d, key, tint) { A.box(door.lx - door.cw / 2 - 0.1, 0, d / 2 + 0.1, 0.2, 2.4, 0.2, key, tint); A.box(door.lx + door.cw / 2 + 0.1, 0, d / 2 + 0.1, 0.2, 2.4, 0.2, key, tint); A.box(door.lx, 2.25, d / 2 + 0.1, door.cw + 0.5, 0.2, 0.2, key, tint); } };
    return A;
}
function texbDoor(w, door) { const Lw = Math.max(2, w) - 0.12, cols = Math.max(1, Math.round(Lw / 1.75)), cw = Lw / cols; let col = Math.floor((cols - 1) / 2); if (door >= 1) col = Math.min(cols - 1, Math.round(door) - 1); return { lx: -Lw / 2 + (col + 0.5) * cw, cw }; }
const ROT = { S: 0, W: 90, N: 180, E: 270 };

/* ── THE SET PIECES (the thread "Make Hyperbolea's set pieces"): name -> catalogue key, once its GLB is on R2 and in the catalogue ── */
const PIECES = require('./docs/areas/hyperbolea/set-pieces.js');
let CAT = {}, RACES = [], D = null;
D = require('./load-data.js').loadGameData(); CAT = vm.runInContext('DOOR_HQ.catalogue', D); RACES = vm.runInContext('AVAILABLE_RACES', D);
const need = key => { if (!CAT[key]) throw new Error('not in the catalogue: ' + key); return key; };

const REACHSQ = new Set(), SOLIDSQ = new Set();
const ctx = { C, LV, N, W, H, r2, rnd, hash, gx, gz, mx, mz, plan, B, TX, U, MUD, MUD2, BRONZE, BONE, BLACK, TIMBER, sheet, errs, props, F, npcs: npc, CAT, count,
    lv: (x, y) => L[y][x], h: hOf, tile: (x, y) => T[y][x], open, district: distOf, onWay: (x, y) => WAYSQ.has(x + ',' + y),
    free: (x, y) => open(x, y) && !rampOf(x, y) && !taken.has(x + ',' + y) && !WAYSQ.has(x + ',' + y), take: (x, y) => taken.add(x + ',' + y), isTaken: (x, y) => taken.has(x + ',' + y),
    feat,
    P(key, x, y, o) { need(key); if (!open(x, y)) { errs.push(key + ': not open ground at ' + x + ',' + y); return; } if (taken.has(x + ',' + y)) errs.push(key + ': square taken ' + x + ',' + y); if (WAYSQ.has(x + ',' + y) && !(o && o.onWay)) errs.push(key + ': stands on a way at ' + x + ',' + y);
        taken.add(x + ',' + y); BLK.add(x + ',' + y); const r = Object.assign({ key, x: mx(x), z: mz(y) }, o || {}); delete r.onWay; props.push(r); },
    dec(key, x, y, o) { need(key); if (!open(x, y)) { errs.push(key + ': not open ground at ' + x + ',' + y); return; } props.push(Object.assign({ key, x: r2(mx(x) + (rnd() - 0.5) * 1.6), z: r2(mz(y) + (rnd() - 0.5) * 1.6), face: Math.round(rnd() * 360), noBlock: true }, o || {})); },
    at(key, fx, fy, o) { need(key); props.push(Object.assign({ key, x: gx(fx), z: gz(fy) }, o || {})); },
    tree(kind, x, y, h, o) { if (taken.has(x + ',' + y) || WAYSQ.has(x + ',' + y) || !inG(x, y) || rampOf(x, y)) return false; taken.add(x + ',' + y); F.push(Object.assign({ k: 'tree', x: r2(mx(x) + (rnd() - 0.5)), z: r2(mz(y) + (rnd() - 0.5)), kind, h: r2(h), r: 0.6 }, o || {})); return true; },
    look(id, fx, fy, rot, fn, y) { const a = sheet(); fn(a); const row = { k: 'arch', id: 'hyp:' + id + ':look', x: gx(fx), z: gz(fy), rot: rot || 0, parts: a.P }; if (y != null) row.y = r2(y); ARCH.push(row); return row; },
    /* an unseen wall over whole squares x0..x1, y0..y1 (inclusive), h metres over the ground under it */
    solid(x0, y0, x1, y1, h) { const w = (x1 - x0 + 1) * C, d = (y1 - y0 + 1) * C, cx = r2((gx(x0) + gx(x1 + 1)) / 2), cz = r2((gz(y0) + gz(y1 + 1)) / 2);
        /* (a wall's box runs t / 2 past each end, data.js hqWallPieces: the run is drawn that much shorter, so the box ends on the squares' edge) */
        const e = Math.max(0.01, Math.abs(w - d) / 2);
        F.push(w >= d ? { k: 'wall', x0: r2(cx - e), z0: cz, x1: r2(cx + e), z1: cz, h: r2(h), t: r2(d), ghost: true, rail: false } : { k: 'wall', x0: cx, z0: r2(cz - e), x1: cx, z1: r2(cz + e), h: r2(h), t: r2(w), ghost: true, rail: false });
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { taken.add(x + ',' + y); SOLIDSQ.add(x + ',' + y); BLK.add(x + ',' + y); } },
    /* the lookout fence: bone panels, two a square, on a square row's outer edge (`side` 'n' | 's'), an unseen rail in them */
    fence(x0, x1, y, side) { const z = side === 's' ? gz(y + 1) - 0.4 : gz(y) + 0.4, g = r2(L[side === 's' ? y - 1 : y + 1][x0] * LV); for (let x = x0; x <= x1; x++) for (const s of [0.25, 0.75]) props.push({ key: need('hb_bone_fence'), x: r2(gx(x) + s * C), z: r2(z), y: g, face: hash(x, s * 40) < 0.5 ? 180 : 0, h: r2(1.25 + hash(x * 3, s * 80) * 0.12), sunk: true, noSeat: true, noBlock: true });
        F.push({ k: 'wall', x0: gx(x0), z0: r2(z), x1: gx(x1 + 1), z1: r2(z), h: 1.3, t: 0.3, ghost: true, rail: false }); },
    top: (x, y) => r2(topAt(x, y)),
    building(id, q, h, o, parts) { const [sx0, sy0, sx1, sy1, side] = q, ew = side === 'E' || side === 'W', fw = (ew ? sy1 - sy0 : sx1 - sx0) * C, fd = (ew ? sx1 - sx0 : sy1 - sy0) * C, cx = gx((sx0 + sx1) / 2), cz = gz((sy0 + sy1) / 2), rot = ROT[side];
        const g = hgt[sy0 * W + sx0];
        for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) { if (!open(x, y) || rampOf(x, y)) errs.push(id + ': not on level open ground at ' + x + ',' + y); else if (Math.abs(hgt[y * W + x] - g) > 0.01) errs.push(id + ': its squares are not one level at ' + x + ',' + y); if (WAYSQ.has(x + ',' + y)) errs.push(id + ': stands on a way at ' + x + ',' + y); if (taken.has(x + ',' + y) && !(plan.doors || []).some(q => q[0] === x && q[1] === y) && !REACHSQ.has(x + ',' + y)) errs.push(id + ': square taken ' + x + ',' + y); taken.add(x + ',' + y); }   /* (a way in may stand inside a building: the Pit's Beast Cages hold the hidden way) */
        const row = Object.assign({ k: 'texbuilding', id: 'hyp:' + id, seed: 1, x: cx, z: cz, w: fw, d: fd, rot, storeys: 1, h, skin: false, hollow: true, leaf: 'leaf_shabby_wood', leafDouble: false, keyIn: TX.plaster, floorIn: TX.boards }, o || {});
        F.push(row); const a = sheet(), door = texbDoor(fw, row.door); parts(a, fw, fd, door);
        ARCH.push({ k: 'arch', id: 'hyp:' + id + ':look', x: cx, z: cz, rot, parts: a.P });
        /* the square outside the door stays clear */
        { const fx = side === 'E' ? sx1 : side === 'W' ? sx0 - 1 : null, fy = side === 'S' ? sy1 : side === 'N' ? sy0 - 1 : null; const t = rot * Math.PI / 180, wx = cx + door.lx * Math.cos(t) - (fd / 2 + 1.75) * Math.sin(t), wz = cz + door.lx * Math.sin(t) + (fd / 2 + 1.75) * Math.cos(t);
          const dxq = Math.floor((wx + HX) / C), dyq = Math.floor((wz + HZ) / C); if (!open(dxq, dyq)) errs.push(id + ': its door opens on closed ground at ' + dxq + ',' + dyq); else if (Math.abs(hgt[dyq * W + dxq] - g) > 0.3) errs.push(id + ': a step at its door (' + dxq + ',' + dyq + ')'); taken.add(dxq + ',' + dyq); void fx; void fy; }
        const t = rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); count.buildings = (count.buildings || 0) + 1;
        return { at: (lx, lz) => [r2(cx + lx * c - lz * s), r2(cz + lx * s + lz * c)], face: f => (180 + rot + f) % 360   /* a prop's `face` is a compass heading (0 north); 0 here = it looks at the door */, fw, fd, door, cx, cz, rot, g: r2(g), row }; },
    put(Bd, key, lx, lz, o) { need(key); const p = Bd.at(lx, lz), r = Object.assign({ key, x: p[0], z: p[1] }, o || {}); if (r.face != null) r.face = Bd.face(r.face); props.push(r); },
    /* squares kept clear for a later thread (a set piece not made yet, a quest's spot) */
    hold(name, x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) taken.add(x + ',' + y); HELD.push({ name, x0, y0, x1, y1 }); },
    /* one of the Meshy set pieces at an exact point (fractions of squares); with no key yet, nothing is placed and the bake says so */
    piece(name, fx, fy, o) { const key = PIECES[name]; if (!(name in PIECES)) throw new Error('not a set piece: ' + name); if (!key || !CAT[key]) { PIECES_PUT.push(name + ': WAITING (no key yet)'); return false; } props.push(Object.assign({ key, x: gx(fx), z: gz(fy) }, o || {})); PIECES_PUT.push(name + ': ' + key); return true; },
    npc(race, x, y, face, say) { if (RACES.indexOf(race) < 0) throw new Error('not a unit: ' + race); if (!open(x, y)) { errs.push(race + ': not open ground at ' + x + ',' + y); return; } taken.add(x + ',' + y); const n = { x: mx(x), z: mz(y), face: face || 0, race }; if (say) n.say = say; npc.push(n); } };

/* ── THE CITY WALL: each run of `f` squares on one top level is a mud-brick block with a parapet, an unseen wall inside it ── */
{ const used = new Set(), parts = {};
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isF(x, y) || used.has(x + ',' + y)) continue; const top = L[y][x], foot = hgt[y * W + x];
      const same = (X, Y) => isF(X, Y) && !used.has(X + ',' + Y) && L[Y][X] === top && Math.abs(hgt[Y * W + X] - foot) < 0.01;
      let w = 1; while (same(x + w, y)) w++; let h = 1; rows: for (;;) { for (let i = 0; i < w; i++) if (!same(x + i, y + h)) break rows; h++; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add((x + i) + ',' + (y + j));
      const tall = r2(top * LV - foot); if (tall < 1) continue; ctx.solid(x, y, x + w - 1, y + h - 1, tall);
      const a = sheet(), ww = w * C, dd = h * C, tower = top >= 9, UV = { uv: [3, 3], gain: 2.1 };
      if (tower && Math.abs(ww - dd) < 0.1) { /* a ROUND tower inside its whole squares: a battered foot, a drum, a crown of merlons, a bronze dome */
          const R = ww / 2 - 0.1, T2 = tall + 3.5; a.cyl(0, 0, 0, R, 2.2, TX.brick, MUD2, { r2: R - 0.35, seg: 16, uv: [3, 3], gain: 2.1 }); a.cyl(0, 2.2, 0, R - 0.35, T2 - 2.2, TX.brick, MUD, { r2: R - 0.55, seg: 16, uv: [3, 3], gain: 2.1 });
          a.cyl(0, T2, 0, R - 0.5, 0.5, TX.brick, MUD2, { r2: R, seg: 16, uv: [3, 3], gain: 2.1 }); a.cyl(0, T2 + 0.5, 0, R, 0.7, TX.brick, MUD, { seg: 16, uv: [3, 3], gain: 2.1 });
          for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5; a.box((R - 0.3) * Math.sin(t), T2 + 1.2, (R - 0.3) * Math.cos(t), 0.95, 0.9, 0.5, TX.brick, MUD2, { ry: i * 36, uv: [3, 3], gain: 2.1 }); }
          a.cyl(0, T2 * 0.62, 0, R - 0.38, 0.35, TX.bronze, BRONZE, { seg: 16 }); a.cyl(0, T2 + 1.2, 0, R - 1.1, 1.2, TX.brick, MUD, { seg: 14, uv: [3, 3], gain: 2.1 }); a.dome(0, T2 + 2.4, 0, R - 0.9, R * 1.15, TX.bronze, BRONZE, { seg: 16, rings: 6 }); a.cyl(0, T2 + 2.4 + R * 1.15 - 0.2, 0, 0.14, 2.2, TX.bronze, BRONZE, { r2: 0.02, seg: 6 }); }
      else {
      a.box(0, 0, 0, ww, tall, dd, TX.brick, MUD, UV);
      if (tall > 3) a.box(0, tall - 0.9, 0, ww + 0.24, 0.3, dd + 0.24, TX.brick, MUD2, UV);   /* a string course under the parapet */
      const n = Math.max(1, Math.round((ww >= dd ? ww : dd) / 1.75));
      for (let i = 0; i < n; i += 2) for (const s of [-1, 1]) { if (ww >= dd) a.box(-ww / 2 + (i + 0.5) * (ww / n), tall, s * (dd / 2 - 0.35), ww / n * 0.9, 0.9, 0.7, TX.brick, MUD2, UV); else a.box(s * (ww / 2 - 0.35), tall, -dd / 2 + (i + 0.5) * (dd / n), 0.7, 0.9, dd / n * 0.9, TX.brick, MUD2, UV); }
      if (tower) a.box(0, tall + 0.9, 0, ww - 0.9, 0.3, dd - 0.9, TX.bronze, BRONZE); }
      ARCH.push({ k: 'arch', id: 'hyp:wall:' + x + '_' + y, x: r2(gx(x) + ww / 2), z: r2(gz(y) + dd / 2), rot: 0, y: r2(foot), parts: a.P }); count.walls = (count.walls || 0) + 1; }
  void parts; }

props.push({ key: 'hyp_land', x: 0, z: 0, face: 180, y: LANDY, sunk: true, noSeat: true, noBlock: true });   // THE CLIFFS (bake-hyperbolea-land.py)
/* ── the districts ── */
const DIST = {}; ['S', 'G', 'J', 'C', 'R'].forEach(d => { const f = path.join(REPO, 'docs/areas/hyperbolea/districts', d + '.js'); if (fs.existsSync(f)) DIST[d] = require(f); });
Object.keys(DIST).forEach(d => (DIST[d].reach || []).forEach(q => { taken.add(q[0] + ',' + q[1]); REACHSQ.add(q[0] + ',' + q[1]); }));   // a place the bake proves is reached stays clear of every district's props
Object.keys(DIST).forEach(d => DIST[d].build(ctx));

/* ── THE JUNGLE IS THE WALL (district J's mass): jungle trees, palms and giant caps on the banks between its glades ── */
{ let trees = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (open(x, y) || isW(x, y) || isF(x, y) || distOf(x, y) !== 'J' || T[y][x] === 'r' || taken.has(x + ',' + y)) continue; const v = hash(x * 3 + 1, y * 5 + 2);
      if (v > 0.8) continue; const kind = v < 0.3 ? 'palm' : v < 0.52 ? 'tree_52' : v < 0.66 ? 'fae_cap' : v < 0.74 ? 'fae_bloom_tree' : 'fl_jungle_tree';
      F.push({ k: 'tree', x: r2(mx(x) + (hash(x, y * 7) - 0.5) * 1.6), z: r2(mz(y) + (hash(x * 7, y) - 0.5) * 1.6), kind, h: r2(kind === 'fae_cap' ? 4 + hash(x + 9, y) * 5 : 6 + hash(x + 5, y + 3) * 5), r: 0.8 }); trees++; }
  count.jungleTrees = trees; }

/* ── THE NATURAL EDGE, DRESSED (2026-11-30, the move to the surface; mondo: "Mountains and rocks or skulls and bones or trees or whatever"): the ridge
   round the land (THE NATURAL EDGE above) carries what the land beside it would grow or leave: on the north, the forest's own trees come over the rise
   from Came A Lot; on the steppe and the giant's ground, red boulders, bleached skulls and bone heaps, a lone tree; on the crag, boulders and the
   great canyon rocks; past the city wall, boulders and scrub trees. The jungle's ridge is its own trees (above). Never on a way, a ramp or the pass. ── */
{ const n = { trees: 0, rocks: 0, bones: 0, crags: 0 }, ROCKS = ['wdes_rock_1_red', 'wdes_rock_2_red', 'wdes_rock_3_red'], BONES = ['skull_pile', 'cattle_skull', 'wdes_bison_skull'], FOREST_T = ['tree', 'tree_2', 'tree_3', 'tree_5'];
  const pass = (x, y) => y <= 5 && Math.abs(x - DN0) <= 4;
  const put = (key, x, y, o) => { if (!inner(x, y)) return; props.push(Object.assign(distOf(x, y) === 'R' && /wdes/.test(key) ? { tint: 0x6e6880 } : {}, { key, y: r2(topAt(x, y) - 0.1), sunk: true, noSeat: true, x: mx(x), z: mz(y), face: Math.round(hash(x + 31, y + 7) * 360), noBlock: true }, o || {})); };
  /* a thing on a table stands where rock lies all round its square: nearer the edge the layers step back from under it */
  const inner = (x, y) => D8.every(q => !inG(x + q[0], y + q[1]) || (isRock(x + q[0], y + q[1]) && topAt(x + q[0], y + q[1]) >= topAt(x, y) - 0.9));
  let lastCrag = -99;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ed = edgeDist(x, y); if (ed > 3 || open(x, y) || isW(x, y) || isF(x, y) || taken.has(x + ',' + y) || WAYSQ.has(x + ',' + y) || rampOf(x, y) || pass(x, y)) continue;
      const d = distOf(x, y); if (d === 'J' && T[y][x] !== 'r') continue;   // the jungle's bank: its own trees
      const v = hash(x * 5 + 3, y * 3 + 11), north = y <= 3 && x > 3 && x < W - 4;
      if (north) { if (v < 0.55 && walkTop(x, y) < topAt(x, y) + 0.1 && D4.every(q => !inG(x + q[0], y + q[1]) || isRock(x + q[0], y + q[1]))) { F.push({ k: 'tree', x: r2(mx(x) + (hash(x, y * 7) - 0.5) * 1.6), z: r2(mz(y) + (hash(x * 7, y) - 0.5) * 1.6), kind: FOREST_T[Math.floor(hash(x + 2, y + 9) * 4)], h: r2(7 + hash(x + 5, y + 3) * 5), r: 0.8 }); n.trees++; }
          else if (v < 0.66) { put(ROCKS[Math.floor(hash(x, y + 5) * 3)], x, y); n.rocks++; } continue; }
      /* the great canyon rocks: one about every eleven squares along the outer two rows of the crag and the giant's ground */
      if ((d === 'R' || d === 'G') && ed >= 1 && ed <= 2 && (x + y) - lastCrag >= 11 && v < 0.5) { put('wdes_canyon_rock', x, y, { face: Math.round(hash(x, y) * 4) * 90 }); lastCrag = x + y; n.crags++; continue; }
      if (d === 'S' || d === 'G') { if (v < 0.2) { put(BONES[Math.floor(hash(x + 3, y) * 3)], x, y); n.bones++; } else if (v < 0.38) { put(ROCKS[Math.floor(hash(x, y + 5) * 3)], x, y); n.rocks++; }
          continue; }
      if (d === 'R') { if (v < 0.08) { put('skull_pile', x, y); n.bones++; } else if (v < 0.42) { put(ROCKS[Math.floor(hash(x, y + 5) * 3)], x, y); n.rocks++; } continue; }
      /* the city's side (south of the Thieves' Quarter and the Pit): boulders and scrub trees */
      if (v < 0.28) { put(ROCKS[Math.floor(hash(x, y + 5) * 3)], x, y); n.rocks++; } }
  count.edge = n; }

/* a prop over a rock square stands at its own height (`sunk`), never on the square's unseen top: the Skull Crag's face, the Bone Gate's ribs, the furniture at the Black Tower's east wall */
props.forEach(p => { const x = Math.floor((p.x - gx(0)) / C), y = Math.floor((p.z - gz(0)) / C); if (p.sunk || !isRock(x, y)) return; const inTower = x === 59 && y >= 37 && y <= 40;
    p.y = p.key === 'hb_skull_cliff' ? 25.45 : inTower ? (p.y >= 1 ? p.y : 16 * LV + (p.y || 0)) : p.y >= 1 ? Math.max(p.y, r2(topAt(x, y) - 0.3)) : r2(topAt(x, y) - 0.3 + (p.y || 0)); p.sunk = true; p.noSeat = true; });

/* ── THE CLIFFS' UNSEEN WALLS (2026-12-24): what is drawn as rock is solid rock. Every rock square within one square of walked ground stands behind an unseen block over
   whole squares, up to its own table's top : the walker and the camera stop at its face and a fight never offers its square ── */
{ const need2 = (x, y) => isRock(x, y) && !SOLIDSQ.has(x + ',' + y) && D8.some(q => { const X = x + q[0], Y = y + q[1]; return inG(X, Y) && !isRock(X, Y); }), used = new Set(); let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!need2(x, y) || used.has(x + ',' + y)) continue; const t0 = walkTop(x, y);
      const ok = (X, Y) => inG(X, Y) && need2(X, Y) && !used.has(X + ',' + Y) && Math.abs(walkTop(X, Y) - t0) < 0.95;
      let w = 1; while (ok(x + w, y)) w++; let h = 1; if (w === 1) while (ok(x, y + h)) h++;
      let top = -Infinity; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { used.add((x + i) + ',' + (y + j)); top = Math.max(top, walkTop(x + i, y + j)); }
      const cx = r2((gx(x) + gx(x + w)) / 2), cz = r2((gz(y) + gz(y + h)) / 2), e = Math.max(0.01, (Math.max(w, h) - 1) * C / 2), o = { h: 0.6, y: r2(top + 0.6), t: C, block: true, ghost: true, rail: false };
      F.push(Object.assign(w >= h ? { k: 'wall', x0: r2(cx - e), z0: cz, x1: r2(cx + e), z1: cz } : { k: 'wall', x0: cx, z0: r2(cz - e), x1: cx, z1: r2(cz + e) }, o)); n++; }
  F.push({ k: 'wall', x0: -10.21, z0: -3.2, x1: -10.19, z1: -3.2, h: 1.75, y: 7, t: 0.6, block: true, ghost: true, rail: false });   // the moat's corner by the gate road: a body that stepped off there stood on one spot between two banks (find-softlocks.js); it stands on the bank
  count.cliffWalls = n; }

/* ── THE WALK CHECK: from the Bone Gate, every open square the plan reaches on foot is reached with the blockers in (a step up over a ledge is
   refused, a drop is walked, a stair, a climb and the bridge are both ways); every `reach` square a district names is walked to ── */
{ const blk = BLK;
  const LINK = {}; const both = (a, b) => { (LINK[a + ''] = LINK[a + ''] || []).push(b); (LINK[b + ''] = LINK[b + ''] || []).push(a); };
  (plan.stairs || []).forEach(([a, b]) => both(a, b)); (plan.bridges || []).forEach(([a, b]) => both(a, b)); CLIMBS.forEach(([a, b]) => both(a, b));
  const reach = useBlk => { const st = plan.start, seen = new Set([st + '']), q = [st];
      for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; const nb = D4.map(d => [x + d[0], y + d[1]]).concat(LINK[[x, y] + ''] || []);
          for (const [X, Y] of nb) { const k = X + ',' + Y; if (seen.has(k) || !open(X, Y) || (useBlk && blk.has(k))) continue; const linked = (LINK[[x, y] + ''] || []).some(q2 => q2[0] === X && q2[1] === Y);
              if (!linked && L[Y][X] - L[y][x] > 0.6) continue; seen.add(k); q.push([X, Y]); } } return seen; };
  const all = reach(false), withB = reach(true), lost = [...all].filter(k => !withB.has(k) && !blk.has(k));
  if (lost.length) errs.push('the dressing cuts the walk: ' + lost.length + ' square(s) no longer reached, e.g. ' + lost.slice(0, 8).join(' '));
  Object.keys(DIST).forEach(d => (DIST[d].reach || []).forEach(q => { if (!withB.has(q[0] + ',' + q[1])) errs.push('not reached on foot from the Bone Gate: ' + q[2] + ' (' + q[0] + ',' + q[1] + ')'); }));
  count.walked = all.size; count.blockers = blk.size; }
props.forEach(p => { if (!CAT[p.key]) errs.push('not in the catalogue: ' + p.key); });
if (errs.length) { console.log(errs.join('\n')); if (!DRY) throw new Error(errs.length + ' problems'); }

/* ── THE WAYS IN: the two link rows (DOOR_HQ.links), written between their own markers ── */
/* (2026-11-30, mondo: "move hyperbolea to the surface ... south of the camelot kingdom forest"): the cleft from Hollow Earth's Nesting Ground is gone; the
   way in is THE OLD OAK'S TRAIL, a walked seam from Came A Lot's Forest (the Old Oak's plot, world -25,7) south through the pass to the Bone Gate: a
   door row of this room (`doors` below) and its twin in the Forest (bake-camelot.js OUT, `ow_h_m25_8`). The hidden way stays: both ends are on the surface now. */
const CAGES = { x: 8.75, z: -36.75 };           // the Colosseum's plaza, beside the east beast wagon at the Gate of Death (docs/areas/afterlife/districts/O.js)
const DN = plan.doors[0], DS = plan.doors[1];
const FOREST = 'site_prebuilt_camelot_ow_forest', SEAM = 'ow_h_m25_8';   // the seam's id: the Old Oak's plot (-25, 7), its south side (ow-move.js seamId)
const DOORS = [{ id: SEAM, wall: 'n', x: mx(DN[0]), way: 'trail', label: 'CAME A LOT · THE FOREST', sub: 'THE BONE GATE · NORTH OVER THE PASS TO THE OLD OAK', action: { room: FOREST, at: SEAM }, desc: 'The trail climbs out of the pass between the ribs and goes down north into the trees.' }];
const LINKS = [
    "        { id: 'colosseum_pit', route: 'seams', leaf: 'leaf_cell', secret: true,   // HYPERBOLEA (2026-11-30, mondo's yes on the plan doc): the hidden way, a DRAUGHT at both ends (on the surface since 11-30: a tunnel, not a shaft)",
    "          a: { site: 'prebuilt_vatican', part: 'plots', wall: 'free', x: " + CAGES.x + ", z: " + CAGES.z + ", face: 0, sub: 'THE BEAST TUNNEL · UNDER THE GATE OF DEATH' },",
    "          b: { site: '" + SITE + "', part: '" + PART + "', wall: 'free', x: " + mx(DS[0]) + ", z: " + r2(gz(DS[1] + 1) - 0.6) + ", face: 0, sub: 'THE BEAST TUNNEL · TO THE COLOSSEUM' },",
    "          why: 'the Colosseum\\'s beasts were never shipped in; the cages by the Gate of Death stand over a tunnel, and what comes along it was caught in a land the empire does not put on maps', note: 'it smells of animals', draft: true },",
];

/* ── the room ── */
const sp = plan.start, SH = 30;   // an open room: no roof (the shell's height is only its box)
const names = B.PLOTS.map(p => ['P' + String(p.bx).padStart(2, '0') + '-' + String(p.by).padStart(2, '0'), p.name, p.d, p.level]);
const districts = {}; Object.keys(plan.districts).forEach(k => { districts[k] = plan.districts[k].name; });
const SUNS = [   /* under the real sky since 11-30: the clock's sun lights the land; these two are the places' own glows (seen at dusk and night) */
    { x: mx(10), y: r2(6 * LV + 16), z: mz(32), color: 0x9affc8, intensity: 0.5, dist: 90, decay: 1.3 },        // the Mushroom Jungle's green glow
    { x: mx(54), y: r2(16 * LV + 18), z: mz(40), color: 0xb89aff, intensity: 0.7, dist: 90, decay: 1.3 },       // the Black Tower's violet
];
/* THE FAR LAND: red tables west and north-east, one burning mountain behind the Crag */
const VISTA = ['world', { k: 'cone', side: 's', out: 380, at: -40, w: 1150, rise: 1.9 }, { k: 'mesa', side: 'w', out: 260, at: -60, w: 900, rise: 1.9, turn: 30 }, { k: 'mesa', side: 'e', out: 260, at: -40, w: 900, rise: 1.9, turn: 200 }, { k: 'mesa', side: 's', out: 300, at: 620, w: 800, rise: 1.8 }];
const Lr = [];
Lr.push("        /* HYPERBOLEA-BEGIN — HYPERBOLEA, THE ROOM (2026-11-30, mondo's yes on the plan doc \"Sword and sorcery area plan\"): written by `node bake-hyperbolea.js` from docs/plans/world-polish/plans/hyperbolea.js + docs/areas/hyperbolea/districts/. Never hand-edit between the markers. */");
Lr.push('        ' + ROOM + ': {');
Lr.push("            label: 'HYPERBOLEA',");
Lr.push("            sub: 'THE RED STEPPE · THE FALLEN GIANT · THE MUSHROOM JUNGLE · THE WICKED CITY · THE SKULL CRAG',");
Lr.push("            kind: 'box', site: '" + SITE + "', part: '" + PART + "',");
Lr.push("            /* THE ONE WORLD (moved 2026-11-30, mondo): on the SURFACE, 5 x 4 plots straight south of Came A Lot's Forest (-27..-23 x 3..7); the Bone Gate's plot is south of the Old Oak's */");
Lr.push("            world: { hub: 'kingdom', layer: 'surface', wx: -27, wy: 8 },");
Lr.push('            shell: { w: ' + r2(2 * HX) + ', d: ' + r2(2 * HZ) + ', h: ' + SH + ', wallH: ' + SH + ', dadoH: 1, open: true, edge: \'open\',');
Lr.push('                     floor: ' + J(TX.steppe) + ', wall: ' + J(TX.rock) + ', dado: ' + J(TX.rock) + ', trim: ' + J(TX.rock) + ', ceiling: ' + J(TX.rock) + ', apron: ' + J(TX.steppe) + ', skirt: ' + J(TX.rock) + ', apronColor: 0xffffff, floorColor: 0x8a8278, wallColor: 0x5e5850, dadoColor: 0x4a443e,');
Lr.push('                     pipes: false, strips: false, lights: [], mood: { lamp: 0xffb070, glow: 0xff9a50, strip: 0xffd0a0, light: 0xfff0d8, ambient: 0.56 }, plate: { x: ' + mx(sp[0]) + ', z: ' + mz(sp[1]) + ', y: ' + r2(hOf(sp[0], sp[1]) + 4.2) + ' },');
/* THE SKY (2026-11-30): a hot dusty day over the land on the clock (HQ_WORLD_CLOCK.dayLook has its warm haze), the far sights of the map, a range of its own south */
Lr.push("                     sky: { night: 0, tint: 0xb8a890, tintAmt: 0.3, stars: 0.5, nebula: 0.3, day: 1, clouds: 0.25, fog: { color: 0xd2b08a, amount: 0.5, top: 0.06, band: 0.5, density: 0.006 }, scenery: 'none', landmarks: 'world', vista: " + J(VISTA) + " },");
Lr.push("                     look: { name: 'HYPERBOLEA', retro: { enabled: true, preset: 'amber', pixelSize: 1, ditherStrength: 0.36, grain: 0.024, tintAmount: 0.22, levels: 26 }, cin: { vignette: true, vigAmount: 0.32, vigSize: 0.56 }, nightMood: 0.15, bloom: 0.26 },");
Lr.push('                     suns: ' + J(SUNS) + ' },');
Lr.push("            parti: 'The land the Flood never reached, behind the mountains south of Came A Lot: from the Bone Gate the red steppe falls away to a walled city of mud brick and bronze round its fighting pit, a dead giant lies along the east, a jungle of giant mushrooms fills the west, and over all of it the Black Tower stands on the Skull Crag.',");
Lr.push("            typology: 'grid',");
Lr.push('            plots: { cell: ' + C + ', plot: ' + (N * C) + ', nx: ' + (W / N) + ', nz: ' + (H / N) + ', districts: ' + J(districts) + ', names: ' + J(names) + ' },');
Lr.push('            terrain: {');
Lr.push('                res: 0.875, floor: ' + J(TX.steppe) + ', cliff: ' + J('hz_stone_07') + ', path: ' + J(TX.road) + ", stairs: 'stone',");
Lr.push('                noise: { amp: 0, scale: 5 }, crag: false, stalactites: false,');
Lr.push("                /* THE HORIZON READS THE MAP: the land past every line is the world's own ground (bare rock round the room: mountains), the trail north opens the pass */");
Lr.push('                backdrop: false, edges: { world: true, reach: 440, ways: [{ side: \'n\', at: ' + mx(DN[0]) + ' }] },');
Lr.push('                /* THE HEIGHTS ARE THE PLAN: every open square flat at its level (four corners a square, cm; a ramp square tilts); a ledge is a real drop; the rock stands a level over everything walked */');
Lr.push('                slope: { cells: { res: ' + C + ', x0: ' + gx(0) + ', z0: ' + gz(0) + ', nx: ' + W + ', nz: ' + H + ", d: '" + slope.toString('base64') + "', sheer: true, low: '" + LOWSQ.toString('base64') + "' } },");
Lr.push('                paint: { pal: ' + J(PAL) + ", t: 'u8', res: " + PR + ', x0: ' + (gx(0) + PR / 2) + ', z0: ' + (gz(0) + PR / 2) + ', nx: ' + W * PF + ', nz: ' + H * PF + ", d: '" + Buffer.from(paint).toString('base64') + "' },");
Lr.push('                features: [');
F.concat(ARCH).forEach(f => Lr.push('                    ' + J(f) + ','));
Lr.push('                ],');
Lr.push('            },');
Lr.push('            doors: [');
DOORS.forEach(d => Lr.push('                ' + J(d) + ','));
Lr.push('            ],');
Lr.push('            counters: [],');
Lr.push('            props: [');
for (let i = 0; i < props.length; i += 4) Lr.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ',');
Lr.push('            ],');
Lr.push('            agents: [],');
Lr.push('            npcSpots: ' + J(npc) + ',');
Lr.push('            onlineSpots: [],');
Lr.push('            lines: ' + J([
    '“Which way is the sea?” “There is no sea.” “There was a flood.” “Not here.”',
    '“Who rules this land?” “Whoever is standing.”',
    '“The giant fell in my grandfather’s time.” “And his?” “And his.”',
    '“The tower was not there last year.” “It was always there.” “Both.”',
    '“You are from above.” “How do you know?” “You asked the price first.”',
]) + ',');
Lr.push('            spawn: { x: ' + mx(sp[0]) + ', z: ' + mz(sp[1]) + ', face: 180 },');
Lr.push('        },');
Lr.push('        /* HYPERBOLEA-END */');
fs.writeFileSync(path.join(REPO, 'docs/areas/hyperbolea/land.json'), JSON.stringify({ W, H, C, LV, x0: gx(0), z0: gz(0),
    kind: [...Array(H).keys()].map(y => [...Array(W).keys()].map(x => isRock(x, y) ? 'r' : isF(x, y) ? 'f' : isW(x, y) ? 'w' : rampOf(x, y) ? 'p' : 'o').join('')),
    dist: [...Array(H).keys()].map(y => [...Array(W).keys()].map(x => distOf(x, y) === 'J' && T[y][x] === 'r' ? 'S' : (distOf(x, y) || 'S')).join('')),
    h: [...Array(H).keys()].map(y => [...Array(W).keys()].map(x => isRock(x, y) ? r2(topAt(x, y)) : r2(hgt[y * W + x] - (rampOf(x, y) ? LV * 0.25 : 0)))) }));
const BLOCK = Lr.join('\n') + '\n';
console.log(ROOM + ' ' + JSON.stringify(Object.assign({ squares: [W, H], shellH: SH, features: F.length + ARCH.length, props: props.length, natives: npc.length, kb: Math.round(BLOCK.length / 1024) }, count)));
if (PIECES_PUT.length) console.log('THE SET PIECES: ' + PIECES_PUT.join(' · '));
if (HELD.length) console.log('HELD FOR LATER: ' + HELD.map(h => h.name + ' [' + h.x0 + ',' + h.y0 + ' to ' + h.x1 + ',' + h.y1 + ']').join(' · '));

if (CHECK) {
    const info = vm.runInContext('hqTerrainInfo', D)(ROOM); let bad = 0, n = 0; if (!info) throw new Error('the room is not in data.js yet: bake it first');
    const feet = vm.runInContext('hqTerrainFeet', D);
    /* a district's own flight (a field ramp, e.g. the Black Tower's stairs) stands its square off the plan on purpose: skip it like the plan's stairs */
    const FLIGHTSQ = new Set(); F.forEach(r => { if (r.k !== 'ramp' || /^hyp:stair\d/.test(r.id || '')) return; for (let t = 0; t <= 1.0001; t += 0.05) { const px = r.x0 + (r.x1 - r.x0) * t, pz = r.z0 + (r.z1 - r.z0) * t; FLIGHTSQ.add(Math.floor((px + HX) / C) + ',' + Math.floor((pz + HZ) / C)); } });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open(x, y) || rampOf(x, y) || STAIRSQ.has(x + ',' + y) || FLIGHTSQ.has(x + ',' + y) || SOLIDSQ.has(x + ',' + y)) continue; n++; const f = feet(info, mx(x), mz(y), null); if (Math.abs(f - hOf(x, y)) > 0.05) { if (bad < 20) console.log('  off: ' + x + ',' + y + ' ' + T[y][x] + ' plan ' + hOf(x, y) + ' m, baked ' + r2(f) + ' m'); bad++; } }
    console.log('THE HEIGHTS: ' + n + ' open squares, ' + bad + ' off the plan'); process.exit(bad ? 1 : 0);
}
if (DRY) process.exit(0);
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
{ const BEGIN = '        /* HYPERBOLEA-BEGIN', END = '        /* HYPERBOLEA-END */\n', b0 = src.indexOf(BEGIN), b1 = src.indexOf(END);
  if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + BLOCK + src.slice(b1 + END.length);
  else { const anchor = '        /* UG:hollow-END */\n', a = src.indexOf(anchor); if (a < 0) throw new Error('no UG:hollow-END marker to write after'); src = src.slice(0, a + anchor.length) + BLOCK + src.slice(a + anchor.length); } }
{ const BEGIN = '        /* HYPERBOLEA-LINKS-BEGIN (bake-hyperbolea.js writes these rows) */\n', END = '        /* HYPERBOLEA-LINKS-END */\n', blk = BEGIN + LINKS.join('\n') + '\n' + END, b0 = src.indexOf(BEGIN), b1 = src.indexOf(END);
  if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + blk + src.slice(b1 + END.length);
  else { const anchor = "        { id: 'hollow_byrd', route: 'hollow'", a = src.indexOf(anchor); if (a < 0) throw new Error('no hollow_byrd link row to write before'); src = src.slice(0, a) + blk + src.slice(a); } }
fs.writeFileSync(file, src);
console.log('written: data.js ' + ROOM + ' + its link');
