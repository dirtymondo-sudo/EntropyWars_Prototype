/* docs/areas/pvp/heaven.js: HEAVEN, the lane map (13 x 13, starts at both ends): the round court at the top of the stair, before the Gate, with the Tower of
   Room 777 over its wall behind it. Nothing is cut: the court is drawn here on the plan (`BOARD`); the Gate, its towers and wall, the Sun's Dial, the City
   and the Tower are read out of the story room's own rows on every bake (`lift`), so a rebuilt Gate reaches this map on the next bake.
     node bake-pvp-map.js docs/areas/pvp/heaven.js
   Notes: docs/notes/areas-complexes.md "HEAVEN, THE PVP MAP". */
'use strict';
const id = 'pvp_heaven', from = 'site_prebuilt_heaven_plots', S = 13, C = 3.5, L = 1.75, N = 49, HALF = N * C / 2;
/* THE PLAN, north (the Gate) at the top, the same turned half round. ' ' open sky past the round rim (no square), 1 / 2 the garden terraces, I a tall column,
   o a short column with a gold orb, A an angel, F a fountain, T a blossom tree (on the terrace's first level): all solid */
const BOARD = [
    '   .......   ',
    '  .F.......  ',
    ' ........... ',
    '1...o.A.I...T',
    '11.o.....I.11',
    '211.......112',
    '211.......112',
    '211.......112',
    '11.I.....o.11',
    'T...I.A.o...1',
    ' ........... ',
    '  .......F.  ',
    '   .......   '];
const TALL = { I: 7.5, o: 3.25, A: 4.5, F: 2.5, T: 6 };
const r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, R = 7.5 * C, TAU = Math.PI * 2, D2 = Math.PI / 180;
const PL = 'urban:PlasterWallPainted1a', MB = 'calm_marble', GD = 'gold', WHT = 0xffffff, CRM = 0xfff1d8, LAP = 0x3f74c8, GRASS = 'grass_2';
const wh = x => Object.assign({ key: PL, gain: 2.35, glow: 0.42 }, x), mb = x => Object.assign({ key: MB, gain: 2, glow: 0.42 }, x), gd = x => Object.assign({ key: GD, gain: 1.5, glow: 0.3 }, x);
const floorM = x => Object.assign({ key: MB, tint: 0xced9ff, gain: 2.05, glow: 0.22, uv: 3.5 }, x), stone = x => Object.assign({ key: MB, tint: 0xeef2ff, gain: 1.6, glow: 0.22 }, x), lawn = x => Object.assign({ key: GRASS, gain: 1.7, glow: 0.2, uv: 3.5 }, x);

