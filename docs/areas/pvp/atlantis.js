/* THE PVP MAP OF ATLANTIS (2026-12-25): the Agora in the middle of the ring city, 13 x 13 with the teams in opposite corners. The city round it is cut from
   the rebuilt story room as it stands (temple, palace, rings, canals, causeways, gates: `half: null`, no turning); the island's own floor is laid here, every
   piece round the board's middle: the mosaic, the little moat with its four causeways and crystal bastions, two curved porches, two curved flights of steps.
     node bake-pvp-map.js docs/areas/pvp/atlantis.js
   THE CURVES: a drawn curve may lean out over LOW ground, never cut into high ground, so each line's radius below is picked to clear the middle of every open square.
   Notes: docs/notes/areas-complexes.md "ATLANTIS, THE PVP MAP". */
'use strict';
const C = 3.5, L = 1.75, PAD = 24, N = 13 + 2 * PAD, MID = PAD + 6, Y0 = 11 * L, r2 = v => Math.round(v * 100) / 100, RAD = Math.PI / 180, SEA_Y = 70;
const BOARD = [              // . the Agora  m the moat (a level down)  1 2 the Speakers' Steps  solid: B crystal bastion, P roofed porch, R ruined porch, D dolphins, U broken columns
    '2211.........',
    '211....RR....',
    '11..D........',
    '1...mm.mm....',
    '..UmB...Bm.P.',
    '...m.....m.P.',
    '.............',
    '.P.m.....m...',
    '.P.mB...BmU..',
    '....mm.mm...1',
    '........D..11',
    '....RR....112',
    '.........1122'];
const TOP = { B: 5, P: 6, R: 3.2, D: 3.6, U: 2.4 };      // how tall a solid square stands, metres (sight and shots)
const MARBLE = 'calm_marble', ASHLAR = 'urban:BrickMasonry1a', TILES = 'urban:MetalRoofTiles3a', TERRA = 'urban:MetalRoofTiles2a', CHECK = 'urban:TileMarble2a', PAVE = 'calm_paving';   // (the zone's look turns that key into Atlantis' own stone, hz:Floor_14)
const PALE = 0xdfeeee, TEAL = 0x9fd8d0, SEA = 0x4fa898, OCHRE = 0xd8a860, WALL = 0xc4ece2, CORAL = 0xd0745c, GLOW = 0x9ff8f0;

/* ── the drawn pieces, metres round the board's middle ── */
function pen() {
    const P = [], add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; o.gain = key ? 1.75 : 1; o.glow = 0.2; P.push(Object.assign(o, x || {})); };
    const A = { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [r2(x), r2(y), r2(z)], r: r2(r), h: r2(h), seg: 24 }, key, tint, o),
        roof: (x, y, z, w, h, d, key, tint, o) => add({ s: 'roof', form: 'gable', p: [r2(x), r2(y), r2(z)], size: [r2(w), r2(h), r2(d)], keyEnd: MARBLE }, key, tint, o),
        /* a curved wall or slab: from radius ri to r (squares), a0..a0 + arc degrees (0 = east, 90 = south) */
        arc: (ri, r, a0, arc, y, h, key, tint, o) => A.cyl(0, y, 0, r * C, h, key, tint, Object.assign({ ri: r2(ri * C), a0, arc, seg: 96 }, o || {})),
        column: (x, y, z, h, r, tint) => { A.cyl(x, y, z, r * 1.4, 0.3, MARBLE, tint, { seg: 12 }); A.cyl(x, y + 0.3, z, r, h - 0.75, MARBLE, tint, { r2: r2(r * 0.84), seg: 12 }); A.box(x, y + h - 0.45, z, r * 2.8, 0.45, r * 2.8, MARBLE, tint); },
        stump: (x, y, z, h, r, tint) => { A.cyl(x, y, z, r * 1.4, 0.3, MARBLE, tint, { seg: 12 }); A.cyl(x, y + 0.3, z, r, h, MARBLE, tint, { seg: 12 }); },
        /* flat paving between two closed lines given by angle, or a round wall down a line */
        band: (fa, fb, y, key, tint, o) => { const n = (o && o.n) || 72; for (let i = 0; i < n; i++) { const a = 360 / n * i * RAD, b = 360 / n * (i + 1) * RAD, q = (f, t) => [r2(Math.cos(t) * f(t) * C), r2(Math.sin(t) * f(t) * C)]; add({ s: 'poly', p: [0, r2(y), 0], pts: [q(fa, a), q(fb, a), q(fb, b), q(fa, b)], h: 0.02, sides: false, uv: 3.5 }, key, tint, Object.assign({ gain: 1.7, glow: 0.18 }, o || {}, { n: undefined })); } },
    };
    return A;
}
const K = r => () => r, IN = 2.66, OUT = 3.86;                                                          // circles; the moat's two banks (squares)
/* the island is DRAWN here from edge to edge (its own ground is kept low, `slope.cells.low`), so every line may be round. A line only has to clear the middle of
   the squares it passes: 2.24 the last inner square, 3.16 / 3.61 the moat's, 4.12 the first outer one, 5.83 / 6.0 before and on the steps, 7.07 / 7.78 on their top. */
