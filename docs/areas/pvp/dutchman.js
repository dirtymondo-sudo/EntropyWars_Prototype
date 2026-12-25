/* docs/areas/pvp/dutchman.js (2026-12-25): THE FLYING DUTCHMAN, the lane map (13 x 13, a team at each end of the ship).
   Build: node bake-pvp-map.js docs/areas/pvp/dutchman.js     Notes: docs/notes/areas-complexes.md "THE FLYING DUTCHMAN, THE PVP MAP"
   Not a cut: the story's main deck is a straight 34 x 14 plate. This is the same ship on her own curved lines, laid whole (`whole`): the hull, the masts, the rigging
   and the sea are the story ship's builder (three-renderer.js _hqBuildGalleon, `hull.plan`), the timber is the sheets of the rebuilt decks below (bake-dutchman-kit.py).
   THE SHIP RUNS ALONG x: stern west, bow east (the voyage's own line). s, t = squares from the board's middle, s to the bow, t to starboard. */
'use strict';
const Q = 3.5, LV = 1.75, S = 13, r2 = v => { const q = Math.round(v * 100) / 100; return q === 0 ? 0 : q; };

/* THE PLAN, stern on the left, bow on the right: . 1 2 = levels (the waist, the castles and gangways, the fighting tops' platforms); ~ = past her side;
   M mast, G gun, C cargo, B a boat (two squares), W capstan / barrels, K skylight / anchor: solid. The same turned half round. */
const BOARD = [
    '~~~1G222G1~~~',
    '1111111111111',
    '111.......111',
    '11K.C..BB.111',
    '111.......111',
    '111.....W.111',
    '111M.....M111',
    '111.W.....111',
    '111.......111',
    '111.BB..C.K11',
    '111.......111',
    '1111111111111',
    '~~~1G222G1~~~'
];
BOARD.forEach((r, y) => { const t = BOARD[S - 1 - y].split('').reverse().join(''); if (r.length !== S || t !== r) throw new Error('row ' + y + ' is not its own half turn'); });
const TALL = { '~': 0.6, M: 12, G: 1.6, C: 3.5, B: 1.6, W: 1.3, K: 1.6 }, FLOOR = { '~': 1, M: 0, G: 1, C: 0, B: 0, W: 0, K: 1 };
const lvOf = c => c === '.' ? 0 : /[12]/.test(c) ? +c : FLOOR[c];

/* THE HULL'S LINES, metres. BEAM = the half-beam along her length; SHEER = her rail's top */
const BEAM0 = [[-14.6, 3.7], [-12.5, 4.3], [-10.5, 4.86], [-8.5, 5.33], [-6.5, 5.78], [-5, 6.24], [-3.5, 6.72], [-1.8, 6.96], [0, 7.03], [1.8, 6.96], [3.5, 6.72], [5, 6.28], [6.5, 5.78], [8, 5.1], [9.5, 4.3], [11, 3.4]];
const curve = (T, x) => { let i = 0; while (i < T.length - 2 && x > T[i + 1][0]) i++; const p = k => T[Math.max(0, Math.min(T.length - 1, k))], [x0, y0] = p(i), [x1, y1] = p(i + 1), h = x1 - x0, u = Math.max(0, Math.min(1, (x - x0) / h));
    const m = k => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), a = m(i) * h, b = m(i + 1) * h; return y0 * (2 * u ** 3 - 3 * u * u + 1) + a * (u ** 3 - 2 * u * u + u) + y1 * (3 * u * u - 2 * u ** 3) + b * (u ** 3 - u * u); };
const hb = s => curve(BEAM0, s), STERN = -14.6, BOW = 11, RAIL = 1.0;
const SEG = [[STERN, -11.5, 3 * LV], [-11.5, -6.5, 2 * LV], [-6.5, -1.5, LV], [-1.5, 1.5, 2 * LV], [1.5, 6.5, LV], [6.5, BOW, 2 * LV]];   // the deck beside the rail, length by length
const deckAt = s => (SEG.find(q => s < q[1]) || SEG[SEG.length - 1])[2];

