#!/usr/bin/env node
/* bake-disaster-city.js (2026-11-13) — DISASTER CITY, THE 144 PLOTS.
   Reads mondo's layout (docs/disaster-city/city-layout.json: 12 x 12 plots, each 12 x 12 cells, nine districts of 16 plots) and
   writes the room `site_prebuilt_downtown_city` into data.js between the DC144 markers. Repo tooling only (RULE #1 TOOLING).

     node bake-disaster-city.js            write the room
     node bake-disaster-city.js --dry-run  print the counts, write nothing

   THE TAILORING (what the plan became in Entropy Wars):
   - a plan cell (3 to 4 m in the plan) is ONE battle square, 3.5 m (HQ_ARENA_RULES.squareDefault): a plot is 42 m, exactly a
     12 x 12 battle board; the city 504 m a side.
   - NO WALLS on the plot lines (mondo 11-13; see THE PLOT EDGES). Was: a closed plot edge is a thin wall ON the plot line (brick, concrete, corrugated or railings by district); the plan's
     one-cell boundary band on either side of it is yard, so every square of a plot is a square of its board.
   - a building is the urban pack's textured building with an inside (texbuilding hollow), its doorway on the plan's first door.
   - a roof-route building is a solid building tier whose flat roof is walked; the plan's inside stairs are fire escapes in the
     yard and its roof bridges are bridge rows (a second surface over the ground).
   - roads are the city plan's streets (road paint, manholes, lamps, traffic), the ground sheets are painted per square.
   Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE 144 PLOTS". */
'use strict';
const fs = require('fs'), path = require('path');
const REPO = __dirname, DRY = process.argv.includes('--dry-run');
const PLAN = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/disaster-city/city-layout.json'), 'utf8'));
const C = 3.5, N = 12, PL = N * C, HALF = PL * N / 2;            // square, cells per plot, plot side, half the city
const r3 = v => Math.round(v * 1000) / 1000;
const gx = c => r3(-HALF + c * C);                                 // a cell LINE (0..144) in room metres
const gc = c => r3(-HALF + (c + 0.5) * C);                         // a cell CENTRE
const plotOf = {}; PLAN.plots.forEach(p => { plotOf[p.id] = p; });
/* ── THE DISTRICT MOVE (2026-11-15, docs/disaster-city/move.js; mondo's layout: C F E / U H B / R S I). Every district's 4 x 4 block is set
   down whole in its new place: a plot keeps its id (an id is a name: 'P00-03' is the Canal walk wherever it stands) and gets a new x / y.
   `wx` / `wy` = the plot's place in the city, always; `x` / `y` are the same EXCEPT while a district file's hook runs, when they are the
   plot's place in that district's HOME frame (inFrame below). `pid(x, y)` = the id of the plot standing AT x, y in the city. ── */
const MOVE = require(path.join(REPO, 'docs/disaster-city/move.js'));
const DELTA = {}; PLAN.districts.forEach(d => { DELTA[d.id] = [4 * (MOVE.to[d.id][0] - d.gx), 4 * (MOVE.to[d.id][1] - d.gy)]; });   // plots a district moved by
const AT = {};
PLAN.plots.forEach(p => { p.hx = p.x; p.hy = p.y; p.x = p.wx = p.hx + DELTA[p.d][0]; p.y = p.wy = p.hy + DELTA[p.d][1]; AT[p.wx + ',' + p.wy] = p; });
PLAN.roofEdges.forEach(e => { const dl = DELTA[plotOf[e.pa].d]; e.from = [e.from[0] + dl[0] * 12, e.from[1] + dl[1] * 12]; e.to = [e.to[0] + dl[0] * 12, e.to[1] + dl[1] * 12]; });
/* THE DISTRICT FILES (2026-11-13, the one hook for the nine district threads): docs/disaster-city/districts/<LETTER>.js (R C F U H E I S B),
   one per district, so no district's code lands in this tool. A file may export any of: tailor(PLAN, plotOf) = here, before the plan is read;
   apply(ctx) = after the buildings + their door steps exist, before the street furniture (take() cells there to keep them clear);
   build(ctx) = after every row exists; last(ctx) = after the exterior polish, the very end (THE LAST STAGE below: drawn rows only). ctx = { PLAN, plotOf, features, props, bInfo, lateRows, gx, gc, r3, take, free, cellAt, setCell,
   roofB, ROOF_H, C, N, HALF }. A district edits its own rows by id ('dc:' + building id) and pushes its own rows (arch rows to lateRows). */
const DISTRICTS = (() => { const dir = path.join(REPO, 'docs/disaster-city/districts'); return !fs.existsSync(dir) ? [] : fs.readdirSync(dir).filter(f => /^[A-Z]\.js$/.test(f)).sort().map(f => { const m = require(path.join(dir, f)); m._dcFile = f[0]; return m; }); })();
const PROPS = require(path.join(REPO, 'docs/disaster-city/props.js'));   // THE PROP PASS: the kerb's road signs, the set dressing, the prop check
const dcOwn = new Set();                                                 // the props a district file stood (checked and reported, never moved)
let dcCtx = null;
/* THE HOME FRAME (THE DISTRICT MOVE): a district file is written in the squares and metres of the block it was built on. While its hook
   runs, the whole city is handed to it shifted by the district's move, so its own block lies at home: every row's and prop's place, every
   plot's x / y, every square it asks about (take / free / cellAt / setCell / paintCell) and the levels grid. After the hook everything,
   the rows it added too, is shifted back. A district that did not move (U, H, S) runs untouched. */
const frameOf = m => { const k = (MOVE.frame && MOVE.frame[m._dcFile]) || m._dcFile; return DELTA[k] || [0, 0]; };
const shiftRow = (q, mx, mz) => { if (!q || typeof q !== 'object') return;
    for (const k of ['x', 'x0', 'x1']) if (typeof q[k] === 'number') q[k] = Math.round((q[k] + mx) * 1000) / 1000;
    for (const k of ['z', 'z0', 'z1']) if (typeof q[k] === 'number') q[k] = Math.round((q[k] + mz) * 1000) / 1000;
    for (const k of ['quad', 'pts']) if (Array.isArray(q[k])) q[k].forEach(v => { if (Array.isArray(v)) { v[0] = Math.round((v[0] + mx) * 1000) / 1000; v[1] = Math.round((v[1] + mz) * 1000) / 1000; } }); };
const shiftCity = (px, py) => { if (!dcCtx) return; const mx = px * 42, mz = py * 42, seen = new Set();
    [dcCtx.features, dcCtx.props, dcCtx.lateRows, dcCtx.npcSpots, dcCtx.lamps, dcCtx.JOIN && Object.values(dcCtx.JOIN)].forEach(a => (a || []).forEach(q => { if (seen.has(q)) return; seen.add(q); shiftRow(q, mx, mz); }));
    dcCtx.bInfo.forEach(b => { shiftRow(b, mx, mz); b.cx0 += px * 12; b.cy0 += py * 12; }); };
const inFrame = (m, fn) => { const dl = frameOf(m); if (!dl[0] && !dl[1]) return fn();
    const cx = dl[0] * 12, cy = dl[1] * 12, keep = {};
    shiftCity(-dl[0], -dl[1]); PLAN.plots.forEach(p => { p.x = p.wx - dl[0]; p.y = p.wy - dl[1]; });
    if (dcCtx) { const c = dcCtx; ['take', 'free', 'cellAt', 'setCell', 'paintCell', 'LEVELS'].forEach(k => { keep[k] = c[k]; });
        c.take = (x, y) => keep.take(x + cx, y + cy); c.free = (x, y, ok) => keep.free(x + cx, y + cy, ok); c.cellAt = (x, y) => keep.cellAt(x + cx, y + cy);
        c.setCell = (x, y, ch) => keep.setCell(x + cx, y + cy, ch); c.paintCell = (x, y, key) => keep.paintCell(x + cx, y + cy, key);
        const g = keep.LEVELS.grid, cl = v => Math.max(0, Math.min(11, v));
        c.LEVELS = Object.assign({}, keep.LEVELS, { grid: g.map((r, y) => r.map((_, x) => g[cl(y + dl[1])][cl(x + dl[0])])) }); }
    try { return fn(); } finally { if (dcCtx) Object.assign(dcCtx, keep); PLAN.plots.forEach(p => { p.x = p.wx; p.y = p.wy; }); shiftCity(dl[0], dl[1]); } };
const dcRun = stage => { const before = new Set(dcCtx.props); DISTRICTS.forEach(m => { if (typeof m[stage] === 'function') inFrame(m, () => m[stage](dcCtx)); }); dcCtx.props.forEach(q => { if (!before.has(q)) dcOwn.add(q); }); };
DISTRICTS.forEach(m => { if (typeof m.tailor === 'function') inFrame(m, () => m.tailor(PLAN, plotOf)); });
/* THE ROOM PAST THE PLOTS (2026-11-13, Bayside's beach: mondo "bayside needs to have the actual bayside in it too (the beach), with sand and a
   pier"): a district file may export `room = { east: <cells>, sea: { y, key, field } }`. `east` grows the room that many cells past the
   east edge of the plot grid; the engine's field is centred, so the shell grows the same on the west (closed behind a ghost wall on the
   city's old edge) and NO written coordinate moves. Cells with cx >= 144 are nobody's plot: a district paints them with
   ctx.paintCell(cx, cy, sheet) (the palette holds 8 sheets: 6 are the city's) and builds on them with its own rows. `backdropOpen` = boxes [x0, z0, x1, z1]
   (metres) where no skyline building stands (three-renderer.js _hqBuildCityBackdrop); the west skyline keeps the city's own edge (backdropInset). `sea` = the room's
   one water surface (data.js terrain.sea); the city's ground stays at 0, so only ground a district sinks under it is water. */
/* THE ROOM PAST THE PLOTS, NORTH (2026-11-16, mondo: "make Hollywood hills a part of disaster city ... the whole point is to be able to look over the city"):
   a district file may export `room = { north: <rows>, zone: { floor, cliff, path, pal } }` + `north(q)`. `north` grows the room that many rows of
   squares past the plot grid's NORTH line (the shell is centred, so it grows the same on the south: that strip is sunk and closed behind a ghost
   wall on the city's old edge, the land past the south edge starts on the old line as before, and no written coordinate moves). The district owns
   those rows' ground: `north({ edge, nx })` returns { rows, at(cx, ry) -> { h: [NW, NE, SW, SE] metres, sheet, floor } } for every square of them
   (asked once the city's own ground is known; `edge(cx)` = the city's heights on its north line). `zone` = the ground sheets those rows wear in
   place of the city's asphalt / concrete / pavement (terrain.zones, three-renderer.js THE GROUND ZONES); its `pal` sheets join the room's palette. */
const ROOM = { north: Math.max(0, ...DISTRICTS.map(m => (m.room && +m.room.north) || 0)), zone: DISTRICTS.map(m => m.room && m.room.zone).filter(Boolean)[0] || null, east: Math.max(0, ...DISTRICTS.map(m => (m.room && +m.room.east) || 0)), sea: DISTRICTS.map(m => m.room && m.room.sea).filter(Boolean)[0] || null, backdropOpen: [].concat(...DISTRICTS.map(m => (m.room && m.room.backdropOpen) || [])) };
const paintExt = new Map();
/* THE CROSSINGS (tailoring): the plan leaves a one-cell nub where a walk crosses a road (PPPPPPPRPPPP, RRRRRRRRPRRR). A row / column that is
   mostly pavement becomes a whole paved crossing; a lone pavement cell in a carriageway becomes road. */
PLAN.plots.forEach(p => {
    const g = p.cells.map(r => r.split(''));
    for (let pass = 0; pass < 2; pass++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const rowP = g[y].filter(c => c === 'P').length, rowR = g[y].filter(c => c === 'R').length, colP = g.filter(r => r[x] === 'P').length, colR = g.filter(r => r[x] === 'R').length;
        if (g[y][x] === 'R' && ((rowP >= 9 && rowR <= 2) || (colP >= 9 && colR <= 2))) g[y][x] = 'P';
        else if (g[y][x] === 'P' && ((rowR >= 9 && rowP <= 2 && x > 0 && x < N - 1) || (colR >= 9 && colP <= 2 && y > 0 && y < N - 1))) g[y][x] = 'R';
    }
    p.cells = g.map(r => r.join(''));
});
const pid = (x, y) => { const p = AT[x + ',' + y]; return p ? p.id : ''; };   // THE DISTRICT MOVE: the id of the plot standing AT x, y (an id names a plot, not a place)
const cellAt = (cx, cy) => { if (cx < 0 || cy < 0 || cx >= 144 || cy >= 144) return '#'; const p = plotOf[pid(Math.floor(cx / N), Math.floor(cy / N))]; return p.cells[cy % N][cx % N]; };
let seed = 144; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];

/* ── THE PLOT EDGES (mondo 11-13: "i dont like how it looks like the plots are separated by literal walls, and they are all the same wall"):
   no wall stands on a plot line. The plan rings every plot with a blocked band ('#') and a few gaps; here
   1. a building one square from its plot's edge GROWS into the band (two plots' buildings meet back to back: a street front, not a yard wall);
   2. some of the band on a side the plan does NOT connect is built on (THE INFILL);
   3. the rest gets a BOUNDARY picked per district and per run (THE BOUNDARIES: fences from the structural pack's railings, hedges, short walls,
      rows of planters / police barricades / dumpsters / trees), never one wall everywhere (mondo 11-13 14:09: "there can still be walls ... get creative"). ── */
const conn0 = new Set(); PLAN.groundEdges.forEach(e => { conn0.add(e.a + '|' + e.b); conn0.add(e.b + '|' + e.a); });   // the plan's own connections (the home layout, before THE DISTRICT MOVE)
const SIDE = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
const sideOpen = (p, s) => conn.has(p.id + '|' + pid(p.x + SIDE[s][0], p.y + SIDE[s][1]));
PLAN.plots.forEach(p => {
    const g = p.cells.map(r => r.split(''));
    const all = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y][x] !== '#') return false; return true; };
    p.buildings.forEach(b => {
        const has = sd => (b.doors || []).some(d => d.side === sd);
        if (b.x === 1 && !has('W') && all(0, b.y, 0, b.y + b.h - 1)) { b.x = 0; b.w++; }
        if (b.x + b.w === N - 1 && !has('E') && all(N - 1, b.y, N - 1, b.y + b.h - 1)) b.w++;
        if (b.y === 1 && !has('N') && all(b.x, 0, b.x + b.w - 1, 0)) { b.y = 0; b.h++; }
        if (b.y + b.h === N - 1 && !has('S') && all(b.x, N - 1, b.x + b.w - 1, N - 1)) b.h++;
        for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) if (g[y][x] === '#') g[y][x] = 'I';
    });
    p.cells = g.map(r => r.join(''));
});
/* THE DISTRICT MOVE: the squares as the plan had them before the seams are cut (`cellsH`, kept in step with every later setCell): the
   tool's dice for the back-lot buildings and the boundaries are thrown on THESE, on the home layout, exactly as before the move, so every
   fence, hedge and back-lot building inside a district stands as it was built (THE INFILL, THE BOUNDARIES). */
PLAN.plots.forEach(p => { p.cellsH = p.cells.slice(); });
/* THE ROADS JOIN AGAIN (2026-11-15, mondo: "delete some buildings ... get rid of the most useless ones to connect the roads again"): move.js
   `gone` = a plan building taken out so a street can run where it stood. Its squares are open ground again (in the city as it stands; the
   home dice still see it, so no fence or back lot round it is re-rolled). A district file asks `ctx.gone[id]` before it dresses a building. */
const GONE = {}; (MOVE.gone || []).forEach(g => { const p = plotOf[g.id.slice(0, 6)], b = p && p.buildings.find(q => q.id === g.id); if (!b) throw new Error('THE ROADS: no building ' + g.id + ' to take out');
    const rows = p.cells.map(r => r.split('')); for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) rows[y][x] = '#'; p.cells = rows.map(r => r.join(''));
    GONE[g.id] = true; });
/* ── THE DISTRICT MOVE, THE SEAMS (move.js `seams`): the plan's gaps were cut for the old neighbours. Where two districts now meet, a gap that
   faces a wall is opened on the other side (a walk), a street that faces a walk ends in a paved head (roadEnd), a street that faces a street's
   end is run on (road), and a gap nothing can face is closed. No building's square is ever cut: the tool throws if a seam would. ── */
{ const SD = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }, OPP = { N: 'S', S: 'N', W: 'E', E: 'W' };
  const sq = (s, a, t) => s === 'N' ? [a, t] : s === 'S' ? [a, 11 - t] : s === 'W' ? [t, a] : [11 - t, a];   // a square of a plot: `a` along the side, `t` squares in from it
  const get = (p, c) => p.cells[c[1]][c[0]], set = (p, c, ch) => { const r = p.cells[c[1]].split(''); r[c[0]] = ch; p.cells[c[1]] = r.join(''); };
  const cut = (p, c, ch, why) => { const was = get(p, c); if (was === 'I' || was === 'D') throw new Error('THE DISTRICT MOVE: a seam would cut a building: ' + p.id + ' ' + p.name + ' ' + why + ' at ' + c); set(p, c, ch); };
  (MOVE.seams || []).forEach(sm => { const p = plotOf[sm.plot], s = sm.side;
      if (sm.op === 'walk') { (sm.at || [5, 6]).forEach(a => { for (let t = 0; t < (sm.len || 11); t++) { const c = sq(s, a, t), ch = get(p, c); if (ch === 'P' || ch === 'R') break; cut(p, c, 'P', 'walk'); } }); p.ports[s] = 'walk'; }
      else if (sm.op === 'roadEnd') { for (let t = 0; t < 3; t++) for (let a = 4; a <= 7; a++) { const c = sq(s, a, t); if (get(p, c) === 'R') set(p, c, 'P'); } p.ports[s] = 'walk'; }
      else if (sm.op === 'road') { for (let t = 0; t < 11; t++) { if ([4, 5, 6, 7].every(a => get(p, sq(s, a, t)) === 'R')) break;
              [4, 5, 6, 7].forEach(a => cut(p, sq(s, a, t), 'R', 'road')); [3, 8].forEach(a => { const c = sq(s, a, t); if (get(p, c) !== 'R' && get(p, c) !== 'P') cut(p, c, 'P', 'kerb'); }); } p.ports[s] = 'road'; }
      else if (sm.op === 'rect') { for (let y = sm.y0; y <= sm.y1; y++) for (let x = sm.x0; x <= sm.x1; x++) cut(p, [x, y], sm.ch, 'rect'); }   // THE ROADS JOIN AGAIN: squares of the plot (x0..x1, y0..y1) made carriageway 'R' or pavement 'P'
      else if (sm.op === 'port') { p.ports[s] = sm.port; }
      else if (sm.op === 'close') { for (let a = 0; a < 12; a++) { const c = sq(s, a, 0); if (get(p, c) !== '#' && get(p, c) !== 'I' && get(p, c) !== 'D') set(p, c, '#'); } p.ports[s] = ''; }
      else throw new Error('THE DISTRICT MOVE: unknown seam op ' + sm.op); });
  /* the plan's ground connections, again: one per pair of facing gaps (a road only where both sides are a street); the old row is kept where the pair still meets (its gate) */
  const old = {}; PLAN.groundEdges.forEach(e => { old[e.a + '|' + e.b] = e; old[e.b + '|' + e.a] = e; });
  const way = {}; (MOVE.ways || []).forEach(w => { way[w.plot + w.side] = w; });
  const out = []; let nNew = 0, nOld = 0;
  PLAN.plots.forEach(p => ['N', 'E', 'S', 'W'].forEach(s => { const q = AT[(p.wx + SD[s][0]) + ',' + (p.wy + SD[s][1])], a = p.ports[s];
      if (!q) { if (a && !way[p.id + s]) throw new Error('THE DISTRICT MOVE: a gap on the city\'s outer line that is no way out: ' + p.id + ' ' + p.name + ' ' + s); if (!a && way[p.id + s]) throw new Error('THE DISTRICT MOVE: no gap for the way out at ' + p.id + ' ' + s); return; }
      const b = q.ports[OPP[s]]; if (!a !== !b) throw new Error('THE DISTRICT MOVE: a gap faces a closed side: ' + p.id + ' ' + p.name + ' ' + s + ' (' + (a || 'closed') + ') | ' + q.id + ' ' + q.name + ' (' + (b || 'closed') + ')');
      if (!a || (s !== 'E' && s !== 'S')) return;
      const type = (a === 'road' && b === 'road') ? 'road' : 'walk'; if (type === 'walk') { p.ports[s] = 'walk'; q.ports[OPP[s]] = 'walk'; }
      const e = old[p.id + '|' + q.id]; if (e) { e.type = type; out.push(e); nOld++; } else { out.push({ id: 'EM' + (nNew++), a: p.id, b: q.id, type, gate: null }); } }));
  PLAN.groundEdges = out; console.log('THE DISTRICT MOVE: ground connections kept ' + nOld + ', new ' + nNew); }
const conn = new Set(); PLAN.groundEdges.forEach(e => { conn.add(e.a + '|' + e.b); conn.add(e.b + '|' + e.a); });   // the connections as the city stands now
const setCell = (cx, cy, ch) => { const p = plotOf[pid(Math.floor(cx / N), Math.floor(cy / N))]; for (const key of ['cells', 'cellsH']) { const r = p[key][cy % N].split(''); r[cx % N] = ch; p[key][cy % N] = r.join(''); } };
const inCity = (cx, cy) => cx >= 0 && cy >= 0 && cx < 144 && cy < 144;

/* ── THE DISTRICTS: the look per district (the urban pack's sheets; MODEL_LIST) ── */
const D = {
    R: { label: 'SOUTHSIDE',      yard: 2, wall: 'urban:PlasterWallStucco1a',       wallH: 2.1, styles: ['residential', 'stucco', 'residential'], storeys: [2, 3, 3, 4], trees: ['tree_3', 'tree', 'tree_2'], treeP: 0.5 },
    C: { label: 'CIVIC CENTER',   yard: 5, wall: 'urban:ConcreteStriped1c',        wallH: 2.1, styles: ['office', 'stucco'],                   storeys: [3, 4, 4, 5], trees: ['tree_3'], treeP: 0.25 },
    F: { label: 'FINANCIAL',      yard: 4, wall: 'urban:TileMarble2d',              wallH: 2.6, styles: ['tower', 'office', 'tower'],           storeys: [5, 6, 8, 10], trees: ['tree_4'], treeP: 0.12 },
    U: { label: 'UNIVERSITY',     yard: 2, wall: 'urban:PlasterWallStucco2c',       wallH: 1.9, styles: ['stucco', 'residential', 'office'],    storeys: [2, 3, 3, 4], trees: ['tree_3', 'tree_4', 'tree'], treeP: 0.55 },
    H: { label: 'HERO PLAZA',     yard: 5, wall: 'urban:ConcreteStriped1a',        wallH: 2.1, styles: ['office', 'tower'],                    storeys: [4, 5, 6, 8], trees: ['tree_3'], treeP: 0.2 },
    E: { label: 'ENTERTAINMENT',  yard: 3, wall: 'urban:PlasterWallPainted1d',     wallH: 2.6, styles: ['stucco', 'office', 'residential'],    storeys: [3, 3, 4, 5], trees: ['tree_3'], treeP: 0.1 },
    I: { label: 'INDUSTRIAL',     yard: 6, wall: 'urban:MetalCorrugatedPainted2a', wallH: 2.2, styles: ['factory'],                            storeys: [2, 2, 3], trees: [], treeP: 0 },
    S: { label: 'SPORTS + CULTURE', yard: 2, wall: 'urban:ConcreteStriped1e',        wallH: 1.9, styles: ['office', 'stucco', 'factory'],        storeys: [2, 3, 4], trees: ['tree_3', 'tree_2'], treeP: 0.45 },
    B: { label: 'BAYSIDE',        yard: 3, wall: 'urban:PlasterWallPainted2a',     wallH: 2.1, styles: ['stucco', 'office'],                   storeys: [3, 4, 5, 6], trees: [], treeP: 0 },
};
/* the storeys a named landmark stands (the plan gives two floors to nearly everything; "no exact height limit is established") */
const TALL = { 'Superhero Tower': 12, 'Goblin Bank': 6, 'Luxury hotel': 10, 'City Hall': 5, 'Waterfront hotel': 9, 'Bank offices': 9, 'News office': 7, 'Courthouse': 4, 'Concert hall': 4, 'Casino': 4,
    'Cinema': 3, 'Museum': 3, 'Wrestling hall': 3, 'Power station': 4, 'Mall concourse': 2, 'Church': 3, 'Observatory': 3, 'Members club': 4, 'Penthouse stair': 11, 'Military offices': 4, 'Time Bureau': 5, 'Intelligence office': 6 };
/* the plan's filler buildings wear the game's painted building sprites (solid, a painted front); its shop rows the Buildings pack's shop blocks (MODEL_LIST: Elbolilloduro, CC0) */
const FILLER = { 'Residence / annex': ['building_2', 'building_4', 'building_6', 'building_8', 'building_9'], 'Local shop': ['shop', 'building_7', 'building_10'], 'Street kiosk / annex': ['shop', 'building_5', 'building_3'], 'Workshop / store': ['building_3', 'building_10', 'building_1'] };
const PACKED = { 'Corner shops': 'pack_bld_08', 'West shops': 'pack_bld_09', 'East shops': 'pack_bld_07', 'Tailor shops': 'pack_bld_03', 'Bookshops': 'pack_bld_04', 'Costume shops': 'pack_bld_05', 'Coffee arcade': 'pack_bld_06', 'Repair shops': 'pack_bld_00', 'Pawnshop court': 'pack_bld_09', 'Restaurant court': 'pack_bld_08' };
/* the pack blocks' own size in metres, [along the front, deep] (data.js HQ_PACK_BUILDINGS) */
const PACK_W = { pack_bld_00: [28.18, 19.43], pack_bld_01: [34.05, 19.51], pack_bld_02: [40.8, 22.88], pack_bld_03: [23.19, 17.15], pack_bld_04: [25.49, 18.15], pack_bld_05: [29.79, 19.1],
    pack_bld_06: [33.45, 18.67], pack_bld_07: [24.88, 16.24], pack_bld_08: [15.52, 13.95], pack_bld_09: [16.89, 13.86] };
/* THE PACK FIT: the block (or two / three side by side) that fills a front `fw` metres long and `fd` deep at 0.9 to 1.15 of its true size, its depth
   stretched no more than 0.7 to 1.5 → { keys, s } or null. `want` (the plot's old pick) wins a tie. District threads: call this, never write a pack row's `w` by hand. */
function packFit(fw, fd, want) {
    const K = Object.keys(PACK_W); let best = null;
    const tryRow = keys => {
        const sum = keys.reduce((a, k) => a + PACK_W[k][0], 0), s = fw / sum; if (s < 0.9 || s > 1.15) return;
        let zs = 0; for (const k of keys) { const z = fd / (PACK_W[k][1] * s); if (z < 0.7 || z > 1.5) return; zs += Math.abs(Math.log(z)); }
        const cost = Math.abs(s - 1) * 4 + zs / keys.length + (keys.length - 1) * 0.15 - (keys.includes(want) ? 0.05 : 0);
        if (!best || cost < best.cost) best = { keys, s, cost };
    };
    K.forEach(a => { tryRow([a]); K.forEach(b => { if (b !== a) { tryRow([a, b]); K.forEach(c => { if (c !== a && c !== b) tryRow([a, b, c]); }); } }); });
    return best;
}
const PAL = ['urban:TileGeneric1a', 'grass_2', 'urban:ConcreteStriped2a', 'urban:TileGeneric2a', 'urban:TileGeneric3a', 'urban:ConcreteUnderTiles1'];   // 1 pavement · 2 grass · 3 yard concrete · 4 marble (financial) · 5 plaza paving (civic, hero plaza) · 6 bare concrete (industrial); 0 = the room's asphalt

/* ── the roof-route buildings (solid tiers whose roofs are walked) ── */
const roofB = new Set(); PLAN.roofEdges.forEach(e => { roofB.add(e.a); roofB.add(e.b); });
const ROOF_H = 7.0;   // two storeys of 3.5 m: every roof on a route stands level with the next (a bridge is level)

const features = [], props = [], bInfo = [], lateRows = [];
const count = { texb: 0, roofb: 0, infill: 0, bridges: 0, escapes: 0, trees: 0 };

