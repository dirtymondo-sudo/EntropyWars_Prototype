/* THE PVP MAP OF TENOCHTITLAN (2026-12-25, mondo's "Yes, build it" on the mock-up): the plaza at the foot of the Great Temple, 13 x 13 with the teams in
   opposite corners. Not a cut (a raw one lands on the temple stairs), the whole room is laid here from the city's own pieces (`whole`, bake-pvp-map.js);
   sky, clock, far mountains, Babel on the horizon and the zone's look come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/tenochtitlan.js
   Notes: docs/notes/areas-complexes.md "TENOCHTITLAN, THE PVP MAP". */
'use strict';
const id = 'pvp_tenochtitlan', from = 'site_prebuilt_gobekli_ow_babel', AT = { x: 12.25, z: 78.75 };   // where the room's middle stands in the story room (for the sky's bearings)

function whole(src) {
    const C = 3.5, L = 1.75, W = 48, D = 58, HX = W * C / 2, HZ = D * C / 2, r2 = v => Math.round(v * 100) / 100;
    const BU = 18, BV = 32, N = 13;                       // the board's north-west square
    const BOARD = [                                        // . paving  # solid (2-square altar)  E eagle  w pool  1 2 levels
        '221....E.....',
        '221.##.......',
        '11...........',
        '.....www.....',
        '.#........#..',
        '.#..E111..#..',
        '...w.111.w...',
        '..#..111E..#.',
        '..#........#.',
        '.....www.....',
        '...........11',
        '.......##.122',
        '.....E....122'];
    const at = (x, y) => (BOARD[y] || '')[x], lv = (x, y) => { const c = at(x, y); return c === '1' ? 1 : c === '2' ? 2 : 0; }, solidQ = (x, y) => '#E'.includes(at(x, y) || '-');
    const gx = u => r2(-HX + u * C), gz = v => r2(-HZ + v * C), F = [], props = [], ARCH = [];
    const ground = Array.from({ length: D }, () => new Array(W).fill('c')), H = Array.from({ length: D }, () => new Float32Array(W)), low = new Uint8Array(W * D), out = new Uint8Array(W * D).fill(3);
    const set = (u0, v0, u1, v1, ch) => { for (let v = v0; v <= v1; v++) for (let u = u0; u <= u1; u++) if (ground[v] && ground[v][u] != null) ground[v][u] = ch; };
    set(0, 0, W - 1, 0, 'g'); set(W - 1, 0, W - 1, D - 1, 'g'); set(0, 0, 0, D - 1, 'g');
    set(11, 0, 12, 47, 'w'); set(0, 48, W - 1, D - 1, 'w'); set(1, 0, 10, 47, 'o'); set(22, 48, 26, D - 1, 'c'); set(11, 37, 12, 39, 'c');
    const ISLETS = [[14, 50, 3, 3], [18, 50, 3, 3], [28, 50, 3, 3], [32, 50, 3, 3], [36, 50, 3, 3], [14, 54, 3, 3], [18, 54, 3, 3], [28, 54, 3, 3], [32, 54, 3, 3], [6, 50, 3, 3], [40, 54, 3, 3]]; ISLETS.forEach(([u, v, w, d]) => set(u, v, u + w - 1, v + d - 1, 'r'));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), i = (BV + y) * W + BU + x; if (c === 'w') ground[BV + y][BU + x] = 'w'; if (lv(x, y)) { H[BV + y][BU + x] = lv(x, y) * L; low[i] = 1; } out[i] = solidQ(x, y) ? 3 : 0; }
    for (let v = 34; v <= 41; v++) for (let u = 36; u <= 44; u++) { H[v][u] = -L; low[v * W + u] = 1; }        // the ball court's sunk floor
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) if (ground[v][u] === 'w') H[v][u] = -0.6;
    /* water: runs of squares */
    { const used = new Set(), is = (u, v) => ground[v] && ground[v][u] === 'w' && !used.has(u + ',' + v);
      for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) { if (!is(u, v)) continue; let w = 1; while (is(u + w, v)) w++; let h = 1; for (;;) { let ok = true; for (let i = 0; i < w; i++) if (!is(u + i, v + h)) ok = false; if (!ok) break; h++; }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add((u + i) + ',' + (v + j)); { const e = 0.3, A = h >= w ? [[r2(gx(u) + w * C / 2), r2(gz(v) + e)], [r2(gx(u) + w * C / 2), r2(gz(v + h) - e)]] : [[r2(gx(u) + e), r2(gz(v) + h * C / 2)], [r2(gx(u + w) - e), r2(gz(v) + h * C / 2)]]; F.push({ k: "stream", pts: A, w: r2((h >= w ? w : h) * C - (w * h < 4 ? 0.2 : 0)), y: -0.1, absY: true, depth: 0.7, key: "water" }); } } }
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: gx(u), z: gz(v) }, o || {}));
    const CREAM = 0xe8d8b8, RED = 0xa8402e, TURQ = 0x3f9a90, OCH = 0xc8953c;
    const look = (id, u, v, fn, y) => { const parts = [], a = { box: (x, y, z, w, h, d, key, tint, o) => { const q = Object.assign({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key ? { key } : {}, { tint }, o || {}); if (key && !/^urban:/.test(key)) { q.gain = 2.2; q.uv = [3.5, 3.5]; } parts.push(q); }, cyl: (x, y, z, r, h, key, tint) => { const q = { s: 'cyl', p: [r2(x), r2(y), r2(z)], r, h, tint }; if (key) { q.key = key; q.gain = 2.2; q.uv = [3.5, 3.5]; } parts.push(q); } }; fn(a); ARCH.push({ k: 'arch', id: 'pvp:tn:' + id, x: gx(u), z: gz(v), rot: 0, y: y || 0, parts }); };
    /* a painted tier: base course, red wall, turquoise studs, cream cornice + paved top */
    const tier = (a, x0, z0, x1, z1, y0, h) => { const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
        a.box(x, y0, z, w - 0.12, h - 0.02, d - 0.12, 'marble_light', RED); a.box(x, y0, z, w - 0.02, 0.32, d - 0.02, 'marble_light', TURQ); a.box(x, y0 + h - 0.42, z, w + 0.02, 0.45, d + 0.02, 'marble_light', CREAM); a.box(x, y0 + h - 0.56, z, w - 0.06, 0.12, d - 0.06, null, OCH);
        const stud = (px, pz, sx, sz) => a.box(px, y0 + 0.6, pz, sx, 0.5, sz, null, TURQ), n = Math.round(w / C), m = Math.round(d / C);
        for (let i = 0; i < n; i++) [z0, z1].forEach(q => stud(x0 + (i + 0.5) * C, q, 0.5, 0.08)); for (let i = 0; i < m; i++) [x0, x1].forEach(q => stud(q, z0 + (i + 0.5) * C, 0.08, 0.5));
        const top = (off, t, col) => { [-1, 1].forEach(s => { a.box(x, y0 + h + 0.03, z + s * (d / 2 - off), w - 2 * off + t, 0.03, t, null, col, { sides: false }); a.box(x + s * (w / 2 - off), y0 + h + 0.03, z, t, 0.03, d - 2 * off + t, null, col, { sides: false }); }); }; top(0.32, 0.4, RED); top(0.75, 0.18, TURQ); };
    const S = C;
    /* the middle: the Sun Stone's dais */
    look('dais', BU + 6.5, BV + 6.5, a => { tier(a, -1.5 * S, -1.5 * S, 1.5 * S, 1.5 * S, 0, L); }); P('tn_sun_stone', BU + 6.5, BV + 6.5, { face: 180, y: L + 0.05, span: 10.3 });
    /* the two corner platforms (an L of one level, 2 x 2 at two levels) */
    [[BU, BV, 1], [BU + N, BV + N, -1]].forEach(([u, v, s], i) => look('corner' + i, u, v, a => { const T = (x0, z0, x1, z1, y0, h) => tier(a, Math.min(s * x0, s * x1) * S, Math.min(s * z0, s * z1) * S, Math.max(s * x0, s * x1) * S, Math.max(s * z0, s * z1) * S, y0, h);
        T(0, 0, 3, 2, 0, L); T(0, 2, 2, 3, 0, L); T(0, 0, 2, 2, L, L); }));
    /* the altars: two squares long, solid, with skulls or fire on top */
    { const done = {}; let n = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (at(x, y) !== '#' || done[x + ',' + y]) continue; const e = at(x + 1, y) === '#'; done[x + ',' + y] = done[(e ? x + 1 : x) + ',' + (e ? y : y + 1)] = 1; const u = BU + x + (e ? 1 : 0.5), v = BV + y + (e ? 0.5 : 1), w = e ? 6.7 : 3.2, d = e ? 3.2 : 6.7;
        look('altar' + n, u, v, a => { a.box(0, 0, 0, w, 0.4, d, 'marble_light', TURQ); a.box(0, 0.4, 0, w - 0.5, 1.5, d - 0.5, 'marble_light', RED); a.box(0, 1.35, 0, w - 0.44, 0.14, d - 0.44, null, OCH); a.box(0, 1.8, 0, w - 0.1, 0.5, d - 0.1, 'marble_light', CREAM); a.box(0, 2.3, 0, w - 0.5, 0.05, d - 0.5, null, RED); a.box(0, 2.34, 0, w - 1.1, 0.05, d - 1.1, 'marble_light', OCH);
            for (let i = -2; i <= 2; i++) [-1, 1].forEach(s => { const t = i * 1.15; if (e) a.box(t, 0.65, s * (d / 2 - 0.22), 0.55, 0.55, 0.12, null, i % 2 ? TURQ : CREAM); else a.box(s * (w / 2 - 0.22), 0.65, t, 0.12, 0.55, 0.55, null, i % 2 ? TURQ : CREAM); }); });
        [-0.5, 0.5].forEach((q, i) => P((n + i) % 2 ? 'skull_pile' : 'brazier', u + (e ? q : 0), v + (e ? 0 : q), { y: 2.3 })); n++; } }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) === 'E') { look('plinth' + x + y, BU + x + 0.5, BV + y + 0.5, a => { a.box(0, 0, 0, 3.2, 0.35, 3.2, 'marble_light', TURQ); a.box(0, 0.35, 0, 2.8, 0.75, 2.8, 'marble_light', RED); a.box(0, 1.1, 0, 3, 0.3, 3, 'marble_light', CREAM); }); P('tn_eagle_statue', BU + x + 0.5, BV + y + 0.5, { face: y < 6 ? 180 : 0, y: 1.4 }); }
    /* quays: a stone coping + painted line wherever paving meets water */
    look('quays', 0, 0, a => { const px = (u, v) => (ground[v] || [])[u]; for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) { if (px(u, v) !== 'w') continue; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const q = px(u + dx, v + dy); if (!q || q === 'w') return; const X = (u + 0.5 + dx * 0.5) * C, Z = (v + 0.5 + dy * 0.5) * C, ox = -dx, oz = -dy, r = q === 'r' || q === 'g';
        const put = (off, y, t, h, key, tint) => a.box(X + ox * off, y, Z + oz * off, dx ? t : C, h, dx ? C : t, key, tint); if (r) { put(0.3, -1.1, 0.6, 1.16, 'dirt_2', 0x8a7458); put(0.6, -1.1, 0.16, 1.3, 'urban:WoodGeneric1b', 0xb89468); } else { put(0.3, -1.1, 0.6, 1.2, 'marble_light', CREAM); put(0.62, -0.12, 0.1, 0.12, null, (u + v) % 2 ? RED : TURQ); } }); } });
    /* a fire bowl on a painted post behind each corner platform */
    [[BU - 0.6, BV - 0.6], [BU + N + 0.6, BV + N + 0.6]].forEach(([u, v], i) => { look('fire' + i, u, v, a => { a.box(0, 0, 0, 2.2, 4.4, 2.2, 'marble_light', RED); a.box(0, 0, 0, 2.4, 0.5, 2.4, 'marble_light', TURQ); a.box(0, 4.3, 0, 2.5, 0.4, 2.5, 'marble_light', CREAM); }); P('brazier', u, v, { y: 4.7 }); });
    /* the plaza's painted lines: a frame round the board, a ring round the dais */
    look('lines', BU + 6.5, BV + 6.5, a => { const fr = (r, t, col) => { [-1, 1].forEach(s => { a.box(0, 0.02, s * r, 2 * r + t, 0.03, t, null, col, { sides: false }); a.box(s * r, 0.02, 0, t, 0.03, 2 * r + t, null, col, { sides: false }); }); }; fr(6.5 * C + 0.5, 0.5, RED); fr(6.5 * C + 1.2, 0.25, TURQ); fr(2.5 * C - 0.1, 0.3, TURQ); fr(3.5 * C, 0.55, RED); fr(3.5 * C + 0.6, 0.22, OCH); });
    /* ── behind the board: the Great Temple on the north side, its stair coming down to the board ── */
    const PU = BU + 6.5, PV = BV - 2.6 - 17, loc = (du, dv) => [PU + dv, PV - du];
    P('tn_pyramid', PU, PV, { y: -2, sunk: true, face: 90 }); [-4, 4].forEach(q => { P('tn_serpent_head', PU + q, BV - 1.6, { face: 180, floor: true }); });
    [[36.77, 17.3], [43.63, 31]].forEach(([u, h]) => [-3.5, 3.5].forEach(q => P('brazier', ...loc(u - 48, q), { y: h }))); [-0.5, 0.5].forEach(q => P('brazier', ...loc(-2.5, q), { y: 28 })); P('stone_altar', ...loc(0, 0), { y: 28, face: 0 });
    [-6.3, 6.3].forEach(q => P('brazier', PU + q, BV - 1.3)); [-7.6, 7.8].forEach(q => P('demon_statue', PU + q, BV - 1.4, { face: 180 }));
    /* east: the skull rack, the ball court, houses; west: market, canal, bridge, the quarter over the water, the star tower */
    P('tn_skull_rack', 33.5, 38.5, { face: 270, floor: true }); P('tn_ball_court', 40.5, 38, { y: -2, sunk: true, face: 180 }); P('obelisk', 33.5, 33, { h: 8 }); P('stone_altar', 33.5, 44, { face: 270 });
    P('tn_house_tall', 40, 31, { face: 180, floor: true }); P('tn_house_red', 44, 31, { face: 180, floor: true }); P('tn_house_cream', 39, 27, { face: 270, floor: true }); P('tn_house_garden', 43, 27, { face: 180, floor: true }); P('tn_house_open_cream', 39.5, 23, { face: 180, floor: true }); P('tn_house_tall', 40, 45, { face: 0, floor: true }); P('tn_house_red', 44, 45, { face: 0, floor: true });
    [[15, 34], [15, 36.2], [15, 41], [15, 43.2]].forEach((q, i) => P('market_stall', q[0], q[1], { face: 90 })); [['woven_baskets', 15.4, 35.1], ['greek_amphora', 14.6, 35], ['mh_pottery', 15.5, 42.1], ['hw_pumpkin', 14.7, 42.2], ['stone_urn', 15.6, 44.4], ['mh_sack', 15.4, 32.8], ['taiko_drum', 16.1, 31.3]].forEach((q, i) => P(q[0], q[1], q[2], { face: i * 70 }));
    [37.2, 39.8].forEach(v => { P('tn_eagle_statue', 13.4, v, { face: 90, floor: true }); P('brazier', 10.4, v); });
    P('tn_house_cream', 8, 33, { face: 90, floor: true }); P('tn_house_red', 8, 36, { face: 90, floor: true }); P('tn_house_garden', 8, 41, { face: 90, floor: true }); P('tn_house_tall', 8, 44.6, { face: 90, floor: true }); P('tn_house_open_red', 4, 34, { face: 90, floor: true }); P('tn_house_cream', 4, 38, { face: 90, floor: true }); P('tn_house_red', 4, 42, { face: 90, floor: true }); P('tn_star_tower', 6.5, 26, { y: -2, sunk: true, face: 180 }); P('tn_house_red', 4, 18, { face: 90, floor: true }); P('tn_house_garden', 8, 18, { face: 90, floor: true });
    /* south: the causeway over the lake, its fires, the garden islets, boats */
    [49, 52, 55].forEach(v => [22.2, 26.8].forEach(u => P('brazier', u, v))); [[21, 46.4], [28, 46.4]].forEach((q, i) => P('tn_chacmool', q[0], q[1], { face: 0 }));
    ISLETS.forEach(([u, v], i) => { for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) { const k = (i + b) % 4; if (k === 0) P('corn_row', u + c + 0.5, v + b + 0.5, { face: 0 }); else if (k === 1) P('hw_pumpkin' + ['', '_2', '_3'][c], u + c + 0.5, v + b + 0.5, { face: c * 80 }); else if (k === 2) P('agave', u + c + 0.5, v + b + 0.5); else P(['hp_orange_flower', 'hp_flameflower', 'fern'][c], u + c + 0.5, v + b + 0.5); } });
    [[12, 20, 0], [12, 44, 8], [10, 49.2, 90], [30, 48.9, 85], [38, 53.2, 95], [17.4, 53.4, 80]].forEach(q => P('dugout_canoe', q[0], q[1], { y: -0.12, face: q[2] })); [[13.4, 49.4], [21, 53.6], [27.4, 53.4], [35.6, 53.6], [39.4, 50]].forEach(q => P('reeds', q[0], q[1], { h: 2 }));
    const tree = (u, v, kind, h) => F.push({ k: 'tree', x: gx(u), z: gz(v), kind, h, r: 0.8 }); for (let v = 1; v < D; v += 3.4) { tree(0.5, v, 'palm', 6 + v % 3); tree(47.5, v, 'palm', 6 + (v * 2) % 3); } for (let u = 3; u < W; u += 3.7) tree(u, 0.5, 'palm', 6 + u % 3);
    /* ── the ground's sheets ── */
    const PAL = ['grass_2', 'marble_light', 'cobblestone', 'desert', 'dirt_2'], paint = new Uint8Array(4 * W * D);
    for (let j = 0; j < 2 * D; j++) for (let i = 0; i < 2 * W; i++) { const u = (i + 0.5) / 2, v = (j + 0.5) / 2, g = ground[j >> 1][i >> 1], du = u - (BU + 6.5), dv = v - (BV + 6.5), m = Math.max(Math.abs(du), Math.abs(dv)); let c = g === 'g' ? 0 : g === 'r' ? 4 : g === 'w' ? 4 : 1; if (g === 'c' && m > 7 && (u > 32 || u < 17)) c = 3; else if (g === 'o') c = 3; paint[j * 2 * W + i] = c + 1; }
    const slope = Buffer.alloc(W * D * 8); for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(H[v][u] * 100), (v * W + u) * 8 + k * 2);
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: D * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: D * C, floor: 'desert', openLight: 1.15, plate: { x: 0, z: r2(-HZ), y: 5 }, lights: [] });
    return { label: 'TENOCHTITLAN', sub: 'THE PVP BOARD · THE PLAZA OF THE GREAT TEMPLE', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 1.75, floor: 'desert', cliff: 'rocks_5', path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false,
            slope: { cells: { res: C, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: true, low: Buffer.from(low).toString('base64'), d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C, d: Buffer.from(out).toString('base64') },
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-HX + C / 4), z0: r2(-HZ + C / 4), nx: 2 * W, nz: 2 * D, d: Buffer.from(paint).toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 7, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['palm'] }, features: F.concat(ARCH) },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: gx(BU + 1.5), z: gz(BV + 11.5), face: 0 }, placed: true,
        battle: { x: gx(BU + N / 2), z: gz(BV + N / 2) } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Tenochtitlan', site: 'prebuilt_technoticlan', whole };
