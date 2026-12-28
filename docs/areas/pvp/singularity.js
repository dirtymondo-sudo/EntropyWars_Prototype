/* docs/areas/pvp/singularity.js: THE SINGULARITY, the PvP map (2026-12-25): 13 x 13, the teams in opposite corners of a last piece of ground over the black hole.
     node bake-pvp-map.js docs/areas/pvp/singularity.js
   Laid whole (`whole`), not cut: the story Singularity is a ball unrolled into six faces, a raw cut of it is a flat square. The ground is one torn piece of the
   Accretion Rim, bitten round on two sides: the board's two free corners are open drops with the hole's burning disc under them (terrain.void, open sky nobody
   stands in). The low ridges are the two arms of a spiral round the middle, so the board is the same turned half round by its nature.
   Everything on it stands in the story's districts D + A (docs/areas/space/districts/D.js, A.js). Notes: docs/notes/areas-complexes.md "THE SINGULARITY, THE PVP MAP". */
'use strict';
const id = 'pvp_singularity', from = 'site_prebuilt_moon_plots', C = 3.5, L = 1.75, N = 13, W = 47, HW = W * C / 2, K = Math.SQRT1_2, TAU = Math.PI * 2;
const r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
/* u, v = squares east / south of the board's middle; s runs to team 2's corner (north-east), t to the hole (north-west) */
const uv = (s, t) => [(s - t) * K, -(s + t) * K], st = (u, v) => [(u - v) * K, -(u + v) * K];

/* THE SOLID SQUARES, the first half (each stands again turned half round): [u, v, kind]  # a rock the rim caught, C a crystal */
const SOLID = [[-1, -4, 'C'], [2, -3, '#'], [3, -5, '#'], [-4, -1, '#'], [5, -1, 'C']];
const TOP = { '#': 2.75, C: 2.5 };   // how tall a solid square stands to a shot, metres

