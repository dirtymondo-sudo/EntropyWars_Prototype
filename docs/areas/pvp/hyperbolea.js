/* THE PVP MAP OF HYPERBOLEA (2026-12-25): the Proving Ring under the Fallen Giant, 13 x 13 with the teams in opposite corners. Laid whole (`whole`, bake-pvp-map.js), not cut: the
   story ring is 10 squares wide between its rocks. Sky, clock, far mountains and the zone's look = `room.of`; every bone, tent, totem and sheet is the story land's own.
     node bake-pvp-map.js docs/areas/pvp/hyperbolea.js      (also writes docs/areas/pvp/hyperbolea-land.json, the squares the cliffs are cut from)
     python3 -I bake-hyperbolea-land.py <dir with red.png pale.png> <out.glb> --land docs/areas/pvp/hyperbolea-land.json     (only when a height, a mesa or a round line changed; catalogue `hyp_land_pvp`)
   Notes: docs/notes/areas-complexes.md "HYPERBOLEA, THE PVP MAP". */
'use strict';
const fs = require('fs'), path = require('path');
const C = 3.5, L = 1.75, S = 13, PAD = 22, N = S + 2 * PAD, HALF = N * C / 2, LAND_H = 40;
/* THE BOARD, north at the top, the same turned half round: v the pit (one level down) · 1 a stone ring's mound (one level up) · solid: S a standing stone on a mound, A its altar, T a totem on the
   pit's rim, M a standing stone, V a giant's spine bone, H a giant's hand (two squares), R a red rock. Change a letter AND its half turn. */
const BOARD = [
    '111S...R.....',
    '1A11....V....',
    '111S.........',
    'S1S..R...M...',
    '....TvvvT..H.',
    '.R..vvvvv..H.',
    '..V.vvvvv.V..',
    '.H..vvvvv..R.',
    '.H..TvvvT....',
    '...M...R..S1S',
    '.........S111',
    '....V....11A1',
    '.....R...S111'];
const TALL = { S: 3.4, A: 1.0, T: 4.4, M: 3.4, V: 2.8, H: 1.7, R: 2.6 };          // how tall a solid square stands to a shot or a sight line, metres
const PIT = 2.5, MOUND = 2.5, KN = 5;                                            // the round lines, in squares; the two mounds' middles stand KN squares out along both sides
/* the mesas: s = along the screen (north-east), t = away behind the board (north-west), squares from the middle; r across, h levels */
const MESAS = [[-19, 21, 5, 5], [-12, 23, 5.5, 7], [-4, 23.5, 5, 5], [3, 24, 5.5, 8], [11, 22.5, 5.5, 6], [18, 19.5, 4.5, 4], [-25, 15, 4, 4], [24, 13, 3.6, 5],
    [-24, 1, 3.2, 3], [27, -1, 3.4, 4], [-21, -12, 3.6, 3], [22, -13, 3.8, 3.5], [-12, -25, 4.5, 4], [-4, -29, 4, 5], [15, -24, 4.4, 4]];

