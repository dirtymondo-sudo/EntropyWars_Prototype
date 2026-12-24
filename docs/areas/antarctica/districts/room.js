/* ANTARCTICA, THE ROOM DESIGN (2026-11-20, world polish thread 13; PLAN 4, 2026-12-24: mondo "Build all of it").
   The pieces that belong to the whole room, written in the room's own frame (squares sx 0..71 west to east, sy 0..71 north to south).
   THE SQUARES come from the layout (docs/plans/world-zones/draw-antarctica.js, plan 4: `wall`, `canyon`, `rocks`, `seracs`, `bergs`, `dock`); the west
   stair, the arch over the Gap, the icefall and the Cove's landing still come from the approved height plan of 11-20
   (docs/plans/world-polish/plans/antarctica.js through draw-plan.js `build()`): PLAN 4 left them where they stood.
   - THE ICE WALL, two tiers on whole squares: every wall square is solid ground to its own top (54.25 m, 89.25 m), a straight face on the square line; the
     Meshy slabs and towers are its look, their flat faces on that line, their icicles hanging over the next square.
   - THE LEDGE WALK (`t`, 54.25 m), two squares wide right across; THE WINDOW (`w`), a passage through the upper tier over the ship.
   - THE WEST STAIR, three flights cut in the face; THE ICE ARCH over the Gap; THE ICEFALL and its rope.
   - THE BLUE CANYON: floor 3.5 m, two stairs (8 levels each, two squares wide), three bridges at the lips' height; the squares under a bridge are floor. */
'use strict';
const path = require('path');
const PLANTOOL = require(path.join(__dirname, '..', '..', '..', 'plans', 'world-polish', 'draw-plan.js'));
const PLAN = require(path.join(__dirname, '..', '..', '..', 'plans', 'world-polish', 'plans', 'antarctica.js'));
const LV = 1.75, TOP_LV = 31, SINK = 0.15, C = 3.5;
const B = PLANTOOL.build(Object.assign({}, PLAN, { underlay: false }));   // the plan's own squares (its underlay is today's room: not needed here)
if (B.FAIL.length) throw new Error('the Antarctica plan does not build: ' + B.FAIL.slice(0, 3).join(' | '));
const T = (x, y) => B.T[y][x], L = (x, y) => B.L[y][x];
/* the stair's steps, in order: the plan's `stairs` pairs whose two squares are both `e` (prev = the lower square) */
const PREV = new Map();
(PLAN.stairs || []).forEach(([a, b]) => { if (T(a[0], a[1]) !== 'e' || T(b[0], b[1]) !== 'e') return; const lo = L(a[0], a[1]) < L(b[0], b[1]) ? a : b, hi = lo === a ? b : a; PREV.set(hi[0] + ',' + hi[1], lo); });
const isCan = ch => ch === 'v' || ch === 'd';

