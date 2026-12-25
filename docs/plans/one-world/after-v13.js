/* after-v13.js — THE CHANGES TO THE ONE WORLD MAP MADE AFTER v13 (2026-11-20, the world polish plan, thread 3).
   plots.json is "written by gen.js --plots, never by hand", but gen.js --plots reads TODAY'S rooms for the plot names and stops
   since the zones moved ("no room site_prebuilt_gobekli_ancient"): the sheet cannot be written again from the generator. So a
   change to the map after v13 is a row HERE, and this tool writes it into plots.json (`node docs/plans/one-world/after-v13.js`;
   it can be run any number of times). mondo 11-20: "you have freedom to move and change and make bigger whatever you need to".

   1. THE SNOWY PINES ARE 3 PLOTS WIDE (camN: 8 -> 22 plots). The eight old plots keep their places and their `was`; fourteen new
      plots (no `was`: nothing stood there) stand beside them. bake-camelot.js builds them (district N, `docs/areas/camelot/districts/N-room.js`).
   2. SNOW ROUND THE PINES: the ground of the Pines' plots and of every free plot within two plots of them is tundra (`T`, edge
      kind `snow`), so the land past the room's lines is snow and snow pines, not summer forest. A plot of another district, a
      route, a link or the highway keeps its letter (bake-route.js dresses a route plot by it; the routes are their own thread's). The one
      exception: the kingdom's north row (-29..-24, -3), whose north third is the Pines' own snow in the kingdom's room. A letter only says what
      the land PAST a room's line looks like from another room; it changes nothing inside the room that stands on the plot. */
'use strict';
const fs = require('fs'), path = require('path'), FILE = path.join(__dirname, 'plots.json');
const P = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const PINES_NEW = [
    ['The Lookout', -27, -4], ['The Gully Mouth', -25, -4], ['The Pine Ridge', -27, -5], ['The Log Bridge', -25, -5], ['The Ridge Foot', -27, -6], ['The Gully Head', -25, -6],
    ['The Wolf Run', -27, -7], ['The East Branch', -24, -7], ['The Drift Bank', -26, -8], ['The Frozen Tarn', -24, -8], ['The Drift Field', -26, -9], ['The Tarn Shore', -24, -9],
    ['The High Pines', -26, -10], ['The Hermit’s Hollow', -24, -10],
];
/* 3. THE FOREST IS 3 PLOTS WIDE (camW: 8 -> 20 plots; the link plot L7 stays the link's). Its country is forest already: no ground letter changes. */
const FOREST_NEW = [
    ['The Poachers’ Path', -27, 3], ['The Bluff Path', -25, 3], ['The Hollow’s Rim', -27, 4], ['The Bluff’s Foot', -25, 4], ['The Bluff', -24, 4], ['The Hunters’ Stand', -23, 4],
    ['The Hollow', -27, 5], ['The Fern Bank', -27, 6], ['The Ford', -25, 6], ['The Charcoal Burners', -24, 6], ['The Badger Wood', -27, 7], ['The Old Oak', -25, 7],
];
/* 4. THE FAIRY FOREST IS 13 PLOTS (camF: 6 -> 13): the land south of its walk, down to a second row (north of it is the Old Road, R4). Forest already: no letters. */
const FAIRY_NEW = [['The Moth Glade', -23, 1], ['The Glow-Worm Hollow', -21, 1], ['The Mossy Stair', -20, 1], ['The Wishing Pool', -23, 2], ['The Root Stair', -22, 2], ['The Hollow Oak', -21, 2], ['The Lantern Glade', -20, 2]];
/* 5. THE CLEARING GROWS (woods: 9 -> 15 plots; world polish thread 6, mondo's OK on plan 3, 11-20): the main trail leaves the old row and
      snakes through new plots north and south of it (docs/plans/world-polish/thread6/plan3.js). Forest already: no letters. The pilot's six. */
const CLEARING_NEW = [['The North Rise', -15, 0], ['The Climb', -13, 0], ['The Burned House', -16, 2], ['The Stick Men', -15, 2], ['Under the Bluff', -13, 2], ['The Dead End', -13, 3]];
const grow = (id, list) => { const d = P.districts.find(q => q.id === id); if (!d) throw new Error('no ' + id);
    list.forEach(([n, x, y]) => { const q = d.plots.find(p => p.x === x && p.y === y); if (q) { if (q.was) throw new Error('an old plot stands on ' + x + ',' + y); q.n = n; } else d.plots.push({ n, x, y }); });
    d.x = Math.min(...d.plots.map(p => p.x)); d.y = Math.min(...d.plots.map(p => p.y)); d.w = Math.max(...d.plots.map(p => p.x)) - d.x + 1; d.h = Math.max(...d.plots.map(p => p.y)) - d.y + 1; d.count = d.plots.length; d.shape = 'band'; return d; };