/* THE EDGE, a quarter of it in s, t; the bite's round line first, then the horn that curls round the drop, then the far end */
const EDGE = [[0, 5.44], [1.5, 5.52], [2.9, 6.18], [4.1, 7.3], [4.9, 8.9], [5.9, 10.3], [7.3, 10.5], [8.8, 9.3], [10.4, 8.6], [12.2, 7.5], [13.6, 5.6], [14.9, 3.4], [15.4, 1.1]];
const noise = a => 0.55 * Math.sin(a * 7 + 1.3) + 0.3 * Math.sin(a * 13 + 0.4) + 0.25 * Math.sin(a * 23 + 2.2);
const RIM = (() => {   // the closed line, metres, evenly walked: [x, z, nx, nz]
    const q = EDGE.concat(EDGE.slice().reverse().map(p => [p[0], -p[1]])).slice(0, -1), all = q.concat(q.map(p => [-p[0], -p[1]])), n = all.length, line = [];
    for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map(k => all[(i + k + n) % n]);
        for (let k = 0; k < 14; k++) { const w = k / 14, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * w + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * w * w + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * w * w * w); line.push([f(0), f(1)]); } }
    const m = line.map(p => { const r = Math.hypot(p[0], p[1]), out = sm((r - 9.6) / 3), j = 1 + 0.045 * out * noise(Math.atan2(p[1], p[0]) * 1.7); const [u, v] = uv(p[0] * j, p[1] * j); return [u * C, v * C]; });
    const e = []; let left = 0; m.forEach((a, i) => { const b = m[(i + 1) % m.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let w = left; while (w < l) { e.push([a[0] + (b[0] - a[0]) * w / l, a[1] + (b[1] - a[1]) * w / l]); w += 1.4; } left = w - l; });
    return e.map((p, i) => { const a = e[(i - 2 + e.length) % e.length], b = e[(i + 2) % e.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let nx = dz / l, nz = -dx / l; return [p[0], p[1], nx, nz]; });
})();
{ let a = 0; RIM.forEach((p, i) => { const q = RIM[(i + 1) % RIM.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) RIM.forEach(p => { p[2] = -p[2]; p[3] = -p[3]; }); }
const inside = (x, z) => { let c = false; for (let i = 0, j = RIM.length - 1; i < RIM.length; j = i++) { const a = RIM[i], b = RIM[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

/* THE GROUND over the void, metres: two spiral arms one level up, each broken once; outside the board the rim swells */
function HEIGHT(u, v) {
    const [s, t] = st(u, v), r = Math.hypot(s, t); let h = 0;
    const a = Math.atan2(t, s);
    for (let k = 0; k < 2; k++) for (let turn = -1; turn <= 1; turn++) { const w = a + k * Math.PI + turn * TAU; if (w < -0.55 || w > 2.05) continue;   // w falls as the arm runs out
        const R = 5.35 - 0.95 * w - 0.05 * w * w, off = Math.abs(r - R), endA = sm((w + 0.55) / 0.12), endB = sm((2.05 - w) / 0.12), gap = 1;
        h = Math.max(h, L * clamp((0.95 - off) / 0.36, 0, 1) * endA * endB * gap); }
    const out = sm((Math.max(Math.abs(u), Math.abs(v)) - 6.7) / 1.5);
    if (out > 0) { let d = 1e9; for (const p of RIM) d = Math.min(d, Math.hypot(p[0] - u * C, p[1] - v * C));   // the swell dies before the edge, so the crystal rim always covers the ground's own cut
        h += out * sm((d - 1.6) / 5) * (0.9 + 0.8 * Math.sin(u * 0.9 + v * 0.4) * Math.cos(v * 0.7 - u * 0.3) + 1.2 * sm((r - 9) / 3)); }
    return h;
}

function whole(src) {
    const F = [], props = [], S = C / 4, G = 4 * W, HB = (N - 1) / 2, grid = {};
    SOLID.forEach(([u, v, k]) => { [[u, v], [-u, -v]].forEach(([a, b]) => { grid[a + ',' + b] = k; }); });
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: r2(u * C), z: r2(v * C) }, o || {})), Pst = (key, s, t, o) => P(key, ...uv(s, t), o);
    const fly = (key, s, t, y, o) => Pst(key, s, t, Object.assign({ y, sunk: true }, o));
    /* ── on the board ── */
    let n = 0; Object.keys(grid).forEach(q => { const [u, v] = q.split(',').map(Number), i = n++; if (grid[q] === '#') P(i % 4 < 2 ? 'asteroid_a' : 'asteroid_b', u, v, { face: (i * 67) % 360, span: 4.3 }); else P('crystal_cluster', u, v, { face: (i * 80) % 360, h: 2.8, gem: 'topaz' }); });
    /* ── TEAM 1'S END: the camp upstream of the drop (district A), its dish and console turned to the hole ── */
    Pst('camping_tent', -12.6, 1.8, { face: 110 }); Pst('campfire', -10.7, 0.3); Pst('cot', -12.6, -1.4, { face: 40 }); Pst('steel_table', -11.4, -2.9, { face: 45 }); Pst('crt_terminal', -11.4, -2.9, { face: 45, y: 0.78 }); Pst('psx_supply_crate_1_3', -11.2, 3.4, { face: 20 }); Pst('psx_supply_crate_1_2', -12, 4, { face: 70 });
    Pst('radio_console', -9.6, 4.6, { face: 330 }); Pst('antenna_dish', -9.2, 6.6, { face: 315 }); Pst('cable_drum', -8.3, 5.7, { face: 20 }); Pst('generator', -10.6, 5.6, { face: 330 }); Pst('flood_mast', -9.7, -3.4); Pst('telescope', -6.9, 8.7, { face: 330 });
    /* ── TEAM 2'S END: what the rim caught, the wreck of one ship strung the way it goes round the drop ── */
    Pst('nacelle', 11.2, 3.4, { face: 20 }); Pst('rocket_engine', 12.9, 0.4, { face: 70 }); Pst('escapepod', 10.8, -3, { face: 200 }); Pst('hullplate', 10.6, 0.8, { face: 110 }); Pst('hullplate', 12.4, -3.6, { face: 300 }); Pst('astronaut', 11.3, -1.3, { face: 220 }); Pst('dockring', 9.2, 6.4, { face: 130 }); Pst('satellite', 8.6, -6.3, { face: 40, y: 0.5 }); Pst('flood_mast', 9.7, 3.4); Pst('psx_supply_crate_1_empty', 10.2, -4.4, { face: 60 });
    /* ── THE HORNS round the two drops: crystals growing to the edge, rocks the rim holds ── */
    [[6.4, 9.4, 3.4], [7.9, 8.6, 2.1], [5.9, 8, 1.6], [-7.6, 9.6, 2.6], [-6.2, 9.7, 3.6], [6.6, -9.4, 3.2], [8.3, -8.1, 1.9], [-6.4, -9.3, 3.6], [-7.9, -8.7, 2.2], [-8.6, -6.4, 1.6], [14, 2.2, 2.4], [-14.2, -0.4, 2.8], [13.4, -2, 1.7]].forEach((q, i) => Pst('crystal_cluster', q[0], q[1], { h: q[2], face: i * 73 % 360, gem: ['topaz', 'amethyst', 'citrine'][i % 3] }));
    [[7.9, 10, 'a', 4.6], [-9.3, 8.4, 'b', 5], [-9.6, -7.6, 'a', 6], [9.9, -7.3, 'b', 5.4], [12.4, 5.4, 'a', 5], [-13.8, 3.2, 'b', 4.6]].forEach((q, i) => Pst('asteroid_' + q[2], q[0], q[1], { span: q[3], face: i * 97 % 360 }));
    /* ── OVER THE DROPS: rocks and crystals that left the rim, a stream of them winding down into the hole ── */
    [[-1.7, 7, -4.5, 3.2], [1.9, 7.9, -7, 4.4], [0.2, 9.4, -9.5, 5.6], [-3.4, 10.6, -13, 5], [2.6, 12.4, -15, 8], [-0.8, 15, -20, 7], [-6, 17, -24, 10], [4, 19, -27, 9], [1.8, -7.1, -5, 3.4], [-1.6, -8.2, -8, 4.6], [0.8, -10.4, -12, 6], [-3, -12.8, -17, 8], [5, -14, -21, 10]].forEach((q, i) => fly('asteroid_' + 'ab'[i % 2], q[0], q[1], q[2], { span: q[3], face: i * 61 % 360 }));
    /* ── WHAT THE HOLE TOOK (2026-12-28, the visual pass): the lost things of a hundred worlds going round and down with the rocks, each at its own angle; the disc's own
       orange light over the first drop, the cold violet behind it. Nothing hangs over the board or between a unit and the usual camera ── */
    { const D = require('../pvp-dress.js').kit('pvp:sing', F, props), at3 = (s, t) => { const [u, v] = uv(s, t); return [u * C, v * C]; }, lamp = (s, t, ...a) => D.lamp(...at3(s, t), ...a);
      const lost = (key, s, t, y, o) => { const { mid, pose } = o; fly(key, s, t, y, Object.assign({}, o, { pose, mid: mid || 1, noBlock: true, mesh: false })); };
      lost('metro_car', -5.2, 13.6, -4, { pose: [0.35, 0.5, -0.28], mid: 1.6 }); lost('public_phone', -2.6, 7.7, 0.6, { pose: [0.3, 1.2, 0.4], mid: 1.1, h: 2.6 }); lost('grand_piano', 2.7, 9.3, -1.6, { pose: [-0.5, 0.6, 0.55], h: 2.5 }); lost('car_taxi', 5.4, 13.4, -7, { pose: [0.7, 2.2, 0.5], mid: 0.7 });
      lost('gclock', 0.9, 8.4, 1.4, { pose: [0.5, 2.8, -0.5], h: 3 }); lost('decor_carousel_horse', -0.8, 11.2, -3.4, { pose: [-0.4, 0.9, 0.3], h: 2.4 }); lost('lone_door', 4.0, 10.6, 1.8, { pose: [0.2, 0.7, 0.22], h: 3 }); lost('palmisle', -10, 16, -8, { pose: [0.25, 0, -0.2] }); lost('curved_couch', -3.6, 9.4, 1.8, { pose: [0.6, 1.9, 0.2], mid: 0.4 });
      lost('public_phone', 9.6, 12.6, 1.6, { pose: [-0.4, 0.4, 0.5], h: 2.8 }); lost('lone_door', -7.6, 13.4, 2.6, { pose: [-0.2, 2.2, -0.3], h: 3 }); lost('lone_door', 1.6, 16, -3, { pose: [0.4, 1.1, 0.4], h: 3.6 });
      lost('jukebox', -2.4, -7.9, -1.6, { pose: [0.4, 2.6, 0.5], h: 2 }); lost('arcade_cabinet', 2.6, -8.6, -2.4, { pose: [-0.5, 1.4, 0.4], h: 2.4 }); lost('lone_door', 0.2, -9.6, -3, { pose: [0.5, 2, -0.4], h: 3 }); lost('car_cadillac', -4.6, -12.4, -6, { pose: [0.4, 1, 0.7], mid: 0.7 });
      const HOT = 0xff7a30, VIO = 0x8a5cff; lamp(0, 7.6, 0.5, HOT, 3, 34); lamp(-4.6, 9, 2, HOT, 2, 26); lamp(4.6, 9, 2, HOT, 2, 26); lamp(0, -7.4, 1, VIO, 2.6, 32); lamp(9.8, -2.4, 4, VIO, 2, 28); lamp(-10.4, -1.4, 4, VIO, 1.8, 26); }
    /* ── THE CLIFF: the bright rim, then black rock falling in shelves and drawing in underneath ── */
    const path = RIM.map((p, i) => { const [s, t] = st(p[0] / C, p[1] / C), k = 1 + 0.3 * noise(i * 0.31) + 0.12 * Math.sin(i * 1.9); return [r2(p[0]), r2(p[1]), Math.round(p[2] * k * 1000) / 1000, Math.round(p[3] * k * 1000) / 1000]; });
    const OB = 'obsidian', CR = 'crystal';
    const prof = [[-1.5, -0.05], [-1.15, 0.2], [0.1, 0.26], [0.45, -0.3], [0.2, -2.7], [1.5, -3.2], [1.7, -6.2], [0.7, -7], [1.2, -11], [-1.2, -13.5], [-1.8, -18], [-6, -25], [-13, -31]];
    F.push({ k: 'arch', id: 'pvp:sing:cliff', x: 0, z: 0, y: 0, paths: { rim: path }, parts: [
        { s: 'sweep', p: [0, 0, 0], path: 'rim', closed: true, ds: true, prof, key: OB, uv: 7, gain: 1.6, glow: 0.25, keys: [CR, CR, CR].concat(prof.slice(4).map((q, i) => i === 3 ? CR : OB)) }] });
    /* ── the black, the stars, THE HOLE and its burning disc ── */
    props.push({ key: 'ship_space', open: true, world: 'THE SINGULARITY', at: [-72, -66, -72], size: 6.6, far: 330, tilt: 0.12, x: 0, z: 0, y: 0, face: 180, glow: 1, sunk: true, sky: 'singularity', skyGain: 1.7 });
    /* ── the ground ── */
    const slope = Buffer.alloc(G * G * 8), g = i => i / 4 - W / 2, VOID = -6000, H4 = (i, j) => { const u = g(i), v = g(j); return inside(u * C, v * C) ? Math.round(HEIGHT(u, v) * 100) : VOID; };
    const node = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) node.push(H4(i, j));
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b], k) => slope.writeInt16LE(node[(j + b) * (G + 1) + i + a], (j * G + i) * 8 + k * 2));
    const out = new Uint8Array(W * W), top = new Uint8Array(W * W), B0 = (W - N) / 2; Object.keys(grid).forEach(q => { const [u, v] = q.split(',').map(Number), i = (B0 + v + HB) * W + B0 + u + HB; out[i] = 3; top[i] = Math.round(TOP[grid[q]] * 4); });
    const PAL = [OB, 'moon_2'], paint = new Uint8Array(G * G);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const u = g(i + 0.5), v = g(j + 0.5), e = 0.125; const gr = Math.hypot(HEIGHT(u + e, v) - HEIGHT(u - e, v), HEIGHT(u, v + e) - HEIGHT(u, v - e)) / (2 * e * C); let c = gr > 0.35 || (HEIGHT(u, v) > 0.4 && Math.max(Math.abs(u), Math.abs(v)) < 6.6) ? 1 : 0;   // the ridges are black glass, top and sides
        if (!c) { const [s, t] = st(u, v), r = Math.hypot(s, t), ph = 2 * (Math.atan2(t, s) + 2.1 * Math.log(r + 1.2)), w = Math.cos(ph) + 0.35 * Math.cos(2 * ph + r * 1.7) + 0.25 * Math.cos(r * 5.1 + ph); if (r > 2.4 && w > 0.8) c = 2; else if (r > 9.4 && w < -0.85) c = 1; }   // grey dust and black glass drawn out in two winding lanes, the way everything here goes round
        paint[j * G + i] = c; }
    F.push({ k: 'space', x: 0, z: 0, w: W * C, d: W * C });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, floor: 'moon_3', wall: OB, dado: OB, apron: 'moon_3', skirt: OB, plate: { x: 0, z: r2(-HW), y: 5 }, lights: [], openLight: 1.3 });
    delete shell.floorColor; delete shell.wallColor; delete shell.dadoColor; delete shell.apronColor;
    shell.sky = Object.assign(shell.sky, { night: 0, scenery: 'none' }); shell.mood = Object.assign(shell.mood, { night: 0, ambient: 1 }); shell.atmos = { kind: 'dust', tier: 'open', zones: [{ kind: 'dust', color: 0xffb070, speed: 0.5, n: 60, x0: -35, z0: -35, x1: 35, z1: 35 }] };
    return { label: 'THE SINGULARITY', sub: 'THE PVP BOARD · THE LAST GROUND OVER THE DROP', kind: 'box', noWalkers: true, of: { room: from, x: 313.25, z: 267.75 }, typology: 'grid', shell,
        terrain: { res: S, tileM: src.terrain.tileM, floor: 'moon_3', cliff: OB, path: CR, noise: { amp: 0, scale: 10 }, crag: false, outer: { none: true, m: 2 }, float: { bare: true }, backdrop: false, oddField: true, void: { lip: -20, fall: -24, sharp: true },
            slope: { cells: { res: S, x0: -HW, z0: -HW, nx: G, nz: G, d: slope.toString('base64') } },
            fieldOut: { nx: W, nz: W, x0: -HW, z0: -HW, C, d: Buffer.from(out).toString('base64'), top: Buffer.from(top).toString('base64') },
            paint: { pal: PAL, t: 'u8', res: S, x0: r2(-HW + S / 2), z0: r2(-HW + S / 2), nx: G, nz: G, d: Buffer.from(paint).toString('base64') }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: -5 * C, z: 5 * C, face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}
module.exports = { id, from, S: N, layout: 'corner', label: 'The Singularity', site: 'prebuilt_singularity', whole, HEIGHT, SOLID, RIM };
