/* THE PVP MAP OF AGARTHA (2026-12-25): the round plaza in the lake of the crystal city, 13 x 13, the teams in opposite corners, the Spire over the west side (never on the line of either seat's camera: it would fill the picture).
   Not a cut: the story city has no level ground this size by its lake, so the city, the lake and the cavern are drawn again round a plaza (same tool, same stone, same models).
     node docs/areas/cavern/agartha/pvp-plan.js                         the squares (the board is its BOARD)
     python3 bake-agartha-city.py <out dir> --plan pvp-plan            draws agartha_pvp_cave.glb + agartha_pvp_city.glb, writes pvp-city.json
     node bake-pvp-map.js docs/areas/pvp/agartha.js                     this: the floor, the water, the props
   Notes: docs/notes/areas-complexes.md "AGARTHA, THE PVP MAP". */
'use strict';
const A = require('../cavern/agartha/pvp-plan.js'), CITY = require('../cavern/agartha/pvp-city.json');
const id = 'pvp_agartha', from = 'site_prebuilt_hollow_earth_ug_agartha';

function whole(src, sb) {
    const { W, H, C, LV, L, K, ROCK, BU, BV, N, BOARD, PLAZA } = A, HX = W * C / 2, HZ = H * C / 2, r2 = v => Math.round(v * 100) / 100, D2R = Math.PI / 180;
    const gx = u => r2(-HX + u * C), gz = v => r2(-HZ + v * C), Y = l => r2((l - A.ZERO) * LV), Y0 = Y(114), CAT = sb.DOOR_HQ.catalogue, props = [], F = [];
    const at = (x, y) => (BOARD[y] || '')[x] || '', lv = c => c === '1' ? 1 : c === '2' ? 2 : 0;
    let seed = 7741; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    /* the floor: whole squares, all of it drawn by the model (`low`); off the board everything is closed */
    const slope = Buffer.alloc(W * H * 8), low = Buffer.alloc(W * H, 1), out = Buffer.alloc(W * H, 3), top = Buffer.alloc(W * H, 0), paint = Buffer.alloc(W * H, 2);
    const TALL = { C: 3.2, G: 2.4, g: 2.6, P: 5.2 };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, c = at(x - BU, y - BV); let h = L[y][x] === ROCK ? Y(118) : 'wcz'.includes(K[y][x] || '-') ? Y0 - 0.75 : Y(L[y][x]);
        if (c) { h = Y0 + lv(c) * LV; if (c === 'w') h = Y0 - 0.6; if (!TALL[c]) out[i] = 0; else top[i] = Math.round(TALL[c] * 4); }
        for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(h * 100), i * 8 + k * 2); }
    /* the lake round the plaza; the two pools of the board, one row a pool */
    F.push({ k: 'pool', id: 'agp:lake', absY: true, keep: true, x: gx(A.LAKE.x), z: gz(A.LAKE.y), r: r2(A.E2.rx * C), rz: r2(A.E2.ry * C), y: r2(Y0 - 0.2), depth: 0.55, key: 'water', bank: 0.1 });
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) === 'w' && at(x - 1, y) !== 'w' && at(x, y - 1) !== 'w') F.push({ k: 'stream', id: 'agp:pool:' + x, absY: true, keep: true, pts: [[gx(BU + x + 1), r2(gz(BV + y) + 0.3)], [gx(BU + x + 1), r2(gz(BV + y + 2) - 0.3)]], w: 2 * C - 0.2, y: r2(Y0 - 0.12), depth: 0.5, key: 'water', bank: 0.1 });
    A.B.filter(b => b[5] === 'basin').forEach(([bid, x0, y0, x1, y1]) => F.push({ k: 'pool', id: 'agp:' + bid, absY: true, keep: true, x: gx((x0 + x1 + 1) / 2), z: gz((y0 + y1 + 1) / 2), r: 6.4, rz: 6.4, y: r2(Y(L[y0][x0]) + 0.48), depth: 0.45, key: 'water', bank: 0.1 }));
    CITY.falls.forEach(([x, z, face, y0, foot], i) => F.push({ k: 'fall', id: 'agp:fall:' + i, x, z, face, w: 3.2, y0, y1: r2(foot + 0.48), key: 'water' }));
    CITY.doors.forEach(([bid, x, y, z, face, w, h, dbl]) => F.push({ k: 'texbuilding', id: 'agp:' + bid + ':doors', x, z, y, w: 2, d: 2, rot: (face + 180) % 360, storeys: 1, skin: false, doorsOnly: true, leaf: 'leaf_frosted_single', inner: [{ x: 0, z: 0, rot: 0, w: r2(w - 0.1), h: r2(h - 0.05), leaf: dbl ? 'leaf_frosted' : 'leaf_frosted_single', double: !!dbl, y }] }));

    /* the models: the cavern, the city, the Spire on its island */
    const add = (key, x, z, o) => { if (!CAT[key]) throw new Error('not in the catalogue: ' + key); props.push(Object.assign({ key, x: r2(x), z: r2(z), sunk: true, noBlock: true }, o)); };
    add('agartha_pvp_cave', 0, 0, { face: 180, y: -3 }); add('agartha_pvp_city', 0, 0, { face: 180, y: -3 });
    const SX = gx(A.SPIRE[0]), SZ = gz(A.SPIRE[1]), PX = gx(PLAZA.x), PZ = gz(PLAZA.y); add('agartha_spire', SX, SZ, { face: 180, y: r2(Y0 + 3.4) });
    CITY.lamps.forEach(([x, y, z, c, I, d]) => props.push({ key: 'lamp_light', x: r2(x), z: r2(z), y: r2(y), sunk: true, noBlock: true, light: { color: parseInt(c, 16), intensity: r2(I), dist: Math.min(d, 26), y: 0 } }));
    CITY.posts.forEach(([x, y]) => add('stone_lantern', gx(x + 0.5), gz(y + 0.5), { y: Y(L[y][x]), h: 2.3, noLight: true }));
    /* the covers of the board, each pair the same turned half round */
    const SMALL = ['mushroom2', 'woods_glowcap', 'giant_fern', 'bug_bell_caps'];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), t = [N - 1 - x, N - 1 - y]; if (!c || t[1] < y || (t[1] === y && t[0] <= x)) continue;
        const cx = gx(BU + x + 0.5), cz = gz(BV + y + 0.5), two = (key, dx, dz, o) => { add(key, cx + dx, cz + dz, o); add(key, 2 * PX - cx - dx, 2 * PZ - cz - dz, Object.assign({}, o, { face: ((o.face || 0) + 180) % 360 })); };
        if (c === 'C') { two('agartha_spire', 0, 0, { h: 3.6, y: r2(Y0 + 0.6), face: x * 40 }); for (let i = 0; i < 3; i++) two('crystal_cluster', Math.cos(i * 2.1 + x) * 0.8, Math.sin(i * 2.1 + x) * 0.8, { h: 0.9 + 0.25 * i, y: r2(Y0 + 0.66), face: i * 70, noLight: true }); }
        if (c === 'P') two('greek_column', 0, 0, { h: 5.2, y: Y0 });
        if (c === 'G' || c === 'g') { const big = c === 'G' || at(x - 1, y) !== 'g'; two(big ? 'mushroom' : 'bug_bell_caps', 0, 0, { h: big ? 2.6 : 2.1, y: r2(Y0 + 0.7), face: 30, noLight: true });
            for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(), r = 0.75 + rnd() * 0.3; two(SMALL[(i + x + y) % 4], Math.cos(a) * r, Math.sin(a) * r, { h: r2(0.5 + rnd() * 0.5), y: r2(Y0 + 0.68), face: Math.round(rnd() * 360), noLight: true }); } } }
    /* the raised walks behind the corners: crystals and urns, low enough to see over */
    [225, 45].forEach((a, s) => { [-1, 20].forEach((d, i) => { const b = (a + d) * D2R, r = 8.75 * C; add('crystal_cluster', PX + Math.cos(b) * r, PZ + Math.sin(b) * r, { h: 2, y: r2(Y0 + 3.5), face: 90 * i + 30, noLight: true }); }); });
    /* the round rim: lanterns between the bridges */
    [100, 125, 150, 175, 192, 280, 305, 330, 355, 372 - 360].forEach(d => { const b = d * D2R; if (Math.abs(((d + 180) % 360) - 180) < 14 || Math.abs(d - 90) < 14) return; add('stone_lantern', PX + Math.cos(b) * 9.7 * C, PZ + Math.sin(b) * 9.7 * C, { y: Y0, h: 2.1, noLight: true }); });
    /* the Spire's foot */
    for (let i = 0; i < 9; i++) { const b = i * 0.7 + 0.2, r = 7.4 + (i % 3) * 0.8; if (Math.abs(((b * 180 / Math.PI) % 360) - 27) < 26) continue; add(i % 2 ? 'crystal_cluster' : 'meshy_crystal_shards', SX + Math.cos(b) * r, SZ + Math.sin(b) * r, { h: r2(1.5 + (i * 7 % 5) * 0.4), y: r2(Y0 + 3.5), face: i * 77, noLight: true }); }
    /* the city: porch columns, garden beds, benches, columns at the two flights */
    A.B.forEach(([bid, x0, y0, x1, y1]) => { if (bid !== 'hall' && bid !== 'temple') return; const m = gx((x0 + x1 + 1) / 2), h = bid === 'hall' ? 8.6 : 7.4, l = Math.max(L[y0][x0], L[y1][x1]); [2.7, 6.0, 9.3].forEach(d => [-1, 1].forEach(s => add('greek_column', m + s * d, gz(y1 + 1) - 0.95, { h, y: Y(l) }))); });
    A.B.filter(b => b[5] === 'garden').forEach(([bid, x0, y0, x1, y1], gi) => { const w = (x1 - x0 + 1) * C - 1.8, d = (y1 - y0 + 1) * C - 1.8, cx = gx((x0 + x1 + 1) / 2), cz = gz((y0 + y1 + 1) / 2), y = r2(Y(L[y0][x0]) + 0.66);
        for (let i = 0; i < 7; i++) add(i < 2 ? ['mushroom', 'bug_bell_caps'][(gi + i) % 2] : SMALL[(i + gi) % 4], cx + (i < 2 ? (i ? 0.28 : -0.28) : rnd() - 0.5) * w, cz + (i < 2 ? 0 : rnd() - 0.5) * d, { h: r2(i < 2 ? 2.6 + rnd() * 1.6 : 0.6 + rnd() * 0.7), y, face: Math.round(rnd() * 360), noLight: true }); });
    [[47, 28, 5.2], [47, 32, 5.2], [28, 47, 5.2], [32, 47, 5.2], [45, 28, 4.6], [45, 32, 4.6], [28, 45, 4.6], [32, 45, 4.6]].forEach(([x, y, h]) => { if ((K[y] || [])[x] === '') add('greek_column', gx(x + 0.5), gz(y + 0.5), { h, y: Y(L[y][x]) }); });
    [[45, 25, 270], [25, 45, 0], [35, 45, 0], [45, 35, 270]].forEach(([x, y, f]) => { if (K[y][x] === '') add('iron_garden_bench', gx(x + 0.5), gz(y + 0.5), { face: f, y: Y(L[y][x]) }); });
    { const s = (bid, words, w) => { const q = CITY.doors.find(d => d[0] === bid); F.push({ k: 'arch', id: 'agp:' + bid + ':sign', x: q[1], z: r2(q[3] + 0.25), rot: 0, y: q[2], parts: [{ s: 'box', p: [0, 3.86, 0.42], size: [w + 0.3, 1, 0.16], key: 'hz_wall_01', tint: 0xe2ddd0 }, { s: 'quad', p: [0, 4, 0.52], size: [w, 0.72], key: 'txt:' + words + '|#e8fbff|#22323c|' + r2(w / 0.72) + '||cinzel', uv: 'fit', kind: 'wall' }] }); }; s('hall', 'HALL OF RECORDS', 6.4); s('temple', 'THE TEMPLE', 3.8); }

    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: H * C, plate: { x: PX, z: gz(BV) - 4, y: r2(Y0 + 5) },
        suns: [{ x: SX, y: r2(Y0 + 30), z: SZ, color: 0x9fe4ff, intensity: 1.9, dist: 130, decay: 1 }, { x: SX, y: r2(Y0 + 10), z: SZ, color: 0xa8ecff, intensity: 0.9, dist: 60, decay: 1 }, { x: PX, y: r2(Y0 + 16), z: PZ, color: 0xffe2c0, intensity: 0.7, dist: 60, decay: 1 }],
        atmos: { kind: 'none', zones: [{ x0: gx(12), z0: gz(12), x1: gx(42), z1: gz(42), kind: 'spores', color: 0x9fe8ff, n: 90 }] } });
    if (src.shell.look) shell.look = src.shell.look;
    const b64 = b => b.toString('base64');
    return { label: 'AGARTHA', sub: 'THE PVP BOARD · THE PLAZA IN THE LAKE', kind: 'box', noWalkers: true, of: { room: from, x: 24.5, z: 0 }, typology: 'grid', shell,
        terrain: { res: 0.875, floor: 'marble_2', cliff: 'marble_2', path: 'marble_light', noise: { amp: 0, scale: 5 }, crag: false, stalactites: false, backdrop: false, outer: false,
            fieldOut: { nx: W, nz: H, x0: gx(0), z0: gz(0), C, d: b64(out), top: b64(top) }, slope: { cells: { res: C, x0: gx(0), z0: gz(0), nx: W, nz: H, sheer: true, low: b64(low), d: b64(slope) } },
            paint: { pal: ['marble_light', 'marble_2', 'cave_floor'], t: 'u8', res: C, x0: gx(0.5), z0: gz(0.5), nx: W, nz: H, d: b64(paint) }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: gx(BU + 1.5), z: gz(BV + 11.5), face: 45 }, placed: true,
        battle: { cut: false, x: gx(BU + N / 2), z: gz(BV + N / 2) } };
}
module.exports = { id, from, S: 13, layout: 'corner', label: 'Agartha', site: 'prebuilt_agartha', whole };
