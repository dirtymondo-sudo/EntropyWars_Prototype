#!/usr/bin/env node
/* bake-route.js — THE ROUTE KIT (2026-11-17, One World foundation: docs/plans/one-world/BUILD_PLAN.md phase 1, step 4).
   mondo's approved map v13 builds only the plots you can walk: the districts, the ROADS between them and the WILD LINKS.
   This tool takes a list of plots and writes ONE walkable route room into data.js, dressing each plot from its GROUND KIND on the
   map (forest, scrub, snow, grass, desert, rock) with pack models that are already in the game (MODEL_LIST.md), in three LOOKS:
     highway  two carriageways of asphalt with lane paint, sand shoulders, guard rails, road signs      (R1, R4, R9, the Desert Highway)
     road     a dirt road three squares wide, a ranch fence along the green stretches, milestones       (R6, R7, R8, R10, R11)
     trail    a footpath two squares wide that wanders, cairns and a trail sign                         (R2, R3, R5, R12, every wild link)
   A wild link is a trail one plot wide.

   node bake-route.js <id> [--look trail|road|highway] [--from i --to j] [--dry-run]
       <id> = a route (R1 … R12), a wild link (L1 … L16) or a Desert Highway leg (DH1 … DH4) of docs/plans/one-world/plots.json
       --from / --to = bake only that stretch of the plot list (0-based, both ends in): a long route is several rooms (THE ROOM-SPLITTING RULE)
   node bake-route.js --list                       every id, its look, its plots, its ground letters
   ROUTE_DUMP=1                                    prints the walked map (one letter a square)

   WHAT IT READS
     docs/plans/one-world/plots.json               the plots (in walking order), the band's legs, the ground letter of every plot
     docs/areas/routes/<ID>.json   (optional)      { room, hub, site, label, sub, look, from, to, ends: { '<seam id>': { room, at, label, sub, desc } },
                                                     proof: true (a room baked to try the kit: kept off the map) }
     docs/areas/routes/<ID>.js     (optional)      the places on the way, made by hand: module.exports = { dress(ctx) { … } } (ctx = the helpers below)
   WHAT IT WRITES
     data.js, between `OWROUTE <ID>-BEGIN / -END` inside the block `ONE WORLD ROUTES-BEGIN / -END` of DOOR_HQ.rooms: the room
     `site_ow_<id>` (or the spec's `room`). Never hand-edit between the markers: edit this tool, the spec or the hook and rerun.

   THE ROOM (the zone bakes' own format, so the engine needs nothing new)
     · its box = the plot list's bounding box on the world grid; `world: { hub, layer, wx, wy }` = where it stands (data.js THE ONE WORLD);
       `plots.mask` = which cells of the box are plots (a bent route's box holds scenery cells: ground you see, never walk);
     · the path runs down the middle of the band (the plot's middle for a link, the seam of the two plot columns for a road) and
       wanders by the look; it crosses every plot side at that side's middle, so two rooms always meet path to path;
     · every square of a route plot is walked, except a one-square verge on each side that faces scenery (two in forest), which
       carries the line of natural stoppers (rocks, bushes, logs, snow heaps, cactus) — never a made-up wall;
     · ground paint by the plot's kind, ragged where two kinds meet; heights = low rolling noise, the path eased flat. A climb, a
       ford, a camp or a well is made by hand in the hook file;
     · `terrain.edges = { world: true }`: the land past its lines is the map's own ground, plot by plot (three-renderer.js
       _hqEdgeLandFn; `ways` = its ends: the land stays low and open where the path goes on); `sky.landmarks: 'world'`: the far
       places stand at their true bearings (data.js hqOwLandmarks);
     · THE ENDS: where the path leaves the plot list it meets another room. The seam's id is the same on both sides:
       `ow_v_<x>_<y>` = the north-south line x at row y, `ow_h_<x>_<y>` = the east-west line y at column x (m = minus). The kit
       writes a `way: 'trail'` door there when that room is known (the spec's `ends`, or a placed room found on the map);
       otherwise it prints the seam so the zone thread adds both doors when its room stands.
   Notes: docs/notes/areas-complexes.md "ONE WORLD, THE ROUTE KIT". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, ARGV = process.argv.slice(2), DRY = ARGV.includes('--dry-run');
const arg = (k, d) => { const i = ARGV.indexOf(k); return i >= 0 ? ARGV[i + 1] : d; };
const PJ = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/plans/one-world/plots.json'), 'utf8'));
const C = 3.5, N = 12, PL = N * C;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const groundAt = (x, y) => { const row = PJ.ground.rows[y - PJ.ground.y0], c = (row && row[x - PJ.ground.x0]) || '#'; return Object.assign({ c }, PJ.ground.key[c]); };

/* ── every id the map knows ── */
const SOURCES = {};
PJ.routes.forEach(r => { SOURCES[r.id] = { id: r.id, name: r.name, look: r.look, wide: r.wide, plots: r.plots, legs: r.legs, from: r.from, to: r.to, text: r.onTheWay }; });
PJ.links.forEach(l => { SOURCES[l.id] = { id: l.id, name: null, look: 'trail', wide: 1, plots: l.plots, legs: l.legs, from: l.from, to: l.to, hub: l.hub }; });
PJ.highway.legs.forEach((l, i) => { SOURCES['DH' + (i + 1)] = { id: 'DH' + (i + 1), name: 'The Desert Highway, ' + l.name, look: 'highway', wide: 2, plots: l.plots, legs: l.legs, hub: 'desert' }; });
const DNAME = {}; PJ.districts.forEach(d => { DNAME[d.id] = d; });
if (ARGV.includes('--list')) {
    Object.keys(SOURCES).forEach(id => { const s = SOURCES[id]; console.log(id.padEnd(4), s.look.padEnd(8), String(s.plots.length).padStart(3) + ' plots', (s.name || ((DNAME[s.from] || {}).name + ' to ' + (DNAME[s.to] || {}).name)).padEnd(46), s.plots.map(p => groundAt(p[0], p[1]).c).join('')); });
    process.exit(0);
}
const ID = ARGV.find(a => !a.startsWith('--') && SOURCES[a.toUpperCase()]) && ARGV.find(a => !a.startsWith('--') && SOURCES[a.toUpperCase()]).toUpperCase();
if (!ID) { console.error('bake-route: which route? `node bake-route.js --list` prints every id. (An underground walk needs the tunnel look: BUILD_PLAN phase 4.4.)'); process.exit(1); }
const SRC = SOURCES[ID];
const specFile = path.join(REPO, 'docs/areas/routes', ID + '.json'), hookFile = path.join(REPO, 'docs/areas/routes', ID + '.js');
const SPEC = fs.existsSync(specFile) ? JSON.parse(fs.readFileSync(specFile, 'utf8')) : {};
/* ONE SPEC, SEVERAL ROOMS (2026-11-17, One World 4.3: the Coast Road is 38 plots, two rooms by the room-splitting rule): the spec's `stretches: { '<from>_<to>':
   { line, ends, places, label, sub, … } }` = the keys for the room `--from <from> --to <to>` writes, laid over the spec's own */
if (SPEC.stretches && arg('--from') != null) { const st = SPEC.stretches[arg('--from') + '_' + arg('--to')]; if (!st) { console.error('bake-route: the spec has no stretch ' + arg('--from') + '_' + arg('--to')); process.exit(1); } Object.assign(SPEC, st); }
const HOOK = fs.existsSync(hookFile) ? require(hookFile) : null;
const LOOK = arg('--look', SPEC.look || SRC.look);
if (!{ trail: 1, road: 1, highway: 1 }[LOOK]) { console.error('bake-route: look must be trail, road or highway'); process.exit(1); }
const I0 = +(arg('--from', SPEC.from != null ? SPEC.from : 0)), I1 = +(arg('--to', SPEC.to != null ? SPEC.to : SRC.plots.length - 1));
const PLOTS = SRC.plots.slice(I0, I1 + 1);
/* `add: [[x, y], …]` (2026-11-17, mondo "yes" in the north routes thread): plots past the band plots.json gives, walked on after its last plot. R2's band
   stopped two plots short of Shasta's Trailhead (gen.js routes to the zone's box edge, not to its plot); plots.json can no longer be re-extracted
   (gen.js --plots reads today's rooms, and the old ones are retired), so the spec carries them */
(SPEC.add || []).forEach(q => { if (!PLOTS.some(o => o[0] === q[0] && o[1] === q[1])) PLOTS.push(q); });
if (!PLOTS.length) { console.error('bake-route: ' + ID + ' has no plots of its own (its two districts touch: join them door to door)'); process.exit(1); }
const STRETCH = (I0 > 0 || I1 < SRC.plots.length - 1) ? '_' + I0 + '_' + I1 : '';
/* THE PARTS (2026-11-17, THE JOINING RULE: mondo after the test slice): one room may hold more than one route. The spec's
   `with: [{ id, from, to, look, line }]` adds another route's or wild link's plots and its own path to this room (County Lane's room holds
   the footpath L8). PARTS[0] is the route the room is named for. */
const PARTS = [{ id: ID, src: SRC, look: LOOK, wide: SRC.wide, plots: PLOTS.slice(), line: SPEC.line || null }];
(SPEC.with || []).forEach(w => { const s2 = SOURCES[String(w.id || w).toUpperCase()]; if (!s2) { console.error('bake-route: `with` names no route: ' + JSON.stringify(w)); process.exit(1); }
    const a = w.from != null ? w.from : 0, b = w.to != null ? w.to : s2.plots.length - 1, pl = s2.plots.slice(a, b + 1);
    PARTS.push({ id: s2.id, src: s2, look: w.look || s2.look, wide: s2.wide, plots: pl, line: w.line || null });
    pl.forEach(q => { if (!PLOTS.some(o => o[0] === q[0] && o[1] === q[1])) PLOTS.push(q); }); });
const partOfPlot = p => PARTS.find(pt => pt.plots.some(o => o[0] === p[0] && o[1] === p[1])) || PARTS[0];
/* A DISTRICT BROUGHT IN (the same rule): the spec's `join: { tool: 'bake-estate.js', part: 'ow_lake' }` = a district's plots stand in this room
   too. The district's own tool stands them (`node <tool> --export <part> <file>`: squares, heights, paint, every piece, its doors) and this
   kit lays them into the room's box beside the route's plots. The district keeps every plot and everything on it. */
/* SEVERAL DISTRICTS (2026-11-18, mondo: "smaller than the city = one place"; a zone's districts are joined): `join` may be a list; each district
   stands on its own plots, a door between two of them (or to this room) is dropped: the ground is open there. */
const JOINS = (SPEC.join ? (Array.isArray(SPEC.join) ? SPEC.join : [SPEC.join]) : []).map((jn, i) => { const tmp = path.join(require('os').tmpdir(), 'ow-join-' + process.pid + '-' + i + '.json');
    require('child_process').execFileSync('node', [path.join(REPO, jn.tool), '--export', jn.part, tmp], { stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1 << 28 });
    const j = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp); return j; });
const JOIN = JOINS[0] || null;
const ROOM = SPEC.room || ('site_ow_' + ID.toLowerCase() + STRETCH);

const D = require('./load-data.js').loadGameData();
const HQ = D.DOOR_HQ, CAT = HQ.catalogue, TREES = vm.runInContext('HQ_TREE_KINDS', D);
const HUB = SPEC.hub || SRC.hub || (DNAME[SRC.from] || {}).hub || 'woods';
if (!HQ.hubs[HUB]) { console.error('bake-route: no hub ' + HUB); process.exit(1); }
const SITE = SPEC.site || (HQ.hubs[HUB].sites || [])[0];
const FROMN = (DNAME[SRC.from] || {}).name, TON = (DNAME[SRC.to] || {}).name;
const LABEL = SPEC.label || (SRC.name ? SRC.name.toUpperCase() : ('THE TRAIL · ' + String(FROMN).toUpperCase() + ' TO ' + String(TON).toUpperCase()));

/* ── the box ── */
const ALLC = PLOTS.map(p => [p[0], p[1]]).concat(...JOINS.map(J => J.plots.map(q => [J.wx + q.col, J.wy + q.row])));
const BX0 = Math.min(...ALLC.map(p => p[0])), BY0 = Math.min(...ALLC.map(p => p[1])), COLS = Math.max(...ALLC.map(p => p[0])) - BX0 + 1, ROWS = Math.max(...ALLC.map(p => p[1])) - BY0 + 1;
const W = COLS * N, Dq = ROWS * N, HX = W * C / 2, HZ = Dq * C / 2;
const gx = c => r2(-HX + c * C), gz = c => r2(-HZ + c * C), gcx = c => r2(-HX + (c + 0.5) * C), gcz = c => r2(-HZ + (c + 0.5) * C);
const inPlot = {}; PLOTS.forEach((p, i) => { inPlot[(p[0] - BX0) + ',' + (p[1] - BY0)] = i; });
const plotOf = (sx, sy) => (sx < 0 || sy < 0 || sx >= W || sy >= Dq) ? -1 : (inPlot[Math.floor(sx / N) + ',' + Math.floor(sy / N)] != null ? inPlot[Math.floor(sx / N) + ',' + Math.floor(sy / N)] : -1);
/* the joined district's plots in this room's box: FCELL['col,row']; its first square here = (FOX, FOY); its room's middle here = (FMX, FMZ) metres */
const FCELL = {}; JOINS.forEach(J => { J.FOX = (J.wx - BX0) * N; J.FOY = (J.wy - BY0) * N; J.FMX = r2(-HX + J.FOX * C + J.W * C / 2); J.FMZ = r2(-HZ + J.FOY * C + J.D * C / 2);
    J.plots.forEach(q => { const k = (J.wx + q.col - BX0) + ',' + (J.wy + q.row - BY0); if (inPlot[k] != null || FCELL[k]) { console.error('bake-route: the joined district ' + J.part + ' stands on a taken plot at ' + k); process.exit(1); } FCELL[k] = J; }); });
