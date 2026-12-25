/* THE PVP MAP OF THE HAUNTED HOUSE (2026-12-25): the graveyard below the house, 13 x 13 with the teams in opposite corners. mondo's order: the graveyard
   clear of the trees that hid the units, the house behind it. Laid whole (`whole`, bake-pvp-map.js), nothing square but the squares themselves: the churchyard is a
   rounded lawn inside its iron fence, the paths curve round the open grave, the house stands on its rise off the north-west corner and the crypt off the
   south-east one, both turned to face the fight. The house, the crypt, the gazebo, the lamps and the tombs are read out of the story room on every bake.
     node bake-pvp-map.js docs/areas/pvp/haunted_house.js
   Notes: docs/notes/areas-complexes.md "THE HAUNTED HOUSE, THE PVP MAP". */
'use strict';
const id = 'pvp_haunted_house', from = 'site_prebuilt_skinwalker_ow_house', AT = { x: -5.25, z: 71.75 };   // the room's middle in the story room: the graveyard's obelisk

/* THE PLAN, north at the top. p = the open grave (one level down), 1 2 = terraces (1.75 m a level), the letters are solid: G headstones, T a tomb house,
   S a sarcophagus, A an angel, O an obelisk. The same turned half round. */
const BOARD = [
    '2211...G.....',
    '2211.G.......',
    '111.....T....',
    '1..S..11...A.',
    '......1..S...',
    '.G..pppp....G',
    '..O..ppp..O..',
    'G....pppp..G.',
    '...S..1......',
    '.A...11..S..1',
    '....T.....111',
    '.......G.1122',
    '.....G...1122'
];
const TALL = { G: 1.5, T: 3.25, S: 1.5, A: 2.75, O: 3.5 };   // metres a shot or a sight line meets

