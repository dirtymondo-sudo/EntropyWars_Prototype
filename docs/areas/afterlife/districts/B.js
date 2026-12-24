/* THE VATICAN · B · THE BASILICA (6 plots: P01-01 P02-01 P03-01 P01-02 P02-02 P03-02 of room `site_prebuilt_vatican_plots`)
   THE ZONE'S PILOT DISTRICT. One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js (shared: a note first).
   THE IDEA: St Peter's at its own scale, a Latin cross 112 m long with its floor seven steps over the Square: the apse and the chair in the
   west, the dome over the crossing, the nave and its two aisles, the narthex behind the front, the steps down to the Square.
   THE SQUARES (room squares, sx west to east, sy north to south; the floor stands at 1.75 m):
     apse sx 13-16 (a curve) · crossing + transepts sx 16-23 x sy 13-34 · nave sx 24-41 x sy 17-30 (columns on sy 20 and sy 27, the middle
     aisle sy 23-24) · narthex sx 42-44 x sy 15-32 · the steps sx 45-47 x sy 16-31 (the tool's stair).
   Notes, passes, decisions: docs/notes/areas-complexes.md "THE AFTERLIFE, THE BASILICA". */
'use strict';
const KIT = require('../vatican-kit.js'), M = KIT.M, r2 = v => Math.round(v * 100) / 100;
/* THE BALDACHIN'S FOUR COLUMNS (2026-12-01, mondo: "The pillars also need to be spread out, they are also blocking the view" of THE
   RESURRECTION from the nave): were on the four squares round the altar (19-20 x 23-24), now one square further out each way along x and two
   along z (18 / 21 x 21 / 26), clear of the statue's 17 m width seen down the nave; the canopy grows to match (BW x BD over its columns). */