const quayR = r => t => { const c = -0.5 * Math.cos(t) - 0.5 * Math.sin(t); return c + Math.sqrt(c * c - 0.5 + r * r); };   // the quay is round the CITY's middle, half a square off the board's
const overMoat = r => { const out = []; for (let i = 0; i < 120; i++) { const a = 3 * i * RAD, b = 3 * (i + 1) * RAD, m = (a + b) / 2; if (Math.min(Math.abs(Math.cos(m) * r), Math.abs(Math.sin(m) * r)) < 0.46) continue; out.push([Math.cos(a) * r * C, Math.sin(a) * r * C, Math.cos(b) * r * C, Math.sin(b) * r * C, m]); } return out; };

function island(room) {
    const row = (id, fn, rot, x, z) => { const a = pen(); fn(a); room.terrain.features.push({ k: 'arch', id: 'pvp:atl:' + id, x: r2(x || 0), z: r2(z || 0), rot: rot || 0, y: Y0, parts: a.P }); };
    const both = (id, fn) => [0, 180].forEach(r => row(id + r, fn, r)), at = (bx, by) => [(bx - 6) * C, (by - 6) * C];

    /* THE FLOOR: the shell mosaic, the banks of the moat, two rings round it, the quay's round edge */
    row('floor', a => {
        a.band(K(OUT), quayR(10.4), -0.02, PAVE, 0xffffff, { gain: 1.65 }); a.cyl(0, -0.02, 0, IN * C, 0.02, PAVE, 0xffffff, { gain: 1.65, seg: 64, uv: 3.5 });
        a.cyl(0, -L, 0, (OUT + 0.05) * C, 0.02, CHECK, 0xd8fff4, { gain: 1.7, seg: 64, uv: 3.5 });
        a.cyl(0, 0.03, 0, 2.1 * C, 0.02, CHECK, 0xe8fff8, { sides: false, seg: 48, gain: 1.9, uv: 1.75 });
        for (let i = 0; i < 16; i++) { const t = i * 22.5 * RAD, q = (r, d) => [r2(Math.cos(t + d * RAD) * r * C), r2(Math.sin(t + d * RAD) * r * C)]; a.P.push({ s: 'poly', p: [0, 0.06, 0], pts: [q(0.35, -10), q(1.35, -7), q(1.5, 0), q(1.35, 7), q(0.35, 10)], h: 0.02, sides: false, key: MARBLE, tint: i % 2 ? SEA : 0xf2ead8, gain: 1.8, glow: 0.24 }); }
        a.cyl(0, 0.07, 0, 0.42 * C, 0.03, MARBLE, OCHRE, { seg: 24 });
        a.band(K(1.62), K(1.72), 0.06, MARBLE, OCHRE); a.band(K(2.02), K(2.14), 0.06, MARBLE, PALE);
        a.band(K(2.14), K(IN), 0.04, MARBLE, TEAL);
        a.band(K(OUT), K(OUT + 0.16), 0.05, MARBLE, PALE); a.band(K(OUT + 0.22), K(OUT + 0.28), 0.05, MARBLE, OCHRE);
        a.band(K(5.62), K(5.72), 0.05, MARBLE, PALE); a.band(K(5.8), K(6.1), 0.04, MARBLE, SEA); a.band(K(6.18), K(6.28), 0.05, MARBLE, PALE);
        /* a wave running round the outer ring */
        a.band(K(5.8), t => 5.94 + 0.1 * Math.sin(20 * t), 0.06, MARBLE, 0xcdeee6, { n: 160 });
        /* the moat's walls and lips, the lit line at their foot */
        [[IN, -1], [OUT, 1]].forEach(([r, s]) => overMoat(r).forEach(([x0, z0, x1, z1, m]) => { const w = Math.hypot(x1 - x0, z1 - z0) + 0.06, ry = r2(Math.atan2(z1 - z0, x1 - x0) / RAD), X = (x0 + x1) / 2, Z = (z0 + z1) / 2, n = [Math.cos(m) * s, Math.sin(m) * s];
            a.box(X + n[0] * 0.15, -L, Z + n[1] * 0.15, w, L, 0.3, ASHLAR, WALL, { ry }); a.box(X + n[0] * 0.2, -0.16, Z + n[1] * 0.2, w, 0.26, 0.55, MARBLE, PALE, { ry }); a.box(X - n[0] * 0.02, -L + 0.12, Z - n[1] * 0.02, w, 0.1, 0.08, null, GLOW, { ry, glow: 0.9 }); }));
    });
    /* the bastions: a round drum out of the moat, a crystal on it (the prop) */
    [[4, 4], [8, 4], [4, 8], [8, 8]].forEach(([bx, by], i) => row('bastion' + i, a => { a.cyl(0, -L, 0, 2.45, L, ASHLAR, WALL); a.cyl(0, -0.06, 0, 2.55, 0.2, MARBLE, PALE); a.cyl(0, 0.14, 0, 1.75, 0.6, ASHLAR, WALL); a.cyl(0, 0.74, 0, 1.85, 0.18, MARBLE, PALE); a.cyl(0, 0.5, 0, 1.79, 0.08, null, GLOW, { glow: 0.9 }); }, 0, ...at(bx, by)));
    /* the causeways' kerbs */
    [0, 90, 180, 270].forEach(r => row('causeway' + r, a => { [-1, 1].forEach(s => { a.box(3.26 * C, -L, s * (C / 2 - 0.12), 1.24 * C, L, 0.3, ASHLAR, WALL); a.box(3.26 * C, 0, s * (C / 2 - 0.18), 1.2 * C, 0.14, 0.4, MARBLE, PALE); }); a.box(3.26 * C, -0.1, 0, 1.24 * C, 0.1, C - 0.4, PAVE, 0xffffff, { gain: 1.65, uv: 3.5 }); }, r));

    /* THE SPEAKERS' STEPS: two curved flights in the free corners, a colonnade behind them */
    both('steps', a => { const M = 225;
        a.arc(5.95, 9.25, M - 24, 48, 0, L + 0.03, ASHLAR, WALL, { keyTop: PAVE, tintTop: 0xffffff, ds: true }); a.arc(5.9, 6.12, M - 24, 48, L - 0.2, 0.27, MARBLE, PALE); a.arc(5.93, 5.96, M - 24, 48, 0.9, 0.09, null, GLOW, { glow: 0.8 });
        a.arc(7.25, 9.25, M - 10.4, 20.8, L, L + 0.03, ASHLAR, WALL, { keyTop: PAVE, tintTop: 0xffffff, ds: true }); a.arc(7.2, 7.4, M - 10.4, 20.8, 2 * L - 0.2, 0.27, MARBLE, PALE);
        a.arc(9.3, 9.5, M - 24, 48, -1, L + 3.2, ASHLAR, WALL); a.arc(9.22, 9.58, M - 24, 48, L + 2.2, 0.35, MARBLE, PALE);
        for (let i = 0; i < 7; i++) { const t = (M - 23 + i * 46 / 6) * RAD; a.column(Math.cos(t) * 9.4 * C, L, Math.sin(t) * 9.4 * C, i % 3 === 1 ? 5.2 : 6.6, 0.5, PALE); }
        a.arc(9.2, 9.6, M - 8, 16, L + 6.6, 0.7, MARBLE, PALE); });
    /* THE PORCHES: a roofed one on two squares, a ruined one on two */
    both('porch', a => { const a0 = 153, arc = 21.5; a.arc(4.62, 5.46, a0, arc, 0, 0.3, MARBLE, PALE); a.arc(5.2, 5.4, a0, arc, 0.3, 4.2, ASHLAR, WALL); a.arc(4.62, 5.46, a0, arc, 4.5, 0.55, MARBLE, PALE);
        for (let i = 0; i < 4; i++) { const t = (a0 + 1.4 + i * (arc - 2.8) / 3) * RAD; a.column(Math.cos(t) * 4.76 * C, 0.3, Math.sin(t) * 4.76 * C, 4.2, 0.3, PALE); }
        for (let i = 0; i < 3; i++) { const t = a0 + (i + 0.5) * arc / 3; a.roof(Math.cos(t * RAD) * 5.04 * C, 5.05, Math.sin(t * RAD) * 5.04 * C, 2.45, 1.2, 3.3, TERRA, 0xffc8a8, { ry: r2(t + 90), gain: 1.9 }); }
        a.arc(5.17, 5.2, a0 + 3, arc - 6, 1.6, 1.5, null, GLOW, { glow: 0.55 }); });
    both('ruin', a => { const a0 = 95.5, arc = 21.5; a.arc(4.62, 5.46, a0, arc, 0, 0.3, MARBLE, PALE); a.arc(5.2, 5.4, a0, 9, 0.3, 2.9, ASHLAR, WALL); a.arc(5.2, 5.4, a0 + 9, 6, 0.3, 2.1, ASHLAR, WALL); a.arc(5.2, 5.4, a0 + 15, 6.5, 0.3, 1.2, ASHLAR, WALL);
        [3.1, 1.3, 2.3, 0.7].forEach((h, i) => { const t = (a0 + 1.6 + i * (arc - 3.2) / 3) * RAD; a.stump(Math.cos(t) * 4.8 * C, 0.3, Math.sin(t) * 4.8 * C, h, 0.34, PALE); }); });
    /* the dolphins' plinth, the broken columns */
    both('small', a => { let [x, z] = at(4, 2); a.cyl(x, 0, z, 1.65, 0.35, MARBLE, PALE); a.cyl(x, 0.35, z, 1.2, 0.8, ASHLAR, WALL); a.cyl(x, 1.15, z, 1.35, 0.2, MARBLE, PALE);
        [x, z] = at(2, 4); a.cyl(x, 0, z, 1.6, 0.3, MARBLE, PALE); a.stump(x - 0.55, 0.3, z - 0.5, 2.0, 0.5, PALE); a.stump(x + 0.65, 0.3, z - 0.3, 1.1, 0.5, PALE); a.box(x + 0.1, 0.3, z + 0.75, 2.2, 0.75, 0.75, MARBLE, PALE, { ry: 14 }); });
    /* the quay: the island's edge as one round wall down to the canal's bed (its middle is the city's, half a square off the board's) */
    row('quay', a => { a.cyl(0, -4 * L, 0, 10.72 * C, 4 * L - 0.02, ASHLAR, WALL, { ri: r2(9.9 * C), seg: 64, cap: false }); a.cyl(0, -0.05, 0, 10.76 * C, 0.14, MARBLE, PALE, { ri: r2(10.35 * C), seg: 64 });
        /* the canal's bed and its far bank, the inner ring's edge, in four quarters between the causeways */
        a.cyl(0, -4 * L, 0, 13.1 * C, 0.03, 'calm_rubble', 0xffffff, { seg: 64, uv: 7, gain: 1.6 });
        [0, 90, 180, 270].forEach(q => { a.arc(13, 14.9, q + 8.7, 72.6, -4 * L, 3 * L + 0.02, ASHLAR, WALL, { keyTop: 'calm_flagstone', tintTop: 0xffffff, seg: 64 }); a.arc(12.95, 13.35, q + 8.7, 72.6, -L - 0.1, 0.24, MARBLE, PALE, { seg: 64 }); }); }, 0, -C / 2, -C / 2);
}

