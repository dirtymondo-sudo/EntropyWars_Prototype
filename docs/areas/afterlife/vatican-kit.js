/* THE VATICAN'S STONE KIT (2026-12-24, the visual rebuild): the materials, the wall frame and the pieces its districts share (B, S, P, C).
   Every sheet here is one the game already has; none is changed. `gain` lifts a mid-grey picture to stone white in the game's light. */
'use strict';
const C = 3.5, r2 = v => Math.round(v * 100) / 100, D2 = Math.PI / 180;
const M = {   // key, tint, options
    ash:   ['urban:PlasterMasonry1e', 0xffe6bc, { uv: [6, 6], gain: 2.15, glow: 0.2 }],     // travertine in courses: the big walls
    rust:  ['urban:PlasterMasonry1f', 0xf4d6a4, { uv: [6, 6], gain: 1.9, glow: 0.15 }],     // deep joints: the ground storeys
    smo:   ['hz_wall_01', 0xffefd4, { uv: 5, gain: 1.2, glow: 0.22 }],                       // smooth cream stone: trims, columns
    wht:   ['calm_marble', 0xffffff, { uv: 7, gain: 1.75, glow: 0.22 }],                      // white marble
    rose:  ['hz_stone_13', 0xffc8b8, { uv: 4, gain: 1.25, glow: 0.12 }],                      // rose marble
    lead:  ['hz_wall_09', 0xb4d4d8, { uv: 7, gain: 1.35, glow: 0.12 }],                       // weathered lead: the domes
    ribs:  ['hz_wall_10', 0x9ab8be, { uv: 5, gain: 1.05, glow: 0.12 }],                       // sheet lead in rolls: the long roofs
    tile:  ['urban:MetalRoofTiles2a', 0xffb080, { uv: 3.5, gain: 2.0, glow: 0.12 }],          // terracotta
    dent:  ['urban:ConcreteMoulding1a', 0xfff2dc, { uv: [3.2, 1.6], gain: 1.75, glow: 0.2 }], // a cornice cut with teeth
    coff:  ['urban:PlasterMoulding1b', 0xffd070, { uv: 7, gain: 1.6, glow: 0.3 }],            // gilt coffers
    gold:  ['gold', 0xffffff, { uv: 3.5, gain: 1.4, glow: 0.3 }],
    glass: ['urban:GlassWindowTall1a', 0xa8d4ee, { gain: 1.9, glow: 0.28, win: 'keep', uv: [1.75, 3.5] }],   // leaded panes, the sky in them
    warm:  ['urban:GlassWindowTall1a-Glow', 0xffd890, { gain: 1.2, glow: 0.75, win: 'keep', uv: [1.75, 3.5] }],
    ocre:  ['hz_wall_04', 0xffe2b8, { uv: 7, gain: 1.15, glow: 0.18 }],                        // the palace's painted plaster
    dark:  ['hz_wall_14', 0x584838, { uv: 5, glow: 0.05 }],
};
const mat = (o, m, x) => { const q = M[m]; return Object.assign(o, { key: q[0], tint: q[1] }, q[2], x || {}); };
/* a parts list with the kit's materials: every shape takes a material's name */
function pen(P) {
    const add = (o, m, x) => { P.push(mat(o, m, x)); return o; }, p = (x, y, z) => [r2(x), r2(y), r2(z)];
    const A = { P,
        box: (x, y, z, w, h, d, m, o) => add({ s: 'box', p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, m, o),
        cyl: (x, y, z, r, h, m, o) => add({ s: 'cyl', p: p(x, y, z), r: r2(r), h: r2(h) }, m, o),
        dome: (x, y, z, r, h, m, o) => add({ s: 'dome', p: p(x, y, z), r: r2(r), h: r2(h) }, m, o),
        roof: (f, x, y, z, w, h, d, m, o) => add({ s: 'roof', form: f, p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, m, o),
        flat: (x, y, z, w, d, m, o) => add({ s: 'quad', flat: true, p: p(x, y, z), size: [r2(w), r2(d)] }, m, o),
        sweep: (path, prof, m, o) => add({ s: 'sweep', p: [0, 0, 0], path, prof: prof.map(q => [r2(q[0]), r2(q[1])]) }, m, o),
        /* a column: a base, a tapering shaft, a capital of two rolls and a slab */
        col: (x, y, z, r, h, m, o) => { const s = (o && o.seg) || 12, cm = m || 'smo'; A.box(x, y, z, r * 2.7, r * 0.5, r * 2.7, 'smo'); A.cyl(x, y + r * 0.5, z, r * 1.22, r * 0.45, 'smo', { seg: s }); A.cyl(x, y + r * 0.95, z, r, h - r * 2.85, cm, { r2: r2(r * 0.85), seg: s, cap: false });
            A.cyl(x, y + h - r * 1.9, z, r * 0.9, r * 1.35, 'smo', { r2: r2(r * 1.35), seg: s, cap: false }); A.box(x, y + h - r * 0.55, z, r * 2.9, r * 0.55, r * 2.9, 'smo', { under: true }); },
        /* a wall's own frame: u along it, d out of it; (x, z) = its middle, n = the way it faces */
        wall: (x, z, nx, nz) => { const ry = r2(Math.atan2(-nx, nz) / D2), at = (u, d) => [x + nz * u + nx * d, z - nx * u + nz * d];
            const F = { ry, at, box: (u, y, d, w, h, t, m, o) => { const q = at(u, d); return add({ s: 'box', p: p(q[0], y, q[1]), size: [r2(w), r2(h), r2(t)], ry }, m, o); },
                quad: (u, y, d, w, h, m, o) => { const q = at(u, d); return add({ s: 'quad', p: p(q[0], y, q[1]), size: [r2(w), r2(h)], ry }, m, o); },
                arch: (u, y, d, w, h, t, hole, m, o) => { const q = at(u, d); return add({ s: 'archw', p: p(q[0], y, q[1]), size: [r2(w), r2(h), r2(t)], hole: hole.map(r2), ry }, m, o); },
                gable: (u, y, d, w, h, t, m, o) => { const q = at(u, d); return add({ s: 'roof', form: 'gable', p: p(q[0], y, q[1]), size: [r2(t), r2(h), r2(w)], ry: r2(ry + 90) }, m, o); },
                col: (u, y, d, r, h, m, o) => { const q = at(u, d); A.col(q[0], y, q[1], r, h, m, o); },
                sign: (words, u, y, d, w, h, fg, bg) => { const q = at(u, d); P.push({ s: 'quad', p: p(q[0], y, q[1]), size: [w, h], ry, key: 'txt:' + words + '|' + fg + '|' + bg + '|' + r2(w / h) + '||marc', uv: 'fit', kind: 'wall', glow: 0.3 }); },
                /* a pilaster: plinth, shaft, capital */
                pil: (u, y, w, h, m) => { F.box(u, y, 0.28, w + 0.35, 1.1, 0.75, 'smo'); F.box(u, y + 1.1, 0.24, w, h - 2.5, 0.5, m || 'smo'); F.box(u, y + h - 1.4, 0.3, w + 0.2, 0.9, 0.65, 'smo'); F.box(u, y + h - 0.5, 0.36, w + 0.5, 0.5, 0.85, 'smo'); },
                /* a window: a square-headed one in a frame with a pediment (g) or a flat hood, or a round-headed one (r) */
                win: (u, y, w, h, kind, o) => { o = o || {}; const g = o.glass || 'glass', e = o.d != null ? o.d : 0.37;
                    if (kind === 'r') { F.quad(u, y, e, w, h, g); F.arch(u, y - 0.1, e + 0.13, w + 1.1, h + 0.75, 0.3, [w, h - w / 2 + 0.1], 'smo', { ends: true, top: true, seg: 8 }); }
                    else { F.quad(u, y, e, w, h, g); F.box(u - w / 2 - 0.22, y, e + 0.12, 0.44, h, 0.45, 'smo'); F.box(u + w / 2 + 0.22, y, e + 0.12, 0.44, h, 0.45, 'smo'); F.box(u, y + h, e + 0.18, w + 1.2, 0.5, 0.6, 'smo'); if (kind === 'g') F.gable(u, y + h + 0.5, e + 0.2, w + 1.6, 0.95, 0.75, 'smo'); else F.box(u, y + h + 0.5, e + 0.25, w + 1.6, 0.25, 0.8, 'smo', { under: true }); }
                    F.box(u, y - 0.4, e + 0.24, w + 1.4, 0.4, 0.75, 'smo', { under: true }); [-1, 1].forEach(s => F.box(u + s * w * 0.42, y - 0.95, e + 0.16, 0.35, 0.55, 0.5, 'smo')); },
                /* the great cornice over a length: architrave, frieze, teeth, slab */
                cor: (u, y, L, s) => { s = s || 1; F.box(u, y, 0.3 * s, L, 0.55 * s, 0.6 * s, 'smo', { under: true }); F.box(u, y + 0.55 * s, 0.22 * s, L, 0.6 * s, 0.45 * s, 'ash'); F.box(u, y + 1.15 * s, 0.45 * s, L + 0.4 * s, 0.7 * s, 0.9 * s, 'dent', { under: true, uv: [r2(1.6 * s), r2(0.7 * s)] }); F.box(u, y + 1.85 * s, 0.75 * s, L + 1 * s, 0.4 * s, 1.5 * s, 'smo', { under: true }); },
                /* a balustrade: a foot, turned posts as a row, a rail, a plinth every `st` m */
                bal: (u, y, d, L, st) => { F.box(u, y, d, L, 0.22, 0.55, 'smo'); F.box(u, y + 0.95, d, L, 0.2, 0.55, 'smo', { under: true }); const n = Math.max(1, Math.round(L / 0.7)), q = at(u - L / 2 + L / n / 2, d), dx = nz * L / n, dz = -nx * L / n; add({ s: 'cyl', p: p(q[0], y + 0.22, q[1]), r: 0.15, h: 0.73, r2: 0.09, seg: 5, cap: false, n: Math.min(n, 200), step: [r2(dx), 0, r2(dz)] }, 'smo');
                    const k = Math.max(1, Math.round(L / (st || 7))); for (let i = 0; i <= k; i++) F.box(u - L / 2 + i * L / k, y, d, 0.85, 1.35, 0.85, 'smo'); } };
            return F; },
        /* a ribbed dome on its foot: drum ring, shell, ribs, lantern, ball, cross */
        ribbed: (x, y, z, r, h, o) => { o = o || {}; const n = o.n || 16; A.dome(x, y, z, r, h, o.m || 'lead', { seg: 32, rings: 12, roof: true });
            for (let i = 0; i < n; i++) A.dome(x, y, z, r * 1.022, h * 1.018, 'smo', { arc: r2(70 / n), a0: r2(i * 360 / n - 35 / n), seg: 6, rings: 12, ds: true, roof: true });
            const l = r * 0.2; A.cyl(x, y + h * 0.985, z, l * 1.45, l * 0.35, 'smo', { seg: 14, roof: true }); A.cyl(x, y + h + l * 0.2, z, l * 0.8, l * 2, 'warm', { seg: 10, roof: true, uv: [r2(l), r2(l * 2)] });
            for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; A.cyl(x + Math.cos(a) * l * 1.1, y + h + l * 0.3, z + Math.sin(a) * l * 1.1, l * 0.14, l * 1.9, 'smo', { seg: 6, roof: true, cap: false }); }
            A.cyl(x, y + h + l * 2.2, z, l * 1.35, l * 0.25, 'smo', { seg: 14, roof: true }); A.cyl(x, y + h + l * 2.45, z, l * 1.05, l * 1.5, 'lead', { r2: r2(l * 0.12), seg: 12, roof: true });
            A.dome(x, y + h + l * 4.1, z, l * 0.32, l * 0.32, 'gold', { seg: 8, rings: 4, roof: true }); A.cyl(x, y + h + l * 3.85, z, l * 0.2, l * 0.3, 'gold', { r2: r2(l * 0.32), seg: 8, roof: true }); A.box(x, y + h + l * 4.35, z, l * 0.14, l * 1.5, l * 0.14, 'gold', { roof: true }); A.box(x, y + h + l * 5.2, z, l * 0.14, l * 0.14, l * 0.85, 'gold', { roof: true }); },
    };
    return A;
}
/* equal parts in a straight, even run become one row with n + step (heaven-room.js's packer): a third of the text */
function pack(P) {
    const G = new Map(), out = []; P.forEach(o => { if (o.n || !o.p) { out.push(o); return; } const k = JSON.stringify(Object.assign({}, o, { p: 0 })); if (!G.has(k)) G.set(k, []); G.get(k).push(o); });
    const key = p => p.map(v => Math.round(v * 20)).join();
    G.forEach(L => { let left = L.slice();
        while (left.length) { const a = left[0], has = new Set(left.map(o => key(o.p))); let best = null;
            for (let j = 1; j < Math.min(left.length, 60); j++) { const s = a.p.map((v, i) => left[j].p[i] - v); if (s.every(v => Math.abs(v) < 0.03)) continue; let n = 2; while (n < 190 && has.has(key(a.p.map((v, i) => v + s[i] * n)))) n++; if (!best || n > best.n) best = { n, s }; }
            if (best && best.n >= 3) { const gone = new Set(); for (let k = 0; k < best.n; k++) gone.add(key(a.p.map((v, i) => v + best.s[i] * k))); left = left.filter(o => { const q = key(o.p); if (o !== a && !gone.has(q)) return true; gone.delete(q); return false; }); out.push(Object.assign({}, a, { n: best.n, step: best.s.map(v => Math.round(v * 1000) / 1000) })); }
            else { out.push(a); left.shift(); } } });
    return out;
}
/* whole squares nobody walks: one unseen wall as thick as the block, so a square is free or taken, never half (R = the district's ctx) */
exports.FOUT = new Set();
exports.block = (R, x, y, w, d, y0, h) => { const X0 = R.gx(x), X1 = R.gx(x + w), Z0 = R.gz(y), Z1 = R.gz(y + d), t = r2(Math.min(w, d) * 3.5 - 0.3), e = t / 2 + 0.1;   // (a wall row is round at both ends, half its thickness past them: the line stops short by that, else the next square is blocked too)
    if (w >= d) R.wall(X0 + e, (Z0 + Z1) / 2, X1 - e, (Z0 + Z1) / 2, y0, h, { t }); else R.wall((X0 + X1) / 2, Z0 + e, (X0 + X1) / 2, Z1 - e, y0, h, { t });
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { R.take(x + i, y + j); exports.FOUT.add((x + i) + ':' + (y + j)); } };   // fout: no square of a fight (terrain.fieldOut), else a lone post reads as a ledge to stand on
/* a leaning stone foot round a raised piece of ground (squares x0..x1 x y0..y1, from height h0 to h1): the ground's own face leans 0.9 m, so the stone leans with it. `gaps` = [side, from, to]
   where a stair comes up (N/S: sx, E/W: sy); `sides` = the faces drawn */
exports.batter = (R, id, x0, y0, x1, y1, h0, h1, gaps, sides) => exports.look(R, id, 0, 0, 0, 0, a => { const X0 = R.gx(x0), X1 = R.gx(x1), Z0 = R.gz(y0), Z1 = R.gz(y1), on = s => !sides || sides.indexOf(s) >= 0, H = h1 - h0;
    [['N', X0, Z0, X1, Z0, 0, -1], ['E', X1, Z0, X1, Z1, 1, 0], ['S', X0, Z1, X1, Z1, 0, 1], ['W', X0, Z0, X0, Z1, -1, 0]].forEach(([s, ax, az, bx, bz, nx, nz]) => { if (!on(s)) return; const ew = nx !== 0, cuts = gaps.filter(g => g[0] === s).map(g => ew ? [R.gz(g[1]), R.gz(g[2])] : [R.gx(g[1]), R.gx(g[2])]);
        let from = ew ? az : ax; const end = ew ? bz : bx, runs = []; cuts.forEach(c => { runs.push([from, c[0]]); from = c[1]; }); runs.push([from, end]);
        runs.forEach(([u, v]) => { if (v - u < 0.2) return; const c0 = u === (ew ? az : ax) && on(ew ? 'N' : 'W') ? -1 : 0, c1 = v === end && on(ew ? 'S' : 'E') ? 1 : 0, pt = (t, c) => ew ? [ax, t, nx, c] : [t, az, c, nz], path = [pt(u, c0), pt(v, c1)].map(q => q.map(r2));
            const lean = (y, o) => [0.97 - 0.87 * y / H + (o || 0), h0 + y];
            a.sweep(path, [lean(0, 0.12), lean(0.7, 0.12), lean(0.7), lean(H - 0.4)], 'rust', { ds: true });
            a.sweep(path, [[0.1, h1 - 0.45], [0.55, h1 - 0.4], [0.55, h1 + 0.04], [-0.2, h1 + 0.04]], 'smo', { ds: true }); if (H > 4) a.sweep(path, [lean(H * 0.55, 0.02), lean(H * 0.55, 0.22), lean(H * 0.55 + 0.35, 0.22), lean(H * 0.55 + 0.35, 0.02)], 'smo', { ds: true }); }); }); });
/* THE CITY WALL in stone: every run of wall squares (`X`) is one drawn block of coursed stone on its whole squares, a plinth, pilasters and a coping on the faces that look into the city.
   The ground under it is flat (a raised ground leaned a metre into the next square, in the cliff sheet) and an unseen wall holds the squares */
exports.cityWall = R => { const X = (x, y) => R.inb(x, y) && R.cell[y][x] === 'X', H0 = R.hh.map(r => r.slice()), used = new Set(), runs = [];
    for (let y = 0; y < R.H; y++) for (let x = 0; x < R.W; x++) { if (!X(x, y) || used.has(x + ':' + y)) continue; const h = H0[y][x], ok = (i, j) => X(i, j) && !used.has(i + ':' + j) && H0[j][i] === h; let w = 1, d = 1; while (ok(x + w, y)) w++; if (w === 1) while (ok(x, y + d)) d++;
        for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) used.add((x + i) + ':' + (y + j)); runs.push([x, y, w, d, h]); }
    runs.forEach(q => { exports.block(R, q[0], q[1], q[2], q[3], 0, q[4]); for (let j = 0; j < q[3]; j++) for (let i = 0; i < q[2]; i++) R.hh[q[1] + j][q[0] + i] = 0; });
    exports.look(R, 'citywall', 0, 0, 0, 0, a => { runs.forEach(([x, y, w, d, h]) => a.box(R.gx(x + w / 2), 0, R.gz(y + d / 2), w * 3.5, h, d * 3.5, 'ash', { roof: true }));
        [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([nx, ny]) => { const ew = nx !== 0, A = ew ? R.W : R.H, B = ew ? R.H : R.W;
        for (let i = 0; i < A; i++) for (let j = 0; j < B;) { const at = k => ew ? [i, k] : [k, i], ok = k => { const q = at(k); return X(q[0], q[1]) && R.inb(q[0] + nx, q[1] + ny) && !X(q[0] + nx, q[1] + ny); }, top = k => { const q = at(k); return H0[q[1]][q[0]]; }; if (!ok(j)) { j++; continue; }
            const h = top(j); let e = j + 1; while (e < B && ok(e) && top(e) === h) e++; const L = (e - j) * 3.5, m = (j + e) / 2, ln = i + (ew ? (nx > 0 ? 1 : 0) : (ny > 0 ? 1 : 0)), F = ew ? a.wall(R.gx(ln), R.gz(m), nx, 0) : a.wall(R.gx(m), R.gz(ln), 0, ny);
            F.box(0, 0, 0.1, L, 1.4, 0.3, 'rust'); F.box(0, h - 0.5, 0, L + 0.4, 0.6, 1, 'smo', { under: true }); for (let k = 0; k < e - j; k += 3) F.box(-L / 2 + (k + 0.5) * 3.5, 1.4, 0.1, 1, h - 1.9, 0.3, 'smo'); if (h > 8) for (let k = 0; k + 3 < e - j; k += 3) exports.bay(R, a, F, -L / 2 + (k + 2) * 3.5, 1.4, (k / 3 + i) % 3); j = e; } }); }); };
