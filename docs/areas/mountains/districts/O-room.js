/* MOUNT OLYMPUS, THE ROOM DESIGN (2026-12-25, mondo's "Build all of it" on the plan + mock-ups). The crown of the ski mountain (room `site_prebuilt_shasta_ow_lodge`)
   IN THE ROOM'S OWN SQUARES (156 x 120; x east, y south; a square 3.5 m, a level 1.75 m), laid by bake-mountains.js over the finished mountain. O.js still makes the
   district's pieces and people; here they are stood again on the new crown (no piece is lost: `LEFT` below names the few that a new one replaces).
   Notes: docs/notes/areas-complexes.md "MOUNT OLYMPUS + THE NORTH POLE, REBUILT".
   THE SQUARES: the crown = level 64, X 123..155 Y 48..71 · THE TEMPLE on its podium X 130..146 Y 49..65, the cella (walked into, open doorway) X 134..142 Y 53..62 ·
   THE COLOSSUS on the crag behind it X 133..143 Y 38..46 · THE TWELVE THRONES, a half ring open to the west round (124,53) · THE STADIUM X 123..129 Y 60..69 ·
   THE COVERED WALK X 147..152 Y 53..69 · THE HANGING GARDENS, three terraces down the south face (60, 56, 52), the great stair X 136..140 between them ·
   THE THEATRE cut into the slope X 144..155 Y 79..93 · THE OLIVE GROVE X 122..135 Y 89..95 · the Grand Stair up to Heaven X 151,152 Y 48. */
'use strict';
const KIT = require('../kit.js'), { col, r2, C, U, M, wh, gd } = KIT, { PL, MB, GD, WHT, TER, LAP, CRM } = M;
exports.pal = ['calm_marble', 'calm_grass', 'calm_checker'];   // the crown's own sheets, after the room's eight
const LEFT = { royal_throne: 'the twelve marble thrones', greek_column: 'the new white columns', white_cloud: 'the cloud cards (a cloud is never a model)' };

