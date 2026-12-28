/* desert-dress.js — THE DESERT HIGHWAYS' SIGHTS (2026-12-28, the weak-visuals sweep; mondo: "any screenshot in the game should look like something
   that would be in an adult swim commercial"): what DH1 to DH4's hooks share. Repo tooling, read by bake-route.js through the hooks; never loaded by the
   game. Pieces: the six `hwy_*` models (data.js, Meshy) + the PSX Western Desert pack + what the game already had. Coordinates are squares (3.5 m). */
'use strict';
const K = require('./south-kit.js');
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const h2 = (S, x, y, k) => { let n = (x * 374761393 + y * 668265263 + (k || 0) * 1442695041 + S) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (S, x, y, k) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = t => t * t * (3 - 2 * t), p = h2(S, a, b, k), q = h2(S, a + 1, b, k), r = h2(S, a, b + 1, k), w = h2(S, a + 1, b + 1, k); return p + (q - p) * s(u) + (r - p) * s(v) + (p - q - r + w) * s(u) * s(v); };
/* a painted patch of ground, a ragged round on open sand only */
function patch(ctx, sx, sy, r, key) { const S = hash('patch' + ctx.ID); for (let y = Math.floor(sy - r - 1); y <= sy + r + 1; y++) for (let x = Math.floor(sx - r - 1); x <= sx + r + 1; x++) {
    if (!ctx.cell[y] || (ctx.cell[y][x] !== 'g' && ctx.cell[y][x] !== 'v')) continue; if (Math.hypot(x + 0.5 - sx, y + 0.5 - sy) < r * (0.72 + 0.5 * h2(S, x, y, 3))) ctx.setPaint(x, y, key); } }
/* a stand of hoodoos: [[sx, sy, metres high, face], …], red stones at their feet */
function hoodoos(ctx, list) { const S = hash('hoodoo' + ctx.ID); list.forEach((q, i) => { K.at(ctx, 'hwy_hoodoo', q[0], q[1], { h: q[2], face: q[3] != null ? q[3] : Math.round(h2(S, i, 1) * 360) });
    for (let k = 0; k < 2; k++) { const a = h2(S, i, 5 + k) * 6.283, d = q[2] * 0.075 + 0.5; K.at(ctx, k ? 'wdes_rock_3_red' : 'wdes_rock_1_red', q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, { face: Math.round(h2(S, i, 9 + k) * 360) }); } }); }
/* NOTHING IS TAKEN AWAY: `begin` makes every later `ctx.clear` hold on to the made things it lifts (a water tower, a pump, a wagon: all but the loose
   scatter); `settle` (scrub calls it) sets each block's pieces down again as one group, in the same arrangement, on the nearest free sand. */
const LOOSE = /^(psxg_|cave_stone|tumbleweed|skull$|cattle_skull|lake_rock|leafy_bush|stump|fallen_log|wild_flowers|reeds|fern|moss_clump)/;
function begin(ctx) { const was = ctx.clear, held = ctx.HELD = []; ctx.clear = (x0, y0, x1, y1) => { const C = ctx.C, g = ctx.props.filter(p => { const x = Math.floor((p.x + ctx.W * C / 2) / C), y = Math.floor((p.z + ctx.D * C / 2) / C); return x >= x0 && x <= x1 && y >= y0 && y <= y1 && !LOOSE.test(p.key); }).map(p => Object.assign({}, p)); const arch = ctx.F.filter(f => f.k === 'arch'); if (g.length) held.push(g); was(x0, y0, x1, y1); arch.forEach(f => { if (!ctx.F.includes(f)) ctx.F.push(f); }); }; }
function settle(ctx, bad) { const C = ctx.C, X = p => (p + ctx.W * C / 2) / C, Z = p => (p + ctx.D * C / 2) / C, out = [];
    /* a block may have caught two of the small places: pieces within 12 m of each other are one */
    (ctx.HELD || []).forEach(g => { const left = g.slice(); while (left.length) { const c = [left.shift()]; for (let i = 0; i < c.length; i++) for (let k = left.length - 1; k >= 0; k--) if (Math.hypot(left[k].x - c[i].x, left[k].z - c[i].z) < 6) c.push(left.splice(k, 1)[0]); out.push(c); } });
    out.forEach(g => { let best = null; for (let r = 1; r < 46 && !best; r++) for (let a = 0; a < 24 && !best; a++) { const dx = Math.round(Math.cos(a * 0.2618) * r), dy = Math.round(Math.sin(a * 0.2618) * r); if (g.every(p => !bad(X(p.x) + dx, Z(p.z) + dy, radius(ctx, p) / C))) best = [dx, dy]; }
        if (!best) throw new Error('settle: no free sand for ' + g.map(p => p.key).join(', ')); g.forEach(p => { p.x = ctx.r2(p.x + best[0] * C); p.z = ctx.r2(p.z + best[1] * C); ctx.props.push(p); }); }); return out.length; }