/* ── THE BUILDINGS ── */
PLAN.plots.forEach(p => {
    const dd = D[p.d], ox = p.x * N, oy = p.y * N;
    p.buildings.forEach((b, bi) => {
        const x0 = ox + b.x, y0 = oy + b.y, x = r3((gx(x0) + gx(x0 + b.w)) / 2), z = r3((gx(y0) + gx(y0 + b.h)) / 2);
        const door = b.doors[0], side = door ? door.side : 'S';
        const rot = { S: 0, W: 90, N: 180, E: 270 }[side];
        /* THE FRONT IS THE ROW'S `w` (2026-11-13): a texbuilding's `w` runs ALONG ITS FRONT and `d` back from it, in the building's own turned
           frame (data.js hqTexBuildingRows), so a building that faces east or west has the plan's two sides the other way round. (They were
           written unturned: every east / west facing building that is not square stood a quarter turn off its footprint.) */
        const ew = side === 'E' || side === 'W', w = (ew ? b.h : b.w) * C, d = (ew ? b.w : b.h) * C;
        /* the doorway's square of the front, 1 = its left as you face the front from outside */
        let col = 0;
        if (door) { const k = side === 'S' ? (door.x - b.x) : side === 'N' ? (b.x + b.w - 1 - door.x) : side === 'E' ? (b.y + b.h - 1 - door.y) : (door.y - b.y); col = Math.round(k * C / 1.75) + 1; }   // the front's face squares are 1.75 m: the doorway is the left half of the plan's door square
        const style = pick(dd.styles);
        let st = TALL[b.name] || pick(dd.storeys);
        const info = { id: b.id, name: b.name, plot: p.id, d: p.d, x, z, w: b.w * C, d2: b.h * C, side, cx0: x0, cy0: y0, cw: b.w, ch: b.h, st };
        if (roofB.has(b.id)) {
            /* a roof-route building: a solid building tier, its flat roof the walk (the plan's inside stair is a fire escape outside) */
            features.push({ k: 'plateau', id: 'dc:' + b.id, x, z, w: r3(b.w * C), d: r3(b.h * C), h: ROOF_H, edge: 0.3, bld: { style, seed: features.length } });
            info.roof = ROOF_H; count.roofb++;
        } else {
            const row = { k: 'texbuilding', id: 'dc:' + b.id, x, z, w: r3(w), d: r3(d), rot, storeys: st, style, seed: features.length };
            if (b.name === 'Church') { row.key = 'church_1'; delete row.style; }
            else if (PACKED[b.name] && bi === 0) {
                /* THE SHOP BLOCKS AT THEIR OWN SIZE (2026-11-13, mondo: "make sure their scale is correct, right now they are way too small and i
                   am taller than the door"): a pack block is a whole model the engine fits to the row's `w` (one scale, the height and the
                   doors with it), so a 33 m block on a 10 m front stood at a third of its size. packFit picks the block, or the row of blocks
                   side by side, whose own width fills the front at 0.9 to 1.15 of true size; the front is the first door side that takes one. */
                let fit = null, fs = side;
                for (const dr of b.doors.length ? b.doors : [{ side }]) { const e2 = dr.side === 'E' || dr.side === 'W'; fit = packFit((e2 ? b.h : b.w) * C, (e2 ? b.w : b.h) * C, PACKED[b.name]); if (fit) { fs = dr.side; break; } }
                if (!fit) { row.key = 'shop'; row.storeys = Math.min(st, 3); delete row.style; }   // a front no block fits at true size: the painted shop
                else {
                    const e2 = fs === 'E' || fs === 'W', fw = (e2 ? b.h : b.w) * C, fd = (e2 ? b.w : b.h) * C, q = { S: 0, W: 90, N: 180, E: 270 }[fs] * Math.PI / 180;
                    let u = -fw / 2;
                    fit.keys.forEach((k, i) => {
                        const bw = PACK_W[k][0] * fit.s, cu = u + bw / 2; u += bw;
                        const r2 = i === 0 ? row : { k: 'texbuilding', id: 'dc:' + b.id + '-s' + (i + 1), storeys: st, seed: 9000 + lateRows.length };
                        r2.x = r3(x + cu * Math.cos(q)); r2.z = r3(z + cu * Math.sin(q)); r2.w = r3(bw); r2.d = r3(fd); r2.rot = { S: 0, W: 90, N: 180, E: 270 }[fs]; r2.key = k; delete r2.style;
                        if (i > 0) { lateRows.push(r2); count.texb++; }   // written after every other row, so no other building's seed moves
                    });
                    count.packs = (count.packs || 0) + fit.keys.length;
                }
            }
            else if (FILLER[b.name]) { row.key = pick(FILLER[b.name]); row.storeys = Math.min(st, 5); delete row.style; }
            else { row.hollow = true; if (col) row.door = col; }
            features.push(row); count.texb++;
        }
        bInfo.push(info);
    });
});
/* THE ROADS JOIN AGAIN: a building taken out (move.js `gone`) was thrown above like the others, so every other building keeps its dice and
   its seed; now its row is an empty place-holder (dropped when the rows are written), and the plan forgets it */
Object.keys(GONE).forEach(id => { const i = features.findIndex(f => f.id === 'dc:' + id); if (i >= 0) { features[i] = { k: 'gone', id: 'dc:gone:' + id }; count.texb--; }
    const j = bInfo.findIndex(q => q.id === id); if (j >= 0) bInfo.splice(j, 1);
    const p = plotOf[id.slice(0, 6)]; p.buildings = p.buildings.filter(q => q.id !== id); roofB.delete(id); });

/* ── THE INFILL: the band left on a side the plan does not connect (and round the city's edge) is built on — back-lot buildings a square
   or two deep, each its own length, height and front; a park plot's band is planted instead (the trees go in with the dressing) ── */
const GREEN = /park|green|canal|memorial|campus|garden/i, hedgeCells = [];
const INFILL = { R: ['building_2', 'building_4', 'building_8', 'building_9'], C: ['building_1', 'building_6'], F: ['building_1', 'building_5'], U: ['building_4', 'building_6', 'building_9'], H: ['building_1', 'building_5'],
    E: ['shop', 'building_7', 'building_10', 'building_3'], I: ['building_3', 'building_10'], S: ['building_3', 'building_6'], B: ['shop', 'building_7', 'building_5'] };
const usedBand = new Set();
let edgeCut = 0;
/* THE DISTRICT MOVE, THE DICE AS THEY FELL (2026-11-15): the back-lot buildings and the boundaries are thrown with the tool's one stream of
   dice, line by line across the city, so setting the blocks down in new places would have re-thrown every one of them (and every district
   file that dressed a back lot or kept a square clear of a fence would have missed). So each of the two passes runs TWICE:
   1. on the HOME layout, on the squares as the plan had them (`cellsH`), with the dice as they fell before the move: a line that stands the
      same in the city (inside a district, between University / Hero Plaza / Sports + Culture, an outer side that is still outer) is WRITTEN,
      shifted to where its block stands now; a line the move broke up is thrown and thrown away;
   2. on the city as it stands, with a second stream of dice, only for the lines the move made (where two districts now meet, a new outer side).
   move-seeds.json = the dice before each boundary line and after the last (taken from the tool as it was before the move). */
const HOMEAT = {}; PLAN.plots.forEach(p => { HOMEAT[p.hx + ',' + p.hy] = p; });
const SEEDS = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/disaster-city/move-seeds.json'), 'utf8'));
const sameMove = (a, b) => DELTA[a.d][0] === DELTA[b.d][0] && DELTA[a.d][1] === DELTA[b.d][1];
const segKept = (PA, PB, h) => (PA && PB) ? sameMove(PA, PB) : PA ? !AT[(PA.wx + (h ? 0 : 1)) + ',' + (PA.wy + (h ? 1 : 0))] : !AT[(PB.wx - (h ? 0 : 1)) + ',' + (PB.wy - (h ? 1 : 0))];            // a home line: does it stand the same in the city?
const segNew = (PA, PB, h) => (PA && PB) ? !sameMove(PA, PB) : PA ? !!HOMEAT[(PA.hx + (h ? 0 : 1)) + ',' + (PA.hy + (h ? 1 : 0))] : !!HOMEAT[(PB.hx - (h ? 0 : 1)) + ',' + (PB.hy - (h ? 1 : 0))];   // a line of the city: did the move make it?
const viewOf = sh => { const map = sh ? HOMEAT : AT, key = sh ? 'cellsH' : 'cells', at = (x, y) => map[x + ',' + y];
    const wr = (p, lx, ly, ch, k2) => { const r = p[k2][ly].split(''); r[lx] = ch; p[k2][ly] = r.join(''); };
    return { sh, at, used: new Set(), conn: sh ? conn0 : conn, len: features.length, n: 0, i: 0,
        cell: (cx, cy) => at(Math.floor(cx / N), Math.floor(cy / N))[key][cy % N][cx % N],
        set: (cx, cy, ch, live) => { const p = at(Math.floor(cx / N), Math.floor(cy / N)); if (sh) { wr(p, cx % N, cy % N, ch, 'cellsH'); if (live && 'RP'.indexOf(p.cells[cy % N][cx % N]) < 0) wr(p, cx % N, cy % N, ch, 'cells'); }   /* (a square a seam made street stays street) */ else wr(p, cx % N, cy % N, ch, 'cells'); },
        wc: (cx, cy) => { if (!sh) return [cx, cy]; const p = at(Math.floor(cx / N), Math.floor(cy / N)); return [cx + DELTA[p.d][0] * 12, cy + DELTA[p.d][1] * 12]; },   // a square of this view, in the city
        out: (row, p) => { if (sh) shiftRow(row, DELTA[p.d][0] * 42, DELTA[p.d][1] * 42); return row; },
        live: sh ? segKept : () => true, skip: sh ? () => false : (PA, PB, h) => !segNew(PA, PB, h) }; };
let seed2 = 20261115;
const withDice2 = fn => { const keep = seed; seed = seed2; try { fn(); } finally { seed2 = seed; seed = keep; } };
function infillPass(V) {
for (let L = 0; L <= N; L++) for (const horizontal of [true, false]) {
    const line = L * N; let run = null;
    const flush = () => {
        if (!run) return; const r = run; run = null;
        const cells = []; for (let c = r.a; c <= r.b; c++) { if (r.pat & 1) cells.push(horizontal ? [c, line - 1] : [line - 1, c]); if (r.pat & 2) cells.push(horizontal ? [c, line] : [line, c]); }
        const lenI = r.b - r.a + 1; if (r.open || lenI < 2 || rnd() > (r.outer ? 0.55 : 0.4)) return;
        cells.forEach(q => V.used.add(q[0] + ',' + q[1]));
        const home = cells[0], p = V.at(Math.floor(home[0] / N), Math.floor(home[1] / N)), dd = D[p.d];
        const lo = (r.pat & 1) ? line - 1 : line, hi = (r.pat & 2) ? line + 1 : line, deep = hi - lo, len = r.b - r.a + 1;
        const x0 = horizontal ? r.a : lo, x1 = horizontal ? r.b + 1 : hi, z0 = horizontal ? lo : r.a, z1 = horizontal ? hi : r.b + 1;
        const front = r.pat === 1 ? 'a' : r.pat === 2 ? 'b' : (rnd() < 0.5 ? 'a' : 'b');
        const rot = horizontal ? (front === 'a' ? 180 : 0) : (front === 'a' ? 90 : 270);
        const row = { k: 'texbuilding', id: V.sh ? 'dc:in' + count.infill : 'dc:inM' + V.n, x: r3((gx(x0) + gx(x1)) / 2), z: r3((gx(z0) + gx(z1)) / 2), w: r3((horizontal ? x1 - x0 : z1 - z0) * C), d: r3((horizontal ? z1 - z0 : x1 - x0) * C), rot, storeys: deep === 1 ? pick([1, 1, 2]) : pick([1, 2, 2, 3]), seed: V.sh ? V.len : 9500 + V.n };
        if (len <= 3 && rnd() < 0.55) row.key = pick(INFILL[p.d]); else row.style = pick(dd.styles);
        /* THE NATURAL EDGES (2026-11-13, mondo: "having these fake buildings as barriers doesnt feel right"): no filler building on the
           city's OUTER line (the land past it is the view: mountains, forest, desert, the bay). The draw is still made and the id still
           counted, so no other building's seed, id or look moves; the band stays '#', so THE BOUNDARIES give it the side's own edge stop.
           Bayside's east line is the beach's (the Bayside thread's). */
        if (r.outer && !(p.d === 'B' && !horizontal && L === N)) { if (V.sh) { count.infill++; edgeCut++; count.edgeCut = edgeCut; } return; }
        if (V.sh) { row.seed += edgeCut; V.len++; count.infill++; } else { V.n++; count.infillNew = V.n; }
        cells.forEach(q => V.set(q[0], q[1], 'I', r.live));
        if (r.live) features.push(V.out(row, p));
    };
    for (let c = 0; c <= 144; c++) {
        let pat = 0, open = false, live = false, outer = (L === 0 || L === N);
        if (c < 144) {
            const k = Math.floor(c / N), PA = horizontal ? V.at(k, L - 1) : V.at(L - 1, k), PB = horizontal ? V.at(k, L) : V.at(L, k); open = !!(PA && PB && V.conn.has(PA.id + '|' + PB.id)); live = V.live(PA, PB, horizontal);
            const A = horizontal ? [c, line - 1] : [line - 1, c], B = horizontal ? [c, line] : [line, c];
            if (inCity(A[0], A[1]) && V.cell(A[0], A[1]) === '#' && !V.used.has(A[0] + ',' + A[1])) pat |= 1;
            if (inCity(B[0], B[1]) && V.cell(B[0], B[1]) === '#' && !V.used.has(B[0] + ',' + B[1])) pat |= 2;
            if (V.skip(PA, PB, horizontal) || (!V.sh && PA && PB && !(HOMEAT[(PA.hx + (horizontal ? 0 : 1)) + ',' + (PA.hy + (horizontal ? 1 : 0))] && HOMEAT[(PB.hx - (horizontal ? 0 : 1)) + ',' + (PB.hy - (horizontal ? 1 : 0))]))) pat = 0;   // (no new back lot on a side that was the city's outer line at home: a district's own pieces stand there, the dry-berth tanker)
        }
        if (run && (pat !== run.pat || c - run.a >= run.max || c % N === 0)) flush();
        if (pat && !run) run = { a: c, b: c, pat, open, outer, live, max: 2 + Math.floor(rnd() * 4) }; else if (run) run.b = c;
    }
    flush();
}
}
if (seed !== SEEDS.infill0) console.warn('THE DISTRICT MOVE: the dice before the back-lot buildings are not the ones recorded (a change before THE INFILL re-threw them)');
infillPass(viewOf(true));
if (seed !== SEEDS.infill1 || count.infill !== SEEDS.infillN) console.warn('THE DISTRICT MOVE: the back-lot buildings were not thrown as recorded', count.infill, SEEDS.infillN);
withDice2(() => infillPass(viewOf(false)));

/* ── THE ROOF ROUTES: a bridge per crossing, a fire escape at each end of every district's route ── */
const bById = {}; bInfo.forEach(b => { bById[b.id] = b; });
PLAN.roofEdges.forEach(e => {
    const A = bById[e.a], B = bById[e.b]; if (!A || !B) return;
    /* the plan's span runs between the two footprints along one axis; the slab lands 0.9 m inside each roof */
    const fx = e.from[0], fy = e.from[1], tx = e.to[0], ty = e.to[1];
    const horiz = Math.abs(ty - fy) < 0.01;
    let x0, z0, x1, z1;
    if (horiz) { const z = gc(Math.min(Math.floor(fy), Math.ceil(fy - 0.5))); const lo = fx < tx ? A : B, hi = fx < tx ? B : A; x0 = r3(lo.x + lo.w / 2 - 1.5); x1 = r3(hi.x - hi.w / 2 + 1.5); z0 = z1 = Math.max(Math.max(lo.z - lo.d2 / 2, hi.z - hi.d2 / 2) + 1.75, Math.min(Math.min(lo.z + lo.d2 / 2, hi.z + hi.d2 / 2) - 1.75, z)); }
    else { const x = gc(Math.min(Math.floor(fx), Math.ceil(fx - 0.5))); const lo = fy < ty ? A : B, hi = fy < ty ? B : A; z0 = r3(lo.z + lo.d2 / 2 - 1.5); z1 = r3(hi.z - hi.d2 / 2 + 1.5); x0 = x1 = Math.max(Math.max(lo.x - lo.w / 2, hi.x - hi.w / 2) + 1.75, Math.min(Math.min(lo.x + lo.w / 2, hi.x + hi.w / 2) - 1.75, x)); }
    features.push({ k: 'bridge', id: 'dc:' + e.id, x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), w: 3.5, y: ROOF_H });
    count.bridges++;
});

/* ── the squares something stands on (a prop, a tree, a landing): one thing a square ── */
const occ = new Set();
const free = (cx, cy, ok) => { if (cx < 0 || cy < 0 || cx >= 144 || cy >= 144) return false; const ch = cellAt(cx, cy); return (ok || '.#').indexOf(ch) >= 0 && !occ.has(cx + ',' + cy); };
const take = (cx, cy) => occ.add(cx + ',' + cy);
bInfo.forEach(b => (plotOf[b.plot].buildings.find(q => q.id === b.id).doors || []).forEach(dr => take(plotOf[b.plot].x * N + dr.ox, plotOf[b.plot].y * N + dr.oy)));   // a door's step stays clear
const paintCell = (cx, cy, key) => { if (key === 'asphalt') { paintExt.set(cx + ',' + cy, 0); return; }   /* 'asphalt' = the room's own road sheet (a car park, a drive across a pavement) */ let i = PAL.indexOf(key); if (i < 0) { if (PAL.length >= 8) throw new Error('the ground palette is full (8 sheets): ' + key); PAL.push(key); i = PAL.length - 1; } paintExt.set(cx + ',' + cy, i + 1); };
/* ── THE LEVELS (THE VERTICAL CITY, 2026-11-13 — mondo: "Streets that slope, ramps, stairs ... different districts should have different
   elevations, bayside being the lowest (sea level), and there can be different elevations within the districts from plot to plot and even
   within plots"; his OK on the elevation plan 18:30). docs/disaster-city/levels.js holds a level per plot (one level = 1.75 m). The room's
   ground is `terrain.slope.cells` (data.js hqTerrainSlopeFn): every square with its own four corner heights, written at the end of this
   tool (THE LEVELS, THE GROUND). Here, before anything is dressed: THE CROSSINGS' STAIRS. Where the plan lets a walk cross two plots on
   different levels, a flight of the stairs pack climbs it (one level a square: the stair pitch), on the lower plot's squares first, then cut
   into the upper plot's; where one level is crossed on a walk two squares wide, one square is the stair and the other a smooth ramp three
   squares long (a bank to skate). Their squares are taken, so nothing is dressed onto a flight. ── */
const LEVELS = require(path.join(REPO, 'docs/disaster-city/levels.js')), LVM = LEVELS.M;
const lvOf = p => LEVELS.grid[p.wy][p.wx];   // (the plot's place in the city, whatever frame a district file is in)
const plotAtCell = (cx, cy) => plotOf[pid(Math.floor(cx / N), Math.floor(cy / N))];
const roadFollow = (cx, cy) => {   // a carriageway square, or the pavement square beside one (the kerb walk): they ride the street's slope
    if (!inCity(cx, cy)) return false; const ch = cellAt(cx, cy); if (ch === 'R') return true; if (ch !== 'P') return false;
    const px = Math.floor(cx / N), py = Math.floor(cy / N);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = cx + dx, y = cy + dy; if (inCity(x, y) && Math.floor(x / N) === px && Math.floor(y / N) === py && cellAt(x, y) === 'R') return true; }
    return false;
};
const npcSpots = [];   // THE PEOPLE a district stands in the city (ctx.npcSpots: { x, z, face, race, say }), written to the room's npcSpots
dcCtx = { gone: GONE, marks: [], doors: [], PLAN, plotOf, features, props, bInfo, lateRows, npcSpots, gx, gc, r3, take, free, cellAt, setCell, roofB, ROOF_H, C, N, HALF, LEVELS, lvOf, ROOM, paintCell };
dcRun('apply');

/* ── THE DOORS (mondo 11-13 14:10, the decision card: "Replace today's streets with it"): this room IS `site_prebuilt_downtown_streets` now, so every
   door that led to the old streets leads here. Each stands FREE (wall: 'free') where the plan has its place: the tower's on the Superhero Tower's
   doorway, the mall's on the Mall concourse's, the sewer's on the Pump court's, the metro stair in the Transit square, the harbour at the Boardwalk
   exit, the bay door (D.O.O.R.) in the Arrival court (the plan's start), the two roads at the road net's two dead ends, the taxi at the Taxi rank. ── */
const FACE = { N: 0, E: 90, S: 180, W: 270 }, JOIN = {};
const plotNamed = n => plotOf[n] || PLAN.plots.find(p => p.name === n);
const bldDoor = (plotName, bName) => { const p = plotNamed(plotName), b = p.buildings.find(q => q.name === bName) || p.buildings[0], dr = b.doors[0], v = SIDE[dr.side];
    const cx = p.x * N + dr.ox, cy = p.y * N + dr.oy; take(cx, cy); take(cx + v[0], cy + v[1]);
    return { x: r3(gc(cx) - v[0] * (C / 2 - 0.25)), z: r3(gc(cy) - v[1] * (C / 2 - 0.25)), face: FACE[dr.side] }; };
const spot = (plotName, lx, ly, face, ok, one) => {   /* `one`: only the spot's own square is kept clear (a flat manhole: what stands beside it stays) */ const p = plotNamed(plotName); let best = null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!free(p.x * N + x, p.y * N + y, ok || '.P')) continue; const d = Math.hypot(x - lx, y - ly); if (!best || d < best[0]) best = [d, x, y]; }
    const cx = p.x * N + best[1], cy = p.y * N + best[2]; if (one) take(cx, cy); else for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) take(cx + dx, cy + dy);
    return { x: gc(cx), z: gc(cy), face }; };
JOIN.tower = bldDoor('Superhero Tower', 'Superhero Tower'); JOIN.mall = bldDoor('Mall concourse', 'Mall concourse'); JOIN.sewer = spot('Pump court', 7, 6, 0, 'P', true);   /* THE MANHOLES (2026-11-30, mondo: "You dont get to the sewers by a random door in a random building ... The entrance to the sewers needs to be a man hole"): an open manhole in the pavement before the Pump court (was a bulkhead door on the valve house's back wall) */
JOIN.sewers_power = spot('Power station', 10, 7, 180, 'P', true);   // the Power station's manhole, in its yard south of the east door (was a bulkhead door at a place hand-written before THE SPREAD: it stood stranded in Bayside's Medical staging)
JOIN.metro = spot('Transit square', 5, 2, 180); JOIN.harbour = spot('Boardwalk exit', 9, 9, 180); JOIN.bay = spot('Arrival court', 9, 6, 270);
/* THE OLD SITES RETIRED (2026-11-16, mondo: "can we remove all of the old sites from the game, if we already rebuilt them with plots"): the stadium, the Strip and the
   Lodge are this room's own buildings now (the stadium in Sports + Culture, the casino + wedding chapel in Entertainment, the Members club in Financial), so their
   old rooms are in data.js DOOR_HQ.retired and the links that joined them to the city are gone (downtown_strip, stadium_downtown, streets_strip). What stays:
   DOOR HQ's three bay doors land here now (at the stadium's park gate, beside the casino, at the Members club), the sewers' stadium drain comes up on the stadium
   road's dead end (the old stadium_downtown square), and the Lodge's three hidden ways (the Estate, Olympus, the Woods) come out in the Members club's garden. */
JOIN.stadium_sewers = spot('P03-00', 7, 6, 0, 'R');   // the stadium road's dead end (2026-11-13: was stadium_downtown's square)
JOIN.bay_strip = spot('Casino', 2, 9, 90); JOIN.bay_lodge = spot('Members club', 3, 1, 90);
JOIN.bay_stadium = spot('Park gate', 8, 9, 0);   // on the pavement south of the gate road (the squares north of the road are inside the gate's piers)
JOIN.ranch_lodge = spot('Members club', 10, 8, 270); JOIN.lodge_olympus = spot('Members club', 10, 10, 270); JOIN.grove_lodge = spot('Members club', 1, 10, 90);   // 2026-11-13: on the road's dead end itself (was the 3.5 m alley beside the boxing gym, on its east door's step: Southside saw its sign indoors)
JOIN.garage_taxi = spot('Taxi rank', 3, 3, 270, '.P'); JOIN.streets_drain = spot('Canal walk', 6, 6, 270);   /* (One World phase 5, 2026-11-17: was square 6,8, where district R's boathouse was built later; coming up from the Woods' storm drain stood the walker inside its brick wall. Two squares north, on the open walk) */ JOIN.docks_sewer = spot('Dock edge', 6, 6, 90);
dcCtx.JOIN = JOIN;   // THE JOINS a district may move in `build` (a link door that belongs inside one of its own walk-ins: I.js puts the sewers door on the Pump court's back wall)

/* THE LEVELS, THE CROSSINGS' STAIRS (after the doors above have their squares, before anything is dressed) */
const seamWalks = [];
const lvCut = new Map(), lvStairs = [], lvCount = { flights: 0, ramps: 0, cut: 0, steep: 0, closed: 0 };
PLAN.plots.forEach(p => {
    [['E', 1, 0], ['S', 0, 1]].forEach(([s, dx, dy]) => {
        const q = plotOf[pid(p.x + dx, p.y + dy)]; if (!q || p.ports[s] !== 'walk') return;
        const d = Math.abs(lvOf(p) - lvOf(q)); if (!d) return;
        const hiP = lvOf(p) > lvOf(q) ? p : q, loP = hiP === p ? q : p, lineC = (dx ? p.x + 1 : p.y + 1) * N;   // the plot line, in squares
        const toLo = loP === q ? 1 : -1;                                                                            // the lower plot is on the line's + side or its − side
        /* a square of the crossing: `k` along the line (a global square index), `i` squares back from the line on a side */
        const sq = (k, side, i) => { const a = side > 0 ? lineC + i : lineC - 1 - i; return dx ? [a, k] : [k, a]; };
        const walkSq = (c) => inCity(c[0], c[1]) && 'P.G'.indexOf(cellAt(c[0], c[1])) >= 0 && !roadFollow(c[0], c[1]);
        const ks = []; for (let k = 0; k < N; k++) { const g = (dx ? p.y : p.x) * N + k; if (walkSq(sq(g, 1, 0)) && walkSq(sq(g, -1, 0))) ks.push(g); }
        if (!ks.length) { console.warn("THE LEVELS: a walk the plan joins has no open square on the line", p.id, s, q.id); lvCount.closed++; return; }
        const runs = []; ks.forEach(k => { const r = runs[runs.length - 1]; if (r && r[r.length - 1] === k - 1) r.push(k); else runs.push([k]); });
        /* THE SPREAD'S LINES (11-27, the polish pass; mondo: "a useless staircase because of the recent disaster city pass"): a line the spread opens
           into a road (docs/disaster-city/spread.js CUTX / CUTZ) gets no flight, no ramp and no cut: the two plots no longer touch, the new ground
           between them makes the climb, and a flight left here ran up into the air over the new pavement. The walks are handed to the spread
           (`seamWalks`): Bluff Drive builds its bank stairs where they come out. */
        const seam = !process.env.DC_COMPACT && (lineC === 4 * N || lineC === 8 * N);   // (the squares are still taken below, as before: every later throw of the dice stays where it fell)
        if (seam) { runs.forEach(run => seamWalks.push({ x: !!dx, line: gx(lineC), a: gx(run[0]), b: gx(run[run.length - 1] + 1), lo: r3(lvOf(loP) * LVM), hi: r3(lvOf(hiP) * LVM), toLo })); lvCount.seam = (lvCount.seam || 0) + runs.length; }
        runs.forEach(run => {
            const avail = (side, cols, max) => { let n = 0; while (n < max && cols.every(k => { const c = sq(k, side, n); return walkSq(c) && !occ.has(c[0] + ',' + c[1]); })) n++; return n; };
            /* one level on a walk two squares wide: a stair on one square, a ramp three squares long on the other */
            let cols = run, rampK = null;
            /* levels.js `crossings` (2026-11-22): a crossing's own say. `{ ramp: i, stair: false }` = the ramp on the run's i-th square and no flight beside it
               (a walk-in's front door stands on the other square: the ramp and the flight both buried its sill) */
            const OV = (LEVELS.crossings || {})[p.id + s] || null;
            if (d === 1 && run.length >= 2) { const rk = (OV && OV.ramp != null) ? run[OV.ramp] : ((p.x + p.y) % 2) ? run[run.length - 1] : run[0]; if (avail(toLo, [rk], 4) >= 4) { rampK = rk; cols = (OV && OV.stair === false) ? [] : run.filter(k => k !== rk); } }
            if (cols.length) {
            const nLo = Math.min(d, avail(toLo, cols, d + 1)), nHi = Math.min(d - nLo, avail(-toLo, cols, d + 1)), m = nLo + nHi;
            if (!m) { console.warn('THE LEVELS: no room for a stair', p.id, s, q.id); lvCount.closed++; return; }
            const per = d * LVM / m;   // metres a square
            if (per / C > 1.001) { console.warn('THE LEVELS: a stair steeper than the walk climbs', p.id, s, q.id, 'squares', m, 'levels', d); lvCount.steep++; }
            const along = (cols[0] + cols[cols.length - 1] + 1) / 2, lineM = gx(lineC), fa = r3(lineM + toLo * nLo * C), ta = r3(lineM - toLo * nHi * C), am = gx(along);
            const row = { k: 'ramp', id: 'dc:stair:' + p.id + s + (runs.length > 1 ? ':' + run[0] : ''), absY: true, x0: dx ? fa : am, z0: dx ? am : fa, x1: dx ? ta : am, z1: dx ? am : ta, w: r3(cols.length * C), h0: r3(lvOf(loP) * LVM), h1: r3(lvOf(hiP) * LVM), stairs: true, model: LEVELS.stairs[loP.d] || 'concrete', edge: 0.01 };
            if (!seam) { features.push(row); lvStairs.push(row); lvCount.flights++; }
            cols.forEach(k => {
                for (let i = 0; i < nHi && !seam; i++) { const c = sq(k, -toLo, i); lvCut.set(c[0] + ',' + c[1], { x: !!dx, line: lineC, dir: -toLo, m: nHi, h0: lvOf(hiP) * LVM - nHi * per, h1: lvOf(hiP) * LVM }); lvCount.cut++; }
                for (let i = 0; i <= nLo; i++) { const c = sq(k, toLo, i); take(c[0], c[1]); }
                for (let i = 0; i <= nHi; i++) { const c = sq(k, -toLo, i); take(c[0], c[1]); }
            });
            }
            const lineM = gx(lineC);
            if (rampK != null) {
                const rm = gc(rampK), f3 = r3(lineM + toLo * 3 * C);
                if (!seam) features.push({ k: 'ramp', id: 'dc:ramp:' + p.id + s, absY: true, x0: dx ? f3 : rm, z0: dx ? rm : f3, x1: dx ? lineM : rm, z1: dx ? rm : lineM, w: C, h0: r3(lvOf(loP) * LVM), h1: r3(lvOf(hiP) * LVM), edge: 0.2 });
                for (let i = 0; i <= 3; i++) { const c = sq(rampK, toLo, i); take(c[0], c[1]); }
                { const c = sq(rampK, -toLo, 0); take(c[0], c[1]); }
                lvCount.ramps++;
            }
        });
    });
});

