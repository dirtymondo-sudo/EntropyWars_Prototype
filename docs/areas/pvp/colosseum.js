/* docs/areas/pvp/colosseum.js: THE COLOSSEUM, a STANDARD map (13 x 13, corner starts): the arena floor of the Vatican's Colosseum.
     node bake-pvp-map.js docs/areas/pvp/colosseum.js
   The story's arena is 9 squares wide, too narrow for the board, so nothing is cut: the story building's own tool (docs/areas/afterlife/districts/O.js
   `make`) is run again round a wider oval. THE OVAL LIES CORNER TO CORNER: its long way joins the two starts (a gate behind each), its long walls close the
   two free corners, so the arena's curve is the shape of the place and the board's square never shows.
   THIS FILE'S FRAME: u = along the oval toward team 2 (north-east), v = across it toward player 1's camera (south-east); every row is laid with rot 315.
   Notes: docs/notes/areas-complexes.md "THE COLOSSEUM, THE PVP MAP". */
'use strict';
const { make } = require('../afterlife/districts/O.js');
const id = 'pvp_colosseum', from = 'site_prebuilt_vatican_plots', S = 13, C = 3.5, L = 1.75, N = 55, HALF = N * C / 2;
/* THE PLAN, north at the top, the same turned half round (change a letter AND its half turn). # the arena's wall · 1 / 2 the victors' stand under each box ·
   L a lift stage come up out of the sand (one level) · C a broken column · D a fallen column (two squares) · W a beast wagon (two squares) · P a lion */
const BOARD = [
    '####1........',
    '###21..C.....',
    '##21.........',
    '#21...LL.D.C.',
    '11....LL.D...',
    '...P.......W.',
    '.W.........W.',
    '.W.......P...',
    '...D.LL....11',
    '.C.D.LL...12#',
    '.........12##',
    '.....C..12###',
    '........1####'];
const TALL = { C: 4, D: 1.5, W: 3, P: 3.5 };
const OV = { a: 36, b: 22.75, r1: 14, out: 28 }, NB = 72, B = make(OV, NB), { pt, PATH, GATES, BND } = B.oval;
const TAU = Math.PI * 2, H2 = Math.SQRT1_2, r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; }, r3 = v => Math.round(v * 1000) / 1000;
const XZ = (u, v) => [H2 * (u + v), H2 * (v - u)], UV = (x, z) => [H2 * (x - z), H2 * (x + z)], c = i => (i - 6) * C;
const inside = (u, v, d) => { const th = near(u, v), p = pt(th, 0); return (u - p[0]) * Math.cos(th) + (v - p[1]) * Math.sin(th) < (d || 0); };   // within d metres of the arena's edge
/* the normal of the oval's point nearest to (u, v) */
function near(u, v) { let b = 0, m = 1e9; for (let i = 0; i < 360; i++) { const t = i * TAU / 360, p = pt(t, 0), q = (p[0] - u) ** 2 + (p[1] - v) ** 2; if (q < m) { m = q; b = t; } } return b; }
const depth = (u, v) => { const th = near(u, v), p = pt(th, 0); return (u - p[0]) * Math.cos(th) + (v - p[1]) * Math.sin(th); };
/* THE VICTORS' STANDS: two round steps out of the long wall under each box: [the circle's middle (v), its radius, its height] */
const STANDS = [[11.2 * C, 6.78 * C, L], [10.3 * C, 5 * C, 2 * L]];

