/* THE PVP MAP OF THE PYRAMIDS OF GIZA (2026-12-25): the Sphinx's forecourt, 13 x 13 with the teams in opposite corners. Laid whole (`whole`, bake-pvp-map.js)
   from the story plateau's own pieces: its three pyramids, the queens' pyramids and the granite hall are read out of the story room each time, the Sphinx, columns,
   obelisks and statues are its models, the ground its sand, dirt and limestone. The places stand as in the real Giza: the Sphinx looks east over the court, Khafre
   behind it, the Great Pyramid north-west, Menkaure south-west.
     node bake-pvp-map.js docs/areas/pvp/giza.js
   Notes: docs/notes/areas-complexes.md "GIZA, THE PVP MAP". */
'use strict';
const id = 'pvp_giza', from = 'site_prebuilt_area51_ow_giza', AT = { x: -61.25, z: -29.75 };   // where the room's middle stands in the story room (sky, bearings, the land past the edge): the board falls near the story Sphinx, all desert round it

/* THE PLAN, north at the top; a change here = the same change on the square turned half round.
   . ground   1 2 levels   v the dig, one level down   O obelisk   P column   S pharaoh   F fallen column (2 squares)   B casing stones */
const BOARD = [
    '.............',
    '.vvv.P.P.....',
    '.v......FF...',
    '.v...P.......',
    '1...O...O.B..',
    '21..........1',
    '21.S.....S.12',
    '1..........12',
    '..B.O...O...1',
    '.......P...v.',
    '...FF......v.',
    '.....P.P.vvv.',
    '.............'];
