/* THE ASTRAL REALM, REBUILT (2026-12-24, area 19 of the story area brief): every island is one big thing you walk into. Run by bake-astral.js after the
   district files, in their home frame: it takes the small pieces that a big one replaces away, stands the big ones, and turns the ground.
   Nothing here moves a walk, a height, a door, a way, a person or a find. A solid piece fills whole 3.5 m squares. */
'use strict';
const MRB = 'marble_light', CRY = 'crystal', WD = 'wood', SIDE = { N: [0, -1, 0], S: [0, 1, 180], W: [-1, 0, 270], E: [1, 0, 90] };   // side the sky is on -> the turn of a face that looks inward

exports.lay = function ({ ctx, props, F, ARCH, taken, cell, errs }) {
    const S = ctx.S, L = ctx.L, M = ctx.N, C = L.C, r2 = L.r2;
    const cull = (c, test) => { for (let i = props.length - 1; i >= 0; i--) { const p = props[i], sx = Math.floor((p.x - c.gx(0)) / C), sy = Math.floor((p.z - c.gx(0)) / C); if (c.distAt(sx, sy) === c.d && test(p.key, p, sx, sy)) { props.splice(i, 1); taken.delete(sx + ':' + sy); } } };
    const drop = id => { for (let i = ARCH.length - 1; i >= 0; i--) if (ARCH[i].id === 'ast:' + id + ':look') ARCH.splice(i, 1); };
    const solid = (c, id, lx, ly, w, d, h) => { const p = c.plot[id]; c.feat({ k: 'wall', absY: true, x0: c.gx(p.sx + lx), z0: c.gx(p.sy + ly) + d * C / 2, x1: c.gx(p.sx + lx + w), z1: c.gx(p.sy + ly) + d * C / 2, t: d * C, h, y: p.base, ghost: true, block: true, rail: false });
        for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) taken.add((p.sx + lx + x) + ':' + (p.sy + ly + y)); };

    /* ── THE LIBRARY: every island a room whose walls are books. A case fills each rim square that is not a walk; the ragged rim makes the wall bend. ── */
    cull(L, k => /^library_shelf/.test(k)); [0, 1, 2, 3].forEach(i => drop('stack' + i));
    const TALL = { 'P00-01': 6, 'P00-02': 4, 'P01-02': 5, 'P00-00': 2, 'P01-01': 3 };
    L.plots.forEach((p, pi) => { const rim = L.rim(p.id);
        rim.forEach(([lx, ly, side], i) => { if (p.id === 'P00-01') return; const [dx, dy, ry] = SIDE[side], blank = p.id === 'P00-03', n = (TALL[p.id] || 2) + ((lx * 3 + ly * 5 + pi) % 3), h = r2(n * 2.1 + 2.1), t = ry * Math.PI / 180;
            L.look('case_' + p.id + i, p.id, lx + 0.5, ly + 0.5, 0, a => { a.box(0, 0, 0, 3.5, h, 3.3, WD, 0xb8865a, { ry }); a.box(0, h, 0, 3.7, 0.35, 3.6, WD, 0x4a3222, { ry }); a.box(0, 0, 0.1, 3.6, 0.25, 3.7, WD, 0x4a3222, { ry });
                const out = 1.66; a.P.push({ s: 'books', p: [r2(-Math.sin(t) * out), 0.25, r2(Math.cos(t) * out)], ry, size: [3.4, h - 0.3], seed: 1 + pi * 40 + i, gap: blank ? 0.75 : 0.04 }); a.P.push({ s: 'books', p: [r2(Math.sin(t) * out), 0.25, r2(-Math.cos(t) * out)], ry: ry + 180, size: [3.4, h - 0.3], seed: 900 + pi * 40 + i, row: 2.1 }); });
            solid(L, p.id, lx, ly, 1, 1, h); }); });
    /* THE STACKS: four towers of books, two squares by two, 34 to 55 m: seen from every island */
    [[1, 1, 46], [9, 1, 55], [1, 9, 38], [9, 9, 50]].forEach(([lx, ly, h], i) => { L.look('tower' + i, 'P00-01', lx + 1, ly + 1, 0, a => { a.box(0, 0, 0, 6.2, h, 6.2, WD, 0xb8865a);
            for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; a.P.push({ s: 'books', p: [r2(-Math.sin(t) * 3.12), 0.3, r2(Math.cos(t) * 3.12)], ry: k * 90, size: [6.1, 10.5], seed: 300 + i * 4 + k }); a.P.push({ s: 'books', p: [r2(-Math.sin(t) * 3.12), 10.8, r2(Math.cos(t) * 3.12)], ry: k * 90, size: [6.1, h - 11], seed: 340 + i * 4 + k, row: 2.0 }); }
            for (const y of [0, 10.6, 21, 31.5, 42]) if (y < h - 3) a.box(0, y, 0, 7.4, 0.4, 7.4, WD, 0x4a3222); a.box(0, h, 0, 7.6, 0.6, 7.6, WD, 0x4a3222); a.roof('pyramid', 0, h + 0.6, 0, 6.4, 7, 6.4, 'gold', 0xffffff, { glow: 0.5 }); });
        solid(L, 'P00-01', lx, ly, 2, 2, h); });
    [['P01-01', 6, 6, 9], ['P00-01', 6, 6, 14], ['P00-02', 6, 6, 9.5], ['P01-02', 6, 6, 11], ['P00-00', 6, 6, 8]].forEach(([id, lx, ly, h]) => L.at('crystal_chandelier', id, lx, ly, { y: L.base(id) + h, h: 4 }));
    /* THE BLANK BOOK: open in the sky over Not Yet Written, forty metres from board to board, its pages leaving */
    L.look('book', 'P00-03', -1, 6, 90, a => { const y = 22, pg = [];
        for (let i = 0; i <= 14; i++) { const u = i / 14; pg.push([r2(u * 20), r2(4.6 * Math.sin(Math.pow(u, 0.55) * Math.PI) * (1 - u * 0.35) + u * 3.2)]); }
        [1, -1].forEach(sd => { a.P.push({ s: 'sweep', p: [0, y, 0], path: sd > 0 ? [[0, 13, 1, 0], [0, -13, 1, 0]] : [[0, -13, -1, 0], [0, 13, -1, 0]], prof: pg, tint: 0xfff4dc, glow: 0.55, ds: true });
            a.P.push({ s: 'sweep', p: [0, y - 1.6, 0], path: sd > 0 ? [[0, 14, 1, 0], [0, -14, 1, 0]] : [[0, -14, -1, 0], [0, 14, -1, 0]], prof: pg.map(q => [q[0] * 1.05, q[1] * 0.8]), key: 'carpet', tint: 0x8a2c3a, glow: 0.4, ds: true }); });
        for (let i = 0; i < 26; i++) { const t = i * 2.4; a.box(Math.cos(t) * (6 + i * 0.8), y + 7 + i * 1.5, Math.sin(t) * (5 + i * 0.5), 1.6, 0.05, 2.2, null, 0xfff4dc, { ry: i * 47, glow: 0.7 }); } });

    /* ── THE SEA: shores with cloud for surf, and things as big as a thought ── */
    cull(S, (k, p) => k === 'white_cloud' || (k === 'hollow_tree')); drop('spire');
    S.look('spire', 'P02-05', 9, 9, 0, a => { let y = 0; [[3.4, 9], [3.0, 9], [2.6, 8.6], [2.15, 8], [1.7, 7.4], [1.2, 6.6], [0.75, 6]].forEach(([r, h], i) => { a.cyl(0, y, 0, r, h, CRY, [0x9a80ff, 0xa890ff, 0xb8a4ff, 0xc8b8ff, 0xdccfff, 0xeee6ff, 0xffffff][i], { seg: 6, r2: r * 0.94, glow: 0.35 + i * 0.09 }); y += h; a.cyl(0, y, 0, r + 0.4, 0.5, 'gold', 0xffffff, { seg: 6, glow: 0.5 }); y += 0.5; if (i > 2) y += (i - 2) * 1.1; });
        for (let i = 0; i < 40; i++) { const t = i * 0.62, rr = 5 + Math.sin(i * 1.7) * 1.4; a.box(Math.cos(t) * rr, 4 + i * 1.5, Math.sin(t) * rr, 1.5, 0.35, 0.9, MRB, 0xffffff, { ry: -t * 57.3, glow: 0.4 }); } });
    solid(S, 'P02-05', 8, 8, 2, 2, 60);
    S.at('giant_tree', 'P01-05', 8.5, 9, { h: 46, y: S.base('P01-05') - 1 });
    [['P02-02', -4, 3, 24, 26, 40], ['P03-03', 17, 3, 26, 24, 210], ['P01-05', 0, -3, 40, 18, 120]].forEach(([id, lx, ly, y, sp, f]) => S.at('ocean_whale', id, lx, ly, { y: S.base(id) + y, span: sp, face: f, swim: false, tint: [2.4, 2.8, 3.6] }));
    [['P03-01', 2, 0, 15, 9], ['P03-02', 1, 6, 12, 8], ['P02-03', 11, 3, 13, 9], ['P02-04', 0, 2, 17, 10]].forEach(([id, lx, ly, y, sp], i) => S.at('ocean_manta', id, lx, ly, { y: S.base(id) + y, span: sp, face: i * 80, tint: [2.2, 2.4, 3] }));

    /* ── THE NIGHTMARE: the bed is the island; the Maw has teeth ── */
    {
        cull(M, (k, p, sx, sy) => k === 'menhir');
        /* THE BED (P05-03): the island is the mattress. Headboard and pillows along the east, four posts, the curtains */
        M.look('bigbed', 'P05-03', 6, 6, 0, a => { const X = 17.5, Z = 16.5;
            a.box(X, -2, 0, 1.4, 17, 2 * Z + 2, WD, 0xa85a44); a.box(X, 15, 0, 2.0, 0.9, 2 * Z + 3, WD, 0x3a1a16); a.roof('barrel', X, 15.9, 0, 1.4, 7, 2 * Z - 6, WD, 0xa85a44, { });
            for (let i = 0; i < 5; i++) a.cyl(X - 0.8, 1.5, -13 + i * 6.5, 0.3, 13, 'gold', 0xffffff, { seg: 8, glow: 0.4 });
            [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { a.cyl(sx * X, -3, sz * Z, 1.0, 31, WD, 0xa85a44, { seg: 10, r2: 0.7 }); a.dome(sx * X, 28, sz * Z, 1.5, 2.2, 'gold', 0xffffff, { glow: 0.5 });
                for (let k = 0; k < 16; k++) { const col = k % 2 ? 0xa01a2c : 0x7c1222, hh = 23 - 14 * Math.pow(k / 16, 0.7), y0 = 26 - hh, dd = 0.4 + (k % 2) * 0.35; a.box(sx * (X - 0.9 - k * 0.48), y0, sz * Z, 0.5, hh, dd, 'carpet_2', col, { glow: 0.4, gain: 1.6 }); a.box(sx * X, y0, sz * (Z - 0.9 - k * 0.48), dd, hh, 0.5, 'carpet_2', col, { glow: 0.4, gain: 1.6 }); } });
            [1, -1].forEach(s => { a.box(0, 26.4, s * Z, 2 * X, 1.0, 1.0, WD, 0x3a1a16); a.box(s * X, 26.4, 0, 1.0, 1.0, 2 * Z, WD, 0x3a1a16); });
            [1, -1].forEach(s => a.P.push({ s: 'dome', p: [12.2, 0, s * 8.6], r: 3.4, rz: 6.0, h: 3.0, seg: 18, rings: 6, key: 'marble', tint: 0xf0e6dc, glow: 0.4, gain: 1.3 })); });
        /* THE MAW (P05-05): a jaw round the lava throat */
        M.look('jaw', 'P05-05', 8.3, 8.3, 0, a => { const tooth = (t, r, y, h, w, dir, lean) => { const K = 9; for (let k = 0; k < K; k++) { const u = k / K, v = (k + 1) / K, f = q => Math.pow(1 - q, 0.8), ra = w * f(u) + 0.03, rb = w * f(v) + 0.02, off = r - lean * Math.pow(u, 1.8), hh = h / K; a.cyl(Math.cos(t) * off, y + dir * (dir > 0 ? u * h : v * h), Math.sin(t) * off, dir > 0 ? ra : rb, hh + 0.03, 'marble', [0xc8b080, 0xd8c498, 0xe4d4ac, 0xeee2c4, 0xf4ecd6, 0xfaf4e4, 0xffffff, 0xffffff, 0xffffff][k], { r2: dir > 0 ? rb : ra, seg: 9, glow: 0.4, gain: 1.4, cap: false }); } };
            const P = []; for (let i = 0; i <= 26; i++) { const t = -0.55 * Math.PI + i / 26 * 1.5 * Math.PI; P.push([r2(Math.cos(t) * 9.4), r2(Math.sin(t) * 9.4), r2(Math.cos(t)), r2(Math.sin(t))]); }
            const G = []; for (let i = 0; i <= 12; i++) { const t = Math.PI - i / 12 * 2 * Math.PI; G.push([r2(Math.cos(t) * 2.0), r2(Math.sin(t) * 1.8 + 0.2)]); }
            a.P.push({ s: 'sweep', p: [0, 0, 0], path: P, prof: G, key: 'flesh', tint: 0xff8088, gain: 2, glow: 0.4, ds: true });
            for (let i = 0; i < 13; i++) { const t = -0.5 * Math.PI + i / 12 * 1.4 * Math.PI; tooth(t, 9.2, 1.2, 6.5 + (i % 3) * 2.2, 1.35, 1, 2.0); }
            /* the upper jaw, over the throat's back */
            const Q = []; for (let i = 0; i <= 20; i++) { const t = -0.3 * Math.PI + i / 20 * 1.1 * Math.PI; Q.push([r2(Math.cos(t) * 11.5), r2(Math.sin(t) * 11.5), r2(Math.cos(t)), r2(Math.sin(t))]); }
            a.P.push({ s: 'sweep', p: [0, 21, 0], path: Q, prof: G.map(g => [g[0] * 1.5, g[1] * 1.4]), key: 'flesh', tint: 0xff8088, gain: 2, glow: 0.4, ds: true });
            for (let i = 0; i < 10; i++) { const t = -0.26 * Math.PI + i / 9 * 1.02 * Math.PI; tooth(t, 11.2, 20.5, 8 + (i % 2) * 2.6, 1.5, -1, 2.2); }
            [0.05, 0.45].forEach(q => { const t = q * Math.PI; for (let k = 0; k < 7; k++) a.cyl(Math.cos(t) * (12.5 + Math.sin(k / 6 * Math.PI) * 3), k * 3.1, Math.sin(t) * (12.5 + Math.sin(k / 6 * Math.PI) * 3), 2.2, 3.4, 'flesh', 0xff8088, { seg: 10, glow: 0.35, gain: 1.7 }); }); });
    }
};
/* THE SURF: cloud cards round every island of the Sea, under its rim, hiding the slab and the void (room frame) */
exports.surf = function ({ order, openR, X, Z, N }) { const rows = []; let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    order.forEach(p => { if (p.cross === 'Q' || !(p.cross === 'B' || (p.home && p.home.d === 'S') || p.district === 'S')) return;
        for (let ly = 0; ly < N; ly++) for (let lx = 0; lx < N; lx++) { const x = p.sx + lx, y = p.sy + ly; if (!openR(x, y)) continue; const sd = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(q => !openR(x + q[0], y + q[1])); if (!sd.length) continue;
            sd.forEach(q => { if (rnd() < 0.25) return; const R = 3 + rnd() * 3.2; rows.push([X(x) + 1.75 + q[0] * (3.2 + rnd() * 3), p.base - R * 0.62 - rnd() * 1.2, Z(y) + 1.75 + q[1] * (3.2 + rnd() * 3), R, 0.92]); }); } });
    const b = Buffer.alloc(rows.length * 10); rows.forEach((r, i) => { for (let k = 0; k < 4; k++) b.writeInt16LE(Math.round(r[k] * 10), i * 10 + k * 2); b.writeInt16LE(Math.round(r[4] * 100), i * 10 + 8); });
    return { sea: -34, far: 0, tint: 0x8f78d8, n: rows.length, d: b.toString('base64') }; };