function whole(src) {
    const C = 3.5, L = 1.75, N = 53, S = 13, HALF = N * C / 2, B0 = (N - S) / 2, G0 = L, BH = S * C / 2;   // G0 = the churchyard's ground (the open grave is the room's 0)
    const r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, D2R = Math.PI / 180, F = [], props = [];
    let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];
    const at = (x, y) => (BOARD[y] || '')[x], lv = (x, y) => { const c = at(x, y); return c === '1' ? 1 : c === '2' ? 2 : c === 'p' ? -1 : 0; }, on = (x, y) => x >= 0 && y >= 0 && x < S && y < S;
    const mx = x => (x - 6) * C;                                        // a square's middle, metres
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    const deco = (key, x, z, face, o) => P(key, x, z, Object.assign({ face: Math.round(((face || 0) % 360 + 360) % 360), noBlock: true }, o || {}));
    const pair = f => { f((x, z) => [x, z], 0); f((x, z) => [-x, -z], 180); };      // on the board: the piece and its half turn
    const f0 = src.terrain.features, story = n => f0.find(f => f.id === 'est:' + n + ':look');
    /* the roofs stay on in a fight: the walked room's `roof` mark lifts them off */
    const keep = parts => parts.map(q => { const n = JSON.parse(JSON.stringify(q)); delete n.roof; return n; });
    const look = (name, x, z, rot, y, parts, more) => F.push(Object.assign({ k: 'arch', id: 'pvp:hh:' + name, x: r2(x), z: r2(z), rot: rot || 0 }, y == null ? {} : { y: r2(y) }, { parts }, more || {}));
    const up = (parts, m) => parts.map(q => { if (q.glow || !q.key || /^txt/.test(q.key) || q.tint == null) return q; q.tint = [16, 8, 0].reduce((a, b) => a | Math.min(255, Math.round((q.tint >> b & 255) * m + 10)) << b, 0); return q; });   // the battle view draws the story's dark timber near black
    const place = (o, rot, lx, lz) => { const c = Math.cos(rot * D2R), s = Math.sin(rot * D2R); return [o[0] + lx * c - lz * s, o[1] + lx * s + lz * c]; };   // an arch's own turn: rot 0 faces south, 90 west, 270 east
    const box = (x, y, z, w, h, d, key, tint, o) => Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key ? { key } : {}, { tint }, o || {});
    const STONE = 'castle_wall', ST = 0xa8a49a, DK = 0x7c7870, PALE = 0xc4c0b6, IRON = 0x1c1c20;

    /* ── THE GROUND: the lawn level, the house on its rise (3.5 m over the churchyard, a long soft slope) ── */
    const UP = 5.25, HOUSE = [-44, -43], HR = 315, CRYPT = [35, 34], CR = 135, GAZ = [-55, 14];
    const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const rise = (x, z) => { const dx = x - HOUSE[0], dz = z - HOUSE[1], c = Math.cos(HR * D2R), s = Math.sin(HR * D2R), u = dx * c + dz * s, v = -dx * s + dz * c;
        const d = Math.hypot(Math.max(0, Math.abs(u) - 13), Math.max(0, Math.abs(v - 1.5) - 11.5)); return UP * smooth(1 - (d - 3) / 13); };
    /* the two terraces grow out of the ground behind them: a bank up to each from outside the fence, the crypt on a low rise of its own */
    const rectD = (x, z, x0, z0, x1, z1) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)), bank = (x, z) => 2 * L * smooth(1 - rectD(x, z, -BH, -BH, -BH + 2 * C, -BH + 2 * C) / 9.5) + 2 * L * smooth(1 - rectD(x, z, BH - 2 * C, BH - 2 * C, BH, BH) / 9.5);
    const knoll = (x, z) => L * smooth(1 - (Math.hypot(x - CRYPT[0], z - CRYPT[1]) - 10.5) / 8);
    const hAt = (x, z) => G0 + Math.max(rise(x, z), bank(x, z), knoll(x, z)), slope = Buffer.alloc(N * N * 8), out = Buffer.alloc(N * N), top = Buffer.alloc(N * N), clear = Buffer.alloc(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - B0, y = j - B0, k = j * N + i, b = on(x, y);
        for (let q = 0; q < 4; q++) slope.writeInt16LE(Math.round((b ? G0 + lv(x, y) * L : hAt((i + (q & 1)) * C - HALF, (j + (q >> 1)) * C - HALF)) * 100), k * 8 + q * 2);
        if (b && TALL[at(x, y)]) { out[k] = 3; top[k] = Math.round(TALL[at(x, y)] * 4); } }

    /* ── THE TERRACES AND THE OPEN GRAVE: a face on every step between two squares ── */
    { const wall = [], earth = [];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
          const a = lv(x, y), b = on(x + dx, y + dy) ? lv(x + dx, y + dy) : 0; if (a <= b) continue;
          const X = mx(x) + dx * C / 2, Z = mx(y) + dy * C / 2, y0 = G0 + b * L, h = (a - b) * L, own = a > 0 && !(x === 6 && (y === 4 || y === 8)) && !((y === 3 || y === 9) && x > 4 && x < 8);
          if (a > 0 && !own) continue;   // the spoil heaps are bare earth: the ground's own lean
          if (own) {   // the family terraces: old walling, its coping a hand proud, every stone a little out of line
              for (let i = 0; i < 2; i++) { const o = (i - 0.5) * C / 2, j = (rnd() - 0.5) * 0.07; wall.push(box(X + dx * j + (dx ? 0 : o), y0 - 0.1, Z + dy * j + (dy ? 0 : o), dx ? 0.3 : C / 2 + 0.02, h + 0.08, dx ? C / 2 + 0.02 : 0.3, STONE, i ? ST : 0x9a968c, { uv: [3.5, 1.75] })); }
              for (let i = 0; i < 4; i++) { const o = (i - 1.5) * C / 4; wall.push(box(X - dx * 0.06 + (dx ? 0 : o), y0 + h - 0.05 + rnd() * 0.05, Z - dy * 0.06 + (dy ? 0 : o), dx ? 0.52 : C / 4 - 0.05, 0.16, dx ? C / 4 - 0.05 : 0.52, 'marble', i % 2 ? PALE : 0xb4b0a6)); }
          } else {     // dug earth, shored with old boards
              earth.push(box(X, y0 - 0.1, Z, dx ? 0.22 : C + 0.1, h + 0.1, dx ? C + 0.1 : 0.22, 'dirt_4', 0xb09878, { uv: [3.5, 3.5] }));
              for (let i = 0; i < 3; i++) { const o = (i - 1) * 1.15 + (rnd() - 0.5) * 0.25, hh = h * (0.72 + rnd() * 0.36); earth.push(box(X - dx * 0 + dx * 0.15 + (dx ? 0 : o), y0 - 0.1, Z + dy * 0.15 + (dy ? 0 : o), dx ? 0.09 : 0.3, hh, dx ? 0.3 : 0.09, 'wood', 0x9a7c5c)); }
          } }
      /* a rough stone at every corner of a terrace */
      const cor = {}; for (let y = 0; y <= S; y++) for (let x = 0; x <= S; x++) { const q = [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]].map(([a, b]) => on(a, b) ? lv(a, b) : 0), hi = Math.max(...q), n = q.filter(v => v === hi).length; if (hi > 0 && n !== 4 && n !== 2 && !(x > 4 && x < 9)) cor[x + ',' + y] = hi; }
      Object.keys(cor).forEach(k => { const [x, y] = k.split(',').map(Number), lo = G0; wall.push({ s: 'cyl', p: [r2((x - 6.5) * C), r2(lo - 0.1), r2((y - 6.5) * C)], r: 0.36, h: r2(cor[k] * L + 0.24), key: STONE, tint: DK, seg: 7 }); });
      look('terraces', 0, 0, 0, 0, wall, { cast: true }); look('grave', 0, 0, 0, 0, earth); }

    /* ── WHAT STANDS ON THE BOARD ── */
    const STONES = ['hw_stone', 'psxg_tombstone_1', 'hw_stone_2', 'hw_stone_3', 'psxg_tombstone_2', 'hw_stone_1', 'psxg_tombstone_3', 'hw_stone_5'];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = at(x, y); if (!TALL[c] || y > 6 || (y === 6 && x > 6)) continue;
        const pt = [mx(x), mx(y)], face = c === 'S' ? 30 : Math.round(rnd() * 24 - 12) + (y < 3 ? 180 : 160);
        const stones = [pick(STONES), pick(STONES), pick(STONES)], cross = rnd() < 0.5, big = pick(['hw_stone_3', 'psxg_tombstone_1', 'hw_stone_2']);
        pair((T, r) => { const [X, Z] = T(pt[0], pt[1]), s = r ? -1 : 1;
            if (c === 'G') { P(big, X, Z, { face: (face + r) % 360, h: 1.95, floor: true }); deco('hw_grave_slab', X, Z + s * 1.15 * (face > 170 ? -1 : 1), face + r, { floor: true }); [[-1.2, 0.35], [1.2, -0.3], [0.9, -1.35]].forEach((q, i) => deco(i === 2 && cross ? 'hw_stone_4' : stones[i], X + s * q[0], Z + s * q[1], face + r + (i - 1) * 9, { h: 1.25, floor: true })); deco('psxg_dead_bush_2', X + s * 1.2, Z + s * 1.2, 40, { h: 0.6 }); }
            else if (c === 'A') { look('plinth' + x + y + r, X, Z, 0, G0, [box(0, 0, 0, 2.5, 0.3, 2.5, STONE, DK), box(0, 0.3, 0, 1.9, 0.45, 1.9, STONE, ST)], { cast: true }); P('angel_statue', X, Z, { face: (225 + r) % 360, y: r2(G0 + 0.75) }); }
            else if (c === 'O') { const q = keep(story('obelisk').parts).map(p => { p.p = [r2(p.p[0]), r2(p.p[1] * 0.72), r2(p.p[2])]; if (p.size) p.size = [p.size[0], r2(p.size[1] * 0.72), p.size[2]]; return p; }); look('obelisk' + r, X, Z, 0, G0, q, { cast: true }); }
            else if (c === 'S') { look('bier' + x + y + r, X, Z, 330 + r, G0, [box(0, 0, 0, 3.0, 0.22, 2.1, STONE, DK), box(0, 0.22, 0, 2.7, 0.2, 1.8, STONE, ST)], { cast: true }); P('sarcophagus', X, Z, { face: (30 + r) % 360, y: r2(G0 + 0.42) }); deco('hw_candles', X + s * 1.3, Z + s * 1.2, 0); }
            else if (c === 'T') { look('tomb' + x + y + r, X, Z, r ? 160 : 340, G0, up(keep(story('tomb24').parts), 1.3).map(p => { p.p[1] = r2(p.p[1] * 0.8); if (p.size) p.size[1] = r2(p.size[1] * 0.8); return p; }), { cast: true }); } }); }
    /* headstones on the lines between squares (nobody stands there), in bent rows: a churchyard is crowded */
    [[-19.6, -5.3, 170], [-15.8, -8.9, 165], [-12.3, -12.2, 160], [-8.6, -15.6, 170], [-1.7, -19.2, 178], [1.8, -15.7, 184], [5.2, -19.4, 188], [5.4, -12.3, 190], [8.8, -8.6, 200], [12.3, -12.2, 200], [15.7, -8.8, 205], [19.3, -12.4, 195], [15.8, -1.8, 215], [19.2, 1.7, 220], [-15.7, 1.7, 150], [-19.3, 5.3, 145], [12.4, -5.2, 200], [-12.2, -1.8, 155], [-1.8, -12.4, 180]].forEach(([x, z, f], i) => {
        const k = STONES[(i * 5 + 2) % STONES.length], h = 0.95 + (i * 7 % 5) * 0.07; pair((T, r) => { const [X, Z] = T(x, z); deco(k, X, Z, f + r + (i * 13 % 17) - 8, { h, floor: true }); }); });
    /* the open grave: coffins broken out of its sides, bones on its floor, what is climbing out stays at the walls */
    pair((T, r) => { const q = (k, x, z, f, o) => { const [X, Z] = T(x, z); deco(k, X, Z, f + r, o); };
        q('hw_coffin', 4.4, -4.55, 12, { y: 0.02, floor: true }); q('hw_body', 4.4, -4.55, 12, { y: 0.22, floor: true }); q('hw_coffin_lid', 2.2, -4.2, 70, { y: 0.02, floor: true }); q('psxg_dirt_grave', -4.4, -4.4, 60, { y: 0.02, floor: true }); q('hw_part_2', -4.3, -4.5, 200, { y: 0.02, floor: true });
        [['skull', -1.8, -4.4], ['skull', -1.4, -4.7], ['hw_part_8', 1.8, -1.7], ['hw_part_6', -1.9, 1.6], ['skull', 5.0, 1.6], ['hw_part_9', -5.0, -1.7]].forEach(([k, x, z], i) => q(k, x, z, i * 73, { y: 0.03, floor: true }));
        q('wooden_ladder', -4.95, 1.75, 270, { y: 0.02, h: 2.6, floor: true }); q('hw_shovel', 0.2, -11.9, 40); q('wheelbarrow', 5.3, -8.6, 60); q('hw_pumpkin', -5.3, -8.6, 0); q('psxg_jack_o_lantern_1', -8.8, -5.2, 140); q('hw_candles', -8.6, 5.3, 0); q('crow', -12.2, -1.7, 90, { y: r2(G0 + 1.1) }); });
    /* the terraces: the family's great stones at the back, urns on the coping, a candle stand (a light a side) */
    pair((T, r) => { const q = (k, x, z, f, o) => { const [X, Z] = T(x, z); deco(k, X, Z, f + r, Object.assign({ floor: true }, o || {})); }; q('stone_urn', -12.6, -21.9, 0, { y: r2(G0 + L) }); q('stone_urn', -19.3, -10.9, 0, { y: r2(G0 + L) }); q('cnd_clump_5', -15.8, -19.2, 0, { y: r2(G0 + L) }); });

    /* ── ROUND THE BOARD: the churchyard's rounded iron fence, its two lych gates, the paths ── */
    const ring = (a, n, th) => { const c = Math.cos(th), s = Math.sin(th), r = a / Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), 1 / n); return [r * c, r * s]; };
    const walk = (a, n, step, f) => { const pts = []; for (let i = 0; i <= 1440; i++) pts.push(ring(a, n, i / 1440 * 2 * Math.PI)); let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const cnt = Math.round(total / step), st = total / cnt; let acc = 0, want = st / 2, m = 0; for (let i = 1; i < pts.length && m < cnt; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc += d; if (acc >= want) { const tx = pts[i][0] - pts[i - 1][0], tz = pts[i][1] - pts[i - 1][1]; f(pts[i][0], pts[i][1], Math.atan2(tz, tx) / D2R, m); m++; want += st; } } };
    const GATES = [[-6.5, -30.6, 0], [6.5, 30.6, 180]], near = (x, z, q, d) => Math.hypot(x - q[0], z - q[1]) < d;
    walk(31, 3, 3.5, (x, z, a, i) => { if (GATES.some(g => near(x, z, g, 3.4))) return; P(i % 3 ? 'hw_fence_iron' : 'hw_fence_iron_3', x, z, { face: Math.round((a + 360) % 180), noBlock: true }); });
    GATES.forEach(([x, z, r], i) => { look('lych' + i, x, z, r, null, up(keep(story('lych28').parts), 1.6), { cast: true }); deco('cave_torch', x - 2.6, z + (r ? -1.6 : 1.6), 0); deco('cave_torch', x + 2.6, z + (r ? -1.6 : 1.6), 0, { noLight: true }); });
    const PATHS = [[[-18, 20], [-15, 11.5], [-9.6, 7.5], [-9.2, 0], [-8.2, -7.4], [0, -10], [8, -9.5], [9.2, 0], [9.6, 7.4], [0, 10], [-9.6, 8]], [[18, -20], [15, -11.5], [9.6, -7.5]], [[-6.5, -9], [-4.8, -16], [-6, -23], [-6.5, -31], [-12, -38], [-22, -41], [-31, -37], [-36, -35.5]], [[6.5, 9], [4.8, 16], [6, 23], [6.5, 31], [11, 37], [20, 36], [27, 30]]];
    const segD = (x, z, L0) => { let m = 1e9; for (let i = 1; i < L0.length; i++) { const [ax, az] = L0[i - 1], [bx, bz] = L0[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - t * dx, z - az - t * dz)); } return m; };
    const pathD = (x, z) => Math.min(...PATHS.map(l => segD(x, z, l)));
    /* rows of stones between the board and the fence, thin where a gate's walk runs */
    for (const a of [26.2, 28.8]) walk(a, 3.2, 3.1, (x, z, t, i) => { if (Math.max(Math.abs(x), Math.abs(z)) < BH + 1 || pathD(x, z) < 2.6 || rnd() < 0.16) return; const f = Math.atan2(x, -z) / D2R + 180; deco(rnd() < 0.18 ? 'hw_grave' : rnd() < 0.1 ? 'hw_stone_4' : pick(STONES), x + rnd() - 0.5, z + rnd() - 0.5, f + (rnd() - 0.5) * 22, { h: r2(0.95 + rnd() * 0.45) });  });

    /* ── THE HOUSE on its rise, the whole outside of the story's house, shut and dark inside ── */
    { const parts = up(keep(story('house').parts), 1.45); parts.forEach((q, i) => { if (q.key === 'urban:GlassWindowTall1a' && q.p[2] > 10 && i % 3 === 0) { q.tint = 0xffc860; q.glow = 1; } }); parts.push(box(0, 0.02, 0, 27.2, 10, 20.2, null, 0x0a0a0e), box(0, 0.1, 10.5, 2.1, 2.42, 0.1, 'wood', 0x5a4432), box(0, 0.1, 10.57, 0.06, 2.42, 0.04, null, 0x14100c)); for (const s of [-1, 1]) parts.push(box(s * 0.14, 1.15, 10.58, 0.07, 0.07, 0.07, 'gold', 0xb09050));
      look('house', HOUSE[0], HOUSE[1], HR, G0 + UP, parts, { cast: true });
      const H = (k, lx, lz, f, o) => { const [x, z] = place(HOUSE, HR, lx, lz); deco(k, x, z, f + HR, o); };
      H('rocking_chair', -5.2, 12.2, 170, { y: r2(G0 + UP + 0.12) }); H('psxg_jack_o_lantern_1', -1.6, 13.2, 180, { y: r2(G0 + UP + 0.12) }); H('psxg_jack_o_lantern_2', 1.6, 13.2, 180, { y: r2(G0 + UP + 0.12) }); H('cave_torch', -3, 16.5, 0); H('cave_torch', 3, 16.5, 0, { noLight: true });
      [[-4.2, 12.5, 16.5], [3.9, 12.6, 17.2], [9, 13.5, 14.4], [-9, 12, 15.2], [7.4, 9.2, 19.1], [-1.8, 15.4, 14.4]].forEach((q, i) => H(['bat_black', 'bat_grey', 'bat_brown'][i % 3], q[0], q[2], i * 70, { y: r2(G0 + UP + q[1]), span: 0.9 }));
      H('hw_tree', -21, 8, 30); H('hw_tree_5', 20, 9, 200); H('hw_tree_2', 21, -6, 90); H('hollow_dead_tree', -20, -7, 0); }
    /* ── THE CRYPT, open, lit green inside ── */
    { look('crypt', CRYPT[0], CRYPT[1], CR, G0 + L, up(keep(story('crypt').parts), 1.25), { cast: true });
      const K = (k, lx, lz, f, o) => { const [x, z] = place(CRYPT, CR, lx, lz); deco(k, x, z, f + CR, Object.assign({ floor: true }, o || {})); };
      K('sarcophagus', 0, -1.75, 90, { y: 0.3 }); K('demon_statue', 0, -5.25, 180); K('candelabra', -1.75, -4.6, 180); K('candelabra', 1.75, -4.6, 180); K('psxg_coffin', -3.5, 1.75, 0); K('skull_pile', -3.9, -5.6, 0); K('stone_urn', 5.6, 8.6, 0); K('stone_urn', -5.6, 8.6, 0); K('weeping_angel', 6.8, 6.4, 180); K('weeping_angel', -6.8, 6.4, 180); }
    look('gazebo', GAZ[0], GAZ[1], 20, null, keep(story('gazebo').parts), { cast: true });
    /* the drive's lamps, the hearse waiting below the house, the dig's leavings by the crypt */
    const lampRot = (x, z, r) => { let m = 1e9, a = r; for (let t = 0; t < 360; t += 15) { const d = pathD(x - Math.sin(t * D2R) * 1.5, z + Math.cos(t * D2R) * 1.5); if (d < m) { m = d; a = t; } } return a; };   // the lantern hangs out over the walk
    [[-10.5, -34.6, 160], [-19, -44.2, 0], [-27.5, -35.6, 180], [9.5, 40.5, 0], [17.5, 32.4, 180], [-46, 8, 300], [47, -12, 90], [38, 8, 60]].forEach(([x, z, r], i) => look('lamp' + i, x, z, lampRot(x, z, r), null, keep(story('lamp31_60').parts), { cast: true }));
    deco('hearse_carriage', -14.5, -43.5, 250); deco('horse_black', -9.6, -41.8, 250); deco('hw_coffin_2', 21, 41, 40); deco('hw_coffin_lid_2', 23, 42.4, 70); deco('psxg_dirt_grave', 18.6, 42, 20, { y: 0.02 }); deco('hw_shovel', 19.5, 40, 100); deco('iron_garden_bench', -38, 13, 100); deco('fountain', 43, -30, 0, { noLight: true }); deco('iron_garden_bench', 39, -34, 130); deco('iron_garden_bench', 47.5, -26, 310);
    /* big bare trees outside the fence, never in a team's line of sight: the flanks close, the two ends of the view far */
    [['hw_tree', -41, -8, 40], ['hw_tree_2', -38, 24, 100], ['psxg_dead_tree_2', -44, 0, 0], ['hw_tree_5', -30, 42, 10], ['hw_tree_3', -12, 45, 80], ['hw_tree', 40, -6, 250], ['hw_tree_5', 31, -42, 170], ['hw_tree_3', 12, -46, 200], ['hollow_dead_tree', 44, 14, 0], ['hw_tree_2', 38, -20, 60], ['psxg_dead_tree_1', -3, 42, 0], ['hw_tree', 52, 50, 20], ['hw_tree_2', 24, 58, 300], ['hw_tree_4', -52, 34, 0]].forEach(([k, x, z, f]) => deco(k, x, z, f));
    /* THE CORN: a bent wall of it round the grounds, three rows deep, pines behind */
    const wob = (x, z) => { const t = Math.atan2(z, x); return 1 + 0.045 * Math.sin(3 * t + 1) + 0.03 * Math.sin(7 * t); }, inHouse = (x, z) => Math.hypot(x - HOUSE[0], z - HOUSE[1]) < 25;
    [66, 70, 74].forEach((a, k) => walk(a, 2.6, 3.4, (x, z, t, i) => { const w = wob(x, z), X = x * w, Z = z * w; if (inHouse(X, Z) || Math.max(Math.abs(X), Math.abs(Z)) > HALF - 2) return; deco('corn_row', X, Z, t + (i % 2 ? 180 : 0) + (rnd() - 0.5) * 8, { h: undefined }); }));
    /* and close behind the house */
    [23, 26.5, 30].forEach((r, k) => { const n = Math.round(Math.PI * 1.15 * r / 3.4); for (let i = 0; i <= n; i++) { const a = (180 - 13.5 + i / n * 207) * D2R, [x, z] = place(HOUSE, HR, Math.cos(a) * r * 1.05, Math.sin(a) * r); if (Math.max(Math.abs(x), Math.abs(z)) < HALF - 2) deco('corn_row', x, z, HR + a / D2R + 90 + (rnd() - 0.5) * 8); } });
    props.forEach(p => { if (p.h === undefined) delete p.h; });
    [[-24, 62, 200], [58, 20, 280], [40, -58, 330]].forEach(([x, z, f], i) => { deco(i % 2 ? 'hw_scarecrow_2' : 'hw_scarecrow', x, z, f); deco('crow', x + 1.2, z + 0.4, f); });
    for (let i = 0; i < 46; i++) { const t = i / 46 * 2 * Math.PI + rnd() * 0.08, r = 84 + rnd() * 9, x = r * Math.cos(t) * 1.02, z = r * Math.sin(t) * 1.02; if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 1.5 || Math.hypot(x - HOUSE[0], z - HOUSE[1]) < 33) continue; F.push({ k: 'tree', x: r2(x), z: r2(z), kind: rnd() < 0.7 ? 'pine' : 'tree_5', h: r2(7 + rnd() * 4), r: 0.7 }); }

    /* ── THE GROUND'S SHEETS (0.875 m): lawn, worn paths, dug earth, the rough grass past the fence ── */
    const PAL = ['grass_dark_fantasy', 'dirt_2', 'dirt_4', 'grass_rocky'], PN = N * 4, paint = Buffer.alloc(PN * PN), rough = (x, z) => 0.55 * Math.sin(x * 0.9 + z * 0.35) + 0.45 * Math.sin(z * 1.1 - x * 0.5);
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const x = (i + 0.5) * 0.875 - HALF, z = (j + 0.5) * 0.875 - HALF, bx = Math.floor((x + BH) / C), by = Math.floor((z + BH) / C), inB = on(bx, by), l = inB ? lv(bx, by) : 0, c = inB ? at(bx, by) : '', w = rough(x, z), rr = Math.hypot(x / 1, z / 1);
        const in31 = Math.pow(Math.abs(x) / 31, 3) + Math.pow(Math.abs(z) / 31, 3) < 1.06; let v = in31 ? 1 : rise(x, z) > 1.2 ? 1 : 4;
        if (pathD(x, z) < 1.75 + w * 0.55 && l <= 0) v = 2; if (Math.hypot(x * 0.92, z) < 9.4 + w * 1.1 && l <= 0) v = 3; if (l < 0 || (l === 1 && bx > 4 && bx < 8)) v = 3; if (rr > 62 * wob(x, z)) v = 2; paint[j * PN + i] = v; }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * C - HALF, z = (j + 0.5) * C - HALF; if (Math.hypot(x, z) < 40 || inHouse(x, z) || near(x, z, CRYPT, 14) || near(x, z, GAZ, 8) || pathD(x, z) < 4) clear[j * N + i] = 1; }

    const t3 = 3.5 * C, SHEER = [[-BH, -BH, -BH + 4 * C + 0.5, -BH + t3], [BH - 4 * C - 0.5, BH - t3, BH, BH], [-t3 + C, -C * 1.5 - 0.3, 2.5 * C + 0.1, C * 1.5 + 0.3]];   // where a step is a wall; the spoil heaps lean
    F.push({ k: 'space', x: 0, z: 0, w: N * C, d: N * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, plate: { x: 0, z: r2(-HALF), y: 5 }, openLight: 1.5, lights: [], forest: null });
    shell.atmos = { kind: 'motes', color: 0x9fffc8, n: 120, speed: 0.3, zones: [{ kind: 'motes', color: 0x9fffc8, n: 120, speed: 0.3, x0: -32, z0: -32, x1: 32, z1: 32 }, { kind: 'dust', color: 0xc4ccd4, n: 260, speed: 0.18, x0: -60, z0: -60, x1: 60, z1: 60 }] };
    const edges = JSON.parse(JSON.stringify(src.terrain.edges)); delete edges.ways; delete edges.roads; delete edges.views; edges.reach = 120;   // further out the world's own hills are bare green slabs over the roof
    const b64 = b => b.toString('base64');
    return { label: 'THE HAUNTED HOUSE', sub: 'THE PVP BOARD · THE GRAVEYARD BELOW THE HOUSE', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { oddField: true, seedOf: from, res: 0.875, floor: src.terrain.floor, cliff: 'dirt_4', path: 'dirt_2', noise: { amp: 0, scale: 9 }, grassField: true, backdrop: false, edges,
            slope: { cells: { res: C, x0: -HALF, z0: -HALF, nx: N, nz: N, sheer: SHEER, d: b64(slope) } },
            fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C, d: b64(out), top: b64(top) }, keepClear: { res: C, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(clear) },
            paint: { pal: PAL, t: 'u8', res: 0.875, x0: r2(-HALF + 0.4375), z0: r2(-HALF + 0.4375), nx: PN, nz: PN, d: b64(paint) }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: mx(1), z: mx(11), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'The Haunted House', site: 'prebuilt_haunted', whole };
