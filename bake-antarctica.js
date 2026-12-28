#!/usr/bin/env node
/* bake-antarctica.js — ANTARCTICA ON PLOTS (2026-11-16, second side, the Antarctica zone thread; mondo 11-16: the eight zones still on old
   handmade rooms go on plots as a full REDESIGN, without waiting for his OK; docs/plans/ZONE_THREAD_BRIEF.md).
   6 x 6 plots of 12 x 12 squares (252 m a side), six districts, south to north one idea a row:
   THE SHELF ICE (F, the sea) · THE STATION (S) with THE POLAR OPENINGS (O) either side · THE CREVASSE (C) · THE ICE WALL (W) · THE HULL IN THE ICE (H).
   Reads docs/areas/antarctica/layout.json (written by docs/plans/world-zones/draw-antarctica.js: every plot's name, district, level, the 72 x 72
   square map) and writes the room `site_prebuilt_antarctica_plots` into data.js between ANTARCTICA36-BEGIN / ANTARCTICA36-END.
   `node bake-antarctica.js` writes; `--dry-run` prints the counts; `ANT_DUMP=1` prints the walked map. Never hand-edit between the markers.
   Notes: docs/notes/areas-complexes.md "ANTARCTICA ON PLOTS" + "ANTARCTICA, THE ZONE KIT".
   THE DISTRICT FILES: what stands in a district is written in docs/areas/antarctica/districts/<H W C S O F>.js, one thread a file. This tool keeps
   what is shared: the plan, the heights (the wall, the ridges, the crevasse, the sea), the paint, the open ground, the ways out, the sky, the checks.
   THE MASS: the plan's `x` (the Ice Wall), `r` (ice ridge), `k` (deep drift), `a` (the crevasse), `z` (the sea), `h` (the hull) are not walked;
   their shape is the HEIGHT sheet (terrain.slope.cells), the Mountains' way: no gen wall stands anywhere.
   Squares are (sx 0..72 west to east, sy 0..72 north to south); gx() = a square's west / north line in metres, gc() = its middle. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run');
const LAYOUT = JSON.parse(fs.readFileSync(path.join(REPO, 'docs/areas/antarctica/layout.json'), 'utf8')), PLAN = LAYOUT.rooms[0];
/* THE SOUTH HOLE (PLAN 3, 2026-12-01): the pit's middle (a square corner), radius, rings and heights, from the layout (draw-antarctica.js `PIT`) */
const PIT = LAYOUT.pit || null;
const C = 3.5, N = 12, G = 6, W = N * G, PL = N * C, HALF = W * C / 2, LEVEL = 1.75, ROOM = 'site_prebuilt_antarctica_plots', OLD = 'site_prebuilt_antarctica_station';
const WALL_H = 35, SEA_BED = -5;   // THE CANYON STAYS OVER THE SEA: the room's sea (terrain.sea, y 0) fills every hollow under 0, so its floor is at 3.5 m
/* PLAN 4 (2026-12-24): the wall's two tiers, the canyon (floor, lips, bridges, stairs) and what stands on whole squares of its own (draw-antarctica.js) */
const WALL = LAYOUT.wall, CANYON = LAYOUT.canyon;
const r2 = v => Math.round(v * 100) / 100, gx = c => r2(-HALF + c * C), gc = c => r2(-HALF + (c + 0.5) * C);
const J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const D = require('./load-data.js').loadGameData();
/* the old Station's people keep their own lines: read from the old literal (so it must stay in data.js; it is a PvP board source too) */
const O_ST = JSON.parse(vm.runInContext('JSON.stringify((r => r ? { n: r.npcSpots || [], l: r.lines || [], d: r.doors || [] } : { n: [], l: [], d: [] })(DOOR_HQ.rooms.' + OLD + '))', D));
const sayOf = (race, i) => (O_ST.n.filter(n => n.race === race)[i || 0] || {}).say;
const cell = PLAN.cells.map(r => r.split(''));
const plot = {}; PLAN.plots.forEach(p => { p.x = +p.id.slice(1, 3); p.y = +p.id.slice(4, 6); if (!'HWCSOF'.includes(p.d)) throw new Error('district? ' + p.id); plot[p.id] = p; });
const Pxy = (x, y) => plot['P0' + Math.max(0, Math.min(G - 1, x)) + '-0' + Math.max(0, Math.min(G - 1, y))];
const distAt = (x, y) => Pxy(Math.floor(x / N), Math.floor(y / N)).d;
const MASS = { x: 1, X: 1, r: 1, k: 1, z: 1, h: 1, o: 1, Q: 1, B: 1, S: 1, n: 1 };   // o = THE SOUTH HOLE (PLAN 3): its floor is a black glowing hole 13 m down, under steam
const F = [], props = [], doors = [], npc = [], ARCH = [], flats = [], count = {}, taken = new Set();
const feat = o => { F.push(o); return o; };
const setRect = (x0, y0, x1, y1, ch) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) cell[y][x] = ch; };
const inR = (x, y) => x >= 0 && y >= 0 && x < W && y < W, open = (x, y) => inR(x, y) && !MASS[cell[y][x]];

/* ── THE BUILDINGS (the city's way, the Estate's helper): a hollow `texbuilding` (the walls you bump, the doorway, the swinging leaf, the inside)
   with its own outside switched off + its look as an `arch` parts list. Parts frame: the building's middle, x along the front, +z out of the
   front, y up. Squares x0..x1 x y0..y1 (the end is exclusive), `side` = the wall its front is on. ── */