/* foreign(sx, sy) = the joined district that owns the square, or null */
const foreign = (sx, sy) => (sx >= 0 && sy >= 0 && sx < W && sy < Dq && FCELL[Math.floor(sx / N) + ',' + Math.floor(sy / N)]) || null;
const inRoom = (sx, sy) => plotOf(sx, sy) >= 0 || !!foreign(sx, sy);
const kindOfCell = (cx, cy) => groundAt(BX0 + cx, BY0 + cy);
const kindAt = (sx, sy) => kindOfCell(Math.floor(sx / N), Math.floor(sy / N));

/* ── THE GROUND KINDS: the sheet, the path's sheet, the trees that stand in the walked ground, the scatter, the line of stoppers.
   Every key is in the game already (data.js DOOR_HQ.catalogue / HQ_TREE_KINDS; MODEL_LIST.md §6: the Retro Tree Pack's painted trees,
   the PSX graveyard pack's rocks and dead bushes, the Meshy wish-list plants, camp and snow pieces, the Roads pack's signs). `p` = how
   many a plot, about. The map's 18 kinds fold into these six through plots.json `ground.key[letter].kit`; a few wear their own tone. ── */
const KIT = {
    forest: { floor: 'grass_2', path: 'dirt_2', grass: true, verge: 1, treeKinds: ['tree_53', 'tree_55', 'tree_52', 'tree_53', 'tree_56', 'tree_55'], treeH: [6, 9], trees: 10,
        scatter: [['fern', 9], ['moss_clump', 4], ['fallen_log', 2], ['stump', 2], ['wild_flowers', 3], ['psxg_rock_2', 2], ['leafy_bush', 3]], stop: ['leafy_bush', 'fallen_log', 'psxg_rock_1', 'fern', 'stump'], mass: true },
    grass: { floor: 'grass_4', path: 'dirt_2', grass: true, verge: 1, treeKinds: ['tree', 'tree_4', 'tree_3'], treeH: [5, 8], trees: 3,
        scatter: [['wild_flowers', 8], ['leafy_bush', 3], ['psxg_rock_2', 2], ['psxg_rock_4', 3], ['fallen_log', 1]], stop: ['leafy_bush', 'psxg_rock_1', 'leafy_bush', 'wild_flowers', 'lake_rock'] },
    scrub: { floor: 'grass_rocky', path: 'dirt_4', verge: 1, treeKinds: ['tree_5', 'tree_6', 'tree_5'], treeH: [3.2, 6], trees: 3,
        scatter: [['psxg_dead_bush_1', 6], ['psxg_dead_bush_2', 4], ['tumbleweed', 3], ['psxg_rock_4', 4], ['cave_stone', 2], ['cattle_skull', 1]], stop: ['psxg_dead_bush_1', 'psxg_rock_1', 'psxg_dead_bush_2', 'cave_stone', 'tumbleweed'] },
    desert: { floor: 'desert', path: 'dirt_4', verge: 1, treeKinds: ['saguaro'], treeH: [3.8, 6.4], trees: 3,
        scatter: [['tumbleweed', 3], ['psxg_rock_4', 4], ['skull', 1], ['cattle_skull', 1], ['psxg_dead_bush_1', 3], ['cave_stone', 2]], stop: ['cave_stone', 'psxg_rock_1', 'psxg_dead_bush_1', 'psxg_rock_2', 'tumbleweed'] },
    snow: { floor: 'ice', path: 'ice_1', verge: 1, treeKinds: ['xmas_snow_pine', 'xmas_snow_pine_2', 'xmas_snow_pine_3'], treeH: [5.5, 8], trees: 4,
        scatter: [['snow_heap', 5], ['psxg_rock_3', 3], ['psxg_rock_2', 2], ['fallen_log', 1]], stop: ['snow_heap', 'psxg_rock_1', 'snow_heap', 'psxg_rock_3', 'psxg_rock_2'] },
    rock: { floor: 'rocks_5', path: 'dirt_4', verge: 1, treeKinds: ['pine', 'pine_2', 'tree_5'], treeH: [4.5, 7], trees: 2,
        scatter: [['psxg_rock_1', 5], ['psxg_rock_2', 5], ['psxg_rock_3', 4], ['cave_stone', 3], ['psxg_dead_bush_1', 2], ['dead_snag', 1]], stop: ['psxg_rock_1', 'cave_stone', 'psxg_rock_2', 'psxg_rock_3', 'lake_rock'] },
};
/* a map kind that wears its own tone of its kit kind */
const TONE = {
    wood: { treeKinds: ['tree', 'tree_4', 'tree_3', 'tree_53'], trees: 9, mass: true, scatter: [['fern', 5], ['wild_flowers', 5], ['fallen_log', 2], ['stump', 1], ['leafy_bush', 3], ['psxg_rock_2', 2]] },   // open woodland: lighter trees, fewer
    farm: { scatter: [['sunflowers', 4], ['wild_flowers', 6], ['leafy_bush', 2], ['psxg_rock_4', 2]], trees: 1 },
    meadow: { scatter: [['reeds', 4], ['wild_flowers', 9], ['leafy_bush', 3], ['lake_rock', 1]], trees: 2 },
    marsh: { scatter: [['reeds', 9], ['lake_rock', 2], ['moss_clump', 4]], trees: 1 },
    foot: { floor: 'grass_rocky', scatter: [['psxg_rock_1', 3], ['psxg_rock_2', 3], ['wild_flowers', 4], ['leafy_bush', 2], ['cave_stone', 1]], treeKinds: ['pine', 'tree_3', 'pine_2'], trees: 3 },
    alpine: { treeKinds: ['pine', 'pine', 'pine_2'], trees: 4 },
    bad: { floor: 'wasteland', treeKinds: ['tree_5'], trees: 1 },
    dunes: { trees: 1, scatter: [['psxg_rock_4', 2], ['skull', 1], ['tumbleweed', 2]] },
    saltflat: { floor: 'wasteland', path: 'dirt_2', trees: 0, scatter: [['psxg_rock_4', 3], ['cattle_skull', 1]] },   // (the darker dirt: on the pale flat the road's own sheet did not show)
    sand: { treeKinds: ['palm'], treeH: [4.2, 5.4], trees: 2 },
    tundra: { trees: 1 }, peak: { trees: 0 }, ice: { trees: 0 },
};
const kitOf = g => { const base = KIT[g.kit] || KIT.grass; return Object.assign({}, base, TONE[g.kind] || {}); };
const SHOULDER = 'dirt_4', ASPH = 'urban:RoadGeneric1a', FREE_PASS = { len: 3, deep: 1.2 };
const LOOKS = { trail: { hw: 1.0, wander: 2.4 }, road: { hw: 1.55, wander: 1.1 }, highway: { hw: 3.5, wander: 0 } };

/* ── dice: one stream a route, so a rebake never moves a piece ── */
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mkRnd = s => { let v = s >>> 0; return () => { v = (v + 0x6D2B79F5) >>> 0; let t = v; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const rnd = mkRnd(hashStr('route:' + ID + STRETCH));
const h2 = (x, y, k) => { let n = (x * 374761393 + y * 668265263 + (k || 0) * 2147483647 + hashStr(ID)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, k) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, s = t => t * t * (3 - 2 * t), a = h2(x0, y0, k), b = h2(x0 + 1, y0, k), c = h2(x0, y0 + 1, k), d = h2(x0 + 1, y0 + 1, k); return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy); };

/* ── THE PATH: the band's middle line, in squares of this room ── */
const lineOf = pt => pt.line ? pt.line.map(p => [(p[0] - BX0) * N, (p[1] - BY0) * N]) : pt.src.legs.map(p => [(p[0] - BX0 + pt.wide / 2) * N, (p[1] - BY0 + pt.wide / 2) * N]);
PARTS.forEach(pt => { pt.LINE = lineOf(pt); });
const LINE = PARTS[0].LINE;
const cell = []; for (let y = 0; y < Dq; y++) { cell.push(new Array(W).fill(' ')); }   // ' ' scenery, 'v' verge, 'g' walked ground, 'p' the path, 's' shoulder, 'm' median; a joined district's squares: 'f' walked, 'x' not
const lookSq = []; for (let y = 0; y < Dq; y++) lookSq.push(new Array(W).fill(null));   // the look of the path that lies on a square
for (let y = 0; y < Dq; y++) for (let x = 0; x < W; x++) { if (plotOf(x, y) >= 0) cell[y][x] = 'g'; else { const J = foreign(x, y); if (J) cell[y][x] = J.cell[y - J.FOY][x - J.FOX] === J.fill ? 'x' : 'f'; } }
const noseSq = new Uint8Array(W * Dq);   // the median's squares that are asphalt (THE HIGHWAY NARROWS BEFORE THE GATE)
const pathPts = [];   // every path's own line, every quarter square: [x, y, dirx, diry, in the room, the part]
PARTS.forEach(pt => { const LK = LOOKS[pt.look]; let s = 0;
  for (let i = 1; i < pt.LINE.length; i++) {
      const [ax, ay] = pt.LINE[i - 1], [bx, by] = pt.LINE[i], len = Math.hypot(bx - ax, by - ay); if (!len) continue;
      const dx = (bx - ax) / len, dy = (by - ay) / len;
      for (let t = 0; t <= len; t += 0.25) {
          const x = ax + dx * t, y = ay + dy * t, inside = inRoom(Math.floor(x), Math.floor(y));
          /* the wander fades to nothing at a bend, at a plot side the path leaves the list by, and at each plot line it crosses in the middle of its run */
          const toEnd = Math.min(t, len - t), across = dx !== 0 ? Math.min((x % N + N) % N, N - ((x % N + N) % N)) : Math.min((y % N + N) % N, N - ((y % N + N) % N));
          const fade = Math.min(1, toEnd / 6) * Math.min(1, across / 4);
          const off = LK.wander * fade * (vnoise((s + t) / 7, 3.3, 11 + PARTS.indexOf(pt)) - 0.5) * 2;
          pathPts.push([x - dy * off, y + dx * off, dx, dy, inside, pt]);
      }
      s += len;
  } });
/* THE HIGHWAY NARROWS BEFORE THE GATE (2026-11-22, mondo: "1 road going straight into the middle of 2 roads??? seriously?"): a highway is 24.5 m of asphalt in
   two carriageways and the road at a district's gate is two lanes: the gate road ran into the highway's median. The spec's
   `taper: { "<end id>": { len, hold } }` narrows the highway to that end: from `hold + len` squares before the end (default 3 + 10) the median is asphalt,
   its yellow lines close to a double line, the white edge lines close in from 3.4 to 1 square off the middle, the lane dashes and the rails stop, and the
   cars' lines move in; the last `hold` squares are a two-lane road (three squares of asphalt, the lines 7 m apart). p[6] = how much of the highway is
   left at a path point (1 the whole road, 0 the two-lane road). */
const TAPER = SPEC.taper || null, TAPER_AT = [];
pathPts.forEach(p => { p[6] = 1; });
if (TAPER) { const mm = v => (v < 0 ? 'm' + (-v) : '' + v), seen = {};
  for (let i = 1; i < pathPts.length; i++) { const a = pathPts[i - 1], b = pathPts[i]; if (a[4] === b[4] || a[5] !== b[5]) continue;   // (the ENDS' own reading of the line, below)
      const inP = a[4] ? a : b, outP = a[4] ? b : a, dx = Math.round(outP[2]) * (a[4] ? 1 : -1), dy = Math.round(outP[3]) * (a[4] ? 1 : -1);
      const sx = Math.floor(inP[0]), sy = Math.floor(inP[1]), cx = Math.floor(sx / N), cy = Math.floor(sy / N);
      const id = dx ? 'ow_v_' + mm(BX0 + cx + (dx > 0 ? 1 : 0)) + '_' + mm(BY0 + cy) : 'ow_h_' + mm(BX0 + cx) + '_' + mm(BY0 + cy + (dy > 0 ? 1 : 0));
      if (seen[id] || !TAPER[id]) continue; seen[id] = 1; TAPER_AT.push({ i, part: a[5], hold: TAPER[id].hold != null ? TAPER[id].hold : 3, len: TAPER[id].len || 10, dirt: +TAPER[id].dirt || 0 }); }
  Object.keys(TAPER).forEach(id => { if (!seen[id]) { console.error('bake-route: taper names ' + id + ', which is no end of this road'); process.exit(1); } });
  pathPts.forEach((p, j) => { TAPER_AT.forEach(T => { if (p[5] !== T.part) return; const t = Math.abs(j - T.i) * 0.25, f = Math.max(0, Math.min(1, (t - T.hold) / T.len)); if (f < p[6]) p[6] = f; if (T.dirt && t < T.dirt) p[7] = 1; }); }); }
/* THE PAVEMENT ENDS (2026-11-22, mondo on the Old Road: "at some point this old road needs to transition to a dirt road, makes no sense to have a modern road
   leading to camelot"): a taper row may say `dirt: <squares>` = the last that many squares before that end are a dirt road (the ground kind's own path
   sheet, no painted lines), so `hold` should be longer than `dirt`. p[7] = 1 on a path point of the dirt stretch. */
const dirtAt = (x, y) => { if (!TAPER_AT.some(T => T.dirt)) return false; let bd = 1e9, bf = 0; for (let j = 0; j < pathPts.length; j++) { const p = pathPts[j], d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < bd) { bd = d; bf = p[7] || 0; } } return !!bf; };
/* how much of the highway is left at a spot (the nearest point of its line) */
const taperAt = (x, y) => { if (!TAPER_AT.length) return 1; let bd = 1e9, bf = 1; for (let j = 0; j < pathPts.length; j++) { const p = pathPts[j], d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < bd) { bd = d; bf = p[6]; } } return bf; };
pathPts.forEach(([px, py, , , , pt, tf]) => { const LK = pt.look === 'highway' && tf < 1 ? { hw: 1.5 + 2 * tf, nose: true } : LOOKS[pt.look]; for (let y = Math.floor(py - LK.hw - 1); y <= Math.ceil(py + LK.hw + 1); y++) for (let x = Math.floor(px - LK.hw - 1); x <= Math.ceil(px + LK.hw + 1); x++) {
      if (plotOf(x, y) < 0) continue; const d = Math.hypot(x + 0.5 - px, y + 0.5 - py);
      if (pt.look === 'highway') { if (d <= 0.5 && !LK.nose) { if (!noseSq[y * W + x]) { cell[y][x] = 'm'; lookSq[y][x] = pt.look; } } else if (d <= 0.5) { cell[y][x] = 'p'; lookSq[y][x] = pt.look; noseSq[y * W + x] = 1; } else if (d <= LK.hw && cell[y][x] !== 'm') { cell[y][x] = 'p'; lookSq[y][x] = pt.look; } else if (d <= LK.hw + 1 && cell[y][x] === 'g') cell[y][x] = 's'; }
      else if (d <= LK.hw && (cell[y][x] === 'g' || !lookSq[y][x] || lookSq[y][x] === 'trail')) { cell[y][x] = 'p'; lookSq[y][x] = pt.look; } } });
