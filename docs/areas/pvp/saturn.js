/* THE PVP MAP OF SATURN (2026-12-25): a landing ground on the golden cloud deck, 13 x 13 with the teams in opposite corners, the rings over the horizon behind
   team 2. Laid whole (`whole`, bake-pvp-map.js), not cut: the story's Saturn is a ball whose net is bent in the draw, and a story fight there plays the whole planet.
   From above the board IS Saturn: the round mound in the middle is the planet, the two arcs of fallen ring rock are its rings. The ground falls away all round
   like a small world's, so no edge of the board or the room is ever seen.
     node bake-pvp-map.js docs/areas/pvp/saturn.js
   Notes: docs/notes/areas-complexes.md "SATURN, THE PVP MAP". */
'use strict';
const id = 'pvp_saturn', from = 'site_prebuilt_moon_plots', AT = { x: -113.75, z: 173.25 };   // the Hexagon's landing
/* . deck  1 2 levels of 1.75 m  I pale ring rock (solid)  R dark ring rock (solid); a lower case letter = a deck square with one corner drawn up to the level beside it */
const BOARD = [
    '2221.........',
    '221a.II......',
    '21a.....R....',
    '1a.....I.I...',
    '....a111b....',
    '....11111.I..',
    '.R..11111..R.',
    '..I.11111....',
    '....c111d....',
    '...I.I.....d1',
    '....R.....d12',
    '......II.d122',
    '.........1222'];

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, W = 73, PAD = 30, H2 = W * C / 2, r2 = v => Math.round(v * 100) / 100, F = [], props = [];
    const at = (x, y) => (BOARD[y] || '')[x], sq = (x, y) => [r2((x - 6.5) * C), r2((y - 6.5) * C)];
    const lv = c => c === '1' ? L : c === '2' ? 2 * L : 0, smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = t => t * t * (3 - 2 * t); return (hash(i, j) * (1 - f(u)) + hash(i + 1, j) * f(u)) * (1 - f(v)) + (hash(i, j + 1) * (1 - f(u)) + hash(i + 1, j + 1) * f(u)) * f(v); };
    /* ── the ground (metres of the room's middle): a small world's curve, long dunes, and the rim ledges that carry the two high corners on past the board ── */
    const BALL = 125, FLAT = 27;
    const ledge = (x, z) => { const u = Math.abs(x + z) * Math.SQRT1_2 / C, v = (x - z) * Math.SQRT1_2 / C, w = v * (x + z > 0 ? -1 : 1), e = 6.3 + 0.012 * w * w + 0.5 * (noise(w * 0.35 + 9, 3) - 0.5);
        return 2 * L * smooth(e - 0.6, e + 1.4, u) * (1 - smooth(13, 17, u)) * (1 - smooth(5.5, 9, Math.abs(w))); };
    const ground = (x, z) => { const r = Math.hypot(x, z), t = Math.max(0, r - FLAT), k = smooth(24, 60, Math.max(Math.abs(x), Math.abs(z)));
        const d = Math.hypot(x + 150, z - 150), dune = (Math.sin(d * 0.17 + 2.2 * noise(x * 0.02 + 5, z * 0.02 + 5)) * 0.9 + (noise(x * 0.05 + 20, z * 0.05 + 20) - 0.5) * 3);
        return -(t < BALL * 0.98 ? BALL - Math.sqrt(BALL * BALL - t * t) : BALL * 0.8 + t - BALL * 0.98) + dune * k + ledge(x, z); };
    const slope = Buffer.alloc(W * W * 8), low = Buffer.alloc(W * W), out = Buffer.alloc(W * W), tall = Buffer.alloc(W * W), clear = Buffer.alloc(W * W, 1);
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
        const x = u - PAD, y = v - PAD, c = x >= 0 && y >= 0 && x < N && y < N ? at(x, y) : null, i = v * W + u; let h;
        if (c == null) h = [[u, v], [u + 1, v], [u, v + 1], [u + 1, v + 1]].map(q => { const g = ground(q[0] * C - H2, q[1] * C - H2), bx = q[0] - PAD, by = q[1] - PAD; if (bx < 0 || by < 0 || bx > N || by > N) return g; let m = 0; for (const a of [bx - 1, bx]) for (const b of [by - 1, by]) m = Math.max(m, lv(at(a, b))); return m; });
        else { h = [0, 0, 0, 0].map(() => lv(c));
            /* the drawn-up corners: which way a, b, c, d rise, and a step's own foot (the level under a 2 rises to it the same way) */
            const up = { a: [x < 4 ? 0 : 3], b: [2], c: [1], d: [x < 9 ? 0 : 3] }[c]; if (up) up.forEach(k => { h[k] = L; }); if (c === '1' && ((x + y === 3 && x > 0 && y > 0) || (x + y === 21 && x < 12 && y < 12))) h[x + y === 3 ? 0 : 3] = 2 * L; }
        h.forEach((q, k) => slope.writeInt16LE(Math.round(q * 100), i * 8 + k * 2));
        if (c === 'I' || c === 'R') { out[i] = 3; tall[i] = 4 * 3.25; }
    }
    /* ── the ground's sheets, the story's own: the gold deck, pale and dark cloud belts lying round the world, the slate of the rim ── */
    const PAL = ['cloud_thick', 'mars_2', 'moon_3', 'storm'], n = 2 * W, paint = Buffer.alloc(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * C / 2 - H2, z = (j + 0.5) * C / 2 - H2, m = Math.hypot(x, z) / C;
        const d = Math.hypot(x + 150, z - 150) - 212 + 6 * (noise(x * 0.03, z * 0.03) - 0.5), b = ((d % 62) + 62) % 62;
        let c = b > 52 && b < 54.4 ? 2 : b > 24 && b < 28 ? 2 : b > 38 && b < 41 ? 3 : 0; if (ledge(x, z) > 0.5) c = 3; paint[j * n + i] = c; }
    /* ── props: a square of the board (its middle), room metres worked out here ── */
    const P = (key, x, y, o) => { const q = sq(x + 0.5, y + 0.5), p = Object.assign({ key, x: q[0], z: q[1], face: 0 }, o || {}); props.push(p); return p; };
    /* the fallen ring: pale rock and dark, each filling its square; the arcs run on past the board and close behind the two ledges */
    const foot = (x, y, d) => { const q = sq(x + 0.5, y + 0.5); return r2((x >= 0 && y >= 0 && x < N && y < N ? 0 : ground(q[0], q[1])) - d); };   // (buried this deep: the pieces' flat feet never show)
    const pale = (x, y, h, o) => P('wdes_rock_2', x, y, Object.assign({ h, sunk: true, y: foot(x, y, 0.08 * h), face: Math.round(hash(x * 9 | 0, y * 7 | 0) * 360) }, o || {}));
    const rock = (x, y, s, o) => P(hash(x | 0, 5 + y | 0) > 0.5 ? 'asteroid_a' : 'asteroid_b', x, y, Object.assign({ span: s, sunk: true, y: foot(x, y, 0.14 * s), face: Math.round(hash(x * 5 | 0, y * 11 | 0) * 360) }, o || {}));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y); if (c === 'I') pale(x, y, r2(3.3 + 0.9 * hash(Math.min(x, 12 - x), 4))); else if (c === 'R') rock(x, y, 3.9); }
    for (let k = 0; k < 44; k++) { const t = k / 44 * Math.PI * 2, j = hash(k, 3) - 0.5, u = Math.cos(t) * 15.5, v = Math.sin(t) * (5.2 + j * 1.6), x = 6 + (u + v) * Math.SQRT1_2, y = 6 + (u - v) * Math.SQRT1_2; if (x > -1.6 && y > -1.6 && x < 13.6 && y < 13.6) continue;
        if (hash(k, 8) > 0.45) { const h = r2(2.2 + 3.6 * hash(k, 1)); pale(x, y, h); } else rock(x, y, r2(2 + 3.4 * hash(k, 2))); }
    /* the landing: the ship down behind team 1, the camp by it, the wreck of an earlier one to the north-west */
    P('spaceship_fly', -7, 19, { face: 40, span: 17, floor: true });
    P('flood_mast', -2.4, 14.5, { light: { intensity: 0.5 } }); P('flood_mast', 15.2, -2.2, { light: { intensity: 0.5 } }); P('camping_tent', -4.6, 11, { face: 80 }); P('campfire', -2.8, 9.6); P('folding_chair', -3.4, 8.7, { face: 150 }); P('steel_table', -4.8, 8.6, { face: 90 }); P('psx_supply_crate_1_2', -2, 12.6); P('psx_supply_crate_1', -2.2, 13.5); P('cable_drum', 0.4, 14.6);
    P('nacelle', 8, -6, { face: 75, floor: true }); P('hullplate', 4.6, -4, { face: 200, floor: true }); P('dockring', 12.4, -7, { face: 200, h: 7, floor: true }); P('lunar_lander', 19, 3, { face: 250, h: 5, floor: true }); P('dish', 16.4, 1.4, { face: 220 }); P('escapepod', 15.6, 5.6, { face: 40, floor: true });
    props.push({ key: 'ship_space', open: true, x: 0, z: 0, y: 0, face: 0, sunk: true, far: 400, rings: { R: 125, r0: 172, r1: 290, lat: 58, az: 45, tint: 0xb48c54 }, sun: [190, 34, 150, 1.6], sky: 'saturn', skyGain: 1.6, skyTurn: 180 });
    /* ── THE STORM'S LIGHT (2026-12-28, the visual pass): the hexagon that turns over Saturn's pole burns up through the sand round the board; bones of something that swam
       in the clouds, a black ship over the high ledge, crystals in the fallen ring ── */
    { const D = require('../pvp-dress.js').kit('pvp:sat', F, props), TEAL = 0x2fe0c8, VIO = 0x9a5cff, AMB = 0xffa24e, hex = (r, a0) => { const o = []; for (let k = 0; k <= 6; k++) { const a = (k * 60 + a0) * Math.PI / 180; o.push([Math.sin(a) * r, Math.cos(a) * r]); } return o; };
      const rows = []; for (const [r, w, g] of [[44, 0.2, 1], [45.2, 0.08, 0.8], [58, 0.2, 0.9], [59.4, 0.08, 0.7], [74, 0.24, 0.9]]) rows.push({ pts: hex(r, 15), w, tint: 0x0c9c88, glow: g, y: 0.09, step: 0.9 });
      D.lines('storm', rows);
      const bone = sq(-10, 1.5); P('deep_whale_bones', -10.5, 1, { h: 12, sunk: true, y: r2(ground(bone[0], bone[1]) - 1.4), face: 35 }); D.lamp(bone[0] + 6, bone[1] + 4, 3.5, TEAL, 2.4, 32);
      P('ship_cosmic_wraith', 1, -9, { y: 17, sunk: true, face: 215, span: 19 }); const sh = sq(1.5, -8.5); D.lamp(sh[0], sh[1], 14, VIO, 2.6, 46, 9);
      [[-1.9, 4.6, 2.6, 'amethyst'], [-2.7, 5.4, 1.6, 'amethyst'], [13.9, 7.4, 2.6, 'amethyst'], [14.7, 6.6, 1.6, 'amethyst'], [4.4, -2.2, 2.4, 'aquamarine'], [7.6, 14.2, 2.4, 'aquamarine'], [-7, -4, 4, 'aquamarine'], [19, 16, 4, 'amethyst'], [-9, 6.4, 2, 'aquamarine']].forEach((q, i) => { const g = sq(q[0] + 0.5, q[1] + 0.5); P('crystal_cluster', q[0], q[1], { h: q[2], gem: q[3], face: i * 77 % 360, sunk: true, y: foot(q[0], q[1], 0.1) }); });
      { const g = sq(-2.4, 9.4); D.lamp(g[0], g[1], 2.6, AMB, 2, 24); } { const g = sq(14.4, 3); D.lamp(g[0], g[1], 3, VIO, 2, 28); } D.lamp(0, 0, 3.6, TEAL, 1.5, 16); }
    /* the landing pad, the middle: a round deck one level up, the storm's hexagon in light on it, sand drifted up against its foot */
    { const parts = [], R = 9.15, cyl = (r, y, h, key, tint, x) => parts.push(Object.assign({ s: 'cyl', p: [0, r2(y), 0], r, h, seg: 72, key, tint, uv: 3.5, gain: 1.5 }, x || {}));
      cyl(R + 0.35, -0.6, 1.7, 'urban:MetalPanel2a', 0x8a8478, { r2: R + 0.05 }); cyl(R + 0.12, 1.1, 0.5, 'panel60', 0xd8cfba); cyl(R + 0.2, 1.38, 0.14, null, 0xffc866, { glow: 0.9 }); cyl(R, 1.6, 0.17, 'panel60', 0xcfc4ac);
      cyl(R - 0.25, 1.772, 0.006, null, 0x3a3630, { ri: R - 0.6 }); cyl(R - 1.0, 1.772, 0.006, null, 0xc89a48, { ri: R - 1.2 });
      const hx = (r, t, col, glow) => { for (let k = 0; k < 6; k++) { const a = (k * 60 + 45) * Math.PI / 180, q = r * Math.cos(Math.PI / 6); parts.push({ s: 'box', p: [r2(Math.sin(a) * q), 1.775, r2(Math.cos(a) * q)], ry: -(k * 60 + 45), size: [r2(r + t * 0.58), 0.02, t], tint: col, glow, sides: false }); } };
      hx(7.2, 0.5, 0x3a3630, 0); hx(6.3, 0.16, 0xffd68a, 0.9); hx(3.4, 0.16, 0x0c9c88, 1.1); hx(4.9, 0.08, 0x0c9c88, 0.9);
      F.push({ k: 'arch', id: 'pvp:sat:pad', x: 0, z: 0, rot: 0, y: 0, parts }); }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, h: 60, wallH: 60, floor: 'desert', lights: [], plate: { x: 0, z: -H2, y: 5 }, openLight: 1.2 });
    delete shell.apronColor; delete shell.floorColor; shell.mood = Object.assign({}, shell.mood, { ambient: 0.8, light: 0xffe8c0 }); shell.atmos = { kind: 'dust', tier: 'open', zones: [{ kind: 'dust', color: 0xe8d0a0, speed: 1.2, n: 90, x0: -40, z0: -40, x1: 40, z1: 40 }] };
    shell.sky = Object.assign({}, shell.sky, { night: 1, lock: true, scenery: 'none', tint: 0x02030a, tintAmt: 1, nebula: 0.4, doors: false });
    const grid = b => ({ res: C, x0: -H2, z0: -H2, nx: W, nz: W, d: b.toString('base64') });
    return { label: 'SATURN', sub: 'THE PVP BOARD · THE FALLEN RING', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 1.75, oddField: true, floor: 'desert', cliff: 'moon_3', path: 'moon_3', noise: { amp: 0, scale: 9 }, backdrop: false, outer: false,
            slope: { cells: { res: C, x0: -H2, z0: -H2, nx: W, nz: W, d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -H2, z0: -H2, C, d: out.toString('base64'), top: tall.toString('base64') }, keepClear: grid(clear),
            paint: { pal: PAL, t: 'u8', res: C / 2, x0: r2(-H2 + C / 4), z0: r2(-H2 + C / 4), nx: n, nz: n, d: paint.toString('base64') }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: sq(1.5, 11.5)[0], z: sq(1.5, 11.5)[1], face: 0 }, placed: true,
        battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Saturn', site: 'prebuilt_saturn', whole, BOARD };
