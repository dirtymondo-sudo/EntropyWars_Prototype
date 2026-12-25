/* docs/areas/pvp/hollow_earth.js: HOLLOW EARTH, the Nesting Ground (13 x 13, corner starts), on two levels: each team on a jungle terrace, a river between them,
   the old nest an island in the middle. Behind it the Great Fall and the Inner Sun over their lake; downstream the giant's ribs.
   Laid whole (`whole`, bake-pvp-map.js), not cut: the story chamber is 8 squares wide and its rock would be the board's own square.
     node bake-pvp-map.js docs/areas/pvp/hollow_earth.js        Notes: docs/notes/areas-complexes.md "HOLLOW EARTH, THE PVP MAP" */
'use strict';
const C = 3.5, L = 1.75, S = 13, PAD = 22, N = S + 2 * PAD, HALF = N * C / 2, r2 = v => Math.round(v * 100) / 100;

/* THE PLAN, north at the top, the same turned half round: . the valley  w the river (waded)  1 2 levels up  (solid:) n a nest  N a nest up on a terrace  r a boulder  l a fallen log  b the bones / the hollow trunk */
const BOARD = [
    '.ww.bb11N1111',
    '.ww...1111111',
    '.www.ll.11111',
    'r..ww.r.12211',
    '....www..1211',
    '....w111..11N',
    '....w111w....',
    'N11..111w....',
    '1121..www....',
    '11221.r.ww..r',
    '11111.ll.www.',
    '1111111...ww.',
    '1111N11bb.ww.'];
const TALL = { N: 1.5, r: 2.25, l: 1.5, b: 2.25 };          // how tall a solid square stands to a shot or a sight line, metres
const REACH = [[-5, -9, -4, -7], [-9, -9, -4, -8], [4, 7, 5, 11], [4, 10, 12, 11], [11, 10, 12, 18], [11, 17, 20, 18], [19, 17, 20, 28]];      // the river off the board: squares from the middle, two wide, from the lake to the south-east
const SUN = { s: -16.5, t: -5.5, r: 6.2, y: 14 }, LAKE = { s: -17, t: 0, r: 8 }, FALL_T = 2.6;      // squares along / across the river

