/* THE PVP MAP OF MARS (2026-12-25): the flat ground below the Face, 13 x 13 with the teams in opposite corners. Laid whole (`whole`, bake-pvp-map.js), nothing is
   cut: the story's Mars is a ball. The land is one height sheet worked out here (`land`): the Face as a tilted mesa north-west (it looks down at the board), the
   Pyramid's seven tiers north, the canyon, craters and low mesas round about, the ground curving away on every side as the ball does. The Rover Bay is read out
   of the story room on every bake.
     node bake-pvp-map.js docs/areas/pvp/mars.js
   Notes: docs/notes/areas-complexes.md "MARS, THE PVP MAP". */
'use strict';
const id = 'pvp_mars', from = 'site_prebuilt_moon_plots';
const C = 3.5, L = 1.75, N = 13, W = 73, HX = W * C / 2, B0 = -N * C / 2, RES = 0.875;   // B0: the board's west / north edge; the board's middle is the room's
/* . ground   1 2 3 the mesas' levels   B red boulders   R a dead rover (both solid).   Change a letter AND its half turn. */
const BOARD = [
    '33221........',
    '3321...B.....',
    '2211...B.....',
    '211.......B..',
    '1...R...11.B.',
    '...BB...11...',
    '.............',
    '...11...BB...',
    '.B.11...R...1',
    '..B.......112',
    '.....B...1122',
    '.....B...1233',
    '........12233'];
const TALL = { B: 3.25, R: 1.75 };                       // how tall a solid square stands to a shot, metres
const at = (x, y) => (BOARD[y] || '')[x], r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; };
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = ss(0, 1, x - i), v = ss(0, 1, z - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1; };
const fbm = (x, z) => noise(x, z) * 0.6 + noise(x * 2.1 + 7, z * 2.1) * 0.28 + noise(x * 4.3, z * 4.3 + 3) * 0.12;

/* ── THE MESAS of the board's two empty corners: the plan's levels with every outline drawn round (the squares are blurred and cut again at the half), run on past
   the board as one round table rock each ── */
