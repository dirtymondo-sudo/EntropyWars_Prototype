#!/usr/bin/env node
/* bake-agartha.js — AGARTHA, THE CRYSTAL CITY (2026-12-24, the Cavern rebuild; mondo picked "Yes, build all of it": "Agartha becomes one open crystal city").
   Writes the room between AGARTHA-UG-BEGIN / AGARTHA-UG-END in data.js. After a change of the plan, in this order:

       node docs/areas/cavern/agartha/plan.js          prints the squares, checks that every one is walked
       python3 bake-agartha-city.py <out dir>          draws the cavern + the city (agartha_cave.glb, agartha_city.glb) and writes city.json (doorways, lamps)
       node bake-agartha.js [--dry-run]                this: the floor, the water, the doors, the props and the people
       node bake-map.js site_prebuilt_hollow_earth_ug_agartha

   THE FLOOR is the room's own ground, whole squares, one level = 1.75 m, every one `low`: the city's model draws it, the walk and a fight read it here.
   THE GRID: `fieldOut` marks the squares that hold a house, a garden, the Spire, the water or a round wall's cut: a fight never gets half a square.
   The labyrinth it replaces (11-20) is docs/plans/world-polish/plans/ug-agartha.js; what stood in it stands here (its finds in the caves round the city).
   Notes: docs/notes/areas-complexes.md "AGARTHA, THE CRYSTAL CITY". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), A = require('./docs/areas/cavern/agartha/plan.js'), CITY = require('./docs/areas/cavern/agartha/city.json');
const ROOM = 'site_prebuilt_hollow_earth_ug_agartha', SITE = 'prebuilt_hollow_earth', PART = 'ug_agartha', WORLD = { wx: -19, wy: -12 };
const { W, H, C, LV, L, K, ROCK } = A, HX = W * C / 2, HZ = H * C / 2, D2R = Math.PI / 180;
const r2 = v => Math.round(v * 100) / 100, gx = c => r2(-HX + c * C), gz = c => r2(-HZ + c * C), gcx = c => gx(c + 0.5), gcz = c => gz(c + 0.5), Y = l => r2((l - A.ZERO) * LV);
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData(), CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
const F = [], ARCH = [], props = [], npc = [], errs = [], inR = A.inG, open = (x, y) => inR(x, y) && L[y][x] !== ROCK, floor = (x, y) => open(x, y) && !'wsbc'.includes(K[y][x] || '-');
let seed = 4471; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const WET = r2(Y(114) - 0.75), SURF = r2(Y(114) - 0.2);

/* ── THE FLOOR: four corners a square; a stair's square slopes (15 cm under its own flight), a square of rock takes the nearest floor's level (nobody sees it: the rock is a model) ── */
const nearest = (x, y) => { let b = [1e9, 0]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (L[j][i] !== ROCK) { const d = (i - x) ** 2 + (j - y) ** 2; if (d < b[0]) b = [d, L[j][i]]; } return b[1]; };
const LOWWATER = (x, y) => K[y][x] === 'w' || (K[y][x] === 'c' && ((x + 0.5 - A.LAKE.x) / A.E1.rx) ** 2 + ((y + 0.5 - A.LAKE.y) / A.E1.ry) ** 2 <= 0.72);
const DOWN = {}; A.STAIRS.forEach(([x, y, dx, dy, top, n]) => { for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) DOWN[(x + dx * i + (dy ? k : 0)) + ',' + (y + dy * i + (dx ? k : 0))] = [dx, dy]; });
const slope = Buffer.alloc(W * H * 8), low = Buffer.alloc(W * H, 1), out = Buffer.alloc(W * H), lvl = (x, y) => open(x, y) ? L[y][x] : nearest(x, y);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = lvl(x, y), d = DOWN[x + ',' + y], h = open(x, y) && LOWWATER(x, y) ? WET : Y(l);
    [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([a, b], k) => slope.writeInt16LE(Math.round((d ? h + LV * (0.5 - a * d[0] - b * d[1]) - 0.15 : h) * 100), (y * W + x) * 8 + k * 2));
    if (d) low[y * W + x] = 2;   // (2 = the model draws the flight on it too)
    if (!open(x, y) || 'wbc'.includes(K[y][x] || '-')) out[y * W + x] = 3; }
const flAt = (x, z) => { const i = Math.floor((x + HX) / C), j = Math.floor((z + HZ) / C); return open(i, j) ? (LOWWATER(i, j) ? WET : Y(L[j][i])) : null; };
/* THE STAIRS: the model draws the steps, the row is the walked flight */
A.STAIRS.forEach(([x, y, dx, dy, top, n], i) => { const cx = dy ? gx(x + 1.5) : (dx > 0 ? gx(x) : gx(x + 1)), cz = dx ? gz(y + 1.5) : (dy > 0 ? gz(y) : gz(y + 1));
    F.push({ k: 'ramp', id: 'aga:stair:' + i, absY: true, x0: r2(cx + dx * n * C), z0: r2(cz + dy * n * C), x1: cx, z1: cz, w: 3 * C, h0: Y(top - n), h1: Y(top), stairs: true, built: true, hide: true, edge: 0.05, key: 'hz_wall_01' }); });