/* THE PLAN BY HAND (2026-11-17): the hook file's plan(ctx) may lay more path squares before the verge, the heights and the paint are read (a footpath off the road
   to a side door): ctx.path(sx, sy) makes a square of a route plot path */
if (HOOK && typeof HOOK.plan === 'function') HOOK.plan({ ID, ROOM, LOOK, N, W, D: Dq, BX0, BY0, COLS, ROWS, PLOTS, cell, plotOf, path: (x, y) => { if (plotOf(x, y) >= 0) { cell[y][x] = 'p'; if (!lookSq[y][x]) lookSq[y][x] = 'trail'; } } });
/* the verge: the outer squares of a route plot on every side that faces scenery (a square of the path stays the path: an end) */
for (let y = 0; y < Dq; y++) for (let x = 0; x < W; x++) {
    if (cell[y][x] !== 'g') continue;
    const v = kitOf(kindAt(x, y)).verge; let edge = false;
    for (let k = 1; k <= v && !edge; k++) if (!inRoom(x - k, y) || !inRoom(x + k, y) || !inRoom(x, y - k) || !inRoom(x, y + k)) edge = true;
    if (edge) cell[y][x] = 'v';
}
const walked = (x, y) => x >= 0 && y >= 0 && x < W && y < Dq && 'gpsmf'.includes(cell[y][x]);
const nearPath = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const c = (cell[y + j] || [])[x + i]; if (c === 'p' || c === 'm' || c === 's') return true; } return false; };

/* ── THE ENDS: where the path's line leaves the plot list ── */
const ENDS = [];
{ const mm = v => (v < 0 ? 'm' + (-v) : '' + v);
  for (let i = 1; i < pathPts.length; i++) { const a = pathPts[i - 1], b = pathPts[i]; if (a[4] === b[4] || a[5] !== b[5]) continue;   // (never across two parts' lines)
      const inP = a[4] ? a : b, outP = a[4] ? b : a, dx = Math.round(outP[2]) * (a[4] ? 1 : -1), dy = Math.round(outP[3]) * (a[4] ? 1 : -1);
      /* the line crossed, on the plot grid, and the plot past it */
      const sx = Math.floor(inP[0]), sy = Math.floor(inP[1]), cx = Math.floor(sx / N), cy = Math.floor(sy / N), wxp = BX0 + cx + dx, wyp = BY0 + cy + dy;
      const side = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
      const id = dx ? 'ow_v_' + mm(BX0 + cx + (dx > 0 ? 1 : 0)) + '_' + mm(BY0 + cy) : 'ow_h_' + mm(BX0 + cx) + '_' + mm(BY0 + cy + (dy > 0 ? 1 : 0));
      if (ENDS.some(e => e.id === id)) continue;
      const onWall = (side === 'e' && cx === COLS - 1) || (side === 'w' && cx === 0) || (side === 's' && cy === ROWS - 1) || (side === 'n' && cy === 0);
      ENDS.push({ id, side, onWall, past: [wxp, wyp], sq: [sx, sy], along: dx ? gz(Math.round(inP[1])) : gx(Math.round(inP[0])), look: inP[5].look, part: inP[5] }); } }

/* ── THE HEIGHTS: low rolling ground, the path eased flat ── */
const AMP = { forest: 0.5, grass: 0.6, scrub: 0.8, desert: 0.55, snow: 0.7, rock: 1.1 };
const Hc = new Float32Array((W + 1) * (Dq + 1));
for (let y = 0; y <= Dq; y++) for (let x = 0; x <= W; x++) {
    const g = kindAt(Math.min(W - 1, x), Math.min(Dq - 1, y)), wx = (BX0 * N + x), wy = (BY0 * N + y);   // world squares: two rooms' grounds roll on the same noise
    let near = 9; for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) { const c = (cell[y + j] || [])[x + i]; if (c === 'p' || c === 'm' || c === 's') near = Math.min(near, Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5))); }
    let nl = null; for (let j = -2; j <= 1 && !nl; j++) for (let i = -2; i <= 1 && !nl; i++) nl = (lookSq[y + j] || [])[x + i] || null;
    const ease = nl === 'trail' ? Math.min(1, 0.45 + near / 4) : Math.min(1, near / 3);
    let fd = 9, fh = 0; if (JOIN) for (let j = -5; j <= 4; j++) for (let i = -5; i <= 4; i++) { const J = foreign(x + i, y + j); if (!J) continue; const d = Math.max(Math.abs(i + 0.5), Math.abs(j + 0.5)) - 0.5; if (d < fd) { fd = d; fh = J.h[Math.max(0, Math.min(J.D, y - J.FOY)) * (J.W + 1) + Math.max(0, Math.min(J.W, x - J.FOX))]; } }
    const own = (AMP[g.kit] || 0.6) * ease * ((vnoise(wx / 9, wy / 9, 1) - 0.5) * 2 + (vnoise(wx / 3.1, wy / 3.1, 2) - 0.5) * 0.35), k = Math.min(1, fd / 4);
    Hc[y * (W + 1) + x] = fd <= 0 ? fh : fh * (1 - k) + own * k;
}
const slope = Buffer.alloc(W * Dq * 8);
const writeSlope = () => { for (let cy = 0; cy < Dq; cy++) for (let cx = 0; cx < W; cx++) { const o = (cy * W + cx) * 8; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach((q, k) => slope.writeInt16LE(Math.round(Hc[(cy + q[1]) * (W + 1) + cx + q[0]] * 100), o + k * 2)); } };
writeSlope();
/* THE RAISED SQUARES (2026-12-24, the roads thread): a hook's `ctx.level(sx0, sy0, sx1, sy1, h0, h1, axis)` stands a block of whole squares at a height,
   its sides straight up (each square keeps its own four corners, as a joined district's `cells` do). With h1 + axis ('x' or 'y') it runs h0 -> h1 along
   that axis: a ramp. The spec's `cliff` names the sheet its sides wear. */
let SHEER = false;   // (`cells.sheer`: a step over a metre stands ON the squares' line, data.js THE SHEER SQUARES)
const level = (sx0, sy0, sx1, sy1, h0, h1, axis) => { SHEER = true; const H = (x, y) => h1 == null ? h0 : h0 + (h1 - h0) * (axis === 'y' ? (y - sy0) / (sy1 - sy0) : (x - sx0) / (sx1 - sx0));
    for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) { if (plotOf(x, y) < 0) { console.error('bake-route: level square ' + x + ',' + y + ' is no route plot'); process.exit(1); }
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach((q, k) => slope.writeInt16LE(Math.round(H(x + q[0], y + q[1]) * 100), (y * W + x) * 8 + k * 2)); } };
/* `ctx.flat(sx0, sy0, sx1, sy1, h, m)` = the same squares eased to one height (a marsh, a lake shore): the land's own rise comes back over the last `m` squares */
const flat = (sx0, sy0, sx1, sy1, h, m) => { for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) { if (plotOf(x, y) < 0) continue;
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach((q, k) => { const cx = x + q[0], cy = y + q[1], d = Math.min(1, Math.max(0, Math.min(cx - sx0, sx1 - cx, cy - sy0, sy1 - cy) / m)), t = d * d * (3 - 2 * d), o = (y * W + x) * 8 + k * 2; slope.writeInt16LE(Math.round(slope.readInt16LE(o) * (1 - t) + h * 100 * t), o); }); } };
/* A JOINED DISTRICT'S OWN CORNERS (2026-11-20, world polish thread 17, the Estate's room design; opt-in): an export with `cells` (its slope cells, four
   corners a square) keeps them on its own squares, so a ledge it lays is a drop here too (the shared corner grid above would smooth it into a slope).
   No other export has `cells`: every other room bakes as before. */
JOINS.forEach(J => { if (!J.cells) return; const src = Buffer.from(J.cells, 'base64'); if (src.length !== J.W * J.D * 8) { console.error('bake-route: ' + J.part + ' cells are not ' + J.W + ' x ' + J.D); process.exit(1); }
    for (let y = 0; y < J.D; y++) for (let x = 0; x < J.W; x++) { const X = x + J.FOX, Y = y + J.FOY; if (foreign(X, Y) !== J) continue; src.copy(slope, (Y * W + X) * 8, (y * J.W + x) * 8, (y * J.W + x) * 8 + 8); } });
const hAt = (sx, sy) => { const x = Math.max(0, Math.min(W - 1, Math.floor(sx))), y = Math.max(0, Math.min(Dq - 1, Math.floor(sy))); return (Hc[y * (W + 1) + x] + Hc[y * (W + 1) + x + 1] + Hc[(y + 1) * (W + 1) + x] + Hc[(y + 1) * (W + 1) + x + 1]) / 4; };

/* ── THE PAINT: the plot's ground sheet, ragged where two kinds meet; the path's sheet over it ── */
const counts = {}; for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) { if (FCELL[cx + ',' + cy]) continue; const f = kitOf(kindOfCell(cx, cy)).floor; counts[f] = (counts[f] || 0) + (inPlot[cx + ',' + cy] != null ? 3 : 1); }
const FLOOR = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
/* THE ROAD RUNS ON (THE OPEN SEAM, 2026-11-17): where a road or a highway leaves the plot list INSIDE the room's box (a free end: the cell past it is
   another room's), its sheet is painted on for ten squares over that cell's ground and the cell grows no trees, so the way out reads as a road going
   on and not as a road that stops at a tree line. Nobody walks those squares: the room changes on the plot's own last square. */
const RUNON = {}, BARE = {};
/* `trailOn: { '<end id>': <squares> }` in the spec (2026-12-24, the Bug Colony's trail off the Old Road): a footpath runs on the same way, and its wood stays (the hook file
   may plant more past the line) */
ENDS.forEach(e => { const TON = (SPEC.trailOn || {})[e.id] || 0; if (e.onWall || (e.look === 'trail' && !TON) || !e.past) return; const dx = e.side === 'e' ? 1 : e.side === 'w' ? -1 : 0, dy = e.side === 's' ? 1 : e.side === 'n' ? -1 : 0, hw = Math.ceil(LOOKS[e.look].hw), sheet = (e.look === 'highway' && !dirtAt(e.sq[0] + 0.5, e.sq[1] + 0.5)) ? ASPH : kitOf(kindAt(e.sq[0], e.sq[1])).path;
    for (let i = 1; i <= (TON || 10); i++) for (let o = -hw; o < hw; o++) { const x = e.sq[0] + dx * i + (dy ? o + (e.sq[0] % N >= N / 2 ? 1 : 0) : 0), y = e.sq[1] + dy * i + (dx ? o + (e.sq[1] % N >= N / 2 ? 1 : 0) : 0); if (x >= 0 && y >= 0 && x < W && y < Dq && !inRoom(x, y)) RUNON[x + ',' + y] = sheet; }
    if (TON) return;
    BARE[(e.past[0] - BX0) + ',' + (e.past[1] - BY0)] = 1; BARE[(e.past[0] - BX0 + (dy ? (e.sq[0] % N >= N / 2 ? 1 : -1) : 0)) + ',' + (e.past[1] - BY0 + (dx ? (e.sq[1] % N >= N / 2 ? 1 : -1) : 0))] = 1; });
const PAL = [], pal = key => { if (key === FLOOR) return 0; let i = PAL.indexOf(key); if (i < 0) { PAL.push(key); i = PAL.length - 1; } return i + 1; };
const paint = new Uint8Array(W * Dq);
for (let y = 0; y < Dq; y++) for (let x = 0; x < W; x++) {
    /* the ground of the plot, or of the next plot over when the square lies in the ragged band along their line */
    const lx = x % N, ly = y % N; let cx = Math.floor(x / N), cy = Math.floor(y / N);
    const n = vnoise((BX0 * N + x) / 2.3, (BY0 * N + y) / 2.3, 5) * 5;
    if (lx < n - 1.5 && cx > 0) cx--; else if (N - 1 - lx < n - 2.5 && cx < COLS - 1) cx++;
    if (ly < n - 1.5 && cy > 0) cy--; else if (N - 1 - ly < n - 2.5 && cy < ROWS - 1) cy++;
    const k = kitOf(kindOfCell(cx, cy)), ch = cell[y][x];
    if (RUNON[x + ',' + y]) { paint[y * W + x] = pal(RUNON[x + ',' + y]); continue; }
    { const J = foreign(x, y); if (J) { const pi = J.paint[(y - J.FOY) * J.W + (x - J.FOX)]; paint[y * W + x] = pal(pi ? J.pal[pi - 1] : J.floor); continue; } }
    paint[y * W + x] = pal(ch === 'p' ? ((lookSq[y][x] === 'highway' && !dirtAt(x + 0.5, y + 0.5)) ? ASPH : kitOf(kindAt(x, y)).path) : (ch === 's' || ch === 'm') ? SHOULDER : k.floor);
}

/* A JOINED DISTRICT PAINTED AT HALF SQUARES (2026-11-17, the Leylines zone thread: Bug Colony's rings and paths are painted at the ground mesh's own
   1.75 m step): the export's `paintHalf: true` = its paint is 2W x 2D. Then this room's paint is written at half squares too (the kit's own squares
   twice over), so the district's ground comes in as it was drawn. */
