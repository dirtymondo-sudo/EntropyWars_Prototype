/* THE PVP MAP OF THE TOWER OF BABEL (2026-12-25): the kiln yard before the tower's gate, 13 x 13 with the teams in opposite corners. The board lies cornerwise
   to the gate: the Line's road runs out of it, over the round brick dais in the middle and on, so nothing on it follows the board's own outline.
   Laid whole (`whole`, bake-pvp-map.js) from Babel's own models; sky, clock, far land and the zone's stones come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/babel.js
   Notes: docs/notes/areas-complexes.md "THE TOWER OF BABEL, THE PVP MAP". */
'use strict';
const id = 'pvp_babel', from = 'site_prebuilt_gobekli_ow_babel';
const C = 3.5, L = 1.75, W = 60, D = 60, HX = W * C / 2, HZ = D * C / 2, N = 13, BU = 30, BV = 30, TU = 15.5, TV = 15.5;   // BU, BV: the board's north-west square; TU, TV: the tower's middle
/* . ground   v the clay pit, one level down   1 2 levels   K kiln   G guardian (2 squares)   S brick piles   O fire pier.   Change a letter AND its half turn. */
const BOARD = [
    '...G2KKK.....',
    '...G2KKK.....',
    '....1KKK.....',
    'GG.......SS..',
    'vv..1111O..vv',
    'vvv.11111.vvv',
    'vvv.11111.vvv',
    'vvv.11111.vvv',
    'vv..O1111..vv',
    '..SS.......GG',
    '.....KKK1....',
    '.....KKK2G...',
    '.....KKK2G...'];
const TALL = { K: 9, G: 6.5, S: 3, O: 4.5 };              // how tall a solid square stands to a shot, metres

