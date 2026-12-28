/* DISASTER CITY, THE BARE SQUARES, batch J: Financial (F) + Civic Center (C) (2026-12-28, mondo: "Identify the weakest/simplest props or buildings or areas in
   the game and improve them"; his "start all 3"). The city bake calls it on the FINISHED room, after THE PLACED STREET and before THE CLEAR WALK, so every
   number here is a place in the room as it is walked. It ADDS; the only things that move are the yard lamps that stood in the middle of a square.
     THE SQUARES   each bare square gets one thing to walk to and a pattern in its paving: whole squares of the city's own marble in three tints (`lay`) and fine
                   inlay, all terrain.marks (one draw a colour for the whole room: keep the colours few). The ground's own sheets are full (8), so no paint
     THE WALLS     (`walls`) every blank stretch of wall at eye level, found by the sign check's own rays: lit windows, ivy, a brand's light box (Financial: also a
                   stock ticker of small lights). NO murals: mondo's OK on those is open.
   Solid things fill whole 3.5 m squares. DC_NO_SWEEP_FC=1 = the room without it; DC_SWEEP_LOG=1 prints the walls.
   Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE BARE SQUARES (F + C)". */
'use strict';
const SC = require('./sign-check.js'), ADS = require('./billboards.js').ADS;
const C = 3.5, r3 = v => Math.round(v * 1000) / 1000, D2R = Math.PI / 180;
/* the paint sheet's codes (terrain.paint.pal index + 1) a pattern may cover, and the marble it is laid in */
const HEX = 4, DARKHEX = 5, BLACK = 0x45434f, WHITE = 0xe8e0d2, FLAG = WHITE, COBBLE = 0x9a8f8c;
const BRASS = 0xb48a52, INK = 0x23262b;
const box = (x, y, z, w, h, d, key, tint, o) => Object.assign({ s: 'box', p: [r3(x), r3(y), r3(z)], size: [r3(w), r3(h), r3(d)] }, key ? { key } : {}, tint != null ? { tint } : {}, o || {});
const cyl = (x, y, z, r, h, key, tint, o) => Object.assign({ s: 'cyl', p: [r3(x), r3(y), r3(z)], r, h, seg: 20 }, key ? { key } : {}, tint != null ? { tint } : {}, o || {});
const quad = (x, y, z, w, h, ry, key, tint, o) => Object.assign({ s: 'quad', p: [r3(x), r3(y), r3(z)], size: [r3(w), r3(h)], ry, uv: 'fit' }, key ? { key } : {}, tint != null ? { tint } : {}, o || {});