/* THE WATER: the lake (waded, so nobody is ever stuck in it; `keep`: the island and the bridges stay squares), the two basins, their falls */
F.push({ k: 'pool', id: 'aga:lake', absY: true, keep: true, x: gx(A.LAKE.x), z: gz(A.LAKE.y), r: r2(A.E2.rx * C), rz: r2(A.E2.ry * C), y: SURF, depth: 0.55, key: 'water', bank: 0.1 });
A.B.filter(b => b[5] === 'basin').forEach(([id, x0, y0, x1, y1]) => { const l = Math.max(...[0, 1, 2].map(k => L[y0 + k][x0 + k])); F.push({ k: 'pool', id: 'aga:' + id, absY: true, keep: true, x: gx((x0 + x1 + 1) / 2), z: gz((y0 + y1 + 1) / 2), r: 6.4, rz: 6.4, y: r2(Y(l) + 0.48), depth: 0.45, key: 'water', bank: 0.1 }); });
CITY.falls.forEach(([x, z, face, y0, foot], i) => F.push({ k: 'fall', id: 'aga:fall:' + i, x, z, face, w: 3.2, y0, y1: r2(foot + 0.48), key: 'water' }));
/* THE DOORS OF THE HOUSES: a swinging leaf in every doorway the model has */
CITY.doors.forEach(([id, x, y, z, face, w, h, dbl]) => F.push({ k: 'texbuilding', id: 'aga:' + id + ':doors', x, z, y, w: 2, d: 2, rot: (face + 180) % 360, storeys: 1, skin: false, doorsOnly: true, leaf: 'leaf_frosted_single', inner: [{ x: 0, z: 0, rot: 0, w: r2(w - 0.1), h: r2(h - 0.05), leaf: dbl ? 'leaf_frosted' : 'leaf_frosted_single', double: !!dbl, y }] }));

/* ── THE DRESSING ── */
const add = (key, x, z, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return {}; } const r = Object.assign({ key, x: r2(x), z: r2(z) }, o || {}); if (r.y == null && flAt(r.x, r.z) == null) errs.push(key + ' stands in the rock at ' + r.x + ', ' + r.z); props.push(r); return r; };
const used = {};
/* P: a thing that blocks, on the middle of its own square (the square leaves the board); dec: small decor, off the square's middle, blocks nothing */
const P = (key, sx, sy, o) => { if (!floor(sx, sy) || used[sx + ',' + sy]) errs.push(key + ': square ' + sx + ',' + sy + ' is ' + (used[sx + ',' + sy] || K[sy][sx] || 'rock')); used[sx + ',' + sy] = key; out[sy * W + sx] |= 3; return add(key, gcx(sx), gcz(sy), o); };
const dec = (key, sx, sy, o) => { const e = [[-1, -1], [1, 1], [1, -1], [-1, 1]][Math.floor(rnd() * 4)]; if (!floor(sx, sy)) errs.push(key + ' off the floor at ' + sx + ',' + sy); return add(key, gcx(sx) + e[0] * (0.75 + rnd() * 0.45), gcz(sy) + e[1] * (0.75 + rnd() * 0.45), Object.assign({ face: Math.round(rnd() * 360), noBlock: true, mesh: false }, o || {})); };
const lamp = (x, y, z, color, intensity, dist) => props.push({ key: 'lamp_light', x: r2(x), z: r2(z), y: r2(y), sunk: true, noBlock: true, light: { color, intensity: r2(intensity), dist, y: 0 } });

/* the city, its cavern and the Spire: three models that stand where they were drawn */
['agartha_cave', 'agartha_city'].forEach(key => props.push({ key, x: 0, z: 0, face: 180, y: -3, sunk: true }));
const SPX = gx(37), SPZ = gz(24); props.push({ key: 'agartha_spire', x: SPX, z: SPZ, face: 180, y: Y(114), sunk: true });
CITY.lamps.forEach(([x, y, z, c, I, d]) => lamp(x, y, z, parseInt(c, 16), I, Math.min(d, 26)));
CITY.posts.forEach(([x, y]) => P('stone_lantern', x, y, { h: 2.3, noLight: true }));