function whole(src) {
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const wob = (a, k) => Math.sin(a * 0.61 + k) * 0.6 + Math.sin(a * 0.27 + k * 2.3) * 0.9 + Math.sin(a * 1.13 + k * 0.7) * 0.25, sm = q => { q = Math.max(0, Math.min(1, q)); return q * q * (3 - 2 * q); };
    const F = [], props = [], st = (u, v) => [(u + v) / Math.SQRT2, (u - v) / Math.SQRT2], uv = (s, t) => [(s + t) / Math.SQRT2, (s - t) / Math.SQRT2];   // s = down the river (south-east), t = across it (north-east); 0,0 = the board's middle
    const at = (c, r) => (BOARD[r] || '')[c], on = (i, j) => i >= PAD && j >= PAD && i < PAD + S && j < PAD + S, ch = (i, j) => on(i, j) ? at(i - PAD, j - PAD) : null;
    const lev = q => q === '1' || q === 'N' ? 1 : q === '2' ? 2 : 0, mid = (N - 1) / 2;
    /* ── the river and the lake off the board ── */
    const lakeD = (s, t) => Math.hypot((s - LAKE.s) * 1.05, t * 0.82) + wob(Math.atan2(t, s - LAKE.s) * 5, 1) * 0.5;
    const isW = (i, j) => { if (i < 0 || j < 0 || i >= N || j >= N) return false; const c = ch(i, j); if (c != null) return c === 'w'; const [s, t] = st(i - mid, j - mid); return lakeD(s, t) < LAKE.r || REACH.some(q => i - mid >= q[0] && j - mid >= q[1] && i - mid <= q[2] && j - mid <= q[3]); };
    /* ── the ground, metres, at any point ── */
    const terr = (s, t) => { const w = 4.35 + wob(s, t > 0 ? 0 : 3) * 0.55 + (s < -9 ? sm((-9 - s) / 5) * 5.5 : 0); return Math.abs(t) - w; };
    const cliff = (s, t) => { const d = lakeD(s, t) - 9.2; return sm((-11 - s) / 9) * (15 * sm(d / 1.3) + 12 * sm((d - 2.6 - wob(t, 5) * 0.5) / 1.4)); };
    const hill = (s, t) => { const a = Math.abs(t); return 7 * sm((a - 13 - wob(s, 2)) / 8) + 9 * sm((a - 22) / 7) + 6 * sm((s - 24) / 10) * sm((a - 4) / 4); };
    const flat = (i, j) => Math.max(Math.abs(i - mid), Math.abs(j - mid)) < 9.4;      // near the board the ground keeps to whole squares, like the board itself
    const land = (u, v, sq) => { const [s, t] = st(u, v), k = terr(s, t); return (sq ? (k > 0 ? L : 0) : L * sm(k / 1.1 + 0.5)) + hill(s, t) + cliff(s, t); };
    const H = [], out = Buffer.alloc(N * N), top = Buffer.alloc(N * N), slope = Buffer.alloc(N * N * 8);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = ch(i, j), q = []; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) q.push(isW(i, j) ? -0.62 : c != null ? lev(c) * L : flat(i, j) ? land(i - mid, j - mid, true) : land(i - mid - 0.5 + a, j - mid - 0.5 + b, false));
        H.push(q); q.forEach((h, k) => slope.writeInt16LE(Math.round(h * 100), (j * N + i) * 8 + k * 2)); if (c != null && TALL[c]) { out[j * N + i] = 3; top[j * N + i] = Math.round(TALL[c] * 4); } }
    const hAt = (i, j) => H[j * N + i] ? H[j * N + i].reduce((a, b) => a + b) / 4 : 0, steep = (i, j) => { const q = H[j * N + i]; return Math.max(...q) - Math.min(...q); };
    /* the water: one row, its squares in runs */
    { const rects = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (isW(i, j)) { let e = i; while (isW(e + 1, j)) e++; rects.push([r2(i * C - HALF), r2(j * C - HALF), r2((e + 1) * C - HALF), r2((j + 1) * C - HALF)]); i = e; }
      F.push({ k: 'stream', key: 'water', pts: [[-30, -30], [30, 30]], w: C, y: -0.12, absY: true, depth: 0.5, bank: 0, rects }); }
    const X = u => r2(u * C), P = (key, u, v, o) => props.push(Object.assign({ key, x: X(u), z: X(v) }, o || {})), PS = (key, s, t, o) => { const [u, v] = uv(s, t); P(key, u, v, o); };
    /* ── the great fall, two leaps down the cliff into the lake ── */
    { const [u, v] = uv(-26.6, FALL_T); F.push({ k: 'fall', key: 'water', x: X(u), z: X(v), face: 135, w: 12, y0: 26.5, y1: -0.12, out: 4 }); const [a, b] = uv(-26.9, FALL_T + 0.6); F.push({ k: 'fall', key: 'water', x: X(a), z: X(b), face: 135, w: 6, y0: 27, y1: 13, out: 3 }); }
    /* ── the inner sun on its spire ── */
    { const [u, v] = uv(SUN.s, SUN.t), y = SUN.y, rock = { key: 'hz_stone_06', tint: 0xe8e0d0, uv: 3 };
      F.push({ k: 'arch', id: 'pvp:he:sun', x: X(u), z: X(v), rot: 0, base: -0.6, y: -0.6, parts: [Object.assign({ s: 'dome', p: [0, 0, 0], r: 4.2, h: 2.2, seg: 12, rings: 3 }, rock), Object.assign({ s: 'cyl', p: [0, 0, 0], r: 1.8, r2: 0.5, h: y - SUN.r + 0.6, seg: 10 }, rock),
          { s: 'dome', p: [0, y, 0], r: SUN.r, h: SUN.r, seg: 28, rings: 10, tint: 0xffb648, glow: 0.75, ds: true }, { s: 'dome', p: [0, y, 0], r: SUN.r, h: -SUN.r, seg: 28, rings: 10, tint: 0xff9c34, glow: 0.75, ds: true }] }); }
    /* ── the board's own things (each with its twin) ── */
    const two = (key, c, r, o, o2) => { const q = Object.assign({}, o || {}), f = +q.face || 0, dx = q.dx || 0, dz = q.dz || 0; delete q.dx; delete q.dz; P(key, c - 6 + dx, r - 6 + dz, Object.assign({}, q, { face: f })); P(o2 || key, 6 - c - dx, 6 - r - dz, Object.assign({}, q, { face: (f + 180) % 360 })); };
    BOARD.forEach((row, r) => [...row].forEach((c, x) => { if (r * 13 + x > 84) return;
        if (c === 'N') two('dino_nest', x, r, { span: 3.5, face: x * 40 });
        if (c === 'r') { two('rf_rock_' + (1 + x % 4), x, r, { span: 3.4, face: x * 70 }); } }));
    two('fallen_log', 5.5, 2, { span: 6.8, face: 8 }); 
    two('dinosaur_skeleton', 4.5, 0, { face: 90, span: 6.8, y: -0.5, sunk: true });
    /* the old nest: logs and branches laid round the island's edge, never on a square's middle */
    for (let k = 0; k < 26; k++) { const a = (k % 13) * Math.PI * 2 / 13 + (k > 12 ? 0.24 : 0), R0 = k > 12 ? 1.36 : 1.47; P('fallen_log', Math.cos(a) * R0, Math.sin(a) * R0, { span: k > 12 ? 2.2 : 3.1, face: Math.round(180 - a * 180 / Math.PI + (k % 3 - 1) * 9 + 360) % 360, y: r2(L + (k > 12 ? 0.18 : -0.12)), floor: true, rect: false, foot: 0.3 }); }
    /* the terraces' feet: ferns and stones against the step, small, nobody bumps into them */
    for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) { if (r * 13 + c >= 84) continue; const z = lev(at(c, r)); if (at(c, r) === 'w') continue; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dx, dy]) => { if (lev(at(c + dx, r + dy)) <= z || rnd() < 0.3) return; for (let n = 0; n < 2; n++) { const e = rnd() * 0.8 - 0.4, q = rnd(); two(q < 0.5 ? 'fern' : q < 0.7 ? 'giant_fern' : 'psxg_rock_' + (1 + n * 2), c, r, { dx: dx * 0.4 + dy * e, dz: dy * 0.4 + dx * e, h: q < 0.5 ? 0.6 : q < 0.7 ? 0.75 : 0.45 + rnd() * 0.3, face: Math.round(rnd() * 360), rect: false, foot: 0 }); } }); }
    /* the river's bends and the island's corners: stones in the shallows */
    [[-2.05, -2.05, 1.5], [1.95, -1.85, 1.2], [-1.62, -3.4, 0.9], [-3.6, -4.4, 1.1], [-3.4, -7.4, 1.4], [-1.9, 0.6, 0.8]].forEach(([u, v, w], k) => [1, -1].forEach(q => P('rf_rock_' + (1 + k % 2 * 3), u * q, v * q, { span: w, face: k * 70, rect: false, foot: 0.2 })));
    /* ── off the board ── */
    [[13.4, 11], [15.4, 13], [17.4, 12], [19.6, 9]].forEach(([v, h], i) => [-1, 1].forEach(q => P('hb_giant_rib', (i < 3 ? 11.5 : 11.7) + q * 2.5, v, { h, face: q > 0 ? 0 : 180 })));
    P('hb_giant_skull', 17, 13.5, { h: 9, face: 300 });
    PS('meshy_giant_foot', -4, -14, { h: 6, face: 45 });
    const near = (u, v) => Math.max(Math.abs(u), Math.abs(v));
    const free = (u, v, m) => { const i = Math.round(u + mid), j = Math.round(v + mid); if (i < 0 || j < 0 || i >= N || j >= N || near(u, v) < 6.5 + (m || 0) || steep(i, j) > 2.6) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (isW(i + a, j + b)) return false; return true; };
    /* THE JUNGLE: thick on the hills and the cliff tops, low and thin where a team's camera looks from (north-west and south-east of the board) */
    const KIND = ['fl_jungle_tree', 'palm', 'fl_jungle_tree', 'tree_52', 'fae_bloom_tree', 'palm'], T = [];
    for (let k = 0; k < 6000 && T.length < 420; k++) { const u = (rnd() - 0.5) * (N - 1), v = (rnd() - 0.5) * (N - 1), [s, t] = st(u, v), a = Math.abs(t); if (!free(u, v, 3.2)) continue; if (a < 11 + wob(s, 4) && s > -20 && s < 26) continue; const g = a > 15 || s < -26 || s > 26 ? 1.45 : 2.1;
        if (T.some(q => Math.hypot(q[0] - u, q[1] - v) < g)) continue; T.push([u, v]); const kind = KIND[Math.floor(rnd() * KIND.length)]; F.push({ k: 'tree', x: X(u), z: X(v), kind: a < 11 && kind !== 'palm' ? 'palm' : kind, h: r2((a < 12 ? 6 : 8.5) + rnd() * 5), r: 0.8 }); }
    for (let k = 0, n = 0; k < 900 && n < 150; k++) { const u = (rnd() - 0.5) * 40, v = (rnd() - 0.5) * 40; if (!free(u, v, 0)) continue; const [s, t] = st(u, v), q = rnd(), low = terr(s, t) < 0; n++; P(low ? (q < 0.5 ? 'reeds' : q < 0.8 ? 'fern' : 'lake_rock') : q < 0.4 ? 'giant_fern' : q < 0.6 ? 'fern' : q < 0.75 ? 'agave' : q < 0.88 ? 'moss_clump' : 'fae_toadstool', u, v, { face: Math.round(rnd() * 360) }); }
    [[9, 2, 40], [10.5, -3.5, 160], [-9, -1.5, 220], [-11, 3, 300], [8, -8.5, 10], [-8, 8.5, 190]].forEach(([u, v, f]) => P('dino_nest', u, v, { face: f }));
    /* ── the ground's sheets, half squares, their edges wandering ── */
    const PAL = ['grass_3', 'leaves', 'hz_stone_13', 'hz_stone_06'], paint = Buffer.alloc(4 * N * N);
    for (let j = 0; j < 2 * N; j++) for (let i = 0; i < 2 * N; i++) { const u = (i + 0.5) / 2 - N / 2, v = (j + 0.5) / 2 - N / 2, [s, t] = st(u, v), a = i >> 1, b = j >> 1, w = wob(u * 2.1 + v, 1) + wob(v * 2.7 - u, 4); let c = 0;
        let shore = 9; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (isW(a + x, b + y)) shore = Math.min(shore, Math.hypot(Math.max(0, Math.abs(a + x - mid - u) - 0.5), Math.max(0, Math.abs(b + y - mid - v) - 0.5)));
        const lv = on(a, b) ? lev(ch(a, b)) : (terr(s, t) > 0 ? 1 : 0), isle = Math.max(Math.abs(u), Math.abs(v)) < 1.5;
        if (isle) c = Math.hypot(u, v) < 1.38 ? 3 : 2; else if (lv === 0 && shore < 0.6 + w * 0.22) c = 3; else if (near(u, v) > 9.5 && Math.abs(t) > 9 + w) c = 2; else if (lv === 2) c = w > 0.5 ? 4 : 1; else if (w > 1.1) c = 2; else if (lv === 1) c = 1; else if (w < -0.6) c = 1;
        paint[j * 2 * N + i] = c; }
    const clear = Buffer.alloc(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (near(i - mid, j - mid) < 8.5) clear[j * N + i] = 1;
    const grid = d => ({ nx: N, nz: N, x0: -HALF, z0: -HALF, d: Buffer.from(d).toString('base64') }), hm = 9.5 * C;
    F.push({ k: 'space', x: 0, z: 0, w: N * C, d: N * C });
    const [su, sv] = uv(SUN.s, SUN.t), shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, h: 40, wallH: 40, open: true, edge: 'open', apron: 'leaves', skirt: 'hz_stone_08', apronColor: 0xffffff,
        sky: { night: 0, tint: 0xffe2a8, tintAmt: 0.45, stars: 0, nebula: 0.2, day: 1, clouds: 0.3, fog: { color: 0xd8d8a8, amount: 0.5, top: 0.08, band: 0.5, density: 0.003 }, scenery: 'none', landmarks: [] }, plate: { x: 0, z: -HALF, y: 60 },
        suns: [{ x: X(su), y: SUN.y + 4, z: X(sv), color: 0xffe2a8, intensity: 2.4, dist: 200, decay: 1 }, { x: 0, y: 40, z: 0, color: 0xfff0d0, intensity: 1.0, dist: 150, decay: 1.2 }] });
    return { label: 'HOLLOW EARTH', sub: 'THE PVP BOARD · THE NESTING GROUND', kind: 'box', noWalkers: true, of: { room: this.from, x: this.x, z: this.z }, typology: 'grid', shell,
        terrain: { oddField: true, res: 0.875, floor: 'grass', cliff: 'hz_stone_08', playsRock: 'rock_wall_1', path: 'grass', noise: { amp: 0, scale: 5 }, crag: false, stalactites: false,
            slope: { cells: Object.assign({ res: C, sheer: [[-hm, -hm, hm, hm]] }, grid(slope)) }, fieldOut: Object.assign({ C, top: top.toString('base64') }, grid(out)),
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-HALF + C / 4), z0: r2(-HALF + C / 4), nx: 2 * N, nz: 2 * N, d: paint.toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 31, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['palm'] }, keepClear: Object.assign({ res: C }, grid(clear)), features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(-5), z: X(5.5), face: 45 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id: 'pvp_hollow_earth', from: 'site_prebuilt_hollow_earth_ug_hollow', x: 106.75, z: 64.75, S, layout: 'corner', label: 'Hollow Earth', site: 'prebuilt_hollow_earth', whole, BOARD };
