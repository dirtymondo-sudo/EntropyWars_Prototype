/* THE DUSK DISTRICTS (2026-12-28, the visual sweep, batch L; mondo: "modern AAA quality, but also going for that retro nostalgic ethereal dreamy
   psychadelic esoteric cult classic vibe"): what stands and hangs in Bayside's and Entertainment's empty courts and on their long bare walls.

   Runs on the FINISHED room (bake-disaster-city.js, right after the jazz club), so every number is a place as it is walked: metres, x east, z south.
   IT ONLY ADDS: a few loose pieces step aside (MOVES), nothing is dropped, no door, sign, story place or resident is touched.
   A COURT = one thing to walk to on its own paving (thin inlays laid on the ground, `hug`), flat, open to cross and to fight in.
   A WALL = depth at eye level: lit show cases with real props behind the glass, poster light boxes, awnings, tube light.
   THE COST: one arch row a court or wall, few tints a row (every tint is a draw), props the city already loads. New models: the four be_* only. */
'use strict';
const r3 = v => Math.round(v * 1000) / 1000;
const RY = { S: 0, W: 90, N: 180, E: 270 }, HEAD = { S: 180, W: 270, N: 0, E: 90 };                 // an arch part's turn, a prop's heading, for a wall that looks that way
const K = { marble: 'marble_light', tile: 'urban:TileGeneric1a', plaster: 'urban:PlasterWallPainted1a', metal: 'urban:MetalWallRibbed1a', wood: 'urban:WoodFlooring1a', truss: 'urban:MetalTruss1a' };
const T = { ink: 0x1d1b26, cream: 0xf3e6cf, coral: 0xff7f8e, teal: 0x2f9fa8, pink: 0xff4fb0, cyan: 0x38e8ff, amber: 0xffb648, violet: 0x9a5cff, red: 0xff3b4e, plum: 0x3a2350, brick: 0xb0483c };

/* [key, from x, z, to x, z, face]: the loose pieces that stood where a court's new middle goes */
const MOVES = [
    ['rowboat', 243.6, -8.75, 240.4, -14.6, 80], ['traffic_cone', 237.75, -13.125, 236.4, -13.6], ['traffic_cone', 237.75, -11.375, 236.4, -11.2],
    ['planter', 117.25, -211.75, 113.6, -211.6], ['planter', 120.75, -215.25, 121, -219],
    ['dumpster', 176.75, 33.25, 187.4, 34.4], ['garbage_bag', 174.9, 33.1, 185.4, 33.4],
    ['dumpster', 187.25, -134.75, 180.6, -135.2], ['garbage_bag', 185.4, -134.9, 182.6, -135.4], ['cardboard_boxes', 115.99, 33.25, 113.4, 41.1],
    ['home_old_wooden_dark_wall_clock', 182.33, -243.25, 182.33, -237.7], ['psx_shelf_mp_7', 187.313, -250.95, 195.55, -242.4, 270], ['psx_shelf_mp_7', 190.688, -250.95, 195.55, -250.6, 270]
];