module.exports = {
    id: 'pvp_atlantis', from: 'site_prebuilt_atlantis_deep', x: -63 + C / 2, z: -231 + C / 2, S: 13, layout: 'corner', pad: PAD, half: null, label: 'Atlantis', site: 'prebuilt_atlantis', BOARD,
    /* the Agora's old furniture (the plinth, the two straight porches) makes way for the board's own */
    drop: (o, kind) => kind === 'feature' && /^deep:(nexus|stoaW|stoaE)/.test(o.id || ''),
    edit(room, Kt) {
        const T = room.terrain, W = 13 + 2 * PAD, onBoard = (u, v) => u >= PAD && v >= PAD && u < PAD + 13 && v < PAD + 13, ch = (u, v) => onBoard(u, v) ? BOARD[v - PAD][u - PAD] : null;
        /* what stood on the Agora's squares goes; the big swimmers high over it stay */
        room.props = room.props.filter(o => { const u = Math.floor((o.x + W * C / 2) / C), v = Math.floor((o.z + W * C / 2) / C), d = Math.hypot(u - MID, v - MID); return !(o.y >= 6.5 ? false : onBoard(u, v) || (d < 9.6 && v > PAD - 1)); });
        T.features = T.features.filter(o => o.k !== 'scatter' || o.x == null || Math.hypot(o.x, o.z) > 12);
        /* the temple stands half a square east and one square north: on the board's own axis, its steps clear of the first row */
        T.features.forEach(o => { if (/^deep:(temple|acroteria)/.test(o.id || '')) { o.x = r2(o.x + C / 2); o.z = r2(o.z - C); } if (/^deep:propylon/.test(o.id || '')) { o.x = r2(o.x + C / 2); o.parts = o.parts.filter(q => q.p[1] < 7 && !(q.s === 'box' && q.size[0] > 2)); } });   // the south gate is a ruin: under its roof team 1's corner could not be seen
        /* the heights */
        const g = T.slope.cells, a = new Int16Array(new Uint8Array(Buffer.from(g.d, 'base64')).buffer), set = (u, v, lv) => { for (let k = 0; k < 4; k++) a[(v * g.nx + u) * 4 + k] = Math.round(lv * L * 100); };
        const out = new Uint8Array(W * W).fill(3), top = new Uint8Array(W * W), low = new Uint8Array(W * W);
        for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
            const dx = u - MID, dy = v - MID, d = Math.hypot(dx, dy), c = ch(u, v);
            { const cu = u + 0.5 - MID, cv = v + 0.5 - MID, R0 = Math.hypot(cu, cv); if (R0 < 10.2 ? !(v < PAD - 1 && Math.abs(dx) <= 4) : R0 < 14.2 && Math.abs(cu) > 2 && Math.abs(cv) > 2 && !(v >= PAD - 5 && v < PAD && Math.abs(dx) <= 4)) low[v * W + u] = 1; }
            if (c) { set(u, v, c === 'm' || c === 'B' ? 10 : 11 + (+c || 0)); const i = v * W + u; out[i] = TOP[c] ? 3 : 0; top[i] = TOP[c] ? Math.round(TOP[c] * 4) : 0; }
            else if (v === PAD - 1 && u >= MID - 4 && u <= MID + 4) set(u, v, 11);
            else if (v >= PAD - 5 && v < PAD - 1 && u >= MID - 4 && u <= MID + 4) set(u, v, 12);              // the temple's podium
            else if (Math.hypot(u + 0.5 - MID, v + 0.5 - MID) < 10.2) { let t = Math.atan2(dy, dx) / RAD, k = Math.min(Math.abs(((t + 135 + 540) % 360) - 180), Math.abs(((t - 45 + 540) % 360) - 180)); set(u, v, 11 + (d < 9.2 && k < 10 ? 2 : d < 9.2 && k < 22 && !(v < PAD && u > MID - 4) && !(v >= PAD + 13 && u < MID + 4) ? 1 : 0)); }
        }
        g.d = Buffer.from(new Uint8Array(a.buffer)).toString('base64'); g.sheer = [[-54, -54, 54, 54]]; g.low = Buffer.from(low).toString('base64');
        T.fieldOut = { nx: W, nz: W, x0: r2(-W * C / 2), z0: r2(-W * C / 2), C, d: Buffer.from(out).toString('base64'), top: Buffer.from(top).toString('base64') };
        /* the island's paving: one stone, the zone's own */
        const p = T.paint, u8 = new Uint8Array(Buffer.from(p.d, 'base64')); const pv = p.pal.indexOf(PAVE) + 1;
        for (let j = 0; j < p.nz; j++) for (let i = 0; i < p.nx; i++) { const x = p.x0 + i * p.res, z = p.z0 + j * p.res; if (Math.hypot(x + C / 2, z + C / 2) < 10.3 * C) u8[j * p.nx + i] = pv; }
        p.d = Buffer.from(u8).toString('base64');
        /* the sea's roof stands higher than in the story: a fight's camera climbs over 28 m */
        T.sea.y = SEA_Y; room.shell.h = room.shell.wallH = SEA_Y + 2; room.shell.openLight = 2;
        room.shell.sky.landmarks = [];   // the story's far whale (240 m long) would swim through a room this small; a real one passes over the temple instead
        island(room);
        /* what stands on the pieces, and the life round them */
        const put = (key, bx, by, y, face, more, one) => { const [x, z] = Kt.at(bx, by); Kt.prop(Object.assign({ key, x, z, y: r2(Y0 + y), sunk: true, face: face || 0 }, more || {}), one); };
        put('crystal_cluster', 4, 4, 0.92, 20, { h: 4.6, gem: 'aquamarine', light: { intensity: 1.4, dist: 18, y: 1.5 } }); put('crystal_cluster', 8, 4, 0.92, 110, { h: 4.6, gem: 'aquamarine', light: { intensity: 1.4, dist: 18, y: 1.5 } });
        const [dx, dz] = Kt.at(4, 2); [[-0.35, 1.45, 215], [0.35, 1.9, 35]].forEach(q => Kt.prop({ key: 'ocean_dolphin', x: r2(dx + q[0]), z: dz, y: r2(Y0 + q[1]), sunk: true, face: q[2], statue: 0xdfe8e8, hover: 0, swim: false }));
        [[2.6, -3.1, 1.0], [3.1, -2.5, 0.8], [-1.6, -3.2, 0.9], [-3.15, -1.35, 0.8]].forEach((q, i) => Kt.prop({ key: ['anemone', 'ocean_coral_3', 'ocean_coral_6', 'anemone'][i], x: r2(q[0] * C), z: r2(q[1] * C), face: i * 70, h: q[2] }));
        Kt.prop({ key: 'ocean_whale', x: 30, z: -74, y: 24, face: 70 }, true);
        Kt.prop({ key: 'angel_statue', x: r2(-7.4 * C), z: r2(-1.2 * C), face: 90 }); Kt.prop({ key: 'angel_statue', x: r2(-7.6 * C), z: r2(2.2 * C), face: 90 });
        [['lion_statue', -1.9, -7.2, 180], ['lion_statue', 1.9, -7.2, 180]].forEach(q => Kt.prop({ key: q[0], x: r2(q[1] * C), z: r2(q[2] * C), face: q[3] }, true));
        [['ocean_coral', -8.4, 0.4, 2.6], ['ocean_coral_5', 8.2, -1.6, 2.6], ['ocean_coral_5', 4.6, 7.6, 2.4], ['ocean_coral', -5.2, 7.8, 2.6]].forEach(q => Kt.prop({ key: q[0], x: r2(q[1] * C), z: r2(q[2] * C), h: q[3], face: 30 }, true));
        [['giant_clam', -7.4, 5.2], ['giant_clam', 7.6, 3.2], ['stone_urn', -7.1, 6.6], ['greek_amphora', -6.9, 7.2], ['stone_urn', 7.2, -6.9]].forEach((q, i) => Kt.prop({ key: q[0], x: r2(q[1] * C), z: r2(q[2] * C), face: i * 65 }, true));
    }
};