const PR = JOINS.some(J => J.paintHalf) ? 2 : 1;
let paintOut = paint;
if (PR === 2) { paintOut = new Uint8Array(4 * W * Dq);
    for (let y = 0; y < 2 * Dq; y++) for (let x = 0; x < 2 * W; x++) { const sx = x >> 1, sy = y >> 1;
        const J = foreign(sx, sy); if (J && J.paintHalf) { const pi = J.paint[(y - 2 * J.FOY) * (2 * J.W) + (x - 2 * J.FOX)]; paintOut[y * 2 * W + x] = pal(pi ? J.pal[pi - 1] : J.floor); } else paintOut[y * 2 * W + x] = paint[sy * W + sx]; } }
if (PAL.length > 8) console.log('WARNING: ' + PAL.length + ' ground sheets (the game draws eight; a ninth draws as the floor): ' + PAL.join(', '));

/* ── placing things ── */
const F = [], props = [], doors = [], marks = [], npc = [], taken = new Set(), errs = [];
const feat = o => { F.push(o); return o; };
const free = (sx, sy) => walked(sx, sy) && !taken.has(sx + ':' + sy) && !nearPath(sx, sy, 1);
const P = (key, sx, sy, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } taken.add(sx + ':' + sy); props.push(Object.assign({ key, x: gcx(sx), z: gcz(sy) }, o || {})); };
const dec = (key, sx, sy, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } props.push(Object.assign({ key, x: r2(gcx(sx) + (rnd() - 0.5) * 1.6), z: r2(gcz(sy) + (rnd() - 0.5) * 1.6), face: Math.round(rnd() * 360) }, o || {})); };
const tree = (sx, sy, kind, h) => { if (!TREES[kind]) { errs.push('not a tree kind: ' + kind); return; } taken.add(sx + ':' + sy); feat({ k: 'tree', x: gcx(sx), z: gcz(sy), kind, h: r2(h), r: 0.8 }); };
const pick = a => a[Math.floor(rnd() * a.length)];

/* ── THE PLACES ON THE WAY (2026-11-17, mondo after the test slice: "every route plot gets one place of its own to walk towards ... put the rule in the
   route kit so phase 4 gets it for free"; the table, the rule and the names = ow-places.js). One a plot, on clear ground beside the path, set down
   before the trees and the scatter so they keep off it. The spec's `places: { "<x>,<y>": "<id>" | false }` names one by hand (the design page's own
   list for the route comes first); otherwise the next of the plot's ground kind, never the same twice running. ── */
const OWP = require('./ow-places.js'), PLACE_AT = {}, noPlace = [];
/* the spec's `keep: [[sx0, sy0, sx1, sy1], …]` = the squares its hook builds on (2026-12-24): the places stand clear of them, on the nearest plot when their own is full */
const KEEP = new Set(); (SPEC.keep || []).forEach(q => { for (let y = q[1]; y <= q[3]; y++) for (let x = q[0]; x <= q[2]; x++) KEEP.add(x + ':' + y); });
{ const at = (key, fx, fy, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } props.push(Object.assign({ key, x: r2(-HX + fx * C), z: r2(-HZ + fy * C) }, o || {})); };
  let last = null; const usedPl = {};
  PLOTS.forEach((p, pi) => { const key = p[0] + ',' + p[1], want = (SPEC.places || {})[key]; if (want === false) return;
      const list = OWP.forKind(groundAt(p[0], p[1])); let id = want || null;
      if (!id) { if (!list.length) { noPlace.push(key + ': no place suits ' + groundAt(p[0], p[1]).kind); return; } const k0 = (hashStr(ID + key) + pi) % list.length, byHand = Object.keys(SPEC.places || {}).map(q => SPEC.places[q]);
          /* one the room has not got yet (nor is named by hand for another plot), from the hashed start; when the list is used up, any but the last one laid */
          for (let i = 0; i < list.length && !id; i++) { const c = list[(k0 + i) % list.length]; if (!usedPl[c] && byHand.indexOf(c) < 0) id = c; }
          for (let i = 0; i < list.length && !id; i++) { const c = list[(k0 + i) % list.length]; if (c !== last) id = c; } if (!id) id = list[k0]; }
      const x0 = (p[0] - BX0) * N, y0 = (p[1] - BY0) * N;
      const findIn = (r, x0, y0) => { let best = null;
          for (let ly = 1 + r; ly < N - 1 - r; ly++) for (let lx = 1 + r; lx < N - 1 - r; lx++) { const cx = x0 + lx, cy = y0 + ly; let ok = true, dPath = 99;
              for (let j = -r; j <= r && ok; j++) for (let i = -r; i <= r && ok; i++) if (cell[cy + j][cx + i] !== 'g' || taken.has((cx + i) + ':' + (cy + j)) || KEEP.has((cx + i) + ':' + (cy + j))) ok = false;
              if (!ok) continue;
              for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const c = (cell[cy + j] || [])[cx + i]; if (c === 'p' || c === 'm' || c === 's') dPath = Math.min(dPath, Math.hypot(i, j)); }
              /* beside the path, never on it (every square of the patch is plain walked ground): the nearest such patch, a square clear of the path where there is room */
              const score = (dPath < r + 1.6 ? 20 : 0) + dPath + Math.hypot(lx - 5.5, ly - 5.5) * 0.05; if (!best || score < best[0]) best = [score, cx, cy]; }
          return best; };
      const find = r => { const own = findIn(r, x0, y0); if (own || !KEEP.size) return own;
          const near = PLOTS.filter(q => q !== p).sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]));
          for (const q of near) { const b = findIn(r, (q[0] - BX0) * N, (q[1] - BY0) * N); if (b) return b; } return null; };
      let pl = OWP.PLACES[id]; if (!pl) { errs.push('no such place: ' + id + ' (ow-places.js)'); return; }
      let best = find(pl.r);
      /* a narrow plot, or one with two paths on it: one of the small places of its ground kind instead (a hand-named place is never swapped: it is refused) */
      if (!best && !want) { const small = list.filter(c => OWP.PLACES[c].r === 1).sort((a, b) => (usedPl[a] || 0) - (usedPl[b] || 0) || (a === last ? 1 : 0) - (b === last ? 1 : 0)); for (const c of small) { best = find(1); if (best) { id = c; pl = OWP.PLACES[c]; } break; } }
      if (!best) { noPlace.push(key + ' (' + id + '): no clear ground beside the path'); return; }
      const r = pl.r;
      for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) taken.add((best[1] + i) + ':' + (best[2] + j));
      OWP.lay(pl, best[1], best[2], { P, at }); PLACE_AT[key] = pl; last = id; usedPl[id] = 1; }); }

/* plot by plot: the trees in the walked ground, the scatter, the stoppers on the verge */
PLOTS.forEach((p, pi) => {
    const cx = p[0] - BX0, cy = p[1] - BY0, K = kitOf(groundAt(p[0], p[1]));
    const spots = []; for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) spots.push([cx * N + lx, cy * N + ly]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = spots[i]; spots[i] = spots[j]; spots[j] = t; }
    let it = 0; const next = (ok) => { for (; it < spots.length; it++) { const s = spots[it]; if (ok(s[0], s[1])) { it++; return s; } } return null; };
    for (let n = 0; n < (K.trees || 0); n++) { const s = next((x, y) => free(x, y) && !nearPath(x, y, 2)); if (!s) break; tree(s[0], s[1], pick(K.treeKinds), K.treeH[0] + rnd() * (K.treeH[1] - K.treeH[0])); }
    (K.scatter || []).forEach(([key, n]) => { for (let q = 0; q < n; q++) { const s = next(free); if (!s) return; if (CAT[key] && CAT[key].block) P(key, s[0], s[1], { face: Math.round(rnd() * 360) }); else dec(key, s[0], s[1]); } });
    /* the line of stoppers: about every second verge square of this plot (not in a forest's mass: its trees are the line) */
    if (!K.mass) for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) { const x = cx * N + lx, y = cy * N + ly; if (cell[y][x] !== 'v' || h2(x, y, 7) > 0.42) continue;
        const key = K.stop[Math.floor(h2(x, y, 8) * K.stop.length)]; if (!CAT[key]) { errs.push('not in the catalogue: ' + key); continue; }
        props.push({ key, x: r2(gcx(x) + (h2(x, y, 9) - 0.5) * 1.8), z: r2(gcz(y) + (h2(x, y, 10) - 0.5) * 1.8), face: Math.round(h2(x, y, 12) * 360) }); }
});

/* ── THE LOOK'S OWN PIECES (once a part: a room that holds a road and a footpath gets both) ── */
const M = (x, y) => [r2(-HX + x * C), r2(-HZ + y * C)];
const MEDIAN = [];   // THE MEDIAN BARRIER's one-square pieces, in squares [x0, y0, x1, y1] (a raised highway only)
PARTS.forEach(PT => { const LINE = PT.LINE, LOOK = PT.look, PLOTS_PT = PT.plots;
const straight = [];   // the straight runs of the middle line inside the plot list: [x0, y0, x1, y1] in squares
for (let i = 1; i < LINE.length; i++) { const [ax, ay] = LINE[i - 1], [bx, by] = LINE[i], len = Math.hypot(bx - ax, by - ay); if (!len) continue; const dx = (bx - ax) / len, dy = (by - ay) / len; let t0 = null;
    for (let t = 0; t <= len + 0.01; t += 0.5) { const x = ax + dx * t, y = ay + dy * t, ins = plotOf(Math.floor(x - dx * 0.01), Math.floor(y - dy * 0.01)) >= 0 || plotOf(Math.floor(x), Math.floor(y)) >= 0;
        if (ins && t0 == null) t0 = t; if ((!ins || t + 0.5 > len + 0.01) && t0 != null) { const t1 = ins ? t : t - 0.5; if (t1 - t0 >= 2) straight.push([ax + dx * t0, ay + dy * t0, ax + dx * t1, ay + dy * t1]); t0 = null; } } }
if (LOOK === 'highway') {
    const WHITE = 0xf0f0f0, YEL = 0xe8b830, line = (a, b, w, color) => marks.push({ k: 'line', x0: a[0], z0: a[1], x1: b[0], z1: b[1], w, color });
    /* THE LINES MEET AT A BEND (2026-11-22, mondo: "the white and yellow road lines cross and overlap each and look ugle at the diagonal parts of the road"):
       every run's lines ran its whole length, so at a bend the outer ones crossed and the inner ones overshot. A line `o` squares off the middle now starts and
       ends on the bend's mitre (o x tan of half the turn, along the run), where the next run's line of the same offset starts. */
    const bendAt = (px, py, dx, dy, end) => { for (let i = 1; i + 1 < LINE.length; i++) { if (Math.hypot(LINE[i][0] - px, LINE[i][1] - py) > 0.6) continue;
            const a = LINE[i - 1], q = LINE[i], b = LINE[i + 1], l1 = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, l2 = Math.hypot(b[0] - q[0], b[1] - q[1]) || 1, d1 = [(q[0] - a[0]) / l1, (q[1] - a[1]) / l1], d2 = [(b[0] - q[0]) / l2, (b[1] - q[1]) / l2];
            if (Math.abs((end ? d1 : d2)[0] * dx + (end ? d1 : d2)[1] * dy) < 0.99) continue;
            return Math.tan(Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]) / 2); } return 0; };
    straight.forEach(([x0, y0, x1, y1]) => { const len = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / len, dy = (y1 - y0) / len, nx = -dy, ny = dx, at = (t, o) => M(x0 + dx * t + nx * o, y0 + dy * t + ny * o);
        const T0 = bendAt(x0, y0, dx, dy, false), T1 = bendAt(x1, y1, dx, dy, true), a0 = o => o * T0, a1 = o => len - o * T1;
        /* a line that closes in where the highway narrows: `o` squares off the middle on the whole road, `oe` on the two-lane road, straight between */
        const fT = t => taperAt(x0 + dx * t, y0 + dy * t), whole = (ta, tb) => fT(ta) >= 1 && fT(tb) >= 1 && fT((ta + tb) / 2) >= 1;
        const taperLine = (o, oe, w, color) => { const A = a0(o), B = a1(o); if (!TAPER_AT.length) { line(at(A, o), at(B, o), w, color); return; }
            const dT = t => dirtAt(x0 + dx * t, y0 + dy * t), st = t => { if (dT(t)) return 3; const f = fT(t); return f >= 1 ? 2 : f <= 0 ? 0 : 1; }, br = [A]; let s0 = st(A); for (let t = A + 0.25; t < B; t += 0.25) { const s1 = st(t); if (s1 !== s0) { br.push(t - 0.125); s0 = s1; } } br.push(B);
            for (let i = 0; i + 1 < br.length; i++) { if (dT((br[i] + br[i + 1]) / 2)) continue;   /* (no painted line on the dirt) */ const fa = fT(br[i]), fb = fT(br[i + 1]); line(at(br[i], oe + (o - oe) * fa), at(br[i + 1], oe + (o - oe) * fb), w, color); } };
        /* THE MEDIAN BARRIER (2026-11-22, mondo: "i just want it to be realistic and believable"): a raised highway (the standard) keeps its two
           carriageways apart on the ground too, as it does on the deck: a concrete barrier down the median wherever the road is whole. Laid after
           the deck is known (below: MEDIAN), so it stops where the ramps' own barrier starts. */
        if (SPEC.raised) for (let t = 0.5; t + 1 <= len - 0.5; t += 1) if (whole(t - 0.5, t + 1.5)) MEDIAN.push([x0 + dx * t, y0 + dy * t, x0 + dx * (t + 1), y0 + dy * (t + 1)]);
        [-1, 1].forEach(sd => { taperLine(sd * 0.6, sd * 0.05, 0.16, YEL); taperLine(sd * 3.4, sd * 1.0, 0.14, WHITE);
            [1.5, 2.5].forEach(o => { for (let t = Math.max(1, a0(sd * o) + 1); t + 2 <= Math.min(len, a1(sd * o)); t += 4) if (whole(t, t + 2)) line(at(t, sd * o), at(t + 2, sd * o), 0.14, WHITE); });
            /* a guard rail along the shoulder, in runs with gaps (you can step off the road) */
            for (let t = 3; t + 9 <= len; t += 16) { if (!whole(t - 1, t + 10)) continue; const a = at(t, sd * 4.6), b = at(t + 9, sd * 4.6); feat({ k: 'rail', x0: a[0], z0: a[1], x1: b[0], z1: b[1], model: 'guard' }); } });
        const sx = Math.round(x0 + dx * Math.min(6, len / 2) + nx * 5.5), sy = Math.round(y0 + dy * Math.min(6, len / 2) + ny * 5.5); if (walked(sx, sy)) P(pick(['roads_g_sign_003', 'roads_g_sign_000', 'roads_g_sign_005']), sx, sy, { face: Math.round(Math.atan2(dx, -dy) * 180 / Math.PI + 180) }); });
} else if (LOOK === 'road') {
    straight.forEach(([x0, y0, x1, y1]) => { const len = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / len, dy = (y1 - y0) / len, nx = -dy, ny = dx;
        /* a ranch fence along one side where the ground is green, in runs; a milestone a plot */
        for (let t = 2; t + 7 <= len; t += 12) { const mx = x0 + dx * (t + 3.5), my = y0 + dy * (t + 3.5), g = kindAt(Math.floor(mx), Math.floor(my)); if (g.kit !== 'grass' && g.kit !== 'forest') continue;
            const sd = h2(Math.round(mx), Math.round(my), 21) < 0.5 ? -1 : 1, a = M(x0 + dx * t + nx * sd * 3.2, y0 + dy * t + ny * sd * 3.2), b = M(x0 + dx * (t + 7) + nx * sd * 3.2, y0 + dy * (t + 7) + ny * sd * 3.2);
            feat({ k: 'rail', x0: a[0], z0: a[1], x1: b[0], z1: b[1], model: 'ranch' }); }
        for (let t = 6; t < len; t += N) { const sx = Math.round(x0 + dx * t - nx * 2.6), sy = Math.round(y0 + dy * t - ny * 2.6); if (walked(sx, sy) && cell[sy][sx] !== 'p') P('milestone', sx, sy, { face: Math.round(Math.atan2(nx, -ny) * 180 / Math.PI) }); } });
} else {
    /* a cairn where the trail turns, and one every third plot beside it */
    for (let i = 1; i + 1 < LINE.length; i++) { const sx = Math.round(LINE[i][0]) + 2, sy = Math.round(LINE[i][1]) + 2; if (walked(sx, sy) && cell[sy][sx] !== 'p') P('cairn', sx, sy); }
    PLOTS_PT.forEach((p, pi) => { if (pi % 3 !== 1) return; const x0 = (p[0] - BX0) * N, y0 = (p[1] - BY0) * N; for (let k = 0; k < 40; k++) { const sx = x0 + 2 + Math.floor(rnd() * 8), sy = y0 + 2 + Math.floor(rnd() * 8); if (walked(sx, sy) && cell[sy][sx] === 'g' && nearPath(sx, sy, 2) && !taken.has(sx + ':' + sy)) { P('cairn', sx, sy); break; } } });
}
});
/* a sign at each end, beside the path, facing the walker who comes in */
ENDS.forEach(e => { const [sx, sy] = e.sq, dx = e.side === 'e' ? -1 : e.side === 'w' ? 1 : 0, dy = e.side === 's' ? -1 : e.side === 'n' ? 1 : 0;
    const key = e.look === 'highway' ? 'roads_g_sign_003' : e.look === 'road' ? 'signpost' : 'trail_sign', off = LOOKS[e.look].hw + 1.6;
    for (const sd of [1, -1]) { const x = Math.round(sx + dx * 3 + (dy ? sd * off : 0)), y = Math.round(sy + dy * 3 + (dx ? sd * off : 0)); if (walked(x, y) && cell[y][x] !== 'p' && !taken.has(x + ':' + y)) { P(key, x, y, { face: e.side === 'n' ? 0 : e.side === 'e' ? 90 : e.side === 's' ? 180 : 270 }); break; } } });