/* 7. THE ESTATE'S LAKE GROWS WEST (world polish thread 17, mondo's OK on docs/plans/world-polish/plans/estate.js, 11-20): the pilot's two new plots, the
      West Bank over the water and the Bluff south of it (bake-estate.js THE ROOM DESIGN lays them). Their ground: open woodland (the House Trail's woods
      start west of them) and bare rock (the Bluff), so the land past the room's line reads as what stands there. */
const LAKE_NEW = [['The West Bank', -13, 16], ['The Bluff', -13, 17]];
/* 9. THE RANCH GROWS WEST (thread 17, the same plan): the Saddle and the Ridge (the high way along the fence line), the Creek Pool and the Draw (the creek cut) */
const RANCH_NEW = [['The Creek Pool', -12, 18], ['The Draw', -12, 20], ['The Saddle', -13, 18], ['The Ridge, north', -13, 19], ['The Ridge', -13, 20], ['The Ridge, south', -13, 21]];
const d = grow('camN', PINES_NEW), dW = grow('camW', FOREST_NEW), dF = grow('camF', FAIRY_NEW), dC = grow('woods', CLEARING_NEW), dE = grow('estate', LAKE_NEW), dR = grow('estR', RANCH_NEW);
/* the ground */
const own = {}; const key = (x, y) => x + ',' + y;
P.districts.forEach(q => q.plots.forEach(p => { own[key(p.x, p.y)] = q.id; }));
[].concat(P.routes, P.links, (P.highway && P.highway.legs) || []).forEach(r => (r.plots || []).forEach(p => { own[key(p[0], p[1])] = r.id || 'way'; }));
const G = P.ground; let n = 0;
const set = (x, y, c) => { const r = y - G.y0, i = x - G.x0; if (r < 0 || r >= G.rows.length || i < 0 || i >= G.rows[r].length) return; if (G.rows[r][i] === '~' || G.rows[r][i] === '#') return; if (G.rows[r][i] !== c) { G.rows[r] = G.rows[r].slice(0, i) + c + G.rows[r].slice(i + 1); n++; } };
/* the kingdom's north row: the village's north plots carry the Pines' snow down to the moat (the home frame's squares y 12..17), so from the Pines the land south is snow first */
for (let x = -29; x <= -24; x++) set(x, -3, 'T');
set(-13, 16, 'w'); set(-13, 17, 'R');   // 7. the Lake's two new plots
for (let y = 18; y <= 21; y++) set(-13, y, 'F'); set(-12, 18, 'M'); set(-12, 20, 'F');   // 9. the Ranch's six
d.plots.forEach(p => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = p.x + dx, y = p.y + dy, o = own[key(x, y)]; if (!o || o === 'camN') set(x, y, 'T'); } });
/* 6. THE MOUNTAINS ARE ONE SKI MOUNTAIN (world polish thread 5, mondo's "okay" on the plan, 11-20): the Ski Lodge, the Snowy Pass, Mount Olympus and Mount
      Shasta's plots stand where docs/plans/world-polish/thread5/draw-mountain.js puts them (98 plots; bake-mountains.js builds them). `shasta` is THE LONG
      DESCENT now, the east way down. The wild links L9, L10 and L11 are gone into the mountain: their plots are the plan's place plots. A plot keeps its `was`. */
