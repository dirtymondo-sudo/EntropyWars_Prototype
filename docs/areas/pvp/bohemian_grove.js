/* THE PVP MAP OF BOHEMIAN GROVE (2026-12-25): the ground of the great fires at the lake's edge, 13 x 13 with the teams in opposite corners, the Owl on its islet
   in the lake behind. Laid whole (`whole`, bake-pvp-map.js), not cut: in the story's Ritual Ground the Fire, the Lake and the Owl stand 60 m apart. The Owl's
   shrine, the Stage, the Stones, the Tents, the Mound, the Dead Tree and the Camp House are LIFTED from that room at every bake (`lift`), so they are always
   the story's own pieces; sky, clock, sheets and flora come through `room.of`.
     node bake-pvp-map.js docs/areas/pvp/bohemian_grove.js
   Notes: docs/notes/areas-complexes.md "BOHEMIAN GROVE, THE PVP MAP". */
'use strict';
const id = 'pvp_bohemian_grove', from = 'site_prebuilt_fairy_forest_ow_ritual', AT = { x: -42, z: 45.5 };   // where the room's middle stands in the story room (for the sky's bearings)

/* . ground  w lake  1 2 levels  F great fire  S standing stone  T hooded statue  L redwood stump  X log (two squares).  Change a letter AND its half turn. */
const BOARD = [
    'wwww...S.....',
    'www..XX......',
    'ww..11...T...',
    'w..12..F...S.',
    '..12.....XX..',
    '..1......L...',
    '.T.........T.',
    '...L......1..',
    '..XX.....21..',
    '.S...F..21..w',
    '...T...11..ww',
    '......XX..www',
    '.....S...wwww'];
