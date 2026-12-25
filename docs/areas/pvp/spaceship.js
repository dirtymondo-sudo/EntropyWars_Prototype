/* docs/areas/pvp/spaceship.js (2026-12-25): THE SPACESHIP'S PVP MAP, THE BRIDGE. mondo on the first, boxy drawing: "i just hate how square and boxy it
   looks"; this one, the CURVED ship, he approved ("Yes, build this one"). It is not cut from a story room but drawn here whole (`room`, not `from`):
   the ship's axis runs corner to corner of the 11 x 11 board, the glass bow over team 2's corner, the engines behind team 1's; the hull trims the two
   other corners. Its sheets, screens, orreries and sun are the story ship's (bake-spaceship.js).
   Build: node bake-pvp-map.js docs/areas/pvp/spaceship.js. Notes: docs/notes/maps-terrain-battle.md "THE SPACESHIP'S PVP MAP". */
'use strict';
const C = 3.5, LV = 1.75;
/* '#' the hull (no square), digits 0 well 1 deck 2 station; n crescent console, r reactor, m screen drum, h hologram */
const MAP = ['##221r11111', '#221111m111', '22h11111111', '211n000n1m1', '11100000111'];
MAP.push('r110000011r');
for (let i = 4; i >= 0; i--) MAP.push(MAP[i].split('').reverse().join(''));
MAP.forEach((r, y) => { if (r.length !== 11) throw new Error('row ' + y); });
const S = 11, r2 = v => Math.round(v * 100) / 100, X = u => r2((u - 5.5) * C), Z = v => r2((v - 5.5) * C);
const U = n => 'urban:' + n, P60 = 'panel60', PANEL2 = U('MetalPanel2a'), PLATE = U('MetalDiamondPlate1a'), GRATE = U('MetalGratingGrid1a'), RIB = U('MetalWallRibbed1a'), HAZ = U('MetalWarningStripe1'), CARPET = U('CarpetPlain1a'), VENT = U('VentCover1a');
const WHITE = 0xf6f4ee, DARK = 0x4a5058, ORANGE = 0xf07030, ICE = 0xcfeaff;
const P = [], F = [], props = [];
const box = (u, y, v, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [X(u), r2(y), Z(v)], size: [r2(w), r2(h), r2(d)], under: true }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; P.push(p); };
const cyl = (u, y, v, r, h, key, tint, x) => { const p = Object.assign({ s: 'cyl', p: [X(u), r2(y), Z(v)], r, h, seg: 16 }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; P.push(p); };
const ghost = (u0, v0, u1, v1, L, h) => { const w = (u1 - u0) * C - 0.2, d = (v1 - v0) * C - 0.2, n = Math.max(1, Math.round(d / 1.1)), t = r2(d / n), cx = X((u0 + u1) / 2), cz = Z((v0 + v1) / 2);
    for (let i = 0; i < n; i++) { const z = r2(cz - d / 2 + t * (i + 0.5)); F.push({ k: 'wall', x0: r2(cx - w / 2 + t / 2), z0: z, x1: r2(cx + w / 2 - t / 2), z1: z, t, ghost: true, rail: false, h, y: r2(L + h), y0: L }); } };
const dec = (key, u, v, face, L, x) => { const o = Object.assign({ key, x: X(u), z: Z(v), face: face || 0 }, x || {}); o.y = r2((L || 0) + (o.y || 0)); o.sunk = true; props.push(o); };
const scr = (view, u, v, face, L, w, h, y, x) => dec('ship_screen', u, v, face, L, Object.assign({ view, sw: w, sh: h, y }, x || {}));
const floor = (u0, v0, u1, v1, y, key, tint, uv, dy) => P.push({ s: 'quad', flat: true, p: [X((u0 + u1) / 2), r2(y + 0.015 + (dy || 0)), Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), r2((v1 - v0) * C)], key, tint, uv: uv || 3.5, gain: 1.7, glow: 0.22 });
const D1 = LV, D2 = 2 * LV;