/* ── THE BOUNDARIES: what stands where the plan closes a plot line. Per border (two plots' shared side) a first and a second recipe from the
   district's list (LOW where the plan connects the plots: you see over it; TALL where it does not), alternating run by run.
   A fence / hedge / wall stands ON the plot line (between squares); a row of planters / barricades / dumpsters / trees stands CENTRED on the
   band's squares (it is the map: it blocks); a bench / bin beside a fence stands against it, OFF its square's centre (a unit stands on the centre). ── */
const LOW = { R: ['rail:ranch', 'rail:spear', 'hedge:1.2', 'wall:1.2', 'planters', 'trees'], C: ['rail:bars', 'rail:balusters', 'planters', 'hedge:1.1', 'rail:parapet'], F: ['planters', 'rail:parapet', 'rail:balusters_d', 'rail:glass_panels'],
    U: ['hedge:1.3', 'rail:ranch', 'trees', 'rail:parapet', 'planters'], H: ['planters', 'rail:balusters', 'rail:parapet', 'hedge:1.1'], E: ['rail:guard', 'barricades', 'rail:pipe', 'planters', 'dumpsters'],
    I: ['rail:guard', 'rail:wire_fence', 'dumpsters', 'rail:cable_fence'], S: ['rail:bars', 'rail:pipe', 'hedge:1.2', 'rail:ranch', 'trees'], B: ['barricades', 'rail:pipe', 'planters', 'trees', 'barricades'] };
const HIGH = { R: ['rail:wood_fence', 'wall:2.1', 'hedge:1.9', 'rail:spear', 'trees'], C: ['rail:spear', 'wall:2.1', 'rail:panel_fence', 'hedge:1.8'], F: ['rail:spear', 'wall:2.6', 'rail:panel_fence', 'planters'],
    U: ['hedge:1.9', 'rail:spear', 'wall:1.9', 'trees'], H: ['rail:spear', 'wall:2.1', 'hedge:1.8'], E: ['rail:wood_fence', 'wall:2.6', 'rail:wire_fence', 'dumpsters'],
    I: ['rail:wire_fence', 'wall:2.2', 'rail:panel_fence', 'rail:cable_fence', 'dumpsters'], S: ['rail:wire_fence', 'wall:1.9', 'rail:spear', 'hedge:1.8'], B: ['rail:wire_fence', 'wall:2.1', 'barricades', 'rail:spear'] };
const BENCH = { R: 'park_bench', U: 'iron_garden_bench', S: 'park_bench', C: 'city_bench', H: 'city_bench', F: 'city_bench', B: 'city_bench' }, BIN = { C: 'city_bin', H: 'city_bin', B: 'city_bin', E: 'city_bin', S: 'city_bin', R: 'city_bin' };
/* THE NATURAL EDGES (2026-11-13): what the land past each side is (three-renderer.js _hqBuildEdgeLand reads `terrain.edges`), and what
   stands on the city's outer line in front of it. North = the high side: steep mountains (they turn the north-west corner and run a way
   down the west side, and end in a headland over the bay in the north-east); west = tall forest on the hillside; south = flat desert;
   east = the bay (sea cliffs north of Bayside's beach). */
/* THE REAL LAND PAST THE EDGE (2026-11-15, mondo: "is the bad looking fake mountain weenie still there ... shouldn't these mountains replace that?"):
   the north side's land IS the Hollywood Hills room's own ground (three-renderer.js _hqEdgeLandFn `land`), shifted 21 m so its plot columns stand
   over the city's (its Canyon Road door over the city's mountain road at x 105, its Cove over the boardwalk's north end). */
/* THE HOLLYWOOD HILLS ARE PART OF THE CITY (2026-11-16): the Hills stand IN this room now (districts/N.js, `room.north`), so the north side has no
   `land` (the far copy of the Hills room's ground) any more. Past the ridge the old range stands at `back` 0.35, the low dry ridge it was behind the far copy. */
/* THE SOUTH IS SCRUB (2026-11-22, mondo: "the same for all edges of every map ... make them make more sense with whatever zones are around them"): the map has dry
   scrub south of the city (the Badlands Highway leaves over it in the rocky grass), the side stood as dead flat sand. `sheets` = the scrub wears the road's own sheet. */
const EDGES = { reach: 440, sheets: { scrub: 'grass_rocky' }, n: { kind: 'mountain', back: 0.35 }, w: { kind: 'forest', cap: { kind: 'mountain', at: 'n', len: 170 } }, s: { kind: 'scrub' }, e: { kind: 'coast' } };
const EDGE_STOP = { n: ['trees', 'wall:1.2'], w: ['trees', 'trees'], s: ['rail:guard', 'rail:cable_fence'], e: ['rail:parapet', 'rail:pipe'] };
const edgeN = {};
function boundaryPass(V) {
for (let L = 0; L <= N; L++) for (const horizontal of [true, false]) for (let k = 0; k < N; k++) {
    if (V.sh) seed = SEEDS.seg[V.i++];
    const line = L * N, PA = horizontal ? V.at(k, L - 1) : V.at(L - 1, k), PB = horizontal ? V.at(k, L) : V.at(L, k);
    if (V.skip(PA, PB, horizontal)) continue;
    const live = V.live(PA, PB, horizontal), T = q => { if (live) { const w = V.wc(q[0], q[1]); take(w[0], w[1]); } }, OCC = q => { if (!live) return false; const w = V.wc(q[0], q[1]); return occ.has(w[0] + ',' + w[1]); };
    const F = row => { if (live) features.push(V.out(row, PA || PB)); }, PR = (...rows) => { if (live) rows.forEach(r => props.push(V.out(r, PA || PB))); };
    const joined = !!(PA && PB && V.conn.has(PA.id + '|' + PB.id)), home = (PA && PB) ? (rnd() < 0.5 ? PA : PB) : (PA || PB), dd = D[home.d];
    const list = V.sh ? (joined ? LOW : HIGH)[home.d] : (joined ? LOW : HIGH)[home.d].filter(q => /^(rail|wall|hedge)/.test(q));   // (a line the move made: a fence, a wall or a hedge ON the line only, nothing stood on the band's squares, where a district's own pieces may stand)
    let first = pick(list), second = pick(list); if (second === first) second = list[(list.indexOf(first) + 1) % list.length];
    /* THE NATURAL EDGES: the city's outer line wears its side's own edge stop (EDGE_STOP), never a district's yard wall: you see the land
       past it. Bayside's own outer lines stay the district's (the beach is the Bayside thread's). */
    if (!(PA && PB) && home.d !== 'B') { const es = EDGE_STOP[horizontal ? (L === 0 ? 'n' : 's') : (L === 0 ? 'w' : 'e')]; first = es[0]; second = es[1]; }
    const A = c => horizontal ? [c, line - 1] : [line - 1, c], B = c => horizontal ? [c, line] : [line, c];
    const band = q => inCity(q[0], q[1]) && V.cell(q[0], q[1]) === '#';
    const runs = []; let run = null;
    for (let c = k * N; c <= k * N + N; c++) {
        const need = c < k * N + N && (band(A(c)) || band(B(c)));
        if (run && (!need || c - run.a >= 6)) { runs.push(run); run = null; }
        if (need) { if (!run) run = { a: c, b: c }; else run.b = c; }
    }
    runs.forEach((r, ri) => {
        const rec = (ri % 2 === 0) ? first : second, kind = rec.split(':')[0], arg = rec.split(':')[1];
        edgeN[kind] = (edgeN[kind] || 0) + 1;
        const lz = gx(line), a0 = gx(r.a), a1 = gx(r.b + 1);
        const seg = horizontal ? { x0: a0, z0: lz, x1: a1, z1: lz } : { x0: lz, z0: a0, x1: lz, z1: a1 };
        const onLine = kind === 'rail' || kind === 'wall' || kind === 'hedge';
        if (kind === 'rail') F(Object.assign({ k: 'rail' }, seg, { model: arg }));
        if (kind === 'wall') F(Object.assign({ k: 'wall' }, seg, { h: Number(arg), t: 0.3, key: dd.wall, tint: '#ffffff' }));
        if (kind === 'hedge') F(Object.assign({ k: 'wall' }, seg, { h: Number(arg), t: 0.9, key: 'leaves_3', tint: '#ffffff' }));
        for (let c = r.a; c <= r.b; c++) {
            const qa = A(c), qb = B(c), ba = band(qa), bb = band(qb), q = ba ? qa : qb, sideA = ba;
            if (ba) V.set(qa[0], qa[1], '.', live); if (bb) V.set(qb[0], qb[1], '.', live);
            const i = c - r.a, cxm = gc(q[0]), czm = gc(q[1]);
            /* toward the line from the square's middle, and the way a thing against the line faces (into its own plot) */
            const tl = sideA ? 1 : -1, inFace = horizontal ? (sideA ? 0 : 180) : (sideA ? 270 : 90), off = (kind === 'hedge' ? 0.2 : 0.29) * C * tl;   // THE PROP PASS: a bench's back a hand's width clear of the fence (0.36 touched it; a hedge is 0.9 m thick)
            if (onLine) {
                if (!V.sh) continue;
                if (i % 4 === 1 && BENCH[home.d] && kind !== 'hedge' ? true : (i % 4 === 1 && BENCH[home.d] && rnd() < 0.5)) { T(q); PR({ key: BENCH[home.d], x: r3(cxm + (horizontal ? 0 : off)), z: r3(czm + (horizontal ? off : 0)), face: inFace }); }
                else if (i % 4 === 3 && dd.trees.length && rnd() < dd.treeP * 1.6) { T(q); F({ k: 'tree', x: cxm, z: czm, kind: pick(dd.trees), h: r3(3.4 + rnd() * 0.8) }); count.trees++; }
                else if (i % 4 === 3 && BIN[home.d] && rnd() < 0.5) { T(q); PR({ key: BIN[home.d], x: r3(cxm + (horizontal ? 0.3 * C : off)), z: r3(czm + (horizontal ? off : 0.3 * C)), face: inFace }); }
                continue;
            }
            if (OCC(q)) continue; T(q);
            const along = horizontal ? 0 : 90;
            if (kind === 'planters') PR({ key: 'planter', x: cxm, z: czm, face: along });
            if (kind === 'trees') { F({ k: 'tree', x: cxm, z: czm, kind: pick(dd.trees.length ? dd.trees : ['palm_tree_none']) === 'palm_tree_none' ? 'tree_3' : pick(dd.trees.length ? dd.trees : ['tree_3']), h: r3(3.4 + ((q[0] * 7 + q[1] * 3) % 5) * 0.2) }); count.trees++; }
            if (kind === 'barricades') { if (i % 2 === 0) PR({ key: 'item_police_barricade', x: cxm, z: czm, face: along });
                else { const e = 0.5 * C * tl; PR({ key: 'traffic_cone', x: r3(cxm + (horizontal ? -0.25 * C : e)), z: r3(czm + (horizontal ? e : -0.25 * C)) }, { key: 'traffic_cone', x: r3(cxm + (horizontal ? 0.25 * C : e)), z: r3(czm + (horizontal ? e : 0.25 * C)) }); } }
            if (kind === 'dumpsters') PR(i % 2 === 0 ? { key: 'dumpster', x: cxm, z: czm, face: inFace } : { key: home.d === 'I' ? 'traffic_barrel' : 'psx_wooden_crate_1', x: cxm, z: czm, face: along });
        }
    });
}
}
boundaryPass(viewOf(true)); seed = SEEDS.end;
withDice2(() => boundaryPass(viewOf(false)));
/* THE ROADS JOIN AGAIN: a fence the home dice stood on a plot line is cut where a street now crosses that line (carriageway on both sides) */
{ let cutN = 0; const isR = (cx, cy) => inCity(cx, cy) && cellAt(cx, cy) === 'R';
  for (let i = features.length - 1; i >= 0; i--) { const f = features[i]; if ((f.k !== 'rail' && f.k !== 'wall') || f.ghost || f.x0 == null) continue;
    const vert = f.x0 === f.x1, hor = f.z0 === f.z1; if (vert === hor) continue;
    const line = Math.round(((vert ? f.x0 : f.z0) + HALF) / C); if (Math.abs(gx(line) - (vert ? f.x0 : f.z0)) > 0.01) continue;
    const a = Math.round((Math.min(vert ? f.z0 : f.x0, vert ? f.z1 : f.x1) + HALF) / C), b = Math.round((Math.max(vert ? f.z0 : f.x0, vert ? f.z1 : f.x1) + HALF) / C);
    const keep = []; let run = null, hit = false;
    for (let c = a; c < b; c++) { const road = vert ? (isR(line - 1, c) && isR(line, c)) : (isR(c, line - 1) && isR(c, line)); if (road) { hit = true; if (run) { keep.push(run); run = null; } } else { if (!run) run = [c, c + 1]; else run[1] = c + 1; } }
    if (run) keep.push(run); if (!hit) continue;
    features.splice(i, 1, ...keep.map(r => Object.assign({}, f, vert ? { z0: gx(r[0]), z1: gx(r[1]) } : { x0: gx(r[0]), x1: gx(r[1]) }))); cutN++; }
  count.fenceCut = cutN; }
/* THE DISTRICT MOVE · THE WAYS OUT (move.js `ways`): three streets now end on the city's outer line, each the start of a road to another
   zone that is not built yet (the Vatican, the Desert highway, the mountain road). Each is CLOSED: a fence across the opening on the line
   (iron for the Vatican's gate, a guard rail on the two roads), a ghost wall behind it, and on a road a row of police barricades, one centred
   on each road square just inside. The day the zone is built, its thread takes the row out and puts a door here. The two quay ways are open. */
(MOVE.ways || []).forEach(w => { if (w.quay) return; const p = plotOf[w.plot], hz = w.side === 'N' || w.side === 'S', line = hz ? (w.side === 'N' ? p.wy * N : (p.wy + 1) * N) : (w.side === 'W' ? p.wx * N : (p.wx + 1) * N);
    const inC = (w.side === 'N' || w.side === 'W') ? line : line - 1, base = (hz ? p.wx : p.wy) * N, open = [];
    for (let c = base; c < base + N; c++) { const ch = hz ? cellAt(c, inC) : cellAt(inC, c); if (ch === 'P' || ch === 'R') open.push([c, ch]); }
    if (!open.length) throw new Error('THE DISTRICT MOVE: the way out at ' + w.plot + ' ' + w.side + ' has no open square on the line');
    const a0 = gx(open[0][0]), a1 = gx(open[open.length - 1][0] + 1), lz = gx(line), off = (w.side === 'N' || w.side === 'W') ? 0.35 : -0.35;
    const seg = hz ? { x0: a0, z0: r3(lz + off), x1: a1, z1: r3(lz + off) } : { x0: r3(lz + off), z0: a0, x1: r3(lz + off), z1: a1 };
    /* `open: true` (THE DESERT ON PLOTS, 2026-11-15): the zone is built, so no fence, no ghost wall, no barricades; the door is a DOOR_HQ.links row (downtown_desert) standing at the printed place */
    if (w.open) { const roads = open.filter(q => q[1] === 'R'), use = roads.length ? roads : open; console.log('way out OPEN ' + w.plot + w.side + ' ' + w.name + ': ' + JSON.stringify({ mid: r3((gx(use[0][0]) + gx(use[use.length - 1][0] + 1)) / 2), line: lz, inside: gc(inC), squares: open.map(q => q[0] + q[1]).join(' ') })); count.ways = (count.ways || 0) + 1; return; }
    features.push(Object.assign({ k: 'rail', id: 'dc:way:' + w.plot + w.side }, seg, { model: w.look === 'iron' ? 'bars' : 'guard' }));
    features.push(Object.assign({ k: 'wall', id: 'dc:way:' + w.plot + w.side + ':ghost' }, seg, { h: 6, t: 0.3, key: 'urban:ConcreteStriped2a', ghost: true, rail: false }));
    if (w.look === 'road') open.forEach(q => { if (q[1] !== 'R') return; const m = gc(q[0]), n = gc(inC); props.push({ key: 'item_police_barricade', x: hz ? m : n, z: hz ? n : m, face: hz ? 0 : 90 }); });
    count.ways = (count.ways || 0) + 1; });
count.edges = edgeN;

/* ── THE FIRE ESCAPES: the plan's inside stairs, outside — a landing half way up and two ladders, at both ends of every roof route ── */
const rAdj = {}; PLAN.roofEdges.forEach(e => { (rAdj[e.a] = rAdj[e.a] || []).push(e.b); (rAdj[e.b] = rAdj[e.b] || []).push(e.a); });
const seenR = new Set(), escapeAt = [];
Object.keys(rAdj).sort().forEach(a => {
    if (seenR.has(a)) return;
    const comp = [], st = [a]; seenR.add(a);
    while (st.length) { const q = st.pop(); comp.push(q); rAdj[q].forEach(n => { if (!seenR.has(n)) { seenR.add(n); st.push(n); } }); }
    const ends = comp.filter(q => rAdj[q].length === 1);
    (ends.length >= 2 ? ends : [comp[0], comp[comp.length - 1]]).forEach(q => { if (!escapeAt.includes(q)) escapeAt.push(q); });
});
escapeAt.forEach(id => {
    const b = bById[id]; if (!b) return;
    const E = b.x + b.w / 2, W = b.x - b.w / 2, Sz = b.z + b.d2 / 2, Nz = b.z - b.d2 / 2, h2 = ROOF_H / 2;
    const tries = [];
    /* the square the landing stands on, and the one past it the ladder's foot is reached from (both open ground) */
    const open2 = (cx, cy) => inCity(cx, cy) && '.#P'.indexOf(cellAt(cx, cy)) >= 0;
    for (let i = 0; i < b.ch; i++) { if (open2(b.cx0 + b.cw + 1, b.cy0 + i)) tries.push(['E', b.cx0 + b.cw, b.cy0 + i]); if (open2(b.cx0 - 2, b.cy0 + i)) tries.push(['W', b.cx0 - 1, b.cy0 + i]); }
    for (let i = 0; i < b.cw; i++) { if (open2(b.cx0 + i, b.cy0 + b.ch + 1)) tries.push(['S', b.cx0 + i, b.cy0 + b.ch]); if (open2(b.cx0 + i, b.cy0 - 2)) tries.push(['N', b.cx0 + i, b.cy0 - 1]); }
    /* a yard square first, a walk square if the building has no yard beside it; never where a roof bridge lands */
    const nearBridge = (x, z) => features.some(f => f.k === 'bridge' && Math.hypot((f.x0 + f.x1) / 2 - x, (f.z0 + f.z1) / 2 - z) < 9);
    const own = (cx, cy) => cx >= b.cx0 && cx < b.cx0 + b.cw && cy >= b.cy0 && cy < b.cy0 + b.ch;
    const lone = (t) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cx = t[1] + dx, cy = t[2] + dy; if ('ID'.indexOf(cellAt(cx, cy)) >= 0 && !own(cx, cy)) return false; } return true; };   // no other building touches the landing's square (a ladder's foot within 0.3 m of a second roof climbs the wrong one)
    for (let i = tries.length - 1; i >= 0; i--) if (!lone(tries[i])) tries.splice(i, 1);
    const hit = tries.find(t => free(t[1], t[2], '.#') && !nearBridge(gc(t[1]), gc(t[2]))) || tries.find(t => free(t[1], t[2], '.#P') && !nearBridge(gc(t[1]), gc(t[2]))) || tries.find(t => free(t[1], t[2], '.#P'));
    if (!hit) { console.warn('no fire escape spot for', id); return; }
    const side = hit[0], xc = gc(hit[1]), zc = gc(hit[2]); take(hit[1], hit[2]);
    /* THE STEEL LANDING (2026-11-13, mondo: no raised terrain lump beside a ladder): the landing is a `landing` row, a steel platform the
       walker stands on (data.js hqTerrainLandings).
       THE FLUSH LANDING (2026-11-15, mondo: "They dont reach up all the way ... I should just be able to walk off the platform and on to
       the roof"): the platform was HALF WAY up (a second ladder went on to the roof). It is `flush` now: level with the roof behind it,
       ONE ladder from the yard up to it, and the walker steps straight off its back onto the roof (no second ladder: it would rise 0 m).
       `h` is only what a landing with no roof behind it keeps (its building became a walk-in). */
    if (side === 'E') features.push({ k: 'landing', x: r3(E + 0.85), z: zc, w: 1.7, d: 2.6, h: h2, back: 270, flush: true }, { k: 'climb', x: r3(E + 1.7), z: r3(zc + 0.6), face: 270, look: 'fireescape' });
    if (side === 'W') features.push({ k: 'landing', x: r3(W - 0.85), z: zc, w: 1.7, d: 2.6, h: h2, back: 90, flush: true }, { k: 'climb', x: r3(W - 1.7), z: r3(zc - 0.6), face: 90, look: 'fireescape' });
    if (side === 'S') features.push({ k: 'landing', x: xc, z: r3(Sz + 0.85), w: 2.6, d: 1.7, h: h2, back: 0, flush: true }, { k: 'climb', x: r3(xc - 0.6), z: r3(Sz + 1.7), face: 0, look: 'fireescape' });
    if (side === 'N') features.push({ k: 'landing', x: xc, z: r3(Nz - 0.85), w: 2.6, d: 1.7, h: h2, back: 180, flush: true }, { k: 'climb', x: r3(xc + 0.6), z: r3(Nz - 1.7), face: 180, look: 'fireescape' });
    count.escapes++;
});

/* ── THE LANDMARKS + THE DRESSING: models already in the game (MODEL_LIST.md §6), none on a walk square ── */
const byName = {}; PLAN.plots.forEach(p => { (byName[p.name] = byName[p.name] || []).push(p); });
/* put(plot, key, lx, ly, face, o): plot-local squares (0..12, a square's middle is n + 0.5); refuses a building / a taken square (a road only with o.road) */
const put = (p, key, lx, ly, face, o) => {
    o = o || {}; const cx = p.x * N + Math.floor(lx), cy = p.y * N + Math.floor(ly);
    if (!free(cx, cy, o.road ? '.#PR' : (o.walk ? '.#P' : '.#'))) { if (!o.quiet) console.warn('skip', key, p.id, p.name, lx, ly, cellAt(cx, cy)); return false; }
    take(cx, cy); if (o.span) o.span.forEach(q => take(cx + q[0], cy + q[1]));
    /* THE SQUARE'S MIDDLE (mondo 11-13): a unit stands on it. A thing that blocks (cover, a stall, a statue) stands ON the middle; a thing that
       does nothing in a fight (a bench, a bin, a cone, a pot) stands OFF it: against the building beside it, else toward its plot's edge */
    if (!o.road && !o.span && !o.keep) {
        if (DECOR.has(key)) {
            const fx = lx - Math.floor(lx), fy = ly - Math.floor(ly);
            if (Math.abs(fx - 0.5) < 0.3 && Math.abs(fy - 0.5) < 0.3) {
                const solid = (dx, dy) => 'ID'.indexOf(cellAt(cx + dx, cy + dy)) >= 0;
                if (solid(0, -1)) ly = Math.floor(ly) + 0.14; else if (solid(0, 1)) ly = Math.floor(ly) + 0.86; else if (solid(-1, 0)) lx = Math.floor(lx) + 0.14; else if (solid(1, 0)) lx = Math.floor(lx) + 0.86;
                else if (Math.abs(lx - 6) > Math.abs(ly - 6)) lx = Math.floor(lx) + (lx < 6 ? 0.14 : 0.86); else ly = Math.floor(ly) + (ly < 6 ? 0.14 : 0.86);
            }
        } else if (!/^car_|truck|bus$|rowboat|crane|lighthouse|tank$|fountain/.test(key)) { lx = Math.floor(lx) + 0.5; ly = Math.floor(ly) + 0.5; }
    }
    const row = { key, x: r3(-HALF + (p.x * N + lx) * C), z: r3(-HALF + (p.y * N + ly) * C) }; if (face != null) row.face = face; if (o.floor) row.floor = true;
    props.push(row); return true;
};
const DECOR = new Set(['city_bench', 'park_bench', 'city_bin', 'signpost', 'fire_hydrant', 'traffic_cone', 'cardboard_boxes', 'psx_planter_pot_mp_1_full', 'round_table', 'pool_umbrella', 'vending_machine']);
const at = (name, fn) => (byName[name] || []).forEach(fn);
const tree = (p, lx, ly, kind, h) => { lx = Math.floor(lx) + 0.5; ly = Math.floor(ly) + 0.5; const cx = p.x * N + Math.floor(lx), cy = p.y * N + Math.floor(ly); if (!free(cx, cy, '.#')) return; take(cx, cy); features.push({ k: 'tree', x: r3(-HALF + (p.x * N + lx) * C), z: r3(-HALF + (p.y * N + ly) * C), kind, h }); count.trees++; };
/* a park plot's unconnected band: a tree a square */
if (0) hedgeCells.forEach((q, i) => { const p = plotOf[pid(Math.floor(q[0] / N), Math.floor(q[1] / N))]; tree(p, q[0] % N + 0.5, q[1] % N + 0.5, ['tree_3', 'tree', 'tree_2', 'tree_4'][(q[0] + q[1] + i) % 4], 3.4 + ((q[0] * 7 + q[1] * 3) % 5) * 0.2); });
/* BAYSIDE, the opening: the response outside the mall (cop cars nose to tail down the response streets, barricades at the cordon, the ambulances at the medical staging).
   THE ROAD AUDIT (mondo 11-15): a parked car stands in the KERB lane (square 4.5 / 7.5 = 5.25 m off the street's middle); at 4.7..4.9 / 7.1..7.3 it stood on the line the traffic drives (3.5 m off). */
at('Police staging', p => { [[1.5, 4.5, 70], [3.5, 7.5, 250], [5.6, 4.5, 110], [7.6, 7.5, 290], [9.6, 4.5, 80], [10.6, 7.5, 265]].forEach(q => put(p, 'car_cop', q[0], q[1], q[2], { road: true }));
    [[2.5, 9.5], [5.5, 9.5], [8.5, 9.5]].forEach(q => put(p, 'item_police_barricade', q[0], q[1], 0)); put(p, 'car_cop', 9.5, 10.5, 90); put(p, 'car_cop', 2.5, 10.5, 270); });
at('Arrival court', p => { put(p, 'car_cop', 4.5, 2.5, 20, { road: true }); put(p, 'car_cop', 7.5, 8.5, 200, { road: true }); put(p, 'car_cop', 4.5, 9.6, 340, { road: true }); put(p, 'item_police_barricade', 9.5, 4.5, 0); put(p, 'item_police_barricade', 9.5, 7.5, 0); put(p, 'traffic_cone', 1.5, 5.5); put(p, 'traffic_cone', 2.5, 6.5); });
at('Cordon plaza', p => { [[1.5, 4.5], [3.5, 4.5], [8.5, 4.5], [10.5, 4.5], [1.5, 7.5], [3.5, 7.5], [8.5, 7.5], [10.5, 7.5]].forEach(q => put(p, 'item_police_barricade', q[0], q[1], 0));
    put(p, 'car_cop', 2.5, 2.5, 120); put(p, 'car_cop', 9.5, 2.5, 240); put(p, 'car_ambulance', 2.5, 9.5, 0); put(p, 'traffic_cone', 4.5, 8.5); put(p, 'traffic_cone', 7.5, 8.5); });
at('Medical staging', p => { put(p, 'car_ambulance', 2.5, 5.0, 90, { road: true }); put(p, 'car_ambulance', 5.5, 7.0, 270, { road: true }); put(p, 'fire_truck', 9.0, 5.0, 90, { road: true, span: [[1, 0]] }); put(p, 'car_ambulance', 3.5, 9.8, 60); put(p, 'carnival_tent', 7.5, 10.0, 0, { quiet: true }); put(p, 'car_cop', 2.5, 1.6, 100); });
at('Loading / parking', p => { put(p, 'car_truck', 2.5, 9.7, 90); put(p, 'car_suv', 4.3, 9.7, 80); put(p, 'car_cadillac', 8.5, 9.7, 100); put(p, 'car_cop', 3.5, 5.0, 95, { road: true }); put(p, 'car_cop', 8.5, 7.0, 275, { road: true }); put(p, 'car_taxi', 2.5, 1.6, 0); });
at('Boardwalk exit', p => { put(p, 'car_cop', 2.5, 5.0, 85, { road: true }); put(p, 'palm_tree', 9.5, 3.5); put(p, 'palm_tree', 9.5, 6.5); put(p, 'palm_tree', 1.5, 9.5); put(p, 'city_bench', 8.5, 9.8, 0); put(p, 'rowboat', 2.5, 10.2, 70); });
at('Marina lookout', p => { put(p, 'lighthouse', 9.8, 5.9, 0, { span: [[0, 1], [0, -1]] }); put(p, 'palm_tree', 9.5, 2.5); put(p, 'palm_tree', 9.5, 9.5); put(p, 'city_bench', 1.5, 2.5, 90); put(p, 'rowboat', 1.6, 9.5, 20); });
at('Street market', p => { put(p, 'hot_dog_stand', 1.5, 2.5, 90, { quiet: true }); put(p, 'pool_umbrella', 9.5, 1.5, 0, { quiet: true }); put(p, 'round_table', 10.5, 2.5, 0, { quiet: true }); put(p, 'cardboard_boxes', 1.5, 9.5, 30, { quiet: true }); });
/* the response streets round the mall: a cop car or two on every plot of them (the plan: "multiple blocks of police vehicles") */
['P08-08', 'P08-09', 'P09-11', 'P10-11', 'P11-11', 'P11-10', 'P11-09', 'P11-08'].forEach((id, i) => { const p = plotOf[id]; if (!p) return;
    const vert = p.cells[1][5] === 'R' && p.cells[10][5] === 'R';
    if (vert) { put(p, 'car_cop', 4.5, 1.5 + (i % 3), 10 + i * 7, { road: true, quiet: true }); put(p, 'car_cop', 7.5, 8.5 + (i % 2), 190 - i * 5, { road: true, quiet: true }); }
    else { put(p, 'car_cop', 1.5 + (i % 3), 4.5, 100 - i * 6, { road: true, quiet: true }); put(p, 'car_cop', 9.5 - (i % 2), 7.5, 280 + i * 5, { road: true, quiet: true }); } });
