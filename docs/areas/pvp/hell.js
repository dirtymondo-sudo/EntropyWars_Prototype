/* THE PVP MAP OF HELL (2026-12-25): the bowl, 13 x 13 with the teams in the west and east corners of an OVAL pit, a lake of lava eating the two other corners.
   Not a cut: the whole room is laid here (`whole`, bake-pvp-map.js) from the rebuilt Hell's own sheets, arches, skull, spouts and falls (hell-room.js `M`);
   sky, clock and the zone's look come from the story room (`room.of`).
     node bake-pvp-map.js docs/areas/pvp/hell.js
   THE FRAME: s runs from the board's middle to the skull (north-west), t to team 2's corner (north-east), both in metres. Nothing follows the board's own square.
   Notes: docs/notes/areas-complexes.md "HELL, THE PVP MAP". */
'use strict';
const id = 'pvp_hell', from = 'site_prebuilt_hell_plots', AT = { x: -8.75, z: 14 };   // the story bowl's west floor (for the sky's bearings)
const HELL = require('../afterlife/districts/hell-room.js'), { pack } = require('../afterlife/districts/heaven-room.js');
const M = Object.assign({}, HELL.M, { floor: ['hz_brick_12', 0xffd8b8, { gain: 1.5, uv: 3.5 }], floor2: ['obsidian', 0xffffff, { gain: 1.6, uv: 3.5, glow: 0.12 }] });