function whole(src) {
    const r2 = v => Math.round(v * 100) / 100, at = (x, y) => (BOARD[y] || '')[x], lv = (x, y) => ({ 1: 1, 2: 2, v: -1 }[at(x, y)] || 0);
    const gx = u => r2(-HX + u * C), gz = v => r2(-HZ + v * C), bx = x => gx(BU + x), bz = y => gz(BV + y), F = [], props = [];
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: gx(u), z: gz(v) }, o || {})), B = (key, x, y, o) => P(key, BU + x, BV + y, o);
    const H = new Float32Array(W * D), low = new Uint8Array(W * D), out = new Uint8Array(W * D).fill(3), top = new Uint8Array(W * D);
    const pit = (u, v) => [[0, 6.5], [N, 6.5]].some(q => Math.hypot(u + 0.5 - BU - q[0], v + 0.5 - BV - q[1]) < 3);   // two round pits, half on the board, half beside it
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) if (pit(u, v)) H[v * W + u] = -L;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), k = (BV + y) * W + BU + x;
        if ((c === 'v') !== pit(BU + x, BV + y)) throw new Error('babel: the pit and the plan differ at ' + x + ',' + y);
        if (lv(x, y) > 0) { H[k] = lv(x, y) * L; low[k] = 1; } out[k] = TALL[c] ? 3 : 0; if (TALL[c]) top[k] = Math.round(TALL[c] * 4); }

    const BRICK = 'hz_brick_01', PAVE = 'hz_brick_14', EARTH = 'hz_wall_12', MUD = 'hz_wall_04', SAND = 0xffe8c4, CLAY = 0xffe0c0, BLUE = 0x3a70c8, GOLD = 0xffd070, WOOD = 'urban:WoodGeneric1b';
    const look = (n, x, z, fn, y) => { const parts = [], opt = (key, tint, o) => Object.assign(key ? { key } : {}, { tint }, key ? { gain: 1.6 } : {}, o || {}), f = a => a.map(r2);
        fn({ box: (x, y, z, w, h, d, key, tint, o) => parts.push(Object.assign({ s: 'box', p: f([x, y, z]), size: f([w, h, d]) }, opt(key, tint, o))), cyl: (x, y, z, r, h, key, tint, o) => parts.push(Object.assign({ s: 'cyl', p: f([x, y, z]), r: r2(r), h: r2(h) }, opt(key, tint, o))),
            poly: (pts, y, h, key, tint, o) => parts.push(Object.assign({ s: 'poly', pts: pts.map(f), p: [0, y, 0], h: r2(h) }, opt(key, tint, o))) }); F.push({ k: 'arch', id: 'pvp:bb:' + n, x, z, rot: 0, y: y || 0, parts }); };
    const MX = bx(6.5), MZ = bz(6.5), Q = Math.SQRT1_2;

    /* THE DAIS: the round foot of a tower never built, one level up; two round steps up to it, a blue glazed band, the Line across its top */
    look('dais', MX, MZ, a => {
        a.cyl(0, 0, 0, 10.2, 0.55, BRICK, CLAY, { seg: 48, keyTop: PAVE, tintTop: SAND }); a.cyl(0, 0.55, 0, 9.75, 0.6, BRICK, CLAY, { seg: 48, keyTop: PAVE, tintTop: SAND });
        a.cyl(0, 1.15, 0, 9.3, L - 1.15 + 0.02, BRICK, CLAY, { seg: 48, keyTop: PAVE, tintTop: SAND }); a.cyl(0, 1.3, 0, 9.34, 0.26, 'marble_light', BLUE, { seg: 48, cap: false });
        a.cyl(0, L + 0.02, 0, 8.9, 0.03, BRICK, CLAY, { seg: 48, ri: 8.1 }); a.cyl(0, L + 0.02, 0, 5.4, 0.03, 'marble_light', BLUE, { seg: 40, ri: 4.9 }); a.cyl(0, L + 0.02, 0, 4.8, 0.03, 'gold', GOLD, { seg: 40, ri: 4.6, glow: 0.7 });
        [-1, 1].forEach(s => { const d = r => s * r * Q; a.box(d(9.9), 0, d(9.9), 3.6, L + 0.02, 5.2, BRICK, CLAY, { ry: 45, keyTop: PAVE, tintTop: SAND }); a.box(d(12.05), 0, d(12.05), 0.8, 1.15, 5.2, BRICK, CLAY, { ry: 45, keyTop: PAVE, tintTop: SAND }); a.box(d(12.85), 0, d(12.85), 0.8, 0.57, 5.2, BRICK, CLAY, { ry: 45, keyTop: PAVE, tintTop: SAND });
            a.box(d(8.6), L + 0.02, d(8.6), 6.0, 0.05, 1.5, 'gold', GOLD, { ry: 45, glow: 0.8, sides: false }); }); });
    /* the Line on the ground: out of the gate to the dais, and on past the far corner */
    look('line', MX, MZ, a => { [[-100, -13.4], [13.4, 78]].forEach(([p, q]) => { const m = (p + q) / 2, w = q - p; a.box(m * Q, 0.02, m * Q, w, 0.04, 1.5, 'gold', GOLD, { ry: 45, glow: 0.8, sides: false });
        [-3, 3].forEach(k => a.box((m - k) * Q, 0.02, (m + k) * Q, w, 0.03, 0.2, 'gold', GOLD, { ry: 45, glow: 0.6, sides: false })); }); });
    /* the two fire piers on the dais' other corners */
    [[8.5, 4.5], [4.5, 8.5]].forEach(([x, y], i) => { look('pier' + i, bx(x), bz(y), a => { a.cyl(0, 0, 0, 1.7, 0.7, BRICK, CLAY, { seg: 20 }); a.cyl(0, 0.7, 0, 1.45, 2.9, BRICK, SAND, { seg: 20, r2: 1.25 }); a.cyl(0, 2.6, 0, 1.36, 0.4, 'marble_light', BLUE, { seg: 20 }); a.cyl(0, 3.6, 0, 1.6, 0.45, BRICK, CLAY, { seg: 20 }); }); B('brazier', x, y, { y: 4.05 }); });

    /* THE TWO SMALL KILNS: the story's kiln at three squares, and the loading deck up its side */
    [[6.5, 1.5, 0], [6.5, 11.5, 180]].forEach(([x, y, f]) => B('babel_kiln', x, y, { face: f, span: 10.5, floor: true }));
    [[4, 0, 1], [9, 13, -1]].forEach(([x, y, s], i) => look('deck' + i, bx(x), bz(y), a => { const Z = z => s * z, X = s * 1.75;   // two squares at two levels, one at one, from the board's edge in
        a.box(X, 0, Z(3.5), 3.46, 2 * L - 0.14, 6.98, BRICK, CLAY); a.box(X, 2 * L - 0.14, Z(3.5), 3.5, 0.16, 7, WOOD, 0xd0a878); a.box(X, 0, Z(8.75), 3.46, L - 0.14, 3.48, BRICK, SAND); a.box(X, L - 0.14, Z(8.75), 3.5, 0.16, 3.5, WOOD, 0xd0a878);
        a.box(X, 0, Z(3.5), 3.6, 0.45, 7.1, BRICK, SAND); [0.2, 3.4, 6.7].forEach(z => a.box(s * 0.04, 0, Z(z), 0.22, 2 * L - 0.2, 0.5, WOOD, 0xa07850));
        [0, 1, 2].forEach(k => { a.box(X, 0, Z(10.65 + k * 0.32), 2.4, 1.3 - k * 0.42, 0.34, BRICK, CLAY); a.box(X, L, Z(7.15 + k * 0.32), 2.4, 1.3 - k * 0.42, 0.34, BRICK, CLAY); }); }));

    /* THE GUARDIANS: a pair on each side of the road, as at the gate */
    [[3.5, 1, 180], [1, 3.5, 90], [9.5, 12, 0], [12, 9.5, 270]].forEach(([x, y, f], i) => { const w = f % 180 ? 6.9 : 3.3, d = f % 180 ? 3.3 : 6.9; look('plinth' + i, bx(x), bz(y), a => { a.box(0, 0, 0, w, 0.5, d, BRICK, CLAY); a.box(0, 0.5, 0, w - 0.3, 0.22, d - 0.3, 'marble_light', BLUE); }); B('babel_guardian', x, y, { face: f, y: 0.7, h: 6 }); });

    /* THE BRICK PILES: two squares of bricks on boards, laid as in the story's stacks */
    [[9, 3, 1], [4, 10, -1]].forEach(([x, y, s], i) => look('piles' + i, bx(x), bz(y), a => [2.6, 3.4].forEach((h, k) => { const X = s * (1.75 + k * C), Z = s * 1.75; a.box(X, 0, Z, 3.4, 0.22, 3.4, WOOD, 0xb08860); let t = 0.22, n = 0;
        while (t < h) { const e = n % 2; for (let c = 0; c < 4; c++) { const o = (c - 1.5) * 0.78, j = ((c * 7 + n * 5 + k * 3) % 5 - 2) * 0.025; a.box(X + (e ? j : o), t, Z + (e ? o : j), e ? 3.05 : 0.72, 0.38, e ? 0.72 : 3.05, MUD, (c + n) % 3 ? 0xe8a880 : 0xffd0a8); } t += 0.4; n++; }
        a.box(X + s * 0.4, t, Z - s * 0.5, 1.4, 0.38, 0.72, MUD, 0xf0b890, { ry: 24 }); })));

    /* THE CLAY PITS: the spade's round corners in the cut squares, wet clay and tools on the floor */
    [[0, 1], [N, -1]].forEach(([cx, s], i) => look('pit' + i, bx(cx), bz(6.5), a => { const q = (u, v) => pit(BU + cx + Math.floor(u), BV + 6 + Math.floor(v) + (0)), R = 1.5;   // u, v = squares round the pit's middle (v from square row 6)
        for (let u = -4; u < 4; u++) for (let v = -4; v < 5; v++) { if (!q(u, v)) continue; const X0 = (u + 0.5) * C, Z0 = v * C; a.box(X0, -L, Z0, C, 0.02, C, MUD, 0xc07850, { gain: 1, sides: false });
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (!q(u + dx, v + dy)) { a.box(X0 + dx * 1.7, -L, Z0 + dy * 1.7, dx ? 0.1 : C, L - 0.3, dx ? C : 0.1, MUD, 0xa86040, { gain: 1 }); a.box(X0 + dx * 1.7, -0.3, Z0 + dy * 1.7, dx ? 0.14 : C, 0.33, dx ? C : 0.14, EARTH, 0xd8b890, { gain: 1 }); } });
            [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]].forEach(([ax, ay, dx, dy]) => { if (q(u - dx, v) || q(u, v - dy)) return; const X = (u + ax) * C, Z = (v + ay - 0.5) * C, pts = [[X, Z]];
            for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI / 2; pts.push([X + dx * R * (1 - Math.sin(t)), Z + dy * R * (1 - Math.cos(t))]); } a.poly(pts, -L, L + 0.03, MUD, 0xa86040, { gain: 1, keyTop: MUD, tintTop: 0xf0c098 }); }); }
        for (let u = -4; u < 5; u++) for (let v = -4; v < 6; v++) if (q(u, v) + q(u - 1, v) + q(u, v - 1) + q(u - 1, v - 1) === 3) a.cyl(u * C, -L, (v - 0.5) * C, 1.8, L + 0.03, MUD, 0xa86040, { gain: 1, seg: 20, keyTop: MUD, tintTop: 0xf0c098 });   // a corner of ground that pokes into the pit: rounded, and it hides the ground's lean there
        for (let k = 0; k < 9; k++) { const t = k * 2.4 + i, r = 2 + (k % 4) * 1.9; a.cyl(-s * Math.abs(Math.cos(t)) * r - s * 1.2, -L + 0.01, Math.sin(t) * r, 0.5 + (k % 3) * 0.35, 0.05, MUD, 0x8a4c30, { seg: 12, gain: 1 }); } }));
    [[-1.6, 5.4, 'wheelbarrow', 40], [-1.2, 7.8, 'wooden_bucket', 0], [-2.1, 6.8, 'hw_shovel', 20], [14.6, 7.6, 'wheelbarrow', 220], [14.2, 5.2, 'wooden_bucket', 0], [15.1, 6.2, 'pickaxe', 200]].forEach(([x, y, k, f]) => B(k, x, y, { y: -L, floor: true, face: f }));

    /* ── round the board: the tower and its gate, the two great kilns, the brickyard, the workers' town ── */
    P('babel_tower', TU, TV, { y: -2, sunk: true, face: 45 }); P('babel_crown', TU, TV, { y: 128, sunk: true, face: 45 }); P('babel_clouds', TU, TV, { y: 100, sunk: true, face: 45 });
    P('babel_kiln', 21.5, 38.5, { face: 20, floor: true }); P('babel_kiln', 38.5, 21.5, { face: 65, floor: true });
    [[28.5, 25.5], [25.5, 28.5]].forEach(q => P('brazier', q[0], q[1])); [[46, 43], [43, 46], [50, 47], [47, 50]].forEach(q => P('brazier', q[0], q[1]));
    [[28, 48.5, 90], [33, 50.5, 0], [23.5, 47, 30], [37.5, 48, 0], [28.5, 53, 75]].forEach(q => P('babel_brick_stack', q[0], q[1], { face: q[2] })); P('babel_crane', 33, 46.2, { face: 200 }); P('hand_cart', 24, 44, { face: 70 }); P('wheelbarrow', 30.5, 46, { face: 150 });
    look('drying', gx(39), gz(53), a => { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i * 5 + j * 3) % 11) a.box(-5.8 + i * 1.45, 0, -4.6 + j * 1.15, 0.85, 0.13, 0.5, MUD, (i + j) % 3 ? 0xd89870 : 0xb87850); });
    [['row', 50, 24, 215], ['small', 47.2, 28.4, 260], ['stair', 53.5, 29, 250], ['yard', 50.2, 33.5, 275], ['small', 55.5, 36, 285], ['stair', 50.6, 39.5, 290], ['row', 55.5, 42, 300], ['small', 45, 24.5, 215], ['yard', 56, 24, 230]].forEach(([k, u, v, f]) => P('babel_house_' + k + '_shut', u, v, { face: f, floor: true }));
    [[46.8, 31.8, 270], [47.2, 36.8, 280], [46.4, 41, 300]].forEach(q => P('market_stall', q[0], q[1], { face: q[2] })); [['woven_baskets', 47.6, 32.9], ['greek_amphora', 47.2, 30.8], ['stone_urn', 48, 38], ['meshy_burlap_sack', 47.2, 40], ['greek_amphora', 47.6, 37.7]].forEach((q, i) => P(q[0], q[1], q[2], { face: i * 70 })); P('hay_cart', 45.6, 28, { face: 200 });
    P('campfire', 45.4, 39); P('ancient_well', 24.6, 32.4, { h: 1.6 });
    const tree = (u, v, h) => F.push({ k: 'tree', x: gx(u), z: gz(v), kind: 'palm', h, r: 0.8 });
    [[31, 25], [25, 31], [46.5, 46], [49, 43.8], [44, 49.4], [52, 50], [50, 53], [27.5, 43.6], [20, 45.5], [18, 51], [24, 56], [32, 57], [44, 56], [57, 48], [57.5, 33], [44, 20], [52, 19.5], [45, 14], [54, 13], [36, 14.5], [40, 8], [50, 6], [14, 36], [8, 40], [13, 46], [6, 50], [10, 56], [58, 56], [58, 8], [36, 4], [4, 34], [57, 18]].forEach((q, i) => tree(q[0], q[1], 6 + (i * 5 % 7) * 0.35));

    /* ── the ground's sheets: sand; the road and the tower's ring in the zone's stone; trodden clay by the pits, brick dust by the kilns ── */
    const PAL = ['desert', 'cobblestone', 'hz_wall_12', 'hz_wall_04', 'grass_2'], paint = new Uint8Array(4 * W * D), n = (x, z) => Math.sin(x * 0.9 + 1.7) * Math.cos(z * 0.7) + 0.6 * Math.sin(x * 0.33 - z * 0.45);
    for (let j = 0; j < 2 * D; j++) for (let i = 0; i < 2 * W; i++) { const u = (i + 0.5) / 2, v = (j + 0.5) / 2, x = u - BU, y = v - BV, t = Math.hypot(u - TU, v - TV), w = n(u, v), near = (q, r) => Math.hypot(x - q[0], y - q[1]) < r + 0.35 * w; let c = 0;
        if (near([0, 6.5], 3.9) || near([N, 6.5], 3.9)) c = 2; else if (near([6.5, 1.5], 2.5) || near([6.5, 11.5], 2.5) || near([-8.5, 8.5], 4.6) || near([8.5, -8.5], 4.6)) c = 3; else if (t < 17 + 0.5 * w) c = 1;
        else if (u > 45.5 + w && u < 48.5 + w && v > 23 && v < 43 || y > 15 && w > 0.4 && v < 55) c = 2; else if (t > 26 && w > 1.05 && (u < 24 || v < 24 || u > 48 || v > 48)) c = 4;
        if (Math.abs(u - v) < 1.9 && u > 20 && u < 53 || near([6.5, 6.5], 3.6)) c = 1; if (pit(Math.floor(u), Math.floor(v))) c = 3; paint[j * 2 * W + i] = c + 1; }
    const slope = Buffer.alloc(W * D * 8); for (let k = 0; k < W * D; k++) for (let q = 0; q < 4; q++) slope.writeInt16LE(Math.round(H[k] * 100), k * 8 + q * 2);
    const b64 = u => Buffer.from(u).toString('base64');
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, floor: 'desert', openLight: 1.15, plate: { x: 0, z: r2(-HZ), y: 5 }, lights: [] });
    if (shell.atmos && shell.atmos.zones) shell.atmos.zones = [{ kind: 'dust', color: 0xe8c898, n: 60, x0: gx(18), z0: gz(18), x1: gx(56), z1: gz(56) }];
    return { label: 'TOWER OF BABEL', sub: 'THE PVP BOARD · THE KILN YARD BEFORE THE GATE', kind: 'box', noWalkers: true, of: { room: from, x: r2(63 - gx(TU)), z: r2(-105 - gz(TV)) }, typology: 'grid', shell,   // 63, -105 = the tower's middle in the story room: the two towers stand on one spot of the world
        terrain: { res: 1.75, floor: 'desert', cliff: 'hz_wall_04', path: 'hz_wall_12', noise: { amp: 0, scale: 9 }, backdrop: false,
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: true, low: b64(low), d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: b64(out), top: b64(top) },
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-HX + C / 4), z0: r2(-HZ + C / 4), nx: 2 * W, nz: 2 * D, d: b64(paint) },
            gen: { kind: 'plan', look: 'trees', seed: 7, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['palm'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: bx(1.5), z: bz(11.5), face: 0 }, placed: true,
        battle: { x: MX, z: MZ } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Tower of Babel', site: 'prebuilt_babel', whole };
