#!/usr/bin/env node
/* bake-bug-colony.js — THE BUG COLONY's GROUNDS (2026-12-24, the thread "Move the Bug Colony into a giant tree", step 3 of 6; repo-only tooling).

       node bake-bug-colony.js [--dry-run]     writes the room between BUGCOLONY-BEGIN / END in data.js

   mondo 12-24: the Bug Colony is "really weak ... make the bug colony a big tree that you can go into and the deeper you go its like the ant colony
   underground. Basically an area just for all the bugs ... its own area/zone in or next to the woods, and the big tree can be a weenie seen from other
   areas of the game". Then, on the plan's step card: "Yes, build the grounds".

   THE ROOM `site_prebuilt_fairy_forest_bugs`: 5 x 5 plots (60 x 60 squares of 3.5 m) at world plots -22..-18 x -7..-3, the free forest between the Old
   Road (south, R4) and the Redwood Trail (east). The giant tree (bake-giant-tree.py) stands on its middle, room (0, 0), its way in to the south.
   THE GROUND is one soft bowl: 0 at the road and at the trunk, up to 8.75 m at the Redwood Trail's line, so the tree is seen from above on the way in from
   the east. Each place below has its own height (HT); between places the ground eases from one to the next (never a step, never a pit).
   THE PLACES (one a plot round the tree's nine): north row Tall Grass, Fallen Log, Flower Field, Bee Yard, Honeycomb; west Web Hollow, Cocoon Trees, Mushroom
   Ring; east Pond, Meadow, Anthill; south row Fern Bank, Ant Road, Root Gate, Leaf Cutters, Trail Head. One loop joins them all; short ways go in to the trunk.
   THE TREE'S FOOT is read from docs/areas/bugs/tree-foot.json (which squares the trunk and the roots stand on); the wood itself is solid by its own drawn
   triangles (catalogue `woodUnder`, three-renderer.js THE GIANT WOOD).
   LATER STEPS: 4 the hall in the trunk and the nest under it (the way in and the anthill's own way down open then), 5 the hive and the lookout, 6 the
   bugs move in and the desert colony goes. Step 6 (12-24): the bugs live here now.
   Notes: docs/notes/areas-complexes.md "THE BUG COLONY, THE GROUNDS". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run');
const ROOM = 'site_prebuilt_fairy_forest_bugs', C = 3.5, W = 60, H = 60, HX = 105, HZ = 105, N = 12;
const r2 = v => Math.round(v * 100) / 100;
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const gx = c => r2(-HX + c * C), gz = c => r2(-HZ + c * C), mx = c => r2(-HX + (c + 0.5) * C), mz = c => r2(-HZ + (c + 0.5) * C);
const inG = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
let seed = 24122026; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const hash = (x, y) => { let h = (Math.round(x) * 374761393 + Math.round(y) * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const D = require('./load-data.js').loadGameData(), CAT = vm.runInContext('DOOR_HQ.catalogue', D), errs = [];
const FOOT = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/areas/bugs/tree-foot.json'), 'utf8')).rows;

/* ── THE PLACES: [middle x, y (squares), the level circle's radius, height in metres] ── */
const HT = { trunk: [30, 30, 11, 0], in: [34.5, 60, 3, 0], gate: [30, 50, 5, 0], antroad: [18, 53, 4, 0.4], fern: [6.5, 53, 3.5, 2.8], rings: [6.5, 41.5, 4.5, 1.4], cocoon: [6.5, 30, 4, 2.6],
    web: [6.5, 18, 4, 1.2], grass: [7, 7, 4, 3.2], log: [18.5, 6.5, 5, 3.4], flowers: [30.5, 6.5, 5.5, 5], bees: [42, 6.5, 4.5, 6.6], comb: [53, 6.5, 4, 8.2], pond: [53, 18.5, 6, 7.4],
    meadow: [53, 31, 5, 8.6], out: [60, 31.5, 2, 8.75], hill: [53, 42.5, 5.5, 5.6], head: [53, 54, 3.5, 2.6], leaves: [43, 53, 4, 1] };
const PTS = Object.values(HT);
/* a corner's height: each place pulls by how near it is (level inside its own circle), a slow roll of 0.25 m on the open country between */
const hAt = (cx, cy) => { let s = 0, w = 0, near = 1e9; PTS.forEach(p => { const d = Math.max(0, Math.hypot(cx - p[0], cy - p[1]) - p[2]), q = 1 / Math.pow(d * d + 0.35, 1.35); s += q * p[3]; w += q; near = Math.min(near, d); });
    return s / w + Math.min(1, near / 3) * 0.25 * (Math.sin(cx * 0.55 + cy * 0.21) + Math.sin(cy * 0.47 - cx * 0.18)); };
const K = new Float32Array((W + 1) * (H + 1)); for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) K[y * (W + 1) + x] = hAt(x, y);
/* eased until no corner stands more than MAXS over its neighbour (a walk, never a scramble) */
const MAXS = 0.95; for (let it = 0; it < 400; it++) { let moved = 0; for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { if (x + dx > W || y + dy > H) continue; const a = y * (W + 1) + x, b = (y + dy) * (W + 1) + x + dx, d = K[b] - K[a]; if (Math.abs(d) > MAXS) { const m = (Math.abs(d) - MAXS) / 2 * Math.sign(d); K[a] += m; K[b] -= m; moved++; } } if (!moved) break; }
const gAt = (fx, fy) => { const x = Math.max(0, Math.min(W - 1e-6, fx)), y = Math.max(0, Math.min(H - 1e-6, fy)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = (a, b) => K[b * (W + 1) + a];
    return (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v; };

/* ── THE PLAN: 't' wood nobody walks, 'g' open ground, 'p' a trail ── */
const cell = Array.from({ length: H }, () => new Array(W).fill('t'));
const glade = (cx, cy, rx, ry, ch) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(y + 0.5 - cy, x + 0.5 - cx), wob = 1 + 0.09 * Math.sin(a * 3 + cx) + 0.07 * Math.sin(a * 5 + cy * 2); if (Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) <= wob && x > 0 && y > 0 && x < W - 1 && y < H - 1) cell[y][x] = ch || 'g'; } };
const LINES = [];
const trail = (pts, w) => { LINES.push([pts, w]); for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4); for (let s = 0; s <= n; s++) { const px = x0 + (x1 - x0) * s / n, py = y0 + (y1 - y0) * s / n;
    for (let y = Math.floor(py - w / 2); y <= py + w / 2; y++) for (let x = Math.floor(px - w / 2); x <= px + w / 2; x++) if (inG(x, y) && Math.abs(x + 0.5 - px) <= w / 2 && Math.abs(y + 0.5 - py) <= w / 2) cell[y][x] = 'p'; } } };
