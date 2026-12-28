/* OUTER SPACE, THE WILDS (2026-12-28, the weak visuals sweep, batch H; mondo: "work on the weakest areas of the game first"). What stands on the open ground of the four
   balls, off the old flat maps: bake-space.js runs it on every world after the districts are carried onto the ball and before the worlds are stood in the room.
   THE HORIZON IS THE RULE: on a ball the ground ends 13 m off on the Moon, 19 m on Mars and the Singularity, 27 m on Saturn, so only a TALL thing is seen from far. Each stretch
   has one hero that rises over the edge as you walk, a group on the ground before it, drifts of small things, a patch of other ground, and quiet between.
   `at(x, y, turn)` opens a spot at a square of the world's net; everything in it is then given in metres from there (u to its right, v toward you when `turn` is 0: the
   net's east and south), laid along the ball (a seam is crossed as the walker crosses it) and turned with the ground.
     s.put(key, u, v, { face, h | span, ... })   a named piece: stops the bake when it cannot stand there
     s.sink(key, u, v, d, o)                      the same, its foot d metres under the ground (a model that brings its own rock)
     s.drift(keys, [[u, v] ...], o)               small things along a line, thrown a little; one that cannot stand is left out
     s.lamp(u, v, y, colour, strength, reach, glow size)     a real light over the ground
     s.line([[u, v] ...], w, colour)              a line painted on the ground
     s.patch(u, v, r, char)                       a ragged round patch of another sheet, on plain open ground only
     world.lift(X, Y, r, fn)                      a landform: fn(metres from the middle) = metres up; never under a building, a way or the old map
   Notes: docs/notes/areas-complexes.md "OUTER SPACE, THE WILDS". */
'use strict';
const PLAIN = { moon: '.dec', mars: '.dwe', saturn: '.bdk', singularity: 'c.' };
/* what grows on them: coral and mushrooms off no world's list, and the hand-painted flowers grown big (the Fairy Forest's flower stands in a wooden box: not here) */
const CORAL = ['ocean_coral_2', 'ocean_coral_3', 'ocean_coral_5', 'ocean_coral_7'], BLOOM = ['hp_purple_flower', 'hp_violet', 'hp_bluebell'], SHROOM = ['fae_mushroom'], FLAME = ['hp_flameflower', 'hp_orange_flower'];
const TEAL = 0x3fe8d8, PINK = 0xff4fb0, VIOLET = 0x9a5cff, AMBER = 0xffa24e, ICE = 0x9fd4ff, HOT = 0xff6a24;

