/* THE SWEEP, INDUSTRIAL + SOUTHSIDE (2026-12-28, weakest visuals sweep 2, batch M; mondo: "modern AAA quality, but also going for that retro nostalgic ethereal
   dreamy psychadelic esoteric cult classic vibe"). The bake calls it on the FINISHED room, after the neighbourhoods pass and the jazz club, before the place pass
   and the clear walk, so every number is a place in the room as it is walked. What it does, in this order:
     1 RELIGHT   the dead dark windows of a building burn (the same parts wear the city's own lit sheets: no new draws), its black trim gets a colour, its walls a lift;
     2 WALLS     the long blank walls get depth at eye level: lit bays, canopies, awnings, pipes, fire escapes, neon, ivy. One `arch` row a wall, few sheets a row;
     3 PLACES    the three found-object giants  (the scrap head, the dot car, the TV tree), each with its lamps, seats and planting;
     4 PAVING    the open yards get a pattern from the sheets the ground already wears;
     5 GREEN     the ball bushes on Southside's lawns become wild flowers and sunflowers.
   Nothing is dropped. A row that finds nothing at its place is printed (the room moved under it: fix the row). */
const C = 3.5, r3 = v => Math.round(v * 1000) / 1000;
const BOX = { R: [-350, 168, -182, 336], I: [112, 168, 280, 336] };
const inBox = (b, x, z) => x >= b[0] && x < b[2] && z >= b[1] && z < b[3];
const PINK = 0xff5fb4, CYAN = 0x4fe6ff, AMBER = 0xffb45a, MINT = 0x7dffc8, CREAM = 0xf4e6c8;
const hex = c => '#' + c.toString(16).padStart(6, '0');
const G3 = 'urban:GlassWindowSquare3a-Glow', G2 = 'urban:GlassWindowFactory2a-Glow', GR = 'urban:GlassWindowResidential1-Glow1', GT = 'urban:GlassWindowTall1a-Glow';
const PAINT = 'urban:PlasterWallPainted1a', RIB = 'urban:MetalCorrugatedPainted1a', GRILL = 'urban:MetalSubwayGrill1a', HAZ = 'urban:SignHazard1a', LEAF = 'leaves_3';

/* 1 RELIGHT: [building, the lit colours its window rows take in turn, the glow, the trim's colour (the dark painted trim), the walls' lift] */
const RELIGHT = [
    ['P01-09-B1', [0xffc98a, 0xff9ac8], 0.62, 0x1f8a86, 1.5], ['P02-08-B1', [0xffb060, 0x8fe8ff], 0.62, 0xb8562c, 1.5], ['P02-10-B1', [0x8ff0e0, 0xffd08a], 0.6, 0xc8783a, 1.4],
    ['P00-08-B1', [0xffc27a], 0.6, 0x1f6f8a, 1.45], ['P01-08-B1', [0xff9ac8], 0.55, 0x8a3f6a, 1.4], ['P01-08-B2', [0xffd08a], 0.55, 0, 1.4], ['P03-08-B1', [0x9af0ff, 0xffb87a], 0.6, 0x24708a, 1.5],
    ['P03-08-B2', [0xffc98a], 0.55, 0, 1.4], ['P02-09-B1', [0xff9ac8], 0.55, 0, 1.4], ['P03-09-B1', [0x9af0ff], 0.5, 0, 1.3], ['P03-09-B2', [0xffd08a], 0.6, 0x24808a, 1.4],
    ['P01-10-B1', [0xffa860], 0.6, 0x8a3a30, 1.5], ['P01-10-B2', [0xffd08a], 0.55, 0, 1.4], ['P01-10-B3', [0xff9ac8], 0.6, 0x2f8a78, 1.45], ['P03-10-B1', [0x9ae8ff, 0xffc08a, 0xff9ac8], 0.58, 0x2a6aa0, 1.45],
    ['P03-10-B2', [0xffc98a], 0.55, 0, 1.4], ['P01-11-B1', [0x9affd8, 0xffc27a], 0.6, 0, 1.45], ['P02-11-B1', [0xffc27a], 0.55, 0, 1.4], ['P02-11-B3', [0x9ae8ff], 0.55, 0, 1.4], ['P03-11-B1', [0xffc98a], 0.55, 0, 1.4],
    ['P00-00-B1', [0xb48cff, 0xff8ac0, 0x8af0e0], 0.8, 0, 1.55], ['P01-00-B1', [0xffc98a, 0xff9ac8, 0xffe0a0], 0.5, 0, 1.45], ['P01-00-B2', [0xffd79a], 0.55, 0, 1.45], ['P01-00-B3', [0xffb87a, 0x9ae8ff, 0xff9ac8], 0.55, 0, 1.75], ['P02-00-B1', [0xffc98a, 0x9af0e8, 0xff9ac8], 0.5, 0, 1.6],
    ['P03-00-B1', [0xff9a7a], 0.55, 0, 1.45], ['P00-01-B1', [0xffd08a], 0.55, 0, 1.45], ['P00-01-B2', [0xffc98a, 0xff9ac8, 0x9af0e8], 0.5, 0, 1.5], ['P00-02-B2', [0xffc98a, 0x9ae8ff], 0.5, 0, 1.5],
    ['P01-01-B1', [0xffc98a, 0xffe0a0, 0xff9ac8], 0.5, 0, 1.6], ['P02-01-B1', [0xffc98a, 0x9af0e8, 0xffe0a0, 0xff9ac8], 0.48, 0, 1.5], ['P02-01-B2', [0xffd08a], 0.55, 0, 1.45], ['P03-01-B1', [0xff9a7a], 0.5, 0, 1.45],
    ['P00-02-B1', [0xffd08a], 0.55, 0, 1.3], ['P01-02-B3', [0x9af0e8], 0.55, 0, 1.5], ['P02-02-B1', [0xffb060, 0x9ae8ff], 0.6, 0, 1.7], ['P03-02-B1', [0xffc98a, 0xff9ac8, 0xffe0a0, 0x9af0e8], 0.48, 0, 1.5], ['P02-03-B1', [0xffd08a, 0xff9ac8], 0.5, 0, 1.5],
    ['in42', [0xffc98a], 0.55, 0, 1.4], ['in47', [0xff9ac8], 0.55, 0, 1.4]
];
const LIT = k => /GlassWindowResidential1a$/.test(k) ? GR : /GlassWindowTall1a$/.test(k) ? GT : /GlassWindowFactory(1a|3a)$/.test(k) ? G2 : /GlassWindowSquare[12]a$/.test(k) ? G3 : null;