/* the tree's own ground: open to the roots' ends */
glade(30, 30, 16.6, 16.6);
/* the glades */
glade(7, 7, 5.6, 5.4); glade(18.5, 6.5, 5.4, 4.6); glade(30.5, 6.8, 6, 5); glade(42, 6.6, 5, 4.7); glade(53, 6.8, 5, 4.9);
glade(6.7, 18.5, 5, 5.2); glade(6.6, 30, 5, 5); glade(6.7, 42, 5.2, 5.2); glade(53.3, 18.6, 6, 6); glade(53.2, 31, 5.8, 5.2); glade(53, 43, 6, 5.6);
glade(6.8, 53.4, 5, 4.9); glade(18, 53.6, 5, 4.6); glade(30.5, 51.5, 6, 6); glade(43, 53.4, 5.2, 4.8); glade(53.4, 54, 4.8, 4.6);
/* the trails: in from the road, the gate, the loop, the short ways in to the trunk */
trail([[34.5, 60], [34.5, 56], [32, 52.5], [30, 49], [30, 34]], 3);
trail([[32, 53], [43, 53], [53, 53.5]], 3); trail([[53, 53], [53, 48]], 3); trail([[48.6, 48], [48.6, 36], [51, 32]], 3); trail([[53, 48], [48.6, 47]], 3); trail([[51, 31.5], [60, 31.5]], 3);
trail([[50, 32], [47.6, 28], [47.4, 20], [47.8, 12], [48, 7]], 3); trail([[56, 7], [42, 7.5], [30, 8], [18.5, 6.5], [7, 7]], 3); trail([[6.5, 8], [6.5, 18], [7.5, 24], [6.5, 30], [7.5, 36], [6.5, 42], [7, 53], [18, 53.5], [30, 52.5]], 3);
trail([[30.5, 9], [30.5, 17]], 3); trail([[8, 30], [16, 31]], 3); trail([[49, 30.5], [44, 29.5]], 3); trail([[42, 52], [39.5, 47], [37, 43]], 3); trail([[8, 18.5], [18, 20]], 3); trail([[18, 52], [21, 46]], 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (FOOT[y][x] === '#') cell[y][x] = 't';        // the trunk's own core (no tree grows in it: `zones` below)
const open = (x, y) => inG(x, y) && cell[y][x] !== 't';
const nearLine = (fx, fy) => { let b = 1e9; LINES.forEach(([pts, w]) => { for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0, dy = y1 - y0, u = Math.max(0, Math.min(1, ((fx - x0) * dx + (fy - y0) * dy) / (dx * dx + dy * dy))); b = Math.min(b, Math.hypot(fx - x0 - u * dx, fy - y0 - u * dy) - w / 2); } }); return b; };   // squares from a trail's edge

/* ── the lists ── */
const F = [], props = [], taken = new Set(), count = {};
const P = (key, fx, fy, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } const x = Math.floor(fx), y = Math.floor(fy); if (!open(x, y) && !(o && o.wood)) { let b = null; for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { const u = fx + i / 4, v = fy + j / 4, q = Math.hypot(i, j); if (open(Math.floor(u), Math.floor(v)) && (!b || q < b[2])) b = [u, v, q]; } if (!b) { errs.push(key + ' stands in the wood at ' + fx + ',' + fy); return; } return P(key, r2(b[0]), r2(b[1]), o); }   // a glade's edge is ragged: step in to the nearest open ground
    if (!(o && (o.wood || o.root)) && FOOT[y] && 'r#'.includes(FOOT[y][x])) return; if (o && o.h && CAT[key].h == null) { o = Object.assign({}, o, { span: o.h }); delete o.h; } const r = Object.assign({ key, x: gx(fx), z: gz(fy) }, o || {}); delete r.wood; delete r.root; if (r.up != null) { r.y = r2(gAt(fx, fy) + r.up); delete r.up; } if (r.face == null) r.face = Math.round(hash(fx * 31, fy * 17) * 360); props.push(r); taken.add(x + ',' + y); count[key] = (count[key] || 0) + 1; };
/* a fan of small things over a circle, clear of the trails by `gap` squares */
const strew = (n, cx, cy, rad, gap, fn) => { let k = 0, tries = 0; while (k < n && tries++ < n * 14) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * rad, fx = cx + Math.cos(a) * d, fy = cy + Math.sin(a) * d; if (!open(Math.floor(fx), Math.floor(fy)) || nearLine(fx, fy) < gap) continue; fn(r2(fx), r2(fy), k++); } };
const tree = (kind, fx, fy, h, r) => { F.push({ k: 'tree', x: gx(fx), z: gz(fy), kind, h, r: r || 0.7 }); taken.add(Math.floor(fx) + ',' + Math.floor(fy)); };

/* ── THE TREE ── */
props.push({ key: 'giant_tree', x: 0, z: 0, face: 180, y: -2, sunk: true });
/* THE HIVE on its east side (bake-bug-hive.py), the lookout's bough under it, bees about it */
props.push({ key: 'bug_hive', x: 0, z: 0, face: 180, y: 0, sunk: true });
[[74, 41, 14, 1.7], [79, 36.5, -6, 1.5], [62, 47, -38, 1.8], [44, 30, 20, 1.6], [80, 33.4, 9.5, 1.4], [70, 52, 20, 1.9], [36, 27, -18, 1.5], [68, 29, -30, 1.6], [84, 40, 2, 1.5]].forEach((q, i) => props.push({ key: i % 3 ? 'bee' : 'bumblebee', x: q[0], z: q[2], y: q[1], sunk: true, span: q[3], face: (i * 77) % 360, noBlock: true, mesh: false }));