/* a room in a house: x = to the right as you come in, z = toward the door, in metres from its middle; `turn` 180 = looks at the door */
const room = id => { const q = CITY.doors.find(d => d[0] === id); if (!q) { errs.push('no house ' + id); return null; } const t = (q[4] + 180) % 360, n = [Math.sin(q[4] * D2R), -Math.cos(q[4] * D2R)], R = [n[1], -n[0]];
    const at = (x, z) => [q[8] + R[0] * x + n[0] * z, q[9] + R[1] * x + n[1] * z];
    return { id, y: q[2], at, half: q[10], rect: q[11], put(key, x, z, turn, o) { const p = at(x, z); if (!q[11] && Math.hypot(x, z) > q[10] - 0.25) errs.push(id + ': ' + key + ' is in the wall'); return add(key, p[0], p[1], Object.assign(turn == null ? {} : { face: Math.round(((turn + t) % 360 + 360) % 360) }, o || {})); }, who(race, x, z, turn) { const p = at(x, z); npc.push({ x: r2(p[0]), z: r2(p[1]), face: Math.round(((turn + t) % 360 + 360) % 360), race }); } }; };
/* THE HOMES: the four furnished rooms of the old city, and the same households in the houses that were only fronts */
const HOMES = {
    w: h => { h.put('couples_bed', 0, -2.7, 180); h.put('rug_round', 0.3, 0.5); h.put('sea_chest', -2.3, -2.2, 140); h.put('folding_chair', 1.5, 0.1, 270); h.put('trestle_table', 2.75, 0.2, 90, { span: 2.4 }); h.put('woven_baskets', -2.7, 1.7, 0); h.put('crystal_cluster', -3.3, -0.4, 0, { h: 0.9 }); },
    s: h => { h.put('dorm_bed', -1.9, -2.7, 180); h.put('dorm_bed', 1.9, -2.7, 180); h.put('library_shelf', 0, -3.6, 180); h.put('fur_rug', 0, -0.4, 0); h.put('rocking_chair', -2.6, 0.9, 120); h.put('brazier', 3.1, 0.2); h.put('kettle', 2.4, 1.1, 0); h.put('trestle_table', -3.0, -0.6, 90, { span: 1.8 }); h.put('crystal_cluster', 2.6, 2.2, 0, { h: 0.9, noLight: true }); },
    tw: h => { h.put('couples_bed', -1.4, -2.7, 180); h.put('dorm_bed', 2.0, -2.5, 180); h.put('fur_rug', 0, 0.3, 90); h.put('trestle_table', 2.9, 0.8, 90, { span: 2 }); h.put('folding_chair', 1.8, 0.8, 270); h.put('kettle', 2.4, 2.1, 0); h.put('woven_baskets', -2.7, 1.8, 0); h.put('crystal_cluster', -3.3, 0, 0, { h: 0.8, noLight: true }); },
    te: h => { h.put('dorm_bed', 0, -2.9, 180); h.put('library_shelf', -2.7, -2.3, 130); h.put('trestle_table', 2.9, -0.2, 90, { span: 2.2 }); h.put('rocking_chair', -2.5, 0.8, 110); h.put('brazier', 2.6, 2.1); h.put('crystal_cluster', 2.3, -2.6, 0, { h: 0.8, noLight: true }); h.put('rug_round', 0, 0.4); } };
const SETS = { home1: 'w', home3: 's', home4: 'te', home6: 'tw', home8: 's', home10: 'tw', home13: 'te', home15: 'w', home16: 'tw', home18: 'te', home19: 's' };
Object.keys(SETS).forEach(id => { const h = room(id); if (h) HOMES[SETS[id]](h); });
CITY.doors.forEach(d => { if (/^home/.test(d[0]) && !SETS[d[0]]) errs.push('a house with nothing in it: ' + d[0]); });
{ const g = room('gatehouse'); g.put('cot', -2.6, -1.2, 90); g.put('dojo_weapon_rack', 0.2, -3.4, 180); g.put('armour_stand', 2.4, -2.5, 220); g.put('trestle_table', 2.9, 0.4, 90, { span: 2.2 }); g.put('folding_chair', 1.8, 0.4, 270); }
/* THE HALL OF RECORDS: shelves round three walls between the lit windows, the model of the city in the middle, the telescope, the orrery, the clock */
{ const h = room('hall'), [x0, z0, x1, z1] = h.rect, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  for (let i = -3; i <= 3; i++) h.put('library_shelf_full', i * 2.3, -hd + 0.7, 180);
  [-hd / 3 - 0.3, hd / 3 - 0.3, hd - 1.2].forEach(z => { h.put('library_shelf_full', -hw + 0.7, z, 90); h.put('library_shelf_full', hw - 0.7, z, 270); });
  h.put('city_scale_model', 0, -1.6, 180); h.put('rug_round', 0, 2.8, null, { span: 2.6 }); h.put('lectern', -3.4, 0.4, 180); h.put('lectern', 3.4, 0.4, 180); h.put('brass_telescope', -5.4, 3.4, 150); h.put('brass_orrery', 5.2, 3.4, 180); h.put('astronomical_clock', 6.2, -4.4, 225);
  h.put('marble_bust', -2.6, 5.3, 180); h.put('marble_bust', 2.6, 5.3, 180); h.put('crystal_chandelier', 0, -0.4, null, { ceil: true, y: r2(h.y + 8.1), h: 1.9 }); h.put('crystal_cluster', -6.4, -4.6, 0, { h: 1.4, noLight: true }); h.put('crystal_cluster', 7.6, 2.0, 0, { h: 1.2, noLight: true }); h.who('machine elves', 0, 1.6, 180); }