/* THE WALL KIT. W(side, u0, u1, line, y): a wall that looks to `side`, from u0 to u1 along it (x for N / S, z for E / W), its face on `line`, the walk at y.
   A prop's own `y` of 1 or more is a height in the ROOM (three-renderer.js), under 1 a lift over its ground: the lamps below add the walk's height.
   Every piece takes u (along the wall, room metres), y (over the walk) and d (how far the wall stands out of `line` there: a jetty, a plinth). */
const ROT = { S: 0, W: 90, N: 180, E: 270 }, FACE = { N: 0, E: 90, S: 180, W: 270 }, OUT = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
function W(id, side, u0, u1, line, y, d0) {
    const mid = (u0 + u1) / 2, sg = side === 'S' || side === 'W' ? 1 : -1, F = 1.2, v = OUT[side], P = [], props = [], ns = side === 'N' || side === 'S';
    const lx = u => r3((u - mid) * sg), lz = d => r3((d == null ? 0 : d) + (d0 || 0) - F), at = (u, d) => ns ? [r3(u), r3(line + v[1] * (d + (d0 || 0)))] : [r3(line + v[0] * (d + (d0 || 0))), r3(u)];
    const add = (o, u, yy, d) => { P.push(Object.assign({ p: [lx(u), r3(yy), lz(d)] }, o)); return K; };
    const box = (u, yy, d, w, h, dp, key, tint, x) => add(Object.assign({ s: 'box', size: [r3(w), r3(h), r3(dp)], key, tint }, x), u, yy, d + dp / 2);
    const K = {
        id, side, P, props, box, add, at,
        prop(key, u, d, x) { const q = at(u, d); props.push(Object.assign({ key, x: q[0], z: q[1], face: FACE[side], floor: true }, x)); return K; },
        lamp(u, yy, d, color, i, dist) { const q = at(u, d); props.push({ key: 'light_glow', x: q[0], z: q[1], y: r3(Math.max(1, y + yy)), floor: true, noBlock: true, light: { color, intensity: i || 1.6, dist: dist || 9, y: 0 } }); return K; },
        /* a lit window: frame, light, sill, hood, uprights */
        win(u, yy, w, h, o) { o = o || {}; const t = o.trim || 0x2c3338, d = o.d || 0; box(u, yy - 0.12, d, w + 0.3, h + 0.24, 0.14, PAINT, t, { top: true });
            add({ s: 'quad', size: [w, h], key: o.key || G3, tint: o.tint || 0xffc98a, glow: o.glow || 0.85, gain: 1.5, uv: o.uv || 2.2 }, u, yy, d + 0.15);
            box(u, yy - 0.24, d, w + 0.5, 0.12, 0.34, PAINT, t); if (o.hood !== false) box(u, yy + h + 0.1, d, w + 0.5, 0.14, 0.42, PAINT, t, { under: true });
            const n = o.n || Math.max(0, Math.round(w / 1.4) - 1); if (n > 0) P.push({ s: 'box', p: [r3(lx(u) - w / 2 + w / (n + 1)), r3(yy), lz(d + 0.18)], size: [0.09, h, 0.08], key: PAINT, tint: t, n, step: [r3(w / (n + 1)), 0, 0] }); return K; },
        /* a display bay that stands out of the wall: a lit back, posts, a counter to stand things on, a roof */
        bay(u, w, o) { o = o || {}; const t = o.trim || 0x2c3338, dp = o.dp || 0.75, h = o.h || 2.5, d = o.d || 0; box(u, -0.3, d, w, 0.85, dp, o.base || PAINT, o.baseTint || t); add({ s: 'quad', size: [w - 0.2, h - 0.65], key: o.key || G3, tint: o.tint || 0xff9ac8, glow: o.glow || 1, gain: 1.5, uv: 2.2 }, u, 0.55, d + 0.05);
            box(u, h, d, w + 0.24, 0.3, dp + 0.14, PAINT, t, { under: true }); [-1, 1].forEach(s => box(u + s * (w / 2 - 0.06), 0.55, d, 0.12, h - 0.55, dp, PAINT, t)); box(u, h - 0.07, d + dp - 0.12, w - 0.3, 0.06, 0.06, null, o.tube || PINK, { glow: 1 });
            (o.items || []).forEach((q, i, L) => { const e = at(u + (i - (L.length - 1) / 2) * (w - 0.7) / Math.max(1, L.length - 0.4), d + dp * 0.52); props.push(Object.assign({ key: q, x: e[0], z: e[1], y: 0.56, floor: true, noSeat: true, noBlock: true, face: FACE[side] })); });
            K.lamp(u, h - 0.3, d + dp + 0.5, o.tube || PINK, 1.5, 7); return K; },
        /* a tin canopy on two brackets, a strip light under it */
        canopy(u, yy, w, dp, tint, tube, d) { d = d || 0; add({ s: 'roof', form: 'shed', size: [w, 0.42, dp], key: RIB, tint, ds: true, gain: 1.4 }, u, yy, d + dp / 2); box(u, yy - 0.09, d + dp - 0.14, w, 0.13, 0.12, PAINT, 0x23282c, { under: true }); if (tube) box(u, yy - 0.1, d + dp * 0.45, w * 0.7, 0.07, 0.07, null, tube, { glow: 1, under: true }); return K; },
        /* a striped awning */
        awning(u, yy, w, dp, a, b, d) { d = d || 0; const n = Math.max(3, Math.round(w / 0.55)) | 1, s = w / n; [a, b].forEach((t, k) => { const m = k ? n >> 1 : (n + 1) >> 1; const x0 = -w / 2 + s / 2 + (k ? s : 0); P.push({ s: 'roof', form: 'shed', p: [r3(lx(u) + x0), r3(yy), lz(d + dp / 2)], size: [r3(s), 0.62, dp], key: PAINT, tint: t, ds: true, n: m, step: [r3(2 * s), 0, 0], gain: 1.5 }); P.push({ s: 'box', p: [r3(lx(u) + x0), r3(yy - 0.22), lz(d + dp - 0.02)], size: [r3(s), 0.24, 0.03], key: PAINT, tint: t, n: m, step: [r3(2 * s), 0, 0], gain: 1.5 }); }); return K; },
        /* pipes: up the wall (with collars), along it (on brackets) */
        riser(u, y0, y1, r, tint, d) { d = d || 0; add({ s: 'cyl', r, h: r3(y1 - y0), seg: 10, key: PAINT, tint, gain: 1.4 }, u, y0, d + r + 0.06); P.push({ s: 'cyl', p: [lx(u), r3(y0 + 0.5), lz(d + r + 0.06)], r: r3(r * 1.32), h: 0.12, seg: 10, key: PAINT, tint: 0x3a3f44, n: Math.max(1, Math.round((y1 - y0) / 1.6)), step: [0, 1.6, 0] }); return K; },
        pipe(ua, ub, yy, r, tint, d) { d = (d || 0) + r + 0.08; const prof = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * 2 * i / 8 + Math.PI / 8; prof.push([r3(Math.cos(a) * r), r3(Math.sin(a) * r)]); }
            const a = lx(ua), b = lx(ub), lo = Math.min(a, b), hi = Math.max(a, b); P.push({ s: 'sweep', p: [0, r3(yy), lz(d)], path: [[lo, 0, 0, 1], [hi, 0, 0, 1]], prof, key: PAINT, tint, ds: true, gain: 1.4 });
            const n = Math.max(2, Math.round((hi - lo) / 2.4)); P.push({ s: 'box', p: [r3(lo + 0.3), r3(yy - r - 0.06), lz(d - r / 2)], size: [0.14, r3(2 * r + 0.12), r3(r * 2 + 0.16)], key: PAINT, tint: 0x3a3f44, n, step: [r3((hi - lo - 0.6) / (n - 1)), 0, 0] }); return K; },
        /* a square air duct up the wall with its cowl */
        duct(u, y0, y1, w, d) { d = d || 0; box(u, y0, d, w, y1 - y0, w * 0.8, RIB, 0xc8d0d4, { uv: 1.6, gain: 1.4 }); box(u, y0 - 0.02, d, w + 0.14, 0.14, w * 0.8 + 0.1, PAINT, 0x3a3f44, { under: true }); box(u, y1, d, w + 0.18, 0.5, w * 0.8 + 0.5, GRILL, 0xffffff, { under: true }); return K; },
        /* a fire escape: landings, rails, the ladders between */
        escape(u, w, ys, tint, d) { d = d || 0; const D = 1.15; ys.forEach((yy, i) => { box(u, yy, d, w, 0.09, D, GRILL, 0xffffff, { under: true, uv: 1.2 }); [0.5, 1].forEach(h => box(u, yy + h, d + D - 0.05, w, 0.05, 0.05, PAINT, tint)); [-1, 1].forEach(s => { box(u + s * (w / 2 - 0.03), yy + 1, d, 0.05, 0.05, D, PAINT, tint); });
            P.push({ s: 'box', p: [r3(lx(u) - w / 2 + 0.03), r3(yy), lz(d + D - 0.03)], size: [0.05, 1.05, 0.05], key: PAINT, tint, n: Math.round(w / 0.9) + 1, step: [r3((w - 0.06) / Math.round(w / 0.9)), 0, 0] });
            const y0 = i ? ys[i - 1] + 0.1 : 2.3, U = lx(u) + (i % 2 ? 1 : -1) * (w / 2 - 0.55); [-0.24, 0.24].forEach(s => P.push({ s: 'box', p: [r3(U + s), r3(y0), lz(d + D - 0.2)], size: [0.05, r3(yy + 0.9 - y0), 0.05], key: PAINT, tint })); P.push({ s: 'box', p: [r3(U), r3(y0 + 0.15), lz(d + D - 0.2)], size: [0.46, 0.04, 0.04], key: PAINT, tint, n: Math.max(1, Math.floor((yy + 0.8 - y0) / 0.32)), step: [0, 0.32, 0] }); }); return K; },
        neon(u, yy, w, text, col, font, o) { o = o || {}; const asp = o.asp || Math.max(1.4, Math.round(text.length * 0.62 * 10) / 10), h = w / asp, d = o.d || 0; if (o.plate) box(u, yy - 0.1, d, w + 0.24, h + 0.2, 0.1, PAINT, 0x14121c, {}); add({ s: 'quad', size: [r3(w), r3(h)], key: 'txt:' + text + '|' + hex(col) + '||' + r3(asp) + '||' + font + '||n', uv: 'fit', tint: 0xffffff, kind: 'over', glow: 1 }, u, yy, d + 0.14); K.lamp(u, yy + h / 2, d + 1.1, col, o.i || 2, o.dist || 10); return K; },
        board(u, yy, w, h, key, o) { o = o || {}; const d = o.d || 0; box(u, yy - 0.08, d, w + 0.16, h + 0.16, 0.08, PAINT, o.trim || 0x2a2320); const q = key.split('|'); while (q.length < 6) q.push(''); q[3] = String(r3(w / h)); add({ s: 'quad', size: [w, h], key: q.join('|'), uv: 'fit', tint: 0xffffff, kind: 'over' }, u, yy, d + 0.1); return K; },
        tube(ua, ub, yy, col, d) { box((ua + ub) / 2, yy, d || 0, Math.abs(ub - ua), 0.06, 0.06, null, col, { glow: 1, under: true }); return K; },
        leds(u, yy, w, h, cols, d) { d = d || 0; box(u, yy - 0.1, d, w + 0.2, h + 0.2, 0.12, PAINT, 0x14161c); add({ s: 'leds', size: [w, h], unit: h, seed: Math.round(Math.abs(u) * 7) % 97, cols }, u, yy, d + 0.14); return K; },
        /* ivy: thick at the foot, thin up the wall */
        ivy(u, w, h, d, seed) { let s = seed || 7; const R = () => (s = (s * 73 + 41) % 997) / 997; for (let i = 0; i < Math.round(w * 2.2); i++) { const t = R(), hh = h * (0.35 + 0.65 * R()) * (1 - 0.5 * Math.abs(t * 2 - 1)), ww = 0.5 + R() * 0.7; box(u + (t - 0.5) * (w - ww), i % 3 ? 0 : hh * 0.4, d || 0, ww, hh * (i % 3 ? 1 : 0.62), 0.1 + R() * 0.2, LEAF, [0xd8ffb0, 0xb8f090][i % 2], { gain: 1.5, under: true }); } return K; },
        /* a flower box under a window */
        flowers(u, yy, w, col, d) { d = d || 0; box(u, yy, d, w, 0.26, 0.34, PAINT, col, { under: true, gain: 1.4 }); box(u, yy + 0.24, d + 0.03, w - 0.1, 0.2, 0.28, LEAF, 0xd8ffb0, { gain: 1.6 }); return K; },
        hazard(ua, ub, d) { box((ua + ub) / 2, 0, d || 0, Math.abs(ub - ua), 0.4, 0.1, HAZ, 0xffffff, { uv: 0.8 }); return K; },
        row() { return { k: 'arch', id: 'sweep:' + id, x: at(mid, F - (d0 || 0))[0], z: at(mid, F - (d0 || 0))[1], rot: ROT[side], y, parts: P }; }
    };
    return K;
}