exports.build = ctx => {
    const { R2, MASS, OK } = ctx; R2.props = R2.props.filter(p => !(p.key === 'white_cloud' && p.x > 100));   /* (every cloud up here is a painted card now) */
    const { cell, mx, mz, gx, gz } = R2, K = KIT.sheet(Object.assign({ tag: 'oly' }, ctx)), N0 = ctx.base, W = K.W, b0 = (x, y) => N0[y * (W + 1) + x], CAP = 64;
    const X0 = 120, Y0 = 48, Y1 = 95, home = (x, y) => x >= X0 && y >= Y0 && y <= Y1, own = (x, y) => home(x, y) && (y <= 71 || x >= 126 || y >= 88);
    const sq = q => [Math.floor((q.x - gx(0)) / C), Math.floor((q.z - gz(0)) / C)];

    /* ── WHAT STOOD THERE: the pieces are taken up (put down again below); the old temple, dais, seats and their blockers go ── */
    const old = [], people = []; R2.props = R2.props.filter(p => { const [x, y] = sq(p); if (!home(x, y) || (y >= 84 && x <= 129 && x >= 120 && !(y >= 84 && x >= 132))) return true; old.push(Object.assign({ X: x, Y: y, dx: r2(p.x - mx(x)), dz: r2(p.z - mz(y)) }, { p })); return false; });
    const P = R2.props;
    R2.npc = R2.npc.filter(n => { const [x, y] = sq(n); if (!home(x, y)) return true; people.push({ X: x, Y: y, n }); return false; });
    R2.F = R2.F.filter(f => { const x = f.x != null ? f.x : f.x0, z = f.z != null ? f.z : f.z0; if (x == null) return true; const s = sq({ x, z }); if (/^(mtn:(oly|temple))/.test(f.id || '')) return false; if (!home(s[0], s[1])) return true; if (f.k === 'wall' || f.k === 'tree') return false; return true; });
    /* a run's marker poles on the crown itself */
    R2.F.forEach(f => { if (f.k !== 'arch' || !/:poles$/.test(f.id || '')) return; f.parts = f.parts.filter(q => { const s = sq({ x: f.x + q.p[0], z: f.z + q.p[2] }); return !(s[0] >= 123 && s[1] >= 48 && s[1] <= 95); }); });
    R2.F = R2.F.filter(f => !(f.k === 'arch' && f.parts && !f.parts.length));
    R2.marks = R2.marks.filter(m => !(m.x0 > 145 && m.z0 > 0 && m.z0 < 40));

    /* ── THE GROUND ── */
    const mb = 'calm_marble', gr = 'calm_grass', ck = 'calm_checker';
    /* the west side: the mountain's own even slope, no crag over the crown's edge; it meets the crown's level at X 123 */
    K.each(114, 48, 125, 88, (x, y) => { const v = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const X = x + i, Y = y + j, n = b0(X, Y), k = Y <= 72 ? Math.max(0, Math.min(1, (X - 117) / 6)) : 0; return n + (CAP * U - n) * k; }); const ch = cell[y][x]; K.set(x, y, v, MASS[ch] || ch === 'm' ? 's' : ch, 'ice'); if (cell[y][x] === 'i') K.paint(x, y, 'ice_1'); if (cell[y][x] === 'o') K.paint(x, y, 'igloo'); });
    /* the shoulders north of the crown and the crag that carries the Colossus */
    K.each(130, 36, 155, 47, (x, y) => { const v = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const X = x + i, Y = y + j, e = Math.min(1, (Y - 36) / 5) * Math.min(1, (X - 130) / 3), t = (62 + 1.6 * Math.sin(X * 0.7) * Math.sin(Y * 0.9)) * U; return K.at(X, Y) + (t - K.at(X, Y)) * e; }); K.set(x, y, v, 'r', y < 40 ? 'ice' : (x + y) % 5 ? 'ice' : 'calm_marble'); });
    K.flat(133, 38, 143, 46, 68, 'r', 'ice'); K.flat(134, 38, 142, 46, 71, 'r', 'ice'); K.flat(135, 39, 141, 45, 74, 'r', mb);
    K.flat(123, 48, 155, 71, 64, 'm', mb);
    K.flat(130, 49, 146, 65, 65, 'm', mb); K.flat(131, 50, 145, 64, 66, 'm', ck); K.stair(134, 65, 142, 66, 's', 66, 'm', mb);
    for (const x of [124, 126, 128]) K.each(x, 49, x, 57, (i, j) => K.paint(i, j, 'marble_light'));
    K.each(147, 53, 152, 69, (x, y) => K.paint(x, y, (x === 149 || x === 150) ? ck : mb)); K.each(136, 67, 140, 71, (x, y) => K.paint(x, y, ck));
    /* the stadium: the track is level, two rows of stone seats a level apart, an aisle up the middle */
    K.each(123, 60, 129, 67, (x, y) => K.paint(x, y, (x === 126 && y > 61 && y < 66) ? gr : 'marble_light')); K.flat(123, 68, 129, 68, 65, 'm', mb); K.flat(123, 69, 129, 69, 66, 'm', mb); K.stair(126, 68, 126, 69, 'n', 66, 'm', mb);
    /* THE HANGING GARDENS */
    [[126, 155, 72, 77, 60], [130, 143, 78, 83, 56], [130, 143, 84, 88, 52]].forEach(([a, b, c, d, l]) => { K.flat(a, c, b, d, l, 'm', gr); K.each(a, c, b, c, (x, y) => K.paint(x, y, mb)); K.each(135, c, 141, d, (x, y) => K.paint(x, y, mb)); });
    /* the rock west of the lower terraces: it stands a level over their edge and runs down into the mountain */
    K.each(126, 78, 129, 88, (x, y) => { const v = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const X = x + i, Y = y + j, k = (X - 126) / 4, t = (Y <= 78 ? 60 : Y <= 84 ? 57 : 53) * U; return b0(X, Y) + (t - b0(X, Y)) * Math.min(1, k * 1.3); }); K.set(x, y, v, 'r', 'ice'); });
    K.each(144, 72, 146, 77, (x, y) => K.paint(x, y, mb));
    K.stair(136, 72, 140, 75, 's', 64, 'm', mb); K.stair(136, 78, 140, 81, 's', 60, 'm', mb); K.stair(136, 84, 140, 87, 's', 56, 'm', mb);
    /* the foot of the gardens: the landing (48) eases into the mountain's slope; the way comes up through the grove */
    const pad = (X, Y) => { const dx = Math.max(0, 134 - X, X - 156), dy = Math.max(0, 87 - Y, Y - 96), d = Math.hypot(dx, dy); return Math.max(0, 1 - d / 9); }, sm = k => k * k * (3 - 2 * k);
    K.each(120, 86, 155, 104, (x, y) => { if (x >= 130 && x <= 143 && y <= 88) return; const ch = cell[y][x], v = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j]) => { const X = x + i, Y = y + j, n = y >= 96 ? K.at(X, Y) : b0(X, Y), k = sm(pad(X, Y)); return n + (48 * U - n) * k; });
        if (y >= 96) { if (!MASS[ch]) K.set(x, y, v); return; } if (x < 126 && y < 88) return; K.set(x, y, v, (x >= 141 || MASS[ch]) ? 'm' : ch, null); K.paint(x, y, x >= 144 ? mb : x >= 134 && x <= 142 ? mb : cell[y][x] === 'o' ? 'igloo' : gr); });
    K.stair(136, 89, 140, 92, 's', 52, 'm', mb);
    /* THE THEATRE: rings of whole squares, a level each, round the floor (149, 88); an aisle straight up the middle joins it to the garden above */
    K.flat(144, 79, 155, 93, 48, 'm', mb); K.each(144, 78, 155, 86, (x, y) => { const d = Math.hypot(x - 149, y - 88), k = Math.max(0, Math.min(8, Math.round(d - 1))); K.flat(x, y, x, y, 48 + k, 'm', k % 2 ? mb : 'marble_light'); });
    K.each(149, 79, 149, 86, (x, y) => K.stair(x, y, x, y, 's', 48 + (87 - y), 'm', mb)); K.flat(144, 78, 155, 78, 56, 'm', gr); K.each(146, 88, 152, 90, (x, y) => K.paint(x, y, ck));
    K.flat(146, 92, 152, 92, 49, 'm', ck); K.stair(153, 92, 153, 92, 'e', 49, 'm', mb); K.stair(145, 92, 145, 92, 'w', 49, 'm', mb);
    /* the ways through are kept clear: the Pilgrim Way, the walk to the Long Descent, the Grand Stair, the doorway of the temple, the painting */
    ctx.ways.forEach(k => { const [x, y] = k.split(':').map(Number); if (home(x, y) && y >= 88) K.keep.add(k); }); K.each(143, 88, 155, 90, (x, y) => K.keep.add(x + ':' + y)); K.each(151, 48, 152, 52, (x, y) => K.keep.add(x + ':' + y));
    K.each(136, 60, 140, 64, (x, y) => K.keep.add(x + ':' + y)); K.each(135, 54, 136, 55, (x, y) => K.keep.add(x + ':' + y)); K.each(137, 67, 139, 71, (x, y) => { if (y !== 69 || x !== 138) K.keep.add(x + ':' + y); }); K.each(136, 72, 140, 95, (x, y) => K.keep.add(x + ':' + y));
    K.each(120, 48, 135, 95, (x, y) => { if (cell[y][x] === 'i') K.keep.add(x + ':' + y); });

    /* ── THE TEMPLE: 28 columns, every second square; the cella's walls are whole squares, its doorway three squares wide and open ── */
    const L64 = 64 * U, L66 = 66 * U, TX = mx(138), TZ = mz(57), H = 13;
    const colSq = []; for (let x = 131; x <= 145; x += 2) colSq.push([x, 50], [x, 64]); for (let y = 52; y <= 62; y += 2) colSq.push([131, y], [145, y]);
    colSq.forEach(([x, y]) => K.solid(x, y, 1, 1, H, L66));
    K.solid(134, 53, 9, 1, H, L66); K.solid(134, 54, 1, 9, H, L66); K.solid(142, 54, 1, 9, H, L66); K.solid(135, 62, 2, 1, H, L66); K.solid(140, 62, 2, 1, H, L66);
    K.look('temple', TX, L66, TZ, a => {
        colSq.forEach(([x, y]) => col(a, mx(x) - TX, 0, mz(y) - TZ, 1.15, H));
        const w = 15 * C + 0.8, d = w; for (const e of [-1, 1]) { a.box(0, H, e * (d / 2 - 1.6), w, 1.5, 2.6, MB, WHT, wh({ under: true })); a.box(0, H + 1.5, e * (d / 2 - 1.6), w - 0.3, 1.9, 2.4, PL, LAP, { glow: 0.5, under: true }); a.box(e * (w / 2 - 1.6), H, 0, 2.6, 1.5, d - 5.8, MB, WHT, wh({ under: true })); a.box(e * (w / 2 - 1.6), H + 1.5, 0, 2.4, 1.9, d - 5.8, PL, LAP, { glow: 0.5 }); }
        for (let i = 0; i < 15; i++) for (const e of [-1, 1]) a.box(-w / 2 + 2 + i * (w - 4) / 14, H + 1.6, e * (d / 2 - 0.35), 1.1, 1.7, 0.25, GD, null, gd());
        a.box(0, H + 3.4, 0, w + 1.4, 0.7, d + 1.4, GD, null, gd({ under: true })); a.box(0, H - 0.05, 0, w - 5.4, 0.1, d - 5.4, PL, 0xe8dcc0, { glow: 0.55, sides: false, top: false, under: true });   // the ceiling over the walk round the cella
        for (const e of [-1, 1]) { a.dome(0, H + 5.4, e * (d / 2 + 0.75), 2.2, 2.2, GD, null, gd({ seg: 20 })); a.cyl(e * (w / 2), H + 4.1, d / 2 + 0.2, 0.45, 2, GD, null, gd({ r2: 0.05, seg: 8 })); } a.cyl(0, H + 12.9, d / 2 + 0.2, 0.5, 2.6, GD, null, gd({ r2: 0.05, seg: 8 }));
        /* the cella: outside */
        const cw = 9 * C, cd = 10 * C, zc = mz(57.5) - TZ, zf = zc + cd / 2, Q = { roof: true };
        a.box(-cw / 2 + C / 2, 0, zc, C, H, cd, PL, CRM, wh({ top: false })); a.box(cw / 2 - C / 2, 0, zc, C, H, cd, PL, CRM, wh({ top: false })); a.box(0, 0, zc - cd / 2 + C / 2, cw - 2 * C, H, C, PL, CRM, wh({ top: false }));
        for (const e of [-1, 1]) a.box(e * 3 * C, 0, zf - C / 2, 3 * C - 0.02 - C, H, C - 0.02, PL, CRM, wh({ top: false })); a.box(0, 9.4, zf - C / 2, 5 * C, H - 9.4, C - 0.02, PL, CRM, wh({ top: false, under: true }));
        for (const e of [-1, 1]) { a.box(e * (1.5 * C + 0.25), 0, zf + 0.1, 0.8, 9.6, 0.7, GD, null, gd()); a.box(e * (1.5 * C + 0.02), 0, zf - C / 2, 0.1, 9.4, C, PL, 0xffe2b0, { glow: 0.75 }); } a.box(0, 9.4, zf + 0.12, 3 * C + 2.4, 1, 0.8, GD, null, gd({ under: true }));
        for (const e of [-1, 1]) { a.box(e * (cw / 2 + 0.06), 0, zc, 0.14, 1.3, cd + 0.2, PL, LAP, { glow: 0.45 }); a.box(e * (cw / 2 + 0.06), H - 2.2, zc, 0.14, 0.7, cd + 0.2, GD, null, gd()); a.box(e * 3.25 * C, 0, zf + 0.06, 2.5 * C, 1.3, 0.14, PL, LAP, { glow: 0.45 }); } a.box(0, 0, zc - cd / 2 - 0.06, cw, 1.3, 0.14, PL, LAP, { glow: 0.45 });
        /* the cella: inside (7 x 8 squares). Lit marble: its parts glow, they cost no lamp */
        const iw = 7 * C, id = 8 * C, zi = mz(57.5) - TZ, IN = (g, x) => Object.assign({ glow: g }, x || {}), t = 0.08;
        for (const e of [-1, 1]) { a.box(e * (iw / 2 - t), 0, zi, t, 1.6, id, PL, LAP, IN(0.6)); a.box(e * (iw / 2 - t), 1.6, zi, t, 0.25, id, GD, null, IN(0.8, { gain: 1.6 })); a.box(e * (iw / 2 - t), 1.85, zi, t, 8.2, id, PL, 0xfff0d2, IN(0.78)); a.box(e * (iw / 2 - t), 10.05, zi, t, 0.9, id, PL, TER, IN(0.7)); a.box(e * (iw / 2 - t), 10.95, zi, t, 2.05, id, PL, 0xfff0d2, IN(0.7)); }
        a.box(0, 0, zi - id / 2 + t, iw, H, t, PL, 0xffe6b8, IN(0.82)); a.box(0, 0, zi - id / 2 + 2 * t, iw, 1.6, t, PL, LAP, IN(0.6)); a.box(0, 1.6, zi - id / 2 + 2 * t, iw, 0.25, t, GD, null, IN(0.8, { gain: 1.6 }));
        a.cyl(0, 7.2, zi - id / 2 + 0.2, 0.01, 0.01, GD, null, IN(0.8)); a.box(0, 3.6, zi - id / 2 + 0.24, 7.6, 7.2, 0.1, PL, LAP, IN(0.55)); for (const e of [-1, 1]) a.box(e * 4, 1.6, zi - id / 2 + 0.3, 0.8, 9.6, 0.3, GD, null, IN(0.8, { gain: 1.5 })); a.box(0, 11, zi - id / 2 + 0.3, 9.4, 0.8, 0.3, GD, null, IN(0.8, { gain: 1.5 }));   // the blue niche behind the statue
        a.box(0, H - 0.3, zi, iw, 0.1, id, PL, LAP, { glow: 0.42, sides: false, top: false, under: true }); for (let i = 0; i <= 8; i++) a.box(0, H - 0.6, zi - id / 2 + i * C, iw, 0.45, 0.4, GD, null, IN(0.75, { gain: 1.5, under: true, top: false })); for (let i = 0; i <= 7; i++) a.box(-iw / 2 + i * C, H - 0.58, zi, 0.4, 0.4, id, GD, null, IN(0.75, { gain: 1.5, under: true, top: false }));
        /* the statue's base over three squares, its step, two gold lines down the floor */
        const zb = mz(54.5) - TZ; a.box(0, 0, zb, 3 * C - 0.3, 1.4, 2 * C - 0.6, MB, WHT, IN(0.6)); a.box(0, 1.4, zb, 3 * C, 0.16, 2 * C - 0.3, GD, null, IN(0.8, { gain: 1.5 })); for (const e of [-1, 1]) a.box(e * 5.25, 0.02, zi + 2, 0.24, 0.03, id - 5, GD, null, IN(0.85, { gain: 1.6, sides: false }));
    });
    { const w = 15 * C + 0.8 + 1.4; K.look('templeroof', TX, L66 + H + 4.1, TZ, a => { a.roof('gable', 0, 0, 0, w - 1.6, 8.8, w + 1, PL, TER, { glow: 0.25, under: true }); a.roof('gable', 0, 0, 0, w + 0.5, 8.5, w + 0.6, PL, 0xf4ead6, { glow: 0.42 }); }, 90); }   // (the terracotta stands 0.3 m over a white one that runs 0.9 m further out: the pediments)
    const FIRE = OK.flame, bowl = (x, y, lift, foot) => { const s = K.put('tripod_bowl', x, y, lift ? { y: lift } : {}), X = mx(s[0]), Z = mz(s[1]); K.look('fire:' + s[0] + ':' + s[1], X, foot != null ? foot : K.h(X, Z), Z, a => { if (lift) OK.plinth(Object.assign({}, { box: a.box }), 0, 0, 1.3, lift); FIRE({ cyl: a.cyl }, 0, (lift || 0) + 1.3, 0, 1); }); return s; };
    const onPlinth = (key, x, y, h, o) => { const s = K.put(key, x, y, Object.assign({ y: h }, o || {})), X = mx(s[0]), Z = mz(s[1]); K.look('pl:' + s[0] + ':' + s[1], X, K.h(X, Z), Z, a => OK.plinth({ box: a.box }, 0, 0, 1.3, h)); return s; };
    /* inside the cella: the statue, its altar, and everything that stood in the old one (a prop under a roof is `floor: true`) */
    const IN = { floor: true }, inn = (key, x, y, o, dx, dz) => K.put(key, x, y, Object.assign({}, IN, o || {}), dx, dz);
    K.solid(137, 54, 3, 2, 1.5, L66); K.raw('god_statue', TX, mz(54.5), { y: r2(L66 + 1.56), h: 7, face: 180, floor: true, noBlock: true });
    inn('stone_altar', 138, 57, { face: 180 }); { const [ax, az] = [TX, mz(57)]; K.raw('laurel_wreath', ax + 0.5, az, { y: 0.95, floor: true }); K.raw('oil_lamp', ax - 0.5, az, { y: 0.95, floor: true }); }
    const cellaBowl = (x, y) => { const s = inn('tripod_bowl', x, y); K.look('fire:cella' + x, mx(s[0]), L66, mz(s[1]), a => FIRE({ cyl: a.cyl }, 0, 1.3, 0, 1)); };
    cellaBowl(136, 57); cellaBowl(140, 57); inn('angel_statue', 140, 54, { face: 210, h: 4.2 }); inn('angel_statue', 136, 59, { face: 90, h: 4.2 });
    for (const [x, y, f] of [[135, 57, 90], [135, 60, 90], [141, 57, 270], [141, 60, 270]]) { const s = inn('marble_bust', x, y, { y: 0.95, face: f }); K.look('pl:' + s[0] + ':' + s[1], mx(s[0]), L66, mz(s[1]), a => OK.plinth({ box: a.box }, 0, 0, 1.2, 0.95)); }
    inn('greek_couch', 135, 58, { face: 90 }); inn('lyre', 135, 59, { face: 140 }, 0.6, 0.6); inn('lectern', 141, 61, { face: 200 }); inn('votive_stand', 135, 61, { face: 160 }); inn('giant_hourglass', 141, 58, { face: 270 });
    inn('greek_amphora', 141, 59, {}, 0.9, 0.9); inn('greek_amphora', 141, 56, { face: 80 }, 0.9, -0.6); inn('stone_urn', 135, 56, {}, -0.9, -0.6); inn('candelabra', 136, 56, {}, 0.6, 0.6); inn('candelabra', 140, 56, {}, -0.6, 0.6);
    R2.anchorsO.painting = { x: mx(135.5), z: r2(gz(54) + 0.3), face: 180 };
    old.filter(o => o.X >= 132 && o.X <= 143 && o.Y >= 48 && o.Y <= 59 && o.p.floor).forEach(o => { o.done = 1; });

    /* ── THE COLOSSUS on the crag, 52 m ── */
    K.raw('olympus_colossus', mx(138), mz(42), { y: r2(74 * U + 2), h: 52, face: 180, floor: true, noBlock: true, tall: true });
    K.look('plinth', mx(138), 74 * U, mz(42), a => { a.box(0, -0.1, 0, 24, 1.6, 24, MB, WHT, wh()); a.box(0, 1.5, 0, 22.4, 0.5, 22.4, GD, null, gd()); a.box(0, -7, 12.4, 24.6, 7, 0.5, PL, 0xf6ecd8, wh()); for (const e of [-1, 1]) a.box(e * 12.4, -7, 0, 0.5, 7, 24.6, PL, 0xf6ecd8, wh()); });

    /* ── THE TWELVE THRONES: a half ring round the hearth, open to the west: the gods look down the mountain, the Spine runs out between them ── */
    { const used = new Set(), n = 12; for (let i = 0; i < n; i++) { const an = (-90 + i * 180 / (n - 1)) * Math.PI / 180, x = Math.round(124 + Math.cos(an) * 5), y = Math.round(53 + Math.sin(an) * 5); if (used.has(x + ':' + y)) throw new Error('two thrones on ' + x + ',' + y); used.add(x + ':' + y);
        K.keep.delete(x + ':' + y); K.solid(x, y, 1, 1, 6, L64); K.raw('olympus_throne', mx(x), mz(y), { h: 6.2, y: 0.02, floor: true, noBlock: true, face: Math.round((Math.atan2(124 - x - 0.001, y - 53) * 180 / Math.PI + 360) % 360) }); } }
    { const s = K.put('tripod_bowl', 124, 53, { y: 0.5 }); K.look('hearth', mx(s[0]), L64, mz(s[1]), a => { a.cyl(0, 0, 0, 1.6, 0.4, MB, WHT, wh({ seg: 24 })); a.cyl(0, 0.4, 0, 1.45, 0.1, GD, null, gd({ seg: 24 })); FIRE({ cyl: a.cyl }, 0, 1.8, 0, 1.3); }); }
    K.look('dais', mx(124), L64, mz(53), a => { a.cyl(0, 0.02, 0, 6.6, 0.03, GD, null, gd({ seg: 48, ri: 6.25 })); a.cyl(0, 0.02, 0, 13.9, 0.03, GD, null, gd({ seg: 48, ri: 13.5 })); });

    /* ── THE STADIUM: the clay track over whole squares, its lanes; the prizes at its west end ── */
    K.look('track', mx(126), L64, mz(63.5), a => { a.box(0, 0, 0, 7 * C, 0.05, 8 * C, PL, 0xc4683e, { glow: 0.3, sides: false }); for (let i = 1; i < 7; i++) a.box(-3.5 * C + i * C, 0.03, 0, 0.14, 0.04, 8 * C, PL, WHT, wh({ sides: false })); for (const e of [-1, 1]) a.box(0, 0.03, e * (4 * C - 0.4), 7 * C, 0.045, 0.5, GD, null, gd({ sides: false })); });
    K.look('seats', mx(126), L64, mz(68), a => { for (const e of [-1, 1]) { a.box(e * 2 * C, 0, -C / 2 - 0.1, 3 * C, U, 0.25, PL, CRM, wh()); a.box(e * 2 * C, U - 0.18, -C / 2 + 0.05, 3 * C, 0.2, 0.7, MB, WHT, wh()); a.box(e * 2 * C, U, C / 2 - 0.1, 3 * C, U, 0.25, PL, CRM, wh()); a.box(e * 2 * C, 2 * U - 0.18, C / 2 + 0.05, 3 * C, 0.2, 0.7, MB, WHT, wh()); } });

    K.look('seatback', mx(126), L64, gz(70), a => { a.box(0, 0, 0.1, 7 * C + 0.4, 2 * U, 0.26, PL, 0xf6ecd8, wh()); a.box(0, 2 * U - 0.3, 0.1, 7 * C + 0.6, 0.34, 0.5, MB, WHT, wh()); for (const e of [-1, 1]) { a.box(e * (3.5 * C + 0.1), 0, -C / 2, 0.26, 2 * U, C, PL, 0xf6ecd8, wh()); a.box(e * (3.5 * C + 0.1), 0, -1.5 * C, 0.26, U, C, PL, 0xf6ecd8, wh()); } });
    /* ── THE COVERED WALK: two rows of columns on whole squares, a tiled roof over the two squares between them ── */
    const SW = mx(149.5), SZ = mz(61); for (let y = 53; y <= 69; y += 2) for (const x of [148, 151]) K.solid(x, y, 1, 1, 6.5, L64);
    K.look('stoa', SW, L64, SZ, a => { for (let y = 53; y <= 69; y += 2) for (const e of [-1, 1]) col(a, e * 1.5 * C, 0, mz(y) - SZ, 0.62, 6.5); const L = 17 * C; for (const e of [-1, 1]) { a.box(e * 1.5 * C, 6.5, 0, 1.9, 1, L, MB, WHT, wh({ under: true })); a.box(e * 1.5 * C, 7.5, 0, 1.7, 0.8, L - 0.2, PL, LAP, { glow: 0.5 }); } a.box(0, 7.4, 0, 3 * C, 0.1, L, PL, 0xe8dcc0, { glow: 0.55, sides: false, top: false, under: true }); a.box(0, 8.3, 0, 13, 0.3, L + 1, GD, null, gd({ under: true })); });
    K.look('stoaroof', SW, L64 + 8.6, SZ, a => a.roof('gable', 0, 0, 0, 17 * C + 1, 2.4, 12.8, PL, TER, { glow: 0.25 }), 90);
    /* THE GATE over the head of the great stair: two pairs of columns, a gable each, the way between them open */
    for (const x of [132, 134, 142, 144]) K.solid(x, 70, 1, 1, 9, L64);
    K.look('gate', TX, L64, mz(70), a => { for (const x of [132, 134, 142, 144]) col(a, mx(x) - TX, 0, 0, 0.8, 9); for (const e of [-1, 1]) { a.box(e * 5 * C, 9, 0, 9.8, 1.2, 2.6, MB, WHT, wh({ under: true })); a.box(e * 5 * C, 10.2, 0, 9.6, 0.9, 2.4, PL, LAP, { glow: 0.5 }); a.roof('gable', e * 5 * C, 11.1, 0, 10.4, 1.9, 3, PL, TER, { glow: 0.25 }); } });
    /* the Grand Stair's gate: two columns of cloud-white and a gold lintel over the way up into Heaven */
    for (const x of [150, 153]) K.solid(x, 48, 1, 1, 9, L64); K.look('heavengate', mx(151.5), L64, mz(48), a => { for (const e of [-1, 1]) col(a, e * 1.5 * C, 0, 0, 0.8, 9); a.box(0, 9, 0, 14, 1.1, 2.6, MB, WHT, wh({ under: true })); a.box(0, 10.1, 0, 14.4, 0.5, 2.9, GD, null, gd()); a.dome(0, 10.6, 0, 1.8, 1.8, GD, null, gd({ seg: 20, glow: 0.7 })); });

    /* ── THE FACES of the terraces: white walls with piers where the ground steps (the ground's own cliff stands behind them) ── */
    const face = (x0, x1, y, l0, l1) => { const w = (x1 - x0 + 1) * C, h = (l1 - l0) * U; K.look('face' + x0 + '_' + y, (gx(x0) + gx(x1 + 1)) / 2, l0 * U, gz(y) + 0.14, a => { a.box(0, 0, 0, w, h, 0.3, PL, 0xf6ecd8, wh()); a.box(0, h - 0.42, 0.12, w, 0.46, 0.7, MB, WHT, wh()); a.box(0, 0, 0.1, w, 0.7, 0.5, MB, WHT, wh()); const n = Math.max(1, Math.round(w / 7)); for (let i = 0; i <= n; i++) a.box(-w / 2 + 0.45 + i * (w - 0.9) / n, 0, 0.18, 0.9, h, 0.5, MB, WHT, wh()); }); };
    [[126, 135, 72, 60, 64], [141, 155, 72, 60, 64], [130, 135, 78, 56, 60], [141, 155, 78, 56, 60], [130, 135, 84, 52, 56], [141, 143, 84, 52, 56], [130, 135, 89, 48, 52], [141, 143, 89, 48, 52]].forEach(q => face(...q));
    /* THE PODIUM: white steps all round, a level each; the flight up its south front */
    [[130, 49, 146, 65, 64], [131, 50, 145, 64, 65]].forEach(([x0, y0, x1, y1, l], n) => { const X0 = gx(x0), X1 = gx(x1 + 1), Z0 = gz(y0), Z1 = gz(y1 + 1), cx = (X0 + X1) / 2, cz2 = (Z0 + Z1) / 2, w = X1 - X0, d = Z1 - Z0, a0 = gx(134) - cx, a1 = gx(143) - cx;
        K.look('podium' + n, cx, l * U, cz2, a => { const side = (x, z, sw, sd) => { a.box(x, 0, z, sw, U - 0.3, sd, PL, 0xf6ecd8, wh()); const lip = 0.24; a.box(x, U - 0.32, z, sw + (sw > sd ? 0 : lip), 0.34, sd + (sw > sd ? lip : 0), MB, WHT, wh()); };
            side(0, -d / 2 - 0.1, w + 0.4, 0.24); for (const e of [-1, 1]) side(e * (w / 2 + 0.1), 0, 0.24, d); side((-w / 2 + a0) / 2, d / 2 + 0.1, a0 + w / 2, 0.24); side((w / 2 + a1) / 2, d / 2 + 0.1, w / 2 - a1, 0.24); }); });
    K.look('stepsT', mx(138), 0, gz(65), a => { for (let i = 0; i < 14; i++) a.box(0, 66 * U - (i + 1) * 0.25, (i + 0.5) * 0.5, 9 * C, 0.27, 0.5, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ faces: 'f' })); for (const e of [-1, 1]) for (const [r, t] of [[0, 66], [1, 65]]) a.box(e * (4.5 * C + 0.1), 64 * U, (r + 0.5) * C, 0.24, (t - 64) * U + 0.05, C, PL, 0xf6ecd8, wh()); }, 0, { solid: false });
    /* the aisles of the theatre and the stadium: steps too */
    K.look('aisle', mx(149), 0, gz(79), a => { for (let i = 0; i < 56; i++) a.box(0, 56 * U - (i + 1) * 0.25, (i + 0.5) * 0.5, C, 0.27, 0.5, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ faces: 'f' })); }, 0, { solid: false });
    K.look('aisle2', mx(126), 0, gz(68), a => { for (let i = 0; i < 14; i++) a.box(0, 64 * U + i * 0.25, (i + 0.5) * 0.5, C, 0.27, 0.5, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ faces: 'b' })); }, 0, { solid: false });
    const cheek = (y0, y1, l0) => { for (const e of [-1, 1]) K.look('cheek' + y0 + e, mx(138) + e * (2.5 * C + 0.14), 0, gz(y0), a => { for (let i = 0; i <= y1 - y0; i++) { const top = (l0 - i) * U, bot = (l0 - (y1 - y0 + 1)) * U; a.box(0, bot, (i + 0.5) * C, 0.3, top - bot, C, PL, 0xf6ecd8, wh()); a.box(0, top, (i + 0.5) * C, 0.5, 0.2, C, MB, WHT, wh()); } }); };
    cheek(72, 75, 64); cheek(78, 81, 60); cheek(84, 87, 56); cheek(89, 92, 52);
    for (const [y0, l0] of [[72, 64], [78, 60], [84, 56], [89, 52]]) K.look('steps' + y0, mx(138), 0, gz(y0), a => { for (let i = 0; i < 28; i++) a.box(0, l0 * U - (i + 1) * 0.25, (i + 0.5) * 0.5, 5 * C, 0.27, 0.5, MB, i % 2 ? 0xf2e8d6 : WHT, wh({ faces: 'f' })); a.box(0, 0, 0, 0.01, 0.01, 0.01, MB); }, 0, { solid: false });
    /* ── THE WATERFALLS: a spring at the crown's rim, a channel two squares wide on each terrace, a sheet over each lip ── */
    [[131, 72, 77, 60, 64], [131, 78, 83, 56, 60], [131, 84, 87, 52, 56], [145, 72, 76, 60, 64]].forEach(([x, y0, y1, l, t]) => { K.water(x, y0, x + 1, y1, l); R2.F.push({ k: 'fall', key: 'water', x: r2(gx(x + 1)), z: r2(gz(y0) + 0.5), face: 180, w: 5.4, y0: r2(t * U + 0.05), y1: r2(l * U - 0.05), free: true }); });
    for (const x of [132, 146]) K.look('spring' + x, gx(x), L64, gz(72) - 0.5, a => { a.box(0, 0, 0, 6.4, 0.5, 1.2, MB, WHT, wh()); a.box(0, 0.5, 0.1, 6.0, 0.06, 0.9, 'water', 0xbfe6ff, { glow: 0.6 }); for (const e of [-1, 1]) { a.box(e * 3.3, 0, 0, 0.7, 1.3, 1.3, PL, CRM, wh()); a.dome(e * 3.3, 1.3, 0, 0.42, 0.42, GD, null, gd({ seg: 12 })); } });
    K.each(131, 71, 132, 71, (x, y) => K.keep.add(x + ':' + y)); K.each(145, 71, 146, 71, (x, y) => K.keep.add(x + ':' + y));
    /* ── THE THEATRE: gold-edged stone on every ring, the stage house (one row of whole squares) ── */
    K.solid(146, 93, 7, 1, 7, 48 * U); K.look('skene', mx(149), 48 * U, mz(93), a => { a.box(0, 0, 0, 7 * C - 0.1, 6, C - 0.1, PL, CRM, wh()); a.box(0, 6, 0, 7 * C + 0.6, 0.9, C + 0.5, PL, LAP, { glow: 0.5, under: true }); a.box(0, 6.9, 0, 7 * C + 1, 0.4, C + 0.9, GD, null, gd({ under: true })); a.roof('gable', 0, 7.3, 0, 7 * C + 1, 2.2, C + 1, PL, TER, { glow: 0.25 }); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 7; col(a, x, U, -C / 2 - 0.55, 0.38, 6 - U); } for (const x of [-7, 0, 7]) { a.box(x, U + 1.5, -C / 2 - 0.02, 3.2, 1.9, 0.16, PL, LAP, { glow: 0.5 }); for (const e of [-0.12, 1.96]) a.box(x, U + 1.5 + e - 0.06, -C / 2 - 0.05, 3.6, 0.18, 0.26, GD, null, gd());   /* painted panels, high on the wall: never a door that does not open */ } });
    K.look('stage', mx(149), 48 * U, gz(92) - 0.1, a => { a.box(0, 0, 0, 7 * C, U - 0.2, 0.26, PL, 0xf6ecd8, wh()); a.box(0, U - 0.24, 0, 7 * C + 0.2, 0.28, 0.5, MB, WHT, wh()); });
    { const rings = []; K.each(144, 79, 155, 86, (x, y) => { if (x === 149) return; const l = Math.round(K.corners(x, y)[0] / U); [[0, 1, 0, C / 2], [1, 0, C / 2, 0], [-1, 0, -C / 2, 0]].forEach(([i, j, ox, oz]) => { const X = x + i, Y = y + j; if (X < 144 || X > 155) return; const m = Math.max(...K.corners(X, Y)) / U; if (m < l - 0.5) rings.push([mx(x) + ox, mz(y) + oz, i, l]); }); });
      K.look('rings', mx(149), 0, mz(84), a => rings.forEach(([x, z, i, l]) => { const w = i ? 0.3 : C, d = i ? C : 0.3; a.box(x - mx(149), l * U - 0.5, z - mz(84), w, 0.52, d, MB, WHT, wh()); a.box(x - mx(149), l * U - U, z - mz(84), w * (i ? 0.7 : 1), U - 0.5, d * (i ? 1 : 0.7), PL, CRM, wh()); })); }
    R2.anchorsO.bayOlympus = { x: mx(154), z: mz(92), face: 0 }; K.each(154, 91, 154, 92, (x, y) => K.keep.add(x + ':' + y));

    /* ── EVERY OTHER PIECE, STOOD AGAIN: [the old plot] -> its new place ── */
    const to = o => { const c = Math.floor(o.X / 12), r = Math.floor(o.Y / 12), lx = o.X % 12, ly = o.Y % 12, k = c + ',' + r;
        if (k === '10,4') return [Math.max(121, o.X), Math.min(58, Math.max(49, o.Y))];
        if (k === '10,5') return [Math.max(123, Math.min(129, o.X + 2)), Math.min(66, Math.max(60, o.Y))];
        if (k === '11,4') return [[131, 67], [133, 66], [135, 67], [141, 67], [143, 66], [145, 67]][{ 1: 0, 2: 0, 3: 2, 4: 1, 7: 4, 8: 3, 9: 5 }[lx] || 0];
        if (k === '11,5') return o.p.key === 'fountain' ? [138, 69] : [lx < 6 ? 147 : 152, 53 + Math.round((ly - 3) * 2.6)];
        if (k === '11,6') return [lx < 5 ? 134 : 142, 74 + (ly > 4 ? 6 : 0)];
        if (k === '12,6') return o.p.key === 'fountain' ? [150, 73] : [Math.min(154, 146 + lx), Math.min(77, 73 + Math.round((ly - 4) * 0.8))];
        if (k === '11,7') return [o.X - 10, Math.min(94, 89 + ly - 4)];
        if (k === '12,7') return [Math.min(153, 145 + lx), Math.min(91, 87 + ly - 6)];
        return [o.X, o.Y]; };
    const PLINTH = { marble_bust: 0.95, angel_statue: 0.9, brass_orrery: 0.8, stone_urn: 0.9, tripod_bowl: 0.8 }; let n = 0, gone = 0;
    old.forEach(o => { if (o.done) return; if (LEFT[o.p.key]) { gone++; return; } const [X, Y] = to(o), p = Object.assign({}, o.p), k = p.key; delete p.key; delete p.x; delete p.z; n++;
        if (k === 'tripod_bowl') { if (o.X === 125 && o.Y === 52) { n--; return; } bowl(X, Y, typeof p.y === 'number' && p.y < 1 ? p.y : 0); return; }
        if (k === 'decor_trophy_cup') { delete p.y; const s = onPlinth(k, 123, 63, 0.95); K.raw('laurel_wreath', mx(s[0]) + 0.45, mz(s[1]) + 0.4, { y: 0.96 }); return; } if (k === 'laurel_wreath' && o.X === 121) { n--; return; }
        if (typeof p.y === 'number' && p.y >= 0.7 && PLINTH[k]) { onPlinth(k, X, Y, p.y, p.face != null ? { face: p.face } : null); return; }
        if (p.y >= 1) delete p.y; K.put(k, X, Y, p, o.dx, o.dz); });
    /* the gods' own units keep their places on the new crown */
    const STAND = { seraphim: [138, 67], angel: [135, 79], cyclops: [127, 61], minotaur: [128, 66], giant: [129, 63], valkraye: [128, 60], nephilim: [141, 82], 'chosen one': [149, 90], 'orb of light': [148, 76], unicorn: [127, 91], watcher: [153, 56] };
    people.forEach(o => { const t = STAND[o.n.race] || [o.X, o.Y]; R2.npc.push(Object.assign({}, o.n, { x: mx(t[0]), z: mz(t[1]) })); });

    /* ── THE GARDENS ── trees and flower beds on whole squares */
    const G = (k, x, y, o) => K.put(k, x, y, o), big = [];
    [[127, 77, 11], [130, 77, 12], [134, 77, 12], [142, 77, 12], [148, 77, 11], [154, 77, 12], [130, 83, 11], [134, 83, 12], [142, 83, 12], [130, 88, 10], [134, 88, 11], [142, 88, 11], [129, 71, 9], [130, 71, 9], [147, 71, 9], [153, 71, 9], [130, 67, 10], [146, 67, 10], [147, 50, 10], [147, 52, 10], [155, 71, 9], [155, 54, 9], [155, 62, 9]].forEach(([x, y, h]) => { G('cypress_tree', x, y, { h }); });
    [[128, 75, 6.5], [134, 75, 5.5], [143, 75, 6], [153, 74, 6], [134, 80, 6], [142, 80, 6.4], [130, 81, 6], [134, 86, 5.6], [142, 86, 6]].forEach(([x, y, h], i) => G('olive_tree', x, y, { h, face: i * 73 % 360 }));
    for (const [y, a, b] of [[73, 126, 130], [73, 133, 134], [73, 142, 144], [79, 130, 130], [79, 133, 134], [79, 142, 143], [85, 133, 134], [85, 142, 143]]) for (let x = a; x <= b; x++) { P.push({ key: 'rose_bed', x: mx(x), z: r2(mz(y) - 1.0), noBlock: true }); }
    for (let i = 0; i < 26; i++) { const T = [[126, 130, 74, 76], [147, 154, 74, 76], [133, 134, 80, 82], [142, 143, 80, 82], [142, 143, 85, 87], [122, 129, 90, 94]][i % 6], x = T[0] + (i * 7) % (T[1] - T[0] + 1), y = T[2] + (i * 5) % (T[3] - T[2] + 1); P.push({ key: 'wild_flowers', x: r2(mx(x) + ((i * 37) % 10 - 5) * 0.25), z: r2(mz(y) + ((i * 53) % 10 - 5) * 0.25), noBlock: true }); }
    bowl(134, 68, 0); bowl(142, 68, 0); bowl(145, 91, 0); bowl(134, 94, 0); bowl(142, 94, 0);

    /* ── THE CLOUDS round the crown: a loose ring under its edge, east, north and south; nothing over the runs ── */
    { let sd = 9; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, L = []; for (let i = 0; i < 230; i++) { const e = rnd(); let x, y, z; if (e < 0.5) { x = 284 + rnd() * 90; z = -120 + rnd() * 260; y = 56 + rnd() * 44; } else { x = 160 + rnd() * 190; z = -96 - rnd() * 110; y = 62 + rnd() * 44; } L.push([x, y, z, 10 + rnd() * 15, 0.85]); } R2.cloudRow = KIT.clouds(L); }
    K.done();
    R2.terrainMore.push("cloudCards: " + JSON.stringify(R2.cloudRow) + ",");
    R2.terrainMore.push("zones: [{ x0: " + gx(119) + ", z0: " + gz(36) + ", x1: " + gx(156) + ", z1: " + gz(96) + ", cliff: 'calm_marble', cliffTint: 0xffffff, pal: " + JSON.stringify(['ice', 'rocks_5', 'ice_1', 'marble_light', 'igloo', 'calm_marble', 'calm_grass', 'calm_checker']) + " }],");
    R2.sheer = [[gx(123), gz(36), gx(156), gz(96)]];
    Object.assign(R2.count, { olympusMoved: n, olympusReplaced: gone, olympusPeople: people.length, olympusSolid: K.solids.size });
};