/* ── THE PLACES ── */
/* 1. TALL GRASS (7, 7): blades over your head, the trail cut through them */
strew(120, 7, 7, 5.8, 0.3, (x, y, k) => P(k % 3 ? 'giant_grass_1' : 'giant_grass_2', x, y, { h: r2(3 + rnd() * 2.2) }));
[[4.2, 9.6], [9.8, 4.4], [10.2, 9.4]].forEach((q, i) => P(['grasshopper', 'grasshopper_brown', 'grasshopper'][i], q[0], q[1], { h: 1.1 }));
/* 2. THE FALLEN LOG (18.5, 6.5): a dead bough of the giant tree, hollow; the trail goes through it */
P('giant_log', 19, 6.6, { face: 184, y: r2(gAt(19, 6.6) - 2.45), sunk: true });
[[13.6, 3.6, 2.2], [14.4, 9.4, 1.6], [23.2, 9.6, 2.4], [22.6, 3.4, 1.7]].forEach(q => P('mushroom', q[0], q[1], { h: q[2] })); [[15.5, 9.8], [21.5, 9.9], [16, 3], [23, 4.6]].forEach(q => P('giant_fern', q[0], q[1], { h: 1.7 }));
P('carpenter_bee', 17, 9.6, { h: 0.8, hover: 1.6 }); P('ladybug', 21.4, 3.2, { h: 0.7 });
/* 3. THE FLOWER FIELD (30.5, 6.8): flowers as tall as you, and taller */
{ const KF = ['hp_sunflower', 'hp_purple_flower', 'hp_orange_flower', 'hp_flameflower', 'fae_flower_pink', 'hp_purple_flower', 'hp_sunflower', 'fae_flower_gold', 'fae_flower_blue'];
  strew(64, 30.5, 6.8, 6.4, 0.35, (x, y, k) => P(KF[k % KF.length], x, y, { h: r2(2.0 + rnd() * 2.2), noBlock: true }));
  strew(40, 30.5, 6.8, 6.6, 0.1, (x, y, k) => P(['rf_flower_1', 'rf_flower_3', 'rf_flower_4', 'rf_flower_5'][k % 4], x, y, { h: r2(0.8 + rnd() * 0.7), noBlock: true }));
  [[26, 5, 1.8], [34.5, 9.5, 2.4], [32, 3.4, 2.9], [27.6, 10.2, 3.2], [35, 5, 1.5]].forEach((q, i) => P(['bumblebee', 'monarch', 'blue_morpho', 'swallowtail', 'bumblebee'][i], q[0], q[1], { h: 0.8, hover: q[2] })); }
/* 4. THE BEE YARD (42, 6.6): the hive boxes in two rows, and what lives in them */
[[39.4, 4.2], [41, 4], [42.6, 4], [44.2, 4.2], [39.4, 10], [41, 10.2], [42.6, 10.2], [44.2, 10]].forEach((q, i) => P('beehive', q[0], q[1], { h: 1.5, face: i < 4 ? 180 : 0 }));
for (let i = 0; i < 12; i++) P(i % 4 === 3 ? 'bumblebee' : 'bee', 38.8 + (i * 1.7) % 6, i % 2 ? 4.8 : 9.4, { h: 0.45, hover: r2(1.3 + (i % 5) * 0.5) });
strew(14, 42, 6.6, 5, 0.3, (x, y, k) => P(['hp_purple_flower', 'rf_flower_4', 'hp_orange_flower'][k % 3], x, y, { h: r2(0.8 + rnd() * 0.6), noBlock: true }));
/* 5. THE HONEYCOMB (53, 6.8): the comb that fell from the hive */
[[50.2, 3.4, 5.6, 20], [53, 2.7, 7.4, 350], [56, 3.6, 5, 320], [57, 9.4, 4.2, 250], [50.4, 10.6, 3.4, 160], [54.6, 10.8, 2.4, 200]].forEach(q => P('bug_comb_chunk', q[0], q[1], { h: q[2], face: q[3] }));
for (let i = 0; i < 7; i++) P('bee', 50 + (i * 2.3) % 7, 3.6 + (i * 1.9) % 7, { h: 0.5, hover: r2(1.6 + (i % 4) * 0.9) });
/* 6. THE WEB HOLLOW (6.7, 18.5): dead trees tied together in silk */
{ const at = (deg, r) => [r2(6.7 + Math.cos(deg * Math.PI / 180) * r), r2(18.5 + Math.sin(deg * Math.PI / 180) * r)], T = [128, 154, 180, 206, 232, 308, 336], q = T.map(a => at(a, 4.5));
  q.forEach((t, i) => tree(i % 2 ? 'tree_6' : 'tree_5', t[0], t[1], 8 + (i * 1.3) % 3, 0.4));
  [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6]].forEach(([a, b], i) => { const m = [(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2]; P('giant_web', r2(m[0]), r2(m[1]), { span: r2(6.4 + (i % 3) * 0.5), face: Math.round((Math.atan2(6.7 - m[0], m[1] - 18.5) * 180 / Math.PI + 360) % 360), up: 0.4 + (i % 2) * 0.7, wood: true, noBlock: true }); }); }