/* the hubs */
at('Hero plaza', p => { put(p, 'fountain', 5.5, 2.5, 0, { span: [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1]] }); put(p, 'city_bench', 2.5, 1.5, 180); put(p, 'city_bench', 8.5, 1.5, 180); put(p, 'planter', 1.5, 3.5); put(p, 'planter', 10.5, 3.5); put(p, 'hot_dog_stand', 2.5, 8.5, 90); put(p, 'city_bench', 8.5, 9.5, 0); tree(p, 1.5, 9.5, 'tree_3', 3.8); tree(p, 10.5, 9.5, 'tree_3', 3.8); });
at('Civic plaza', p => { put(p, 'fountain', 2.5, 1.9, 0, { span: [[1, 0], [-1, 0]] }); put(p, 'angel_statue', 8.5, 1.9, 180); put(p, 'city_bench', 4.6, 10.4, 0); put(p, 'city_bench', 9.5, 10.2, 0); put(p, 'planter', 1.5, 9.5); put(p, 'planter', 10.5, 9.5); });
at('Memorial walk', p => { put(p, 'angel_statue', 9.0, 5.9, 270, { span: [[0, 1]] }); put(p, 'planter', 8.5, 4.5); put(p, 'planter', 8.5, 7.5); put(p, 'city_bench', 2.5, 2.5, 90); put(p, 'city_bench', 2.5, 8.5, 90); tree(p, 1.5, 1.5, 'tree_3', 3.6); tree(p, 10.5, 1.5, 'tree_3', 3.6); tree(p, 1.5, 10.5, 'tree_3', 3.6); tree(p, 10.5, 10.5, 'tree_3', 3.6); });
at('Transit square', p => { put(p, 'bus_shelter', 2.5, 8.2, 0); put(p, 'bus_shelter', 8.5, 8.2, 0); put(p, 'school_bus', 5.5, 9.8, 90, { span: [[1, 0], [-1, 0]] }); });   // the metro entrance + the bus terminal's roof: districts/C.js
at('Transit court', p => { put(p, 'bus_shelter', 1.5, 1.5, 90, { quiet: true }); });
at('Bus stop court', p => { put(p, 'bus_shelter', 1.5, 9.5, 90, { quiet: true }); put(p, 'city_bench', 10.5, 1.5, 270, { quiet: true }); });
at('Taxi rank', p => { put(p, 'car_taxi', 1.6, 1.5, 0); put(p, 'car_taxi', 10.4, 1.5, 0); put(p, 'car_taxi', 1.6, 10.2, 180); put(p, 'car_taxi', 10.4, 10.2, 180); });
at('Taxi court', p => { put(p, 'car_taxi', 1.6, 1.5, 0, { quiet: true }); put(p, 'car_taxi', 1.6, 9.5, 0, { quiet: true }); });
/* the parks and the courts */
[['Park west', 0], ['Park east', 1], ['Campus green', 2]].forEach(a => at(a[0], p => { [[1.5, 1.5], [3.5, 3.5], [8.5, 1.5], [10.5, 3.5], [1.5, 8.5], [3.5, 10.5], [10.5, 10.5], [8.5, 8.5]].forEach((q, i) => tree(p, q[0], q[1], ['tree_3', 'tree', 'tree_2', 'tree_4'][(i + a[1]) % 4], 3.6 + (i % 3) * 0.4));
    put(p, 'park_bench', 4.5, 2.5, 90, { quiet: true }); put(p, 'park_bench', 7.5, 8.5, 270, { quiet: true }); if (a[1] === 1) put(p, 'fountain', 9.0, 5.0, 0, { quiet: true }); }));
at('Practice court', p => { put(p, 'field_goal_post', 2.5, 1.5, 180); put(p, 'field_goal_post', 2.5, 10.5, 0); put(p, 'field_goal_post', 8.5, 1.5, 180); put(p, 'field_goal_post', 8.5, 10.5, 0); put(p, 'park_bench', 1.5, 5.5, 90); put(p, 'park_bench', 10.5, 5.5, 270); });
at('Street court', p => { put(p, 'quarter_pipe', 1.5, 2.5, 90); put(p, 'quarter_pipe', 1.5, 8.5, 90); put(p, 'city_bench', 10.5, 2.5, 270); put(p, 'vending_machine', 10.5, 9.5, 270); });
at('Event square', p => { put(p, 'ticket_booth', 1.5, 1.5, 180, { quiet: true }); put(p, 'popcorn_cart', 10.5, 1.5, 180, { quiet: true }); });
at('Vendor stalls', p => { put(p, 'hot_dog_stand', 1.5, 1.5, 180, { quiet: true }); put(p, 'popcorn_cart', 10.5, 1.5, 180, { quiet: true }); put(p, 'pool_umbrella', 1.5, 10.5, 0, { quiet: true }); });
at('Park gate', p => { tree(p, 1.5, 10.2, 'tree_3', 3.8); tree(p, 4.5, 10.2, 'tree', 3.6); tree(p, 7.5, 10.2, 'tree_3', 3.8); tree(p, 10.5, 10.2, 'tree_2', 3.6); put(p, 'park_bench', 2.5, 1.6, 180); put(p, 'park_bench', 9.5, 1.6, 180); });
at('Canal walk', p => { tree(p, 1.5, 2.5, 'tree_3', 3.6); tree(p, 3.5, 5.5, 'tree', 3.6); tree(p, 2.5, 9.5, 'tree_3', 3.8); tree(p, 9.5, 9.5, 'tree_2', 3.6); put(p, 'park_bench', 8.5, 2.5, 270); put(p, 'park_bench', 6.5, 8.5, 0); });
/* the civic and the working plots */
at('Fire Station', p => { put(p, 'fire_truck', 4.71, 10.75, 180, { quiet: true, walk: true }); });   // nosing out of the middle engine bay (districts/C.js)
at('Police desk', p => { put(p, 'car_cop', 4.6, 2.75, 20, { quiet: true, walk: true }); put(p, 'car_cop', 4.65, 6.95, 165, { quiet: true, walk: true }); });   // either side of the precinct's entrance
at('Military offices', p => { put(p, 'military_tank', 2.7, 9.7, 0, { quiet: true, walk: true }); });
at('Dock edge', p => { put(p, 'babel_crane', 2.5, 2.5, 90, { span: [[0, 1], [1, 0], [1, 1]] }); put(p, 'babel_crane', 2.5, 8.5, 90, { span: [[0, 1], [1, 0], [1, 1]] }); put(p, 'iso_tank', 8.5, 9.5, 0); put(p, 'iso_tank', 9.5, 8.5, 90); put(p, 'traffic_barrel', 8.5, 2.5); put(p, 'traffic_barrel', 9.3, 3.2); put(p, 'cardboard_boxes', 5.5, 9.5, 20); });
at('Hangar apron', p => { put(p, 'iso_tank', 1.5, 1.5, 0, { quiet: true }); put(p, 'traffic_barrel', 1.5, 10.5, 0, { quiet: true }); put(p, 'traffic_cone', 10.5, 10.5, 0, { quiet: true }); });
at('Observatory', p => { put(p, 'telescope', 10.5, 10.5, 200, { quiet: true, walk: true }); });

/* THE PLOTS' DRESSING, by district: every building's door is flanked (planters centred on the yard squares either side of the step; pots against
   the wall where the step is pavement), and a service district's first building has its dumpster on a yard square against a wall with no door */
const FLANK = { C: 'planter', F: 'planter', H: 'planter', U: 'planter', S: 'planter', B: 'planter', R: 'pot', E: 'bin', I: 'barrel' };
PLAN.plots.forEach(p => {
    p.buildings.forEach((b, bi) => {
        const dr = (b.doors || [])[0]; if (!dr) return;
        const fl = (dr.side === 'N' || dr.side === 'S') ? [[dr.ox - 1, dr.oy], [dr.ox + 1, dr.oy]] : [[dr.ox, dr.oy - 1], [dr.ox, dr.oy + 1]];
        fl.forEach((q, qi) => {
            if (q[0] < 0 || q[1] < 0 || q[0] >= N || q[1] >= N) return; const ch = p.cells[q[1]][q[0]], kind = FLANK[p.d];
            if (ch === '.' && kind === 'planter') put(p, 'planter', q[0] + 0.5, q[1] + 0.5, (dr.side === 'N' || dr.side === 'S') ? 0 : 90, { quiet: true });
            else if (ch === '.' && kind === 'barrel') { if (qi === 0) put(p, 'traffic_barrel', q[0] + 0.5, q[1] + 0.5, 0, { quiet: true }); }
            else if ((ch === '.' || ch === 'P') && kind !== 'barrel') put(p, kind === 'bin' ? (qi === 0 ? 'city_bin' : 'psx_planter_pot_mp_1_full') : 'psx_planter_pot_mp_1_full', q[0] + 0.5, q[1] + 0.5, 0, { quiet: true, walk: true });
        });
        /* THE VENDING MACHINES (mondo 11-13): two squares along the wall from the door, backs to the wall, facing out: a pair at every door of
           the entertainment district, one at the first door of a civic / university / sports / plaza / bayside plot */
        if ('E'.indexOf(p.d) >= 0 || (bi === 0 && 'CUSHB'.indexOf(p.d) >= 0)) {
            const vs = (dr.side === 'N' || dr.side === 'S') ? [[dr.ox + 2, dr.oy], [dr.ox - 2, dr.oy]] : [[dr.ox, dr.oy + 2], [dr.ox, dr.oy - 2]];
            let n = 0;
            for (const q of vs) { if (n >= (p.d === 'E' && bi === 0 ? 2 : 1)) break; if (q[0] < 0 || q[1] < 0 || q[0] >= N || q[1] >= N) continue;
                const wallBehind = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[dr.side];
                if ('I'.indexOf(cellAt(p.x * N + q[0] + wallBehind[0], p.y * N + q[1] + wallBehind[1])) < 0) continue;
                if (put(p, 'vending_machine', q[0] + 0.5, q[1] + 0.5, { N: 0, S: 180, W: 270, E: 90 }[dr.side], { quiet: true, walk: true })) { n++; count.vending = (count.vending || 0) + 1; } }
        }
        if (bi === 0 && 'REIB'.indexOf(p.d) >= 0) {
            const sides = [['N', 0, -1], ['S', 0, 1], ['W', -1, 0], ['E', 1, 0]].filter(sd => !(b.doors || []).some(d => d.side === sd[0]));
            for (const sd of sides) { const lx = sd[1] ? (sd[1] < 0 ? b.x - 1 : b.x + b.w) : b.x + Math.floor(b.w / 2), ly = sd[2] ? (sd[2] < 0 ? b.y - 1 : b.y + b.h) : b.y + Math.floor(b.h / 2);
                if (lx < 0 || ly < 0 || lx >= N || ly >= N || p.cells[ly][lx] !== '.') continue;
                if (put(p, 'dumpster', lx + 0.5, ly + 0.5, { N: 180, S: 0, W: 90, E: 270 }[sd[0]], { quiet: true })) break; }
        }
    });
    if (p.d === 'B') [[1.5, 1.5], [10.5, 10.5]].forEach(q => put(p, 'palm_tree', q[0], q[1], null, { quiet: true }));
});
/* THE KERBS (mondo 11-13: "so many street lamps ... What about fire hydrants? Vending machines? Bus stations?"), one rule for every street,
   counted on each plot's own twelve squares so every block reads the same:
   - THE STREET LAMPS stand on the kerb, ON THE LINE BETWEEN TWO SQUARES (never on a square's middle), head over the road: the +side kerb on
     lines 2 and 8, the other kerb on lines 5 and 11 (a lamp every 21 m a side, staggered across the street)
   - a FIRE HYDRANT on square 2 of the +side kerb, a signpost on square 2 of the other, a bin on square 8 of both, at the square's road edge
   - a BUS STOP (the shelter, centred on its walk square, open to the road) on squares 4-6 of one kerb of every other road plot */
let kerbN = 0; const lamps = [], busAt = new Set(); count.bus = 0; count.hydrants = 0;
const kerbSides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const isKerb = (cx, cy, sd) => cellAt(cx, cy) === 'P' && cellAt(cx + sd[0], cy + sd[1]) === 'R';
const lampAdd = (x, z, nx, nz) => { if (lamps.some(l => Math.hypot(l.x - x, l.z - z) < 3)) return; lamps.push({ x: r3(x), z: r3(z), nx, nz }); };
/* the bus stops first (they take three squares) */
PLAN.plots.forEach(p => {
    if ((p.x + p.y * 2) % 2) return;
    for (const sd of kerbSides) {
        let done = false;
        for (let t = 0; t < N && !done; t++) {
            const run = [4, 5, 6].map(a => sd[0] ? [p.x * N + t, p.y * N + a] : [p.x * N + a, p.y * N + t]);
            if (!run.every(c => isKerb(c[0], c[1], sd) && !occ.has(c[0] + ',' + c[1]))) continue;
            run.forEach(c => { take(c[0], c[1]); busAt.add(c[0] + ',' + c[1]); });
            props.push({ key: 'bus_shelter', x: r3(gc(run[1][0])), z: r3(gc(run[1][1])), face: sd[0] > 0 ? 90 : sd[0] < 0 ? 270 : sd[1] > 0 ? 180 : 0 });
            count.bus++; done = true;
        }
        if (done) break;
    }
});
/* THE BUS LINE (THE CITY TRAFFIC, mondo 11-13: "Bus sections placed in each district with a bus route"): Bus Line 1 has one named stop in
   every district, on a plot its route drives through. A stop uses the shelter the rule above already stood on that plot's kerb; a plot
   with none gets one where three kerb squares in a row are free, nearest the plot's middle, without moving a lamp, a hydrant or a bin. Each stop: the point on the road's middle where the bus
   waits, a stop sign pole on the kerb two squares along from the shelter and one on the kerb across the road (poles at the square's road
   edge, never on a square's middle). The ninth stop is the line's end at the police line (THE TRAFFIC below turns the bus round there). */
/* THE DISTRICT MOVE (2026-11-15): the move cut the street net in four (see THE TRAFFIC), so the stops are by plot NAME (its id), on whichever
   line drives through it: Civic, Financial (line 3) · University, Hero Plaza (line 1) · Entertainment (line 2) · Southside, Sports + Culture (line 4).
   Bayside's stop is line 1's end at the police line. Industrial has no bus (its one street is the port's). */
const BUS_LINE = ['P05-01', 'P08-02', 'P03-05', 'P06-07', 'P08-05', 'P03-02', 'P05-11'];
const BUS_END = { x: 7.4, y: 7, back: 12 };   // the turn-round at the cross street's east end (the police line), in plots; the bus waits `back` m after it
const busStops = []; count.busNew = 0;
const cellOf = v => Math.floor((v + HALF) / C);
const shFace = sd => sd[0] > 0 ? 90 : sd[0] < 0 ? 270 : sd[1] > 0 ? 180 : 0;
BUS_LINE.forEach(id => {
    const p = plotOf[id]; let sh = null;
    props.forEach(q => { if (sh || q.key !== 'bus_shelter') return; const cx = cellOf(q.x), cy = cellOf(q.z); if (Math.floor(cx / N) !== p.x || Math.floor(cy / N) !== p.y) return;
        const sd = kerbSides.find(k => isKerb(cx, cy, k)); if (sd) sh = { cx, cy, sd }; });
    if (!sh) {
        let best = null;
        for (const sd of kerbSides) for (let t = 0; t < N; t++) for (let a = 1; a <= 8; a++) {
            const run = [a, a + 1, a + 2].map(k => sd[0] ? [p.x * N + t, p.y * N + k] : [p.x * N + k, p.y * N + t]);
            if (!run.every(c => isKerb(c[0], c[1], sd) && !occ.has(c[0] + ',' + c[1]))) continue;
            /* nothing the kerb rule stands moves for it: the shelter fills its middle square only, so that square is never a hydrant's, a
               signpost's or a bin's (2 and 8) nor one beside a lamp's line (the + kerb's 2 and 8, the other's 5 and 11) */
            const mid = a + 1, plus = sd[0] > 0 || sd[1] > 0, clash = mid === 2 || mid === 8 || (plus ? [1, 7] : [4, 5, 10, 11]).includes(mid);
            const score = Math.abs(a - 4) + (clash ? 100 : 0); if (!best || score < best.score) best = { run, sd, score };
        }
        if (!best) { console.warn('no free kerb for a bus stop on', id, p.name); return; }
        if (best.score >= 100) console.warn('a bus stop moves kerb furniture on', id, p.name);
        { const c = best.run[1]; take(c[0], c[1]); busAt.add(c[0] + ',' + c[1]); }
        props.push({ key: 'bus_shelter', x: r3(gc(best.run[1][0])), z: r3(gc(best.run[1][1])), face: shFace(best.sd) });
        count.bus++; count.busNew++;
        sh = { cx: best.run[1][0], cy: best.run[1][1], sd: best.sd };
    }
    const sd = sh.sd, al = sd[0] ? [0, 1] : [1, 0], signs = [];
    const pole = (cx, cy, k) => ({ x: r3(gc(cx) + k[0] * 0.36 * C), z: r3(gc(cy) + k[1] * 0.36 * C), ns: !!sd[0] });
    for (const k of [2, -2]) { const cx = sh.cx + al[0] * k, cy = sh.cy + al[1] * k; if (isKerb(cx, cy, sd) && !busAt.has(cx + ',' + cy)) { signs.push(pole(cx, cy, sd)); break; } }
    { const cx = sh.cx + sd[0] * 5, cy = sh.cy + sd[1] * 5, op = [-sd[0], -sd[1]]; if (isKerb(cx, cy, op) && !busAt.has(cx + ',' + cy)) signs.push(pole(cx, cy, op)); }
    busStops.push({ x: r3(sd[0] ? gc(sh.cx) + sd[0] * 2.5 * C : gc(sh.cx)), z: r3(sd[0] ? gc(sh.cy) : gc(sh.cy) + sd[1] * 2.5 * C), name: D[p.d].label, signs });
});
{ const ex = r3(-HALF + (BUS_END.x + 0.5) * PL - BUS_END.back), ez = r3(-HALF + (BUS_END.y + 0.5) * PL), cx = cellOf(ex), cy = cellOf(ez) - 3, signs = [];
  if (isKerb(cx, cy, [0, 1])) signs.push({ x: r3(gc(cx)), z: r3(gc(cy) + 0.36 * C), ns: false }); else console.warn('no kerb for the end stop sign');
  /* THE BUS LINES (2026-11-30, mondo: "make an actual bus route that the busses take"): the gate is no longer line 2's end (the line runs on
     up the Entertainment avenue). Its one sign stands on the north kerb, so it is the WESTBOUND stop only (`way` = the heading it serves;
     Hero Plaza, 48 m west, serves both ways). */
  busStops.push({ x: ex, z: ez, name: 'BAYSIDE GATE', way: [-1, 0], signs }); }
/* a line's last stop is called at once a lap (`end`: the bus turns round just past it and would stand at it twice within a minute) */
['CIVIC CENTER', 'SPORTS + CULTURE', 'ENTERTAINMENT'].forEach(n => { const b = busStops.find(q => q.name === n); if (b) b.end = true; else console.warn('no bus stop named', n); });
count.busStops = busStops.length;
for (let cy = 0; cy < 144; cy++) for (let cx = 0; cx < 144; cx++) {
    if (cellAt(cx, cy) !== 'P') continue;
    kerbSides.forEach(sd => {
        if (!isKerb(cx, cy, sd)) return;
        const plus = sd[0] > 0 || sd[1] > 0, along = (sd[0] ? cy : cx), a = along % N;
        /* the lamp on the line before this square */
        if (a === (plus ? 2 : 5) || a === (plus ? 8 : 11)) {
            const px = sd[0] ? cx : cx - 1, py = sd[0] ? cy - 1 : cy;
            if (isKerb(px, py, sd) && !busAt.has(cx + ',' + cy) && !busAt.has(px + ',' + py))
                lampAdd(sd[0] ? gc(cx) + sd[0] * 0.4 * C : gc(cx) - C / 2, sd[0] ? gc(cy) - C / 2 : gc(cy) + sd[1] * 0.4 * C, -sd[0], -sd[1]);
        }
    });
    if (occ.has(cx + ',' + cy)) continue;
    const sd = kerbSides.find(q => isKerb(cx, cy, q)); if (!sd) continue;
    if (cellAt(cx + 1, cy) === 'P' && cellAt(cx - 1, cy) === 'P' && cellAt(cx, cy + 1) === 'P' && cellAt(cx, cy - 1) === 'P') continue;
    const plus = sd[0] > 0 || sd[1] > 0, a = (sd[0] ? cy : cx) % N;
    /* THE PROP PASS (mondo 11-13): the kerb's sign is a real road sign turned to its lane's traffic (was a wooden country signpost); the kerb's bin is the green subway bin */
    const key = a === 2 ? (plus ? 'fire_hydrant' : 'signpost') : a === 8 ? 'metro_bin' : null; if (!key) continue;
    kerbN++; if (key === 'fire_hydrant') count.hydrants++;
    take(cx, cy);
    if (key === 'signpost') { const sg = PROPS.kerbSign(sd, cx, cy, ['P03-00', 'P00-07', 'P03-04', 'P08-03', 'P07-11'].includes(plotAtCell(cx, cy).id)); props.push({ key: sg.key, x: r3(gc(cx) + sd[0] * 0.4 * C), z: r3(gc(cy) + sd[1] * 0.4 * C), face: sg.face, h: sg.h }); count.signs = (count.signs || 0) + 1; }
    else props.push({ key, x: r3(gc(cx) + sd[0] * (key === 'metro_bin' ? 0.36 : 0.4) * C), z: r3(gc(cy) + sd[1] * (key === 'metro_bin' ? 0.36 : 0.4) * C), face: sd[0] > 0 ? 90 : sd[0] < 0 ? 270 : sd[1] > 0 ? 180 : 0 });
}
/* a plot with no street (a plaza, a park, a court): a lamp where four open squares meet, at the plot's quarter points, head to the middle */
PLAN.plots.forEach(p => {
    if (p.cells.some(r => r.indexOf('R') >= 0)) return;
    [[3, 3], [9, 3], [3, 9], [9, 9]].forEach(q => {
        const cx = p.x * N + q[0], cy = p.y * N + q[1];
        if (![[0, 0], [-1, 0], [0, -1], [-1, -1]].every(d => '.P'.indexOf(cellAt(cx + d[0], cy + d[1])) >= 0)) return;
        lampAdd(gc(cx) - C / 2, gc(cy) - C / 2, q[0] < 6 ? -0.71 : 0.71, q[1] < 6 ? -0.71 : 0.71);
    });
});
count.lamps = lamps.length;

/* ── THE GROUND: a sheet per square (0 the asphalt, 1 pavement, 2 grass, 3 yard concrete) ── */
const NXP = 144 + ROOM.east, paint = new Uint8Array(NXP * 144);
for (let cy = 0; cy < 144; cy++) for (let cx = 0; cx < NXP; cx++) {
    const own = paintExt.get(cx + ',' + cy);
    if (own != null) { paint[cy * NXP + cx] = own; continue; }
    if (cx >= 144) continue;   // past the plots: the room's own floor unless a district painted it
    const ch = cellAt(cx, cy), dd = D[plotOf[pid(Math.floor(cx / N), Math.floor(cy / N))].d];
    paint[cy * NXP + cx] = ch === 'R' ? 0 : (ch === 'P' || ch === 'D') ? 1 : ch === 'I' ? 3 : dd.yard;
}
/* THE CLOSING WALLS REACH OVER EVERY ROOF (2026-11-22, the soft-lock hunt): 8 m high, the south one's top stood 0.69 m over Southside's ground (level 4): the walker
   jumped onto it, walked the city's whole south line on an invisible wall and dropped into the sunk strip behind it, 90,000 m2 with no way back. 60 m: no top to stand on. */
if (ROOM.north) lateRows.push({ k: 'wall', x0: r3(-HALF - 0.4), z0: r3(HALF + 0.4), x1: r3(HALF + ROOM.east * C), z1: r3(HALF + 0.4), h: 60, t: 0.4, key: 'urban:ConcreteStriped2a', ghost: true, rail: false });   // the south strip the centred shell adds: closed on the city's old edge
if (ROOM.east) lateRows.push({ k: 'wall', x0: r3(-HALF - 0.4), z0: r3(-HALF - ROOM.north * C), x1: r3(-HALF - 0.4), z1: HALF, h: 60, t: 0.4, key: 'urban:ConcreteStriped2a', ghost: true, rail: false });   // the west strip the centred shell adds: closed on the city's old edge
const b64 = Buffer.from(paint).toString('base64');

/* ── THE STREETS: the plan's road connections, joined into straight runs through the plot centres ── */
const pc = (p) => [r3(-HALF + (p.x + 0.5) * PL), r3(-HALF + (p.y + 0.5) * PL)];
const roadAdj = {}; PLAN.groundEdges.filter(e => e.type === 'road').forEach(e => { (roadAdj[e.a] = roadAdj[e.a] || []).push(e.b); (roadAdj[e.b] = roadAdj[e.b] || []).push(e.a); });
const streets = [], usedSeg = new Set();
const segKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
Object.keys(roadAdj).sort().forEach(a => {
    roadAdj[a].forEach(b => {
        if (usedSeg.has(segKey(a, b))) return;
        /* walk the straight line through a → b both ways */
        const pa = plotOf[a], pb = plotOf[b], dx = Math.sign(pb.x - pa.x), dy = Math.sign(pb.y - pa.y);
        let s = pa, e = pb;
        for (;;) { const nx = pid(s.x - dx, s.y - dy); if (roadAdj[s.id] && roadAdj[s.id].includes(nx)) s = plotOf[nx]; else break; }
        for (;;) { const nx = pid(e.x + dx, e.y + dy); if (roadAdj[e.id] && roadAdj[e.id].includes(nx)) e = plotOf[nx]; else break; }
        for (let q = s; q.id !== e.id;) { const nx = plotOf[pid(q.x + dx, q.y + dy)]; usedSeg.add(segKey(q.id, nx.id)); q = nx; }
        streets.push({ pts: [pc(s), pc(e)], w: 4 * C });
    });
});
/* THE ROADS JOIN AGAIN: the links that are not a straight run through plot centres (move.js `streets`: square lines, a width in squares) */
(MOVE.streets || []).forEach(q => streets.push({ pts: q.pts.map(c => [gx(c[0]), gx(c[1])]), w: q.w * C }));

/* ── THE TRAFFIC (THE CITY TRAFFIC, mondo 11-13: "traffic lights and intersections planned out for actual traffic and car routes"; his OK on
   the plan 17:33). Sixteen vehicles; every route keeps to the right (lane 3.5 m off the road's middle) and none enters the police streets
   round the mall (x = 8 south of the cross street, the south street east of x = 8, x = 11):
   - THE RING both ways (west avenue, north street, east avenue, cross street), three cars each
   - THE WEST AVENUE RUN: the avenue's north end (it stops at the boxing gym) to the cross street's west end (the campus gate) and back,
     turning round at both ends (the plan has no road out of the city), four cars
   - THE FREIGHT RUN: the campus gate, down the west avenue through Industrial, along the south street to the police line and back, two trucks
   - THE STRIP TAXIS: the cross street's east end, turning round short of the east avenue and at the far corner, two taxis
   - BUS LINE 1, one bus each way: the police line (Bayside Gate), the south street, up the west avenue, round the ring, back down
   THE SIGNALS: lights at the three big junctions (a mast for every arm), and the T at the police staging blinking red.
   three-renderer.js _hqBuildSignals / _hqBuildBusStops / _hqBuildTraffic read the three rows. ── */
const ctr = (x, y) => pc({ x, y });
/* THE ROADS JOIN AGAIN (2026-11-15, mondo: "why ... would i want roads and a traffic system and cars if you arent gonna connect the roads"):
   ONE street net again. The district move had left four; two links were cut (move.js: the lane under the Permit offices, the lane past the
   Boxing gym) and Bayside's streets carry cars now. The streets, by square line (L = gx):
     THE WEST AVENUE    x L42: the Permit lane (z L47) south over the cross street, the gym lane (x L44, z L96..L101), on to the south street
     THE CIVIC STREET   z L18: the Vatican gate east to the Financial avenue (x L54), which runs south to the Permit lane
     THE CROSS STREET   z L90: the campus gate to the coast road, the whole city wide
     THE SOUTH STREET   z L138: the west avenue (the highway leaves south from here) east under Sports + Culture
     THE EAST RING      the cross street, the coast road (x L138), the strip (z L42), the Entertainment avenue (x L102): round Bayside
     THE COAST ROAD     x L138 on south through the port
   Twenty vehicles. Bus line 1 = the west side (Sports + Culture, Southside, University, Financial, Civic); line 2 = the cross street and
   the east ring (Hero Plaza, Bayside, Entertainment). */