function kit(P, env) {
    const { BALL, C, CAT, r2 } = env, id = P.R.id, fq = P.W / 3, o = BALL.ROUNDS[id] || { fq, center: 1 }, flat = P.R.flat ? [P.R.flat.cols * 12, P.R.flat.rows * 12] : null;
    const K = BALL.rmKit(fq, o.center, flat ? flat[0] : fq, flat ? flat[1] : fq), V3 = BALL.v3, R = K.R, W = P.W, H = P.Hh;
    let s0 = 0; for (const ch of id) s0 = (s0 * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { s0 = (s0 * 1664525 + 1013904223) >>> 0; return s0 / 4294967296; };
    const face = (X, Y) => Math.min(1, Math.floor(Y / fq)) * 3 + Math.min(2, Math.floor(X / fq)), dirOf = (X, Y) => K.dirAt(face(X, Y), X, Y);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const arc = (a, b) => R * Math.acos(Math.max(-1, Math.min(1, V3.dot(a, b))));
    const inOld = (d, m) => { if (!flat) return false; const [x, y] = K.back(d); return x > -m && y > -m && x < flat[0] + m && y < flat[1] + m; };
    /* what is there already: every piece with a body, every way and the ground before it, every unit, the spawn, all as [direction, reach] */
    const near = P.props.filter(q => CAT[q.key]).map(q => [dirOf((q.x + P.HX) / C, (q.z + P.HZ) / C), Math.max(0.5, CAT[q.key].foot || 0)]);
    const keep = [].concat(...Object.values(P.WAY).map(w => [[w.sx, w.sy], [w.fx, w.fy]])).concat([P.SP]).map(q => dirOf(q[0] + 0.5, q[1] + 0.5)).concat(P.npc.map(q => dirOf((q.x + P.HX) / C, (q.z + P.HZ) / C)));
    const groundAt = (X, Y) => { const x = Math.max(0, Math.min(W - 1, Math.floor(X))), y = Math.max(0, Math.min(H - 1, Math.floor(Y))), q = P.H4[y * W + x], a = X - x, b = Y - y; return (q[0] * (1 - a) + q[1] * a) * (1 - b) + (q[2] * (1 - a) + q[3] * a) * b; };
    const chAt = (X, Y) => { const r = P.cell[Math.floor(Y)]; return (r && r[Math.floor(X)]) || 'x'; };
    const BUILT = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ('xBplrt'.includes(P.cell[y][x])) BUILT.push(dirOf(x + 0.5, y + 0.5));   // rock, buildings, tracks, pads: a landform stops short of them
    const errs = [], count = { put: 0, drift: 0, left: 0, lamps: 0 };
    /* can a body of `foot` metres stand at net (X, Y)? null = yes, else why not */
    const why = (d, X, Y, foot, loose) => {
        const ch = chAt(X, Y); if (ch === 'x' || ch === 'B') return 'the rock or a building'; if ('prlt'.includes(ch)) return 'a track, a ramp or a pad';
        const ex = Math.min(X % fq, fq - X % fq) * C, ey = Math.min(Y % fq, fq - Y % fq) * C; if (Math.min(ex, ey) < Math.min(foot, 9) + 0.3) return 'a seam of the ball';
        if (keep.some(q => arc(d, q) < foot + 4.5)) return 'a way, a unit or the spawn';
        const k = near.find(q => arc(d, q[0]) < (foot + q[1]) * (loose ? 0.8 : 0.7)); return k ? 'a piece that stands there' : null; };
    function at(X0, Y0, turn) {
        const k0 = face(X0, Y0), n = K.dirAt(k0, X0, Y0), dx = V3.add(K.dirAt(k0, X0 + 0.5, Y0), n, -1), U0 = V3.norm(V3.add(dx, n, -V3.dot(dx, n))); let Vv = cross(U0, n);
        if (V3.dot(Vv, V3.add(K.dirAt(k0, X0, Y0 + 0.5), n, -1)) < 0) Vv = Vv.map(q => -q);
        const t = (turn || 0) * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t), U = V3.add(U0.map(q => q * ct), Vv, st), V = V3.add(Vv.map(q => q * ct), U0, -st);
        const dir = (u, v) => { const l = Math.hypot(u, v); if (l < 1e-6) return n; const th = l / R; return V3.norm(V3.add(n.map(q => q * Math.cos(th)), V3.add(U.map(q => q * u / l), V, v / l), Math.sin(th))); };
        const pos = (u, v) => { const d = dir(u, v), q = K.netAt(d), e = K.netAt(dir(u + 0.5, v), q.k); return { d, X: q.X, Y: q.Y, x: r2(-P.HX + q.X * C), z: r2(-P.HZ + q.Y * C), turn: Math.atan2(e.Y - q.Y, e.X - q.X) * 180 / Math.PI }; };
        const S = {
            pos, dir,
            put(key, u, v, o0, loose) { const cat = CAT[key]; if (!cat) throw new Error('wilds: not in the catalogue: ' + key); const p = pos(u, v), o1 = Object.assign({}, o0);
                const k = o1.span && cat.span ? o1.span / cat.span : o1.h && cat.h ? o1.h / cat.h : 1, foot = o1.foot != null ? o1.foot : Math.max(0.3, (cat.foot || (cat.span ? cat.span * 0.35 : 0.3)) * k); delete o1.foot;
                if (!o1.over) { const w = why(p.d, p.X, p.Y, foot, loose); if (w) { if (!loose) errs.push(id + ': ' + key + ' at ' + p.X.toFixed(1) + ',' + p.Y.toFixed(1) + ' stands on ' + w); count.left++; return null; } near.push([p.d, foot]); }
                delete o1.over; const row = Object.assign({ key, x: p.x, z: p.z }, o1); row.face = Math.round(((o1.face || 0) + p.turn + 720) % 360);
                if (row.up != null) { row.y = r2(groundAt(p.X, p.Y) + row.up); row.sunk = true; delete row.up; }   // `up`: metres over the ground here, below or above it
                P.props.push(row); count[loose ? 'drift' : 'put']++; return p; },
            sink: (key, u, v, d, o1) => S.put(key, u, v, Object.assign({}, o1, { up: -d })),
            drift(keys, pts, o1) { o1 = o1 || {}; const j = o1.jit == null ? 1.6 : o1.jit; pts.forEach((q, i) => { const key = keys[Math.floor(rnd() * keys.length)], k = o1.size ? o1.size[0] + rnd() * (o1.size[1] - o1.size[0]) : 1, cat = CAT[key], row = { face: Math.floor(rnd() * 360) };
                if (k !== 1) row[cat.h != null ? 'h' : 'span'] = r2((cat.h != null ? cat.h : cat.span) * k); if (o1.gem) row.gem = o1.gem[i % o1.gem.length]; if (o1.dark) row.noLight = true;
                S.put(key, q[0] + (rnd() - 0.5) * 2 * j, q[1] + (rnd() - 0.5) * 2 * j, row, true); }); },
            lamp(u, v, y, color, intensity, dist, size) { const p = pos(u, v); P.props.push(Object.assign({ key: 'light_glow', x: p.x, z: p.z, light: { color, intensity, dist, y } }, size ? { glow: { y, size, color } } : null)); count.lamps++; },
            line(pts, w, color) { for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), m = Math.max(1, Math.ceil(l / 2.4)); for (let k = 0; k < m; k++) { const f = t => [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t], a = pos(...f(k / m)), b = pos(...f((k + 1) / m)); if (Math.hypot(a.x - b.x, a.z - b.z) < 6 && !'xB'.includes(chAt(a.X, a.Y))) P.MARKS.push({ k: 'line', x0: a.x, z0: a.z, x1: b.x, z1: b.z, w, color }); } } },
            patch(u, v, r, ch) { const c0 = dir(u, v), sd = u * 0.7 + v * 1.3; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!PLAIN[id].includes(P.cell[y][x])) continue; const d = dirOf(x + 0.5, y + 0.5), a = arc(d, c0); if (a > r * 1.5) continue;
                if (a < r * (0.62 + 0.76 * BALL.vnoise(d[0] * R / 6 + sd, d[1] * R / 6 + d[2] * R / 5, 41))) P.cell[y][x] = ch; } },
            grime(kind, u, v, r) { const p = pos(u, v); P.DECALS.push({ kind, x: p.x, z: p.z, y: r2(groundAt(p.X, p.Y)), r, rot: Math.floor(rnd() * 360) }); },
            /* points along a bend from a to b (bow = metres it swings out) */
            bend: (a, b, bow, m) => { const o2 = [], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; for (let i = 0; i <= m; i++) { const t2 = i / m, q = Math.sin(t2 * Math.PI) * bow; o2.push([a[0] + (b[0] - a[0]) * t2 - (b[1] - a[1]) / l * q, a[1] + (b[1] - a[1]) * t2 + (b[0] - a[0]) / l * q]); } return o2; },
            ring: (u, v, r, a0, a1, m) => { const o2 = []; for (let i = 0; i < m; i++) { const a = (a0 + (a1 - a0) * i / m) * Math.PI / 180; o2.push([u + Math.cos(a) * r, v + Math.sin(a) * r]); } return o2; },
            bearing: (u, v, tu, tv) => Math.round((Math.atan2(tu - u, -(tv - v)) * 180 / Math.PI + 360) % 360),   // the `face` that looks from (u, v) at (tu, tv)
        };
        return S;
    }
    /* THE LANDFORMS: heights added on the ball itself, so a hill over a seam meets itself; they fade out before anything that was built, a way, a unit, the old map */
    function lift(X0, Y0, r, fn) { const c0 = dirOf(X0, Y0), guard = keep.map(q => [q, 5]).concat(P.R.flat ? [] : near.map(q => [q[0], q[1] + 2])).filter(q => arc(q[0], c0) < r + 20).concat(BUILT.filter(d => arc(d, c0) < r + 8).map(d => [d, 3.4])), sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
        const add = (k, X, Y) => { const d = K.dirAt(k, X, Y), a = arc(d, c0); if (a >= r) return 0; let m = 1; if (flat) { const [x, y] = K.back(d), out = Math.max(-x, -y, x - flat[0], y - flat[1]); m = sm((out - 1) / 4); } guard.forEach(q => { m = Math.min(m, sm((arc(d, q[0]) - q[1]) / 5)); }); return m * fn(a); };
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = face(x, y); if ('xBplrt'.includes(P.cell[y][x])) continue; const q = P.H4[y * W + x], a = arc(K.dirAt(k, x + 0.5, y + 0.5), c0); if (a > r + 4) continue;
            P.H4[y * W + x] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], n) => r2(q[n] + add(k, x + i, y + j))); } }
    /* a crater: a bowl r metres to its lip, `deep` metres down, the lip `lip` metres up; a dune or a swell: a round hill */
    const crater = (r, deep, lip) => [r * 1.8, a => { const t = a / r; return t < 1 ? -deep + (deep + lip) * t * t * (1.6 - 0.6 * t) : lip * Math.pow(Math.max(0, 1 - (t - 1) / 0.8), 2); }], hill = (r, h) => [r, a => h * Math.pow(Math.cos(Math.min(1, a / r) * Math.PI / 2), 2)];
    return { id, at, lift, crater, hill, rnd, fq, R, errs, count, inOld, dirOf, arc };
}