/* THE TEMPLE: the god at its back wall, the altar before it */
{ const t = room('temple'), [x0, z0, x1, z1] = t.rect, hw = (x1 - x0) / 2, hd = (z1 - z0) / 2;
  t.put('god_statue', 0, -hd + 1.3, 180, { h: 4.6 }); t.put('stone_altar', 0, -0.9, 180); t.put('cnd_floor_brass', -1.9, -0.9, 0); t.put('brazier', -hw + 1.6, -1.2); t.put('brazier', hw - 1.6, -1.2); t.put('crystal_cluster', -hw + 1.3, -hd + 1.1, 0, { h: 1.8 }); t.put('crystal_cluster', hw - 1.3, -hd + 1.1, 0, { h: 1.6, noLight: true });
  t.put('tripod_bowl', -3.4, 1.4, 0); t.put('tripod_bowl', 3.4, 1.4, 0); t.put('crystal_chandelier', 0, 0.8, null, { ceil: true, y: r2(t.y + 6.9), h: 1.7 }); t.who('machine elves', 2.2, 1.6, 180); }
/* THE PORCHES: the game's columns under the Hall's and the Temple's roofs (inside the building's own squares) */
A.B.forEach(([id, x0, y0, x1, y1]) => { if (id !== 'hall' && id !== 'temple') return; const m = gx((x0 + x1 + 1) / 2), h = id === 'hall' ? 8.6 : 7.4; [2.7, 6.0, 9.3].forEach(d => [-1, 1].forEach(s => add('greek_column', m + s * d, gz(y1 + 1) - 0.95, { h }))); });

/* a drawn sign or gate (an `arch` row): x along its front, +z out of it */
const U = n => 'urban:' + n, MARBLE = 'hz_wall_01', WHITE = 0xf2efe6, STONE = 0xe2ddd0, GLOW = 0xbff4ff;
const look = (id, x, z, rot, y, fn) => { const Q = [], a = { box: (px, py, pz, w, h, d, key, tint, o) => Q.push(Object.assign({ s: 'box', p: [r2(px), r2(py), r2(pz)], size: [r2(w), r2(h), r2(d)] }, key ? { key } : {}, { tint }, o || {})), cone: (px, py, pz, r, rT, h, tint, o) => Q.push(Object.assign({ s: 'cyl', p: [px, py, pz], r, r2: rT, h, tint }, o || {})),
    sign: (words, px, py, pz, w, h) => Q.push({ s: 'quad', p: [px, py, pz], size: [w, h], key: 'txt:' + words + '|#e8fbff|#22323c|' + r2(w / h) + '||cinzel', uv: 'fit', kind: 'wall' }) }; fn(a); ARCH.push({ k: 'arch', id: 'aga:' + id, x: r2(x), z: r2(z), rot, y: r2(y), parts: Q }); };
{ const sg = (id, words, w) => { const q = CITY.doors.find(d => d[0] === id); look(id + ':sign', q[1], q[3] + 0.25, 0, q[2], a => { a.box(0, 3.86, 0.42, w + 0.3, 1.0, 0.16, MARBLE, STONE); a.sign(words, 0, 4.0, 0.52, w, 0.72); }); }; sg('hall', 'HALL OF RECORDS', 6.4); sg('temple', 'THE TEMPLE', 3.8); }
/* THE LEMURIA ADIT (the way in from the Mountains): the old mine's timber, its rails, a cart left behind; THE LEMURIAN GATE where the mine meets the city */
{ const f = Y(134), WD = U('WoodGeneric1b'); [0, 1, 2, 3].forEach(y => look('adit:set' + y, gx(3), gcz(y), 0, f, a => { [-1, 1].forEach(s => a.box(s * 3.3, 0, 0, 0.32, 3.3, 0.32, WD, 0x8a6a48)); a.box(0, 3.3, 0, 7.2, 0.34, 0.4, WD, 0x7a5a3c); }));
  look('gate', gx(3), gz(4), 0, f, a => { [-1, 1].forEach(s => { a.box(s * 2.95, 0, 0.3, 1.1, 0.45, 1.1, MARBLE, STONE); a.box(s * 2.95, 0.45, 0.3, 0.8, 3.15, 0.8, MARBLE, WHITE); a.box(s * 2.95, 3.6, 0.3, 1.1, 0.3, 1.1, MARBLE, STONE); }); a.box(0, 3.9, 0.3, 7.6, 0.6, 1.0, MARBLE, WHITE); a.box(0, 3.98, 0.82, 6.4, 0.16, 0.06, null, GLOW, { glow: 1.1 }); });
  add('mine_cart', gcx(3) + 0.3, gcz(1), { face: 0 }); [0, 1, 2].forEach(y => add('rail_section', gx(3) + 1.6, gcz(y), { face: 0 })); dec('pickaxe', 2, 2); dec('ore_heap', 2, 1, { h: 0.9 }); add('ship_lantern', gx(3), gcz(2), { ceil: true, y: r2(f + 3.2) }); add('torch_white', gx(3) + 0.8, gz(5) + 0.6); add('torch_white', gx(4) + 1, gz(4) + 0.8, { noLight: true }); }