const busEnd = ctr(BUS_END.x, BUS_END.y);
const L = (a, b) => [gx(a), gx(b)];
const GYM = [L(42, 91.5), L(44, 96), L(44, 101), L(42, 104.5)];   // the gym lane's bend, north to south
const WEST = [L(4, 18), L(54, 18), L(54, 47), L(42, 47), L(42, 90)].concat(GYM, [L(42, 138), L(92, 138)]);   // the Vatican gate ... the south street's east end
const back = pts => pts.concat(pts.slice(1, -1).reverse());   // there and back along the same streets (the car turns round at each end)
const RING = [L(102, 90), L(138, 90), L(138, 42), L(102, 42)];
const TRAFFIC = [
    { pts: back(WEST), loop: true, n: 4, speed: 4.0, lane: 3.5, kinds: ['suv', 'cadillac', 'copcar', 'suv'] },
    { pts: back([L(6, 90), L(138, 90)]), loop: true, n: 3, speed: 4.2, lane: 3.5, kinds: ['suv', 'taxi', 'cadillac'] },
    { pts: RING, loop: true, n: 3, speed: 4.0, lane: 3.5, kinds: ['taxi', 'suv', 'taxi'] },
    { pts: RING.slice().reverse(), loop: true, n: 3, speed: 4.0, lane: 3.5, kinds: ['cadillac', 'taxi', 'suv'] },
    /* THE CANYON RUN (2026-11-16, mondo: "definitely add traffic"): the Hills are in the room, so this run no longer turns round at the mountain road's gate. It goes on
       up the mountain road, west along the canyon road and up the Canyon Road to the foot of the letters (the Hills' own squares: row -3 = the canyon road, column 90 = the
       Canyon Road, row -24 = its top; districts/N.js `streets`), and back down to the highway's gate. Three cars now, one a taxi. */
    { pts: back([L(90, -24), L(90, -3), L(102, -3), L(102, 90), L(42, 90)].concat(GYM, [L(42, 138)])), loop: true, n: 3, speed: 4.0, lane: 3.5, kinds: ['cadillac', 'suv', 'taxi'] },   // the letters' slope to the highway's gate
    { pts: back([L(138, 133), L(138, 90), L(6, 90)]), loop: true, n: 2, speed: 3.4, lane: 3.5, kinds: ['truck', 'truck'] },   // the port's trucks, out along the cross street
    /* THE BUS LINES (2026-11-30, mondo: "the bus ... i should be able to ride it. If there are bus stops in the city then make an actual bus route
       that the busses take"): two lines, two buses each, one starting from either end (so a stop sees a bus about every two minutes), every
       one of the eight stops on a line. `line` = the number the bus wears in its prompt and its stop calls (three-renderer.js THE BUS RIDE).
         LINE 1, the west side: Sports + Culture, Southside, University, Financial, Civic Center (the south street, the west avenue, the
                 Permit lane, the Financial avenue, the Civic street; it crosses line 2 at the avenue's lights).
         LINE 2, across town: the campus gate, Hero Plaza, Bayside Gate (westbound), then north up the Entertainment avenue to the
                 Entertainment stop (was: east along the strip, which has no stop, and the Entertainment stop had no bus). */
    { pts: back(WEST.slice().reverse()), loop: true, n: 1, speed: 4.6, lane: 3.5, kinds: ['citybus'], bus: true, line: 1 },
    { pts: back(WEST), loop: true, n: 1, speed: 4.6, lane: 3.5, kinds: ['citybus'], bus: true, line: 1 },
    { pts: back([L(6, 90), L(102, 90), L(102, 10)]), loop: true, n: 1, speed: 4.6, lane: 3.5, kinds: ['citybus'], bus: true, line: 2 },
    { pts: back([L(102, 10), L(102, 90), L(6, 90)]), loop: true, n: 1, speed: 4.6, lane: 3.5, kinds: ['citybus'], bus: true, line: 2 },
];
/* THE NARROW LANES (THE ROAD AUDIT, mondo 11-15): the Permit lane and the gym lane are TWO squares wide (7 m), the avenues four. A car keeps
   `lane` (3.5 m) off its route's line, so on those two lanes it drove with its middle on the kerb line, half in the Boxing gym's wall and the
   Permit offices' rooms. A route that uses one names it in `narrow` ([x0, z0, x1, z1]); three-renderer.js _hqLaneAt eases the car in to 1.75 m
   off the line there. */
const NARROW = [[L(42, 47), L(54, 47)], [L(44, 96), L(44, 101)], [L(90, -24), L(90, -3)], [L(90, -3), L(102, -3)]];   // (+ the Hills' two canyon roads, 7 m wide)
TRAFFIC.forEach(t => { const has = q => t.pts.some(p => p[0] === q[0] && p[1] === q[1]), n = NARROW.filter(g => has(g[0]) && has(g[1])).map(g => [g[0][0], g[0][1], g[1][0], g[1][1]]); if (n.length) t.narrow = n; });
const sigAt = (x, y, arms, o) => { const c = ctr(x, y); return Object.assign({ x: c[0], z: c[1], arms }, o || {}); };
const SIGNALS = [sigAt(3, 7, 'NESW', { off: 0 }), sigAt(8, 7, 'NEW', { off: 11 }), sigAt(8, 3, 'NES', { off: 24 }), sigAt(3, 11, 'NES', { off: 6 }), sigAt(11, 7, 'NSW', { flash: true })];   // the avenue's crossing, the Bayside gate, the taxi rank, the highway junction; the coast road's T blinks
/* every mast stands on a walk square at its junction's corner */
SIGNALS.forEach(g => g.arms.split('').forEach(a => { const k = { S: [1, 1], W: [-1, 1], N: [-1, -1], E: [1, -1] }[a], ch = cellAt(cellOf(g.x + k[0] * 7.9), cellOf(g.z + k[1] * 7.9));
    if (ch !== 'P') console.warn('signal mast off the walk', g.x, g.z, a, ch); }));
count.vehicles = TRAFFIC.reduce((n, t) => n + t.n, 0); count.signals = SIGNALS.reduce((n, g) => n + g.arms.length, 0);
/* ── the room ── */
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/"/g, "'");
const spawnP = plotOf[PLAN.progression.start], sp = pc(spawnP);
const lines = [];
lines.push("        /* DC144-BEGIN — DISASTER CITY, THE 144 PLOTS (2026-11-13): written by `node bake-disaster-city.js` from docs/disaster-city/city-layout.json. Never hand-edit between the markers; edit the tool or the layout and rerun. */");
lines.push("        site_prebuilt_downtown_streets: {");
lines.push("            label: 'DISASTER CITY',");
lines.push("            sub: 'NINE DISTRICTS · 144 PLOTS',");
lines.push("            kind: 'box', site: 'prebuilt_downtown', part: 'streets',");
lines.push("            shell: hqCityShell({ w: " + (2 * HALF + 2 * ROOM.east * C) + ", d: " + (2 * HALF + 2 * ROOM.north * C) + ", plate: { x: " + sp[0] + ", z: " + sp[1] + ", y: 4.6 } }),");
lines.push("            parti: 'Nine districts of sixteen plots, every plot a twelve by twelve board: a city walked as a maze of yards, alleys, doors and roofs between a few plain roads.',");
lines.push("            typology: 'grid',");
lines.push("            dc144: { cell: " + C + ", plot: " + PL + ", plots: " + N + " },");
lines.push("            terrain: {");
lines.push("                res: 0.875,");
if (ROOM.sea) lines.push("                sea: " + J(ROOM.sea) + ",");
{ const MOORED = [].concat(...DISTRICTS.map(m => m.moored || []));   // ONE BEACH (2026-11-20): a ship drawn at her berth (three-renderer.js _hqBuildMoored): the Flying Dutchman off the Long Pier (districts/W.js)
  if (MOORED.length) lines.push("                moored: " + J(MOORED) + ","); }
if (ROOM.east) lines.push("                backdropInset: { w: " + r3(ROOM.east * C) + " }," + (ROOM.backdropOpen.length ? " backdropOpen: " + J(ROOM.backdropOpen) + "," : ""));
lines.push("                /* THE NATURAL EDGES: no ring of backdrop buildings; the land past each side in place of the concrete outer ground (three-renderer.js _hqBuildEdgeLand) */");
/* the grown room (Bayside's beach, ROOM.east): the west strip the centred shell adds is under the forest (the land starts behind the ghost wall on
   the city's old edge); the bay lies past the city's east edge, so the mountains and the desert fall into it over the strip's width */
/* THE DISTRICT MOVE (2026-11-15): Industrial is the south-east block now, a port with water on two sides: the bay lies south of its four plots
   too (the world map: 'the bay' under columns 8 to 11), so the south side is coast for the strip + those four plots, then desert. */
if (ROOM.north) EDGES.s.inset = r3(ROOM.north * C - 0.1);   // the south strip the centred shell adds lies under the land past the city's old south line
if (ROOM.east) { const sw = ROOM.east * C; EDGES.w.inset = r3(sw - 0.1); EDGES.n.cap = { kind: 'coast', at: 'e', off: 0, len: 36 };   /* THE NORTH BEACH (2026-11-15): the range runs on across the beach strip and falls into the bay past the sand: the cliffs at the beach's north end (was off: the strip's width, the hills stopped at the city's corner) */ EDGES.s.cap = { kind: 'coast', at: 'e', off: r3(sw + 4 * PL - 14), len: 30 }; }
/* a district's own say in the land past the edge (2026-11-15, Entertainment's Hollywood hills): a district file may export `edges`; a side's row
   is laid over the room's (its `cap`), any other key (`sign`) is taken whole */
for (const m of DISTRICTS) if (m.edges) for (const k of Object.keys(m.edges)) EDGES[k] = ('nsew'.indexOf(k) >= 0 && EDGES[k]) ? Object.assign({}, EDGES[k], m.edges[k]) : m.edges[k];
lines.push("                backdrop: false, edges: " + J(EDGES) + ",");
/* THE URBAN DECAY PASS (docs/disaster-city/urban-decay.js): the road is the pack's asphalt, the walk its paving slabs, the banks board-marked concrete */
const UD = process.env.DC_NO_UD ? null : require(path.join(REPO, 'docs/disaster-city/urban-decay.js'));
lines.push(UD ? "                floor: '" + UD.GROUND.floor + "', cliff: '" + UD.GROUND.cliff + "', path: '" + UD.GROUND.path + "', floorTint: '#dcdce0',"
              : "                floor: 'urban:PlasterWallPainted1b', cliff: 'urban:ConcreteStriped2a', path: 'urban:TileGeneric1a', floorTint: '#8a8a8e',");
/* ONE SAND (2026-11-20, mondo: "there is a very clear and obvious seam going down the sand in the cove because it's 2 different colors", then, of a first
   fix that only moved the line: "you're still leaving these seams on the mountain/cliff and the sand ... at least blend it"). WHY THERE WAS A SEAM: the
   Hills' rows are a ground zone whose floor sheet (dry grass) is CALM, and a calm ground is lit plain white, while the city's ground is multiplied by
   the city shell's grey floor colour (0xa8a8a4) and lifted a little: the same `desert` sheet was a third darker south of the room's old north line.
   Moving the zone's edge only moves the line (tried: a line down the cliff; then cut on the sand's own squares: a blocky stepped edge). THE FIX: the
   BEACH'S SAND IS LIT AS THE HILLS' SAND IS. The strip east of the plots is a zone of its own (BEACH_ZONE, listed first; the city's own sheets and its
   first eight painted sheets, `calmShade: true` = three-renderer.js _hqGroundZones lights it the calm way), and every square of it that is NOT sand (the
   boardwalk, the mole, the skate pad, the grill deck, the port's quay) is cut out of it (`out`) and drawn by the city's ground as before. So the two
   lights meet only where sand meets boards or concrete, never across sand, never across rock. Worked out where the paint is known (below). */
let BEACH_ZONE = null;
const zonesLine = () => "                zones: " + J((BEACH_ZONE ? [BEACH_ZONE] : []).concat([Object.assign({ x0: r3(-HALF - ROOM.east * C), z0: r3(-HALF - ROOM.north * C), x1: r3(HALF + ROOM.east * C), z1: -HALF }, ROOM.zone)])) + ",   // THE GROUND ZONES: the Hills' rows wear their own sheets";
if (ROOM.north && ROOM.zone) lines.push(zonesLine());
lines.push("                /* THE LEVELS: the ground's height, square by square (four corners each, cm): docs/disaster-city/levels.js through this tool */");
const lvLine = lines.length; lines.push('');   // (written once the ground is known: THE LEVELS, THE GROUND)
DISTRICTS.forEach(m => (m.streets || []).forEach(st => streets.push(st)));   // a district's own streets past the plots (the Hills' roads: districts/N.js): lane lines, kerbs and covers like the city's; laid in last, so no lamp, bus or traffic rule of the plan reads them
lines.push("                gen: { kind: 'city', seed: 144, allOpen: true, noRescue: true, walkW: 0, kerb: 0, prisms: false, yardsOpen: false, packP: 0," + (UD ? " stains: true," : "") + " streets: " + J(streets) + ",");
const lampLine = lines.length; lines.push("");   // written after the district files' build (a district may take a lamp off a square it built on: ctx.lamps)
lines.push("                       open: [] },");
const paintLine = lines.length; lines.push("");   // written last of all: THE TREES STAND IN SOIL may still lay a bed
const bedsLine = lines.length; lines.push("");   // THE TREE PITS (2026-11-25): written by THE TREES STAND IN SOIL, the kerb ring round every small bed in paving
const marksLine = lines.length; lines.push("");   // THE PAINT (2026-11-15): a district's flat marks (ctx.marks: code that returns `terrain.marks` rows, e.g. the stadium's hqGridironMarks call), written after the build
lines.push("                features: [");
dcCtx.lamps = lamps;
dcRun('build');
/* ── THE SUBWAY's STAIR HEADS (2026-11-18, the door audit; data.js DOOR_HQ.subway: five stations, one platform room) ──
   CIVIC CENTER is the old `metro` door on the Transit square (JOIN.metro, dressed by C.js). The four others are the SAME open kiosk (Hero Plaza's,
   H.js KIOSK(true) through ctx.stationKiosk): HERO PLAZA is H.js's own west kiosk on the Transit court (`fixed`, built there); the three others the
   tool stands on two yard squares of the named plot (`col`, `rows`, in the plot's own squares; `rot` 0 = the mouth to the south, 180 = to the north:
   only those two, so a stair never crosses a square line). Each gets a stair door in its mouth (id `door`: written with the room's doors below) that
   lands on the one platform. A prop that stands on a kiosk's squares steps to the nearest free yard square (clearStations: moved, never dropped, so the
   list keeps its order; run again after the exterior polish and the last stage, which put pieces back).
   Adding a station = a row here + a row in data.js DOOR_HQ.subway.stations. */
/* THE STAIR IS REAL (2026-11-30, mondo: "all the stairs that lead down to the subway, i cant actuall walk down them and go the subeway??? ... There should
   not be stairs leading down to the metro if i cant actually physically walk down them in the game"). What was wrong: every stair head was a kiosk over a
   black slab with six painted steps; the walker stood on the flat ground over them, and the stair door's crossing asked for feet within 2.5 m of a stair
   that fell 2.75 m by then, so it NEVER fired (three-renderer.js _hqTickPassages): six stairs, none of them a way down. Now each stair head stands over a
   WELL (stationWell): its two squares are CUT into the ground (lvCut: the cells' own corners, so the sides stand straight), 3.5 m down over 7 m (the
   city's own stair pitch), a real pack flight laid in it (a `ramp` row with `stairs`), thin ghost walls on its three closed sides. The stair door stands
   at the mouth with the flight's own fall as its `rise`, so the walk down IS the passage: the view dims on the way and the platform room comes in near
   the foot. A well never goes under the sea's sheet (-1.45: the game reads lower ground as sea), so a station on sea-level ground (Bayside, Industrial)
   gets a short flight, 1.4 m. THE SHUT KIOSK at Hero Plaza (H.js, the east one: a gate over painted steps) is the station's second way down, `hero_east`. */
const SEA_FLOOR = -1.4, WELL_M = 3.5, archGround = {};
const stationWell = (id, far, mouth, g) => {   // far, mouth: the two cells [cx, cy] of the well (far = its foot); g = the ground the mouth opens on
    const D = r3(Math.min(WELL_M, g - SEA_FLOOR)), axisX = far[1] === mouth[1], dir = axisX ? Math.sign(mouth[0] - far[0]) : Math.sign(mouth[1] - far[1]);
    const line = (axisX ? far[0] : far[1]) + (dir > 0 ? 0 : 1), mid = gc(axisX ? far[1] : far[0]), lo = gx(line), hi = gx(line + dir * 2), out = 0.1;
    [far, mouth].forEach(c => { if (cellAt(c[0], c[1]) === 'R' || cellAt(c[0], c[1]) === 'I') throw new Error('STATIONS: the ' + id + ' well on a road / building square ' + c); take(c[0], c[1]); lvCut.set(c[0] + ',' + c[1], { x: axisX, line, dir, m: 2, h0: g - D, h1: g }); });
    features.push({ k: 'ramp', id: 'dc:stair:station:' + id, absY: true, x0: axisX ? lo : mid, z0: axisX ? mid : lo, x1: axisX ? hi : mid, z1: axisX ? mid : hi, w: C, h0: r3(g - D), h1: r3(g), stairs: true, model: 'concrete', edge: 0.01 });
    /* nobody steps into the well over its side or its end: three thin ghost walls a hand outside it (the kiosk's glass, the Transit square's rails) */
    const a0 = r3(lo - dir * out), a1 = hi, s0 = r3(mid - C / 2 - out), s1 = r3(mid + C / 2 + out), W = (x0, z0, x1, z1, n) => features.push({ k: 'wall', id: 'dc:station:' + id + ':w' + n, x0, z0, x1, z1, h: 2.6, t: 0.2, key: 'urban:ConcreteStriped2a', ghost: true, rail: false });
    if (axisX) { W(a0, s0, a1, s0, 0); W(a0, s1, a1, s1, 1); W(a0, s0, a0, s1, 2); } else { W(s0, a0, s0, a1, 0); W(s1, a0, s1, a1, 1); W(s0, a0, s1, a0, 2); }
    wells.push({ id, g, D, far, mouth, axisX, dir });
    return D; };
const wells = [];
const STATIONS = [
    { id: 'hero',       door: 'metro_hero',       name: 'HERO PLAZA',       fixed: { x: 1.75, z: 14, rot: 0 }, arch: 'arch:H:subway0' },
    { id: 'hero',       door: 'metro_hero_east',  name: 'HERO PLAZA',       fixed: { x: 40.25, z: 28, rot: 180 }, arch: 'arch:H:subway1', wid: 'hero_east' },   // the kiosk that stood shut: the station's second way down
    { id: 'bayside',    door: 'metro_bayside',    name: 'BAYSIDE',          plot: 'Boardwalk exit', col: 0, rows: [9, 10], rot: 180 },   // the yard's west edge, its mouth on the walk along the road
    { id: 'industrial', door: 'metro_industrial', name: 'INDUSTRIAL',       plot: 'Rail service',   col: 2, rows: [3, 4],  rot: 0 },     // the west yard, its mouth on the cross walk
    /* (`STATIONS_DUMP=1 node bake-disaster-city.js --dry-run` prints these plots' squares as the districts left them: a small letter or `o` = taken) */
    { id: 'sports',     door: 'metro_sports',     name: 'SPORTS + CULTURE', plot: 'Bus stop court', col: 4, rows: [9, 10], rot: 180 },
];
if (process.env.STATIONS_DUMP) STATIONS.concat((process.env.STATIONS_DUMP || '').split(',').filter(n => n.length > 1).map(n => ({ plot: n }))).forEach(S => { if (!S.plot) return; const p = plotNamed(S.plot); if (!p) return console.log('no plot', S.plot); console.log(S.plot, 'at', p.x, p.y);
    for (let r = 0; r < N; r++) { let row = ''; for (let c = 0; c < N; c++) { const ch = cellAt(p.x * N + c, p.y * N + r); row += occ.has((p.x * N + c) + ',' + (p.y * N + r)) ? ch.toLowerCase().replace('.', 'o') : ch; } console.log('   ' + row); } });
STATIONS.forEach(S => {
    let K = S.fixed;
    if (!K) {
        if (typeof dcCtx.stationKiosk !== 'function') throw new Error('STATIONS: no ctx.stationKiosk (docs/disaster-city/districts/H.js builds the kiosk)');
        const p = plotNamed(S.plot); if (!p) throw new Error('STATIONS: no plot named ' + S.plot);
        const cx = p.x * N + S.col, cys = S.rows.map(r => p.y * N + r);
        cys.forEach(cy => { const ch = cellAt(cx, cy); if (ch !== '.') throw new Error('STATIONS: ' + S.id + ' stands on a square that is not yard: ' + cx + ',' + cy + ' is "' + ch + '"'); if (occ.has(cx + ',' + cy)) console.warn('STATIONS: ' + S.id + ' square ' + cx + ',' + cy + ' was taken (a door or a piece stands there): look at the picture'); take(cx, cy); });
        K = { x: gc(cx), z: r3((gc(cys[0]) + gc(cys[1])) / 2), rot: S.rot };
        S.kiosk = K;
    }
    /* the well under it: the mouth's square and the foot's (rot 0 = the mouth to the south) */
    const wcx = Math.floor((K.x + HALF) / C), wn = Math.floor((K.z - C / 2 + HALF) / C), ws = wn + 1, mouthC = K.rot === 0 ? [wcx, ws] : [wcx, wn], farC = K.rot === 0 ? [wcx, wn] : [wcx, ws];
    const g = lvOf(plotAtCell(wcx, wn)) * LVM; if (lvOf(plotAtCell(wcx, ws)) * LVM !== g) throw new Error('STATIONS: ' + (S.wid || S.id) + ' stands on two plots of different levels');
    S.well = stationWell(S.wid || S.id, farC, mouthC, g);
    if (S.fixed) { if (S.well !== WELL_M) throw new Error('STATIONS: H.js built the ' + (S.wid || S.id) + ' kiosk for a ' + WELL_M + ' m well, the ground gives ' + S.well); }
    else features.push({ k: 'arch', id: (S.arch = 'arch:station:' + S.id), x: K.x, z: K.z, rot: K.rot, parts: dcCtx.stationKiosk(S.well) });
    archGround[S.arch] = g;   // the kiosk stands on the ground round the well, not on the flight under its middle
    S.at = { x: K.x, z: r3(K.z + (K.rot === 0 ? 3.55 : -3.55)), face: K.rot === 0 ? 180 : 0 };   // the stair's door: at the kiosk's mouth, facing out of it; the flight is its passage
});
/* CIVIC CENTER's stair (the Transit square's own, under C.js's glass vault): the well on the two squares the vault's rails stand round (plot squares 2..3, 2),
   its mouth to the east, onto the walk; the old `metro` door moves from the sign post's square into that mouth */
{ const p = plotNamed('Transit square'), cy = p.y * N + 2;
  JOIN.metroWell = stationWell('civic', [p.x * N + 2, cy], [p.x * N + 3, cy], lvOf(p) * LVM);
  if (JOIN.metroWell !== WELL_M) throw new Error('STATIONS: C.js lines the Transit square well for ' + WELL_M + ' m, the ground gives ' + JOIN.metroWell);
  Object.assign(JOIN.metro, { x: r3(gx(p.x * N + 4) + 0.05), z: gc(cy), face: 90 }); }
/* a street lamp on a well's line leans over the flight (the Transit square's stood in its well): it steps 1.5 m out from the well, its arm turned away */
wells.forEach(w => { const x0 = gx(Math.min(w.far[0], w.mouth[0])), x1 = gx(Math.max(w.far[0], w.mouth[0]) + 1), z0 = gx(Math.min(w.far[1], w.mouth[1])), z1 = gx(Math.max(w.far[1], w.mouth[1]) + 1);
    lamps.forEach(l => { if (l.x < x0 - 0.3 || l.x > x1 + 0.3 || l.z < z0 - 0.3 || l.z > z1 + 0.3) return;
        if (w.axisX) { const sd = l.z > (z0 + z1) / 2 ? 1 : -1; l.z = r3((sd > 0 ? z1 : z0) + sd * 1.5); if (l.nz != null && Math.sign(l.nz) !== sd) l.nz = -l.nz; }
        else { const sd = l.x > (x0 + x1) / 2 ? 1 : -1; l.x = r3((sd > 0 ? x1 : x0) + sd * 1.5); if (l.nx != null && Math.sign(l.nx) !== sd) l.nx = -l.nx; }
        count.stationLamps = (count.stationLamps || 0) + 1; }); });
count.stations = STATIONS.length + 1;
const clearStations = () => { let n = 0; STATIONS.forEach(S => { const K = S.kiosk; if (!K) return;
    props.forEach(q => { if (q.floor || Math.abs(q.x - K.x) >= 1.75 || Math.abs(q.z - K.z) >= 3.5) return;
        const c0 = Math.floor((q.x + HALF) / C), r0 = Math.floor((q.z + HALF) / C); let best = null;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const cx = c0 + dx, cy = r0 + dy; if (cellAt(cx, cy) !== '.' || occ.has(cx + ',' + cy)) continue; const d = Math.hypot(dx, dy); if (!best || d < best[0]) best = [d, cx, cy]; }
        if (!best) { console.warn('STATIONS: no free yard square near the ' + S.id + ' kiosk for', q.key); return; }
        take(best[1], best[2]); q.x = gc(best[1]); q.z = gc(best[2]); n++; }); });
    if (n) count.stationProps = (count.stationProps || 0) + n; return n; };
clearStations();
/* THE ROADS JOIN AGAIN: Bayside's streets carry the city's cars now (they were the police line, no traffic). A vehicle or a barricade that
   stood in a driving lane there is drawn in to the kerb square on its own side, parked along the street. Nothing is removed. */
{ const LANES = [[gx(102), gx(48), gx(102), gx(90)], [gx(96), gx(90), gx(144), gx(90)], [gx(138), gx(48), gx(138), gx(96)]]; let n = 0;
  props.forEach(q => { if (!/^(car_|fire_truck|item_police_barricade|school_bus)/.test(q.key) || q.y) return;
      for (const s of LANES) { const vert = s[0] === s[2], u = vert ? q.z : q.x, v = vert ? q.x : q.z, c = vert ? s[0] : s[1];
          if (u < Math.min(vert ? s[1] : s[0], vert ? s[3] : s[2]) || u > Math.max(vert ? s[1] : s[0], vert ? s[3] : s[2]) || Math.abs(v - c) >= 4.4) continue;
          const side = v >= c ? 1 : -1, nv = r3(c + side * 5.25); if (vert) { q.x = nv; q.face = side > 0 ? 0 : 180; } else { q.z = nv; q.face = side > 0 ? 270 : 90; } n++; break; } });
  count.kerbed = n; }
if (dcCtx.marks.length) lines[marksLine] = "                marks: [" + dcCtx.marks.map(c => "..." + c).join(", ") + "],";
/* A TREE NEVER LEANS INTO A ROOM (2026-11-13, Southside: street trees seen inside the boxing gym): a tree within 2.5 m of a walk-in building's
   walls (its crown is wider than the gap and shows indoors) MOVES to the nearest free yard square that is 2.5 m clear of every walk-in wall.
   Never dropped (mondo: never delete content he did not name): with no such square within 8 squares it stays where it is. `keep: true` = never moved. */
{ const hol = features.filter(f => f.k === 'texbuilding' && f.hollow), gap = (x, z, b) => { const q = ((b.rot || 0) % 180) !== 0, hw = (q ? b.d : b.w) / 2, hd = (q ? b.w : b.d) / 2; return Math.hypot(Math.max(Math.abs(x - b.x) - hw, 0), Math.max(Math.abs(z - b.z) - hd, 0)); };
  const clear = (x, z) => !hol.some(b => gap(x, z, b) < 2.5), cellOfM = v => Math.floor((v + HALF) / C);
  features.forEach(t => { if (t.k !== 'tree' || t.keep || clear(t.x, t.z)) return;
      const cx0 = cellOfM(t.x), cy0 = cellOfM(t.z); let best = null;
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const cx = cx0 + dx, cy = cy0 + dy; if (!free(cx, cy, '.#') || !clear(gc(cx), gc(cy))) continue; const d = Math.hypot(dx, dy); if (!best || d < best[0]) best = [d, cx, cy]; }
      if (best) { take(best[1], best[2]); t.x = gc(best[1]); t.z = gc(best[2]); count.treesMoved = (count.treesMoved || 0) + 1; } else count.treesStuck = (count.treesStuck || 0) + 1; }); }
/* THE DISTRICT LOOKS (2026-11-15, mondo: "give each district its own vibe and atmosphere and aesthetic, while also making disaster city as a
   whole feel connected"; the plan sheet he approved): ONE lamp post and ONE banner shape city-wide, and each district's own lamp light
   colour + banner colour + name (`looks`, drawn by three-renderer.js _hqBuildStreetLamps). A lamp row carries its district `d`; every other
   lamp of a district carries the banner (`b: 1`). The kerb's own piece per district: props.js KERB_LOOK. */
const LOOKS = {
    R: { lamp: '#ffb060', name: 'SOUTHSIDE', bg: '#b5533c', ink: '#ffffff' },        C: { lamp: '#fff0d2', name: 'CIVIC CENTER', bg: '#2c4a7c', ink: '#ffffff' },
    F: { lamp: '#d2e4ff', name: 'FINANCIAL', bg: '#1f6e58', ink: '#ffffff' },        U: { lamp: '#ffe2ae', name: 'UNIVERSITY', bg: '#1d3a6e', ink: '#ffffff' },
    H: { lamp: '#fff0b8', name: 'HERO PLAZA', bg: '#c22a2a', ink: '#ffffff' },       E: { lamp: '#ff7ad8', name: 'ENTERTAINMENT', bg: '#7a3cc8', ink: '#ffffff' },
    I: { lamp: '#ff9a3c', name: 'INDUSTRIAL', bg: '#e0b020', ink: '#1c1a14' },       S: { lamp: '#f2faff', name: 'SPORTS + CULTURE', bg: '#2a8c4a', ink: '#ffffff' },
    B: { lamp: '#8ce8dc', name: 'BAYSIDE', bg: '#1a8c9c', ink: '#ffffff' },
    N: { lamp: '#ffd9a0', name: 'DISASTER HILLS', bg: '#6a5a3a', ink: '#ffffff' },   // (2026-11-16, district N: a warm sodium light on the canyon roads; no banner hangs there, its lamps carry no `b`)
};
{ const seen = {}; count.banners = 0;
  lamps.forEach(l => { const p = plotAtCell(Math.max(0, Math.min(N * 12 - 1, Math.floor((l.x + HALF) / C))), Math.max(0, Math.min(N * 12 - 1, Math.floor((l.z + HALF) / C))));
      if (l.d && LOOKS[l.d]) return;   // (a lamp its district stood past the plots keeps its district: the Hills')
      if (!p || !LOOKS[p.d]) return; l.d = p.d; seen[p.d] = (seen[p.d] || 0) + 1; if (seen[p.d] % 2) { l.b = 1; count.banners++; } }); }