[[4.2, 20.6, 1.5, 70], [9.6, 16.2, 2.1, 250], [3.8, 16.4, 1.1, 120]].forEach(q => P('spider', q[0], q[1], { span: q[2], face: q[3] })); [[9.8, 21.2, 2.2, 5.4], [4.6, 15.6, 1.6, 4.6]].forEach(q => P('bug_cocoon', q[0], q[1], { h: q[2], up: q[3] - q[2], noBlock: true }));
/* 7. THE COCOON TREES (6.6, 30): hung from the boughs; the moths come at night */
{ const T = [[3.6, 27.4, 12], [3.4, 32.6, 13], [10.2, 26.8, 11], [10, 33.4, 12.5]]; T.forEach((q, i) => tree(i % 2 ? 'tree_52' : 'tree_55', q[0], q[1], q[2], 0.8));
  /* each hangs by its own bough from a trunk: [tree, which way it points (degrees, 0 = east, 90 = south), height of the cocoon, how high it hangs] */
  [[0, 20, 3.4, 2.4], [0, 110, 2.6, 4.2], [1, 330, 4, 1.9], [1, 60, 2.4, 4.6], [2, 160, 3, 2.8], [2, 80, 2.6, 4.4], [3, 200, 3.6, 2.1], [3, 285, 2.6, 4]].forEach(q => { const t = T[q[0]], a = q[1] * Math.PI / 180, d = 0.35 + q[2] * 0.13; P('bug_cocoon', r2(t[0] + Math.cos(a) * d), r2(t[1] + Math.sin(a) * d), { h: q[2], up: q[3], face: (180 + q[1]) % 360, noBlock: true, wood: true }); }); }
[[5, 29, 2.4], [8.8, 30.8, 3], [6.8, 27.6, 3.8], [4.4, 32.8, 1.8]].forEach((q, i) => P(i % 2 ? 'hawk_moth' : 'luna_moth', q[0], q[1], { h: 0.9, hover: q[2] })); P('caterpillar', 9.6, 28.4, { face: 200 }); P('caterpillar_bug', 3.2, 30.4, { h: 0.8 }); P('chrysalis', 8.8, 33.6, { h: 1.4 });
/* 8. THE MUSHROOM RING (6.7, 42): caps you can jump up, one to the next, to the tallest */
{ const cap = [[9.2, 39.4, 1.1], [10, 40.1, 2.1], [10.5, 41.1, 3.1], [10.4, 42.2, 4.1], [9.9, 43.3, 5.1], [4, 44.4, 1.3], [3.2, 43, 3.4], [3.1, 41.2, 1.5], [4, 39.8, 2.6]];
  cap.forEach((q, i) => P('mushroom', q[0], q[1], { h: q[2], face: i * 40 })); [[2.6, 44.8, 2.4], [11, 45.2, 2.8], [2.8, 38.8, 2]].forEach(q => P('fae_mushroom', q[0], q[1], { h: q[2] }));
  strew(12, 6.7, 42, 5, 0.25, (x, y) => P('woods_glowcap', x, y, { h: r2(0.4 + rnd() * 0.5) })); }
/* 9. THE POND (53.3, 18.6): pads big enough to stand on, across to an island */
{ const lv = HT.pond[3]; F.push({ k: 'pool', x: gx(54), z: gz(18.4), r: 13.6, rz: 14.6, y: r2(lv - 0.45), depth: 0.9, key: 'water', bank: 1.6, absY: true });
  P('bug_lily_pad', 55.4, 17.8, { span: 8.4, y: r2(lv - 0.42), face: 70 });   // the great pad in its middle, where the frog keeps a chest
  [[51.6, 21.2, 4.6], [52.2, 19.7, 3.4], [53.3, 18.8, 3.8], [54.4, 20.9, 4.4], [56.6, 20.4, 5], [52.6, 16.2, 4.4], [54, 15.6, 3.6], [57, 15.8, 3.8]].forEach(q => P('bug_lily_pad', q[0], q[1], { span: q[2], y: r2(lv - 0.42) }));
  P('sea_chest', 55.7, 17.5, { face: 250, y: r2(lv + 0.02) }); [[50.2, 15, 2.6], [50, 22.4, 3], [57.8, 22, 2.8], [53, 14, 2.4], [58, 17, 2.7], [55.6, 23, 2.5]].forEach(q => P('reeds', q[0], q[1], { h: q[2], noBlock: true }));
  [[52.4, 18, 1.6], [55.8, 19, 1.2], [54, 16.8, 2]].forEach(q => P('dragonfly', q[0], q[1], { span: 1.3, hover: q[2] })); P('meshy_frog', 54.9, 18.3, { span: 1.3, face: 230, y: r2(lv + 0.02) }); }
/* 10. THE MEADOW (53.2, 31): open grass on the high side, the tree seen whole; the trail to the Redwoods leaves it */
strew(34, 53.2, 31, 5.8, 0.5, (x, y, k) => P(['wild_flowers', 'hp_purple_flower', 'rf_flower_3', 'wild_flowers', 'hp_orange_flower'][k % 5], x, y, { h: r2(0.5 + rnd() * 0.5), noBlock: true }));
for (let i = 0; i < 9; i++) P(['butterfly', 'monarch', 'blue_morpho', 'swallowtail'][i % 4], 50.4 + (i * 2.1) % 6, 28 + (i * 1.7) % 6.4, { h: 0.5, hover: r2(0.9 + (i % 4) * 0.5) });
P('trail_sign', 56.6, 29.6, { face: 200 }); P('park_bench', 55.6, 33.6, { face: 280 });
/* 11. THE ANTHILL (53, 43): the great mound; its own way down opens with the nest */
P('bug_ant_mound', 54.6, 42.4, { h: 17, face: 250 }); [[50.4, 40, 3.4, 40], [57.6, 47, 4.4, 120], [51.2, 45, 2.2, 200]].forEach(q => P('bug_ant_mound', q[0], q[1], { h: q[2], face: q[3] }));
/* 12. THE FERN BANK (6.8, 53.4) */
strew(34, 6.8, 53.4, 5.2, 0.45, (x, y) => P('giant_fern', x, y, { h: r2(1.6 + rnd() * 1.8) })); P('meshy_fallen_log', 4, 50.8, { span: 5, face: 30 }); P('caterpillar_bug', 9.8, 56, { h: 0.9 });
/* 13. THE ROOT GATE (30.5, 51.5): the trunk's way in, straight ahead */
[[26.6, 47.6], [33.6, 47.4]].forEach((q, i) => P('meshy_hanging_lantern', q[0], q[1], { face: i ? 300 : 60 })); P('signpost', 36.6, 57.2, { face: 0 }); [[25.2, 50.6, 2.2], [35.6, 50, 1.8], [26, 49.8, 1.4]].forEach(q => P('mushroom', q[0], q[1], { h: q[2] }));
[[28, 56.2], [36.2, 54.4]].forEach(q => P('leafy_bush', q[0], q[1]));
/* 14. THE LEAF CUTTERS (43, 53.4): leaves as big as a cart, half cut */
[[38.2, 50.8, 8.6, 60], [45.8, 50.8, 10.5, 300], [46.8, 56.2, 7.4, 210], [40, 56.2, 9.4, 130], [43.4, 57, 5.6, 10], [44.2, 55.4, 3.2, 90]].forEach(q => P('bug_curled_leaf', q[0], q[1], { span: q[2], face: q[3] }));
/* 15. THE TRAIL HEAD (53.4, 54): a quiet end of the wood */
P('meshy_stump', 55.6, 52.2, { h: 0.9 }); P('fallen_log', 56, 56, { face: 60 }); P('park_bench', 51.6, 57, { face: 20 });
strew(10, 53.4, 54, 4.6, 0.3, (x, y) => P('fern', x, y, { h: r2(0.8 + rnd() * 0.6) })); P('ladybug', 55.5, 54.4, { h: 0.8 }); P('hollow_tree', 57, 53.2, { h: 7 });
/* ── THE ANTS: one column from the leaves past the gate along the ant road, and one up to the hill; always at a trail's edge ── */
{ const column = (pts, step, side) => { let acc = 0, n = 0; for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L; for (; acc < L; acc += step) { const fx = x0 + ux * acc - uy * side, fy = y0 + uy * acc + ux * side; P(n++ % 3 === 0 ? 'ant' : 'ant_leaf', r2(fx), r2(fy), { h: 1.15, face: Math.round((Math.atan2(ux, -uy) * 180 / Math.PI + 360) % 360), root: true }); } acc -= L; } };
  column([[42, 54.2], [33.5, 54.2]], 1.05, 0); column([[29, 53.6], [18, 54.8], [13, 54.4]], 1.05, 0); column([[45, 54.2], [52, 54.6]], 1.05, 0); column([[54.2, 51], [54.2, 47.4]], 0.85, 0); }