/* THE INNER GATE: two white piers over the way down to the Long Tunnel */
look('innergate', gx(44), gz(44), 180, Y(124), a => { [-1, 1].forEach(s => { a.box(s * 3.2, 0, 0.3, 1.1, 0.5, 1.1, MARBLE, STONE); a.box(s * 3.2, 0.5, 0.3, 0.8, 4.2, 0.8, MARBLE, WHITE); }); a.box(0, 4.7, 0.3, 7.6, 0.5, 0.8, MARBLE, WHITE); a.box(0, 4.8, 0.72, 6.4, 0.14, 0.05, null, GLOW, { glow: 1.1 }); a.sign('THE LONG TUNNEL', 0, 3.85, 0.72, 4.6, 0.6); });
[-1, 1].forEach(s => add('agartha_spire', gx(44) + s * 3.2, gz(44) - 0.3, { h: 2.6, y: r2(Y(124) + 5.15), noBlock: true }));

/* THE GREAT CRYSTAL on its round step: the Spire's own model, small, the game's crystals round it */
{ const b = A.B.find(q => q[0] === 'crystal'), x = gx(b[1] + 1), z = gz(b[2] + 1), y = r2(Y(134) + 0.75); add('agartha_spire', x, z, { h: 19, face: 45, y, sunk: true, noBlock: true }); [[2.3, -1.5, 1.6], [-2.3, 1.2, 1.4], [1.6, 2.2, 1.2], [-1.8, -2.2, 1.3]].forEach(([a, c, h], i) => add('crystal_cluster', x + a, z + c, { h, face: 70 * i, y, sunk: true, noBlock: true, noLight: true }));
  [[7, 7], [12, 7], [7, 11], [11, 11]].forEach(q => P('greek_column', q[0], q[1], { h: 5.2 })); }
/* THE PLAZA: the old fountain, its benches and garden rings; the statues; the colonnade along the quay's north stair */
{ const b = A.B.find(q => q[0] === 'fountain'); add('fountain', gx(b[1] + 1), gz(b[2] + 1), { h: 2.1, noLight: true });
  [[27, 39, 90], [32, 39, 270], [29, 41, 0], [33, 38, 270], [48, 40, 180], [12, 9, 270], [52, 9, 0]].forEach(([x, y, f]) => { if (used[x + ',' + y]) y++; const o = { 0: [0, -1.2], 90: [-1.2, 0], 180: [0, 1.2], 270: [1.2, 0] }[f]; add('iron_garden_bench', gcx(x) + o[0], gcz(y) + o[1], { face: f }); });
  [[30, 40], [10, 9]].forEach(([x, y]) => { add('garden_ring', gx(x), gz(y), { face: 0, noBlock: true }); [[-2, -2], [1, -2], [-2, 1], [1, 1]].forEach(([a, b]) => { out[(y + b) * W + x + a] |= 3; }); });   /* (a ring of low hedge on 4 x 4 squares round the fountain, one round the Great Crystal: its corners are the hedge's) */ [[26, 38], [32, 38], [26, 42], [31, 42]].forEach(q => P('greek_column', q[0], q[1], { h: 5.2 })); [[33, 11], [41, 11], [33, 12], [41, 12]].forEach(q => { if (floor(q[0], q[1]) && !used[q.join()]) P('greek_column', q[0], q[1], { h: 4.6 }); });
  P('angel_statue', 42, 40, { h: 3.2, face: 270 }); P('angel_statue', 12, 20, { h: 3.2, face: 90 }); P('stone_urn', 43, 7, { h: 1.5 }); P('stone_urn', 50, 7, { h: 1.5 }); P('torch_white', 42, 43); P('torch_white', 45, 43, { noLight: true }); P('torch_blue', 21, 5, { noLight: true }); }
