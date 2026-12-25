/* docs/areas/pvp/katana_island.js: KATANA ISLAND, THE CASTLE GARDEN (2026-12-25), 13 x 13 with the teams in opposite corners.
   Build: node bake-pvp-map.js docs/areas/pvp/katana_island.js     Notes: docs/notes/areas-complexes.md "KATANA ISLAND, THE PVP MAP"
   Not a cut: the story's garden is one 12 x 12 plot between the castle and the palace, too small for a board, so the file lays the garden again (`whole`)
   under the castle, from the island's own pieces: the keep, the pavilion, the pagoda, the palace, the tea house and the walls are read out of the story
   room on every bake (`story()`), so a rebuilt one reaches this map by running the file again.
   A change to the board = a change to BOARD (a letter AND its half turn); the tool refuses it when one side gets more than the other. */
'use strict';
const id = 'pvp_katana_island', from = 'site_prebuilt_bermuda_katana', AT = { x: -126, z: 84 };   // the story's Castle Garden (for the sky's bearings)

/* THE PLAN, north at the top. 1 2 = levels of 1.75 m, R = a boulder, L = a stone lantern on its rocks, A = clipped azaleas (R L A are solid), w = the stream (you wade it),
   B = the red bridge, S = the stone slab bridge (both dry and level). The stream is drawn as a free curve (STREAM); the letters say what it comes out as. */
const BOARD = [
    '2221..L......',
    '2211....R....',
    '211w.R.......',
    '11.wwwwBw..AA',
    '1...L....w...',
    '..R.......wSw',
    '.A.R.....R.A.',
    'wSw.......R..',
    '...w....L...1',
    'AA..wBwwww.11',
    '.......R.w112',
    '....R....1122',
    '......L..1222'];
const SOLID = { R: 2.25, L: 2.5, A: 1.5 };   // how tall each solid square stands to a shot or a sight line, metres
/* the stream, team 2's half (board squares, fractions): out of the rocks under the castle terrace, past the court, away east. The other half is its half turn. */
const STREAM = [[3.45, 2.75], [3.6, 3.35], [4.6, 3.55], [6, 3.4], [7.4, 3.35], [8.5, 3.75], [9.2, 4.4], [10.2, 5.05], [11.4, 5.5], [13.2, 5.6], [14.6, 6.1], [16.4, 6.6]];