/* ── ROUND THE TRUNK: moss, ferns and small caps between the roots ── */
strew(70, 30, 30, 16.4, 0.6, (x, y, k) => { if (FOOT[Math.floor(y)][Math.floor(x)] !== '.') return; P(['giant_fern', 'moss_clump', 'mushroom2', 'giant_fern', 'leafy_bush', 'moss_clump', 'woods_glowcap'][k % 7], x, y, k % 7 === 2 ? { h: r2(0.6 + rnd() * 1.2) } : k % 7 === 0 ? { h: 1 } : k % 7 === 5 ? { span: 1.6 } : k % 7 === 3 ? { h: r2(1.2 + rnd() * 0.9) } : {}); });
[[22, 42.6, 5, 200], [40.4, 41.6, 4, 60], [15.6, 27.4, 4.4, 320], [44, 22.6, 5.4, 110], [26.6, 15.4, 3.6, 20]].forEach(q => P('bug_curled_leaf', q[0], q[1], { span: q[2], face: q[3] }));
[[20, 38, 1.6], [41.6, 36, 2.2], [36, 15.2, 1.8], [17.4, 34.8, 2.6]].forEach(q => P('mushroom', q[0], q[1], { h: q[2] }));

/* ── the ground's sheets, a half square each: trail dirt with a ragged edge, leaf litter under the crown, grass in the glades, dark grass in the wood ── */
const PAL = ['grass_2', 'dirt_2', 'leaves_3', 'grass_dark_fantasy', 'dirt_4'], PR = 2, paint = new Uint8Array(W * PR * H * PR);
for (let j = 0; j < H * PR; j++) for (let i = 0; i < W * PR; i++) { const fx = (i + 0.5) / PR, fy = (j + 0.5) / PR, x = Math.floor(fx), y = Math.floor(fy), v = hash(i * 7 + 3, j * 5 + 1), d = nearLine(fx, fy), rt = Math.hypot(fx - 30, fy - 30), rh = Math.hypot(fx - 53.6, fy - 42.8);
    let c = open(x, y) ? 0 : 3; if (rt < 15.6 + v * 1.8) c = 2; else if (rh < 4.6 + v * 1.4 && open(x, y)) c = 4;
    if (open(x, y) && d < -0.45 + (v - 0.5) * 0.9 && rt > 6) c = 1; paint[j * W * PR + i] = c + 1; }

/* ── the height field: four corners a square ── */
const slope = Buffer.alloc(W * H * 8); let steep = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 8, q = [[0, 0], [1, 0], [0, 1], [1, 1]].map(d => K[(y + d[1]) * (W + 1) + x + d[0]]); q.forEach((h, k) => slope.writeInt16LE(Math.round(h * 100), o + k * 2)); if (open(x, y)) steep = Math.max(steep, Math.max(...q) - Math.min(...q)); }
/* ── the open ground as `space` rows ── */
const spaces = []; { const used = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open(x, y) || used[y * W + x]) continue; let w = 1; while (open(x + w, y) && !used[y * W + x + w]) w++; let h = 1; rows: for (;;) { for (let i = 0; i < w; i++) if (!open(x + i, y + h) || used[(y + h) * W + x + i]) break rows; h++; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(y + j) * W + x + i] = 1; spaces.push({ k: 'space', x: r2(gx(x) + w * C / 2), z: r2(gz(y) + h * C / 2), w: w * C, d: h * C }); } }
/* ── checks: one piece of ground from the road's end; every place reached ── */
{ const seen = new Set(['34,59']), q = [[34, 59]]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + dx, y = q[i][1] + dy, k = x + ',' + y; if (open(x, y) && !seen.has(k)) { seen.add(k); q.push([x, y]); } }
  let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) n++; if (n !== seen.size) errs.push((n - seen.size) + ' open squares are not reached'); count.open = n; if (!seen.has('59,31') || !seen.has('30,34')) errs.push('a way in is not reached'); }