/* THE GARDENS: what grows under the ground, on whole squares between low walls */
{ const G = ['mushroom', 'bug_bell_caps', 'mushroom2', 'giant_fern', 'woods_glowcap', 'crystal_cluster']; A.B.filter(b => b[5] === 'garden').forEach(([id, x0, y0, x1, y1], gi) => { const w = (x1 - x0 + 1) * C - 2.2, d = (y1 - y0 + 1) * C - 2.2, cx = gx((x0 + x1 + 1) / 2), cz = gz((y0 + y1 + 1) / 2), y = r2(Y(L[y0][x0]) + 0.66), n = Math.round(w * d / 4.2);
    for (let i = 0; i < n; i++) { const big = i < 2, k = big ? (gi + i) % 2 : 2 + (i + gi) % 4, u = big ? (i ? 0.3 : -0.3) : rnd() - 0.5, v = big ? (i ? -0.2 : 0.2) : rnd() - 0.5; add(G[k], cx + u * w, cz + v * d, { h: r2(big ? 2.6 + rnd() * 1.6 : 0.6 + rnd() * 0.7), y, sunk: true, face: Math.round(rnd() * 360), noBlock: true, mesh: false, noLight: true }); } }); }
[[56, 9], [54, 11], [15, 44], [19, 46]].forEach(([x, y], i) => { if (floor(x, y)) add('meshy_crystal_shards', gcx(x) + 0.9, gcz(y) - 0.9, { h: 1.2 + 0.2 * i, face: 80 * i }); });
/* THE CAVES IN THE ROCK: what the dark maze kept */
{ const c = A.CAVES, sq = (n, i, j) => [c[n][0] + i, c[n][1] + j];
  P('canvas_tent', ...sq('camp', 1, 2), { face: 20, h: 2.2 }); dec('sleeping_bag', ...sq('camp', 2, 1), { face: 80 }); dec('backpack', ...sq('camp', 0, 1)); dec('cage_lamp', ...sq('camp', 2, 1)); dec('rope_coils', ...sq('camp', 3, 2)); dec('psx_flashlight_1', ...sq('camp', 1, 1)); dec('item_flare_gun', ...sq('camp', 3, 1)); dec('psx_notebook_1', ...sq('camp', 2, 2)); dec('hw_body_2', ...sq('camp', 3, 0), { face: 160 }); dec('pickaxe', ...sq('camp', 0, 0));
  P('skull_pile', ...sq('bones', 3, 2), { h: 1.3 }); P('skull_pile', ...sq('bones', 0, 2), { h: 1.1 }); [['femur', 1, 1], ['ulna', 2, 2], ['skull', 1, 2], ['hw_part_5', 2, 1], ['hw_part_7', 3, 1], ['hw_body', 2, 0], ['skull', 3, 0], ['femur', 0, 1], ['hw_web', 3, 2], ['hw_web_2', 0, 2], ['hw_web_3', 3, 0], ['spider', 1, 2], ['spider', 2, 1], ['hw_part_3', 0, 0], ['hw_body_2', 1, 0]].forEach(q => dec(q[0], ...sq('bones', q[1], q[2])));
  P('crystal_cluster', ...sq('pocket', 3, 0), { h: 2.6 }); P('crystal_cluster', ...sq('pocket', 2, 2), { h: 2.2, noLight: true }); P('crystal_cluster', ...sq('pocket', 0, 0), { h: 1.6, noLight: true }); [[3, 1, 1.4], [2, 0, 1.1], [0, 1, 1.2], [1, 2, 1]].forEach(q => dec('meshy_crystal_shards', ...sq('pocket', q[0], q[1]), { h: q[2] }));
  const k = c.kept, kx = gx(k[0]), kz = gz(k[1]), ky = Y(k[4]); add('cell_bars', kx + 3.5, kz + 0.1, { face: 0, y: ky }); add('cell_bars', kx + 10.5, kz + 0.1, { face: 0, y: ky }); dec('wall_chains', ...sq('kept', 3, 1), { face: 270 }); dec('skull', ...sq('kept', 2, 1)); dec('hw_part_3', ...sq('kept', 3, 0)); dec('psx_old_mattress_mp_1', ...sq('kept', 0, 1)); dec('cnd_clump_5', ...sq('kept', 3, 1)); dec('hw_body', ...sq('kept', 0, 0), { face: 30 }); dec('rat', ...sq('kept', 1, 1)); dec('rat', ...sq('kept', 2, 0));
  /* the ways through the rock: a torch, loose rock, webs */
  const RK = ['psxg_rock_1', 'psxg_rock_2', 'psxg_rock_3', 'psxg_rock_4', 'ocean_rock_5', 'cave_stone'], WB = ['psx_cobweb_1', 'psx_cobweb_2', 'psx_cobweb_4', 'hw_web_3'];
  A.WAYS.concat(Object.values(c)).forEach(([x0, y0, x1, y1], w) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (w === 1 || !floor(x, y) || K[y][x] !== 't' || used[x + ',' + y]) continue; const r = rnd(); if (r < 0.34 && w >= A.WAYS.length) dec(RK[Math.floor(rnd() * RK.length)], x, y, { h: r2(0.4 + rnd() * 0.5) }); else if (r < 0.14) dec(WB[Math.floor(rnd() * WB.length)], x, y); } });
  [[4, 42, 1], [56, 42, 1], [51, 5, 0], [55, 5, 1], [22, 44, 0], [38, 2, 0], [43, 46, 1], [8, 4, 0]].forEach(([x, y, on]) => { if (floor(x, y)) add('cave_torch', gcx(x) - 1.2, gcz(y) - 1.2, on ? {} : { noLight: true }); }); }