const U = n => 'urban:' + n, WD = U('WoodGeneric1b'), WD2 = U('WoodGeneric1a'), FLR = U('WoodFlooring1d'), GLS = U('GlassWindowTall1a'), COR = U('MetalCorrugated1a');
const ROT = { S: 0, W: 90, N: 180, E: 270 };
function sheet() {
    const P = [];
    const add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; if (x) Object.assign(o, x); P.push(o); return o; };
    const A = { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h }, key, tint, o),
        quad: (x, y, z, w, h, ry, key, tint, o) => add({ s: 'quad', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h)], ry: ry || 0 }, key, tint, o),
        /* a roof is drawn from outside only: one sheet facing down under it */
        roof: (form, x, y, z, w, h, d, key, tint, o) => { add({ s: 'box', p: [x, y, z], size: [w, 0.02, d], sides: false, top: false, under: true, roof: true, ry: (o && o.ry) || 0 }, COR, 0x8a8f96);
            return add({ s: 'roof', form, p: [x, y, z], size: [w, h, d], roof: true }, key, tint, o); },
        shell(w, h, d, key, tint, door, uv, ex) { const e = 0.05, Wd = w + 2 * e, Dp = d + 2 * e, x = Object.assign(uv ? { uv } : {}, ex || {});
            add({ s: 'box', p: [0, 0, 0], size: [Wd, h, Dp], top: false, faces: 'blr' }, key, tint, x);
            add({ s: 'quad', p: [0, 0, r2(Dp / 2)], size: [Wd, h], ry: 0, hole: [r2(door.lx), r2(door.cw), 2.2] }, key, tint, x); },
        frame(door, d, key, tint) { A.box(door.lx - door.cw / 2 - 0.1, 0, d / 2 + 0.1, 0.2, 2.4, 0.2, key, tint); A.box(door.lx + door.cw / 2 + 0.1, 0, d / 2 + 0.1, 0.2, 2.4, 0.2, key, tint); A.box(door.lx, 2.25, d / 2 + 0.1, door.cw + 0.5, 0.2, 0.2, key, tint); },
        /* a painted sign board: the words in a typeface (three-renderer.js HQ_SIGN_FONTS) */
        sign(words, x, y, z, w, h, fg, bg, font, o) { P.push(Object.assign({ s: 'quad', p: [r2(x), r2(y), r2(z)], size: [w, h], key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||' + font, uv: 'fit', kind: 'wall' }, o || {})); } };
    return A;
}
function texbDoor(w, door) { const L = Math.max(2, w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols; let col = Math.floor((cols - 1) / 2); if (door >= 1) col = Math.min(cols - 1, Math.round(door) - 1); return { lx: -L / 2 + (col + 0.5) * cw, cw }; }
const BUILT = {};   // every building's handle by its id
function building(id, q, h, o, parts) {
    const [sx0, sy0, sx1, sy1, side] = q, ew = side === 'E' || side === 'W', fw = (ew ? sy1 - sy0 : sx1 - sx0) * C, fd = (ew ? sx1 - sx0 : sy1 - sy0) * C, cx = gx((sx0 + sx1) / 2), cz = gx((sy0 + sy1) / 2), rot = ROT[side];
    const row = Object.assign({ k: 'texbuilding', id: 'ant:' + id, seed: 1, x: cx, z: cz, w: fw, d: fd, rot, storeys: Math.max(1, Math.floor(h / 3.5 + 0.01)), h, skin: false, hollow: true, leaf: 'leaf_bulkhead', leafDouble: false, keyIn: COR, floorIn: FLR }, o || {});
    Object.keys(row).forEach(k => { if (row[k] === undefined) delete row[k]; });
    feat(row); delete row.pad; setRect(sx0, sy0, sx1, sy1, 'B'); flats.push([sx0, sy0, sx1, sy1, o && o.pad]);   // `pad` = the floor's own level (none = the ground at its middle)
    for (let y = sy0; y < sy1; y++) for (let x = sx0; x < sx1; x++) taken.add(x + ':' + y);
    const a = sheet(), door = texbDoor(fw, row.door); parts(a, fw, fd, door);
    ARCH.push({ k: 'arch', id: 'ant:' + id + ':look', x: cx, z: cz, rot, parts: a.P });
    const t = rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    count.buildings = (count.buildings || 0) + 1;
    return (BUILT[id] = { at: (lx, lz) => [r2(cx + lx * c - lz * s), r2(cz + lx * s + lz * c)], face: f => (f + rot) % 360, fw, fd, door, cx, cz, rot });
}
const put = (B, key, lx, lz, o) => { const p = B.at(lx, lz), r = Object.assign({ key, x: p[0], z: p[1] }, o || {}); if (r.face != null) r.face = B.face(r.face); props.push(r); };   // `face` in the building's frame
/* ── THE DRAWN PIECES (arch rows on open ground: walked under or round) ── */
function look(id, x, z, rot, fn, y) { const a = sheet(); fn(a); const row = { k: 'arch', id: 'ant:' + id + ':look', x: r2(x), z: r2(z), rot: rot || 0, parts: a.P }; if (typeof y === 'number') row.y = r2(y); ARCH.push(row); }   // `y`: the row's base in metres over the sea (else the ground at its middle)

/* ── placing things: a blocker on a square's middle (P), decor off it (dec), people (native); never in the mass, never two on one square ── */
const errs = [], strays = [];
let curD = null;
function spot(sx, sy, what, shared) { if (!inR(sx, sy)) { errs.push(what + ' is off the map at ' + sx + ',' + sy); return; } if (curD && distAt(sx, sy) !== curD) strays.push(curD + ': ' + what + ' at ' + sx + ',' + sy + ' (' + distAt(sx, sy) + ')');
    if (MASS[cell[sy][sx]] && !shared) { errs.push(what + ' stands in the mass (' + cell[sy][sx] + ') at ' + sx + ',' + sy); return; }
    if (!shared) { if (taken.has(sx + ':' + sy)) errs.push(what + ': square ' + sx + ',' + sy + ' is taken'); taken.add(sx + ':' + sy); } }
const P = (key, sx, sy, o) => { spot(sx, sy, key); props.push(Object.assign({ key, x: gc(sx), z: gc(sy) }, o || {})); };
const decWith = rnd => (key, sx, sy, o) => { spot(sx, sy, key, true); props.push(Object.assign({ key, x: r2(gc(sx) + (rnd() - 0.5) * 1.6), z: r2(gc(sy) + (rnd() - 0.5) * 1.6), face: Math.round(rnd() * 360) }, o || {})); };
const native = (race, sx, sy, face, say) => { spot(sx, sy, race); if (cell[sy][sx] === 'p') errs.push(race + ' stands on a track at ' + sx + ',' + sy); const n = { x: gc(sx), z: gc(sy), face: face || 0, race }; if (say) n.say = say; npc.push(n); };

/* ── THE DISTRICT FILES: docs/areas/antarctica/districts/<LETTER>.js. A file may export any of the stages below (each called with that
   district's own ctx: the helpers above + its own dice) and `airZones(ctx)`. A stage runs for every district that has it, by letter. ── */
const STAGES = ['plan', 'houses', 'pieces', 'dress'];
const LETTERS = ['C', 'F', 'H', 'O', 'S', 'W'];
const mkRnd = s => { let v = s >>> 0; return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 4294967296; }; };
const DISTRICTS = (() => { const dir = path.join(REPO, 'docs/areas/antarctica/districts'), o = {}; fs.readdirSync(dir).filter(f => /^[A-Z]\.js$/.test(f)).sort().forEach(f => { o[f[0]] = require(path.join(dir, f)); }); return o; })();
LETTERS.forEach(k => { if (!DISTRICTS[k]) throw new Error('district file missing: docs/areas/antarctica/districts/' + k + '.js'); });
/* THE ROOM DESIGN (2026-11-20, world polish thread 13): docs/areas/antarctica/districts/room.js = the pieces that belong to no one district (the
   Ice Wall's stairs, the walk on top, the arch, the icefall: WORLD_POLISH_PLAN.md, plans/antarctica.js). It runs FIRST in every stage, with no
   district of its own (it may stand on any square). */
const ROOM_FILE = path.join(REPO, 'docs/areas/antarctica/districts/room.js');
if (fs.existsSync(ROOM_FILE)) { const all = Object.assign({ room: require(ROOM_FILE) }, DISTRICTS); Object.keys(DISTRICTS).forEach(k => delete DISTRICTS[k]); Object.assign(DISTRICTS, all); }
/* the height of the walked ground at a square's middle, in metres over the sea (a district's props that hang or stand high add it: UP) */
const LV = (x, y) => Pxy(x, y).level * LEVEL;
/* THE OWN HEIGHTS (2026-11-20, thread 13): a square may carry its OWN four corners (metres over the sea: [nw, ne, sw, se], or one number = level),
   written as they are into the height sheet (the sheet keeps four corners a square, so a stair, a walk on the Wall's top or a heap of blocks stands
   on its own, a step from its neighbours). `T` = a square walked ON the mass (the Wall's top, a stair cut in its face): open, but the Wall's crest is
   built round it as if it were Wall, and a crest corner touching it stands a low broken parapet over it. `LINKS` = walk-check edges the squares
   alone do not show (an arch's deck, a fixed rope). */
const OVR = new Map(), LINKS = [];
const surface = (sx, sy, c, ch) => { if (!inR(sx, sy)) throw new Error('surface off the map: ' + sx + ',' + sy); if (typeof c === 'number') c = [c, c, c, c]; OVR.set(sy * W + sx, c.map(r2)); if (ch) cell[sy][sx] = ch; };
/* THE RIM (PLAN 3): round the South Hole the ground stands as one level, the rim (the spoil and the ice pushed up round the hole), out to the rim
   road's outer edge, and eases back to the plots' own heights over `RIM_EASE` squares (smoothstep) */
const RIM_EASE = 4, RING = PIT ? PIT.r + PIT.lip + PIT.road : 0;
const pitD = (xm, zm) => Math.hypot((xm + HALF) / C - PIT.cx, (zm + HALF) / C - PIT.cy);
/* THE LIPS (PLAN 4): the ground along the canyon stands at one height (`CANYON.lip`) for two squares out from it, so every bridge meets it level, and eases
   back to the plots' own heights over five more; from the wall's foot north the ground is the foot's own (`WALL.foot`) */
const CANCOL = []; for (let x = 0; x <= W; x++) { let a = 99, b = -1; for (const q of [x - 1, x]) if (q >= 0 && q < W) for (let y = 0; y < W; y++) if ('vd'.includes(cell[y][q])) { a = Math.min(a, y); b = Math.max(b, y + 1); } CANCOL.push(b < 0 ? null : [a, b]); }
for (let x = 0; x <= W; x++) if (!CANCOL[x]) CANCOL[x] = CANCOL[x < W / 2 ? 2 : W - 2];
const sm01 = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function ground0(xm, zm) { let h = groundP(xm, zm); const cx = (xm + HALF) / C, cy = (zm + HALF) / C, i = Math.max(0, Math.min(W - 1, Math.floor(cx))), f = Math.max(0, Math.min(1, cx - i)), a = CANCOL[i][0] * (1 - f) + CANCOL[i + 1][0] * f, b = CANCOL[i][1] * (1 - f) + CANCOL[i + 1][1] * f;
    const d = cy < a ? a - cy : cy > b ? cy - b : 0, k = 1 - sm01((d - 2) / 5); h = h * (1 - k) + CANYON.lip * k;
    const n = sm01((WALL.y1 + 3.5 - cy) / 3) * sm01((cy - (WALL.y0 - 4)) / 3); return h * (1 - n) + WALL.foot * n; }
function ground(xm, zm) { const h = ground0(xm, zm); if (!PIT) return h; const d = pitD(xm, zm); if (d <= RING) return PIT.rim; if (d >= RING + RIM_EASE) return h;
    const t = (d - RING) / RIM_EASE, s = t * t * (3 - 2 * t); return PIT.rim * (1 - s) + h * s; }
function groundP(xm, zm) {
    const px = (xm + HALF) / PL - 0.5, pz = (zm + HALF) / PL - 0.5, i = Math.max(0, Math.min(G - 2, Math.floor(px))), j = Math.max(0, Math.min(G - 2, Math.floor(pz)));
    const t = v => Math.min(1, Math.max(0, (v - 1 / 6) / (2 / 3))), u = t(px - i), v = t(pz - j);
    return (LV(i, j) * (1 - u) + LV(i + 1, j) * u) * (1 - v) + (LV(i, j + 1) * (1 - u) + LV(i + 1, j + 1) * u) * v;
}
const vnoise = (x, y, s) => { const h = (a, b) => { const t = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return t - Math.floor(t); };
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v; };
const CTX = {};
Object.keys(DISTRICTS).forEach(k => { const rnd = mkRnd(7919 * k.charCodeAt(0));
    CTX[k] = { LAYOUT, vnoise, d: k === 'room' ? null : k, C, N, G, W, HALF, LEVEL, WALL_H, gx, gc, r2, PLAN, plot, cell, setRect, open, inR, distAt, feat, props, npc, taken, building, put, look, sheet,
        U, WD, WD2, FLR, GLS, COR, P, dec: decWith(rnd), native, rnd, flat: (x0, y0, x1, y1) => { flats.push([x0, y0, x1, y1]); }, sayOf, O_ST, BUILT,
        groundAt: (sx, sy) => r2(ground(gc(sx), gc(sy))), surface, OVR, LINKS, link: (a, b) => LINKS.push([a, b]) }; });
const run = stage => Object.keys(DISTRICTS).forEach(k => { const m = DISTRICTS[k]; if (m && typeof m[stage] === 'function') { curD = k === 'room' ? null : k; try { m[stage](CTX[k]); } finally { curD = null; } } });

run('plan');      // what a district adds to the plan's squares

/* ── THE SOUTH HOLE'S OWN HEIGHTS (PLAN 3): every square of the hole carries its own corners. The pit `o` = its black floor (PIT.floor, a little
   broken): the lip's inner edge drops straight down to it. THE LEDGE `q` is flat at PIT.ledge. THE CUT RAMP `e` climbs from the ledge to the
   rim round the wall: a corner's height is read off its angle round the hole. THE ADMIRAL'S TUNNEL `g` falls evenly from the ground at its
   mouth to the ledge. ── */
const PITSQ = { o: [], q: [], e: [], g: [] };
if (PIT) {
    const ang = (X, Y) => (Math.atan2(-(Y - PIT.cy), X - PIT.cx) * 180 / Math.PI + 360) % 360;   // a corner's angle round the hole (east 0, north 90, west 180)
    const hsh = (a, b) => { const t = Math.sin(a * 91.7 + b * 47.3) * 43758.5453; return t - Math.floor(t); };
    let gx1 = 0; for (let x = 0; x < W; x++) if (cell[PIT.tunnel[0]][x] === 'g') gx1 = x;
    const g0 = ground(gx(PIT.mouth), gx(PIT.tunnel[0] + 1)), gH = X => PIT.ledge + (g0 - PIT.ledge) * Math.max(0, Math.min(1, (gx1 + 1 - X) / (gx1 + 1 - PIT.mouth)));
    const rampH = (X, Y) => { const a = ang(X, Y), t = Math.max(0, Math.min(1, (PIT.rampArc[1] - a) / (PIT.rampArc[1] - PIT.rampArc[0]))); return PIT.ledge + (PIT.rim - PIT.ledge) * t; };
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ch = cell[y][x], K = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]];
        if (ch === 'o') { surface(x, y, K.map(([X, Y]) => PIT.floor + 0.9 * hsh(X, Y))); PITSQ.o.push([x, y]); }
        else if (ch === 'q') { surface(x, y, PIT.ledge); PITSQ.q.push([x, y]); }
        else if (ch === 'e') { surface(x, y, K.map(([X, Y]) => rampH(X, Y))); PITSQ.e.push([x, y]); }
        else if (ch === 'g') { surface(x, y, K.map(([X]) => gH(X))); PITSQ.g.push([x, y]); } }
    /* the rim road crosses the tunnel on a timber deck: walk-check edges over it (the deck itself is the hole's piece) */
    for (let x = 0; x < W; x++) { const a = [x, PIT.tunnel[0] - 1], b = [x, PIT.tunnel[1] + 1]; if (cell[PIT.tunnel[0]][x] === 'g' && open(a[0], a[1]) && open(b[0], b[1]) && cell[a[1]][a[0]] !== 'k') LINKS.push([a, b]); }
}