module.exports = function (o) {
    const room = o.room, F = room.terrain.features, say = [], rows = [], props = [], blocks = [];
    MOVES.forEach(m => { let b = null, bd = 0.9; room.props.forEach(q => { if (q.key !== m[0]) return; const d = Math.hypot(q.x - m[1], q.z - m[2]); if (d < bd) { bd = d; b = q; } });
        if (!b) { say.push('no ' + m[0] + ' at ' + m[1] + ', ' + m[2]); return; } b.x = m[3]; b.z = m[4]; if (m[5] != null) b.face = m[5]; });

    /* ── the pieces ── */
    const row = (id, x, z, more) => { const R = Object.assign({ k: 'arch', id: 'dc:be-' + id, x, z, y: 0, rot: 0, parts: [] }, more); rows.push(R); return R; };
    const part = (R, x, y, z, q) => { q.p = [r3(x - R.x), r3(y), r3(z - R.z)]; if (!q.ry) delete q.ry; if (q.tint == null) q.tint = 0xffffff; R.parts.push(q); return q; };
    const prop = (key, x, z, face, q) => props.push(Object.assign({ key, x: r3(x), z: r3(z), face: face || 0, floor: true }, q));
    const glow = (x, y, z, color, intensity, dist) => prop('light_glow', x, z, 0, { y: r3(y), light: { color, intensity: r3(intensity * 1.6), dist: r3(dist * 1.25), y: 0 } });
    const block = (x, z, y, t, h) => blocks.push({ k: 'wall', absY: true, x0: r3(x - 0.05), z0: r3(z), x1: r3(x + 0.05), z1: r3(z), t, ghost: true, rail: false, block: true, h, y: r3(y + h), y0: y });
    const sign = (words, w, h, fg, bg, font, look, small) => `txt:${words}|${fg}|${bg || ''}|${(w / h).toFixed(2)}||${font}||${look}${small ? '|' + small : ''}`;
    const N0 = 'none.none.neon.0', BOX = 'screen.alu.vinyl.0';
    /* a wall that looks `f` along its line `c`, its foot at y0: everything is said as (u along the wall, y over the foot, how far out) */
    const wall = (R, f, c, y0) => {
        const sg = (f === 'S' || f === 'E') ? 1 : -1, ax = f === 'S' || f === 'N', at = (u, out) => ax ? [u, c + sg * out] : [c + sg * out, u];
        const W = { at,
            box: (u, y, w, h, d, q, out) => { const p = at(u, (out || 0) + d / 2); part(R, p[0], y0 + y, p[1], Object.assign({ s: 'box', size: [r3(w), r3(h), d], ry: RY[f] }, q)); return W; },
            quad: (u, y, w, h, out, q) => { const p = at(u, out); part(R, p[0], y0 + y, p[1], Object.assign({ s: 'quad', size: [r3(w), r3(h)], ry: RY[f] }, q)); return W; },
            /* a lit tube along the wall, or up it */
            tube: (u0, u1, y, tint, out) => W.box((u0 + u1) / 2, y, Math.abs(u1 - u0), 0.07, 0.07, { tint, glow: 1 }, out || 0.12),
            post: (u, y, h, tint, out) => W.box(u, y, 0.07, h, 0.07, { tint, glow: 1 }, out || 0.12),
            /* words in tube light on a dark back plate */
            neon: (words, u, y, w, h, fg, font, out) => { W.box(u, y - 0.12, w + 0.4, h + 0.24, 0.06, { key: K.metal, tint: T.ink }, (out || 0.08) - 0.04); return W.quad(u, y, w, h, (out || 0.08) + 0.07, { key: sign(words, w, h, fg, '', font, N0), uv: 'fit', kind: 'over', glow: 1 }); },
            /* a poster light box: a deep metal case, its lit face */
            poster: (words, u, y, w, h, fg, bg, font, art) => { const look = BOX; W.box(u, y - 0.09, w + 0.18, h + 0.18, 0.16, { key: K.metal, tint: T.ink });
                /* its picture: a lit plate over the words, one plain figure in tube colours (a sinking sun, a door in a door, a skyline, a moon, a stair) */
                if (art) { const H = h, ah = h * 0.56; h = H - ah; const y1 = y + h + 0.02, H1 = ah - 0.06, bar = (x, yy, bw, bh, tint, z) => W.quad(u + (f === 'S' || f === 'W' ? 1 : -1) * x, y1 + yy, bw, bh, z || 0.2, { tint, glow: 1 });
                    W.quad(u, y1, w, ah - 0.02, 0.185, { key: K.plaster, tint: T.plum, glow: 0.6 });
                    if (art === 'sun' || art === 'moon') for (let i = 0; i < 7; i++) { const rr = Math.min(H1 * 0.86, w * 0.45), yy = rr * (i + 0.15) / 7, bw = 2 * Math.sqrt(rr * rr - yy * yy); bar(art === 'moon' ? w * 0.12 : 0, yy + 0.04, art === 'moon' ? bw * 0.62 : bw, rr / 7 * (0.45 + i * 0.07), i < 3 ? T.pink : T.amber); }
                    if (art === 'door') for (let i = 0; i < 4; i++) bar(0, 0.03, H1 * (0.95 - i * 0.22), H1 * (0.96 - i * 0.2), [T.cyan, T.violet, T.pink, T.amber][i], 0.19 + i * 0.025);
                    if (art === 'city') for (let i = 0; i < 9; i++) bar(w * (i - 4) / 9.6, 0, w / 11, H1 * (0.3 + 0.62 * Math.abs(Math.sin(i * 1.9 + 0.7))), [T.cyan, T.pink, T.violet][i % 3]);
                    if (art === 'stair') for (let i = 0; i < 6; i++) bar(w * (i - 2.5) / 6.6, 0, w / 7.4, H1 * (0.15 + i * 0.15), i % 2 ? T.amber : T.pink); } return W.quad(u, y, w, h, 0.18, { key: sign(words, w, h, fg, bg, font, look || BOX), uv: 'fit', kind: 'over', glow: 0.75 }); },
            awning: (u0, u1, y, dep, a, b) => { const L = u1 - u0, n = Math.max(3, Math.round(L / 0.7) | 1); for (let i = 0; i < n; i++) { const p = at(u0 + L * (i + 0.5) / n, dep / 2); part(R, p[0], y0 + y, p[1], { s: 'roof', form: 'shed', size: [r3(L / n), r3(dep * 0.4), dep], ry: RY[f], key: K.plaster, tint: i % 2 ? b : a, ds: true }); }
                return W.box((u0 + u1) / 2, y - 0.18, L, 0.2, 0.04, { key: K.plaster, tint: a }, dep - 0.03); },
            /* THE SHOW CASE: a metal foot, a lit back, a hood with a tube under its lip, glass, and real things inside: [key, along, height off the shelf, {h | span}, turn] */
            vitrine: (u, w, h, back, tube, things) => { const D = 0.95;
                W.box(u, 0, w, 0.55, D, { key: K.metal, tint: T.ink }).box(u, h, w + 0.16, 0.3, D + 0.12, { key: K.metal, tint: T.ink }).box(u - w / 2 + 0.05, 0.55, 0.1, h - 0.55, D, { key: K.metal, tint: T.ink }).box(u + w / 2 - 0.05, 0.55, 0.1, h - 0.55, D, { key: K.metal, tint: T.ink });
                W.quad(u, 0.55, w - 0.2, h - 0.55, 0.2, { key: K.plaster, tint: back, glow: 1 }).quad(u, 0.55, w - 0.2, h - 0.55, D - 0.03, { kind: 'clear', tint: 0xbfe8ff });
                W.tube(u - w / 2, u + w / 2, h + 0.1, tube, D + 0.13);
                (things || []).forEach(t => { const p = at(u + t[1], D * 0.56); prop(t[0], p[0], p[1], (HEAD[f] + (t[4] || 0)) % 360, Object.assign({ y: r3(y0 + 0.56 + t[2]) }, t[3])); });
                const g = at(u, D * 0.6); glow(g[0], y0 + h - 0.35, g[1], tube, 0.8, 5); return W; },
            /* a wall lamp: a bracket, a globe, its light */
            lamp: (u, y, tint, strong) => { const p = at(u, 0.42); W.box(u, y + 0.02, 0.07, 0.07, 0.42, { key: K.metal, tint: T.ink }); part(R, p[0], y0 + y - 0.24, p[1], { s: 'cyl', r: 0.15, h: 0.3, seg: 8, tint, glow: 1 }); const g = at(u, 0.9); glow(g[0], y0 + y - 0.1, g[1], tint, strong || 1.1, 8); return W; }
        };
        return W;
    };
    /* THE WAVE PAVING (the seafront's black and coral waves): ribbons laid on the ground over a pale floor, x0..x1, z0..z1 */
    const waves = (id, x0, z0, x1, z1, col, along) => {
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = row(id, cx, cz, { hug: true }), LX = along ? z1 - z0 : x1 - x0, LZ = along ? x1 - x0 : z1 - z0, seg = Math.max(8, Math.round(LX / 0.7)), pitch = 1.75, n = Math.floor((LZ - 0.9) / pitch), A = 0.36, per = 4.2, d = LX / seg;
        delete R.y; const xy = (a, b) => along ? [r3(b), r3(a)] : [r3(a), r3(b)];
        { const na = Math.ceil(LX / 3.5), nb = Math.ceil(LZ / 3.5), wa = LX / na, wb = LZ / nb, st = xy(0, wb), sz = xy(wa, wb); for (let i = 0; i < na; i++) { const p = xy(-LX / 2 + (i + 0.5) * wa, -LZ / 2 + wb / 2); R.parts.push({ s: 'quad', flat: true, p: [p[0], 0.055, p[1]], size: sz, key: K.marble, tint: T.cream, uv: [1.75, 1.75], n: nb, step: [st[0], 0, st[1]] }); } }
        const y = a => A * Math.sin(a / per * Math.PI * 2);
        for (let i = 0; i < seg; i++) { const a = -LX / 2 + i * d, b = a + d, P = (w, off, tint) => { const st = xy(0, pitch * (w.k || 1)), p0 = xy(0, -LZ / 2 + 0.72 + off); R.parts.push({ s: 'poly', p: [p0[0], 0.095, p0[1]], pts: [xy(a, y(a) - w.t), xy(b, y(b) - w.t), xy(b, y(b) + w.t), xy(a, y(a) + w.t)], h: 0.012, key: K.tile, tint, uv: [1.2, 1.2], n: w.n, step: [st[0], 0, st[1]] }); };
            P({ t: 0.36, k: 2, n: Math.ceil(n / 2) }, 0, T.ink); if (n > 1) P({ t: 0.36, k: 2, n: Math.floor(n / 2) }, pitch, col); }
        return R;
    };
    /* THE SUNBURST PAVING (the show streets): a round floor of rays, two rings, bulbs on its rim when lit */
    const burst = (id, x, z, rad, a, b, rays, rim) => { const R = row(id, x, z, { hug: true }); delete R.y; const n = rays * 2, st = Math.PI * 2 / n, pt = (r, t) => [r3(Math.cos(t) * r), r3(Math.sin(t) * r)];
        for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const r0 = s ? rad * 0.55 : rad * 0.16, r1 = s ? rad * 0.94 : rad * 0.55; R.parts.push({ s: 'poly', p: [0, 0.055, 0], pts: [pt(r0, i * st), pt(r1, i * st), pt(r1, (i + 1) * st), pt(r0, (i + 1) * st)], h: 0.01, key: K.marble, tint: (i + s) % 2 ? a : b, uv: [1.4, 1.4] }); }
        R.parts.push({ s: 'cyl', p: [0, 0.055, 0], r: r3(rad * 0.16), h: 0.012, seg: 20, key: K.marble, tint: a });
        for (let i = 0; i < n; i++) R.parts.push({ s: 'poly', p: [0, 0.055, 0], pts: [pt(rad * 0.94, i * st), pt(rad, i * st), pt(rad, (i + 1) * st), pt(rad * 0.94, (i + 1) * st)], h: 0.014, key: K.marble, tint: T.ink });
        if (rim) for (let i = 0; i < n; i += 2) { const p = pt(rad * 0.97, (i + 0.5) * st); R.parts.push({ s: 'cyl', p: [p[0], 0.07, p[1]], r: 0.07, h: 0.03, seg: 6, tint: rim, glow: 1 }); }
        return R; };
    /* four poles and the bulb strings between them */
    const strings = (R, x0, z0, x1, z1, y, h, tint) => { [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(p => { part(R, p[0], y, p[1], { s: 'cyl', r: 0.07, h, seg: 6, key: K.metal, tint: T.ink }); part(R, p[0], y + h, p[1], { s: 'cyl', r: 0.14, h: 0.2, seg: 8, tint, glow: 1 }); block(p[0], p[1], y, 0.2, h); });
        /* a sagging wire in short straight lengths (a box sheared along its run), a bulb at every joint */
        const run = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(6, Math.round(L / 0.85)), alongX = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), sag = Math.min(0.9, L * 0.07), hy = t => y + h - 0.1 - sag * 4 * t * (1 - t);
            for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, h0 = hy(i / n), h1 = hy((i + 1) / n), X = a[0] + (b[0] - a[0]) * t, Z = a[1] + (b[1] - a[1]) * t; part(R, X, h0, Z, { s: 'box', size: [0.03, 0.03, r3(L / n)], ry: alongX ? 270 : 0, shear: [r3(h1 - h0), r3(L / n)], key: K.metal, tint: T.ink });
                if (i) part(R, a[0] + (b[0] - a[0]) * i / n, h0 - 0.17, a[1] + (b[1] - a[1]) * i / n, { s: 'cyl', r: 0.05, r2: 0.085, h: 0.16, seg: 6, tint, glow: 1 }); } };
        run([x0, z0], [x1, z0]); run([x0, z1], [x1, z1]); run([x0, z0], [x0, z1]); run([x1, z0], [x1, z1]); };

    /* ═══ BAYSIDE ═══ */
    /* The head court (the east end of the street market): a marble giant asleep on the waves */
    waves('b-head', 144.6, 25.2, 153.4, 34.3, T.coral);
    prop('be_head', 149.4, 30, 200, { y: 1.6 }); block(149.4, 30, 1.75, 3.2, 2.6); glow(149.2, 2.6, 33.4, T.pink, 1.6, 10); glow(151.8, 2.4, 27.2, T.cyan, 1.2, 9);
    prop('flamingo', 146.2, 27.4, 130); prop('flamingo', 145.7, 28.6, 60, { h: 1.05 }); prop('agave', 147.9, 35.9, 0, { h: 0.9 }); prop('tropical_bush', 149.7, 37.7, 40, { h: 1.1 }); 
    /* The hotel's side court */
    waves('b-hotel', 144.8, -17, 153.2, -8.4, T.teal);
    prop('fl_beach_lounger', 146.6, -13.4, 60); prop('fl_beach_lounger', 146.6, -10.8, 60); prop('patio_umbrella', 148.6, -12.1, 0); prop('fl_pool_float_flamingo', 150.8, -15.2, 210); glow(149, 6.8, -12, T.amber, 1, 9);
    /* The west end of the market: tables under bulbs, by the taco stand */
    { waves('b-taco', 112.8, 28.8, 121.6, 39.6, T.amber); const R = row('b-taco:poles', 117, 34); strings(R, 113.4, 29.4, 121, 39, 1.72, 3.5, T.amber);
      [[115.4, 32.2, 0], [118.8, 32.2, 0], [115.4, 36.4, 0], [118.8, 36.4, 0]].forEach(t => prop('picnic_table', t[0], t[1], t[2])); glow(117.2, 4.4, 34.2, T.amber, 1.5, 11); }
    /* The marina: the great shell on the south deck, the lookout on the north */
    waves('b-marina', 239.2, -16.6, 248, -1.2, T.teal, true);
    prop('be_conch', 243.7, -8.6, 95, { y: 1.6 }); block(243.7, -8.6, 1.75, 1.7, 3); glow(241.4, 2.6, -7.2, T.pink, 1.7, 10); glow(246, 2.6, -10.6, T.cyan, 1.3, 9);
    prop('stone_urn', 246.9, -3.4, 0); prop('stone_urn', 240.4, -3.4, 60); prop('iron_garden_bench', 243.4, -15.6, 180);
    waves('b-lookout', 239.2, -33.6, 246.2, -25, T.coral, true);
    prop('fl_beach_lounger', 244.6, -31.6, 80); prop('fl_beach_lounger', 244.6, -29.4, 80); prop('patio_umbrella', 243, -30.5, 0); prop('flamingo', 240.6, -26.4, 120); glow(243, 3.6, -29.4, T.amber, 1, 9);
    /* The cinema, its long south side: what is on, between the piers; its blind east wall: the sun going down in tube light */
    { const R = row('b-cinema', 217, -10.5), W = wall(R, 'S', -10.5, 3.5);
      W.poster('DOUBLE FEATURE · ~seats sold once', 206.9, 1.5, 3.4, 2.1, '#fff4d8', '#c2185b', 'shrik', 'moon').poster('MIDNIGHT MATINEE · ~bring the other you', 213.3, 1.5, 2.9, 2.1, '#ffe14a', '#2a1a5e', 'limelight', 'door').poster('THE END · ~part four', 218.6, 1.5, 1.9, 2.5, '#7fffe0', '#101820', 'fasc', 'stair').poster('LATE SHOW · ~no refunds, no sunrise', 223.6, 1.5, 3.6, 2.1, '#2a1030', '#ff8fb0', 'faster', 'city').poster('COMING SOON · ~it saw you first', 228.6, 1.5, 3, 2.1, '#fff0c0', '#0e5a6a', 'monoton', 'sun');
      [T.pink, T.cyan].forEach((c, i) => W.tube(203.2, 230.8, 5.2 + i * 0.32, c)); W.awning(215, 217, 2.5, 1.1, T.coral, T.cream); W.neon('RESTLESS NIGHTS', 217, 6.3, 9, 1.3, '#ff6ac0', 'yellow', 0.2); W.lamp(210.6, 4.4, T.amber); W.lamp(225.9, 4.4, T.amber); glow(207, 5.2, -8.6, T.pink, 1.4, 10); glow(228.4, 5.2, -8.6, T.cyan, 1.2, 10);
      const Q = row('b-sunset', 231, -21), E = wall(Q, 'E', 231, 3.5), n = 9, rad = 3.3;
      for (let i = 0; i < n; i++) { const y = rad * (i + 0.25) / n, w = 2 * Math.sqrt(Math.max(0, rad * rad - y * y)), th = 0.1 + i * 0.022; E.box(-28.4, 3.4 + y, w, th, 0.07, { tint: i < 3 ? T.violet : i < 6 ? T.pink : T.amber, glow: 1 }, 0.1); }
      E.tube(-33.6, -11.2, 3.2, T.cyan); E.tube(-33.6, -11.2, 2.8, T.violet); for (let i = 0; i < 9; i++) E.box(-28.4 + (i - 4) * 1.15 * 1, 1.35, 0.06, 1.35, 0.06, { tint: T.violet, glow: 1 }, 0.1);
      E.poster('THE AFTERSHOCK · ~four screens and one that watches', -17.6, 1.5, 4.6, 2.2, '#ffe9b8', '#5a1040', 'righteous', 'moon'); E.awning(-23.9, -21.6, 2.5, 1.1, T.coral, T.cream); glow(233.4, 6.4, -28.4, T.pink, 1.8, 12); glow(233, 5, -17.6, T.amber, 1.1, 8); }
    /* The food hall's back yard: hatches, striped cloth, tables under bulbs */
    { const R = row('b-foodhall', 175, 33), W = wall(R, 'S', 31.5, 0);
      [[173.4, T.coral], [176.9, T.teal], [180.4, T.amber]].forEach((q, i) => { W.box(q[0], 0.95, 2.5, 0.1, 0.75, { key: K.marble, tint: T.cream }).quad(q[0], 1.1, 2.4, 1.35, 0.1, { key: K.plaster, tint: 0xffd9a0, glow: 0.7 }).awning(q[0] - 1.45, q[0] + 1.45, 2.6, 1.3, q[1], T.cream); const p = W.at(q[0], 0.55); prop(['cash_register', 'coffee_mug', 'potted_plant'][i], p[0] - 0.6, p[1], 180, { y: 1.06 }); });
      W.neon('EAT', 173.4, 3.9, 2.6, 1.2, '#ff5a6a', 'monoton', 0.62).neon('something', 176.9, 4, 3, 0.95, '#ffd27a', 'pacifico', 0.62).neon('ELSE', 180.4, 3.9, 2.8, 1.2, '#59f0ff', 'monoton', 0.62);
      strings(R, 164.2, 33.6, 184, 38.4, 0, 3.6, T.amber); [[166.4, 35.4], [170, 36.8], [173.8, 35.4], [177.6, 36.8], [181.4, 35.4]].forEach((t, i) => prop('picnic_table', t[0], t[1], i % 2 ? 8 : 352)); glow(168.6, 3, 36, T.amber, 1.4, 10); glow(179.4, 3, 36, T.amber, 1.4, 10); glow(176.9, 3.4, 33.4, T.pink, 1.1, 8); }
    /* The boat shop's lane side: boards in a lit case, round tube light */
    { const R = row('b-boatshop', 196, -12), W = wall(R, 'E', 196, 3.5); W.vitrine(-16.1, 2.3, 3.1, 0xffa8c8, T.cyan, [['surfboard_long', -0.62, 0, { h: 2.2 }], ['surfboard_long', 0.05, 0, { h: 2.3 }, 180], ['surfboard_long', 0.7, 0, { h: 2.1 }]]); W.neon('WET SEASON', -12.2, 4.4, 5, 0.85, '#4ff0ff', 'dafoe'); W.lamp(-8.2, 3, T.amber); }

    /* ═══ ENTERTAINMENT ═══ */
    /* The casino's court: the thrown die */
    burst('e-casino', 117, -214.9, 3.9, 0xc22a3c, T.cream, 12, T.amber);
    prop('be_die', 117, -214.9, 150, { y: 12.24 }); block(117, -214.9, 12.25, 2.5, 2.5); glow(119.6, 13.4, -212.6, T.red, 1.6, 10); glow(114.4, 13.4, -217, T.amber, 1.2, 9);
    { const R = row('e-casino:wall', 117, -220.5), W = wall(R, 'S', -220.5, 12.25);
      W.poster('LOOSE SLOTS · ~tight exits', 117.3, 1.2, 1.8, 2.3, '#ffe14a', '#a01028', 'fasc', 'door').poster('THE HOUSE REMEMBERS', 119.95, 1.2, 1.8, 2.3, '#1b1022', '#ffb648', 'limelight', 'stair'); W.tube(112.3, 122.2, 4.3, T.red, 0.24); W.tube(112.3, 122.2, 4.6, T.amber, 0.24); W.poster('SORRY, WINNERS · ~use the other door', 114.55, 1.2, 1.8, 2.3, '#fff0d8', '#1f4a6a', 'poiret', 'city'); W.lamp(118.6, 3.9, T.amber); }
    /* The tape shop's court: a tower of televisions, all on, none of them on the same night */
    burst('e-tapes', 150.3, -220.5, 3.5, 0x6a3fa0, 0xf0b8d8, 14, T.pink);
    { const R = row('e-tapes:tower', 150.3, -220.5), y = 12.25; part(R, 150.3, y, -220.5, { s: 'cyl', r: 1.35, h: 0.4, seg: 8, key: K.marble, tint: T.ink }); part(R, 150.3, y + 0.4, -220.5, { s: 'box', size: [1.1, 2.66, 1.1], key: K.metal, tint: T.ink });
      /* what is on: colour bars, never the same card twice running */
      const BARS = [T.pink, T.cyan, T.amber, T.violet], screen = (a, d, y1, k, q) => { const ry = (a + 180) % 360, t = a * Math.PI / 180, c = Math.cos(ry * Math.PI / 180), n = Math.sin(ry * Math.PI / 180);
          for (let i = 0; i < 4; i++) { const lx = (-0.3 + i * 0.13) * k; part(R, 150.3 + Math.sin(t) * d + lx * c, y1, -220.5 - Math.cos(t) * d + lx * n, { s: 'quad', size: [r3(0.13 * k), r3((q % 3 === 1 ? 0.2 + i * 0.07 : 0.42) * k)], ry: r3(ry), tint: BARS[(i + q) % 4], glow: 1 }); } };
      for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 4; i++) { const a = i * 90 + (lv % 2) * 6 - 3, t = a * Math.PI / 180, d = 0.72; prop('tube_tv', 150.3 + Math.sin(t) * d, -220.5 - Math.cos(t) * d, a, { y: r3(y + 0.42 + lv * 0.66), h: 0.64 }); screen(a, d + 0.385, y + 0.42 + lv * 0.66 + 0.13, 1, lv + i); }
      prop('tube_tv', 150.3, -220.5, 200, { y: r3(y + 3.06), h: 0.8 }); screen(200, 0.49, y + 3.06 + 0.16, 1.25, 2); block(150.3, -220.5, y, 2.2, 3.4);
      [[152.8, -218.6, T.cyan], [148.2, -218.4, T.pink], [150.6, -223.2, T.violet]].forEach(g => glow(g[0], y + 1.5, g[1], g[2], 1.4, 9)); }
    /* The cabaret's back yard: a dance floor nobody closed */
    burst('e-cabaret', 188, -131.2, 4.2, 0x7c1f3c, 0xf0c8a8, 12, T.pink);
    { const R = row('e-cabaret:frame', 188, -131.2), y = 8.75, a = 3.5, H = 4.4;
      [[-a, 0], [a, 0]].forEach(p => { part(R, 188 + p[0], y, -131.2, { s: 'box', size: [0.42, H, 0.42], key: K.truss, tint: 0xb8b8c8, uv: [0.42, 0.42] }); part(R, 188 + p[0], y, -131.2, { s: 'box', size: [0.8, 0.12, 0.8], key: K.metal, tint: T.ink }); block(188 + p[0], -131.2, y, 0.6, H); });
      part(R, 188, y + H, -131.2, { s: 'box', size: [a * 2 + 0.42, 0.42, 0.42], key: K.truss, tint: 0xb8b8c8, uv: [0.42, 0.42], under: true }); [[-0.24, T.pink], [0.24, T.cyan]].forEach(q => part(R, 188, y + H + 0.44, -131.2 + q[0], { s: 'box', size: [a * 2 + 0.4, 0.07, 0.07], tint: q[1], glow: 1 }));
      prop('mirror_ball', 188, -131.2, 0, { y: y + H - 1.62, h: 1.6 }); [[185.6, -129.6, T.pink], [190.4, -129.6, T.cyan], [188, -133.6, T.violet]].forEach(g => glow(g[0], y + 2.8, g[1], g[2], 1.6, 9));
      prop('curved_couch', 192.9, -131.4, 270); prop('curved_couch', 183.2, -131.4, 90); [[186.2, -127.9], [189.8, -127.9]].forEach(p => prop('rope_stanchion', p[0], p[1], 0));
      const W = wall(row('e-cabaret:wall', 187, -136.5), 'S', -136.5, y); W.neon('ONE MORE NUMBER', 188.7, 4.6, 7, 1, '#ff5aa8', 'yellow').awning(189.1, 191.4, 2.55, 1.2, T.cream, T.coral).poster('TONIGHT · ~the same show, sadder', 184.6, 1.1, 2.6, 2.2, '#ffe0b0', '#6a1030', 'paris', 'sun').vitrine(194, 2.6, 2.9, 0xff9a70, T.pink, [['costume_rack', 0, 0, { h: 1.7 }]]); W.tube(178.8, 195.8, 4, T.amber); W.lamp(192.2, 3.4, T.amber); }
    /* The crew stairs: the atomic star over the boulevard */
    burst('e-star', 230.4, -121.2, 1.95, T.teal, T.cream, 10); prop('be_googie', 230.4, -121.2, 20, { y: 6.98 }); block(230.4, -121.2, 7, 2, 3); glow(232.6, 9.6, -119.4, T.amber, 1.7, 11); glow(228, 8, -119.6, T.cyan, 1.1, 8);
    /* The kitchen lane's south yard: noodles outdoors */
    { const R = row('e-kitchen', 187, -88.6); waves('e-kitchen:floor', 179.4, -90.4, 195.2, -86.6, T.coral); strings(R, 180, -90.2, 194.6, -86.8, 7, 3.5, T.red); [[182.8, -88.6], [187.2, -88.6], [191.6, -88.6]].forEach(t => prop('picnic_table', t[0], t[1], 0)); [181.6, 185, 189.4, 193].forEach((x, i) => prop('paper_lantern', x, -90.2 + (i % 2) * 3.4, 0, { y: 9 })); glow(184.8, 9.4, -88.6, T.red, 1.4, 9); glow(190.6, 9.4, -88.6, T.amber, 1.3, 9); }
    /* The concert hall's two lanes: the sound drawn on the wall in tube light */
    [['W', 203, 'e-hall-w'], ['E', 231, 'e-hall-e']].forEach((q, s) => { const R = row(q[2], q[1], -231), W = wall(R, q[0], q[1], 12.25), n = 34;
      for (let i = 0; i < n; i++) { const u = -244 + 26 * i / (n - 1); if (s && u > -235 && u < -227) continue; const h = 0.35 + 1.5 * Math.abs(Math.sin(i * 0.62 + s) * Math.cos(i * 0.23)); W.box(u, 6.6 - h / 2, 0.14, h, 0.07, { tint: i % 12 < 4 ? T.cyan : i % 12 < 8 ? T.violet : T.pink, glow: 1 }, 0.34); }
      if (!s) W.neon('FEEDBACK', -231, 0.98 + 7, 8, 1.4, '#7ff0ff', 'tilt'); W.poster(s ? 'SOLD OUT · ~of water' : 'LOUD · ~doors 8, ears 9', -241.6, 1.0, 2.2, 1.15, s ? '#ffffff' : '#141018', s ? '#5a2ab0' : '#ffd21f', s ? 'dela' : 'audio').poster(s ? 'ALL AGES · ~at once' : 'ENCORE · ~whether you like it or not', -220.4, 1.0, 2.2, 1.15, '#fff4e0', s ? '#0e6a72' : '#b01850', s ? 'knewave' : 'bungee');
      [-238, -225].forEach((u, i) => { const p = W.at(u, 1.6); glow(p[0], 17.4, p[1], i ? T.pink : T.cyan, 1.5, 11); }); });
    /* The Punchline's two sides */
    { const R = row('e-comedy-e', 189, -189), W = wall(R, 'E', 189, 10.5); [['HA', -200, 4.4, 2.4, 1.7, '#ffe14a'], ['ha', -197.6, 3.8, 1.8, 1.2, '#ff6ab0'], ['HA', -195, 4.8, 3, 2.1, '#59f0ff']].forEach(q => W.neon(q[0], q[1], q[2], q[3], q[4], q[5], 'shrik')); W.poster('OPEN MIC · ~closed bar', -199.4, 1.3, 2.6, 1.9, '#201020', '#ffb02e', 'oleo', 'moon').vitrine(-181, 3.6, 3, 0x9a7cff, T.pink, [['tube_tv', -1.1, 0, { h: 0.8 }], ['marble_bust', 0, 0, { h: 1.7 }], ['tube_tv', 1.1, 0, { h: 0.8 }], ['tube_tv', 1.1, 0.82, { h: 0.7 }]]); W.tube(-184, -175.4, 3.9, T.pink); W.lamp(-186.2, 3.2, T.amber); W.lamp(-176.6, 3.2, T.amber);
      const Q = row('e-comedy-w', 161, -188), V = wall(Q, 'W', 161, 10.5); V.poster('NO HECKLERS · ~after midnight they win', -200.4, 1.3, 3, 1.9, '#fff0d0', '#7a1f5a', 'lobster', 'door').poster('TWO DRINK MINIMUM · ~one laugh maximum', -188, 1.3, 2.6, 1.9, '#1a1420', '#f2c12e', 'alfa', 'stair').poster('LAST LAUGHS · ~collected nightly', -182, 1.3, 2.6, 1.9, '#ffe6f0', '#2a6a5a', 'macondo', 'city').lamp(-185, 3.4, T.amber).lamp(-178, 3.4, T.pink).neon('exit laughing', -199.6, 4.2, 4.6, 0.95, '#ffcf5a', 'pacifico').lamp(-197.6, 3.2, T.pink); }
    /* The workshop's two sides */
    { const R = row('e-shop-w', 203, -147), W = wall(R, 'W', 203, 8.75); W.poster('BUILT HERE · ~torn down there', -157.6, 1.4, 3.2, 2, '#1a1a1e', '#f0a030', 'staat', 'sun').neon('SCENERY', -157, 4.4, 4.6, 0.95, '#ffb648', 'righteous').lamp(-154, 3.4, T.amber).lamp(-134, 3.4, T.amber); glow(200.9, 11.4, -140, T.amber, 1.2, 9); glow(200.9, 11.4, -148, T.pink, 1, 8);
      const Q = row('e-shop-e', 231, -147), V = wall(Q, 'E', 231, 8.75); V.vitrine(-157.6, 4.2, 3, 0x59c8d8, T.amber, [['marble_bust', -1.4, 0, { h: 1.6 }], ['surfboard_long', -0.4, 0, { h: 2.1 }], ['stone_urn', 0.6, 0, { h: 1 }], ['tube_tv', 1.5, 0, { h: 0.9 }]]).neon('make believe', -157.6, 3.75, 4.4, 0.95, '#ff8ad0', 'dafoe').poster('THIS WALL IS A DOOR IN SCENE NINE', -147.4, 1.4, 2.8, 2, '#f4ead6', '#1f5a5a', 'federo', 'moon').poster('QUIET · ~we are pretending', -138.6, 1.4, 3, 1.9, '#ffffff', '#b8202e', 'poiret', 'door'); V.lamp(-145.6, 3.4, T.amber); V.lamp(-136, 3.4, T.pink); }
    /* The film stage's lane side: one-sheets in lit frames */
    { const R = row('e-film', 245, -189), W = wall(R, 'W', 245, 8.75); [['STATIC BRIDE', '#ffe9f4', '#7a2a9a', 'limelight', '~she tunes in'], ['THE TALL HOUR', '#0f1a20', '#6fe0d0', 'gravitas', '~it is behind the clock'], ['MOTEL ON THE MOON', '#ffd24a', '#1a2a6a', 'righteous', '~checkout is never'], ['GUESTS OF THE FOG', '#fff', '#c83a4a', 'fell', '~they brought luggage']].forEach((q, i) => W.poster(q[0] + ' · ' + q[4], -194.4 + i * 3.5, 1.15, 2.3, 3, q[1] === '#fff' ? '#ffffff' : q[1], q[2], q[3], ['door', 'sun', 'moon', 'city'][i]));
      W.tube(-196, -181.6, 4.6, T.pink); W.tube(-196, -181.6, 4.9, T.cyan); [-192.6, -185.6].forEach(u => W.lamp(u, 5.4, T.amber, 1.4)); W.awning(-198.1, -195.95, 2.5, 1.1, T.plum, T.cream); }
    /* Smoke & Mirrors, the magic shop's lane side */
    { const R = row('e-magic', 161, -159), W = wall(R, 'W', 161, 8.75); W.neon('now you see it', -154.4, 3.5, 5, 0.95, '#c08aff', 'yellow').vitrine(-155.2, 3.2, 2.8, 0xb070ff, T.violet, [['marble_bust', -0.9, 0, { h: 1.5 }], ['mirror_ball', 0.2, 0.6, { h: 0.9 }], ['tube_tv', 1, 0, { h: 0.8 }]]).lamp(-151.2, 3.1, T.violet); }

    /* ═══ CENTRAL MISCASTING, the hall itself: it was a bare chequered floor. Racks in rows to walk between, booths along the back, a mirror ball ═══ */
    { const y = 12.27, R = row('e-costume', 189, -243);
      [[185.4, -241.6], [185.4, -244.9], [189.2, -241.6], [189.2, -244.9]].forEach((p, i) => { prop('costume_rack', p[0], p[1], i % 2 ? 180 : 0, { y }); prop('costume_rack', p[0], p[1] + 0.95, i % 2 ? 0 : 180, { y }); });
      [184.2, 186.6, 189, 191.4].forEach((x, i) => { part(R, x - 1.15, y, -250.8, { s: 'box', size: [0.08, 2.3, 1.9], key: K.metal, tint: T.ink }); if (i === 3) part(R, x + 1.15, y, -250.8, { s: 'box', size: [0.08, 2.3, 1.9], key: K.metal, tint: T.ink }); part(R, x, y + 2.2, -249.85, { s: 'box', size: [2.3, 0.1, 0.1], key: K.metal, tint: T.ink });
          for (let k = 0; k < 5; k++) part(R, x - 1.02 + k * 0.2 * (i % 2 ? 1 : 1.9), y + 0.08, -249.84 + (k % 2) * 0.07, { s: 'box', size: [i % 2 ? 0.21 : 0.39, 2.12, 0.05], key: K.plaster, tint: i % 2 ? 0x2f8f98 : 0xb82a50 }); glow(x, y + 1.9, -250.6, i % 2 ? T.cyan : T.pink, 0.7, 4); });
      prop('makeup_vanity', 194.9, -245.6, 270, { y }); prop('makeup_vanity', 194.9, -248, 270, { y }); prop('privacy_screen', 192.2, -236.6, 20, { y }); prop('chesterfield_sofa', 187.4, -238.4, 0, { y, span: 2 }); prop('marble_bust', 183, -236.3, 130, { y }); prop('marble_bust', 183.2, -243.4, 90, { y });
      { const V = wall(R, 'E', 182.12, y); V.neon('be somebody else', -243.2, 2.42, 3.8, 0.62, '#ff8ad0', 'yellow', 0.16); V.lamp(-240.6, 2.7, T.amber); V.lamp(-245.6, 2.7, T.amber); const U = wall(R, 'W', 195.88, y); U.poster('CASTING TODAY · ~bring a face', -237, 1.2, 2, 2.3, '#fff0d8', '#7a1f4a', 'limelight', 'door').poster('NO SMALL PARTS · ~small wages', -239.9 - 4.2, 1.6, 2, 2.3, '#20142a', '#6fe0d0', 'righteous', 'sun'); }
      prop('mirror_ball', 187.3, -243.2, 0, { y: y + 2.55, h: 1 }); glow(187.3, y + 2.4, -246.6, T.pink, 1.3, 9); glow(187.3, y + 2.4, -240, T.amber, 1.3, 9); }

    rows.concat(blocks).forEach(f => F.push(f)); props.forEach(p => room.props.push(p));
    return { tally: { rows: rows.length, parts: rows.reduce((a, r) => a + r.parts.length, 0), props: props.length, blocks: blocks.length, moved: MOVES.length - say.length }, say };
};
