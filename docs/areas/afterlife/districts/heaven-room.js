/* HEAVEN, THE ROOM DESIGN (2026-12-24, mondo's OK on the plan + mock-ups: "Build it, no haze in Heaven"). The whole room in ITS OWN FRAME: 84 x 96 squares
   of 3.5 m (7 x 8 plots), called by bake-afterlife.js in place of the four district files (T / A / F / Y.js, now pointers here).
   Notes: docs/notes/areas-complexes.md "HEAVEN, THE REBUILD".
   THE RULE OF THE ROOM: every solid thing fills whole squares. A circle is a circle whose columns stand on the squares its line runs through (the Sun's Dial:
   twelve squares; an island's colonnade: the squares ISQ; a domed pavilion: eight squares, all exactly 2.24 squares from the middle).
   plan(HP)  -> the squares, heights, stairs, plots, ways.  build(R) -> everything that stands on them + the clouds. */
'use strict';
const C = 3.5, W = 84, H = 96, U = 1.75;
const r2 = v => Math.round(v * 100) / 100, gx = c => r2(-147 + c * C), gz = c => r2(-168 + c * C), mx = c => gx(c + 0.5), mz = c => gz(c + 0.5);

/* ══ THE SQUARES ══ letters: m = white stone, g = lawn, K = the cloud bank behind the Gate's wall (never walked), . = open sky */
const cell = [], hh = [], STAIRS = [], stairSq = new Set();
for (let y = 0; y < H; y++) { cell.push(new Array(W).fill('.')); hh.push(new Array(W).fill(0)); }
const area = (x0, y0, x1, y1, ch, l) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) { cell[y][x] = ch; hh[y][x] = l * U; } };
const blob = (cx, cy, rx, ry, ch, l, only) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1 && (!only || only.includes(cell[y][x]))) { cell[y][x] = ch; hh[y][x] = l * U; } };
/* a flight: inclusive squares, rising toward dir from level l0 to l1. air = floating steps, else a stairs-pack flight in white stone */
const stair = (x0, y0, x1, y1, dir, l0, l1, air) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { stairSq.add(x + ':' + y); cell[y][x] = 'm'; hh[y][x] = l0 * U; }
    STAIRS.push(Object.assign({ x0, y0, x1: x1 + 1, y1: y1 + 1, dir, h0: r2(l0 * U), h1: r2(l1 * U) }, air ? { float: true, puffs: false, gain: 1.7, smooth: Math.round((l1 - l0) * U / 0.22) } : { model: 'stone', key: 'calm_marble', side: 'calm_marble', gain: 2 })); };
(() => {
    /* THE STAIRWAY: four round islands, an arm to each way out, the long way east (a lookout over the Fall) */
    blob(6.5, 88.5, 5.6, 5.4, 'm', 2); area(6, 93, 7, 95, 'm', 2); area(0, 88, 2, 89, 'm', 2);
    blob(20.5, 89, 5.7, 5, 'm', 5); area(24, 89, 41, 90, 'm', 5);
    blob(22, 76.5, 6, 4.6, 'm', 8); area(27, 76, 28, 77, 'm', 8);
    blob(6.5, 76.5, 4.7, 4.9, 'm', 11); area(15, 75, 15, 77, 'm', 8);
    stair(11, 88, 14, 90, 'E', 2, 5, true); stair(19, 80, 21, 83, 'N', 5, 8, true); stair(11, 75, 14, 77, 'W', 8, 11, true);
    /* THE CLOUD BRIDGE: a switchback up to the Gate's landing */
    area(5, 69, 7, 72, 'm', 11); stair(5, 67, 7, 68, 'N', 11, 12, true); area(5, 64, 7, 66, 'm', 12); stair(8, 64, 9, 66, 'E', 12, 13, true);
    area(10, 60, 13, 66, 'm', 13); stair(8, 60, 9, 62, 'W', 13, 14, true); area(5, 55, 7, 62, 'm', 14);
    /* THE GATE: the landing, the wall of cloud, the way through; THE CLOUD PATH */
    area(0, 50, 45, 54, 'm', 14); area(0, 47, 43, 49, 'K', 14); area(21, 45, 28, 49, 'm', 14); area(44, 48, 47, 49, 'm', 14);
    area(23, 41, 26, 46, 'm', 14); area(27, 41, 36, 43, 'm', 14); area(34, 36, 36, 40, 'm', 14);
    /* THE CLOUD FIELDS: lawns, the Knoll (two levels up, west), the Sun's Dial on its rise, the marble way east, the small islands at its end */
    area(33, 24, 60, 35, 'g', 14); blob(26.5, 28.5, 6.9, 6.5, 'g', 16); blob(38, 30, 10.5, 8.4, 'g', 14); blob(54, 30, 9, 7.5, 'g', 14);
    blob(38, 30, 6.6, 6.6, 'm', 14); area(35, 27, 40, 32, 'm', 15); area(36, 26, 39, 33, 'm', 15); area(34, 28, 41, 31, 'm', 15);
    area(35, 27, 35, 27, 'm', 15); stair(36, 34, 39, 34, 'N', 14, 15); stair(36, 25, 39, 25, 'S', 14, 15); stair(28, 28, 30, 30, 'W', 14, 16);
    area(44, 29, 61, 31, 'm', 14); area(62, 25, 67, 27, 'm', 14); area(64, 24, 65, 35, 'm', 14); area(62, 29, 71, 30, 'm', 14); area(62, 32, 68, 34, 'm', 14); area(62, 28, 63, 31, 'm', 14);
    /* THE CITY PATH */
    area(44, 22, 46, 26, 'm', 14); stair(44, 20, 46, 21, 'N', 14, 15); area(44, 17, 46, 19, 'm', 15); stair(47, 17, 48, 19, 'E', 15, 16);
    /* THE CITY: the street (16 up) and the upper terrace (18 up), the grand stair's landing before the Tower */
    area(37, 9, 83, 16, 'm', 16); area(49, 17, 56, 19, 'm', 16); area(57, 17, 62, 18, 'm', 16); area(38, 1, 82, 8, 'm', 18); area(45, 0, 80, 0, 'm', 18); area(81, 1, 82, 1, '.', 0);
    area(56, 9, 64, 9, 'm', 18); stair(57, 10, 63, 11, 'N', 16, 18); stair(44, 9, 46, 11, 'N', 16, 18); stair(74, 9, 76, 11, 'N', 16, 18);
})();

const SHIFT = { Y: [3, 0], F: [2, 1], A: [0, 2], T: [0, 3] };
const PATHS = [['P00-05', 'The Cloud Bridge', 13], ['P01-03', 'The Cloud Path, west', 14], ['P02-03', 'The Cloud Path, middle', 14], ['P03-03', 'The Cloud Path, east', 14], ['P03-01', 'The City Path, west', 15], ['P04-01', 'The City Path, east', 16]];
const pid = (c, r) => 'P' + String(c).padStart(2, '0') + '-' + String(r).padStart(2, '0');
/* the ways out: the three links and the bay door (data.js DOOR_HQ.links / siteRooms.entry hold the same places; the tool checks them) */
const WAYS_AT = { link_heaven_olympus: { wall: 'free', sx: 4, sy: 92, face: 0 }, bay: { wall: 'free', sx: 60, sy: 18, face: 0 } };
exports.plan = HP => {
    const plots = HP.plots.map(p => ({ id: pid(+p.id.slice(1, 3) + SHIFT[p.d][0], +p.id.slice(4, 6) + SHIFT[p.d][1]), name: p.name, d: p.d, level: p.level, what: p.what })).concat(PATHS.map(q => ({ id: q[0], name: q[1], d: 'R', level: q[2], what: 'the way up' })));
    const mask = []; for (let r = 0; r < 8; r++) { let m = ''; for (let c = 0; c < 7; c++) m += plots.some(p => p.id === pid(c, r)) ? '#' : '.'; mask.push(m); }
    const ways = HP.ways.map(w => WAYS_AT[w.id] ? Object.assign({ id: w.id, kind: w.kind, name: w.name }, WAYS_AT[w.id]) : w.wall === 's' ? Object.assign({}, w, { sx: 7 }) : w.wall === 'w' ? Object.assign({}, w, { sy: 89 }) : (() => { throw new Error('heaven: way ' + w.id + ' has no place'); })());
    return Object.assign({}, HP, { cols: 7, rows: 8, plots, mask, ways, stairs: STAIRS, bridges: [], climbs: [], cells: cell.map(r => r.join('')), heights: hh.map(r => r.map(v => Math.round(v * 100)).join(',')) });
};
exports.spawn = [6, 89];