const radius = (ctx, p) => { const c = ctx.CAT[p.key] || {}, r = c.rect ? Math.max(c.rect.hw, c.rect.hd) : (c.foot || 0.4); return r * (p.h && c.h ? p.h / c.h : 1); };
/* THE SCRUB BELTS: desert plants in drifts (one kind leads a drift), quiet sand between. Never on the road or its shoulder, never within `gap` of a piece
   that stands there, never in the `keep` blocks ([x0, y0, x1, y1] squares). Laid last. */
const DRIFTS = [['wdes_bush_3', 'wdes_bush_4', 'yucca'], ['wdes_opuntia', 'prickly_pear', 'wdes_bush_2'], ['agave', 'wdes_bush_4', 'fl_barrel_cactus'], ['wdes_bush_1', 'wdes_bush_3', 'wdes_cactus_2']];
function scrub(ctx, o) { o = o || {}; const S = hash('scrub' + ctx.ID), keep = o.keep || [], C = ctx.C, X = p => (p + ctx.W * C / 2) / C, Z = p => (p + ctx.D * C / 2) / C;
    const spot = p => [X(p.x), Z(p.z), (radius(ctx, p) + 0.9) / C]; let stand = ctx.props.map(spot); ctx.F.forEach(f => { if (f.k === 'tree') stand.push([X(f.x), Z(f.z), 1.4 / C]); });
    const lanes = []; (ctx.TRAFFIC || []).forEach(t => { for (let i = 0; i + 1 < t.pts.length; i++) lanes.push([X(t.pts[i][0]), Z(t.pts[i][1]), X(t.pts[i + 1][0]), Z(t.pts[i + 1][1])]); });
    const near = (L, x, y) => { const dx = L[2] - L[0], dy = L[3] - L[1], q = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - L[0]) * dx + (y - L[1]) * dy) / q)); return Math.hypot(x - L[0] - u * dx, y - L[1] - u * dy); };
    const bad = (x, y, r) => { const cx = Math.floor(x), cy = Math.floor(y); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = (ctx.cell[cy + a] || [])[cx + b]; if (q !== 'g' && q !== 'v') return true; } return ctx.cell[cy][cx] !== 'g' || ctx.kindAt(cx, cy).kit !== 'desert' || keep.some(k => x >= k[0] && x <= k[2] && y >= k[1] && y <= k[3]) || lanes.some(L => near(L, x, y) < 4.6 / C) || stand.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + (r || 0)); };
    { const n0 = ctx.props.length; settle(ctx, (x, y, r) => bad(x, y, r) || stand.concat(ctx.props.slice(n0).map(spot)).some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r)); stand = stand.concat(ctx.props.slice(n0).map(spot)); }
    let n = 0; const cut = o.cut != null ? o.cut : 0.56;
    for (let y = 0; y < ctx.D; y++) for (let x = 0; x < ctx.W; x++) { const v = noise(S, x / 5.5, y / 5.5, 1); if (v < cut) continue; const D = DRIFTS[Math.floor(noise(S, x / 9, y / 9, 2) * 3.999)], many = v > cut + 0.16 ? 2 : 1;
        for (let k = 0; k < many; k++) { if (h2(S, x, y, 20 + k) > 0.62) continue; const px = x + 0.15 + h2(S, x, y, 30 + k) * 0.7, py = y + 0.15 + h2(S, x, y, 40 + k) * 0.7; if (bad(px, py)) continue;
            const r = h2(S, x, y, 50 + k), key = D[r < 0.6 ? 0 : r < 0.88 ? 1 : 2], c = ctx.CAT[key]; K.at(ctx, key, px, py, { face: Math.round(h2(S, x, y, 60 + k) * 360), h: ctx.r2(c.h * (0.75 + h2(S, x, y, 70 + k) * 0.6)) }); stand.push([px, py, 0.2]); n++; } }
    return n; }
module.exports = { begin, hash, h2, noise, patch, hoodoos, scrub };
