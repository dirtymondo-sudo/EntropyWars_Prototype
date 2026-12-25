/* docs/areas/camelot/castle-kit.js — THE CASTLE KIT (2026-12-25): the pieces every Came A Lot tool builds with, moved here word for word from
   bake-camelot-castle.js (mk = one room on its squares; royalBanner) and bake-camelot.js (sheet = a drawn parts list: walls, roofs, lancets, towers; stoneRail),
   so the Castle in the Sky (bake-camelot-sky.js) is the same castle. `require('.../castle-kit.js')(CAT)`: CAT = DOOR_HQ.catalogue (mk's wall pieces need it). */
'use strict';
module.exports = CAT => {
const C = 3.5, T = 0.3, DW = 1.75, DH = 2.2, r2 = v => Math.round(v * 100) / 100;
const WALL = 'castle_wall', G_TALL = 'urban:GlassWindowTall1a', SLATE = 'urban:MetalRoofTiles1a', WOODD = 'wood';
const STONE2 = 0xb8b0a4, STONE3 = 0xfff6e4, BLUE = 0x4a6cb8, GOLD = 0xd8b050;
function mk(NU, NV, pre) {
    const W = NU * C, Dd = NV * C, X = u => r2(-W / 2 + u * C), Z = v => r2(-Dd / 2 + v * C);
    const R = { NU, NV, W, D: Dd, X, Z, F: [], P: [], props: [], doors: [], npc: [], inner: [], block: {}, free: {}, must: [] };
    const sq = (u, v) => Math.floor(u) + ',' + Math.floor(v) + '@' + (R.lvl || 0); R.sq = sq;   // (a square is free or taken a FLOOR: R.lvl is the floor being built)
    /* a wall on a square line. axis 'u' = it runs west-east on the line v = at; 'v' = north-south on the line u = at; from a to b (squares).
       o: h (its height), y0 (its foot: an upper floor's wall hangs over the walker below), key / tint, glass, doors [[middle, leaf, double]]
       (leaf 'none' = the bare doorway), gaps [[from, to]] (a plain opening, whole squares), draw: false (walked only), walk: false (drawn only) */
    R.walls = [];
    R.wall = (axis, at, a, b, o) => { o = o || {}; if (o.draw !== false) R.walls.push({ axis, at, a, b, y0: (o.base || 0) + (o.y0 || 0), h: o.h || 3.5, doors: (o.doors || []).map(d => d[0]), gaps: o.gaps || [] }); const h = o.h || 3.5, y0 = o.y0 || 0, base = o.base || 0;
        const seg = (s0, s1) => { if (s1 - s0 < 0.02) return; const m = (s0 + s1) / 2, L = (s1 - s0) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m);
            if (o.draw !== false) { const p = { s: 'box', p: [px, r2(base + y0), pz], size: axis === 'u' ? [r2(L), h, T] : [T, h, r2(L)], uv: [3.5, 1.75] }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glass) { p.kind = 'glass'; p.uv = 7; } R.P.push(p); }
            if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01), row = Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(s0) + e), z0: pz, x1: r2(X(s1) - e), z1: pz } : { x0: px, z0: r2(Z(s0) + e), x1: px, z1: r2(Z(s1) - e) }, { t: T, ghost: true, rail: false });
                row.h = h; row.y = r2(base + y0 + h); if (y0 > 0) row.y0 = r2(base + y0); R.F.push(row); } };   // `y` = its top, `y0` = an upper floor wall's own foot (absolute: a stair under the line never lifts it)
        const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
        let cur = a;
        cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return;
            const m = c.d[0], px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), yb = r2(base + y0), fr = o.frame != null ? o.frame : 0x3a3d42;
            if (h > DH + 0.05) { const p = { s: 'box', p: [px, r2(yb + DH), pz], size: axis === 'u' ? [DW, r2(h - DH), T] : [T, r2(h - DH), DW], uv: [3.5, 1.75], under: true }; if (o.key) p.key = o.key; if (o.tint != null) p.tint = o.tint; if (o.glass) { p.kind = 'glass'; p.uv = 7; } R.P.push(p); }
            [-1, 1].forEach(sd => R.P.push({ s: 'box', p: axis === 'u' ? [r2(px + sd * (DW / 2 + 0.06)), yb, pz] : [px, yb, r2(pz + sd * (DW / 2 + 0.06))], size: axis === 'u' ? [0.12, DH + 0.1, T + 0.08] : [T + 0.08, DH + 0.1, 0.12], tint: fr }));
            R.P.push({ s: 'box', p: [px, r2(yb + DH), pz], size: axis === 'u' ? [DW + 0.24, 0.12, T + 0.08] : [T + 0.08, 0.12, DW + 0.24], tint: fr });
            if (c.d[1] && c.d[1] !== 'none') { const r = { x: px, z: pz, rot: axis === 'u' ? 0 : 90, w: DW - 0.2, leaf: c.d[1] }; if (c.d[2]) r.double = true; if (yb > 0) r.y = yb; R.inner.push(r); }
            /* the squares either side of a doorway stay clear of blockers */
            if (axis === 'u') { R.must.push(sq(m, at - 0.5), sq(m, at + 0.5)); } else { R.must.push(sq(at - 0.5, m), sq(at + 0.5, m)); } });
        seg(cur, b); };
    /* a drawn slab (a ceiling, a roof of a low room): squares u0..u1 x v0..v1, its underside at y */
    R.ceil = (u0, v0, u1, v1, y, key, tint) => { const p = { s: 'box', p: [X((u0 + u1) / 2), y, Z((v0 + v1) / 2)], size: [r2((u1 - u0) * C), 0.14, r2((v1 - v0) * C)], under: true, uv: 3.5 }; if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); };
    /* an upper floor over walked ground: a slab the walker stands on (a bridge row), whole squares */
    R.deck = (u0, v0, u1, v1, y, key) => { const ew = (u1 - u0) >= (v1 - v0);
        R.F.push(ew ? { k: 'bridge', x0: X(u0), z0: Z((v0 + v1) / 2), x1: X(u1), z1: Z((v0 + v1) / 2), w: r2((v1 - v0) * C), y, key, rails: false, plain: true }
                    : { k: 'bridge', x0: X((u0 + u1) / 2), z0: Z(v0), x1: X((u0 + u1) / 2), z1: Z(v1), w: r2((u1 - u0) * C), y, key, rails: false, plain: true }); };
    /* a guard rail on an upper floor's edge: posts + two bars, and a low wall nobody on the floor walks through (the walker below passes under) */
    R.guard = (axis, at, a, b, y, tint) => { const m = (a + b) / 2, L = (b - a) * C, px = axis === 'u' ? X(m) : X(at), pz = axis === 'u' ? Z(at) : Z(m), tn = tint != null ? tint : 0x4a4f56;
        for (const yy of [0.55, 1.05]) R.P.push({ s: 'box', p: [px, r2(y + yy), pz], size: axis === 'u' ? [r2(L), 0.06, 0.06] : [0.06, 0.06, r2(L)], tint: tn });
        for (let s = a; s <= b + 0.001; s += 0.5) R.P.push({ s: 'box', p: axis === 'u' ? [X(s), y, pz] : [px, y, Z(s)], size: [0.07, 1.08, 0.07], tint: tn });
        R.F.push(Object.assign({ k: 'wall' }, axis === 'u' ? { x0: r2(X(a) + 0.15), z0: pz, x1: r2(X(b) - 0.15), z1: pz } : { x0: px, z0: r2(Z(a) + 0.15), x1: px, z1: r2(Z(b) - 0.15) }, { t: T, ghost: true, rail: false, y: r2(y + 1.1), y0: y })); };
    /* a flight of stairs, whole squares wide: from the middle of edge (u0, v0) up to (u1, v1); the head runs 0.4 m into the floor it meets */
    R.stair = (u0, v0, u1, v1, w, h0, h1, model) => { const dx = Math.sign(u1 - u0), dz = Math.sign(v1 - v0);
        R.F.push({ k: 'ramp', x0: X(u0), z0: Z(v0), x1: r2(X(u1) + dx * 0.4), z1: r2(Z(v1) + dz * 0.4), w: r2(w * C), h0, h1, stairs: true, model: model || 'steel', edge: 0.15 });
        for (let u = Math.min(u0, u1); u < Math.max(u0, u1) || u === u0 && u === u1; u++) { for (let v = Math.min(v0, v1); v < Math.max(v0, v1) || v === v0 && v === v1; v++) { R.block[sq(u, v)] = 'stair'; if (v0 === v1) break; } if (u0 === u1) break; } };
    /* a model. `B` = it blocks: it stands on the middle of square (u, v) (whole numbers) or fills nu x nv squares from it; decor takes any spot */
    R.B = (key, u, v, face, x) => { const nu = (x && x.nu) || 1, nv = (x && x.nv) || 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) R.block[sq(u + i, v + j)] = key;
        const o = Object.assign({ key, x: X(u + nu / 2), z: Z(v + nv / 2) }, face != null ? { face } : {}, x || {}); delete o.nu; delete o.nv; R.props.push(o); return o; };
    /* (a catalogue WALL piece stands free at its spot: its `y` is its mount height on the wall beside it) */
    R.dec = (key, u, v, face, x) => { const o = Object.assign({ key, x: X(u), z: Z(v) }, face != null ? { face } : {}, x || {}); if (CAT[key] && CAT[key].wall && o.y != null) { o.mount = o.y; delete o.y; } R.props.push(o); return o; };
    /* a bulb under a ceiling at y (a real light: three-renderer.js HQ_PROP_LIGHT_MAX = 10 a room, so at most eight of these) */
    R.bulb = (u, v, y) => R.props.push({ key: 'bare_bulb', x: X(u), z: Z(v), ceil: true, y });
    R.who = (race, u, v, face, say) => { const n = { x: X(u), z: Z(v), face: face || 0, race }; if (say) n.say = say; R.npc.push(n); R.block[sq(u, v)] = R.block[sq(u, v)] || null; };
    R.lamp = (u, v, y) => R.P.push({ s: 'box', p: [X(u), r2(y - 0.5), Z(v)], size: [0.04, 0.5, 0.04], tint: 0x2a2c30 }, { s: 'cyl', p: [X(u), r2(y - 0.72), Z(v)], r: 0.42, r2: 0.16, h: 0.22, seg: 10, tint: 0x2a2c30 }, { s: 'cyl', p: [X(u), r2(y - 0.78), Z(v)], r: 0.3, h: 0.06, seg: 10, tint: 0xfff4d8, glow: 1 });
    R.sign = (words, u, v, y, w, h, ry, fg, bg, font) => R.P.push({ s: 'quad', p: [X(u), y, Z(v)], size: [w, h], ry: ry || 0, key: 'txt:' + words + '|' + (fg || '#f0f0f0') + '|' + (bg || '') + '|' + r2(w / h) + '||' + (font || 'stencil'), uv: 'fit', kind: bg ? 'wall' : 'over' });
    R.box = (u, v, y, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [X(u), y, Z(v)], size: [w, h, d] }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; R.P.push(p); return p; };
    return R;
}
function royalBanner(cx, y0, cz, w, h, nz) {
    const P = [], r = v => Math.round(v * 1000) / 1000, GO = 0xd8b050, IRON = 0x2a2c30, top = h;
    /* the rod, its finials, the two brackets back to the wall */
    P.push({ s: 'box', p: [cx, r(y0 + top), cz], size: [r(w + 0.5), 0.09, 0.09], tint: IRON }); for (const s of [-1, 1]) { P.push({ s: 'box', p: [r(cx + s * (w / 2 + 0.3)), r(y0 + top - 0.04), cz], size: [0.17, 0.17, 0.17], tint: GO }); P.push({ s: 'box', p: [r(cx + s * w * 0.3), r(y0 + top + 0.02), r(cz - nz * 0.14)], size: [0.06, 0.06, 0.3], tint: IRON }); }
    /* THE CLOTH (2026-11-23, mondo: "camelot still has those red banners that dont match the flag"): ONE sheet with the kingdom's own arms,
       his pick on the Zone Flags mock-up (the sword behind the shield, crests/cam_sword_shield.png): blue, a gold border, the red shield with the
       gold chevron, the swallowtail cut out of the picture. The renderer hangs it from the rod and lets it sway (three-renderer.js
       _hqArchFlagsOut, 'mark:banner:<flag>' = a data.js ZONE_FLAGS flag; THE ZONE FLAGS). */
    P.push({ s: 'box', p: [cx, r(y0), r(cz + nz * 0.02)], size: [r(w), r(h), 0.03], key: 'mark:banner:camelot', tint: 0xffffff, ds: true });
    return P;
}
function sheet() {
    const P = [];
    const add = (o, key, tint, x) => { if (key) o.key = key; if (tint != null) o.tint = tint; if (x) Object.assign(o, x); if (/GlassWindow/.test(key || '') && o.glow == null) o.glow = 0.35; if (key === WALL) { if (o.gain == null) o.gain = 2.55; if (o.uv == null) o.uv = 2.8; } if (key === SLATE && o.gain == null) o.gain = 1.5; P.push(o); return o; };
    return { P,
        box: (x, y, z, w, h, d, key, tint, o) => add({ s: 'box', p: [x, y, z], size: [w, h, d] }, key, tint, o),
        cyl: (x, y, z, r, h, key, tint, o) => add({ s: 'cyl', p: [x, y, z], r, h }, key, tint, o),
        /* a roof is drawn from outside only, so it gets its underside (2026-11-15, mondo: "gaps in the village buildings roofs": from the street
           you looked up past the eaves, through the roof, at the sky): one timber sheet facing down, eave to eave */
        roof: (form, x, y, z, w, h, d, key, tint, o) => { add({ s: 'box', p: [x, y, z], size: [w, 0.02, d], sides: false, top: false, under: true, roof: true, ry: (o && o.ry) || 0 }, WOODD, 0x4a3626);
            return add({ s: 'roof', form, p: [x, y, z], size: [w, h, d], roof: true }, key, tint, o); },
        /* the four walls w x d, h high, 5 cm proud, the doorway cut in the front (+z) at the texbuilding's own door place */
        shell(w, h, d, key, tint, door) { const e = 0.05, W = w + 2 * e, D = d + 2 * e;
            add({ s: 'box', p: [0, 0, 0], size: [W, h, D], top: false, faces: 'blr' }, key, tint);
            add({ s: 'quad', p: [0, 0, D / 2], size: [W, h], ry: 0, hole: [door.lx, door.cw, 2.2] }, key, tint); },
        /* battlements round a flat top: merlons 1.1 long every 2 m on the four edges */
        crown(w, d, y, key, tint) { for (const s of [-1, 1]) { const nx = Math.floor(w / 2), nz = Math.floor(d / 2);
            add({ s: 'box', p: [-w / 2 + 0.55, y, s * (d / 2 - 0.25)], size: [1.1, 1.0, 0.5], n: nx, step: [w / nx, 0, 0] }, key, tint);
            add({ s: 'box', p: [s * (w / 2 - 0.25), y, -d / 2 + 0.55], size: [0.5, 1.0, 1.1], n: nz, step: [0, 0, d / nz] }, key, tint); } },
        /* A LANCET WINDOW: a stone bay proud of the wall with a pointed opening, the lit glass behind it. n = the wall it is on: f b l r */
        lancet(x, y, z, n, w, h, o) { o = o || {}; const ry = { f: 0, r: 270, b: 180, l: 90 }[n], ex = n === 'r' ? 1 : n === 'l' ? -1 : 0, ez = n === 'f' ? 1 : n === 'b' ? -1 : 0, fr = o.fr || 0.45, rise = o.rise || w * 0.8, W2 = w + 2 * fr, H = h + 0.35;
            add({ s: 'box', p: [x + ex * 0.06, y + 0.1, z + ez * 0.06], size: ex ? [0.12, h - 0.1, w + 0.1] : [w + 0.1, h - 0.1, 0.12] }, G_TALL + '-Glow', o.tint != null ? o.tint : 0xffd98a, { glow: o.glow || 0.9, win: 'keep', uv: [w > 2 ? 1.75 : 1.2, 2.4] });
            add({ s: 'archw', p: [x + ex * 0.2, y, z + ez * 0.2], size: [W2, H, 0.5], hole: [w, h - rise, 0], rise, seg: 6, ry, faces: 'f', ends: true, rim: [0.18, 0.14], tintRim: STONE3 }, WALL, o.stone != null ? o.stone : STONE3);
            add({ s: 'box', p: [x + ex * 0.36, y - 0.3, z + ez * 0.36], size: ex ? [0.85, 0.35, W2 + 0.3] : [W2 + 0.3, 0.35, 0.85] }, WALL, STONE2, { under: true });
            if (w > 1.2) for (let i = 1; i < Math.round(w / 0.9); i++) { const t = -w / 2 + i * w / Math.round(w / 0.9); add({ s: 'box', p: [x + ex * 0.2 + (ez ? t : 0), y, z + ez * 0.2 + (ex ? t : 0)], size: [0.13, h - 0.25 - rise * Math.pow(Math.abs(2 * t / w), 2), 0.13] }, WALL, STONE3); } },
        banner(x, y, z, w, h) { royalBanner(x, y, z, w, h, 1).forEach(p => P.push(p)); },
        /* a round tower: the shaft from y0, lit slits round it, a corbelled gallery under the eaves, the blue cone, a gilt finial, the flag */
        tower(x, z, r, y0, h, ch, tint) { const top = y0 + h;
            add({ s: 'cyl', p: [x, y0, z], r, h, seg: 16 }, WALL, tint);
            add({ s: 'cyl', p: [x, top - 1.8, z], r: r + 0.5, h: 1.8, seg: 16 }, WALL, STONE3);
            add({ s: 'cyl', p: [x, top - 2.3, z], r: r + 0.25, h: 0.5, seg: 16 }, WALL, STONE2);
            for (let y = y0 + 6; y < top - 5; y += 7) { add({ s: 'box', p: [x, y, z], size: [0.6, 2.4, 0.12], ring: { n: 4, r: r + 0.03, a0: 45 }, glow: 0.9, win: 'keep' }, G_TALL + '-Glow', 0xffd98a); add({ s: 'archw', p: [x, y - 0.2, z], size: [1.3, 3.0, 0.4], hole: [0.6, 2.0, 0], rise: 0.55, seg: 4, faces: 'f', ring: { n: 4, r: r + 0.05, a0: 45 } }, WALL, STONE3); }
            for (let y = y0 + 9.5; y < top - 4; y += 10.5) add({ s: 'cyl', p: [x, y, z], r: r + 0.16, h: 0.4, seg: 16 }, WALL, STONE3);
            add({ s: 'cyl', p: [x, y0, z], r: r + 0.35, h: 1.4, seg: 16, r2: r + 0.12 }, WALL, STONE2);
            add({ s: 'box', p: [x, top - 3.0, z], size: [0.5, 0.75, 0.7], ring: { n: Math.round(r * 5), r: r + 0.2, a0: 0 } }, WALL, STONE2);
            add({ s: 'cyl', p: [x, top - 0.3, z], r: r + 1.0, h: 0.3, seg: 16, roof: true }, WOODD, 0x4a3626);   // the eave's underside: the cone sits ON the tower (mondo: "roofs don't connect")
            add({ s: 'cyl', p: [x, top, z], r: r + 1.0, h: ch, seg: 16, r2: 0, roof: true }, SLATE, BLUE);
            add({ s: 'cyl', p: [x, top + ch - 0.5, z], r: 0.3, h: 1.3, seg: 8, r2: 0, roof: true }, null, GOLD);
            add({ s: 'cyl', p: [x, top + ch, z], r: 0.09, h: 4.2, seg: 6, roof: true }, null, 0x403830);
            add({ s: 'box', p: [x + 1.25, top + ch + 2.6, z], size: [2.5, 1.4, 0.06], ds: true, roof: true }, 'mark:flag:camelot', 0xffffff); } };   // the kingdom flag flies (THE ZONE FLAGS: the renderer waves it)
}
function stoneRail(a, q, ox, oz) { const dx = q[2] - q[0], dz = q[3] - q[1], len = r2(Math.hypot(dx, dz)), px = r2((q[0] + q[2]) / 2 - ox), pz = r2((q[1] + q[3]) / 2 - oz), ew = Math.abs(dx) > Math.abs(dz), n = Math.max(1, Math.round(len / 1.75)), st = len / n;
    a.box(px, q[4], pz, ew ? len : 0.6, 1.1, ew ? 0.6 : len, WALL, 0xfaf0de);
    a.box(ew ? r2(px - len / 2 + st / 2) : px, q[4] + 1.1, ew ? pz : r2(pz - len / 2 + st / 2), ew ? 0.95 : 0.6, 0.6, ew ? 0.6 : 0.95, WALL, STONE3, { n, step: ew ? [st, 0, 0] : [0, 0, st] }); }
return { mk, royalBanner, sheet, stoneRail };
};