const ASH = 'calm_castle', SM = 'calm_marble', SAND = 'calm_sand', GD = 'gold', WOOD = 'urban:WoodFlooring2a';
const mS = x => Object.assign({ gain: 1.6, uv: 5 }, x), T_SM = 0xfff3e0, RED = 0x9c3526, CLOTH = 0x8e1f1f, IRON = 0x3a3630;
function parts() {
    const P = [], add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; if (x) Object.assign(o, x); P.push(o); return o; };
    return { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r: r2(r), h: r2(h) }, key, tint, o),
        dome: (x, y, z, r, h, key, tint, o) => add({ s: 'dome', p: [r2(x), r2(y), r2(z)], r: r2(r), h: r2(h) }, key, tint, o),
        roof: (form, x, y, z, w, h, d, key, tint, o) => add({ s: 'roof', form, p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], roof: true }, key, tint, o),
        poly: (pts, y, h, key, tint, o) => add({ s: 'poly', p: [0, r2(y), 0], pts: pts.map(q => [r2(q[0]), r2(q[1])]), h: r2(h) }, key, tint, o),
        sweep: (path, prof, key, tint, o) => add({ s: 'sweep', p: [0, 0, 0], path, prof: prof.map(q => [r3(q[0]), r3(q[1])]) }, key, tint, o),
        sign: (words, x, y, z, w, h, fg, bg, font, o) => { P.push(Object.assign({ s: 'quad', p: [r2(x), r2(y), r2(z)], size: [w, h], key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||' + (font || 'serif'), uv: 'fit', kind: 'wall' }, o || {})); } };
}

function whole(src) {
    const F = [], P = [];
    const row = (n, u, v, rot, y, fn, o) => { const a = parts(); fn(a); const [x, z] = XZ(u, v), q = Object.assign({ k: 'arch', id: 'pvpcol:' + n, x: r2(x), z: r2(z), rot: ((rot || 0) + 315) % 360, y: r2(y || 0), parts: a.P }, o || {}); F.push(q); return q; };
    const at = (n, x, z, y, fn, o) => row(n, ...UV(x, z), 45, y, fn, o);   // a row on the board's own lines
    const prop = (key, u, v, o) => { const [x, z] = XZ(u, v), q = Object.assign({ key, x: r2(x), z: r2(z), noBlock: true, foot: 0, sunk: true }, o || {}); q.face = ((o && o.face || 0) + 315) % 360; P.push(q); };
    const face = (u, v) => Math.round(Math.atan2(u, -v) * 180 / Math.PI);

    /* ════ THE BUILDING, the story's own section round this oval; the parts nobody sees from the sand are left out ════ */
    B.build({ gx: () => 0, gz: () => 0, r2, count: {}, feat: () => {}, look: (n, x, z, rot, y, fn) => {
        const a = parts(); fn(a); const [X, Z] = XZ(x, z), q = { k: 'arch', id: 'pvpcol:' + n, x: r2(X), z: r2(Z), rot: ((rot || 0) + 315) % 360, y: 0, parts: a.P };
        if (n === 'podium') q.parts = a.P.filter(p => !(p.s === 'box' && p.p[1] < 0.1));     // the story's trapdoors: this board has its own stages
        if (/^gate_[ns]$/.test(n)) q.parts = q.parts.filter(p => !(p.p[1] >= 9 && p.p[2] < 9) && !(p.p[1] >= 6 && Math.abs(p.p[0]) === 3.7));   // no canopy: from the other side's seat it stood between the camera and the board
        if (n !== 'corridor') F.push(q); return q; } });
    /* THE SEATS: a sweep a row (the story draws them as the walls it walks on). The rows lower than a gate's platform stop at the two end gates */
    row('seats', 0, 0, 0, 0, a => {
        const cut = (d, w) => { const th = Math.asin((w || 3.62) / (OV.r1 + d)), P2 = []; for (const [t0, t1] of [[th, Math.PI - th], [Math.PI + th, TAU - th]]) { const n = 90, l = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, p = pt(t, 0); l.push([r3(p[0]), r3(p[1]), r3(Math.cos(t)), r3(Math.sin(t))]); } P2.push(l); } return P2; };
        B.oval.RINGS.forEach((G, k) => { if (G.id === 'gallery') return; const y0 = k ? B.oval.RINGS[k - 1].top : 0, prof = [[G.d0, k ? y0 : 3.5], [G.d0, G.top], [G.d1 + 0.05, G.top]].slice(k ? 0 : 1);
            const flat = G.id === 'podium' || G.id === 'walk', o = mS({ ud: G.d0, gain: flat ? 1.6 : k % 2 ? 1.5 : 1.25, tint: flat ? 0xfff6e6 : k % 2 ? 0xf6e8cc : 0xdcc8a4 });
            if (G.top < 6.45) cut(G.d0).forEach(l => a.sweep(l, prof, SM, o.tint, o)); else a.sweep('o', prof, SM, o.tint, Object.assign({ closed: true }, o)); });
        a.sweep('o', [[21, 13.4], [21, 14.02]], SM, T_SM, mS({ closed: true, ud: 21 }));
        /* THE CROWD: a ribbon of people a row (art/crowd.py: the game's own units), the front of it seen from across the sand, the back of it from behind */
        let n = 0; B.oval.RINGS.forEach((G, k) => { if (!/^(low|up)/.test(G.id)) return; const y = G.top, d = r3(G.d0 + 0.42), w = 14.4 + (k % 4) * 0.7, h = 1.8 + (k % 3) * 0.06, S3 = 'abc'[n++ % 3];
            for (const back of [false, true]) { const o = { ud: d, uv: [w, r3(h * 1.03)], kind: 'over', gain: 1.9, glow: 0.12, flip: back }, prof = [[d, y - 0.02], [d, r3(y - 0.02 + h)]], key = 'hq:crowd_' + S3 + (back ? 'b' : 'f');
                if (d < 10.6) cut(d, 4.7).flatMap(l => d > 8.3 ? [l] : [l.filter(q => q[0] + q[2] * d > 4.6), l.filter(q => q[0] + q[2] * d < -4.6)]).forEach(l => a.sweep(l, prof, key, 0xffffff, o)); else a.sweep('o', prof, key, 0xffffff, Object.assign({ closed: true }, o)); } });
        /* the red cloths over the podium's parapet, a gold hem on each */
        const CL = BND.filter((v, i) => i % 4 === 2).map(v => v).filter(v => Math.abs(PATH[v][1]) < OV.b + 1 && Math.abs(PATH[v][0]) > 7 && Math.abs(PATH[v][1]) > 6);
        a.box(0, 1.5, 0, 1.7, 3.0, 0.07, null, CLOTH, { glow: 0.12, along: { path: 'o', at: CL, off: -0.16 } }); a.box(0, 1.38, 0, 1.7, 0.16, 0.09, GD, null, { gain: 1.5, glow: 0.3, along: { path: 'o', at: CL, off: -0.16 } });
        a.cyl(0, 2.6, 0, 0.42, 0.05, GD, null, { gain: 1.4, glow: 0.3, along: { path: 'o', at: [], off: 0 } });
        a.P.pop();
    }).paths = { o: PATH };
    /* the end gates: the tunnel's walls, a raised grille; the two boxes: their doors are walled by the victors' stand */
    GATES.forEach(g => row('gatein_' + g.k, g.u[0] * g.ar, g.u[1] * g.ar, g.rot, 0, a => {
        a.box(0, 6.01, 3.7, 7.0, 0.03, 7.2, GD, null, { gain: 1.5, glow: 0.2 }); a.box(0, 6.02, 3.7, 6.5, 0.04, 6.7, null, CLOTH, { glow: 0.12 });   // the red cloth on the platform over the gate
        if (g.box) { a.box(0, 0, 0.12, 6.2, 5.6, 0.3, SM, RED, mS({ uv: 3.5 })); a.box(0, 3.5, -0.08, 2.5, 1.9, 0.1, null, CLOTH, { glow: 0.15 }); a.cyl(0, 4.35, -0.16, 0.01, 0.01, GD, null); a.P.pop(); return; }
        [-1, 1].forEach(k => a.box(k * 3.3, 0, 11.5, 0.6, 6, 23.6, ASH, 0xa59883, { gain: 2.4, uv: 7 }));
        for (let i = -5; i <= 5; i++) a.box(i * 0.55, 3.3, 0.7, 0.13, 2.3, 0.13, null, IRON, {}); for (let i = 0; i < 3; i++) a.box(0, 3.6 + i * 0.75, 0.7, 6, 0.13, 0.11, null, IRON, {});
        for (let i = -5; i <= 5; i++) a.cyl(i * 0.55, 3.0, 0.7, 0.02, 0.3, null, IRON, { r2: 0.11, seg: 4 });
    }));

    /* ════ THE SAND: a raked ring round the middle, the marks of the wheels ════ */
    row('rings', 0, 0, 0, 0, a => { const ring = (ri, r, tint, g) => { for (let q = 0; q < 4; q++) a.cyl(0, 0.065, 0, r, 0.015, SAND, tint, { ri, a0: q * 90, arc: 90, seg: 96, sides: false, gain: g, uv: 7 }); };
        ring(8.3, 8.75, 0x9c3526, 1.9); ring(9.05, 9.2, 0x9c3526, 1.9); ring(0.01, 8.3, 0xffe2b0, 1.75);
        const lap = []; for (let i = 0; i <= 96; i++) { const t = i * TAU / 96, p = pt(t, -3.4); lap.push([r3(p[0]), r3(p[1]), r3(Math.cos(t)), r3(Math.sin(t))]); }
        for (const d of [0, 1.5]) a.sweep(lap, [[d, 0.07], [d + 0.34, 0.07]], SAND, 0xd9ab72, { gain: 1.6, uv: 7 }); });

    /* ════ THE TWO VICTORS' STANDS, under the Emperor's box and the box across from it ════ */
    for (const s of [-1, 1]) row('stand' + s, 0, 0, 0, 0, a => STANDS.forEach(([m, R, y], i) => {
        const y0 = i * L, g = Math.acos((m - OV.b - 0.6) / R), n = 40, arc = []; for (let k = 0; k <= n; k++) { const q = -g + 2 * g * k / n; arc.push([R * Math.sin(q), m - R * Math.cos(q), -Math.sin(q), Math.cos(q)]); }
        const line = arc.map(p => [r3(p[0]), r3(s * p[1]), r3(p[2]), r3(s * p[3])]), sw = (prof, key, tint, x) => a.sweep(line, prof, key, tint, Object.assign({ ds: true, uv: 3.5 }, x));
        a.poly(line.map(p => [p[0], p[1]]), y - 0.02, 0.05, SM, i ? 0xfff0d4 : 0xfff8ea, mS({ sides: false, uv: 3.5 }));
        sw([[0, y0], [0, y0 + 0.3]], SM, T_SM, { gain: 1.6 }); sw([[0.02, y0 + 0.3], [0.02, y - 0.35]], SM, RED, { gain: 1.7 }); sw([[-0.14, y - 0.35], [-0.14, y + 0.05], [0.25, y + 0.05]], SM, T_SM, { gain: 1.7 }); sw([[-0.17, y - 0.2], [-0.17, y - 0.1]], GD, null, { gain: 1.6, glow: 0.35 });
        if (i) { const k = 5; for (let j = 0; j < k; j++) { const q = -g * 0.62 + 1.24 * g * j / (k - 1), u = (R - 0.9) * Math.sin(q); if (Math.abs(u) < 3) continue; } a.box(0, y + 0.035, s * (OV.b - 2.6), 3.2, 0.02, 5.2, null, CLOTH, { glow: 0.12 }); a.box(0, y + 0.03, s * (OV.b - 2.6), 3.6, 0.02, 5.4, GD, null, { gain: 1.5, glow: 0.25 }); }
    }));

    /* ════ THE COVER ════ */
    const seen = new Set(), sq = (x, y) => [c(x), c(y)];
    BOARD.forEach((r, y) => [...r].forEach((k, x) => { const [X, Z] = sq(x, y), n = k + x + '_' + y, two = y > 6 || (y === 6 && x > 6);
        if (seen.has(x + ',' + y)) return;
        if (k === 'C') at('col' + n, X, Z, 0, a => {   // drums on a moulded base, the shaft broken off
            a.cyl(0, 0, 0, 1.62, 0.28, SM, T_SM, mS({ seg: 28 })); a.cyl(0, 0.28, 0, 1.3, 0.3, SM, T_SM, mS({ r2: 1.42, seg: 28 })); a.cyl(0, 0.58, 0, 1.36, 0.22, SM, T_SM, mS({ r2: 1.12, seg: 28 }));
            [[0.8, 1.35, 0, 0], [2.17, 1.2, 0.07, -0.05]].forEach(([y0, h, dx, dz], i) => { a.cyl(dx, y0, dz, 0.98 - i * 0.04, h, SM, i ? 0xf4e4c6 : T_SM, mS({ seg: 20 })); const q = a.box(dx, y0 + 0.06, dz, 0.2, h - 0.12, 0.12, SM, 0xfffaf0, mS({ gain: 2.3 })); q.ring = { n: 14, r: r2(0.97 - i * 0.04), a0: 0 }; });
            a.cyl(-0.14, 3.37, 0.1, 0.78, 0.55, SM, 0xf4e4c6, mS({ r2: 0.34, seg: 7 })); a.cyl(0.42, 3.37, -0.22, 0.42, 0.95, SM, 0xe8d6b4, mS({ r2: 0.1, seg: 5 }));
            a.cyl(1.25, 0, 0.95, 0.36, 0.34, SM, 0xe8d6b4, mS({ r2: 0.2, seg: 6 })); a.cyl(-1.3, 0, -0.7, 0.26, 0.24, SM, 0xf4e4c6, mS({ r2: 0.14, seg: 5 })); });
        if (k === 'D') { seen.add(x + ',' + (y + 1)); P.push({ key: 'fallen_column', x: X, z: r2(Z + C / 2), face: two ? 270 : 90, span: 6.4, noBlock: true, foot: 0 }); }
        if (k === 'W') { seen.add(x + ',' + (y + 1)); P.push({ key: 'cage_wagon', x: X, z: r2(Z + C / 2), face: two ? 270 : 90, span: 6, noBlock: true, foot: 0 }); }
        if (k === 'P') { at('plinth' + n, X, Z, 0, a => { a.cyl(0, 0, 0, 1.66, 0.3, SM, T_SM, mS({ seg: 28 })); a.cyl(0, 0.3, 0, 1.45, 0.95, SM, RED, mS({ seg: 28 })); a.cyl(0, 1.25, 0, 1.6, 0.26, SM, T_SM, mS({ seg: 28 })); a.cyl(0, 1.13, 0, 1.5, 0.12, GD, null, { seg: 28, gain: 1.5, glow: 0.3 }); });
            P.push({ key: 'lion_statue', x: X, z: Z, y: 1.51, h: 2.1, face: two ? 225 : 45, noBlock: true, foot: 0, sunk: true }); }
        if (k === 'L') { for (const [i, j] of [[1, 0], [0, 1], [1, 1]]) seen.add((x + i) + ',' + (y + j));
            const X2 = r2(X + C / 2), Z2 = r2(Z + C / 2); F.push({ k: 'plateau', id: 'pvpcol:lift' + n, x: X2, z: Z2, r: 3.0, h: L, edge: 0.05, top: 'planks' });
            at('stage' + n, X2, Z2, 0, a => {   // a round stage of oak in a bronze-bound drum: the hatch in it is the lift from under the sand
                a.cyl(0, 0, 0, 3.6, 0.22, SM, T_SM, mS({ seg: 44 })); a.cyl(0, 0.2, 0, 3.4, L - 0.42, ASH, 0xfff1da, { seg: 44, gain: 2.75, uv: 3.5, cap: false }); a.cyl(0, L - 0.26, 0, 3.52, 0.28, GD, 0xd8b070, { seg: 44, ri: 3.1, gain: 1.2, glow: 0.15 });
                a.cyl(0, L - 0.05, 0, 3.12, 0.09, WOOD, 0xc89a62, { seg: 44, gain: 1.9, uv: 3 }); a.cyl(0, L + 0.03, 0, 2.05, 0.03, null, IRON, { ri: 1.9, seg: 36 });
                [-1, 1].forEach(e => { a.box(e * 0.5, L + 0.03, 0, 0.9, 0.03, 3.4, WOOD, 0x9a6e40, { gain: 1.7, uv: 2 }); a.box(e * 0.5, L + 0.055, 1.05, 0.95, 0.02, 0.16, null, IRON); a.box(e * 0.5, L + 0.055, -1.05, 0.95, 0.02, 0.16, null, IRON); });
                const st = a.cyl(0, 0.2, 0, 0.16, L - 0.4, WOOD, 0x8a6238, { seg: 8, gain: 1.7 }); st.ring = { n: 12, r: 3.42, a0: 15 }; }); }
    }));

    /* ════ WHAT STANDS ROUND IT: fires at the wall's foot, the fighters' racks by each gate, the boxes' thrones, the chariots on the porches ════ */
    for (let k = 0; k < 18; k++) { const p = pt((k + 0.5) * TAU / 18, -1.15); if (Math.abs(p[0]) > 17.5) prop('brazier', p[0], p[1]); }
    for (const s of [-1, 1]) { prop('dojo_weapon_rack', s * 30.5, s * 8.6, { face: face(-s * 0.8, -s) }); prop('dojo_weapon_rack', s * 30.5, -s * 8.6, { face: face(-s * 0.8, s) });
        prop('royal_throne', 0, s * (OV.b + 4.6), { y: 6.1, face: face(0, -s) }); [-1, 1].forEach(e => prop('god_statue', e * 6.2, s * (OV.b + 1.8), { y: 3.5, h: 4.2, face: face(0, -s) }));
        prop('chariot', 0, s * (OV.b + 30), { y: 7.75, face: face(0, s) }); [-1, 1].forEach(e => { prop('lion_statue', e * 8.75, s * (OV.b + 35), { face: face(0, s), h: 2.4 }); prop('brazier', e * 6.6, s * (OV.b + 31)); }); }
    for (let i = 3; i < NB; i += 6) { if (i % (NB / 4) === 0) continue; const th = B.oval.TH[2 * i], p = pt(th, 22.3); prop('stone_urn', p[0], p[1], { y: 14, h: 1.4 }); }
    /* the plaza: cypresses and flags round the building */
    for (let k = 0; k < 40; k++) { const p = pt((k + 0.5) * TAU / 40, 46 + (k % 3) * 2.5); if (Math.abs(p[0]) > 12 && Math.abs(p[1]) > 12) { const [x, z] = XZ(p[0], p[1]); if (Math.abs(x) < HALF - 3 && Math.abs(z) < HALF - 3) prop('cypress_tree', p[0], p[1], { h: 9 + (k * 7) % 4, sunk: false }); } }

    /* ════ THE GROUND THE GAME READS: the stands in strips as wide as their curve lets them be ════ */
    const R = 0.4375, lvl = (u, v) => { const w = Math.abs(v); if (w > OV.b + 0.4) return 0; for (let i = 1; i >= 0; i--) if (Math.hypot(u, w - STANDS[i][0]) < STANDS[i][1] - 0.4) return i + 1; return 0; };
    for (const want of [1, 2]) for (let z = -6.5 * C; z < 6.5 * C - 0.01; z += R) { let x0 = null; for (let x = -6.5 * C; x <= 6.5 * C + 0.01; x += R) { const [u, v] = UV(x + R / 2, z + R / 2), on = x < 6.5 * C - 0.01 && lvl(u, v) >= want; if (on && x0 == null) x0 = x; if (!on && x0 != null) { F.push({ k: 'plateau', x: r3((x0 + x) / 2), z: r3(z + R / 2), w: r3(x - x0), d: R, h: want * L, edge: 0.02, top: SM }); x0 = null; } } }
    const out = Buffer.alloc(N * N), top = Buffer.alloc(N * N), clear = Buffer.alloc(N * N), PAD = (N - S) / 2, b64 = u => u.toString('base64');
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * C - HALF, z = (j + 0.5) * C - HALF, [u, v] = UV(x, z), d = depth(u, v), k = (BOARD[j - PAD] || '')[i - PAD], q = j * N + i; if (d < 34) clear[q] = 1;
        if (k === '#' || (!k && d > -0.5 && d < 28)) { out[q] = 3; top[q] = Math.round(4 * (d < 3.5 ? 3.5 : Math.min(14, 3.5 + (d - 3.5) * 0.6))); } else if (TALL[k]) { out[q] = 3; top[q] = Math.round(TALL[k] * 4); } }
    const pr = 1.75, pn = N * 2, D = Buffer.alloc(pn * pn), pal = ['desert', 'grass_2'];
    for (let j = 0; j < pn; j++) for (let i = 0; i < pn; i++) { const x = (i + 0.5) * pr - HALF, z = (j + 0.5) * pr - HALF, [u, v] = UV(x, z), d = depth(u, v); D[j * pn + i] = d < 2 ? 1 : d > 44 && Math.abs(u) > 7 && Math.abs(v) > 7 ? 2 : 0; }
    const grid = d => ({ res: C, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(d) }), shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, lights: [], openLight: 1.35, plate: { x: 0, z: r2(-HALF), y: 5 } });
    if (shell.atmos) shell.atmos = { kind: 'dust', color: 0xffe0a8, zones: [{ kind: 'dust', color: 0xffdca0, n: 220, speed: 0.25, x0: -34, z0: -34, x1: 34, z1: 34 }] };
    const T = src.terrain;
    return { label: 'THE COLOSSEUM', sub: 'THE PVP BOARD · THE ARENA FLOOR', kind: 'box', noWalkers: true, of: { room: from, x: -21, z: -91 }, typology: 'grid', shell,
        terrain: { res: R, oddField: true, seedOf: from, floor: T.floor, cliff: T.cliff, path: 'marble_light', base: 0, noise: { amp: 0, scale: 9 }, crag: false, backdrop: false, edges: { world: true, reach: 440, level: 0 }, features: F,
            paint: { pal, t: 'u8', res: pr, x0: -HALF + pr / 2, z0: -HALF + pr / 2, nx: pn, nz: pn, d: b64(D) }, keepClear: grid(clear), fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C, d: b64(out), top: b64(top) } },
        doors: [], counters: [], props: P, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: c(1), z: c(11), face: 45 }, placed: true, battle: { x: 0, z: 0, keepM: 200, keepFarM: 320 } };
}
module.exports = { id, from, S, layout: 'corner', label: 'The Colosseum', whole, BOARD };