function whole(src) {
    const C = 3.5, L = 1.75, W = 60, D = 60, HX = W * C / 2, HZ = D * C / 2, BU = 23, BV = 23, N = 13, MID = 29.5, SEA = -12.25, r2 = v => Math.round(v * 100) / 100;
    const F = [], props = [], ARCH = [], gx = u => r2(-HX + u * C), gz = v => r2(-HZ + v * C);
    let seed = 77; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const noise = (x, y, s) => { const a = x / s, b = y / s, i = Math.floor(a), j = Math.floor(b), sm = t => t * t * (3 - 2 * t), p = sm(a - i), q = sm(b - j); return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q; };
    const bat = (x, y) => (BOARD[y] || '')[x] || '', lv = (x, y) => { const c = bat(x, y); return c === '1' ? 1 : c === '2' ? 2 : 0; };
    const U = n => 'urban:' + n, WD = U('WoodGeneric1a'), FLR = U('WoodFlooring1a'), TILE = U('MetalRoofTiles1a'), PLS = U('PlasterWallStucco2a'), RED = 0xb8301c, DARK = 0x3a2a1e;

    /* ── THE GROUND: a headland over the sea. H = metres, 0 = the garden ── */
    const H = new Float32Array(W * D), land = new Uint8Array(W * D), out = new Uint8Array(W * D).fill(3), tall = new Uint8Array(W * D);
    const hill = (x, y) => { const q = (Math.hypot(x - 13.4, y - 13.4) + (noise(x * 3 + 90, y * 3 + 90, 7) - 0.5) * 1.6 - 3) / 4.2, t = Math.max(0, Math.min(1, 1 - q)); return r2(2 * L * t * t * (3 - 2 * t)); };
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) { const i = v * W + u, x = u - BU, y = v - BV, du = (u + 0.5 - 28) / 25.5, dv = (v + 0.5 - 27) / 24, r = Math.hypot(du, dv) + (noise(u, v, 7) - 0.5) * 0.3;
        if (r > 1) { H[i] = SEA - 2 - Math.min(4, (r - 1) * 20); continue; } land[i] = 1;
        /* the castle's bailey runs on level from the board's north-west terrace; the garden hill in the south-east is a round one (`hill`), sloped past the board */
        const nw = (x < 3 && y < 0) || (x < 0 && y < 3) ? 2 : (x === 3 && y < 0) || (y === 3 && x < 0) ? 1 : 0;
        H[i] = nw ? nw * L : hill(x + 0.5, y + 0.5); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (BV + y) * W + BU + x, c = bat(x, y); H[i] = lv(x, y) * L; land[i] = 1; out[i] = SOLID[c] ? 3 : 0; tall[i] = SOLID[c] ? Math.round(SOLID[c] * 4) : 0; }
    const hAt = (u, v) => H[Math.floor(v) * W + Math.floor(u)];

    /* ── helpers ── */
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: gx(u), z: gz(v) }, o || {})), B = (key, x, y, o) => P(key, BU + x, BV + y, o);
    const look = (n, u, v, rot, parts, y) => { const q = { k: 'arch', id: 'kpv:' + n, x: gx(u), z: gz(v), rot: rot || 0, cast: true, parts }; if (y != null) q.y = y; ARCH.push(q); };
    const box = (P0, x, y, z, w, h, d, key, tint, o) => P0.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], tint }, key ? { key } : {}, o || {}));
    const tree = (u, v, kind, h) => F.push({ k: 'tree', x: gx(u), z: gz(v), kind, h: r2(h), r: 0.6 });
    /* a story building set down again: its outside only (what furnishes it comes after its first inner wall), its roof kept in a fight, its door shut */
    const story = (name, u, v, rot, o) => { o = o || {}; const row = src.terrain.features.find(f => f.id === 'kat:' + name + ':look'); if (!row) throw new Error('the story room has no ' + name);
        const cutAt = row.parts.findIndex(p => p.kind === 'wall'), parts = JSON.parse(JSON.stringify(cutAt > 0 ? row.parts.slice(0, cutAt) : row.parts));
        parts.forEach(p => { delete p.roof; }); const h = parts.find(p => p.hole); if (h) box(parts, h.p[0] + h.hole[0], 0, h.p[2] - 0.04, h.hole[1], h.hole[2], 0.08, U('WoodCladding1a'), 0x6a4a34);
        look(name + (o.n || ''), u, v, rot, parts, o.y); };
    const wall = (n, u0, v0, u1, v1) => { const p = [], LN = Math.hypot(u1 - u0, v1 - v0) * C; box(p, 0, 0, 0, LN, 2.4, 0.6, PLS, 0xf0ebe0, { uv: [1.75, 1.75], gain: 2.1 }); box(p, 0, 0, 0, LN + 0.1, 0.6, 0.76, PLS, 0x77746e, { uv: [1.75, 1.75] });
        p.push({ s: 'roof', form: 'gable', p: [0, 2.4, 0], size: [r2(LN + 0.2), 0.5, 1.5], key: TILE, tint: 0x5a6676 }); look('wall_' + n, (u0 + u1) / 2, (v0 + v1) / 2, r2(Math.atan2(v1 - v0, u1 - u0) * 180 / Math.PI), p); };

    /* ── THE STREAM: two mirrored curves, `round` = drawn as laid, never snapped to the squares ── */
    const turn = q => [N - q[0], N - q[1]], line = k => STREAM.map(q => k ? turn(q) : q).map(q => [gx(BU + q[0]), gz(BV + q[1])]);
    [0, 1].forEach(k => { F.push({ k: 'stream', id: 'kpv:stream' + k, pts: line(k), w: 2.9, y: -0.12, absY: true, depth: 0.5, bank: 0.55, round: true, key: 'water' });
        F.push({ k: 'pool', id: 'kpv:pond' + k, x: gx(BU + (k ? -5.2 : 18.2)), z: gz(BV + (k ? 6 : 7)), r: 9.5, rz: 7.5, y: -0.12, absY: true, depth: 0.9, bank: 1.2, round: true, key: 'water' }); });
    /* the way it comes in: a fall over the terrace's edge between two rocks */
    [[3.45, 2.02, 180], [9.55, 10.98, 0]].forEach(([x, y, f]) => { F.push({ k: 'fall', x: gx(BU + x), z: gz(BV + y), face: f, w: 1.3, y0: r2(L + 0.04), y1: -0.1, out: 0.7, key: 'water' }); });

    /* ── THE CROSSINGS: a red bridge and a stone slab a side ── */
    [[7.5, 3.42, 0], [5.5, 9.58, 1]].forEach(([x, y, k]) => { F.push({ k: 'deck', id: 'kpv:bridge' + k, absY: true, hide: true, rails: false, x0: gx(BU + x), z0: gz(BV + y - 0.62), x1: gx(BU + x), z1: gz(BV + y + 0.62), w: 3.3, y: 0.1 });
        const p = []; for (let i = -7; i <= 7; i++) box(p, 0, 0.02 + 0.16 * Math.cos(i / 7 * 1.5), i * 0.3, 2.9, 0.1, 0.27, FLR, i % 2 ? 0xffb890 : 0xf0a880, { gain: 1.6 });
        [-1, 1].forEach(s => { for (let i = -2; i <= 2; i++) box(p, s * 1.5, 0, i * 1.05, 0.16, 0.85 + (Math.abs(i) === 2 ? 0.25 : 0.12), 0.16, null, RED, { glow: 0.12 }); for (let i = -2; i < 2; i++) { const t = (i + 0.5) / 2; box(p, s * 1.5, 0.78 + 0.1 * (1 - t * t), (i + 0.5) * 1.05, 0.11, 0.12, 1.1, null, RED, { glow: 0.12 }); box(p, s * 1.5, 0.4 + 0.1 * (1 - t * t), (i + 0.5) * 1.05, 0.08, 0.08, 1.1, null, RED, { glow: 0.12 }); }
            [-1, 1].forEach(q => p.push({ s: 'cyl', p: [s * 1.5, 1.1, q * 2.1], r: 0.12, h: 0.22, tint: 0xd8a84a })); }); look('bridge' + k, BU + x, BV + y, 0, p, 0); });
    [[11.5, 5.5, 0], [1.5, 7.5, 1]].forEach(([x, y, k]) => { F.push({ k: 'deck', id: 'kpv:slab' + k, absY: true, hide: true, rails: false, x0: gx(BU + x), z0: gz(BV + y - 0.56), x1: gx(BU + x), z1: gz(BV + y + 0.56), w: 3.3, y: 0.1 });
        const p = []; box(p, -0.62, -0.3, -0.35, 1.15, 0.48, 3.7, 'rocks_5', 0xb8b4aa, { uv: [2, 2], ry: 3 }); box(p, 0.62, -0.3, 0.35, 1.15, 0.46, 3.7, 'rocks_5', 0xa8a69c, { uv: [2, 2], ry: 3 }); look('slab' + k, BU + x, BV + y, k ? 8 : 8, p, 0); });

    /* ── THE COVER, whole squares ── */
    BOARD.forEach((r, y) => [...r].forEach((c, x) => { const X = x + 0.5, Y = y + 0.5, k = Math.floor(rnd() * 360);
        if (c === 'R') { B(k % 2 ? 'rf_rock_3' : 'rf_rock_4', X, Y, { face: k, h: 2.3, floor: true }); B('rf_rock_2', X + 0.36, Y + 0.33, { face: k * 2, h: 0.7, floor: true }); B('fern', X + 0.3, Y - 0.36, { face: k, floor: true }); }
        if (c === 'L') { B('kt_stone_lantern', X, Y, { h: 2.7, face: 0 }); B('rf_rock_2', X - 0.34, Y + 0.2, { face: k, h: 0.7, floor: true }); B('rf_rock_2', X + 0.33, Y + 0.28, { face: k * 3, floor: true }); B('leafy_bush', X + 0.28, Y - 0.28, { h: 0.9, face: k, floor: true }); B('hp_violet', X - 0.2, Y + 0.38, { face: k, floor: true }); B('fern', X - 0.32, Y - 0.25, { face: k, floor: true }); }
        if (c === 'A') { [[-0.22, -0.18, 1.45], [0.24, -0.08, 1.6], [-0.04, 0.24, 1.35]].forEach((q, i) => B(i === 2 ? 'leafy_bush' : 'tropical_bush', X + q[0], Y + q[1], { h: q[2], face: k + i * 100 })); B('hp_purple_flower', X + 0.3, Y + 0.32, { face: k }); B('hp_purple_flower', X - 0.34, Y + 0.2, { face: k + 80 }); } }));
    /* the banks: stones and reeds along the water, off the middle of a square so nothing reads as a wall */
    [0, 1].forEach(k => { const S = STREAM; for (let i = 0; i + 1 < S.length; i++) for (let t = 0; t < 1; t += 0.34) { const a = S[i], b = S[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy); [-1, 1].forEach(s => { const o = 0.5 + rnd() * 0.07, q = [a[0] + dx * t - dy / ln * o * s, a[1] + dy * t + dx / ln * o * s], z = rnd(); if (Math.abs(q[0] - 7.5) < 0.62 && q[1] < 4.4 || Math.abs(q[0] - 11.5) < 0.6 || q[1] < 2.7) return; const w = k ? turn(q) : q;
        if (z < 0.6) B(['psxg_rock_2', 'psxg_rock_3', 'psxg_rock_4', 'psxg_rock_2'][Math.floor(z * 6.6)], w[0], w[1], { face: Math.round(z * 3000) % 360 }); else if (z < 0.82) B('fern', w[0], w[1], { face: Math.round(z * 5000) % 360 }); }); } });
    /* THE ROCK BANKS: where a terrace steps on the board its edge is a bank of boulders with ferns between them, set into the higher ground, so it reads as a rockery and no stair of squares */
    { let n = 0; const r2n = () => rnd() - 0.5, up = (x, y) => lv(x, y), put = (key, x, y, o) => [[x, y], turn([x, y])].forEach((w, j) => B(key, w[0], w[1], Object.assign({ sunk: true }, o, { face: Math.round((o.face || 0) + j * 180) % 360 })));
      for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) [[1, 0], [0, 1]].forEach(([dx, dy]) => { const a = up(x, y), b = up(x + dx, y + dy); if (a <= b || x + y > 4) return; const y0 = b * L - 0.05; n++;
          for (const t of [0.12, 0.5, 0.88]) { const big = t === 0.5, tt = t + r2n() * 0.14, ex = x + (dx ? 0.97 + r2n() * 0.08 : tt), ey = y + (dy ? 0.97 + r2n() * 0.08 : tt); put(big ? (n % 2 ? 'rf_rock_3' : 'rf_rock_4') : 'psxg_rock_1', ex, ey, { h: r2(big ? 2.15 + rnd() * 0.3 : 1.6 + rnd() * 0.5), y: r2(y0), face: rnd() * 360 }); }
          put(n % 3 ? 'fern' : 'leafy_bush', x + (dx ? 1.13 : 0.3), y + (dy ? 1.13 : 0.3), { y: r2(b * L), h: 0.8, face: rnd() * 360 }); }); }

    /* the terraces' own faces: dressed stone with a pale coping, the long straight runs of the castle's side only (the garden hill opposite keeps its bare rock) */
    { const p = [], lev = (u, v) => (u < 0 || v < 0 || u >= W || v >= D || !land[v * W + u] || u - BU + v - BV > 12) ? null : Math.round(H[v * W + u] / L), ST = 'zl_hz_Stone_09__rock_wall_1';
      const run = (ew, line, from0, to0, lo, hi, side) => { if (to0 - from0 < 3) return; const y0 = lo * L - 0.2, h = (hi - lo) * L + 0.2, a = (from0 + to0) / 2 * C, ln = (to0 - from0) * C, at = line * C + side * 0.12, cop = line * C + side * 0.05;
          if (ew) { box(p, a, y0, at, ln + 0.3, h, 0.5, ST, 0xb8b2a4, { uv: [3.5, 1.75] }); box(p, a, hi * L - 0.02, cop, ln + 0.4, 0.14, 0.66, ST, 0xe4dfd2, { uv: [3.5, 1.75] }); } else { box(p, at, y0, a, 0.5, h, ln + 0.3, ST, 0xb8b2a4, { uv: [3.5, 1.75] }); box(p, cop, hi * L - 0.02, a, 0.66, 0.14, ln + 0.4, ST, 0xe4dfd2, { uv: [3.5, 1.75] }); } };
      for (const ew of [true, false]) for (let l = 1; l < 60; l++) { let s = null; for (let k = 0; k <= 60; k++) { const a = k < 60 ? (ew ? lev(k, l - 1) : lev(l - 1, k)) : null, b = k < 60 ? (ew ? lev(k, l) : lev(l, k)) : null, d = a != null && b != null && a !== b ? a + ',' + b : null;
          if (s && s.d !== d) { run(ew, l, s.k, k, Math.min(s.a, s.b), Math.max(s.a, s.b), s.a > s.b ? 1 : -1); s = null; } if (d && !s) s = { d, k, a, b }; } }
      look('faces', 0, 0, 0, p, 0); }

    /* ── ROUND THE BOARD ── */
    story('keep', BU - 5.4, BV - 5.2, 270); story('pavilion', BU - 5.4, BV + 5.6, 270, { y: 0.35 });                     // the castle on its hill; the pavilion on the west pond's islet
    story('pagoda', BU + 20, BV - 7, 270); story('palacehall', BU + 9.5, BV - 9.5, 0); story('teahouse', BU + 21, BV + 11, 90); story('gate_palace', BU + 9.5, BV - 4.8, 0);
    wall('n1', BU + 4.6, BV - 4.8, BU + 7.6, BV - 4.8); wall('n2', BU + 11.4, BV - 4.8, BU + 17, BV - 4.8); wall('w1', BU - 10, BV + 0.5, BU - 10, BV + 9);
    /* the pavilion's islet */
    F.push({ k: 'plateau', id: 'kpv:islet', x: gx(BU - 5.4), z: gz(BV + 5.6), w: 12.5, d: 12.5, h: 0.35, edge: 0.9 });
    /* the ponds: lotus, koi, a hump bridge each, reeds */
    [0, 1].forEach(k => { const c = k ? [-5.2, 6] : [18.2, 7]; [[2.0, 1.2], [-1.9, 1.5], [1.6, -1.6], [-1.2, -1.75], [2.3, -0.3]].forEach((q, i) => { B('fl_lotus', c[0] + q[0], c[1] + q[1], { y: -0.18, face: i * 70, h: 0.6 }); }); [[2.1, 0.5, 30], [-1.6, 1.0, 200], [0.9, -1.7, 100]].forEach(q => B('kt_koi', c[0] + q[0], c[1] + q[1], { y: -0.2, face: q[2], span: 1 })); [[2.9, 1.4], [-2.8, 1.2], [2.6, -1.6], [-2.4, -1.9]].forEach((q, i) => B('reeds', c[0] + q[0], c[1] + q[1], { face: i * 50 })); });
    B('kt_taiko_bridge', 18.2, 7, { face: 0, span: 9 }); B('kt_stone_lantern', 15.6, 4.2, { h: 2.4 }); B('kt_stone_lantern', -2.2, 8.9, { h: 2.4 });
    /* the way to the gate, its lanterns and lion dogs; the north lawn's cherries; the bell; a stand by the tea house */
    [[8.1, -3.6], [10.9, -3.6], [8.1, -1.4], [10.9, -1.4]].forEach(q => B('kt_stone_lantern', q[0], q[1], { h: 2.1 })); B('kt_komainu', 7.7, -5.6 + 1.6, { face: 180, h: 1.8 }); B('kt_komainu', 11.3, -4, { face: 180, h: 1.8 });
    B('kt_temple_bell', 15.6, -3.2, { h: 2.4 }); B('banner', 13.6, 13.9, { face: 90 }); B('kt_samurai_armour_stand', -1.7, -1.7, { face: 135 }); B('banner', -0.8, -2.6, { face: 135 }); B('banner', -2.8, -0.6, { face: 135 }); B('taiko_drum', -3.6, -3.4, { face: 135 });
    /* trees: cherry, maple and pine behind the board as the screen shows it (north and west); south and east they stand well off, so none hides a square */
    [[-1.6, 1.4, 'cherry', 7], [0.6, -2.0, 'cherry_2', 7.5], [4.9, -2.4, 'cherry_3', 7], [6.5, -7, 'cherry', 8], [13.2, -7.2, 'cherry_2', 8], [14.6, -1.8, 'cherry', 6.5], [17.2, -3, 'maple', 7.5], [16.8, 0.8, 'cherry_3', 6.5], [20.5, 0.4, 'maple', 8], [-2.6, 11.6, 'cherry_2', 6.5], [-4.4, 9.8, 'maple', 7], [-8.6, 2.6, 'cherry_3', 7.5], [-8.8, 9.2, 'cherry', 7], [-5, 0.9, 'tree_56', 9],
        [22.6, 4.6, 'maple', 7.5], [22.8, 8.4, 'cherry', 7], [17.6, 13.4, 'cherry_2', 6], [3.2, 18.6, 'cherry', 6], [-0.4, 17.4, 'maple', 6], [8.4, 19.6, 'cherry_3', 6], [18.8, 17.4, 'maple', 6.5], [24.4, -3.4, 'tree_56', 10], [15.6, -10.6, 'tree_56', 10], [3.4, -8.6, 'maple', 8], [-9.6, -10.6, 'cherry_2', 8], [-13.6, -4, 'cherry', 8], [-14, 1.6, 'maple', 8], [1.4, -12.6, 'tree_56', 10], [11, -15, 'cherry', 8], [18, -12.4, 'cherry_3', 8]].forEach(q => tree(BU + q[0], BV + q[1], q[2], q[3]));
    for (let i = 0; i < 16; i++) { const u = BU - 13 + rnd() * 3.4, v = BV + 4 + i * 0.75; if (land[Math.floor(v) * W + Math.floor(u)]) tree(u, v, 'fl_bamboo_clump', 7 + rnd() * 2); }
    /* the walk round the garden's south and east side, a lantern at each bend, clipped azaleas between */
    [[-1.5, 14.6], [3.4, 15.8], [8.6, 16.2], [14.6, 14.9], [16.4, 10.8]].forEach((q, i) => B('kt_stone_lantern', q[0], q[1], { h: 2.1 }));
    [[1.0, 15.9], [5.9, 14.7], [11.6, 16.9], [15.6, 12.6], [-2.4, 13.0], [6.1, 17.4]].forEach((q, i) => [[0, 0, 1.3], [0.36, 0.12, 1.1], [0.1, 0.36, 0.95]].forEach((o, k) => B(k ? 'tropical_bush' : 'leafy_bush', q[0] + o[0], q[1] + o[1], { h: o[2], face: i * 40 + k * 100 })));
    /* the lawn's own small things */
    for (let i = 0; i < 110; i++) { const u = 8 + rnd() * 44, v = 8 + rnd() * 44, x = u - BU, y = v - BV, z = rnd(); if (x > -0.6 && y > -0.6 && x < N + 0.6 && y < N + 0.6) continue; const j = Math.floor(v) * W + Math.floor(u); if (!land[j] || Math.hypot(x + 5.2, y - 6) < 4 || Math.hypot(x - 18.2, y - 7) < 4) continue; P(['leafy_bush', 'fern', 'hp_violet', 'tropical_bush', 'hp_purple_flower', 'fern', 'psxg_rock_1'][Math.floor(z * 7)], u, v, { face: Math.round(z * 3600) % 360 }); }
    /* the Great Gate stands in the sea south-east, before the volcano */
    P('kt_torii_gate', 53.5, 52.5, { h: 15, face: 315, y: SEA - 1.5, sunk: true });

    /* ── THE SHEETS ── */
    const RS = 3, PAL = ['grass_2', 'calm_rakedgravel', 'calm_ishidatami', 'dirt_2', 'rocks_5', 'grass_dark_fantasy'], nx = W * RS, nz = D * RS, paint = new Uint8Array(nx * nz);
    const seg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t); };
    const near = (px, py, PT) => { let m = 9; for (let i = 0; i + 1 < PT.length; i++) m = Math.min(m, seg(px, py, PT[i], PT[i + 1])); return m; };
    const PATH = [[11.6, 1.6], [10.4, 1.9], [8.6, 2.2], [7.6, 2.7], [7.5, 4.6]], PATH2 = [[11.4, 2], [11.8, 3], [11.0, 4.0], [11.5, 5.4], [11.4, 6.4], [9.6, 7.6]], WALK = [[-2.6, 11.4], [-0.6, 14], [3, 15], [8, 15.4], [13, 14.6], [15.8, 12], [16, 9.6]], GATE = [[9.5, -9], [9.5, -1], [10.2, 0.6], [11.4, 1]];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = (i + 0.5) / RS, v = (j + 0.5) / RS, x = u - BU, y = v - BV, cell = Math.floor(v) * W + Math.floor(u), t = [N - x, N - y], j0 = (noise(i, j, 3) - 0.5) * 0.25; let c = 1;
        if (!land[cell]) c = 5; else { const rr = Math.hypot(x - 6.5, y - 6.5); const pw = Math.min(near(x, y, PATH), near(t[0], t[1], PATH), near(x, y, PATH2), near(t[0], t[1], PATH2)) + j0;
            if (Math.hypot(x - 6.5, y - 6.5) > 11 && noise(u, v, 5) > 0.7) c = 6; if (near(x, y, GATE) + j0 < 0.95) c = 3; if (near(x, y, WALK) + j0 < 0.7) c = 2; if (pw < 0.42) c = 3; if (rr < 2.75 + j0 * 0.4) c = 2; if (Math.hypot(x - 20, y + 7) < 5 || (y < -5.2 && x > 3 && x < 16)) c = 2; if (hAt(u, v) >= 2 * L && x + y < 2) c = 3; }
        paint[j * nx + i] = c; }
    const slope = Buffer.alloc(W * D * 8); for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) for (let k = 0; k < 4; k++) { const x = u - BU, y = v - BV, c = [k & 1, k >> 1], h = land[v * W + u] && !(x >= 0 && y >= 0 && x < N && y < N) && x + y > 12 ? hill(x + c[0], y + c[1]) : H[v * W + u]; slope.writeInt16LE(Math.round(h * 100), (v * W + u) * 8 + k * 2); }
    const keep = new Uint8Array(W * D).fill(1), b64 = u => Buffer.from(u).toString('base64');
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, openLight: 1.5, plate: { x: 0, z: r2(-HZ), y: 5 }, lights: [] });
    shell.sky = Object.assign({}, shell.sky, { vista: [{ k: 'cone', x: 520, z: 470, w: 620, rise: 3 }] });   // the island's volcano, over the water
    return { label: 'KATANA ISLAND', sub: 'THE CASTLE GARDEN', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 0.875, floor: 'grass_2', cliff: 'rock_wall_1', path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, sea: { y: SEA, key: 'water' }, outer: { m: 60 }, edges: { world: true, reach: 440 },
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: true, d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: b64(out), top: b64(tall) }, keepClear: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, d: b64(keep) },
            paint: { pal: PAL, t: 'u8', res: r2(C / RS * 1e4) / 1e4, x0: -HX + C / RS / 2, z0: -HZ + C / RS / 2, nx, nz, d: b64(paint) },
            features: F.concat(ARCH) },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: gx(BU + 1.5), z: gz(BV + 11.5), face: 0 }, placed: true,
        battle: { x: gx(BU + N / 2), z: gz(BV + N / 2) } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Katana Island', whole };