/* ── THE WAYS (all four were in the game before; the far ends are the links' own) ── */
/* THE COLLAR: the Spaceship's airlock, on the room's north wall at the end of the slot in the hull (link `antarctica_derelict`, end a) */
const COLLAR_X = gx(37);
/* THE ADMIRAL'S TUNNEL (west wall, link `antarctica_polar` end a) and THE POLAR OPENING (east wall, link `hollow_byrd` end b): a cut through the rim ridge */
for (const y of [40, 41]) for (const x of [0, 1, 2]) cell[y][x] = 'p';
/* (PLAN 3, 12-01: THE POLAR OPENING's cut through the east rim is gone with its door: link `hollow_byrd` leaves from the South Hole's lift cage now) */
const TUNNEL_Z = gx(41);
/* DOOR HQ's bay door (door 90S): a door standing in the snow on the Station Yard (data.js siteRooms.entry.prebuilt_antarctica); PLAN 3 moved the yard
   east, off the hole, onto the old Weather Field */
const BAY = { x: gx(56), z: gc(52), face: 0 };
/* THE LIFT CAGE (PLAN 3): under the gantry on the hole's north rim; its gate is the free door of link `hollow_byrd` (down THE SOUTH SHAFT). Face 180:
   its front looks north, out to the rim road; you step in toward the hole */