const BALD = [[18, 21], [21, 21], [18, 26], [21, 26]], BW = 10.5, BD = 17.5;
const FY = 1.75, WH = 22.75, MARB = 'urban:PlasterWallPainted1a', TRAV = 0xfff8ea, LEAD = 0xa9bcc8;
exports.build = ctx => { exports.build2(ctx); const { gx, gz, cell, W, H, wall, look, door } = ctx;
    const isB = (x, y) => x >= 0 && y >= 0 && x < W && y < H && cell[y][x] === 'B';
    /* THE WALLS: every side of a floor square that faces a square that is not the floor. The front (x = 45) keeps four doorways a square wide
       (two in the middle, one each side); the narthex opens to the nave through three arches. Merged along each line, bumped as ghosts, drawn
       below (the apse is drawn as a curve). */
    const DOORS = { 45: [[19, 20], [23, 25], [28, 29]], 42: [[18, 20], [22, 26], [28, 30]] }, runs = [];
    const gap = (line, y) => (DOORS[line] || []).some(q => y >= q[0] && y < q[1]);
    for (let x = 12; x <= 46; x++) { let s = null; for (let y = 12; y <= 36; y++) { const on = (isB(x, y) !== isB(x - 1, y)) && !gap(x, y); if (on && s == null) s = y; if (!on && s != null) { runs.push(['v', x, s, y, 0, isB(x, s) ? -1 : 1]); s = null; } } }
    for (let y = 12; y <= 36; y++) { let s = null; for (let x = 12; x <= 46; x++) { const on = isB(x, y) !== isB(x, y - 1); if (on && s == null) s = x; if (!on && s != null) { runs.push(['h', y, s, x, 0, isB(s, y) ? -1 : 1]); s = null; } } }
    for (let y = 15; y < 33; y++) if (!gap(42, y) && isB(42, y) && isB(41, y)) { let e = y; while (e < 33 && !gap(42, e) && isB(41, e)) e++; runs.push(['v', 42, y, e, 1, 0]); y = e; }   // the wall between the narthex and the nave
    runs.forEach(r => r[0] === 'v' ? wall(gx(r[1]), gz(r[2]), gx(r[1]), gz(r[3]), FY, WH) : wall(gx(r[2]), gz(r[1]), gx(r[3]), gz(r[1]), FY, WH));
    /* the front's doors: bronze leaves that swing (PASS 1) */
    [19, 23, 24, 28].forEach(sy => door(gx(45), gz(sy + 0.5), 90, { double: true, y: FY, leaf: 'leaf_wooden' }));
    KIT.look(ctx, 'basilica', 0, 0, 0, 0, a => {
        const TOP = FY + WH, n8 = (x, z, nx, nz) => a.wall(x, z, nx, nz);
        runs.forEach(r => { const v = r[0] === 'v', apse = v ? r[1] < 16 : (r[2] < 16 && r[3] <= 16); if (apse) return; const L = (r[3] - r[2]) * 3.5, mid = v ? (gz(r[2]) + gz(r[3])) / 2 : (gx(r[2]) + gx(r[3])) / 2, line = v ? gx(r[1]) : gz(r[1]), out = r[5] || 1;
            const F = v ? n8(line, mid, out, 0) : n8(mid, line, 0, out);
            if (r[4]) { F.box(0, FY, 0, L + 0.7, 12, 0.7, 'smo'); return; }
            if (v && r[1] === 45) return;
            F.box(0, 0, 0, L + 0.7, TOP, 0.7, 'ash'); F.box(0, 0, 0.4, L + 1.1, 2.3, 0.5, 'rust'); F.box(0, 2.3, 0.4, L + 1.3, 0.35, 0.8, 'smo');
            F.cor(0, TOP - 3.2, L + 0.4, 1.35); F.bal(0, TOP - 0.1, 0.4, L, 7);
            /* bays of 7 m: a giant pilaster on each side, a pedimented window below, a round-headed one above */
            const n = Math.max(1, Math.round(L / 7)), bw = L / n;
            for (let i = 0; i <= n; i++) F.pil(-L / 2 + i * bw, 2.65, 1.5, TOP - 5.85);
            for (let i = 0; i < n; i++) { const c = -L / 2 + (i + 0.5) * bw; F.win(c, FY + 3.4, 2.1, 4.9, i % 2 ? 'g' : 'f'); F.win(c, FY + 12.2, 2, 5, 'r');
                F.quad(c, FY + 3.4, -0.37, 0.01, 0.01, 'smo'); const q = F.at(c, -0.38); a.P.push(Object.assign({}, { s: 'quad', p: [r2(q[0]), FY + 3.4, r2(q[1])], size: [2.1, 4.9], ry: r2(F.ry + 180) }, { key: 'urban:GlassWindowTall1a-Glow', tint: [0x6aa0ff, 0xff7a5a, 0xffd050, 0x70d890][i % 4], glow: 0.9, gain: 1.4, uv: [1.05, 2.45], win: 'keep' })); } });
        /* THE APSE: a curved wall with its own pilasters and windows, its cornice and its half dome */
        const ax = gx(16.4), az = gz(24), arc = { arc: 180, a0: 90, seg: 20 };
        a.cyl(ax, 0, az, 17.6, TOP, 'ash', Object.assign({ ri: 17, ds: true, cap: false }, arc)); a.cyl(ax, 0, az, 18.1, 2.3, 'rust', Object.assign({ ri: 17.2 }, arc)); a.cyl(ax, TOP - 3.2, az, 17.95, 0.75, 'smo', Object.assign({ ri: 17.2 }, arc)); a.cyl(ax, TOP - 1.65, az, 18.4, 0.95, 'dent', Object.assign({ ri: 17.2, uv: [2.1, 0.95] }, arc)); a.cyl(ax, TOP - 0.7, az, 19.2, 0.6, 'smo', Object.assign({ ri: 17 }, arc));
        a.dome(ax, TOP, az, 17.8, 10, 'lead', { arc: 180, a0: 90, ds: true, seg: 20, roof: true });
        for (let i = 0; i <= 6; i++) { const t = (90 + i * 30) * Math.PI / 180, F = n8(ax + Math.cos(t) * 17.55, az + Math.sin(t) * 17.55, Math.cos(t), Math.sin(t)); F.pil(0, 2.65, 1.5, TOP - 5.85); if (i < 6) { const u = t + Math.PI / 12, G2 = n8(ax + Math.cos(u) * 17.5, az + Math.sin(u) * 17.5, Math.cos(u), Math.sin(u)); G2.win(0, FY + 3.4, 2.1, 4.9, 'g'); G2.win(0, FY + 12.2, 2, 5, 'r'); } }
        /* THE ROOFS: a pitched lead roof over the nave and the transepts, flat lead behind the balustrades over the aisles */
        a.flat(gx(34.5), TOP + 0.05, az, 73.5, 49.6, 'ribs', { roof: true }); a.roof('gable', gx(34.3), TOP, az, 74, 5.2, 27, 'ribs', { roof: true, keyEnd: M.ash[0] });
        a.roof('gable', gx(20), TOP, az, 77.4, 6, 28.6, 'ribs', { ry: 90, roof: true, keyEnd: M.ash[0] });
        [-1, 1].forEach(s => { const F = n8(gx(20), az + s * 38.6, 0, s); F.gable(0, TOP - 0.1, 0.3, 29.6, 6.6, 1.3, 'smo', { roof: true }); F.quad(0, TOP + 0.7, 1, 4, 4, 'warm', { roof: true }); });
        /* THE DOME: a square foot, a tall drum of sixteen windows between paired columns, the attic, the ribbed shell, the lantern */
        const dx = gx(20), rf = { roof: true };
        a.box(dx, TOP, az, 34, 11.2, 34, 'ash', rf); a.box(dx, TOP + 11.2, az, 35.4, 0.7, 35.4, 'smo', { roof: true, under: true }); a.cyl(dx, TOP + 11.9, az, 18.4, 1.4, 'smo', { seg: 32, roof: true });
        const DY = TOP + 13.3, DR = 15.6; a.cyl(dx, DY, az, DR, 13, 'ash', { seg: 32, roof: true });
        for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8, F = n8(dx + Math.cos(t) * DR, az + Math.sin(t) * DR, Math.cos(t), Math.sin(t)); F.win(0, DY + 2.6, 2.1, 6, i % 2 ? 'g' : 'f', { d: 0.1 });
            const u = t + Math.PI / 16, G2 = n8(dx + Math.cos(u) * DR, az + Math.sin(u) * DR, Math.cos(u), Math.sin(u)); G2.box(0, DY, 0.9, 2.5, 11.2, 1.6, 'ash'); [-0.75, 0.75].forEach(k => G2.col(k, DY, 2, 0.52, 11.2, 'smo', { seg: 8 })); G2.box(0, DY + 11.2, 1.4, 3.2, 1.5, 3, 'smo', { under: true }); }
        a.cyl(dx, DY + 11.2, az, DR + 0.6, 1.5, 'dent', { seg: 32, roof: true, uv: [2.4, 1.5] }); a.cyl(dx, DY + 12.7, az, DR + 1.4, 0.6, 'smo', { seg: 32, roof: true }); a.cyl(dx, DY + 13.3, az, DR + 0.1, 2.6, 'ash', { seg: 32, roof: true }); a.cyl(dx, DY + 15.9, az, DR + 0.7, 0.7, 'smo', { seg: 32, roof: true });
        a.ribbed(dx, DY + 16.6, az, DR - 0.2, 21);
        /* the two small domes on the nave's shoulders */
        [[27.5, 18.7], [27.5, 29.3]].forEach(q => { const x = gx(q[0]), z = gz(q[1]); a.box(x, TOP, z, 11, 2.4, 11, 'ash', rf); a.box(x, TOP + 2.4, z, 11.8, 0.4, 11.8, 'smo', rf); a.cyl(x, TOP + 2.8, z, 4.4, 5, 'ash', { seg: 16, roof: true }); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; a.wall(x + Math.cos(t) * 4.35, z + Math.sin(t) * 4.35, Math.cos(t), Math.sin(t)).quad(0, TOP + 3.6, 0.1, 1.4, 3, 'glass'); const u = t + Math.PI / 8; a.col(x + Math.cos(u) * 4.8, TOP + 2.8, z + Math.sin(u) * 4.8, 0.32, 5, 'smo', { seg: 6 }); } a.cyl(x, TOP + 7.8, z, 5.3, 0.7, 'smo', { seg: 16, roof: true }); a.ribbed(x, TOP + 8.5, z, 4.5, 5.4, { n: 8 }); });
        /* THE FRONT (east): eight giant columns, the deep porch arches, the balconies, the entablature with its words, the pediment, the attic, the two clocks */
        const fx = gx(45), F = n8(fx, az, 1, 0), FW = 64.4, U = sy => az - gz(sy);   // u runs north
        [[15, 19], [20, 23], [25, 28], [29, 33]].forEach(q => F.box((U(q[0]) + U(q[1])) / 2, 0, 0, (q[1] - q[0]) * 3.5, FY + 18, 0.8, 'ash'));
        [[19, 20], [23, 25], [28, 29]].forEach(q => { const u = (U(q[0]) + U(q[1])) / 2, w = (q[1] - q[0]) * 3.5, mid = w > 4; F.box(u, FY + 4.4, 0, w, 13.6, 0.8, 'ash'); [-1, 1].forEach(s => F.col(u + s * (w / 2 - 0.05), FY, 0.85, 0.42, 4.6, 'rose', { seg: 10 })); F.box(u, FY + 4.6, 0.8, w + 1.5, 0.8, 1.2, 'smo', { under: true });
            F.box(u, FY + 6.6, 1.1, mid ? 6 : 4, 0.4, 2, 'smo', { under: true }); F.bal(u, FY + 7, 1.8, mid ? 5.6 : 3.6, 9); F.win(u, FY + 7.4, mid ? 3 : 2.2, mid ? 6.4 : 5.2, mid ? 'r' : 'g', { glass: mid ? 'warm' : 'glass', d: 0.46 }); if (mid) { F.box(u, FY + 5.4, 0.42, 3.4, 1.1, 0.12, 'gold');  } });
        [17, 21.5, 26.5, 31].forEach(sy => { F.win(U(sy), FY + 9, 1.7, 3.6, 'g', { d: 0.46 }); F.arch(U(sy), FY + 0.6, 0.45, 2.9, 5.6, 0.5, [1.9, 3.7], 'smo', { ends: true, top: true }); F.quad(U(sy), FY + 0.6, 0.42, 1.9, 4.7, 'rose'); });
        [15.4, 18.3, 20.5, 22.5, 25.5, 27.5, 29.7, 32.6].forEach(sy => { F.box(U(sy), 0, 1.5, 3.1, FY + 1.5, 3.1, 'smo'); F.col(U(sy), FY + 1.5, 1.5, 1.2, 16.5, 'smo', { seg: 16 }); });
        F.box(0, FY + 18, 1.3, FW, 1, 3.7, 'smo', { under: true }); F.box(0, FY + 19, 1.2, FW, 1.7, 3.5, 'wht'); F.sign('IN HONOREM PRINCIPIS APOSTOLORVM', 0, FY + 19.15, 2.98, 44, 1.4, '#5a4a34', '#efe6d2'); F.box(0, FY + 20.7, 1.5, FW + 0.6, 0.8, 4.4, 'dent', { under: true, uv: [1.9, 0.8] }); F.box(0, FY + 21.5, 1.8, FW + 1.6, 0.5, 5.4, 'smo', { under: true });
        F.gable(0, FY + 22, 1.6, 26, 5, 4, 'smo', { keyEnd: M.ash[0], tintEnd: 0xfff0d6 }); F.gable(0, FY + 22.6, 3.72, 20, 3.6, 0.2, 'rose'); a.cyl(fx + 3.9, FY + 23.2, az, 1.1, 0.25, 'gold', { seg: 14, ry: 0 });
        F.box(0, FY + 22, 0, FW, 5, 1.8, 'ash'); [16.3, 19.3, 28.7, 31.7].forEach(sy => F.win(U(sy), FY + 23, 1.7, 2.6, 'f')); F.box(0, FY + 27, 0.3, FW + 0.8, 0.6, 2.8, 'smo', { under: true }); F.bal(0, FY + 27.6, 0.9, FW, 5);
        [-1, 1].forEach(s => { const u = s * (FW / 2 - 4.2); F.box(u, FY + 27.6, 0.4, 7, 5.4, 1.6, 'smo'); F.gable(u, FY + 33, 0.4, 7.6, 1.6, 2, 'smo'); const q = F.at(u, 1.3); a.P.push({ s: 'cyl', p: [r2(q[0]), FY + 30.4, r2(q[1])], r: 0.1, h: 0.1, key: 'gold', tint: 0xffffff }); });
        [[46.5, 15.5], [46.5, 32.5]].forEach(q => { a.box(gx(q[0]), 0, gz(q[1]), 3.4, 3, 3.4, 'ash'); a.box(gx(q[0]), 3, gz(q[1]), 3.5, 0.35, 3.5, 'smo'); });
    });
};
/* PASS 2, THE INSIDE (drawn; the walker's blockers are the dress stage's): the nave's two entablatures on their columns and its gilt barrel
   vault, the aisles' flat coffers, the crossing's four piers and the inside of the dome, the transepts' vaults, the apse's shell and glory,
   the baldachin over the altar, the galleries ("the galleries are closed"), the red runner. */
