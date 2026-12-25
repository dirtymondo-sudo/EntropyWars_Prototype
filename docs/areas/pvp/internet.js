/* THE PVP MAP OF THE INTERNET (2026-12-25): THE DESKTOP, 13 x 13 with the teams in the south-west and north-east corners of a round desk of key tiles that
   lies on the lawn of the wallpaper. A free-hours disc is the middle; a ball mouse as big as a house fills each empty corner (you climb its back); the cover is
   windows of 2001, a stack of floppies, the egg timer and the bin. Not a cut: the room is laid here (`whole`, bake-pvp-map.js); the big old computer things
   round it, the wallpaper and the globe are read out of the story room (`lift`), so a change there arrives with the next bake.
     node bake-pvp-map.js docs/areas/pvp/internet.js
   Nothing follows the board's own square: the desk, the disc and the mice are round, the windows stand cornerwise. Every piece on the board stands twice, the
   second time turned half round. A window's picture = a crop of the story's sheets NetOS1-3 (docs/areas/internet/art/windows.json).
   Notes: docs/notes/areas-complexes.md "THE INTERNET, THE PVP MAP". */
'use strict';
const id = 'pvp_internet', from = 'site_prebuilt_internet_web', AT = { x: 1.75, z: 1.75 };
const WINDOWS = require('../internet/art/windows.json');

/* THE SOLID SQUARES (and their half turns): W the windows, F floppies, H the egg timer, B the bin, R the mouse's wheel (one level up) */
const SOLID = [[3, 8, 'W'], [4, 9, 'W'], [0, 7, 'W'], [1, 7, 'W'], [6, 10, 'W'], [6, 11, 'W'], [3, 6, 'F'], [7, 9, 'H'], [2, 5, 'B'], [2, 2, 'R']], TALL = { W: 4.4, F: 3.2, H: 5.2, B: 3.2, R: 3.6 };