const CAGE = PIT ? { sx: 39, sy: 36, x: gx(40), z: gc(36), face: 180 } : null;
[[55, 52], [56, 52], [55, 53], [56, 53], [36, 5], [37, 5], [36, 4], [37, 4], [2, 40], [2, 41], [39, 36], [40, 36], [39, 35], [40, 35]].forEach(q => taken.add(q[0] + ':' + q[1]));
Object.keys(CTX).forEach(k => { CTX[k].PIT = PIT; CTX[k].PITSQ = PITSQ; CTX[k].CAGE = CAGE; });

run('houses');    // THE BUILDINGS
run('pieces');    // THE DRAWN PIECES
run('dress');     // every district's dressing, people and animals

if (strays.length) console.log('pieces a district stood on another district\'s squares (ask that district\'s thread):\n  ' + strays.join('\n  '));
if (errs.length) throw new Error('misplaced:\n  ' + errs.join('\n  '));

/* ── THE HEIGHTS: one height a plot (layout `level`, 1 = 1.75 m over the sea), flat over the plot's middle four squares, a straight grade over the
   eight squares to the next plot's middle. Then the mass: a corner whose four squares are all one kind of mass takes that kind's shape.
   · x / X THE ICE WALL's two tiers, v / d THE CANYON and its stairs: whole squares with their own four corners (room.js) · r ICE RIDGE: 4 to 11 m, jagged ·
   k DEEP DRIFT: a soft swell · z THE SEA: its bed (the shelf's edge stays up: an ice foot 1.75 m over the water) · h THE SHIP'S ICE: a broken mound ·
   n / S / B a peak, a serac, a berg: the model stands on it.
   Under and round each building the ground is levelled. ── */