/* THE BARE EDGES (2026-12-28, notes: areas-complexes.md): one bay of a long wall between two pilasters. Kind 0 = a fresco in a stone frame, 1 = left plain (the eye rests),
   2 = a round-headed niche with a saint in it. `list` = the paintings it takes in turn */
exports.FRESCO = ['mur_vat_sky', 'mur_vat_beasts', 'mur_vat_disc'];
exports.fresco = (a, F, key, u, y, w, d) => { const rom = /rom_/.test(key); const h = w * 0.5625, q = F.at(u, d || 0.1); a.P.push({ s: 'quad', p: [r2(q[0]), r2(y), r2(q[1])], size: [r2(w), r2(h)], ry: F.ry, key: 'hq:' + key, uv: 'fit', kind: 'over', gain: rom ? 2.1 : 1.25, glow: rom ? 0.3 : 0.14 });
    const e = (d || 0.1) + 0.02; [-1, 1].forEach(s => F.box(u + s * (w / 2 + 0.12), y - 0.3, e, 0.4, h + 0.6, 0.34, 'smo')); F.box(u, y - 0.36, e + 0.06, w + 0.9, 0.42, 0.5, 'smo', { under: true }); F.box(u, y + h - 0.06, e + 0.08, w + 1, 0.42, 0.56, 'smo', { under: true }); };
