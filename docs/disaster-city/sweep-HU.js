/* THE CITY SWEEP, HERO PLAZA + THE UNIVERSITY (2026-12-28, mondo: "Identify the weakest/simplest props or buildings or areas in the game and improve them
   ... any screenshot in the game should look like something that would be in an adult swim commercial"; "start all 3"). The courts of both districts were one
   grey sheet (or one lawn) with a lamp post in the middle. Each gets ONE thing to walk to, a floor laid for it, colour from lamps that stand there, and the
   long walls get lit windows. The idea that ties them: public art the size of a building (a real city's pop art plazas), out of things people hold in a hand.
   Runs on the FINISHED room (bake-disaster-city.js, after THE NEIGHBOURHOODS and the jazz club, before the place pass and the clear walk): every number is a
   place as it is walked, metres, north = -z. It ADDS; the only things it moves are the lamp posts that stood in the middle of a court (LAMPS).
   A piece stands on whole 3.5 m squares: a big one (two squares) on a corner of the grid, a small one on a square's middle.
   DC_NO_SWEEP_HU=1 = the room without it. Notes: docs/notes/areas-complexes.md "HERO PLAZA + THE UNIVERSITY, THE SWEEP". */
'use strict';
const r3 = v => Math.round(v * 1000) / 1000, D2R = Math.PI / 180;
/* [from x, z, to x, z] */
const LAMPS = [[-66.5, 52.5, -75, 61.2], [-45.5, -31.5, -45.5, -23.6], [38.5, -10.5, 30.2, -18.6], [38.5, 73.5, 30.2, 73.5], [59.5, 73.5, 66.6, 73.5],
    [-276.5, -31.5, -283.6, -24.6], [-255.5, 31.5, -247.2, 22.6]];
/* the colours: every lamp the pass stands is one of these */
const L = { teal: 0x4fe0d8, tang: 0xff8a3c, pink: 0xff5fae, violet: 0x9a6bff, amber: 0xffb45a, green: 0x7dff9a, blue: 0x5aa0ff };
const S = { dark: 'obsidian', pale: 'marble_light', conc: 'urban:ConcreteSlab2a', hex: 'urban:ConcreteHexagons2b', metal: 'urban:MetalPanel2a', plaster: 'urban:PlasterWallPainted1a', wood: 'urban:WoodFlooring1a', win: 'urban:GlassWindowSquare3a-Glow' };