lines[lampLine] = "                    looks: " + J(LOOKS) + ",\n                    lamps: " + J(lamps) + ",";
features.push(...lateRows);
/* ── THE LEVELS, THE GROUND: every square's four corner heights (NW NE SW SE, centimetres) → `terrain.slope.cells`.
   - a BUILDING's squares are flat at its base: the plot's level, or the kerb walk's height at its door when its door opens on a sloping
     street (the doorway meets the pavement; along the rest of that front the wall's foot is buried or stands on a plinth, as on any hill);
   - a STREET square (the carriageway + the kerb walk) follows the street: flat for two squares either side of the plot's middle (the
     junction, the bus stop), then a straight grade to the half-way height at the plot line: one level a plot = 6.25 %, two = 12.5 %;
   - an open square takes, corner by corner: its building's base where it touches a building, the street's height where it touches the kerb
     walk (an apron, never a step at a kerb), else the plot's level plus the plot's own piece (levels.js `pieces`: a bowl, a mound);
   - two plots on different levels never share a corner's height: the plot line is a retaining wall, except where a flight crosses it.
   Then the rows that name a height are put on it: the roof bridges (a bridge between two roofs at different heights lies at the higher
   roof, a flight on the lower roof climbs to it), the architecture rows (each at its building's base), a prop hung at a height. ── */
const LV = (() => {
    const W = 144, K = (cx, cy) => cy * W + cx, base = new Float32Array(W * W).fill(NaN), rf = new Uint8Array(W * W);
    for (let cy = 0; cy < W; cy++) for (let cx = 0; cx < W; cx++) rf[K(cx, cy)] = roadFollow(cx, cy) ? 1 : 0;
    const grade = t => Math.min(1, Math.max(0, (t - 2) / 4)) * 0.5;
    const roadM = (p, lx, ly) => {   // the street's height at a plot-local point (squares from the plot's NW corner)
        const ox = lx - 6, oy = ly - 6; let s, t, q;
        if (Math.abs(oy) >= Math.abs(ox)) { s = oy > 0 ? 'S' : 'N'; t = Math.abs(oy); q = plotOf[pid(p.x, p.y + (oy > 0 ? 1 : -1))]; }
        else { s = ox > 0 ? 'E' : 'W'; t = Math.abs(ox); q = plotOf[pid(p.x + (ox > 0 ? 1 : -1), p.y)]; }
        return (lvOf(p) + ((p.ports[s] === 'road' && q) ? (lvOf(q) - lvOf(p)) * grade(t) : 0)) * LVM;
    };
    /* the buildings' squares and bases */
    const planB = {}; PLAN.plots.forEach(p => p.buildings.forEach(b => { planB[b.id] = { p, b }; }));
    const baseOf = {};
    const bldBase = (id, x, z, ex, ez) => {
        const m = /^dc:(P\d\d-\d\d-B\d+)/.exec(id || ''), pb = m && planB[m[1]];
        if (!pb) {   // a building the plan does not have (an infill, a stand): the lowest plot level under it — its walls reach the ground on every side, the uphill side stands buried
            let lo = Infinity; for (const u of [-1, 1]) for (const v of [-1, 1]) { const p = plotAtCell(Math.max(0, Math.min(143, Math.floor((x + u * ex + HALF) / C))), Math.max(0, Math.min(143, Math.floor((z + v * ez + HALF) / C)))); lo = Math.min(lo, lvOf(p)); }
            return lo * LVM; }
        if (baseOf[m[1]] != null) return baseOf[m[1]];
        const dr = pb.b.doors && pb.b.doors[0], p = pb.p; let h = lvOf(p) * LVM;
        if (dr && rf[K(p.x * N + dr.ox, p.y * N + dr.oy)]) h = roadM(p, dr.ox + 0.5, dr.oy + 0.5);
        return (baseOf[m[1]] = Math.round(h * 100) / 100);
    };
    let mixed = 0; const flag = new Uint8Array(W * W);   // 1 = a walk-in building's floor (its height stands to the square's line: hqTerrainSlopeFn ON A LINE)
    features.forEach(f => {
        if (!(f.k === 'texbuilding' || (f.k === 'plateau' && f.bld)) || !(f.w > 0) || !(f.d > 0)) return;
        const turned = Math.round((f.rot || 0) / 90) % 2 !== 0, ex = (turned ? f.d : f.w) / 2 - 0.06, ez = (turned ? f.w : f.d) / 2 - 0.06, h = bldBase(f.id, f.x, f.z, ex, ez);
        for (let cy = Math.max(0, Math.floor((f.z - ez + HALF) / C)); cy <= Math.min(W - 1, Math.floor((f.z + ez + HALF) / C)); cy++)
            for (let cx = Math.max(0, Math.floor((f.x - ex + HALF) / C)); cx <= Math.min(W - 1, Math.floor((f.x + ex + HALF) / C)); cx++) { const k = K(cx, cy); if (!isNaN(base[k]) && Math.abs(base[k] - h) > 0.02) mixed++; if (isNaN(base[k]) || h < base[k]) base[k] = h; if (f.hollow) flag[k] = 1; }
    });
    /* the plots' pieces */
    const pieces = {}; (LEVELS.pieces || []).forEach(q => { (pieces[q.plot] = pieces[q.plot] || []).push(q); });
    const pieceM = (p, lx, ly) => { let v = 0; (pieces[p.id] || []).forEach(q => { const t = Math.min(lx - q.x0, q.x1 - lx, ly - q.y0, q.y1 - ly); if (t > 0) v += (q.k === 'bowl' ? -1 : 1) * Math.min(q.by, t * (q.rate || 1)); }); return v * LVM; };
    (LEVELS.pieces || []).forEach(q => { const p = plotOf[q.plot]; for (let y = q.y0; y < q.y1; y++) for (let x = q.x0; x < q.x1; x++) { const cx = p.x * N + x, cy = p.y * N + y; if (!isNaN(base[K(cx, cy)]) || rf[K(cx, cy)]) console.warn('THE LEVELS: piece on a building / a street square', q.plot, x, y); } });
    /* THE DOOR STOOPS: a walk-in building grown to its plot's line opens onto the NEXT plot; where that ground stands at another height
       than the building's floor, a flight one square wide joins them outside the doorway (cut into the ground when the door is lower) */
    const natural = (cx, cy) => { const k = K(cx, cy), p = plotAtCell(cx, cy); return !isNaN(base[k]) ? base[k] : rf[k] ? roadM(p, cx - p.x * N + 0.5, cy - p.y * N + 0.5) : lvOf(p) * LVM; };
    const stoops = [];
    features.forEach(f => {
        if (f.k !== 'texbuilding' || !f.hollow) return;
        const L = Math.max(2, f.w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols, col = (isFinite(+f.door) && +f.door >= 1) ? Math.min(cols - 1, Math.round(+f.door) - 1) : Math.floor((cols - 1) / 2), lx = -L / 2 + (col + 0.5) * cw;   // data.js hqTexbDoor
        /* THE STOOP STANDS AT THE DOOR (2026-11-22, the soft-lock hunt): the front of a turned building is local +z, which data.js hqTexBuildingRows turns to
           (-sin, cos); this read (+sin, cos), so the flight of every walk-in turned 90 / 270 was cut at its BACK wall, mirrored along it: eight trenches up to
           10.5 m deep against a blank wall (the Street market's ran 21 m into Hero Plaza's ground), each a pit with no way out, and no step at the real door. */
        const q = (f.rot || 0) * Math.PI / 180, c = Math.round(Math.cos(q)), sn = -Math.round(Math.sin(q)), wx = f.x + lx * c + (f.d / 2) * sn, wz = f.z - lx * sn + (f.d / 2) * c;   // the doorway's middle on the wall line; (sn, c) points out
        const hb = bldBase(f.id, f.x, f.z, 1, 1), cellOf = t => [Math.floor((wx + sn * t + HALF) / C), Math.floor((wz + c * t + HALF) / C)];
        const c0 = cellOf(0.5); if (!inCity(c0[0], c0[1]) || !isNaN(base[K(c0[0], c0[1])])) return;
        const g0 = natural(c0[0], c0[1]); if (Math.abs(g0 - hb) <= 0.3) return;
        const m = Math.max(1, Math.ceil(Math.abs(g0 - hb) / LVM - 0.01)), cells = [];
        for (let i = 0; i < m; i++) { const cc = cellOf(0.5 + i * C); if (!inCity(cc[0], cc[1]) || !isNaN(base[K(cc[0], cc[1])]) || cellAt(cc[0], cc[1]) === 'R') break; cells.push(cc); }
        if (!cells.length) { console.warn('THE LEVELS: no room for a door stoop', f.id); return; }
        const g1 = natural(cells[cells.length - 1][0], cells[cells.length - 1][1]), n = cells.length, axisX = sn !== 0, line = ((axisX ? wx : wz) + HALF) / C, dir = axisX ? sn : c;
        if (Math.abs(g1 - hb) / (n * C) > 1.001) console.warn('THE LEVELS: a door stoop steeper than the walk climbs', f.id);
        cells.forEach(cc => lvCut.set(cc[0] + ',' + cc[1], { x: axisX, line, dir, m: n, h0: hb, h1: g1 }));
        const ex = wx + sn * n * C, ez = wz + c * n * C, up = g1 > hb;
        stoops.push({ k: 'ramp', id: 'dc:stoop:' + String(f.id).replace(/^dc:/, ''), absY: true, x0: r3(up ? wx : ex), z0: r3(up ? wz : ez), x1: r3(up ? ex : wx), z1: r3(up ? ez : wz), w: 3.4, h0: r3(Math.min(hb, g1)), h1: r3(Math.max(hb, g1)), stairs: true, model: LEVELS.stairs[plotAtCell(c0[0], c0[1]).d] || 'concrete', edge: 0.01 });
    });
    let straight = 0;
    const cm = new Int16Array(W * W * 4);
    for (let cy = 0; cy < W; cy++) for (let cx = 0; cx < W; cx++) {
        const k = K(cx, cy), p = plotAtCell(cx, cy), px = p.x * N, py = p.y * N, cut = lvCut.get(cx + ',' + cy);
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([ax, ay], ci) => {
            const vx = cx + ax, vy = cy + ay, lx = vx - px, ly = vy - py; let h;
            if (!isNaN(base[k])) h = base[k];
            else if (cut) h = cut.h0 + (cut.h1 - cut.h0) * Math.min(1, Math.max(0, ((cut.x ? vx : vy) - cut.line) * cut.dir / cut.m));
            else if (rf[k]) h = roadM(p, lx, ly);
            else {
                let bs = 0, bn = 0, road = false;
                for (let dy = -1; dy <= 0; dy++) for (let dx = -1; dx <= 0; dx++) { const x = vx + dx, y = vy + dy; if (x < px || y < py || x >= px + N || y >= py + N) continue; const kk = K(x, y); if (!isNaN(base[kk])) { bs += base[kk]; bn++; } else if (rf[kk]) road = true; }
                /* THE STRAIGHT RAISE (2026-11-22, mondo: "know when to raise the terrain with a gradient on the side and when to just raise it straight up ... by a
                   wall"): an open square ran down (or up) to the base of a building it touches whatever the difference, so beside a back-lot building standing
                   on the lower of two plots (base 0 under ground at 12.25, the Office court) the last square was a 74 degree face ending at the wall's foot: slid
                   down, never climbed. More than a level and a bit apart, the square keeps its own height and the ground stands straight at the wall. */
                const own = road ? roadM(p, lx, ly) : lvOf(p) * LVM + pieceM(p, lx, ly);
                h = (bn && Math.abs(bs / bn - own) <= 1.9) ? bs / bn : own;
                if (bn && h === own && Math.abs(bs / bn - own) > 1.9) straight++;
            }
            cm[k * 4 + ci] = Math.round(h * 100);
        });
    }
    const at = (x, z) => {   // the ground at a room point (data.js hqTerrainSlopeFn's own arithmetic)
        let fx = (x + HALF) / C, fz = (z + HALF) / C, i = Math.floor(fx), j = Math.floor(fz);
        if (i < 0) { i = 0; fx = 0; } else if (i >= W) { i = W - 1; fx = W; } if (j < 0) { j = 0; fz = 0; } else if (j >= W) { j = W - 1; fz = W; }
        const u = fx - i, v = fz - j, o = (j * W + i) * 4;
        return ((cm[o] * (1 - u) + cm[o + 1] * u) * (1 - v) + (cm[o + 2] * (1 - u) + cm[o + 3] * u) * v) / 100;
    };
    return { straight, cm, at, flag, baseOf, bldBase, mixed, stoops, f64: Buffer.from(flag).toString('base64'), b64: Buffer.from(cm.buffer, cm.byteOffset, cm.byteLength).toString('base64') };
})();
features.push(...LV.stoops); lvCount.stoops = LV.stoops.length; lvCount.straight = LV.straight;
/* THE ROOM PAST THE PLOTS, NORTH: the district's own ground on its rows (asked now that the city's north line is known); LV.at reads it north of the line */
const NORTH = (() => { const m = ROOM.north ? DISTRICTS.find(q => q.room && q.room.north && typeof q.north === 'function') : null; if (!m) return null;
    const g = m.north({ edge: cx => [LV.cm[cx * 4] / 100, LV.cm[cx * 4 + 1] / 100], nx: NXP }), rows = g.rows, cells = [];
    if (rows !== ROOM.north) throw new Error('THE ROOM PAST THE PLOTS: north() gave ' + rows + ' rows, room.north is ' + ROOM.north);
    for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < NXP; cx++) cells.push(g.at(cx, ry));
    const at = (x, z) => { let fx = (x + HALF) / C, fz = (z + HALF) / C + rows, i = Math.floor(fx), j = Math.floor(fz);
        if (i < 0) { i = 0; fx = 0; } else if (i >= NXP) { i = NXP - 1; fx = NXP; } if (j < 0) { j = 0; fz = 0; } else if (j >= rows) { j = rows - 1; fz = rows; }
        const u = fx - i, v = fz - j, h = cells[j * NXP + i].h; return (h[0] * (1 - u) + h[1] * u) * (1 - v) + (h[2] * (1 - u) + h[3] * u) * v; };
    return { rows, cells, at }; })();
if (NORTH) { const at0 = LV.at; LV.at = (x, z) => z < -HALF ? NORTH.at(x, z) : at0(x, z); }
if (LV.mixed) console.warn('THE LEVELS: squares under two buildings of different bases:', LV.mixed);
/* the roof bridges: each at its roofs' real height; two roofs at different heights → the slab at the higher, a flight on the lower roof up to it */
{
    const rowOf = {}; features.forEach(f => { if (f.id) rowOf[f.id] = f; });
    const roofY = id => { const r = rowOf['dc:' + id]; return !r ? null : r.k === 'plateau' ? LV.at(r.x, r.z) + r.h : LV.at(r.x, r.z) + (r.storeys || 2) * 3.5 + 0.02; };   // a tier's top; a walked texbuilding's roof slab (data.js hqTexBuildingRows)
    let stepped = 0;
    PLAN.roofEdges.forEach(e => {
        const br = rowOf['dc:' + e.id], A = bInfo.find(b => b.id === e.a), B = bInfo.find(b => b.id === e.b); if (!br || !A || !B) return;
        const horiz = Math.abs(br.z1 - br.z0) < 0.01, first = horiz ? (A.x < B.x ? A : B) : (A.z < B.z ? A : B), second = first === A ? B : A;   // end 0 stands on `first`, end 1 on `second`
        const y0 = roofY(first.id), y1 = roofY(second.id); if (y0 == null || y1 == null) return;
        br.y = r3(Math.max(y0, y1)); br.absY = true;
        const dh = Math.abs(y0 - y1); if (dh <= 0.5) return;
        const low = y0 < y1 ? first : second, end = y0 < y1 ? [br.x0, br.z0] : [br.x1, br.z1], dir = y0 < y1 ? -1 : 1;   // the flight runs from the slab's end back into the lower roof
        if (rowOf['dc:' + low.id].k !== 'plateau') console.warn('THE LEVELS: the lower roof of', e.id, 'is a walk-in building (its roof is a slab, a flight cannot stand on it): put the two plots on one level in levels.js');
        const depth = (horiz ? low.w : low.d2) - 1.5 - 1.0, run = Math.min(dh / 0.5, depth);
        if (run < dh - 0.01) console.warn('THE LEVELS: roof flight too steep', e.id, 'rise', dh.toFixed(2), 'run', run.toFixed(2));
        const fx = horiz ? end[0] + dir * run : end[0], fz = horiz ? end[1] : end[1] + dir * run;
        features.push({ k: 'ramp', id: 'dc:roofstair:' + e.id, absY: true, x0: r3(fx), z0: r3(fz), x1: r3(end[0]), z1: r3(end[1]), w: 3.2, h0: r3(Math.min(y0, y1)), h1: r3(Math.max(y0, y1)), stairs: true, model: 'steel', edge: 0.01 });
        stepped++;
    });
    lvCount.roofFlights = stepped;
    /* THE STRUNG WIRES (2026-11-24, mondo: pole wires "SHOULD be slanted but they step up"): a row with `wire: { to: [dx, dz], top, sag, offs, tint }`
       (a district file's, standing on one pole, `to` = the next pole) gets its parts here, where the ground is known: each line runs from `top` m over
       the ground under this pole to `top` m over the ground under the next (LV.at, the game's own slope arithmetic), hanging `sag` m at its middle, in
       8 pieces each SHEARED from its start height to its end height (`shear`, three-renderer.js), so it is one smooth slanted curve, never a stair. */
    const stringWire = f => { const W = f.wire, dx = W.to[0], dz = W.to[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, NP = 8, top = W.top != null ? W.top : 9.9, sag = W.sag != null ? W.sag : 1.5;
        const gA = LV.at(f.x, f.z), gB = LV.at(f.x + dx, f.z + dz), ry = r3(-Math.atan2(dx, dz) * 180 / Math.PI), seg = L / NP;
        const hOf = t => (gA - f.y) + top + (gB - gA) * t - sag * 4 * t * (1 - t), P = [];
        for (let i = 0; i < NP; i++) { const t0 = i / NP, t1 = (i + 1) / NP, tm = (t0 + t1) / 2, h0 = hOf(t0), rise = r3(hOf(t1) - h0);
            (W.offs || [0]).forEach(o => P.push(Object.assign({ s: 'box', p: [r3(dx * tm - uz * o), r3(h0 - 0.025), r3(dz * tm + ux * o)], ry, size: [0.05, 0.05, r3(seg)], tint: W.tint != null ? W.tint : 0x16181c }, Math.abs(rise) > 0.001 ? { shear: [rise, r3(seg)] } : null))); }
        f.parts = P; delete f.wire; };
    /* THE LONG LEGS (2026-11-30, mondo: "some pole floating in the air", the lantern lane by the Arcade): a row stands at ONE height (its building's base,
       or the ground under its origin), so a post of it that stands further along a falling walk, or out on a pavement lower than its building, ended in
       the air. A POST (a `cyl` of radius 0.6 or less, a `box` no wider than 1.2 m, 1 m or taller, its foot on the row's own ground, no `hug` / `shear`)
       over ground 0.08..6 m lower than the row is grown DOWN to that ground: its top stays where it was, so what it carries still sits on it.
       Never shortened (a post in higher ground just goes into it), never a row with a height of its own (an upper floor's furniture), never an inside.
       Done LAST, at this file's foot, on the FINISHED room read by the game's own ground (data.js hqTerrainHeight: the spread, the harbour and the sunk
       roads re-lay ground this pass does not know); here a row is only marked (`_legs`), or done at once when the city is built compact.
       The work itself: docs/disaster-city/spread.js `longLegs`. */
    let legCount = 0; const LEGS = require('./docs/disaster-city/spread.js').longLegs;
    /* the architecture rows: each on its building's base (a row with no building of the plan: the ground under its origin, a hair inside its plot) */
    features.forEach(f => {
        if (f.k !== 'arch') return;
        const m = /(P\d\d-\d\d-B\d+)/.exec(f.id || ''), g = (archGround[f.id] != null) ? archGround[f.id] : (m && LV.baseOf[m[1]] != null) ? LV.baseOf[m[1]] : LV.at(f.x + 0.01, f.z + 0.01);   // (a subway kiosk: the ground round its well, THE STAIR IS REAL)
        const ownY = typeof f.y === 'number' ? f.y : 0;
        f.y = r3(ownY + g);
        if (f.wire) stringWire(f);
        else if (!ownY && archGround[f.id] == null) { if (process.env.DC_COMPACT) legCount += LEGS(f, LV.at); else f._legs = 1; }
    });
    lvCount.longLegs = legCount;
    /* a prop hung at a height (a stacked container): the height is from the room's floor (three-renderer.js THE TIER HEIGHT), so the ground under it is added */
    props.forEach(q => { if (typeof q.y === 'number' && (q.y >= 1 || q.y <= -0.5)) q.y = r3(q.y + LV.at(q.x, q.z)); });
}
count.levels = lvCount;
/* ── THE PROP PASS (docs/disaster-city/props.js; mondo 11-13: "cars on top of stuff, benches on top of fences, street signs half way inside
   buildings ... way more attention to detail and care"): the set dressing, then THE PROP CHECK over every prop of the room, last of all ── */
{
    Object.assign(dcCtx, { own: dcOwn, at: LV.at, lamps, busStops, signals: SIGNALS, REPO });
    count.dressing = PROPS.dress(dcCtx);
    const pc = PROPS.check(dcCtx); count.propCheck = pc.tally; dcCtx.dropped = pc.dropped;
    fs.writeFileSync(path.join(REPO, 'docs/disaster-city/prop-check.txt'), 'THE PROP CHECK, written by node bake-disaster-city.js. A district file\'s own prop that stands in something is listed here for its thread; a shared prop with no clear spot is left out.\n' + JSON.stringify(pc.tally) + '\n' + pc.report.map(r => r.join('  ')).join('\n') + '\n');
}
/* ── THE TREES STAND IN SOIL (mondo 2026-11-15: "trees are only put on grass or dirt or in a pot ... trees coming out of concrete dont make
   sense"). THE RULE, checked here on every bake, after every district file, the tree move and the prop pass, so no later tree can land on paving:
   - an outdoor tree (a `tree` feature, a `palm_tree` prop) stands on a SOIL square: a square whose ground sheet is in SOIL;
   - a tree on any other sheet (pavement, concrete, tiles, planks, the asphalt) gets a SOIL BED: its whole 3.5 m square is repainted, grass
     under a broadleaf, sand under a palm in Bayside (one square, one sheet, so the bed is a whole square like every other piece);
   - Bayside's broadleaf rows (the trees he named, on the cordon's concrete; the district's own list has no trees, only palms) are REMOVED;
   - a palm inside a building's walls (a lobby, a walled garden's bed) is the district file's own indoor planting and is left alone.
   The bake THROWS if a tree is still on paving at the end. ── */
{ const SOIL = ['grass_2', 'desert'], TREE_PROPS = ['palm_tree'], cellOfM = v => Math.floor((v + HALF) / C), tally = { removed: 0, bedded: 0, palmBeds: 0 };
  const sheetAt = (cx, cy) => (cx < 0 || cy < 0 || cx >= NXP || cy >= 144) ? null : (paint[cy * NXP + cx] ? PAL[paint[cy * NXP + cx] - 1] : 'asphalt');
  const distAt = (cx, cy) => cx >= 144 ? 'B' : (inCity(cx, cy) ? plotOf[pid(Math.floor(cx / N), Math.floor(cy / N))].d : null);   // past the plots = Bayside's beach
  const bed = (cx, cy, key) => { const i = PAL.indexOf(key); if (i < 0) throw new Error('THE TREES STAND IN SOIL: no ' + key + ' sheet in the ground palette'); paint[cy * NXP + cx] = i + 1; };
  for (let i = features.length - 1; i >= 0; i--) { const t = features[i]; if (t.k !== 'tree') continue;
      const cx = cellOfM(t.x), cy = cellOfM(t.z), sh = sheetAt(cx, cy); if (sh == null || SOIL.indexOf(sh) >= 0) continue;
      if (distAt(cx, cy) === 'B') { features.splice(i, 1); count.trees--; tally.removed++; } else { bed(cx, cy, 'grass_2'); tally.bedded++; } }
  props.forEach(q => { if (TREE_PROPS.indexOf(q.key) < 0) return;
      const cx = cellOfM(q.x), cy = cellOfM(q.z), sh = sheetAt(cx, cy); if (sh == null || SOIL.indexOf(sh) >= 0) return;
      if (cx < 144 && cellAt(cx, cy) === 'I') return;
      bed(cx, cy, distAt(cx, cy) === 'B' ? 'desert' : 'grass_2'); tally.palmBeds++; });
  const bad = features.filter(t => t.k === 'tree').map(t => [t.x, t.z]).concat(props.filter(q => TREE_PROPS.indexOf(q.key) >= 0 && !(cellOfM(q.x) < 144 && cellAt(cellOfM(q.x), cellOfM(q.z)) === 'I')).map(q => [q.x, q.z]))
      .filter(q => { const sh = sheetAt(cellOfM(q[0]), cellOfM(q[1])); return sh != null && SOIL.indexOf(sh) < 0; });
  if (bad.length) throw new Error('THE TREES STAND IN SOIL: ' + bad.length + ' tree(s) on paving: ' + JSON.stringify(bad.slice(0, 8)));
  count.soil = tally;
  /* THE TREE PITS (2026-11-25, mondo: "The palm trees in disaster city that are on one sand tile need like a border/holder around it ... not
     just blend in to the concrete"; flora.md rule G9). Every outdoor tree's bed is found (the soil squares joined to its own, side by side);
     a bed of at most PIT_MAX squares is a street pit, a bigger one is a lawn or a park and is left open. Each side of a pit's square that meets
     paving (any sheet not soil, the asphalt too) gets a KERB: a row of `terrain.beds` [x0, z0, x1, z1, nx, nz] (metres, the side's two ends +
     the normal into the bed, sides on one line merged), which three-renderer.js _hqBuildTreePits draws as a raised concrete kerb in the
     streets' own kerb stone, inside the square's edge. The soil stays (a palm keeps its sand, edged; a broadleaf its grass). */
  { const PIT_MAX = 6, seen = new Set(), segs = new Map(), isSoil = (cx, cy) => { const sh = sheetAt(cx, cy); return sh != null && SOIL.indexOf(sh) >= 0; };
    const trees = features.filter(t => t.k === 'tree').map(t => [t.x, t.z]).concat(props.filter(q => TREE_PROPS.indexOf(q.key) >= 0).map(q => [q.x, q.z]));
    let pits = 0;
    trees.forEach(([x, z]) => { const cx0 = cellOfM(x), cy0 = cellOfM(z), k0 = cy0 * NXP + cx0; if (seen.has(k0) || !isSoil(cx0, cy0)) return;
        if (cx0 < 144 && cellAt(cx0, cy0) === 'I') return;   // an indoor palm: the district's own planting
        const comp = [], q = [[cx0, cy0]]; seen.add(k0); let big = false;
        while (q.length) { const [cx, cy] = q.pop(); comp.push([cx, cy]); if (comp.length > PIT_MAX) { big = true; }
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = cx + dx, ny = cy + dy, kk = ny * NXP + nx; if (!seen.has(kk) && isSoil(nx, ny)) { seen.add(kk); q.push([nx, ny]); } }); }
        if (big) return;
        pits++;
        comp.forEach(([cx, cy]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (sheetAt(cx + dx, cy + dy) == null || isSoil(cx + dx, cy + dy)) return;
            /* the side between (cx, cy) and its paving neighbour: a line x = const (dx) or z = const (dy); the key = the line + the side it faces */
            const key = dx ? 'x' + (cx + (dx > 0 ? 1 : 0)) + ':' + dx : 'z' + (cy + (dy > 0 ? 1 : 0)) + ':' + dy, run = dx ? cy : cx;
            if (!segs.has(key)) segs.set(key, []); segs.get(key).push(run); })); });
    const rows = [];
    segs.forEach((runs, key) => { const ax = key[0], [ln, d] = key.slice(1).split(':').map(Number); runs.sort((a, b) => a - b);
        for (let i = 0; i < runs.length;) { let j = i; while (j + 1 < runs.length && runs[j + 1] === runs[j] + 1) j++;
            const a = r3(-HALF + runs[i] * C), b = r3(-HALF + (runs[j] + 1) * C), l = r3(-HALF + ln * C);
            rows.push(ax === 'x' ? [l, a, l, b, -d, 0] : [a, l, b, l, 0, -d]); i = j + 1; } });
    tally.pits = pits; tally.kerbs = rows.length;
    if (rows.length) lines[bedsLine] = "                beds: " + J(rows) + ",   // THE TREE PITS: the kerb round every tree's small bed in paving"; }
  count.soil = tally;
  /* THE ROOM PAST THE PLOTS, NORTH: its rows' sheets lie ahead of the city's; a sheet the city's eight do not hold joins the palette's end (read only by its ground zone) */
  const palOut = (UD ? UD.pal(PAL) : PAL).slice(), nr = NORTH ? NORTH.rows : 0, paintAll = new Uint8Array(NXP * (144 + nr)); paintAll.set(paint, NXP * nr);
  if (NORTH) NORTH.cells.forEach((c, k) => { if (!c.sheet) return; let i = palOut.indexOf(c.sheet); if (i < 0) { if (palOut.length >= 16) throw new Error('the ground palette is full (16 sheets): ' + c.sheet); palOut.push(c.sheet); i = palOut.length - 1; } paintAll[k] = i + 1; });
  lines[paintLine] = "                paint: { pal: " + J(palOut) + ", t: 'u8', res: " + C + ", x0: " + gc(0) + ", z0: " + r3(gc(0) - nr * C) + ", nx: " + NXP + ", nz: " + (144 + nr) + ", d: '" + Buffer.from(paintAll).toString('base64') + "' },";
  /* ONE SAND: the beach's zone (see BEACH_ZONE): its `out` = every run of squares of the strip that is not sand */
  if (ROOM.east && ROOM.north && ROOM.zone && UD) { const di = PAL.indexOf('desert') + 1, out = [];
      for (let cy = 0; cy < 144; cy++) { let run = -1; for (let cx = 144; cx <= NXP; cx++) { const other = cx < NXP && paint[cy * NXP + cx] !== di;
          if (other && run < 0) run = cx; else if (!other && run >= 0) { out.push([r3(-HALF + run * C), r3(-HALF + cy * C), r3(-HALF + cx * C), r3(-HALF + (cy + 1) * C)]); run = -1; } } }
      BEACH_ZONE = { x0: HALF, z0: -HALF, x1: r3(HALF + ROOM.east * C), z1: HALF, floor: UD.GROUND.floor, cliff: UD.GROUND.cliff, path: UD.GROUND.path, floorTint: '#dcdce0', pal: palOut.slice(0, 8), calmShade: true, out };
      const zi = lines.findIndex(l => /^ +zones: /.test(l)); if (zi < 0) throw new Error('ONE SAND: the zones line was not found'); lines[zi] = zonesLine();
      console.warn('[one sand] the beach strip is a calm-lit zone; ' + out.length + ' runs of boards and concrete stay the city\'s'); } }