exports.build2 = ctx => { const { gx, gz, mx, mz, look, wall, mark } = ctx, G = 'gold', GT = 0xf0dca0, P1 = 'hz_wall_01', W1 = 0xffffff, CF = 'urban:PlasterMoulding1b', CT = 0xffd070, RO = 'hz_stone_13';
    const CH = 16.4;   // the top of the nave's columns (15 m + base + capital) over the floor
    look('basilica_in', 0, 0, 0, FY, a => {
        /* the nave: an entablature along each row of columns, the clerestory wall over it, the barrel vault between them, the aisles' ceilings */
        [20.5, 27.5].forEach((sy, i) => { const z = gz(sy), s = i ? 1 : -1;
            a.box(gx(33), CH, z, 63, 1.5, 1.7, P1, W1, { glow: 0.5 }); a.box(gx(33), CH + 1.5, z + s * 0.2, 63, 0.5, 2.2, G, GT, { glow: 0.45 });
            a.box(gx(33), CH + 2, z + s * 0.35, 63, WH - CH - 2, 0.6, P1, W1, { glow: 0.45, uv: [7, 7] });
            a.quad(gx(33), CH + 1.9, gz(i ? 29.25 : 18.75), 63, 12.2, CF, CT, { flat: true, ds: true, roof: true, uv: 6.1, glow: 0.4, gain: 1.6 }); });
        a.roof('barrel', gx(33), CH + 2, gz(24), 63, 4.3, 22.6, CF, CT, { ds: true, ends: false, seg: 12, uv: 7, glow: 0.4, gain: 1.6 });
        for (let x = 25; x <= 41; x += 2) a.roof('barrel', mx(x), CH + 1.9, gz(24), 0.9, 4.4, 22.7, P1, W1, { ds: true, ends: false, seg: 12, glow: 0.5 });   // the vault's ribs, one over each pair of columns
        /* the transepts' vaults (north and south of the crossing) and the narthex's ceiling */
        [[13, 20], [28, 35]].forEach(q => a.roof('barrel', gx(20), CH + 2, (gz(q[0]) + gz(q[1])) / 2, (q[1] - q[0]) * 3.5, 4.3, 27.4, G, GT, { ry: 90, ds: true, ends: false, seg: 12, uv: 3.5, glow: 0.4 }));
        a.quad(gx(43.5), 12, gz(24), 10.2, 62.4, G, 0xd8c890, { flat: true, ds: true, roof: true, uv: 3.5, glow: 0.35 });
        /* THE CROSSING: four piers, four arches' beams, the ring, the inside of the drum (its windows lit) and of the dome, the oculus' glow */
        [[17, 20], [22, 20], [17, 27], [22, 27]].forEach(q => { a.box(mx(q[0]), 0, mz(q[1]), 3.4, CH + 1.5, 3.4, P1, W1, { glow: 0.4, uv: [3.5, 7] }); a.box(mx(q[0]), 1.6, mz(q[1]), 3.5, 12.6, 2.2, RO, 0xffc0b0, { glow: 0.25, uv: 4, gain: 1.2 }); a.box(mx(q[0]), 1.6, mz(q[1]), 2.2, 12.6, 3.5, RO, 0xffc0b0, { glow: 0.25, uv: 4, gain: 1.2 }); a.box(mx(q[0]), 0, mz(q[1]), 3.8, 1.2, 3.8, 'marble_2', 0xe8dcc8, { glow: 0.3 }); a.box(mx(q[0]), CH + 1.5, mz(q[1]), 3.9, 0.6, 3.9, G, GT, { glow: 0.45 }); });
        const dx = gx(20), dz = gz(24);
        a.cyl(dx, CH + 2.1, dz, 14.6, 1.6, G, GT, { ri: 12.6, seg: 32, glow: 0.45, roof: true });
        a.cyl(dx, CH + 3.7, dz, 12.8, 11.3, P1, W1, { ri: 12.5, seg: 32, ds: true, cap: false, glow: 0.5, roof: true });
        a.box(0, 0, 0, 0, 0, 0, 'urban:GlassWindowTall1a', 0xfff0c0, { size: [0.2, 6.5, 2.4], ring: { n: 16, r: 12.45, a0: 11.25 }, roof: true, p: [dx, FY + WH + 6 - FY, dz], glow: 0.95 });
        a.dome(dx, CH + 15, dz, 12.6, 14.5, CF, CT, { seg: 32, rings: 12, ds: true, roof: true, glow: 0.45, uv: 7, gain: 1.6 });
        a.sign('TV ES PETRVS ET SVPER HANC PETRAM', dx, CH + 2.5, dz + 12.55, 30, 1.1, '#2a2a6a', '#e8c860', 'marc', { ry: 180, roof: true });
        /* THE APSE: its gilt shell inside, the glory window over the chair, the chair's dais */
        a.dome(gx(16.4), WH - 0.4, dz, 16.6, 8.4, G, GT, { arc: 180, a0: 90, ds: true, seg: 20, roof: true, glow: 0.4 });
        /* (2026-12-01) the glory window rides 6.4 m higher: THE RESURRECTION (dress) now stands under it, the window a halo over the figure's head */
        a.cyl(gx(13.4), 15.9, dz, 2.6, 0.2, G, 0xffe9a0, { seg: 24, glow: 1, rx: 90 }); a.box(gx(13.5), 12.6, dz, 0.3, 6.8, 4.6, 'urban:GlassWindowTall1a', 0xffd880, { glow: 1 });
        a.box(gx(14.4), 0, dz, 4.4, 0.35, 9, 'marble_2', 0xe8dcc8, { glow: 0.3 }); a.box(gx(14.1), 0.35, dz, 3.4, 0.35, 7, 'marble_2', 0xf0e4d0, { glow: 0.3 });
        /* THE BALDACHIN over the altar: four twisted bronze columns on marble pedestals, the canopy, the orb and cross */
        BALD.forEach(q => { a.box(mx(q[0]), 0, mz(q[1]), 1.5, 1.6, 1.5, 'marble_2', 0xe8dcc8, { glow: 0.3 }); a.cyl(mx(q[0]), 1.6, mz(q[1]), 0.5, 8.6, G, 0x7a5a30, { seg: 10, glow: 0.35 });
            for (let k = 0; k < 6; k++) a.cyl(mx(q[0]), 2.2 + k * 1.4, mz(q[1]), 0.6, 0.35, G, 0xc8a050, { seg: 10, glow: 0.5 }); a.box(mx(q[0]), 10.2, mz(q[1]), 1.5, 0.7, 1.5, G, 0xc8a050, { glow: 0.5 }); });
        a.box(dx, 10.9, dz, BW + 1.6, 0.8, BD + 1.6, G, 0x7a5a30, { glow: 0.35 }); a.box(dx, 11.7, dz, BW + 2, 0.3, BD + 2, G, 0xc8a050, { glow: 0.5 }); a.roof('pyramid', dx, 12, dz, BW * 0.75, 2.4, BD * 0.75, G, 0x7a5a30, { roof: false, glow: 0.35 });
        a.dome(dx, 14.4, dz, 0.5, 0.5, G, 0xe8c860, { glow: 0.6 }); a.box(dx, 14.9, dz, 0.16, 1.5, 0.16, G, 0xe8c860, { glow: 0.6 }); a.box(dx, 15.8, dz, 0.9, 0.16, 0.16, G, 0xe8c860, { glow: 0.6 });
        a.box(dx, 0, dz, 9.4, 0.3, 9.4, 'marble_2', 0xe8dcc8, { glow: 0.3 });                                            // the altar's step
        a.box(gx(20), 0, gz(13) + 1, 14.5, 2.3, 1.7, 'wood', 0x6a4428, { glow: 0.2 }); a.box(gx(20), 2.3, gz(13) + 0.8, 15, 0.3, 1.3, G, GT, { glow: 0.45 });   // the organ's case under its pipes (north transept)
        /* THE GALLERIES: a shelf and its balustrade along each aisle's wall and round the transepts' ends, 9.6 m up, no way to them */
        [[gx(33), gz(17) + 0.9, 63, 1.4], [gx(33), gz(31) - 0.9, 63, 1.4]].forEach(q => { a.box(q[0], 9.6, q[1], q[2], 0.4, q[3], P1, W1, { glow: 0.5 }); a.box(q[0], 10, q[1] + (q[1] < gz(24) ? 0.55 : -0.55), q[2], 1, 0.2, P1, W1, { glow: 0.5 }); a.box(q[0], 9.2, q[1], q[2], 0.4, q[3] - 0.5, G, GT, { glow: 0.4 }); });
        /* the red runner up the middle aisle and the marble rounds on the floor */
        a.quad(gx(33.5), 0.04, dz, 59.5, 3.4, 'carpet_4', 0xb02a2a, { flat: true, uv: 3.5 });
    });
    [[20, 24, 4.6, 0xb89a50], [33, 24, 0, 0], [43.5, 24, 3.2, 0x9a5a4a]].forEach(q => { if (q[2]) { mark({ k: 'ring', x: gx(q[0]), z: gz(q[1]), r: q[2], w: 0.5, color: q[3], a: 0.85 }); mark({ k: 'ring', x: gx(q[0]), z: gz(q[1]), r: q[2] + 1.6, w: 0.25, color: q[3], a: 0.7 }); } });
    /* the piers and the baldachin's columns stop the walker */
    [[17, 20], [22, 20], [17, 27], [22, 27]].forEach(q => { wall(gx(q[0]), mz(q[1]), gx(q[0] + 1), mz(q[1]), FY, 6, { t: 3.4 }); });
    BALD.forEach(q => wall(mx(q[0]) - 0.6, mz(q[1]), mx(q[0]) + 0.6, mz(q[1]), FY, 4, { t: 1.2 }));
};
exports.dress = ctx => { const { P, at, gx, gz, mx, mz } = ctx;
    /* the nave's two rows of columns (blockers on whole squares), the pews either side of the middle aisle */
    for (let x = 25; x <= 41; x += 2) { P('greek_column', x, 20, { h: 15 }); P('greek_column', x, 27, { h: 15 }); }
    for (let x = 26; x <= 38; x += 2) { P('catholic_pew', x, 22, { face: 270 }); P('catholic_pew', x, 25, { face: 270 }); }
    /* the crossing: the altar under the dome on its dais, the four piers */
    [[17, 20], [22, 20], [17, 27], [22, 27]].concat(BALD).forEach(q => ctx.take(q[0], q[1]));   // the piers, the baldachin's four columns (drawn, build2)
    at('stone_altar', gx(20), gz(24), { y: FY + 0.3, face: 90 }); at('candelabra', gx(20) - 1.2, gz(24) - 2.9, { y: FY + 0.3 }); at('candelabra', gx(20) - 1.2, gz(24) + 2.9, { y: FY + 0.3 }); at('meshy_bible', gx(20), gz(24), { y: FY + 1.28, face: 90 });
    /* THE CHAIR (2026-12-01, mondo: "the chair is off to the side"): on the apse's middle line (gz(24), the line between sy 23 and 24), square
       in front of THE RESURRECTION; it takes both squares it straddles */
    at('royal_throne', mx(14), gz(24), { face: 90, h: 2.6 }); ctx.take(14, 23); ctx.take(14, 24);
    P('lectern', 23, 22, { face: 90 }); P('church_podium', 23, 25, { face: 90 });
    /* THE RESURRECTION (2026-12-01, mondo: "jesus being pulled down by damned souls and he has a reptilian head sticking out of his head. Should
       make the pope's room feel like a boss fight"): the Meshy bronze, 17 x 10 m, a wall relief across the apse behind the chair, the way the
       audience hall's bronze stands behind the papal chair. It stands in the strip between the apse's walked squares (their wall is gx(13)) and
       the drawn curve, so it takes no walked square and no door (the crypt door, sx 14 sy 24, faces east away from it). Its front is 0.25 m
       inside gx(13); the curve clears its back at both ends (at 8.5 m off the middle the curve is at gx(12.0), its back at gx(12.31)). A ghost
       wall at its back keeps a walker on the cobbles outside (sx 12, ground 0) out of it. Two uplights (light_glow: a point light, no body) at
       its foot, amber and ember red, light the bronze from below like a boss's stage. */
    at('vat_resurrection', gx(12.62), gz(24), { y: FY, face: 90, noBlock: true });
    ctx.wall(gx(12.28), gz(24) - 8.6, gx(12.28), gz(24) + 8.6, 0, FY + 6, { t: 0.3 });
    [[-4.6, 0xffa860], [4.6, 0xff6a3a]].forEach(q => at('light_glow', gx(13.55), gz(24) + q[0], { y: FY + 0.25, noBlock: true, light: { color: q[1], intensity: 2.4, dist: 15, y: 0 } }));
    /* PASS 2: the side chapels along the aisles (an altar, a painting over it, two candelabra), the organ in the north transept, tombs in the
       south one, chandeliers down the nave, the narthex's stoups and ropes */
    [27, 31, 35, 39].forEach((x, i) => { P('stone_altar', x, 17, { face: 180 }); at('painting_portrait', mx(x), gz(17) + 0.62, { y: FY + 3.4, face: 180, span: 2.6 }); if (i % 2 === 0) at('candelabra', mx(x) - 1.4, gz(17) + 1.2, {});
        P('stone_altar', x, 30, { face: 0 }); at(i % 2 ? 'painting_landscape' : 'painting_portrait', mx(x), gz(31) - 0.62, { y: FY + 3.4, face: 0, span: 2.6 }); if (i % 2) at('candelabra', mx(x) + 1.4, gz(31) - 1.2, {}); });
    for (let i = 0; i < 9; i++) at('decor_organ_pipe_white', gx(20) - 6 + i * 1.5, gz(13) + 0.7, { y: FY + 2.2, h: 4 + (4 - Math.abs(i - 4)) * 0.9 });
    P('judges_bench', 20, 14, { face: 180 }); P('instrument_harp', 18, 15); P('instrument_cello', 21, 15);
    P('sarcophagus', 19, 33, { face: 90 }); P('sarcophagus', 20, 33, { face: 90 }); at('tomb_plaque', gx(20), gz(35) - 0.45, { y: FY + 2.2, face: 0 }); P('weeping_angel', 18, 31, { face: 0 }); P('weeping_angel', 21, 31, { face: 0 });
    [28, 34, 40].forEach(x => at('crystal_chandelier', gx(x), gz(24), { y: FY + 13.5, h: 3.2 }));
    P('stone_urn', 43, 19, { h: 1.4 }); P('stone_urn', 43, 28, { h: 1.4 }); [[43, 22], [43, 25]].forEach(q => P('rope_stanchion', q[0], q[1]));

    [[16, 16], [23, 16], [16, 31], [23, 31]].forEach((q, i) => P('confessional_booth', q[0], q[1], { face: i % 2 ? 270 : 90 }));
    P('angel_statue', 43, 16, { face: 270 }); P('angel_statue', 43, 31, { face: 270 });
    [[24, 18], [24, 29], [41, 18], [41, 29]].forEach(q => P('cnd_floor_brass', q[0], q[1]));
    [[19, 13.2, 180], [20, 34.8, 0]].forEach(q => at('holy_tapestry', mx(q[0]), gz(q[1]), { y: 5, face: q[2] }));
    exports.dress3(ctx);
    /* PASS 1, the figures: thirteen on the attic (the catalogue's robed `hooded_statue`, the tall `god_statue` in the middle), two on the steps' pedestals */
    for (let i = 0; i < 13; i++) at(i === 6 ? 'god_statue' : 'hooded_statue', gx(45) + 0.6, gz(24) - 32.2 + 1.6 + i * (64.4 - 3.2) / 12, { y: 1.75 + 27.4, h: i === 6 ? 4.2 : 3.2, face: 90 });
    at('god_statue', gx(46.5), gz(15.5), { y: 3, h: 5, face: 90 }); at('god_statue', gx(46.5), gz(32.5), { y: 3, h: 5, face: 90 }); ctx.take(46, 15); ctx.take(46, 32);
};
/* PASS 3, THE DRESSING. Inside: a rug, candles and a censer at each chapel, plaques between the chapels, pews in the transepts facing the
   altar, ropes round the altar's step, stoups at the doors, the pulpit. Outside: lamp posts and benches down both flanks, planters, the
   figures at the buttresses, the bell that "is ringing" on its frame by the north transept, urns round the apse. */