const distOf = ch => { const d = new Int16Array(W * W).fill(-1), q = [];
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (ch.indexOf(cell[y][x]) < 0) { d[y * W + x] = 0; q.push(x, y); }
    for (let i = 0; i < q.length; i += 2) { const x = q[i], y = q[i + 1], v = d[y * W + x]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (inR(X, Y) && d[Y * W + X] < 0) { d[Y * W + X] = v + 1; q.push(X, Y); } } }
    return d; };
const dX = distOf('xT'), dRr = distOf('r'), dK = distOf('k');   // a walked square ON the Wall (T) counts as Wall: the crest stands round it
const Hc = new Float32Array((W + 1) * (W + 1));
for (let cy = 0; cy <= W; cy++) for (let cx = 0; cx <= W; cx++) {
    let h = ground(gx(cx), gx(cy)); const n = {}; let cnt = 0, dmin = { x: 99, r: 99, k: 99 }, massAll = true, onT = -Infinity;
    for (const [dx, dy, ci] of [[-1, -1, 3], [0, -1, 2], [-1, 0, 1], [0, 0, 0]]) { const x = Math.max(0, Math.min(W - 1, cx + dx)), y = Math.max(0, Math.min(W - 1, cy + dy)); let ch = cell[y][x];
        if (ch === 'T') { const o = OVR.get(y * W + x); if (o) onT = Math.max(onT, o[ci]); ch = 'x'; }   // (ci: this corner is the square's se / sw / ne / nw)
        n[ch] = (n[ch] || 0) + 1; cnt++;
        if (!MASS[ch]) massAll = false; if (ch === 'x') dmin.x = Math.min(dmin.x, dX[y * W + x]); if (ch === 'r') dmin.r = Math.min(dmin.r, dRr[y * W + x]); if (ch === 'k') dmin.k = Math.min(dmin.k, dK[y * W + x]); }
    const nz = vnoise(cx / 4.2, cy / 4.2, 3) * 0.6 + vnoise(cx / 1.6, cy / 1.6, 9) * 0.4;
    const wet = (n.z || 0) + (n.Q || 0), solid = (n.n || 0) + (n.S || 0) + (n.B || 0);
    if (n.X || n.x) h += 0;   // the wall is its own squares' heights (room.js `plan`: THE OWN HEIGHTS); the ground beside it stays the foot's
    else if (wet && massAll) h = SEA_BED;
    else if (solid === cnt) h += 2.5;   // a peak, a serac, a berg: the model is the shape; the ground swells inside it
    else if (n.k === cnt) h += Math.min(2.6, 1.3 * dmin.k) * (0.7 + 0.6 * nz);
    else if (n.h === cnt) h += 1.2 + 3.4 * nz;   // the broken ice the Spaceship lies in
    else if (massAll && n.r) h += Math.min(11, 4.5 * Math.min(dmin.r, 3)) * (0.55 + 0.9 * nz);   // a ridge
    Hc[cy * (W + 1) + cx] = h;
}
const padOf = ([x0, y0, x1, y1, pad]) => pad != null ? pad : ground(gx((x0 + x1) / 2), gx((y0 + y1) / 2));
flats.forEach(q => { const [x0, y0, x1, y1] = q, ref = padOf(q);
    for (let y = Math.max(0, y0 - 3); y <= Math.min(W, y1 + 3); y++) for (let x = Math.max(0, x0 - 3); x <= Math.min(W, x1 + 3); x++) {
        const d = Math.max(x0 - 1 - x, x - x1 - 1, y0 - 1 - y, y - y1 - 1, 0), w = Math.max(0, 1 - d / 2), k = y * (W + 1) + x; Hc[k] = Hc[k] * (1 - w) + ref * w; } });
