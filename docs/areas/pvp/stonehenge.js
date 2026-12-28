/* THE PVP MAP OF STONEHENGE (2026-12-25): the stones themselves are the board, 13 x 13 with the teams in opposite corners.
     node bake-pvp-map.js docs/areas/pvp/stonehenge.js
   Not a cut: the story circle stands on an even grid and its fallen quarter is one-sided, so the file lays the whole room (`whole`) from the
   story district's own stones, chalk, barrows and camp (docs/areas/leylines/districts/S.js); sky, clock, mountains and look = `room.of`.
   THE PLACE IS ROUND: the sarsen ring stands on the board, the bank and the ditch run round it as circles, past the board's edge. The
   teams start on the two causeways through the bank (the Avenue north-east, the chalk path south-west): the solstice line, with the ley line
   down it. Notes: docs/notes/areas-complexes.md "STONEHENGE, THE PVP MAP". */
'use strict';
const id = 'pvp_stonehenge', from = 'site_prebuilt_gobekli_ow_henge', Q = 3.5, S = 13, N = 49, HALF = N * Q / 2;
/* S sarsens under a lintel, s a sarsen standing alone, T trilithon (two squares), F fallen sarsen (two squares), B bluestone, M station stone; raised ground (the two barrow mounds) comes from height().
   Column 6, row 6 = the middle. Change a letter AND its half turn. */
const BOARD = [
    '.............',
    '....s.SS.....',
    '...S.........',
    '..S...TTF...M',
    '.s..B...F....',
    '...T.......S.',
    '.S.T.....T.S.',
    '.S.......T...',
    '....F...B..s.',
    'M...FTT...S..',
    '.........S...',
    '.....SS.s....',
    '.............'];
const TOP = { S: 6, s: 4.8, T: 7.4, F: 1.25, B: 2.0, M: 1.75 };   // how tall each closed square stands to a shot, metres