/* ── the places made by hand (docs/areas/routes/<ID>.js) ── */
/* THE CARS + A CLEARED PLOT (2026-11-17, the One World south routes thread, phase 4.2: the Desert Highway's cars and its gas station moved onto the
   kit's highways). `traffic` = the room's terrain.traffic rows (the city's own system); the spec's `cars: { n, speed, kinds }` on a highway lays two one-way
   lines down the middle of each carriageway (right-hand traffic, as the Desert's Highway drove). `clear(sx0, sy0, sx1, sy1)` takes every prop, tree and
   marked square off a block of squares so a hook can set a big piece (a gas station, a motel) down on it. A route that uses neither bakes as before. */
const TRAFFIC = [];
const clear = (sx0, sy0, sx1, sy1) => { const inR = (x, z) => { const qx = Math.floor((x + HX) / C), qz = Math.floor((z + HZ) / C); return qx >= sx0 && qx <= sx1 && qz >= sy0 && qz <= sy1; };
    for (let i = props.length - 1; i >= 0; i--) if (inR(props[i].x, props[i].z)) props.splice(i, 1);
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if (f.x != null && f.z != null && f.x0 == null && inR(f.x, f.z)) F.splice(i, 1); }
    for (let y = sy0; y <= sy1; y++) for (let x = sx0; x <= sx1; x++) taken.delete(x + ':' + y); };
function offLine(L, o) { return L.map((q, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], la = i ? Math.hypot(q[0] - a[0], q[1] - a[1]) : 0, lb = i < L.length - 1 ? Math.hypot(b[0] - q[0], b[1] - q[1]) : 0;
        const d1 = la ? [(q[0] - a[0]) / la, (q[1] - a[1]) / la] : null, d2 = lb ? [(b[0] - q[0]) / lb, (b[1] - q[1]) / lb] : null, n1 = d1 ? [-d1[1], d1[0]] : [-d2[1], d2[0]], n2 = d2 ? [-d2[1], d2[0]] : n1;
        let nx = n1[0] + n2[0], ny = n1[1] + n2[1]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const k = o / Math.max(0.5, nx * n1[0] + ny * n1[1]); return [r2(-HX + (q[0] + nx * k) * C), r2(-HZ + (q[1] + ny * k) * C)]; }); }
/* the highway's middle line in squares (kept a square inside the room) and a line `o` squares to the right of its way (a mitred corner), in metres */
const carPts = PARTS[0].LINE.map(q => [Math.max(1, Math.min(W - 1, q[0])), Math.max(1, Math.min(Dq - 1, q[1]))]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.01);
/* THE RAISED HIGHWAY (2026-11-22, mondo: "actual highway architecture, raised off the ground with exits and stuff"): the spec's `raised` lifts a highway
   onto ramps and a deck on pillars (ow-raised.js: the walk, the look, the paint, the road under the deck, the exit's cars). `ctx.RAISED` tells the
   hook where it stands. A route without it bakes as before. */
/* a car line: the polyline offset by `o` squares to the right of its way (a mitred corner), in metres; it moves in where the highway narrows */
const offT = TAPER_AT.length ? (L, o) => { const D = []; L.forEach((q, i) => { if (i) { const a = L[i - 1], n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[1] - a[1]))); for (let k = 1; k < n; k++) D.push([a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n]); } D.push(q); });   // (a point a square, so the line can move in where the highway narrows)
    const full = offLine(D, o), slim = offLine(D, 0.5); return D.map((q, i) => { const f = taperAt(q[0], q[1]); return [r2(slim[i][0] + (full[i][0] - slim[i][0]) * f), r2(slim[i][1] + (full[i][1] - slim[i][1]) * f)]; }); } : offLine;
const EDGE_ROADS = [];
let RAISED = null;
if (SPEC.raised && LOOK === 'highway') { if (JOINS.length) { console.error('bake-route: `raised` and `join` in one room are not built'); process.exit(1); }
    RAISED = require('./ow-raised.js')({ SPEC, ID, C, N, W, Dq, r2, gx, gz, Hc, plotOf, CAT, errs, marks, F, props, clear, feat, TRAFFIC, LINE: PARTS[0].LINE, ASPH, SHOULDER, edgeRoads: EDGE_ROADS,
        roadHalf: (x, y) => 1.5 + 2 * taperAt(x, y), reslope: writeSlope, floorAt: (x, y) => kitOf(kindAt(x, y)).floor, setPaint: (x, y, key) => { if (x >= 0 && y >= 0 && x < W && y < Dq && plotOf(x, y) >= 0) paint[y * W + x] = pal(key); },
        laneLine: (o, back) => offT(back ? carPts.slice().reverse() : carPts, o) }); }
if (RAISED && MEDIAN.length) {   // THE MEDIAN BARRIER: off the deck and its ramps (they carry their own), in runs; sand barrels at each end. `hug` (2026-11-24, mondo: medians "SHOULD be slanted but they step up"): every corner on the ground under it, so a run up a hill slants with the road, never a level block stepping at each joint
    const R = SPEC.raised, ax = R.axis === 'x', ends = [R.up[0], R.up[1], R.down[0], R.down[1]], lo = Math.min(...ends) + 1, hi = Math.max(...ends) - 1;
    const keep = MEDIAN.filter(q => { const a = ax ? (q[0] + q[2]) / 2 : (q[1] + q[3]) / 2; return a < lo || a > hi; });
    const runs = []; keep.forEach(q => { const r = runs[runs.length - 1]; if (r && Math.abs(r[2] - q[0]) < 0.01 && Math.abs(r[3] - q[1]) < 0.01 && Math.abs((r[2] - r[0]) * (q[3] - q[1]) - (r[3] - r[1]) * (q[2] - q[0])) < 0.01 && r[4] < 4) { r[2] = q[2]; r[3] = q[3]; r[4]++; } else runs.push(q.concat([1])); });
    /* a bend: the two straights' pieces stop short of the corner; a piece joins them (and no barrels there) */
    const near = (p, q) => p && q && Math.hypot(p[2] - q[0], p[3] - q[1]) < 3.6;
    for (let i = runs.length - 1; i > 0; i--) { const p = runs[i - 1], q = runs[i]; if (near(p, q) && Math.hypot(p[2] - q[0], p[3] - q[1]) > 0.01) runs.splice(i, 0, [p[2], p[3], q[0], q[1], 1]); }
    const CONC = 'urban:ConcretePanels1a', CT = 0xcfcbc2; let nm = 0;
    runs.forEach((r, i) => { const a = M(r[0], r[1]), b = M(r[2], r[3]), L = r2(Math.hypot(b[0] - a[0], b[1] - a[1])), rot = Math.round(Math.atan2(-(b[0] - a[0]), b[1] - a[1]) * 180 / Math.PI);
        feat({ k: 'arch', id: 'hw:' + ID.toLowerCase() + ':median:' + (nm++), x: r2((a[0] + b[0]) / 2), z: r2((a[1] + b[1]) / 2), rot: (rot + 360) % 360, hug: true, parts: [
            { s: 'box', p: [0, 0, 0], size: [0.6, 0.5, r2(L + 0.02)], key: CONC, tint: CT, uv: 3.5, clean: true }, { s: 'box', p: [0, 0.5, 0], size: [0.32, 0.4, r2(L + 0.02)], key: CONC, tint: CT, uv: 3.5, clean: true }] }); });
    if (CAT.traffic_barrel) runs.forEach((r, i) => { const prev = runs[i - 1], next = runs[i + 1], d = [r[2] - r[0], r[3] - r[1]], l = Math.hypot(d[0], d[1]) || 1, u = [d[0] / l, d[1] / l];
        const byDeck = (x, y) => { const v = ax ? x : y; return v > lo - 2.5 && v < hi + 2.5; };   // (it runs on as the ramp's own barrier there)
        if (!near(prev, r) && !byDeck(r[0], r[1])) { const m = M(r[0] - u[0] * 0.35, r[1] - u[1] * 0.35); props.push({ key: 'traffic_barrel', x: m[0], z: m[1], face: 0 }); }
        if (!near(r, next) && !byDeck(r[2], r[3])) { const m = M(r[2] + u[0] * 0.35, r[3] + u[1] * 0.35); props.push({ key: 'traffic_barrel', x: m[0], z: m[1], face: 90 }); } });
}
const CTX = { ID, ROOM, LOOK, C, N, W, D: Dq, BX0, BY0, COLS, ROWS, PLOTS, cell, gx, gz, gcx, gcz, r2, walked, free, nearPath, plotOf, kindAt, groundAt, hAt, feat, props, npc, doors, marks, P, dec, tree, rnd, pick, taken, ENDS, CAT, F, TRAFFIC, clear, level, flat, LINE: PARTS[0].LINE, SPEC, RAISED, ASPH, setPaint: (x, y, key) => { if (x >= 0 && y >= 0 && x < W && y < Dq && plotOf(x, y) >= 0) paint[y * W + x] = pal(key); } };
if (HOOK && typeof HOOK.dress === 'function') HOOK.dress(CTX);
if (SPEC.cars && LOOK === 'highway') { const c = SPEC.cars, pts = carPts;
    /* the polyline offset by `o` squares to the right of its way (a mitred corner), in metres */
    const off = offT;
    TRAFFIC.push({ pts: off(pts, 2), loop: false, n: c.n || 4, speed: c.speed || 10, lane: 0.01, kinds: c.kinds || ['suv', 'cadillac', 'taxi', 'suv'] });
    TRAFFIC.push({ pts: off(pts.slice().reverse(), 2), loop: false, n: c.n || 4, speed: c.speed || 10, lane: 0.01, kinds: (c.kinds || ['cadillac', 'suv', 'copcar', 'taxi']).slice().reverse() }); }
if (RAISED) TRAFFIC.forEach(t => { t.deck = true; });   // THE RAISED HIGHWAY: every car line rides the deck where it lies under it
/* nothing stands in a driving lane: a piece within 3.2 m of a car line is a bug (the Desert's own rule) */
props.forEach(p => { if (CAT[p.key] && CAT[p.key].walk) return; TRAFFIC.forEach(t => { for (let i = 0; i + 1 < t.pts.length; i++) { const a = t.pts[i], b = t.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / L2));
    if (Math.hypot(p.x - a[0] - u * dx, p.z - a[1] - u * dz) < 3.2) errs.push(p.key + ' stands in a driving lane at ' + p.x + ', ' + p.z); } }); });

