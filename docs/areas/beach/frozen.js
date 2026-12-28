/* THE FROZEN SEA, REBUILT (2026-12-24, story area 11; mondo's OK on the plan + mock-ups: "Build all of it", /mnt/project-files/frozen-sea-pirates-cove/).
   Pack ice off the North Pole on 6 x 3 plots, a letter a 3.5 m square: `s` snow, `i` bare ice, `x` a refrozen lead (a way over two squares wide),
   `w` open sea, `P` a pressure ridge (3 x 1 squares), `q` a small berg, `B` THE GREAT BERG, `c` the Crack through it and the blue hall inside,
   `K` the ice wall the Kraken stands in, `t` the stair cut in its west flank (a level a square), `L` the look-out shelf over the hall.
   Every solid thing fills whole squares (`R.out` marks them for a fight, data.js hqFieldOutOf); the jagged edges of the floes and the bergs' own shapes are
   only drawn: they lean over the water or stand inside their squares. The bergs' models + the squares they cover = bake-cove-kit.py (cove-kit.json).
   Called by bake-beach.js (`plan` before the heights, `dress` after). Notes: docs/notes/areas-complexes.md "THE FROZEN SEA + PIRATES' COVE, REBUILT". */
'use strict';
const KIT = require('./cove-kit.json');
const W = 72, H = 36, LV = 1.75, ICE = 0.6, SHELF = 14.6, BED = -3.5;
let seed = 5; const R0 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const r2 = v => Math.round(v * 100) / 100;
/* the pressure ridges: [west square, north square, long way]; each 3 x 1 squares */
const RIDGES = [[5, 15, 0], [8, 17, 0], [14, 22, 0], [20, 23, 0], [27, 24, 0], [32, 25, 0], [46, 22, 0], [52, 22, 0], [58, 8, 1], [59, 12, 1], [17, 6, 1], [18, 10, 1], [51, 27, 0], [55, 28, 0], [10, 28, 0]];
const BERGS = [[52, 3, 4, 4], [63, 17, 4, 3], [1, 19, 3, 4], [8, 2, 4, 3], [66, 3, 3, 3], [21, 1, 3, 2]];

