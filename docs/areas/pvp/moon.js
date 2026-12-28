/* docs/areas/pvp/moon.js: THE MOON, the PvP map (2026-12-25): 13 x 13, the teams in opposite corners of an old crater's floor, the Lander on its shelf over them.
     node bake-pvp-map.js docs/areas/pvp/moon.js
   Laid whole (`whole`), not cut: the story Moon is a ball unrolled into six faces, a raw cut of it is a flat square. Here the ground itself is the small round moon: the
   crater lies on top of a ball (BALL metres) that falls away on every side, so past the crater's rim there is the moon's edge, then black space and the Earth.
   Everything on it comes from the story's Mare (docs/areas/space/districts/M.js): the Lander, the Dish, the Habitat (read out of the story room on every bake), the rover,
   the probe that came down, the camera that filmed it. The heights are one function of place, HEIGHT(): inside the board the same turned half round, curved, never stepped squares.
   Notes: docs/notes/areas-complexes.md "THE MOON, THE PVP MAP". */
'use strict';
const id = 'pvp_moon', from = 'site_prebuilt_moon_plots', C = 3.5, L = 1.75, N = 13, W = 73, HW = W * C / 2, FLAT = 34, BALL = 88, K = Math.SQRT1_2;
const r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

/* THE SOLID SQUARES, north at the top: # a boulder, C a container (two squares), R the rover, P the probe. The levels come from HEIGHT() (the plan of both: the notes). */
const BOARD = [
    '.......#.....',
    '.....#.......',
    '.............',
    '...........CC',
    '.............',
    '..R......#...',
    '.............',
    '...#......P..',
    '.............',
    'CC...........',
    '.............',
    '.......#.....',
    '.....#.......'];
const EARTH = { at: [-168, -54, -168], size: 5.2 };   // metres from the middle; the ball is 12 m x size
const TOP = { '#': 2.75, C: 2.5, R: 1.75, P: 1.75 };   // how tall a solid square stands to a shot, metres

/* u, v = squares east / south of the board's middle; s runs to team 2's corner (north-east), t to the high corner (north-west) */
const CRATERS = [[-27, -8, 5, 2.4], [-15, -22, 6.5, 2.8], [6, -20, 3.6, 1.8], [22, -9, 5, 2.4], [26, 10, 6, 2.6], [13, 21, 4.4, 2], [-6, 19, 5.4, 2.4], [-20, 13, 4, 2], [-13, 4.6, 1.7, 1], [12.4, -5, 1.6, 0.9], [2.6, 10.2, 1.5, 0.8], [-1, -29, 5, 2.4], [-30, 22, 6, 2.6], [27, 29, 6, 2.6], [30, -26, 7, 3]];   // [u, v, radius, depth m]
const PADS = [[-2.7, -9.1, 2.0, 2 * L], [-11.6, -2.6, 2.1, 2.7 * L], [9.6, 6.8, 3.4, 2.6 * L], [11.8, -12.6, 2, 0.4], [-7.75, -7.0, 1.55, 2.35 * L], [3.6, -11.2, 2.2, 1.9 * L]];     // [u, v, radius, height]: the Lander's, the Dish's, the Habitat's, the rover's yard, the set's lounge, the drive-in's screen
function HEIGHT(u, v) {
    const s = (u - v) * K, t = -(u + v) * K, r = Math.hypot(u, v), m = r * C, half = 0.21, up = (d, at) => clamp((d - at) / (2 * half) + 0.5, 0, 1), sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
    let h = 0;
    /* THE BIG CRATER: longer from start to start; its worn wall comes into the board's two free corners as two curved terraces, then climbs to the rim */
    const e = Math.hypot(s / 11.5, t / 7.42), q = 7.42, crest = L * (1.5 + 2.6 * t * t / (s * s + t * t + 1e-6));
    const wall = L * up(e * q, 0.812 * q) + L * up(e * q, 1.0 * q) * clamp(Math.abs(t) / 5, 0, 1), over = lerp(wall, Math.max(wall, crest), sm((e - 1.12) / 0.2));
    h = e < 1.34 ? over : lerp(crest, 0, sm((e - 1.34) / 0.75));
    /* THE FRESH CRATER in the middle: a round floor, a raised lip open toward each team */
    const a = Math.abs(Math.atan2(Math.abs(s), Math.abs(t))) , lip = Math.min(up(r, 2.53), 1 - up(r, 3.82), 1 - up(a * Math.max(r, 1), 0.93 * Math.max(r, 1)));
    h += L * lip; if (r < 2.4) h -= 0.3 * sm((2.4 - r) / 0.9);
    /* THE TWO POCKETS: small craters one level down, cover for a unit on the long way round */
    [[-2.5, -4.5], [2.5, 4.5]].forEach(([a0, b0]) => { const d = Math.hypot(u - a0, v - b0); h -= L * (1 - up(d, 1.17)); h += 0.28 * Math.max(0, 1 - Math.abs(d - 1.85) / 0.45); });
    /* outside the board: the story Moon's old craters, small swells, the shelves the big pieces stand on */
    const out = sm((Math.max(Math.abs(u), Math.abs(v)) - 6.6) / 1.4);
    if (out > 0) {
        let o = 0; CRATERS.forEach(([a0, b0, R, D]) => { const d = Math.hypot(u - a0, v - b0) / R; if (d < 1.7) o += d < 1 ? D * (0.35 - 1.35 * (1 - d * d)) : D * 0.35 * Math.pow(1 - (d - 1) / 0.7, 2); });
        o += 0.35 * Math.sin(u * 0.9 + v * 0.4) * Math.cos(v * 0.7 - u * 0.3) + 0.25 * Math.sin(u * 1.7 - v * 1.3 + 2); h += o * out;
        PADS.forEach(([a0, b0, R, H]) => { const d = Math.hypot(u - a0, v - b0); if (d < R + 1.6) h = lerp(H, h, Math.max(1 - out, sm((d - R) / 1.6))); });
    }
    /* THE BALL */
    const f = clamp(m - FLAT, 0, BALL * 0.94); return h - (BALL - Math.sqrt(BALL * BALL - f * f));
}