const TALL = { F: 1.5, S: 3.75, T: 3.25, L: 1.75, X: 2 };   // how tall each closed square stands (shots and sight)

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, W = 49, HALF = W * C / 2, PAD = (W - N) / 2, r2 = v => Math.round(v * 100) / 100;
    const at = (x, y) => (BOARD[y] || '')[x], lv = (x, y) => { const c = at(x, y); return c === '1' ? 1 : c === '2' ? 2 : 0; };
    const bx = x => r2((x - 6) * C);                                     // a board square's middle, metres (0, 0 = the board's middle)
    let seed = 20261225; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const F = [], props = [], P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    const ROCK = 'rocks_5', WD = 'urban:WoodGeneric1b', WD2 = 'urban:WoodGeneric1a', STONE = 0xd6d2c4, STONE2 = 0xbcb9aa, MOSS = 0x9fb089;
    const rock = (x, y, z, r, h, rt, seg, tint) => ({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r: r2(r), h: r2(h), r2: r2(rt), seg, key: ROCK, tint, uv: [3.5, 3.5] });
    const arch = (name, x, z, parts, y) => F.push({ k: 'arch', id: 'pvp:bg:' + name, x: r2(x), z: r2(z), rot: 0, y: y || 0, parts });

    /* ── LIFT: a place of the story room set down here. (cx, cz) = its middle there, r = how far round it, (x, z) = its place here, th = turned clockwise (degrees), y0 = the ground there ── */
    const lift = (cx, cz, r, x, z, th, y0, o) => {
        o = o || {}; const a = th * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), go = (px, pz) => { const u = px - cx, v = pz - cz; return [r2(x + u * c - v * s), r2(z + u * s + v * c)]; };
        const inn = q => o.box ? q.x >= o.box[0] && q.z >= o.box[1] && q.x <= o.box[2] && q.z <= o.box[3] : Math.hypot(q.x - cx, q.z - cz) <= r;
        src.props.forEach(p => { if (!inn(p) || (o.drop && o.drop(p))) return; const q = JSON.parse(JSON.stringify(p)), [X, Z] = go(p.x, p.z); q.x = X; q.z = Z; q.face = ((Math.round((p.face || 0) + th)) % 360 + 360) % 360; if (q.floor && q.y != null) q.y = r2(q.y - y0); delete q.hand; if (o.each) o.each(q, p); if (!o.lit || !o.lit(p)) q.noLight = true; props.push(q); });
        (o.rows || []).forEach(n => { const f = src.terrain.features.find(q => q.id === n); if (!f) throw new Error('bohemian_grove: the story room has no ' + n); const q = JSON.parse(JSON.stringify(f)), [X, Z] = go(f.x, f.z); q.x = X; q.z = Z; q.rot = (((f.rot || 0) - th) % 360 + 360) % 360; if (q.y != null) q.y = r2(q.y - y0); q.id = 'pvp:bg:' + n.split(':').pop(); if (q.parts) q.parts.forEach(t => { delete t.roof; }); F.push(q); });
    };

    /* ── THE WATER: the lake behind the north-west corner, the pool before the Stage behind the south-east one; the same curve where they cross the board ── */
    F.push({ k: 'space', x: 0, z: 0, w: 112, d: 112, round: true }, { k: 'space', x: -36, z: -36, w: 66, d: 66, round: true }, { k: 'space', x: 46, z: 46, w: 34, d: 34, round: true });
    F.push({ k: 'pool', x: -36, z: -36, r: 30, rz: 30, y: -0.12, depth: 0.35, key: 'water', bank: 0.8 });
    F.push({ k: 'pool', x: 26.4, z: 26.4, r: 16.5, rz: 16.5, y: -0.12, depth: 0.35, key: 'water', bank: 0.8 });

    /* ── THE GROUND: level (no height sheet: a `plateau` row is not read over one). THE TWO BARROWS: every raised square is a round grassed tier wider than the
          square, sloped at the rim, so a bank reads as one lobed grave mound and never as blocks; kerb stones and ferns stand along its foot ── */
    const out = new Uint8Array(W * W).fill(3), top = new Uint8Array(W * W), keep = new Uint8Array(W * W);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y + PAD) * W + x + PAD, c = at(x, y); keep[k] = 1; out[k] = TALL[c] ? 3 : 0; if (TALL[c]) top[k] = Math.round(TALL[c] * 4); }
    { const parts = []; for (const l of [1, 2]) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (lv(x, y) >= l) F.push({ k: 'plateau', x: bx(x), z: bx(y), r: l === 2 ? 2.4 : 3.0, h: r2(l * L), edge: 0.9 });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = lv(x, y); if (!a) continue; const X = bx(x), Z = bx(y), tw = y > 6;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy], i) => { const b = lv(x + dx, y + dy); if (b >= a) return; const y0 = b * L, s = tw ? -1 : 1, q = ((((tw ? 12 - x : x) * 7 + (tw ? 12 - y : y) * 13 + (tw ? i ^ 1 : i) * 5) % 5) + 5) % 5 / 5, t = (q - 0.4) * 2.2 * s, o = 2.6;
            parts.push(rock(X + dx * o + dy * t, y0 - 0.25, Z + dy * o + dx * t, 0.55 + q * 0.3, 0.9 + q * 0.8, 0.34, 5 + i % 2, q > 0.5 ? STONE : STONE2)); if (!b) { parts.push(rock(X + dx * (o + 0.2) + dy * (t - s), -0.2, Z + dy * (o + 0.2) + dx * (t - s), 0.36, 0.55, 0.22, 5, STONE2)); P('fern', X + dx * (o + 0.25) + dy * (t + s * 0.95), Z + dy * (o + 0.25) + dx * (t + s * 0.95), { face: i * 80, h: 0.8 }); } }); }
      arch('kerbs', 0, 0, parts); }

    /* ── THE CLOSED SQUARES ── */
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), X = bx(x), Z = bx(y), tw = y > 6 || (y === 6 && x > 6), f = tw ? 180 : 0, k = tw ? (N * N - 1 - (y * N + x)) : y * N + x;
        if (c === 'F') {   // a great fire: a ring of stones, a pyre of leaning logs, the fire in it
            const parts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.2832; parts.push(rock(Math.cos(a) * 1.4, -0.15, Math.sin(a) * 1.4, 0.34, 0.55 + (i % 3) * 0.1, 0.24, 5 + i % 2, i % 2 ? STONE : STONE2)); }
            arch('fire' + k + f, X, Z, parts); P('campfire', X, Z, { span: 2.4, face: f }); P('hearth_fire', X, Z, { y: 0.35, w: 2.0, h: 3.0, noSeat: true, noBlock: true, noLight: true, glow: { y: 0.9, size: 5, color: 0xff8a30 } }); P('firewood_stack', X + (tw ? -1 : 1) * 0.2, Z + (tw ? 1 : -1) * 2.35, { face: f, noLight: true, noBlock: true }); }
        if (c === 'S') { P('sarsen', X, Z, { h: 3.8, face: f + 20 + k * 40 }); arch('foot' + k + f, X, Z, [0, 1, 2, 3, 4].map(i => { const a = i * 1.31 + k, q = 1.05 + (i % 2) * 0.2; return rock(Math.cos(a) * q, -0.15, Math.sin(a) * q, 0.4, 0.5 + (i % 3) * 0.12, 0.25, 5 + i % 2, i % 2 ? STONE2 : MOSS); })); }
        if (c === 'T') { arch('plinth' + k + f, X, Z, [rock(0, -0.2, 0, 1.55, 0.6, 1.4, 9, STONE2), rock(0, 0.35, 0, 1.15, 0.6, 1.0, 8, STONE)]); P('hooded_statue', X, Z, { y: 0.93, h: 2.6, face: (Math.round(Math.atan2(-X, Z) * 180 / Math.PI) + 360) % 360 }); [-1, 1].forEach(s => P('cnd_clump_' + (s < 0 ? 4 : 5), X + s * 1.05, Z + 0.75 * (tw ? -1 : 1), { y: 0.4, noLight: true })); }
        if (c === 'L') { P('rf_oak_stump', X, Z, { h: 1.7, face: f + 30 }); P('moss_clump', X + 1.2, Z + 0.9, { face: 40 }); }
        if (c === 'X' && at(x + 1, y) === 'X') { P('fallen_redwood', X + C / 2, Z, { span: 6.7, foot: 0, face: f + (y % 2 ? 5 : -6), noBlock: true }); }
    }

    /* ── THE MIDDLE: the ritual circle inside a ring of small stones laid flat, open to walk ── */
    P('ritual_circle', 0, 0, { y: 0.03 });
    arch('ring', 0, 0, Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.2832; return rock(Math.cos(a) * 4.55, -0.02, Math.sin(a) * 4.55, 0.44 + (i % 3) * 0.05, 0.07, 0.4, 6 + i % 2, i % 2 ? STONE : STONE2); }));

    /* ── ROUND THE BOARD ── */
    /* the Owl's islet: a round of rock out of the lake, the round shrine mound, its stair toward the board */
    { const ox = -33.5, oz = -33.5, d = Math.SQRT1_2, parts = [rock(0, -1.2, 0, 11.2, 1.55, 10.4, 18, STONE2), rock(0, 0.2, 0, 5.4, 1.9, 4.9, 14, STONE)];
      for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + rnd() * 0.1, q = 10.6 + rnd() * 0.7; parts.push(rock(Math.cos(a) * q, -1.2, Math.sin(a) * q, 0.9 + rnd() * 0.7, 1.7 + rnd() * 0.8, 0.5, 5 + i % 3, [STONE, STONE2, MOSS][i % 3])); }
      for (let i = 0; i < 4; i++) { const q = 5.1 + i * 0.75; parts.push(rock(q * d, 0.1, q * d, 1.7, 1.9 - (i + 1) * 0.4, 1.6, 8, i % 2 ? STONE : STONE2)); }
      arch('islet', ox, oz, parts);
      lift(-17.5, 45.5, 10.4, ox, oz, -45, 7, { drop: p => /moth|glowcap|^fox$/.test(p.key), lit: p => p.key === 'brazier', each: q => { if (q.liftY != null) return; const near = Math.hypot(q.x - ox, q.z - oz) < 5; q.y = r2((q.y || 0) + 0.35 + (near && !(q.y > 0) ? 1.75 : 0)); q.floor = true; if (q.key === 'owl_statue') q.h = 15; } });
      P('light_glow', ox + 4.5, oz + 4.5, { y: 6, floor: true, noSeat: true, light: { color: 0xffa050, intensity: 1.3, dist: 17, y: 0 } });
      /* stepping stones from the shore to the stair */
      for (let i = 0; i < 3; i++) { const q = 12 + i * 1.2; F.push({ k: 'arch', id: 'pvp:bg:step' + i, x: r2(ox + q * d), z: r2(oz + q * d), rot: 0, y: 0, parts: [rock((i % 2 ? 0.4 : -0.4), -1, (i % 2 ? -0.4 : 0.4), 0.85, 0.95, 0.72, 8, i % 2 ? STONE2 : STONE)] }); } }
    /* the Stage over the pool, to the north-west; the Stones north; the Tents west; the Mound south; the Dead Tree east; the Camp House in the north-east wood */
    const deck = q => { if (q.y == null) q.y = 1.75; };
    lift(21, 35, 0, 44, 44, 135, 7, { box: [12, 31, 30, 42.5], rows: ['woods:G:stage'], each: (q, p) => { if (p.z < 38.4 && Math.abs(p.x - 21) < 7) deck(q); }, drop: p => /stump/.test(p.key) });
    const rc = src.props.find(p => p.key === 'ritual_circle'), dt = src.props.find(p => p.key === 'dead_snag'), tn = src.props.filter(p => p.key === 'canvas_tent').find(p => Math.hypot(p.x + 99, p.z - 45) < 14) || { x: -99, z: 45 };
    lift(rc.x, rc.z, 13, 15, -40, 20, 0, { drop: p => /moth|raven/.test(p.key) });
    lift(tn.x, tn.z, 9, -44, 12, 270, 0, { drop: p => /moth/.test(p.key) });
    lift(-99.75, 1.75, 9.5, -14, 44, 0, 8.75, { rows: ['woods:G:barrow'], drop: p => /moth/.test(p.key) }); F.push({ k: 'hill', x: -14, z: 44, r: 9, h: 2.6 });
    lift(dt.x, dt.z, 7, 42, -12, 90, 0, { drop: p => /moth|cobweb|web|doll/.test(p.key) });
    lift(-87.5, 38.5, 0, 42, -34, 45, 7, { box: [0, 0, 0, 0], rows: ['woods:G:camphouse', 'woods:G:camphouse:arch'] });
    /* lanterns and torches along the ways, benches, reeds and boats on the shores */
    [[-26, 8], [-8, 27], [26, -8], [8, -27], [-27, 27], [27, -27]].forEach(([x, z], i) => P(i > 3 ? 'cave_torch' : 'lantern_post', x, z, i > 3 ? {} : { noLight: true, face: [0, 270, 180, 90][i] }));
    [[-7.5, -28.5], [-28.5, -7], [8.5, 28], [28.5, 7.5], [-6.5, -34], [6.5, 33]].forEach(([x, z], i) => P('reeds', x, z, { h: 1.7, face: i * 70 }));
    P('rowboat', -25.2, -13.5, { y: -0.45, floor: true, face: 40 }); P('dock_boat', 25.5, 14.5, { y: -0.4, floor: true, face: 200 }); P('swan', 26, 24, { y: -0.22, floor: true, face: 300 }); P('heron', -8.5, -27.2, { face: 250 });
    [[-30, 20, 75], [20, -29, 195]].forEach(q => P('park_bench', q[0], q[1], { face: q[2] }));
    /* the old redwoods over it all, the dark spruce behind (the plan's own) */
    const tree = (x, z, kind, h, r, face) => F.push({ k: 'tree', x, z, kind, h, r, face });
    [[-56, -20, 25], [-20, -57, 26], [-51, -50, 28], [-40, 40, 24], [-58, 26, 26], [30, -52, 25], [58, -4, 25], [6, 58, 24], [58, 26, 23], [-30, 54, 26]].forEach(([x, z, h], i) => tree(x, z, 'fl_giant_redwood', h, 2.4, i * 47));

    /* ── THE SHEETS: the dark forest floor, one worn way bending corner to corner through the fire ring ── */
    const PAL = ['grass_dark_fantasy', 'dirt_2', 'rocks_5'], M = W * 4, paint = new Uint8Array(M * M), res = C / 4;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const x = (i + 0.5) * res - HALF, z = (j + 0.5) * res - HALF, r = Math.hypot(x, z), a = Math.atan2(z, x), wob = Math.sin(a * 5 + 1) * 0.6 + Math.sin(a * 11) * 0.35;
        const t = (x - z) / Math.SQRT2, off = (x + z) / Math.SQRT2 - 5.5 * Math.sin(t / 9.5), way = Math.abs(off) < 2.6 + Math.sin(t * 0.9) * 0.5;
        let c = 0; if (r < 11.2 + wob || (way && r < 62)) c = 1; if ([[-3.5 * -1, -10.5], [-3.5, 10.5]].some(q => Math.hypot(x - q[0], z - q[1]) < 3.1 + wob * 0.4)) c = 1;
        paint[j * M + i] = c + 1; }
    const b64 = u => Buffer.from(u.buffer || u, u.byteOffset || 0, u.byteLength).toString('base64'), sheet = u => ({ res: C, x0: -HALF, z0: -HALF, nx: W, nz: W, d: b64(u) });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: -HALF, y: 5 }, lights: [], openLight: 1.65 });
    shell.atmos = { kind: 'spores', zones: [{ x0: -66, z0: -66, x1: -14, z1: -14, kind: 'fireflies', n: 90 }, { x0: 14, z0: 14, x1: 60, z1: 60, kind: 'fireflies', n: 60 }, { x0: -14, z0: -16, x1: 14, z1: 16, kind: 'motes', color: 0xff9a40, n: 60, speed: 1.6 }, { x0: -42, z0: -42, x1: 42, z1: 42, kind: 'motes', color: 0xc8a8ff, n: 60 }] };
    const g0 = src.terrain.gen, terrain = { res: 0.875, oddField: true, seedOf: from, floor: src.terrain.floor, cliff: src.terrain.cliff, path: 'dirt_2', noise: { amp: 0, scale: 8 }, backdrop: false,
        keepClear: sheet(keep), fieldOut: { nx: W, nz: W, x0: -HALF, z0: -HALF, C, d: b64(out), top: b64(top) },
        paint: { pal: PAL, t: 'u8', res, x0: r2(-HALF + res / 2), z0: r2(-HALF + res / 2), nx: M, nz: M, d: b64(paint) },
        gen: { kind: 'plan', look: 'trees', seed: 36, rim: 0, forceGrow: 0, treeGap: 2.6, treeIn: 0.9, spacing: 3.4, depth: 16, maxTrees: 700, treeH: [8, 13], kinds: ['tree_55', 'tree_55', 'tree_56', 'tree_6', 'tree_55'] },
        features: F };
    return { label: 'BOHEMIAN GROVE', sub: 'THE PVP BOARD · THE GREAT FIRES BY THE LAKE', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: src.typology, shell, terrain,
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: bx(1), z: bx(11), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Bohemian Grove', site: 'prebuilt_bohemian_grove', whole, BOARD };
