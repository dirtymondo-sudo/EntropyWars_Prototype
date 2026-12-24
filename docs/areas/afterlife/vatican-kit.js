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
/* an `arch` row drawn with the kit, on a room R (bake-afterlife.js): fn(pen) */
exports.look = (R, id, x, z, rot, y, fn, o) => { const P = []; fn(pen(P)); const row = Object.assign({ k: 'arch', id: 'aft:vatican:' + id, x: r2(x), z: r2(z), rot: rot || 0, cast: true, parts: P }, o || {}); if (y != null) row.y = r2(y); R.ARCH.push(row); return row; };
exports.M = M; exports.pen = pen;
