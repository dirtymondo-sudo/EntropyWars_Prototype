/* docs/areas/pvp/vatican.js: VATICAN CITY, the lane map (13 x 13, a team at each end of the Basilica's nave), 2026-12-25.
   Build: node bake-pvp-map.js docs/areas/pvp/vatican.js     Notes: docs/notes/areas-complexes.md "VATICAN CITY, THE PVP MAP"
   The story Basilica is a closed church on an even number of squares, so nothing is cut: the nave is laid here whole (`whole`) with the rebuilt
   Vatican's own stone kit (docs/areas/afterlife/vatican-kit.js), columns, pews, saints, canopy and bronze, opened at the top like a dolls' house.
   North = the triumphal arch, the canopy over the altar and the dome in section; south = the bowed front with the bronze doors.
   A change to the board = a change to BOARD first (it must read the same turned half round; the baker refuses it otherwise). */
'use strict';
const KIT = require('../afterlife/vatican-kit.js');
const id = 'pvp_vatican', from = 'site_prebuilt_vatican_plots', AT = { x: -10.5, z: 63 };   // where the room's middle stands in the story room: the nave

/* P column, W pews, S saint, F holy water font, C confessional; 1 / 2 = the two singers' tribunes, levels of 1.75 m */
const BOARD = [
    '..P.......P..',
    '.............',
    '...WW........',
    '11P..F..WWP..',
    '221.........C',
    '221.S........',
    '11P.......P11',
    '........S.122',
    'C.........122',
    '..PWW..F..P11',
    '........WW...',
    '.............',
    '..P.......P..'];
const TALL = { P: 9, W: 1.5, S: 4.5, F: 1.75, C: 2.5 };   // how tall each solid stands to a shot, metres
const Q = 3.5, L = 1.75, N = 13, W = 49, D = 65, BU = 18, BV = 26, HX = W * Q / 2, HZ = D * Q / 2;
const r2 = v => Math.round(v * 100) / 100, at = (x, y) => (BOARD[y] || '')[x], lv = (x, y) => { const c = at(x, y); return c === '1' ? 1 : c === '2' ? 2 : 0; }, X = x => r2((x - 6) * Q);
const D2 = Math.PI / 180;

const KIT_MAT = (o, m, x) => Object.assign(o, { key: KIT.M[m][0], tint: KIT.M[m][1] }, KIT.M[m][2], x || {});

const FLOOR = { tint: 0xf6e4cc, gain: 1.2, glow: 0.18, uv: 7 };   // the nave's floor, cream (the `wht` sheet is a DARK tile: never on this floor)

