/* THE VAULT KIT (2026-12-28, the bare insides pass): stone skins, barrel vaults, ribs and round arches for a room whose walls are plain ground
   (bake-afterlife.js's Catacombs first). It draws with docs/areas/afterlife/vatican-kit.js `look` + its material table; nothing here blocks a
   square: the ground's own walls do that, a skin only stands 0.3 m in front of them.
     V.skin(R, id, squares, opt)   every wall face of the given squares: a plinth, a skin, a string course
     V.barrel(a, axis, x0, z0, x1, z1, spring, rise, mat, rib)   a round (or flatter) vault over a rectangle in metres, ribs under it
     V.arch(a, axis, x, z, w, y, spring, rise, top, mat, rim)    a wall with a round opening across a way */
'use strict';
const KIT = require('../areas/afterlife/vatican-kit.js'), r2 = v => Math.round(v * 100) / 100;
/* the section of a vault as [out, up] pairs, from one springing to the other */
const bow = (half, spring, rise, n) => { const pr = []; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n; pr.push([r2(half * Math.cos(t)), r2(spring + rise * Math.sin(t))]); } return pr; };
exports.barrel = (a, axis, x0, z0, x1, z1, spring, rise, mat, rib) => { const ew = axis === 'x', half = (ew ? z1 - z0 : x1 - x0) / 2, m = ew ? (z0 + z1) / 2 : (x0 + x1) / 2, L = ew ? x1 - x0 : z1 - z0, from = ew ? x0 : z0;
    const at = v => ew ? [r2(v), r2(m), 0, 1] : [r2(m), r2(v), 1, 0], n = half > 6 ? 16 : 10;
    a.sweep([at(from), at(from + L)], bow(half, spring, rise, n), mat, { ds: true });
    if (rib) { const st = rib.step || 7, k = Math.max(1, Math.round(L / st)), t = rib.t || 0.55, d = rib.d || 0.3; for (let i = rib.ends === false ? 1 : 0; i <= (rib.ends === false ? k - 1 : k); i++) { const c = from + L * i / k, inn = bow(half - d, spring, rise - d, n), out = bow(half, spring, rise, n);
        a.sweep([at(c - t / 2), at(c + t / 2)], inn, rib.m, { ds: true }); [-1, 1].forEach(s => { for (let q = 0; q < n; q++) { const P = [inn[q], inn[q + 1], out[q + 1], out[q]];   // (the rib's two cheeks: a thin wedge of the bow at each side)
            const c2 = c + s * t / 2; a.sweep([at(c2 - 0.01), at(c2 + 0.01)], [P[0], P[3]], rib.m, { ds: true }); if (q > 0) break; } }); } } };
exports.arch = (a, axis, x, z, w, y, spring, rise, top, mat, o) => { o = o || {}; const F = axis === 'x' ? a.wall(x, z, 1, 0) : a.wall(x, z, 0, 1);
    F.arch(0, y, 0, o.wall || w, top - y, o.t || 0.7, [w - (o.in || 0.7), spring - y, 0], mat, Object.assign({ rise: r2(rise), seg: 12, ds: true }, o.x || {}));
    if (o.rim) [-1, 1].forEach(s => { const q = axis === 'x' ? [x + s * 0.02, z] : [x, z + s * 0.02], G = axis === 'x' ? a.wall(q[0], q[1], s, 0) : a.wall(q[0], q[1], 0, s); G.arch(0, y, 0, (o.wall || w) - 0.02, top - y - 0.02, (o.t || 0.7) + 0.02, [w - (o.in || 0.7), spring - y, 0], mat, { rise: r2(rise), seg: 12, faces: '-', inside: false, rim: [0.45, 0.12], keyRim: KIT.M[o.rim][0], tintRim: KIT.M[o.rim][1] }); }); };
/* the faces of a set of squares ('x:y' -> its style): runs along each wall */
exports.faces = (R, on, style) => { const out = [], D = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    D.forEach(([dx, dy]) => { const ew = dx !== 0, A = ew ? R.W : R.H, B = ew ? R.H : R.W;
        for (let i = 0; i < A; i++) for (let j = 0; j < B;) { const at = k => ew ? [i, k] : [k, i], key = k => { if (k >= B) return null; const q = at(k), X = q[0] + dx, Y = q[1] + dy; return on(q[0], q[1]) && R.inb(X, Y) && !R.walk(X, Y) ? style(q[0], q[1]) + '|' + R.hh[q[1]][q[0]] : null; }, s = key(j);
            if (s === null) { j++; continue; } let e = j + 1; while (key(e) === s) e++;
            const ln = i + (dx > 0 || dy > 0 ? 1 : 0), m = (j + e) / 2; out.push({ style: s.split('|')[0], y: +s.split('|')[1], L: (e - j) * 3.5, x: ew ? R.gx(ln) : R.gx(m), z: ew ? R.gz(m) : R.gz(ln), nx: -dx, nz: -dy, n: e - j, sq: at(j) }); j = e; } }); return out; };
exports.skin = (R, a, faces, S) => faces.forEach(f => { const s = S[f.style]; if (!s) return; const F = a.wall(f.x, f.z, f.nx, f.nz), y0 = Math.min(f.y, 0) || f.y; f.F = F;
    F.box(0, y0 - 0.6, 0.14, f.L, s.top - y0 + 0.6, 0.28, s.wall); F.box(0, y0 - 0.6, 0.2, f.L, 0.6 + (s.plinth || 0.7), 0.4, s.foot); if (s.course) F.box(0, s.course, 0.2, f.L, 0.26, 0.4, s.trim, { under: true }); });
exports.r2 = r2;
