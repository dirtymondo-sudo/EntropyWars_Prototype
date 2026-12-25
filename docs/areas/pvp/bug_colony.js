/* docs/areas/pvp/bug_colony.js: THE BUG COLONY, the Mushroom Ring before the giant tree's gate (13 x 13, corner starts). You are the size of a bug: red caps are steps
   (one and two levels), two roots of the tree lie over the free corners two levels up and lead down to the ring. Laid whole (`whole`, bake-pvp-map.js), not cut: in the
   story the ring is a glade 8 squares wide with the tree 85 m off behind the wood.
     node bake-pvp-map.js docs/areas/pvp/bug_colony.js        Notes: docs/notes/areas-complexes.md "THE BUG COLONY, THE PVP MAP"
   THE GROUND of a raised square is kept low (`slope.cells.low`): the caps are the story's mushroom, squashed (`squash`), the roots are bug_root_ramp.glb
   (bake-bug-root.py, in this board's own frame: its squares are the 1 / 2 of the plan's two free corners; change both together). */
'use strict';
const C = 3.5, L = 1.75, S = 13, PAD = 22, N = S + 2 * PAD, HALF = N * C / 2, r2 = v => Math.round(v * 100) / 100;

/* THE PLAN, north at the top, the same turned half round: . open  1 2 the root, one / two levels up  m M a cap to stand on, one / two levels up
   (solid:) t a tall toadstool  b bell caps  l a curled leaf (two squares) */
const BOARD = [
    '22..b...b....',
    '222m..ll.....',
    '.221.........',
    '.m11..t.mM.b.',
    '.........m...',
    '...........l.',
    '.l.t.....t.l.',
    '.l...........',
    '...m.........',
    '.b.Mm.t..11m.',
    '.........122.',
    '.....ll..m222',
    '....b...b..22'];
const TALL = { t: 5, b: 2.6, l: 2.2 };                     // how tall a solid square stands to a shot or a sight line, metres
const TREE = [-62.2, -62.2], POND = [44, 44, 15.5], HILL = [47, -42];