const MP = require('../world-polish/thread5/draw-mountain.js');
const MTN = (() => { const ids = { K: 'mtnK', P: 'mtnP', O: 'mtn', D: 'shasta' }, was = {}, out = [];
    ['mtnK', 'mtnP', 'mtn', 'shasta'].forEach(id => P.districts.find(q => q.id === id).plots.forEach(p => { if (p.was) was[(p.was0 || p.n).toLowerCase()] = p.was; }));
    const REN = { 'the cornice': 'shastina', 'the bowl': 'the summit', 'the frozen lake': 'helen lake', 'the meadows': 'panther meadows', 'the hot springs': 'the steam vents' }, lists = { mtnK: [], mtnP: [], mtn: [], shasta: [] };
    MP.cells.forEach(([c, r]) => { const raw = MP.NAME[c + ',' + r], star = /\*$/.test(raw), n = raw.replace(/\*$/, ''), k = n.toLowerCase(), w = star ? was[REN[k] || k] : null, row = { n, x: MP.WX0 + c, y: MP.WY0 + r }; if (w) { row.was = w; row.was0 = REN[k] || k; } lists[ids[c >= 13 ? 'D' : MP.DIST(c, r)]].push(row); });
    Object.keys(lists).forEach(id => { const d = P.districts.find(q => q.id === id); d.plots = lists[id]; if (id === 'shasta') d.name = 'The Long Descent'; d.state = 'relaid 11-20';
        d.x = Math.min(...d.plots.map(p => p.x)); d.y = Math.min(...d.plots.map(p => p.y)); d.w = Math.max(...d.plots.map(p => p.x)) - d.x + 1; d.h = Math.max(...d.plots.map(p => p.y)) - d.y + 1; d.count = d.plots.length; d.shape = 'band'; out.push(d); });
    ['L9', 'L10', 'L11'].forEach(id => { const l = P.links.find(q => q.id === id); if (l) { l.plots = []; l.meets = []; l.note = 'gone into the one ski mountain (11-20)'; } });
    return out; })();
/* 8. THE LEY LINE GROWS (world polish thread 12, mondo's OK on docs/plans/world-polish/plans/leylines-line.js, 11-20: "Yes that's fine" to the 18 new
      plots): the Line's room keeps its 12 x 3 box (19..30 x 29..31); new plots stand in its empty cells north and south of the Ley Line's nine (the plan's
      plots with no level today, box x + 19, y + 29). THE PILOT (11-20) adds the west half's ten (box x 3..7: the West Mouth to the Nexus); the east eight came
      with the rest of the build (LEY_UPTO = 11, 12-24). The ground under them is dry scrub (`s`), as the Line's own. bake-leylines.js builds them (district Y, the
      room design docs/areas/leylines/districts/Y-room.js). */
const LEY_UPTO = 11, LEYP = require('../world-polish/plans/leylines-line.js');
const LEY_NEW = LEYP.plots.filter(q => q[4] == null && q[0] <= LEY_UPTO).map(q => [q[2], 19 + q[0], 29 + q[1]]);
const dL = grow('leyY', LEY_NEW); LEY_NEW.forEach(([, x, y]) => set(x, y, 's'));
/* 10. THE VALLEY ROAD'S CITY END IS WOODS (2026-11-22, mondo: "there should be woods/trees all along that dirt path leading back into the city, since going
       out of the city its a dirt path leading into the woods"): the city's west side is forest (its own `terrain.edges.w`), but the Valley Road's last plots
       were open woodland and grassland, and the plots under the city's west line farmland: from the road the city stood in a lawn. All forest now: the
       road's four last columns (bake-route.js dresses them; docs/areas/routes/R6.js plants the wood) and the land past its east line. */
for (let x = -4; x <= 1; x++) for (let y = 3; y <= 6; y++) set(x, y, 'f');
/* 12. HYPERBOLEA ON THE SURFACE (2026-11-30, mondo: "perhaps we can move hyperbolea to the surface so that it has an actual sky and sun? Mountains and rocks
       or skulls and bones or trees or whatever for natural boundaries. I think it could work to the south of the camelot kingdom forest"): the room
       (site_prebuilt_hollow_earth_ug_hyperbolea, 5 x 4, bake-hyperbolea.js) stands at -27..-23 x 8..11, under the Forest's south row. Its plots and the free
       plots round its west, south and east sides are BARE ROCK on the map (edge kind 'mountain'): from the Forest the land south is a range with the pass in
       it, and from Hyperbolea's ridge the mountains go on past the line. The sea, a district, a route or a link keeps its letter; the Forest's own south
       row keeps its forest. */
for (let y = 8; y <= 11; y++) for (let x = -27; x <= -23; x++) set(x, y, 'b');
for (let y = 7; y <= 12; y++) if (!own[key(-28, y)]) set(-28, y, 'b');
for (let x = -27; x <= -22; x++) if (!own[key(x, 12)]) set(x, 12, 'b');
for (let y = 9; y <= 10; y++) if (!own[key(-22, y)]) set(-22, y, 'b');
/*     THE RED LAND ROUND IT (2026-12-24, mondo's "Build it all" on the Hyperbolea rebuild: "Red desert replaces the green forest on the hills outside"): the room's own
       plots and the free forest and rock round its west, south and east sides are BADLANDS (edge kind 'mesa'), so the black Crag stands against open sky. A district's, a
       route's and the sea's plots keep their letter; the Forest's south row keeps its forest. */