/* THE BATTLE GRID (mondo 12-24: "everything should already have been built to fit neatly in the grid. Like a circle would take up a 2x2 or a 3x3"): every solid thing
   stands on whole squares: 1 x 1, 2 x 2 …, moved to the nearest free ones off the trails, never wider than them; `out` tells the battle board (terrain.fieldOut) */
const out = Array.from({ length: H }, (_, y) => Uint8Array.from({ length: W }, (_, x) => open(x, y) ? 0 : 1)), DIM = { bug_curled_leaf: [1, .57], bug_comb_chunk: [.76, .42], bug_ant_mound: [1, 1], bug_lily_pad: [1, 1], mushroom: [.62, .58], fae_mushroom: [.62, .58], hollow_tree: [.6, .6] }, moved = [];
const solid = props.filter(p => { const c = CAT[p.key]; return !(p.noBlock || p.hover != null || p.key === 'giant_log' || p.key === 'giant_tree' || p.key === 'signpost' || p.key === 'trail_sign' || p.key === 'sea_chest' || !(c.foot > 0) || !(c.block || c.foot > 0.3)); }).map(p => { const c = CAT[p.key], sz = p.span || p.h || c.span || c.h, k = p.span && c.span ? p.span / c.span : p.h && c.h ? p.h / c.h : 1, dm = DIM[p.key]; return { p, w: dm ? dm.map(q => q * sz) : c.rect ? [c.rect.hw * 2 * k, c.rect.hd * 2 * k] : [c.foot * 2 * k, c.foot * 2 * k] }; });
solid.sort((a, b) => b.w[0] * b.w[1] - a.w[0] * a.w[1]).forEach(function place({ p, w }) { const f = Math.round((p.face || 0) / 90) % 4 * 90, n0 = w.map(q => Math.max(1, Math.ceil(q / C - .22))), big = n0[0] * n0[1] > 1; if (big) p.face = f; const t = big && f % 180 ? [w[1], w[0]] : w, n = t.map(q => Math.max(1, Math.ceil(q / C - .22))), k = Math.min(1, n[0] * C / t[0], n[1] * C / t[1]), X0 = Math.floor((p.x + HX) / C - n[0] / 2 + .5), Y0 = Math.floor((p.z + HZ) / C - n[1] / 2 + .5); let b = null;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { let ok = true; for (let v = 0; v < n[1] && ok; v++) for (let u = 0; u < n[0] && ok; u++) { const x = X0 + i + u, y = Y0 + j + v; ok = inG(x, y) && (n[0] > 4 || !out[y][x]) && (n[0] > 4 || nearLine(x + .5, y + .5) > .45);   // (the great mound is where its trail ends)
        } if (!ok) continue; const cx = (X0 + i + n[0] / 2) * C - HX, cz = (Y0 + j + n[1] / 2) * C - HZ, d = Math.hypot(cx - p.x, cz - p.z); if (!b || d < b[0]) b = [d, X0 + i, Y0 + j, cx, cz]; }
    if ((!b || b[0] > 5) && n0[0] * n0[1] > 1) { const g = Math.max(w[0], w[1]), m = (Math.max(1, Math.ceil(g / C - .22) - 1) * C) / g; if (p.span) p.span = r2(p.span * m); else if (p.h) p.h = r2(p.h * m); return place({ p, w: w.map(q => q * m) }); }
    if (!b) { moved.push(p.key + ' has no free squares at ' + p.x + ', ' + p.z); return; } if (b[0] > 4) moved.push(p.key + ' ' + r2(b[0]) + ' m'); p.x = r2(b[3]); p.z = r2(b[4]); if (k < 1) { if (p.span) p.span = r2(p.span * k); else if (p.h) p.h = r2(p.h * k); } for (let v = 0; v < n[1]; v++) for (let u = 0; u < n[0]; u++) out[b[2] + v][b[1] + u] |= 1; });
console.log(JSON.stringify({ solid: solid.length, moved }));
/* THE LOOKOUT (step 5): the flat end of a bough, 31.5 m up on the hive's east side; whole squares (5 x 3), its wood is drawn by bug_hive (bake-bug-hive.py) */
F.push({ k: 'bridge', id: 'bugs:lookout', w: 10.5, y: 31.5, thick: 0.4, plain: true, rails: false, hide: true, absY: true, x0: 70, z0: 1.75, x1: 87.5, z1: 1.75 });
/* on it, each on its own square: a bench that looks out over the Woods, a mushroom; moss and ferns along the edge. (Bit 2 of `out` = that square of the deck is taken; the first is the hive's own wall) */
[['park_bench', 85.75, -1.75, { face: 90 }], ['mushroom', 75.25, -1.75, { h: 3.4, face: 40 }]].forEach(q => { props.push(Object.assign({ key: q[0], x: q[1], z: q[2], y: 31.5, sunk: true }, q[3])); out[Math.floor((q[2] + HZ) / C)][Math.floor((q[1] + HX) / C)] |= 2; }); out[29][50] |= 2;
[['mushroom', 74.3, -3.2, .8], ['mushroom', 76.9, -3, .6], ['giant_fern', 79.4, 6.8, 1.1], ['giant_fern', 82.6, -3.3, 1], ['moss_clump', 86.6, 6.6, .5], ['giant_fern', 74.6, 6.9, 1.3], ['mushroom', 86.9, .6, .5], ['mushroom', 83.4, 6.9, .7]].forEach((q, i) => props.push({ key: q[0], x: q[1], z: q[2], y: 31.48, sunk: true, h: q[3], face: i * 71 % 360, noBlock: true, mesh: false }));
/* THE HOLE AT THE FOOT (step 4): the model's own hole is 3.2 m up on a 17 m mound; the great mound is set into the ground so that its hole stands on the ground, tall enough to walk into */
{ const m = props.find(p => p.key === 'bug_ant_mound' && p.h === 17); if (!m) errs.push('the great mound is gone'); else { m.h = 22; m.sunk = true; m.y = r2(5.59 - 4.15); } }
/* nothing solid stands in a trail's walking line (1 m clear beside it) */
props.forEach(p => { const c = CAT[p.key]; if (p.noBlock || p.hover != null || p.key === 'giant_log' || p.key === 'giant_tree' || !(c.foot > 0) || !(c.block || c.foot > 0.3)) return; const f = c.foot * (p.span && c.span ? p.span / c.span : p.h && c.h ? p.h / c.h : 1), d = nearLine((p.x + HX) / C, (p.z + HZ) / C) * C; if (d - f < -2.2) errs.push(p.key + ' stands in a trail at ' + r2((p.x + HX) / C) + ',' + r2((p.z + HZ) / C)); });
if (errs.length) { console.log(errs.join('\n')); if (!DRY) process.exit(1); }

