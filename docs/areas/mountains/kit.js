/* THE KIT OF THE TWO MOUNTAIN REBUILDS (2026-12-25: MOUNT OLYMPUS + THE NORTH POLE, mondo: "Build all of it").
   Used by districts/O-room.js and districts/N-room.js, the two designs bake-mountains.js lays over a finished room IN THE ROOM'S OWN SQUARES.
   Notes: docs/notes/areas-complexes.md "MOUNT OLYMPUS + THE NORTH POLE, REBUILT". */
'use strict';
const { pack } = require('../afterlife/districts/heaven-room.js');
const r2 = v => Math.round(v * 100) / 100, C = 3.5, U = 1.75;
const M = { PL: 'urban:PlasterWallPainted1a', MB: 'calm_marble', GD: 'gold', WHT: 0xffffff, TER: 0xb5472c, LAP: 0x2f5fb0, CRM: 0xfff4e0 };
const wh = x => Object.assign({ glow: 0.34 }, x || {}), gd = x => Object.assign({ glow: 0.3, gain: 1.5 }, x || {});
/* a parts list. White sheets are mid-grey pictures: `gain` lifts them to white without touching the picture */
function parts() {
    const P = [], p = (x, y, z) => [r2(x), r2(y), r2(z)];
    const add = (o, k, t, x) => { if (k) o.key = k; if (t != null && t !== M.WHT) o.tint = t; Object.assign(o, x || {}); if (!o.gain) { if (k === M.PL) o.gain = 2.2; if (k === M.MB) o.gain = 1.9; } P.push(o); return o; };
    return { P, box: (x, y, z, w, h, d, k, t, o) => add({ s: 'box', p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, k, t, o), cyl: (x, y, z, r, h, k, t, o) => add({ s: 'cyl', p: p(x, y, z), r: r2(r), h: r2(h) }, k, t, o),
        dome: (x, y, z, r, h, k, t, o) => add({ s: 'dome', p: p(x, y, z), r: r2(r), h: r2(h) }, k, t, o), roof: (f, x, y, z, w, h, d, k, t, o) => add({ s: 'roof', form: f, p: p(x, y, z), size: [r2(w), r2(h), r2(d)] }, k, t, o),
        quad: (x, y, z, w, h, k, t, o) => add({ s: 'quad', p: p(x, y, z), size: [r2(w), r2(h)] }, k, t, o) };
}
/* a white column with a gold capital: foot at y, h = its whole height, r = the shaft */
const col = (a, x, y, z, r, h, o) => { a.box(x, y, z, r * 2.9, 0.4, r * 2.9, M.MB, M.WHT, wh(o)); a.cyl(x, y + 0.4, z, r * 1.2, 0.3, M.MB, M.WHT, wh({ seg: 14 })); a.cyl(x, y + 0.7, z, r, h - 1.7, M.PL, M.WHT, wh({ r2: r2(r * 0.84), seg: 14, cap: false }));
    a.cyl(x, y + h - 1, z, r * 0.9, 0.45, M.GD, null, gd({ r2: r2(r * 1.35), seg: 14 })); a.box(x, y + h - 0.55, z, r * 2.9, 0.55, r * 2.9, M.MB, M.WHT, wh()); };

/* THE SHEET: one room's squares, heights, paint, solids and pieces. `ctx` = { R2 (the room bake-mountains.js is about to write), base (corner heights with the rock taken off), MASS, CAT, pal } */
function sheet(ctx) {
    const { R2, MASS, CAT } = ctx, W = R2.W, H = R2.H, key = (x, y) => x + ':' + y, cell = R2.cell, sqH = R2.squareH = R2.squareH || {}, own = R2.paintOwn = {}, solids = new Set(), keep = new Set(), busy = new Set();
    const Hc = R2.heights(), at = (x, y) => Hc[y * (W + 1) + x], inR = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const corners = (x, y) => sqH[key(x, y)] || [at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)];
    const K = { W, H, cell, corners, inR, solids, keep, busy, key, Hc, at };
    K.each = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inR(x, y)) fn(x, y); };
    K.set = (x, y, v, ch, pk) => { sqH[key(x, y)] = v.map(r2); if (ch) cell[y][x] = ch; if (pk) K.paint(x, y, pk); };
    K.paint = (x, y, pk) => { const i = ctx.pal.indexOf(pk); if (i < 0) throw new Error('no ' + pk + ' in the palette'); own[key(x, y)] = i + 1; };
    K.flat = (x0, y0, x1, y1, l, ch, pk) => K.each(x0, y0, x1, y1, (x, y) => K.set(x, y, [l * U, l * U, l * U, l * U], ch, pk));
    /* a flight on whole squares: one level a square. dir = the way DOWN; l0 = the level at its top edge */
    K.stair = (x0, y0, x1, y1, dir, l0, ch, pk) => K.each(x0, y0, x1, y1, (x, y) => { const i = dir === 's' ? y - y0 : dir === 'n' ? y1 - y : dir === 'e' ? x - x0 : x1 - x, a = (l0 - i) * U, b = a - U; keep.add(key(x, y));
        K.set(x, y, dir === 's' ? [a, a, b, b] : dir === 'n' ? [b, b, a, a] : dir === 'e' ? [a, b, a, b] : [b, a, b, a], ch, pk); });
    K.h = (x, z) => { const fx = (x - R2.gx(0)) / C, fz = (z - R2.gz(0)) / C, i = Math.max(0, Math.min(W - 1, Math.floor(fx))), j = Math.max(0, Math.min(H - 1, Math.floor(fz))), u = fx - i, v = fz - j, c = corners(i, j); return (c[0] * (1 - u) + c[1] * u) * (1 - v) + (c[2] * (1 - u) + c[3] * u) * v; };
    /* whole squares filled solid, as a `block` wall row nobody sees (square ends) + the room's own word to a fight (`fieldOut`) */
    K.solid = (x, y, w, d, h, foot) => { const a = 0.06, m = r2(Math.min(w, d) * C - 2 * a), e = m / 2 + a, X0 = R2.gx(x), X1 = R2.gx(x + w), Z0 = R2.gz(y), Z1 = R2.gz(y + d), cu = (X0 + X1) / 2, cv = (Z0 + Z1) / 2, y0 = r2(foot != null ? foot : K.h(cu, cv));
        K.each(x, y, x + w - 1, y + d - 1, (i, j) => { solids.add(key(i, j)); busy.add(key(i, j)); });
        const row = w >= d ? { x0: r2(Math.min(cu - 0.02, X0 + e)), z0: cv, x1: r2(Math.max(cu + 0.02, X1 - e)), z1: cv } : { x0: cu, z0: r2(Math.min(cv - 0.02, Z0 + e)), x1: cu, z1: r2(Math.max(cv + 0.02, Z1 - e)) };
        R2.F.push(Object.assign({ k: 'wall', block: true, absY: true }, row, { t: m, h, y: r2(y0 + h), y0, ghost: true, rail: false })); };
    K.look = (id, x, y, z, fn, rot, o) => { const a = parts(); fn(a); R2.F.push(Object.assign({ k: 'arch', id: ctx.tag + ':' + id, x: r2(x), z: r2(z), rot: rot || 0, y: r2(y), cast: true, parts: pack(a.P) }, o || {})); };
    /* water on whole squares (bank 0): the sheet lies 0.05 under the ground round it */
    K.water = (x0, y0, x1, y1, l, depth) => { const X0 = R2.gx(x0), Z0 = R2.gz(y0), X1 = R2.gx(x1 + 1), Z1 = R2.gz(y1 + 1), cx = (X0 + X1) / 2; K.each(x0, y0, x1, y1, (x, y) => keep.add(key(x, y)));
        R2.F.push({ k: 'stream', key: 'water', absY: true, pts: [[cx, Z0], [cx, Z1]], w: r2(X1 - X0), y: r2(l * U - 0.05), depth: depth || 0.45, bank: 0, rects: [[X0, Z0, X1, Z1]] }); };
    /* a prop on the square nearest (x, y) that is open, dry, off the ways and free; dx, dz = its place in the square (a blocker stands on the middle) */
    K.put = (key0, x, y, o, dx, dz) => { const c = CAT[key0]; if (!c) throw new Error('not in the catalogue: ' + key0); const blk = c.block && !(o && o.noBlock);
        let best = null; for (let r = 0; r <= 6 && !best; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const X = x + i, Y = y + j, k = key(X, Y); if (!inR(X, Y) || MASS[cell[Y][X]] || keep.has(k) || busy.has(k) || solids.has(k)) continue; if (Math.abs(K.h(R2.mx(X), R2.mz(Y)) - K.h(R2.mx(x), R2.mz(y))) > 0.9) continue; const d = i * i + j * j; if (!best || d < best[0]) best = [d, X, Y]; }
        if (!best) throw new Error(ctx.tag + ': no free square near ' + x + ',' + y + ' for ' + key0); if (blk) busy.add(key(best[1], best[2]));
        const q = Object.assign({ key: key0, x: r2(R2.mx(best[1]) + (blk ? 0 : dx || 0)), z: r2(R2.mz(best[2]) + (blk ? 0 : dz || 0)) }, o || {}); R2.props.push(q); return Object.assign([best[1], best[2]], { q }); };
    K.raw = (key0, x, z, o) => { if (!CAT[key0]) throw new Error('not in the catalogue: ' + key0); R2.props.push(Object.assign({ key: key0, x: r2(x), z: r2(z) }, o || {})); };
    K.done = () => { const out = Buffer.alloc(W * H); solids.forEach(k => { const q = k.split(':'); out[+q[1] * W + +q[0]] = 3; });
        R2.terrainMore = (R2.terrainMore || []).concat(["fieldOut: { nx: " + W + ", nz: " + H + ", x0: " + R2.gx(0) + ", z0: " + R2.gz(0) + ", C: " + C + ", d: '" + out.toString('base64') + "' },"]); };
    return K;
}
/* THE CLOUDS (terrain.cloudCards): rows of [x, y, z, radius, how solid] in metres */
const clouds = (list, o) => { const b = Buffer.alloc(list.length * 10); list.forEach((p, i) => [p[0] * 10, p[1] * 10, p[2] * 10, p[3] * 10, p[4] * 100].forEach((v, k) => b.writeInt16LE(Math.round(v), i * 10 + k * 2))); return Object.assign({ sea: 0, far: 0, bed: false }, o || {}, { n: list.length, d: b.toString('base64') }); };
module.exports = { parts, col, pack, r2, C, U, M, wh, gd, sheet, clouds };