exports.plan = R => {
    const c = Array.from({ length: H }, () => Array(W).fill('w')), h = Array.from({ length: H }, () => Array(W).fill(BED));
    const rect = (x0, y0, x1, y1, ch, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) { c[y][x] = ch; h[y][x] = typeof v === 'function' ? v(x, y) : v; } };
    /* THE FLOES: every square belongs to the nearest of 32 seeds; where two floes meet a lead of water one square wide opens */
    const S = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) S.push([4 + i * 9 + (j % 2) * 4 + (R0() - 0.5) * 5, 3 + j * 8 + (R0() - 0.5) * 4]);
    const far = (s, x, y) => Math.hypot(s[0] - x, (s[1] - y) * 1.1), own = (x, y) => { let b = 0, d = 1e9, n = 0, e = 1e9; S.forEach((s, i) => { const q = far(s, x, y); if (q < d) { e = d; n = b; d = q; b = i; } else if (q < e) { e = q; n = i; } }); return [b, n, e - d]; };
    const wide = (a, b) => 0.95 + ((Math.min(a, b) * 7 + Math.max(a, b) * 13) % 5) * 0.42;   // how wide the lead between two floes is (squares): 1 to 2.6
    const gone = new Set([0, 7, 8, 24, 31]), pairs = {};
    for (let y = 1; y < 30; y++) for (let x = 1; x < 71; x++) { const [o, n, d] = own(x, y); if (gone.has(o)) continue;
        if (d < (gone.has(n) ? 0.8 : wide(o, n))) { if (!gone.has(n)) { const k = [o, n].sort((p, q) => p - q) + ''; (pairs[k] = pairs[k] || []).push([x, y]); } continue; }
        c[y][x] = ((o * 7) % 5 < 2) ? 'i' : 's'; h[y][x] = ICE; }
    /* the shore ice along the North Pole */
    for (let x = 4; x < 68; x++) { const t = 29 + Math.round(1.2 * Math.sin(x * 0.45) + 0.8 * Math.sin(x * 1.1)); for (let y = t; y < H; y++) { c[y][x] = 's'; h[y][x] = ICE; } }
    /* the refrozen leads: every floe reached, and a few ways round */
    const pr = Object.keys(pairs).sort((a, b) => pairs[b].length - pairs[a].length), root = {}, f = a => root[a] == null || root[a] === a ? a : f(root[a]);
    const freeze = (x, y) => { if (c[y][x] === 'w') { c[y][x] = 'x'; h[y][x] = ICE; } };
    pr.forEach((k, i) => { const [a, b] = k.split(',').map(Number), j = f(a) !== f(b); if (!j && i % 4) return; if (j) root[f(a)] = f(b); const m = pairs[k][pairs[k].length >> 1];
        const w = wide(a, b) > 1.5 ? 2 : 1; for (let y = m[1] - w; y <= m[1] + w; y++) for (let x = m[0] - w; x <= m[0] + w; x++) if (y > 0 && y < 30 && x > 0 && x < 71) freeze(x, y); });
    for (const x0 of [17, 34, 53]) for (let y = 26; y < 31; y++) for (const x of [x0, x0 + 1]) freeze(x, y);
    for (let y = 11; y < 14; y++) for (let x = 11; x < 15; x++) freeze(x, y);   // the west boat's landing
    for (let y = 14; y < 16; y++) for (let x = 57; x < 65; x++) freeze(x, y);   // the way to the east boat's floe, round the ridge
    /* THE GREAT BERG: the squares its two halves cover, each solid to just under the lowest ice over it */
    for (const n of ['ice_berg_west', 'ice_berg_east']) { const [x0, y0] = KIT[n].box; KIT[n].cover.forEach((row, j) => row.forEach((q, i) => { const x = x0 + i, y = y0 + j; if (q[0] < 0.15) return;
        c[y][x] = 'B'; h[y][x] = q[0] >= 0.95 ? r2(Math.max(2.4, Math.min(24, q[1] - 1.2))) : 2.35; })); }
    rect(36, 4, 38, 7, 'B', 19); rect(39, 14, 41, 17, 'B', 19); rect(34, 14, 35, 17, 'B', (x, y) => Math.max(h[y][x], 14)); rect(42, 13, 43, 17, 'B', (x, y) => Math.max(h[y][x], y > 15 ? 2.35 : 14)); rect(39, 15, 43, 17, 'B', (x, y) => Math.max(h[y][x], 2.35)); rect(46, 8, 46, 12, 'B', 22); rect(26, 11, 26, 17, 'B', (x, y) => Math.max(h[y][x], 5)); rect(26, 7, 26, 7, 'B', 9);
    rect(34, 8, 41, 13, 'c', ICE); rect(36, 14, 38, 19, 'c', ICE); rect(39, 1, 41, 7, 'c', ICE); rect(42, 8, 45, 12, 'K', ICE);
    rect(33, 18, 42, 20, 's', ICE); rect(36, 1, 45, 3, 's', ICE);
    rect(24, 11, 25, 18, 't', (x, y) => ICE + (18 - y) * LV); rect(24, 19, 25, 21, 's', ICE); rect(24, 8, 33, 10, 'L', SHELF);
    BERGS.forEach(([x, y, w, d]) => rect(x, y, x + w - 1, y + d - 1, 'q', (X, Y) => (c[Y][X] === 'w' ? BED : ICE)));
    /* each ridge lies on three squares of a floe's own ice, as near its mark as they are free (never on a lead: those are the ways) */
    R.ridges = RIDGES.map(([x, y, v]) => { let best = null, bd = 99; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const X = x + a, Y = y + b, d = Math.hypot(a, b); if (d >= bd) continue;
            let ok = true; for (let i = 0; i < 3; i++) { const q = (c[v ? Y + i : Y] || [])[v ? X : X + i]; if (q !== 's' && q !== 'i') ok = false; } if (ok) { bd = d; best = [X, Y, v]; } }
        if (!best) throw new Error('no ice for a ridge at ' + x + ',' + y); for (let i = 0; i < 3; i++) c[best[2] ? best[1] + i : best[1]][best[2] ? best[0] : best[0] + i] = 'P'; return best; });
    /* HEIGHTS, square by square: all of it is flat ice with a step at its edge but for the stair, which rises a level a square */
    R.corner = (x, y) => { const ch = c[y][x], v = h[y][x]; if (ch === 't') return [v + LV - 0.15, v + LV - 0.15, v - 0.15, v - 0.15].map((q, i) => (y === 11 && i < 2 ? SHELF : q)); if (ch !== 'B' || v < 3) return [v, v, v, v];
        return [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const q = (c[y + b + j] || [])[x + a + i]; if (q !== 'B' && q !== 'L' && q !== 'K') return ICE - 0.3; } return v; }); };   // the berg's outer squares lean back from their line, so the ice of the slabs and the models is the face
    const KEY = { s: 'calm_snow', i: 'ice_1', x: 'ice_1', c: 'ice_1', t: 'calm_snow', L: 'calm_snow', q: 'calm_snow', P: 'calm_snow', B: 'calm_snow', K: 'ice_1' };
    R.keyAt = (x, y) => KEY[c[y][x]] || null;
    R.sq = c; R.hq = h; R.out = (x, y) => (c[y][x] === 'w' ? 0 : 'PBqK'.includes(c[y][x]) ? 3 : 0); R.isSolid = (x, y) => 'PBqK'.includes(c[y][x]);
    R.swim = (x, y) => c[y][x] === 'w';
    R.from = [18, 34]; R.sp = [18, 33]; R.face = 0;
    R.reach = [[34, 31, 'the shore ice'], [37, 16, 'the Crack'], [37, 10, 'the blue hall'], [40, 2, 'the far ice'], [27, 9, 'the look-out shelf'], [13, 12, 'the west boat'], [62, 8, 'the east boat']];
    R.newNames = [[1, 2, 'The Floe'], [3, 2, 'The Shore Ice'], [2, 0, 'The Great Berg'], [3, 1, 'The Crack'], [5, 0, 'The Pole Landing'], [0, 1, 'The Open Ice']];
};