let nFresco = 0;
exports.bay = (R, a, F, u, y, kind) => { if (kind === 1) return;
    if (kind === 0) { exports.fresco(a, F, exports.FRESCO[nFresco++ % 3], u, y + 1.2, 7.6); return; }
    F.quad(u, y + 0.6, 0.09, 2.6, 4.6, 'dark'); F.arch(u, y + 0.5, 0.24, 4, 5.9, 0.4, [2.6, 3.4], 'smo', { ends: true, top: true, seg: 8 }); F.box(u, y + 0.1, 0.4, 3.2, 0.5, 0.9, 'smo', { under: true });
    const q = F.at(u, 0.42); R.at(['vat_saint_keys', 'vat_saint_cross', 'vat_saint_sword'][Math.abs(Math.round(q[0] + q[1])) % 3], q[0], q[1], { y: y + 0.6, h: 3.7, face: Math.round(((180 - F.ry) % 360 + 360) % 360), noBlock: true }); };
/* THE COLOSSEUM'S OUTER RING: the back of the Vatican's own wall south of its plaza, painted panels on the plaza's low walls, and the lawns behind them, which nobody
   walks and everybody sees: the fallen colossus' head in the eastern meadow, a ring of old columns in the western. In the moved room's own metres */
exports.edges = R => { const { at, gx, gz } = R;
    exports.look(R, 'outer', 0, 0, 0, 0, a => {
        const S = a.wall(-28, -21, 0, -1), L = 105; S.box(0, 0, 0.1, L, 1.4, 0.3, 'rust'); S.box(0, 8.25, 0, L + 0.4, 0.6, 1, 'smo', { under: true });
        for (let k = 0; k < 10; k++) { const u = -L / 2 + 5.25 + k * 10.5; S.box(u, 1.4, 0.1, 1, 6.85, 0.3, 'smo'); if (k < 9) exports.bay(R, a, S, u + 5.25, 1.4, k % 3 === 1 ? 2 : k % 3 === 2 ? 0 : 1); }
        const ROM = ['mur_rom_lion', 'mur_rom_garden']; let n = 0;
        [[a.wall(-80.5, -84, 1, 0), [-49, -31.5, -14, 7, 24.5, 42]], [a.wall(38.5, -84, -1, 0), [-47, -29.5, -8.75, 14, 31.5, 49]], [a.wall(-52.5, -143.5, 0, 1), [-19, 0, 19]], [a.wall(10.5, -143.5, 0, 1), [-19, 0, 19]]].forEach(([F, us]) => us.forEach(u => { F.box(u, 0, 0.5, 4.5, 2.95, 1.1, 'ash'); exports.fresco(a, F, ROM[n++ % 2], u, 0.5, 3.6, 1.07);   // (the bank leans 0.9 m out to its foot: the panel is a block of stone built into it)
            const p = F.at(u - 2.2, 0.5), q = F.at(u + 2.2, 0.5); R.wall(p[0], p[1], q[0], q[1], 0, 3, { t: 1.2 }); })); });
    /* the eastern meadow: the head, the drums it fell among, two columns still up behind it */
    const M = [56, -86], put = (key, dx, dz, o) => at(key, M[0] + dx, M[1] + dz, Object.assign({ noBlock: true }, o));
    put('edge_marble_head', 0, 0, { h: 11, y: -0.8, face: 270 });
    put('greek_column', 3, -14, { h: 11 }); put('greek_column', 11, -4, { h: 11 }); put('greek_column', 2, 15, { h: 7 }); put('fallen_column', -6, -11, { face: 65 }); put('fallen_column', -3, 11, { face: 20 }); put('fallen_column', 8, 13, { face: 100 });
    [[-7, 5], [-8, -4], [5, -9]].forEach((q, i) => put('rose_bed', q[0], q[1], { face: 40 * i })); put('greek_amphora', -7.5, 1.5, { h: 1.6 }); put('stone_urn', 4.5, 9, { h: 1.8 });
    /* the western lawn: nine columns in a ring, two of them down, a sundial in the middle that nobody can reach to read */
    for (let i = 0; i < 9; i++) { const t = i * Math.PI * 2 / 9, x = -104 + Math.cos(t) * 8.75, z = -92 + Math.sin(t) * 8.75; if (i === 2 || i === 6) at('fallen_column', x, z, { face: i * 40 + 15, noBlock: true }); else at('greek_column', x, z, { h: i % 4 === 1 ? 5 : 8, noBlock: true }); }
    at('sundial', -104, -92, { h: 2.6, noBlock: true }); };
