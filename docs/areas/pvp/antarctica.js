/* docs/areas/pvp/antarctica.js: ANTARCTICA, the PvP map (13 x 13, teams in opposite corners): THE DIG CAMP, his Spaceship nose up out of the ice, the Ice Wall
   behind it. Nothing is cut (the story's dig is one flat field): the whole room is laid here from the story room's own models and sheets (`whole`, bake-pvp-map.js);
   sky, clock, far land and the zone's look come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/antarctica.js
   Notes: docs/notes/areas-complexes.md "ANTARCTICA, THE PVP MAP". */
'use strict';
const id = 'pvp_antarctica', from = 'site_prebuilt_antarctica_plots', AT = { x: -40.25, z: -92.75 };   // the Dig Camp (P01-00), for the sky's bearings

/* THE PLAN, north at the top. t = the dig (one level down), 1 / 2 = snow banks (levels of 1.75 m); solid: S a tower of ice (2 x 2), C crates, T a tent, G the generator, I a block of ice.
   Team 1 south-west, team 2 north-east. The same turned half round: change a letter AND its twin. */
const BOARD = [
    '2211.........',
    '221.SS.......',
    '111.SS.......',
    'ttt.....C....',
    'ttttt......T.',
    '..tttttt.....',
    '.G..ItttI..G.',
    '.....tttttt..',
    '.T......ttttt',
    '....C.....ttt',
    '.......SS.111',
    '.......SS.122',
    '.........1122'];
const TALL = { S: 5.5, C: 2.4, T: 2.4, G: 2.2, I: 2.8 };   // how tall a solid square stands to a shot or a sight line, metres