function whole(src) {
    const F = [], P = [], K = [], trees = [], T0 = src.terrain.features;
    const part = (s, x, y, z, o) => { const q = Object.assign({ s, p: [r2(x), r2(y), r2(z)] }, o); K.push(q); return q; };
    const cyl = (x, y, z, r, h, o) => part('cyl', x, y, z, Object.assign({ r: r2(r), h: r2(h) }, o)), box = (x, y, z, w, h, d, o) => part('box', x, y, z, Object.assign({ size: [r2(w), r2(h), r2(d)] }, o));
    /* a ring (or an arc a0..a1, degrees: 0 east, 90 south) in quarter pieces, so a big circle stays smooth */
    const band = (x, y, z, r, ri, h, o, a0, a1) => { a0 = a0 == null ? 0 : a0; a1 = a1 == null ? 360 : a1; const n = Math.max(1, Math.ceil((a1 - a0) / 90)); for (let i = 0; i < n; i++) cyl(x, y, z, r, h, Object.assign({ ri: r2(ri), a0: r2(a0 + (a1 - a0) * i / n), arc: r2((a1 - a0) / n), seg: r > 12 ? 160 : 48 }, o)); };
    const ring = (n, r, a0, q) => { q.ring = { n, r: r2(r), a0 }; };
    const prop = (key, x, y, z, face, o) => P.push(Object.assign({ key, x: r2(x), z: r2(z), y: r2(y), face: face || 0, sunk: true }, o));
    const angel = (x, y, z, h, face) => prop('angel_statue', x, y, z, face, { statue: 0xffffff, gain: 2.4, h });
    const col = (x, y, z, r, h) => { cyl(x, y, z, r * 1.45, 0.35, mb({ seg: 16 })); cyl(x, y + 0.35, z, r, h - 1.1, wh({ r2: r2(r * 0.86), seg: 16, cap: false })); cyl(x, y + h - 0.75, z, r * 0.9, 0.4, gd({ r2: r2(r * 1.35), seg: 16 })); cyl(x, y + h - 0.35, z, r * 1.5, 0.35, mb({ seg: 16 })); };
    const c = i => (i - 6) * C;

    /* ── THE COURT: one round floor, the board's squares on it ── */
    cyl(0, -0.28, 0, R, 0.3, floorM({ seg: 64, a0: 0 }));   // (the cap; its edge is hidden by the kerb)
    band(0, 0.03, 0, 6.05 * C, 5.92 * C, 0.02, gd()); band(0, 0.03, 0, 1.62 * C, 1.5 * C, 0.02, gd()); band(0, 0.03, 0, 4.25 * C, 4.18 * C, 0.02, gd());
    /* the sun laid in the floor: the Dial's own rays */
    cyl(0, 0.03, 0, 1.6, 0.02, gd({ seg: 40 })); ring(8, 3.5, 0, box(0, 0.03, 0, 0.7, 0.02, 2.9, gd())); ring(8, 3.1, 22.5, box(0, 0.03, 0, 0.35, 0.02, 2.1, gd())); ring(16, 2.9 * C, 11.25, box(0, 0.03, 0, 0.22, 0.02, 2.4 * C, gd()));
    /* the bowl under it: an upside-down dome of white and gold */
    cyl(0, -5.2, 0, R * 0.86, 3.2, wh({ r2: r2(R * 0.99), seg: 64, cap: false })); band(0, -2.35, 0, R + 0.35, R - 1, 0.35, gd({ under: true })); cyl(0, -9.5, 0, R * 0.55, 4.3, wh({ r2: r2(R * 0.86), seg: 64, cap: false, tint: 0xe8ecff })); band(0, -5.4, 0, R * 0.87 + 0.3, R * 0.8, 0.4, gd()); cyl(0, -15, 0, 0.6, 5.5, wh({ r2: r2(R * 0.55), seg: 48, cap: false, tint: 0xd4dcf8 }));

    /* ── THE GARDEN TERRACES, west and east: round lawns a level up, a marble seat two levels up. The front line runs between the middles of the squares on its two sides ── */
    const smooth = pts => { let q = pts; for (let n = 0; n < 4; n++) { const o = [q[0]]; for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1]; if (i) o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i + 2 < q.length) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(q[q.length - 1]); q = o; }
        const e = [q[0]]; let left = 0.22; for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = left; while (t < l) { e.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); t += 0.22; } left = t - l; } e.push(q[q.length - 1]); return e; };   // (evenly walked: a short piece at a bend throws a spike out of the coping)
    const rim = v => Math.sqrt(Math.max(0, (R / C) ** 2 - v * v));
    const terrace = (s, line, y0, y1, top) => { const front = smooth(line), q = front.map(p => [s * -p[0] * C, s * p[1] * C]);
        for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1]; if (Math.abs(a[1] - b[1]) < 0.01) continue; const e = p => [-s * rim(p[1] / C) * C, p[1]]; part('poly', 0, y1 - 0.02, 0, top({ pts: [a, e(a), e(b), b].map(p => [r2(p[0]), r2(p[1])]), h: 0.04, sides: false })); }
        const path = q.map(p => [r2(p[0]), r2(p[1])]), sw = (prof, o) => part('sweep', 0, 0, 0, Object.assign({ path, prof, ds: true }, o));
        sw([[0, y0], [0, y1 - 0.3]], wh({ uv: 3.5 })); sw([[-0.07, y1 - 0.34], [-0.07, y1 - 0.16], [0.07, y1 - 0.16], [0.07, y1 - 0.34]], gd()); sw([[-0.2, y1 - 0.16], [-0.2, y1 + 0.06], [0.2, y1 + 0.06], [0.2, y1 - 0.16]], mb());
        /* the ground under it, in strips as wide as the curve lets them be: a square corner would stand out of the round front */
        const H = 0.4375, zb = Math.abs(line[0][1]) * C, xAt = z => { let x = 0; for (let i = 0; i + 1 < front.length; i++) { const a = front[i], b = front[i + 1]; if ((a[1] * C - z) * (b[1] * C - z) <= 0 && a[1] !== b[1]) x = (a[0] + (b[0] - a[0]) * (z / C - a[1]) / (b[1] - a[1])) * C; } return x; };
        for (let z = -zb; z < zb - 0.01; z += H) { const za = Math.max(-zb + 0.05, z), zc = Math.min(zb - 0.05, z + H), x0 = Math.max(xAt(za), xAt(zc)) + 0.05, x1 = rim(Math.max(Math.abs(za), Math.abs(zc)) / C) * C - 0.05; if (x1 - x0 > 0.3) F.push({ k: 'plateau', x: r2(-s * (x0 + x1) / 2), z: r2(z + H / 2), w: r2(x1 - x0), d: H, h: y1, edge: 0.05, float: true, bare: true, top: y0 ? MB : GRASS }); } };
    for (const s of [1, -1]) {
        terrace(s, [[rim(3.5), -3.5], [6, -3.5], [3.5, -1], [3.5, 1], [6, 3.5], [rim(3.5), 3.5]], 0, L, lawn);
        terrace(s, [[rim(1.5), -1.5], [5.5, -1.5], [5.5, 1.5], [rim(1.5), 1.5]], L, 2 * L, floorM);
        band(-s * 6 * C, 2 * L + 0.03, 0, 1.3, 1.12, 0.02, gd());
    }

    /* ── THE COVER, every piece round, a square each ── */
    BOARD.forEach((row, y) => [...row].forEach((k, x) => { const X = c(x), Z = c(y);
        if (k === 'I') col(X, 0, Z, 0.75, 7.4);
        if (k === 'o') { cyl(X, 0, Z, 1.25, 0.35, mb({ seg: 24 })); cyl(X, 0.35, Z, 0.85, 1.5, wh({ seg: 20, r2: 0.74, cap: false })); cyl(X, 1.85, Z, 0.8, 0.3, gd({ seg: 20, r2: 1.1 })); cyl(X, 2.15, Z, 1.15, 0.14, mb({ seg: 24 })); cyl(X, 2.29, Z, 0.3, 0.45, gd({ seg: 16, r2: 0.68 })); part('dome', X, 2.72, Z, gd({ r: 0.7, h: 0.7, seg: 18, glow: 0.75, gain: 2, tint: 0xfff0b8 })); }
        if (k === 'A') { cyl(X, 0, Z, 1.55, 0.3, mb({ seg: 28 })); cyl(X, 0.3, Z, 1.25, 0.75, wh({ seg: 28, cap: false })); cyl(X, 1.05, Z, 1.38, 0.2, gd({ seg: 28 })); cyl(X, 1.25, Z, 1.3, 0.08, mb({ seg: 28 })); angel(X, 1.33, Z, 3.2, y < 6 ? 0 : 180); }
        if (k === 'F') { cyl(X, 0, Z, 1.62, 0.75, mb({ ri: 1.35, seg: 32 })); cyl(X, 0.1, Z, 1.36, 0.42, { key: 'water', tint: 0xbfe6ff, glow: 0.5, seg: 28 }); cyl(X, 0, Z, 0.28, 1.5, wh({ seg: 12 })); cyl(X, 1.3, Z, 0.3, 0.3, mb({ r2: 0.85, seg: 24 })); cyl(X, 1.6, Z, 0.8, 0.08, { key: 'water', tint: 0xbfe6ff, glow: 0.5, seg: 20 }); part('dome', X, 1.65, Z, gd({ r: 0.24, h: 0.6, seg: 12 })); }
        if (k === 'T') trees.push([X, Z, 6.5]);
    }));
    /* the tall pair of columns on each side carries its piece of the Dial's ring, as the stair's colonnades do */
    for (const a of [135, 315]) { band(0, 7.4, 0, 3.606 * C + 0.75, 3.606 * C - 0.75, 0.8, wh({ under: true }), a - 14, a + 14); band(0, 8.2, 0, 3.606 * C + 0.95, 3.606 * C - 0.95, 0.2, gd(), a - 14.6, a + 14.6); band(0, 8.4, 0, 3.606 * C + 0.85, 3.606 * C - 0.85, 0.16, mb(), a - 14.3, a + 14.3); }

    /* ── THE GATE'S LANDING: an oval, its near side open to the court ── */
    const EZ = -12 * C, EX = 19.6 * C, ER = 5.6 * C, el = t => [Math.cos(t) * EX, EZ + Math.sin(t) * ER], inDisc = p => Math.hypot(p[0], p[1]) < R, inEl = p => (p[0] / EX) ** 2 + ((p[1] - EZ) / ER) ** 2 < 1;
    { const e = []; for (let i = 0; i < 96; i++) e.push(el(TAU * i / 96).map(r2)); part('poly', 0, -0.3, 0, floorM({ pts: e, h: 0.29, sides: false })); part('poly', 0, -3.4, 0, wh({ pts: e.map(p => [r2(p[0] * 0.96), r2(EZ + (p[1] - EZ) * 0.9)]), h: 1.2, under: true, top: false })); }
    /* the rims: a kerb with a gold line, a balustrade on it; the rim climbs with the terraces; open where the great stair comes up */
    const PATHS = {}; let np = 0;
    const kerb = (pts, y, drop, rail) => { if (pts.length < 2) return; const n = 'r' + np++; PATHS[n] = pts.map(p => p.map(v => Math.round(v * 1000) / 1000)); const sw = (prof, o) => part('sweep', 0, 0, 0, Object.assign({ path: n, prof, ds: true }, o));
        sw([[-0.4, y], [-0.4, y + 0.12], [0.1, y + 0.12], [0.1, y - drop]], mb({ uv: 3.5 })); sw([[0.1, y - 0.3], [0.2, y - 0.3], [0.2, y - 0.1], [0.1, y - 0.1]], gd());
        if (rail) { const q = box(0, y + 0.12, -0.18, 0.2, 0.62, 0.2, mb()); q.along = { path: n, from: 0, to: pts.length - 1, step: 1 }; sw([[-0.36, y + 0.74], [-0.36, y + 0.94], [0.02, y + 0.94], [0.02, y + 0.74]], mb()); } };
    { const lvl = p => { const u = Math.abs(p[0]) / C, v = Math.abs(p[1]) / C; return u > 5 && v < 1.5 ? 2 : u > 5 && v < 3.5 ? 1 : 0; }, M = 176, runs = [];
        let run = null; for (let i = 0; i <= M; i++) { const a = -Math.PI / 2 + TAU * i / M, p = [Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a)], off = inEl(p) || (p[1] > 0 && Math.abs(p[0]) < 5.5), l = lvl(p); if (off) { run = null; continue; } if (!run || run.l !== l) { if (run) run.pts.push(p); run = { l, pts: [] }; runs.push(run); } run.pts.push(p); }
        runs.forEach(q => kerb(q.pts, q.l * L, q.l * L + 2.3, true));
        const e = []; let cur = null; for (let i = 0; i <= 220; i++) { const t = Math.PI / 2 + TAU * i / 220, p = el(t); if (inDisc(p)) { cur = null; continue; } let nx = Math.cos(t) / EX, nz = Math.sin(t) / ER; const l = Math.hypot(nx, nz); if (!cur) e.push(cur = []); cur.push([p[0], p[1], nx / l, nz / l]); }
        e.forEach(q => kerb(q, 0, 2.6, true)); }

    /* ── the story room's own pieces, set down again ── */
    const lift = (n, dx, dy, dz, rot, at) => { const f = T0.find(q => q.id === 'hv:' + n); if (!f) throw new Error('heaven: no row hv:' + n + ' in the story room'); const q = JSON.parse(JSON.stringify(f)); q.id = 'pvph:' + (at || n); q.x = r2(f.x + dx); q.y = r2(f.y + dy); q.z = r2(f.z + dz); if (rot) q.rot = rot; F.push(q); return q; };
    const GZ = -14.6 * C, g0 = T0.find(q => q.id === 'hv:gate'), gdx = -g0.x, gdz = GZ - g0.z, gdy = -g0.y;
    ['gate', 'gtW', 'gtE'].forEach(n => lift(n, gdx, gdy, gdz));
    /* the wall of the Gate bends forward on both sides, round the court */
    for (const s of [1, -1]) { const a = 22 * D2, w = lift('gw32', 0, gdy, 0, s * 22, 'wall' + s); w.x = r2(s * (24.3 + 21 * Math.cos(a))); w.z = r2(GZ + 21 * Math.sin(a) - 1); }
    /* the lawns and the Sun's Dial behind it, then the City under the Tower of Room 777, north-west: where the battle camera looks */
    const slab = (x, y, z, w, d, top) => { box(x, y - 0.3, z, w, 0.3, d, top({ sides: false })); box(x, y - 3, z, w + 0.4, 2.7, d + 0.4, wh({ top: false })); box(x, y - 0.55, z, w + 0.7, 0.3, d + 0.7, gd({ top: false })); };
    const oval = (x, y, z, rx, rz, top) => { const e = []; for (let i = 0; i < 64; i++) e.push([Math.cos(TAU * i / 64), Math.sin(TAU * i / 64)]); const at = (k, f) => e.map(p => [r2(x + p[0] * (rx + k) * f), r2(z + p[1] * (rz + k) * f)]); part('poly', 0, y - 0.3, 0, top({ pts: at(0, 1), h: 0.3, sides: false })); part('poly', 0, y - 0.5, 0, gd({ pts: at(0.25, 1), h: 0.34, top: false })); part('poly', 0, y - 2, 0, wh({ pts: at(0, 1), h: 1.5, top: false })); part('poly', 0, y - 4.5, 0, wh({ pts: at(0, 0.8), h: 2.5, top: false, under: true, tint: 0xd4dcf8 })); };
    const LZ = -92, dial = T0.find(q => q.id === 'hv:dial'); oval(0, -0.02, LZ, 52, 24, lawn); oval(0, 0.04, LZ, 18.5, 18.5, floorM); box(0, -0.05, -68, 14, 0.06, 18, floorM({ sides: false })); box(0, -0.05, -114, 14, 0.07, 9, floorM({ sides: false })); lift('dial', -dial.x, 0.05 - dial.y, LZ - dial.z);
    const tw = T0.find(q => q.id === 'hv:room777'), TY = 12.25, CX = -104, cdx = CX - tw.x, cdy = TY - tw.y, cdz = -160 - tw.z;
    T0.filter(f => f.k === 'arch' && /^hv:(chapel|garden|stars|baths|music|library|tea|guest|dining|gallery|pav[WE]|s[ps]\d|arc\d+|room777|halo|fount)$/.test(f.id)).forEach(f => lift(f.id.slice(3), cdx, cdy, cdz));
    const cz = v => r2(-168 + v * C + cdz), cx = u => r2(-147 + u * C + cdx); slab(cx(60.5), TY, cz(4.4), 45 * C, 9.2 * C, floorM); slab(cx(60.5), TY - 2 * L, cz(13), 47 * C, 8 * C, floorM);
    const steps = (x, z, y, w, n, rise, run, dir) => { const q = box(x, y - 0.24, z, dir[0] ? run + 0.03 : w, 0.26, dir[0] ? w : run + 0.03, stone({ under: true })); q.n = n; q.step = [r2(dir[0] * run), rise, r2(dir[1] * run)]; };
    steps(-32, cz(17) + 9.6, 0.4, 24.5, 24, (TY - 2 * L - 0.4) / 24, 0.42, [0, -1]); steps(CX, cz(11.4), TY - 2 * L + 0.2, 24.5, 16, 2 * L / 16, 0.5, [0, -1]);

    /* ── THE GREAT STAIR up from the south, floating step over step, and the islands it comes from ── */
    const flight = (x, z, y, w, n, dir) => { steps(x, z, y, w, n, -0.23, 0.68, dir); const len = n * 0.68; for (const s of [-1, 1]) { const q = box(x + dir[0] * len / 2 + dir[1] * s * (w / 2 + 0.2), y - n * 0.23 * (dir[1] > 0 || dir[0] > 0 ? 0 : 1) - 0.3, z + dir[1] * len / 2 + dir[0] * s * (w / 2 + 0.2), 0.4, 0.9, len, mb({ under: true })); if (dir[0]) q.ry = dir[0] > 0 ? 90 : 90; q.shear = [r2(-n * 0.23 * (dir[1] > 0 || dir[0] > 0 ? 1 : -1)), r2(len)]; } };
    flight(0, R - 0.5, 0, 10.4, 26, [0, 1]);
    const isle = (n, x, y, z, k, rot) => { oval(x, y, z, 17.6, 17.6, floorM); const f = T0.find(q => q.id === 'hv:' + k); lift(k, x - f.x, y - f.y, z - f.z, rot, n); };
    isle('south', 0, -5.98, R + 34.2, 'i4', 270); steps(-17.2, R + 34.2, -5.98, 10.4, 26, -0.23, 0.68, [-1, 0]); isle('far', -52, -11.96, R + 36, 'i2', 0);

    /* ── round about: small garden islands, the giant columns out of the cloud sea with an angel on each ── */
    [[56, 3.5, 16, 10.5], [-58, 1.75, 6, 9.5], [60, 7, 52, 8]].forEach(([x, y, z, r], i) => { oval(x, y, z, r, r, lawn); [[0.45, 20], [0.5, 150], [0.42, 265]].slice(0, i === 2 ? 2 : 3).forEach(([q, a]) => trees.push([x + Math.cos(a * D2) * r * q, z + Math.sin(a * D2) * r * q, 6 + (a % 4), y])); });
    [[-84, 30, 22, 3.2], [-72, 74, 30, 3.4], [84, -4, 30, 3.4], [82, 84, 34, 3.4], [-98, -34, 38, 3.6], [100, -52, 36, 3.6], [36, 92, 14, 2.8, 1]].forEach(([x, z, top, r, broken], i) => { const y = -40, h = top - y; cyl(x, y, z, r, h - 4, wh({ r2: r2(r * 0.88), seg: 20, cap: !!broken })); const q = box(x, y, z, 0.5, h - (broken ? 7 : 4), 0.5, wh({ tint: CRM })); ring(20, r * 0.95, 0, q); if (!broken) { cyl(x, top - 4, z, r * 0.95, 2, gd({ r2: r2(r * 1.35), seg: 20 })); box(x, top - 2, z, r * 3, 1.6, r * 3, mb({ under: true })); box(x, top - 0.4, z, r * 3.2, 0.4, r * 3.2, gd()); angel(x, top, z, 9, Math.round(((Math.atan2(-x, z) / D2) + 360) % 360)); } });
    /* the way from the court to the Gate: two gold lines in the marble, a sun's ring where they start */
    [-1, 1].forEach(s => { box(s * 7.4, 0.02, -39.5, 0.35, 0.02, 17, gd()); box(s * 8.1, 0.02, -39.5, 0.12, 0.02, 17, gd()); });
    /* before the Gate, clear of the lane */
    [-1, 1].forEach(s => { angel(s * 11.5, 0, -37, 5, 180); prop('brazier', s * 7.2, 0, -28.4); prop('brazier', s * 22, 0, -37.5); prop('instrument_harp', s * 30, 0, -39, 180 + s * 20); prop('park_bench', s * 38, 0, -38.6, 180 + s * 20); });
    prop('brazier', -7, 0, R - 1.6); prop('brazier', 7, 0, R - 1.6);
    /* the four sky corners between the lane and the terraces: a curved bench of marble on the rim */
    for (const a of [45, 135, 225, 315]) { band(0, 0.02, 0, 7.05 * C, 6.62 * C, 0.55, mb({ under: true }), a - 9, a + 9); band(0, 0.34, 0, 7.07 * C, 6.6 * C, 0.1, gd(), a - 9.1, a + 9.1); band(0, 0.57, 0, 7.09 * C, 6.56 * C, 0.1, stone(), a - 9.3, a + 9.3); }

    /* ══ THE GROUND THE GAME READS: the board's squares and their rim, the small lawns under the trees ══ */
    const lv = (x, y) => { if (Math.hypot(x - 6, y - 6) > 8.2) return null; return 0; };
    for (let y = -2; y < 15; y++) for (let x = -2; x < 15;) { const l = lv(x, y); let e = x + 1; while (e < 15 && lv(e, y) === l) e++; if (l !== null && Math.abs(y - 6) < 7) { const far = rim(Math.abs(y - 6) + 0.5) * C - 0.05, X0 = Math.max(-far, (x - 6.5) * C - (l ? -0.05 : 0.15)), X1 = Math.min(far, (e - 6.5) * C + (l ? -0.05 : 0.15)); if (X1 - X0 > 0.5) F.push({ k: 'plateau', x: r2((X0 + X1) / 2), z: c(y), w: r2(X1 - X0), d: r2(C - (l ? 0.1 : 0)), h: l ? l * L : 0.01, edge: 0.05, float: true, bare: true, top: l === 1 ? GRASS : MB }); } x = e; }
    [[-46, -84], [-38, -100], [-30, -78], [-27, -104], [46, -86], [38, -101], [31, -77], [26, -105]].forEach(([x, z], i) => trees.push([x, z, 6.5 + i % 4, 0]));
    trees.forEach(([x, z, h, y]) => { if (y != null) F.push({ k: 'plateau', x: r2(x), z: r2(z), w: 3, d: 3, h: y || 0.01, edge: 0.05, float: true, bare: true, top: GRASS }); F.push({ k: 'tree', x: r2(x), z: r2(z), kind: 'cherry', h, r: 0.8 }); });
    const outB = Buffer.alloc(N * N, 3), top = Buffer.alloc(N * N), o0 = (N - S) / 2; BOARD.forEach((r, y) => { if (r.length !== S) throw new Error('row ' + y); [...r].forEach((k, x) => { const i = (y + o0) * N + x + o0; outB[i] = k === ' ' || TALL[k] ? 3 : 0; if (TALL[k]) top[i] = Math.round((TALL[k] + (k === 'T' ? L : 0)) * 4); }); });

    /* ══ THE CLOUDS: soft cards (three-renderer.js _hqCloudCardsBuild), under the floors and at their edges, never over the board ══ */
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, CL = [], puff = (x, y, z, r, k) => CL.push([x, y, z, r, k || 0.95]);
    for (let i = 0; i < 90; i++) { const a = rnd() * TAU, r = 3 + rnd() * 4, d = R + r * 0.45 + rnd() * 5; if (Math.sin(a) > 0.9 && rnd() < 0.7) continue; puff(Math.cos(a) * d, -r * 0.9 - 2.4 - rnd() * 3, Math.sin(a) * d, r); }
    for (let i = 0; i < 60; i++) { const t = rnd() * TAU, p = el(t), r = 4 + rnd() * 4; if (Math.hypot(p[0], p[1]) < R + r) continue; puff(p[0] * 1.05, -r * 0.8 - 1.6 - rnd() * 2, EZ + (p[1] - EZ) * 1.15, r); }
    for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, r = 5 + rnd() * 5; puff(s * (30 + rnd() * 50), 1 + rnd() * 8, GZ - 9 - rnd() * 10, r); }   // the bank behind the Gate's wall
    [[0, -92, 52, 24, -1], [0, R + 34, 18, 18, -7], [-52, R + 36, 18, 18, -13], [56, 16, 11, 11, 1.5], [-58, 6, 10, 10, 0], [60, 52, 8, 8, 5]].forEach(([x, z, rx, rz, y]) => { for (let i = 0; i < rx * 1.5; i++) { const a = rnd() * TAU, r = 3 + rnd() * 3.5; puff(x + Math.cos(a) * (rx + r * 0.3), y - r * 0.85 - 0.8 - rnd() * 2, z + Math.sin(a) * (rz + r * 0.3), r); } });
    for (let i = 0; i < 70; i++) { const r = 6 + rnd() * 6; puff(CX + (rnd() - 0.5) * 170, TY - 2 * L - r - 1 - rnd() * 5, cz(17) + 3 + rnd() * 7, r); }
    const buf = Buffer.alloc(CL.length * 10); CL.forEach((p, i) => [p[0] * 10, p[1] * 10, p[2] * 10, p[3] * 10, p[4] * 100].forEach((v, k) => buf.writeInt16LE(Math.round(v), i * 10 + k * 2)));

    F.push({ k: 'arch', id: 'pvph:court', x: 0, z: 0, rot: 0, y: 0, cast: true, paths: PATHS, parts: K });
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, lights: [], plate: { x: 0, z: r2(-HALF), y: 5 } });
    return { label: 'HEAVEN', sub: 'THE PVP BOARD · THE TOP OF THE STAIR, BEFORE THE GATE', kind: 'box', noWalkers: true, of: { room: from, x: -59.5, z: 12.25 }, typology: 'grid', shell,
        terrain: { res: 0.4375, oddField: true, seedOf: from, floor: MB, cliff: 'cloud_2', path: MB, base: -2.5, noise: { amp: 0, scale: 13 }, crag: false, outer: { none: true, m: 2 }, void: { lip: 1, fall: -10 }, float: { bare: true },
            fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C, d: outB.toString('base64'), top: top.toString('base64') }, cloudCards: { sea: -34, far: 150, n: CL.length, d: buf.toString('base64') }, features: F },
        doors: [], counters: [], props: P, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: 0, z: c(11), face: 0 }, placed: true,
        battle: { x: 0, z: 0, keepM: 200, keepFarM: 320 } };
}

module.exports = { id, from, S, layout: 'edge', label: 'Heaven', site: 'prebuilt_heaven', whole, BOARD };