const WORLDS = {
    /* THE MOON: a small grey ball. What the first step off the ship sees is THE HELMET: a dead giant's, with a garden growing where the face was. */
    moon(w) {
        w.lift(52, 45.5, ...w.crater(9, 1.3, 0.7)); w.lift(70, 21, ...w.crater(10, 1.5, 0.8)); w.lift(57, 3.5, ...w.crater(8, 1.1, 0.6)); w.lift(13, 33.5, ...w.crater(8, 1.1, 0.6)); w.lift(29, 41, ...w.crater(6, 0.8, 0.5));
        /* 1. THE HELMET, due south of the berth */
        { const s = w.at(64.6, 43.2);
          s.patch(0, -4, 15, 'd'); s.sink('space_helmet', 0, 0, 0.5, { h: 10.5, face: 0, foot: 8 });
          s.drift(CORAL, s.bend([-9, -9], [10, -12], 3, 11), { size: [0.7, 1.7], jit: 1.4 }); s.drift(SHROOM, [[-10.5, -6], [-9, -8.6], [9.6, -9], [11.5, -7], [-3, -12]], { size: [0.3, 0.95], jit: 0.5 }); s.drift(BLOOM, s.bend([-7, -7], [6, -19], -3, 26), { size: [1.4, 3], jit: 2.2 });
          s.drift(['crystal_cluster'], [[-8, -5], [8.6, -6], [-10, 1], [10, 2]], { size: [0.8, 1.8], gem: ['amethyst', 'aquamarine'], jit: 0.8 }); s.drift(['asteroid_a', 'asteroid_b'], [[-13, 6], [14, 7], [3, 12]], { size: [0.5, 1.1] });
          s.lamp(0, -4.6, 3.4, TEAL, 2.4, 22, 5); s.lamp(-6, -9, 2.2, VIOLET, 1.8, 18, 3); s.lamp(7, -11, 2.2, PINK, 1.5, 16, 3); }
        /* 2. THE LIMB: Barbarella's ship put down where nobody looks, her lounge set out before a screen with nothing but the sky behind it */
        { const s = w.at(65.5, 9.5, 0);
          s.patch(0, 0, 13, 'd'); s.put('ship_barbarella', 13, -9, { span: 13, face: 230, foot: 6 });
          s.put('movie_screen', -2, -13, { span: 13, face: 180, foot: 4 }); s.put('shag_rug', 0, 0, { h: 0.05, over: true });
          s.put('curved_couch', 0, 2.2, { span: 3.4, face: 0 }); s.put('egg_chair', -3.4, 0.6, { face: 25 }); s.put('egg_chair', 3.4, 0.6, { face: 335 }); s.put('lava_lamp_floor', -2.6, 3.4, { h: 1.9 }); s.put('lava_lamp_floor', 2.7, 3.4, { h: 1.9 }); s.put('jukebox', 6.2, 2.0, { face: 300 }); s.put('film_projector', 0, 6.4, { face: 0 });
          s.put('palm_tree', -7.4, -1, { h: 5.2, face: 40 }); s.put('palm_tree', 7.6, -3.4, { h: 4.4, face: 200 });
          s.lamp(-2, -9.6, 4, ICE, 2.2, 22, 0); s.lamp(-3, 2.4, 2.2, AMBER, 1.6, 14, 2.4); s.lamp(11, -5, 3, PINK, 2.0, 20, 4); }
        /* 3. THE DIG: what they found stands in it */
        { const s = w.at(6.4, 18.6, 0);
          s.sink('space_monolith', 0, 0, 2.2, { h: 11, face: 90, foot: 3 }); s.drift(['crystal_cluster'], [[-5, 3], [4, 5], [5, -4], [-3, -6]], { size: [0.6, 1.3], gem: ['emerald', 'aquamarine'], jit: 1 });
          s.lamp(3.6, 0, 3, TEAL, 2.4, 20, 4); s.drift(['cave_stone'], s.ring(0, 0, 9, 0, 360, 9), { size: [0.8, 1.7] }); }
        /* 4. THE CRATER'S FLOOR: gems grown out of the middle where the peak came up, thinning out toward the north lip */
        { const s = w.at(29, 21, 0);
          s.drift(['crystal_cluster'], s.ring(0, 0, 8.5, 20, 380, 9), { size: [0.9, 2.6], gem: ['amethyst', 'sapphire', 'aquamarine'], jit: 1.6 }); s.drift(CORAL.concat(BLOOM), s.bend([-7, -12], [2, -38], 4, 16), { size: [0.9, 2.2], jit: 2 }); s.drift(['crystal_cluster'], [[-3, -34], [-6.4, -32.4], [-1, -31]], { size: [2, 3.6], gem: ['amethyst', 'aquamarine'], jit: 0.4 }); s.lamp(-3, -36.5, 2.4, VIOLET, 2.0, 20, 3); s.drift(['asteroid_a', 'asteroid_b'], [[-17, 8], [19, 5], [13, -19], [-20, -9], [2, 23]], { size: [0.4, 1.0], jit: 2.5 });
          s.lamp(-7, -6, 2.4, VIOLET, 2.2, 22, 3.4); s.lamp(8, 5, 2.4, ICE, 2.0, 22, 3.4); }
        /* 5. THE OPEN MARE, west and south: three groups of stone and gem in the new craters */
        [[16, 45.4, 'rose'], [6.5, 44.4, 'aquamarine'], [52, 45.4, 'aquamarine'], [70, 21, 'amethyst'], [57, 3.6, 'sapphire'], [13, 33.6, 'quartz']].forEach((q, i) => { const s = w.at(q[0], q[1], i * 50); s.drift(['crystal_cluster'], [[0, 0], [3, 1.6], [-2, 2.8]], { size: [1.3, 3.4], gem: [q[2]], jit: 0.5 }); s.drift(CORAL, [[4, -2], [5, 0.6], [-3.6, -1.6]], { size: [0.6, 1.3], jit: 0.8 }); if (i % 2 === 0) s.lamp(0, -2.4, 2, VIOLET, 1.6, 16, 2.4); s.drift(['asteroid_a', 'asteroid_b', 'cave_stone'], s.ring(0, 0, 7.5, 40, 250, 4), { size: [0.5, 1.2], jit: 1.4 }); });
    },
    /* MARS: twice the Moon. A fallen people's road runs out from the plain where the Face and the Pyramid stand: gates, a canal that still glows, a king's head in the sand. */
    mars(w) {
        [[31, 30, 24, 3], [15, 14, 20, 2.6], [110, 38, 22, 2.8], [132, 12, 24, 3], [12, 86, 22, 2.6], [40, 58, 18, 2.2], [90, 88, 20, 2.4], [54, 60, 18, 2.2]].forEach(q => w.lift(q[0], q[1], ...w.hill(q[2], q[3]))); w.lift(72, 74, ...w.crater(25, 3, 1.8)); w.lift(24, 72, ...w.crater(17, 1.6, 1));
        const rocks = (s, u, v, m) => s.drift(['wdes_rock_2_red', 'wdes_rock_1_red', 'wdes_rock_3_red', 'wdes_rock_3_red'], Array.from({ length: m }, (_, i) => [u + Math.cos(i * 2.4) * (2 + i * 1.5), v + Math.sin(i * 2.4) * (2 + i * 1.5)]), { size: [0.7, 1.6], jit: 1 });
        /* a gate, its lens lit, the canal's two lines through it */
        const gate = (s, u, v, h, f, o) => { s.put('space_marsgate', u, v, Object.assign({ h, face: f, foot: h * 0.36 }, o)); s.lamp(u, v + 1.5, h * 0.72, TEAL, 1.8, h * 1.6, h * 0.3); };
        /* 1. THE KING'S HEAD, west of the Face */
        { const s = w.at(27, 23, 0); s.patch(0, 0, 20, 'e'); s.sink('space_marshead', 0, 0, 1.6, { h: 17, face: 70, foot: 6.5, pose: [-0.14, 0, 0.2], mid: 0 }); rocks(s, -12, 9, 7); rocks(s, 14, -11, 6);
          s.sink('space_marshead', -21, 17, 0.8, { h: 6, face: 130, foot: 2.4, pose: [0.3, 0, -0.35], mid: 0 }); s.drift(['crystal_cluster'], [[8, 8], [10, 5], [6, 11]], { size: [0.8, 1.8], gem: ['topaz', 'ruby'], jit: 0.8 }); s.lamp(11, 3, 4, AMBER, 2.4, 30, 5); s.lamp(-8, 10, 3, PINK, 1.8, 24, 4); }
        /* 2. THE ROAD OF GATES, east: five gates in a row, each a little further out, the canal running through them to a pool of light */
        { const s = w.at(112, 24, 90), L = 126; const mid = v => Math.sin(v / 26) * 5;
          for (const e of [-1.9, 1.9]) { const pts = []; for (let v = 24; v >= -L; v -= 6) pts.push([mid(v) + e, v]); s.line(pts, 0.4, 0x2aa89c); } { const pts = []; for (let v = 24; v >= -L; v -= 6) pts.push([mid(v), v]); s.line(pts, 2.4, 0x0f2c33); }
          [[14, 11], [-14, 13], [-44, 16], [-72, 13], [-98, 19]].forEach((q, i) => gate(s, mid(q[0]), q[0], q[1], 0)); rocks(s, 13, -4, 6); rocks(s, -14, -30, 7); rocks(s, 13, -60, 6); rocks(s, -15, -92, 7);
          s.drift(CORAL.concat(FLAME), s.bend([-5, 8], [-6, -24], 2, 15), { size: [0.8, 2], jit: 1 }); s.drift(CORAL.concat(FLAME), s.bend([6, -48], [6, -74], -2, 13), { size: [0.8, 2], jit: 1 }); }
        /* 3. THE HERD: three tripods standing about a hole, one of them down */
        { const s = w.at(24, 71, 0); s.patch(0, 0, 17, 'd'); s.put('tripod_big', -17, -9, { h: 24, face: 120, foot: 6 }); s.put('tripod_big', 16, -13, { h: 18, face: 230, foot: 5 }); s.put('tripod_big', 13, 17, { h: 15, face: 320, foot: 5, up: 3.2, pose: [1.32, 0, 0.3], mid: 7 }); s.grime('scorch', 13, 17, 6);
          rocks(s, -20, 14, 7); s.drift(['hullplate', 'psx_metal_barrel_mp_1', 'cave_stone'], s.ring(13, 17, 9, 0, 300, 6), { jit: 1.2 }); s.lamp(-12, -7, 7, HOT, 2.4, 34, 6); s.lamp(11, -9, 5, HOT, 2.0, 28, 5); s.lamp(1, 2, 1, TEAL, 1.8, 18, 3); s.drift(['crystal_cluster'], [[0, 0], [2, 2], [-2, 1]], { size: [1, 2.2], gem: ['ruby', 'topaz'], jit: 0.4 }); }
        /* 4. THE GREAT CRATER, south: a Martian's own ship in the middle of it, gems up its walls */
        { const s = w.at(72, 74, 0); s.patch(0, 0, 22, 'd'); s.put('ship_martian', 0, 0, { span: 17, face: 30, foot: 7 }); s.drift(['crystal_cluster'], s.ring(0, 0, 17, 0, 360, 13), { size: [0.8, 2.6], gem: ['ruby', 'topaz', 'citrine'], jit: 2.4 }); rocks(s, 26, 14, 7); rocks(s, -27, -10, 7);
          s.put('space_marsgate', 0, -33, { h: 14, face: 0, foot: 5 }); s.lamp(0, -31, 10, TEAL, 1.8, 24, 4); s.lamp(-9, 7, 3.4, HOT, 1.5, 26, 4); s.lamp(11, -6, 3.4, PINK, 1.1, 24, 4); }
        /* 5. THE ICE, north: the cap, a gate frozen in it */
        { const s = w.at(120, 72, 0); s.sink('space_marsgate', 0, 0, 2.4, { h: 18, face: 20, foot: 6.5 }); s.lamp(1, 3, 11, TEAL, 2.0, 30, 5); s.put('ice_ridge', -13, 7, { h: 3.6, face: 20, foot: 5 }); s.put('ice_ridge', 14, 10, { h: 2.8, face: 330, foot: 4 }); s.put('ice_ridge', 9, -14, { h: 3.2, face: 100, foot: 4 });
          s.sink('space_ringice', -22, -14, 1.4, { h: 9, face: 60, foot: 3.4 }); s.sink('space_ringice', 24, -6, 0.9, { h: 6, face: 200, foot: 2.4 }); s.drift(['crystal_cluster'], s.bend([-16, 16], [18, 20], 5, 9), { size: [0.7, 1.7], gem: ['aquamarine', 'diamond'], jit: 1.6 }); s.lamp(-19, -10, 3, ICE, 1.0, 24, 4); }
        { const s = w.at(130, 8.6, 0); s.put('tripod_big', 0, 0, { h: 20, face: 215, foot: 5.5 }); s.lamp(-3, 5, 6, HOT, 2.2, 32, 5); }   // one more tripod, walking alone in the east
        /* 6. THE DUNES BETWEEN: outcrops on their crests, small heads and stones half sunk */
        [[15, 14], [110, 39], [132, 13], [12, 86], [40, 58], [90, 88], [54, 60], [42, 88], [100, 58], [138, 88], [57, 87]].forEach((q, i) => { const s = w.at(q[0], q[1], i * 70); if (i % 2 === 1) s.put('wdes_canyon_rock', -13, -9, { h: 4.4 + i * 0.3, face: i * 50 }, true); rocks(s, 0, 0, 6); if (i % 3 === 0) s.sink('space_marshead', 9, 3, 1, { h: 4.6, face: i * 80, foot: 1.8, pose: [-0.35, 0, 0.5], mid: 0 }); if (i % 3 === 1) s.drift(['crystal_cluster'], [[7, 4], [8.4, 5.4]], { size: [0.9, 1.9], gem: ['topaz'], jit: 0.5 }); });
    },
    /* SATURN: four Moons across, one deck of cloud. Ring ice has been falling on it for ever, and something kept time here once. */
    saturn(w) {
        const POLE = [240, 144];
        [[240, 100, 34, 4], [198, 150, 36, 4.4], [286, 134, 36, 4], [236, 190, 34, 3.6], [205, 108, 30, 3.4], [276, 178, 30, 3.4], [48, 44, 40, 5], [144, 50, 40, 5], [240, 46, 40, 5], [48, 144, 40, 5], [92, 70, 36, 4], [180, 26, 36, 4], [22, 80, 34, 4]].forEach(q => w.lift(q[0], q[1], ...w.hill(q[2], q[3])));
        const ice = (s, u, v, h, f) => s.sink('space_ringice', u, v, h * 0.17, { h, face: f || 0, foot: h * 0.34 });
        /* a fall of ring ice: one big splinter, its children down one side of it, shards out to where the last of it landed */
        const fall = (s, h, big) => { ice(s, 0, 0, h, 20); ice(s, h * 0.75, h * 0.45, h * 0.55, 140); ice(s, -h * 0.5, h * 0.72, h * 0.4, 250); if (big) { ice(s, h * 1.5, h * 0.15, h * 0.36, 60); ice(s, h * 0.3, h * 1.5, h * 0.3, 320); }
            s.patch(h * 0.2, h * 0.3, h * 1.15, 'b'); s.drift(['meshy_crystal_shards', 'meshy_crystal_shard', 'crystal_cluster'], s.bend([h * 0.5, h * 1.0], [h * 2.1, h * 1.3], h * 0.4, 9), { size: [1, 2.6], gem: ['aquamarine', 'rose', 'diamond'], jit: 1.8 }); s.lamp(h * 0.35, h * 0.3, h * 0.22, TEAL, 0.9, h * 1.9, h * 0.3); s.lamp(-h * 0.35, h * 0.45, h * 0.15, PINK, 1.1, h * 1.5, h * 0.22); };
        /* 1. THE CLOCK, over the docking shelf's side: half sunk, its rings still open to the sky; the small hourglasses round it have all run out */
        { const s = w.at(240, 107, 0); s.patch(0, 0, 24, 'b'); s.sink('space_saturnclock', 0, -4, 3.4, { h: 27, face: 180, foot: 10 }); s.lamp(-6, 12, 6, AMBER, 2.6, 40, 6); s.lamp(12, 6, 5, TEAL, 1.8, 30, 5);
          [[-14, 17, 4.6, 0.12], [-9.6, 21, 3.2, -0.3], [15, 19, 5.2, -0.1], [19.5, 14, 3, 0.4]].forEach((q, i) => s.put('giant_hourglass', q[0], q[1], { h: q[2], face: i * 40, foot: 1.4, up: -0.3, pose: [q[3], 0, q[3] * 0.6], mid: 0 })); s.drift(['crystal_cluster'], s.bend([-20, 6], [-12, 24], 4, 6), { size: [0.8, 1.6], gem: ['citrine', 'topaz'], jit: 1.4 }); }
        /* 2. THE ICE FALL, west of the Hexagon */
        { const s = w.at(203, 143, 0); fall(s, 21, true); }
        /* 3. THE BONES, east: a whale's, and what still swims over them */
        { const s = w.at(280, 140, 0); s.patch(0, 0, 20, 'b'); s.put('deep_whale_bones', 0, 0, { h: 11, face: 60, foot: 7 }); s.lamp(-4, 3, 4, VIOLET, 2.2, 32, 5); s.lamp(9, -5, 3, TEAL, 1.8, 26, 4);
          [[-7, -8, 9, 7], [10, 6, 12, 5.5], [2, 13, 7, 4.2]].forEach(q => s.put('ocean_moon_jelly', q[0], q[1], { span: q[3], up: q[2], hover: 0, over: true })); s.drift(['crystal_cluster', 'meshy_crystal_shards'], s.ring(0, 0, 17, 30, 250, 8), { size: [0.8, 1.9], gem: ['amethyst', 'aquamarine'], jit: 2 }); }
        /* 4. THE WATCHERS, south: nine set heads in a ring, every one of them turned to the Cube on the plateau */
        { const s = w.at(236, 181, 0); s.patch(0, 0, 13, 'd'); s.ring(0, 0, 9.5, 20, 380, 9).forEach((q, i) => s.put('tv_statue', q[0], q[1], { h: 4.4 + (i % 3) * 0.5, face: 5, foot: 0.8, noLight: i % 3 !== 0 })); s.lamp(0, 0, 2, VIOLET, 1.8, 20, 3); }
        { const s = w.at(205, 110, 30); fall(s, 12); } { const s = w.at(275, 176, 200); fall(s, 14); }
        /* 5. THE FAR BELTS: an ice fall or a dead ring of the clock over every rise, jellies between */
        [[48, 40, 22, 1], [144, 48, 18, 1], [240, 44, 24, 1], [48, 142, 20, 1], [92, 68, 12, 0], [180, 24, 14, 0], [22, 80, 13, 0], [118, 24, 12, 0], [70, 170, 13, 0], [142, 142, 18, 1], [168, 72, 11, 0], [266, 70, 13, 0], [203, 32, 15, 0]].forEach((q, i) => { const s = w.at(q[0], q[1], i * 75); fall(s, q[2], q[3]); if (q[3]) [[-q[2] * 1.3, -8, 10, 6], [q[2] * 0.9, -14, 14, 8]].forEach(j => s.put('ocean_moon_jelly', j[0], j[1], { span: j[3], up: j[2], hover: 0, over: true })); });
        { const s = w.at(110, 122, 0); s.patch(0, 0, 22, 'b'); s.sink('space_saturnclock', 0, 0, 7, { h: 20, face: 40, foot: 8 }); s.lamp(4, 10, 5, AMBER, 2.4, 34, 5); }
    },
    /* THE SINGULARITY: black glass, and everything that ever fell this way still on its way in. */
    singularity(w) {
        const hole = w.dirOf(72, 72);
        [[24, 26, 30, 3], [118, 20, 26, 2.6], [22, 74, 28, 3], [122, 74, 28, 3], [96, 30, 20, 2], [48, 44, 18, 1.8]].forEach(q => w.lift(q[0], q[1], ...w.hill(q[2], q[3])));
        /* the `face` at a spot that looks down the shortest way to the hole */
        const down = s => { let b = 0, best = 1e9; for (let a = 0; a < 360; a += 5) { const t = a * Math.PI / 180, d = w.arc(s.dir(Math.sin(t) * 20, -Math.cos(t) * 20), hole); if (d < best) { best = d; b = a; } } return b; };
        const glass = (s, u, v, h, f) => s.sink('space_blackglass', u, v, h * 0.06, { h, face: f, foot: h * 0.38 });
        const grove = (s, h) => { const f = down(s) + 90; glass(s, 0, 0, h, f); glass(s, h * 1.15, h * 0.5, h * 0.6, f + 12); glass(s, -h * 0.9, h * 0.9, h * 0.45, f - 14); glass(s, h * 0.35, -h * 1.1, h * 0.38, f + 6); s.lamp(h * 0.3, h * 0.35, h * 0.3, HOT, 2.4, h * 2.4, h * 0.4); s.lamp(-h * 0.7, -h * 0.2, h * 0.2, PINK, 1.8, h * 1.8, h * 0.26);
            s.drift(['crystal_cluster', 'meshy_crystal_shards'], s.bend([-h, -h * 0.8], [h * 1.6, -h * 0.5], h * 0.4, 8), { size: [0.8, 2], gem: ['topaz', 'smoky', 'amethyst'], jit: 1.6 }); };
        /* 1. THE LAST STOP, over the rim to the north: a lamp, a bench, a machine that still sells, and the train that came in nose first */
        { const s = w.at(72, 33, 180); s.put('metro_car', -2, -9, { span: 17, face: 25, foot: 3, up: 5.4, pose: [-1.02, 0, 0.16], mid: 1.6, rect: false }); s.grime('scorch', -2, -4, 5);
          s.put('metro_bench', 1.6, 6, { face: 180 }); s.put('psx_vending_machine_1', 4.4, 6.4, { face: 180, h: 2.2 }); s.put('iron_lamp_post', -0.8, 6.6, { h: 4 }); s.put('metro_bin', 0, 7.6, {}); s.put('arcade_cabinet', 6, 6.6, { face: 190 }); s.put('home_old_wooden_dark_grandfather_clock', -3, 7.2, { h: 2.4, face: 170 });
          s.lamp(-0.8, 6.4, 3.6, AMBER, 2.6, 18, 2.6); s.lamp(4.4, 4.8, 1.6, TEAL, 1.6, 11, 0); s.lamp(-3, -5, 3, PINK, 2.0, 22, 4); s.drift(['meshy_crystal_shards', 'crystal_cluster'], s.ring(-2, -8, 9, 180, 380, 7), { size: [0.9, 2], gem: ['topaz', 'rose'], jit: 1.2 }); }
        /* 2. THE GLASS: blades that grew leaning into the pull */
        { const s = w.at(24, 24, 0); grove(s, 15); } { const s = w.at(22, 74, 0); grove(s, 13); } { const s = w.at(103, 34, 0); grove(s, 9); } { const s = w.at(38, 38, 0); grove(s, 9); }
        /* 3. THE LONG FALL, east: a parlour going up the sky one piece at a time, slowly */
        { const s = w.at(118, 24, 0), f = down(s); s.put('shag_rug', 0, 0, { h: 0.05, over: true }); s.put('home_floor_lamp_02', -2.6, 1.6, { h: 2 }); s.put('psx_sofa_4', 0, 2.6, { face: 180 }); s.lamp(-2.6, 1.6, 1.9, AMBER, 2.2, 15, 2);
          [['tube_tv', 0.4, -2.6, 1.3, 1.1, 0.2], ['jukebox', 3.4, -3.6, 2.4, 1.9, 0.4], ['egg_chair', 5.6, -1.2, 4.0, 1.6, -0.6], ['grand_piano', 6.4, 3.4, 6.2, 2.4, 0.7], ['lava_lamp_floor', 3.6, 6.8, 7.8, 1.9, 0.9], ['home_old_wooden_dark_grandfather_clock', -0.8, 8.0, 9.4, 2.6, 1.2], ['arcade_cabinet', -5.4, 6.4, 11.2, 2.1, -0.9], ['psx_sofa_4', -8, 2.2, 13, 1.3, 1.5], ['lone_door', -8.4, -3.4, 15, 2.6, 0.5], ['psx_vending_machine_1', -5.6, -8.2, 17, 2.3, -1.1], ['iron_lamp_post', -0.4, -10.8, 19, 4, 1.0]]
              .forEach((q, i) => s.put(q[0], q[1] * 1.15, q[2] * 1.15, { h: q[4], up: q[3], face: i * 47, pose: [q[5], 0, q[5] * 0.6], mid: q[4] / 2, over: true, noBlock: true, noSeat: true }));
          s.lamp(0, 0, 9, VIOLET, 2.4, 26, 3); s.drift(['crystal_cluster'], s.ring(0, 0, 11, 200, 400, 6), { size: [0.8, 1.7], gem: ['amethyst'], jit: 1 }); void f; }
        /* 4. THE SLEEPER, on the far side from the hole: the one thing here that is not falling */
        { const s = w.at(122, 72, 0); s.sink('sleeping_head', 0, 0, 0.5, { h: 12, face: down(s), foot: 6, noLight: true, tint: 0xb9b2c4 }); s.lamp(6, 11, 3, PINK, 1.2, 28, 5); s.lamp(-12, 4, 3, TEAL, 1.0, 24, 4); s.drift(CORAL.concat(BLOOM, BLOOM), s.ring(0, 0, 10.5, 0, 360, 26), { size: [1, 2.4], jit: 1.8 }); s.drift(SHROOM, [[-7, 6], [7.6, 5]], { size: [0.4, 0.9] }); glass(s, 19, -9, 8, down(s) + 90); glass(s, -21, 8, 7, down(s) + 90); }
        [[12, 8], [40, 8], [130, 40], [104, 8], [8, 90], [40, 88], [104, 92], [138, 56], [109, 61]].forEach((q, i) => { const s = w.at(q[0], q[1], i * 60); glass(s, 0, 0, 5 + (i % 3) * 1.5, down(s) + 90); s.drift(['meshy_crystal_shards', 'crystal_cluster'], s.ring(0, 0, 5, 20, 260, 4), { size: [0.8, 1.8], gem: ['topaz', 'smoky'], jit: 1 }); if (i % 2) s.lamp(1, 2, 1.6, HOT, 1.8, 14, 2.4); });
    },
};
module.exports = (P, env) => { const w = kit(P, env); WORLDS[w.id](w); if (w.errs.length) throw new Error('the wilds:\n  ' + w.errs.join('\n  ')); return w.count; };