exports.dress3 = ctx => { const { P, at, dec, gx, gz, mx, mz, look } = ctx;
    [27, 31, 35, 39].forEach((x, i) => { [[17, 1, 180], [30, -1, 0]].forEach(q => { const z = gz(q[0] + (q[1] > 0 ? 1 : 0)) + q[1] * 1.6;
        at('psx_carpet_mp_1', mx(x), z + q[1] * 1.2, { y: FY + 0.02, face: 90 }); at('hw_candles', mx(x) - 0.7, mz(q[0]), { y: FY + 0.96 }); at('hw_candles_2', mx(x) + 0.7, mz(q[0]), { y: FY + 0.96 });
        if (i === (q[1] > 0 ? 1 : 2)) at('item_censer', mx(x), mz(q[0]) + q[1] * 0.2, { y: FY + 0.96 }); });
        if (i === 1) { at('tomb_plaque', gx(x + 2.5), gz(17) + 0.42, { y: FY + 1.4, face: 0 }); at('tomb_plaque', gx(x + 2.5), gz(31) - 0.42, { y: FY + 1.4, face: 180 }); } });
    [18, 21].forEach(x => { P('church_pew', x, 18, { face: 180 }); P('church_pew', x, 29, { face: 0 }); });
    [[18, 22], [18, 25], [22, 22], [22, 25]].forEach(q => dec('rope_stanchion', q[0], q[1]));
    at('meshy_bible', mx(23), mz(22), { y: FY + 1.18, face: 90 }); at('candelabra', gx(14.6), gz(22.2), { y: FY + 0.7 }); at('candelabra', gx(14.6), gz(25.8), { y: FY + 0.7 });
    at('banner', gx(24) + 0.5, mz(21), { y: FY + 9, face: 90, h: 5 }); at('banner', gx(24) + 0.5, mz(26), { y: FY + 9, face: 90, h: 5 });
    /* outside, the north flank (sy 12-16) and the south flank (sy 31-35) */
    [26, 30, 34, 38].forEach((x, i) => { P('iron_lamp_post', x, 14); P('iron_lamp_post', x, 33); if (i % 2) { P('iron_garden_bench', x + 2, 15, { face: 0 }); P('iron_garden_bench', x + 2, 32, { face: 180 }); } else { P('potted_plant', x + 2, 15, { h: 1.7 }); P('potted_plant', x + 2, 32, { h: 1.7 }); } });
    [[25, 16], [41, 14], [25, 31], [41, 33]].forEach((q, i) => P('hooded_statue', q[0], q[1], { h: 3, face: i < 2 ? 0 : 180 }));
    [[12, 18], [12, 29], [13, 14], [13, 33]].forEach(q => P('stone_urn', q[0], q[1], { h: 1.5 }));
    /* the bell on its timber frame (the campanile is a stump: "then what is ringing?") */
    look('bellframe', mx(14), mz(12), 0, 0, a => { a.box(-1.2, 0, 0, 0.3, 3.2, 0.3, 'wood', 0x5a3c24); a.box(1.2, 0, 0, 0.3, 3.2, 0.3, 'wood', 0x5a3c24); a.box(0, 3.2, 0, 3, 0.3, 0.4, 'wood', 0x5a3c24); a.box(-1.2, 0, 0, 0.5, 0.2, 1.6, 'wood', 0x5a3c24); a.box(1.2, 0, 0, 0.5, 0.2, 1.6, 'wood', 0x5a3c24); });
    ctx.take(14, 12); at('ships_bell', mx(14), mz(12), { y: 1.9, h: 1.3 });
    /* the steps: lamp posts at their foot, planters at the doors */
    [[47, 15], [47, 32]].forEach(q => P('iron_lamp_post', q[0], q[1]));
};
/* PASS 4, THE AIR: thick gold dust hanging in the nave, the crossing and the transepts (it shows in the light from the dome and the doors),
   incense rising at the altar and the chair. */