const WALLS = [
    /* ===== INDUSTRIAL ===== */
    /* the Loading office: a dark concrete ground floor under a jetty */
    () => { const k = W('I-office-n', 'N', 161, 189, 216.05, 1.75, -0.95); k.bay(167.4, 5.2, { tint: 0xffb87a, tube: AMBER, trim: 0x1f6f6c, items: ['psx_tv_mp_1', 'home_radio_01', 'home_tv_09'] }).bay(182.2, 6, { tint: 0xff9ac8, tube: PINK, trim: 0x1f6f6c, items: ['home_tv_09', 'psx_tv_mp_1'] });
        k.neon(174.1, 2.98, 3.2, 'NIGHT DOCK', CYAN, 'tilt', { asp: 7.6, d: 0.9 }); k.tube(162, 188, 3.42, PINK, 1.35); return k; },
    () => { const k = W('I-office-s', 'S', 161, 189, 246, 1.75, -0.95); k.win(165.2, 1, 4.4, 1.7, { tint: 0x9af0e8, trim: 0x1f6f6c }).leds(171.8, 0.7, 4.6, 2.2, [CYAN, PINK, AMBER, MINT]).win(178.4, 1, 4.4, 1.7, { tint: 0xff9ac8, trim: 0x1f6f6c }).win(185, 1, 4.4, 1.7, { tint: 0xffc98a, trim: 0x1f6f6c });
        k.tube(162, 188, 3.42, CYAN, 1.35).lamp(171.8, 2.6, 1.8, CYAN, 2, 9).lamp(182, 2.6, 1.8, PINK, 1.8, 9); return k; },
    () => { const k = W('I-office-e', 'E', 216, 244, 190, 1.75, -0.95); k.win(219.4, 1, 3.8, 1.7, { tint: 0xffc98a, trim: 0x1f6f6c }).board(223.4, 1.55, 3, 0.9, 'txt:DO NOT OPEN|#f4e6c8|#7a2434|||alfa', {}).win(228.4, 1, 5.2, 1.7, { tint: 0xff9ac8, trim: 0x1f6f6c }).board(233.4, 1.55, 3, 0.9, 'txt:HOPE SOLD SEPARATELY|#20262a|#f0b840|||righteous', {}).win(238.6, 1, 5.2, 1.7, { tint: 0x9af0e8, trim: 0x1f6f6c });
        k.tube(217, 243, 3.42, AMBER, 1.35).lamp(228.4, 2.6, 1.8, PINK, 1.8, 9); return k; },
    /* the Power station: 28 m of brick on three sides */
    () => { const k = W('I-power-s', 'S', 203, 231, 203, 3.5, 0.12); k.neon(217, 5.5, 13, 'DISASTER CITY LIGHT & POWER', AMBER, 'limelight', { asp: 13, i: 3, dist: 16 }); k.pipe(204, 230, 0.55, 0.2, 0xd8823c, 0.12).pipe(204, 230, 1.02, 0.14, 0x3aa0a0, 0.12);
        [205, 217.2, 229.4].forEach((u, i) => k.riser(u, 0.6, 5.2, 0.22, [0xd8823c, 0x3aa0a0, 0xd8823c][i], 0)); k.canopy(211.2, 4.35, 9, 1.1, 0xc05a34, CYAN).canopy(223.2, 4.35, 9, 1.1, 0xc05a34, PINK); k.lamp(211, 3.6, 1.6, CYAN, 1.8, 10).lamp(223, 3.6, 1.6, PINK, 1.8, 10); return k; },
    () => { const k = W('I-power-e', 'E', 175, 203, 231, 3.5, 0.12); [177.6, 184.4, 194.2, 200.6].forEach((u, i) => k.win(u, 2, 3.4, 3.6, { tint: [0xffb060, 0xffc98a, 0xff9ac8, 0xffb060][i], key: G2, uv: 3, trim: 0x9a4a28 })); k.leds(189.3, 1.6, 4.2, 2.6, [AMBER, MINT, CYAN]); k.pipe(176, 202, 0.75, 0.24, 0x3aa0a0, 0.12).pipe(176, 202, 6.4, 0.18, 0xd8823c, 0); k.riser(181, 0.8, 7.4, 0.24, 0x3aa0a0).riser(197.4, 0.8, 7.4, 0.24, 0xd8823c);
        k.lamp(189.3, 3, 2, MINT, 2, 10).lamp(179, 3.6, 2, AMBER, 1.6, 9).lamp(199, 3.6, 2, PINK, 1.6, 9); return k; },
    /* the Machine shop's sides: tin sheet */
    () => { const k = W('I-shop-e', 'E', 259, 283, 231, 1.75, 0.1); k.canopy(264.2, 2.75, 7, 1.3, 0xd08038, AMBER).win(262.4, 0.95, 2.6, 1.5, { tint: 0xffc98a, hood: false }).win(266, 0.95, 2.6, 1.5, { tint: 0x9af0e8, hood: false }).duct(270.2, 0.5, 6, 0.9).neon(276.8, 2.4, 5, 'SPARKS & SONS', PINK, 'pacifico', { asp: 5.6 }); k.pipe(271, 282, 0.7, 0.16, 0x3aa0a0, 0.1).board(281, 1.4, 1.9, 0.6, 'txt:NO STATIC|#f4f1ea|#b02a2a|||staat', { d: 0 });
        k.prop('gas_cylinder_rack', 273.6, 0.6).lamp(264.2, 2.4, 1.4, AMBER, 1.6, 9); return k; },
    /* the Freight gate's blank end */
    () => { const k = W('I-freight-s', 'S', 119, 147, 203, 1.75, 0.12); k.neon(133, 4.7, 12, 'PANDORA SHIPPING & STORAGE', CYAN, 'alfa', { asp: 13.4, i: 3, dist: 16 }); [123.6, 133, 142.4].forEach((u, i) => { k.canopy(u, 3.35, 6.6, 1.5, 0x2a9a9a, [PINK, AMBER, PINK][i]); k.win(u, 0.95, 5.2, 1.9, { tint: [0xff9ac8, 0xffc98a, 0x9af0e8][i], trim: 0x1f5a70, hood: false }); });
        k.riser(128.3, 0, 4.4, 0.18, 0xd8823c).riser(128.9, 0, 4.4, 0.12, 0x3aa0a0).riser(137.8, 0, 4.4, 0.18, 0xd8823c); k.board(128.3, 1.6, 1.9, 0.6, 'txt:THIS SIDE UP|#2c1c10|#e8c070|||stencil', { d: 0.36 }); k.lamp(123.6, 2.8, 1.8, PINK, 1.8, 9).lamp(142.4, 2.8, 1.8, PINK, 1.8, 9); return k; },
    /* the tin arch of the forklift hall: a ring of light on its blind side */
    () => { const k = W('I-arch-n', 'N', 154, 171.5, 258.5, 0, -0.42); k.win(158.6, 1.1, 3.4, 1.9, { tint: 0xffc98a, trim: 0x2f8a78 }).win(166.9, 1.1, 3.4, 1.9, { tint: 0xff9ac8, trim: 0x2f8a78 }).neon(162.7, 3.9, 5, 'UPLIFT', MINT, 'righteous', { asp: 3.4 }); k.pipe(155, 170.6, 0.5, 0.15, 0xd8823c); return k; },
    () => { const k = W('I-arch-s', 'S', 154, 171.5, 269.6, 0, 0); k.win(157.2, 1.1, 3.4, 1.7, { tint: 0xff9ac8, trim: 0x2f8a78 }).win(167.6, 1.1, 2.6, 1.7, { tint: 0xffc98a, trim: 0x2f8a78 }).lamp(157.2, 2.8, 1.8, PINK, 1.6, 9).lamp(167.6, 2.8, 1.8, AMBER, 1.6, 9); return k; },
    /* the two walls round the scrap yard */
    () => { const k = W('I-yard-n', 'S', 136.5, 154, 294, 0, 0.1); k.neon(149, 3.25, 6.4, 'LOOSE SCREW HARDWARE', AMBER, 'righteous', { asp: 9.6, i: 2.4, dist: 12 }); k.canopy(149.6, 2.75, 7, 1.2, 0xc05a34, PINK).win(148.6, 0.95, 3.4, 1.55, { tint: 0xffc98a, trim: 0x6a3420, hood: false }).win(152, 0.95, 2, 1.55, { tint: 0x9af0e8, trim: 0x6a3420, hood: false }); k.ivy(137.8, 2.2, 5.2, 0, 37); return k; },
    () => { const k = W('I-yard-e', 'W', 294, 311.5, 154, 0, 0.1); [[296.6, 0xffc98a], [306.9, 0xff9ac8]].forEach(q => k.win(q[0], 1.1, 2.8, 1.8, { tint: q[1], trim: 0x3a2a34 })); [296.6, 301.8, 306.9].forEach((u, i) => k.win(u, 4.2, 2.2, 1.7, { tint: [0x9af0e8, 0xff9ac8, 0xffc98a][i], trim: 0x3a2a34 })); k.escape(301.8, 5, [3.5], 0x24343a).ivy(310.2, 2.2, 5.6, 0, 43).ivy(294.8, 1.4, 3.6, 0, 9); return k; },
    /* the avenue fronts */
    () => { const k = W('I-cold-w', 'W', 168, 199.5, 269.5, 0, 0.14); k.neon(186, 4, 5.6, 'KWIK PANIC', PINK, 'bungee', { asp: 5.4, d: 0 }); k.canopy(173.2, 4.25, 6.4, 1.4, 0x2a8aa0, CYAN, 0.05).canopy(193.4, 4.25, 6, 1.4, 0x2a8aa0, AMBER, 0.05); k.lamp(173.2, 3.7, 2, CYAN, 1.8, 9).lamp(193.4, 3.7, 2, AMBER, 1.8, 9); return k; },
    () => { const k = W('I-hangar-w', 'W', 252, 283.5, 266, 0, 0.12); k.neon(260, 3.25, 8.6, 'ICARUS AEROSPACE', AMBER, 'righteous', { asp: 9, i: 2.4, dist: 12 }); k.win(278.2, 0.95, 6.6, 1.8, { tint: 0xff9ac8, trim: 0x2a6aa0 }).tube(253, 282.5, 6.35, CYAN, 0.1).canopy(260, 2.85, 14, 1.1, 0x2a6aa0, PINK); k.lamp(278, 2.4, 1.8, PINK, 1.6, 9).lamp(256, 2.6, 1.8, CYAN, 1.6, 9); return k; },

    /* ===== SOUTHSIDE ===== */
    /* the Repair shops' back: 28 m of blind brick on the walk */
    () => { const k = W('R-repair-s', 'S', -259, -231, 281, 8.75, 0.12); k.awning(-254.3, 2.75, 6.6, 1.25, 0xe8568c, CREAM).bay(-254.3, 5.8, { tint: 0xffc08a, tube: PINK, trim: 0x2a4a52, items: ['tube_tv', 'instrument_guitar', 'retro_radio', 'psx_tv_mp_1'] });
        k.neon(-245, 3.1, 7, 'FENDER BENDER', PINK, 'pacifico', { asp: 6.2, i: 2.6, dist: 13 }); k.win(-245, 0.95, 6.4, 1.75, { tint: 0x9ae8ff, trim: 0x2a4a52 }); k.awning(-235.7, 2.75, 6.6, 1.25, 0x2aa8a0, CREAM).bay(-235.7, 5.8, { tint: 0xff9ac8, tube: CYAN, trim: 0x2a4a52, items: ['home_gramophone', 'home_tv_09', 'home_radio_01', 'tube_tv'] });
        k.riser(-250, 0, 5, 0.12, 0x3a8a88).riser(-240.2, 0, 5, 0.12, 0xb8643c).ivy(-231.9, 1.9, 4.4, 0, 11); return k; },
    /* the Laundry terraces */
    () => { const k = W('R-laundry-s', 'S', -259, -231, 203, 10.5, 0.12); [[-251.2, 0xe8568c], [-239, 0x2aa8a0]].forEach(q => k.awning(q[0], 3, 3.6, 1.1, q[1], CREAM).flowers(q[0], 0.3, 3, 0x9a5a34)); k.neon(-245.1, 1.7, 5.4, 'SUDS TILL SUNRISE', CYAN, 'pacifico', { asp: 7.4 }); k.win(-256.4, 0.95, 2.6, 1.9, { tint: 0xffc98a }).win(-233.6, 0.95, 2.6, 1.9, { tint: 0xff9ac8 }).ivy(-258, 1.8, 6, 0, 23).ivy(-247.4, 0.9, 1.5, 0, 5); [-248.7, -241.6].forEach(u => k.riser(u, 0, 6.6, 0.1, 0x3a8a88)); return k; },
    () => { const k = W('R-laundry-e', 'E', 175, 203, -231, 10.5, 0.12); [[182.6, 0xf0b040], [195.2, 0xe8568c]].forEach(q => k.awning(q[0], 3, 3.4, 1.1, q[1], CREAM).flowers(q[0], 0.3, 3, 0x9a5a34)); k.escape(189, 4.6, [3.55], 0x24343a, 0); k.win(177.6, 0.95, 2.4, 1.9, { tint: 0xffc98a }).win(200, 0.95, 2.4, 1.9, { tint: 0x9af0e8 }).ivy(186.2, 2.4, 5.6, 0, 17).lamp(182.6, 2.6, 1.6, AMBER, 1.6, 8).lamp(195.2, 2.6, 1.6, PINK, 1.6, 8); return k; },
    () => { const k = W('R-laundry-w', 'W', 175, 203, -259, 10.5, 0.12); [[182.8, 0x2aa8a0], [195.4, 0xf0b040]].forEach(q => k.awning(q[0], 3, 3.4, 1.1, q[1], CREAM).flowers(q[0], 0.3, 3, 0x9a5a34)); k.win(189, 0.95, 3.6, 1.9, { tint: 0xff9ac8 }).ivy(201.6, 2.4, 6.2, 0, 31).lamp(189, 2.4, 1.6, PINK, 1.6, 8); return k; },
    /* the Corner shops: the blank plaster end, the brick side, the back */
    () => { const k = W('R-corner-n', 'N', -289.5, -273.2, 217, 10.5, 0.26); k.awning(-278.2, 2.55, 6.4, 1.2, 0xf0b040, 0xc83a50).bay(-278.2, 5.8, { h: 2.35, tint: 0xffc98a, tube: AMBER, trim: 0x5a2434, items: ['home_tv_09', 'home_gramophone', 'psx_tv_mp_1', 'retro_radio'] }).win(-287.9, 0.95, 2.2, 1.5, { tint: 0x9af0e8, trim: 0x5a2434 }); k.neon(-281.2, 5.35, 8.6, 'CORNER OF NOWHERE', PINK, 'yellow', { asp: 7.8, i: 2.4, dist: 12 }); return k; },
    () => { const k = W('R-corner-e', 'E', 217, 245, -273, 10.5, 0.1); k.board(219.6, 2, 3.2, 0.8, 'txt:THE DAILY DISASTER|#201c18|#efe4c8|||abril').win(224.6, 0.95, 4.8, 1.8, { tint: 0xffb87a }).awning(224.6, 2.95, 5.4, 1.1, 0x2aa8a0, CREAM).neon(224.4, 4.4, 5.4, 'JITTERS', AMBER, 'pacifico', { asp: 3.2 }); return k; },
    () => { const k = W('R-corner-s', 'S', -301, -273, 245, 10.5, 0.12); k.escape(-283.8, 5, [3.55], 0x24343a).ivy(-275.4, 3.6, 6.4, 0, 13).ivy(-299.6, 2.4, 4.6, 0, 29).neon(-278.4, 1.7, 3.2, 'OPEN LATE', PINK, 'dafoe', { asp: 3.6 }).flowers(-291, 0.55, 2.4, 0x9a5a34).flowers(-287.6, 0.55, 2.4, 0x9a5a34).lamp(-289, 2.4, 1.6, AMBER, 1.6, 8); return k; },
    /* the grey shop across the lane: its blind end looks up the walk */
    () => { const k = W('R-die-w', 'W', 192.5, 203, -283.5, 10.5, 0.1); k.win(197.8, 0.95, 6.2, 1.8, { tint: 0xffc08a, trim: 0x23484e }).awning(197.8, 2.95, 7, 1.2, 0x2aa8a0, CREAM).neon(197.8, 3.75, 4.6, 'HOCK & AWE', PINK, 'yellow', { asp: 5 }).ivy(193.6, 1.8, 5, 0, 19).flowers(197.8, 0.42, 5.6, 0x9a5a34, 0.12); return k; },
    /* the Bus depot's white wall */
    () => { const k = W('R-depot-s', 'S', -350, -336, 280, 8.75, 0.1); k.canopy(-344.6, 2.85, 8.4, 1.6, 0xc84a5a, AMBER).win(-346, 0.95, 4.2, 1.6, { tint: 0xffc98a, trim: 0x7a2a34, hood: false }).board(-338.2, 2.1, 2.6, 0.55, 'txt:NEXT BUS: EVENTUALLY|#ffd880|#1c2430|||staat').neon(-338.2, 2.9, 2.6, 'BUSES', CYAN, 'tilt', { asp: 2.8 }).lamp(-344.6, 2.4, 1.8, AMBER, 1.6, 8); return k; }
];