/* ── the room ── */
const NAMES = [['Tall Grass', 0, 0, 3], ['The Fallen Log', 1, 0, 3], ['The Flower Field', 2, 0, 5], ['The Bee Yard', 3, 0, 7], ['The Honeycomb', 4, 0, 8], ['The Web Hollow', 0, 1, 1], ['The Giant Tree, north-west', 1, 1, 0], ['The Giant Tree, north', 2, 1, 0], ['The Giant Tree, north-east', 3, 1, 0], ['The Pond', 4, 1, 7],
    ['The Cocoon Trees', 0, 2, 3], ['The Giant Tree, west', 1, 2, 0], ['The Giant Tree', 2, 2, 0], ['The Giant Tree, east', 3, 2, 0], ['The Meadow', 4, 2, 9], ['The Mushroom Ring', 0, 3, 1], ['The Giant Tree, south-west', 1, 3, 0], ['The Giant Tree, south', 2, 3, 0], ['The Giant Tree, south-east', 3, 3, 0], ['The Anthill', 4, 3, 6],
    ['The Fern Bank', 0, 4, 3], ['The Ant Road', 1, 4, 0], ['The Root Gate', 2, 4, 0], ['The Leaf Cutters', 3, 4, 1], ['The Trail Head', 4, 4, 3]].map(q => ['P0' + q[1] + '-0' + q[2], q[0], 'B', q[3]]);
const atmos = { kind: 'motes', n: 60, tier: 'open', zones: [{ x0: -63, z0: -63, x1: 63, z1: 63, kind: 'leaves', n: 70 }, { x0: -63, z0: -63, x1: 63, z1: 70, kind: 'fireflies', n: 90 }, { x0: gx(1), z0: gz(37), x1: gx(12), z1: gz(47), kind: 'spores', color: 0xe8ffb8, n: 50 }, { x0: gx(48), z0: gz(12), x1: gx(59), z1: gz(25), kind: 'fireflies', n: 26 }, { x0: gx(24), z0: gz(1), x1: gx(48), z1: gz(12), kind: 'motes', color: 0xffe9a0, n: 60 }, { x0: gx(1), z0: gz(24), x1: gx(12), z1: gz(36), kind: 'motes', color: 0xf0e8ff, n: 40 }] };
const DOORS = [{ id: 'ow_h_m20_m2', wall: 's', x: mx(34), way: 'trail', label: 'THE OLD ROAD', sub: 'THE TRAIL SOUTH · BACK TO THE ROAD', action: { room: 'site_ow_r4', at: 'ow_h_m20_m2' }, desc: 'The trail goes back south through the trees to the wide old road.' },
    { id: 'ow_v_m17_m5', wall: 'e', z: mz(31), way: 'trail', label: 'THE REDWOOD TRAIL', sub: 'THE SIDE TRAIL EAST · UNDER THE OLD TREES', action: { room: 'site_prebuilt_fairy_forest_ow_redwood', at: 'ow_v_m17_m5' }, desc: 'A side trail goes east under the redwoods.' },
    /* THE WAYS IN (step 4): the arch in the trunk, and the hole in the great mound's west side (bake-bug-nest.js) */
    { id: 'gate', wall: 'free', x: 0, z: 14.2, face: 180, leaf: null, way: 'open', passage: { w: 8, len: 3, deep: -0.5 }, label: 'BUG COLONY · INSIDE THE GIANT TREE', sub: 'THE ROOT GATE · THE TRUNK HALL', action: { room: 'site_prebuilt_fairy_forest_nest', at: 'gate' }, desc: 'The tree is hollow. Warm light, and something humming a long way up.' },
    { id: 'hill', wall: 'free', x: 76.2, z: 45.25, face: 270, leaf: null, way: 'open', passage: { w: 4, len: 3, deep: -0.5 }, label: 'BUG COLONY · THE ANT NEST', sub: 'THE ANTHILL · THE WAY DOWN', action: { room: 'site_prebuilt_fairy_forest_nest', at: 'hill' }, desc: 'A hole as tall as you are, going down.' },
    { id: 'lookout', wall: 'free', x: 70.9, z: 3.5, face: 90, leaf: null, way: 'open', passage: { w: 6, len: 3, deep: -0.5 }, y: 31.5, label: 'BUG COLONY · THE HIVE', sub: 'THE LOOKOUT · THE QUEEN\'S COURT', action: { room: 'site_prebuilt_fairy_forest_nest', at: 'lookout' }, desc: 'Warm air and the hum of ten thousand wings.' }];