function whole(src) {
    const r2 = v => Math.round(v * 100) / 100, R2 = Math.SQRT1_2, props = [], F = [];
    const cx = x => (x - 6) * Q, at = (x, y) => (BOARD[y] || '')[x], b64 = b => Buffer.from(b).toString('base64');
    const P = (key, x, z, o) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, o || {}));
    /* the solstice line: `t` metres to the north-east (the Avenue), `s` metres to its right */
    const ax = (t, s) => [(t + s) * R2, (s - t) * R2], T = (x, z) => (x - z) * R2, W = (x, z) => (x + z) * R2;
    const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, bell = (v, w) => { const k = Math.min(1, Math.abs(v) / w); return (1 - k * k) * (1 - k * k); };

    /* ── THE GROUND: two mounds in the free corners (two levels), the bank and the ditch as circles, the barrows on the plain ── */
    const BANK = 35, DITCH = 43.5, MOUND = 5.6 * Q, BARROWS = [[-58, 6, 11, 2.6], [-50, 37, 10, 2.3], [-23, 62, 10, 2.4], [30, 61, 11, 2.6], [62, -14, 9, 2.0]];
    const height = (x, z) => {
        const d = Math.hypot(x, z), w = Math.abs(W(x, z)), open = smooth(8.5, 15, w);          // the causeways: no bank and no ditch across the solstice line
        let h = bell(d - BANK, 8) * 1.5 * open - bell(d - DITCH, 6) * 1.5 * open;
        [-1, 1].forEach(q => { const m = Math.hypot(x - q * MOUND, z - q * MOUND); h = Math.max(h, 3.5 * (1 - Math.max(0, Math.min(1, (m - 3.6) / 7.4)))); });
        if (d > 48 && T(x, z) > 0) h = Math.max(h, bell(w - 9.5, 3.5) * 0.7);                   // the Avenue's own two banks
        BARROWS.forEach(([bx, bz, r, k]) => { const m = Math.hypot(x - bx, z - bz); h = Math.max(h, k * smooth(r, r * 0.25, m) ); if (m > r && m < r + 4) h -= bell(m - r - 2, 2) * 0.5; });
        const e = 0.4; return Math.abs(x) < S * Q / 2 + 0.1 && Math.abs(z) < S * Q / 2 + 0.1 && Math.abs(h) < e ? 0 : h;
    };
    const slope = Buffer.alloc(N * N * 8), out = new Uint8Array(N * N).fill(3), top = new Uint8Array(N * N), keep = new Uint8Array(N * N), PAD = (N - S) / 2;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round(height(-HALF + (i + (k & 1)) * Q, -HALF + (j + (k >> 1)) * Q) * 100), (j * N + i) * 8 + k * 2);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y + PAD) * N + x + PAD, c = at(x, y); out[i] = TOP[c] ? 3 : 0; top[i] = Math.round((TOP[c] || 0) * 4); keep[i] = 1; }

    /* ── THE STONES ON THE BOARD ── */
    const face = (x, z) => Math.round(90 - Math.atan2(-z, x) * 180 / Math.PI);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const c = at(x, y), X = cx(x), Z = cx(y), east = at(x + 1, y) === c, twin = at(x - 1, y) === c || at(x, y - 1) === c;
        if (c === 'B') P('menhir', X, Z, { h: 2.0, face: y < 6 ? 40 : 220 });
        else if (c === 'M') P('menhir', X, Z, { h: 1.75, face: y < 6 ? 110 : 290 });
        else if (c === 'T' && !twin) P('trilithon', X + (east ? Q / 2 : 0), Z + (east ? 0 : Q / 2), { face: east ? 0 : 90, span: 6.9 });
        else if (c === 'F' && !twin) P('henge_sarsen_fallen', X, Z + Q / 2, { span: 6, face: y < 6 ? 82 : 262 });
    }
    /* the ring: a pair side by side and the middle pair of a corner arc carry their lintel (the trilithon, smaller than the four inside); the arcs' ends stand alone */
    { const used = new Set(), has = (x, y) => at(x, y) === 'S' && !used.has(x + ',' + y), pair = (x, y, u, v, f, span) => { used.add(x + ',' + y); used.add(u + ',' + v); P('trilithon', (cx(x) + cx(u)) / 2, (cx(y) + cx(v)) / 2, { face: f, span }); };
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if (has(x, y) && has(x + 1, y)) pair(x, y, x + 1, y, 0, 5.6); else if (has(x, y) && has(x, y + 1)) pair(x, y, x, y + 1, 90, 5.6); }
      [[3, 2], [10, 9]].forEach(([x, y]) => pair(x, y, x - 1, y + 1, 45, 6));
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (at(x, y) === 's') P('sarsen', cx(x), cx(y), { face: face(cx(x), cx(y)), h: 4.8 }); }
    P('ritual_circle', 0, 0, { y: 0.03 });

    /* ── THE LEY LINE down the solstice line, broken at the middle (2026-12-28: two thin lines that wander round each other on the chalk, no flat strip) ── */
    const D = require('../pvp-dress.js').kit('pvp:sh', F, props);
    { const L = []; for (const [a, b] of [[7.2, HALF * 1.36], [-HALF * 1.36, -7.2]]) for (const [k, c, w] of [[1, 0xffb04a, 0.26], [-1, 0x46d8d0, 0.16]]) { const pts = []; for (let t = a; t <= b; t += 1.2) { const [x, z] = ax(t, k * 0.85 * Math.sin(t * 0.21) * Math.min(1, (Math.abs(t) - 7) / 5)); if (Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1) pts.push([r2(x), r2(z)]); } L.push({ pts, w, tint: c, glow: 0.6, y: 0.06, step: 0.8 }); } D.lines('ley', L); }

    /* ── ROUND THE BOARD ── */
    const A = (key, t, s, o) => P(key, ...ax(t, s), o), to = (x, z) => Math.round((Math.atan2(-x, z) * 180 / Math.PI + 360) % 360);
    /* the two gates: portal stones and fires where the causeways pass the bank */
    [1, -1].forEach(q => { [-1, 1].forEach(e => { A('sarsen', q * 36, e * 8.6, { h: 3.8, face: q > 0 ? 45 : 225 }); A('brazier', q * 33.6, e * 6.6); A('tiki_torch', q * 47, e * 6.2); A('tiki_torch', q * 60, e * 6.2); }); });
    /* the Avenue's end: the Heel Stone with its totems and fires, the Slaughter Stone beside the way */
    A('sarsen', 69, 8, { h: 5.2, face: 45 }); A('item_ward_totem', 67, 10.5, { face: 225 }); A('item_ward_totem', 71.5, 6, { face: 225 }); A('brazier', 66, 6.4); A('brazier', 66, -6.4); A('rf_rock_3', 51, 12.5, { span: 4.6, face: 45 });
    /* station stones and fallen lintels on the bank and in the grass */
    [[-32, -8, 2.0], [32, 8, 2.0], [-8, -33, 1.7], [9, 33, 1.8], [-29, 14, 1.5], [28, -15, 1.6]].forEach(([x, z, h], i) => P('menhir', x, z, { h, face: i * 57 }));
    [[-30, -1, 70], [31, 1, 95], [3, 31, 10], [-4, -29, 160]].forEach(([x, z, f]) => P('henge_lintel_fallen', x, z, { face: f }));
    [[0.4, -27.5], [27.6, -7], [-27.4, 8]].forEach(([x, z], i) => P('henge_sarsen_fallen', x, z, { span: 5, face: 20 + i * 65 }));
    /* the Long Barrow in the west, as it stands in the story (its mound is a roof there: here it always shows) */
    src.terrain.features.filter(f => f.k === 'arch' && /longbarrow/.test(f.id)).forEach(f => { const g = JSON.parse(JSON.stringify(f)); g.id = 'pvp:sh:longbarrow'; g.x = -62; g.z = -34; g.rot = 270; g.y = 0; g.parts.forEach(q => { delete q.roof; }); F.push(g); });
    [[-45.5, -40, 1.8], [-45.5, -28, 1.8], [-42, -42, 1.3], [-42, -26, 1.3]].forEach(([x, z, h], i) => P('menhir', x, z, { h, face: 90 + i * 30 })); P('lantern_post', -44, -38.6, { face: 90 }); P('lantern_post', -44, -29.4, { face: 270 });
    BARROWS.forEach(([x, z, r], i) => { for (let k = 0; k < 3; k++) { const a = i + k * 2.1; P(k ? 'cave_stone' : 'psxg_rock_1', x + (r + 1) * Math.cos(a), z + (r + 1) * Math.sin(a), { face: k * 70 }); } });
    /* the Solstice Camp in the south-east, round its fire */
    { const X = 56, Z = 34, c = (key, e, s, o) => P(key, X + e, Z + s, o), seat = (key, e, s) => c(key, e, s, { face: to(e, s) });
      c('campfire', 0, 0); c('fallen_log', 0, 3.4, { face: 0 }); seat('directors_chair', -2.9, -1.7); seat('directors_chair', -3.2, 0.9); seat('stump', 3, 0.4); seat('taiko_drum', -2.2, 2.6); seat('instrument_harp', 3.4, -1.4);
      c('camping_tent', -9.5, 1, { face: 90 }); c('canvas_tent', 2, -10, { face: 180 }); c('camping_tent', 11, -1, { face: 270 }); c('camping_tent', 9, 9.5, { face: 315 }); c('covered_wagon', -10, 11, { face: 70 }); c('picnic_table', -3, 10, { face: 0 }); c('cauldron', 1.2, 10.5); c('firewood_stack', 4, 12, { face: 0 }); c('wooden_barrel', -5.6, 11.6);
      c('prayer_flags', -5, -6.4, { face: 24, span: 6 }); c('string_lights', 8, -6.4, { face: -45, span: 6 }); }
    /* the plain: sheep, a cow, crows on the lintels */
    [[-44, 20], [-47, 23], [-41, 52], [-36, 49], [-8, 52], [8, 58], [12, 54], [44, -52], [-20, -56], [-16, -59], [2, -52]].forEach(([x, z], i) => P('decor_sheep', x, z, { face: i * 77 }));
    P('cow', -30, 48, { face: 80 }); P('cow', 14, -60, { face: 200 }); [[2.4, -17.5, 40], [-17.5, 0.9, 200], [17.5, -2.8, 300]].forEach(([x, z, f]) => P('crow', x, z, { y: 6.0, face: f })); P('eagle', 0, 0, { hover: 24, swim: { r: 34, v: 4, bob: 1.5 } });
    [['rope_stanchion', -52], ['rope_stanchion', -56], ['rope_stanchion', -64]].forEach(([k, t]) => [-1, 1].forEach(e => A(k, t, e * 4.6, { face: 45 }))); A('lesson_sign', -50, 8, { face: 200 }); A('signpost', -68, 6.5, { face: 225 });
    /* ── THE DRESSING (2026-12-28): the last hour of the longest day. Where a ley line comes up in the north-west the ground lets go of its stones ── */
    { const BX = -47, BZ = -47, VIO = 0xa06aff, AMB = 0xff9440;
      P('ley_beam', BX, BZ, { h: 60, noBlock: true, noSeat: true }); D.lamp(BX + 3, BZ + 3, 4, 0x58e8e0, 3.0, 34, 9);
      [[7, 0.2, 5, 0.3], [8, 1.5, 9.5, -0.5], [6.5, 2.7, 14, 0.8], [8.5, 3.9, 19, -0.3], [7, 5.2, 24.5, 0.6], [5.5, 0.4, 30, -0.9], [6, 2.4, 36, 0.4]].forEach(([r, a, y, t], i) => P(i % 3 === 1 ? 'henge_sarsen_fallen' : 'henge_lintel_fallen', BX + Math.cos(a) * r, BZ + Math.sin(a) * r, { y, span: 5.2 - i * 0.35, face: i * 63, pose: [t, i * 0.9, t * 0.6], mid: 0.7, sunk: true, noBlock: true, noSeat: true }));
      D.lamp(0, 0, 1.6, VIO, 1.5, 17, 0);
      [1, -1].forEach(q => [-1, 1].forEach(e => { const [x, z] = ax(q * 33.6, e * 6.6); D.lamp(x, z, 1.5, AMB, 2.2, 16, 0); })); D.lamp(56, 34, 1.5, AMB, 2.6, 20, 3.4);
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2, x = 30.5 * Math.cos(a), z = 30.5 * Math.sin(a); if (Math.abs(W(x, z)) < 9) continue; P(['cnd_floor_iron', 'cnd_floor_brass', 'cnd_floor_slim', 'cnd_floor_copper'][i % 4], x, z, { noBlock: true, h: 1.1 + (i % 3) * 0.2 }); }
      const TX = 14, TZ = -36; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P('fae_toadstool', TX + 3.4 * Math.cos(a), TZ + 3.4 * Math.sin(a), { h: 1.0 + ((i * 5) % 4) * 0.28, face: i * 77, noBlock: true }); } D.lamp(TX, TZ, 0.9, 0xff5ab0, 2.2, 14, 5); }

    /* trees far out only: none may stand between a player's camera and the stones */
    { const K = ['tree_52', 'tree_54', 'tree_53', 'tree_55', 'tree_56', 'tree_3']; let n = 0; for (let a = 0; a < 360; a += 5) { const q = a * Math.PI / 180, r = 78 + ((a * 7) % 23), x = r2(r * Math.cos(q)), z = r2(r * Math.sin(q)); if (Math.abs(x) > HALF - 3 || Math.abs(z) > HALF - 3 || Math.abs(W(x, z)) < 13) continue; F.push({ k: 'tree', x, z, kind: K[n++ % 6], h: 7 + (a * 3) % 5, r: 0.8 }); }
      [[-84, -84], [84, 84]].forEach(([sx, sz]) => { for (let i = 0; i < 9; i++) { const x = r2(sx * (0.98 - (i % 3) * 0.1)), z = r2(sz * (0.98 - ((i / 3) | 0) * 0.1)); if (Math.hypot(x, z) > 92) F.push({ k: 'tree', x, z, kind: K[i % 5], h: 8 + i % 4, r: 0.8 }); } }); }

    /* ── THE GROUND'S SHEETS: turf, chalk (the zone's own pale one), trodden earth ── */
    const PAL = ['sand', 'dirt_2'], M = 2 * N, paint = new Uint8Array(M * M), wob = (x, z) => Math.sin(x * 0.31 + z * 0.17) * 0.55 + Math.sin(z * 0.43 - x * 0.23) * 0.45;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
        const x = -HALF + (i + 0.5) * Q / 2, z = -HALF + (j + 0.5) * Q / 2, d = Math.hypot(x, z), w = Math.abs(W(x, z)), k = wob(x, z); let c = 0;   // the bank and the ditch stay grass (mondo 12-25: "the ring of sand looks weird")
        if (w < 3.4 + k * 0.6 && d > 9) c = 1;                                                                   // the solstice line: the Avenue and the chalk path
        if (d < 8.6 + k) c = 1; else if (Math.abs(d - 13.6 - k) < 1.6 && c === 0) c = 2;                       // the worn floor inside the stones
        if (Math.hypot(x - 56, z - 34) < 7.5 + k || (x > -49 && x < -41 && Math.abs(z + 34) < 5)) c = 2;
        paint[j * M + i] = c;
    }
    F.push({ k: 'space', x: 0, z: 0, w: N * Q, d: N * Q });
    const shell = JSON.parse(JSON.stringify(src.shell)); Object.assign(shell, { w: N * Q, d: N * Q, lights: [], plate: { x: 0, z: r2(-HALF), y: 5 } });
    Object.assign(shell.sky, { dayHour: 18.5, tint: 0xd8885c, tintAmt: 0.55 }); shell.sky.fog.color = 0xdca284;
    shell.atmos.zones = [{ kind: 'motes', color: 0xfff4d0, n: 90, speed: 0.25, x0: -30, z0: -30, x1: 30, z1: 30 }, { kind: 'fireflies', n: 60, x0: 36, z0: 14, x1: 80, z1: 60 }, { kind: 'fireflies', n: 50, x0: -80, z0: -60, x1: -36, z1: 20 }];
    const grid = d => ({ res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: b64(d) });
    return { label: 'STONEHENGE', sub: 'THE PVP BOARD · THE STONES', kind: 'box', noWalkers: true, of: { room: from, x: 7, z: 0 }, typology: 'grid', shell,
        terrain: { res: 1.75, floor: 'grass_2', cliff: src.terrain.cliff, path: 'dirt_2', noise: { amp: 0, scale: 9 }, backdrop: false, oddField: true, edges: { world: true, reach: 440 },
            slope: { cells: { res: Q, x0: -HALF, z0: -HALF, nx: N, nz: N, d: slope.toString('base64') } },
            fieldOut: { nx: N, nz: N, x0: -HALF, z0: -HALF, C: Q, d: b64(out), top: b64(top) }, keepClear: grid(keep),
            paint: { pal: PAL, t: 'u8', res: Q / 2, x0: -HALF + Q / 4, z0: -HALF + Q / 4, nx: M, nz: M, d: b64(paint) },
            gen: { kind: 'plan', look: 'trees', seed: 7, rim: 0, forceGrow: 0, maxTrees: 0, kinds: ['tree_53'] }, features: F },
        doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: cx(1), z: cx(11), face: 45 }, placed: true, battle: { x: 0, z: 0 } };
}

module.exports = { id, from, S, layout: 'corner', label: 'Stonehenge', site: 'prebuilt_stonehenge', whole };