const lev = (x, y) => { const c = at(x, y); if (c) return +c || 0; if (x > 6 || y > 6) { x = 12 - x; y = 12 - y; } const d = Math.hypot(x + 2.5, y + 2.5) + 0.45 * noise(x * 0.5 + 3, y * 0.5); return d < 5.1 ? 3 : d < 6.2 ? 2 : d < 7.2 ? 1 : 0; };
const K = 4, PADQ = 12, GN = (N + 2 * PADQ) * K, blur = [1, 2, 3].map(k => {
    let a = new Float32Array(GN * GN); for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) a[j * GN + i] = lev(Math.floor(i / K) - PADQ, Math.floor(j / K) - PADQ) >= k ? 1 : 0;
    const w = [0, 1, 2, 3, 4, 5].map(q => Math.exp(-q * q / 4.6));
    for (const [di, dj] of [[1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { let s = 0, t = 0; for (let q = -5; q <= 5; q++) { const u = i + di * q, v = j + dj * q; if (u < 0 || v < 0 || u >= GN || v >= GN) continue; s += a[v * GN + u] * w[Math.abs(q)]; t += w[Math.abs(q)]; } b[j * GN + i] = s / t; } a = b; }
    return a; });
const mesa = (x, z) => { const fx = ((x - B0) / C + PADQ) * K - 0.5, fz = ((z - B0) / C + PADQ) * K - 0.5, i = Math.floor(fx), j = Math.floor(fz); if (i < 1 || j < 1 || i > GN - 3 || j > GN - 3) return 0; let h = 0;
    for (const a of blur) { const v = (p, q) => { const I = Math.floor(p), J = Math.floor(q), u = p - I, t = q - J; return mix(mix(a[J * GN + I], a[J * GN + I + 1], u), mix(a[J * GN + GN + I], a[J * GN + GN + I + 1], u), t); }, m = v(fx, fz); if (m < 0.02) continue; h += L * ss(0.44, 0.56, m); }
    return h; };

/* ── THE FACE: 56 x 72 m, its brow away from the board and high, its chin low and near ── */
const FACE = { x: -62, z: -62, a: 29, b: 36 }, Q = Math.SQRT1_2;
const faceUV = (x, z) => { const dx = x - FACE.x, dz = z - FACE.z; return [(dx - dz) * Q / FACE.a, (dx + dz) * Q / FACE.b]; };   // u to the right as the board sees it, v toward the board
const bump = (u, v, cu, cv, ru, rv) => { const d = Math.hypot((u - cu) / ru, (v - cv) / rv); return d < 1 ? (1 - d * d) ** 2 : 0; }, dish = (u, v, cu, cv, ru, rv) => 1 - ss(0.62, 1.05, Math.hypot((u - cu) / ru, (v - cv) / rv));
function face(x, z) {
    const [u, v] = faceUV(x, z), au = Math.abs(u), r = Math.hypot(u * (v > 0 ? 1 + 0.16 * v : 1), v) + 0.025 * fbm(x * 0.12, z * 0.12); if (r > 1.45) return null;
    let h = 20 - 12 * v - 3 * u * u;                                                        // the tilted top
    h += 2.4 * ss(0.74, 0.8, r) - 0.6 * ss(0.86, 1, r);                                     // the headdress: a raised frame all round
    h += 3.4 * bump(au, v, 0.36, -0.37, 0.36, 0.15);                                        // the brow
    h -= 6.2 * dish(au, v, 0.36, -0.13, 0.23, 0.13);                                        // the eyes
    h += 6.2 * (1 - ss(0.05, 0.10 + 0.09 * ss(-0.3, 0.22, v), au)) * ss(-0.42, -0.25, v) * (1 - ss(0.2, 0.28, v)) * (0.55 + 0.45 * ss(-0.3, 0.18, v));   // the nose
    h += 2 * bump(au, v, 0.45, 0.17, 0.26, 0.26);                                           // the cheeks
    h += 2.2 * bump(u, v, 0, 0.47, 0.52, 0.2) - 5.6 * dish(u, v, 0, 0.47 + 0.10 * u * u, 0.4, 0.065);   // the lips and the mouth
    h += 2 * bump(u, v, 0, 0.72, 0.3, 0.14);
    return { r, h, u, v, dark: Math.max(dish(au, v, 0.36, -0.13, 0.23, 0.13), dish(u, v, 0, 0.47 + 0.10 * u * u, 0.4, 0.065)) };
}
/* ── THE PYRAMID: seven tiers, turned a little; the stair up its south face is a ramp row (below) ── */
const PYR = { x: 2, z: -80, half: 24.5, tier: 2.6, rot: 0.42 }, pyrUV = (x, z) => { const c = Math.cos(PYR.rot), s = Math.sin(PYR.rot), dx = x - PYR.x, dz = z - PYR.z; return [dx * c + dz * s, -dx * s + dz * c]; };
const pyr = (x, z) => { const [u, v] = pyrUV(x, z), d = PYR.half - Math.max(Math.abs(u), Math.abs(v)); if (d <= -0.5) return 0; let h = 0; for (let i = 0; i < 7; i++) h += PYR.tier * ss(-0.45, 0.45, d - i * C); return h; };
/* ── THE CANYON: a bent cut south-east ── */
const CAN = [[-46, 112], [-14, 82], [22, 66], [52, 52], [70, 22], [96, -8], [118, -40]];
const canD = (x, z) => { let m = 1e9; for (let i = 0; i + 1 < CAN.length; i++) { const [ax, az] = CAN[i], [bx, bz] = CAN[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
/* round pieces: [x, z, radius, height] low table rocks; [x, z, radius, depth] craters */
const TABLES = [[84, 58, 19, 8.5], [84, 58, 12, 13], [40, 98, 15, 7], [-96, 16, 14, 6.5], [-96, 16, 8, 10.5], [66, -72, 13, 5.5]], CRATERS = [[-58, 42, 13, 3.2], [40, -44, 6.5, 1.6], [-34, 66, 7, 1.8], [104, -20, 10, 2.6], [-84, -14, 6, 1.6], [2, 44, 5, 1.2]];

function land(x, z) {
    const d = Math.hypot(x, z), m = Math.max(Math.abs(x), Math.abs(z)), off = ss(24, 38, m);   // off the board: 0 on it, 1 well past it
    let h = -(Math.max(0, d - 34) ** 2) / 620 - Math.min(60, Math.max(0, d - 106) ** 2 / 7) + off * 0.9 * fbm(x * 0.06, z * 0.06);            // the ball curves away
    if (x < -30 || z > 40) h += off * ss(38, 60, d) * 0.8 * Math.sin(x * 0.42 + z * 0.2 + 2 * noise(x * 0.05, z * 0.05)) * ss(0.1, 0.5, noise(x * 0.02 + 5, z * 0.02) + 0.4);   // dunes
    for (const [cx, cz, r, q] of CRATERS) { const t = Math.hypot(x - cx, z - cz) / r; if (t < 1.7) h += t < 1 ? mix(-q, q * 0.38, t * t * t) : q * 0.38 * (1 - ss(1, 1.7, t)); }
    { const w = canD(x, z) + 1.6 * fbm(x * 0.13, z * 0.13); h -= 9 * (1 - ss(6.2, 8.4, w)) + 1.6 * (1 - ss(8.4, 13, w)); }
    const g = h; h += mesa(x, z);
    for (const [cx, cz, r, q] of TABLES) { const t = r - Math.hypot(x - cx, z - cz) + 2.4 * fbm(x * 0.16, z * 0.16); if (t > -5) h = Math.max(h, g + q * (0.3 * ss(-5, 0, t) + 0.7 * ss(0, 1.8, t))); }
    h += pyr(x, z);
    const f = face(x, z); if (f) { const g0 = g, up = f.h - g0, k = 1 - f.r; h = Math.max(h, g0 + up * (0.52 * ss(-0.44, 0, k) + 0.48 * ss(-0.05, 0.06, k)) + 0.5 * fbm(x * 0.3, z * 0.3) * ss(-0.4, -0.1, k)); }
    return h;
}

function whole(src) {
    const F = [], props = [], bx = x => r2(B0 + (x + 0.5) * C), P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    /* what stands on the land stands at the land's height (the curve is steep far out) */
    const G = (key, x, z, o) => P(key, x, z, o);
    const nh = Math.round(2 * HX / RES) + 1, hb = Buffer.alloc(nh * nh * 2); for (let j = 0; j < nh; j++) for (let i = 0; i < nh; i++) hb.writeInt16LE(Math.round(land(-HX + i * RES, -HX + j * RES) * 100), (j * nh + i) * 2);
    const out = new Uint8Array(W * W).fill(3), top = new Uint8Array(W * W), pad = (W - N) / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y + pad) * W + x + pad, t = TALL[at(x, y)]; out[k] = t ? 3 : 0; if (t) top[k] = Math.round(t * 4); }

    /* THE COVER: red outcrops, two squares long or one, and a rover for each team that did not make it */
    const twin = (key, x, y, o) => { P(key, B0 + x * C, B0 + y * C, o); P(key, -(B0 + x * C), -(B0 + y * C), Object.assign({}, o, { face: ((o && o.face || 0) + 180) % 360 })); };
    twin('wdes_rock_2_red', 7.5, 1.95, { face: 82, h: 3.7 }); twin('wdes_rock_1_red', 7.62, 2.72, { face: 30, h: 1.5 }); twin('wdes_rock_3_red', 7.2, 1.2, { face: 10, h: 1.2 });
    twin('wdes_rock_2_red', 4.05, 5.5, { face: 8, h: 3.7 }); twin('wdes_rock_1_red', 3.3, 5.62, { face: 120, h: 1.7 }); twin('wdes_rock_3_red', 4.8, 5.3, { face: 200, h: 1.2 });
    twin('wdes_rock_1_red', 10.5, 3.5, { face: 25, h: 2.6 }); twin('wdes_rock_3_red', 10.82, 3.8, { face: 70, h: 1.1 }); twin('wdes_rock_1_red', 11.5, 4.5, { face: 160, h: 2.9 }); twin('wdes_rock_3_red', 11.2, 4.25, { face: 0, h: 1 });
    twin('mars_rover', 4.5, 4.5, { face: 95, span: 3.1 });

    /* ROUND IT */
    const S = src.terrain.features, b = S.find(q => q.id === 'spc:mars:roverbay'), l = S.find(q => q.id === 'spc:mars:roverbay:look'); if (!b || !l) throw new Error('mars: no Rover Bay in the story room');
    const RB = [70, -36, 250]; F.push({ k: 'plateau', x: RB[0], z: RB[1], r: 20, h: 0.4, edge: 5, bare: true });
    F.push(Object.assign(JSON.parse(JSON.stringify(b)), { id: 'pvp:mars:bay', x: RB[0], z: RB[1], rot: RB[2], hollow: false }), Object.assign(JSON.parse(JSON.stringify(l)), { id: 'pvp:mars:bay:look', x: RB[0], z: RB[1], rot: RB[2] }));
    G('mars_rover', 51, -28, { face: 240 }); G('ind_container', 55, -46, { face: 340 }); G('dish', 50, -40, { face: 200, h: 3.4 }); G('generator', 53.5, -21, { face: 70 }); G('flood_mast', 46, -34); G('flood_mast', 56, -16, { noLight: true }); G('iso_tank', 50, -52, { face: 20 });
    G('tripod_big', 86, 57, { face: 300 }); G('antenna_dish', 41, 40, { face: 300, h: 4 }); G('brass_telescope', 30, 38, { face: 130 }); G('flood_mast', 34, 34); G('satellite', -40, 44, { face: 60, y: 0.5 });
    G('campfire', -44, -4); G('cot', -47, -6, { face: 40 }); G('folding_chair', -42, -6, { face: 200 }); G('psx_supply_crate_1', -46, -1, { face: 20 }); G('psx_supply_crate_1_2', -44.6, 0.4, { face: 70 }); G('signpost', -36, 6, { face: 90 }); G('flood_mast', -39, -10);
    [[-34, 14, 3.4], [-38, 17, 1.8], [30, -32, 3.8], [33.5, -30, 1.7], [-16, 36, 3.2], [-19, 34, 1.5], [36, 14, 4.2], [38.5, 11, 2], [14, -36, 3], [17, -37, 1.6], [-30, 34, 2.4], [-60, 14, 5], [-64, 18, 2.4], [22, 44, 3.6], [26, 46, 1.8], [58, 2, 4.6], [60, 6, 2], [-20, 58, 4.4], [-70, 40, 4], [-52, 70, 5], [44, -62, 5], [48, -58, 2.2], [-28, -92, 5], [-6, -52, 3.4], [-2, -50, 1.6], [28, 84, 4.6], [70, 86, 5]].forEach(([x, z, h], i) => G(h > 2.7 ? 'wdes_rock_2_red' : 'wdes_rock_1_red', x, z, { face: (i * 77) % 360, h }));

    /* ── THE CANALS (2026-12-28, the visual pass): the lines the old maps drew on Mars, lying in the dust round the board as cold light: a broken ring, one line to each
       thing that looks back (the Face, the Pyramid, the far mesa, the crater), a round "oasis" where they meet. The Face's eyes burn the same light ── */
    { const D = require('../pvp-dress.js').kit('pvp:mars', F, props), TEAL = 0x2fe0c8, ROSE = 0xff5a86, bed = [], rows = [];
      const w = (pts, wd) => { const q = D.walk(pts, 0.7).map(([x, z], i, l) => i && i < l.length - 1 ? [x + 0.3 * noise(x * 0.23, z * 0.23), z + 0.3 * noise(x * 0.23 + 40, z * 0.23)] : [x, z]); bed.push({ pts: q, w: wd * 2 + 0.35, tint: 0xa85a48, gain: 1.7, key: 'mars_2', uv: 6, step: 0.7, y: 0.12 }); rows.push({ pts: q, w: wd * 0.8, tint: 0x18a894, glow: 0.42, y: 0.15, step: 0.7 }); };   // (a hand's wander in every line: dug, not ruled)
      const oasis = (x, z, r) => { w(D.ring(x, z, r), 0.2); w(D.ring(x, z, r * 0.58), 0.1); };
      const run = (a, b, r0, r1) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d; w([[a[0] + ux * r0, a[1] + uz * r0], [b[0] - ux * r1, b[1] - uz * r1]], 0.18); };
      const O0 = [0, 0], O1 = [-36, -36], O2 = [2, -46], O3 = [44, 44], O4 = [-41, 27], O5 = [44, -20]; [[O0, 3.3], [O1, 3.4], [O2, 2.6], [O3, 3], [O4, 2.4], [O5, 2.4]].forEach(([o, r]) => oasis(...o, r));
      run(O0, [-20, -30], 3.3, 0); run([-20, -30], O2, 0, 2.6); run(O0, [20, 30], 3.3, 0); run([20, 30], [0, 62], 0, 0);
      run(O1, O2, 3.4, 2.6); run(O2, O5, 2.6, 2.4); run(O5, O3, 2.4, 3); run(O4, O1, 2.4, 3.4); run(O3, [0, 62], 3, 0); run([0, 62], O4, 0, 2.4); run(O3, [74, 53], 3, 0); run(O4, [-74, 40], 2.4, 0); run(O2, [2, -54.5], 2.6, 0); run(O1, [-47, -47], 3.4, 0);
      D.lines('canals', bed.concat(rows));
      for (const s of [-1, 1]) { const ua = s * 0.36 * FACE.a, vb = -0.06 * FACE.b, x = FACE.x + (ua + vb) * Q, z = FACE.z + (vb - ua) * Q; D.lamp(x, z, 5, TEAL, 2.6, 26, 13); }
      P('ship_martian', -30, -78, { y: 27, sunk: true, face: 40, span: 17 }); D.lamp(-30, -78, 24, ROSE, 2.6, 46, 14);
      P('crystal_cluster', -36, -36, { h: 2.6, gem: 'aquamarine', face: 20 }); P('crystal_cluster', 44, 44, { h: 2.2, gem: 'aquamarine', face: 110 }); P('crystal_cluster', 44, -20, { h: 1.6, gem: 'amethyst', face: 200 }); P('crystal_cluster', -41, 27, { h: 1.7, gem: 'amethyst', face: 300 });
      D.lamp(-27, 2, 4, ROSE, 2, 26); D.lamp(27, -2, 4, TEAL, 1.8, 26); D.lamp(2, -58, 3, 0xffa24e, 2.2, 30); D.lamp(0, 0, 3.4, TEAL, 0.9, 12);
      P('ship_space', 0, 0, { open: true, world: 'NONE', sky: 'mars', skyGain: 1.6, skyTurn: 180, far: 330, sunk: true, y: 0 }); }

    /* THE GROUND'S SHEETS: red dust; the darker rock on the mesas, the Face and every steep; pale sand in the dunes and the craters' floors */
    const PAL = ['mars', 'mars_2', 'desert', 'moon_2'], pr = 1.75, np = Math.round(2 * HX / pr), paint = new Uint8Array(np * np);
    for (let j = 0; j < np; j++) for (let i = 0; i < np; i++) { const x = -HX + (i + 0.5) * pr, z = -HX + (j + 0.5) * pr, w = fbm(x * 0.07, z * 0.07), f = face(x, z), s = Math.hypot(land(x + 1, z) - land(x - 1, z), land(x, z + 1) - land(x, z - 1)) / 2; let c = 1;
        if (s > 0.55 || f && f.r < 1.25 && f.dark > 0.3) c = 2; else if (mesa(x, z) > 0.8 || pyr(x, z) > 1) c = 2; else if (f && f.r < 1) c = 1; 
        for (const [cx, cz, r] of CRATERS) if (Math.hypot(x - cx, z - cz) < r * 0.55 + w) c = 4;
        paint[j * np + i] = c; }
    /* tyre tracks from each start round the boulders to the rover that stopped */
    const marks = []; for (const s of [1, -1]) { const pt = []; for (let i = 0; i <= 14; i++) { const t = i / 14, a = [[-21, 17], [-22, -8], [-8.6, -7]]; pt.push([0, 1].map(k => (1 - t) ** 2 * a[0][k] + 2 * t * (1 - t) * a[1][k] + t * t * a[2][k])); }
        for (let i = 1; i < pt.length; i++) { const [ax, az] = pt[i - 1], [cx, cz] = pt[i], q = Math.hypot(cx - ax, cz - az), nx = -(cz - az) / q * 0.7, nz = (cx - ax) / q * 0.7; for (const e of [-1, 1]) marks.push({ k: 'line', x0: r2(s * (ax + e * nx)), z0: r2(s * (az + e * nz)), x1: r2(s * (cx + e * nx)), z1: r2(s * (cz + e * nz)), w: 0.34, color: 0x3a1a10 }); } }

    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, floor: 'mars', apron: 'mars', openLight: 1.7, floorColor: 0xffffff, apronColor: 0xffffff, plate: { x: 0, z: r2(-HX), y: 5 }, lights: [] });
    shell.look = { name: 'MARS', retro: { enabled: true, preset: 'faded', pixelSize: 1, ditherStrength: 0.36, grain: 0.03, tintAmount: 0.14, levels: 28 }, cin: { vignette: true, vigAmount: 0.4, vigSize: 0.5 }, nightMood: 0.2, bloom: 0.4 };   // the story's teal Abyss look turns red dust to mud on a board
    shell.mood = Object.assign({}, shell.mood, { ambient: 1, light: 0xffd2b4 });
    if (shell.atmos) shell.atmos = { kind: 'dust', tier: 'open', zones: [{ kind: 'dust', color: 0xe09a70, speed: 0.5, n: 60, x0: -40, z0: -40, x1: 40, z1: 40 }] };
    const b64 = u => Buffer.from(u).toString('base64'), m = (src.space.round || []).find(q => q.id === 'mars');
    return { label: 'MARS', sub: 'THE PVP BOARD · BELOW THE FACE', kind: 'box', noWalkers: true, of: { room: from, x: r2(m.x0 + 1.5 * m.L), z: r2(m.z0 + m.L / 2) }, typology: 'grid', shell,
        terrain: { oddField: true, res: RES, floor: 'mars', cliff: 'mars_2', path: 'mars_2', cliffTint: '#a87868', noise: { amp: 0, scale: 9 }, crag: false, outer: false, backdrop: false, marks,
            slope: { axis: 'z', pts: [[-200, 0], [200, 0]] },   /* flat: it is what makes a steep face wear the cliff sheet, laid down the face (THE BANKS WEAR THE WALL) */
            hmap: { t: 'i16', res: RES, x0: -HX, z0: -HX, nx: nh, nz: nh, d: b64(hb) }, fieldOut: { nx: W, nz: W, x0: -HX, z0: -HX, C, d: b64(out), top: b64(top) },
            paint: { pal: PAL, t: 'u8', res: pr, x0: r2(-HX + pr / 2), z0: r2(-HX + pr / 2), nx: np, nz: np, d: b64(paint) }, gen: { kind: 'plan', look: 'rock', seed: 7, rim: 0, forceGrow: 0 }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: bx(1), z: bx(11), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: N, layout: 'corner', label: 'Mars', site: 'prebuilt_mars', whole, land, BOARD };