/* 3 THE FOUND-OBJECT GIANTS: the piece, how far round it must be free, what stands with it (key, dx, dz, face, extra), its lamps (dx, dz, y, colour, strength, reach) */
const PLACES = [
    /* the scrap giant's head in the empty yard south of the hardware shop: a fire burns in its mouth, seats of old tires round it */
    { key: 'dc_scrap_head', x: 142.4, z: 299.4, g: 0, face: 180, r: 2.6,
        with: [['brazier', 0, 0.35, 0, { noBlock: true }], ['tire_stack', -3.1, 4.4, 20], ['tire_stack', 3.6, 3.6, 75], ['psx_armchair_1', -1.5, 5.6, 350], ['cable_drum', 4.6, 0.4, 15], ['jukebox', -3.6, 1.2, 140], ['string_lights', -5.3, 2.2, 90, { noBlock: true }], ['string_lights', -5.3, 6.2, 90, { noBlock: true }], ['string_lights', 6.6, 2.2, 90, { noBlock: true }], ['string_lights', 6.6, 6.2, 90, { noBlock: true }]],
        lamps: [[0, 2.6, 1.4, 0xff7a30, 4, 12], [-3.6, 3, 2.6, 0xff5fb4, 2, 9], [3.6, -2.2, 3, 0x4fe6ff, 2, 9]] },
    /* the dot car on its nose, on the lawn by the avenue */
    { key: 'dc_dot_car', x: -217.6, z: 297.6, g: 6.2, face: 270, r: 1.8,
        with: [['hp_sunflower', 1.9, 1.2, 10, { noBlock: true }], ['hp_sunflower', 2.2, 0.5, 90, { noBlock: true }], ['hp_sunflower', 1.7, -1.5, 200, { noBlock: true }], ['rf_flower_1', 2.4, -0.6, 0, { noBlock: true }], ['rf_flower_3', -1.6, 1.7, 0, { noBlock: true }], ['tube_tv', 2.6, 1.9, 285, { noBlock: true }]],
        lamps: [[2.6, 0, 0.7, 0xff5fb4, 2.4, 9], [-2, 1.6, 2.4, 0xffb45a, 1.6, 8]] },
    /* the television tree on the lawn at the crossing of the two walks, two old chairs to watch it from */
    { key: 'dc_tv_tree', x: -302.4, z: 304.6, g: 7, face: 180, r: 1.8,
        with: [['psx_armchair_1', -1.7, 4, 16], ['psx_armchair_1', 1.2, 4.3, 344], ['tube_tv', -1.9, 1.7, 160, { noBlock: true }], ['tube_tv', 1.7, -1.4, 30, { noBlock: true }], ['hp_sunflower', 1.9, 1.2, 0, { noBlock: true }], ['hp_sunflower', 2.3, 0.4, 80, { noBlock: true }], ['rf_flower_1', -1.4, -1.8, 0, { noBlock: true }]],
        lamps: [[0.4, 1.6, 2.2, 0x4fe6ff, 3, 11], [-0.8, -1.6, 3, 0xb48cff, 2, 9]] }
];
const ring = (a, b, c) => (i, j, w, h) => { const d = Math.min(i, j, w - 1 - i, h - 1 - j); return d === 0 ? a : d % 2 ? b : c; }, check = (a, b) => (i, j) => (i + j) % 2 ? a : b;
const PAVING = [
    [136.5, 294, 154, 311.5, 6, ring(4, 5, 4)],                 // the scrap yard: rings round the head
    [168, 294, 182, 311.5, 3, check(4, null)],                  // the cement yard
    [-283.5, 266, -266, 283.5, 3, check(4, 5)],                 // the lot behind the corner shops
    [-350, 252, -336, 269.5, 3, ring(5, null, 4)],              // the Bus stop court
    [-259, 283.5, -231, 287, 3, check(5, 4)]                    // the strip under the Repair shops' lit wall
];