/* ══ THE DRAWN PIECES ══ */
const PL = 'urban:PlasterWallPainted1a', MB = 'calm_marble', GD = 'gold', WHT = 0xffffff, CRM = 0xfff1d8, ROSE = 0xf6d9c4, LAP = 0x3f74c8, SKY = 0x86aee8, PANE = 0x4f78c0;
const wh = x => Object.assign({ glow: 0.42 }, x || {}), gd = x => Object.assign({ glow: 0.3, gain: 1.5 }, x || {}), bl = (g, x) => Object.assign({ glow: g }, x || {});
/* a parts list. White sheets are mid-grey pictures under the city's building tint: `gain` lifts them to white without touching the picture */
function parts() {
    const P = [], add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null && tint !== WHT) o.tint = tint; if (x) Object.assign(o, x); if (!o.gain) { if (key === PL) o.gain = 2.35; if (key === MB) o.gain = 2; } P.push(o); return o; }, p = (x, y, z) => [r2(x), r2(y), r2(z)];
    const A = { P,
        box: (x, y, z, w, h, d, k, t, o) => add({ s: 'box', p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, k, t, o), cyl: (x, y, z, r, h, k, t, o) => add({ s: 'cyl', p: p(x, y, z), r: r2(r), h: r2(h) }, k, t, o),
        dome: (x, y, z, r, h, k, t, o) => add({ s: 'dome', p: p(x, y, z), r: r2(r), h: r2(h) }, k, t, o), roof: (f, x, y, z, w, h, d, k, t, o) => add({ s: 'roof', form: f, p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, k, t, o),
        quad: (x, y, z, w, h, k, t, o) => add({ s: 'quad', p: p(x, y, z), size: [r2(w), r2(h)] }, k, t, o), arch: (x, y, z, w, h, d, hole, k, t, o) => add({ s: 'archw', p: p(x, y, z), size: [r2(w), r2(h), r2(d)], hole }, k, t, o),
        sign: (w, x, y, z, ww, h, fg, bg, o) => P.push(Object.assign({ s: 'quad', p: p(x, y, z), size: [ww, h], key: 'txt:' + w + '|' + fg + '|' + bg + '|' + r2(ww / h) + '||serif', uv: 'fit', kind: 'wall' }, o || {})),
        /* the last n parts again and again round a circle: fn draws one at the ring's place */
        ring: (n, r, a0, fn) => { const k = P.length; fn(); for (let i = k; i < P.length; i++) P[i].ring = { n, r: r2(r), a0 }; } };
    return A;
}
/* equal parts in a straight, even run become one row with n + step: a third of the text */
function pack(P) {
    const G = new Map(), out = []; P.forEach(o => { const k = JSON.stringify(Object.assign({}, o, { p: 0 })); if (!G.has(k)) G.set(k, []); G.get(k).push(o); });
    G.forEach(L => { let left = L.slice(); const key = p => p.map(v => Math.round(v * 20)).join(), dropAt = p => { const k = key(p), i = left.findIndex(o => key(o.p) === k); if (i >= 0) left.splice(i, 1); };
        while (left.length) { const a = left[0], has = new Set(left.map(o => key(o.p))); let best = null;
            for (let j = 1; j < Math.min(left.length, 60); j++) { const s = a.p.map((v, i) => left[j].p[i] - v); let n = 2; while (n < 190 && has.has(key(a.p.map((v, i) => v + s[i] * n)))) n++; if (!best || n > best.n) best = { n, s }; }
            if (best && best.n >= 3) { const last = a.p.map((v, i) => v + best.s[i] * (best.n - 1)); for (let k = 0; k < best.n; k++) dropAt(a.p.map((v, i) => v + best.s[i] * k)); if (left[0] === a) left.shift(); void last; out.push(Object.assign({}, a, { n: best.n, step: best.s.map(v => Math.round(v * 1000) / 1000) })); }
            else { out.push(a); left.shift(); } } });
    return out;
}
exports.pack = pack;
const col = (a, x, y, z, r, h) => { a.cyl(x, y, z, r * 1.45, 0.35, MB, WHT, wh({ seg: 12 })); a.cyl(x, y + 0.35, z, r, h - 1.1, PL, WHT, wh({ r2: r2(r * 0.86), seg: 12, cap: false })); a.cyl(x, y + h - 0.75, z, r * 0.9, 0.4, GD, null, gd({ r2: r2(r * 1.35), seg: 12 })); a.box(x, y + h - 0.35, z, r * 2.9, 0.35, r * 2.9, MB, WHT, wh({ under: true })); };
const dome = (a, x, y, z, r, h, k, two) => { const o = k === 'l' ? [PL, LAP, bl(0.5, { seg: 24, rings: 8 })] : [GD, null, gd({ seg: 24, rings: 8 })]; if (two) o[2].ds = true;
    a.cyl(x, y, z, r * 1.08, 0.5, GD, null, gd(two ? { seg: 24, ri: r2(r * 0.96) } : { seg: 24 })); a.dome(x, y + 0.5, z, r, h, ...o); a.cyl(x, y + 0.4 + h, z, r * 0.16, r * 0.5, PL, WHT, wh({ seg: 10 })); a.cyl(x, y + 0.4 + h + r * 0.5, z, r * 0.2, r * 0.9, GD, null, gd({ r2: 0, seg: 10 })); };
/* a slim tower on one square or 2 x 2 */
const spire = (a, x, y, z, r, h, k) => { a.box(x, y, z, r * 2.3, h * 0.16, r * 2.3, PL, WHT, wh()); a.box(x, y + h * 0.16, z, r * 2.45, 0.4, r * 2.45, GD, null, gd()); a.cyl(x, y + h * 0.16, z, r, h * 0.5, PL, WHT, wh({ r2: r2(r * 0.92), seg: 16 })); a.cyl(x, y + h * 0.66, z, r * 1.2, 0.45, GD, null, gd({ seg: 16 }));
    a.ring(8, r * 0.85, 0, () => a.cyl(x, y + h * 0.66 + 0.4, z, r * 0.13, h * 0.13, PL, WHT, wh({ seg: 6, cap: false }))); a.cyl(x, y + h * 0.66 + 0.4, z, r * 0.45, h * 0.13, PL, LAP, bl(0.6, { seg: 10 })); a.cyl(x, y + h * 0.79 + 0.4, z, r * 1.12, 0.4, MB, WHT, wh({ seg: 16 })); dome(a, x, y + h * 0.79 + 0.8, z, r * 0.95, r * 1.1, k);
    for (let f = 0; f < 3; f++) a.ring(4, r * 0.97, 0, () => a.box(x, y + h * (0.24 + f * 0.14), z, r * 0.42, h * 0.07, 0.16, PL, LAP, bl(0.6))); };
const isW = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cell[y][x] !== '.';

exports.build = R => {
    const look = (id, x, z, rot, y, fn, o) => { const a = parts(); fn(a); R.ARCH.push(Object.assign({ k: 'arch', id: 'hv:' + id, x: r2(x), z: r2(z), rot: rot || 0, y: r2(y), cast: true, parts: pack(a.P) }, o || {})); };
    /* whole squares nobody walks: one unseen wall as thick as the block, so a square is free or taken, never half */
    const block = (x, y, w, d, l, h) => { const X0 = gx(x), X1 = gx(x + w), Z0 = gz(y), Z1 = gz(y + d), t = Math.min(w, d) * C - 0.3;
        if (w >= d) R.wall(X0 + 0.15, (Z0 + Z1) / 2, X1 - 0.15, (Z0 + Z1) / 2, l * U, h, { t: r2(t) }); else R.wall((X0 + X1) / 2, Z0 + 0.15, (X0 + X1) / 2, Z1 - 0.15, l * U, h, { t: r2(t) });
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) R.take(x + i, y + j); };
    const solid = (id, x, y, w, d, l, h, fn) => { block(x, y, w, d, l, h); look(id, gx(x + w / 2), gz(y + d / 2), 0, l * U, fn); };
    /* a hall you walk into: a hollow texbuilding inset 0.35 m in its squares + the look */
    const hall = (id, x, y, w, d, o, fn, inset, inside) => { const s = inset || 0.7; R.building(id, [x, y, x + w, y + d, 'S'], o.h, Object.assign({ w: r2(w * C - s), d: r2(d * C - s), doorLx: 0, doorW: 1.9, leafDouble: true }, o.row || {}), () => {}); R.ARCH.pop(); look(id, gx(x + w / 2), gz(y + d / 2), 0, hh[y][x], fn); if (inside) look(id + ':inside', gx(x + w / 2), gz(y + d / 2), 0, hh[y][x], inside, { solid: false, cast: false });   // (a lining is a look: a thing by the wall stands on the floor, not on its foot rail)
        const B = R.BUILT[id]; if (o.h < 10) R.put(B, 'crystal_chandelier', 0, 0, { y: r2(hh[y][x] + o.h - (o.h > 5 ? 1.9 : 1.35)), h: o.h > 5 ? 1.4 : 0.85, noBlock: true, light: { color: 0xffe4b8, intensity: 0.95, dist: 12, y: 0.2 } });
        return { B, put: (key, lx, lz, q) => R.put(B, key, lx, lz, Object.assign(/^cnd_stick/.test(key) ? {} : { noSeat: true, floor: true }, q)) }; };

    /* the inside of a hall: white walls with a blue foot and a gold line, a lit ceiling. w, d = the hollow box, h = its height */
    const lining = (a, w, d, h, tint, floor) => { a.quad(0, 0.05, 0, w - 0.7, d - 0.7, floor, WHT, bl(0.3, { flat: true, gain: floor === 'carpet_4' ? 1.9 : 1.8 })); const t = 0.06, X = w / 2 - 0.42, Z = d / 2 - 0.42, y1 = 1.3, lit = g => bl(g, { solid: false }), wall = (x, z, sx, sz) => {
            a.box(x, 0, z, sx, y1, sz, PL, SKY, lit(0.5)); a.box(x, y1, z, sx * 1.02, 0.14, sz * 1.02, GD, null, lit(0.6)); a.box(x, y1 + 0.14, z, sx, h - y1 - 0.75, sz, PL, tint, lit(0.62)); a.box(x, h - 0.61, z, sx * 1.02, 0.22, sz * 1.02, GD, null, lit(0.6)); };
        wall(0, -Z, 2 * X, t); wall(-X, 0, t, 2 * Z); wall(X, 0, t, 2 * Z); const s = X - 1.15; for (const e of [-1, 1]) wall(e * (1.15 + s / 2), Z, s, t); if (h > 3.4) a.box(0, 2.6, Z, 2.3, h - 3, t, PL, tint, lit(0.62));
        a.box(0, h - 0.38, 0, 2 * X, 0.06, 2 * Z, PL, 0xdfeaff, bl(0.8, { under: true, solid: false })); const nx = Math.max(1, Math.round(w / 7)), nz = Math.max(1, Math.round(d / 7)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (i + 0.5 - nx / 2) * 2 * X / nx, z = (j + 0.5 - nz / 2) * 2 * Z / nz; a.box(x, h - 0.46, z, 1.9, 0.08, 1.9, GD, null, bl(0.8, { under: true, solid: false })); a.box(x, h - 0.5, z, 1.5, 0.06, 1.5, PL, 0xfff0c8, bl(1, { under: true, solid: false })); } };

    /* ── THE HOUSES: w x d squares, the front south; an arcade of blue panes below, round windows above, a portal round the door ── */
    const house = (a, nw, nd, st, rk, tint, o) => { o = o || {}; const w = nw * C, d = nd * C, fh = 4.4, h = st * fh + 0.6;
        a.box(0, 0, 0, w - 0.6, h, d - 0.6, PL, tint, wh({ top: false, faces: 'blr' })); a.quad(0, 0, d / 2 - 0.3, w - 0.6, h, PL, tint, wh({ hole: [0, 1.9, 2.2] }));
        for (let i = 0; i < nw; i++) { const x = -w / 2 + C * (i + 0.5);
            if (Math.abs(x) > 1.8) { a.arch(x, 0, d / 2 - 0.3, C, fh + 0.15, 0.6, [2.2, 2.5], PL, tint, wh({ rim: [0.22, 0.1], keyRim: GD, keyIn: PL, tintIn: 0x9db8e6, seg: 10 })); a.quad(x, 0.4, d / 2 - 0.27, 2.3, 3.4, PL, PANE, bl(0.45)); a.box(x, 0, d / 2 - 0.18, 2.3, 0.45, 0.3, MB, WHT, wh()); }
            for (let f = 1; f < st; f++) { a.arch(x, f * fh + 0.6, d / 2 - 0.3, C, fh - 0.5, 0.5, [1.3, 1.9], PL, tint, wh({ rim: [0.18, 0.1], keyRim: GD, seg: 8 })); a.quad(x, f * fh + 0.7, d / 2 - 0.27, 1.4, 2.8, PL, SKY, bl(0.7)); a.box(x, f * fh + 0.62, d / 2 + 0.12, 1.8, 0.7, 0.35, MB, WHT, wh()); } }
        for (const s of [-1, 1]) { col(a, s * 1.45, 0, d / 2 - 0.05, 0.2, 3.3); } a.box(0, 3.3, d / 2 - 0.05, 3.5, 0.35, 0.7, GD, null, gd({ under: true })); a.roof('gable', 0, 3.65, d / 2 - 0.05, 3.5, 0.8, 0.6, PL, tint, wh({ keyEnd: PL })); a.box(0, 2.3, d / 2 - 0.26, 2.3, 0.7, 0.06, PL, 0xffe2a0, bl(0.9));
        for (const sd of [-1, 1]) for (let j = 0; j < nd; j++) for (let f = 0; f < st; f++) { const z = -d / 2 + C * (j + 0.5); a.box(sd * (w / 2 - 0.28), f * fh + 1.1, z, 0.12, 2.5, 1.25, PL, f ? SKY : PANE, bl(0.6)); a.box(sd * (w / 2 - 0.25), f * fh + 3.6, z, 0.3, 0.25, 1.7, GD, null, gd()); a.box(sd * (w / 2 - 0.25), f * fh + 0.85, z, 0.4, 0.25, 1.7, MB, WHT, wh()); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * (w / 2 - 0.35), 0, sz * (d / 2 - 0.35), 0.7, h, 0.7, PL, CRM, wh());
        a.box(0, st * fh + 0.15, 0, w + 0.25, 0.4, d + 0.25, GD, WHT, gd({ under: true })); for (let f = 1; f < st; f++) for (const e of [-1, 1]) { a.box(0, f * fh + 0.15, e * (d / 2 - 0.09), w + 0.25, 0.4, 0.43, MB, WHT, wh({ under: true })); a.box(e * (w / 2 - 0.09), f * fh + 0.15, 0, 0.43, 0.4, d - 0.6, MB, WHT, wh({ under: true })); }
        const y = st * fh + 0.55;
        if (rk === 'barrel') a.roof('barrel', 0, y, 0, w - 0.3, d * 0.36, d - 0.3, PL, LAP, bl(0.45, { keyEnd: PL, tintEnd: tint, seg: 12 }));
        else if (rk === 'hip') a.roof('hip', 0, y, 0, w, d * 0.32, d, GD, null, gd());
        else if (rk === 'dome') { a.cyl(0, y, 0, Math.min(w, d) * 0.36, 2.2, PL, tint, wh({ seg: 20 })); dome(a, 0, y + 2.2, 0, Math.min(w, d) * 0.36, Math.min(w, d) * 0.32, o.dk); }
        else { for (let i = 0; i <= nw * 2; i++) a.box(-w / 2 + i * C / 2, y, d / 2 - 0.2, 0.25, 0.9, 0.25, MB, WHT, wh()); a.box(0, y + 0.9, d / 2 - 0.2, w, 0.22, 0.4, MB, WHT, wh()); a.quad(0, y + 0.05, 0, w - 0.8, d - 0.8, 'grass_2', WHT, bl(0.2, { flat: true, gain: 1.7 })); } };
    const H1 = (id, x, y, w, d, st, rk, tint, floor, tall, o) => hall(id, x, y, w, d, { h: 7, row: { floorIn: floor, keyIn: MB } }, a => house(a, w, d, st, rk, tint, o), null, a => lining(a, w * C - 0.7, d * C - 0.7, 7, tint, floor));
    const nb = o => Object.assign({ noBlock: true }, o || {});
    let q;
    /* the upper terrace */
    q = H1('chapel', 51, 1, 4, 4, 4, 'dome', WHT, 'marble', true).put; q('stone_altar', 0, -5.2, { face: 180 }); [-5.2, 5.2].forEach(x => { q('decor_organ_pipe_white', x, -6, { face: 180 }); q('cnd_floor_brass', x * 0.42, -5.4); }); [-1.75, 1.75].forEach(z => [-5.2, 5.2].forEach(x => q('church_pew', x, z, { face: 0 }))); 0;
    q = H1('garden', 66, 1, 4, 4, 4, 'dome', ROSE, 'marble', true, { dk: 'l' }).put; q('bird_bath', 0, -1.75); [[-5.25, -5.25], [5.25, -5.25], [-5.25, 1.75], [5.25, 1.75]].forEach(p => q('rose_bed', p[0], p[1])); [[-5.6, -1.75], [5.6, -1.75], [-1.75, -5.8], [1.75, -5.8]].forEach(p => q('potted_plant', p[0], p[1])); q('iron_garden_bench', -5.8, 5.2, { face: 90 }); q('iron_garden_bench', 5.8, 5.2, { face: 270 });
    q = H1('stars', 41, 1, 4, 3, 3, 'barrel', CRM, 'carpet_4').put; q('brass_telescope', -5.25, -3.5, { face: 45 }); q('brass_orrery', 0, -3.6, nb()); q('round_desk', 0, -3.5); q('globe_lamp', 5.25, -3.5); q('west_bookcase', 5.6, 0, { face: 270 }); q('exec_desk', -5.25, 0.2, { face: 90 });
    q = H1('baths', 77, 1, 4, 3, 3, 'hip', WHT, 'marble').put; q('hot_tub', -3.5, -3.4); q('hot_tub', 3.5, -3.4); q('greek_couch', -5.6, 1.2, { face: 90 }); q('greek_couch', 5.6, 1.2, { face: 270 }); q('potted_plant', 0, -4.4);
    /* the street */
    q = H1('music', 38, 9, 4, 2, 2, 'garden', WHT, 'wood_planks').put; q('decor_piano', -5.25, -1.75, { face: 180 }); q('instrument_harp', -1.75, -1.9); q('instrument_cello', 1.75, -2, { face: 180 }); q('instrument_drum', 5.25, -1.75); q('instrument_violin', 2.6, -2.2, nb());
    q = H1('library', 49, 9, 4, 3, 3, 'hip', CRM, 'carpet_4').put; [-5.25, -1.75, 1.75, 5.25].forEach(x => q('west_bookcase', x, -4.05, { face: 180 })); q('west_bookcase', -5.9, -1.2, { face: 90 }); q('west_bookcase', 5.9, -1.2, { face: 270 }); q('chesterfield_sofa', -5.2, 1.6, { face: 90 }); q('globe_lamp', 5.4, 1.8);
    q = H1('tea', 54, 9, 2, 2, 2, 'garden', ROSE, 'wood_planks').put; q('tulip_table', -1.75, -1.75); q('potted_plant', 1.9, -2);
    q = H1('guest', 65, 9, 2, 2, 2, 'garden', WHT, 'carpet_4').put; q('royal_bed', -1.75, -1.75, { face: 180 }); q('globe_lamp', 2, -2.2);
    q = H1('dining', 68, 9, 4, 3, 3, 'barrel', ROSE, 'wood_planks').put; [[-4, -2.6], [4, -2.6]].forEach(p => { q('psx_dinner_table_1', p[0], p[1]); [-1.5, 1.5].forEach(s => q('psx_chair_mp_1', p[0], p[1] + s, nb({ face: s < 0 ? 0 : 180 }))); }); q('cnd_stick_brass', -4, -2.6, nb({ y: 16 * U + 0.86 })); q('cnd_stick_brass', 4, -2.6, nb({ y: 16 * U + 0.86 })); q('potted_plant', 0, -4.2);
    q = H1('gallery', 78, 9, 4, 2, 2, 'dome', WHT, 'marble').put; [['painting_landscape', -4.6], ['painting_portrait', 0], ['painting_seascape', 4.6]].forEach(p => q(p[0], p[1], -2.62, nb({ y: 16 * U + 1.7, face: 180 }))); q('marble_bust', -2.4, -1.75, { face: 180 }); q('marble_bust', 2.4, -1.75, { face: 180 });
    /* THE PAVILIONS: a dome on eight columns, open all round. (2,1) (1,2) ... are all 2.236 squares out: a true circle on whole squares */
    const pavilion = (id, cx, cy, k) => { const sq = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [-1, 2], [1, -2], [-1, -2]], y = 18 * U; sq.forEach(s => block(cx + s[0], cy + s[1], 1, 1, 18, 7));
        look(id, mx(cx), mz(cy), 0, y, a => { const r = Math.hypot(2, 1) * C; sq.forEach(s => col(a, s[0] * C, 0, s[1] * C, 0.6, 8)); a.cyl(0, 0.03, 0, 6.2, 0.03, GD, null, gd({ ri: 5.9, seg: 32 })); a.cyl(0, 8, 0, r + 0.85, 1.2, PL, WHT, wh({ ri: r2(r - 0.85), seg: 36 })); a.cyl(0, 9.2, 0, r + 1.05, 0.4, GD, null, gd({ ri: r2(r - 0.9), seg: 36 }));
            a.cyl(0, 9.6, 0, r * 0.94, 2.2, PL, WHT, wh({ ri: r2(r * 0.86), seg: 28 })); a.ring(12, r * 0.94, 0, () => a.box(0, 9.9, 0, 0.9, 1.5, 0.12, PL, LAP, bl(0.6))); dome(a, 0, 11.8, 0, r * 0.94, r * 0.86, k, true); }); };
    pavilion('pavW', 48, 4, 'g'); pavilion('pavE', 73, 4, 'l'); R.P('angel_statue', 48, 4, { statue: 0xffffff, gain: 2.4,  face: 180, h: 4 }); R.P('instrument_harp', 73, 4, { face: 180 });
    /* the slim towers */
    [[39, 1, 34, 2], [39, 6, 20, 1], [52, 6, 26, 1, 'l'], [68, 6, 26, 1], [81, 2, 38, 2, 'l'], [80, 6, 22, 1], [45, 0, 30, 1, 'l'], [75, 0, 34, 1]].forEach((t, i) => solid('sp' + i, t[0], t[1], t[3], t[3], 18, t[2], a => spire(a, 0, 0, 0, t[3] === 2 ? 2.7 : 1.45, t[2], t[4])));
    [[38, 15, 24], [82, 15, 28, 'l'], [82, 12, 18]].forEach((t, i) => solid('ss' + i, t[0], t[1], 1, 1, 16, t[2], a => spire(a, 0, 0, 0, 1.45, t[2], t[3])));
    /* the terrace's face to the street: a blind arcade */
    [[42, 44, 9], [47, 49, 9], [53, 54, 9], [56, 57, 10], [64, 65, 10], [67, 68, 9], [72, 74, 9], [77, 78, 9]].forEach(t => { const n = t[1] - t[0]; look('arc' + t[0], gx((t[0] + t[1]) / 2), gz(t[2]), 0, 16 * U, a => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * C; a.arch(x, 0, 0.14, C, 3.4, 0.3, [2.3, 1.5], PL, CRM, wh({ rim: [0.2, 0.08], keyRim: GD, seg: 8, top: true })); a.quad(x, 0, 0.04, 2.5, 3, PL, SKY, bl(0.45)); } }); });
    /* THE CITY'S ARCH across the way in: a pier a square, three squares open */
    [16, 20].forEach(y => block(49, y === 20 ? 19 : y, 1, 1, 16, 16));
    look('cityarch', mx(49), gz(18), 0, 16 * U, a => { const w = 4 * C; a.arch(0, 0, 0, w, 13.5, 3.2, [7, 6.5], PL, WHT, wh({ ry: 90, rim: [0.5, 0.2], keyRim: GD, seg: 18, top: true, ends: true, faces: 'fb' })); for (const z of [-1, 1]) for (const x of [-1, 1]) col(a, x * 1.45, 0, z * 5.25, 0.28, 11.5); a.box(0, 13.5, 0, 3.7, 0.8, w + 0.6, GD, null, gd({ under: true })); a.box(0, 14.3, 0, 3, 2.2, w - 1.4, PL, WHT, wh()); a.box(0, 16.5, 0, 3.4, 0.5, w - 0.8, GD, null, gd()); for (const z of [-1, 1]) dome(a, 0, 17, z * 4.4, 1.3, 1.4); });
    /* the fountain: 3 x 3 squares */
    solid('fount', 59, 13, 3, 3, 16, 1.4, a => { a.cyl(0, 0, 0, 5, 0.8, MB, WHT, wh({ ri: 4.4, seg: 32 })); a.cyl(0, 0.1, 0, 4.4, 0.42, 'water', 0xbfe6ff, bl(0.5, { seg: 32 })); a.cyl(0, 0, 0, 0.6, 2.4, PL, WHT, wh({ seg: 12 })); const lip = (y, r, k) => { a.dome(0, y - 0.55, 0, 0.6, 0.6, MB, WHT, wh({ seg: 16 })); a.cyl(0, y, 0, r, 0.35, k, k === GD ? null : WHT, k === GD ? gd({ seg: 28 }) : wh({ seg: 28 })); a.quad(0, y - 0.01, 0, 0.1, 0.1, MB, WHT, wh({ flat: true })); for (let i = 1; i <= 4; i++) a.cyl(0, y - 0.12 * i, 0, r * (1 - i * 0.2), 0.12, k, k === GD ? null : WHT, k === GD ? gd({ seg: 24, glow: 0.8 }) : wh({ seg: 24, glow: 0.8 })); }; lip(2.7, 2.4, MB); a.cyl(0, 3, 0, 0.35, 1.8, PL, WHT, wh({ seg: 10 })); lip(4.9, 1.3, GD); a.dome(0, 5.2, 0, 0.6, 0.9, GD, null, gd({ seg: 12 })); });

    /* ══ THE TOWER OF ROOM 777: 9 x 9 squares, 107 m, the landmark. The hall inside is Room 777's, its things kept ══ */
    { const TX = gx(60.5), TZ = gz(4.5), B = 9 * C;
        q = hall('room777', 56, 0, 9, 9, { h: 10.5, row: { floorIn: 'carpet_4', keyIn: MB } }, a => {
            a.box(0, 0, 0, B - 2.9, 12.6, B - 2.9, PL, WHT, wh({ top: false, faces: 'blr' })); a.quad(0, 0, B / 2 - 1.45, B - 2.9, 12.6, PL, WHT, wh({ hole: [0, 1.9, 2.2] }));
            for (const [ry, sx, sz] of [[0, 0, 1], [90, 1, 0], [180, 0, -1], [270, -1, 0]]) for (let i = -3; i <= 3; i++) { const f = B / 2 - 0.9, px = sz ? i * C * 1.13 * sz : sx * f, pz = sz ? sz * f : -i * C * 1.13 * sx, big = i === 0, door = big && sz === 1, g = f - 0.5;
                a.arch(px, 0, pz, C * 1.13, 12.6, 1.1, [big ? 3 : 2.5, big ? 7 : 6.4], PL, WHT, wh({ ry, rim: [0.28, 0.14], keyRim: GD, seg: 12 })); if (!door) a.quad(sz ? px : sx * g, 0.5, sz ? sz * g : pz, 2.9, 9.4, PL, big ? 0xffd98a : 0x6f97dc, bl(big ? 0.9 : 0.55, { ry })); else a.quad(0, 2.3, g, 2.9, 7.4, PL, 0xffd98a, bl(0.9)); }
            a.box(0, 2.25, B / 2 - 1.2, 3, 0.25, 0.5, GD, null, gd({ under: true }));
            a.box(0, 12.6, 0, B + 0.4, 0.9, B + 0.4, GD, null, gd({ under: true })); a.box(0, 13.5, 0, B - 0.6, 0.5, B - 0.6, MB, WHT, wh());
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (B / 2 - 3), z = sz * (B / 2 - 3); a.cyl(x, 14, z, 2.5, 24, PL, WHT, wh({ r2: 2.2, seg: 16 })); for (let f = 0; f < 4; f++) { a.cyl(x, 17 + f * 5.4, z, 2.62, 0.35, GD, null, gd({ seg: 16 })); a.ring(8, 2.32, 0, () => a.box(x, 18 + f * 5.4, z, 0.9, 2.8, 0.5, PL, LAP, bl(0.65))); } dome(a, x, 38, z, 2.5, 3.2); }
            const tier = (y, r, h, n, win) => { a.cyl(0, y, 0, r, h, PL, WHT, wh({ r2: r2(r * 0.965), seg: 36 })); a.ring(n, r + 0.02, 0, () => a.box(0, y, 0, 1, h, 1, PL, CRM, wh())); const fl = Math.floor((h - 1.5) / 4.6);
                for (let f = 0; f < fl; f++) a.ring(n, r - 0.12, r2(180 / n), () => a.box(0, y + 1.2 + f * 4.6, 0, win, 3.3, 0.7, PL, f % 3 === 1 ? 0xffe2a0 : 0x5d8be0, bl(f % 3 === 1 ? 0.95 : 0.6)));
                a.cyl(0, y + h, 0, r + 1.1, 0.9, GD, null, gd({ seg: 36 })); a.cyl(0, y + h + 0.9, 0, r + 0.5, 0.4, MB, WHT, wh({ seg: 36 })); };
            tier(14, 12.2, 25, 24, 1.7);
            a.ring(16, 10.9, 0, () => col(a, 0, 40.3, 0, 0.5, 7)); a.cyl(0, 40.3, 0, 8.6, 7, PL, LAP, bl(0.5, { seg: 30 })); a.cyl(0, 47.3, 0, 12.1, 1, PL, WHT, wh({ seg: 36 })); a.cyl(0, 48.3, 0, 12.3, 0.4, GD, null, gd({ seg: 36 }));
            tier(48.7, 9, 20, 18, 1.5);
            a.ring(12, 7.9, 0, () => col(a, 0, 70, 0, 0.42, 6)); a.cyl(0, 70, 0, 5.8, 6, PL, 0xffe2a0, bl(0.95, { seg: 24 })); a.cyl(0, 76, 0, 8.9, 0.9, PL, WHT, wh({ seg: 32 }));
            a.cyl(0, 76.9, 0, 8.6, 0.6, GD, null, gd({ seg: 32 })); a.dome(0, 77.5, 0, 8.2, 9.5, GD, null, gd({ seg: 32, rings: 10 }));
            a.ring(8, 1.9, 0, () => a.cyl(0, 86.6, 0, 0.24, 4, PL, WHT, wh({ seg: 6 }))); a.cyl(0, 86.6, 0, 1.2, 4, PL, 0xffe2a0, bl(0.95, { seg: 10 })); a.cyl(0, 90.6, 0, 2.6, 0.5, GD, null, gd({ seg: 16 })); a.dome(0, 91, 0, 2.2, 2.6, GD, null, gd({ seg: 16 })); a.cyl(0, 93.4, 0, 0.7, 13, GD, null, gd({ r2: 0, seg: 8 }));
            a.sign('777', 0, 14.2, 13.2, 13, 8.4, '#fff3c4', '#b8862a', { glow: 0.9 });
        }, 3, a => {
            lining(a, B - 3, B - 3, 10.5, WHT, 'calm_marble');
            a.quad(0, 0.07, 1, 5.2, B - 8, 'carpet_4', WHT, bl(0.35, { flat: true, gain: 1.9 })); for (const e of [-1, 1]) a.quad(e * 2.75, 0.08, 1, 0.3, B - 8, GD, null, gd({ flat: true }));
            for (const e of [-1, 1]) for (const z of [-7, 0, 7]) col(a, e * 7, 0, z, 0.6, 10.1);
            for (let i = -3; i <= 3; i++) { a.box(i * 3.9, 1.7, -(B - 3) / 2 + 0.5, 2.2, 6.6, 0.06, PL, i ? SKY : 0xffe2a0, bl(0.85, { solid: false })); for (const e of [-1, 1]) a.box(e * ((B - 3) / 2 - 0.5), 1.7, i * 3.9, 0.06, 6.6, 2.2, PL, SKY, bl(0.85, { solid: false })); }
        }).put;
        for (const e of [-2, 2]) for (const f of [-2, 0, 2]) block(60 + e, 4 + f, 1, 1, 18, 7);
        q('concierge_podium', 0, -8, { face: 180 }); q('crystal_chandelier', 0, -1, { y: 18 * U + 6.5, h: 2.4, light: { color: 0xffe4b8, intensity: 0.95, dist: 18, y: 0.2 } }); q('iron_garden_bench', -11, 4, { face: 90 }); q('iron_garden_bench', 11, 4, { face: 270 });
        look('halo', TX, TZ, 0, 18 * U + 99, a => { const lit = x => Object.assign({ glow: 1, gain: 2.2 }, x); a.cyl(0, 0, 0, 21, 1.1, GD, 0xfff0b8, lit({ ri: 18.6, seg: 64 })); a.cyl(0, 0.35, 0, 18.2, 0.4, GD, 0xfff0b8, lit({ ri: 17.7, seg: 64 })); a.ring(12, 23, 0, () => a.box(0, 0.3, 0, 0.35, 0.5, 3.4, GD, 0xfff0b8, lit())); a.ring(12, 23, 15, () => a.box(0, 0.3, 0, 0.35, 0.5, 2, GD, 0xfff0b8, lit())); }, { cast: false, solid: false }); }

    /* ══ THE GATE: one arch, four squares open between two piers a square wide, the golden leaves standing open, a tower of 4 x 3 squares each side ══ */
    block(22, 47, 1, 3, 14, 20); block(27, 47, 1, 3, 14, 20);
    look('gate', gx(25), gz(48.5), 0, 14 * U, a => { const w = 6 * C; a.arch(0, 0, 0, w, 27, 5.6, [14, 10.5], PL, WHT, wh({ rim: [0.9, 0.35], keyRim: GD, seg: 22, top: true, ends: true, faces: 'fb' })); for (const s of [-1, 1]) for (const z of [-3.6, 3.6]) col(a, s * 8.75, 0, z, 1, 20);
        a.box(0, 20, 0, w + 1, 1.2, 9, MB, WHT, wh({ under: true })); a.box(0, 21.2, 0, w + 1.4, 0.6, 9.4, GD, null, gd({ under: true })); a.box(0, 27, 0, w + 0.8, 0.9, 6.6, GD, null, gd({ under: true })); a.roof('gable', 0, 27.9, 0, w + 0.4, 4.6, 6.2, PL, WHT, wh({ keyEnd: PL }));
        for (const s of [-1, 1]) { const x = s * 7.1; for (let i = 0; i < 9; i++) a.box(x, 0, 3 + i * 0.62, 0.16, 10.2 + 3.4 - Math.sin(i / 8 * Math.PI / 2) * 3.4, 0.16, GD, null, gd()); for (const y of [0.4, 4.5, 8.6]) a.box(x, y, 5.5, 0.2, 0.3, 5.4, GD, null, gd()); } });
    [['gtW', 18], ['gtE', 28]].forEach(t => solid(t[0], t[1], 47, 4, 3, 14, 40, a => { a.box(0, 0, 0, 13.4, 14, 10, PL, WHT, wh()); a.box(0, 14, 0, 13.9, 0.7, 10.4, GD, null, gd({ under: true })); spire(a, 0, 14.7, 0, 4, 30); for (const i of [-1.5, -0.5, 0.5, 1.5]) for (const s of [-1, 1]) { a.box(i * 4.2, 0.4, s * 5.05, 0.9, 12.6, 0.5, PL, CRM, wh()); a.box(i * 4.2, 13, s * 5.1, 1.3, 0.6, 0.8, GD, null, gd()); }
        for (let i = -1; i <= 1; i++) for (const s of [0, 180]) { const z = s ? -1 : 1; a.arch(i * 4.2, 0, z * 5.02, 3.8, 11.4, 0.4, [2.2, 6.9], PL, WHT, wh({ ry: s, rim: [0.22, 0.12], keyRim: GD })); a.quad(i * 4.2, 1, z * 5.04, 2.3, 8, PL, PANE, bl(0.6, { ry: s })); for (let k = 1; k < 4; k++) a.box(i * 4.2, 0.8 + k * 2.1, z * 5.1, 2.2, 0.12, 0.1, GD, null, gd()); a.box(i * 4.2, 1, z * 5.1, 0.12, 7.8, 0.1, GD, null, gd()); } }));
    [[0, 18], [32, 44]].forEach(t => { block(t[0], 47, t[1] - t[0], 3, 14, 9); const n = t[1] - t[0]; look('gw' + t[0], gx((t[0] + t[1]) / 2), gz(49), 0, 14 * U, a => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * C; a.arch(x, 0, 2.6, C, 7.6, 1.4, [2.4, 4.3], PL, WHT, wh({ rim: [0.22, 0.12], keyRim: GD, seg: 10, top: true })); a.quad(x, 0, 2.2, 2.6, 6, PL, 0x9fc0f4, bl(0.6)); } a.box(0, 7.6, 2.6, n * C, 0.5, 1.7, GD, null, gd()); for (let i = 0; i <= n; i++) a.box((i - n / 2) * C, 8.1, 2.6, 0.5, 1.1, 0.5, MB, WHT, wh()); a.box(0, 9.2, 2.6, n * C, 0.25, 0.5, MB, WHT, wh()); }); });

    /* ══ THE SUN'S DIAL: twelve columns on twelve squares make a true circle, a gold sun in the middle (2 x 2 squares) ══ */
    { const ring = [[3.5, 1.5], [3.5, -1.5], [-3.5, 1.5], [-3.5, -1.5], [1.5, 3.5], [-1.5, 3.5], [1.5, -3.5], [-1.5, -3.5], [2.5, 2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, -2.5]], r = 3.72 * C;
        ring.forEach(s => block(37.5 + s[0], 29.5 + s[1], 1, 1, 15, 8)); block(37, 29, 2, 2, 15, 6);
        look('dial', gx(38), gz(30), 0, 15 * U, a => { ring.forEach(s => { const l = Math.hypot(...s); col(a, s[0] / l * r, 0, s[1] / l * r, 0.7, 11); });
            a.cyl(0, 11, 0, r + 1.1, 1.4, PL, WHT, wh({ ri: r2(r - 1.1), seg: 40 })); a.cyl(0, 12.4, 0, r + 1.35, 0.45, GD, null, gd({ ri: r2(r - 1.3), seg: 40 }));
            a.ring(8, 6, 0, () => a.box(0, 0.05, 0, 0.8, 0.03, 8, GD, null, gd())); a.ring(8, 4.5, 22.5, () => a.box(0, 0.05, 0, 0.4, 0.03, 5, GD, null, gd())); a.cyl(0, 0.04, 0, 2, 0.05, GD, null, gd({ seg: 24 })); a.cyl(0, 0.04, 0, 10.9, 0.03, GD, null, gd({ ri: 10.4, seg: 40 }));
            a.cyl(0, 0.1, 0, 2.4, 0.5, MB, WHT, wh({ seg: 24 })); a.cyl(0, 0.6, 0, 1.3, 0.8, MB, WHT, wh({ seg: 16 })); a.cyl(0, 1.4, 0, 0.34, 4.3, GD, null, gd({ seg: 10 })); const lit = x => Object.assign({ glow: 0.9, gain: 2 }, x); a.dome(0, 7.4, 0, 2.1, 2.1, GD, 0xfff0b8, lit({ seg: 20 })); a.cyl(0, 5.3, 0, 0.6, 2.1, GD, 0xfff0b8, lit({ r2: 2.1, seg: 20 })); a.ring(6, 3.5, 0, () => a.box(0, 7.25, 0, 0.3, 0.3, 2.2, GD, 0xfff0b8, lit())); a.ring(6, 3.3, 30, () => a.box(0, 7.25, 0, 0.3, 0.3, 1.3, GD, 0xfff0b8, lit())); }); }

    /* ══ THE STAIRWAY'S ISLANDS: a marble disc and a colonnade, a column a square ══ */
    { const S = [[4, 1], [3, 3], [1, 4], [-1, 4], [-3, 3], [-4, 1], [-4, -1], [-3, -3], [-1, -4], [1, -4], [3, -3], [4, -1]];
        const isle = (id, sx, sy, l, pick) => { pick.forEach(i => block(sx + S[i][0], sy + S[i][1], 1, 1, l, 6)); look(id, mx(sx), mz(sy), 0, l * U, a => { const r = 4.15 * C; a.cyl(0, 0.04, 0, 3.2 * C, 0.03, GD, null, gd({ ri: r2(3.06 * C), seg: 40 })); a.cyl(0, 0.04, 0, 1.6 * C, 0.03, GD, null, gd({ ri: r2(1.5 * C), seg: 32 })); a.ring(8, 2.3 * C, 0, () => a.box(0, 0.04, 0, 0.3, 0.03, 1.3 * C, GD, null, gd()));
            const an = pick.map(i => Math.atan2(S[i][1], S[i][0]) * 180 / Math.PI); pick.forEach((i, k) => col(a, Math.cos(an[k] * Math.PI / 180) * r, 0, Math.sin(an[k] * Math.PI / 180) * r, 0.55, 7.4));
            for (let k = 0; k + 1 < pick.length; k++) { let t0 = an[k], t1 = an[k + 1]; while (t1 < t0) t1 += 360; a.cyl(0, 7.4, 0, r + 0.75, 0.8, PL, WHT, wh({ ri: r2(r - 0.75), arc: r2(t1 - t0), a0: r2(t0), seg: 64 })); a.cyl(0, 8.2, 0, r + 0.95, 0.3, GD, null, gd({ ri: r2(r - 0.95), arc: r2(t1 - t0), a0: r2(t0), seg: 64 })); } }); };
        isle('i1', 6, 88, 2, [7, 8, 9]); isle('i2', 20, 88, 5, [1, 2, 3, 4]); isle('i3', 22, 76, 8, [10, 11]); isle('i4', 6, 76, 11, [4, 5, 6, 7]); }

    /* ══ THE GIANT COLUMNS out of the cloud sea, an angel on each; three are broken ══ */
    [[-84, 122, 34, 3], [-52, 120, 46, 3.4], [-98, 86, 20, 2.6, 1], [-36, 70, 52, 3.4], [24, 118, 38, 3.2], [-88, 52, 58, 3.6], [36, 40, 58, 3.4], [-6, 74, 24, 2.6, 1], [76, -6, 50, 3.2], [110, -40, 40, 3, 1]].forEach((t, i) => { const [x, z, top, r, broken] = t, h2 = top + 26;
        look('giant' + i, x, z, 0, -26, a => { a.cyl(0, 0, 0, r, h2 - 4, PL, WHT, wh({ r2: r2(r * 0.88), seg: 20, cap: !!broken })); a.ring(20, r * 0.95, 0, () => a.box(0, 0, 0, 0.5, h2 - (broken ? 7 : 4), 0.5, PL, CRM, wh())); if (!broken) { a.cyl(0, h2 - 4, 0, r * 0.95, 2, GD, null, gd({ r2: r2(r * 1.35), seg: 20 })); a.box(0, h2 - 2, 0, r * 3, 1.6, r * 3, MB, WHT, wh({ under: true })); a.box(0, h2 - 0.4, 0, r * 3.2, 0.4, r * 3.2, GD, null, gd()); } }, { solid: false });
        if (!broken) R.at('angel_statue', x, z, { statue: 0xffffff, gain: 2.4,  y: top, h: 9, face: 200 }); });

    /* ══ THE EDGES: a white kerb with a gold line on every side over the sky or a lower floor, a balustrade on it where the floor is stone ══ */
    look('edges', 0, 0, 0, 0, a => { const E = [];
        const bare = (x, y, X, Y) => X < 0 || Y < 0 || X >= W || Y >= H || (x === 6 || x === 7) && y >= 94;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isW(x, y) || stairSq.has(x + ':' + y)) continue; const h = hh[y][x];
            [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy], sd) => { const X = x + dx, Y = y + dy; if (isW(X, Y) && (stairSq.has(X + ':' + Y) || hh[Y][X] >= h - 0.1)) return; E.push({ x, y, sd, h, drop: isW(X, Y) ? h - hh[Y][X] : 2.2, rail: cell[y][x] === 'm' && !bare(x, y, X, Y) }); }); }
        /* neighbours on one line join: one kerb a run */
        const at = {}; E.forEach(e => { at[e.x + ':' + e.y + ':' + e.sd] = e; }); const done = new Set();
        E.forEach(e => { if (done.has(e)) return; const ns = e.sd === 0 || e.sd === 2, st = ns ? [1, 0] : [0, 1]; let p = e; for (;;) { const b = at[(p.x - st[0]) + ':' + (p.y - st[1]) + ':' + e.sd]; if (b && b.h === e.h && b.drop === e.drop && b.rail === e.rail) p = b; else break; }
            let n = 0; for (let c = p; c && c.h === e.h && c.drop === e.drop && c.rail === e.rail; c = at[(c.x + st[0]) + ':' + (c.y + st[1]) + ':' + e.sd]) { done.add(c); n++; }
            const dx = e.sd === 1 ? 1 : e.sd === 3 ? -1 : 0, dy = e.sd === 0 ? -1 : e.sd === 2 ? 1 : 0, px = (ns ? gx(p.x + n / 2) : mx(p.x)) + dx * (C / 2 - 0.15), pz = (ns ? mz(p.y) : gz(p.y + n / 2)) + dy * (C / 2 - 0.15), L = n * C;
            a.box(px, e.h - e.drop, pz, ns ? L : 0.4, e.drop + 0.01, ns ? 0.4 : L, PL, WHT, wh()); a.box(px, e.h - 0.32, pz, ns ? L + 0.1 : 0.5, 0.22, ns ? 0.5 : L + 0.1, GD, null, gd());
            if (e.rail) { for (let i = 0; i < n * 4; i++) { const o = (i + 0.5) * C / 4 - L / 2; a.box(px + (ns ? o : 0), e.h, pz + (ns ? 0 : o), 0.2, 0.72, 0.2, MB, WHT, wh()); } a.box(px, e.h + 0.72, pz, ns ? L : 0.38, 0.2, ns ? 0.38 : L, MB, WHT, wh({ under: true })); } }); });
    /* the floors: the stone and the lawns, one sheet a square, and a pale belly under them */
    const rects = (test, same) => { const used = new Uint8Array(W * H), out = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (used[y * W + x] || !test(x, y)) continue; const ok = (X, Y) => X < W && Y < H && !used[Y * W + X] && test(X, Y) && same(x, y, X, Y); let w = 1; while (ok(x + w, y)) w++; let h = 1; o: while (y + h < H) { for (let i = 0; i < w; i++) if (!ok(x + i, y + h)) break o; h++; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[(y + j) * W + x + i] = 1; out.push([x, y, w, h]); } return out; };
    const floorSq = (x, y) => isW(x, y) && !stairSq.has(x + ':' + y), same = (a, b, c, d) => hh[b][a] === hh[d][c] && cell[b][a] === cell[d][c];
    look('floors', 0, 0, 0, 0, a => { rects(floorSq, same).forEach(([x, y, w, h]) => { const k = cell[y][x], L = hh[y][x]; if (k !== 'K') a.quad(gx(x + w / 2), L + 0.03, gz(y + h / 2), w * C, h * C, k === 'g' ? 'grass_2' : MB, k === 'g' ? WHT : 0xfff8ec, { flat: true, uv: 3.5, glow: 0.2, gain: k === 'g' ? 1.7 : 1.45 }); a.box(gx(x + w / 2), L - 2.2, gz(y + h / 2), w * C, 0.1, h * C, PL, 0xe8ecff, bl(0.35, { under: true, top: false, sides: false })); });
        [14.5, 12.5].forEach(z => a.quad(gx(60), 16 * U + 0.05, gz(z), 46 * C, 0.35, GD, null, gd({ flat: true }))); }, { cast: false, solid: false });
    /* the ground the walker reads: every run of one height a floating plateau, nothing hung under it (the clouds are drawn, below) */
    /* (THE STRAIGHT FACE: on a side with lower ground along it the field's own rise stops short, so the half square at a terrace's foot is flat, and `exact` = the
       run's full squares are what the walker stands on; without it a cupboard against a hall's back wall stood 1.3 m up the terrace's buried slope) */
    R.ground = rects(floorSq, same).map(([x, y, w, h]) => { const H0 = hh[y][x], low = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && floorSq(X, Y) && hh[Y][X] < H0 - 0.1, any = (n, f) => { for (let i = 0; i < n; i++) if (f(i)) return true; return false; };
        const m = v => v ? -0.6 : 0.15, L = m(any(h, i => low(x - 1, y + i))), Rr = m(any(h, i => low(x + w, y + i))), N = m(any(w, i => low(x + i, y - 1))), S = m(any(w, i => low(x + i, y + h)));
        const X0 = gx(x) - L, X1 = gx(x + w) + Rr, Z0 = gz(y) - N, Z1 = gz(y + h) + S, row = { k: 'plateau', x: r2((X0 + X1) / 2), z: r2((Z0 + Z1) / 2), w: r2(X1 - X0), d: r2(Z1 - Z0), h: H0, edge: 0.05, top: cell[y][x] === 'g' ? 'grass_2' : cell[y][x] === 'K' ? 'cloud_2' : MB, float: true, bare: true };
        if (Math.min(L, Rr, N, S) < 0) row.exact = { x: gx(x + w / 2), z: gz(y + h / 2), w: r2(w * C), d: r2(h * C) }; return row; });

    /* ══ WHAT STANDS ABOUT ══ */
    [[21, 26], [22, 31], [25, 24], [27, 33], [24, 28], [26, 26], [28, 32], [31, 34], [30, 24], [47, 34], [50, 26], [52, 34], [55, 26], [57, 33], [59, 27], [43, 35], [33, 36], [48, 24], [60, 34]].forEach((t, i) => R.tree(t[0], t[1], 'cherry', 6.5 + (i % 4)));
    const P = R.P;
    P('pearly_gate', 35, 37, { face: 180, noBlock: true }); P('lectern', 40, 52, { face: 270 });
    [[14, 51, 180], [36, 51, 180], [55, 13, 180], [65, 13, 180], [52, 28, 225]].forEach(t => P('angel_statue', t[0], t[1], { statue: 0xffffff, gain: 2.4,  face: t[2], h: 5 })); [[3, 91, 45], [24, 87, 225], [25, 74, 225]].forEach(t => P('angel_statue', t[0], t[1], { statue: 0xffffff, gain: 2.4,  face: t[2], h: 4 }));
    [[12, 52], [42, 51], [57, 14], [49, 28], [64, 27], [77, 13]].forEach(t => P('instrument_harp', t[0], t[1])); [[18, 53], [31, 53], [46, 32]].forEach(t => P('park_bench', t[0], t[1], { face: 180 })); P('lectern', 5, 91, { face: 0 }); P('lectern', 70, 29, { face: 270 });
    [[10, 86], [10, 91], [17, 86], [18, 73], [26, 79], [3, 78], [9, 74], [8, 51], [40, 50], [22, 52], [27, 52], [34, 34], [42, 34], [34, 25], [42, 25], [53, 14], [67, 14]].forEach(t => { if (!R.taken.has(t[0] + ':' + t[1])) P('brazier', t[0], t[1]); });
    /* the old rooms' people, their own lines */
    const say = R.say; R.native('chosen one', 7, 87, 20, say('heaven_stair', 'chosen one')); R.native('seraphim', 7, 74, 90, say('heaven_stair', 'seraphim')); R.native('angel', 20, 75, 180); R.native('seraphim', 41, 53, 270, say('heaven_gate', 'seraphim')); R.native('angel', 22, 51, 135); R.native('valkraye', 28, 51, 225);
    R.native('angel', 32, 29, 110); R.native('valkraye', 65, 30, 180); R.native('angel', 52, 14, 180); R.native('seraphim', 79, 14, 200);

    /* ══ THE CLOUDS (three-renderer.js _hqCloudCardsBuild): soft flat cards, never a 3D lump. [x, y, z, radius, how solid] in metres; the far banks and the cloud sea
       are the renderer's own from the row's numbers. None hangs in the line from the stair's foot to the Tower: the landmark is seen from the way in. */
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, F = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isW(x, y)) continue; const h = hh[y][x], st = stairSq.has(x + ':' + y);
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dx, dy]) => { if (isW(x + dx, y + dy)) return;
            if (rnd() < (st ? 0.4 : 0.75)) { const r = 2.6 + rnd() * 2.8; F.push([mx(x) + dx * (C / 2 + r * 0.35) + (rnd() - 0.5) * 2, h - r * 0.55 - 0.5 - rnd() * 1.2, mz(y) + dy * (C / 2 + r * 0.35) + (rnd() - 0.5) * 2, r, 0.95]); }
            if (rnd() < 0.5) { const r = 5 + rnd() * 5; F.push([mx(x) + dx * 3 + (rnd() - 0.5) * 4, h - r * 0.8 - 2 - rnd() * 3, mz(y) + dy * 3 + (rnd() - 0.5) * 4, r, 0.95]); } });
        if (rnd() < 0.1 && !st) { const r = 6 + rnd() * 5; F.push([mx(x), h - r * 0.75 - 3, mz(y), r, 0.95]); } }
    for (let i = 0; i < 44; i++) { const x = i % 2 ? gx(33 + rnd() * 10) : gx(1 + rnd() * 16), r = 4 + rnd() * 4; F.push([x, 14 * U + 3 + rnd() * 8, gz(47) - rnd() * 3, r, 0.95]); }
    [[24, 44], [31, 42], [35, 38], [45, 18], [6, 58], [11, 63], [6, 70], [45, 23], [51, 18], [13, 89], [20, 82], [30, 34], [47, 27], [56, 28], [10, 52], [39, 53], [28, 53]].forEach(([x, y]) => { for (let k = 0; k < 4; k++) F.push([mx(x) + (rnd() - 0.5) * 7, (hh[y][x] || 24) + 0.1 + rnd() * 0.9, mz(y) + (rnd() - 0.5) * 7, 1.8 + rnd() * 1.6, 0.38]); });
    const fx = -126, fz = 152, clear = F.filter(p => { const dx = p[0] - fx, dz = fz - p[2], d = Math.hypot(dx, dz), az = Math.atan2(dx, dz) * 57.3, sp = Math.atan2(p[3] * 1.4, d) * 57.3; return !(az + sp > 25.5 && az - sp < 39 && Math.atan2(p[1] + p[3] - 6, d) * 57.3 > 5 && d < 250); });
    const buf = Buffer.alloc(clear.length * 10); clear.forEach((p, i) => { [p[0] * 10, p[1] * 10, p[2] * 10, p[3] * 10, p[4] * 100].forEach((v, k) => buf.writeInt16LE(Math.round(v), i * 10 + k * 2)); });
    R.cloudCards = { sea: -22, far: 150, n: clear.length, d: buf.toString('base64') };
};