function whole(src) {
    const F = [], props = [], S = C / 2, G = 2 * W, at = (x, y) => (BOARD[y] || '')[x] || '.', HB = (N - 1) / 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((at(x, y) === '.') !== (at(N - 1 - x, N - 1 - y) === '.')) throw new Error('uneven at ' + x + ',' + y);
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: r2(u * C), z: r2(v * C) }, o || {}));
    /* ── on the board ── */
    let n = 0; const ROCK = [['asteroid_a', 40, 4.3], ['asteroid_b', 200, 4.4], ['asteroid_b', 80, 4.2], ['asteroid_a', 300, 4.5], ['asteroid_a', 150, 4.2], ['asteroid_b', 20, 4.4]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), u = x - HB, v = y - HB;
        if (c === '#') { const k = ROCK[n++ % ROCK.length]; P(k[0], u, v, { face: k[1], span: k[2] }); }
        else if (c === 'C' && at(x + 1, y) === 'C') P('ind_container', u + 0.5, v, { face: 90 });
        else if (c === 'R') P('mars_rover', u, v, { face: 30, span: 3.4 });
        else if (c === 'P') P('satellite', u, v, { face: 130, y: 0.5 }); }
    /* ── round it ── */
    P('lunar_lander_full', -2.7, -9.1, { face: 200, h: 8.5 }); P('dish_big', -11.6, -2.6, { face: 110 });
    const look = (id0, x, z, rot, parts) => F.push({ k: 'arch', id: 'pvp:moon:' + id0, x: r2(x), z: r2(z), rot, y: r2(HEIGHT(x / C, z / C)), parts });
    const story = q => src.terrain.features.find(f => f.k === 'arch' && String(f.id).endsWith(q)), HAB = story('habitat:look'), SOL = story('solar1:look'), FLAG = story('flag:look');
    look('habitat', 9.6 * C, 6.8 * C, 135, HAB.parts); look('flag', -0.7 * C, -8.6 * C, 20, FLAG.parts);
    look('solar1', 13.4 * C, 4.2 * C, 135, SOL.parts); look('solar2', 6.0 * C, 10.6 * C, 135, SOL.parts);
    P('studio_camera', -4.9, -7.6, { face: 45 }); P('studio_light', -5.6, -8.6, { face: 70 }); P('directors_chair', -5.6, -7.3, { face: 50 });
    P('flood_mast', -0.9, -10.9); P('flood_mast', 7.4, 9.4); P('flood_mast', -9.4, 5.4, { noLight: true }); P('flood_mast', 9.4, -5.6, { noLight: true });
    P('radio_console', -9.2, -4.2, { face: 120 }); P('generator', -9.9, -4.9, { face: 90 }); P('cable_drum', -9.4, -1.6, { face: 20 });
    P('escapepod', 11.8, -12.6, { face: 250 }); P('astronaut', 10.4, -11.4, { face: 100 }); P('rocket_engine', -14.4, 9.4, { face: 70 }); P('hullplate', -11.6, 11.6, { face: 200 }); P('nacelle', 15.8, -4.2, { face: 40 });
    P('ind_container', 13.2, 9.4, { face: 20 }); P('telescope', 7.9, -9.4, { face: 330 }); P('dockring', -17, -7, { face: 60 });
    [[-8.4, 1.2, 'a', 4], [-9.6, 8.6, 'b', 5], [8.8, -1.4, 'b', 4], [9.4, -9, 'a', 5], [1.2, -9.2, 'b', 4], [-1.6, 9.2, 'a', 4.4], [4.4, 13, 'b', 7], [-9.9, -9.4, 'a', 5], [8.2, 12.6, 'a', 5], [-16.6, 1.4, 'b', 8], [16.4, 1.6, 'a', 7], [3.8, -15, 'a', 8], [-10.6, -14.2, 'b', 6], [-5, 14.4, 'b', 8], [-16, 16, 'a', 9], [18, -15.6, 'b', 9], [-20, -3, 'a', 6], [19, 15, 'b', 8]].forEach((q, i) => P('asteroid_' + q[2], q[0], q[1], { face: i * 67 % 360, span: q[3] }));
    [[-7.4, -2.4], [-7.6, 3.6], [7.6, 2.4], [7.4, -3.4], [2.8, 7.6], [-3.4, 7.8], [3.2, -7.7], [-9, 11], [10.8, -2.6], [5.6, 8], [-1.4, -12.6], [-13.4, -6.2]].forEach((q, i) => P('cave_stone', q[0], q[1], { face: i * 50 }));
    /* the black, the stars and the Earth low over the high corner's rim (three-renderer.js ship_space): the solar system's own builder stays in the story room */
    props.push({ key: 'ship_space', open: true, world: 'THE EARTH', at: EARTH.at, size: EARTH.size, far: 330, x: 0, z: 0, y: 0, face: 180, glow: 1.4, turn: 2.6, sunk: true, sky: 'moon', skyGain: 1.5 });
    /* ── THE SET (2026-12-28, the visual pass): the people who filmed it never left. Their lounge stands on the rim in studio light, a mirror ball over the rug, a drive-in's
       screen beside the Lander; crystals grow in the old craters. All of it off the board ── */
    const marks = [];
    { const D = require('../pvp-dress.js').kit('pvp:moon', F, props), PINK = 0xff4fb0, CYAN = 0x4fd8ff, AMB = 0xffa24e, cu = -7.75, cv = -7.0;
      P('shag_rug', cu, cv, { face: 45 }); P('egg_chair', cu - 0.55, cv + 0.1, { face: 75 }); P('egg_chair', cu + 0.1, cv - 0.6, { face: 20 }); P('curved_couch', cu - 0.62, cv - 0.62, { face: 45 }); P('lava_lamp_floor', cu - 1.0, cv - 0.1, { h: 1.9 }); P('lava_lamp_floor', cu - 0.1, cv - 1.05, { h: 1.9 });
      P('grand_piano', cu + 0.95, cv - 0.75, { face: 330 }); P('jukebox', cu - 0.9, cv + 0.75, { face: 100 }); P('palm_tree', cu - 1.15, cv - 1.05, { h: 4.4 });
      P('mirror_ball', cu, cv, { y: 5.4, h: 2.0 }); D.lamp(cu * C, cv * C, 5.2, PINK, 2.2, 24, 4.2); P('studio_light', cu + 0.9, cv + 0.85, { face: 225, h: 3 }); D.lamp((cu + 0.75) * C, (cv + 0.7) * C, 2.7, CYAN, 1.8, 20);
      P('movie_screen', 3.6, -11.2, { face: 335, span: 15 }); D.lamp(3.4 * C, -10.1 * C, 4, CYAN, 2.2, 26, 0); P('car_cadillac', 2.0, -9.6, { face: 160 }); P('public_phone', 5.2, -9.7, { face: 330, h: 2.4 });
      [[-7.5, 4.8, 2.2, 'amethyst'], [-8.4, 5.6, 1.4, 'amethyst'], [8.3, -6.6, 2.4, 'aquamarine'], [9.2, -7.4, 1.5, 'aquamarine'], [-6.2, 9.4, 1.8, 'amethyst'], [8.2, 4.0, 1.5, 'amethyst'], [-15, -21, 4, 'aquamarine'], [-8.6, -0.8, 1.6, 'aquamarine']].forEach((q, i) => P('crystal_cluster', q[0], q[1], { h: q[2], gem: q[3], face: i * 77 % 360 }));
      P('ship_barbarella', 6.5, -17, { y: 13, sunk: true, face: 215, span: 13 }); D.lamp(6.5 * C, -17 * C, 11, PINK, 1.8, 40, 7);
      D.lamp(9.6 * C, 5.4 * C, 3, AMB, 1.8, 22); D.lamp(-7.6 * C, 3.4 * C, 4, PINK, 2.2, 30); D.lamp(7.8 * C, -4.2 * C, 4, CYAN, 2.2, 30);   // the set's two colours over the crater: pink from the west, blue from the east
      /* the buggy's joyride: one loop out of each start, round and off over the rim */
      for (const s of [1, -1]) { const pt = []; for (let i = 0; i <= 64; i++) { const t = i / 64, a = -2.4 + t * 9.6, r = 4.4 - 1.2 * Math.sin(t * Math.PI); pt.push([s * (-10.5 + Math.cos(a) * r + 9 * (t - 0.5)), s * (15 + Math.sin(a) * r - 6 * (t - 0.5))]); }
          for (let i = 1; i < pt.length; i++) { const [ax, az] = pt[i - 1], [cx, cz] = pt[i], q = Math.hypot(cx - ax, cz - az) || 1, nx = -(cz - az) / q * 0.62, nz = (cx - ax) / q * 0.62; for (const e of [-1, 1]) marks.push({ k: 'line', x0: r2(ax + e * nx), z0: r2(az + e * nz), x1: r2(cx + e * nx), z1: r2(cz + e * nz), w: 0.3, color: 0x3c3c46 }); } } }
    /* ── the ground ── */
    const slope = Buffer.alloc(G * G * 8), g = i => i / 2 - W / 2; for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => slope.writeInt16LE(Math.round(HEIGHT(g(i + a), g(j + b)) * 100), (j * G + i) * 8 + k * 2));
    const out = new Uint8Array(W * W).fill(3), top = new Uint8Array(W * W), B0 = (W - N) / 2; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (B0 + y) * W + B0 + x, c = at(x, y); out[i] = c === '.' ? 0 : 3; if (c !== '.') top[i] = Math.round(TOP[c] * 4); }
    /* the sheets: pale dust, bare dark rock on every steep side (moon_3 where the sun falls on it, moon_2 in its own shade), so a step up reads from both corners */
    const PAL = ['zl_hz_Stone_12__moon_3', 'moon_2'], paint = new Uint8Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const u = g(i + 0.5), v = g(j + 0.5), e = 0.25, h = HEIGHT(u, v), gr = Math.hypot(HEIGHT(u + e, v) - HEIGHT(u - e, v), HEIGHT(u, v + e) - HEIGHT(u, v - e)) / (2 * e * C), far = Math.hypot(u, v) * C > FLAT + 12; let c = 0;
        if (!far && gr > 0.2) c = (HEIGHT(u + e, v) - HEIGHT(u - e, v)) * 0.45 + (HEIGHT(u, v + e) - HEIGHT(u, v - e)) * 0.3 < 0 ? 1 : 2; paint[j * G + i] = c; }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: r2(-HW), y: 5 }, lights: [], openLight: 1.05 }); shell.sky = Object.assign(shell.sky, { night: 0, scenery: 'none' }); shell.mood = Object.assign(shell.mood, { night: 0, ambient: 1 }); shell.atmos = { kind: 'dust', tier: 'open', zones: [{ kind: 'dust', color: 0xd0d4dc, speed: 0.3, n: 60, x0: -35, z0: -35, x1: 35, z1: 35 }] };
    return { label: 'THE MOON', sub: 'THE PVP BOARD · THE CRATER UNDER THE LANDER', kind: 'box', noWalkers: true, of: { room: from, x: 808.5, z: 162.75 }, typology: 'grid', shell,
        terrain: { marks, res: S, tileM: src.terrain.tileM, floor: 'moon', cliff: 'moon_2', path: 'moon_2', noise: { amp: 0, scale: 10 }, crag: false, outer: false, backdrop: false, oddField: true,
            slope: { cells: { res: S, x0: -HW, z0: -HW, nx: G, nz: G, d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -HW, z0: -HW, C, d: Buffer.from(out).toString('base64'), top: Buffer.from(top).toString('base64') },
            paint: { pal: PAL, t: 'u8', res: S, x0: r2(-HW + S / 2), z0: r2(-HW + S / 2), nx: G, nz: G, d: Buffer.from(paint).toString('base64') }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: -5 * C, z: 5 * C, face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: N, layout: 'corner', label: 'Moon', site: 'prebuilt_moon', whole, HEIGHT, BOARD };