module.exports = function (o) {
    const { room } = o, T = room.terrain, props = room.props, say = [], tally = { rows: 0, props: 0, lamps: 0 };
    LAMPS.forEach(m => { const l = T.gen.lamps.find(q => Math.hypot(q.x - m[0], q.z - m[1]) < 0.7); if (!l) { say.push('no lamp at ' + m[0] + ', ' + m[1]); return; } l.x = m[2]; l.z = m[3]; tally.lamps++; });
    /* `up` = metres over the ground there (the renderer's `liftY`: a `y` of 1 or more would be a height from the ROOM's floor) */
    const prop = (key, x, z, face, more) => { const p = Object.assign({ key, x: r3(x), z: r3(z), face: face || 0, floor: true }, more); if (p.up) { p.liftY = r3(p.up); p.floor = false; p.noSeat = true; } delete p.up; props.push(p); tally.props++; };
    const light = (x, up, z, color, intensity, dist) => prop('light_glow', x, z, 0, { up, light: { color, intensity, dist, y: 0 } });
    const block = (g, x0, z0, x1, z1, t, h) => T.features.push({ k: 'wall', absY: true, x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), t, ghost: true, rail: false, block: true, h, y: r3(g + h), y0: g });
    /* one drawn row a place: its middle, then its parts (a part's `ry` turns the other way round from three.js: 90 looks to -x) */
    const place = (id, cx, cz, fn) => { const P = [];
        const add = q => { q.p = q.p.map(r3); P.push(q); return q; }, base = { tint: 0xffffff };
        const k = { cx, cz,
            box: (x, y, z, w, h, d, q) => add(Object.assign({ s: 'box', p: [x, y, z], size: [w, h, d] }, base, q)),
            cyl: (x, y, z, r, h, q) => add(Object.assign({ s: 'cyl', p: [x, y, z], r, h, seg: 16 }, base, q)),
            quad: (x, y, z, w, h, ry, q) => add(Object.assign({ s: 'quad', p: [x, y, z], size: [w, h], ry: ry || 0 }, base, q)),
            poly: (y, pts, h, q) => add(Object.assign({ s: 'poly', p: [0, y, 0], pts: pts.map(a => a.map(r3)), h }, base, q)),
            slab: (x, z, w, d, q) => add(Object.assign({ s: 'box', p: [x, 0, z], size: [w, (q && q.up) || 0.03, d], faces: 'fblr' }, base, q)),
            /* a many-pointed star laid flat: n points, long r, waist w */
            star: (n, r, w, a0, q) => { for (let i = 0; i < n; i++) { const a = (a0 + 360 * i / n) * D2R, b = a + Math.PI / n, c = a - Math.PI / n; k.poly((q && q.y) || 0, [[0, 0], [Math.cos(c) * w, Math.sin(c) * w], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * w, Math.sin(b) * w]], 0.04, q); } },
            ring: (r, ri, h, q) => add(Object.assign({ s: 'cyl', p: [0, (q && q.y) || 0, 0], r, ri, h, seg: 40 }, base, q)),
            txt: (x, y, z, w, h, ry, words, fg, font, q) => k.quad(x, y, z, w, h, ry, Object.assign({ key: 'txt:' + words + '|' + fg + '||' + (w / h).toFixed(2) + '||' + font + '||' + ((q && q.look) || 'none.none.paint.1'), uv: 'fit', kind: 'over' }, q)) };
        fn(k); T.features.push({ k: 'arch', id: 'arch:sweep:' + id, x: cx, z: cz, rot: 0, parts: P }); tally.rows++; };

    /* THE LIT WINDOWS on a long blank wall: a dark frame, warm glass with its bars, a stone sill, a striped awning. The wall's face is the line (x, z);
       `to` = the side it looks to; `us` = how far along the wall each window's middle stands */
    const windows = (id, x, z, to, us, q) => place(id, x, z, k => { const ns = to === 'n' || to === 's', s = to === 's' || to === 'e' ? 1 : -1, ry = { s: 0, n: 180, e: 270, w: 90 }[to], w = q.w || 2.6, h = q.h || 2.1, y0 = q.y || 0.75;
        const at = (u, out) => ns ? [u, s * out] : [s * out, u], b = (u, y, out, bw, bh, bd, o2) => { const [px, pz] = at(u, out); k.box(px, y, pz, ns ? bw : bd, bh, ns ? bd : bw, o2); };
        us.forEach((u, i) => { const g = q.glass[i % q.glass.length];
            b(u, y0 - 0.14, 0.05, w + 0.3, h + 0.28, 0.1, { key: S.metal, tint: 0x33303c }); { const [px, pz] = at(u, 0.115); k.quad(px, y0, pz, w, h, ry, { key: S.plaster, tint: g, glow: 0.7 }); }
            for (const v of [-0.5, 0, 0.5]) b(u + v * w, y0, 0.13, 0.07, h, 0.06, { key: S.metal, tint: 0x33303c }); b(u, y0 + h * 0.68, 0.13, w, 0.07, 0.06, { key: S.metal, tint: 0x33303c });
            b(u, y0 - 0.26, 0.16, w + 0.5, 0.14, 0.32, { key: S.conc, tint: 0xd0c8bc });
            if (q.cloth != null) for (let n = 0; n < 6; n++) { const v = (n - 2.5) * (w + 0.5) / 6, t = n % 2 ? 0xf0e4cc : q.cloth; b(u + v, y0 + h + 0.3, 0.45, (w + 0.5) / 6, 0.09, 0.9, { key: S.plaster, tint: t, under: true }); b(u + v, y0 + h, 0.9, (w + 0.5) / 6, 0.32, 0.04, { key: S.plaster, tint: t, ds: true }); }
        }); });
    /* SOMEBODY IS IN: every third window band of the college buildings (every fourth of the plaza's) wears the same sheet's lit twin */
    T.features.forEach(f => { const m = f.k === 'arch' && /^dc[a-zA-Z]*:P0([0-7])-0[4-7]-B/.exec(f.id || ''); if (!m) return; const uni = +m[1] <= 3 && f.x < -170; let n = 0;
        (f.parts || []).forEach(p => { if (p.s !== 'quad' || !/^urban:GlassWindow(Tall1a|Square3a)$/.test(p.key || '')) return; if (n++ % (uni ? 3 : 4)) return; p.key += '-Glow'; p.tint = 0xffdca8; p.glow = 0.6; tally.lit = (tally.lit || 0) + 1; }); });
    const WARM = [0xffd08a, 0xffb878, 0xffe0a8];

    /* ═════════ HERO PLAZA ═════════ */
    windows('H-win-office', -64.75, 66.44, 'n', [-2.2, 1.6, 5.4], { cloth: 0x8a2f3a, glass: WARM });
    windows('H-win-workshop', -45.56, -8.75, 'w', [-1.75, 1.75], { cloth: 0x2f6f9a, glass: WARM, w: 2.4 });

    /* the station's green belt course was one solid sheet right through the hall at 3.9 m, a lid on it: four strips round the outside, and the hall is as tall as its walls */
    { const st = T.features.find(f => f.id === 'arch:P06-06-B1'), i = st ? st.parts.findIndex(p => p.s === 'box' && p.size[0] === 28.3 && p.size[1] === 0.3) : -1;
      if (i < 0) say.push('no belt course on the station'); else { const b = st.parts[i], cut = (x, z, w, d) => Object.assign({}, b, { p: [x, b.p[1], z], size: [w, 0.3, d] }); st.parts.splice(i, 1, cut(0, 12.35, 28.3, 0.1), cut(0, -12.35, 28.3, 0.1), cut(14.1, 0, 0.1, 24.6), cut(-14.1, 0, 0.1, 24.6)); } }

    /* THE CONCOURSE (inside the station): a night sky with its constellations over the whole hall, the information desk with the clock on it, a brass
       star in the floor, benches and somebody's luggage */
    place('H-concourse', 7, 61.25, k => {
        const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(144), Y = 5.9, st = [];
        for (let i = 0; i < 90; i++) { const r = i % 9 ? 0.05 : 0.11; k.box(-13.4 + 26.8 * rnd(), Y, -11.6 + 23.2 * rnd(), r * 2, 0.03, r * 2, { tint: i % 3 ? 0xfff0c8 : 0x9fe8ff, glow: 1, under: true }); }
        const C = [[[-11, -7], [-8.6, -8.4], [-6.4, -6.6], [-4, -7.4], [-3.2, -4.6], [-5.6, -3.4], [-6.4, -6.6]], [[2, -9], [4.4, -7], [7.2, -7.6], [9.4, -5.2], [12, -6]], [[-10, 3], [-7.6, 5.2], [-8.4, 8.4], [-4.8, 7.4], [-7.6, 5.2]], [[1, 2.4], [3.4, 4.8], [2.2, 8], [6, 9.4], [8.4, 6.6], [6.8, 3.4], [3.4, 4.8]], [[9.6, 1], [12, 3.2], [11, 6.4]]];
        C.forEach(c => c.forEach((p, i) => { st.push(p); if (!i) return; const q = c[i - 1], dx = p[0] - q[0], dz = p[1] - q[1], n = Math.hypot(dx, dz); k.box((p[0] + q[0]) / 2, Y + 0.01, (p[1] + q[1]) / 2, n, 0.02, 0.05, { tint: 0xffd890, glow: 0.8, under: true, ry: Math.atan2(dz, dx) / D2R }); }));
        st.forEach(p => k.box(p[0], Y - 0.02, p[1], 0.26, 0.03, 0.26, { tint: 0xffe9b0, glow: 1, under: true, ry: 45 }));
        k.ring(5.4, 5.15, 0.03, { y: 0.1, key: S.metal, tint: 0xc89b52 }); k.star(8, 5.1, 2.4, 0, { key: S.pale, tint: 0x3f8a80, y: 0.085 }); k.star(8, 5.1, 2.4, 22.5, { key: S.pale, tint: 0xe8c89a, y: 0.1 });
        k.cyl(0, 0, 0, 1.7, 1.08, { key: S.pale, tint: 0xf0dcc0, glow: 0.3, seg: 20 }); k.cyl(0, 1.08, 0, 1.86, 0.09, { key: S.metal, tint: 0xc89b52, seg: 20 }); k.cyl(0, 1.17, 0, 0.62, 1.5, { key: S.metal, tint: 0xc89b52, seg: 12 }); k.cyl(0, 2.67, 0, 0.8, 0.12, { key: S.metal, tint: 0xa87c3c, seg: 12 });
        for (const r of [0, 90, 180, 270]) { const a = r * D2R; k.quad(Math.sin(a) * 0.46, 2.86, Math.cos(a) * 0.46, 0.8, 0.8, r, { tint: 0xffe6b8, glow: 1 }); k.quad(Math.sin(a) * 0.47, 3.24, Math.cos(a) * 0.47, 0.05, 0.3, r, { tint: 0x2a2018 }); k.quad(Math.sin(a) * 0.47 + Math.cos(a) * 0.1, 3.22, Math.cos(a) * 0.47 - Math.sin(a) * 0.1, 0.24, 0.05, r, { tint: 0x2a2018 }); }
        k.box(0, 2.79, 0, 0.9, 0.95, 0.9, { key: S.metal, tint: 0xc89b52 }); k.cyl(0, 3.74, 0, 0.16, 0.3, { key: S.metal, tint: 0xc89b52, r2: 0.04, seg: 8 });
        k.txt(0, 0.34, 1.75, 2.2, 0.42, 0, 'Information', '#3a2412', 'mincho'); k.txt(0, 0.34, -1.75, 2.2, 0.42, 180, 'Information', '#3a2412', 'mincho');
    });
    windows('H-win-hall', 1, 73.3, 'n', [-5.4, -1, 3.4, 7.8], { glass: [0xffc070, 0xff9ab0, 0x8fd8ff], w: 3, h: 3.2, y: 1.5 });
    block(12.25, 5.6, 61.25, 8.4, 61.25, 2.8, 2.6); light(7, 4.2, 61.25, L.amber, 2.6, 16); light(0, 4.8, 68, L.teal, 1.6, 13); light(14, 4.8, 69, L.violet, 1.6, 13);
    [[0, 57.75, 90], [0, 64.75, 90], [14, 64.75, 270], [14, 68.25, 270]].forEach(q => prop('metro_bench', q[0], q[1], q[2])); prop('luggage_cart', 12.25, 71.4, 60); prop('home_suitcase_pack', 1.5, 66.2, 30); prop('home_suitcase_pack', 13, 62.9, 200);

    /* THE ARCADE HALF (inside the coffee arcade): a row of machines on a dark carpet, the jukebox at its end, a sign of light over them */
    place('H-arcade', -89.4, 4.7, k => { k.slab(0, 0, 7.6, 4.0, { key: S.dark, tint: 0x8a6ae0 }); for (const s of [-1, 1]) { k.slab(0, s * 2.05, 7.8, 0.12, { tint: 0xff5fae, glow: 0.8, up: 0.04 }); k.slab(s * 3.85, 0, 0.12, 4.0, { tint: 0x5ad8e8, glow: 0.8, up: 0.04 }); }
        for (const r of [0, 180]) k.txt(0, 2.55, (r ? -0.07 : 0.07) - 0.8, 3.6, 0.95, r, 'Arcade', '#ff7ac0', 'yellow', { look: 'none.none.neon.0', glow: 1 }); k.box(0, 2.5, -0.8, 3.9, 1.05, 0.08, { key: S.metal, tint: 0x241c34 }); for (const s of [-1, 1]) k.box(s * 1.8, 3.5, -0.8, 0.03, 1.6, 0.03, { tint: 0x241c34 }); });
    for (let i = 0; i < 5; i++) prop(i === 4 ? 'pinball_machine' : 'arcade_cabinet', -92.4 + i * 1.15, 3.9, 180); prop('jukebox', -86.4, 3.9, 180);
    light(-91.4, 2.2, 5.6, L.pink, 1.8, 9); light(-87, 2.2, 5.6, L.teal, 1.6, 9);
    /* THE CHESS COURT (Apartment stair): the battle squares ARE the board; two knights face each other over it, stone tables along its west side */
    place('H-chess', -66.5, 52.5, k => {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.slab(-5.25 + 3.5 * i, -5.25 + 3.5 * j, 3.46, 3.46, (i + j) % 2 ? { key: S.dark, tint: 0x6a6480 } : { key: S.pale, tint: 0xf2e6d6 });
        for (const s of [-1, 1]) { k.slab(0, s * 7.2, 14.8, 0.4, { key: S.metal, tint: 0xc89b52, up: 0.05 }); k.slab(s * 7.2, 0, 0.4, 14.0, { key: S.metal, tint: 0xc89b52, up: 0.05 }); }
    });
    prop('dc_knight', -71.75, 47.25, 45); prop('dc_knight_white', -61.25, 57.75, 225); prop('dc_knight', -64.75, 50.75, 180);
    light(-70, 0.7, 50, L.violet, 1.5, 13); light(-62.6, 0.7, 55.4, L.amber, 1.5, 13);

    /* THE FIST (Hero workshop): it came up through the paving; a sixteen-point star in the floor, two colours of light at its foot */
    place('H-fist', -45.5, -31.5, k => {
        k.ring(8.1, 7.7, 0.05, { key: S.metal, tint: 0xc89b52 }); k.star(8, 7.5, 3.4, 22.5, { key: S.pale, tint: 0xd84a3a }); k.star(8, 7.5, 3.4, 0, { key: S.pale, tint: 0xf0dcae, y: 0.015 });
    });
    prop('dc_fist', -45.5, -31.5, 0); light(-41.2, 0.8, -27.4, L.tang, 1.8, 15); light(-50, 0.8, -35.6, L.teal, 1.8, 15);

    /* THE DEADLINE (Press court): a red typewriter as big as a truck; the paper's name in brass in the floor */
    place('H-press', 42, -10.5, k => {
        k.slab(0, 0, 9.6, 9.6, { key: S.dark, tint: 0x9a94a8 }); k.slab(0, 0, 8.6, 8.6, { key: S.pale, tint: 0xe9d9b8, up: 0.045 });
        for (const s of [-1, 1]) { k.slab(0, s * 5.2, 10.8, 0.25, { key: S.metal, tint: 0xc89b52, up: 0.05 }); k.slab(s * 5.2, 0, 0.25, 10.2, { key: S.metal, tint: 0xc89b52, up: 0.05 }); }
        k.quad(0, 0.06, 6.7, 9.6, 1.7, 0, { key: 'txt:The Daily Disaster|#e2b868||5.65||frak||none.none.paint.1', uv: 'fit', kind: 'over', flat: true });
    });
    prop('dc_typewriter', 42, -10.5, 180); light(38, 0.9, -5.6, L.amber, 1.6, 14); light(47, 0.9, -15.4, L.pink, 1.4, 14);
    prop('newspaper_bundles', 36.2, -7.2, 20); prop('newspaper_bundles', 47.7, -6.6, 340);

    /* THE DESK (Office court): the court is somebody's blotter; the lamp is on */
    place('H-desk', 49, 77, k => {
        k.slab(0, 0, 16.4, 10.4, { key: S.wood, tint: 0x5a2f22 }); k.slab(0, 0, 15.4, 9.4, { key: S.plaster, tint: 0x2f6b52, up: 0.05 });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.poly(0, [[sx * 8.2, sz * 5.2], [sx * 8.2, sz * 3.4], [sx * 6.4, sz * 5.2]], 0.07, { key: S.metal, tint: 0xc89b52 });
        k.slab(2.6, 0.7, 4.6, 6.2, { key: S.plaster, tint: 0xf4ecd8, up: 0.09 }); for (let i = 0; i < 9; i++) k.slab(2.6 - (i === 8 ? 0.9 : 0), -1.7 + i * 0.6, i === 8 ? 2 : 3.8, 0.1, { tint: 0x6a7fa8, up: 0.1 });
    });
    prop('dc_big_lamp', 43.75, 75.25, 90); prop('dc_big_mug', 57.75, 75.25, 20); prop('meshy_office_pen', 52, 80.6, 18, { span: 6.4, up: 0.1 });
    light(47, 5.4, 76.4, L.amber, 3.2, 17);

    /* THE DANCE FLOOR (Market steps): a mirror ball on a steel gate, a floor of coloured light under it */
    place('H-disco', -35, 122.5, k => {
        const G = [0xff5fae, 0x5ad8e8, 0xffb04a, 0x9a6bff]; k.slab(0, 0, 11, 7.5, { key: S.metal, tint: 0x3a3a48 });
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.slab(-4.375 + 1.75 * i, -2.625 + 1.75 * j, 1.6, 1.6, { key: S.pale, tint: G[(i + j * 2) % 4], glow: 0.45, up: 0.05 });
        for (const s of [-1, 1]) { k.box(s * 5.6, 0, 0, 0.5, 7.2, 0.5, { key: S.metal, tint: 0x8a8f9c }); k.box(s * 5.6, 0, 0, 1.2, 0.4, 1.2, { key: S.conc, tint: 0xb8b4b0 }); }
        k.box(0, 6.8, 0, 11.7, 0.5, 0.5, { key: S.metal, tint: 0x8a8f9c, under: true }); k.box(0, 6.72, 0, 10.6, 0.08, 0.12, { tint: 0xff5fae, glow: 1, under: true });
    });
    prop('mirror_ball', -35, 122.5, 0, { h: 4.4, up: 2.45, noBlock: true }); light(-37.6, 1, 121, L.pink, 1.5, 13); light(-32.2, 1, 124, L.teal, 1.5, 13);
    block(10.5, -40.6, 122.5, -40.6, 122.5, 1, 3); block(10.5, -29.4, 122.5, -29.4, 122.5, 1, 3);

    /* THE SIGNAL MAN (East junction): sixteen televisions stand up as a hero, one arm in the air */
    { const X = 7, Z = 122.5, G = 8.75, W = 1.34, H = 1.38, TV = [[-0.75, 0], [0.75, 0], [-0.75, 1], [0.75, 1], [-1, 2], [0, 2], [1, 2], [-2, 2], [-2, 3], [-1, 3], [0, 3], [1, 3], [2, 3], [2, 4], [2, 5], [0, 4]];
      const C4 = [0x18b8f0, 0xff2f92, 0xffa010, 0x30e070];
      place('H-signal', X, Z, k => { k.box(0, 0, 0, 7.0, 0.55, 3.5, { key: S.conc, tint: 0xa8a4b0 }); k.box(0, 0.55, 0, 6.6, 0.06, 3.1, { key: S.metal, tint: 0x3a3a48 });
          TV.forEach((t, i) => { for (let b = 0; b < 3; b++) k.quad(t[0] * W + (b - 1) * 0.3, 0.61 + t[1] * H + 0.46, -0.555, 0.29, 0.7, 180, { tint: C4[(i * 7 + b) % 4], glow: 0.5 }); });
          k.slab(0, 0, 14, 7, { key: S.dark, tint: 0x9a94a8 }); });
      TV.forEach(t => prop('psx_tv_mp_1', X + t[0] * W, Z, 180, { h: 2, up: r3(0.61 + t[1] * H), noBlock: true }));
      block(G, X - 1.75, Z, X + 1.75, Z, 3.5, 3); light(X, 2.4, Z - 2.6, L.teal, 1.6, 14); light(X + 3.2, 6.2, Z - 1.6, L.pink, 1.4, 12); }

    /* THE STALLS (West junction): records and the morning paper under two striped tops, strings of bulbs between them */
    place('H-stalls', -80.5, 121.4, k => {
        [[-8.75, 0xd8483a, 'Mid Records', 'yellow', '#ffe2b0'], [5.25, 0x2f8f8a, 'The Daily Disaster', 'frak', '#f4ecd8']].forEach(q => { const x = q[0];
            k.box(x, 0, 0.4, 6.4, 1.0, 1.1, { key: S.wood, tint: 0x7a5238 }); k.box(x, 1.0, 0.4, 6.7, 0.08, 1.35, { key: S.wood, tint: 0xb98a5c });
            k.box(x, 0, 2.1, 6.4, 2.4, 0.16, { key: S.wood, tint: 0x5a3826 }); for (const s of [-1, 1]) k.box(x + s * 3.15, 0, -0.9, 0.14, 2.5, 0.14, { key: S.wood, tint: 0x5a3826 });
            for (let i = 0; i < 8; i++) k.box(x - 2.975 + i * 0.85, 2.5, 0.4, 0.85, 0.12, 3.9, { key: S.plaster, tint: i % 2 ? 0xf0e4cc : q[1], under: true });
            for (let i = 0; i < 8; i++) k.box(x - 2.975 + i * 0.85, 2.12, -1.52, 0.85, 0.4, 0.05, { key: S.plaster, tint: i % 2 ? 0xf0e4cc : q[1] });
            k.txt(x, 2.72, -1.4, 5.4, 0.86, 180, q[2], q[4], q[3], { ds: true }); k.box(x, 2.62, -1.34, 5.9, 1.06, 0.08, { key: S.wood, tint: 0x33211a });
            k.box(x, 2.38, 0.4, 5.6, 0.07, 0.12, { tint: 0xffd59a, glow: 1, under: true }); });
        const cov = [0xd8483a, 0xf0c04a, 0x3a7fae, 0xf0e4cc, 0x7a4a9a, 0x2f8f6a]; for (let c = 0; c < 4; c++) { k.box(-11.1 + c * 1.55, 1.08, 0.3, 1.2, 0.2, 0.8, { key: S.wood, tint: 0x8a6446 }); for (let i = 0; i < 9; i++) k.box(-11.1 + c * 1.55, 1.14, 0 + i * 0.075, 0.95, 0.42, 0.03, { key: S.plaster, tint: cov[(i * 5 + c * 2) % 6] }); }
    });
    block(10.5, -91, 122.5, -87.5, 122.5, 3.5, 2.4); block(10.5, -77, 122.5, -73.5, 122.5, 3.5, 2.4);
    [[-77.2, 0], [-75.4, 12], [-73.4, 350]].forEach(q => prop('newspaper_bundles', q[0], 121.85, q[1], { up: 1.08, noBlock: true })); prop('home_gramophone', -86.6, 121.75, 200, { up: 1.08, noBlock: true });
    light(-89.2, 2.1, 120, L.amber, 1.5, 11); light(-75.2, 2.1, 120, L.amber, 1.5, 11); prop('picnic_table', -82.25, 117.6, 12); prop('string_lights', -82.25, 121.9, 0, { span: 7 });

    /* ═════════ THE UNIVERSITY ═════════ */
    /* THE THINKER'S LAWN (Bookshops): a bust on a checkered floor, roses at its corners */
    place('U-bust', -276.5, -31.5, k => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.slab(-4.375 + 1.75 * i, -4.375 + 1.75 * j, 1.73, 1.73, (i + j) % 2 ? { key: S.pale, tint: 0xe88fb0 } : { key: S.pale, tint: 0xf4ece4 });
        for (const s of [-1, 1]) { k.slab(0, s * 5.45, 11.3, 0.4, { key: S.pale, tint: 0x4a8f8a, up: 0.06 }); k.slab(s * 5.45, 0, 0.4, 10.5, { key: S.pale, tint: 0x4a8f8a, up: 0.06 }); } });
    prop('dc_big_bust', -278.25, -33.25, 180); [[-281.75, -36.75], [-271.25, -36.75], [-271.25, -26.25]].forEach(q => prop('rose_bed', q[0], q[1], 0));
    light(-280, 0.8, -29.6, L.pink, 1.8, 14); light(-274.4, 0.8, -35.4, L.teal, 1.8, 14);

    /* THE ORRERY (Research lab): brass planets over a night-blue disc with the twelve houses round it */
    place('U-orrery', -255.5, 31.5, k => { k.ring(6.9, 0.05, 0.03, { key: S.dark, tint: 0x5a68b0 }); k.ring(7.1, 6.75, 0.07, { key: S.metal, tint: 0xc89b52 }); k.ring(5.1, 4.95, 0.06, { key: S.metal, tint: 0xc89b52 });
        for (let i = 0; i < 12; i++) { const a = i * 30 * D2R, x = Math.cos(a), z = Math.sin(a); k.box(x * 5.9, 0, z * 5.9, 1.6, 0.055, 0.1, { key: S.metal, tint: 0xc89b52, ry: i * 30 }); k.cyl(Math.cos(a + 0.26) * 5.95, 0, Math.sin(a + 0.26) * 5.95, 0.34, 0.06, { key: S.pale, tint: 0xf4ecd8, glow: 0.35 }); }
        k.cyl(0, 0, 0, 3.3, 0.5, { key: S.conc, tint: 0xb8b0a8, seg: 32 }); });
    prop('dc_big_orrery', -255.5, 31.5, 0, { up: 0.5 }); light(-259.6, 1, 27.6, L.blue, 1.8, 15); light(-251.6, 1, 35.4, L.amber, 1.6, 14);

    /* THE HAND (Psychology): marble, palm up, an eye in it, in a bed of flowers */
    place('U-hand', -189, 31.5, k => { k.ring(4.8, 4.5, 0.12, { key: S.pale, tint: 0xd8c8e8 }); k.ring(4.5, 0.05, 0.03, { key: S.pale, tint: 0xb8a0d0 }); });
    prop('dc_hand', -189, 31.5, 90); for (let i = 0; i < 10; i++) { const a = (i * 36 + 14) * D2R; if (Math.cos(a) < -0.4) continue; /* the pavement */ prop('wild_flowers', -189 + Math.cos(a) * 5.4, 31.5 + Math.sin(a) * 5.4, i * 71 % 360, { h: 0.5 }); }
    light(-192.6, 0.9, 27.8, L.violet, 1.8, 13); light(-185.6, 0.9, 35, L.pink, 1.5, 13);

    /* THE CULTURES (Research annex): a microscope over the lawn, its glass dishes in the grass */
    place('U-scope', -217, 73.5, k => { const D = [[4.1, -1.4, 1.3, 0x7dff9a], [-3.9, 1.6, 1.4, 0xff7ac0], [4.6, 2.2, 1.0, 0x6fe0ff], [-1.6, 5.2, 1.2, 0xffc45a], [-4.6, -1.8, 0.8, 0xb08aff]];
        k.cyl(0, 0, 0, 2.4, 0.2, { key: S.conc, tint: 0xd0ccd4, seg: 28 }); D.forEach((d, n) => { k.cyl(d[0], 0, d[1], d[2], 0.16, { key: S.pale, tint: 0xdfeef4, seg: 24 }); k.cyl(d[0], 0.16, d[1], d[2] * 0.9, 0.02, { key: S.pale, tint: d[3], glow: 0.4, seg: 24 });
            for (let i = 0; i < 6; i++) { const a = i * 2.4 + n, r = d[2] * (0.25 + 0.09 * i); k.cyl(d[0] + Math.cos(a) * r, 0.17, d[1] + Math.sin(a) * r, 0.09 + (i % 3) * 0.05, 0.05, { key: S.pale, tint: 0xf8f4ff, glow: 0.5, seg: 8 }); } }); });
    prop('dc_big_scope', -217, 73.5, 60, { up: 0.2 }); light(-213.4, 0.9, 71.4, L.green, 1.8, 14); light(-220.6, 0.9, 76.4, L.pink, 1.3, 12);

    /* THE STORM (Clinic lawn, beside the Museum of Natural Disasters): the bronze tornado, a spiral of stone in the grass to its foot */
    place('U-storm', -276.5, 122.5, k => { for (let i = 0; i < 26; i++) { const a = i * 0.42, r = 2.6 + i * 0.19; k.box(Math.cos(a) * r, 0, Math.sin(a) * r * 0.42, 1.25 - 0.01 * i, 0.06, 0.62, { key: S.conc, tint: i % 2 ? 0x8fb8b4 : 0xc8c0b4, ry: a / D2R + 90 }); } k.cyl(0, 0, 0, 2.3, 0.08, { key: S.conc, tint: 0xc8c0b4, seg: 28 }); });
    prop('dc_tornado', -276.5, 122.5, 180); light(-280.1, 0.9, 119.8, L.teal, 1.8, 15); light(-272.7, 0.9, 124.4, L.tang, 1.6, 14);

    /* THE READING LIST (Campus gate): a shelf of books as tall as a house, standing on the lawn; one lies open on the stack beside them */
    { const X = -320.25, Z = 122.5, M = 17, B = [['01', 0.072, 0.25], ['016', 0.053, 0.275], ['013', 0.06, 0.25], ['020', 0.059, 0.245], ['023', 0.072, 0.25], ['04', 0.046, 0.225]]; let x = X - 3.25;
      B.forEach((b, i) => { x += b[1] * M / 2 + 0.03; prop('home_single_book_' + b[0], x, Z + [0, 0.15, -0.1, 0.05, -0.15, 0.1][i], 0, { h: r3(b[2] * M), noBlock: true }); x += b[1] * M / 2; });
      block(12.25, X - 1.75, Z, X + 1.75, Z, 3.5, 4.4); light(X - 3, 0.9, Z - 3.2, L.amber, 1.8, 14); light(X + 3.2, 0.9, Z - 3.2, L.violet, 1.6, 13);
      place('U-shelf', X, Z, k => { k.box(0, 0, 0, 7.6, 0.3, 4.0, { key: S.wood, tint: 0x7a4a30 }); k.box(0, 0.3, 0, 7.3, 0.04, 3.7, { key: S.wood, tint: 0x5a3422 }); });
      prop('psx_book_mp_4', -314, 120.6, 70, { span: 3, noBlock: true }); prop('psx_open_book_mp_1', -314, 120.6, 20, { span: 2.6, up: 0.54, noBlock: true }); }
    windows('U-win-museum', -266.08, 121, 'w', [-2.4, 2.4], { glass: [0x9fe8ff, 0xffc890], w: 2.2, h: 3.4, y: 1.5 });
    windows('U-win-annex', -230.92, 63, 'e', [-9.2, -4.6, 0, 4.6, 9.2], { glass: [0x9fffd0, 0xffd890, 0xb8a0ff], w: 2.8, h: 1.7, y: 1.4 });
    return { tally, say };
};