/* ── THE PEOPLE (the same thirteen; data.js HQ_NPC_PLACES names the Spire's guardian and the gate's golem) ── */
const native = (race, sx, sy, face) => { if (!floor(sx, sy) && race !== 'loch ness monster') errs.push(race + ' off the floor at ' + sx + ',' + sy); npc.push({ x: gcx(sx), z: gcz(sy), face, race }); };
native('crystal guardian', 9, 11, 180); native('nordic', 12, 9, 220); native('nordic', 16, 9, 160); native('nordic', 28, 37, 160); native('nordic', 32, 42, 330); native('crystal guardian', 44, 42, 0); native('golem', 42, 42, 0); native('crystal guardian', 37, 20, 0); native('loch ness monster', 31, 28, 60);
{ const q = room('home1'); q.who('nordic', 0.6, 1.6, 180); const p = room('home6'); p.who('nordic', 0.4, 1.8, 180); }
require('./docs/interiors/candles.js').dress(props, CAT, {});
npc.forEach(n => { if (RACES.indexOf(n.race) < 0) errs.push('not a unit: ' + n.race); });
if (errs.length) { console.log(errs.join('\n')); if (!DRY) process.exit(1); }

/* ── the paint (never seen under the model; what a footstep reads) and the plots ── */
const PAL = ['marble_light', 'marble_2', 'cave_floor'], paint = Buffer.alloc(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) paint[y * W + x] = open(x, y) ? (K[y][x] === 't' ? 3 : 'rb'.includes(K[y][x] || '-') ? 1 : 2) : 3;
const NAMES = []; A.NAMES.forEach((r, j) => r.forEach((n, i) => { const c = {}; for (let y = j * 12; y < j * 12 + 12; y++) for (let x = i * 12; x < i * 12 + 12; x++) if (floor(x, y)) c[L[y][x]] = (c[L[y][x]] || 0) + 1; NAMES.push(['P0' + i + '-0' + j, n, 'A', +(Object.entries(c).sort((a, b) => b[1] - a[1])[0] || [A.ZERO])[0] - A.ZERO]); }));
const SUNS = [{ x: SPX, y: r2(Y(114) + 30), z: SPZ, color: 0x9fe4ff, intensity: 1.9, dist: 130, decay: 1 }, { x: SPX, y: r2(Y(114) + 8), z: SPZ, color: 0xa8ecff, intensity: 1.0, dist: 60, decay: 1 }, { x: gx(10), y: r2(Y(134) + 9), z: gz(9), color: 0xa8ecff, intensity: 1.2, dist: 55, decay: 1 }, { x: gx(34), y: r2(Y(124) + 12), z: gz(41), color: 0xffdcb0, intensity: 0.8, dist: 55, decay: 1 }];
const DOORS = [{ id: 'ow_h_m15_m8', wall: 's', x: gx(A.DOORS.long[0] + 1), way: 'tunnel', passage: { wallColor: 0x1c1a18, floorColor: 0x6a6a6a }, leaf: null, label: 'THE LONG TUNNEL', sub: 'THE LONG TUNNEL · DOWN TO THE CAVERN', action: { room: 'site_prebuilt_hollow_earth_ug_long', at: 'ow_h_m15_m8' }, desc: '' }];
const LINKPLACE = { shasta_lemuria: "wall: 'n', x: " + gx(A.DOORS.lemuria[0] + 1), northpole_agartha: "wall: 'n', x: " + gx(A.DOORS.north[0] + 1) };
const COUNTERS = [{ id: 'battle_agartha', x: gcx(9), z: gcz(12), face: 270, plateY: 2.35, radius: 2.3, verb: 'BATTLE', site: 'prebuilt_agartha', proc: 'battle_marker', label: 'BATTLE', sub: 'AGARTHA · THE ARENA', action: { overlay: 'crossing' } }];
const SP = [6, 6];