/* ── THE OPEN DOORS (docs/interiors/open-doors.js, 2026-11-23, the building-interiors plan step 2; mondo: "If there is a door the player should be
   able to walk inside of it"): every painted door on the ground opens its building row there (hollow, the doorway at the door, a kit; its other
   painted doors = `gaps` with their leaves), and every shut textured building with its own painted front opens on its front. Not here: Civic Center
   (the second account's district), the Hotel (its own thread), the pack and prism buildings (their faces are a model's / a sprite's). ── */
const openDoors = stage => { const KITS = require(path.join(REPO, 'docs/interiors/kits.js')), OPEN = require(path.join(REPO, 'docs/interiors/open-doors.js'));
  const cl = v => Math.max(0, Math.min(N * 12 - 1, Math.floor((v + HALF) / C)));
  const plotFor = f => { const m = /P\d\d-\d\d/.exec(String(f.id || '')); return (m && plotOf[m[0]]) || (typeof f.x === 'number' && Math.abs(f.x) < HALF && Math.abs(f.z) < HALF ? plotAtCell(cl(f.x), cl(f.z)) : null); };
  const HELD = /^(dc:P08-00-B1|mall:|shore:)/, distOf = f => { const p = plotFor(f); return p ? p.d : ''; };
  const skip = f => HELD.test(String(f.id || ''));   // Civic Center too (mondo 11-23: "this is the main account, do the civic center too")
  const STYLE_KIT = { office: 'office', tower: 'office', factory: 'workshop', stucco: 'flat', residential: 'flat' };
  const nameOf = f => { const m = /P\d\d-\d\d-B\d/.exec(String(f.id || '')), p = m && plotOf[m[0].slice(0, 6)], b = p && p.buildings.find(q => q.id === m[0]); return (b && b.name) || (f.style === 'factory' ? 'workshop' : f.style === 'stucco' || f.style === 'residential' ? 'flat' : f.style === 'office' || f.style === 'tower' ? 'office' : ''); };
  /* the doors find-doors.js found with their ground outside on another level than the floor inside (WALKIN-X, 11-23): windows (mondo's rule) */
  const WINDOWS_AT = [[56.58, -252], [62.42, -252], [-40.42, -126], [-35.17, -126], [21, -7], [193.5, -217], [150.6, -175], [252, -140], [136.75, -126], [183.75, -84],
      [239.25, -126], [247.25, -126], [84, -54.89], [141.5, -42], [188, -52.5],
      /* 11-30, the doorway scan (a door's ground outside against its floor): back doors in the Hills' slope, one over a 1.75 m drop, the florist's under its terrace */
      [230.75, -252], [50.75, -252], [-3.5, -126], [120.75, -42]];
  const R = OPEN({ features, KITS, nameOf, skip, windowsAt: WINDOWS_AT });
  if (stage) { count.openDoorsLast = R.count; console.warn('[open doors, the last stage] ' + JSON.stringify(R.count)); if (process.env.DOORS_DUMP) R.say.forEach(l => console.log('DOORS ' + l)); return; }   // (the rows a district's `last` hook drew: its painted doors only)
  /* THE SHUT FRONTS: a textured building drawn with its own outside and no inside (its style paints a door on its front) opens on its front;
     TURN = the ones whose front faces no walked ground (find-doors.js: `sides walked`), turned to one that does */
  const TURN = { 'dc:in39': 180 }; let nS = 0;
  /* THE FILLERS (11-23, mondo: "what are the sprite buildings? ... just get rid of those or replace them with a different texture like the other
     buildings"): a sprite prism (building_N) has its door painted into its picture, so it can never open: these six stand as textured buildings
     of their own size instead (their key goes; the shut fronts below open them and a kit furnishes them). DC_KEEP_FILLERS=1 keeps the old look. */
  const FILLERS = ['dc:in48', 'dc:in68', 'dc:in82', 'dc:in100', 'dc:inM8', 'dc:inM10'];
  /* THE CUT DOORS (11-23, mondo: "use blender the cut the door out ... its just cutting out a rectangle of the building where the door is"): the
     pack buildings keep their photo look and wear the model with its painted doors cut out (data.js HQ_PACK_BUILDINGS `open`, bake-pack-pieces.py
     `holes`). Measured on the model (its frame: x across the front, z toward it): `wall` = its real walls [x0, x1, z0, z1] (the awning and the
     ledge stand 1.3 m out past the front one), `main` = the doorway [middle x, width, head, leaf, double], `gaps` = the other cut doors. The pack
     row goes hollow with bare doorways where its walls cross the doors; a lined room of no skin stands on the real walls inside it with the same
     doorways, the swinging leaves and the kit (none on a roof). */
  const PACK_CUT = {
      pack_bld_08: { wall: [-7.57, 7.57, -6.75, 5.65], main: [0.31, 1.3, 3.4, 'leaf_security', false], gaps: [[-6.65, 1.4, 2.75, 'leaf_office']] },
      pack_bld_09: { wall: [-8.31, 8.31, -6.79, 5.65], main: [3.625, 2.05, 2.95, 'leaf_lobby_glass_double', true], gaps: [[1.145, 1.25, 2.85, 'leaf_office'], [-7.3, 1.2, 3.05, 'leaf_entrance']] } };
  if (!process.env.DC_KEEP_FILLERS) features.slice().forEach(f => { if (!f || f.k !== 'texbuilding' || f.hollow || f.skin === false || skip(f)) return;
      const C = PACK_CUT[f.key], P0 = C && PACK_W[f.key]; if (!P0) return; const PB = { w: P0[0], d: P0[1] };
      const w = Math.max(2, +f.w || 8), d = Math.max(2, +f.d || 8), sc = w / PB.w, sz = d / PB.d, r3 = v => Math.round(v * 1000) / 1000;
      const gaps = C.gaps.map(g => ({ side: 'f', u: r3(g[0] * sc), w: r3(g[1] * sc), h: r3(g[2] * sc) }));
      Object.assign(f, { hollow: true, leaf: 'none', doorLx: r3(C.main[0] * sc), doorW: r3(C.main[1] * sc), doorH: r3(C.main[2] * sc), gaps });
      const lw = (C.wall[1] - C.wall[0]) * sc, ld = (C.wall[3] - C.wall[2]) * sz, lx = (C.wall[0] + C.wall[1]) / 2 * sc, lz = (C.wall[2] + C.wall[3]) / 2 * sz;
      const q = (+f.rot || 0) * Math.PI / 180, cq = Math.cos(q), sq = Math.sin(q), fz = (ld - 0.12) / 2 - 0.12;
      const row = { k: 'texbuilding', id: f.id + ':in', x: r3(f.x + lx * cq - lz * sq), z: r3(f.z + lx * sq + lz * cq), w: r3(lw), d: r3(ld), rot: +f.rot || 0, storeys: 1, seed: 1,
          skin: false, hollow: true, bareIn: false, keyIn: 'urban:PlasterWallGeneric3a', floorIn: 'urban:TileGeneric1a', ceilH: r3(3.9 * sc),
          doorLx: r3(C.main[0] * sc - lx), doorW: r3(C.main[1] * sc), doorH: r3(C.main[2] * sc), leaf: C.main[3], leafDouble: !!C.main[4],
          gaps: C.gaps.map(g => ({ side: 'f', u: r3(g[0] * sc - lx), w: r3(g[1] * sc), h: r3(g[2] * sc) })),
          inner: C.gaps.map(g => ({ x: r3(g[0] * sc - lx), z: r3(fz), rot: 0, w: r3(g[1] * sc), h: r3(g[2] * sc), leaf: g[3], double: false })) };
      if (typeof f.y === 'number') row.y = f.y; else { row.kit = KITS.kitFor(nameOf(f) || 'shop'); row.kitSeed = f.id; }
      features.push(row); count.packCut = (count.packCut || 0) + 1; });
  if (!process.env.DC_KEEP_FILLERS) features.forEach(f => { if (!f || f.k !== 'texbuilding' || FILLERS.indexOf(f.id) < 0 || typeof f.key !== 'string') return; delete f.key; count.fillers = (count.fillers || 0) + 1;
      if (typeof f.y === 'number') { Object.assign(f, { hollow: true, keyIn: 'urban:PlasterWallGeneric3a', floorIn: 'urban:TileGeneric1a' }); if ((+f.storeys || 1) > 2) f.inH = 6.68; } });
  features.forEach(f => { if (!f || f.k !== 'texbuilding' || f.hollow || f.skin === false || f.doorsOnly || typeof f.y === 'number' || skip(f)) return;
      if ((typeof f.key === 'string' && /^(pack_bld_\d\d|building_\d+|ancient_building|abandoned_building_\d|church_\d|shop)$/.test(f.key)) || /^walkin:/.test(String(f.id || ''))) return;
      if (TURN[f.id]) f.rot = (((+f.rot || 0) + TURN[f.id]) % 360 + 360) % 360;
      if ((+f.storeys || 2) > 2) f.inH = 6.68;
      f.kit = KITS.kitFor(nameOf(f) || STYLE_KIT[f.style] || ''); f.kitSeed = f.id; nS++; });
  count.openDoors = Object.assign({}, R.count, { fronts: nS });
  console.warn('[open doors] ' + JSON.stringify(count.openDoors));
  if (process.env.DOORS_DUMP) R.say.forEach(l => console.log('DOORS ' + l)); };
openDoors();
/* ── THE KITS (docs/interiors/kits.js, 2026-11-23, mondo: "If there is a door the player should be able to walk inside of it"): a walk-in row a
   district file marked `kit: 'shop' | 'flat' | 'office' | 'workshop' | 'kiosk' | 'clinic' | 'back'` (+ `kitSeed`, `kitTint`) is furnished here, after
   every district, before the polish: its arch row, its props and its ghost walls. A row with no `hollow` is opened (hollow + skin kept) first. ── */
const furnishKits = () => { const KITS = require(path.join(REPO, 'docs/interiors/kits.js')); let nK = 0;
  features.slice().forEach(f => { if (!f || f.k !== 'texbuilding' || !f.kit) return; f.hollow = true;
      const o = KITS.furnish(f, f.kit, { seed: f.kitSeed || f.id }); delete f.kit; delete f.kitSeed; delete f.kitTint;
      if (o.arch) features.push(o.arch); o.ghosts.forEach(g => features.push(g)); o.props.forEach(q => props.push(q)); nK++; });
  if (nK) { count.kits = (count.kits || 0) + nK; console.warn('[kits] ' + nK + ' walk-ins furnished'); } };
furnishKits();
/* ── THE ROOF FLIGHTS INSIDE (12-01, New Haven's real insides): a roof bridge's flight stands on the LOWER roof (THE LEVELS' roof bridges). When that
   roof is a walked plateau the open doors turned into a hollow two-storey building, the flight (a `ramp`, part of the ground field) stood INSIDE the
   building too: the floor under it read 7 m up (a walker stepping under it went up through the ceiling, a desk there stood on the roof). Such a flight
   becomes HUNG STEPS: one wall block a tread, its foot on the roof slab, lifted over the rooms below (a hung wall is no ground for the floor; the walker
   on the roof climbs the treads as before, the one inside walks under). ── */
const roofFlightsIn = () => {
    const inside = (b, x, z) => { const a = -(b.rot || 0) * Math.PI / 180, dx = x - b.x, dz = z - b.z, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
        return Math.abs(lx) < b.w / 2 && Math.abs(lz) < b.d / 2; };
    const hollows = features.filter(f => f && f.k === 'texbuilding' && f.hollow && typeof f.y !== 'number'); let n = 0;
    for (let i = features.length - 1; i >= 0; i--) {
        const f = features[i]; if (!f || f.k !== 'ramp' || !/^dc:roofstair:/.test(String(f.id || ''))) continue;
        const mx = (f.x0 + f.x1) / 2, mz = (f.z0 + f.z1) / 2, hb = hollows.find(b => inside(b, mx, mz)); if (!hb) continue;
        const g = f.h0 - (hb.storeys || 2) * 3.5, dh = f.h1 - f.h0, steps = Math.max(1, Math.ceil(dh / 0.35 - 1e-6)), L = Math.hypot(f.x1 - f.x0, f.z1 - f.z0), ux = (f.x1 - f.x0) / L, uz = (f.z1 - f.z0) / L, run = L / steps;
        const rows = [];
        for (let s = 0; s < steps; s++) {   // tread s: from (x0,z0) + s*run to + (s+1)*run, its top (s+1) rises up; the last at h1
            const a = s * run, b = (s + 1) * run, px = -uz * f.w / 2, pz = ux * f.w / 2, cx = f.x0 + ux * (a + b) / 2, cz = f.z0 + uz * (a + b) / 2;
            rows.push({ k: 'wall', id: f.id + ':' + s, x0: r3(cx + px), z0: r3(cz + pz), x1: r3(cx - px), z1: r3(cz - pz), t: r3(run), h: r3(f.h0 + dh * (s + 1) / steps - g), lift: r3(f.h0 - g - 0.3), rail: false, key: 'urban:ConcreteGeneric3a' });
        }
        features.splice(i, 1, ...rows); n++;
    }
    if (n) console.warn('[roof flights inside] ' + n + ' flight(s) hung over a building\'s rooms');
};
roofFlightsIn();
/* ── THE INTERIOR POLISH (docs/disaster-city/interior-polish.js; mondo 11-15: "rugs/carpets flickering ... do another polish pass on disaster
   city"): last of all, over every walk-in building whichever district wrote it: props beside a wall off the roof (`floor: true`), no two drawn
   faces on one plane, rugs onto the floor sheet, props onto the raised floor they stand in. It moves rows, it never drops one. ── */
if (!process.env.DC_NO_POLISH) count.interiorPolish = require(path.join(REPO, 'docs/disaster-city/interior-polish.js'))({ features, props, at: LV.at, REPO });   // DC_NO_POLISH=1: the room as the district files wrote it
if (!NORTH) lines[lvLine] = "                slope: { cells: { res: " + C + ", x0: " + gx(0) + ", z0: " + gx(0) + ", nx: 144, nz: 144, f: '" + LV.f64 + "', d: '" + LV.b64 + "' } },";
else {   /* THE ROOM PAST THE PLOTS, NORTH: one grid for the whole field's depth: the district's rows, the city's 144 (its east strip = the edge plots' height carried out,
            as the engine's clamp did), then the south strip the centred shell adds, sunk under the land and the bay past the city's old south line */
    const nr = NORTH.rows, nzAll = nr + 144 + nr, all = new Int16Array(NXP * nzAll * 4), fl = new Uint8Array(NXP * nzAll), SUNK = -900;
    for (let j = 0; j < nzAll; j++) for (let i = 0; i < NXP; i++) { const o = (j * NXP + i) * 4;
        if (j < nr) { const c = NORTH.cells[j * NXP + i]; for (let k = 0; k < 4; k++) all[o + k] = Math.round(c.h[k] * 100); fl[j * NXP + i] = c.floor ? 1 : 0; }
        else if (j < nr + 144) { const cy = j - nr, s = (cy * 144 + Math.min(143, i)) * 4; if (i < 144) { for (let k = 0; k < 4; k++) all[o + k] = LV.cm[s + k]; fl[j * NXP + i] = LV.flag[cy * 144 + i]; } else { all[o] = all[o + 1] = LV.cm[s + 1]; all[o + 2] = all[o + 3] = LV.cm[s + 3]; } }
        else for (let k = 0; k < 4; k++) all[o + k] = SUNK; }
    lines[lvLine] = "                slope: { cells: { res: " + C + ", x0: " + gx(0) + ", z0: " + r3(gx(0) - nr * C) + ", nx: " + NXP + ", nz: " + nzAll + ", f: '" + Buffer.from(fl).toString('base64') + "', d: '" + Buffer.from(all.buffer, all.byteOffset, all.byteLength).toString('base64') + "' } },"; }
/* ── THE SIGN FONTS (docs/disaster-city/sign-fonts.js; mondo 11-15: "do a font pass on all of the buildings that have text"): every
   'txt:' sign gets its typeface by its district and what it says, as a sixth field on its key. A district file keeps writing the plain key. */
{ const SIGN_FONTS = require(path.join(REPO, 'docs/disaster-city/sign-fonts.js')), cl = v => Math.max(0, Math.min(N * 12 - 1, Math.floor((v + HALF) / C)));
  const dOf = f => { const m = /P\d\d-\d\d/.exec(String(f.id || '')), p = (m && plotOf[m[0]]) || (typeof f.x === 'number' && typeof f.z === 'number' ? plotAtCell(cl(f.x), cl(f.z)) : null); return p ? p.d : ''; };
  const cityRows = features.filter(f => !/^(hills|shore):/.test(String(f.id || '')));   // (the Hills' rows keep the sheets and typefaces they stood in as their own room)
  /* THE BILLBOARDS (docs/disaster-city/billboards.js, the branding pass 11-20): lit adverts for the city's chains on the nightlife districts' roofs */
  { const BB = require(path.join(REPO, 'docs/disaster-city/billboards.js')).apply(cityRows, dOf, { props, streets }); BB.rows.forEach(r => features.push(r)); count.billboards = BB.boards; count.posters = BB.posters || 0; if (process.env.SIGNS_DUMP) BB.on.forEach(l => console.log('BILLBOARD ' + l)); }
  /* THE SIGN CHECK (docs/disaster-city/sign-check.js, the signage pass 11-22; mondo: "the signs are clipping into stuff"): a sign inside a wall, or with a
     surface standing just in front of it, is drawn out to the wall's face; the list is docs/disaster-city/sign-check.txt */
  { const SC = require(path.join(REPO, 'docs/disaster-city/sign-check.js')).fix(cityRows); count.signCheck = { signs: SC.signs, moved: SC.moved, left: SC.left, twins: SC.twins || 0 };
    if (!DRY) fs.writeFileSync(path.join(REPO, 'docs/disaster-city/sign-check.txt'), 'THE SIGN CHECK, written by node bake-disaster-city.js (docs/disaster-city/sign-check.js). MOVED = a sign that sat in or behind a surface, drawn out to its face. LEFT = a sign with something in the way that the check could not clear: its district thread moves it. TWIN = a smaller lettering that lay under a larger one on the same face, taken out.\n' + JSON.stringify(count.signCheck) + '\n' + SC.lines.join('\n') + '\n');
    if (process.env.SIGNS_DUMP) SC.lines.forEach(l => console.log('SIGNCHECK ' + l)); }
  const SW = process.env.SIGNS_DUMP ? {} : null, sf = SIGN_FONTS.apply(cityRows, dOf, SW), sp = SIGN_FONTS.apply(props, dOf, SW); count.signFonts = sf.signs + sp.signs;
  if (SW) for (const d of Object.keys(SW).sort()) console.log('SIGNS ' + d + ': ' + Object.keys(SW[d]).sort().map(w => w + ' x' + SW[d][w].length + ' [' + Math.min.apply(null, SW[d][w]) + '..' + Math.max.apply(null, SW[d][w]) + ']').join(' · '));
  /* THE URBAN DECAY PASS: every sheet key the districts wrote, renamed to the pack's sheet (see the file's head); then the check: none of the sheets mondo ruled out is left */
  if (UD) { count.urbanDecay = UD({ features: cityRows, props, dOf });
    const left = []; features.forEach(f => { ['key', 'keyIn', 'floorIn'].forEach(k => { if (UD.banned.indexOf(f[k]) >= 0) left.push(f[k]); }); (f.parts || []).forEach(p => ['key', 'keyTop', 'keyEnd', 'keyBase'].forEach(k => { if (UD.banned.indexOf(p[k]) >= 0) left.push(p[k]); })); });
    if (left.length) throw new Error('THE URBAN DECAY PASS: ' + left.length + ' ruled-out sheet(s) left: ' + JSON.stringify(left.slice(0, 6))); } }
/* A SQUARE'S FILL IS SQUARE (2026-11-22, the soft-lock hunt): the district files fill a square a crate stack, a vat or a counter stands on with an unseen wall of
   no length and the square's width (`t: 3.5`), and the walker's rule reads a wall of no length as a ROUND post. Four of them on four squares left a hole
   at the corner they share, half a metre across and as deep as the stacks: stepped into off their tops, never out of (the Rail service's crates, the Hangar
   apron's, the Water works' vats; two back-lot blocks in Southside the same, against the fence). `block: true` = data.js THE BOXES: square ends. */
const squareFills = () => { let n = 0; features.forEach(f => { if (f.k !== 'wall' || !f.ghost || f.block || !(f.t >= 2.9) || f.x0 == null) return; if (Math.hypot(f.x1 - f.x0, f.z1 - f.z0) <= f.t * 0.2) { f.block = true; n++; } }); return n; };
count.squareFills = squareFills();
/* THE DOORWAY IS CLEAR (2026-11-22, the soft-lock hunt, after the walker's rule learnt that a body must fit where it lands): a low unseen mass inside a walk-in
   (a round desk, a row of pews) is a thick wall row, and a thick row reaches half its thickness past each end. Five of them reached over the square just
   inside their building's door (the Library, the Science museum, a Faculty home, the Council annex, the Courthouse): the walker came in by hopping onto the
   desk, and on the desk the lintel is at its chest, so it never went out again. The row's end by the door is pulled back until the mat inside the door
   (the door's width, 1.5 m deep, a body's reach round it) is floor. Nothing is dropped; a row that cannot clear the mat is named. */
const doorwayClear = () => { let n = 0; const bad = [];
    features.forEach(b => { if (b.k !== 'texbuilding' || !b.hollow) return;
        const L = Math.max(2, +b.w || 8) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols;
        let col = Math.floor((cols - 1) / 2); if (isFinite(+b.door) && +b.door >= 1) col = Math.min(cols - 1, Math.round(+b.door) - 1);
        const lx = -L / 2 + (col + 0.5) * cw, d = Math.max(2, +b.d || 8), q = (+b.rot || 0) * Math.PI / 180, c = Math.round(Math.cos(q)), sn = Math.round(Math.sin(q));
        const W = (u, v) => [b.x + u * c - v * sn, b.z + u * sn + v * c], G = 0.45;
        const p0 = W(lx - cw / 2 - G, d / 2 + 0.2), p1 = W(lx + cw / 2 + G, d / 2 - 1.5 - G);
        const M = { x0: Math.min(p0[0], p1[0]), x1: Math.max(p0[0], p1[0]), z0: Math.min(p0[1], p1[1]), z1: Math.max(p0[1], p1[1]) };
        features.forEach(f => { if (f.k !== 'wall' || !f.ghost || f.x0 == null || !(f.t >= 1) || f.id) return; const hh = f.h != null ? f.h : f.y; if (!(hh <= 1.6)) return;
            const h = f.t / 2, over = () => Math.min(f.x0, f.x1) - h < M.x1 && Math.max(f.x0, f.x1) + h > M.x0 && Math.min(f.z0, f.z1) - h < M.z1 && Math.max(f.z0, f.z1) + h > M.z0;
            if (!over()) return;
            const ax = Math.abs(f.x1 - f.x0) >= Math.abs(f.z1 - f.z0) ? 'x' : 'z', a = ax + '0', e = ax + '1', lo = f[a] <= f[e] ? a : e, hi = lo === a ? e : a;
            const mid = (M[a] + M[e]) / 2, was = [f[lo], f[hi]];
            if ((f[lo] + f[hi]) / 2 < mid) f[hi] = r3(Math.max(Math.min(f[lo], M[a] - h - 0.02), Math.min(f[hi], M[a] - h - 0.02)));
            else f[lo] = r3(Math.min(Math.max(f[hi], M[e] + h + 0.02), Math.max(f[lo], M[e] + h + 0.02)));
            if (f[lo] > f[hi]) { const t = f[lo]; f[lo] = f[hi]; f[hi] = t; }
            if (over()) { f[lo] = was[0]; f[hi] = was[1]; bad.push(b.id + ' ' + J(f)); } else n++; }); });
    if (bad.length) console.warn('[doorway clear] ' + bad.length + ' mass(es) still on a door mat:\n  ' + bad.slice(0, 12).join('\n  '));
    return n; };
count.doorwayClear = doorwayClear();
/* THE RAIL RIDES THE BRIDGE (2026-11-22, the soft-lock hunt): the boardwalk's spear rail runs straight over the canal's mouth on the boardwalk's bridge, and a
   rail row follows the GROUND: over the canal it stood on the bed and hung off the banks' slopes at head height, a fence across the water. The canal's last
   16 m west of it was a pen (2 m of sheer wall, the steps at the far end beyond the rail). A rail that crosses a canal bridge along its edge is cut in
   three and the middle piece is laid at the deck's height (`y`), so the wader passes under it. */
const railOnBridge = () => { let n = 0; const add = [];
    features.forEach(br => { if (br.k !== 'bridge' || !br.absY || !/^dc:canal:/.test(br.id || '') || br.x0 !== br.x1) return;
        const bx0 = br.x0 - br.w / 2, bx1 = br.x0 + br.w / 2, bz0 = Math.min(br.z0, br.z1), bz1 = Math.max(br.z0, br.z1);
        features.forEach(f => { if (f.k !== 'rail' || f.y != null || f.pts || f.arc || f.x0 !== f.x1 || !(f.x0 > bx0 - 0.05 && f.x0 < bx1 + 0.05)) return;
            const z0 = Math.min(f.z0, f.z1), z1 = Math.max(f.z0, f.z1), a = Math.max(z0, bz0), b = Math.min(z1, bz1); if (!(b - a > 1)) return;
            const rest = [[z0, a], [b, z1]].filter(g => g[1] - g[0] > 0.3);
            const mk = (g, y) => { const r = Object.assign({}, f, { z0: r3(g[0]), z1: r3(g[1]) }); if (y != null) r.y = y; return r; };
            Object.assign(f, mk([a, b], br.y)); rest.forEach(g => add.push(mk(g, null))); n++; }); });
    add.forEach(r => { delete r.y; features.push(r); });
    return n; };
count.railOnBridge = railOnBridge();
/* THE STAIR IS CLEAR (2026-11-24, mondo on a University stair: "can you fix this hedge going into it as well"): a boundary run on a plot line stops at the
   square where a crossing's flight stands, so its end met the flight's side exactly, and a row is drawn half its thickness past each end: the 0.9 m
   hedge reached 0.45 m over the treads and the railing (a wall 0.15 m, a rail its posts). Any fence / hedge / wall row whose end reaches into a flight
   (a crossing's stair, a door stoop, a roof stair) is pulled back to stand clear of its side. Nothing is dropped; a row wholly on a flight is named. */
const stairClear = () => { let n = 0; const bad = [];
    const fl = features.filter(f => f.k === 'ramp' && f.stairs && f.x0 != null && f.w > 0 && (f.x0 === f.x1 || f.z0 === f.z1)).map(f => { const h = f.w / 2 + 0.05;
        return f.x0 === f.x1 ? { x0: f.x0 - h, x1: f.x0 + h, z0: Math.min(f.z0, f.z1) - 0.05, z1: Math.max(f.z0, f.z1) + 0.05, id: f.id } : { x0: Math.min(f.x0, f.x1) - 0.05, x1: Math.max(f.x0, f.x1) + 0.05, z0: f.z0 - h, z1: f.z0 + h, id: f.id }; });
    features.forEach(f => { if ((f.k !== 'wall' && f.k !== 'rail') || f.ghost || f.x0 == null || f.pts || f.arc || f.y != null) return;
        if (f.x0 !== f.x1 && f.z0 !== f.z1) return;
        const h = f.k === 'wall' ? (+f.t || 0.3) / 2 : 0.15;
        fl.forEach(M => {
            const over = () => Math.min(f.x0, f.x1) - h < M.x1 && Math.max(f.x0, f.x1) + h > M.x0 && Math.min(f.z0, f.z1) - h < M.z1 && Math.max(f.z0, f.z1) + h > M.z0;
            if (!over()) return;
            const ax = f.z0 === f.z1 ? 'x' : 'z', a = ax + '0', e = ax + '1', lo = f[a] <= f[e] ? a : e, hi = lo === a ? e : a, was = [f[lo], f[hi]];
            if ((f[lo] + f[hi]) / 2 < (M[a] + M[e]) / 2) f[hi] = r3(Math.min(f[hi], M[a] - h - 0.02)); else f[lo] = r3(Math.max(f[lo], M[e] + h + 0.02));
            if (f[hi] - f[lo] < 0.3 || over()) { f[lo] = was[0]; f[hi] = was[1]; bad.push(M.id + ' ' + J(f)); } else n++; }); });
    if (bad.length) console.warn('[stair clear] ' + bad.length + ' row(s) still on a flight:\n  ' + bad.slice(0, 12).join('\n  '));
    return n; };