/* (2026-12-28: two huts side by side pulled each other's pad: the Mess Hut's floor ran 5.8 m downhill, its lining stood 2.7 m over its walls and its tables were
   under the boards. Every footprint is set level again once all the pads are laid.) */
flats.forEach(q => { const ref = padOf(q); for (let y = q[1]; y <= q[3]; y++) for (let x = q[0]; x <= q[2]; x++) Hc[y * (W + 1) + x] = ref; });
if (PIT) for (let cy = 0; cy <= W; cy++) for (let cx = 0; cx <= W; cx++) if (Math.hypot(cx - PIT.cx, cy - PIT.cy) <= RING) Hc[cy * (W + 1) + cx] = PIT.rim;   // the rim stays one level: a hut's levelled pad never pulls it down
const slope = Buffer.alloc(W * W * 8);
for (let cy = 0; cy < W; cy++) for (let cx = 0; cx < W; cx++) { const o = (cy * W + cx) * 8;
    const own = OVR.get(cy * W + cx);
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach((q, k) => slope.writeInt16LE(Math.round((own ? own[k] : Hc[(cy + q[1]) * (W + 1) + cx + q[0]]) * 100), o + k * 2)); }

/* ── THE OPEN GROUND: every square that is not mass, as `space` rows (greedy rectangles) ── */
const spaces = [];
{ const used = new Uint8Array(W * W);
  for (let cy = 0; cy < W; cy++) for (let cx = 0; cx < W; cx++) { if (!open(cx, cy) || used[cy * W + cx]) continue;
      let w = 1; while (cx + w < W && !used[cy * W + cx + w] && open(cx + w, cy)) w++;
      let h = 1; rows: while (cy + h < W) { for (let i = 0; i < w; i++) if (used[(cy + h) * W + cx + i] || !open(cx + i, cy + h)) break rows; h++; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(cy + j) * W + cx + i] = 1;
      spaces.push({ k: 'space', x: r2(gx(cx) + w * C / 2), z: r2(gx(cy) + h * C / 2), w: w * C, d: h * C }); } }
/* ── THE PAINT: one sheet a square (0 = the room's own snow) ── */
const PAL = ['ice_1', 'calm_glacier', 'wood_planks', 'obsidian', 'urban:MetalCorrugated1a', 'urban:MetalSubwayGrill1a', 'rocks_5'], paint = new Uint8Array(W * W);
const byB = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inR(x + a, y + b) && cell[y + b][x + a] === 'B' && !(LAYOUT.bergs.flat.concat([LAYOUT.bergs.arch])).some(q => x + a >= q[0] && x + a <= q[2] && y + b >= q[1] && y + b <= q[3]));
const PAINT = { i: 1, p: 1, z: 1, Q: 1, r: 1, A: 1, j: 1, v: 2, d: 2, x: 0, X: 0, T: 0, S: 1, g: 3, o: 4, q: 1, e: 1, n: 7, h: 1 };
for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ch = cell[y][x];   // (the pads' timber floors are gone, 12-24: packed snow, a steel grating at a hut's walls; `B` = a building here, or a berg)
    paint[y * W + x] = ch === 'B' ? (y >= 60 ? 1 : 3) : ch === 'f' ? (distAt(x, y) === 'H' ? 5 : byB(x, y) ? 6 : 0) : (PAINT[ch] || 0); }