/* ── the room ── */
const S = [];
S.push('        /* AGARTHA-UG-BEGIN — AGARTHA, THE CRYSTAL CITY (2026-12-24): written by `node bake-agartha.js` from docs/areas/cavern/agartha/plan.js + city.json. Never hand-edit between the markers; edit the plan or the tool and rerun. */');
S.push('        ' + ROOM + ': {', "            label: 'AGARTHA',", "            sub: 'THE CRYSTAL CITY · THE SPIRE · THE HALL OF RECORDS · THE LAKE',", "            kind: 'box', site: '" + SITE + "', part: '" + PART + "',", "            world: { hub: 'cavern', layer: 'under', wx: " + WORLD.wx + ', wy: ' + WORLD.wy + ' },');
S.push('            shell: { w: ' + 2 * HX + ', d: ' + 2 * HZ + ', h: 104, wallH: 104, dadoH: 1.1, open: false,', "                     floor: 'hz_stone_12', wall: 'hz_stone_12', dado: 'hz_stone_12', trim: 'hz_stone_12', ceiling: 'hz_stone_12', floorColor: 0x3a4660, wallColor: 0x2a3448, dadoColor: 0x2a3448, ceilColor: 0x141a28,",
    '                     pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xc8e2ff, ambient: 0.8, hero: false }, plate: { x: ' + gcx(SP[0]) + ', z: ' + gcz(SP[1]) + ', y: ' + r2(Y(134) + 4.2) + ' },', '                     fog: { color: 0x14304c, density: 0.003 }, look: HQ_ROOM_LOOKS.agartha,',
    '                     suns: ' + J(SUNS) + ", atmos: { kind: 'none', zones: " + J([{ x0: gx(26), z0: gz(15), x1: gx(49), z1: gz(33), kind: 'spores', color: 0x9fe8ff, n: 90 }]) + ' } },');
S.push("            parti: 'You come out of an old mine onto a white terrace, and the whole cavern opens: a city stepping down in rings to a black lake, and on its island a crystal as tall as a cathedral, lit from inside.',", "            typology: 'grid',");
S.push('            plots: { cell: 3.5, plot: 42, n: 5, nx: 5, nz: 4, names: ' + J(NAMES) + ' },', '            terrain: {', "                res: 0.875, floor: 'marble_2', cliff: 'marble_2', path: 'marble_light',", '                noise: { amp: 0, scale: 5 }, crag: false, stalactites: false, backdrop: false, outer: false,');
S.push('                fieldOut: { nx: ' + W + ', nz: ' + H + ', x0: ' + gx(0) + ', z0: ' + gz(0) + ', C: 3.5, d: ' + J(out.toString('base64')) + ' },', '                slope: { cells: { res: 3.5, x0: ' + gx(0) + ', z0: ' + gz(0) + ', nx: ' + W + ', nz: ' + H + ', sheer: true, low: ' + J(low.toString('base64')) + ', d: ' + J(slope.toString('base64')) + ' } },');
S.push('                paint: { pal: ' + J(PAL) + ", t: 'u8', res: 3.5, x0: " + gcx(0) + ', z0: ' + gcz(0) + ', nx: ' + W + ', nz: ' + H + ', d: ' + J(paint.toString('base64')) + ' },', '                features: ['); F.concat(ARCH).forEach(f => S.push('                    ' + J(f) + ',')); S.push('                ],', '            },');
S.push('            doors: ['); DOORS.forEach(d => S.push('                ' + J(d) + ',')); S.push('            ],', '            counters: ' + J(COUNTERS) + ',', '            props: ['); for (let i = 0; i < props.length; i += 4) S.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ','); S.push('            ],');
S.push('            agents: [], npcSpots: ' + J(npc) + ',', "            onlineSpots: [], lines: ['“Where is the sun?” “Inside.”'],", '            spawn: { x: ' + gcx(SP[0]) + ', z: ' + gcz(SP[1]) + ', face: 118 },', '        },', '        /* AGARTHA-UG-END */');
const block = S.join('\n') + '\n', file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
{ const flat = src.replace(/ +/g, ' '); Object.keys(LINKPLACE).forEach(k => { if (flat.indexOf("b: { site: '" + SITE + "', part: '" + PART + "', " + LINKPLACE[k] + ',') < 0) { console.log('the link ' + k + ' does not point at ' + LINKPLACE[k]); if (!DRY) process.exit(1); } }); }
console.log(ROOM + ' ' + JSON.stringify({ props: props.length, lights: props.filter(p => p.key === 'lamp_light').length, rows: F.length + ARCH.length, people: npc.length, kb: Math.round(block.length / 1024) })); if (DRY) process.exit(0);
const E1 = '        /* AGARTHA-UG-END */\n', a0 = src.indexOf('        /* AGARTHA-UG-BEGIN'), a1 = src.indexOf(E1); if (a0 < 0 || a1 < a0) throw new Error('no AGARTHA-UG markers');
fs.writeFileSync(file, src.slice(0, a0) + block + src.slice(a1 + E1.length)); console.log('written: data.js ' + ROOM);