/* THE BOARD'S SOLID SQUARES (the lava, the banks and the dais are round: their squares follow from the radii below). S = a split stone, F = a fire pit, G = a gibbet */
const SOLID = [[3, 9, 'S'], [1, 5, 'F'], [7, 11, 'F'], [1, 8, 'G'], [4, 11, 'S']], TALL = { S: 6, F: 1.5, G: 7 };

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, W = 49, HX = W * C / 2, r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, D2R = Math.PI / 180, K = Math.SQRT1_2;
    const XZ = (s, t) => [(-s + t) * K, (-s - t) * K], face = (dx, dz) => r2((Math.atan2(dx, -dz) / D2R + 360) % 360), sq = (x, y) => [(x - 6) * C, (y - 6) * C];
    const F = [], props = [], Q = {}, lamps = [];
    /* the collector: one row a kind for the whole room, so a sheet is as few draws as it can be (`s` casts a shadow, `far` is drawn only) */
    const put = (kind, o, m, x) => { const g = m === 'lava' || m === 'ember' || m === 'dark' ? 'far' : kind, q = M[m]; (Q[g] = Q[g] || []).push(Object.assign(o, { key: q[0], tint: q[1] }, q[2], x || {})); }, p3 = (x, y, z) => [r2(x), r2(y), r2(z)];
    const box = (x, y, z, w, h, d, m, o, k) => put(k || 's', { s: 'box', p: p3(x, y, z), size: [r2(w), r2(h), r2(d)] }, m, o), cyl = (x, y, z, r, h, m, o, k) => put(k || 's', { s: 'cyl', p: p3(x, y, z), r: r2(r), h: r2(h) }, m, o);
    const quad = (x, y, z, w, h, m, o) => put('far', { s: 'quad', p: p3(x, y, z), size: [r2(w), r2(h)] }, m, o), arch = (x, y, z, w, h, d, hole, m, o) => put('s', { s: 'archw', p: p3(x, y, z), size: [r2(w), r2(h), r2(d)], hole: hole.map(r2) }, m, o);
    const sweep = (path, prof, m, o, k) => put(k || 's', { s: 'sweep', path, prof: prof.map(q => [r2(q[0]), r2(q[1])]) }, m, Object.assign({ ds: true }, o || {}));
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {})), dec = (key, x, y, z, o) => P(key, x, z, Object.assign({ y: r2(y), floor: true, noSeat: true, noBlock: true }, o || {}));
    const lamp = (x, y, z, color, intensity, dist) => dec('light_glow', x, y, z, { light: { color, intensity: r2(intensity * 0.28), dist } });   // (0.28: judged in Firefox WebGPU, where every lamp burns at once)
    const twice = fn => { fn(1); fn(-1); };                                     // a thing and its half turn

    /* ══ THE GROUND: two round lakes, the banks round them, the dais in its broken ring ══ */
    const LAKE = 7.5 * C / K, RL = 5.3 * C, LV2 = 6.62 * C, LV1 = 7.24 * C, DAIS = 2.42 * C, MOAT = 3 * C, MW = 2.4;
    const ring = (x, z, r0, r1, a0, a1, m, y, h, o) => { cyl(x, y, z, r1, h, m, Object.assign({ ri: r2(r0), a0, arc: a1 - a0, seg: Math.min(64, Math.round(360 / 5)) }, o || {})); };
    twice(k => { const [lx, lz] = XZ(k * LAKE, 0), hd = k > 0 ? 135 : 315, th = k > 0 ? 45 : 225;   // hd: the bank's bearing from its lake (clockwise from north), th: the same as a drawn angle
        F.push({ k: 'pool', absY: true, x: r2(lx), z: r2(lz), r: RL, y: -0.3, depth: 2, key: 'lava', bank: 0.3 });
        const A1 = 22.4, A2 = 10, rin = RL + 0.45;
        F.push({ k: 'spiral', x: r2(lx), z: r2(lz), r0: rin, r1: LV1, a0: hd - A1, a1: hd + A1, h0: L, h1: L, edge: 0.05 }, { k: 'spiral', x: r2(lx), z: r2(lz), r0: rin, r1: LV2, a0: hd - A2, a1: hd + A2, h0: 2 * L, h1: 2 * L, edge: 0.05 });
        /* the two steps of the bank: brick faces, a bone lip, the bone floor */
        [[A1, LV1, 0, L, 'brick'], [A2, LV2, L, 2 * L, 'block']].forEach(([a, r, y0, y1, m]) => { const d = 1.1 / LV1 / D2R; ring(lx, lz, rin - 0.35, r + 0.85, th - a - d, th + a + d, m, y0, y1 - y0 + 0.02, { cap: false }); ring(lx, lz, r + 0.2, r + 0.97, th - a - d, th + a + d, 'bone', y1 - 0.26, 0.31); ring(lx, lz, rin - 0.45, rin + 0.2, th - a - d, th + a + d, 'bone', y1 - 0.26, 0.31);
            ring(lx, lz, rin, r + 0.4, th - a - d, th + a + d, 'floor', y1 - 0.06, 0.1);
            [-1, 1].forEach(e => ring(lx, lz, rin - 0.3, r + 0.85, th + e * (a + d) - 1.3, th + e * (a + d) + 1.3, m, y0, y1 - y0 + 0.06)); });
        /* the lake's quay, clear of the bank */
        ring(lx, lz, RL - 0.25, RL + 1, th + 23.5, th + 104, 'block', -0.8, 0.98); ring(lx, lz, RL - 0.25, RL + 1, th - 104, th - 23.5, 'block', -0.8, 0.98);
        /* the ring of lava round the dais, open to the two banks' sides */
        const pts = []; for (let i = 0; i <= 10; i++) { const a = (k > 0 ? 135 : 315) * D2R + (i - 5) / 5 * 33 * D2R; pts.push([r2(Math.cos(a) * MOAT), r2(Math.sin(a) * MOAT)]); }
        F.push({ k: 'stream', absY: true, pts, w: MW, y: -0.3, depth: 2, key: 'lava', bank: 0.3 });
        const mid = k > 0 ? 135 : 315; ring(0, 0, MOAT + MW / 2 - 0.15, MOAT + MW / 2 + 0.95, mid - 38, mid + 38, 'block', -0.8, 0.98); ring(0, 0, DAIS + 0.7, MOAT - MW / 2 + 0.35, mid - 38, mid + 38, 'block', -0.8, 0.94);
        [-1, 1].forEach(e => ring(0, 0, DAIS + 0.7, MOAT + MW / 2 + 0.95, mid + e * 38 - 6, mid + e * 38 + 6, 'block', -0.8, 1.02));
    });
    F.push({ k: 'plateau', x: 0, z: 0, r: r2(DAIS), h: L, edge: 0.05 });
    cyl(0, 0, 0, DAIS + 0.85, L + 0.02, 'brick', { seg: 64, cap: false }); cyl(0, L - 0.02, 0, DAIS + 0.7, 0.06, 'floor2', { seg: 64 }); ring(0, 0, DAIS + 0.1, DAIS + 0.97, 0, 360, 'bone', L - 0.26, 0.33);
    /* the star cut into the dais, lava in its lines */
    const line = (x0, z0, x1, z1, y, w, m) => { const d = Math.hypot(x1 - x0, z1 - z0); box((x0 + x1) / 2, y, (z0 + z1) / 2, w, 0.03, d, m || 'lava', { ry: r2(-Math.atan2(x1 - x0, z1 - z0) / D2R), sides: false }); };
    { const R = DAIS - 1.1, q = i => { const [x, z] = XZ(Math.cos(i * 144 * D2R) * R, Math.sin(i * 144 * D2R) * R); return [x, z]; }; for (let i = 0; i < 5; i++) line(...q(i), ...q(i + 1), L + 0.05, 0.28); ring(0, 0, R, R + 0.28, 0, 360, 'lava', L + 0.04, 0.03); }

    /* ══ THE OVAL: the pit's own outline, walked at even steps ══ */
    const SA = 55, SB = 38.5, NB = 82, dense = []; for (let i = 0; i <= 2880; i++) { const a = i / 2880 * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a), e = 2 / 2.15, f = v => Math.sign(v) * Math.pow(Math.abs(v), e); dense.push([f(c) * SA, f(n) * SB]); }
    let run = 0; const cum = dense.map((q, i) => i ? (run += Math.hypot(q[0] - dense[i - 1][0], q[1] - dense[i - 1][1])) : 0), ST = []; for (let i = 0, j = 0; i < NB; i++) { const w = run * i / NB; while (cum[j] < w) j++; ST.push(dense[j]); }
    const PT = ST.map((q, i) => { const a = ST[(i + NB - 1) % NB], b = ST[(i + 1) % NB], [ax, az] = XZ(...a), [bx, bz] = XZ(...b), [x, z] = XZ(...q); let nx = bz - az, nz = -(bx - ax); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * x + nz * z < 0) { nx = -nx; nz = -nz; } return [r2(x), r2(z), Math.round(nx * 1000) / 1000, Math.round(nz * 1000) / 1000]; });   // (outward normals)
    const off = (i, d) => { const q = PT[(i + NB) % NB]; return [q[0] + q[2] * d, q[1] + q[3] * d]; }, st = i => ST[(i + NB) % NB];
    const END = i => { const [s, t] = st(i); return Math.abs(t) < 19.5 && Math.abs(s) > 38 ? Math.sign(s) : 0; };   // the bays taken by the two great faces
    const H1 = 5.25, H2 = 11.4, H3 = 22, D1 = 8.4, D2 = 16;
    const bay = (i, d, y, h, w0, sp, m, lit, bars, rimM) => { const a = off(i, d), b = off(i + 1, d), w = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, q = PT[i], q2 = PT[(i + 1) % NB]; let nx = -(q[2] + q2[2]), nz = -(q[3] + q2[3]); const l = Math.hypot(nx, nz); nx /= l; nz /= l;
        const ry = r2(Math.atan2(-nx, nz) / D2R), at = k => [x + nx * k, z + nz * k], [ax, az] = at(0), [bx, bz] = at(-0.42), [ix, iz] = at(0.12), tx = nz, tz = -nx;
        arch(ax, y, az, w + 0.06, h, 0.7, [w0, sp, 0], m, { ry, seg: 8, rim: [0.28, 0.14], keyRim: M[rimM][0], tintRim: M[rimM][1] }); quad(bx, y, bz, w0 + 0.5, h * 0.92, lit ? 'lava' : 'dark', { ry });
        for (let k = -bars; k <= bars; k++) box(ix + tx * k * w0 / (2 * bars + 1.2), y, iz + tz * k * w0 / (2 * bars + 1.2), 0.14, Math.min(h - 0.4, sp + w0 / 2), 0.14, 'rust', { top: false, ry }); box(ix, y + sp * 0.75, iz, w0, 0.15, 0.13, 'rust', { ry });
        return { x, z, nx, nz, w }; };
    for (let i = 0; i < NB; i++) { const e = END(i) || END(i + 1), odd = (i * 7) % 5;
        /* the first ring: red brick furnaces, a buttress with a horn between two */
        if (!e) { const b = bay(i, 0, 0, H1, 2.2, H1 * 0.42, 'brick', odd !== 0, 1, 'block'); if (i % 3 === 0) lamp(b.x + b.nx * 1.8, 2.4, b.z + b.nz * 1.8, 0xff7030, 1.7, 15); }
        else bay(i, 0, -1, H1 + 1, 2.4, 3, 'black', true, 1, 'block');
        { const q = PT[i], [x, z] = off(i, -0.35); box(x, -0.3, z, 0.8, H1 + 0.75, 0.8, e ? 'black' : 'brick', { ry: r2(Math.atan2(q[2], -q[3]) / D2R) }); if (i % 2 === 0) cyl(x, H1 + 0.45, z, 0.3, 0.95, 'black', { r2: 0, seg: 4 }); }
    }
    /* the second ring (bone) and the outer wall of cells, both open at the skull's end */
    for (let i = 0; i < NB; i++) { const e = END(i) > 0 || END(i + 1) > 0;
        if (!e) { const b = bay(i, D1, H1, H2 - H1, 2.7, 2.6, 'bone', (i * 3) % 4 !== 0, 1, 'block'); if (i % 4 === 1) lamp(b.x + b.nx * 2, H1 + 2.6, b.z + b.nz * 2, 0xff8040, 1.6, 16); { const [x, z] = off(i, D1 - 0.3); cyl(x, H1, z, 0.42, H2 - H1 + 0.4, 'bone', { r2: 0.34, seg: 6 }); } }
        if (!e && i % 2 === 0 && !(END(i + 2) > 0)) { const a = off(i, D2), b = off(i + 2, D2), w = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, q = PT[(i + 1) % NB], ry = r2(Math.atan2(q[2], -q[3]) / D2R), h = H3 - H2, tx = -q[3], tz = q[2], lit = (i / 2) % 3;
            arch(x, H2, z, w + 0.1, h, 0.9, [4.4, h * 0.46, 0], 'block', { ry, seg: 10, rim: [0.5, 0.25], keyRim: M.bone[0], tintRim: M.bone[1] }); quad(x + q[2] * 0.5, H2, z + q[3] * 0.5, 5, h * 0.86, lit ? 'ember' : 'dark', { ry }); for (let k = -2; k <= 2; k++) box(x - q[2] * 0.2 + tx * k * 0.85, H2, z - q[3] * 0.2 + tz * k * 0.85, 0.2, h * 0.76, 0.2, 'rust', { top: false, ry }); [0.24, 0.5].forEach(f => box(x - q[2] * 0.2, H2 + h * f, z - q[3] * 0.2, 4.4, 0.25, 0.2, 'rust', { ry }));
            if (i % 8 === 0) { /* a horned pier between the cells */ const [px, pz] = off(i, D2 - 1.4), pq = PT[i]; cyl(px, H2, pz, 1.7, 1.2, 'block', { seg: 8 }); cyl(px, H2 + 1.2, pz, 1.45, 13, 'black', { r2: 1.1, seg: 6, cap: false }); [4, 8.5].forEach(y => cyl(px, H2 + y, pz, 1.55, 0.5, 'rust', { seg: 6 })); cyl(px, H2 + 14.2, pz, 1.6, 1, 'rust', { seg: 6 });
                for (let n = 0; n < 7; n++) { const f = n / 7; cyl(px - pq[2] * f * f * 5, H2 + 15.2 + n * 1.6, pz - pq[3] * f * f * 5, 1.05 * (1 - f) + 0.12, 1.8, 'bone', { r2: r2(1.05 * (1 - (n + 1) / 7) + 0.06), seg: 7, cap: false }); } }
            else { const [px, pz] = off(i, D2 - 0.3); box(px, H2, pz, 1.4, h + 0.6, 1.4, 'block', { ry: r2(Math.atan2(PT[i][2], -PT[i][3]) / D2R) }); }
            for (let n = 0; n < 2; n++) { const [cx, cz] = off(i + n, D2 + 0.6); cyl(cx, H3, cz, 1.8, 2.4 + ((i * 5 + n * 3) % 7) * 0.6, 'red', { r2: 0.1, seg: 5, cap: false }, 'far'); } }
    }
    /* the terraces' floors and lips, one closed band each; the second is open at the skull */
    const i0 = (() => { let a = 0; while (END(a) > 0) a++; return a; })(), i1 = (() => { let a = NB - 1; while (END(a) > 0) a--; return a; })();
    const band = (a, b, y, m, o) => sweep(PT, [[a, y], [b, y]], m, Object.assign({ closed: true }, o || {})), part = (prof, m, o) => sweep(PT.slice(i0, i1 + 1), prof, m, o);
    band(-0.3, D1 + 0.5, H1, 'floor'); part([[D1 - 0.3, H2], [D2 + 0.5, H2]], 'red', { uv: 3.5 }); sweep(PT, [[-0.55, H1 - 0.35], [-0.55, H1 + 0.12], [0.2, H1 + 0.12]], 'block', { closed: true }); part([[D1 - 0.6, H2 - 0.35], [D1 - 0.6, H2 + 0.12], [D1 + 0.2, H2 + 0.12]], 'block'); part([[D2 - 0.6, H3 - 0.4], [D2 - 0.6, H3 + 0.1], [D2 + 1.8, H3 + 0.1], [D2 + 3, H3 - 2], [D2 + 9, H3 - 14], [D2 + 14, -1]], 'red', { uv: 3.5 }, 'far');
    /* skid of small stones at the wall's foot keeps the floor from meeting the brick in a clean line */
    for (let i = 0; i < NB; i++) { if (END(i) || Math.abs(st(i)[0]) > 44) continue; const n = (i * 13) % 7, [x, z] = off(i + 0, -1.1 - (n % 3) * 0.3); if (n < 4) cyl(x, 0, z, 0.35 + n * 0.12, 0.3 + (n % 3) * 0.22, 'black', { r2: 0.12, seg: 5 }); }

    /* lava poured off a lip at (s, t), its way `dir` along s: the engine's running fall over a solid glowing curve (the running sheet alone is thin in WebGPU) */
    const pour = (s, t, dir, w, y0, out, face) => { const h = y0 + 0.3, [x, z] = XZ(s, t), n = XZ(dir, 0), prof = [[-0.9, y0 - 0.05]]; for (let i = 0; i <= 10; i++) prof.push([out * Math.sqrt(i / 10) - 0.05, y0 - 0.05 - h * i / 10]);
        sweep([-1, 1].map(e => { const [a, b] = XZ(s, t + e * w / 2); return [r2(a), r2(b), Math.round(n[0] * 1000) / 1000, Math.round(n[1] * 1000) / 1000]; }), prof, 'lava', { uv: 3.5 }); F.push({ k: 'fall', x: r2(x), z: r2(z), face, w, y0: r2(y0), y1: -0.3, free: true, key: 'lava', out }); };

    /* ══ THE SKULL (north-west): a black bulwark across the oval's end, the horned skull in the lake before it, lava out of its mouth ══ */
    { const YB = 8.2, sF = SA + 1.4, U = (s, t) => XZ(s, t), wall = (s, t, y, w, h, d, m, o) => { const [x, z] = U(s, t); box(x, y, z, w, h, d, m, Object.assign({ ry: -45 }, o || {})); };
        wall(sF + 12, 0, H1, 41, YB - H1, 24, 'black'); wall(sF - 0.1, 0, YB - 0.5, 42, 0.8, 1.2, 'block', { under: true });
        [-15.5, -10, 10, 15.5].forEach(t => { const [x, z] = U(sF - 0.35, t), [qx, qz] = U(sF - 0.1, t); arch(x, H1, z, 5, YB - H1 - 0.3, 0.6, [2.6, 1, 0], 'block', { ry: -45, seg: 10, rim: [0.4, 0.2], keyRim: M.bone[0], tintRim: M.bone[1] }); quad(qx, H1, qz, 2.9, 2.4, 'lava', { ry: -45 }); [-0.8, 0, 0.8].forEach(k => { const [a, b] = U(sF - 0.5, t + k); box(a, H1, b, 0.16, 2.2, 0.16, 'rust', { top: false }); }); });
        /* the skull stands in the lake itself, low enough for the fight's own camera, and pours from its mouth */
        const S0 = 48, Hs = 22, q = Hs / 38, [kx, kz] = U(S0, 0); dec('hell_skull', kx, -1, kz, { face: 135, h: Hs });
        const [ix, iz] = U(S0 - 8.5 * q, 0); box(ix, -1 + 2.4 * q, iz, 13 * q, 1.4 * q, 17 * q, 'lava', { ry: -45 }); const [mx, mz] = U(S0 - 4.5 * q, 0); quad(mx, -1 + 3.2 * q, mz, 10 * q, 11 * q, 'ember', { ry: -45 });
        pour(S0 - 16.4 * q, 0, -1, 7.4 * q + 1, -1 + 3.7 * q, 1.4, 135);
        lamp(...(v => [v[0], 7, v[1]])(U(S0 - 18, 0)), 0xff7a28, 3, 42); lamp(...(v => [v[0], 24, v[1]])(U(S0 - 16, 0)), 0xff8a40, 2.4, 40);
        twice(k => { const [x, z] = U(sF - 3, k * 22); cyl(x, -1, z, 2.2, 15, 'black', { r2: 1.6, seg: 6 }); cyl(x, 14, z, 1.6, 1.4, 'rust', { r2: 2.3, seg: 8 }); dec('hearth_fire', x, 15.4, z, { w: 1.6, h: 5, noLight: true, glow: { y: 1.6, size: 8, color: 0xffa040 } }); lamp(x, 17, z, 0xff9040, 1.8, 26); }); }

    /* ══ THE SOUTH-EAST END: two stone faces pour into the lake, a dead giant lies in it ══ */
    [-12.5, 12.5].forEach(t => { const [x, z] = XZ(-(SA + D1 - 2.8), t); dec('hell_spout', x, H1 + 1.2, z, { face: 315, h: 9 }); pour(-(SA + 1.6), t, 1, 2.2, H1 + 2.9, 1.6, 315); const [lx, lz] = XZ(-(SA - 5), t); lamp(lx, 5, lz, 0xff7a28, 2.2, 26); });
    { const [x, z] = XZ(-46, 0); dec('hb_giant_skull', x, -2.6, z, { face: 330, scale: 1 }); }

    /* ══ THE PLINTH: on its rock in the skull's lake, a white fire on top ══ */
    { const [x, z] = XZ(33, 15); cyl(x, -1, z, 3.6, 1.6, 'black', { r2: 3, seg: 9 }); cyl(x, 0.6, z, 2.4, 1.2, 'block', { seg: 8 }); cyl(x, 1.8, z, 1.75, 21, 'obs', { r2: 1.15, seg: 4, ry: 45, cap: false }); cyl(x, 22.8, z, 2.1, 1.1, 'rust', { seg: 8 }); cyl(x, 23.9, z, 1.2, 5, 'obs', { r2: 2.4, seg: 4, ry: 45 });
        for (let i = 0; i < 4; i++) { const a = i * 90 * D2R; cyl(x + Math.cos(a) * 1.9, 28.9, z + Math.sin(a) * 1.9, 0.45, 3, 'bone', { r2: 0, seg: 5 }); [0, 1, 2].forEach(k => { const d = 1.28 - k * 0.12; quad(x + Math.sin(a) * d, 4.5 + k * 6, z + Math.cos(a) * d, 0.4, 4, 'lava', { ry: r2(-a / D2R) }); }); }
        dec('hearth_fire_white', x, 28.8, z, { w: 1, h: 10, noLight: true, glow: { y: 4, size: 11, color: 0xffe8d0 } }); lamp(x, 33, z, 0xfff0e0, 2.4, 60); }

    /* ══ ON THE BOARD ══ */
    SOLID.concat(SOLID.filter(q => q[0] !== 6 || q[1] !== 6).map(q => [12 - q[0], 12 - q[1], q[2], 1])).forEach(([bx, by, c, tw]) => { const [x, z] = sq(bx, by), k = tw ? -1 : 1;
        if (c === 'S') { cyl(x, 0, z, 1.6, 0.5, 'block', { seg: 9 }); cyl(x, 0.5, z, 1.35, 5, 'black', { r2: 0.85, seg: 5, cap: false }); cyl(x, 5.5, z, 0.85, 1.7, 'black', { r2: 0.05, seg: 5 }); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * 2 * Math.PI; quad(x + Math.cos(a) * 1.16, 1, z + Math.sin(a) * 1.16, 0.24, 3.6, 'lava', { ry: r2(a / D2R - 90) }); } lamp(x, 2, z, 0xff6a20, 1.1, 9); }
        else if (c === 'F') { cyl(x, 0, z, 1.65, 1.15, 'block', { r2: 1.45, seg: 10 }); cyl(x, 1.1, z, 1.3, 0.12, 'lava', { seg: 10 }); dec('hearth_fire', x, 1.15, z, { w: 1.3, h: 2.6 }); }
        else { cyl(x, 0, z, 1.6, 0.6, 'block', { seg: 9 }); box(x, 0.6, z, 0.45, 6.6, 0.45, 'wood', { ry: 45 }); const [ax, az] = XZ(0, 1).map(v => v * k); box(x + ax * 1.1, 6.6, z + az * 1.1, 0.4, 0.4, 4.4, 'wood', { ry: 45, under: true }); box(x + ax * 2.6, 5.5, z + az * 2.6, 0.09, 1.2, 0.09, 'rust'); dec('hb_hanging_cage', x + ax * 2.6, 3.1, z + az * 2.6, {}); } });

    /* ══ ROUND THE BOARD: on the floor, on the terraces ══ */
    const T = (s, t, d, y) => { /* a point on a terrace: the outline nearest to (s, t), pushed out d */ let b = 0, m = 1e9; ST.forEach((q, i) => { const e = Math.hypot(q[0] - s, q[1] - t); if (e < m) { m = e; b = i; } }); const o = off(b, d), n = PT[b]; return { x: o[0], z: o[1], f: face(-n[2], -n[3]), y }; };
    const on = (key, s, t, d, y, o) => { const q = T(s, t, d, y); dec(key, q.x, y, q.z, Object.assign({ face: q.f }, o || {})); return q; };
    [[30, 34], [12, 38], [-12, 38], [-30, 34], [30, -34], [12, -38], [-12, -38], [-30, -34]].forEach(([s, t], i) => { on(i % 2 ? 'brazier' : 'demon_statue', s, t, 2.2, H1 + 0.02, {}); });
    [[40, 28, 0], [-40, 28, 1], [40, -28, 2], [-40, -28, 0], [2, 38, 1], [-3, -38, 2]].forEach(([s, t, k]) => on('burnt_tree', s, t, D1 + 4, H2, { scale: 1 + k * 0.25 }));
    [[22, 37], [-22, -37], [-22, 37], [22, -37]].forEach(([s, t]) => on('skull_pile', s, t, 5.4, H1 + 0.02, {}));
    twice(k => { for (let i = 0; i < 4; i++) { const q = T(k * (8 - i * 5.4), k * 38, 5.2, H1); dec('hb_giant_rib', q.x, H1, q.z, { face: (q.f + 90) % 360, scale: 0.62 }); } });
    /* the queue on the west terrace: take a number */
    { const q = T(3, -38, 6.6, H1), a = q.f * D2R, nx = Math.sin(a), nz = -Math.cos(a), tx = nz, tz = -nx, ry = r2(Math.atan2(-nx, nz) / D2R); [-3.2, 3.2].forEach(d => box(q.x + tx * d, H1, q.z + tz * d, 0.32, 6.6, 0.32, 'rust')); box(q.x, H1 + 3.6, q.z, 7.2, 3, 0.35, 'rust', { ry, under: true });
        F.push({ k: 'arch', id: 'pvp:hell:sign', x: r2(q.x + nx * 0.22), z: r2(q.z + nz * 0.22), rot: ry, y: H1, solid: false, parts: [{ s: 'quad', p: [0, 5.2, 0], size: [6.7, 1.15], key: 'txt:NOW SERVING|#ff5a2a|#160505|5.83||serif', uv: 'fit', kind: 'wall', glow: 1 }, { s: 'quad', p: [0, 3.75, 0], size: [6.7, 1.4], key: 'txt:5|#ff5a2a|#160505|4.79||serif', uv: 'fit', kind: 'wall', glow: 1 }] }); }
    /* the light of the lava */
    twice(k => { [[32, 0], [40, 11], [40, -11], [50, 0]].forEach(([s, t]) => { const [x, z] = XZ(k * s, t); lamp(x, 3, z, 0xff6a20, 2.4, 30); }); const [x, z] = XZ(0, -k * MOAT); lamp(x, 1.6, z, 0xff6a20, 1.8, 14); });

    Object.keys(Q).sort().forEach(k => F.push({ k: 'arch', id: 'pvp:hell:' + k, x: 0, z: 0, rot: 0, y: 0, cast: k === 's', solid: false, parts: pack(Q[k].filter(q => q.p)).concat(Q[k].filter(q => !q.p)) }));
    /* ══ THE SQUARES: the board is open but for its solid squares; nothing else is ground ══ */
    const O0 = (W - N) / 2, out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[(y + O0) * W + x + O0] = 0;
    SOLID.forEach(([x, y, c]) => [[x, y], [12 - x, 12 - y]].forEach(([a, b]) => { const i = (b + O0) * W + a + O0; out[i] = 3; top[i] = Math.round(TALL[c] * 4); }));
    /* the ground's sheets: black stone with lava in its cracks, red rock by the wall, broken up by noise */
    const res = 0.875, n = W * 4, buf = Buffer.alloc(n * n), hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; return ((Math.imul(h, 1103515245) >>> 0) % 1000) / 1000; }, noise = (x, y, s) => { x /= s; y /= s; const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -HX + (i + 0.5) * res, z = -HX + (j + 0.5) * res, s = -(x + z) * K, t = (x - z) * K, e = Math.pow(Math.abs(s) / SA, 2.15) + Math.pow(Math.abs(t) / SB, 2.15), r = Math.hypot(x, z), m = noise(i, j, 11), m2 = noise(i + 70, j + 31, 5); let q = m > 0.52 ? 1 : 2; const hot = Math.min(Math.abs(Math.hypot(Math.abs(s) - LAKE, t) - RL), Math.abs(r - MOAT - MW / 2)); if (hot < 1.6 + m2 * 3) q = 2; if (e > 0.84 + (m2 - 0.5) * 0.3) q = 3; const wet = Math.hypot(Math.abs(s) - LAKE, t) < RL + 1.5 || Math.abs(r - MOAT) < MW / 2 + 1.6; buf[j * n + i] = wet || e > 1.02 ? 0 : q + 1;   /* (no sheet = no blood stain: none floats on the lava) */ }
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: 0, y: 5 }, lights: [], openLight: 1.4 });
    return { label: 'HELL', sub: 'THE PVP BOARD · THE BOWL', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res, oddField: true, floor: 'obsidian', cliff: 'obsidian', path: 'hz_brick_12', plays: 'scorched', base: 0, noise: { amp: 0, scale: 5 }, crag: false, backdrop: false,
            fieldOut: { nx: W, nz: W, x0: -HX, z0: -HX, C, d: out.toString('base64'), top: top.toString('base64') },
            paint: { pal: ['hz_stone_10', 'hz_brick_12', 'obsidian', 'hz_stone_01'], t: 'u8', res, x0: -HX + res / 2, z0: -HX + res / 2, nx: n, nz: n, d: buf.toString('base64') }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: sq(1, 11)[0], z: sq(1, 11)[1], face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'Hell', site: 'prebuilt_hell', whole };