/* ── THE DOORS at the ends: the spec's word, or the placed room the map finds past the line ── */
const OW = { at: (x, y) => { try { return D.hqOwAt(x, y, 'surface'); } catch (e) { return null; } } };
const open = [], LINK_AT = [];
ENDS.forEach(e => {
    /* `back` (2026-11-17, R5): a split route's seam between its own two rooms; the stretch that the end's `room` names reads `back` instead */
    const s0 = (SPEC.ends || {})[e.id], s = s0 && s0.room === ROOM && s0.back ? Object.assign({}, s0, s0.back) : s0, found = OW.at(e.past[0], e.past[1]), to = (s && s.room) || (found && found.room !== ROOM && found.room) || null;
    const g = groundAt(e.past[0], e.past[1]);
    /* A LINK'S END ON A SEAM (2026-11-17, the Woods zone thread): the spec's `ends: { '<seam id>': { link: '<DOOR_HQ.links id>', side: 'a' | 'b' } }` = that
       two-way link stands on this end (its id kept: woods_camelot on L4's west end), so no seam door is written; the link's end is moved here (below) */
    if (s && s.link) { const sq = e.onWall ? { wall: e.side, [e.side === 'n' || e.side === 's' ? 'x' : 'z']: e.along } : { wall: 'free', x: gcx(e.sq[0]), z: gcz(e.sq[1]), face: e.side === 'n' ? 180 : e.side === 'e' ? 270 : e.side === 's' ? 0 : 90, passage: FREE_PASS };
        LINK_AT.push([s.link, s.side || 'a', sq]); return; }
    if (!to) { open.push(e.id + '  ' + e.side + ' side, world plot ' + e.past.join(',') + ' (' + g.kind + '): no room stands there yet'); return; }
    /* THE OPEN SEAM (data.js DOOR_HQ.ways.open; mondo: no portal in open country, arches only on forest walls, cliffs and buildings): a road's or a
       highway's end is open (the road runs on); a trail's end is open where the ground on both sides of the line is open (grass, scrub, desert, snow),
       and a `trail` (the dusk between the trees, the rock gap) where either side is forest or rock */
    const wallK = k => k === 'forest' || k === 'rock', isOpen = e.look !== 'trail' || !(wallK(kindAt(e.sq[0], e.sq[1]).kit) || wallK(g.kit)), pw = e.look === 'highway' ? 16 : e.look === 'road' ? 11 : 5;
    const far = HQ.rooms[to] || {}, d = { id: e.id, way: isOpen ? 'open' : 'trail', label: (s && s.label) || String(far.label || to).toUpperCase(), sub: (s && s.sub) || LABEL, action: { room: to, at: (s && s.at) || e.id }, desc: (s && s.desc) || 'The path goes on.' };
    if (e.onWall) { d.wall = e.side; if (e.side === 'n' || e.side === 's') d.x = e.along; else d.z = e.along; }
    else { d.wall = 'free'; d.x = gcx(e.sq[0]); d.z = gcz(e.sq[1]); d.face = e.side === 'n' ? 180 : e.side === 'e' ? 270 : e.side === 's' ? 0 : 90; d.passage = Object.assign({}, FREE_PASS); }   // (ow-move.js A FREE SEAM IS CROSSED ON THE PLOT'S OWN SQUARES)
    if (isOpen) d.passage = Object.assign(d.passage || {}, { w: pw });
    /* THE SEAM IS THE ROAD (2026-11-22, mondo: "it only works when i enter through the median in the highway ... an invisible wall where the actual road
       is"): an open seam on the room's wall was `pw` wide on the path's middle line: 16 m across a highway that is 24.5 m of asphalt and two shoulders, and
       its middle line is the median. The outer lanes ran into the room's line. The seam is now the path's own squares on the room's last row (asphalt,
       median and shoulders: every square that is walked there), its middle the middle of that run, so no walked square at an end stops at a wall. A highway's
       strip past the line is its asphalt, as wide as the asphalt (`floor`, `strip`: three-renderer.js _hqPassageWay), not the room's dirt path sheet. */
    if (isOpen && e.onWall) { const ns = e.side === 'n' || e.side === 's', onPath = c => c === 'p' || c === 'm' || c === 's', at = k => ns ? (cell[e.sq[1]] || [])[k] : (cell[k] || [])[e.sq[0]];
        let a = ns ? e.sq[0] : e.sq[1], b = a; if (onPath(at(a))) { while (onPath(at(a - 1))) a--; while (onPath(at(b + 1))) b++;
            const g0 = ns ? gx(a) : gz(a), g1 = ns ? gx(b + 1) : gz(b + 1), mid = r2((g0 + g1) / 2); if (ns) d.x = mid; else d.z = mid; e.along = mid; d.passage.w = r2(g1 - g0);
            if (e.look === 'highway') { let p0 = a, p1 = b; while (p0 < p1 && at(p0) === 's') p0++; while (p1 > p0 && at(p1) === 's') p1--; d.passage.floor = dirtAt(e.sq[0] + 0.5, e.sq[1] + 0.5) ? kitOf(kindAt(e.sq[0], e.sq[1])).path : ASPH; d.passage.strip = r2((p1 + 1 - p0) * C); } } }
    doors.push(d);
    /* THE ROAD RUNS ON PAST ITS END (2026-11-22, mondo: "every single entrance/exit in the game needs to look good and natural"; the standard of the
       day: a path goes on past the room's line in its own material). The spec's `runOn: { '<end id>': { len, spit } }` = that end's road is drawn on
       over the land past the line (`terrain.edges.roads`, three-renderer.js THE ROAD RUNS ON PAST THE LINE: as wide as the seam, in the road's own sheet,
       a dirt road low on the land), `len` m out (default: the land's reach). `spit: <m>` = the end leaves across the SEA: a bar of sand carries the road
       that far (`edges.ways` row `spit`, three-renderer.js A WAY OVER THE WATER), so it never ends in the water. An end on the room's wall only. */
    if (s && s.passage && d.passage) Object.assign(d.passage, s.passage);   // an end's own `passage` in the spec (the Coast Road's north end: the strip past the line is the port causeway's concrete, as wide as its deck)
    const ro = (SPEC.runOn || {})[e.id];
    if (ro && isOpen && e.onWall) { const rw = d.passage.strip || d.passage.w;
        EDGE_ROADS.push(Object.assign({ side: e.side, at: e.along, w: rw, key: d.passage.floor || 'dirt_2' }, e.look === 'highway' ? {} : { lift: 0.12 }, ro.len ? { len: ro.len } : (ro.spit ? { len: ro.spit - 50 } : {})));
        if (ro.spit) { e.spit = ro.spit; e.spitW = rw; } }
});

/* ── THE OPEN GROUND: every walked square, as `space` rows (greedy rectangles) ── */
const spaces = [];
{ const used = new Uint8Array(W * Dq);
  for (let cy = 0; cy < Dq; cy++) for (let cx = 0; cx < W; cx++) { if (!walked(cx, cy) || used[cy * W + cx]) continue;
      let w = 1; while (cx + w < W && !used[cy * W + cx + w] && walked(cx + w, cy)) w++;
      let h = 1; rows: while (cy + h < Dq) { for (let i = 0; i < w; i++) if (used[(cy + h) * W + cx + i] || !walked(cx + i, cy + h)) break rows; h++; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(cy + j) * W + cx + i] = 1;
      spaces.push({ k: 'space', x: r2(gx(cx) + w * C / 2), z: r2(gz(cy) + h * C / 2), w: w * C, d: h * C }); } }

/* ── THE MASS: what the squares nobody walks grow (terrain.gen plan / look trees): a forest plot's trees; open ground grows nothing ── */
const zones = [];
for (let cy = 0; cy < ROWS; cy++) for (let cx = 0; cx < COLS; cx++) { const K = kitOf(kindOfCell(cx, cy)), z = { x0: gx(cx * N), z0: gz(cy * N), x1: gx((cx + 1) * N), z1: gz((cy + 1) * N) };
    if (K.mass && !FCELL[cx + ',' + cy] && !BARE[cx + ',' + cy]) { z.kinds = K.treeKinds; z.treeH = K.treeH; } else z.none = true; zones.push(z); }
const anyMass = zones.some(z => !z.none);

/* ── checks: the path is one piece from end to end; every plot is walked to; nothing stands on the path ── */
const pathSq = []; for (let y = 0; y < Dq; y++) for (let x = 0; x < W; x++) if ('pm'.includes(cell[y][x])) pathSq.push([x, y]);
if (!pathSq.length) errs.push('no path was drawn');
const SPQ = (ENDS[0] && ENDS[0].sq) || pathSq[0] || [0, 0];
{ const seen = new Uint8Array(W * Dq), st = [SPQ], blocked = new Set(); props.forEach(p => { if (CAT[p.key] && CAT[p.key].block) blocked.add(Math.floor((p.x + HX) / C) + ':' + Math.floor((p.z + HZ) / C)); }); F.forEach(f => { if (f.k === 'tree') blocked.add(Math.floor((f.x + HX) / C) + ':' + Math.floor((f.z + HZ) / C)); });
  pathSq.forEach(([x, y]) => { if (blocked.has(x + ':' + y)) errs.push('something stands on the path at ' + x + ',' + y); });
  seen[SPQ[1] * W + SPQ[0]] = 1; let steep = 0;
  while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!walked(X, Y) || seen[Y * W + X] || blocked.has(X + ':' + Y)) continue;
      if (Math.abs(hAt(X, Y) - hAt(x, y)) / C > 0.3) { steep++; continue; } seen[Y * W + X] = 1; st.push([X, Y]); } }
  const cold = PLOTS.filter(p => { const x0 = (p[0] - BX0) * N, y0 = (p[1] - BY0) * N; for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) if (seen[(y0 + ly) * W + x0 + lx]) return false; return true; });
  if (cold.length) errs.push('plots not reached on foot: ' + cold.map(p => p.join(',')).join(' '));
  pathSq.forEach(([x, y]) => { if (!seen[y * W + x]) errs.push('the path is cut at ' + x + ',' + y); });
  if (process.env.ROUTE_WHO) props.concat(F).forEach(p => { const x = Math.floor(((p.x != null ? p.x : 0) + HX) / C), y = Math.floor(((p.z != null ? p.z : 0) + HZ) / C); if (process.env.ROUTE_WHO.split(';').some(q => q === x + ',' + y)) console.log('WHO', x, y, p.key || p.k, p.kind || ''); });
  if (process.env.ROUTE_DUMP) console.log(cell.map((r, y) => r.map((ch, x) => blocked.has(x + ':' + y) ? 'o' : walked(x, y) && !seen[y * W + x] ? '!' : ch).join('')).join('\n'));
  if (steep) console.log('steep steps not crossed: ' + steep); }
npc.forEach(n => { if (vm.runInContext('AVAILABLE_RACES', D).indexOf(n.race) < 0) errs.push('not a unit: ' + n.race); });
const uniqErr = [...new Set(errs)]; if (uniqErr.length) { console.error(uniqErr.slice(0, 30).join('\n')); process.exit(1); }

/* ── THE JOINED DISTRICT's pieces: every feature, prop, native and door of its own, moved from its room's middle to where its plots stand here ── */
const LINES_OUT = [], AIR = [];
const JOIN_IDS = JOINS.map(J => J.id).concat([ROOM]);
JOINS.forEach(JOIN => { const FMX = JOIN.FMX, FMZ = JOIN.FMZ; const sh = (o) => { const q = Object.assign({}, o); if (q.x != null && q.z != null) { q.x = r2(q.x + FMX); q.z = r2(q.z + FMZ); } if (q.x0 != null) { q.x0 = r2(q.x0 + FMX); q.x1 = r2(q.x1 + FMX); q.z0 = r2(q.z0 + FMZ); q.z1 = r2(q.z1 + FMZ); }
        if (Array.isArray(q.pts)) q.pts = q.pts.map(v => Array.isArray(v) ? [r2(v[0] + FMX), r2(v[1] + FMZ)].concat(v.slice(2)) : Object.assign({}, v, { x: r2(v.x + FMX), z: r2(v.z + FMZ) }));
        if (Array.isArray(q.off)) q.off = [r2(q.off[0] + FMX), r2(q.off[1] + FMZ), r2(q.off[2] + FMX), r2(q.off[3] + FMZ)]; return q; };
    JOIN.features.forEach(f => { if (f.k === 'space') return;
        /* a row over the district's whole old room (stumps, logs): a disc over its own plots here, never over the route's */
        if (f.k === 'scatter' && f.x == null) { F.push(Object.assign({}, f, { x: FMX, z: FMZ, r: r2(Math.min(JOIN.W, JOIN.D) * C / 2) })); return; }
        F.push(sh(f)); });
    JOIN.props.forEach(q => props.push(sh(q))); JOIN.npc.forEach(q => npc.push(sh(q))); (JOIN.lines || []).forEach(l => LINES_OUT.push(l));
    (JOIN.air || []).forEach(z => AIR.push(Object.assign({}, z, { x0: r2(z.x0 + FMX), x1: r2(z.x1 + FMX), z0: r2(z.z0 + FMZ), z1: r2(z.z1 + FMZ) })));
    /* its doors: on this room's wall where its plot's side lies on the box's edge, else free (crossed on the plot's own squares) */
    /* (2026-11-17) a district's own door with no plot side (Bug Colony's hive + nest) stays where it stands, moved with the district */
    JOIN.doors.forEach(d => { if (d.action && JOIN_IDS.indexOf(d.action.room) >= 0) return;   // a way to another part of this same place: open ground now
        if (d.action && d.action.room && (SPEC.joinRooms || {})[d.action.room]) d = Object.assign({}, d, { action: Object.assign({}, d.action, { room: SPEC.joinRooms[d.action.room] }) });
        if (!d.side) { doors.push(sh(d)); return; } const o = Object.assign({}, d), col = JOIN.wx + d.plotCol - BX0, row = JOIN.wy + d.plotRow - BY0, sd = d.side, ns = sd === 'N' || sd === 'S';
        ['plotCol', 'plotRow', 'side', 'along', 'x', 'z', 'face', 'passage'].forEach(k => delete o[k]); const keepW = d.way === 'open' && d.passage && d.passage.w ? { w: d.passage.w } : null;
        const onWall = (sd === 'N' && row === 0) || (sd === 'S' && row === ROWS - 1) || (sd === 'W' && col === 0) || (sd === 'E' && col === COLS - 1);
        const bx = sd === 'W' ? col * N : sd === 'E' ? col * N + N - 1 : col * N + Math.max(0, Math.min(N - 1, Math.floor(d.along - 0.01))), by = sd === 'N' ? row * N : sd === 'S' ? row * N + N - 1 : row * N + Math.max(0, Math.min(N - 1, Math.floor(d.along - 0.01)));
        if (onWall) { o.wall = sd.toLowerCase(); if (ns) o.x = gx(col * N + d.along); else o.z = gz(row * N + d.along); ENDS.push({ id: o.id, side: o.wall, onWall: true, along: ns ? o.x : o.z, sq: [bx, by], look: 'trail', foreign: true }); }
        else { o.wall = 'free'; o.x = ns ? gx(col * N + d.along) : gcx(bx); o.z = ns ? gcz(by) : gz(row * N + d.along); o.face = sd === 'N' ? 180 : sd === 'E' ? 270 : sd === 'S' ? 0 : 90; o.passage = Object.assign({}, FREE_PASS, keepW || {}); }
        if (onWall && keepW) o.passage = keepW;
        doors.push(o); }); });