for (let y = 8; y <= 16; y++) for (let x = -32; x <= -18; x++) { const c = (G.rows[y - G.y0] || '')[x - G.x0]; if (!own[key(x, y)] && (c === 'f' || c === 'w' || c === 'R')) set(x, y, 'b'); }
/* written the way gen.js writes it: one line a district / a ground row */
let t = fs.readFileSync(FILE, 'utf8');
[d, dW, dF, dC, dE, dR, dL].concat(MTN).forEach(d => { const i = t.indexOf('    {"id":"' + d.id + '"'), j = t.indexOf('\n      ]}', i); if (i < 0 || j < 0) throw new Error('no block of ' + d.id);
  const head = Object.assign({}, d); delete head.plots;
  t = t.slice(0, i) + '    ' + JSON.stringify(head).slice(0, -1) + ',\n      "plots": [\n' + d.plots.map(q => '        ' + JSON.stringify(q)).join(',\n') + t.slice(j); });
{ const m = /("rows": \[\n)([\s\S]*?)(\n\s*\]\})/.exec(t.slice(t.indexOf('"ground"'))); if (!m) throw new Error('no ground rows'); const lead = /^\s*/.exec(m[2])[0];
  t = t.replace(m[0], m[1] + G.rows.map(r => lead + JSON.stringify(r)).join(',\n') + m[3]); }
/* 5. KATANA ISLAND (2026-11-20, world polish thread 21; mondo: "let's keep volcano island as a part of the empire, like how Japan is made up of multiple islands"):
      a NEW island, 9 x 9 at 21,-13, just south of the Volcano Island (which keeps its 6 x 6 at 22,-19). 29 of its plots are land (docs/areas/katana/layout.js),
      the rest its own sea. All of it was sea: no ground letter changes. */
if (t.indexOf('{"id":"katana"') < 0) { const i = t.indexOf('    {"id":"volcano"'), j = t.indexOf('\n      ]}', i); if (i < 0 || j < 0) throw new Error('no island block');
  const pl = []; for (let y = -13; y <= -5; y++) for (let x = 21; x <= 29; x++) pl.push([x, y]);
  t = t.slice(0, j + 9) + ',\n    {"id":"katana","name":"KATANA ISLAND","state":"built","x":21,"y":-13,"w":9,"h":9,"count":81,"note":"29 land plots, six districts; room site_prebuilt_bermuda_katana (bake-katana.js); with the Volcano Island north of it, the Katana Empire\u2019s islands",\n      "plots": [\n' + pl.map(q => '        ' + JSON.stringify(q)).join(',\n') + '\n      ]}' + t.slice(j + 9); }
/* 10. THE HOUSE TRAIL (world polish thread 17, mondo's OK on docs/plans/world-polish/plans/estate-house-trail.js, 11-20; "a walked way to the Haunted House:
       Yes this is a big priority"): a NEW district of 13 plots, 7 x 3 at -20,14, between the Lake's West Bank and the Haunted House (free forest before).
       bake-estate.js builds it as its own room (site_prebuilt_skinwalker_ow_trail). The ground stays forest. */
if (t.indexOf('{"id":"estT"') < 0) { const TP = require('../world-polish/plans/estate-house-trail.js'), i = t.indexOf('    {"id":"estH"'), j = t.indexOf('\n      ]}', i); if (i < 0 || j < 0) throw new Error('no estH block');
  const pl = TP.plots.map(q => ({ n: q[2], x: -20 + q[0], y: 14 + q[1] }));
  t = t.slice(0, j + 9) + ',\n    {"id":"estT","hub":"ranch","zone":"The Estate","name":"The House Trail","state":"new 11-20","layer":"surface","x":-20,"y":14,"w":7,"h":3,"shape":"band","count":' + pl.length + ',"note":"the walked way from the Lake\u2019s West Bank to the Haunted House (world polish thread 17); room site_prebuilt_skinwalker_ow_trail",\n      "plots": [\n' + pl.map(q => '        ' + JSON.stringify(q)).join(',\n') + '\n      ]}' + t.slice(j + 9); }
/* 12. THE BUG COLONY (2026-12-24, mondo: "make the bug colony a big tree ... its own area/zone in or next to the woods"; "Yes, build the grounds"): a NEW district of
       25 plots, 5 x 5 at -22,-7, the free forest between the Old Road (R4) and the Redwood Trail. bake-bug-colony.js builds it (site_prebuilt_fairy_forest_bugs).
       The ground stays forest. */
