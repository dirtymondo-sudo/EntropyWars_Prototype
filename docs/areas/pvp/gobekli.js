/* THE PVP MAP OF GÖBEKLI TEPE (2026-12-25): the Four Enclosures on the tell, 13 x 13 with the teams in opposite corners. Not a cut (the story rings stand 28 m apart, one
   ring to a board): the whole room is laid here from the story area's own pieces (`whole`, bake-pvp-map.js); sky, clock, far mountains, Babel on the horizon and the zone's
   sheets come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/gobekli.js
   Notes: docs/notes/areas-complexes.md "GÖBEKLI TEPE, THE PVP MAP". */
'use strict';
const id = 'pvp_gobekli', from = 'site_prebuilt_gobekli_ow_line', AT = { x: -190.75, z: -5.25 };   // where the room's middle stands in the story room (the tell's top)
/* THE BOARD, north at the top: v = an enclosure's floor, one level down · P = a T-pillar (solid) · F = the fallen pillar (solid, two squares) · 1 = one level up.
   Two wide rings run on past the north-west and south-east corners, two small ones have their way in from the crest (the 2-square stair). The same turned half round. */
const BOARD = [
    'vvvvP........',
    'Pvvvv.PvvP...',
    'vvvPv.vvvv...',
    'vvvvv.vvvv.F.',
    'PvvvP.P..P.F1',
    '...P11111P..1',
    '1..1111111..1',
    '1..P11111P...',
    '1F.P..P.PvvvP',
    '.F.vvvv.vvvvv',
    '...vvvv.vPvvv',
    '...PvvP.vvvvP',
    '........Pvvvv'];