module.exports = function (o) {
    const { room } = o, props = room.props, T = room.terrain, say = [], tally = {}, n = k => { tally[k] = (tally[k] || 0) + 1; };
    const dOf = q => Object.keys(BOX).find(d => inBox(BOX[d], q.x, q.z)), arch = T.features.filter(f => f.k === 'arch' && dOf(f));
    /* the paint sheet */
    const P = T.paint, buf = Buffer.from(P.d, 'base64'), pi = (x, z) => Math.round((z - P.z0) / P.res) * P.nx + Math.round((x - P.x0) / P.res), cell = v => Math.floor(v / C) * C + C / 2, sheet = (x, z) => buf[pi(cell(x), cell(z))];

    RELIGHT.forEach(R => { const rows = arch.filter(f => f.id.includes(R[0]) && !/:in$|-in$/.test(f.id)); if (!rows.length) { say.push('no building ' + R[0]); return; } let i = 0;
        rows.forEach(f => f.parts.forEach(p => { const k = p.key || ''; if (p.kind === 'glass' || /^txt/.test(k)) return; const L = LIT(k);
            if (L) { p.key = L; p.tint = R[1][i++ % R[1].length]; p.glow = Math.max(+p.glow || 0, R[2]); p.gain = Math.max(+p.gain || 1, 1.35); n('lit'); return; }
            if (/DecalWindows(Factory|Residential)1a$/.test(k)) { p.tint = R[1][i++ % R[1].length]; p.glow = 0.8; p.gain = 1.8; n('lit'); return; }
            if (p.glow) return; const t = p.tint;
            if (R[3] && /PlasterWallPainted1a$/.test(k) && t != null && (t >> 16 & 255) < 90 && (t >> 8 & 255) < 90 && (t & 255) < 90) { p.tint = R[3]; n('trim'); }
            if (/^urban:(Brick|Concrete|Plaster|MetalCorr|MetalWall)/.test(k)) p.gain = Math.max(+p.gain || 1, R[4]); })); });

    /* the Church's tall side windows stood behind their own buttresses (one step for both): half a step on, they stand in the bays between, and light the walk */
    { const f = arch.find(q => /P00-00-B1-arch$/.test(q.id)); const more = []; let m = 0; if (f) f.parts.forEach(p => { if (p.n === 5 && Math.abs(Math.abs(p.p[0]) - 9.35) < 0.06 && p.p[2] === -8) { p.p = [p.p[0], p.p[1], -6]; p.n = 4; m++; if (/GlassWindow/.test(p.key)) { p.n = 2; p.step = [0, 0, 8]; more.push(Object.assign({}, p, { p: [p.p[0], p.p[1], -2], tint: 0xff8ac0 })); } } }); if (f) f.parts.push(...more);
        if (m !== 6) say.push('the church windows: ' + m + ' of 6 parts'); else [0xb48cff, 0xff8ac0, 0x8af0e0, 0xffc27a].forEach((c, i) => { props.push({ key: 'light_glow', x: -333 + 4 * i, z: 195.3, y: 14.8, floor: true, noBlock: true, light: { color: c, intensity: 1.8, dist: 7, y: 0 } }); n('lamps'); }); }

    WALLS.forEach(fn => { const k = fn(); T.features.push(k.row()); n('walls'); k.props.forEach(q => { props.push(q); n(q.key === 'light_glow' ? 'lamps' : 'props'); }); });

    /* 3 PLACES. A lamp = light only; a piece of a place clears nothing: what stood there is checked and printed */
    const put = (key, x, z, face, x2) => { props.push(Object.assign({ key, x, z, face: face || 0, floor: true }, x2)); n('props'); };
    const lamp = (x, z, y, color, intensity, dist) => { props.push({ key: 'light_glow', x, z, y, floor: true, noBlock: true, light: { color, intensity, dist, y: 0 } }); n('lamps'); };
    const clear = (what, x, z, r) => { props.forEach(q => { if (!q.y && q.key !== 'light_glow' && Math.hypot(q.x - x, q.z - z) < r) say.push(what + ' stands on ' + q.key + ' at ' + q.x + ', ' + q.z); }); T.features.forEach(q => { if (q.k === 'tree' && Math.hypot(q.x - x, q.z - z) < r) say.push(what + ' stands on a tree at ' + q.x + ', ' + q.z); }); };
    PLACES.forEach(p => { clear(p.key, p.x, p.z, p.r); put(p.key, p.x, p.z, p.face); (p.with || []).forEach(q => put(q[0], r3(p.x + q[1]), r3(p.z + q[2]), q[3], q[4])); (p.lamps || []).forEach(q => lamp(r3(p.x + q[0]), r3(p.z + q[1]), r3(p.g + q[2]), q[3], q[4], q[5])); });

    /* 4 PAVING: [x0, z0, x1, z1, the sheet it replaces, (i, j, w, h) -> a sheet code or null] */
    PAVING.forEach(r => { const w = Math.round((r[2] - r[0]) / C), h = Math.round((r[3] - r[1]) / C); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = pi(r[0] + i * C + C / 2, r[1] + j * C + C / 2); if (buf[k] !== r[4]) continue; const v = r[5](i, j, w, h); if (v != null) { buf[k] = v; n('paved'); } } });

    /* 5 GREEN: a ball bush = a clump of what grows on an empty lot */
    { let i = 0; const MIX = [['hp_sunflower', 'rf_flower_1', 'fern'], ['rf_flower_3', 'fern', 'rf_flower_1'], ['fern', 'hp_sunflower', 'rf_flower_3'], ['hp_sunflower', 'hp_sunflower', 'fern']];
        props.filter(q => q.key === 'leafy_bush' && dOf(q) === 'R').forEach(q => { const M = MIX[i % MIX.length], a0 = i * 1.9; q.key = M[0]; q.face = (i * 77) % 360; q.noBlock = true; q.floor = true;
            [1, 2, 0].forEach((m, j) => { const a = a0 + j * 2.1, d = 0.42 + 0.16 * ((i + j) % 3); props.push({ key: M[m], x: r3(q.x + Math.cos(a) * d), z: r3(q.z + Math.sin(a) * d), face: (i * 41 + j * 130) % 360, floor: true, noBlock: true }); }); i++; n('clumps'); }); }

    P.d = buf.toString('base64');
    return { tally, say };
};