exports.plan = ctx => {
    const { cell, surface, link, feat, gx, gc, r2, taken, W, LAYOUT, vnoise } = ctx;
    const TOP = TOP_LV * LV, WALL = LAYOUT.wall, CAN = LAYOUT.canyon;
    /* THE WALL'S BODY: each square solid to its own top, the crest a little broken (0.3 to 0.9 m over the walk: a parapet you see over) */
    const crest = (cx, cy) => r2(0.3 + 0.6 * (vnoise(cx / 4.2, cy / 4.2, 3) * 0.6 + vnoise(cx / 1.6, cy / 1.6, 9) * 0.4));
    for (let y = WALL.y0; y <= WALL.y1; y++) for (let x = 0; x < W; x++) { const ch = cell[y][x];
        if (ch === 'x' || ch === 'X') { const base = ch === 'X' ? WALL.top : WALL.ledge; const K = [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(q => base + crest(q[0], q[1])), low = y === WALL.yU ? WALL.ledge : WALL.foot;
            /* the row behind a slab's face (17 south, 12 south, 10 north) leans back from the square line, so the ice of the slab is the face and stands on the line itself; the
               stair's, the rope's and the Gap's squares stay straight up */
            if ((y === WALL.y1 && x > 13 && !(x >= 65 && x <= 67) && x !== 29 && x !== 33) || y === WALL.yU || (y === WALL.y1 && x < 3)) { K[2] = K[3] = low; } else if (y === WALL.y0) { K[0] = K[1] = low; }
            surface(x, y, K); }
        else if (ch === 't' || ch === 'w') surface(x, y, TOP, 'T'); }
    /* the towers' own squares stay the foot's ground (the tower is the solid: its mesh); the stair's outer shoulder (row 18) is solid ice under each step */
    WALL.towers.forEach(([x0, w, d]) => { for (let y = 18; y < 18 + d; y++) for (let x = x0; x < x0 + w; x++) surface(x, y, WALL.foot); });
    for (let x = 3; x <= 12; x++) { const l = x < 5 ? 19 : L(x, 17), a = (l * LV) - 0.3, b = x < 5 ? a : ((l - 1) * LV) - 0.3; surface(x, 18, [a, b, a, b].map(r2)); }
    /* THE WEST STAIR: a step rises from its lower neighbour's side (one level over the square); a square with no lower step is a flat landing */
    const steps = [];
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { if (T(x, y) !== 'e') continue; const l = L(x, y), p = PREV.get(x + ',' + y);
        if (p && L(p[0], p[1]) === l - 1) { const dx = x - p[0], dy = y - p[1], lo = (l - 1) * LV - SINK, hi = l * LV - SINK;   // corners [nw, ne, sw, se]; the field 15 cm under the flight row, so the flight is the surface (the game's exact pieces)
            surface(x, y, dx ? (dx > 0 ? [lo, hi, lo, hi] : [hi, lo, hi, lo]) : (dy > 0 ? [lo, lo, hi, hi] : [hi, hi, lo, lo]), 'T'); steps.push({ x, y, dx, dy, l }); }
        else surface(x, y, l * LV, 'T');
        taken.add(x + ':' + y); }
    /* each straight run of steps = one flight (a stair row: the walk reads its slope, the renderer draws its steps) */
    steps.sort((a, b) => a.l - b.l); const runs = [];
    steps.forEach(s => { const r = runs[runs.length - 1], q = r && r[r.length - 1];
        if (q && q.dx === s.dx && q.dy === s.dy && q.l === s.l - 1 && q.x + s.dx === s.x && q.y + s.dy === s.y) r.push(s); else runs.push([s]); });
    runs.forEach((r, i) => { const a = r[0], b = r[r.length - 1];
        const x0 = a.dx ? gx(a.x + (a.dx > 0 ? 0 : 1)) : gc(a.x), z0 = a.dy ? gx(a.y + (a.dy > 0 ? 0 : 1)) : gc(a.y);
        const x1 = b.dx ? gx(b.x + (b.dx > 0 ? 1 : 0)) : gc(b.x), z1 = b.dy ? gx(b.y + (b.dy > 0 ? 1 : 0)) : gc(b.y);
        feat({ k: 'ramp', id: 'ant:weststair:' + 'ABCDEFG'[i], absY: true, x0, z0, x1, z1, w: 3.5, h0: r2((a.l - 1) * LV), h1: r2(b.l * LV), stairs: true, model: 'stone', edge: 0.01 }); });
    /* THE ICE ARCH over the Gap: the plan's bridges (abutment square to abutment square), one deck at the walk's height */
    const br = (PLAN.bridges || []).filter(([a]) => L(a[0], a[1]) === TOP_LV);
    br.forEach(([a, b]) => link(a, b));
    if (br.length) { const xs = br.map(q => q[0][0]).concat(br.map(q => q[1][0])), ys = br.map(q => q[0][1]);
        const xa = Math.min(...xs), xb = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        feat({ k: 'bridge', id: 'ant:arch', absY: true, x0: r2(gx(xa + 1) - 0.4), z0: r2(gx((y0 + y1 + 1) / 2)), x1: r2(gx(xb) + 0.4), z1: r2(gx((y0 + y1 + 1) / 2)), w: (y1 - y0 + 1) * 3.5, y: TOP, thick: 0.4, plain: true, rails: false, key: 'ice' }); }

    /* ── THE BLUE CANYON ── */
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (cell[y][x] === 'v') surface(x, y, CAN.floor);
    const lipLv = CAN.lip / LV;
    CAN.stairs.forEach((s, si) => { for (let i = 0; i < s.len; i++) { const x = s.x0 + s.dir * i, hi = r2((lipLv - i) * LV - SINK), lo = r2((lipLv - i - 1) * LV - SINK);
            for (let k = 0; k < s.w; k++) { surface(x, s.y0 + k, s.dir > 0 ? [hi, lo, hi, lo] : [lo, hi, lo, hi]); taken.add(x + ':' + (s.y0 + k)); } }
        const xT = gx(s.dir > 0 ? s.x0 : s.x0 + 1), xF = xT + s.dir * s.len * C, z = gx(s.y0 + s.w / 2);
        feat({ k: 'ramp', id: 'ant:canyonstair:' + 'WE'[si], absY: true, x0: r2(xF), z0: r2(z), x1: r2(xT), z1: r2(z), w: s.w * C, h0: CAN.floor, h1: CAN.lip, stairs: true, model: 'stone', edge: 0.01 }); });
    CAN.bridges.forEach(b => { for (let x = b.x0; x < b.x0 + b.w; x++) link([x, b.y0 - 1], [x, b.y1 + 1]);
        const x = gx(b.x0 + b.w / 2);
        feat({ k: 'bridge', id: 'ant:' + b.kind, absY: true, x0: r2(x), z0: r2(gx(b.y0) - 0.4), x1: r2(x), z1: r2(gx(b.y1 + 1) + 0.4), w: b.w * C, y: CAN.lip, thick: b.kind === 'plank' ? 0.35 : 0.5, plain: true, rails: false, key: b.kind === 'plank' ? 'wood_planks' : b.kind === 'ice' ? 'ice_1' : 'ice' }); });

    /* THE ICEFALL: the plan's open ground at level 13 at the Wall's east foot = the heap's top; the found way's blocks below it step up a jump at a time */
    const fall = []; for (let y = 18; y <= 23; y++) for (let x = 60; x < W; x++) if (T(x, y) === 'g' && L(x, y) === 13) fall.push([x, y]);
    fall.forEach(([x, y]) => surface(x, y, 13 * LV, 'i'));
    const FALL_FOUND = (PLAN.found || []).find(f => /icefall's blocks/.test(f.name)), ROPE = (PLAN.found || []).find(f => /THE ICEFALL/.test(f.name));
    if (FALL_FOUND) { const [fx, fy] = FALL_FOUND.from, g = ctx.groundAt(fx, fy + 1), d = (13 * LV - g) / 4;   // THE CHAIN: three blocks up from the snow below (fx, fy + 1) to the heap, a jump each (under 1.3 m)
        [[fx, fy], [fx, fy - 1], [fx + 1, fy - 1]].forEach(([x, y], i) => { surface(x, y, r2(g + d * (i + 1)), 'i'); taken.add(x + ':' + y); }); }
    if (ROPE) { const [rx, ry] = ROPE.from; feat({ k: 'climb', id: 'ant:icefall:rope', x: gc(rx), z: gx(ry), face: 0, look: 'rope', y0: 13 * LV, y1: TOP }); link(ROPE.from, ROPE.to); taken.add(rx + ':' + ry); }
    /* THE COVE LANDING: the plan's cut step (open ground at level 1 round the boat's landing) */
    for (let y = 60; y < W; y++) for (let x = 58; x < W; x++) if (T(x, y) === 'g' && L(x, y) === 1 && 'zi'.indexOf(cell[y][x]) >= 0) cell[y][x] = 'i';
    const A = LAYOUT.bergs.arch; ctx.flat(A[0], A[1], A[2] + 1, A[3] + 1);   // level ice under the arch berg
};

/* THE LOOK of the pieces the plan made */
exports.pieces = ctx => {
    const { look, gx, gc, r2, cell, W, WD2, OVR } = ctx;
    const TOP = TOP_LV * LV;
    /* a rope on stakes along both edges of the arch over the Gap */
    const arch = (PLAN.bridges || []).filter(([a]) => L(a[0], a[1]) === TOP_LV);
    if (arch.length) { const xa = arch[0][0][0], xb = arch[0][1][0], ys = arch.map(q => q[0][1]), zm = gx((Math.min(...ys) + Math.max(...ys) + 1) / 2), span = (xb - xa - 1) * 3.5;
        look('arch', (gx(xa + 1) + gx(xb)) / 2, zm, 0, a => {
            [-3.35, 3.35].forEach(z => { for (let x = -span / 2; x <= span / 2 + 0.01; x += span / 3) a.cyl(x, 0, z, 0.05, 1.15, WD2, 0x5a4630); a.box(0, 1.0, z, span, 0.04, 0.04, WD2, 0xd08030); });
        }, TOP); }
    /* THE WALK'S MARKER WANDS (the traverse's own, up top): a bamboo wand with an orange flag on every fourth square of the walk's south edge,
       one drawn row a plot (a row's parts stay near its middle), standing at the walk's height */
    const wands = {};
    let k = 0;
    for (let x = 0; x < W; x++) for (let y = 13; y <= 16; y++) { const o = OVR.get(y * W + x); if (cell[y][x] !== 'T' || !o || o[0] !== TOP || cell[y + 1][x] === 'T') continue;
        if (k++ % 4) continue; const px = Math.floor(x / 12); (wands[px] = wands[px] || []).push([gc(x), r2(gx(y + 1) - 0.6)]); }
    Object.keys(wands).forEach(px => { const cx = gc(+px * 12 + 6), cz = gx(15);
        look('wands' + px, cx, cz, 0, a => wands[px].forEach(([x, z], i) => { const lx = r2(x - cx), lz = r2(z - cz);
            a.cyl(lx, 0, lz, 0.03, 2.1, WD2, 0xc8b070); a.box(lx + 0.24, 1.72, lz, 0.46, 0.32, 0.02, 'marble_light', i % 2 ? 0xff7a1a : 0xff4a1a, { gain: 1.6 }); }), TOP); });
};

/* ── THE MODELS (Meshy, data.js `ant_*`). A model's own measures for a height of 1: w along the face, f = how far its flat face stands before its middle ── */
const M = { slab: { key: 'ant_ice_slab', w: 0.5, f: 0.0985, back: 1 }, ledge: { key: 'ant_ice_slab_ledge', w: 0.455, f: 0.069 }, wide: { key: 'ant_ice_slab_wide', w: 1.875, f: 0.235, back: 1 } };   // `back`: its back is the flatter face, so that is the one that looks out
exports.dress = ctx => {
    const { props, gx, gc, r2, cell, W, LAYOUT, OVR, inR } = ctx;
    const TOP = TOP_LV * LV, HEAP = 13 * LV, WALL = LAYOUT.wall, CAN = LAYOUT.canyon;
    /* a slab whose flat face stands on a line: `at` = the middle along the line (squares), `line` = the line (squares), `out` = the way it looks (N S E W),
       w = metres along the line, y0 = its foot, h = metres high; the model is scaled by its width, then stretched to the height */
    const OUT = { S: [0, 1, 180], N: [0, -1, 0], E: [1, 0, 90], W: [-1, 0, 270] };
    const slab = (kind, at, line, out, w, y0, h, proud) => { const m = M[kind], H = w / m.w, o = OUT[out], d = (proud == null ? 0.12 : proud) - m.f * H, along = gx(at), l = gx(line);
        props.push({ key: m.key, x: r2(o[0] ? l + o[0] * d : along), z: r2(o[1] ? l + o[1] * d : along), y: r2(y0), h: r2(H), vy: r2(h / H), face: (o[2] + (m.back ? 180 : 0)) % 360, sunk: true, noBlock: true, noSeat: true }); };
    const row = (from, to, n, fn) => { const w = (to - from) / n; for (let i = 0; i < n; i++) fn(from + (i + 0.5) * w, w * C, i); };
    const LO = WALL.foot - 0.6, HL = WALL.ledge - WALL.foot + 1.2, HI = WALL.ledge - 0.4, HU = WALL.top - WALL.ledge + 1.8, [G0, G1] = [WALL.gap[0], WALL.gap[1] + 1], WN = WALL.window;
    const pick = i => (i % 3 === 1 ? 'ledge' : 'slab');
    /* THE LOWER TIER, its south face between the towers (the stair's face and the rope's stay bare ice) */
    [[0.4, 'slab'], [22.5, 'slab'], [39.5, 'slab'], [49.4, 'slab'], [62.9, 'slab'], [69.6, 'slab']].forEach(q => slab(q[1], q[0], 18, 'S', 17.5, LO, HL));
    slab('ledge', 53.5, 18, 'S', 18.2, LO, HL + 0.2, 0.3);
    WALL.towers.forEach(([x0, w, d], i) => { if (d < 2) return; const R = w * C / 2, H = [35.4, 32, 35.4, 30.5, 0, 35.4][i], h = 2 * R / 0.515;   // the tower: as wide as its squares, its front on their last line, its head no higher than the walk (it reaches in under it)
        props.push({ key: 'ant_ice_tower', x: r2(gx(x0 + w / 2)), z: r2(gx(18 + d) - R), y: LO, h: r2(h), vy: r2(H / h), face: i * 47, sunk: true, noBlock: true, noSeat: true }); });   // (its squares are solid ground already; a round blocker of its own would reach in over the walk)
    /* the stair's outer shoulder: a slab under each pair of steps */
    [[9, 3.2], [7, 6.7], [5, 10.2], [3, 13.6]].forEach(([x, h]) => slab('slab', x + 1, 19, 'S', 7, WALL.foot - 0.3, h + 0.3, 0.85));
    /* THE UPPER TIER, south over the ledge walk, north over the ship; THE LOWER TIER, north */
    [['S', 13], ['N', 10]].forEach(([o, l], k) => { row(0, G0, 6, (a, w, i) => slab(pick(i + k), a, l, o, w, HI, HU)); slab('slab', (G1 + WN[0]) / 2, l, o, (WN[0] - G1) * C, HI, HU);
        const a = (WN[0] + WN[1] + 1) / 2, H = 10; slab('slab', a, l, o, 17.5, HI + H - 1, HU - H + 1, 0.25);   // THE WINDOW: an arch of ice in each face, the wall over it
        props.push({ key: 'ant_ice_bridge', x: r2(gx(a)), z: r2(gx(l) + (o === 'S' ? -1 : 1) * 1.9), y: r2(HI), h: H, vy: 1, face: 0, sunk: true, noBlock: true, noSeat: true });
        row(WN[1] + 1.4, W, 6, (b, w, i) => slab(pick(i + k + 1), b, l, o, w, HI, HU)); });
    row(0, G0, 6, (a, w, i) => slab(pick(i + 2), a, 10, 'N', w, LO, HL - 0.9)); row(G1, W, 8, (a, w, i) => slab(pick(i), a, 10, 'N', w, LO, HL - 0.9));   // under the window's floor, so nothing stands in its view
    /* THE GAP's two sides (their tops under the walk) */
    [[G0, 'E'], [G1, 'W']].forEach(([l, o]) => { slab('slab', 12, l, o, 14.6, LO, HL - 1.6, 0.85); slab('slab', 16, l, o, 14.6, LO, HL - 1.6, 0.85); slab('slab', 11.5, l, o, 10.5, HI, HU, 0.85); });
    [-1.2, 1.2].forEach(dz => props.push({ key: 'ant_ice_bridge', x: r2(gx((G0 + G1) / 2)), z: r2(gx(14) + dz), y: r2(TOP - 0.42 - 10), h: 10, face: 0, sunk: true, noBlock: true, noSeat: true }));   // the arch under the walk
    /* THE WALL RUNS ON past both ends of the area, to the horizon: great slabs, both tiers in one */
    for (let i = 0; i < 9; i++) { const w = 36, a = (i + 0.5) * w / C; slab(i % 3 === 2 ? 'ledge' : 'slab', -a - 0.2, 18, 'S', w, LO - 1, 72, 6.5); slab(i % 3 === 1 ? 'ledge' : 'slab', W + a + 0.2, 18, 'S', w, LO - 1, 72, 6.5); }

    /* ── THE CANYON'S SIDES: along every stretch where a lip runs straight, a slab of old ice down to the floor ── */
    const can = (x, y) => inR(x, y) && 'vd'.includes(cell[y][x]), FL = CAN.floor - 0.3, HC = CAN.lip - CAN.floor + 0.15;
    ['N', 'S'].forEach(side => { const at = []; for (let x = 1; x < W - 1; x++) { const ys = []; for (let y = 20; y < 42; y++) if (can(x, y) && !can(x, side === 'N' ? y - 1 : y + 1)) ys.push(y); at[x] = ys.length ? (side === 'N' ? ys[0] : ys[ys.length - 1] + 1) : -1; }
        for (let x = 1; x < W - 1;) { let e = x; while (e + 1 < W - 1 && at[e + 1] === at[x]) e++; const n = e - x + 1;
            if (at[x] >= 0 && n >= 3) { const k = Math.max(1, Math.round(n / 7)); row(x, e + 1, k, (a, w) => slab(w > 9 ? 'wide' : 'slab', a, at[x], side === 'N' ? 'S' : 'N', w, FL, HC, 0.85)); }
            x = e + 1; } });
    CAN.bridges.forEach(b => { if (b.kind === 'plank') return; const open = (b.y1 - b.y0 + 1) * C, h = open / 1.09, H = CAN.lip - 0.45 - (CAN.floor - 0.8);
        props.push({ key: 'ant_ice_bridge', x: r2(gx(b.x0 + b.w / 2)), z: r2(gx((b.y0 + b.y1 + 1) / 2)), y: r2(CAN.floor - 0.8), h: r2(h), vy: r2(H / h), face: 90, sunk: true, noBlock: true, noSeat: true }); });

    /* THE CANYON'S BLUE LIGHT: lamps with no body on its floor, as if the light came through the ice */
    for (let x = 6; x < W - 4; x += 10) { const ys = []; for (let y = 20; y < 42; y++) if (cell[y][x] === 'v') ys.push(y); if (ys.length) props.push({ key: 'light_glow', x: gc(x), z: gc(ys[ys.length >> 1]), y: r2(CAN.floor + 2.4), noBlock: true, noSeat: true, light: { color: 0x58c4ff, intensity: 1.7, dist: 30, y: 0 } }); }

    /* ── WHAT STANDS ON WHOLE SQUARES OF ITS OWN ── */
    const mid = q => [r2(gx((q[0] + q[2] + 1) / 2)), r2(gx((q[1] + q[3] + 1) / 2))], G = q => ctx.groundAt(Math.floor((q[0] + q[2]) / 2), Math.floor((q[1] + q[3]) / 2)), GL = q => Math.min(G(q), ...[[q[0], q[1]], [q[2], q[1]], [q[0], q[3]], [q[2], q[3]]].map(c => ctx.groundAt(c[0], c[1])));
    LAYOUT.rocks.forEach((q, i) => { const w = (q[2] - q[0] + 1) * C, h = w * 0.98, [x, z] = mid(q), vy = [1.35, 1.6, 1.2, 1.1, 1.25][i % 5]; props.push({ key: 'ant_black_peak', x, z, y: r2(GL(q) - 0.24 * h * vy), h: r2(h), vy, face: (i * 90) % 360, sunk: true, noSeat: true }); });
    LAYOUT.seracs.forEach((q, i) => { const [x, z] = mid(q); props.push({ key: 'ant_serac', x, z, y: r2(GL(q) - 0.9), h: 8.4, vy: [1, 1.25, 0.8, 1.1, 0.9, 1.15][i % 6], face: (i * 90) % 360, sunk: true, noSeat: true }); });
    LAYOUT.bergs.flat.forEach((q, i) => { const w = (q[2] - q[0] + 1) * C, d = (q[3] - q[1] + 1) * C, L1 = Math.min(Math.max(w, d), Math.min(w, d) / 0.67), h = L1 * 0.73, [x, z] = mid(q); props.push({ key: 'ant_iceberg_flat', x, z, y: r2(-0.3 * h), h: r2(h), vy: [1.05, 1.2, 0.9][i], face: w >= d ? 90 : 0, sunk: true, noSeat: true }); });
    { const q = LAYOUT.bergs.arch, [x, z] = mid(q); props.push({ key: 'ant_iceberg_arch', x, z, y: r2(G(q) - 1.55), h: 17.6, face: 0, sunk: true, noSeat: true }); }
    /* THE ICEBREAKER in its dock, bow to the land, her stern out past the shelf's edge */
    { const q = LAYOUT.dock.ship; props.push({ key: 'ant_icebreaker', x: r2(gx((q[0] + q[2] + 1) / 2)), z: r2(gx(q[1]) + 25.4), y: -2.6, face: 270, sunk: true, noSeat: true }); }

    /* THE ICEFALL: blocks of the Wall that came down (`ice_block`), heaped against its foot (the heap's squares are the plan's level 13) and spilled round it */
    [[65, 18, 6.5, 20], [67, 18, 7.5, 200], [69, 18, 5.5, 75], [68, 19, 3.2, 140], [69, 20, 3.8, 35]].forEach(([x, y, h, f]) => props.push({ key: 'ice_block', x: r2(gc(x) + 0.3), z: r2(gc(y) - 0.4), y: HEAP, h, face: f }));
    [[63, 19, 2.6, 50], [70, 21, 3.4, 260], [65, 23, 1.8, 110], [62, 20, 1.4, 10]].forEach(([x, y, h, f]) => props.push({ key: 'ice_block', x: gc(x), z: gc(y), h, face: f }));
    props.push({ key: 'snow_heap', x: gc(67), z: gc(21), face: 30 });
    /* the lookouts the plan names on the walk: a cairn at each */
    (PLAN.lookouts || []).forEach(l => { const [x, y] = l.at; if (cell[y] && cell[y][x] === 'T') props.push({ key: 'cairn', x: r2(gc(x) + 1.1), z: r2(gc(y) - 1.1), y: TOP, face: 20 }); });
    /* the stair's foot: the coil of the fixed line; the icefall's tools at the rope's foot */
    props.push({ key: 'rope_coils', x: gc(13) + 0.8, z: gc(18), face: 30 });
    props.push({ key: 'ice_axe', x: gc(65), z: gc(18) + 0.9, y: HEAP, face: 70 }, { key: 'rope_coils', x: r2(gc(66) + 1), z: gc(19), y: HEAP, face: 200 });
};

/* THE AIR: loose snow blown low along the wall's foot, over the plain behind it and along its walk; the falling snow is the room's */
exports.airZones = () => [{ sx0: 0, sy0: 18, sx1: 72, sy1: 24, kind: 'drift', n: 520 }, { sx0: 0, sy0: 2, sx1: 72, sy1: 10, kind: 'drift', n: 420 }, { sx0: 6, sy0: 13, sx1: 66, sy1: 17, kind: 'drift', n: 220 }];