const L = [];
L.push("        /* BUGCOLONY-BEGIN — THE BUG COLONY, THE GROUNDS (2026-12-24): written by `node bake-bug-colony.js`. Never hand-edit between the markers. */");
L.push('        ' + ROOM + ': {');
L.push("            label: 'BUG COLONY',");
L.push("            sub: 'THE GIANT TREE · 25 PLOTS',");
L.push("            kind: 'box', site: 'prebuilt_fairy_forest', part: 'bugs',");
L.push("            world: { hub: 'bugs', layer: 'surface', wx: -22, wy: -7 },");
L.push('            shell: hqWoodsShell({ w: 210, d: 210, h: 20, wallH: 20, plate: { x: ' + mx(34) + ', z: ' + mz(57) + ', y: 4.4 }, forest: null, mood: { lamp: 0xffb060, glow: 0xffa040, strip: 0xffd8a0, light: 0xe8f0d8, ambient: 0.5 }, atmos: ' + J(atmos) + ',');
L.push("                                  sky: { night: 1, tint: 0x122430, tintAmt: 0.45, stars: 0.9, nebula: 0.35, fog: { color: 0x24382c, amount: 0.6, top: 0.08, band: 0.5, density: 0.0065 }, scenery: 'none', landmarks: 'world' } }),");
L.push("            parti: 'A tree as big as a hill, alone in its own bowl of ground, and round it, one place after another, the country of everything small: grass over your head, a hollow log, flowers as tall as you, comb, webs, cocoons, caps, a pond of pads, an anthill, and the ants\\' road to the way in between the roots.',");
L.push("            typology: 'grid',");
L.push("            plots: { cell: 3.5, plot: 42, n: 5, nx: 5, nz: 5, districts: { B: 'BUG COLONY' }, names: " + J(NAMES) + ' },');
L.push('            terrain: {');
L.push("                res: 0.875, floor: 'grass_2', cliff: 'rock_wall_1', path: 'dirt_2',");
L.push('                fieldStack: true, fieldOut: { nx: ' + W + ', nz: ' + H + ', x0: ' + -HX + ', z0: ' + -HZ + ', C: 3.5, d: ' + J(Buffer.from(Uint8Array.from(out.flatMap(r => Array.from(r)))).toString('base64')) + ' },');
L.push('                noise: { amp: 0.06, scale: 8 },');
L.push("                backdrop: false, edges: { world: true, reach: 440, ways: [{ side: 's', at: " + mx(34) + " }, { side: 'e', at: " + mz(31) + ' }] },');
L.push('                slope: { cells: { res: 3.5, x0: -105, z0: -105, nx: 60, nz: 60, d: ' + J(slope.toString('base64')) + ' } },');
L.push('                paint: { pal: ' + J(PAL) + ", t: 'u8', res: 1.75, x0: " + r2(-105 + 0.875) + ', z0: ' + r2(-105 + 0.875) + ', nx: 120, nz: 120, d: ' + J(Buffer.from(paint).toString('base64')) + ' },');
L.push("                gen: { kind: 'plan', look: 'trees', seed: 24, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 10.5, maxTrees: 1500, treeH: [6, 9.5], kinds: ['tree_53', 'tree_55', 'tree_52', 'tree_53', 'tree_5', 'tree_55'], zones: [{ x0: -28, z0: -28, x1: 28, z1: 28, none: true }, { x0: -105, z0: " + gz(12) + ', x1: ' + gx(13) + ', z1: ' + gz(25) + ", kinds: ['tree_5', 'tree_55', 'tree_6', 'tree_53'], treeH: [6.5, 10] }] },");
L.push('                features: [');
spaces.concat(F).forEach(f => L.push('                    ' + J(f) + ','));
L.push('                ],');
L.push('            },');
L.push('            doors: ['); DOORS.forEach(d => L.push('                ' + J(d) + ',')); L.push('            ],');
L.push('            counters: [],');
L.push('            props: ['); for (let i = 0; i < props.length; i += 4) L.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ','); L.push('            ],');
/* ── THE BUGS (step 6, 2026-12-24; mondo: "Yes, move in, remove the desert one"): who stands where. data.js HQ_NPC_PLACES names the same races with the same count: change
   both together. `way` = the loop a spot walks (squares of the plan, on its trails). ── */
const wayOf = list => list.map(q => [r2(-HX + q[0] * C), r2(-HZ + q[1] * C)]), bug = (race, x, y, face, way, say) => Object.assign({ x: r2(-HX + x * C), z: r2(-HZ + y * C), face, race, way: wayOf(way) }, say ? { say } : {});
const PEOPLE = [
    bug('antperson', 51, 48.2, 270, [[48.6, 48], [48.6, 38], [53, 50.5]], ['“We did not dig it.” “Then who?” “It was here when we were small. It is still here. We are still small.”']),   // the Anthill
    bug('antperson', 20, 53.4, 90, [[18, 53.5], [30, 51.5], [43, 53]]),   // the Ant Road
    bug('antperson', 43, 53, 180, [[52, 53], [42, 52], [37.5, 44]]),   // the Leaf Cutters
    bug('cicada brood', 8, 30, 90, [[15, 31], [6.8, 36], [7, 25]]),   // the Cocoon Trees
    bug('moth queen', 6.5, 42, 60, [[6.8, 51], [7.2, 35], [6.5, 42]]),   // the Mushroom Ring
    bug('mantid', 30.5, 8.5, 180, [[30.5, 16], [41, 7.6], [20, 6.8]]),   // the Flower Field
    bug('voidweaver', 6.6, 17, 90, [[7, 8.5], [15, 19.4], [7.4, 23.5]]),   // the Web Hollow
];
L.push('            agents: [], npcSpots: ' + J(PEOPLE) + ', onlineSpots: [], lines: [],');
L.push('            spawn: { x: ' + mx(34) + ', z: ' + mz(56) + ', face: 0 },');
L.push('        },');
L.push('        /* BUGCOLONY-END */');
const BLOCK = L.join('\n') + '\n';
if (process.argv.includes('--map')) console.log(cell.map((r, y) => r.map((c, x) => FOOT[y][x] === '#' ? '#' : FOOT[y][x] === 'r' ? 'r' : c === 't' ? ' ' : c === 'p' ? '+' : '.').join('')).join('\n'));
console.log(ROOM + ' ' + JSON.stringify({ props: props.length, features: F.length, spaces: spaces.length, open: count.open, steepest: r2(steep) + ' m a square', kb: Math.round(BLOCK.length / 1024) }));
if (DRY) process.exit(0);
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8'); const B0 = '        /* BUGCOLONY-BEGIN', B1 = '        /* BUGCOLONY-END */\n', a = src.indexOf(B0), b = src.indexOf(B1);
if (a >= 0) src = src.slice(0, a) + BLOCK + src.slice(b + B1.length); else { const at = '        /* HYPERBOLEA-BEGIN', i = src.indexOf(at); if (i < 0) throw new Error('no HYPERBOLEA-BEGIN marker to write before'); src = src.slice(0, i) + BLOCK + src.slice(i); }
fs.writeFileSync(file, src); console.log('written: data.js ' + ROOM);