/* ── THE CROP BEDS (2026-12-24, flora.md G32): the spec's `cropBeds: { soil, keep: [prop keys], beds: [{ crop, along, sq: [x0, y0, x1, y1], skip: [[x0, y0, x1, y1], …] }] }`,
   whole squares of the room, both ends in. The ground under a bed is tilled (`soil`), nothing scattered falls on it (`terrain.keepClear`), and what stood
   there and is not in `keep` (a scarecrow, a cart: things a field has) steps to the nearest open, empty square outside every bed. Nothing is deleted. ── */
const BEDS = [];
let BEDCLEAR = null;
if (SPEC.cropBeds) { const CB = SPEC.cropBeds, bedAt = new Uint8Array(W * Dq), keep = new Set(CB.keep || []), inSq = (q, x, y) => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3];
    CB.beds.forEach(b => { for (let y = b.sq[1]; y <= b.sq[3]; y++) for (let x = b.sq[0]; x <= b.sq[2]; x++) { if ((b.skip || []).some(q => inSq(q, x, y))) continue;
            if (!walked(x, y)) { console.error('bake-route: cropBeds: ' + b.crop + ' covers a square nobody walks: ' + x + ',' + y); process.exit(1); }
            if (nearPath(x, y, 0)) { console.error('bake-route: cropBeds: ' + b.crop + ' covers the path at ' + x + ',' + y); process.exit(1); }
            bedAt[y * W + x] = 1; for (let j = 0; j < PR; j++) for (let i = 0; i < PR; i++) paintOut[(y * PR + j) * W * PR + x * PR + i] = pal(CB.soil || 'dirt_4'); }
        const R4 = q => [r2(gx(q[0])), r2(gz(q[1])), r2(gx(q[2] + 1)), r2(gz(q[3] + 1))], r = R4(b.sq);
        BEDS.push(Object.assign({ crop: b.crop, along: b.along || 'z', x0: r[0], z0: r[1], x1: r[2], z1: r[3] }, b.skip ? { skip: b.skip.map(R4) } : {})); });
    BEDCLEAR = bedAt;
    const full = new Set(), sq = o => [Math.floor((o.x - gx(0)) / C), Math.floor((o.z - gz(0)) / C)], k2 = (x, y) => y * W + x; let moved = 0;
    props.concat(F.filter(f => f.k === 'tree')).forEach(o => { if (o.x != null) { const [x, y] = sq(o); full.add(k2(x, y)); } });
    props.concat(F.filter(f => f.k === 'tree')).forEach(o => { if (o.x == null || o.wall || o.key === 'corn_row' || keep.has(o.key)) return; const [x, y] = sq(o); if (x < 0 || y < 0 || x >= W || y >= Dq || !bedAt[k2(x, y)]) return;
        if (o.key === 'sunflowers' && SPEC.cropBeds.beds.some(b => b.crop === 'sunflower' && inSq(b.sq, x, y))) return;
        let best = null; for (let r = 1; r <= 14 && !best; r++) { let bd = 1e9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (Math.max(Math.abs(i), Math.abs(j)) !== r || X < 1 || Y < 1 || X >= W - 1 || Y >= Dq - 1) continue;
                if (!walked(X, Y) || nearPath(X, Y, o.k === 'tree' ? 1 : 0) || bedAt[k2(X, Y)] || full.has(k2(X, Y))) continue; const d = Math.hypot(i, j); if (d < bd) { bd = d; best = [X, Y]; } } }
        if (!best) { console.error('bake-route: cropBeds: no room for ' + (o.key || o.k) + ' at ' + x + ',' + y); process.exit(1); }
        o.x = r2(o.x + (best[0] - x) * C); o.z = r2(o.z + (best[1] - y) * C); full.add(k2(best[0], best[1])); moved++; });
    console.log('THE CROP BEDS: ' + BEDS.length + ' beds, ' + bedAt.reduce((n, v) => n + v, 0) + ' squares, ' + moved + ' pieces stepped out of them'); }

/* ── THE PLACEMENT POLISH (2026-12-25): the spec's `polish` = a file of single pieces moved by hand in the room's own metres (docs/areas/estate/polish.js is the pattern), run when
   everything stands and before the corn closes the edges ── */
if (SPEC.polish) require('./' + SPEC.polish).run({ props, npc, F, cat: CAT, r2, sheet: (i, j, key) => { for (let b = 0; b < PR; b++) for (let a = 0; a < PR; a++) paintOut[(j * PR + b) * W * PR + i * PR + a] = pal(key || FLOOR); }, on: (x, z) => { const i = Math.floor((x - gx(0)) / C), j = Math.floor((z - gz(0)) / C); return i >= 0 && j >= 0 && i < W && j < Dq && walked(i, j); }, die: m => { console.error('bake-route: ' + m); process.exit(1); } });

/* ── THE EDGE STOPPERS (2026-11-19, mondo: "there are a lot of invisible walls or places where there is just a patch of grass and it looks like I can
   walk there but I can't. Any boundaries need to have a believable obstacle"). Opt-in: the spec's `edgeStop: { key, rows, rock }` (R7.json, the
   Estate). Run last, over everything the room holds (the kit's pieces and every joined district's): each side of a walked square that meets ground
   nobody walks (or the room's own wall, away from a door) and has nothing standing on it (a blocker prop, a tree, a rail, a wall, a building, a
   forest's mass) gets a line of `key` (the Estate: its corn, two rows deep), or a boulder where the plot's ground is desert / rock / scrub. The
   pieces stand on the unwalked side (past the room's wall at its edge), so not one square of the walk changes. ── */
const EDGE = { added: 0, sides: 0, wall: 0 };
if (SPEC.edgeStop) { const ES = SPEC.edgeStop, KEY = ES.key || 'corn_row', ROWS_DEEP = ES.rows || 2, ROCKS = ES.rock || ['ocean_rock_3', 'ocean_rock_4', 'ocean_rock_3', 'lake_rock'];
    [KEY].concat(ROCKS).forEach(k => { if (!CAT[k]) { console.error('bake-route: edgeStop: not in the catalogue: ' + k); process.exit(1); } });
    const FLAT = /flower|stain|decal|grass$|^bee$|butterfly|ladybug|grasshopper|frog|crow|rabbit|duck|chicken|candle|skull|bucket|sack|rope|lantern$/;
    const pts = [], add = (x, z, r) => pts.push([x, z, r]);
    props.forEach(p => { if (p.wall || p.ceil || p.x == null) return; const c = CAT[p.key] || {}; if (FLAT.test(p.key) || (!c.block && !(c.h >= 0.9) && p.key !== 'corn_row')) return; add(p.x, p.z, Math.min(2.0, Math.max(0.7, ((c.rect && c.rect.hw) || (c.span || 1.2) / 2)))); });
    F.forEach(f => { if (f.k === 'tree') add(f.x, f.z, 1.2);
        else if ((f.k === 'rail' || f.k === 'wall') && f.x0 != null) { const Ls = Math.hypot(f.x1 - f.x0, f.z1 - f.z0), n = Math.max(1, Math.ceil(Ls)); for (let s = 0; s <= n; s++) add(f.x0 + (f.x1 - f.x0) * s / n, f.z0 + (f.z1 - f.z0) * s / n, 0.9); }
        else if (f.k === 'texbuilding' && f.w) { const q = (f.rot || 0) * Math.PI / 180, cs = Math.cos(q), sn = Math.sin(q); for (let a = -f.w / 2; a <= f.w / 2 + 0.01; a += 1) for (let b = -f.d / 2; b <= f.d / 2 + 0.01; b += 1) add(f.x + a * cs - b * sn, f.z + a * sn + b * cs, 0.9); } });
    const HB = new Map(); pts.forEach(p => { const k = Math.floor(p[0] / 4) + ':' + Math.floor(p[1] / 4); if (!HB.has(k)) HB.set(k, []); HB.get(k).push(p); });
    const seen = (x, z, r) => { const gi = Math.floor(x / 4), gj = Math.floor(z / 4); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const Lb = HB.get((gi + a) + ':' + (gj + b)); if (Lb) for (const p of Lb) if (Math.hypot(p[0] - x, p[1] - z) <= p[2] + r) return true; } return false; };
    const massAt = (sx, sy) => { const z = zones.find(q => gcx(sx) >= q.x0 && gcx(sx) < q.x1 && gcz(sy) >= q.z0 && gcz(sy) < q.z1); return !!(z && !z.none); };
    const rocky = (sx, sy) => { const k = kitOf(kindAt(sx, sy)); return k === KIT.desert || k === KIT.rock || k === KIT.scrub; };
    const nearDoor = (side, along) => doors.some(d => d.wall === side && Math.abs((side === 'n' || side === 's' ? d.x : d.z) - along) < 9) || ENDS.some(e => e.onWall && e.side === side && Math.abs(e.along - along) < 9);
    /* one side: (mx, mz) its middle, (dx, dz) the way from the walked square across it, `inset` the first row's distance past the line */
    const line = (sx, sy, mx, mz, dx, dz, inset, n) => {
        if (seen(mx, mz, 0.9) || (seen(mx - dz * 1.1, mz - dx * 1.1, 0.45) && seen(mx + dz * 1.1, mz + dx * 1.1, 0.45))) return;
        EDGE.sides++;
        if (rocky(sx, sy)) { const k = ROCKS[Math.floor(h2(sx, sy, 31 + dx * 3 + dz * 5) * ROCKS.length)]; props.push({ key: k, x: r2(mx + dx * (inset + 0.6)), z: r2(mz + dz * (inset + 0.6)), face: Math.round(h2(sx, sy, 33) * 360), noBlock: true }); EDGE.added++; return; }
        for (let r = 0; r < n; r++) { const o = inset + r * 1.15 + (h2(sx, sy, 40 + r) - 0.5) * 0.2, sl = (h2(sx, sy, 50 + r) - 0.5) * 0.5;
            props.push({ key: KEY, x: r2(mx + dx * o + dz * sl), z: r2(mz + dz * o + dx * sl), face: (dx ? 90 : 0) + (h2(sx, sy, 60 + r) < 0.5 ? 180 : 0), noBlock: true }); EDGE.added++; } };
    for (let y = 0; y < Dq; y++) for (let x = 0; x < W; x++) { if (!walked(x, y)) continue;
        for (const [dx, dy, side] of [[1, 0, 'e'], [-1, 0, 'w'], [0, 1, 's'], [0, -1, 'n']]) { const X = x + dx, Y = y + dy, mx = r2(gcx(x) + dx * C / 2), mz = r2(gcz(y) + dy * C / 2);
            if (X < 0 || Y < 0 || X >= W || Y >= Dq) { if (nearDoor(side, side === 'n' || side === 's' ? mx : mz)) continue; const before = EDGE.added; line(x, y, mx, mz, dx, dy, 0.5, ROWS_DEEP); if (EDGE.added > before) EDGE.wall++; continue; }   // the room's wall: the rows stand just past it (the land past the wall is drawn; a piece there is seen)
            if (walked(X, Y) || massAt(X, Y)) continue;
            line(X, Y, mx, mz, dx, dy, 0.5, ROWS_DEEP); } }
    console.log('THE EDGE STOPPERS: ' + EDGE.sides + ' bare sides closed (' + EDGE.wall + ' on the room\'s wall), ' + EDGE.added + ' pieces (' + KEY + ', rocks on desert ground)'); }

/* ── the sky + the room ── */
const major = (() => { const c = {}; PLOTS.forEach(p => { const k = groundAt(p[0], p[1]).kit; c[k] = (c[k] || 0) + 1; }); return Object.keys(c).sort((a, b) => c[b] - c[a])[0]; })();
const SKY = { forest: { tint: 0xa9c4dc, fog: 0xb4c6b6, density: 0.009, clouds: 0.3, light: 0xfff2dc, ambient: 0.52 }, grass: { tint: 0xa9c8e8, fog: 0xc2d2c4, density: 0.007, clouds: 0.3, light: 0xfff4e0, ambient: 0.56 },
    scrub: { tint: 0xd8c08a, fog: 0xd6c298, density: 0.009, clouds: 0.1, light: 0xfff0d0, ambient: 0.6 }, desert: { tint: 0xd9b46a, fog: 0xd8b370, density: 0.012, clouds: 0.05, light: 0xfff0d0, ambient: 0.62 },
    snow: { tint: 0x9fc4e8, fog: 0xbfd8ea, density: 0.006, clouds: 0.35, light: 0xf0f6ff, ambient: 0.6 }, rock: { tint: 0xa8bcd4, fog: 0xc0c8d0, density: 0.007, clouds: 0.35, light: 0xfff4e6, ambient: 0.56 } }[major];