function whole(src) {
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }, r2 = v => Math.round(v * 100) / 100, mid = (N - 1) / 2, F = [], props = [];
    const st = (u, v) => [(u - v) / Math.SQRT2, (-u - v) / Math.SQRT2], uv = (s, t) => [(s - t) / Math.SQRT2, (-s - t) / Math.SQRT2], X = u => r2(u * C);
    const on = (i, j) => i >= PAD && j >= PAD && i < PAD + S && j < PAD + S, ch = (i, j) => on(i, j) ? BOARD[j - PAD][i - PAD] : null, wob = (a, k) => Math.sin(a * 1.7 + k) * 0.5 + Math.sin(a * 3.1 + k * 2.3) * 0.3 + Math.sin(a * 0.7 + k * 0.6) * 0.4;
    const mound = (u, v) => [-1, 1].some(q => { const a = Math.abs(u - q * KN), b = Math.abs(v - q * KN); return a < 2.6 && b < 2.6 && !(a > 1.6 && b > 1.6); }), pit = (u, v) => Math.abs(u) < 2.6 && Math.abs(v) < 2.6 && !(Math.abs(u) > 1.6 && Math.abs(v) > 1.6);
    const mesa = (u, v) => { const [s, t] = st(u, v); let h = 0; MESAS.forEach(([a, b, r, k], i) => { const d = Math.hypot(s - a, (t - b) * 1.15) - r - wob(Math.atan2(t - b, s - a) * 2, i) * 0.7; if (d < 0) h = Math.max(h, d < -1.9 ? k : d < -0.9 ? k * 0.72 : k * 0.42); }); return Math.round(h * 2) / 2 * L; };
    /* ── the squares ── */
    const slope = Buffer.alloc(N * N * 8), out = Buffer.alloc(N * N), top = Buffer.alloc(N * N), low = Buffer.alloc(N * N), keep = Buffer.alloc(N * N), kind = [], dist = [], ht = [], rockAt = [];
    for (let j = 0; j < N; j++) { kind.push(''); dist.push(''); ht.push([]); for (let i = 0; i < N; i++) { const u = i - mid, v = j - mid, c = ch(i, j), o = j * N + i, m = c == null ? mesa(u, v) : 0, edge = !i || !j || i === N - 1 || j === N - 1, r = m > 0 && !edge; let h = 0;
        if (mound(u, v)) { h = L; low[o] = 1; } else if (pit(u, v)) h = -L; else if (r) { h = m; low[o] = 1; } else if (Math.abs(u) === 2 && Math.abs(v) === 2) low[o] = 3;      // (the pit's four corner squares: their ground is drawn round, below)
        for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(h * 100), o * 8 + k * 2);
        kind[j] += r ? 'r' : 'o'; dist[j] += 'S'; ht[j].push(r2(h)); rockAt.push(r); out[o] = c && !TALL[c] ? 0 : 3; if (TALL[c]) top[o] = Math.round(TALL[c] * 4); if (Math.max(Math.abs(u), Math.abs(v)) < 8.5) keep[o] = 1; } }
    const rounds = [[0, 0, PIT * C, -L], [-KN * C, -KN * C, MOUND * C, L], [KN * C, KN * C, MOUND * C, L]], sq = (q, r) => [r2((q - r) * C), r2((q - r) * C), r2((q + r) * C), r2((q + r) * C)];
    fs.writeFileSync(path.join(__dirname, 'hyperbolea-land.json'), JSON.stringify({ W: N, H: N, C, LV: L, x0: -HALF, z0: -HALF, kind, dist, h: ht, flat: [0, -KN, KN].map(q => sq(q, 2.5).concat(0)), rounds, box: [[-HALF - 7, -3, -HALF - 7], [HALF + 7, LAND_H - 3, HALF + 7]] }));
    const isRock = (u, v, m) => { for (let b = -m; b <= m; b++) for (let a = -m; a <= m; a++) { const i = Math.round(u + mid) + a, j = Math.round(v + mid) + b; if (i < 1 || j < 1 || i > N - 2 || j > N - 2 || rockAt[j * N + i]) return true; } return false; };
    const P = (key, u, v, o) => props.push(Object.assign({ key, x: X(u), z: X(v) }, o || {})), PS = (key, s, t, o) => { const [u, v] = uv(s, t); P(key, u, v, o); }, two = (key, c, r, o) => { const q = Object.assign({}, o || {}), f = +q.face || 0; P(key, c - 6, r - 6, q); P(key, 6 - c, 6 - r, Object.assign({}, q, { face: (f + 180) % 360 })); };
    const look = (id, parts) => F.push({ k: 'arch', id: 'pvp:hy:' + id, x: 0, z: 0, rot: 0, y: 0, cast: true, parts });
    P('hyp_land_pvp', 0, 0, { face: 180, y: -3, sunk: true, noSeat: true, noBlock: true });

    /* ── THE ROUND FLOORS: the pit's trodden rim, the mounds' tops ── */
    const STEPPE = 'calm_redgrass', ASH = 'calm_sand', ROAD = ASH, ring = (x, z, y, r0, r1, key, tint, gain) => ({ s: 'cyl', p: [x, y, z], r: r2(r1), ri: r2(r0), h: 0.03, seg: 64, key, tint, gain, uv: [3.5, 3.5] });
    look('rim', [ring(0, 0, 0.0, PIT * C - 0.05, 3.62 * C, ROAD, 0xffffff, 1.5)]);
    [-1, 1].forEach(q => { const x = q * KN * C, pts = []; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; pts.push([r2(x + Math.cos(a) * (MOUND * C + 0.06)), r2(x + Math.sin(a) * (MOUND * C + 0.06))]); } look('mound' + q, [{ s: 'poly', p: [0, L, 0], pts, h: 0.02, sides: false, key: STEPPE, tint: 0xffffff, uv: 3.5, gain: 1.5 }]); });

    /* ── THE BOARD'S OWN THINGS ── */
    BOARD.forEach((row, r) => [...row].forEach((c, x) => { if (r * S + x > 84) return; const f = (x * 47 + r * 31) % 360;
        if (c === 'S') two('menhir', x, r, { h: 3.4 + ((x + r) % 3) * 0.35, face: f, y: L, sunk: true }); if (c === 'M') two('menhir', x, r, { h: 3.6, face: 40 });
        if (c === 'A') two('stone_altar', x, r, { face: 135, y: L, sunk: true }); if (c === 'V') two('hb_giant_vertebra', x, r, { h: 2.9, face: x === 8 ? 30 : 100 });
        if (c === 'R') two('wdes_rock_2_red', x, r, { h: 2.7, face: f }); if (c === 'H' && BOARD[r + 1][x] === 'H') two('hb_giant_hand', x, r + 0.5, { h: 1.85, face: 180 });
        if (c === 'T') two('carved_totem_pole', x, r, { face: x < 6 ? 135 : 225, y: 0, sunk: true }); }));
    const small = (key, c, r, o) => two(key, c, r, Object.assign({ noBlock: true, foot: 0, rect: false }, o || {}));
    small('skull', 1.25, 0.95, { y: L + 0.95, sunk: true, face: 160 }); small('cnd_clump_4', 0.8, 1.02, { y: L + 0.95, sunk: true, noLight: true }); small('ritual_circle', 1, 1, { y: L + 0.05, sunk: true, face: 20 });
    [[4.4, 3.45], [7.6, 3.45], [3.45, 7.6], [3.45, 4.4]].forEach(([c, r], i) => { small('tiki_torch', c, r); if (i % 2) small('cattle_skull', c + 0.3, r - 0.35, { face: i * 80 }); });
    [['mel_axe_bloody', 5.4, 5.45, 40], ['mel_sledgehammer', 7.42, 5.4, 130], ['skull', 4.45, 6.4, 90], ['sword', 6.45, 7.45, 200]].forEach(([k, c, r, f]) => small(k, c, r, { y: -L + 0.04, sunk: true, face: f }));
    [['spear', 9.45, 2.4, 70], ['wdes_bison_skull', 2.4, 4.55, 200], ['cattle_skull', 6.45, 1.55, 30], ['arrow', 10.4, 3.4, 120]].forEach(([k, c, r, f]) => small(k, c, r, { face: f }));

    /* ── BEHIND THE BOARD (north-west): THE FALLEN GIANT along the foot of the cliff, skull to pelvis ── */
    const T0 = 14.4, RH = 12, RW = 10.05 / C;
    PS('hb_giant_skull', -12.8, 13.6, { h: 15, face: 150 }); [[-8.2, 14.6, 40], [-6, 14.8, 52]].forEach(([s, t, f]) => PS('hb_giant_vertebra', s, t, { h: 5.4, face: f, y: -0.4, sunk: true }));
    for (let i = 0; i < 4; i++) { const s = -3.6 + i * 3.1, h = RH - Math.abs(i - 1.2) * 0.9, w = RW * h / RH; PS('hb_giant_rib', s, T0 + w, { h, face: 45 }); if (i !== 3) PS('hb_giant_rib', s + 0.15, T0 - w, { h, face: 225 }); if (i < 3) PS('hb_giant_vertebra', s + 1.55, T0 + 2.9, { h: 5.2, face: 45 + (i - 1) * 7, y: -0.5, sunk: true }); }
    PS('hb_giant_rib', 7.8, 10.6, { h: 3.2, face: 100 }); PS('hb_giant_pelvis', 9.8, 14.4, { h: 8.5, face: 70, y: -0.6, sunk: true }); PS('hb_giant_hand', -8, 10.6, { h: 3.4, face: 120, y: -0.2, sunk: true });
    [[-9.6, 11.4], [-14.6, 10.2]].forEach(([s, t]) => PS('brazier', s, t)); PS('ritual_circle', -0.4, T0, { face: 40 });
    [['skull_pile', 4.2, 10.2], ['skull_pile', -11, 9.6], ['cattle_skull', 1, 12.2], ['skull', -2, 11.8], ['mel_axe', 5, 12.8], ['burnt_tree', 13.8, 13], ['burnt_tree', -17.6, 12]].forEach(([k, s, t], i) => PS(k, s, t, { face: i * 67 }));

    /* ── BEFORE IT (south-east), what the other team looks at: the Hide Camp round its fire, the bronze colossus' legs on the road ── */
    const inTo = (s, t, a, b) => { const [u, v] = uv(s, t), [x, y] = uv(a, b); return Math.round(Math.atan2(x - u, v - y) * 180 / Math.PI + 360) % 360; }, FIRE = [-6.5, -15];
    PS('campfire', ...FIRE); [[-10.8, -13.2], [-10.4, -17.6], [-6, -19.4], [-1.9, -17.4]].forEach(([s, t]) => PS('hb_hide_tent', s, t, { face: inTo(s, t, ...FIRE) }));
    [[-7.8, -14.2], [-5.3, -16.1]].forEach(([s, t], i) => PS('fallen_log', s, t, { face: 30 + i * 95 })); PS('hb_trophy_rack', -3, -13.6, { face: inTo(-3, -13.6, ...FIRE) }); PS('cauldron', -6.4, -13.9); PS('firewood_stack', -8.8, -18.4, { face: 60 }); PS('carved_totem_pole', -12.8, -11.4, { face: 330 }); PS('mh_pottery', -9.3, -14.3); PS('woven_baskets', -4, -18); PS('fur_rug', -7.6, -16, { face: 40 });
    PS('hb_colossus_leg_l', 6.6, -17.5, { face: 315 }); PS('hb_colossus_leg_r', 10.4, -17.5, { face: 315 }); PS('hb_bronze_hand', 14.4, -14.6, { h: 8, face: 300 }); [[4.6, -15.2], [12.2, -15.4]].forEach(([s, t]) => PS('brazier', s, t));
    /* the war drums and trophies at each team's back, the bone fence along the two ways in */
    [1, -1].forEach(q => { const A = (key, s, t, o) => PS(key, s * q, t * q, Object.assign({}, o, { face: ((o && o.face || 0) + (q < 0 ? 180 : 0)) % 360 })); A('hb_trophy_rack', 11.6, 4.4, { face: 225 }); A('instrument_drum', 11.4, -3.4, { face: 225 }); A('instrument_drum', 11.7, -4.4, { face: 225 }); A('tiki_torch', 10.9, 3.1); A('tiki_torch', 10.9, -2.6); for (let i = 0; i < 6; i++) [-1, 1].forEach(e => A('hb_bone_fence', 13.2 + i * 0.54, e * 2.3 + wob(i, e) * 0.05, { face: 315 })); });

    /* ── THE STEPPE: rock, brush, bones, dead trees; low and thin near the board ── */
    const road = (u, v) => { const [s, t] = st(u, v); return Math.abs(s) > 5 ? Math.abs(t - 1.6 * Math.sin(s * 0.16) * (Math.abs(s) > 12 ? 1 : 0)) : 99; };
    const used = props.filter(p => p.key !== 'hyp_land_pvp').map(p => [p.x / C, p.z / C, /skull$|rib|pelvis|leg_|tent/.test(p.key) ? 2.8 : 1.2]);
    for (let k = 0, n = 0; k < 2600 && n < 210; k++) { const u = (rnd() - 0.5) * (N - 3), v = (rnd() - 0.5) * (N - 3), m = Math.max(Math.abs(u), Math.abs(v)); if (m < 7.6 || isRock(u, v, 1) || road(u, v) < 1.8 || used.some(q => Math.hypot(q[0] - u, q[1] - v) < q[2])) continue; n++; used.push([u, v, 0.9]); const q = rnd(), f = Math.round(rnd() * 360);
        if (q < 0.56) P('wdes_bush_' + (1 + n % 4), u, v, { face: f, h: r2(0.6 + rnd() * 0.5) }); else if (q < 0.72) P('wdes_rock_1_red', u, v, { face: f, h: r2(0.8 + rnd() * 0.9) }); else if (q < 0.8 && m > 11) P('wdes_rock_2_red', u, v, { face: f, h: r2(2.2 + rnd() * 2) }); else if (q < 0.88) P(n % 2 ? 'cattle_skull' : 'wdes_bison_skull', u, v, { face: f }); else if (m > 12) F.push({ k: 'tree', x: X(u), z: X(v), kind: n % 2 ? 'tree_5' : 'tree_6', h: r2(4.5 + rnd() * 2.5), r: 0.5 }); }

    /* ── THE GROUND'S SHEETS, their edges wandering: red steppe, the giant's ash, the trodden way between the two starts, the pit's sand ── */
    const PAL = [STEPPE, ASH, 'calm_dirt', 'hz_stone_13'], M = 4, paint = Buffer.alloc(M * M * N * N);
    for (let j = 0; j < M * N; j++) for (let i = 0; i < M * N; i++) { const u = (i + 0.5) / M - N / 2, v = (j + 0.5) / M - N / 2, d = Math.hypot(u, v), [s, t] = st(u, v), w = wob(u * 0.9 + v * 0.4, 1) + wob(v * 0.8 - u * 0.5, 4); let c = 0;
        if (Math.hypot(s / 1.9, (t - 13.8) * 1.05) < 8 + w * 0.8) c = 1; if (Math.hypot(s - FIRE[0], t - FIRE[1]) < 3.6 + w * 0.5) c = 2;
        if (road(u, v) < 0.95 + w * 0.3) c = 1; if (d < 3.7 + w * 0.16) c = 1; if (d < 3.1) c = d < 2.7 ? 3 : 1; paint[j * M * N + i] = c + 1; }
    F.push({ k: 'space', x: 0, z: 0, w: N * C, d: N * C });
    const g = (d, o) => Object.assign({ nx: N, nz: N, x0: -HALF, z0: -HALF, d: d.toString('base64') }, o), shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: N * C, d: N * C, suns: [], plate: { x: 0, z: -HALF, y: 5 }, grassField: false, openLight: 1.7 }); shell.mood = Object.assign({}, shell.mood, { ambient: 1 });   // grassField: the tufts would end on the board's own square
    return { label: 'HYPERBOLEA', sub: 'THE PVP BOARD · THE PROVING RING', kind: 'box', noWalkers: true, of: { room: this.from, x: this.x, z: this.z }, typology: 'grid', shell,
        terrain: { oddField: true, res: 0.875, floor: STEPPE, cliff: 'dirt_2', path: ROAD, noise: { amp: 0, scale: 5 }, crag: false, stalactites: false, backdrop: false, edges: { reach: 440, n: { kind: 'mesa' }, e: { kind: 'mesa' }, s: { kind: 'mesa' }, w: { kind: 'mesa' }, sheets: { mesa: STEPPE } },
            slope: { cells: g(slope, { res: C, sheer: true, deep: -L, low: low.toString('base64') }) }, fieldOut: g(out, { C, top: top.toString('base64') }), keepClear: g(keep, { res: C }),
            paint: { pal: PAL, t: 'u8', res: C / M, x0: r2(-HALF + C / M / 2), z0: r2(-HALF + C / M / 2), nx: M * N, nz: M * N, d: paint.toString('base64') },
            gen: { kind: 'plan', look: 'trees', seed: 31, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['tree_5'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: X(-5), z: X(5.5), face: 45 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id: 'pvp_hyperbolea', from: 'site_prebuilt_hollow_earth_ug_hyperbolea', x: -40.25, z: -19.25, S, layout: 'corner', label: 'Hyperbolea', whole, BOARD };