/* the timber of the decks below: planks light and dark, cladding, ribs, beams */
const PL1 = 'urban:WoodFlooring1a', PL2 = 'urban:WoodFlooring1b', CLAD = 'urban:WoodCladding2a', RIB = 'urban:WoodGeneric2a', MASTW = 'urban:WoodGeneric1a', PANEL = 'urban:WoodBeams2a', GLASS = 'urban:GlassWindowTall1a';
const DECK = 0xffc48c, DECK2 = 0xffd4a4, WALL = 0xffc094, DARKW = 0x9a6c4c, TRIM = 0xc88c5c, GILT = 0xe0a838, GHOST = 0x38e0b0;

function whole(src, sb) {
    const F = [], P = [], props = [], x = s => r2(s * Q), c = (bx, by) => [r2((bx - 6) * Q), r2((by - 6) * Q)];
    const box = (s, y, t, w, h, d, key, tint, o) => P.push(Object.assign({ s: 'box', p: [r2(s * Q), r2(y), r2(t * Q)], size: [r2(w), r2(h), r2(d)], key, tint, uv: 1.75, gain: 1.25 }, o || {}));   // s, t in squares, sizes in metres
    const p = (key, s, t, y, face, o) => props.push(Object.assign({ key, x: r2(s * Q), z: r2(t * Q), y: r2(y || 0), face: face || 0, floor: true, noSeat: true, noBlock: true }, o || {}));

    /* ── THE GROUND: whole squares inside the hull, the sea's bed round her ── */
    const plate = (s0, t0, s1, t1, y) => F.push({ k: 'plateau', x: x((s0 + s1) / 2), z: x((t0 + t1) / 2), w: r2((s1 - s0) * Q), d: r2((t1 - t0) * Q), h: y || 0.01, edge: 0.05 });
    BOARD.forEach((row, by) => { for (let a = 0; a < S;) { const l = row[a] === '~' ? null : lvOf(row[a]); let e = a + 1; while (e < S && row[e] !== '~' && l !== null && lvOf(row[e]) === l) e++; if (l !== null) plate(a - 6.5, by - 6.5, e - 6.5, by - 5.5, l * LV); a = e; } });
    const run = (s0, s1, y) => { for (let s = s0; s < s1; s++) { const h = Math.floor(Math.min(hb(s), hb(s + 1)) - 0.5) + 0.5; if (h > 0.4) plate(s, -h, s + 1, h, y); } };
    run(-14.5, -11.5, 3 * LV); run(-11.5, -6.5, 2 * LV); run(6.5, 10.5, 2 * LV);
    [-5, 5].forEach(t => plate(6.4, t - 0.5, 6.9, t + 0.5, LV));   // the bow narrows here: ground under the board's last squares runs on inside the hull

    /* ── THE DECKS, planked fore and aft out to her side ── */
    const strip = (s0, s1, a, b, y, key, tint, gain) => { const n = Math.max(1, Math.round((s1 - s0) * 2)); for (let i = 0; i < n; i++) { const u = s0 + (s1 - s0) * i / n, v = s0 + (s1 - s0) * (i + 1) / n;
        P.push({ s: 'poly', p: [0, r2(y + 0.012), 0], pts: [[x(u), x(a(u))], [x(v), x(a(v))], [x(v), x(b(v))], [x(u), x(b(u))]], h: 0.01, sides: false, key, tint, uv: 1.75, gain: gain || 1.3 }); } };
    const k = v => () => v, side = s => hb(s) - 0.02;
    strip(-3.5, 3.5, k(-4.5), k(4.5), 0, PL2, DECK2, 1.7);
    [[-6.5, -3.5], [3.5, 6.5]].forEach(q => strip(q[0], q[1], s => -side(s), side, LV, PL1, DECK));
    [-1, 1].forEach(d => { [[-3.5, 3.5]].forEach(q => strip(q[0], q[1], s => d < 0 ? -side(s) : 4.5, s => d < 0 ? -4.5 : side(s), LV, PL1, DECK));
        strip(-1.5, 1.5, s => d < 0 ? -side(s) : 5.5, s => d < 0 ? -5.5 : side(s), 2 * LV, PL1, DECK); });
    strip(-11.5, -6.5, s => -side(s), side, 2 * LV, PL1, DECK); strip(STERN, -11.5, s => -side(s), side, 3 * LV, PL1, DECK); strip(6.5, BOW, s => -side(s), side, 2 * LV, PL1, DECK);

    /* a deck's edge seen from the deck under it: boards, posts, a moulding. Along t (a break, faces +/- s) or along s (a gangway, faces the waist) */
    const breakAt = (s, dir, t0, t1, y, posts) => { box(s + dir * 0.02, y, (t0 + t1) / 2, 0.12, LV - 0.02, (t1 - t0) * Q, PANEL, WALL); box(s + dir * 0.035, y + LV - 0.2, (t0 + t1) / 2, 0.3, 0.2, (t1 - t0) * Q + 0.1, RIB, TRIM); box(s + dir * 0.035, y, (t0 + t1) / 2, 0.2, 0.16, (t1 - t0) * Q, RIB, DARKW);
        posts.forEach(t => box(s + dir * 0.04, y, t, 0.26, LV - 0.1, 0.3, RIB, TRIM)); };
    const longAt = (t, dir, s0, s1, y, posts) => { box((s0 + s1) / 2, y, t + dir * 0.02, (s1 - s0) * Q, LV - 0.02, 0.12, PANEL, WALL); box((s0 + s1) / 2, y + LV - 0.2, t + dir * 0.035, (s1 - s0) * Q + 0.1, 0.2, 0.3, RIB, TRIM); box((s0 + s1) / 2, y, t + dir * 0.035, (s1 - s0) * Q, 0.16, 0.2, RIB, DARKW);
        posts.forEach(s => box(s, y, t + dir * 0.04, 0.3, LV - 0.1, 0.26, RIB, TRIM)); };
    const door = (s, dir, t, y, lit) => { box(s + dir * 0.045, y, t, 0.12, 1.5, 1.5, CLAD, 0xb87a4c); [-0.24, 0.24].forEach(q => box(s + dir * 0.05, y, t + q, 0.2, 1.56, 0.16, RIB, DARKW)); box(s + dir * 0.05, y + 1.44, t, 0.2, 0.14, 1.84, RIB, GILT); };
    const pane = (s, dir, t, y, w, h) => { box(s + dir * 0.045, y, t, 0.06, h, w, GLASS, 0xffc878, { glow: 0.85, uv: [w / 2, h] }); box(s + dir * 0.055, y - 0.1, t, 0.16, 0.1, w + 0.24, RIB, GILT); box(s + dir * 0.055, y + h, t, 0.16, 0.1, w + 0.24, RIB, GILT); [-1, 0, 1].forEach(q => box(s + dir * 0.055, y, t + q * w / 2 / Q, 0.12, h, 0.08, RIB, DARKW)); };
    /* a short flight against a deck's edge: drawn, the step up is a level like every other */
    const stair = (s, t, ds, dt, y, w) => { const n = 6; for (let i = 0; i < n; i++) { const o = (1.55 - (i + 0.5) * 0.26) / Q; box(s + ds * o, y + LV * (i + 1) / n - 0.1, t + dt * o, ds ? 0.34 : w, 0.1, ds ? w : 0.34, PL1, DECK, { under: true }); }
        [-1, 1].forEach(q => { const o = 0.75 / Q, L = 2.35; box(s + ds * o + (ds ? 0 : q * w / 2 / Q), y, t + dt * o + (ds ? q * w / 2 / Q : 0), ds ? 1.6 : 0.14, 0.2, ds ? 0.14 : 1.6, RIB, DARKW); const e = 1.5 / Q; box(s + ds * e + (ds ? 0 : q * w / 2 / Q), y, t + dt * e + (ds ? q * w / 2 / Q : 0), 0.16, 1.0, 0.16, RIB, TRIM); }); };

    /* THE WAIST: the two castles' breaks with their lit cabin windows and doors, the gangways on their posts */
    [-1, 1].forEach(d => { const s = d * 3.5; breakAt(s, -d, -4.5, 4.5, 0, [-4.4, -3.5, -2.5, -1.5, 1.5, 2.5, 3.5, 4.4]); door(s, -d, d * -0.0 + 2.0 * d, 0); door(s, -d, -2.0 * d, 0); pane(s, -d, 0.75, 0.55, 1.5, 0.8); pane(s, -d, -0.75, 0.55, 1.5, 0.8);
        stair(s, 3.0, -d, 0, 0, 2.3); stair(s, -3.0, -d, 0, 0, 2.3);
        longAt(d * 4.5, -d, -3.5, 3.5, 0, [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]);
        /* the fighting platform over the middle of each gangway */
        longAt(d * 5.5, -d, -1.5, 1.5, LV, [-1.45, -0.5, 0.5, 1.45]); [-1.5, 1.5].forEach(q => { const w = hb(1.5) - 5.5; box(q, LV, d * (5.5 + w / 2), 0.12, LV - 0.02, w * Q, PANEL, WALL); box(q, 2 * LV - 0.2, d * (5.5 + w / 2), 0.26, 0.2, w * Q, RIB, TRIM); });
        stair(0, d * 5.5, 0, -d, LV, 2.2); });
    /* THE GREAT CABIN's front over the quarterdeck, THE FORECASTLE's bulkhead over the foredeck */
    [-1, 1].forEach(d => { const s = d * 6.5, w = hb(s) - 0.05; breakAt(s, -d, -w, w, LV, [-5.4, -4.4, -2.9, -1.1, 1.1, 2.9, 4.4, 5.4]); door(s, -d, 0, LV); [-3.65, -2, 2, 3.65].forEach(t => pane(s, -d, t, LV + 0.6, 1.7, 0.85));
        /* the balustrade along its top, open at the two ladders */
        for (let t = -5.4; t <= 5.41; t += 0.3) if (Math.abs(Math.abs(t) - 4.6) > 0.36) box(s + d * 0.06, 2 * LV, t, 0.12, 0.8, 0.12, RIB, TRIM);
        [[-5.6, -4.98], [-4.22, 4.22], [4.98, 5.6]].forEach(q => box(s + d * 0.06, 2 * LV + 0.8, (q[0] + q[1]) / 2, 0.24, 0.12, (q[1] - q[0]) * Q, RIB, GILT)); });
    { const w = hb(-11.5) - 0.05; breakAt(-11.5, 1, -w, w, 2 * LV, [-4, -2.6, -1.2, 1.2, 2.6, 4]); door(-11.5, 1, 0, 2 * LV); [-3.3, -1.9, 1.9, 3.3].forEach(t => pane(-11.5, 1, t, 2 * LV + 0.6, 1.6, 0.8)); }

    /* THE BULWARKS: boards inside, a cap on top, timbers every half square, along her curve */
    [-1, 1].forEach(d => SEG.forEach(([a, b, y]) => { const n = Math.max(2, Math.round((b - a) * 2)), path = []; for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n, m = (hb(s + 0.05) - hb(s - 0.05)) / 0.1, L = Math.hypot(1, m); path.push([x(s), r2(d * hb(s) * Q), Math.round(-m / L * 1000) / 1000, Math.round(d / L * 1000) / 1000]); }
        P.push({ s: 'sweep', path, prof: [[-0.02, y], [-0.02, y + RAIL]], key: CLAD, tint: WALL, ds: true, uv: 1.75, gain: 1.25 }, { s: 'sweep', path, prof: [[-0.2, y + RAIL - 0.02], [-0.2, y + RAIL + 0.14], [0.3, y + RAIL + 0.14], [0.3, y + RAIL - 0.04]], key: RIB, tint: TRIM, ds: true, uv: 1.75, gain: 1.3 });
        path.forEach((q, i) => { if (i && i < n) box(q[0] / Q, y, (q[1] - d * 0.1) / Q, 0.2, RAIL, 0.2, RIB, TRIM); });
        [a, b].forEach(e => { if (e > STERN && e < BOW) box(e, Math.min(y, deckAt(e)), d * hb(e), 0.34, RAIL + LV + 0.3, 0.34, RIB, GILT); }); }));
    { const w = hb(STERN), y = 3 * LV; box(STERN, y, 0, 0.16, RAIL, 2 * w * Q, CLAD, WALL); box(STERN, y + RAIL, 0, 0.5, 0.14, 2 * w * Q + 0.3, RIB, GILT); }

    /* THE MAIN HATCH under the middle zone: a grating over the hold, the drowned light under it */
    P.push({ s: 'quad', flat: true, p: [0, 0.03, 0], size: [9.6, 9.6], tint: 0x0a5a48, glow: 0.75 });
    for (let i = 0; i <= 16; i++) { const o = (-4.8 + i * 0.6) / Q; box(o, 0.03, 0, 0.17, 0.045, 9.6, RIB, TRIM); box(0, 0.03, o, 9.6, 0.05, 0.17, RIB, TRIM); }
    [-1, 1].forEach(d => { box(0, 0.02, d * 1.42, 10.2, 0.1, 0.32, RIB, GILT); box(d * 1.42, 0.02, 0, 0.32, 0.1, 10.2, RIB, GILT); });

    /* ── THE COVER ── */
    const sq = {}; BOARD.forEach((r, y) => [...r].forEach((ch, a) => (sq[ch] = sq[ch] || []).push([a - 6, y - 6])));
    sq.G.forEach(([s, t]) => { const d = Math.sign(t); p('ship_cannon', s, t + d * 0.1, LV, d < 0 ? 90 : 270, { span: 3.1 }); p('rope_coils', s + 0.33, t - d * 0.3, LV, 40, { span: 0.8 });
        box(s, LV, d * (hb(s) - 0.02), 1.5, 1.16, 0.14, CLAD, 0x3a2418); box(s, LV + 1.0, d * (hb(s) - 0.03), 1.8, 0.16, 0.2, RIB, GILT); });
    const CR = ['psx_wooden_crate_2', 'psx_wooden_crate_5', 'psx_wooden_crate_4', 'psx_wooden_crate_3'];
    sq.C.forEach(([s, t], n) => { for (let i = 0; i < 8; i++) p(CR[(i + (i > 3) + n) % 4], s + (i & 1 ? 0.25 : -0.25), t + (i & 2 ? 0.25 : -0.25), i > 3 ? 1.75 : 0, 0, { h: 1.74, rot: i * 90 }); p('dut_lashing', s, t, 0, 0); });
    [[1.5, -3, 0], [-1.5, 3, 180]].forEach(([s, t, f]) => { p('rowboat', s, t, 0.28, f, { span: 6.3 }); [-0.45, 0.45].forEach(q => box(s + q, 0, t, 0.3, 0.42, 2.2, RIB, DARKW)); p('oars', s, t + 0.12, 1.0, f, { span: 3 }); });
    p('mh_barrel', -2.22, 0.78, 0, 0, { h: 1.3 }); p('mh_barrel', -1.8, 0.82, 0, 50, { h: 1.3 }); p('mh_barrel', -2.18, 1.24, 0, 90, { h: 1.3 }); p('mh_barrel', -1.78, 1.24, 0, 20, { h: 1.3 }); p('mh_sack', -1.62, 1.03, 0, 70, { h: 0.8 });
    F.push({ k: 'tree', x: x(2), z: x(-1), kind: 'capstan', r: 0.8, h: 1.1 });
    /* the great cabin's skylight, the anchor on the foredeck */
    { const [s, t] = [-4, -3]; box(s, LV, t, 2.9, 0.7, 2.9, CLAD, WALL); box(s, LV + 0.7, t, 3.2, 0.14, 3.2, RIB, GILT); P.push({ s: 'roof', p: [x(s), LV + 0.84, x(t)], size: [2.9, 0.75, 2.9], form: 'gable', key: GLASS, keyEnd: CLAD, tint: 0xffc878, tintEnd: WALL, glow: 0.8, uv: 1.45 }); [-1, 0, 1].forEach(q => box(s + q * 0.4, LV + 0.84, t, 0.12, 0.8, 0.12, RIB, DARKW)); }
    p('ship_anchor', 4, 3, LV, 25, { h: 2.6 }); p('rope_coils', 3.8, 3.28, LV, 0, { span: 1.4 });
    /* THE MASTS: the main and the fore on the board, the mizzen on the poop, the wheel before it (the hull draws them) */
    F.push({ k: 'tree', x: x(-3), z: 0, kind: 'mast', r: 0.95, h: 31 }, { k: 'tree', x: x(3), z: 0, kind: 'mast', r: 0.95, h: 29 }, { k: 'tree', x: x(-10), z: 0, kind: 'mast', r: 0.75, h: 24 }, { k: 'tree', x: x(-8), z: 0, kind: 'helm', r: 0.8, h: 1.9 });
    [-3, 3].forEach(s => { box(s, 0, 0, 2.3, 0.35, 2.3, RIB, DARKW); [0, 45].forEach(a => box(s, 0.35, 0, 1.9, 0.5, 1.9, RIB, TRIM, { ry: a })); p('rope_coils', s, 0.33, 0, s * 20, { span: 1.1 }); p('rope_coils', s - 0.33, -0.1, 0, s * 50, { span: 1 }); });

    /* ── LAMPS: a lit lantern on a post at every corner of the breaks ── */
    const lamp = (s, t, y, real) => { box(s, y, t, 0.16, 2.1, 0.16, RIB, DARKW); box(s, y + 2.1, t, 0.4, 0.08, 0.4, RIB, GILT); p('mh_lantern_lit', s, t, y + 2.18, 0, { h: 0.75 }); if (real) props.push({ key: 'light_glow', x: x(s), z: x(t), y: r2(y + 2.6), light: { color: 0xffa850, intensity: 1.5, dist: 17, y: 0 } }); };
    [-1, 1].forEach(a => [-1, 1].forEach(b => { lamp(a * 3.62, b * 4.62, LV, true); lamp(a * 6.62, b * 4.0, 2 * LV, true); lamp(a * 1.56, b * 6.75, 2 * LV, false); }));
    props.push({ key: 'light_glow', x: 0, z: 0, y: 0.6, light: { color: GHOST, intensity: 1.0, dist: 13, y: 0 } });

    /* ── OFF THE BOARD: the poop, the foredeck, what follows her ── */
    p('sea_chest', -9.2, 3.6, 2 * LV, 200); p('brass_telescope', -8.4, -3.9, 2 * LV, 300); p('mh_barrel', -7.2, 4.6, 2 * LV); p('mh_barrel', -7.5, 4.75, 2 * LV, 40); p('mh_crate', -7.2, -4.7, 2 * LV, 20);
    p('skull_pile', -10.7, -3.7, 2 * LV, 0); p('ships_bell', 7.4, 0, 2 * LV + 1.35, 90, { h: 0.8 }); [-0.2, 0.2].forEach(q => box(7.4, 2 * LV, q, 0.18, 2.3, 0.18, RIB, DARKW)); box(7.4, 2 * LV + 2.2, 0, 0.24, 0.18, 1.8, RIB, GILT);
    p('rowboat', 8.6, 2.2, 2 * LV, 0, { span: 5 }); p('rope_coils', 9.2, -2.4, 2 * LV, 0, { span: 1.8 }); p('mh_barrel', 8.1, -3.9, 2 * LV); p('mh_barrel', 8.35, -3.7, 2 * LV, 60); p('ship_anchor', 9.6, 0.9, 2 * LV, 80, { h: 2.4 });
    [[4, 13, 1], [-7, -13, -1]].forEach(([s, t, d]) => props.push({ key: 'ocean_shark', x: x(s), z: x(t), y: -5, hover: 0.45, swim: { r: 6, v: 1.3, bob: 0.08, dir: d } }));

    /* solid squares, how tall each stands; past her side = a low rail you can shoot over, nobody stands there */
    const N = 41, M = 29, out = Buffer.alloc(N * M), tall = Buffer.alloc(N * M), x0 = -N * Q / 2, z0 = -M * Q / 2;
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = i - (N - S) / 2, b = j - (M - S) / 2, ch = (BOARD[b] || '')[a]; if (ch && !TALL[ch]) continue; out[j * N + i] = 3; tall[j * N + i] = ch ? Math.round(TALL[ch] * 4) : 2; }
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * Q, d: M * Q, floor: PL2, apron: PL2, floorColor: 0xc8a07c, wall: PANEL, dado: PANEL, trim: PANEL, skirt: PANEL, plate: { x: 0, z: -24, y: 6 }, lights: [], openLight: 1.7, atmos: { kind: 'none' } });   // the rain is the ship's own (`plan.rain`)
    Object.assign(shell.sky, { night: 0.75, lock: 21 }); shell.sky.voyage = Object.assign({}, shell.sky.voyage, { storm: { from: -4, to: 5 } });
    const h = hb, table = f => { const T = []; for (let s = STERN; s <= BOW + 1e-6; s += 0.4) T.push([x(s), r2(f(s))]); return T; };
    const sheer = []; SEG.forEach(([a, b, y]) => sheer.push([r2(a * Q + 0.02), r2(y + RAIL)], [r2(b * Q - 0.02), r2(y + RAIL)]));
    return { label: 'THE FLYING DUTCHMAN', sub: 'THE PVP BOARD · THE MAIN DECK', kind: 'box', noWalkers: true, of: { room: from, x: 0, z: 0 }, typology: 'corridor', shell,
        terrain: { oddField: true, res: 0.4375, base: -9, floor: PL2, cliff: PANEL, path: PL2, noise: { amp: 0, scale: 9 }, crag: false, sea: { y: -4.2, key: 'deep_water', field: true }, outer: { m: 320 }, noRescue: true,
            float: { hull: { kind: 'galleon', draft: 3.8, bow: 14, stern: 0.6, plan: { beak: 2 * LV, rain: 1500, x0: x(STERN), x1: x(BOW), beam: table(s => h(s) * Q + 0.06), sheer, furl: true, hatch: false, gallery: 2.1, taffrail: r2(3 * LV + RAIL + 0.1), sheet: CLAD, deck: PL1 } } },
            features: F.concat([{ k: 'arch', id: 'dut:ship', x: 0, z: 0, rot: 0, y: 0, cast: true, parts: P }]), fieldOut: { nx: N, nz: M, x0, z0, C: Q, d: out.toString('base64'), top: tall.toString('base64') } },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: x(-5), z: 0, y: LV, face: 90 },
        battle: { x: 0, z: 0, p1: [[1, 6], [1, 5], [1, 7], [0, 5], [0, 7]], p2: [[11, 6], [11, 7], [11, 5], [12, 7], [12, 5]], cube1: [0, 6], cube2: [12, 6], nexus: [5, 5] } };
}
const id = 'pvp_dutchman', from = 'site_prebuilt_revenge_deck';
module.exports = { id, from, S, layout: 'edge', label: 'The Flying Dutchman', site: 'prebuilt_revenge', whole, BOARD, hb };