if (t.indexOf('{"id":"bugT"') < 0) { const i = t.indexOf('    {"id":"estT"'), j = t.indexOf('\n      ]}', i); if (i < 0 || j < 0) throw new Error('no estT block');
  const NM = ['Tall Grass', 'The Fallen Log', 'The Flower Field', 'The Bee Yard', 'The Honeycomb', 'The Web Hollow', 'The Giant Tree, north-west', 'The Giant Tree, north', 'The Giant Tree, north-east', 'The Pond', 'The Cocoon Trees', 'The Giant Tree, west', 'The Giant Tree', 'The Giant Tree, east', 'The Meadow',
      'The Mushroom Ring', 'The Giant Tree, south-west', 'The Giant Tree, south', 'The Giant Tree, south-east', 'The Anthill', 'The Fern Bank', 'The Ant Road', 'The Root Gate', 'The Leaf Cutters', 'The Trail Head'], pl = NM.map((n, k) => ({ n, x: -22 + k % 5, y: -7 + Math.floor(k / 5) }));
  t = t.slice(0, j + 9) + ',\n    {"id":"bugT","hub":"bugs","zone":"Bug Colony","name":"The Giant Tree","state":"new 12-24","layer":"surface","x":-22,"y":-7,"w":5,"h":5,"shape":"block","count":25,"note":"the giant tree and the country of everything small round it; room site_prebuilt_fairy_forest_bugs",\n      "plots": [\n' + pl.map(q => '        ' + JSON.stringify(q)).join(',\n') + '\n      ]}' + t.slice(j + 9); }
/* 11. DISASTER CITY IS BIGGER THAN ITS PLAN (2026-11-27, THE SPREAD + ONE BEACH, ONE ROOM): the city's room is 22 x 18 plots at -1,-3 (the plan drew 12 x 12
       at 0,0 with the Hills over it and the Beach beside it; the Beach's zone is the city's east side now). Its new roads lie over the first plots of two
       routes: the Woodland Parkway over the Valley Road's last column, and North Avenue, South Avenue and Desert View Drive (three rows the city grew
       south) over the Badlands Highway's first three rows. Both rooms are joined to the city by a passage, so nothing in play depends on it; to draw it
       true on the map either road must be SHORTENED (the highway's first three plots hold its city-limit stretch and the ramp up, laid by hand in
       docs/areas/routes/R9.js) or the whole south must move three plots. Until mondo picks, the plots are DECLARED here: bake-map.js lets exactly these
       stand under the city and stops for any other two rooms on one plot. */
{ const CO = { room: 'site_prebuilt_downtown_streets', at: [-1, -3], size: [22, 18], plots: [[-1, 4], [-1, 5], [6, 12], [7, 12], [6, 13], [7, 13], [6, 14], [7, 14]], routes: ['R6', 'R9'],
      note: 'the ends of the Valley Road and the Badlands Highway under the bigger city (after-v13.js row 11); bake-map.js allows these and no other' };
  const line = '  "cityOver": ' + JSON.stringify(CO) + ',\n', m = /  "cityOver": .*\n/.exec(t);
  if (m) t = t.replace(m[0], line); else { const i = t.indexOf('  "v": '); if (i < 0) throw new Error('no v line'); t = t.slice(0, i) + line + t.slice(i); } }
/* 13. BUG COLONY LEFT LEYLINES (2026-12-24, mondo: "i dont like how its in the desert"; on the last step's card: "Yes, move in, remove the desert one"): its nine
       plots (23..25 x 34..36) are free scrub again and the wild links L14 and L15, which led only to it, are gone. Göbekli Tepe, Babel and Tenochtitlan still join
       by the Line and the trail below Babel (L16). Its new home is row 12, `bugT`. */
{ const i = t.indexOf('    {"id":"leyB"'); if (i >= 0) { const j = t.indexOf('\n      ]}', i); if (j < 0) throw new Error('no end of leyB'); let e = j + 9; if (t[e] === ',') e++; t = t.slice(0, i) + t.slice(e + 1); }
  ['L14', 'L15'].forEach(id => { const k = t.indexOf('    {"id":"' + id + '"'); if (k < 0) throw new Error('no link ' + id); const e = t.indexOf('\n      ]}', k), head = t.slice(k, t.indexOf('\n', k));
      t = t.slice(0, k) + head + '\n      "plots": [\n\n      ],\n      "meets": [\n' + t.slice(e); }); }
JSON.parse(t); fs.writeFileSync(FILE, t);
[d, dW, dF, dC, dE, dR, dL].concat(MTN).forEach(d => console.log('plots.json: ' + d.name + ' ' + d.count + ' plots, ' + d.w + ' x ' + d.h + ' at ' + d.x + ',' + d.y)); console.log(n + ' ground letters changed to T');