/* the outside of a small walk-in house (a `building` of W x D, H to its cornice, its door at `door` along the front): walls with the doorway open, windows, a cornice, a tiled roof */
exports.house = (a, W, D, H, door, o) => { const m = o.m || 'ocre', dw = 2.1, dh = 2.7;
    [[0, D / 2, 0, 1, W], [0, -D / 2, 0, -1, W], [W / 2, 0, 1, 0, D], [-W / 2, 0, -1, 0, D]].forEach((q, k) => { const F = a.wall(q[0], q[1], q[2], q[3]), L = q[4], n = Math.max(1, Math.round(L / 3.5));
        if (k === 0) { const l = door - dw / 2 + L / 2, r = L / 2 - door - dw / 2; F.box(-L / 2 + l / 2, 0, 0.12, l, H, 0.24, m); F.box(L / 2 - r / 2, 0, 0.12, r, H, 0.24, m); F.box(door, dh, 0.12, dw, H - dh, 0.24, m);
            [-1, 1].forEach(s => F.box(door + s * (dw / 2 + 0.15), 0, 0.3, 0.4, dh + 0.1, 0.4, 'smo')); F.box(door, dh + 0.1, 0.34, dw + 1.3, 0.4, 0.55, 'smo', { under: true }); }
        else F.box(0, 0, 0.12, L, H, 0.24, m);
        for (let i = 0; i < n; i++) { const u = -L / 2 + (i + 0.5) * L / n; if (k === 0 && Math.abs(u - door) < 1.9) continue; F.win(u, 1.3, 1.1, 1.6, 'f', { d: 0.28, glass: 'warm' }); }
        F.box(0, 0, 0.26, L + 0.5, 0.5, 0.35, 'rust', k === 0 ? { n: 1 } : undefined); if (k === 0) a.P.splice(a.P.length - 1, 1);
        F.box(0, H - 0.4, 0.4, L + 0.9, 0.45, 0.9, 'smo', { under: true }); });
    a.roof('hip', 0, H + 0.05, 0, W + 1.5, o.roof || 2.2, D + 1.5, 'tile'); };
/* an `arch` row drawn with the kit, on a room R (bake-afterlife.js): fn(pen) */
exports.look = (R, id, x, z, rot, y, fn, o) => { const P = []; fn(pen(P)); const row = Object.assign({ k: 'arch', id: 'aft:vatican:' + id, x: r2(x), z: r2(z), rot: rot || 0, cast: true, parts: pack(P) }, o || {}); if (y != null) row.y = r2(y); R.ARCH.push(row); return row; };
exports.M = M; exports.pen = pen;