const R2 = Math.SQRT1_2;
/* the ship's frame: s to the bow, t to starboard, in squares from the middle */
const W3 = (s, t) => [r2((s + t) * R2 * C), r2((-s + t) * R2 * C)];
const hw = s => { const a = s > 0 ? 15 : 11.6, p = s > 0 ? 1.75 : 2.6, q = Math.min(1, Math.abs(s) / a); return 6.7 * Math.pow(1 - Math.pow(q, p), 1 / (s > 0 ? 1.85 : 2.4)); };
/* the outline, evenly walked: bow, starboard, stern, port */
const dense = []; for (let i = 0; i <= 2000; i++) { const s = 15 - 26.6 * (0.5 - 0.5 * Math.cos(Math.PI * i / 2000)); dense.push([s, hw(s)]); }
let run = 0; const cum = dense.map((q, i) => i ? (run += Math.hypot(q[0] - dense[i - 1][0], q[1] - dense[i - 1][1])) : 0), NH = 48, half = [];
for (let i = 0, j = 0; i <= NH; i++) { const w = run * i / NH; while (j < 2000 && cum[j] < w) j++; half.push(dense[j]); }
const OUT = half.concat(half.slice(1, -1).reverse().map(q => [q[0], -q[1]])), NO = OUT.length, PTS = OUT.map(q => W3(q[0], q[1]));
const nrm = i => { const a = PTS[(i - 1 + NO) % NO], b = PTS[(i + 1) % NO], tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz); return [tz / l, -tx / l]; };
const N4 = PTS.map((p, i) => [p[0], p[1], r2(nrm(i)[0] * 100) / 100, r2(nrm(i)[1] * 100) / 100]);
/* ground: only the board's own squares; the rest is drawn */
/* the ground under a square, on the board and round it: the deck, the balconies' level on under the hull's rim beside them (else a balcony's edge square reads as a drop) */
const under = (u, v) => { const x = u - 5, z = v - 5, s = (x - z) * R2, t = Math.abs(x + z) * R2; return t < 5.6 && s > -10.2 && s < 11 ? 1 : t < 6.6 && Math.abs(s) < 4 ? 2 : null; };
const levelAt = (u, v) => { const c = (MAP[v] || '')[u]; return c == null || c === '#' ? under(u, v) : /[0-9]/.test(c) ? +c : c === 'n' ? 0 : 1; };   // (a console's square is low ground inside its wall: the round pool cuts its corner)
for (let v = -4; v < 15; v++) for (let u = -4; u < 15;) { const l = levelAt(u, v); let e = u + 1; while (e < 15 && levelAt(e, v) === l) e++; if (l !== null) F.push({ k: 'plateau', x: X((u + e) / 2), z: Z(v + 0.5), w: r2((e - u) * C + (l === 2 ? -0.35 : 0.3)), d: C + (l === 2 ? -0.35 : 0.3), h: l ? l * LV : 0.01, edge: 0.05 }); u = e; }
const FC = (x, z) => Math.round(180 - Math.atan2(x, z) * 180 / Math.PI);   // a prop's heading: 0 north, 90 east
[[0, 0], [10, 10]].forEach(q => F.push({ k: 'plateau', x: X(q[0] + (q[0] ? 0.3 : 0.7)), z: Z(q[1] + (q[1] ? 0.3 : 0.7)), w: 2.4, d: 2.4, h: 2 * LV, edge: 0.05 }));   // the two far corners are inside the hull: a wall, never a hole
const poly = (pts, y, h, key, tint, x) => P.push(Object.assign({ s: 'poly', p: [0, r2(y), 0], pts: pts.map(q => [r2(q[0]), r2(q[1])]), h, sides: false, key, tint, uv: 1.75, gain: 1.7, glow: 0.22 }, x || {}));
/* a floor between two closed lines, piece by piece (both walked by angle) */
const TAU = Math.PI * 2, NA = 96, ang = i => TAU * i / NA;
const outR = a => { let lo = 0, hi = 60; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2, x = Math.cos(a) * m / C, z = Math.sin(a) * m / C, s = (x - z) * R2, t = (x + z) * R2; if (s < 15 && s > -11.6 && Math.abs(t) < hw(s)) lo = m; else hi = m; } return lo; };
const wellR = a => 2.5 * C / Math.pow(Math.pow(Math.abs(Math.cos(a)), 2.6) + Math.pow(Math.abs(Math.sin(a)), 2.6), 1 / 2.6);   // a round pool, not a square one
const band = (fa, fb, y, key, tint, x) => { for (let i = 0; i < NA; i++) { const a = ang(i), b = ang(i + 1), q = (f, t) => [Math.cos(t) * f(t), Math.sin(t) * f(t)]; poly([q(fa, a), q(fb, a), q(fb, b), q(fa, b)], y, 0.02, key, tint, x); } };
const K = v => () => v * C;
band(K(4.75), a => outR(a) + 0.1, D1 - 0.01, P60, 0xb4bcc4);
band(K(4.6), K(4.75), D1 - 0.01, null, ICE, { glow: 0.9 });
band(K(3.75), K(4.6), D1 - 0.01, P60, 0xf0f2f4);
band(wellR, K(3.75), D1 - 0.01, CARPET, 0xffa060, { uv: 3.5, gain: 2.6, glow: 0.3 });
band(K(0.01), a => wellR(a) + 0.05, 0.02, GRATE, 0x9fb4c4);
band(K(1.9), K(2.02), 0.05, null, ICE, { glow: 1 }); band(K(1.0), K(1.08), 0.05, null, ORANGE, { glow: 0.9 });
/* the well's round wall */
const wl = []; for (let i = 0; i < NA; i++) { const a = ang(i), r = wellR(a); wl.push([r2(Math.cos(a) * r), r2(Math.sin(a) * r)]); }
P.push({ s: 'sweep', path: wl, closed: true, prof: [[0, 0], [0, 1.5]], key: P60, tint: WHITE, ds: true, uv: 1.75, gain: 1.3, glow: 0.15 }, { s: 'sweep', path: wl, closed: true, prof: [[-0.12, 1.5], [-0.12, 1.8], [0.2, 1.8]], key: P60, tint: ORANGE, ds: true, gain: 1.35, glow: 0.15 }, { s: 'sweep', path: wl, closed: true, prof: [[-0.04, 0.12], [-0.04, 0.24]], tint: ICE, glow: 1, ds: true });
/* the racing line, stern to bow, broken at the well */
[-1, 1].forEach(k => [[5.0, k > 0 ? 12.2 : 9.6]].forEach(q => [-0.22, 0.22].forEach(t => poly([W3(k * q[0], t - 0.05), W3(k * q[1], t - 0.05), W3(k * q[1], t + 0.05), W3(k * q[0], t + 0.05)], D1 + 0.02, 0.02, null, ORANGE, { glow: 0.5 }))));
/* the stations: tops, faces, lit edges; the bit of deck between them and the hull goes up with them */
[-1, 1].forEach(k => {
    let L = [[4, -3], [4, 1], [3, 1], [3, 2], [2, 2], [2, 3], [1, 3], [1, 4], [-3, 4]];   // the station's front in squares, its corners cut round
    for (let n = 0; n < 3; n++) { const o = [L[0]]; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(L[L.length - 1]); L = o; }
    L = [].concat(...L.slice(0, -1).map((a, i) => { const b = L[i + 1], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12)); return [...Array(m)].map((_, h) => [a[0] + (b[0] - a[0]) * h / m, a[1] + (b[1] - a[1]) * h / m]); }));
    let Q = L.map(q => [(q[0] - q[1]) * R2, (q[0] + q[1] - 10.8) * R2]).filter(q => -q[1] < hw(q[0]) + 0.05).map(q => [q[0] * -k, q[1] * -k]);
    for (let i = 0; i + 1 < Q.length; i++) { const e = q => W3(q[0], k * (hw(-k * q[0]) + 0.1)), a = Q[i], b = Q[i + 1]; if (Math.abs(a[0] - b[0]) < 0.004) continue; const ea = W3(a[0], k * (hw(a[0]) + 0.1)), eb = W3(b[0], k * (hw(b[0]) + 0.1)); poly([W3(a[0], a[1]), ea, eb, W3(b[0], b[1])], D2, 0.02, P60, 0x86b4c8); }
    const F2 = Q.map(q => W3(q[0], q[1])), sg = 1, S = (prof, key, tint, x) => P.push(Object.assign({ s: 'sweep', path: F2, prof: prof.map(q => [q[0] * sg, q[1]]), key, tint, ds: true, uv: 1.75, gain: 1.25 }, x || {}));
    S([[0, D1], [0, D2 - 0.2]], P60, WHITE); S([[-0.09, D2 - 0.24], [-0.09, D2 + 0.03], [0.09, D2 + 0.03], [0.09, D2 - 0.24]], P60, ORANGE, { gain: 1.4, glow: 0.2 }); S([[-0.06, D1 + 0.1], [-0.06, D1 + 0.2], [0.06, D1 + 0.2], [0.06, D1 + 0.1]], null, ICE, { glow: 1 });
});
/* the covers, every one round */
MAP.forEach((row, v) => [...row].forEach((c, u) => { if (c === '#') ghost(u, v, u + 1, v + 1, D2, 2.5); if (/[0-9#]/.test(c)) return; const L = LV, cu = u + 0.5, cv = v + 0.5; ghost(u, v, u + 1, v + 1, c === 'n' ? 0 : L, { n: 3.2, r: 3, m: 2.4, h: 3 }[c]);
    if (c === 'n') { const sx = u < 5 ? -1 : 1, sz = v < 5 ? -1 : 1, ox = r2(sx * 1.5 * C), oz = r2(sz * 1.5 * C), a0 = Math.atan2(sz, sx) * 180 / Math.PI - 45;
        const A = (r, ri, y, h, key, tint, x) => P.push(Object.assign({ s: 'cyl', p: [ox, r2(D1 + y), oz], r, ri, h, a0, arc: 90, seg: 40, key, tint, uv: 1.75, gain: 1.3 }, x || {}));
        A(4.75, 3.62, 0, 0.95, P60, WHITE); A(4.85, 3.55, 0.95, 0.1, PANEL2, DARK); A(4.78, 4.45, 1.05, 0.6, P60, WHITE); A(4.8, 3.6, 0.4, 0.08, null, ORANGE, { glow: 0.7 });
        for (let i = 0; i < 5; i++) { const a = (a0 + 9 + i * 18) * Math.PI / 180; props.push({ key: 'ship_screen', x: r2(ox + Math.cos(a) * 4.4), z: r2(oz + Math.sin(a) * 4.4), y: r2(D1 + 1.36), face: FC(-Math.cos(a), -Math.sin(a)), sunk: true, view: ['radar', 'wave', 'chart', 'power', 'vitals'][i], sw: 1.2, sh: 0.5 }); } 
        for (let i = 0; i < 10; i++) { const a = (a0 + 5 + i * 9) * Math.PI / 180; P.push({ s: 'cyl', p: [r2(ox + Math.cos(a) * 3.95), r2(D1 + 1.05), r2(oz + Math.sin(a) * 3.95)], r: 0.09, h: 0.07, seg: 8, tint: [0xff5030, 0xffd040, 0xf0f0f0, 0x50c0ff][i % 4], glow: 0.7 }); } }
    if (c === 'h') { cyl(cu, L, cv, 1.62, 0.4, P60, WHITE, { seg: 40, gain: 1.3, uv: 1.75 }); cyl(cu, L + 0.4, cv, 1.64, 0.08, null, ORANGE, { seg: 40, glow: 0.6 }); dec('mlt_orrery', cu, cv, 0, L, { h: 3.6, y: 0.4 }); }
    if (c === 'r') { cyl(cu, L, cv, 1.55, 0.6, P60, WHITE, { seg: 40, gain: 1.4 }); cyl(cu, L + 0.6, cv, 1.25, 0.2, PANEL2, 0x707880, { seg: 40 }); cyl(cu, L + 0.6, cv, 0.5, 2.0, null, 0x7fe0ff, { glow: 1, seg: 20 }); [1.0, 1.6, 2.2].forEach(y => cyl(cu, L + y, cv, 1.05, 0.14, P60, ORANGE, { ri: 0.86, seg: 40, gain: 1.35 })); cyl(cu, L + 2.6, cv, 1.25, 0.45, P60, WHITE, { seg: 40, gain: 1.3, r2: 0.7 }); }
    if (c === 'm') { cyl(cu, L, cv, 1.6, 0.5, P60, WHITE, { seg: 40, gain: 1.3, r2: 1.25 }); cyl(cu, L + 0.5, cv, 1.0, 1.7, PANEL2, DARK, { seg: 40 }); cyl(cu, L + 2.2, cv, 1.2, 0.12, P60, ORANGE, { seg: 40, gain: 1.4 }); cyl(cu, L + 2.32, cv, 1.12, 0.3, P60, WHITE, { seg: 40, r2: 0.7, gain: 1.35 }); for (let i = 0; i < 6; i++) { const a = i * 60, s = Math.sin(a * Math.PI / 180), k = Math.cos(a * Math.PI / 180); props.push({ key: 'ship_screen', x: r2(X(cu) + s * 1.04), z: r2(Z(cv) + k * 1.04), y: r2(L + 1.35), face: 180 - a, sunk: true, view: ['radar', 'wave', 'ship'][i % 3], sw: 1.0, sh: 1.2 }); } }
}));
/* ── the hull: one smooth shell round the whole outline ── */
const shell = (prof, key, tint, x) => P.push(Object.assign({ s: 'sweep', path: N4, closed: true, prof, key, tint, ds: true, uv: 3.5, gain: 1.25, glow: 0.2 }, x || {}));
const WT = 2.5;
shell([[0, D1], [0.45, D1 + 0.7], [0.55, D1 + 1.4], [0.3, D1 + 2.1], [0, D1 + WT]], P60, WHITE);
shell([[0, D1 + WT], [0.1, D1 + WT + 0.25], [0.8, D1 + WT + 0.25], [1.3, D1 + WT - 0.1]], P60, ORANGE, { gain: 1.35 });
shell([[1.3, D1 + WT - 0.1], [2.6, D1 + 1.2], [3.4, 0], [3.3, -1.6]], P60, WHITE, { uv: 3.5 });
shell([[3.3, -1.6], [3.32, -1.9]], null, ICE, { glow: 1 });
shell([[3.32, -1.9], [2.2, -3.8], [-1, -5.8], [-6, -7.6], [-13, -8.8], [-22, -9.2]], PANEL2, 0x7c868f, { gain: 1.5 });
shell([[0.35, D1 + 0.12], [0.3, D1 + 0.24]], null, ICE, { glow: 1 });
/* lit windows along the outside */
for (let i = 1; i < NO; i += 2) P.push({ s: 'sweep', path: [N4[i], N4[(i + 1) % NO]].map((a, n) => { const b = N4[(i + 1 - n) % NO], f = 0.22; return [r2(a[0] + (b[0] - a[0]) * f), r2(a[1] + (b[1] - a[1]) * f), a[2], a[3]]; }), prof: [[3.02, 1.0], [3.24, 0.45]], tint: i % 6 === 1 ? 0xffc070 : 0xffe6b0, glow: 1, ds: true });
/* ribs inside the wall */
for (let i = 2; i < NO; i += 4) { const a = N4[i], b = [a[3], -a[2]], w = 0.22, pr = [[-0.15, D1], [0.2, D1 + 0.7], [0.3, D1 + 1.4], [0.05, D1 + 2.1], [-0.2, D1 + WT]]; P.push({ s: 'sweep', path: [[r2(a[0] - b[0] * w), r2(a[1] - b[1] * w), a[2], a[3]], [r2(a[0] + b[0] * w), r2(a[1] + b[1] * w), a[2], a[3]]], prof: pr, key: P60, tint: 0xd8d4c8, ds: true, gain: 1.25 }); }
/* THE WINDSHIELD: glass that climbs out of the hull amidships and closes over the bow */
const top = s => { const k = Math.max(0, Math.min(1, (s - 1.5) / 9)); return 8.2 * k * k * (3 - 2 * k); }, lean = y => -0.075 * y * y;
const gp = h => [0, 0.34, 0.67, 1].map(k => [r2(lean(h * k)), r2(D1 + WT + 0.2 + h * k)]);
for (let i = 0; i < NO; i++) { const j = (i + 1) % NO, ha = top(OUT[i][0]), hb = top(OUT[j][0]), h = (ha + hb) / 2; if (h < 0.15) continue;
    P.push({ s: 'sweep', path: [N4[i], N4[j]], prof: gp(h), tint: 0x30506a, kind: 'clear', ds: true });
    const A = [N4[i][0] + N4[i][2] * lean(ha), N4[i][1] + N4[i][3] * lean(ha)], B = [N4[j][0] + N4[j][2] * lean(hb), N4[j][1] + N4[j][3] * lean(hb)], L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    P.push({ s: 'box', p: [r2((A[0] + B[0]) / 2), r2(D1 + WT + h), r2((A[1] + B[1]) / 2)], size: [0.55, 0.42, r2(L + 0.12)], ry: r2(-Math.atan2(B[0] - A[0], B[1] - A[1]) * 180 / Math.PI), shear: [r2(hb - ha), r2(L)], key: P60, tint: WHITE, gain: 1.4, glow: 0.15, under: true });
    if (i % 3 === 0 && ha > 0.4) { const a = N4[i], b = [a[3], -a[2]], w = 0.16; P.push({ s: 'sweep', path: [[r2(a[0] - b[0] * w), r2(a[1] - b[1] * w), a[2], a[3]], [r2(a[0] + b[0] * w), r2(a[1] + b[1] * w), a[2], a[3]]], prof: gp(ha).map(q => [q[0] - 0.08, q[1]]), key: PANEL2, tint: 0xb8bcc0, ds: true }); } }
/* the pilots' dash, one curve under the glass */
const bow = []; for (let i = -13; i <= 13; i++) bow.push(N4[(i + NO) % NO]);
P.push({ s: 'sweep', path: bow, prof: [[-2.5, D1], [-2.5, D1 + 0.85], [-2.7, D1 + 0.95], [-1.3, D1 + 1.1], [-1.1, D1 + 1.75], [-0.6, D1 + 1.75]], keys: [P60, P60, PANEL2, PANEL2, P60], tints: [WHITE, ORANGE, DARK, DARK, WHITE], key: P60, tint: WHITE, ds: true, uv: 1.75, gain: 1.3 });
for (let i = -11; i <= 11; i += 2) { const a = N4[(i + NO) % NO]; props.push({ key: 'ship_screen', x: r2(a[0] - a[2] * 1.32), z: r2(a[1] - a[3] * 1.32), y: r2(D1 + 1.42), face: FC(-a[2], -a[3]), sunk: true, view: 'dash', sw: 2.2, sh: 0.42 }); }
[[11.3, -1.4], [11.3, 1.4], [10.0, 0]].forEach(q => { const w = W3(q[0], q[1]); props.push({ key: 'meshy_ejection_seat', x: w[0], z: w[1], y: D1, face: 45, sunk: true, h: 1.62 }); });
/* screens on the side walls */
[17, 21, 25, 29, 33, 37].forEach((k, n) => [k, NO - k].forEach((i, m) => { const a = N4[i]; if (Math.abs(OUT[i][0]) < 3.4) return; props.push({ key: 'ship_screen', x: r2(a[0] - a[2] * 0.1), z: r2(a[1] - a[3] * 0.1), y: r2(D1 + 1.3), face: FC(-a[2], -a[3]), sunk: true, view: ['chart', 'ship', 'wave', 'radar', 'power', 'chart'][(n + m) % 6], sw: 2.6, sh: 1.5 }); }));
/* the stern: the main reactor in its round bay */
{ const w = W3(-10.1, 0), c = (r, y, h, key, tint, x) => P.push(Object.assign({ s: 'cyl', p: [w[0], r2(D1 + y), w[1]], r, h, seg: 36, key, tint, gain: 1.35 }, x || {})); c(2.6, 0, 0.7, P60, WHITE, { r2: 2.2 }); c(0.85, 0.7, 2.9, null, 0x7fe0ff, { glow: 1 }); [1.2, 2.0, 2.8].forEach(y => c(1.7, y, 0.18, P60, ORANGE, { ri: 1.4 })); c(2.0, 3.5, 0.6, P60, WHITE, { r2: 1.2 }); }
/* ── outside: swept wings and four round engines ── */
[-1, 1].forEach(k => { const pts = [], Q = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * t * (1 - t) * b + t * t * c;
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(W3(Q(5, -1, -13, t), k * Q(6.6, 13.5, 16, t))); } pts.push(W3(-14.6, k * 15.9)); pts.push(W3(-9.5, k * 5.2));
    const cen = pts.slice(); cen.unshift(cen.pop());
    P.push({ s: 'poly', p: [0, -2.6, 0], pts: cen, h: 0.9, key: P60, tint: ORANGE, gain: 1.4, glow: 0.12, uv: 7, under: true });
    P.push({ s: 'poly', p: [0, -1.68, 0], pts: cen.map(q => { const s = (q[0] - q[1]) * R2 / C, t = (q[0] + q[1]) * R2 / C; return W3(s * 0.9 - 0.75, k * 0.6 + t * 0.9); }), h: 0.06, key: P60, tint: 0xd8dee4, uv: 3.5, gain: 1.6, glow: 0.2 }); });
const tube = (s0, s1, t, y, r, key, tint, x) => { const pr = []; for (let i = 0; i <= 20; i++) pr.push([r2(Math.cos(TAU * i / 20) * r), r2(y + Math.sin(TAU * i / 20) * r)]); P.push(Object.assign({ s: 'sweep', path: [W3(s0, t), W3(s1, t)], prof: pr, key, tint, ds: true, uv: 3.5, gain: 1.4 }, x || {})); };
[[-13.2, 13.4, -2.1, 1.7], [-12.6, 3.0, -2.6, 2.3]].forEach(q => [-1, 1].forEach(k => { const t = k * q[1], s = q[0], r = q[3]; tube(s + (q[1] > 5 ? 5 : 3), s, t, q[2], r, P60, WHITE); tube(s + 0.35, s - 0.25, t, q[2], r * 1.12, P60, ORANGE); tube(s + 0.1, s - 0.1, t, q[2], r * 0.8, null, 0xbfeaff, { glow: 1 }); [[1.4, 0.72, 0xa8dcff], [2.8, 0.5, 0x58a8ff], [4.6, 0.28, 0x2f70e8]].forEach(z => tube(s, s - z[0], t, q[2], r * z[1], null, z[2], { glow: 1, kind: 'clear' })); }));
{ props.push({ key: 'ship_space', open: true, x: -12, z: -46, y: -25, face: 165, sunk: true }); }
[[0, 0], [5, 0], [-5, 0], [0, 4], [0, -4], [9.5, 0], [-8.5, 0]].forEach(q => { const w = W3(q[0], q[1]); props.push({ key: 'ship_lamp', x: w[0], z: w[1], ceil: true, y: 10, light: { intensity: 0.16 } }); });
const W = 33 * C, D = 33 * C;
const room = { label: 'THE SPACESHIP', sub: 'THE PVP BOARD · THE BRIDGE', kind: 'box', noWalkers: true, placed: true,
    shell: { w: W, d: D, h: 24, wallH: 24, open: true, edge: 'open', matte: true, floor: 'metal', wall: 'metal', dado: 'metal', trim: 'metal', ceiling: 'ceiling', apron: 'metal', skirt: 'metal', apronColor: 0x020204, floorColor: 0x50565c, pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xe6eeff, ambient: 1.0, night: 0 }, sky: { night: 1, lock: true, tint: 0x02030a, tintAmt: 1, stars: 1.6, nebula: 0.25, scenery: 'none', doors: false }, plate: { x: 0, z: 0, y: 4 }, look: '@@HQ_ROOM_LOOKS.spaceship@@' },
    terrain: { res: 0.4375, oddField: true, floor: 'metal', cliff: RIB, path: 'metal', noise: { amp: 0, scale: 6 }, base: -2.5, void: { lip: 0.6, fall: -8 }, float: { bare: true },
        features: F.concat([{ k: 'arch', id: 'ship:pvp', x: 0, z: 0, y: 0, parts: P }]) },
    doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(1.5), z: Z(9.5), y: D1, face: 0 },
    battle: { on: true, pvp: true, label: 'Spaceship', site: 'prebuilt_derelict', S: 11, sq: 3.5, x: 0, z: 0, layout: 'corner', p1: [[1, 9], [0, 9], [2, 9], [0, 10], [2, 10]], p2: [[9, 1], [10, 1], [8, 1], [10, 0], [8, 0]], cube1: [1, 10], cube2: [9, 0], nexus: [4, 4] } };
module.exports = { id: 'pvp_spaceship', site: 'prebuilt_derelict', room, MAP, PTS };
