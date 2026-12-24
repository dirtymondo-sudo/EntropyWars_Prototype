/* look.js — THE SEWERS' LOOK (2026-12-24, THE SEWERS REBUILT, PLAN 2; mondo: "Build all of it"). bake-labyrinth.js calls it when a design names
   `look`: it draws every tunnel, node and hall of the labyrinth in its own section's shape, sheet and light, in place of the tool's one brick vault.
   Nothing here moves a square: the walker and the battle read the plan's squares, this file only draws what stands round them.

   HOW A SQUARE IS DRAWN
     a TUNNEL   a stretch 1 or 2 squares wide, walled on both sides, one level: one section swept along it (round brick, iron tube, square concrete, rough rock)
     a NODE     every other passage square: walls + a ceiling of small brick arches between beams (or flat, or rough rock), higher than any tunnel that
                opens into it, so a tunnel's round mouth is always seen whole, in a wall
     a HALL     the design's `halls`: a rectangle with its own walls, vault and `build(h)`
   TOPS: `top` = how high the opening over a square reaches (metres, room frame). Where two open squares side by side have two tops, the lower one's
   mouth is closed up to the higher top (a round-headed wall over a tunnel, a plain one elsewhere): no gap into the void anywhere.
   Every face looks INTO the open ground only: seen from outside (a battle's camera over the vault) it is not there.
   Notes: docs/notes/areas-complexes.md "THE SEWERS REBUILT, PLAN 2". */