function whole(src) {
    const OZ = 90, F = [], ARCH = [], props = [], R = { ARCH };
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    const look = (n, fn, x, z) => KIT.look(R, n, x || 0, z || 0, 0, 0, fn, { id: 'pvp:vat:' + n });
    const disc = (a, x, z, r, y, m, o) => a.cyl(x, 0, z, r, y, m, Object.assign({ seg: 40 }, o || {}));
    const wall = 22.75, H = 6.2;   // the aisles' walls stand on the board's side edges, cut low: a taller wall hides the units behind it

    /* ── THE FLOOR: marble, a porphyry round in the middle, rounds down the nave, the red runner ── */
    look('floor', a => {
        const flat = (r, y, m, o) => a.cyl(0, y, 0, r, 0.03, m, Object.assign({ seg: 48 }, o || {}));
        /* the whole nave in cream marble, a rose and grey lozenge in every bay, a grey border */
        a.flat(0, 0.045, 0.2, 46.6, 49.4, 'smo', FLOOR);
        [-15.75, -5.25, 5.25, 15.75].forEach(z => [-19.2, -7.9, 7.9, 19.2].forEach(x => { if (Math.abs(x) > 16 && x * z > 0 && Math.abs(z) < 6) return; const k = Math.abs(x) > 16 ? 2.3 : 3.1; a.flat(x, 0.07, z, k * 1.42, k * 1.42, 'rose', { ry: 45, tint: 0xd89c88 }); a.flat(x, 0.095, z, k * 1.18, k * 1.18, 'smo', { ry: 45, tint: 0xfff0d8 }); a.flat(x, 0.12, z, k * 0.62, k * 0.62, 'lead', { ry: 45, tint: 0x9cb4b8 }); }));
        flat(5.1, 0.06, 'smo'); a.cyl(0, 0.09, 0, 4.75, 0.03, 'gold', { ri: 4.5, seg: 48 }); flat(4.2, 0.085, 'rose', { tint: 0xd06a58 }); a.cyl(0, 0.11, 0, 2.5, 0.03, 'gold', { ri: 2.3, seg: 40 }); flat(1.7, 0.11, 'smo');
        [-1, 1].forEach(s => { a.flat(0, 0.08, s * 14.2, 3.3, 17.2, 'smo', { key: 'urban:CarpetPlain1a', tint: 0xd82c34, gain: 1.7, glow: 0.15, uv: 3.5 }); [-1, 1].forEach(k => a.flat(k * 1.75, 0.105, s * 14.2, 0.16, 17.2, 'gold'));
            a.flat(s * 15.6, 0.08, 0, 0.35, 45.4, 'rose'); a.flat(s * 12.4, 0.08, 0, 0.35, 45.4, 'rose'); });
    });

    /* ── THE COLUMNS (the story nave's own, on a square plinth, a piece of the entablature on each) ── */
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = at(x, y), px = X(x), pz = X(y), out = x < 6 ? 1 : -1;
        if (c === 'P') { look('plinth' + x + '_' + y, a => { a.box(0, 0, 0, 3.3, 0.5, 3.3, 'smo'); a.box(0, 0.5, 0, 2.9, 0.6, 2.9, 'rose'); a.box(0, 1.1, 0, 3.05, 0.16, 3.05, 'smo'); a.box(0, 9.1, 0, 2.5, 0.35, 2.5, 'smo', { under: true }); a.cyl(0, 9.45, 0, 1.05, 0.18, 'gold', { seg: 20 }); a.cyl(0, 9.6, 0, 0.9, 0.35, 'smo', { seg: 20 }); }, px, pz);
            P('greek_column', px, pz, { y: 1.26, h: 7.9, floor: true }); P(['vat_saint_cross', 'vat_saint_keys', 'vat_saint_sword'][(y / 3 | 0) % 3], px, pz, { y: 9.95, h: 2.7, face: out > 0 ? 90 : 270, sunk: true, noBlock: true }); }
        if (c === 'S') { look('saint' + x, a => { a.cyl(0, 0, 0, 1.68, 0.35, 'smo', { seg: 24 }); a.cyl(0, 0.35, 0, 1.35, 1.0, 'rose', { seg: 24 }); a.cyl(0, 1.35, 0, 1.55, 0.25, 'smo', { seg: 24, under: true }); a.cyl(0, 0.9, 0, 1.4, 0.12, 'gold', { seg: 24 }); }, px, pz);
            P(x < 6 ? 'vat_saint_keys' : 'vat_saint_sword', px, pz, { y: 1.6, h: 3.3, face: x < 6 ? 90 : 270, floor: true }); }
        if (c === 'F') look('font' + y, a => { a.cyl(0, 0, 0, 1.6, 0.25, 'smo', { seg: 24 }); a.cyl(0, 0.25, 0, 0.55, 0.75, 'rose', { r2: 0.45, seg: 16 }); a.cyl(0, 0.85, 0, 0.6, 0.6, 'wht', { r2: 1.55, seg: 28, cap: false }); a.cyl(0, 1.4, 0, 1.65, 0.18, 'wht', { ri: 1.35, seg: 28 }); a.cyl(0, 1.3, 0, 1.36, 0.14, 'glass', { seg: 28, tint: 0x68b8e0, uv: 3.5, glow: 0.4 }); a.cyl(0, 1.42, 0, 0.2, 0.7, 'gold', { r2: 0.1, seg: 10 }); a.dome(0, 2.1, 0, 0.26, 0.26, 'gold', { seg: 10 }); }, px, pz);
        if (c === 'W' && at(x - 1, y) !== 'W') [-0.88, 0.85].forEach(dz => [-1, 1].forEach(s => P('catholic_pew', px + Q / 2 + s * 1.62, pz + dz, { face: 180, span: 3.15 })));
        if (c === 'C') { P('confessional_booth', px, pz, { face: out > 0 ? 90 : 270, h: 3 }); }
    }

    /* ── THE SINGERS' TRIBUNES: two levels between two columns, a landing at each end and one toward the nave ── */
    [1, -1].forEach(s => look('tribune' + (s > 0 ? 'W' : 'E'), a => { const bx = (x0, z0, x1, z1, y0, h, m, o) => a.box(s * (x0 + x1) / 2, y0, s * (z0 + z1) / 2, x1 - x0, h, z1 - z0, m, o);
        /* dressed blocks: a rose wall, a white foot and a white lip, a marble top (the squares themselves are the ground's) */
        const tier = (x0, z0, x1, z1, y0, h) => { bx(x0 + 0.05, z0 + 0.05, x1 - 0.05, z1 - 0.05, y0, h - 0.02, 'rose'); bx(x0, z0, x1, z1, y0, 0.25, 'smo'); bx(x0, z0, x1, z1, y0 + h - 0.22, 0.25, 'smo'); };
        tier(-22.75, -12.25, -15.75, 1.75, 0, L); tier(-15.75, -8.75, -12.25, -1.75, 0, L); tier(-22.75, -8.75, -15.75, -1.75, L, L);
        /* gilt panels on the faces to the nave, and the choir's red carpet on top */
        [-7, -3.5].forEach(z => bx(-12.24, z - 1.15, -12.17, z + 1.15, 0.5, 0.8, 'gold')); [-7, -3.5].forEach(z => bx(-15.74, z - 1.15, -15.67, z + 1.15, L + 0.5, 0.8, 'gold')); bx(-22, -8, -16.5, -2.5, 2 * L + 0.02, 0.03, 'smo', { key: 'urban:CarpetPlain1a', tint: 0xd82c34, gain: 1.7, glow: 0.15, uv: 3.5 });
        [[-15.95, -8.55], [-15.95, -1.95]].forEach(q => { a.cyl(s * q[0], 2 * L, s * q[1], 0.2, 0.7, 'smo', { seg: 10 }); a.dome(s * q[0], 2 * L + 0.7, s * q[1], 0.26, 0.3, 'gold', { seg: 10 }); });
    }));

    /* ── THE SIDE WALLS: four round chapels a side, one between each pair of columns, each its own piece (a wall in the camera's way fades alone) ── */
    const PANE = [0x6aa0ff, 0xff7a5a, 0xffd050, 0x70d890];
    [-1, 1].forEach(s => [-15.75, -5.25, 5.25, 15.75].forEach((z, i) => look('bay' + (s < 0 ? 'W' : 'E') + i, a => {
        const x0 = s * (wall + 0.6), G = a.wall(x0, z, -s, 0), cr = 4.25, sp = 2, up = 2.5, pipes = (i === 1 && s < 0) || (i === 2 && s > 0);
        G.arch(0, 0, 0, 10.5, H, 1.1, [cr * 2, sp], 'ash', { rise: up, top: true, ends: true, seg: 16, rim: [0.45, 0.14], keyRim: 'gold', tintRim: 0xf0dca0 });
        const o = { arc: 180, a0: s < 0 ? 90 : 270, seg: 18 }, cx = s * (wall + 1.1);
        a.cyl(cx, 0, z, cr + 0.7, sp, 'smo', Object.assign({ ri: cr, cap: false }, o)); if (!pipes) { a.dome(cx, sp, z, cr, up, 'coff', Object.assign({ rings: 8, ds: true, uv: 3.5 }, o)); a.dome(cx, sp, z, cr + 0.7, up + 0.6, 'lead', Object.assign({ rings: 8 }, o)); }
        a.cyl(cx, sp - 0.25, z, cr + 0.05, 0.35, 'gold', Object.assign({ ri: cr - 0.18 }, o)); a.cyl(cx, 0.02, z, cr, 0.05, 'smo', Object.assign({ tint: FLOOR.tint }, o)); a.cyl(cx, 0, z, cr + 0.9, 1.1, 'rust', Object.assign({ ri: cr + 0.6 }, o));
        [-48, 0, 48].forEach((d, k) => { if (pipes) return; const t = (s < 0 ? 180 : 0) + d, c = Math.cos(t * D2), n = Math.sin(t * D2), V = a.wall(cx + c * (cr - 0.02), z + n * (cr - 0.02), -c, -n); V.quad(0, 0.9, 0.04, 1.5, 1.8, 'warm', { tint: PANE[(k + i + (s > 0 ? 1 : 0)) % 4], glow: 0.9, gain: 1.4, uv: [1.5, 1.8] }); [-1, 1].forEach(e => V.box(e * 0.85, 0.8, 0.05, 0.2, 2, 0.14, 'gold')); V.box(0, 2.7, 0.05, 1.9, 0.18, 0.16, 'gold'); V.box(0, 0.7, 0.05, 1.9, 0.18, 0.2, 'gold'); });
        G.pil(-5.25, 0, 1.5, H - 1.3, 'rose'); G.pil(5.25, 0, 1.5, H - 1.3, 'rose'); G.cor(0, H - 1.5, 10.5, 0.75);
    })));
    const niche = (s, z, fn) => fn(s * (wall + 3.1), z, s < 0 ? 90 : 270);
    [[-1, -15.75], [1, 15.75], [-1, 15.75], [1, -15.75]].forEach(([s, z], i) => niche(s, z, (x, zz, f) => { P('stone_altar', x, zz, { face: f }); P(['angel_statue', 'angel_statue', 'weeping_angel', 'weeping_angel'][i], x + s * 1.5, zz, { face: f, h: 3 }); [-1.9, 1.9].forEach(k => P('cnd_floor_brass', x - s * 0.6, zz + k, { h: 1.7 })); }));
    [[-1, 5.25], [1, -5.25]].forEach(([s, z]) => niche(s, z, (x, zz, f) => { P('sarcophagus', x, zz, { face: f === 90 ? 0 : 180 }); [-2.4, 2.4].forEach(k => P('cnd_floor_brass', x - s * 0.4, zz + k, { h: 1.7 })); }));
    /* the organ behind each tribune: gilt pipes following the chapel's curve */
    [[-1, -5.25], [1, 5.25]].forEach(([s, z]) => { look('organ' + s, a => { a.cyl(s * (wall + 1.1), 0, z, 3.9, 2, 'rose', { ri: 2.2, arc: 180, a0: s < 0 ? 90 : 270, seg: 16 }); a.cyl(s * (wall + 1.1), 2, z, 4, 0.3, 'gold', { ri: 2.1, arc: 180, a0: s < 0 ? 90 : 270, seg: 16 }); });
        for (let i = 0; i < 9; i++) { const t = ((s < 0 ? 180 : 0) + (i - 4) * 19) * D2; P('decor_organ_pipe_white', s * (wall + 1.1) + Math.cos(t) * 3.05, z + Math.sin(t) * 3.05, { y: 2.3, h: 2.2 + (4 - Math.abs(i - 4)) * 0.6, sunk: true }); } });

    /* ── NORTH: the triumphal arch, the round crossing, the canopy over the altar, the dome in section ── */
    const az = -38.4, ez = -24.4, cz = -56.4, CR = 17.2, CH = 13;   // the arch stands four squares behind the board (closer, it hides the north team); ez = the aisles' ends
    look('triumph', a => { const G = a.wall(0, az, 0, 1); G.arch(0, 0, 0, 25.4, 14.6, 1.4, [21, 4], 'ash', { rise: 7.8, top: true, ends: true, seg: 28, rim: [0.9, 0.2], keyRim: 'gold', tintRim: 0xf0dca0 });
        [-1, 1].forEach(k => { G.pil(k * 11.6, 0, 1.9, 12, 'rose'); }); G.cor(0, 12.2, 25.4, 0.95); G.sign('TV ES PETRVS', 0, 12.95, 0.62, 11, 0.72, '#5a4a34', '#efe6d2');
        G.gable(0, 14.6, 0, 26.6, 2.8, 1.6, 'smo'); });
    [-1, 1].forEach(s => look('aisleN' + s, a => { const G = a.wall(s * 18.2, ez, 0, 1); G.arch(0, 0, 0, 11, H, 1.1, [5.4, 2], 'ash', { rise: 2.5, top: true, ends: true, seg: 14, rim: [0.5, 0.14], keyRim: 'gold', tintRim: 0xf0dca0 }); G.cor(0, H - 1.5, 11, 0.75); a.flat(s * 18.2, 0.045, ez - 2.2, 11, 4, 'smo', FLOOR); a.box(s * 18.2, 0, ez - 4.2, 11, 5, 0.5, 'ash'); a.box(s * 23.5, 0, ez - 2.3, 0.6, 5, 3.6, 'ash'); a.box(s * 18.2, 5, ez - 4.2, 11.5, 0.4, 1, 'smo', { under: true }); const B = a.wall(s * 18.2, ez - 4.45, 0, -1); B.box(0, 0, 0.1, 11.2, 1.1, 0.3, 'rust'); [-4.8, 0, 4.8].forEach(u => B.pil(u, 0, 1.2, 5, 'rose')); [-2.4, 2.4].forEach(u => B.win(u, 1.5, 1.6, 2.4, 'r', { glass: 'warm', d: 0.05 }));
        /* the choir's side wall, from the board's end to the arch, a blind arcade over the stalls */
        const C = a.wall(s * 13, (az + ez) / 2, -s, 0); [-4.6, 0, 4.6].forEach(u => { C.arch(u, 0, 0, 4.6, 5, 0.9, [3.4, 1.6], 'ash', { rise: 1.7, top: true, ends: true, seg: 12, rim: [0.4, 0.12], keyRim: 'gold', tintRim: 0xf0dca0 }); C.box(u, 0, -0.3, 3.6, 3.5, 0.2, 'rose'); }); C.box(0, 5, 0, 13.8, 0.45, 1.5, 'smo', { under: true }); }));
    look('choir', a => { a.flat(0, 0.045, (az + ez) / 2, 25, 14.6, 'smo', FLOOR); a.flat(0, 0.08, (az + ez) / 2, 3.3, 14.6, 'smo', { key: 'urban:CarpetPlain1a', tint: 0xd82c34, gain: 1.7, glow: 0.15, uv: 3.5 }); [-1, 1].forEach(k => a.flat(k * 1.75, 0.105, (az + ez) / 2, 0.16, 14.6, 'gold')); });
    [-1, 1].forEach(s => { [-1, 1].forEach(k => P('catholic_pew', s * 11.2, (az + ez) / 2 + k * 3.2, { face: s < 0 ? 90 : 270, span: 5.4 })); [-6, 0, 6].forEach(k => P('cnd_floor_brass', s * 9.4, (az + ez) / 2 + k, { h: 1.8 })); });
    [-1, 1].forEach(s => P('holy_tapestry', s * 18.2, ez - 3.8, { y: 0.7, face: 180, h: 3.6 }));
    look('steps', a => { [[16.6, 0.35], [14, 0.7], [11.5, 1.05]].forEach((q, i) => { a.cyl(0, 0, cz, q[0], q[1], i % 2 ? 'smo' : 'wht', { seg: 48 }); a.cyl(0, q[1], cz, q[0] - 0.1, 0.02, i === 2 ? 'gold' : 'rose', { ri: q[0] - 0.55, seg: 48 }); }); a.cyl(0, 1.05, cz, 8.2, 0.03, 'rose', { ri: 7.4, seg: 40 }); });
    for (let i = 0; i < 8; i++) { const side = i === 0 || i === 7, a0 = i === 0 ? 132 : i === 7 ? 360 : 180 + (i - 1) * 30, arc = side ? 48 : 30, h = side ? 10 : CH;
        look('crossing' + i, a => { const o = { a0, arc, seg: Math.round(360 / arc * 6) }; a.cyl(0, 0, cz, CR + 1, h, 'ash', Object.assign({ ri: CR }, o)); a.cyl(0, 0, cz, CR + 1.3, 1.6, 'rust', Object.assign({ ri: CR + 0.9 }, o)); a.cyl(0, h - 1.5, cz, CR + 1.6, 0.5, 'smo', Object.assign({ ri: CR - 0.5 }, o)); a.cyl(0, h - 1, cz, CR + 1.3, 0.55, 'gold', Object.assign({ ri: CR - 0.25 }, o)); a.cyl(0, h - 0.45, cz, CR + 1.9, 0.5, 'smo', Object.assign({ ri: CR - 0.8 }, o));
            const m = (a0 + arc / 2) * D2, V = a.wall(Math.cos(m) * CR, cz + Math.sin(m) * CR, -Math.cos(m), -Math.sin(m)); [a0, a0 + arc].forEach(q => { const t = q * D2; a.wall(Math.cos(t) * CR, cz + Math.sin(t) * CR, -Math.cos(t), -Math.sin(t)).pil(0, 0, 1.5, h - 1.5, 'rose'); });
            if (!side) { V.win(0, 6.2, 2.4, 5.6, 'r', { glass: 'warm', d: 0.2 }); } else V.win(0, 3.4, 2.2, 4.6, 'r', { glass: 'warm', d: 0.2 });
            const O = a.wall(Math.cos(m) * (CR + 1), cz + Math.sin(m) * (CR + 1), Math.cos(m), Math.sin(m)); O.win(0, side ? 3.4 : 6.2, 2.2, side ? 4.6 : 5.6, 'g', { d: 0 }); }); }
    look('dome', a => { const o = { arc: 180, a0: 180 }, DH = 15.5; a.dome(0, CH, cz, CR + 0.2, DH, 'coff', Object.assign({ seg: 36, rings: 14, ds: true, uv: 4.4 }, o)); a.dome(0, CH, cz, CR + 1.4, DH + 1.2, 'lead', Object.assign({ seg: 36, rings: 14 }, o));
        for (let i = 0; i <= 8; i++) a.dome(0, CH, cz, CR - 0.05, DH - 0.2, 'gold', { arc: 2.6, a0: 180 + i * 22.5 - (i === 0 ? 0 : i === 8 ? 2.6 : 1.3), seg: 6, rings: 14, ds: true });
        for (let i = 0; i <= 8; i++) a.dome(0, CH, cz, CR + 1.7, DH + 1.5, 'smo', { arc: 3.4, a0: 180 + i * 22.5 - (i === 0 ? 0 : i === 8 ? 3.4 : 1.7), seg: 6, rings: 14, ds: true });
        a.wall(0, cz + 0.2, 0, 1).arch(0, CH, 0, 2 * (CR + 2), DH + 3, 0.5, [2 * CR, 0], 'smo', { rise: DH, seg: 24, faces: 'x', rim: [1.5, 0.3], keyRim: 'hz_wall_01', tintRim: 0xffefd4 });
        const y = CH + DH + 1.1; a.cyl(0, y, cz - 1, 2.6, 0.6, 'smo', { seg: 18, under: true }); a.cyl(0, y + 0.6, cz - 1, 1.7, 4, 'warm', { seg: 12 }); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; a.cyl(Math.cos(t) * 2.15, y + 0.6, cz - 1 + Math.sin(t) * 2.15, 0.26, 4, 'smo', { seg: 7, cap: false }); } a.cyl(0, y + 4.6, cz - 1, 2.6, 0.5, 'smo', { seg: 18, under: true }); a.cyl(0, y + 5.1, cz - 1, 2.1, 2.6, 'lead', { r2: 0.25, seg: 14 }); a.dome(0, y + 7.7, cz - 1, 0.6, 0.6, 'gold', { seg: 10 }); a.box(0, y + 8.2, cz - 1, 0.24, 2.6, 0.24, 'gold'); a.box(0, y + 9.6, cz - 1, 1.5, 0.24, 0.24, 'gold'); });
    P('vat_baldachin', 0, cz + 2, { y: 1.05, h: 12.4, face: 180, floor: true }); P('stone_altar', 0, cz + 2, { y: 1.05, face: 180, floor: true }); [-1.8, 1.8].forEach(k => P('candelabra', k, cz + 2, { y: 1.05, floor: true }));
    P('vat_resurrection', 0, cz - 13.2, { y: 1.05, h: 8.6, face: 180, floor: true }); P('royal_throne', 0, cz - 9.6, { y: 1.05, face: 180, h: 2.8, floor: true });
    [-1, 1].forEach(s => { P('angel_statue', s * 13.6, cz + 1, { y: 0.35, h: 3.4, face: s < 0 ? 90 : 270, floor: true }); P('cnd_floor_brass', s * 9.6, cz + 9, { y: 0.7, h: 2, floor: true }); P('cnd_floor_brass', s * 7.6, cz + 11.6, { y: 0.35, h: 2, floor: true }); P('banner', s * 11.6, az + 0.9, { y: 6.4, face: 180, h: 4.6 }); });

    /* ── SOUTH: the front, bowed outward, five bays with the bronze doors in the middle ── */
    const SR = 30, sz = 5.4;
    for (let i = 0; i < 5; i++) { const a0 = 40 + i * 20, m = (a0 + 10) * D2, h = i === 2 ? 8 : H; look('front' + i, a => { const o = { a0, arc: 20, seg: 144 }; a.cyl(0, 0, sz, SR + 1, h, 'ash', Object.assign({ ri: SR }, o)); a.cyl(0, 0, sz, SR + 1.3, 1.5, 'rust', Object.assign({ ri: SR + 0.8 }, o)); a.cyl(0, h - 1.5, sz, SR + 1.5, 0.5, 'smo', Object.assign({ ri: SR - 0.45 }, o)); a.cyl(0, h - 1, sz, SR + 1.2, 0.5, 'gold', Object.assign({ ri: SR - 0.2 }, o)); a.cyl(0, h - 0.5, sz, SR + 1.8, 0.5, 'smo', Object.assign({ ri: SR - 0.75 }, o));
        const V = a.wall(Math.cos(m) * SR, sz + Math.sin(m) * SR, -Math.cos(m), -Math.sin(m)), O = a.wall(Math.cos(m) * (SR + 1), sz + Math.sin(m) * (SR + 1), Math.cos(m), Math.sin(m));
        [a0, a0 + 20].forEach(q => { const t = q * D2; [[SR, -1], [SR + 1, 1]].forEach(([r, k]) => a.wall(Math.cos(t) * r, sz + Math.sin(t) * r, k * Math.cos(t), k * Math.sin(t)).pil(0, 0, 1.6, h - 1.5, k < 0 ? 'rose' : 'smo')); });
        [V, O].forEach(U => { const d = 0.35; if (i % 2) { U.win(0, 1.2, 2.2, 2.9, 'r', { glass: U === V ? 'warm' : 'glass', d }); }
            else { const w = i === 2 ? 4.4 : 2.8, dh = i === 2 ? 5 : 3.4; U.arch(0, 0, d + 0.2, w + 1.6, dh + 1.2, 0.6, [w, dh - w / 2], 'smo', { ends: true, top: true, seg: 14 }); U.quad(0, 0, d, w, dh, 'gold', { tint: 0x7a4a26, gain: 1.1, glow: 0.12 }); U.box(0, 0, d + 0.05, 0.12, dh, 0.12, 'gold');
                for (let r = 0; r < (i === 2 ? 3 : 2); r++) [-1, 1].forEach(k => U.box(k * w * 0.25, 0.5 + r * 1.35, d + 0.05, w * 0.36, 1.05, 0.12, 'gold', { tint: 0xc8924a })); if (i === 2) U.gable(0, dh + 1.2, d + 0.3, w + 2.6, 1.4, 0.9, 'smo'); } });
        if (i === 2) { const g = a.wall(0, sz + SR + 0.5, 0, 1); g.gable(0, h, 0, 12, 1.8, 2.2, 'smo'); } }); }
    look('porch', a => { const arc = [];  for (let i = 0; i <= 24; i++) { const t = (41 + i * 98 / 24) * D2; arc.push([r2(Math.cos(t) * SR), r2(sz + Math.sin(t) * SR)]); } a.P.push(KIT_MAT({ s: 'poly', p: [0, 0, 0], pts: arc, h: 0.05 }, 'smo', FLOOR)); a.cyl(0, 0.05, sz, SR - 1.6, 0.02, 'rose', { ri: SR - 2.1, a0: 42, arc: 96, seg: 60 }); });
    [-1, 1].forEach(s => { P('angel_statue', s * 6.4, 31.2, { face: 0, h: 3 }); P('cnd_floor_brass', s * 3.6, 30, { h: 1.9 }); P('stone_urn', s * 12.4, 28.4, { h: 1.6 }); P('church_pew', s * 17.2, 26.4, { face: 0 }); });

    /* ── OUTSIDE, seen over the walls: the Square with its obelisk and round colonnade, the gardens, the city wall ── */
    look('obelisk', a => { a.cyl(0, 0, 0, 5, 0.35, 'smo', { seg: 32 }); a.box(0, 0.35, 0, 4.4, 1.2, 4.4, 'smo'); a.box(0, 1.55, 0, 3.2, 3, 3.2, 'smo'); a.box(0, 4.55, 0, 3.8, 0.5, 3.8, 'smo'); a.cyl(0, 5, 0, 1.75, 19, 'rose', { r2: 1.15, seg: 4, a0: 45, glow: 0.35 }); a.cyl(0, 24, 0, 1.15, 1.6, 'rose', { r2: 0.02, seg: 4, a0: 45, glow: 0.35 }); a.box(0, 25.6, 0, 0.16, 1.5, 0.16, 'gold'); a.box(0, 26.5, 0, 1, 0.16, 0.16, 'gold'); for (let i = 0; i < 8; i++) { const t = i * 45 * D2; a.box(Math.cos(t) * 13.5, 0.01, Math.sin(t) * 13.5, 16, 0.03, 0.6, 'wht', { ry: -i * 45 }); } a.cyl(0, 0.01, 0, 22, 0.03, 'wht', { ri: 21.2, seg: 48 }); }, 0, OZ);
    [-1, 1].forEach(s => { look('colonnade' + s, a => { const I = 28, H2 = 9, A0 = s < 0 ? 118 : -62; for (let i = 0; i <= 12; i++) { const t = (A0 + 2 + i * 10) * D2; [I, I + 5.4].forEach(r => a.col(Math.cos(t) * r, 0, Math.sin(t) * r, 0.55, H2, 'smo', { seg: 8 })); } const o = { a0: A0, arc: 124, seg: 90 }; a.cyl(0, H2, 0, I + 6.6, 1.5, 'smo', Object.assign({ ri: I - 1.2 }, o)); a.cyl(0, H2 + 1.5, 0, I + 7, 0.4, 'smo', Object.assign({ ri: I - 1.6 }, o)); a.cyl(0, H2 + 1.9, 0, I + 6.4, 0.06, 'tile', Object.assign({ ri: I - 1 }, o)); }, 0, OZ);
        for (let i = 0; i < 7; i++) { const t = ((s < 0 ? 118 : -62) + 12 + i * 17) * D2; P(['vat_saint_keys', 'vat_saint_cross', 'vat_saint_sword'][i % 3], Math.cos(t) * 28, OZ + Math.sin(t) * 28, { y: 10.9, h: 3.6, face: s < 0 ? 90 : 270, sunk: true }); }
        look('fountain' + s, a => { a.cyl(0, 0, 0, 4.2, 0.7, 'smo', { ri: 3.7, seg: 28 }); a.cyl(0, 0, 0, 3.7, 0.5, 'glass', { seg: 28, tint: 0x68b8e0, uv: 3.5, glow: 0.35 }); a.cyl(0, 0.4, 0, 0.6, 2.2, 'smo', { seg: 12 }); a.cyl(0, 2.5, 0, 0.7, 0.6, 'smo', { r2: 2.1, seg: 22 }); a.cyl(0, 3.1, 0, 0.35, 1.2, 'smo', { seg: 10 }); a.cyl(0, 4.2, 0, 0.3, 0.35, 'smo', { r2: 1, seg: 16 }); }, s * 15, OZ);
        for (let z = -20; z <= 26; z += 7.5) P('cypress_tree', s * 34, z); for (let z = -50; z <= 44; z += 11) P('cypress_tree', s * 58, z); [-14, 0, 14].forEach((z, i) => { P('rose_bed', s * 44, z, { face: 90 }); P('iron_garden_bench', s * 50, z + 5, { face: s < 0 ? 90 : 270 }); if (i !== 1) P('iron_lamp_post', s * 39, z + 7); });
        F.push({ k: 'tree', x: s * 48, z: -34, kind: 'pine', h: 12, r: 0.8 }, { k: 'tree', x: s * 55, z: -24, kind: 'tree_5', h: 10, r: 0.8 }, { k: 'tree', x: s * 40, z: -58, kind: 'tree_5', h: 11, r: 0.8 }, { k: 'tree', x: s * 50, z: -66, kind: 'pine', h: 13, r: 0.8 }, { k: 'tree', x: s * 62, z: 30, kind: 'tree_5', h: 10, r: 0.8 }); });
    look('citywall', a => { [[-80, 0, 1, 0, 170], [80, 0, -1, 0, 170], [0, -86, 0, 1, 160]].forEach(q => { const G = a.wall(q[0], q[1], q[2], q[3]); G.box(0, 0, 0, q[4], 8, 2, 'ash'); G.box(0, 0, 0.2, q[4], 1.4, 2, 'rust'); G.box(0, 8, 0, q[4] + 0.6, 0.6, 2.8, 'smo', { under: true }); for (let u = -q[4] / 2 + 5; u < q[4] / 2; u += 12) G.box(u, 1.4, 1.1, 1.2, 6.6, 0.4, 'smo'); }); });

    /* ── THE GROUND: heights, solid squares and sheets ── */
    const hh = Array.from({ length: D }, () => new Float32Array(W)), low = Buffer.alloc(W * D), out = Buffer.alloc(W * D, 3), tall = Buffer.alloc(W * D), b64 = u => Buffer.from(u).toString('base64');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (BV + y) * W + BU + x, c = at(x, y); out[i] = TALL[c] ? 3 : 0; if (TALL[c]) tall[i] = Math.round(TALL[c] * 4); if (lv(x, y)) { hh[BV + y][BU + x] = lv(x, y) * L; low[i] = 1; } }
    const slope = Buffer.alloc(W * D * 8); for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(hh[v][u] * 100), (v * W + u) * 8 + k * 2);
    const PAL = ['cobblestone', 'marble_2', 'grass_2', 'marble_light'], paint = Buffer.alloc(4 * W * D);
    for (let j = 0; j < 2 * D; j++) for (let i = 0; i < 2 * W; i++) { const x = (i + 0.5) * Q / 2 - HX, z = (j + 0.5) * Q / 2 - HZ, ax = Math.abs(x); let c = 0; if ((ax < 24 && z > -29 && z < 25) || (ax < 14 && z > az && z < 0) || Math.hypot(x, z - cz) < CR + 1 || (z > 20 && Math.hypot(x, z - sz) < SR + 1 && ax < 24)) c = 3; else if (z < 36 && ax > 28 && !(ax > 46.5 && ax < 52)) c = 2; else if (z < -76) c = 2; paint[j * 2 * W + i] = c + 1; }
    F.push({ k: 'space', x: 0, z: 0, w: W * Q, d: D * Q });
    const clone = o => JSON.parse(JSON.stringify(o)), shell = Object.assign(clone(src.shell), { w: W * Q, d: D * Q, openLight: 1.15, plate: { x: 0, z: -40, y: 5 }, lights: [], atmos: { kind: 'dust', color: 0xffe4a8, zones: [{ kind: 'dust', color: 0xffe4a8, n: 160, speed: 0.2, x0: -23, z0: -24, x1: 23, z1: 24 }] } });
    return { label: 'VATICAN CITY', sub: 'THE PVP BOARD · THE NAVE OF THE BASILICA', kind: 'box', noWalkers: true, of: { room: from, x: AT.x, z: AT.z }, typology: 'grid', shell,
        terrain: { oddField: true, res: 1.75, floor: 'cobblestone', cliff: 'marble_light', path: 'marble_light', noise: { amp: 0, scale: 9 }, backdrop: false, edges: { world: true, reach: 440, level: 0, ways: [], roads: [] },
            slope: { cells: { res: Q, x0: -HX, z0: -HZ, nx: W, nz: D, sheer: true, low: b64(low), d: b64(slope) } },
            fieldOut: { nx: W, nz: D, x0: -HX, z0: -HZ, C: Q, d: b64(out), top: b64(tall) },
            paint: { pal: PAL, t: 'u8', res: Q / 2, x0: r2(-HX + Q / 4), z0: r2(-HZ + Q / 4), nx: 2 * W, nz: 2 * D, d: b64(paint) }, features: F.concat(ARCH) },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: 0, z: 19, face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S: N, layout: 'edge', label: 'Vatican City', site: 'prebuilt_vatican', whole };