/* ── checks: every prop key and unit exists; every plot is walked to from the spawn with no step steeper than the walker climbs ── */
const CAT = vm.runInContext('DOOR_HQ.catalogue', D), RACES = vm.runInContext('AVAILABLE_RACES', D);
props.forEach(p => { if (!CAT[p.key]) throw new Error('not in the catalogue: ' + p.key); });
npc.forEach(n => { if (RACES.indexOf(n.race) < 0) throw new Error('not a unit: ' + n.race); });
const SP = [54, 55];   // PLAN 3: the Station Yard moved east, off the hole
{ const hC = (x, y) => OVR.has(y * W + x) ? OVR.get(y * W + x).reduce((a, b) => a + b) / 4 : (Hc[y * (W + 1) + x] + Hc[y * (W + 1) + x + 1] + Hc[(y + 1) * (W + 1) + x] + Hc[(y + 1) * (W + 1) + x + 1]) / 4;
  const seen = new Uint8Array(W * W), st = [SP]; if (!open(SP[0], SP[1])) throw new Error('the spawn is not open'); seen[SP[1] * W + SP[0]] = 1; let steep = 0;
  const LK = new Map(); LINKS.forEach(([a, b]) => { [[a, b], [b, a]].forEach(([p, q]) => { const k = p[1] * W + p[0]; if (!LK.has(k)) LK.set(k, []); LK.get(k).push(q); }); });
  while (st.length) { const [x, y] = st.pop(); (LK.get(y * W + x) || []).forEach(q => { if (!seen[q[1] * W + q[0]]) { seen[q[1] * W + q[0]] = 1; st.push(q); } }); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!open(X, Y) || seen[Y * W + X]) continue;
      if (Math.abs(hC(X, Y) - hC(x, y)) / C > 0.85) { steep++; continue; } seen[Y * W + X] = 1; st.push([X, Y]); } }
  const cold = PLAN.plots.filter(p => { for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) if (seen[(p.y * N + ly) * W + p.x * N + lx]) return false; return true; }).map(p => p.id);
  if (process.env.ANT_PIC) { const hs = []; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) hs.push(r2(hC(x, y))); fs.writeFileSync(process.env.ANT_PIC, JSON.stringify({ W, cells: cell.map(r => r.join('')), h: hs, seen: Array.from(seen), plots: PLAN.plots.map(p => [p.x, p.y, p.name.replace(' (label mine)', ''), p.level]), pit: PIT, cage: CAGE, bay: BAY, spawn: SP })); }   // the height picture (draw-antarctica-hole.js)
  if (process.env.ANT_DUMP) console.log(cell.map((r, y) => r.map((ch, x) => open(x, y) && !seen[y * W + x] ? '!' : MASS[ch] ? (ch === 's' ? ' ' : ch.toUpperCase()) : ch === 's' ? ' ' : ch).join('')).join('\n'));
  if (cold.length) throw new Error('plots not reached on foot: ' + cold.join(' '));
  for (const q of [[36, 0], [0, 40], [56, 52]].concat(CAGE ? [[CAGE.sx, CAGE.sy - 1]] : [])) if (!seen[q[1] * W + q[0]]) throw new Error('a way out is not reached on foot: square ' + q);
  let op = 0, un = 0; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (open(x, y)) { op++; if (!seen[y * W + x]) un++; }
  Object.assign(count, { openSquares: op, unreachedSquares: un, steepSteps: steep });
  const lostT = []; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (cell[y][x] === 'T' && !seen[y * W + x]) lostT.push(x + ',' + y);
  if (lostT.length) throw new Error('squares on the Wall not walked to: ' + lostT.slice(0, 20).join(' ')); }
Object.assign(count, { spaces: spaces.length, features: F.length + ARCH.length, props: props.length, natives: npc.length });

/* THE AIR BY DISTRICT (the Estate's way, three-renderer.js _hqBuildAtmos `shell.atmos.zones`): a district file may export `airZones(ctx)` =
   [{ sx0, sy0, sx1, sy1 (its own squares, the end exclusive), kind, color, n, speed, wind }]. With no zone from any file the room's air is the
   site's own (data.js HQ_ATMOS_SITES.prebuilt_antarctica: snow on the wind). With one, that snow is kept as a last zone over the whole room. */
const AIR = [].concat(...Object.keys(DISTRICTS).filter(k => typeof DISTRICTS[k].airZones === 'function').map(k => (DISTRICTS[k].airZones(CTX[k]) || []).map(z => { const q = Object.assign({}, z, { x0: gx(z.sx0), z0: gx(z.sy0), x1: gx(z.sx1), z1: gx(z.sy1) });
    delete q.sx0; delete q.sy0; delete q.sx1; delete q.sy1; return q; })));
const ATMOS = AIR.length ? " atmos: " + J({ kind: 'snow', wind: 1.6, zones: AIR.concat([{ x0: -HALF, z0: -HALF, x1: HALF, z1: HALF, kind: 'snow', wind: 1.6 }]) }) + "," : "";
/* a district file may export `encounters` (a table row for the room: the Mountains' way); none does in the first build (the tables are mondo's) */

/* ── the room ── */
const SPM = { x: gx(SP[0]), z: gc(SP[1]) }, L = [];
L.push("        /* ANTARCTICA36-BEGIN — ANTARCTICA ON PLOTS (2026-11-16): written by `node bake-antarctica.js` from docs/areas/antarctica/layout.json + districts/*.js. Never hand-edit between the markers; edit the tool, the layout or a district file and rerun. */");
L.push("        " + ROOM + ": {");
L.push("            label: 'ANTARCTICA',");
L.push("            sub: 'THE SHELF ICE · THE STATION · THE CREVASSE · THE ICE WALL · THE HULL IN THE ICE',");
L.push("            kind: 'box', site: 'prebuilt_antarctica', part: 'plots',");
L.push("            shell: hqAncientShell({ w: " + (2 * HALF) + ", d: " + (2 * HALF) + ", h: 20, wallH: 20, floor: 'ice', apron: 'ice', skirt: 'calm_glacier', apronColor: 0xeef4ff, floorColor: 0xeef4ff, plate: { x: " + SPM.x + ", z: " + SPM.z + ", y: 5.0 }," + ATMOS + "\n" +
    "                                    mood: { lamp: 0xffb060, glow: 0xff9a40, strip: 0xffd8a0, light: 0xf0f6ff, ambient: 0.62 },\n" +
    "                                    sky: { night: 0, world: { kind: 'plain', ground: 'ice', groundColor: 0xe8f0ff }, tint: 0xa8c8ea, tintAmt: 0.35, stars: 0.5, nebula: 0.7, day: 1, clouds: 0.45, fog: { color: 0xd4e4f2, amount: 0.5, top: 0.05, band: 0.5, density: 0.006 }, scenery: 'none', aurora: true },\n" +
    "                                    look: HQ_ROOM_LOOKS.white }),");