const hex = n => '0x' + n.toString(16).padStart(6, '0');
/* THE SPAWN STANDS BESIDE THE ROAD (2026-11-17, phase 4.2 follow-up; mondo's rule: NPCs never block a path): a room's spawn is also the stop its
   walkers arrive at and pause on when its ends are open seams (three-renderer.js _hqRoundsStops: an open seam is no door stop, so every arrival lands on
   the spawn). On the path it parked a crowd in the road at the Ranch end of R8 and the walker could not get by. It is the nearest square to the
   first end that is open ground, two squares clear of the path; the path's own end square only when there is none (a spec's `spawnOnPath: true` keeps it). */
const SPQ2 = (() => { if (SPEC.spawnOnPath) return SPQ; for (let r = 3; r <= 14; r++) { let best = null, bd = 1e9;
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = SPQ[0] + i, y = SPQ[1] + j;
        if (x < 1 || y < 1 || x >= W - 1 || y >= Dq - 1 || !free(x, y) || nearPath(x, y, 2) || Math.abs(hAt(x, y) - hAt(SPQ[0], SPQ[1])) > 1.5) continue; const d = Math.hypot(i, j); if (d < bd) { bd = d; best = [x, y]; } }
    if (best) return best; } return SPQ; })();
const SP = { x: gcx(SPQ2[0]), z: gcz(SPQ2[1]) }, face = SPQ2 !== SPQ ? Math.round(((Math.atan2(SPQ[0] - SPQ2[0], -(SPQ[1] - SPQ2[1])) * 180 / Math.PI) + 360) % 360) : ENDS[0] ? ({ n: 180, s: 0, w: 90, e: 270 })[ENDS[0].side] : 180;
const pidOf = (c, r) => 'P' + String(c).padStart(2, '0') + '-' + String(r).padStart(2, '0');
const names = PLOTS.map((p, i) => [pidOf(p[0] - BX0, p[1] - BY0), (partOfPlot(p).src.name || 'The trail') + ', ' + ((SPEC.names || {})[p[0] + ',' + p[1]] ? SPEC.names[p[0] + ',' + p[1]] : PLACE_AT[p[0] + ',' + p[1]] ? PLACE_AT[p[0] + ',' + p[1]].name : PJ.ground.key[groundAt(p[0], p[1]).c].label.toLowerCase()), 'R', 0])
    .concat(...JOINS.map(J => J.plots.map(q => [pidOf(J.wx + q.col - BX0, J.wy + q.row - BY0), q.name, q.district, q.level])));
const mask = []; for (let cy = 0; cy < ROWS; cy++) { let s = ''; for (let cx = 0; cx < COLS; cx++) s += (inPlot[cx + ',' + cy] != null || FCELL[cx + ',' + cy]) ? '#' : '.'; mask.push(s); }
const grounds = [...new Set(PLOTS.map(p => groundAt(p[0], p[1]).kind))];
const L = [];
L.push("        /* OWROUTE " + ID + STRETCH + "-BEGIN — written by `node bake-route.js " + ID + (STRETCH ? ' --from ' + I0 + ' --to ' + I1 : '') + "` from docs/plans/one-world/plots.json (THE ROUTE KIT). Never hand-edit between the markers. */");
L.push("        " + ROOM + ": {");
L.push("            label: " + J(LABEL) + ",");
L.push("            sub: " + J(SPEC.sub || (LOOK.toUpperCase() + ' · ' + PLOTS.length + ' PLOT' + (PLOTS.length === 1 ? '' : 'S'))) + ",");
L.push("            kind: 'box', site: " + J(SITE) + ", part: " + J(SPEC.part || ('ow_' + ID.toLowerCase() + STRETCH)) + ",");
L.push("            /* THE ONE WORLD: where this room stands on the world's plot grid (data.js hqOwIndex) */");
L.push("            world: { hub: " + J(HUB) + ", layer: 'surface', wx: " + BX0 + ", wy: " + BY0 + ", route: " + J(ID) + ", look: " + J(LOOK) + (SPEC.proof ? ", proof: true" : "") + " }," + (SPEC.proof ? "   // proof: a room baked to prove the kit: it stands on the world grid, but no door leads to it and bake-map.js keeps it off the map" : ""));
L.push("            shell: hqAncientShell({ w: " + (2 * HX) + ", d: " + (2 * HZ) + ", h: 20, wallH: 20, floor: " + J(FLOOR) + ", apron: " + J(FLOOR) + ", skirt: 'dirt_2', apronColor: 0xffffff, floorColor: 0xffffff, plate: { x: " + SP.x + ", z: " + SP.z + ", y: 5.0 }," + (AIR.length ? " atmos: " + J({ kind: 'fireflies', n: 60, zones: AIR }) + "," : "") + "");
L.push("                                    mood: { lamp: 0xffb060, glow: 0xff9a40, strip: 0xffd8a0, light: " + hex(SKY.light) + ", ambient: " + SKY.ambient + " },");
L.push("                                    sky: { night: 0, tint: " + hex(SKY.tint) + ", tintAmt: 0.32, stars: 0.5, nebula: 0.4, day: 1, clouds: " + SKY.clouds + ", fog: { color: " + hex(SKY.fog) + ", amount: 0.5, top: 0.05, band: 0.45, density: " + SKY.density + " }, scenery: 'none', landmarks: 'world' },");
L.push("                                    look: HQ_ROOM_LOOKS.plateau }),");
L.push("            parti: " + J('A ' + LOOK + ' across ' + PLOTS.length + ' plot' + (PLOTS.length === 1 ? '' : 's') + ' of open country (' + grounds.join(', ') + '): the way between two places, with the land it crosses on either side.') + ",");
L.push("            typology: 'grid',");
L.push("            plots: { cell: " + C + ", plot: " + PL + ", n: " + COLS + ", nx: " + COLS + ", nz: " + ROWS + ", mask: " + J(mask) + ", names: " + J(names) + " },");
L.push("            terrain: {");
L.push("                res: 1.75, floor: " + J(FLOOR) + ", cliff: " + J(SPEC.cliff || 'rocks_5') + ", path: 'dirt_2',");
L.push("                noise: { amp: 0.08, scale: 9 },");
if (JOINS.some(J => J.grassField) || grounds.some(k => KIT[PJ.ground.key[Object.keys(PJ.ground.key).find(c => PJ.ground.key[c].kind === k)].kit].grass)) L.push("                grassField: true,");
L.push("                /* THE HORIZON READS THE MAP: the land past every line is the world's own ground there, plot by plot (three-renderer.js _hqEdgeLandFn `world`) */");
L.push("                backdrop: false, edges: { world: true, reach: 440, ways: " + J(ENDS.filter(e => e.onWall).map(e => Object.assign({ side: e.side, at: e.along }, e.spit ? { spit: e.spit, w: e.spitW } : {}))) + (EDGE_ROADS.length ? ", roads: " + J(EDGE_ROADS) : "") + ((HOOK && Array.isArray(HOOK.views)) ? ", views: " + J(HOOK.views) : "") + " },");   // a hook's `views` = THE VIEW CUTS (three-renderer.js: no tree of the land in that lane)
L.push("                slope: { cells: { res: " + C + ", x0: " + gx(0) + ", z0: " + gz(0) + ", nx: " + W + ", nz: " + Dq + ", d: '" + slope.toString('base64') + "'" + (SHEER ? ', sheer: true' : '') + " } },");
L.push("                paint: { pal: " + J(PAL) + ", t: 'u8', res: " + (C / PR) + ", x0: " + r2(-HX + C / (2 * PR)) + ", z0: " + r2(-HZ + C / (2 * PR)) + ", nx: " + (W * PR) + ", nz: " + (Dq * PR) + ", d: '" + Buffer.from(paintOut).toString('base64') + "' },");
if (BEDS.length) { L.push("                /* THE CROP BEDS (docs/areas/routes/" + ID + ".json `cropBeds`; flora.md G32): walked fields in rows; no scattered piece falls in one */"); L.push("                cropBeds: " + J(BEDS) + ","); L.push("                keepClear: { res: " + C + ", x0: " + gx(0) + ", z0: " + gz(0) + ", nx: " + W + ", nz: " + Dq + ", d: '" + Buffer.from(BEDCLEAR).toString('base64') + "' },"); }
L.push("                /* every square that is not a `space` is ground nobody walks: a forest plot grows its trees there, open ground grows nothing */");
L.push("                gen: { kind: 'plan', look: 'trees', seed: " + (hashStr(ID) % 97) + ", rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 5.25, maxTrees: " + (anyMass ? Math.min(2400, 220 * PLOTS.length) : 0) + ", treeH: [5.5, 8.5], kinds: " + J(KIT.forest.treeKinds) + ", zones: " + J(zones) + ((RAISED && RAISED.lamps && RAISED.lamps.length) ? ", lamps: " + J(RAISED.lamps) : "") + " },");
if (marks.length) L.push("                marks: " + J(marks) + ",");
if (TRAFFIC.length) L.push("                traffic: " + J(TRAFFIC) + ",");
if (RAISED && RAISED.signals && RAISED.signals.length) L.push("                signals: " + J(RAISED.signals) + ",");
L.push("                features: [");
spaces.concat(F).forEach(f => L.push("                    " + J(f) + ","));
L.push("                ],");
L.push("            },");
L.push("            doors: [");
doors.forEach(d => L.push("                " + J(d) + ","));
L.push("            ],");
L.push("            counters: [],");
L.push("            props: [");
for (let i = 0; i < props.length; i += 4) L.push("                " + props.slice(i, i + 4).map(J).join(", ") + ",");
L.push("            ],");
L.push("            agents: [],");
L.push("            npcSpots: " + J(npc) + ",");
L.push("            onlineSpots: [],");
L.push("            lines: " + J(LINES_OUT) + ",");
L.push("            spawn: { x: " + SP.x + ", z: " + SP.z + ", face: " + face + " },");
L.push("        },");
L.push("        /* OWROUTE " + ID + STRETCH + "-END */");
const block = L.join('\n') + '\n';
const count = { room: ROOM, look: LOOK, plots: PLOTS.length, box: COLS + ' x ' + ROWS, world: [BX0, BY0], ground: PLOTS.map(p => groundAt(p[0], p[1]).c).join(''), squares: W * Dq, walked: spaces.reduce((n, s) => n + (s.w / C) * (s.d / C), 0), spaces: spaces.length, trees: F.filter(f => f.k === 'tree').length, props: props.length, rails: F.filter(f => f.k === 'rail').length, marks: marks.length, doors: doors.length, ends: ENDS.map(e => e.id) };
console.log(JSON.stringify(count));
console.log('places: ' + PLOTS.map(p => p[0] + ',' + p[1] + ' ' + (PLACE_AT[p[0] + ',' + p[1]] ? PLACE_AT[p[0] + ',' + p[1]].id : '-')).join(' · ')); if (noPlace.length) console.log('PLOTS WITH NO PLACE: ' + noPlace.join(' · '));
if (open.length) { console.log('ENDS WITH NO ROOM YET (the zone thread adds the door pair when its room stands; the seam id is the door id on both sides):'); open.forEach(o => console.log('  ' + o)); }
if (DRY) process.exit(0);

/* ── into data.js ── */
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const BOX0 = '        /* ONE WORLD ROUTES-BEGIN', BOX1 = '        /* ONE WORLD ROUTES-END */\n';
if (src.indexOf(BOX0) < 0) {
    const anchor = '        /* ESTATE36-BEGIN', a = src.indexOf(anchor); if (a < 0) throw new Error('anchor not found in data.js (ESTATE36-BEGIN)');
    src = src.slice(0, a) + BOX0 + " — THE ROUTE KIT's rooms (2026-11-17, One World): one block a route, each written by `node bake-route.js <id>` between its own OWROUTE markers. Never hand-edit. */\n" + BOX1 + src.slice(a);
}
const END = '        /* OWROUTE ' + ID + STRETCH + '-END */\n', b0 = src.indexOf('        /* OWROUTE ' + ID + STRETCH + '-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const at = src.indexOf(BOX1); src = src.slice(0, at) + block + src.slice(at); }
/* the links that stand on this room's ends: the end's room and place are rewritten; the rest of its line (its sub, its way) is kept. The end names the
   room (`room:`), never `site` + `part`: a part end resolves to site_<site>_<part>, which no route room is (2026-11-17, phase 4.2: R9's link stood nowhere) */
LINK_AT.forEach(([id, side, q]) => { const i = src.indexOf("{ id: '" + id + "'"); if (i < 0) throw new Error('bake-route: no link ' + id);
    const re = new RegExp('(\\n +' + side + ": \\{ )(?:site: '[a-z0-9_]+', part: '[a-z0-9_]+'|room: '[a-z0-9_]+'), wall: '[a-z]+'(?:, (?:x|z|face): -?[\\d.]+)+(?:, passage: \\{ len: 3, deep: 1\\.2 \\})?"), m = re.exec(src.slice(i, i + 2500)); if (!m) throw new Error('bake-route: link ' + id + ' has no end ' + side);
    const head = m[1] + "room: '" + ROOM + "', wall: '" + q.wall + "'" + (q.x != null ? ', x: ' + q.x : '') + (q.z != null ? ', z: ' + q.z : '') + (q.face != null ? ', face: ' + q.face : '') + (q.passage ? ', passage: { len: 3, deep: 1.2 }' : '');
    src = src.slice(0, i + m.index) + head + src.slice(i + m.index + m[0].length); console.log('link ' + id + ' end ' + side + ' -> ' + ROOM + ' ' + JSON.stringify(q)); });
fs.writeFileSync(file, src);
console.log('data.js: ' + ROOM + ' written (' + block.length + ' bytes). Then: node --check data.js' + (SPEC.proof ? ' (a proof room: not on the map).' : '; node bake-map.js ' + ROOM + ' (its map picture + its row in HQ_ZONE_MAP).'));