function whole(src) {
    const C = 3.5, L = 1.75, N = 13, W = 49, HX = W * C / 2, D2R = Math.PI / 180, r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, r3 = v => Math.round(v * 1000) / 1000;
    const F = [], props = [], P = [], FAR = [], sq = (x, y) => [(x - 6) * C, (y - 6) * C], p3 = (x, y, z) => [r2(x), r2(y), r2(z)];
    const PLAST = 'urban:NetPlast', DISC = 'urban:NetDisc', BLUE = 'urban:NetTile2', LAWN = { key: 'urban:NetLawn', tint: 0x2a2a2a, uv: 60, kind: 'wall', glow: 6 };
    const BE = 0xffffff, PG = { gain: 1.2, glow: 0.16 }, BE2 = 0xd8d0b8, DK = 0x30343c;
    const box = (l, x, y, z, w, h, d, key, tint, o) => l.push(Object.assign({ s: 'box', p: p3(x, y, z), size: [r2(w), r2(h), r2(d)], tint }, key ? { key, uv: 3.5 } : {}, o || {}));
    const cyl = (l, x, y, z, r, h, key, tint, o) => l.push(Object.assign({ s: 'cyl', p: p3(x, y, z), r: r2(r), h: r2(h), seg: 24, tint }, key ? { key, uv: 3.5 } : {}, o || {}));
    const twice = fn => { fn(1); fn(-1); };

    /* ══ WINDOWS ══ `t` = the start of its title or words; three of them dragged one behind the other, so it reads as a thing and not as a board */
    const pic = q => { const e = WINDOWS.windows || WINDOWS, l = Array.isArray(e) ? e : Object.values(e), g = l.find(w => Object.keys(q).every(k => String(w.spec[k] || '').startsWith(String(q[k])))); if (!g) throw new Error('no window ' + JSON.stringify(q)); const k = v => Math.round(v / 2048 * 1e5) / 1e5; return { key: 'urban:NetOS' + (g.page + 1), crop: [k(g.x + 1), k(2048 - g.y - g.H + 1), k(g.x + g.W - 1), k(2048 - g.y - 1)], a: g.W / g.H }; };
    /* a window at (x, z), its foot at y, h high, its front along bearing `ry` (0 = south, 90 = west); front and back each a picture */
    const win = (l, x, y, z, h, ry, f, b, o) => { o = o || {}; const A = pic(f), B = pic(b || f), w = o.w || h * A.a, d = o.d || 0.4, s = Math.sin(ry * D2R), c = Math.cos(ry * D2R);
        box(l, x, y, z, w + 0.18, h + 0.18, d, PLAST, BE, { ry, uv: 2 });
        box(l, x, y + h * 0.9, z, w + 0.3, h * 0.1 + 0.26, d + 0.1, null, 0x2460dc, { ry, glow: 0.35 }); box(l, x + c * (w / 2 - 0.12), y + h * 0.93, z + s * (w / 2 - 0.12), 0.62, h * 0.07 + 0.3, d + 0.2, null, 0xe04a28, { ry, glow: 0.4 });   // its head bar runs over the top, so it reads as a window end-on too
        [[1, A], [-1, B]].forEach(([k, q]) => l.push({ s: 'quad', p: p3(x - k * s * (d / 2 + 0.07), y + 0.09, z + k * c * (d / 2 + 0.07)), size: [r2(w), r2(h)], ry: k > 0 ? ry : ry + 180, kind: 'wall', uv: 'fit', key: q.key, crop: q.crop, glow: 2.6, tint: 0x606060 })); return w; };
    const cascade = (l, x, y, z, h, ry, f, b, n, gap, side) => { const s = Math.sin(ry * D2R), c = Math.cos(ry * D2R); for (let i = 0; i < n; i++) { const e = i - (n - 1) / 2; win(l, x - s * e * gap - c * e * side, y + (n - 1 - i) * 0.32, z + c * e * gap - s * e * side, h, ry, f, b); } };

    /* ══ LIFTED: a piece of the story room, its middle on (x, z), its front to the board's middle, k times as large ══ */
    const rows = {}; src.terrain.features.forEach(f => { if (f.k === 'arch') rows[f.id] = f; });
    const scale = (parts, k) => { const n = v => r2(v * k); return parts.map(p0 => { const p = JSON.parse(JSON.stringify(p0)); ['p', 'size', 'step'].forEach(a => { if (Array.isArray(p[a])) p[a] = p[a].map(n); }); ['r', 'r2', 'ri', 'rz', 'h', 'over'].forEach(a => { if (typeof p[a] === 'number') p[a] = n(p[a]); }); if (p.ring) p.ring.r = n(p.ring.r); if (typeof p.uv === 'number') p.uv = r2(p.uv * k); delete p.roof; return p; }); };
    const lift = (name, x, z, k, y, o) => { o = o || {}; const f = rows['net:' + name]; if (!f) throw new Error('the story room has no net:' + name); F.push({ k: 'arch', id: 'pvpnet:' + name.replace(/:.*/, '') + (o.n || ''), x: r2(x), z: r2(z), rot: o.rot != null ? o.rot : (Math.round(Math.atan2(x, -z) / D2R) + (o.turn || 0) + 720) % 360, y: r2(y || 0), solid: false, cast: o.cast !== false, parts: scale(f.parts, k || 1) }); };
    const polar = (a, r) => [Math.cos(a * D2R) * r, Math.sin(a * D2R) * r];   // a: 0 = east, 90 = south
    const round = (name, a, r, k, o) => { const [x, z] = polar(a, r); lift(name, x, z, k, 0, o); };
    const icon = (key, a, r, o) => { const [x, z] = polar(a, r); props.push(Object.assign({ key, x: r2(x), z: r2(z), face: (Math.round(Math.atan2(-x, z) / D2R) + 360) % 360, floor: true, noSeat: true, noBlock: true }, o)); };

    /* ══ THE GROUND: a round desk of key tiles, a blue rim, a blue ribbon from corner to corner, the lawn round it ══ */
    const RD = 36.4;
    FAR.push(Object.assign({ s: 'cyl', p: [0, -0.46, 0], r: 326, ri: RD - 0.4, h: 0.5, seg: 64 }, LAWN));
    cyl(P, 0, -0.3, 0, RD, 0.42, BLUE, 0xffffff, { ri: r2(RD - 2.4), seg: 64 }); cyl(P, 0, -0.3, 0, RD + 0.35, 0.36, PLAST, BE2, { ri: r2(RD - 0.1), seg: 64 }); cyl(P, 0, -0.3, 0, RD - 2.35, 0.4, PLAST, BE, { ri: r2(RD - 2.75), seg: 64 });
    twice(k => {
        const mid = t => { const r = (RD - 0.6) * (1 - t) + 9 * t, a = 135 + 62 * Math.sin(t * Math.PI / 2) - 14 * (1 - t); return polar(a, r); };
        const side = (t, e) => { const u = mid(t - 0.01), v = mid(t + 0.01), c = mid(t), dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz); return [c[0] - dz / l * e, c[1] + dx / l * e]; };
        /* the ribbon runs out UNDER the rim's inner edge: its two edges are held inside the rim, so it narrows to nothing there */
        const hold = q => { const l = Math.hypot(q[0], q[1]), m = RD - 1.2; return l > m ? [q[0] / l * m, q[1] / l * m] : q; }, path = [];
        for (let i = -10; i <= 28; i++) { const a = hold(side(i / 28, 2.1)), b = hold(side(i / 28, -2.1)); path.push([r2(k * (a[0] + b[0]) / 2), r2(k * (a[1] + b[1]) / 2), r3(k * (b[0] - a[0]) / 4.2), r3(k * (b[1] - a[1]) / 4.2)]); }
        P.push({ s: 'sweep', path, prof: [[-2.1, 0.035], [2.1, 0.035]], key: BLUE, tint: 0xffffff, uv: 2.1, ds: true });
        /* its two beige edges, only where they are on the tiles: never over the rim or the lawn */
        [-2.1, 2.1].forEach(e => { const q = []; for (let i = -40; i <= 112; i++) { const c = side(i / 112, e); if (Math.hypot(c[0], c[1]) < RD - 2.5) q.push([r2(k * c[0]), r2(k * c[1])]); } P.push({ s: 'sweep', path: q.filter((c, i) => i % 3 === 0 || i === q.length - 1), prof: [[-0.16, 0.045], [0.16, 0.045]], key: PLAST, tint: BE, uv: 2, ds: true }); });
    });
    /* low hills on the lawn, so the desk does not lie on a table */
    [[20, 150, 70, 13], [62, 190, 90, 20], [118, 165, 80, 15], [160, 210, 95, 22], [205, 170, 75, 14], [250, 200, 95, 21], [292, 160, 70, 12], [335, 205, 90, 19]].forEach(([a, r, w, h], i) => { const [x, z] = polar(a, r); FAR.push(Object.assign({ s: 'dome', p: p3(x, -0.6, z), r: w, rz: r2(w * 0.72), h, ry: (i * 47) % 180, seg: 40, rings: 8 }, LAWN)); });

    /* ══ THE DISC: one level up, the whole middle; a stack of them, the top one printed ══ */
    const RM = 2.52 * C; F.push({ k: 'plateau', x: 0, z: 0, r: r2(RM - 0.42), h: L, edge: 0.05 });
    cyl(P, 0, 0, 0, RM + 0.25, 0.3, PLAST, DK, { seg: 64 });
    for (let i = 0; i < 5; i++) cyl(P, 0, 0.3 + i * 0.29, 0, RM - (i % 2) * 0.1, 0.2, null, [0xc8d4e4, 0xd8c8e8, 0xc4e4dc, 0xe8dcc4, 0xd4dcea][i], { seg: 64, cap: false, glow: 0.15 }), cyl(P, 0, 0.5 + i * 0.29, 0, RM - 0.3, 0.09, null, 0x4a5260, { seg: 64, cap: false });
    cyl(P, 0, L - 0.1, 0, RM, 0.13, null, 0xe4eaf2, { seg: 64, cap: false, glow: 0.2 }); P.push({ s: 'cyl', p: [0, r2(L - 0.05), 0], r: r2(RM), h: 0.08, seg: 64, sides: false, key: DISC, uv: r2(RM * 2), tint: 0xffffff, kind: 'wall', ry: 0 });

    /* ══ THE TWO MICE ══ in squares: `along` runs from the board's middle to the empty corner, `across` to its right */
    const egg = (c0, a, b, n) => { const l = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI, e = 2 / 2.25, f = v => Math.sign(v) * Math.pow(Math.abs(v), e); l.push([c0 + f(Math.cos(t)) * a, f(Math.sin(t)) * b]); } return l; };
    const half = (c0, a, b, al) => { const u = Math.abs((al - c0) / a); return u >= 1 ? 0 : b * Math.pow(1 - Math.pow(u, 2.25), 1 / 2.25); };
    const LOW = [8.6, 4.0, 3.0], TOP = [10.0, 3.4, 2.2];
    twice(k => { const K = Math.SQRT1_2 * C * k, xz = (al, ac) => [(-al + ac) * K, (-al - ac) * K], hd = k > 0 ? 225 : 45, NB = 56;
        const slab = ([c0, a, b], y0, y1, tint, o) => { const g = egg(c0, a, b, NB).map(q => xz(q[0], q[1])), pts = g.map((q, i) => { const u = g[(i + NB - 1) % NB], v = g[(i + 1) % NB], [mx, mz] = xz(c0, 0); let nx = v[1] - u[1], nz = -(v[0] - u[0]); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * (q[0] - mx) + nz * (q[1] - mz) < 0) { nx = -nx; nz = -nz; } return [r2(q[0]), r2(q[1]), r3(nx), r3(nz)]; });
            P.push({ s: 'sweep', path: pts, closed: true, ds: true, key: PLAST, tint, uv: 3.5, ...PG, prof: [[0.12, y0], [0.16, y0 + 0.3], [0.1, y1 - 0.5], [0, y1 - 0.18], [-0.16, y1 - 0.04], [-0.36, y1 + 0.03]].map(q => q.map(r2)) });
            P.push({ s: 'poly', p: [0, r2(y0), 0], h: r2(y1 + 0.03 - y0), pts: pts.map(q => [r2(q[0] - q[2] * 0.35), r2(q[1] - q[3] * 0.35)]), key: PLAST, tint, uv: 3.5, ...PG }); return pts; };
        const line = (pts, w, y, tint, o) => P.push(Object.assign({ s: 'sweep', path: pts.map(q => q.map(r2)), prof: [[-w / 2, y], [w / 2, y]], tint, ds: true }, o || {}));
        slab(LOW, 0, L, BE); slab(TOP, L, 2 * L, 0xf4ecd4);
        /* a groove round each shell's foot */
        [[LOW, 0.32, 0x5a5648], [TOP, L + 0.3, 0x2460dc]].forEach(([q, y, col]) => { const g = egg(q[0], q[1] + 0.055, q[2] + 0.055, NB).map(p => xz(p[0], p[1]).map(r2)), [mx, mz] = xz(q[0], 0), nn = g.map((p, i) => { const u = g[(i + NB - 1) % NB], v = g[(i + 1) % NB]; let nx = v[1] - u[1], nz = -(v[0] - u[0]); const l = Math.hypot(nx, nz); nx /= l; nz /= l; if (nx * (p[0] - mx) + nz * (p[1] - mz) < 0) { nx = -nx; nz = -nz; } return [p[0], p[1], r3(nx), r3(nz)]; }); P.push({ s: 'sweep', path: nn, closed: true, ds: true, tint: col, glow: 0.3, prof: [[0, r2(y)], [0.02, r2(y + 0.2)]] }); });
        /* the palm: the back of it, off the board */
        { const [x, z] = xz(12.4, 0); P.push({ s: 'dome', p: p3(x, 2 * L - 0.05, z), r: r2(2.55 * C), rz: r2(1.95 * C), h: 4.6, ry: hd - 180, seg: 40, rings: 10, key: PLAST, tint: 0xf4ecd4, uv: 3.5, ...PG }); const [bx, bz] = xz(12.6, 0); P.push({ s: 'dome', p: p3(bx, 0, bz), r: r2(3.3 * C), rz: r2(2.75 * C), h: 5.6, ry: hd - 180, seg: 40, rings: 10, key: PLAST, tint: BE, uv: 3.5, ...PG }); }
        /* the two buttons: the seam up the middle, the seam across */
        line([xz(4.72, 0), xz(6.6, 0)], 0.3, L + 0.045, DK); { const s = []; for (let i = 0; i <= 10; i++) { const v = -2.75 + i * 0.55; s.push(xz(6.62 + 0.09 * v * v * 0.55, v)); } line(s.filter((q, i) => Math.abs(-2.75 + i * 0.55) < 2.7), 0.3, L + 0.05, DK); }
        /* the wheel, in its slot: solid */
        { const [x, z] = xz(5.66, 0); box(P, x, L + 0.02, z, 1.7, 0.06, 3.3, null, DK, { ry: hd - 90 }); const prof = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI, u = Math.cos(t) * 1.55, y = L + Math.sin(t) * 1.75; prof.push([u, y]); }
            for (let i = 0; i < 24; i++) { const a = prof[i], b = prof[i + 1], dx = (a[0] + b[0]) / 2; const u = -Math.SQRT1_2 * k * dx; box(P, x + u, L, z + u, 0.95, Math.max(0.05, (a[1] + b[1]) / 2 - L), Math.abs(a[0] - b[0]) + 0.02, null, i % 2 ? 0x3a3e48 : 0x22252c, { ry: hd - 90, glow: 0.05 }); } }
        /* the tail: out of the nose, round the flank and away over the lawn */
        { const pts = []; const o = egg(LOW[0], LOW[1] + 0.22, LOW[2] + 0.22, 60); for (let i = 27; i >= 17; i--) pts.push(xz(o[i][0], o[i][1])); let [ex, ez] = pts[pts.length - 1]; const [ax, az] = xz(14, 7), [bx, bz] = xz(22, 5.5); for (let i = 1; i <= 14; i++) { const t = i / 14, u = 1 - t; pts.push([u * u * ex + 2 * u * t * ax + t * t * bx, u * u * ez + 2 * u * t * az + t * t * bz]); }
            const pr = []; for (let i = 0; i <= 6; i++) pr.push([r2(Math.cos(i / 6 * Math.PI) * 0.22), r2(0.04 + Math.sin(i / 6 * Math.PI) * 0.4)]); P.push({ s: 'sweep', path: pts.map(q => q.map(r2)), prof: pr, key: PLAST, tint: 0xc8c0a8, uv: 1.75, ds: true }); }
        /* the walked ground under both slabs: strips across it, inside the drawn edge */
        [[LOW, L], [TOP, 2 * L]].forEach(([q, h]) => { const st = 0.14; for (let al = q[0] - q[1]; al < Math.min(q[0] + q[1], 10.6); al += st) { const w = half(q[0], q[1], q[2], al + st / 2) - 0.2; if (al < q[0] - q[1] + 0.2 || w < 0.2) continue; const [x, z] = xz(al + st / 2, 0); F.push({ k: 'plateau', x: r2(x), z: r2(z), w: r2(st * C + 0.1), d: r2(2 * w * C), rot: hd, h, edge: 0.05, bare: true }); } });
    });

    /* ══ THE COVER ══ */
    const D = (bx, by) => [(bx - 6.5) * C, (by - 6.5) * C];   // a corner between squares
    twice(k => { const T = q => [q[0] * k, q[1] * k], tn = k > 0 ? 0 : 180, at = (bx, by) => T(sq(bx, by));
        { const [x, z] = T(D(4, 9)); cascade(P, x, 0.06, z, 3.6, 45 + tn, { t: 'search' }, { t: 'post', n: '10' }, 3, 0.62, 0.3); }
        { const [x, z] = T([sq(0, 7)[0] + C / 2, sq(0, 7)[1]]); cascade(P, x, 0.06, z, 3.7, 14 + tn, { t: 'dlg', title: 'Fatal error' }, { t: 'dlg', title: 'WARNING', lines: '37' }, 3, 0.6, 0.28); }
        { const [x, z] = T([sq(6, 10)[0], sq(6, 10)[1] + C / 2]); cascade(P, x, 0.06, z, 3.7, 76 + tn, { t: 'dlg', title: 'Are you still' }, { t: 'dlg', title: 'Low disk' }, 3, 0.6, 0.28); }
        { const [x, z] = at(3, 6), col = [0x2a4ab8, 0x26282e, 0xb02a3a, 0x2a8a5a, 0xd8a020, 0x6a3ab0]; for (let i = 0; i < 8; i++) { const ry = tn + (i * 37) % 24 - 12, y = i * 0.36, s = 2.9, c = Math.cos(ry * D2R), n = Math.sin(ry * D2R), q = (l, m, y0, w, h, d, tint, key, gl) => box(P, x + l * c - m * n, y + y0, z + l * n + m * c, w, h, d, key, tint, { ry, glow: gl || 0 });
            q(0, 0, 0, s, 0.3, s, col[i % 6], PLAST); if (i === 7) { q(0, 0.5, 0.3, s * 0.8, 0.02, s * 0.5, 0xf4f0e4, null, 0.3); [0.3, 0.6, 0.9].forEach(v => q(0, v, 0.325, s * 0.66, 0.01, 0.05, 0x4a6ad0, null, 0.3)); q(0.12, -0.98, 0.3, s * 0.56, 0.03, s * 0.3, 0xc8ccd2, null, 0.2); q(0.45, -0.98, 0.33, s * 0.13, 0.01, s * 0.22, 0x30343a); } else q(0, s / 2, 0.06, s * 0.7, 0.18, 0.03, 0xf4f0e4, null, 0.2); } }
        { const [x, z] = at(7, 9); lift('hourglass:look', x, z, 0.345, 0, { rot: 20 + tn, n: ':b' + k }); }
        { const [x, z] = at(2, 5), n = 20; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 4; j++) { const r = 1.12 + j * 0.12; box(P, x + c * r, 0.1 + j * 0.72, z + s * r, 0.13, 0.76, 0.05, null, 0x2c3038, { ry: r2(a / D2R - 90) }); } } [[0, 1.12], [1.35, 1.36], [2.86, 1.6]].forEach(([y, r]) => cyl(P, x, y, z, r, 0.16, null, 0x3a3f49, { ri: r2(r - 0.12), seg: 24 })); cyl(P, x, 0.02, z, 1.1, 0.1, null, 0x2c3038);
            [[0, 1.7, 0, 0.95], [0.5, 2.3, 0.35, 0.72], [-0.55, 2.35, -0.2, 0.7], [0.1, 2.75, -0.35, 0.62]].forEach(([a, y, b, r], i) => { P.push({ s: 'dome', p: p3(x + a * k, y, z + b * k), r, h: r, seg: 7, rings: 3, tint: i % 2 ? 0xf0ead8 : 0xffffff, glow: 0.25, key: PLAST, uv: 1 }); }); cyl(P, x, 0.12, z, 1.05, 1.7, PLAST, 0xe8e2d0, { r2: 1.3, seg: 9 }); }
    });

    /* ══ ROUND THE DESK: the story's own old computer, on the lawn ══ */
    round('foryou:look', 266, 76, 1); round('modtower:look', 88, 74, 1); round('mailscreen:look', 124, 62, 1.15); round('frontcrt:look', 152, 62, 1.15);
    round('wall01:look', 299, 78, 1); round('wall12:look', 341, 72, 1);
    round('adcol1:look', 315, 60, 1); round('chattower:look', 2, 53, 1); round('speaker0:look', 285, 54, 1); round('speaker1:look', 331, 54, 1);
    round('smiley:look', 106, 54, 1); round('joystick:look', 182, 56, 1); round('printer:look', 203, 58, 1); round('gameboxes:look', 194, 54, 1); round('camwall:look', 194, 104, 1.3); round('startbar:look', 256, 92, 1.3);
    round('webcam:look', 245, 50, 1.2); round('floppies0:look', 356, 58, 1); round('cookies:look', 16, 56, 1); round('selectscreen:look', 180, 92, 1.3); round('button:look', 60, 54, 1); round('lens:look', 74, 66, 1); round('hashbig:look', 137, 84, 1); round('junk:look', 148, 48, 0.8); round('captchawall:look', 168, 84, 1.2);
    icon('icon_folder', 276, 45, { h: 5 }); icon('icon_document', 354, 45, { h: 5.4 }); icon('icon_picture', 96, 45, { h: 4.6 }); icon('icon_envelope', 174, 45, { h: 4 }); icon('dialup_modem', 14, 47, { span: 8 }); icon('wifi_router', 210, 50, { h: 6 }); icon('shopping_cart', 82, 46, { h: 5 }); icon('icon_pointer', 300, 56, { h: 9, y: 16 });

    /* ══ THE SKY: the wallpaper, the globe, the letters, the pop-ups nobody closed ══ */
    lift('wallpaper:sky', 0, 0, 1, -72, { rot: 0, cast: false }); { const w = F[F.length - 1]; w.parts = w.parts.filter(p => p.s === 'quad'); }
    lift('globe:sky', 95, -120, 1, 62, { rot: 0, cast: false });
    [['glyphs_v40:sky', -75, -40], ['glyphs_v23:sky', 95, -30], ['glyphs_hi11:sky', 0, 0]].forEach(([n, x, z]) => lift(n, x, z, 1, n.includes('hi') ? 14 : 0, { rot: 0, cast: false }));
    [[0, 318, 82, 30], [3, 350, 95, 42], [5, 118, 86, 30], [6, 142, 96, 40]].forEach(([n, a, r, y]) => { const [x, z] = polar(a, r); lift('skypop' + n + ':sky', x, z, 1, y, { cast: false }); });

    F.push({ k: 'arch', id: 'pvpnet:board', x: 0, z: 0, rot: 0, y: 0, cast: true, solid: false, parts: P }, { k: 'arch', id: 'pvpnet:lawn', x: 0, z: 0, rot: 0, y: 0, cast: false, solid: false, parts: FAR });
    /* the squares: nothing outside the board is ground for a unit; the solid ones know how tall they stand */
    const O0 = (W - N) / 2, out = Buffer.alloc(W * W, 3), top = Buffer.alloc(W * W); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[(y + O0) * W + x + O0] = 0;
    SOLID.forEach(([x, y, c]) => [[x, y], [12 - x, 12 - y]].forEach(([a, b]) => { const i = (b + O0) * W + a + O0; out[i] = 3; top[i] = Math.round(TALL[c] * 4); }));
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: W * C, d: W * C, plate: { x: 0, z: 0, y: 5 }, lights: [] }); if (shell.atmos) shell.atmos = { kind: 'motes', n: 90, color: 0xffffff };
    return { label: 'THE INTERNET', sub: 'THE PVP BOARD · THE DESKTOP', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { res: 0.4375, oddField: true, floor: 'urban:NetTile1', cliff: 'urban:NetPlast', path: 'urban:NetTile2', base: 0, noise: { amp: 0, scale: 5 }, crag: false, backdrop: false, outer: { none: true },
            fieldOut: { nx: W, nz: W, x0: -HX, z0: -HX, C, d: out.toString('base64'), top: top.toString('base64') }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: sq(1, 11)[0], z: sq(1, 11)[1], face: 0 }, placed: true, battle: { x: 0, z: 0, keepM: 420, keepFarM: 420 } };
}

module.exports = { id, from, S: 13, layout: 'corner', label: 'The Internet', whole, SOLID };