const RINGS = [{ x: 2, y: 2, R: 3, o: 1 }, { x: 8, y: 3, R: 2, o: 0.5 }];   // a ring's middle, half width and where its corners' curves turn, in board squares; each has its twin

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, BU = 24, W = 61, HX = W * C / 2, r2 = v => Math.round(v * 100) / 100, F = [], props = [], ARCH = [];
    const X = b => r2((b - 6.5) * C), tw = (x, y, s) => s > 0 ? [x, y] : [N - x, N - y], at = (x, y) => (BOARD[y] || '')[x];
    const STONE = 'hz_brick_09', EARTH = 'hz_wall_12', ROCK = 'hz_stone_05', PALE = 0xf4dcb8, CAP = 0xffecd0, DUST = 0xe8d0a8;
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const P = (key, x, y, o) => props.push(Object.assign({ key, x: X(x), z: X(y) }, o || {}));
    const look = (n, parts, o) => ARCH.push(Object.assign({ k: 'arch', id: 'pvp:gt:' + n, x: 0, z: 0, rot: 0, y: 0, cast: true, parts }, o || {}));
    const face = (x, y, tx, ty) => Math.round(Math.atan2(tx - x, -(ty - y)) * 180 / Math.PI + 360) % 360;   // a heading, 0 north, 90 east
    /* ── the land: board squares are whole and level; round them the tell climbs to the north-west, falls off to the south-east ── */
    const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
    const hill = (x, y) => { const dx = Math.max(-1.6 - x, 0, x - 14.6), dy = Math.max(-1.6 - y, 0, y - 14.6), d = Math.hypot(dx, dy); if (!d) return 0; const px = x - 6.5, py = y - 6.5, t = -(px + py) / Math.SQRT2 / Math.hypot(px, py);
        const lane = x > 13 ? smooth((Math.abs(y - 6.5) - 3.5) / 3) : 1, bump = 0.35 * Math.sin(x * 0.7 + 1.3) * Math.cos(y * 0.6) * smooth(d / 4);
        return ((t > 0 ? 8.5 * Math.pow(t, 0.8) * smooth(d / 9) : -2.4 * Math.pow(-t, 0.8) * smooth(d / 7)) + bump) * lane; };
    const TRENCH = [[17, 9, 21, 11], [4, 17, 8, 19]], TERR = [[12, 4, 16, 7], [-3, 6, 1, 9]], inR = (q, x, y) => x >= q[0] && x < q[2] && y >= q[1] && y < q[3];
    const pit = (x, y) => [1, -1].some(s => { const [px, py] = tw(x + 0.5, y + 0.5, s); return RINGS.some(r => Math.abs(px - r.x) < r.R && Math.abs(py - r.y) < r.R) && at(...(s > 0 ? [x, y] : [12 - x, 12 - y])) !== '.'; });
    const slope = Buffer.alloc(W * W * 8), low = new Uint8Array(W * W), out = new Uint8Array(W * W).fill(3), tall = new Uint8Array(W * W), clear = new Uint8Array(W * W), PAL = ['hz_wall_12', 'desert', 'dirt_2', 'grass_2', 'hz_wall_06'], paint = new Uint8Array(4 * W * W);
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) { const x = u - BU, y = v - BU, i = v * W + u, c = at(x, y); let h = [[0, 0], [1, 0], [0, 1], [1, 1]].map(q => hill(x + q[0], y + q[1]));
        const flat = l => { h = [l, l, l, l]; }, tr = TRENCH.find(q => inR(q, x, y));
        if (pit(x, y)) flat(-L); else if (TERR.some(q => inR(q, x, y))) { flat(L); low[i] = 1; } else if (y >= 5 && y < 8 && x >= 3 && x < 10) { flat(c === 'P' ? 0 : L); low[i] = 1; } else if (tr) flat(Math.min(...[0, 1, 2, 3].map(k => hill(tr[k & 1 ? 2 : 0], tr[k & 2 ? 3 : 1]))) - 1.3); else if (c) { flat(0); if ((y === 8 && (x === 4 || x === 5)) || (y === 4 && (x === 7 || x === 8))) low[i] = 3; }   // the ring stairs' landings: the stone draws them
        h.forEach((q, k) => slope.writeInt16LE(Math.round(q * 100), i * 8 + k * 2)); if (x > -4 && x < 17 && y > -4 && y < 17) clear[i] = 1; if (c) { out[i] = c === 'P' || c === 'F' ? 3 : 0; tall[i] = c === 'P' ? 16 : c === 'F' ? 8 : 0; } }
    for (let j = 0; j < 2 * W; j++) for (let i = 0; i < 2 * W; i++) { const x = (i + 0.5) / 2 - BU, y = (j + 0.5) / 2 - BU, d = Math.hypot(x - 6.5, y - 6.5), n = Math.sin(x * 0.55 + 2 * Math.sin(y * 0.31)) + Math.cos(y * 0.6 - x * 0.2); let c = 0;
        if (pit(Math.floor(x), Math.floor(y))) c = 1; else if (d > 21 + n * 1.6) c = 3; else if (d > 10.5 + n) c = n > 0.8 ? 1 : n < -0.3 ? 4 : 0; paint[j * 2 * W + i] = c + 1; }
    /* ── the lines: a square with round corners, walked as points with the way out of it ── */
    const round = (cx, cy, ax, ay, r, n) => { const P4 = []; [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a0]) => { for (let i = 0; i <= n; i++) { const a = (a0 + 90 * i / n) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); P4.push([X(cx + sx * (ax - r) + c * r), X(cy + sy * (ay - r) + s * r), r2(c), r2(s)]); } }); return P4; };
    const corner = (cx, cy, sx, sy, R, r, y, key, tint) => { const a0 = Math.atan2(sy, sx) - Math.PI / 4, e = 0.08, pts = [[X(cx + sx * R) + sx * e, X(cy + sy * R) + sy * e]]; for (let i = 0; i <= 10; i++) { const a = a0 + Math.PI / 2 * i / 10; pts.push([X(cx + sx * (R - r) + Math.cos(a) * r), X(cy + sy * (R - r) + Math.sin(a) * r)]); } const EX = X(cx + sx * R), EY = X(cy + sy * R), lip = q => Math.abs(q[0] - EX) < 0.02 ? [EX + sx * e, q[1]] : [q[0], EY + sy * e]; pts.splice(1, 0, lip(pts[1])); pts.push(lip(pts[pts.length - 1])); return { s: 'poly', p: [0, y, 0], pts, h: 0.012, sides: false, key, tint, uv: 7, gain: 1.5 }; };
    const sw = (path, prof, key, tint, x) => Object.assign({ s: 'sweep', path, closed: true, prof, key, tint, ds: true, uv: 2.6, gain: 2.1 }, x || {});
    [1, -1].forEach(s => RINGS.forEach((g, gi) => {
        const [cx, cy] = tw(g.x, g.y, s), r = g.R - g.o, line = round(cx, cy, g.R, g.R, r, 9), parts = [];
        parts.push(sw(line, [[-0.1, -L - 0.1], [-0.16, 0.1]], STONE, PALE), sw(line, [[-0.24, 0.02], [-0.24, 0.2], [0.55, 0.2], [0.62, -0.05]], STONE, CAP, { uv: 1.75 }));            // the ring wall and its coping
        parts.push(sw(line, [[-0.1, -1.3], [-0.72, -1.3], [-0.78, -L]], STONE, DUST, { uv: 1.75 }));                                                                                   // the bench round its foot
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(q => parts.push(corner(cx, cy, q[0], q[1], g.R, r, 0, EARTH, 0xffffff)));
        parts.push({ s: 'cyl', p: [X(cx), r2(-L + 0.03), X(cy)], r: r2((g.R - 0.55) * C), ri: r2((g.R - 0.72) * C), h: 0.02, seg: 48, key: EARTH, tint: 0xfff0d8, gain: 1.8 });
        const pil = (x, y, h, o) => { const [a, b] = s > 0 ? [cx + x, cy + y] : [cx - x, cy - y]; P('t_pillar', a, b, Object.assign({ h, face: face(a, b, cx, cy), y: -L, sunk: true }, o || {})); };
        if (gi === 0) { [[2.12, 2.12], [-1.5, 2.45], [2.45, -1.5], [-2.12, -2.12], [-2.5, 0.2], [0.2, -2.5]].forEach((q, i) => pil(q[0], q[1], 4 + (i % 3) * 0.2)); [-1, 1].forEach(q => pil(q * 1.5, q * 0.5, 6.2, { face: 63 })); P('hearth_fire', cx, cy + s * 0.05, { y: -L, sunk: true, h: 0.8 }); }
        else { [[1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]].forEach((q, i) => pil(q[0], q[1], 3.9 + (i % 2) * 0.25));
            const y0 = X(s > 0 ? 4 : 9), dz = s * C;                                                                                                                                         // the way in: a stone threshold, two steps down
            parts.push({ s: 'box', p: [X(cx), -L, r2(y0 + dz / 2)], size: [7.1, L + 0.05, 3.56], key: STONE, tint: CAP, gain: 2.1, uv: [2.6, 2.6] }); [[0.58, 0.55], [1.16, 1.1]].forEach(q => parts.push({ s: 'box', p: [X(cx), -L, r2(y0 - s * (0.95 - q[1] * 0.42))], size: [6.9, q[0], r2(1.9 - q[1] * 0.84)], key: STONE, tint: PALE, gain: 2, uv: [2.6, 2.6] })); }
        look('ring' + gi + (s > 0 ? 'a' : 'b'), parts);
    }));
    /* ── the crest: the middle zone's round-ended terrace, a pillar in each of its corners ── */
    { const line = round(6.5, 6.5, 3.5, 1.5, 1, 9), top = (g, y, key, tint) => ({ s: 'poly', p: [0, y, 0], pts: g.map(q => [q[0], q[1]]), h: 0.03, sides: false, key, tint, uv: 3.5, gain: 1.45 });
        const parts = [sw(line, [[0.12, -0.1], [0, L - 0.2]], STONE, PALE), sw(line, [[0.1, L - 0.24], [0.1, L + 0.02], [-0.9, L + 0.03]], STONE, CAP, { uv: 1.75 }), top(line, L, EARTH, 0xf6e2c4)];
        [[1.42, 1.3, 0xb87848], [1.2, 1.14, 0xb87848], [0.62, 0.5, 0xb87848]].forEach(q => parts.push({ s: 'cyl', p: [0, L + 0.03, 0], r: r2(q[0] * C), ri: r2(q[1] * C), h: 0.025, seg: 56, key: EARTH, tint: q[2], gain: 1.3 }));
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + Math.PI / 12, q = (r, w) => [r2(Math.cos(a) * r * C - Math.sin(a) * w), r2(Math.sin(a) * r * C + Math.cos(a) * w)]; parts.push({ s: 'poly', p: [0, L + 0.035, 0], pts: [q(0.68, -0.22), q(1.1, -0.06), q(1.1, 0.06), q(0.68, 0.22)], h: 0.02, sides: false, key: EARTH, tint: 0xb87848, gain: 1.3 }); }
        look('crest', parts); [[3.55, 5.55], [9.45, 5.55], [3.55, 7.45], [9.45, 7.45]].forEach(q => P('t_pillar', q[0], q[1], { h: 4.4, face: face(q[0], q[1], 6.5, 6.5), y: L, sunk: true })); }
    /* ── the two offering terraces at the board's sides, running on past it ── */
    [1, -1].forEach(s => { const [cx, cy] = tw(14.02, 5.5, s), line = round(cx, cy, 2, 1.48, 1.2, 9); look('terrace' + s, [sw(line, [[0.12, -1.2], [0, L - 0.2]], STONE, PALE), sw(line, [[0.1, L - 0.24], [0.1, L + 0.02], [-0.7, L + 0.03]], STONE, CAP, { uv: 1.75 }), { s: 'poly', p: [0, L, 0], pts: line.map(q => [q[0], q[1]]), h: 0.03, sides: false, key: EARTH, tint: 0xf6e2c4, uv: 3.5, gain: 1.4 }]);
        const q = (key, x, y, o) => { const [a, b] = tw(x, y, s); P(key, a, b, Object.assign({ y: L, sunk: true }, o || {})); }; q('stone_altar', 14.5, 5.5, { face: 90 }); q('brazier', 15.3, 4.6); q('brazier', 15.3, 6.4); q('stone_urn', 13.7, 4.4); q('woven_baskets', 13.6, 6.6); });
    /* ── the fallen pillar on its timbers ── */
    [1, -1].forEach(s => { const parts = [], b = (x, y, dy, w, h, d, key, tint, ry) => { const [a, c] = tw(x, y, s); parts.push({ s: 'box', p: [X(a), dy, X(c)], size: [w, h, d], key, tint, ry: ry || 0, gain: key === ROCK ? 1.15 : 1.5, uv: [3, 3], under: true }); };
        [3.3, 3.95, 4.7].forEach((y, i) => { b(11.5, y, 0, 3.1, 0.3, 0.36, 'urban:WoodGeneric1b', 0xa88058, i * 3 - 3); }); b(11.5, 3.86, 0.3, 1.75, 1.25, 3.3, ROCK, 0xf0e4d0, 3); b(11.55, 4.67, 0.3, 2.95, 1.35, 1.7, ROCK, 0xf8ecd8, -5); b(11.45, 3.2, 0.3, 1.6, 1.05, 1.0, ROCK, 0xe8dcc8, -11); look('fallen' + s, parts); });
    /* ── round the board ── */
    const G = (x, y) => r2(hill(x, y)), O = (key, x, y, o) => P(key, x, y, Object.assign({ y: G(x, y), sunk: true }, o || {}));
    O('t_pillar', -7.5, -6.5, { h: 9, face: 135 }); O('brazier', -6, -6.4); O('brazier', -7.4, -4.9); O('stone_altar', -6.1, -5.1, { face: 135 });                                          // the Sentinel on the tell's top
    [[-3.6, -4.6, 160], [1.5, -5.6, 170], [6, -4.4, 200], [10.5, -5, 185], [-5.6, 2, 100], [-5, 10.8, 80], [14.6, -5.6, 210]].forEach((q, i) => O('t_pillar', q[0], q[1], { h: 4.6, face: q[2], y: r2(G(q[0], q[1]) - 1.5 - (i % 3) * 0.5) }));   // heads of pillars nobody has dug out yet
    P('ley_gate_great', 21.5, 6.5, { y: -2.3, sunk: true, face: 0 }); [24.5, 28.5, 32.5].forEach(x => P('ley_bed', x, 6.5, { y: 0.02, sunk: true, face: 0 }));                         // the Ley Line leaves to the east, at Babel
    /* the dig and its camp, on the low side */
    { const parts = []; TRENCH.forEach(([x0, y0, x1, y1]) => { for (let x = x0; x < x1; x++) [y0, y1].forEach(y => parts.push({ s: 'box', p: [X(x + 0.5), r2(G(x + 0.5, y) - 1.1), X(y)], size: [3.3, 1.25, 0.12], key: 'urban:WoodGeneric1b', tint: 0xb08a60, gain: 1.4 })); }); look('trenches', parts); }
    [['wheelbarrow', 15.6, 10.2, 40], ['sieve_table', 15.6, 11.8, 120], ['pickaxe', 16.4, 8.6, 20], ['hw_shovel', 16.5, 11.4, 80], ['psx_wooden_crate_1', 15.3, 13.2, 10], ['cardboard_boxes', 16.1, 13.5, 60], ['canvas_tent', 18, 13.6, 300], ['canvas_tent', 20.4, 14.8, 280], ['canvas_tent', 12.8, 17.6, 10], ['canvas_tent', 10.2, 18, 350], ['campfire', 15.4, 16.4, 0], ['folding_chair', 14.6, 15.7, 130], ['folding_chair', 16.3, 15.9, 220], ['sea_chest', 17.2, 16, 30],
        ['wheelbarrow', 3.2, 16, 200], ['wooden_bucket', 8.6, 16.6, 0], ['pickaxe', 8.4, 18, 100], ['psx_wooden_crate_1', 9.2, 16.2, 30], ['sieve_table', 2.4, 17.4, 80], ['signpost', 13.8, 14.6, 200], ['ancient_well', -3.6, 14.8, 0], ['wooden_bucket', -2.7, 15, 0], ['firewood_stack', 17.6, 17.2, 60]].forEach(q => O(q[0], q[1], q[2], { face: q[3] }));
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, d = 11.5 + rnd() * 13, x = 6.5 + Math.cos(a) * d, y = 6.5 + Math.sin(a) * d; if (x > 11 && Math.abs(y - 6.5) < 5 || [...TRENCH, ...TERR].some(q => x > q[0] - 0.7 && x < q[2] + 0.7 && y > q[1] - 0.7 && y < q[3] + 0.7) || (x > 9 && y > 12.5 && d < 17)) continue; O(['rf_rock_1', 'psxg_dead_bush_1', 'rf_rock_3', 'psxg_rock_1', 'psxg_dead_bush_2', 'leafy_bush', 'rf_rock_2'][i % 7], x, y, { face: Math.round(rnd() * 360) }); }
    [[-9, 3], [3, -9], [16, -9], [-9, 15]].forEach((q, i) => O(i % 2 ? 'menhir' : 'sarsen', q[0], q[1], { face: i * 70 })); [[12, -8], [-4, 18], [19, 19]].forEach(q => O('dead_snag', q[0], q[1]));
    const KIND = ['rf_oak_4_autumn', 'fl_joshua_tree', 'tree_5', 'pine_2', 'rf_oak_4_autumn', 'tree_14', 'tree_13'];
    for (let i = 0; i < 230; i++) { const a = rnd() * 6.283, d = 18.5 + Math.sqrt(rnd()) * 17, x = 6.5 + Math.cos(a) * d, y = 6.5 + Math.sin(a) * d; if (x < -23.5 || y < -23.5 || x > 36.5 || y > 36.5 || (x > 13 && Math.abs(y - 6.5) < 5) || (Math.hypot(x + 7.5, y + 6.5) < 4.5) || (x > 8 && y > 11 && d < 22)) continue; F.push({ k: 'tree', x: X(x), z: X(y), kind: KIND[i % 7], h: r2(3 + rnd() * 2.6), r: 0.5 }); }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, floor: 'desert', plate: { x: 0, z: r2(-HX), y: 5 }, lights: [], openLight: 1.3 }); if (shell.atmos) delete shell.atmos.zones;
    const g = (d, o) => Object.assign({ nx: W, nz: W, x0: -HX, z0: -HX, C, d: Buffer.from(d).toString('base64') }, o || {}), rc = q => [X(q[0]), X(q[1]), X(q[2]), X(q[3])];
    return { label: 'GÖBEKLI TEPE', sub: 'THE PVP BOARD · THE FOUR ENCLOSURES', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 1.75, oddField: true, floor: 'desert', cliff: 'dirt_2', path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, edges: { world: true, reach: 440, ways: [{ side: 'e', at: 0 }] },
            slope: { cells: { res: C, x0: -HX, z0: -HX, nx: W, nz: W, sheer: [rc([-3.2, -1.2, 16.2, 14.2])].concat(TRENCH.map(rc)), deep: -L, low: Buffer.from(low).toString('base64'), d: slope.toString('base64') } },
            keepClear: { res: C, x0: -HX, z0: -HX, nx: W, nz: W, d: Buffer.from(clear).toString('base64') },
            fieldOut: g(out, { top: Buffer.from(tall).toString('base64') }),
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-HX + C / 4), z0: r2(-HX + C / 4), nx: 2 * W, nz: 2 * W, d: Buffer.from(paint).toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 7, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['fl_joshua_tree'] }, features: F.concat(ARCH) },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: X(11.5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Göbekli Tepe', site: 'prebuilt_gobekli', whole };