const SOLID = { O: 8, P: 6.5, S: 5.5, F: 1.9, B: 2.6 };   // how tall each stands to a shot or a sight line, metres

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, W = 72, H = W * C / 2, BU = 44, BV = 42, r2 = v => Math.round(v * 100) / 100, clone = o => JSON.parse(JSON.stringify(o));
    const cx = -H + (BU + N / 2) * C, cz = -H + (BV + N / 2) * C;                       // the board's middle; everything below is laid from it, in metres
    const X = x => r2(cx + x), Z = z => r2(cz + z), q = i => (i - 6) * C, at = (x, y) => (BOARD[y] || '')[x] || '-';
    const LIME = 0xfff0cc, LIME2 = 0xf6e2b6, GRAN = 0xc88466, SHADE = 0xd8bc88, GAIN = 2.7, F = [], P = [];
    const p = (key, x, z, o) => P.push(Object.assign({ key, x: X(x), z: Z(z) }, o || {}));
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    /* an `arch` row: a.box / a.cyl / a.drift in the row's own frame */
    const look = (name, x, z, fn, o) => { const parts = [], st = (e, t) => Object.assign({ key: 'bricks_1', tint: t == null ? LIME : t, gain: GAIN, uv: [3.5, 3.5] }, e || {});
        fn({ box: (x, y, z, w, h, d, t, e) => parts.push(Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, st(e, t))), cyl: (x, y, z, r, h, t, e) => parts.push(Object.assign({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h }, st(e, t))) });
        F.push(Object.assign({ k: 'arch', id: 'pvp:giza:' + name, x: X(x), z: Z(z), rot: 0, y: 0, parts, cast: true }, o || {})); };
    const both = fn => { fn(1); fn(-1); };                                                 // the row and its half turn

    /* ── THE BOARD ── */
    /* the two terraces before and behind the court: a stepped heap of casing blocks, two levels high */
    both(s => {
        /* built of loose casing courses, block by block, each a little off its neighbour */
        look('terrace' + s, s * q(0), s * q(5.5), a => { const T3 = [LIME, LIME2, 0xf0d8a4, 0xe8cc98, 0xfff6dc];
            const block = (x, z, y) => { for (let c = 0; c < 2; c++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const g = c ? 0.05 + rnd() * 0.1 : rnd() * 0.04; a.box(s * (x + (i - 0.5) * 1.75), y + c * L / 2, s * (z + (k - 0.5) * 1.75), 1.75 - g, L / 2 + (c ? 0.02 : 0), 1.75 - (c ? 0.05 + rnd() * 0.1 : g), T3[Math.floor(rnd() * 5)], { uv: [7, 3.5] }); } };
            [[0, 4], [0, 5], [0, 6], [0, 7], [1, 5], [1, 6]].forEach(b => block(q(b[0]) - q(0), q(b[1]) - q(5.5), 0)); [5, 6].forEach(b => block(0, q(b) - q(5.5), L));
            for (let i = 0; i < 4; i++) a.box(s * (5.25 + (4 - i) * 0.17), i * 0.44, 0, (4 - i) * 0.34, 0.44, 4.2 - i * 0.2, i % 2 ? SHADE : GRAN, { uv: [1.75, 1.75] });       // the little flight at its foot
        });
    });
    /* the round court: rings and rays let into the paving */
    look('court', 0, 0, a => { const ring = (r, t, tint, y) => a.cyl(0, y || 0.02, 0, r, 0.03, tint, { ri: r2(r - t), seg: 48 });
        ring(12.9, 0.55, GRAN); ring(12.1, 0.16, SHADE); ring(5.35, 0.42, GRAN); ring(4.7, 0.14, SHADE); ring(1.5, 0.3, GRAN);
        for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8 + Math.PI / 16, r0 = 5.6, r1 = i % 2 ? 8.4 : 11.6, m = (r0 + r1) / 2; a.box(Math.cos(t) * m, 0.02, Math.sin(t) * m, r1 - r0, 0.03, 0.26, i % 2 ? SHADE : GRAN, { sides: false, ry: r2(t * 180 / Math.PI) }); }
        for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; a.box(Math.cos(t) * 3.1, 0.02, Math.sin(t) * 3.1, 2.4, 0.03, 0.2, SHADE, { sides: false, ry: r2(t * 180 / Math.PI) }); } }, { cast: false });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), u = q(x), v = q(y), one = y < 6 || (y === 6 && x < 6);
        if (c === 'O') { look('base' + x + y, u, v, a => { a.box(0, 0, 0, 3.1, 0.35, 3.1, LIME2); a.box(0, 0.35, 0, 2.5, 0.45, 2.5, GRAN, { uv: [1.75, 1.75] }); }); p('obelisk', u, v, { h: 7.4, y: 0.8, floor: true }); }
        if (c === 'P') { look('drum' + x + y, u, v, a => { a.cyl(0, 0, 0, 1.6, 0.32, LIME2, { seg: 20 }); }); p('papyrus_column', u, v, { y: 0.3, h: 6.2, floor: true, face: one ? 0 : 180 }); }
        if (c === 'S') { look('plinth' + x + y, u, v, a => { a.box(0, 0, 0, 3, 0.4, 3, LIME2); a.box(0, 0.4, 0, 2.4, 0.9, 2.4, GRAN, { uv: [1.75, 1.75] }); a.box(0, 1.3, 0, 2.6, 0.18, 2.6, LIME); }); p('pharaoh_statue', u, v, { y: 1.48, h: 4.2, floor: true, face: one ? 90 : 270 }); }
        if (c === 'F' && at(x + 1, y) === 'F') p('fallen_column', u + C / 2, v, { span: 6.7, face: one ? 6 : 186 });
        if (c === 'B') { const s = one ? 1 : -1; [[-0.8, -0.75, 0, 4], [0.85, -0.7, 0, -8], [-0.75, 0.85, 0, 12], [0.8, 0.85, 0, 2], [-0.1, -0.3, 1.02, 18]].forEach(b => p('casing_block', u + s * b[0], v + s * b[1], { y: b[2], face: b[3] + (one ? 0 : 180), span: 1.75, floor: true })); }
    }
    /* the dig's walls and what lies in it (nobody bumps into any of it) */
    both(s => { const f = s > 0 ? 0 : 180, d = (key, x, y, dx, dz, o) => p(key, s * (q(x) + dx), s * (q(y) + dz), Object.assign({ noBlock: true, face: f }, o || {}));
        look('digwalls' + s, 0, 0, a => { const T3 = [LIME, LIME2, 0xf0d8a4, 0xe8cc98];                        // an old passage laid open: lined in limestone, a granite lip round it
            for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (at(x, y) === 'v') [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([dx, dy]) => { if (at(x + dx, y + dy) === 'v') return;
                const w = (off, t, y0, h, tint, len, along) => a.box(s * (q(x) + (dx ? dx * (C / 2 - off) : along)), y0, s * (q(y) + (dy ? dy * (C / 2 - off) : along)), dx ? t : len, h, dx ? len : t, tint, { uv: [7, 3.5] });
                for (let c = 0; c < 2; c++) for (let i = 0; i < 2; i++) w(0.13, 0.26 - rnd() * 0.06, -L + c * L / 2, L / 2, T3[Math.floor(rnd() * 4)], 1.75, (i - 0.5) * 1.75);
                w(0.1, 0.5, -0.04, 0.12, GRAN, C + 0.2, 0); }); });
        d('wooden_ladder', 3, 1, 1.45, 0.2, { face: f + 90 }); d('canopic_jars', 2, 1, 0.3, -1.1, {}); d('trap_sarcophagus_lid', 1, 2, 0.1, 0.2, { face: f + 8 }); d('skull', 1, 3, 0.9, 0.7, {});
        d('pickaxe', 3, 1, -0.6, 0.9, { face: f + 50 }); });

    /* ── ROUND IT ── the Sphinx west, looking over the court (the story model, larger); its floor, its two kings, fires */
    p('sphinx', -46.5, 0, { face: 90, span: 38 });
    look('sphinxfloor', -46.5, 0, a => { a.box(0, 0, 0, 43, 0.1, 17, LIME2); both(s => { a.box(-3, 0, s * 9.3, 49, 0.9, 1.2, SHADE); a.box(-3, 0.9, s * 9.3, 49, 0.18, 1.5, LIME); }); a.box(-27.5, 0, 0, 1.2, 0.9, 19.8, SHADE); });
    both(s => { p('pharaoh_statue', -27, s * 9.4, { face: 90, h: 6 }); p('brazier', -25.4, s * 11.6, {}); p('jackal_statue', -26.2, s * 13.4, { face: 90 }); });
    /* the three pyramids and the queens' three, the story room's own rows */
    const move = (rid, x, z, dx, dz) => { const f = src.terrain.features.find(o => o.id === 'des:giza:' + rid); if (!f) throw new Error('the story room has no ' + rid); const c = clone(f); c.parts.forEach(q => { delete q.roof; });   // (a part marked `roof` is taken off in a fight: the capstones stay on)
        F.push(Object.assign(c, { id: 'pvp:giza:' + rid, x: r2(X(x) - (dx || 0)), z: r2(Z(z) - (dz || 0)) })); };
    move('great', -86, -104); move('khafre', -122, -20); move('menkaure', -124, 48); move('queen62', -104, 62); move('queen65', -92, 66); move('queen68', -80, 70);
    move('hall', 3, -41, 33.25, 8.75); p('stone_altar', 3, -41, { face: 0 }); p('golden_idol', 3, -41, { y: 0.96 }); p('tripod_bowl', 0.2, -38.5, { noLight: true }); p('tripod_bowl', 5.8, -38.5, { noLight: true });
    /* the processional way goes on east between columns to the palms; more of the avenue north */
    both(s => { [31, 40, 49].forEach((x, i) => { look('ped' + s + i, x, s * 8.6, a => a.cyl(0, 0, 0, 1.4, 0.3, LIME2, { seg: 18 })); p('papyrus_column', x, s * 8.6, { y: 0.28, h: 6.2 - (i === 1 && s > 0 ? 0 : 0), floor: true }); }); });
    [[-12, -31], [18, -31]].forEach(b => p('obelisk', b[0], b[1], { h: 10 })); [[-17, -29], [22.5, -28.5]].forEach(b => p('brazier', b[0], b[1], {}));
    /* THE OASIS, south-east, where team 2 looks: the pool, palms, reeds, the carpet camp, camels */
    F.push({ k: 'pool', x: X(36), z: Z(42), r: 9.5, rz: 7, y: -0.25, depth: 1.0, key: 'water', bank: 1.6 });
    [[24, 36, 5], [27, 50, 5.6], [34, 32, 6], [44, 33, 5.2], [48, 42, 6.2], [46, 51, 5.4], [36, 53, 5], [21, 44, 4.6], [30, 31, 4.4], [52, 34, 5], [44, 18, 5.4], [57, 14, 5.8], [58, -14, 5.2], [46, -17, 5.6], [36, -20, 4.8]].forEach(t => F.push({ k: 'tree', x: X(t[0]), z: Z(t[1]), kind: 'palm', h: t[2], r: 1.3 }));
    [[27, 39], [30, 48.5], [43, 47.6], [45, 38], [36, 34.8], [40, 49.4]].forEach((t, i) => p('reeds', t[0], t[1], { face: i * 70 }));
    p('fortune_teller_tent', 14, 40, { face: 20 }); p('psx_carpet_mp_1', 14, 34.5, { face: 20, y: 0.02 }); p('rug_round', 8.5, 38, { y: 0.02 }); p('meshy_campfire_ring', 9, 33.6, { noLight: true }); p('camel', 4, 39, { face: 60 }); p('camel', 0.5, 35, { face: 130 }); p('ancient_well', 22, 31, {}); p('market_stall', 30, 23.5, { face: 300 }); p('woven_baskets', 27.4, 25, {}); p('greek_amphora', 28.4, 26.4, {}); p('flamingo', 31, 44, { face: 120 }); p('flamingo', 39.5, 38, { face: 300 }); p('rowboat', 26.4, 44.4, { face: 30 });
    /* THE DIG CAMP, south-west */
    p('canvas_tent', -30, 32, { face: 40 }); p('canvas_tent', -38, 27, { face: 75 }); p('campfire', -31, 25.5, {}); p('map_table', -25.4, 30, { face: 20 }); p('folding_chair', -26.6, 32, { face: 200 }); p('sieve_table', -22, 34, { face: 80 }); p('wheelbarrow', -20.6, 28.6, { face: 140 }); p('hand_cart', -35.5, 35.5, { face: 10 }); p('psx_wooden_crate_2', -27.6, 27.4, { face: 12 }); p('psx_wooden_crate_3', -28.8, 28, { face: 50 }); p('sarcophagus', -17.6, 32.6, { face: 70 }); p('rope_coils', -23.6, 31.6, {}); p('film_camera', -19, 26.6, { face: 200 });
    /* dunes south and north-east (a `ridge` / `hill` adds to the ground), what they half cover */
    const dune = (pts, h, w) => F.push({ k: 'ridge', pts: pts.map(b => [X(b[0]), Z(b[1])]), h, w });
    dune([[-60, 40], [-48, 46], [-34, 49], [-18, 48], [-6, 53]], 4.6, 20); dune([[-4, 60], [12, 58], [30, 63]], 4, 16); dune([[16, -62], [32, -56], [48, -48], [58, -38]], 5, 22); dune([[-30, -52], [-20, -60], [-6, -64]], 3.2, 15);
    F.push({ k: 'hill', x: X(-64), z: Z(-34), r: 13, rz: 9, h: 3.2 });
    p('meshy_giant_foot', -9, 45, { face: 40, y: -0.45 }); p('dinosaur_skeleton', 38, -40, { face: 200, y: -0.35 }); p('obelisk', 26, -46, { h: 4, face: 30, y: -0.4 }); p('rowboat', 16, -48, { face: 70, y: -0.25 }); p('skull_pile', 30, -34, {}); p('vulture', -21, 40, { face: 200 }); p('cairn', 52, -30, {});
    [[-26.4, -17.6], [-28.6, -18.8], [-27.2, -20.4], [26.8, 15.2], [28.8, 16.6], [-47, -56], [-43.6, -58], [-49.4, -59], [-90, -2], [-93, 3]].forEach((b, i) => p('casing_block', b[0], b[1], { face: (i * 77) % 360, span: 1.4 + (i % 3) * 0.4 }));
    [['wdes_rock_2', -62, -44, 20], ['wdes_rock_1', -34, -33, 80], ['wdes_rock_1', 34, -27, 10], ['wdes_rock_2', 60, -4, 130], ['wdes_rock_3', 25.6, -18.6, 0], ['wdes_bush_2', -30, 18, 0], ['wdes_bush_3', 26, 9.6, 40], ['wdes_bush_2', -14, 27.6, 80], ['wdes_bush_4', 12, -28, 0], ['wdes_bush_3', -38, -17, 0], ['wdes_bush_1', 32, 5, 0], ['psxg_dead_bush_1', -28, -31, 0]].forEach(b => p(b[0], b[1], b[2], { face: b[3] }));
    p('fallen_column', 38, 14.6, { face: 35 }); p('fallen_column', -12, -36, { face: 120 }); p('cat', -24.6, 7.2, { face: 80 }); p('cat_statue', -24.6, -7, { face: 90 }); p('greek_amphora', -25.2, 8.6, {});

    /* ── the ground: sand, worn limestone (the way from the Sphinx to the east, the round court), dirt where people dig and walk ── */
    const PAL = ['calm_sandstone'], G = 2 * W, paint = Buffer.alloc(G * G), hash = (i, j) => { const t = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return t - Math.floor(t); };
    const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, s = t => t * t * (3 - 2 * t), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return (a + (b - a) * s(f)) * (1 - s(g)) + (c + (d - c) * s(f)) * s(g); };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = -H + (i + 0.5) * C / 2 - cx, z = -H + (j + 0.5) * C / 2 - cz, n = noise(x / 5 + 40, z / 5 + 40), r = Math.hypot(x, z); let c = 0;
        const bx = Math.floor(x / C + N / 2), by = Math.floor(z / C + N / 2); if (at(bx, by) === 'v') c = 1;                                // the dig: down to the old paving
        if (x > -30 && x < 62 && Math.abs(z) < 5.4 + n * 4 && n < 0.86) c = 1;
        if (r < 13.4 || (x > -72 && x <= -30 && Math.abs(z) < 9)) c = 1;
        paint[j * G + i] = c; }
    const out = Buffer.alloc(W * W, 3), tall = Buffer.alloc(W * W), clear = Buffer.alloc(W * W, 1);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (BV + y) * W + BU + x, h = SOLID[at(x, y)]; out[k] = h ? 3 : 0; if (h) tall[k] = Math.round(h * 4); }
    /* the levels: one sheet of squares with straight sides (each square's four corners, centimetres) */
    const low = Buffer.alloc(W * W), lift = Buffer.alloc(W * W * 8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), h = c === '1' ? L : c === '2' ? 2 * L : c === 'v' ? -L : 0; if (!h) continue; const k = (BV + y) * W + BU + x; low[k] = 1; for (let v = 0; v < 4; v++) lift.writeInt16LE(Math.round(h * 100), k * 8 + v * 2); }
    const grid = (d, o) => Object.assign({ res: C, x0: -H, z0: -H, nx: W, nz: W, d: d.toString('base64') }, o || {});
    const shell = Object.assign(clone(src.shell), { w: W * C, d: W * C, lights: [], plate: { x: X(0), z: r2(-H), y: 5 } }); shell.atmos = Object.assign({}, shell.atmos, { zones: [{ kind: 'dust', color: 0xe8d0a0, n: 160, speed: 0.8, wind: 1.4, x0: X(-60), z0: Z(-50), x1: X(50), z1: Z(50) }] });
    const edges = clone(src.terrain.edges || {}); ['ways', 'roads', 'views'].forEach(k => delete edges[k]);
    return { label: 'PYRAMIDS OF GIZA', sub: 'THE PVP BOARD · THE SPHINX’S FORECOURT', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: src.typology || 'grid', shell,
        terrain: { res: 1.75, floor: 'desert', cliff: src.terrain.cliff, path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, slope: { cells: grid(lift, { sheer: true, low: low.toString('base64') }) }, seedOf: from, edges, keepClear: grid(clear),
            fieldOut: { nx: W, nz: W, x0: -H, z0: -H, C, d: out.toString('base64'), top: tall.toString('base64') },
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-H + C / 4), z0: r2(-H + C / 4), nx: G, nz: G, d: paint.toString('base64') }, features: F },
        doors: [], counters: [], props: P, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(q(1)), z: Z(q(11)), face: 0 }, placed: true, battle: { x: r2(cx), z: r2(cz) } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Pyramids of Giza', site: 'prebuilt_giza', whole };