count.stairClear = stairClear();
const featLine = lines.length, featN = features.filter(f => f.k !== 'gone').length;
features.forEach(f => { if (f.k !== 'gone') lines.push("                    " + J(f) + ","); });
lines.push("                ],");
lines.push("                /* the cars: the ring (west avenue, the north street, the east avenue, the cross street), never the response streets round the mall */");
lines.push("                traffic: " + J(TRAFFIC) + ",");
lines.push("                /* THE CITY TRAFFIC: the junctions with traffic lights, and Bus Line 1's stops (the point the bus waits at, its sign poles) */");
lines.push("                signals: " + J(SIGNALS) + ",");
lines.push("                busStops: " + J(busStops) + ",");
lines.push("            },");
const dj = o => "wall: 'free', x: " + o.x + ", z: " + o.z + ", face: " + o.face + (o.noEntrance ? ", noEntrance: true" : "") + (o.frame ? ", frame: " + J(o.frame) : "") + (o.bare ? ", bare: true" : "") + (o.gate ? ", gate: " + J(o.gate) : "");   // noEntrance: a door a district hung inside its own building (no sprite entrance building)
lines.push("            doors: [");
dcCtx.doors.forEach(d => lines.push("                " + J(d) + ",   // (a district's own door: ctx.doors)"));
/* ONE BEACH (2026-11-20): the way to the harbour is THE LONG PIER, walked (way `open`): the door stands at the pier's far end, out over the water off the
   Shore (districts/W.js `harbour`). Was a door on Bayside's boardwalk (JOIN.harbour, the plot "Boardwalk exit"), a jump to a second beach. */
{ const HB = (DISTRICTS.map(m => m.harbour).filter(Boolean)[0]) || JOIN.harbour;
  lines.push("                { id: 'harbour', wall: 'free', x: " + HB.x + ", z: " + HB.z + ", face: " + HB.face + ", leaf: null, way: 'open', passage: { len: 10, deep: 4, w: 7 }, label: 'THE HARBOUR', sub: 'THE LONG PIER · OUT TO THE QUAY AND THE FLYING DUTCHMAN', action: { room: 'site_prebuilt_bermuda_beach', at: 'quay' },");
  lines.push("                  desc: 'The pier runs on out over the water: a red shed on a stone quay, a lighthouse on a breakwater, and a ship that has been at anchor since the evacuation.' },"); }
/* a district file may move one of these doors into its own building (`joins = { tower: { x, z, face, sub } }`): Hero Plaza stands THE TOWER at the
   lift bank of its walk-in lobby (mondo 11-13 22:30 "keep the new lobby"), so the plaza doorway is the lobby's own */
DISTRICTS.forEach(m => Object.keys(m.joins || {}).forEach(k => { if (JOIN[k]) Object.assign(JOIN[k], m.joins[k]); }));
const joinSub = (k, d) => (JOIN[k] && JOIN[k].sub) || d;
lines.push("                { id: 'tower', " + dj(JOIN.tower) + ", leaf: 'leaf_entrance', label: 'THE TOWER', sub: '" + joinSub('tower', 'THE PLAZA DOORS · INTO THE LOBBY') + "', action: { room: 'site_prebuilt_downtown_lobby', at: 'avenue' },");
lines.push("                  desc: 'The tower\\'s other doors, onto the avenue. The lobby is behind them, the intersection is behind the lobby, and the tower is above all of it for the rest of the year.' },");
lines.push("                { id: 'mall', " + dj(JOIN.mall) + ", leaf: null, proc: 'glass_slide', wide: true, label: 'THE MALL', sub: 'THE MAIN ENTRANCE · INTO THE MALL', action: { room: 'site_prebuilt_bayside_mall', at: 'main' },");   // THE BAYSIDE MALL (2026-11-20): the one building's own room (bake-mall.js); the door stands at its main doors (districts/B.js joins.mall)
lines.push("                  desc: 'The mall\\'s main entrance: sliding glass, a mat that says WELCOME, a sign that says OPEN and a smaller one, taped under it, that says NOTHING HAPPENED HERE.' },");
lines.push("                { id: 'metro', " + dj(JOIN.metro) + ", way: 'stairway', passage: { w: 2.9, h: 2.6, len: 7, deep: 5.2, rise: " + r3(-JOIN.metroWell / 7) + ", land: 3.2 },");   // THE STAIR IS REAL: the well's own flight is the passage
lines.push("                  label: 'THE METRO', sub: 'THE STAIR DOWN · THE PLATFORM', action: { room: 'site_prebuilt_downtown_subway', at: 'street' },");
lines.push("                  desc: 'A stair down under a sign for every line. The platform under the tower has never once been touched; this is the other way onto it.' },");
/* THE SUBWAY's other four stair heads (STATIONS): the same stair, shorter (it runs down inside the kiosk) */
STATIONS.forEach(S => { lines.push("                { id: '" + S.door + "', " + dj(S.at) + ", way: 'stairway', station: '" + S.id + "', passage: { w: 2.9, h: 2.6, len: 7, deep: 5.2, rise: " + r3(-S.well / 7) + ", land: 3.2 },");
    lines.push("                  label: 'THE SUBWAY', sub: 'THE STAIR DOWN · " + S.name + " STATION', action: { room: 'site_prebuilt_downtown_subway', at: 'street' },");
    lines.push("                  desc: 'A stair down under a green kiosk. One platform, one train: it runs the loop under the city and back to the building.' },"); });
lines.push("                { id: 'sewer', " + dj(JOIN.sewer) + ", leaf: null, way: 'manhole', label: 'THE SEWERS', sub: 'THE PUMP COURT MANHOLE · DOWN INTO THE CULVERTS', action: { room: 'site_prebuilt_downtown_underworld', at: 'pump' },");   // the Sewers' one room (2026-11-16; was the retired downtown_sewers) · THE MANHOLES (2026-11-30): a manhole in the pavement, no door in a building
lines.push("                  desc: 'A manhole in the pavement before the pumping station, its cover dragged off and never put back. The ladder goes down further than the tower ever went up.' },");
lines.push("            ],");
lines.push("            counters: [],");
lines.push("            props: [");
/* THE ROADS JOIN AGAIN: nothing stands in a driving lane. A piece on the ground within 3.2 m of a traffic line's middle (a bin or a shelter
   on a pavement band that crosses a street, a car parked askew) is drawn out sideways to the kerb walk, 7.9 m from the middle. Never dropped. */
const clearLanes = () => { let n = 0; props.forEach(q => { if (q.y || q.floor || /drain|manhole|street_signal|bus_stop_sign/.test(q.key)) return;
    for (const t of TRAFFIC) for (let k = 0; k + 1 < t.pts.length; k++) { const a = t.pts[k], b = t.pts[k + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, u = Math.max(0, Math.min(1, ((q.x - a[0]) * dx + (q.z - a[1]) * dz) / L / L));
        const ox = q.x - a[0] - dx * u, oz = q.z - a[1] - dz * u, dd = Math.hypot(ox, oz);
        /* THE ROAD AUDIT (mondo 11-15): the cars drive 3.5 m off this line (2.5..4.5 m), which the 3.2 m rule above never looked at. A thing
           standing on a road square in that band goes too: a parked vehicle to the kerb lane (5.25 m off), anything else to the pavement.
           Not on the two narrow lanes (no kerb lane there, and their pavement starts at 3.5 m). */
        const band = dd >= 3.2 && dd < 4.6 && cellAt(cellOf(q.x), cellOf(q.z)) === 'R' && !NARROW.some(g => (g[0][0] === a[0] && g[0][1] === a[1] && g[1][0] === b[0] && g[1][1] === b[1]) || (g[1][0] === a[0] && g[1][1] === a[1] && g[0][0] === b[0] && g[0][1] === b[1]));
        if (dd >= 3.2 && !band) continue;
        const to = (band && /^car_|fire_truck|_bus$|^truck/.test(q.key)) ? 5.25 : 7.9;
        const nx = -dz / L, nz = dx / L, sgn = (ox * nx + oz * nz) >= 0 ? 1 : -1, cross = (ox * nx + oz * nz);
        q.x = r3(q.x + nx * (sgn * to - cross)); q.z = r3(q.z + nz * (sgn * to - cross)); n++; return; } });
  count.laneCleared = (count.laneCleared || 0) + n; };
clearLanes();
const propsLine = lines.length, propsN = props.length;
props.forEach(f => lines.push("                " + J(f) + ","));
lines.push("            ],");
lines.push("            agents: [], npcSpots: [" + npcSpots.map(J).join(", ") + "],");
lines.push("            spawn: { x: " + r3(JOIN.bay.x - 3.5) + ", z: " + JOIN.bay.z + ", face: 270 },");
lines.push("        },");
lines.push("        /* DC144-END */");
let block = lines.join('\n') + '\n';
/* ── THE EXTERIOR POLISH (docs/disaster-city/exterior-polish.js; mondo 11-15: "do an exterior pass too ... Bench clipping through a wall or
   curb, probably from the elevation pass"): the game stands a prop on the COMPILED ground, which no pass above can read (the room has to
   exist first). So the room as written so far is compiled here, headless, from a scratch copy of data.js; every outdoor prop is then put
   on the real ground (off the wall tops, off the steps of the levels, the left-out ones back in) and the props are written again.
   It moves rows, it never drops one. DC_NO_EXT=1 = the room without it. ── */
if (!process.env.DC_NO_EXT) {
    const cur = fs.readFileSync(path.join(REPO, 'data.js'), 'utf8'), e0 = cur.indexOf('        /* DC144-BEGIN'), e1 = cur.indexOf('        /* DC144-END */\n');
    if (e0 < 0 || e1 < e0) console.warn('THE EXTERIOR POLISH: no DC144 block in data.js yet, run the tool a second time');
    else {
        const tmp = path.join(require('os').tmpdir(), 'dc-ext-' + process.pid + '.js');
        fs.writeFileSync(tmp, cur.slice(0, e0) + block + cur.slice(e1 + '        /* DC144-END */\n'.length));
        let sb = null; try { sb = require(path.join(REPO, 'load-data.js')).loadGameData({ quiet: true, file: tmp }); } finally { try { fs.unlinkSync(tmp); } catch (e) {} }
        count.exteriorPolish = require(path.join(REPO, 'docs/disaster-city/exterior-polish.js'))({ sb, props, ctx: dcCtx, dropped: dcCtx.dropped || [] });
        clearLanes();   // (the polish put a left-out piece back: not into a lane)
        clearStations();   // (... nor into a subway kiosk)
        lines.splice(propsLine, propsN, ...props.map(f => "                " + J(f) + ","));
        block = lines.join('\n') + '\n';
    }
}
/* THE LAST STAGE (2026-11-16, Hero Plaza's planted beds): a district file's `last(ctx)` runs here, after the exterior polish, when every prop
   stands where the game will draw it (a row glued to a prop, a hedge in a planter, is written at the prop's real place). The rows are written
   again; the polish and the passes before it are NOT run again, so a `last` hook adds only drawn rows they do not read and moves nothing. */
if (DISTRICTS.some(m => typeof m.last === 'function')) { dcRun('last'); clearStations();
    openDoors('last'); furnishKits(); roofFlightsIn();   // THE OPEN DOORS: the painted doors the `last` hooks drew (the bay's shutters), and a kit in any row they opened
    const pNow = lines.slice(propsLine).findIndex(l => l === "            ],");
    lines.splice(propsLine, pNow, ...props.map(f => "                " + J(f) + ","));
    squareFills(); doorwayClear(); railOnBridge();
    lines.splice(featLine, featN, ...features.filter(f => f.k !== 'gone').map(f => "                    " + J(f) + ","));
    block = lines.join('\n') + '\n'; }
/* ── THE SPREAD (docs/disaster-city/spread.js, 2026-11-27, mondo: "it really doesn't feel that big ... more side streets and scenic routes ... the highway
   could actually go through the city"): everything above builds the COMPACT city (12 x 12 plots, every district file in its home frame). The spread
   sets the nine districts apart and lays the highway, Bluff Drive, the two avenues, the parkway and Desert View Drive on the new ground between
   them; it writes the room again. A place the rows below name (a join, a marker) is a compact place: it goes through SPREAD.map first.
   DC_COMPACT=1 = the room without it (the compact city, to compare). ── */
const SPREAD = require('./docs/disaster-city/spread.js'), SPREAD_ON = !process.env.DC_COMPACT, spreadAt = (x, z) => SPREAD_ON ? SPREAD.map(x, z) : [x, z];
if (SPREAD_ON) { const i = block.indexOf('site_prebuilt_downtown_streets: {'), e = block.indexOf('        /* DC144-END */');
    const sp = SPREAD.apply(block.slice(i, e), { seamWalks, cells: Array.from({ length: 144 }, (_, cy) => Array.from({ length: 144 }, (_, cx) => cellAt(cx, cy)).join('')) }); block = block.slice(0, i) + sp.text + block.slice(e);
    /* THE NEIGHBOURHOODS (docs/disaster-city/neighborhoods-pass.js, 2026-12-25): Southside, Industrial, Sports and Entertainment, piece by piece on the
       finished room, before the passes below read it. DC_NO_HOODS=1 = the room without it. */
    if (!process.env.DC_NO_HOODS) { const nh = require('./docs/disaster-city/neighborhoods-pass.js')({ room: sp.room, LOG: !!process.env.DC_HOOD_LOG }); count.hoods = nh.tally; nh.say.forEach(q => console.warn('THE NEIGHBOURHOODS: ' + q));
        /* THE JAZZ CLUB (docs/disaster-city/jazz-club.js, 2026-12-25): A Minor Catastrophe on the bakery's lot, the bakery across the boulevard. DC_NO_JAZZ=1 = the room without it. */
        if (!process.env.DC_NO_JAZZ) { const jz = require('./docs/disaster-city/jazz-club.js')({ room: sp.room }); count.jazz = jz.tally; jz.say.forEach(q => console.warn('THE JAZZ CLUB: ' + q)); }
        /* THE SWEEP, INDUSTRIAL + SOUTHSIDE (docs/disaster-city/sweep-IR.js, 2026-12-28): lit windows, dressed walls, three found-object giants, paving, wild flowers. DC_NO_SWEEP=1 = the room without it. */
        if (!process.env.DC_NO_SWEEP) { const sw = require('./docs/disaster-city/sweep-IR.js')({ room: sp.room }); count.sweepIR = sw.tally; sw.say.forEach(q => console.warn('THE SWEEP, I + R: ' + q)); }
        /* THE SWEEP, HERO PLAZA + THE UNIVERSITY (docs/disaster-city/sweep-HU.js, 2026-12-28): one thing to walk to in every empty court, patterned floors, coloured lamps, lit windows. DC_NO_SWEEP_HU=1 = the room without it. */
        if (!process.env.DC_NO_SWEEP_HU) { const hu = require('./docs/disaster-city/sweep-HU.js')({ room: sp.room }); count.sweepHU = hu.tally; hu.say.forEach(q => console.warn('THE SWEEP H + U: ' + q)); }
        /* THE DUSK DISTRICTS (docs/disaster-city/sweep-BE.js, 2026-12-28): what stands in Bayside's and Entertainment's empty courts and on their long walls. DC_NO_SWEEP_BE=1 = the room without it. */
        if (!process.env.DC_NO_SWEEP_BE) { const be = require('./docs/disaster-city/sweep-BE.js')({ room: sp.room }); count.sweepBE = be.tally; be.say.forEach(q => console.warn('THE DUSK DISTRICTS: ' + q)); }
        const b0 = block.indexOf('site_prebuilt_downtown_streets: {'); block = block.slice(0, b0) + sp.write() + block.slice(block.indexOf('        /* DC144-END */')); }
    /* THE CLEAR WALK (docs/disaster-city/sidewalk-pass.js; mondo 11-30, by the mall's canal doors: "this little walkway/sidewalk outside the mall is too thin
       to have a bench just randomly placed in the middle, this is the lazy and bad placement and layout we are trying to fix. Fix this and any other
       similar issues with the sidewalks"): LAST OF ALL, on the finished room (every district's `last` hook, the spread's new ground, the Hills, the
       harbour), compiled headless once more: every piece of street furniture that stands in a walk's walking line, or leaves under 1.5 m to pass, goes to
       the frontage band (its back on the wall) or the kerb band. It moves rows, it never drops one. DC_NO_WALK=1 = the room without it (two minutes
       faster); DC_WALK_LOG=1 prints every move. `node find-cramped.js` lists what is left. */
    if (!process.env.DC_NO_WALK) { const cur = fs.readFileSync(path.join(REPO, 'data.js'), 'utf8'), e0 = cur.indexOf('        /* DC144-BEGIN'), e1 = cur.indexOf('        /* DC144-END */\n');
        if (e0 < 0 || e1 < e0) console.warn('THE CLEAR WALK: no DC144 block in data.js yet, run the tool a second time');
        else { const tmp = path.join(require('os').tmpdir(), 'dc-walk-' + process.pid + '.js'), RID = 'site_prebuilt_downtown_streets';
            fs.writeFileSync(tmp, cur.slice(0, e0) + block + cur.slice(e1 + '        /* DC144-END */\n'.length));
            let sb = null; try { sb = require(path.join(REPO, 'load-data.js')).loadGameData({ quiet: true, file: tmp }); } finally { try { fs.unlinkSync(tmp); } catch (e2) {} }
            const info = sb.hqTerrainInfo(RID), T = sp.room.terrain, segs = [];
            (T.gen.streets || []).forEach(st => { for (let k = 0; k + 1 < st.pts.length; k++) segs.push([st.pts[k], st.pts[k + 1], st.w / 2]); });
            /* THE PLACED STREET (docs/disaster-city/place-pass.js, 2026-12-25) first, on the same finished room: doors clear, pots in pairs, bins at benches, racks where people
               pass, boxes round the back, a hedge in every bare bed; then THE CLEAR WALK over what it moved. DC_NO_PLACE=1 = without it; DC_PLACE_LOG=1 prints every move. */
            const passOpt = { props: sp.room.props, features: T.features, lamps: T.gen.lamps, busStops: T.busStops, signals: T.signals, CAT: require('vm').runInContext('DOOR_HQ.catalogue', sb),
                C, HALF: -SPREAD.X0, HALFZ: -SPREAD.Z0, REPO, fix: true, beds: T.beds, height: (x, z) => { try { return sb.hqTerrainHeight(info, x, z); } catch (e2) { return null; } },
                feet: (x, z) => { try { return sb.hqTerrainFeet(info, x, z, null); } catch (e2) { return null; } }, wet: (x, z) => { try { return !!sb.hqTerrainFluidAt(info, x, z); } catch (e2) { return false; } },
                road: (x, z) => { for (const g of segs) { const a = g[0], b = g[1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= g[2]) return true; } return false; } };
            if (!process.env.DC_NO_PLACE) count.placed = require(path.join(REPO, 'docs/disaster-city/place-pass.js'))(Object.assign({ LOG: !!process.env.DC_PLACE_LOG }, passOpt)).tally;
            /* THE BARE SQUARES, Financial + Civic Center (docs/disaster-city/sweep-FC.js, 2026-12-28): a thing to walk to and a marble pattern on each, the blank walls lit. DC_NO_SWEEP_FC=1 = without it */
            if (!process.env.DC_NO_SWEEP_FC) { const FC = require(path.join(REPO, 'docs/disaster-city/sweep-FC.js'))({ room: sp.room, feet: passOpt.feet, LOG: !!process.env.DC_SWEEP_LOG }); count.sweepFC = FC.tally; FC.say.forEach(q => console.warn('THE BARE SQUARES F + C: ' + q)); }
            const W = require(path.join(REPO, 'docs/disaster-city/sidewalk-pass.js'))(Object.assign({ LOG: !!process.env.DC_WALK_LOG, skip: require(path.join(REPO, 'docs/disaster-city/coast-hills-polish.js')).atBed }, passOpt));
            if (!process.env.DC_NO_PLACE) { const PP = require(path.join(REPO, 'docs/disaster-city/place-pass.js')); count.signs = PP.signs(T.features, !!process.env.DC_PLACE_LOG); count.ledges = PP.ledges(T.features); }   // the boards on their canopies; the ledges' undersides
            count.clearWalk = W.tally; W.report.filter(r => /^left/.test(r.act)).forEach(r => console.warn('THE CLEAR WALK: ' + r.why + ' ' + r.key + ' at ' + r.x + ', ' + r.z + ' ' + r.act));
            const b0 = block.indexOf('site_prebuilt_downtown_streets: {'); block = block.slice(0, b0) + sp.write() + block.slice(block.indexOf('        /* DC144-END */')); } }
    console.log('THE SPREAD ' + JSON.stringify(sp.count)); sp.say.forEach(q => console.warn('THE SPREAD: ' + q));
    Object.values(JOIN).forEach(o => { if (o && typeof o.x === 'number' && typeof o.z === 'number') { const m = SPREAD.map(o.x, o.z); o.x = m[0]; o.z = m[1]; } }); }
console.log(JSON.stringify(Object.assign({ features: features.length, props: props.length, streets: streets.length, bytes: block.length }, count)));
if (process.env.DC_DUMP) fs.writeFileSync(process.env.DC_DUMP, JSON.stringify({ C, HALF, PAL, NXP, paint: Array.from(paint), features, props, bInfo, streets, cells: Array.from({ length: 144 }, (_, cy) => Array.from({ length: 144 }, (_, cx) => cellAt(cx, cy)).join('')), plots: PLAN.plots.map(p => ({ id: p.id, x: p.x, y: p.y, d: p.d, name: p.name })), districts: Object.keys(D).map(k => ({ id: k, label: D[k].label })) }));
if (DRY) process.exit(0);
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const b0 = src.indexOf('        /* DC144-BEGIN'), b1 = src.indexOf('        /* DC144-END */\n');
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + '        /* DC144-END */\n'.length);
else {
    const anchor = "        /* ── THE STREETS — the city round the ring road: the circuit, the traffic, the deck, the collapse ── */\n";
    const at = src.indexOf(anchor); if (at < 0) { console.error('anchor not found'); process.exit(1); }
    src = src.slice(0, at) + block + src.slice(at);
}
/* THE JOINS: the rows outside the markers that named a spot in the old streets (each found by its own text; a rerun re-writes the same rows) */
const sub = (re, to, what) => { if (!re.test(src)) { console.warn('JOIN not found:', what); return; } src = src.replace(re, to); };
/* the old streets room keeps its place in the file under a new id (its fight board is cut from it: HQ_ARENA_RULES) */
const blockEnd = src.indexOf('        /* DC144-END */');
{ const i = src.indexOf("        site_prebuilt_downtown_streets: {\n            label: 'DISASTER CITY · DOWNTOWN',", blockEnd);
  if (i > 0) { src = src.slice(0, i) + "        site_prebuilt_downtown_oldstreets: {   // THE OLD STREETS (2026-11-13): replaced by the 144 plots above (mondo's decision); kept, unlinked, as the room the site's fight board is cut from\n            label: 'DISASTER CITY · DOWNTOWN'," + src.slice(i + "        site_prebuilt_downtown_streets: {\n            label: 'DISASTER CITY · DOWNTOWN',".length);
      const j = src.indexOf("kind: 'box', site: 'prebuilt_downtown', part: 'streets',", i); src = src.slice(0, j) + "kind: 'box', site: 'prebuilt_downtown', part: 'oldstreets'," + src.slice(j + "kind: 'box', site: 'prebuilt_downtown', part: 'streets',".length); } }
['stadium_sewers', 'garage_taxi', 'streets_drain', 'docks_sewer', 'sewers_power', 'ranch_lodge', 'lodge_olympus', 'grove_lodge'].forEach(id => {
    const i = src.indexOf("{ id: '" + id + "',"); if (i < 0) { console.warn('JOIN link not found:', id); return; }
    const seg = src.slice(i, i + 900), o = JOIN[id];
    const out = seg.replace(/(\{ site: 'prebuilt_downtown', part: 'streets', )[^\n]*?(sub: )/, "$1wall: 'free', x: " + o.x + ", z: " + o.z + ", face: " + o.face + ", $2");
    if (out === seg) console.warn('JOIN link end not found:', id); src = src.slice(0, i) + out + src.slice(i + 900);
});
sub(/(prebuilt_downtown:  \{ room: 'site_prebuilt_downtown_streets',  door: \{ id: 'bay', )[^}]*\}/, "$1wall: 'free', x: " + JOIN.bay.x + ", z: " + JOIN.bay.z + ", face: " + JOIN.bay.face + " }", 'entry');
/* THE OLD SITES RETIRED (2026-11-16): DOOR HQ's stadium, Strip and Lodge bay doors stand in this room now */
[['prebuilt_stadium', 'bay_stadium'], ['prebuilt_strip', 'bay_strip'], ['prebuilt_lodge', 'bay_lodge']].forEach(([site, k]) =>
    sub(new RegExp('(' + site + ': +\\{ room: \'site_prebuilt_downtown_streets\', +door: \\{ id: \'' + k + '\', )[^}]*\\}'), "$1wall: 'free', x: " + JOIN[k].x + ", z: " + JOIN[k].z + ", face: " + JOIN[k].face + " }", 'entry ' + site));
/* THE DISTRICT MOVE: the residents' table (HQ_CITY_RESIDENTS, outside the markers) reads a district's block and the beach's box */
sub(/(\n    districts: )\{[^}]*\}(,   \/\/ a district's first plot)/, "$1{ " + Object.keys(MOVE.to).map(k => k + ': [' + MOVE.to[k][0] + ', ' + MOVE.to[k][1] + ']').join(', ') + " }$2", 'residents districts');
{ const b0 = spreadAt(256, 96 + DELTA.B[1] * 42 + 1), b1 = spreadAt(304, 246 + DELTA.B[1] * 42 - 1);
  sub(/(\n    beach: )\[[-\d., ]+\]/, "$1[" + b0[0] + ", " + (b0[1] - 1) + ", " + b1[0] + ", " + (b1[1] + 1) + "]", 'residents beach'); }
const hero = (h => spreadAt(h[0], h[1]))(pc(plotNamed('Hero plaza')));
sub(/site_prebuilt_downtown_streets: \{ x: [-\d.]+, z: [-\d.]+ \},(   \/\/ DISASTER CITY: the plaza)/, "site_prebuilt_downtown_streets: { x: " + hero[0] + ", z: " + r3(hero[1] + 1.75) + " },$1", 'marker');
sub(/city: \{ room: 'site_prebuilt_downtown_streets', x: [-\d.]+, z: [-\d.]+, face: \d+ \}/, "city: { room: 'site_prebuilt_downtown_streets', x: " + r3(hero[0] - 3.5) + ", z: " + r3(hero[1] + 1.75) + ", face: 90 }", 'hub');
const tapeB = (b => { const m = spreadAt(b.x, b.z); return { x: m[0], z: m[1] }; })(bInfo.find(b => b.roof && b.d === 'R') || bInfo.find(b => b.roof));
sub(/site_prebuilt_downtown_streets: \{ tape: \{ x: [-\d.]+, z: [-\d.]+ \} \}/, "site_prebuilt_downtown_streets: { tape: { x: " + tapeB.x + ", z: " + tapeB.z + " } }", 'tape');
src = src.replace(/prebuilt_downtown: \{ room: 'site_prebuilt_downtown_streets', x: -24\.5, z: -14, r: 2\.6 \}/, "prebuilt_downtown: { room: 'site_prebuilt_downtown_oldstreets', x: -24.5, z: -14, r: 2.6 }");
src = src.replace(/prebuilt_downtown: \{"room":"site_prebuilt_downtown_streets"/g, 'prebuilt_downtown: {"room":"site_prebuilt_downtown_oldstreets"');
fs.writeFileSync(file, src);
/* THE LONG LEGS, the last step (see the levels pass): the rows marked `_legs` are read back from the written room, each post measured against the game's
   own ground (the lowest of four points a hair apart: a post on the line between two squares takes the lower one), and a row with a grown post is
   written again on its line. The mark is taken off every row. */
if (SPREAD_ON) {
    const sb = require(path.join(REPO, 'load-data.js')).loadGameData({ quiet: true });
    const grown = JSON.parse(require('vm').runInContext(`(() => { const r3 = v => Math.round(v * 1000) / 1000; const longLegs = ${SPREAD.longLegs.toString()};
        const id = 'site_prebuilt_downtown_streets', info = hqTerrainInfo(id), T = DOOR_HQ.rooms[id].terrain, seen = {}, out = {};
        const at = (x, z) => Math.min(hqTerrainHeight(info, x - 0.02, z - 0.02), hqTerrainHeight(info, x + 0.02, z - 0.02), hqTerrainHeight(info, x - 0.02, z + 0.02), hqTerrainHeight(info, x + 0.02, z + 0.02));
        T.features.forEach(f => { if (f && f.id) seen[f.id] = (seen[f.id] || 0) + 1; });
        /* a row with no mark that stands on the ground all the same (a district's own late row with its height written by hand: Bayside's lifeguard towers, the skate park's sign) */
        T.features.forEach(f => { if (!f || f.k !== 'arch' || seen[f.id] !== 1 || typeof f.y !== 'number') return; const own = !!f._legs; delete f._legs;
            if (!own && Math.abs(f.y - hqTerrainHeight(info, f.x, f.z)) > 0.3) return; const n = longLegs(f, at); if (n) out[f.id] = { n, f }; });
        return JSON.stringify(out); })()`, sb));
    let posts = 0, rowsN = 0;
    let inRoom = false;
    src = src.split('\n').map(line => { if (/^\s*site_prebuilt_downtown_streets: \{\s*$/.test(line)) inRoom = true; else if (line.indexOf('/* DC144-END */') >= 0) inRoom = false;
        const m = inRoom && /^\s*\{k:'arch',id:'([^']*)'/.exec(line), g = m && grown[m[1]];
        if (!g) return line.indexOf(',_legs:1') < 0 ? line : line.replace(',_legs:1', ''); posts += g.n; rowsN++; return line.match(/^\s*/)[0] + SPREAD.ser(g.f) + ','; }).join('\n');
    fs.writeFileSync(file, src);
    console.log('THE LONG LEGS:', posts, 'posts of', rowsN, 'rows grown down to the ground:', Object.keys(grown).join(' '));
}
console.log('data.js written');