exports.dress = (R, X) => {
    const { slab, look } = X, c = R.sq, P = R.props, gx = R.gx, gz = R.gz, mx = R.mx, mz = R.mz;
    const at = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? c[y][x] : 'w', dry = ch => ch !== 'w';
    /* ── THE FLOES' EDGES: jagged plates of snow over blue ice, laid along every line where ice meets the sea, leaning out over it by up to 1.1 m; one row a plot ── */
    const jag = {}, J = (x, y) => jag[x + ',' + y] || (jag[x + ',' + y] = [0.25 + R0() * 0.85, 0.25 + R0() * 0.85, R0()]);
    const parts = {}, plate = (x, y, pts, ch) => { const k = Math.floor(x / 12) + ',' + Math.floor(y / 12), L = parts[k] = parts[k] || { cx: gx(Math.floor(x / 12) * 12 + 6), cz: gz(Math.floor(y / 12) * 12 + 6), P: [] };
        L.P.push({ s: 'poly', p: [0, -0.18, 0], h: 0.8, pts: pts.map(q => [r2(q[0] - L.cx), r2(q[1] - L.cz)]), key: 'calm_glacier', keyTop: ch === 's' || ch === 'q' || ch === 'P' || ch === 'B' ? 'calm_snow' : 'ice_1', gain: 1.1 }); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const ch = at(x, y); if (!dry(ch) || R.hq[y][x] < 0) continue;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X2 = x + dx, Y2 = y + dy; if (X2 < 0 || Y2 < 0 || X2 >= W || Y2 >= H || dry(at(X2, Y2))) continue;
            /* the edge's two corners a, b (lattice points), each pushed out by its own share; the middle by another */
            const a = dx ? [x + (dx > 0 ? 1 : 0), y] : [x, y + (dy > 0 ? 1 : 0)], b = dx ? [a[0], y + 1] : [x + 1, a[1]], n = [dx, dy];
            const o = (q, side) => { const j = J(q[0], q[1]), w = side, nb = at(x + (dx ? 0 : w), y + (dx ? w : 0)), nd = at(x + (dx ? dx : w), y + (dx ? w : dy)); let e = 0;   // round a corner the plate turns with the ice
                if (!dry(nb)) e = w * j[1] * 0.8; else if (dry(nd)) e = 0; return [gx(q[0]) + n[0] * j[0] + (dx ? 0 : e), gz(q[1]) + n[1] * j[0] + (dx ? e : 0)]; };
            const m = J('m' + (a[0] + b[0]), a[1] + b[1]), t = 0.3 + m[2] * 0.4, I = q => [gx(q[0]) - n[0] * 0.45, gz(q[1]) - n[1] * 0.45];
            const mid = [gx(a[0]) + (gx(b[0]) - gx(a[0])) * t + n[0] * m[0], gz(a[1]) + (gz(b[1]) - gz(a[1])) * t + n[1] * m[0]], im = [gx(a[0]) + (gx(b[0]) - gx(a[0])) * t - n[0] * 0.45, gz(a[1]) + (gz(b[1]) - gz(a[1])) * t - n[1] * 0.45];
            plate(x, y, [I(a), o(a, -1), mid, im], ch); plate(x, y, [im, mid, o(b, 1), I(b)], ch); } }
    /* the cracks across the floes: dark refrozen lines, a hand wide, broken on their way */
    let cracks = 0; for (let t = 0; t < 900 && cracks < 46; t++) { let x = 3 + R0() * 66, y = 2 + R0() * 33, a = R0() * 6.28; const pts = [];
        for (let i = 0; i < 6; i++) { const ch = at(Math.floor(x), Math.floor(y)); if (!'sixc'.includes(ch)) break; pts.push([gx(x), gz(y)]); a += (R0() - 0.5) * 1.5; x += Math.cos(a) * 0.75; y += Math.sin(a) * 0.75; }
        if (pts.length < 4) continue; cracks++; const k = Math.floor(((pts[0][0] - gx(0)) / 3.5) / 12) + ',' + Math.floor(((pts[0][1] - gz(0)) / 3.5) / 12), L = parts[k]; if (!L) continue;
        const wd = i => (i === 0 || i === pts.length - 1 ? 0.01 : 0.04 + R0() * 0.07), w = pts.map((q, i) => wd(i)), nrm = i => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
        for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1], na = nrm(i), nb = nrm(i + 1), s = (q, n, w2) => [r2(q[0] + n[0] * w2 - L.cx), r2(q[1] + n[1] * w2 - L.cz)];
            L.P.push({ s: 'poly', p: [0, ICE + 0.02, 0], h: 0.02, pts: [s(A, na, w[i]), s(B, nb, w[i + 1]), s(B, nb, -w[i + 1]), s(A, na, -w[i])], key: 'calm_glacier', tint: 0x1c4a6a }); } }
    Object.keys(parts).forEach(k => R.ARCH.push({ k: 'arch', id: 'frz:ice:' + k.replace(',', '-'), x: parts[k].cx, z: parts[k].cz, y: 0, rot: 0, parts: parts[k].P }));

    /* ── THE GREAT BERG ── */
    const kit = n => P.push({ key: n, x: KIT[n].x, z: KIT[n].z, y: r2(KIT[n].y + (n === 'ice_pane' ? 0 : 0.1)), face: 180, sunk: true, noSeat: true, noBlock: true });
    kit('ice_berg_west'); kit('ice_berg_east');
    /* the slabs that stand along the squares' lines: the Crack, the hall, the far way out; the look-out's walls */
    slab('slab', 16, 36, 'E', 14.2, 0.2, 29); slab('slab', 16, 39, 'W', 14.2, 0.2, 27); slab('slab', 12.5, 34, 'E', 10.8, 0.2, 28); slab('wide', 9.5, 34, 'E', 10.6, 0.2, 14.1, 0.05);
    slab('slab', 36.5, 8, 'S', 17.6, 0.2, 29); slab('slab', 35, 14, 'N', 7.2, 0.2, 26); slab('slab', 40.5, 14, 'N', 10.6, 0.2, 27); slab('slab', 6, 39, 'E', 14.2, 0.2, 27); slab('slab', 6, 42, 'W', 14.2, 0.2, 29);
    slab('slab', 13.5, 42, 'W', 3.6, 0.2, 24); slab('slab', 37.5, 4, 'N', 10.6, 0.2, 25); slab('slab', 40.5, 18, 'S', 10.8, 0.2, 26);
    slab('slab', 30.5, 8, 'S', 24.4, 14.2, 21, 0.05); slab('slab', 30.5, 11, 'N', 24.4, 14.2, 20, 0.05);
    slab('wide', 9.5, 24, 'W', 10.8, 0.2, 14.35, 0.5);
    for (let y = 11; y < 18; y += 1) slab('slab', y + 0.5, 24, 'W', 3.6, 0.2, r2(ICE + (18 - y) * LV - 0.2), 0.45);                                   // the stair's outer shoulder
    /* THE KRAKEN IN THE ICE (mondo's yes to it): the game's own Kraken, still, behind clear ice; never met, never woken */
    P.push({ key: 'ice_kraken', x: r2(gx(44) - 0.6), z: gz(10.5), y: 1.6, h: 18.5, face: 270, sunk: true, noSeat: true, noBlock: true });
    P.push({ key: 'ice_pane', x: r2(gx(42) - 0.17), z: gz(10.5), y: 0.5, face: 180, sunk: true, noSeat: true, noBlock: true });
    R.F.push({ k: 'wall', x0: gx(42), z0: gz(8), x1: gx(42), z1: gz(13), t: 0.3, ghost: true, rail: false, h: 22, y: 22.6 });
    look('icewall', gx(44), gz(10.5), 0, a => { a.box(6.6, 0.3, 0, 0.4, 21.8, 17.5, 'calm_glacier', 0x3c86b4, { gain: 1.1, glow: 0.25 }); a.box(0, 21.4, 0, 14, 0.6, 17.5, 'calm_snow', 0xffffff, { under: true }); }, 0);
    [[39, 11, 3, 0x58c4ff, 1.9, 26], [44, 10.5, 10, 0x4fd0ff, 1.6, 20], [37.5, 16, 2.6, 0x58c4ff, 1.5, 22], [40.5, 5, 2.6, 0x58c4ff, 1.5, 22]].forEach(l => P.push({ key: 'light_glow', x: gx(l[0]), z: gz(l[1]), y: l[2], noBlock: true, noSeat: true, light: { color: l[3], intensity: l[4], dist: l[5], y: 0 } }));

    /* ── THE RIDGES, THE SMALL BERGS ── */
    R.ridges.forEach(([x, y, v], i) => P.push({ key: 'ice_ridge', x: v ? mx(x) : mx(x + 1), z: v ? mz(y + 1) : mz(y), y: r2(ICE - 0.25), h: 3.15, vy: [1.25, 0.95, 1.45, 1.1, 1.3][i % 5], face: (v ? 90 : 0) + (i % 2 ? 180 : 0), sunk: true, noSeat: true }));
    BERGS.forEach(([x, y, w, d], i) => { const L = Math.max(w, d) * 3.5, S2 = Math.min(w, d) * 3.5, h = Math.min(L, S2 / 0.67) * 0.73, X2 = gx(x + w / 2), Z2 = gz(y + d / 2);
        if (i === 1) P.push({ key: 'ant_iceberg_arch', x: X2, z: Z2, y: -1.6, h: r2(L / 21 * 17.9), face: 0, sunk: true, noSeat: true });
        else P.push({ key: i % 3 === 2 ? 'ant_serac' : 'ant_iceberg_flat', x: X2, z: Z2, y: r2(i % 3 === 2 ? -0.9 : -0.3 * h), h: r2(i % 3 === 2 ? S2 * 1.15 : h), vy: [1.3, 1, 1.2, 1.1, 1.6, 1][i], face: w >= d ? 90 : 0, sunk: true, noSeat: true }); });

    /* ── WHAT LIVES AND CAMPS HERE (everything the old floe had, and the camp's own things) ── */
    const p = (key, x, y, o) => P.push(Object.assign({ key, x: mx(x), z: mz(y) }, o || {})), near = (key, x, y, o) => P.push(Object.assign({ key, x: r2(mx(x) + (R0() - 0.5) * 1.6), z: r2(mz(y) + (R0() - 0.5) * 1.6), face: Math.round(R0() * 360) }, o || {}));
    [[14, 33, 20], [40, 33, 70], [56, 33, 140], [62, 31, 200], [30, 22, 300]].forEach(q => p('ice_block', q[0], q[1], { face: q[2] }));
    [[12, 31], [45, 31], [27, 20], [60, 26]].forEach(q => p('snow_heap', q[0], q[1]));
    p('canvas_tent', 24, 31, { face: 160 }); p('canvas_tent', 28, 31, { face: 200 }); p('campfire', 26, 32); p('snow_sled', 23, 33, { face: 40 }); near('wooden_barrel', 29, 32); near('fish_boxes', 27, 30); near('lantern_post', 25, 30);
    p('ice_fishing_hole', 26, 28); p('ice_fishing_hole', 23, 29);
    [[16, 26], [17, 27], [19, 26], [18, 24], [33, 22], [34, 23]].forEach(q => near('ocean_penguin', q[0], q[1]));
    [[62, 20], [47, 26], [43, 2]].forEach(q => near('ocean_seal_resting', q[0], q[1]));
    P.push({ key: 'ocean_humpback', x: mx(6), z: mz(10), y: -2.2, hover: 0, swim: { r: 11, v: 1.1, bob: 0.8 } });
    /* THE SNOW FIELDS (2026-12-28): the stopped breaker, what lies under the clear floes: docs/areas/snow-dress.js */
    require('../snow-dress.js').dress('site_prebuilt_bermuda_ow_frozen', { prop: q => P.push(q), props: P, free: (x, z) => 'si'.includes(at(Math.floor((x - gx(0)) / 3.5), Math.floor((z - gz(0)) / 3.5))) });
    [[40, 11, 270], [31, 32, 200]].forEach(q => R.npc.push({ x: mx(q[0]), z: mz(q[1]), face: q[2], race: 'yeti' }));
};
/* THE AIR: snow falling on all of it, loose snow blown low over the open floes and down the Crack */
exports.air = R => [{ x0: R.gx(0), z0: R.gz(18), x1: R.gx(W), z1: R.gz(H), kind: 'drift', n: 520 }, { x0: R.gx(4), z0: R.gz(2), x1: R.gx(26), z1: R.gz(18), kind: 'drift', n: 260 }, { x0: R.gx(50), z0: R.gz(2), x1: R.gx(70), z1: R.gz(18), kind: 'drift', n: 260 }, { x0: R.gx(0), z0: R.gz(0), x1: R.gx(W), z1: R.gz(H), kind: 'snow', wind: 1.4 }];