function whole(src) {
    const C = 3.5, LV = 1.75, S = 13, W = 61, HALF = W * C / 2, B0 = (W - S) / 2, r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; };
    BOARD.forEach((r, y) => { if (r.length !== S || [...r].some((c, x) => BOARD[S - 1 - y][S - 1 - x] !== c)) throw new Error('the plan is not the same turned half round: row ' + y); });
    const at = (x, y) => (BOARD[y] || '')[x], lvl = (x, y) => { const c = at(x, y); return c === 't' ? -1 : c === '1' ? 1 : c === '2' ? 2 : 0; };
    const X = u => r2((u - S / 2) * C);   // a board coordinate (squares from the north-west corner) in metres of the room; the board's middle = the room's
    const props = [], F = [], P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {})), Q = (key, u, v, o) => P(key, X(u), X(v), o);
    const rnd = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(0, 1, x - i), g = sm(0, 1, y - j); return (rnd(i, j) * (1 - f) + rnd(i + 1, j) * f) * (1 - g) + (rnd(i, j + 1) * (1 - f) + rnd(i + 1, j + 1) * f) * g; };

    /* ── THE GROUND ── the dig runs on past the board: west and round to the ship's belly, east and up on to the plain */
    const DIG = [[-22, -8], [-31, -9], [-39, -14], [-44, -23], [-45, -33], [-41, -42]], OUT = [[22, 8], [31, 10], [39, 15], [47, 23]];
    const near = (L, x, z) => { let b = 1e9, t = 0; for (let i = 0; i + 1 < L.length; i++) { const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, q = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - q * dx, z - az - q * dz); if (d < b) { b = d; t = (i + q) / (L.length - 1); } } return [b, t]; };
    const hump = (x, z, cx, cz, h, r) => h * (1 - sm(0.12, 1, Math.hypot(x - cx, z - cz) / r));
    const snow = (x, z) => {   // the open snow round the board: the two banks run on as drifts, a mound of broken ice under the ship, low waves everywhere
        const m = Math.max(Math.abs(x), Math.abs(z)), off = sm(23, 34, m);
        let h = Math.max(hump(x, z, -30, -28, 6.4, 27), hump(x, z, 30, 28, 6.4, 27), hump(x, z, -42, -62, 13, 38), hump(x, z, 46, -30, 4.2, 22), hump(x, z, -48, 30, 4.6, 24), hump(x, z, 10, 58, 3.6, 26));
        h *= 0.2 + 0.8 * sm(5, 18, Math.min(near(DIG.slice(0, 4), x, z)[0], near(OUT, x, z)[0]));   // low beside the dig, so its sides stay a step or two high
        return h + off * (vn(x / 13 + 7, z / 13) * 1.5 + vn(x / 5, z / 5 + 3) * 0.35 - 0.7) * (1 - sm(88, 104, m)); };
    const H = [], KIND = []; for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
        const bx = u - B0, by = v - B0, c = at(bx, by), k = v * W + u;
        if (c) { const y = lvl(bx, by) * LV; H[k] = [y, y, y, y]; KIND[k] = c === 't' ? 'dig' : 'snow'; continue; }
        const x0 = -HALF + u * C, z0 = -HALF + v * C, xm = x0 + C / 2, zm = z0 + C / 2, a = near(DIG, xm, zm), b = near(OUT, xm, zm);
        if (a[0] < 4.4) { H[k] = [0, 0, 0, 0].map(() => -LV); KIND[k] = 'dig'; }
        else if (b[0] < 4.4) { H[k] = [[x0, z0], [x0 + C, z0], [x0, z0 + C], [x0 + C, z0 + C]].map(q => -LV * (1 - sm(0.35, 1, near(OUT, q[0], q[1])[1]))); KIND[k] = 'dig'; }
        else { H[k] = [[x0, z0], [x0 + C, z0], [x0, z0 + C], [x0 + C, z0 + C]].map(q => snow(q[0], q[1])); KIND[k] = 'snow'; } }
    /* a drift beside the board meets the board's own level at the line where it is nearly there */
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) { const bx = u - B0, by = v - B0, k = v * W + u; if (at(bx, by) || KIND[k] !== 'snow') continue;
        [[0, 0, 0], [1, 0, 1], [0, 1, 2], [1, 1, 3]].forEach(([dx, dy, i]) => { let n = 0, s = 0; for (const [ex, ey] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const cx = bx + dx + ex, cy = by + dy + ey; if (at(cx, cy) && at(cx, cy) !== 't') { s += lvl(cx, cy) * LV; n++; } } if (n) H[k][i] = s / n; }); }
    const slope = Buffer.alloc(W * W * 8); H.forEach((q, k) => q.forEach((y, i) => slope.writeInt16LE(Math.round(y * 100), k * 8 + i * 2)));

    /* ── THE ICE EDGES ── every step of the ground wears a broken lip of old ice under a cap of snow, so no edge is a ruled line (at most 0.5 m over the lower square; the walk and the fight read the squares) */
    const hAt = (u, v) => { const q = H[v * W + u]; return q ? (q[0] + q[1] + q[2] + q[3]) / 4 : null; }, lips = {};
    const jut = (a, b) => 0.06 + 0.56 * rnd(a * 3.1 + 1, b * 2.7 + 5);
    for (let v = 1; v < W - 1; v++) for (let u = 1; u < W - 1; u++) { if (KIND[v * W + u] !== 'dig' && !(at(u - B0, v - B0))) continue; const lo = hAt(u, v);
        [[0, -1], [0, 1], [1, 0], [-1, 0]].forEach(([dx, dy]) => { const hi = hAt(u + dx, v + dy); if (hi - lo < 1) return;
            const x0 = -HALF + u * C, z0 = -HALF + v * C, pts = [], N = 6;
            for (let i = 0; i <= N; i++) { const t = i / N, ax = dx ? (dx > 0 ? x0 + C : x0) : x0 + t * C, az = dy ? (dy > 0 ? z0 + C : z0) : z0 + t * C, j = jut(Math.round(ax * 20), Math.round(az * 20)); pts.push([ax - dx * j, az - dy * j]); }
            const key = Math.floor((u - B0 + 26) / 7) + ':' + Math.floor((v - B0 + 26) / 7), G = lips[key] || (lips[key] = { x: x0, z: z0, parts: [] });
            const back = pts.map(q => { const d = 0.75 + 0.95 * rnd(Math.round(q[0] * 7) + 3, Math.round(q[1] * 7) + 11); return [q[0] + dx * d, q[1] + dy * d]; });
            for (let i = 0; i < N; i++) {   // convex pieces only: the renderer fans a piece's top from its first corner
                const loc = [pts[i], pts[i + 1], back[i + 1], back[i]].map(q => [r2(q[0] - G.x), r2(q[1] - G.z)]);
                G.parts.push({ s: 'poly', p: [0, r2(lo - 0.05), 0], h: r2(hi - lo + 0.09), pts: loc, key: 'calm_glacier', keyTop: 'ice', tintTop: 0xe6efff, gain: 1.55 }); } }); }
    const LOOK = (n, x, z, parts, y) => F.push({ k: 'arch', id: 'pvp:ant:' + n, x: r2(x), z: r2(z), rot: 0, y: y || 0, parts });
    Object.keys(lips).forEach(k => LOOK('lip' + k, lips[k].x, lips[k].z, lips[k].parts));

    /* ── THE HULL UNDER THE ICE ── what the dig uncovered: plates of the ship's back along its floor, and a round hatch in the middle (all flat, under the feet) */
    { const HULL = 'urban:MetalPanel2a', parts = [], KN = [[-39, -14], [-31, -9], [-22, -8.4], [-14, -6.6], [-7, -3.2], [0, 0], [7, 3.2], [14, 6.6], [22, 8.4], [31, 10], [39, 15]], line = [];
      for (let i = 1; i + 2 < KN.length; i++) for (let k = 0; k < 6; k++) { const t = k / 6, f = d => 0.5 * (2 * KN[i][d] + (KN[i + 1][d] - KN[i - 1][d]) * t + (2 * KN[i - 1][d] - 5 * KN[i][d] + 4 * KN[i + 1][d] - KN[i + 2][d]) * t * t + (3 * KN[i][d] - KN[i - 1][d] - 3 * KN[i + 1][d] + KN[i + 2][d]) * t * t * t); line.push([f(0), f(1)]); }   // a smooth line through the knots
      const w = line.map((q, i) => 1.5 + 1.5 * vn(i / 3.3, 3) * Math.min(1, i / 6, (line.length - 1 - i) / 6)), w2 = line.map((q, i) => 1.5 + 1.5 * vn(i / 3.3, 8) * Math.min(1, i / 6, (line.length - 1 - i) / 6)), nr = i => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
      const poly = (pts, y, h, key, tint, x) => { const ar = pts.reduce((s, q, i) => { const n = pts[(i + 1) % pts.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0); parts.push(Object.assign({ s: 'poly', p: [0, r2(y), 0], h, pts: (ar < 0 ? pts.slice().reverse() : pts).map(q => q.map(r2)), key, tint, under: true }, x || {})); };
      for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], na = nr(i), nb = nr(i + 1), s = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k];
          poly([s(a, na, w[i]), s(b, nb, w[i + 1]), s(b, nb, -w2[i + 1]), s(a, na, -w2[i])], -LV + 0.01, 0.03, HULL, i % 6 === 5 ? 0x9fb6cc : 0xe6f2ff, { gain: 1.9, glow: 0.18 }); }
      const ring = (r, y, h, key, tint, x) => parts.push(Object.assign({ s: 'cyl', p: [0, r2(y), 0], r, h, seg: 40, under: true }, key ? { key } : {}, { tint }, x || {}));
      ring(4.9, -LV + 0.03, 0.03, HULL, 0x8fa6bc, { gain: 2 }); ring(4.55, -LV + 0.045, 0.03, null, 0x58e0ff, { glow: 0.9 }); ring(4.4, -LV + 0.06, 0.03, HULL, 0xeef6ff, { gain: 2, glow: 0.2 }); ring(1.7, -LV + 0.075, 0.03, null, 0x58e0ff, { glow: 0.9 }); ring(1.58, -LV + 0.09, 0.03, HULL, 0xb8d0e4, { gain: 3, glow: 0.3 });
      LOOK('hull', 0, 0, parts); }
    P('light_glow', 0, 0, { y: 1.2, noBlock: true, noSeat: true, light: { color: 0x58d8ff, intensity: 1.3, dist: 17, y: 0 } });

    /* ── THE SOLID SQUARES ── */
    const DIM = { color: 0xeaf4ff, intensity: 0.4, dist: 20, y: 6.6, night: true };   // white snow burns out under the mast's own light (seen in Firefox)
    const done = {}; BOARD.forEach((r, y) => [...r].forEach((c, x) => { if (!TALL[c] || done[x + ',' + y]) return; const tw = y > 6 || (y === 6 && x > 6), f = tw ? 180 : 0, s = tw ? -1 : 1, q = (key, dx, dz, o) => Q(key, x + 0.5 + s * dx / C, y + 0.5 + s * dz / C, Object.assign({ noBlock: true }, o, { face: ((o && o.face) || 0) + f }));
        if (c === 'S') { [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(d => { done[(x + d[0]) + ',' + (y + d[1])] = 1; }); Q('ant_serac', x + 1, y + 1, { y: -0.7, h: 8, vy: 0.78, face: 40 + f, sunk: true, noBlock: true, noSeat: true }); }
        if (c === 'I') q('ice_block', 0, 0, { h: 2.8, face: 25 });
        if (c === 'T') { q('canvas_tent', 0, 0, { face: 90 }); }
        if (c === 'C') { [[-0.75, -0.65, 0, 4], [0.75, -0.7, 0, -6], [-0.7, 0.75, 0, 10], [0.72, 0.72, 0, 0], [-0.1, 0, 1.08, 18]].forEach(p => q('con_wooden_light_box_01', p[0], p[1], { y: p[2], h: 1.3, face: p[3], floor: true })); }
        if (c === 'G') { q('generator', -0.55, 0.3, { span: 2, face: 10 }); q('psx_metal_barrel_mp_1', 1.05, -0.9, { h: 1.25 }); q('psx_metal_barrel_mp_2', 1.1, 0.25, { h: 1.25, face: 60 }); q('cable_drum', 0.9, 1.2, { h: 1.1, face: 20 }); q('flood_mast', -1.25, -1.2, { light: DIM }); } }));

    /* ── THE SPACESHIP ── his own model, nose up out of the mound at the dig's west end, straight ahead of team 1's camera */
    P('ant_spaceship', -38, -57, { y: 19.5, face: 180, pose: [0.35, -0.35, -0.75], mid: 10.6, sunk: true, noBlock: true, noSeat: true });
    [[-25, 28.5, -44, 0x46f0ff, 2.6, 34, 1], [-45, 5, -39, 0x8fd0ff, 1.0, 34], [-18, 9, -44, 0x9fd8ff, 0.9, 28]].forEach(q => P('light_glow', q[0], q[2], Object.assign({ y: q[1], noBlock: true, noSeat: true, light: { color: q[3], intensity: q[4], dist: q[5], y: 0 } }, q[6] ? { glow: { y: 0, size: 11, color: q[3] } } : {})));
    /* what tore off it, in the snow round the hole */
    P('hullplate', -9, -33, { face: 30 }); P('hullplate', -54, -13, { face: 200 }); P('nacelle', 20, -50, { h: 3, face: 60 }); P('escapepod', 24, -34, { face: 120 });
    [[-58, -44, 4.2, 20], [-12, -44, 3.6, 80], [-4, -38, 2.4, 200], [-28, -34, 2.6, 150], [-6, -56, 5, 300], [22, -56, 4.6, 260]].forEach(q => P('ice_block', q[0], q[1], { h: q[2], face: q[3] }));

    /* ── THE ICE WALL ── one great curve from the west round the north to the east, two tiers, the slabs and towers of the story's own */
    { const Mo = { slab: ['ant_ice_slab', 0.5, 0.0985, 180], ledge: ['ant_ice_slab_ledge', 0.455, 0.069, 0] }, curve = a => [96 * Math.cos(a), 2 + 88 * Math.sin(a)];   // a: 180 = west, 270 = north, 360 = east (z = south)
      const tier = (a0, a1, n, back, y0, h, sh) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n, da = (a1 - a0) / n, R = Math.PI / 180, p = curve(a * R), q0 = curve((a - da / 2) * R), q1 = curve((a + da / 2) * R), w = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) * 1.1, l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]), ox = -(q1[1] - q0[1]) / l, oz = (q1[0] - q0[0]) / l;
              const m = Mo[(i + sh) % 3 === 1 ? 'ledge' : 'slab'], Hh = w / m[1], d = -back - m[2] * Hh + 1.6 * rnd(i, sh + 4); P(m[0], p[0] + ox * d, p[1] + oz * d, { y: r2(y0), h: r2(Hh), vy: r2(h * (0.94 + 0.12 * rnd(i, sh)) / Hh), face: r2((Math.atan2(ox, -oz) / R + m[3] + 720) % 360), sunk: true, noBlock: true, noSeat: true }); } };
      tier(168, 380, 17, 0, -1.5, 37, 0); tier(166, 382, 17, 7, 32, 34, 1);
      [[196, 30], [232, 35], [292, 34], [322, 31], [352, 35]].forEach(([a, h], i) => { const p = curve(a * Math.PI / 180), k = 0.965; P('ant_ice_tower', p[0] * k, p[1] * k, { y: -1.5, h: 33, vy: r2(h / 33), face: i * 47, sunk: true, noBlock: true, noSeat: true }); }); }
    [[-78, 8, 5, 20], [-70, -30, 4, 100], [66, -46, 5.5, 60], [80, -12, 4.4, 200], [74, 14, 3.4, 10], [52, -62, 3.6, 130]].forEach(q => P('ice_block', q[0], q[1], { h: q[2], face: q[3] }));

    /* ── THE CAMP ── round the board: tents and the fire south-east, the drill crane over the dig's west end, lorry, fuel, floodlights */
    P('babel_crane', -30, -18, { h: 9, face: 120 }); P('chain_hoist', -34, -5, { face: 20 });
    [[33, 31, 200], [38, 24, 250], [26, 36, 160]].forEach(q => P('canvas_tent', q[0], q[1], { face: q[2] })); P('camping_tent', 40, 34, { face: 220 }); P('campfire', 31, 25.6, {});
    P('tractor', 2, 32, { face: 70 }); P('rescue_sled', -2.4, 33.2, { face: 160 }); P('ind_container', -13, 37, { face: 80 }); P('ind_container', -36, 34, { face: 20 }); P('snowmobile', 12, 29, { face: 30 }); P('snowmobile', -28, 27, { face: 300 }); P('timber_lookout', -36, 22, { face: 45 });
    P('radar_antenna', 48, 6, { face: 220 }); P('weather_mast', 34, -8, {}); P('zone_flag', -27, 17, {}); P('zone_flag', 27, -17, {});
    [[-26.5, -2.6], [26.5, 2.4], [-14, -29], [14, 29], [-28, 12], [28, -12]].forEach(q => P('flood_mast', q[0], q[1], { light: DIM }));
    [['psx_metal_barrel_mp_1', -17, 31], ['psx_metal_barrel_mp_0', -18.2, 31.7], ['psx_metal_barrel_mp_2', -17.4, 32.6], ['wrapped_pallet', -8, 30], ['wrapped_pallet', 31, -21], ['psx_wooden_crate_1', 33.4, -20], ['snow_sled', 8, 25.6], ['snow_sled', -27, -13.6], ['pickaxe', -28.4, -3.5], ['wheelbarrow', -29, 1.2], ['wheelbarrow', 29.5, 14], ['psx_supply_crate_1_4', 28.6, 24], ['backpack', 32.8, 27.5], ['firewood_stack', 29, 28.4], ['cairn', 44, -8], ['cairn', -44, 6], ['signpost', -24.6, 25]].forEach((q, i) => P(q[0], q[1], q[2], { face: i * 53 }));
    /* the plain south: black rock through the ice, old ice */
    [[-72, 62, 15, 1.4], [-50, 84, 12, 1.2], [58, 70, 14, 1.3], [84, 52, 11, 1.5]].forEach((q, i) => P('ant_black_peak', q[0], q[1], { y: r2(-0.24 * q[2] * q[3]), h: q[2], vy: q[3], face: i * 90, sunk: true, noSeat: true, noBlock: true }));
    [[-62, 36], [60, 44], [22, 74], [-18, 66]].forEach((q, i) => P('ant_serac', q[0], q[1], { y: r2(snow(q[0], q[1]) - 0.9), h: 8.4, vy: [1, 0.8, 1.2, 0.9][i], face: i * 90, sunk: true, noSeat: true, noBlock: true }));

    /* ── THE DRESSING (2026-12-28) ── a pink polar evening: cold light in the dig, the camp's own warm light, a great beast half out of the ice east of the ship, blue veins in the old ice */
    { const D = require('../pvp-dress.js').kit('pvp:ant', F, props), TEAL = 0x3ce8e0, WARM = 0xff9440;
      [[-31, -9], [-42, -26], [-22, -8]].forEach(([x, z], i) => D.lamp(x, z, 1.4, TEAL, 2.4, 22, i < 2 ? 4 : 0)); D.lamp(31, 10, 1.4, TEAL, 2.2, 20, 4);
      [[33, 31, 0], [38, 24.4, 0], [26, 35.6, 0]].forEach(([x, z]) => D.lamp(x, z, 1.5, WARM, 2.0, 13, 2.6)); D.lamp(31, 25.6, 1.4, WARM, 2.6, 19, 3.4); D.lamp(-36, 22, 6.6, WARM, 1.6, 20, 3);
      P('string_lights', 29.6, 33.4, { span: 7, face: 28 }); P('string_lights', 35.6, 27.8, { span: 7, face: 118 });
      const BX = 43, BZ = -23; P('dinosaur_skeleton', BX, BZ, { y: r2(snow(BX, BZ) - 2.1), span: 19, face: 236, pose: [0.1, 0, -0.16], mid: 3, sunk: true, noBlock: true, noSeat: true }); D.lamp(BX - 4, BZ + 5, 3, 0xff5a9a, 2.2, 24, 0); D.lamp(BX + 3, BZ - 5, 2, TEAL, 1.8, 20, 0);
      [[35.6, -15.6, 40], [50.5, -17.4, 300]].forEach(q => P('flood_mast', q[0], q[1], { light: DIM, face: q[2] })); P('timber_lookout', 54, -31, { face: 250 }); P('wheelbarrow', 38, -14.4, { face: 60 }); P('pickaxe', 39.4, -15.2); P('ice_block', 51, -27, { h: 2.6, face: 20 }); P('ice_block', 36.4, -31, { h: 3.4, face: 110 });
      const vein = (x, z, a, n, s) => { const o = [[x, z]]; for (let i = 0; i < n; i++) { a += (rnd(i + s, s) - 0.5) * 1.5; x += Math.cos(a) * 3.2; z += Math.sin(a) * 3.2; o.push([r2(x), r2(z)]); } return o; }, L = [];
      [[-26, 25, 2.2, 9], [-29, 33, 3.4, 7], [27, -26, 5.6, 8], [6, 30, 1.2, 8], [18, 32, 0.9, 6], [-6, -28, 4.4, 6], [40, 2, 0.2, 8], [-34, 6, 2.9, 8]].forEach(([x, z, a, n], i) => L.push({ pts: vein(x, z, a, n, i + 3), w: 0.34, tint: 0x2f9fc8, glow: 0.12, y: 0.07, step: 0.8 }, { pts: vein(x, z, a + 0.9, n - 3, i + 21), w: 0.16, tint: 0x56c8e4, glow: 0.12, y: 0.07, step: 0.8 }));
      D.lines('vein', L); }

    /* ── THE SHEETS ── the story's snow, wind-polished ice in patches, blue ice in the dig */
    const PAL = ['ice', 'ice_1', 'calm_glacier'], n2 = 2 * W, paint = new Uint8Array(n2 * n2);
    for (let j = 0; j < n2; j++) for (let i = 0; i < n2; i++) { const u = i >> 1, v = j >> 1, x = -HALF + (i + 0.5) * C / 2, z = -HALF + (j + 0.5) * C / 2; paint[j * n2 + i] = KIND[v * W + u] === 'dig' ? 3 : vn(x / 9 + 20, z / 9) + 0.25 * vn(x / 3, z / 3 + 9) > (Math.max(Math.abs(x), Math.abs(z)) > S * C / 2 ? 0.74 : 0.86) ? 2 : 1; }
    const out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W); BOARD.forEach((r, y) => [...r].forEach((c, x) => { const k = (y + B0) * W + x + B0; out[k] = TALL[c] ? 3 : 0; if (TALL[c]) top[k] = Math.round(TALL[c] * 4); }));
    F.unshift({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, floor: 'ice', apron: 'ice', plate: { x: 0, z: r2(-HALF), y: 5 }, lights: [], openLight: 1.3 });
    Object.assign(shell.sky, { dayHour: 18.7, tint: 0xb878b0, tintAmt: 0.5 }); shell.sky.fog.color = 0xd0a8cc;
    shell.atmos = { kind: 'snow', wind: 1.6, zones: [{ kind: 'drift', n: 420, x0: -60, z0: -50, x1: 60, z1: 50 }, { x0: -HALF, z0: -HALF, x1: HALF, z1: HALF, kind: 'snow', wind: 1.6 }] };
    const grid = d => ({ nx: W, nz: W, x0: -HALF, z0: -HALF, C, d: d.toString('base64') });
    return { label: 'ANTARCTICA', sub: 'THE PVP BOARD · THE DIG CAMP', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { oddField: true, seedOf: from, res: 0.875, floor: 'ice', cliff: 'calm_glacier', path: 'ice_1', noise: { amp: 0, scale: 8 }, backdrop: false,
            edges: { reach: 440, noBelt: true, n: { kind: 'snow', bare: true }, w: { kind: 'snow', bare: true }, e: { kind: 'snow', bare: true }, s: { kind: 'snow', bare: true } },
            slope: { cells: { res: C, x0: -HALF, z0: -HALF, nx: W, nz: W, sheer: true, d: slope.toString('base64') } },
            fieldOut: Object.assign(grid(out), { top: top.toString('base64') }),
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-HALF + C / 4), z0: r2(-HALF + C / 4), nx: n2, nz: n2, d: Buffer.from(paint).toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 90, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['pine'], zones: [{ x0: -176, z0: -176, x1: 176, z1: 176, none: true }] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: X(11.5), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Antarctica', site: 'prebuilt_antarctica', whole };