L.push("            parti: 'The frozen end of the world on thirty-six plots, walked south to north: the sea and the shelf ice, a station on its pads, a crevasse right across the traverse, a wall of ice with one cut through it, and behind the wall a hull nobody drilled for.',");
L.push("            typology: 'grid',");
L.push("            plots: { cell: " + C + ", plot: " + PL + ", n: " + G + ", names: " + J(PLAN.plots.map(p => [p.id, p.name.replace(' (label mine)', ''), p.d, p.level])) + " },");
L.push("            terrain: {");
L.push("                res: 0.875, floor: 'ice', cliff: 'calm_glacier', path: 'ice_1',   // a quarter square a node (2026-11-20, thread 13: was 1.75, the Mountains' grain; at half a square the slope test sampled the square lines, so a stair one square wide between higher squares read as a cliff)");
L.push("                noise: { amp: 0.08, scale: 8 },");
L.push("                sea: { y: 0, key: 'water', field: true },   // field: a fight stands on this room's own ground (2026-12-24; before, every fight here was a made-up board)");
L.push("                backdrop: false, edges: { reach: 440, noBelt: true, n: { kind: 'snow', bare: true }, w: { kind: 'snow', bare: true, hold: 40 }, e: { kind: 'snow', bare: true, hold: 40 }, s: { kind: 'coast' } },   // PLAN 4: white ground all round, no tree; `hold: 40` = the Ice Wall (an edge over 40 m) runs on at its own height to the horizon");
L.push("                slope: { cells: { res: " + C + ", x0: " + gx(0) + ", z0: " + gx(0) + ", nx: " + W + ", nz: " + W + ", d: '" + slope.toString('base64') + "' } },");
L.push("                paint: { pal: " + J(PAL) + ", t: 'u8', res: " + C + ", x0: " + gc(0) + ", z0: " + gc(0) + ", nx: " + W + ", nz: " + W + ", d: '" + Buffer.from(paint).toString('base64') + "' },");
L.push("                /* THE MASS IS THE HEIGHT SHEET: every square that is not a `space` is wall, ridge, drift, crevasse, sea or hull; no tree stands anywhere */");
L.push("                gen: { kind: 'plan', look: 'trees', seed: 90, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 5.25, maxTrees: 0, treeH: [5.5, 8.5], kinds: ['pine'], zones: " + J([{ x0: gx(0) - 50, z0: gx(0) - 50, x1: gx(W) + 50, z1: gx(W) + 50, none: true }]) + " },");
L.push("                features: [");
spaces.concat(F, ARCH).forEach(f => L.push("                    " + J(f) + ","));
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
L.push("            lines: " + J(O_ST.l) + ",");
L.push("            spawn: { x: " + SPM.x + ", z: " + SPM.z + ", face: 0 },");
L.push("        },");
L.push("        /* ANTARCTICA36-END */");
const block = L.join('\n') + '\n';
console.log(JSON.stringify(count));
/* the rows in data.js that name a place in this room (written by hand there): the tool refuses to bake when one has drifted */
const WANT = [
    ["prebuilt_antarctica: { room: '" + ROOM + "', door: { id: 'bay', wall: 'free', x: " + BAY.x + ", z: " + BAY.z + ", face: " + BAY.face + " } }", 'siteRooms.entry.prebuilt_antarctica'],
    ["a: { site: 'prebuilt_antarctica', part: 'plots', wall: 'n', x: " + COLLAR_X + ",", 'link antarctica_derelict'],
    /* link antarctica_polar (the Admiral's Tunnel to Agartha) CUT 2026-11-20 (mondo; world polish thread 9): the tunnel's mouth on the west wall stays, a dead end */
    /* link hollow_byrd: PLAN 3 (12-01) moved its Antarctica end from the east wall (the Polar Opening) to the South Hole's lift cage */
    ["b: { site: 'prebuilt_antarctica', part: 'plots', wall: 'free', x: " + CAGE.x + ", z: " + CAGE.z + ", face: " + CAGE.face + ",", 'link hollow_byrd'],
    [OLD + ": '" + ROOM + "'", 'DOOR_HQ.retired'],
];
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8');
const flat = src.replace(/ +/g, ' '), missing = WANT.filter(w => flat.indexOf(w[0]) < 0);
if (missing.length) { console.log('data.js rows to write by hand:'); missing.forEach(w => console.log('  ' + w[1] + ':  ' + w[0])); if (!DRY) throw new Error('data.js does not point at this room yet (see the rows above)'); }
if (DRY) process.exit(0);
const END = '        /* ANTARCTICA36-END */\n', b0 = src.indexOf('        /* ANTARCTICA36-BEGIN'), b1 = src.indexOf(END);
if (b0 >= 0 && b1 > b0) src = src.slice(0, b0) + block + src.slice(b1 + END.length);
else { const anchor = '        /* MOUNTAINS-BEGIN'; const a = src.indexOf(anchor); if (a < 0) throw new Error('anchor not found in data.js: ' + anchor); src = src.slice(0, a) + block + src.slice(a); }   // the first bake: before the Mountains' block (the old Station has no literal: its room is made from its site row)
fs.writeFileSync(file, src);
console.log('data.js: ' + ROOM + ' written (' + block.length + ' bytes)');