module.exports = function (o) {
    const { room, feet, LOG } = o, T = room.terrain, props = room.props, F = T.features, tally = {}, say = [], n = (k, v) => { tally[k] = (tally[k] || 0) + (v || 1); };
    const P = T.paint, buf = Buffer.from(P.d, 'base64'), pi = (x, z) => Math.round((z - P.z0) / P.res) * P.nx + Math.round((x - P.x0) / P.res), mid = v => Math.floor(v / C) * C + C / 2;
    const marks = T.marks || (T.marks = []); let Y = null;   // Y = the square's own ground, set by `lay`: the inlay rides over the slabs
    const line = (x0, z0, x1, z1, w, color, a) => marks.push(Object.assign({ k: 'line', x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), w, color }, Y != null ? { y: Y } : {}, a ? { a } : {}));
    const ring = (x, z, r, w, color, a0, a1) => { const A0 = a0 || 0, A1 = a1 == null ? 360 : a1, k = Math.max(4, Math.round((A1 - A0) / 360 * Math.max(20, r * 9))), L = (r + w / 2) * 2 * Math.sin((A1 - A0) / k / 2 * D2R) + 0.01;
        for (let i = 0; i < k; i++) { const a = (A0 + (i + 0.5) * (A1 - A0) / k), q = a * D2R; marks.push({ k: 'rect', x: r3(x + Math.sin(q) * r), z: r3(z - Math.cos(q) * r), w: r3(L), d: w, rot: r3(a), y: Y, color }); } };
    const ray = (x, z, a, r0, r1, w, color) => { const q = a * D2R, s = Math.sin(q), c = -Math.cos(q); line(x + s * r0, z + c * r0, x + s * r1, z + c * r1, w, color); };
    /* lay a block of squares [x0, z0, x1, z1) in marble by f(i, j) -> a tint or null; only over the square's own hexagons (never a path, a bed, a road) */
    const laid = new Set(), lay = (b, f) => { Y = r3(feet((b[0] + b[2]) / 2 + 0.3, (b[1] + b[3]) / 2 + 0.3)); let j = 0; for (let z = b[1] + C / 2; z < b[3]; z += C, j++) { let i = 0; for (let x = b[0] + C / 2; x < b[2]; x += C, i++) { const k = pi(x, z), was = buf[k]; if (was !== HEX && was !== DARKHEX) continue; const v = f(i, j, x, z); if (v != null) { marks.push({ k: 'rect', x: r3(x), z: r3(z), w: C, d: C, tex: 'marble', color: v }); laid.add(r3(x) + ',' + r3(z)); n('paved'); } } } };
    const put = (key, x, z, face, more) => { props.push(Object.assign({ key, x: r3(x), z: r3(z), face: face || 0, floor: true }, more || {})); n('props'); };
    const arch = (id, x, z, y, parts, more) => { F.push(Object.assign({ k: 'arch', id: 'dc:fc:' + id, x, z, y, rot: 0, parts }, more || {})); n('rows'); };
    /* what the walker and a fight meet: a ghost wall over the piece's own ground */
    const solid = (x, z, w, d, h, y) => { F.push({ k: 'wall', x0: r3(x - w / 2), z0: z, x1: r3(x + w / 2), z1: z, t: d, h, ghost: true, rail: false }); };
    const hedge = (x0, z0, x1, z1, h) => { F.push({ k: 'wall', x0, z0, x1, z1, h: h || 1.1, t: 0.9, key: 'leaves_3', tint: '#ffffff' }); n('hedges'); };
    const lamp = (x, z, y, color, intensity, dist) => put('light_glow', x, z, 0, { y, light: { color, intensity, dist, y: 0 } });
    /* the yard lamp off the middle of its square, to the square's own edge */
    const yard = (x, z, tx, tz) => { const l = T.gen.lamps.find(q => Math.hypot(q.x - x, q.z - z) < 0.6); if (!l) { say.push('no yard lamp at ' + x + ', ' + z); return; } l.x = tx; l.z = tz; n('lamps'); };
    /* a table and its benches under an umbrella (two models, one mesh each) */
    const cafe = (x, z, a) => { put('picnic_table', x, z, a); put('patio_umbrella', x, z, 0, { noBlock: true }); };
    /* a stepped plinth of stone: w x d, the steps out and up */
    const plinth = (w, d, h, stone, dark) => [box(0, 0, 0, w, 0.16, d, stone, dark), box(0, 0.16, 0, w - 0.4, 0.14, d - 0.4, stone), box(0, 0.3, 0, w - 0.8, h - 0.42, d - 0.8, stone), box(0, h - 0.12, 0, w - 0.56, 0.12, d - 0.56, stone)];

    /* ════ FINANCIAL ════ */
    /* THE BULL COURT, under the Goblin Bank: the bronze bull with the sun between its horns, its rays and a ring of the twelve houses let into the paving */
    { const x = 19.25, z = -203, y = 17.5, b = [10.5, -213.5, 28, -192.5];
        lay(b, (i, j) => (i === 0 || j === 0 || i === 4 || j === 5) ? COBBLE : FLAG); yard(17.5, -199.5, 27.3, -193.6);
        ring(x, z, 7.4, 0.16, BRASS); ring(x, z, 5.6, 0.1, BRASS); for (let k = 0; k < 24; k++) ray(x, z, k * 15, k % 2 ? 5.6 : 3.9, k % 2 ? 7.4 : 5.6, k % 2 ? 0.07 : 0.14, BRASS);
        for (let k = 0; k < 12; k++) { const q = (k * 30 + 7.5) * D2R; ring(x + Math.sin(q) * 6.5, z - Math.cos(q) * 6.5, 0.26, 0.07, BRASS); }
        arch('bull', x, z, y, plinth(3.4, 6.9, 1.0, 'marble', 0x9a938a)); solid(x, z, 3.4, 6.9, 1.2); put('dcj_apis_bull', x, z, 180, { y: 1.0, noBlock: true });
        lamp(x + 2.6, z + 3.4, 1.2, 0xffa860, 1.5, 9); lamp(x - 2.6, z - 2.4, 2.4, 0x58d8c8, 1.0, 8); }
    /* THE CHESS COURT, before the glass tower: the square itself is the board, a game in its last moves */
    { const b = [24.5, -227.5, 45.5, -206.5]; lay(b, (i, j) => (i + j) % 2 ? BLACK : WHITE); yard(38.5, -220.5, 45.2, -217.2);
        const at = (i, j) => [24.5 + (i + 0.5) * C, -227.5 + (j + 0.5) * C];
        [['king', 1, 1, 4.6], ['rook', 5, 0, 3.4], ['pawn', 2, 2, 2.4], ['queen_dark', 2, 4, 4.4], ['knight_dark', 3, 5, 3.4]].forEach(q => { const p = at(q[1], q[2]); if (!laid.has(r3(p[0]) + ',' + r3(p[1]))) { say.push('no board under the ' + q[0]); return; } F.push({ k: 'tree', x: p[0], z: p[1], kind: 'chess_' + q[0], h: q[3], r: 0.9, marble: true }); n('chess'); }); }
    /* THE LITTLE MARKET, by the tailors: the news kiosk, its tables */
    { lay([-42, -168, -14, -147], (i, j) => (i + j) % 2 ? COBBLE : null); yard(-24.5, -157.5, -31.0, -151.4);
        put('dcj_news_kiosk', -22.75, -159.25, 180); cafe(-26.6, -153.6, 20); cafe(-22.4, -152.4, 70); put('city_bin', -20.4, -157.2, 0); put('newspaper_bundles', -24.7, -157.6, 20);
        lamp(-22.75, -157.2, 2.3, 0xffb866, 1.6, 9); }
    /* THE EYE, on the club's corner: the pyramid rises from a clipped hedge */
    { const x = -63, z = -175, y = 19.25; lay([-70, -182, -56, -168], (i, j, px, pz) => { const m = Math.max(Math.abs(px - x), Math.abs(pz - z)); return m < 4 ? BLACK : m < 7.1 ? FLAG : COBBLE; });
        for (let k = 0; k < 8; k++) ray(x, z, k * 45 + 22.5, 4.4, 6.0, 0.12, BRASS); [-1, 1].forEach(s => { line(x - 4.6, z + s * 4.6, x + 4.6, z + s * 4.6, 0.12, BRASS); line(x + s * 4.6, z - 4.6, x + s * 4.6, z + 4.6, 0.12, BRASS); });
        arch('eye', x, z, y, plinth(6.9, 6.9, 0.7, 'marble', 0x6c6a72).concat([-1, 1].flatMap(s => [box(0, 0.7, s * 2.75, 6.1, 0.55, 0.6, 'leaves_3', 0xc8d8c8), box(s * 2.75, 0.7, 0, 0.6, 0.55, 4.9, 'leaves_3', 0xc8d8c8)])));
        solid(x, z, 6.9, 6.9, 1.4); put('eye_pyramid', x, z, 180, { y: 0.7, h: 4.6, noBlock: true }); lamp(x, z + 3.2, 1.6, 0x9a6cff, 1.8, 10); lamp(x, z - 3.2, 1.6, 0x4fd8e8, 1.4, 9); }
    /* THE ARCHIVE COURT, between the bank's backs: a hedge knot round the founder's head */
    { const x = -49, z = -220.5, y = 19.25; lay([-56, -227.5, -42, -213.5], (i, j) => (i === 0 || i === 3 || j === 0 || j === 3) ? COBBLE : FLAG); yard(-45.5, -220.5, -42.6, -226.4);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(s => { hedge(x + s[0] * 5.0, z + s[1] * 1.9, x + s[0] * 5.0, z + s[1] * 5.0, 0.95); hedge(x + s[0] * 1.9, z + s[1] * 5.0, x + s[0] * 4.55, z + s[1] * 5.0, 0.95); });
        ring(x, z, 3.0, 0.12, BRASS); ring(x, z, 2.5, 0.06, BRASS); arch('founder', x, z, y, plinth(2.2, 2.2, 1.3, 'marble', 0x9a938a)); solid(x, z, 2.2, 2.2, 2.4); put('marble_bust', x, z, 180, { y: 1.3, h: 2.9 }); lamp(x, z + 1.9, 1.0, 0xff8fc0, 1.3, 7); }
    /* THE GARAGE SQUARE: a second kiosk and its tables under the plane tree */
    { lay([24.5, -143.5, 45.5, -122.5], (i, j) => (j % 3 === 1) ? FLAG : (i % 3 === 1) ? COBBLE : null); yard(38.5, -136.5, 45.0, -140.4);
        put('dcj_news_kiosk', 36.75, -138.25, 180, {}); cafe(33.4, -132.6, 40); cafe(37.2, -131.6, 0); lamp(36.75, -136.2, 2.3, 0xffb866, 1.6, 9); }

    /* ════ CIVIC CENTER ════ */
    /* THE FALLEN HEAD, below City Hall: a colossus came down and the city let it lie */
    { const x = -215.25, z = -218.75, y = 22.75; lay([-224, -227.5, -206.5, -210], (i, j) => (i + j) % 2 ? BLACK : WHITE); yard(-213.5, -220.5, -207.2, -226.6);
        ring(x, z, 4.4, 0.1, BRASS); ring(x, z, 4.75, 0.05, BRASS);
        solid(x, z, 5.0, 4.6, 3.6); put('dcj_marble_head', x, z, 200);
        arch('head', x, z, y, [cyl(-6.6, 0, -6.6, 0.62, 2.7, 'marble', 0xe6e0d6), cyl(-6.6, 0, -6.6, 0.86, 0.3, 'marble', 0xe6e0d6), cyl(-3.1, 0, -7.0, 0.62, 1.2, 'marble', 0xe6e0d6), cyl(-3.1, 0, -7.0, 0.86, 0.3, 'marble', 0xe6e0d6), cyl(6.9, 0, 6.6, 0.62, 1.9, 'marble', 0xe6e0d6), cyl(6.9, 0, 6.6, 0.86, 0.3, 'marble', 0xe6e0d6)]);
        solid(x - 6.6, z - 6.6, 1.6, 1.6, 2.7); solid(x - 3.1, z - 7, 1.6, 1.6, 1.3); solid(x + 6.9, z + 6.6, 1.6, 1.6, 1.9);
        lamp(x - 3.4, z + 2.4, 0.9, 0xff5fb0, 1.8, 10); lamp(x + 3.2, z + 2.6, 1.4, 0x4fc8ff, 1.5, 9); }
    /* THE LOST TEMPLE, at Civil Records: a ring of columns, half of it gone, round the city's star */
    { const x = -276.5, z = -219.625, y = 22.75; lay([-287, -227.5, -266, -210], (i, j) => { const e = Math.abs(i - 2.5) > 2 || Math.abs(j - 2) > 1.6; return e ? FLAG : WHITE; }); yard(-276.5, -220.5, -266.9, -226.7);
        ring(x, z, 6.1, 0.18, BRASS); ring(x, z, 3.4, 0.1, BRASS); for (let k = 0; k < 8; k++) { const R = k % 2 ? 2.2 : 3.4, r = 0.9, a = k * 45, q0 = a * D2R, q1 = (a + 22.5) * D2R, q2 = (a - 22.5) * D2R, tip = [x + Math.sin(q0) * R, z - Math.cos(q0) * R]; line(tip[0], tip[1], x + Math.sin(q1) * r, z - Math.cos(q1) * r, 0.1, BRASS); line(tip[0], tip[1], x + Math.sin(q2) * r, z - Math.cos(q2) * r, 0.1, BRASS); line(tip[0], tip[1], x, z, 0.05, BRASS); }
        const H = [4.4, 4.4, 4.4, 1.6, 3.1, 0.9, 2.3, 4.4], parts = []; H.forEach((h, k) => { const a = (k * 45 + 22.5) * D2R, px = Math.sin(a) * 5.0, pz = -Math.cos(a) * 5.0; parts.push(box(px, 0, pz, 1.3, 0.22, 1.3, 'marble', 0xcfc8bc, { ry: r3(k * 45 + 22.5) }), cyl(px, 0.22, pz, 0.48, h, 'marble', 0xefe9de, { r2: 0.42 })); if (h > 4) parts.push(cyl(px, h + 0.2, pz, 0.46, 0.22, 'marble', 0xefe9de, { r2: 0.66 }), box(px, h + 0.42, pz, 1.4, 0.18, 1.4, 'marble', 0xefe9de, { ry: r3(k * 45 + 22.5) })); solid(x + px, z + pz, 1.3, 1.3, h + 0.3); });
        [[7, 0], [0, 1], [1, 2]].forEach(q => { const a = ((q[0] * 45 + 22.5) + (q[0] === 7 ? -360 : 0) + (q[1] * 45 + 22.5)) / 2, s = a * D2R, R = 5.0 * Math.cos(22.5 * D2R); parts.push(box(Math.sin(s) * R, 5.0, -Math.cos(s) * R, 4.1, 0.75, 0.95, 'marble', 0xe4dccf, { ry: r3(a), under: true })); });
        arch('temple', x, z, y, parts); put('stone_urn', x, z, 0, { h: 1.5 }); lamp(x, z, 2.0, 0x6fe0d0, 1.5, 9); }
    /* THE GREAT CLOCK, before the Time Bureau: the square is the dial, the orrery stands where the hands meet */
    { const x = -215.25, z = -155.75, y = 21; lay([-224, -164.5, -206.5, -147], (i, j) => (i === 0 || i === 4) && (j === 0 || j === 4) ? COBBLE : FLAG); yard(-213.5, -157.5, -207.2, -163.8);
        ring(x, z, 8.0, 0.2, INK); ring(x, z, 6.2, 0.1, INK); ring(x, z, 2.6, 0.1, BRASS); for (let k = 0; k < 60; k++) if (k % 5) ray(x, z, k * 6, 7.55, 7.9, 0.06, INK);
        const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'], W = { I: 0.24, V: 0.5, X: 0.5 };
        NUM.forEach((t, k) => { const a = k * 30 * D2R, ux = Math.cos(a), uz = Math.sin(a), ox = Math.sin(a), oz = -Math.cos(a), L = [...t].reduce((s, c) => s + W[c], 0); let u = -L / 2; const pt = (q, r) => [x + ox * r + ux * q, z + oz * r + uz * q], st = (q0, r0, q1, r1, w) => { const A = pt(q0, r0), B = pt(q1, r1); line(A[0], A[1], B[0], B[1], w, INK); };
            [...t].forEach(c => { const w = W[c], m = u + w / 2; if (c === 'I') st(m, 6.5, m, 7.4, 0.1); else if (c === 'V') { st(m - 0.17, 7.4, m, 6.5, 0.1); st(m + 0.17, 7.4, m, 6.5, 0.05); } else { st(m - 0.18, 7.4, m + 0.18, 6.5, 0.1); st(m + 0.18, 7.4, m - 0.18, 6.5, 0.05); } u += w; }); });
        ray(x, z, 307, 2.6, 5.0, 0.26, BRASS); ray(x, z, 84, 2.6, 6.0, 0.16, BRASS);
        arch('clock', x, z, y, [cyl(0, 0, 0, 1.72, 0.2, 'marble', 0x9a938a, { seg: 28 }), cyl(0, 0.2, 0, 1.45, 0.75, 'marble', null, { seg: 28 }), cyl(0, 0.95, 0, 1.6, 0.14, 'marble', null, { seg: 28 })]); solid(x, z, 3.2, 3.2, 2.4); put('brass_orrery', x, z, 30, { y: 1.09, h: 3.0 }); lamp(x, z + 2.0, 1.6, 0xffa850, 1.6, 9); }
    /* THE LAST HOUR, on the yard behind it: the great hourglass in a round of hedges */
    { const x = -194.25, z = -136.5, y = 21; lay([-203, -147, -182, -126], (i, j, px, pz) => { const m = Math.max(Math.abs(px - x), Math.abs(pz - z)); return m < 4 ? WHITE : m < 7.2 ? COBBLE : null; }); yard(-192.5, -136.5, -202.3, -133.2);
        ring(x, z, 3.2, 0.14, BRASS); ring(x, z, 2.75, 0.06, BRASS); arch('hour', x, z, y, plinth(2.9, 2.9, 0.8, 'marble', 0x9a938a)); solid(x, z, 2.9, 2.9, 2.4); put('giant_hourglass', x, z, 0, { y: 0.8, h: 4.2 });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(s => { hedge(x + s[0] * 4.9, z + s[1] * 1.7, x + s[0] * 4.9, z + s[1] * 4.9, 0.95); hedge(x + s[0] * 1.7, z + s[1] * 4.9, x + s[0] * 4.45, z + s[1] * 4.9, 0.95); }); lamp(x, z + 2.0, 1.4, 0xff9a5a, 1.4, 8); }
    /* THE PEACE GARDEN, at the Military offices: the old rocket stands in a bed of roses */
    { const x = -257.25, z = -92.75, y = 19.25; lay([-266, -101.5, -248.5, -84], (i, j, px, pz) => { const m = Math.max(Math.abs(px - x), Math.abs(pz - z)); return m < 2 ? WHITE : m < 5.5 ? FLAG : COBBLE; }); yard(-255.5, -94.5, -249.3, -87.0);
        const s5 = []; for (let k = 0; k < 5; k++) { const a = k * 144 * D2R; s5.push([x + Math.sin(a) * 4.9, z - Math.cos(a) * 4.9]); } s5.forEach((p, k) => { const q = s5[(k + 1) % 5]; line(p[0], p[1], q[0], q[1], 0.16, BRASS); }); ring(x, z, 5.15, 0.16, BRASS);
        arch('rocket', x, z, y, plinth(3.0, 3.0, 0.6, 'marble', 0x9a938a).concat([cyl(0, 0.6, 0, 0.62, 0.5, 'calm_gunmetal', null)])); solid(x, z, 3.0, 3.0, 2.6); put('missile', x, z, 0, { y: 3.5, h: 1.05, mid: 0.52, pose: [0, 0, 1.5708], noBlock: true });
        [[0, 1, 0], [0, -1, 180], [1, 0, 90], [-1, 0, 270]].forEach(s => put('rose_bed', x + s[0] * 2.15, z + s[1] * 2.15, s[2], { h: undefined })); lamp(x, z + 2.4, 1.0, 0xff7aa8, 1.4, 8); }
    /* THE TRANSIT TERRACE: the kiosk and its tables */
    { lay([-325.5, -143.5, -308, -129.5], (i, j) => (i + j) % 2 ? COBBLE : FLAG); yard(-318.5, -136.5, -325.0, -131.4); put('dcj_news_kiosk', -316.75, -138.25, 180); cafe(-320.6, -134.2, 10); cafe(-316.4, -133.0, 50); lamp(-316.75, -136.2, 2.3, 0xffb866, 1.6, 9); }
    /* the pavements along the avenue: bands across the bare hexagons at the Courthouse and Dispatch */
    [[-346.5, -178.5, -332.5, -168], [-325.5, -178.5, -308, -168], [-241.5, -178.5, -206.5, -168], [-199.5, -178.5, -182, -168], [-266, -178.5, -248.5, -168]].forEach(b => lay(b, (i, j) => (i % 3 === 0) ? FLAG : (i % 3 === 1 && j === 1) ? COBBLE : null));

    /* ════ THE WALLS ════ */
    const BOX = { F: [-98, -252, 70, -84], C: [-350, -252, -182, -84] }, L = SC.solids(F), NOT = /Glass|Window|Door|Shutter|Decal|Sign|^txt:|leaves|^mark/;
    const trees = F.filter(f => f.k === 'tree'), foot = []; F.forEach(f => { if (f.k !== 'texbuilding' || !(f.w > 0)) return; const t = Math.round(Math.sin((f.rot || 0) * D2R)) !== 0; foot.push([f.x - (t ? f.d : f.w) / 2, f.z - (t ? f.w : f.d) / 2, f.x + (t ? f.d : f.w) / 2, f.z + (t ? f.w : f.d) / 2, f]); });
    const inFoot = (x, z) => foot.some(q => x > q[0] + 0.05 && x < q[2] - 0.05 && z > q[1] + 0.05 && z < q[3] - 0.05);
    const doors = []; foot.forEach(q => { const f = q[4]; if (!f.hollow) return; const a = (f.rot || 0) * D2R, c = Math.cos(a), s = Math.sin(a), at = (lx, lz) => doors.push([f.x + lx * c - lz * s, f.z + lx * s + lz * c]);
        const Lw = f.w - 0.12, cols = Math.max(1, Math.round(Lw / 1.75)), cw = Lw / cols, col = f.door >= 1 ? Math.min(cols - 1, Math.round(+f.door) - 1) : Math.floor((cols - 1) / 2); at(f.doorLx != null ? f.doorLx : -Lw / 2 + (col + 0.5) * cw, f.d / 2);
        (f.gaps || []).forEach(g => { const u = g.u || 0; if (g.side === 'f') at(u, f.d / 2); else if (g.side === 'b') at(u, -f.d / 2); else if (g.side === 'l') at(-f.w / 2, u); else at(f.w / 2, u); }); });
    const rows = {}, WIN = 'urban:GlassWindowTall1a-Glow'; let kind = 0; const spots = [];
    ['F', 'C'].forEach(D => { const B = BOX[D]; foot.filter(q => q[4].x > B[0] && q[4].x < B[2] && q[4].z > B[1] && q[4].z < B[3]).forEach(q => {
        [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(v => { const ax = v[0] === 0, a0 = ax ? q[0] : q[1], a1 = ax ? q[2] : q[3], w0 = v[0] > 0 ? q[2] : v[0] < 0 ? q[0] : v[1] > 0 ? q[3] : q[1], Ls = SC.near(L, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, Math.hypot(q[2] - q[0], q[3] - q[1]) / 2 + 5), bk = [-v[0], 0, -v[1]];
            const pt = (u, d) => ax ? [u, w0 + v[1] * d] : [w0 + v[0] * d, u]; const col = [];
            /* every 25 cm along the wall: is it blank from knee to 3.2 m, how far out does it stand, what is the ground there */
            for (let u = a0 + 0.3; u <= a1 - 0.3; u += 0.25) { const p = pt(u, 1.1), g = feet(p[0], p[1]); let d = null, ok = g != null && !inFoot(p[0], p[1]) && !inFoot(...pt(u, 2.6));
                const g2 = feet(...pt(u, 2.4)); if (g2 == null || g == null || Math.abs(g2 - g) > 0.35) ok = false;
                if (ok && doors.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < 2.4)) ok = false;
                if (ok && props.some(e => typeof e.x === 'number' && !/street_drain|light_glow/.test(e.key) && Math.abs((ax ? e.x : e.z) - u) < 0.75 && Math.abs((ax ? (e.z - w0) * v[1] : (e.x - w0) * v[0])) < 1.5)) ok = false;
                if (ok && trees.some(e => Math.hypot(e.x - p[0], e.z - p[1]) < 1.6)) ok = false;
                if (ok) for (const y of [0.35, 1.1, 2.0, 2.9]) { const s = pt(u, 1.9), h = SC.cast(Ls, [s[0], g + y, s[1]], bk, 0, 2.1); if (!h || h.exit || h.s.P.kind === 'over' || h.s.P.kind === 'glass' || NOT.test(String(h.s.P.key || ''))) { ok = false; break; } const e = 1.9 - h.t; if (d == null) d = e; else if (Math.abs(e - d) > 0.14) { ok = false; break; } d = Math.max(d, e); }
                col.push(ok ? { u, d, g } : null); }
            let run = []; const flush = () => { if (run.length >= 15) spots.push({ D, v, ax, u0: run[0].u, u1: run[run.length - 1].u, d: Math.max(...run.map(r => r.d)), g: Math.max(...run.map(r => r.g)), w0, id: q[4].id }); run = []; };
            col.forEach(c => { if (!c || (run.length && (Math.abs(c.d - run[run.length - 1].d) > 0.08 || Math.abs(c.g - run[run.length - 1].g) > 0.1))) { flush(); if (!c) return; } run.push(c); }); flush(); }); }); });
    /* one stretch at a time, long ones cut in bays of about 6 m; the kinds take turns, so two of one kind are never side by side */
    const FAD = ADS.filter(a => /INSURANCE|MUTUAL|ICARUS|LANDSLIDE|PANDORA|PHOENIX/.test(a[0]));
    spots.forEach(s => { const len = s.u1 - s.u0, bays = Math.max(1, Math.floor(len / 5.6)), bw = len / bays, face = s.v[1] > 0 ? 0 : s.v[1] < 0 ? 180 : s.v[0] > 0 ? 270 : 90; for (let i = 0; i < bays; i++) { const u = s.u0 + (i + 0.5) * bw, W = Math.min(bw - 0.5, 5.4), at = s.ax ? [u, s.w0 + s.v[1] * (s.d + 0.01)] : [s.w0 + s.v[0] * (s.d + 0.01), u], parts = [], k = kind++;
        const what = s.D === 'F' ? ['win', k % 24 === 1 ? 'ad' : null, 'ivy', 'win', null, k % 16 === 5 ? 'ticker' : 'win', 'ivy', null][k % 8] : ['win', 'ivy', 'win', null][k % 4]; if (!what) continue;
        if (what === 'win') { const m = W > 4.6 ? 3 : W > 3.1 ? 2 : 1, st = W / m; for (let j = 0; j < m; j++) { const x = (j - (m - 1) / 2) * st; parts.push(box(x, 0.62, 0.05, 1.42, 2.16, 0.1, null, s.D === 'F' ? 0x1e4a38 : 0x3a3630), quad(x, 0.72, 0.11, 1.22, 1.96, 0, WIN, 0xffffff, { glow: 0.75 }), box(x, 0.48, 0.12, 1.66, 0.14, 0.26, 'marble_light', 0xd8d0c2), box(x, 2.78, 0.1, 1.7, 0.2, 0.2, 'marble_light', 0xd8d0c2)); if (s.D === 'F') parts.push(box(x, 2.98, 0.34, 1.7, 0.09, 0.7, null, 0x1e4a38, { under: true })); else parts.push(box(x, 0.62, 0.24, 1.4, 0.24, 0.2, 'leaves_3', 0xc8d8a8)); } }
        else if (what === 'ivy') { let sd = Math.round(u * 13 + s.w0 * 7); const rnd = () => ((sd = (sd * 1103515245 + 12345) & 0x7fffffff) % 1000) / 1000; for (let x = -W / 2 + 0.35; x < W / 2 - 0.2; x += 0.62) { const h = 1.3 + rnd() * 1.7, t = 0.1 + rnd() * 0.12; parts.push(box(x, 0, t / 2, 0.66, h, t, 'leaves_3', rnd() > 0.5 ? 0xc8d8a8 : 0xa4bc8c)); if (rnd() > 0.55) parts.push(box(x + 0.1, h - 0.1, 0.05, 0.4, 0.5 + rnd() * 0.4, 0.1, 'leaves_3', 0xa4bc8c)); } parts.push(box(0, 0, 0.2, W, 0.28, 0.4, 'marble_light', 0xd8d0c2)); }
        else if (what === 'ad') { const ad = FAD[(tally.ads || 0) % FAD.length], w = Math.min(W, 4.2), h = 1.9, hx = c => parseInt(c.slice(1), 16); parts.push(box(0, 0.8, 0.08, w + 0.2, h + 0.2, 0.16, null, 0x1a1b20), box(0, 0.9, 0.1, w, h, 0.18, null, hx(ad[3]), { glow: 0.45 })); [[0.36, 0.9, 0.52, ad[0], ad[4], ad[5]], [0.1, 0.82, 0.2, ad[1], 'way', '']].forEach(t => parts.push(quad(0, 0.9 + h * t[0], 0.21, w * t[1], h * t[2], 0, 'txt:' + t[3] + '|' + ad[2] + '||' + r3(w * t[1] / (h * t[2])) + '||' + t[4] + (t[5] ? '|' + t[5] : ''), 0xffffff, { kind: 'over', glow: 0.85 }))); n('ads'); }
        else { const tx = (t, col, y) => quad(0, y, 0.215, W - 0.3, 0.46, 0, 'txt:' + t + '|' + col + '||' + r3((W - 0.3) / 0.46) + '||dot', 0xffffff, { kind: 'over', glow: 1 });
            parts.push(box(0, 1.35, 0.1, W, 1.15, 0.2, null, 0x101314), box(0, 2.5, 0.13, W + 0.16, 0.1, 0.26, 'marble_light', 0xd8d0c2), box(0, 1.25, 0.13, W + 0.16, 0.1, 0.26, 'marble_light', 0xd8d0c2), tx('PNDR +4.04   ICRS +9.81', '#46ffa0', 1.93), tx('CLMY -13.0   GOLD -6.66', '#ff5048', 1.42)); }
        /* the walls of a block of four plots in one row: a draw a sheet a block, not a wall */
        const px = Math.floor((at[0] + 350) / 84), pz = Math.floor((at[1] + 252) / 84), X = -350 + px * 84 + 42, Z = -252 + pz * 84 + 42, id = px + '-' + pz + (what === 'ad' ? 'ad' + k : ''), row = rows[id] || (rows[id] = { k: 'arch', id: 'dc:fc:w' + id, x: X, z: Z, y: r3(s.g), rot: 0, cast: false, parts: [] });
        parts.forEach(q => { const R = face * D2R, c = Math.cos(R), sn = Math.sin(R), lx = q.p[0], lz = q.p[2]; q.p = [r3(at[0] - X + lx * c - lz * sn), r3(q.p[1] + s.g - row.y), r3(at[1] - Z + lx * sn + lz * c)]; const ry = ((q.ry || 0) + face) % 360; if (ry) q.ry = ry; else delete q.ry; row.parts.push(q); });
        n('wall ' + what); if (LOG) console.log('SWEEP FC', s.D, what, s.id, r3(at[0]), r3(at[1]), 'face', face, 'w', r3(W), 'd', r3(s.d)); } });
    Object.values(rows).forEach(q => F.push(q));
    return { tally, say };
};