function whole(src) {
    let sd = 1225; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const mid = (S - 1) / 2, bx = c => r2((c - mid) * C), at = (c, r) => (BOARD[r] || '')[c], lev = q => q === '1' || q === 'm' ? 1 : q === '2' || q === 'M' ? 2 : 0, sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    const F = [], props = [], P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    const soft = { noBlock: true, foot: 0, mesh: false };
    const two = (key, x, z, o) => { o = o || {}; P(key, x, z, o); P(key, -x, -z, Object.assign({}, o, { face: ((o.face || 0) + 180) % 360 })); };

    /* ── the ground: level on the board and before the gate, a bowl that rises to the wood ── */
    const dTree = (x, z) => Math.hypot(x - TREE[0], z - TREE[1]), dPond = (x, z) => Math.hypot(x - POND[0], z - POND[1]);
    const land = (x, z) => { const r = Math.max(Math.abs(x), Math.abs(z), Math.hypot(x, z) * 0.86); return 3.4 * sm((r - 31) / 34) * sm((dTree(x, z) - 40) / 30) * sm((dPond(x, z) - 19) / 16) + 0.25 * sm((r - 26) / 8) * Math.sin(x * 0.13 + 1) * Math.sin(z * 0.11); };
    const slope = Buffer.alloc(N * N * 8), out = Buffer.alloc(N * N, 3), top = Buffer.alloc(N * N), low = Buffer.alloc(N * N), clear = Buffer.alloc(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, c = i - PAD, r = j - PAD, on = c >= 0 && r >= 0 && c < S && r < S, q = on ? at(c, r) : null;
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], n) => slope.writeInt16LE(Math.round((on ? lev(q) * L : land((i + a) * C - HALF, (j + b) * C - HALF)) * 100), k * 8 + n * 2));
        if (on) { out[k] = TALL[q] ? 3 : 0; if (TALL[q]) top[k] = Math.round(TALL[q] * 4); if (lev(q)) low[k] = 1; clear[k] = 1; } }

    /* ── THE GIANT TREE, its gate toward the board, the hive on its side ── */
    P('giant_tree', TREE[0], TREE[1], { face: 135, y: -2, sunk: true }); P('bug_hive', TREE[0], TREE[1], { face: 135, y: 0, sunk: true });
    /* ── THE TWO ROOTS over the free corners ── */
    P('bug_root_ramp', 0, 0, { face: 180, y: -1, sunk: true, noBlock: true }); P('bug_root_ramp', 0, 0, { face: 0, y: -1, sunk: true, noBlock: true });

    /* ── THE BOARD'S OWN THINGS ── */
    const CAPH = 6.1;                                        // the mushroom's own height when its cap is 3.8 m across; squashed until one stands on it
    BOARD.forEach((row, r) => [...row].forEach((q, c) => { const x = bx(c), z = bx(r), tw = r * S + c > 84, k = tw ? 168 - (r * S + c) : r * S + c, f = ((k * 67) % 360 + (tw ? 180 : 0)) % 360;
        if (q === 'm' || q === 'M') P('mushroom', x, z, { h: CAPH, squash: r2(lev(q) * L / CAPH), face: f, y: 0, sunk: true, noBlock: true, mesh: false });
        if (q === 't') P('mushroom', x, z, { h: 5.4, face: f });
        if (q === 'b') { P('bug_bell_caps', x, z, { h: 3, face: f, light: { color: 0x9fe8ff, intensity: 0.9, dist: 11, y: 2 } }); }
        if (q === 'l' && at(c + 1, r) === 'l') P('bug_curled_leaf', x + C / 2, z, { span: 6.6, face: tw ? 180 : 0 });
        if (q === 'l' && at(c, r + 1) === 'l') P('bug_curled_leaf', x, z + C / 2, { span: 6.6, face: tw ? 270 : 90 }); }));
    /* THE RING: a line of small glowing caps round the middle zone */
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, R = 5.35 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 6) + Math.pow(Math.abs(Math.sin(a)), 6), 1 / 6); P(i % 2 ? 'woods_glowcap' : 'mushroom2', Math.cos(a) * R, Math.sin(a) * R, Object.assign({ h: r2([0.75, 0.4, 0.55, 0.35, 0.6][i % 5]), face: i * 53 % 360 }, soft)); }
    /* small growth at the foot of every cap, trunk and root: on the squares' corners, never on a middle */
    for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) { if (r * S + c > 84) continue; const q = at(c, r); if (q === '.') continue; if (r * S + c === 84) continue;
        [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([dx, dy], n) => { if (lev(at(c + dx, r)) || lev(at(c, r + dy)) || rnd() < 0.35) return; const e = 1.5 + rnd() * 0.25, x = bx(c) + dx * e, z = bx(r) + dy * e, w = rnd(); two(w < 0.5 ? 'giant_fern' : w < 0.62 ? 'woods_glowcap' : w < 0.7 ? 'moss_clump' : 'giant_grass_2', x, z, Object.assign({ h: r2(w < 0.5 ? 0.9 + rnd() * 0.4 : w < 0.7 ? 0.45 + rnd() * 0.3 : 1.1), face: Math.round(rnd() * 360) }, soft)); }); }

    /* ── ROUND THE BOARD ── */
    const free = (x, z, m) => Math.max(Math.abs(x), Math.abs(z)) > 24.5 + (m || 0) && dTree(x, z) > 31 && dPond(x, z) > POND[2] + 2 && Math.hypot(x - HILL[0], z - HILL[1]) > 13 && Math.max(Math.abs(x), Math.abs(z)) < HALF - 3;
    const strew = (n, cx, cz, rad, m, fn) => { for (let k = 0, t = 0; k < n && t < n * 20; t++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x, z, m)) continue; fn(x, z, k++); } };
    /* north-east, behind the enemy: THE ANTHILL, its small ones, eggs carried out */
    P('bug_ant_mound', HILL[0], HILL[1], { h: 24, face: 225 }); [[30, -46, 5, 40], [61, -27, 6.4, 120], [33, -31.5, 2.6, 200]].forEach(q => P('bug_ant_mound', q[0], q[1], { h: q[2], face: q[3] }));
    /* the leaf cutters' column: from the hill down the east side to the leaves, and on past the south */
    { const W = [[36, -34], [30.5, -22], [29.5, -4], [31, 12], [26, 25.5], [12, 29], [-8, 30]]; let acc = 0, n = 0; for (let i = 0; i + 1 < W.length; i++) { const [x0, z0] = W[i], [x1, z1] = W[i + 1], D = Math.hypot(x1 - x0, z1 - z0); for (; acc < D; acc += 3.6) { const t = acc / D; P(n++ % 4 === 3 ? 'ant' : 'ant_leaf', x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, Object.assign({ span: 2, face: Math.round((Math.atan2(x0 - x1, z1 - z0) * 180 / Math.PI + 360) % 360) }, soft)); } acc -= D; } }
    [[36, 4, 8, 60], [40, -10, 6, 300], [-13, 36, 8.6, 200], [35, 17, 5, 120]].forEach(q => P('bug_curled_leaf', q[0], q[1], { span: q[2], face: q[3] }));
    /* south-east: THE POND, low, so the tree is seen whole over the board from there */
    F.push({ k: 'pool', x: POND[0], z: POND[1], r: POND[2], rz: POND[2], y: -0.2, depth: 0.9, key: 'water', bank: 1.6 });
    [[42, 41, 8.4, 70], [36, 48, 5, 10], [50, 38, 5.4, 200], [51, 50, 6, 140], [38, 38.5, 3.8, 300], [45, 53, 4.4, 20]].forEach(q => P('bug_lily_pad', q[0], q[1], { span: q[2], face: q[3], y: -0.16, sunk: true })); P('meshy_frog', 42.6, 41.4, { span: 2.4, face: 315, y: 0.24, sunk: true });
    [[31, 36], [35.5, 30.5], [29.5, 43], [44, 28.4], [28.5, 49], [59, 36], [36, 57.5]].forEach(q => P('reeds', q[0], q[1], Object.assign({ h: 2.8 }, soft))); [[40, 36, 2.2], [47, 45, 1.6], [35, 43, 2.8]].forEach(q => P('dragonfly', q[0], q[1], { span: 2, hover: q[2] }));
    /* south: THE FLOWERS, taller than you; bees and butterflies over them */
    { const K = ['hp_sunflower', 'hp_purple_flower', 'hp_orange_flower', 'hp_flameflower', 'fae_flower_pink', 'hp_purple_flower', 'fae_flower_gold', 'fae_flower_blue']; strew(46, 4, 40, 17, 6, (x, z, k) => P(K[k % K.length], x, z, Object.assign({ h: r2(2.4 + rnd() * 2.4), face: Math.round(rnd() * 360) }, soft)));
      [[-2, 36, 5], [8, 41, 6], [14, 35, 4.4], [3, 46, 6.4], [-9, 41, 5]].forEach((q, i) => P(['bumblebee', 'monarch', 'blue_morpho', 'swallowtail', 'bee'][i], q[0], q[1], { span: 1.7, hover: q[2] })); }
    /* south-west, behind you: THE COCOON TREES and the hollow log */
    P('giant_log', -58, 14, { face: 220, y: -0.35, sunk: true });
    { const T = [[-46, 40, 13], [-38, 52, 14], [-55, 31, 14.5], [-48, 52, 12]]; T.forEach((q, i) => F.push({ k: 'tree', x: q[0], z: q[1], kind: i % 2 ? 'tree_52' : 'tree_55', h: q[2], r: 0.8 }));
      [[0, 20, 3.4, 2.6], [0, 300, 2.8, 4.6], [1, 330, 3.8, 2.2], [1, 250, 2.6, 4.8], [2, 30, 3.4, 3], [2, 320, 2.6, 4.8], [3, 300, 3, 2.6], [3, 30, 2.4, 4.4]].forEach(q => { const t = T[q[0]], a = q[1] * Math.PI / 180, d = 1.3 + q[2] * 0.4; P('bug_cocoon', t[0] + Math.cos(a) * d, t[1] + Math.sin(a) * d, Object.assign({ h: q[2], y: q[3], face: (180 + q[1]) % 360 }, soft)); });
      [[-44, 44, 4], [-39, 38.5, 3.2], [-49, 40, 5.4]].forEach((q, i) => P(i % 2 ? 'hawk_moth' : 'luna_moth', q[0], q[1], { span: 1.9, hover: q[2] })); }
    /* west: silk between dead trees; north: comb fallen from the hive */
    [[-38, 8], [-39, -2], [-43, -11], [-35.5, 16]].forEach((q, i) => F.push({ k: 'tree', x: q[0], z: q[1], kind: i % 2 ? 'tree_6' : 'tree_5', h: 10 + i, r: 0.5 })); [[-38.4, 3, 96], [-41, -6.5, 114], [-36.8, 12, 76]].forEach(q => P('giant_web', q[0], q[1], Object.assign({ span: 8.6, face: q[2], y: 0.9 }, soft))); P('spider', -34.5, 4, { span: 2.6, face: 90 }); P('spider', -36, -8, { span: 1.8, face: 60 });
    [[4, -35, 8, 170], [11, -39, 6, 200], [-4, -38, 5, 150], [15.5, -33, 3.6, 220]].forEach(q => P('bug_comb_chunk', q[0], q[1], { h: q[2], face: q[3] })); [[2, -31, 2.4], [9, -33, 4.4], [13, -30, 3], [-3, -33, 5.6], [6, -36, 9]].forEach((q, i) => P(i % 2 ? 'bee' : 'bumblebee', q[0], q[1], { span: 1.6, hover: q[2] }));
    P('caterpillar', -6, 27.5, { face: 110, span: 3 }); P('ladybug', 26.8, -12, { span: 1.5, face: 250 }); P('ladybug', -26.5, 12, { span: 1.3, face: 80 }); P('grasshopper', -27, 24.5, { span: 3, face: 60 });
    /* the ring's bigger brothers in the glade, ferns, and grass over your head toward the wood */
    [[-28, -13, 7], [27, 13.5, 6.4], [-31, 9, 5], [20, -29, 6], [-19, 30, 6.6], [27.5, -26, 4.4], [-12, -29, 4.6]].forEach((q, i) => P('mushroom', q[0], q[1], { h: q[2], face: i * 77 % 360 }));
    strew(90, 0, 0, 62, 1.5, (x, z, k) => { if (Math.hypot(x - 30, z - 10) < 7) return; P(k % 5 < 3 ? 'giant_fern' : 'giant_grass_2', x, z, Object.assign({ h: r2(1.4 + rnd() * 1.4), face: Math.round(rnd() * 360) }, soft)); });
    /* the white caps grow in troops, a big one and its young, never one by one */
    [[-29, -3], [23, -33], [-25, 36], [29, 24], [-33, 20], [-16, -31], [33, 31]].forEach(([x, z], n) => { for (let i = 0; i < 7; i++) { const a = i * 2.4 + n, d = i ? 0.8 + i * 0.42 : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (Math.max(Math.abs(X), Math.abs(Z)) > 23.8 && dTree(X, Z) > 24) P(n % 2 ? 'mushroom2' : 'woods_glowcap', X, Z, Object.assign({ h: r2(i ? 0.5 + rnd() * 0.6 : 1.9), face: Math.round(rnd() * 360) }, soft)); } });
    strew(150, 0, 0, 78, 13, (x, z, k) => P(k % 3 ? 'giant_grass_1' : 'giant_grass_2', x, z, Object.assign({ h: r2(2.8 + rnd() * 2), face: Math.round(rnd() * 360) }, soft)));
    for (let i = 0; i < 34; i++) { const a = 0.15 + i / 34 * 1.35, R = 31 + rnd() * 16, x = TREE[0] + Math.cos(a) * R, z = TREE[1] + Math.sin(a) * R; if (Math.abs(a - Math.PI / 4) < 0.13 || Math.max(Math.abs(x), Math.abs(z)) < 25) continue; P(['giant_fern', 'mushroom2', 'moss_clump', 'woods_glowcap'][i % 4], x, z, Object.assign(i % 4 === 2 ? { span: 1.8 } : { h: r2(0.9 + rnd() * 1.2) }, { face: i * 67 % 360 }, soft)); }

    /* ── the wood's edge: an uneven glade ── */
    F.push({ k: 'space', x: 0, z: 0, w: 126, d: 126, round: true }, { k: 'space', x: TREE[0], z: TREE[1], w: 74, d: 74, round: true }, { k: 'space', x: 36, z: 36, w: 74, d: 74, round: true }, { k: 'space', x: 40, z: -34, w: 62, d: 62, round: true }, { k: 'space', x: -42, z: 40, w: 66, d: 66, round: true });

    /* ── the sheets: leaf litter under the crown, bare earth where feet go, the anthill's own dirt ── */
    const PAL = ['grass_2', 'dirt_4', 'leaves_3', 'grass_dark_fantasy'], M = N * 2, paint = Buffer.alloc(M * M), res = C / 2, wob = (x, z) => Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.43 - x * 0.21) * 0.8 + Math.sin((x + z) * 0.77) * 0.45;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = (i + 0.5) * res - HALF, z = (j + 0.5) * res - HALF, w = wob(x, z), r = Math.hypot(x, z), u = (x - z) / Math.SQRT2, v = (x + z) / Math.SQRT2; let c = 0;
        if (r > 64 + w * 3) c = 3; if (dTree(x, z) < 46 + w * 3) c = 2; if (Math.hypot(x - HILL[0], z - HILL[1]) < 16 + w * 1.6) c = 1;
        if (r < 9.4 + w * 0.7 || (Math.abs(v - 3.2 * Math.sin(u * 0.16)) < 2.7 + w * 0.5 && Math.abs(u) < 34) || (Math.abs(u + Math.sin(v * 0.2) * 1.5) < 2.4 + w * 0.6 && v < -30 && dTree(x, z) > 14)) c = 1;
        paint[j * M + i] = c + 1; }
    const grid = d => ({ nx: N, nz: N, x0: -HALF, z0: -HALF, d: d.toString('base64') }), hm = 6.5 * C;
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, plate: { x: 0, z: -HALF, y: 5 }, lights: [], openLight: 1.5 });
    shell.atmos = { kind: 'motes', n: 60, tier: 'open', zones: [{ x0: -60, z0: -60, x1: 60, z1: 60, kind: 'fireflies', n: 110 }, { x0: -60, z0: -60, x1: 40, z1: 40, kind: 'leaves', n: 60 }, { x0: -14, z0: -14, x1: 14, z1: 14, kind: 'spores', color: 0xe8ffb8, n: 60 }, { x0: -14, z0: 26, x1: 24, z1: 56, kind: 'motes', color: 0xffe9a0, n: 50 }] };
    return { label: 'THE BUG COLONY', sub: 'THE PVP BOARD · THE MUSHROOM RING', kind: 'box', noWalkers: true, of: { room: this.from, x: this.x, z: this.z }, typology: src.typology || 'grid', shell,
        terrain: { oddField: true, res: 0.875, seedOf: this.from, floor: 'grass_2', cliff: src.terrain.cliff, path: 'dirt_2', noise: { amp: 0, scale: 8 }, backdrop: false,
            slope: { cells: Object.assign({ res: C, sheer: [[-hm, -hm, hm, hm]], low: low.toString('base64'), lowSoft: true }, grid(slope)) }, fieldOut: Object.assign({ C, top: top.toString('base64') }, grid(out)),
            paint: { pal: PAL, t: 'u8', res, x0: r2(-HALF + res / 2), z0: r2(-HALF + res / 2), nx: M, nz: M, d: paint.toString('base64') }, keepClear: Object.assign({ res: C }, grid(clear)),
            gen: { kind: 'plan', look: 'trees', seed: 24, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.5, depth: 16, maxTrees: 700, treeH: [8, 13], kinds: ['tree_53', 'tree_55', 'tree_52', 'tree_53', 'tree_5', 'tree_55'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: bx(1), z: bx(11), face: 45 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id: 'pvp_bug_colony', from: 'site_prebuilt_fairy_forest_bugs', x: 0, z: 62, S, layout: 'corner', label: 'The Bug Colony', whole, BOARD };