exports.air = ctx => { const { airZone } = ctx;
    airZone({ sx0: 24, sy0: 17, sx1: 45, sy1: 31, kind: 'dust', color: 0xffe4a8, n: 220, speed: 0.22 });
    airZone({ sx0: 13, sy0: 13, sx1: 24, sy1: 35, kind: 'dust', color: 0xfff0c8, n: 200, speed: 0.18 });
    airZone({ sx0: 18, sy0: 22, sx1: 22, sy1: 26, kind: 'embers', color: 0xffd9a0, n: 40, speed: 0.3 });
};
exports.people = ctx => { const { native, say } = ctx;
    /* THE POPE ON THE CHAIR (2026-12-01, mondo: "yes put him on the throne, the emperor can go on the colliseum's throne"): seated in front of
       THE RESURRECTION, looking down the nave; `y` = the floor + the chair's seat at h 2.6 (0.62 x 2.6 / 1.9, less the Colosseum's 0.07) */
    ctx.npc.push({ x: ctx.mx(14), z: ctx.gz(24), y: FY + 0.78, face: 90, race: 'pope', pose: 'hqSit' });
    native('priest', 30, 18, 180, say('vatican_basilica', 'priest', 0, 'female'), { gender: 'female' });
    native('priest', 22, 23, 90, say('vatican_basilica', 'priest', 0, 'male'), { gender: 'male' });
    native('seraphim', 19, 17, 180, say('vatican_basilica', 'seraphim'));
    native('priest', 43, 21, 90, null, { gender: 'male' });
    /* ⛪ THE STAINED GLASS SAINT (2026-12-03, thread "Design the Stained Glass Saint"): her home is the Vatican; she stands in the north
       aisle under the windows, looking across the nave (a post, no lines: no lore invented) */
    native('glass saint', 33, 18, 180, null, { gender: 'female' });
};