'use strict';
module.exports = function (c) {
    const { W, H, T, LV, open, Y, gx, gz, gcx, gcz, r2, plotOf, PARTS, pox, poz, props, FEET, DES, FALLS, WATER, count } = c, C = 3.5;
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], K = (x, y) => x + ',' + y, hAt = (x, y) => Y(LV[y][x]);
    const LK = DES.look, halls = LK.halls, hallAt = {};
    halls.forEach(h => { const [x0, y0, x1, y1] = h.r; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (open(x, y)) hallAt[K(x, y)] = h; h.yf = h.level != null ? Y(h.level) : hAt(x0, y0 + 1); });
    const D = (x, y) => { const h = hallAt[K(x, y)]; return LK.district[(h && h.d) || plotOf(x, y).d]; };

    /* ── placing a part: absolute metres in, the plot's own row out ── */
    const plotNear = (X, Z) => { const x = Math.max(0, Math.min(W - 1, Math.floor((X - gx(0)) / C))), y = Math.max(0, Math.min(H - 1, Math.floor((Z - gz(0)) / C))); return plotOf(x, y); };
    const put = (X, Yy, Z, part, at) => { const p = at || plotNear(X, Z); PARTS[p.id].push(Object.assign({ p: [r2(X - pox(p)), r2(Yy), r2(Z - poz(p))] }, part)); };
    const S = {
        box: (X, y, Z, w, h, d, key, tint, o) => put(X, y, Z, Object.assign({ s: 'box', size: [r2(w), r2(h), r2(d)], key, tint, uv: C }, o)),
        cyl: (X, y, Z, r, h, key, tint, o) => put(X, y, Z, Object.assign({ s: 'cyl', r, h: r2(h), key, tint, seg: 16, uv: C }, o)),
        /* a wall face `w` wide looking the way of (nx, nz) */
        face: (X, y, Z, w, h, nx, nz, key, tint, o) => put(X, y, Z, Object.assign({ s: 'quad', size: [r2(w), r2(h)], ry: nz > 0 ? 0 : nz < 0 ? 180 : nx > 0 ? 270 : 90, key, tint, uv: C }, o)),
        /* a section swept from (xa, za) to (xb, zb), a point every `step` m; the section's d runs to the left of the way it goes */
        sweep: (xa, za, xb, zb, prof, key, tint, o) => { const L = Math.hypot(xb - xa, zb - za), n = o && o.jag ? Math.max(2, Math.round(L / 1.75)) : 1, ux = (xb - xa) / L, uz = (zb - za) / L, p = plotNear((xa + xb) / 2, (za + zb) / 2);
            const path = []; for (let i = 0; i <= n; i++) path.push([r2(xa + (xb - xa) * i / n - pox(p)), r2(za + (zb - za) * i / n - poz(p)), r2(uz), r2(-ux)]);
            PARTS[p.id].push(Object.assign({ s: 'sweep', p: [0, 0, 0], path, prof: prof.map(q => [r2(q[0]), r2(q[1])]), key, tint, uv: C }, o)); },
        /* a round pipe along a line of points (one bend a point), radius r */
        pipe: (pts, y, r, key, tint, o) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], pr = []; for (let k = 0; k <= 8; k++) { const t = -Math.PI * 2 * k / 8; pr.push([Math.cos(t) * r, y + Math.sin(t) * r]); }
            S.sweep(a[0], a[1], b[0], b[1], pr, key, tint, Object.assign({}, o)); } },
        prop: (key, X, y, Z, face, o) => { if (!c.CAT[key]) throw new Error('look: not in the catalogue: ' + key); props.push(Object.assign({ key, x: r2(X), z: r2(Z), y: r2(y), face: face || 0, noSeat: true, sunk: true, noBlock: true }, o)); },
        lamp: (X, y, Z, l) => { props.push({ key: 'lamp_light', x: r2(X), z: r2(Z), y: r2(y), sunk: true, noBlock: true, light: { color: l[0], intensity: r2(l[1] * (LK.lampK || 1)), dist: l[2], y: 0 } }); count.lamps = (count.lamps || 0) + 1; },
        fall: (X, Z, face, w, y0, y1, o) => FALLS.push(Object.assign({ k: 'fall', x: r2(X), z: r2(Z), face, w, y0: r2(y0), y1: r2(y1) }, o)),
        water: (x0, y0, x1, y1, o) => { const w = x1 - x0 + 1, h = y1 - y0 + 1, hz = w >= h, a = C / 2, zc = gz(y0) + h * a, xc = gx(x0) + w * a;   // whole squares of shallow water (THE SQUARE WATER: a stream n squares wide)
            WATER.push(Object.assign({ k: 'stream', pts: hz ? [[r2(gx(x0) + a), r2(zc)], [r2(gx(x1 + 1) - a), r2(zc)]] : [[r2(xc), r2(gz(y0) + a)], [r2(xc), r2(gz(y1 + 1) - a)]], w: (hz ? h : w) * C, y: r2(hAt(x0, y0) + 0.28), depth: 0.32, bank: 0 }, o)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) c.WETSQ.add(K(x, y)); },
        /* a ring round (X, Z): its section `prof` = [metres out from R, height], listed so the faces look in and down */
        ring: (X, Z, R, prof, key, tint, o) => { const p = plotNear(X, Z), n = 28, path = []; for (let i = 0; i < n; i++) { const t = Math.PI * 2 * i / n; path.push([r2(X - pox(p) + Math.cos(t) * R), r2(Z - poz(p) + Math.sin(t) * R), r2(Math.cos(t)), r2(Math.sin(t))]); }
            PARTS[p.id].push(Object.assign({ s: 'sweep', p: [0, 0, 0], path, closed: true, prof, key, tint, uv: C }, o)); },
        /* the ceiling of small brick arches between beams, over a rectangle from (X0, Z0) */
        arches: (X0, Z0, w, h, top, L) => { for (let j = 0; j < h; j++) { const z = Z0 + (j + 0.5) * C, pr = []; for (let i = 0; i <= 5; i++) { const q = i / 5 * 2 - 1; pr.push([-q * 1.6, top - 0.55 + 0.5 * (1 - q * q)]); } S.sweep(X0, z, X0 + w * C, z, pr, L.vault, L.tint); }
            for (let j = 0; j <= h; j++) S.box(X0 + w * C / 2, top - 0.75, Z0 + j * C, w * C, 0.95, 0.34, L.beam, L.beamTint, { under: true, top: false }); [0, w * C].forEach(e => S.box(X0 + e, top - 0.75, Z0 + h * C / 2, 0.34, 0.95, h * C, L.beam, L.beamTint, { under: true, top: false })); },
        /* the way a prop's front (+z) must face to look along (fx, fz) */
        look: (fx, fz) => Math.round(((180 - Math.atan2(fx, fz) * 180 / Math.PI) % 360 + 360) % 360),
        /* a wall with a round-headed opening, on the line at (X, Z); hor = the opening looks along x */
        wallArch: (X, y, Z, w, h, hor, ow, spring, rise, key, tint) => put(X, y, Z, { s: 'archw', size: [r2(w), r2(h), 0.3], ry: hor ? 90 : 0, hole: [ow, spring, 0], rise, seg: 10, key, tint, uv: C }),
        ball: (X, y, Z, r, tint) => { put(X, y, Z, { s: 'dome', r, h: r, seg: 8, rings: 3, tint, glow: 1 }); put(X, y - r * 0.9, Z, { s: 'cyl', r: r * 0.4, r2: r, h: r * 0.9, cap: false, seg: 8, tint, glow: 1 }); },
        WPOOL: o => WATER.push(o),
        gx, gz, gcx, gcz, r2, Y, hAt, C, open,
    };

    /* ── the tops: H0 = the highest open ground within two steps (a ladder's foot opens up as tall as the climb) ── */
    const H0 = []; for (let y = 0; y < H; y++) { H0.push(new Array(W).fill(0)); for (let x = 0; x < W; x++) { if (!open(x, y)) continue; let top = LV[y][x]; const seen = new Set([K(x, y)]); let fr = [[x, y]];
        for (let s = 0; s < 2; s++) { const nx = []; fr.forEach(([a, b]) => D4.forEach(([dx, dy]) => { const X = a + dx, Y2 = b + dy, k = K(X, Y2); if (!open(X, Y2) || seen.has(k)) return; seen.add(k); top = Math.max(top, LV[Y2][X]); nx.push([X, Y2]); })); fr = nx; } H0[y][x] = Y(top); } }

    /* ── the cells: hall > tunnel > node ── */
    const cell = {}, TUN = [];
    const secAt = (x, y, ax, ay) => { let i = 0; while (open(x - ax * (i + 1), y - ay * (i + 1))) i++; const bx = x - ax * i, by = y - ay * i; let w = 0; const f = plotOf(bx, by).d;
        while (open(bx + ax * w, by + ay * w)) { const X = bx + ax * w, Y2 = by + ay * w; if (hallAt[K(X, Y2)] || T[Y2][X] === 'w' || LV[Y2][X] !== LV[by][bx] || H0[Y2][X] !== H0[by][bx] || plotOf(X, Y2).d !== f) return null; w++; } return w <= 2 ? [bx, by, w] : null; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open(x, y) || cell[K(x, y)] || hallAt[K(x, y)]) continue;
        for (const [ax, ay, dx, dy] of [[0, 1, 1, 0], [1, 0, 0, 1]]) { const s = secAt(x, y, ax, ay); if (!s || s[0] !== x || s[1] !== y) continue; const same = (a, b) => { const q = open(a, b) && !cell[K(a, b)] ? secAt(a, b, ax, ay) : null; return q && q[0] === a && q[1] === b && q[2] === s[2] && LV[b][a] === LV[y][x] && H0[b][a] === H0[y][x] && plotOf(a, b).d === plotOf(x, y).d; };
            let n = 1; while (same(x + dx * n, y + dy * n)) n++; if (n < 2 && s[2] > 1 && !dx) continue;
            const t = { x, y, n, w: s[2], dx, dy, d: plotOf(x, y).d, yf: hAt(x, y), h0: H0[y][x] }; const L = LK.district[t.d]; t.hw = t.w * C / 2; t.crown = r2(t.h0 + L.crown); t.spring = r2(t.crown - Math.min(L.rise, t.hw)); TUN.push(t);
            for (let i = 0; i < n; i++) for (let j = 0; j < s[2]; j++) cell[K(x + dx * i + ax * j, y + dy * i + ay * j)] = { t }; break; } }
    const topOf = (x, y, dx, dy) => { const k = K(x, y), h = hallAt[k]; if (h) { if (h.mouth) return r2(h.yf + h.mouth); const e = h.axis === 'x' ? dx : h.axis === 'z' ? dy : 1; return r2(h.yf + h.sp + (e ? h.rise || 0 : 0)); } const q = cell[k]; return q ? q.t.crown : r2(H0[y][x] + D(x, y).node); };
    /* a hall's vault springs over every way into it */
    halls.forEach(h => { if (h.noRoof || h.mouth) return; const [x0, y0, x1, y1] = h.r; let need = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) D4.forEach(([dx, dy]) => { const X = x + dx, Y2 = y + dy; if (!open(x, y) || !open(X, Y2) || hallAt[K(X, Y2)] === h) return; const o = hallAt[K(X, Y2)]; if (!o) need = Math.max(need, topOf(X, Y2, dx, dy) - h.yf); }); if (h.sp < need) { h.sp = r2(need); count.hallsRaised = (count.hallsRaised || 0) + 1; } });
    c.roofAt = (x, y) => { const h = hallAt[K(x, y)]; return h ? r2(h.yf + h.sp + (h.rise || 0) * 0.6) : topOf(x, y, 0, 0); };

    /* ── THE TUNNELS ── */
    const ends = [];   // [tunnel, side] mouths
    TUN.forEach(t => { const L = LK.district[t.d], hor = !!t.dx, xa = gx(t.x), za = gz(t.y), len = t.n * C, cx = hor ? xa : xa + t.hw, cz = hor ? za + t.hw : za, xb = hor ? xa + len : cx, zb = hor ? cz : za + len, a = t.hw, sp = t.spring, cr = t.crown, yf = t.yf - 0.05;
        let prof; if (L.shape === 'round') { prof = [[a, yf], [a, sp]]; for (let i = 1; i <= 10; i++) { const q = Math.PI * i / 10; prof.push([a * Math.cos(q), sp + (cr - sp) * Math.sin(q)]); } prof.push([-a, yf]); }
        else if (L.shape === 'rock') { const n = Math.max(1, Math.round((sp - yf) / 1.6)); prof = []; for (let i = 0; i <= n; i++) prof.push([a, yf + (sp - yf) * i / n]); [0.8, 0.45, 0, -0.45, -0.8].forEach(q => prof.push([a * q, sp + (cr - sp) * (1 - q * q * 0.8)])); for (let i = n; i >= 0; i--) prof.push([-a, yf + (sp - yf) * i / n]); }
        else prof = [[a, yf], [a, cr], [-a, cr], [-a, yf]];
        const keys = prof.slice(1).map((q, i) => (Math.abs(prof[i][0]) === a && Math.abs(q[0]) === a && prof[i][0] === q[0]) ? L.wall : L.vault);
        S.sweep(cx, cz, xb, zb, prof, L.wall, L.tint, { keys, jag: L.jag || undefined });
        count.tunnels = (count.tunnels || 0) + 1;
        /* the two ends */
        [-1, 1].forEach(sd => { const i = sd < 0 ? 0 : t.n - 1, qx = t.x + t.dx * i, qy = t.y + t.dy * i, ex = hor ? (sd < 0 ? xa : xb) : cx, ez = hor ? cz : (sd < 0 ? za : zb); let up = -1, cl = 0, HW = null; const flo = [];
            for (let j = 0; j < t.w; j++) { const x = qx + t.dy * j, y = qy + t.dx * j, X = x + t.dx * sd, Y2 = y + t.dy * sd; if (!open(X, Y2)) { cl++; S.face(gcx(x) + t.dx * sd * 1.75, yf, gcz(y) + t.dy * sd * 1.75, C, cr - yf, -t.dx * sd, -t.dy * sd, L.wall, L.tint); continue; }
                const n = cell[K(X, Y2)]; if (n && n.t.d === t.d && n.t.dx === t.dx && n.t.crown === cr && n.t.w === t.w) { flo.push(1); continue; } up = Math.max(up, topOf(X, Y2, t.dx, t.dy)); HW = HW || hallAt[K(X, Y2)]; }
            /* the wall over a mouth is the room's it opens into (a tiled station, a concrete hall), not the tunnel's */
            const mk = (HW && ((HW.axis === (hor ? 'x' : 'z') && HW.wallEnd) || HW.wall)) || L.wall, mt = HW && HW.wall && HW.tint != null ? HW.tint : L.tint;
            t[sd < 0 ? 'end0' : 'end1'] = up >= 0 ? 'mouth' : cl ? 'wall' : 'on';
            if (up > cr - 0.01 && L.shape !== 'box') S0arch(t, mk, mt, ex - t.dx * sd * 0.14, ez - t.dy * sd * 0.14, hor, up);   /* (its face flush with the wall beside it) */ else if (up > cr) put(ex, cr, ez, { s: 'box', size: hor ? [0.3, r2(up - cr + 0.2), t.w * C] : [t.w * C, r2(up - cr + 0.2), 0.3], key: mk, tint: mt, uv: C }); });
        /* ribs, rings, frames, timber: every two squares, on the squares' lines */
        if (L.rib && t.w === 2 && t.h0 === t.yf) for (let i = 0; i <= t.n; i += 2) { if (i === 0 && t.end0 === 'wall' || i === t.n && t.end1 === 'wall' || i === t.n && t.end1 === 'on') continue; const X = cx + t.dx * i * C, Z = cz + t.dy * i * C; L.rib(S, X, t.yf, Z, hor, t, i); count.ribs = (count.ribs || 0) + 1; }
        if (L.run) L.run(S, t, cx, cz, xb, zb, hor);
    });
    function S0arch(t, mk, mt, ex, ez, hor, up) { const y0 = t.yf - 0.05; put(ex, y0, ez, { s: 'archw', size: [t.w * C, r2(up - y0 + 0.2), 0.3], ry: hor ? 90 : 0, hole: [r2(t.w * C - 0.04), r2(t.spring - y0), 0], rise: r2(t.crown - t.spring), seg: 10, key: mk, tint: mt, uv: C }); }

    /* ── THE NODES' CEILINGS ── */
    const isNode = (x, y) => open(x, y) && !hallAt[K(x, y)] && !cell[K(x, y)], used = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!isNode(x, y) || used.has(K(x, y))) continue; const ok = (a, b) => isNode(a, b) && !used.has(K(a, b)) && H0[b][a] === H0[y][x] && plotOf(a, b) === plotOf(x, y);
        let w = 1; while (ok(x + w, y)) w++; let h = 1; rows: while (true) { for (let i = 0; i < w; i++) if (!ok(x + i, y + h)) break rows; h++; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used.add(K(x + i, y + j));
        const L = D(x, y), top = topOf(x, y, 0, 0), X0 = gx(x), Z0 = gz(y), ww = w * C, hh = h * C; count.nodes = (count.nodes || 0) + 1;
        if (L.ceil === 'arches') S.arches(X0, Z0, w, h, top, L);
        else if (L.ceil === 'rock') { const n = Math.max(2, h * 2), pr = []; for (let i = 0; i <= n; i++) pr.push([hh / 2 - hh * i / n, top + (i && i < n ? 0.15 : 0.35)]); S.sweep(X0, Z0 + hh / 2, X0 + ww, Z0 + hh / 2, pr, L.vault, L.tint, { jag: 0.5 }); }
        else { S.sweep(X0, Z0 + hh / 2, X0 + ww, Z0 + hh / 2, [[hh / 2, top], [-hh / 2, top]], L.vault, L.ceilTint != null ? L.ceilTint : L.tint); if (L.beam) for (let j = 0; j <= h; j += 2) S.box(X0 + ww / 2, top - 0.45, Z0 + j * C, ww, 0.5, 0.3, L.beam, L.beamTint, { under: true, top: false }); } }

    /* ── THE WALLS (nodes + halls), THE LEDGES' FACES, THE CURTAINS: along every line between two squares ── */
    const wallRun = (horiz, sg, q) => { /* q: { x, y, n, lo, hi, L, led } */ const dx = horiz ? 0 : sg, dy = horiz ? sg : 0, len = q.n * C, mx = horiz ? gx(q.x) + len / 2 : gx(q.x) + (sg > 0 ? C : 0), mz = horiz ? gz(q.y) + (sg > 0 ? C : 0) : gz(q.y) + len / 2, L = q.L, h = q.hi - q.lo, pr = q.led ? 0.05 : 0;
        const X = mx - dx * pr, Z = mz - dy * pr; if (h < 0.05) return;
        if (L.jag && !q.led) { const n = Math.max(1, Math.round(h / 1.6)), prof = []; for (let i = n; i >= 0; i--) prof.push([0, i ? q.lo + h * i / n : q.lo]); const s = horiz ? sg : -sg; /* the section's d points into the open ground */
            const a = horiz ? [mx - len / 2 * s, mz] : [mx, mz - len / 2 * s], b = horiz ? [mx + len / 2 * s, mz] : [mx, mz + len / 2 * s]; S.sweep(a[0], a[1], b[0], b[1], horiz ? prof : prof, L.wall, L.tint, { jag: L.jag }); }
        else S.face(X, q.lo - 0.05, Z, len, h + 0.05, -dx, -dy, q.key || L.wall, q.tint != null ? q.tint : L.tint);
        if (!q.led && q.h && q.h.foot) q.h.foot(S, X, q.lo, Z, len, -dx, -dy, h, q); else if (!q.led && L.foot) L.foot(S, X, q.lo, Z, len, -dx, -dy, h, q); };
    [[true, 1], [true, -1], [false, 1], [false, -1]].forEach(([horiz, sg]) => { const A = horiz ? H : W, Bn = horiz ? W : H;
        for (let a = 0; a < A; a++) { let run = null; const flush = () => { if (run) { wallRun(horiz, sg, run); run = null; } };
            for (let b = 0; b <= Bn; b++) { const x = horiz ? b : a, y = horiz ? a : b, dx = horiz ? 0 : sg, dy = horiz ? sg : 0; let q = null;
                if (b < Bn && open(x, y)) { const X = x + dx, Y2 = y + dy, t = cell[K(x, y)], h = hallAt[K(x, y)], L = D(x, y);
                    if (!open(X, Y2)) { if (!t && !(h && (h.noWall || (h.holes && h.holes.some(o => o[0] === x && o[1] === y && o[2] === dx && o[3] === dy))))) q = { x, y, n: 1, lo: hAt(x, y), hi: topOf(x, y, dx, dy) + (h && h.jag ? 2.2 : 0), L, key: h && ((h.wallEnd && (h.axis === 'x' ? dx : dy)) ? h.wallEnd : h.wall), tint: h && h.tint, h, led: false }; }
                    else if (LV[Y2][X] > LV[y][x] + 0.1) q = { x, y, n: 1, lo: hAt(x, y), hi: hAt(X, Y2) - 0.02, L, key: h && h.wall, tint: h && h.tint, led: true }; }
                if (run && q && q.lo === run.lo && q.hi === run.hi && q.L === run.L && q.led === run.led && q.h === run.h && plotOf(q.x, q.y) === plotOf(run.x, run.y)) { run.n++; continue; } flush(); run = q; } } });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open(x, y)) continue; for (const [dx, dy] of [[1, 0], [0, 1]]) { const X = x + dx, Y2 = y + dy; if (!open(X, Y2)) continue; const ka = K(x, y), kb = K(X, Y2); if (hallAt[ka] && hallAt[ka] === hallAt[kb]) continue; if (hallAt[ka] && hallAt[kb] && (hallAt[ka].openTo === hallAt[kb].id || hallAt[kb].openTo === hallAt[ka].id)) continue; const ta = cell[ka], tb = cell[kb]; if (ta && tb && ta.t === tb.t) continue;
        const A0 = topOf(x, y, dx, dy), B0 = topOf(X, Y2, dx, dy), lo = Math.min(A0, B0), hi = Math.max(A0, B0); if (hi - lo < 0.02) continue; const low = A0 < B0 ? ta : tb; if (low && (low.t.dx ? dx : dy)) continue;   // (a tunnel's mouth is drawn with the tunnel)
        const L = D(A0 < B0 ? X : x, A0 < B0 ? Y2 : y), hh = hallAt[A0 < B0 ? kb : ka]; S.box(dx ? gx(x + 1) : gcx(x), lo - 0.02, dy ? gz(y + 1) : gcz(y), dx ? 0.3 : C, hi - lo + 0.2, dx ? C : 0.3, (hh && hh.wall) || L.wall, hh && hh.tint != null ? hh.tint : L.tint, { under: true, top: false }); count.curtains = (count.curtains || 0) + 1; } }

    /* ── THE HALLS ── */
    halls.forEach(h => { const [x0, y0, x1, y1] = h.r, X0 = gx(x0), X1 = gx(x1 + 1), Z0 = gz(y0), Z1 = gz(y1 + 1), L = LK.district[h.d], xm = (X0 + X1) / 2, zm = (Z0 + Z1) / 2, sp = h.yf + h.sp, key = h.vault || L.vault, tint = h.vaultTint != null ? h.vaultTint : L.tint;
        Object.assign(h, { X0, X1, Z0, Z1, xm, zm });
        if (h.axis) { const ax = h.axis === 'x', a = (ax ? Z1 - Z0 : X1 - X0) / 2, pr = []; const n = h.jag ? 8 : 12; for (let i = 0; i <= n; i++) { const q = Math.PI * i / n; pr.push([a * Math.cos(q), sp + h.rise * Math.sin(q)]); } if (ax) S.sweep(X0, zm, X1, zm, pr, key, tint, { jag: h.jag }); else S.sweep(xm, Z0, xm, Z1, pr, key, tint, { jag: h.jag }); }
        else if (!h.noRoof) S.sweep(X0, zm, X1, zm, [[(Z1 - Z0) / 2, sp], [-(Z1 - Z0) / 2, sp]], key, tint);
        if (h.build) h.build(S, h, c); });

    /* ── THE LAMPS: the section's own lamp on a wall, one every `LK.lampGap` metres or so ── */
    c.lampPass = () => { const lit = [], far = (X, Z, y, g) => !lit.some(q => Math.abs(q[2] - y) < 4 && Math.hypot(q[0] - X, q[1] - Z) < g);
        for (let pass = 0; pass < 2; pass++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open(x, y) || T[y][x] === 'w' || FEET.has(K(x, y))) continue; const h = hallAt[K(x, y)]; if (h && h.lamps === false) continue; if (!pass === !!h) continue; const L = D(x, y), t = cell[K(x, y)], yf = hAt(x, y);
            for (const [dx, dy] of (t ? (t.t.dx ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]) : D4)) { if (open(x + dx, y + dy)) continue; const X = gcx(x) + dx * 1.45, Z = gcz(y) + dy * 1.45; if (!far(X, Z, yf, (h && h.lampGap) || L.lampGap || LK.lampGap)) continue; lit.push([X, Z, yf]); L.lamp(S, X, yf, Z, dx, dy, x, y); count.walllamps = (count.walllamps || 0) + 1; break; } } };
    c.hallAt = hallAt; c.S = S; c.cellAt = cell;
};
