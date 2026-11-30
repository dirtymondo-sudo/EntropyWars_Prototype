/* THE ESTATE · THE HAUNTED HOUSE, ONE BUILDING (2026-11-30, mondo: "there is no need for there to be loading screens in between the rooms, i cant even
   access the stairs because they are up against the wall ... its raining inside ... completely redo the Haunted house from an architectural point of view,
   like the buildings in disaster city, make the exterior, then do the interior, then do another pass on both").

   The house is ONE walk-in building in the Estate's own room (district H, home squares 14..22 x 50..56, its front on the south): no room behind its door.
   The five old rooms (the Hall, Upstairs, the Attic, the Nursery, the Cellar) are floors and rooms of it; everything they held is here.

   HOW IT STANDS (the engine's rules for floors over floors: bake-camelot-castle.js's header, bake-dumb.js THE ROOM KIT)
     · every height is ABSOLUTE (`absY: true` rows): the cellar floor 3.5, the ground floor 7, the first floor 10.5, the attic 14, the roof 17.5
     · the ground is levelled to 7 under and round the house (the tool's PADS); the CELLAR is a PIT cut in it under the west wing (its sides straight down)
     · the hall, the east wing and the two stairs' masses stand on the GROUND; every other floor is a `bridge` deck
     · a stair is a `ramp` on the ground, never over a room: the grand stair in the middle of the hall (7 -> 10.5), the cellar stair beside it under the
       west gallery (7 -> 3.5), the attic stair in the east wing (10.5 -> 14, a solid chimney mass under it)
     · the shell is a hollow `texbuilding` (its own outside and inside off): the outer walls, the front door's swinging leaves, the back doorway
     · inner walls: a drawn box + a ghost `wall` with its foot (`y0`) and top (`y`); inner doors: the shell row's `inner` leaves
   u runs west to east 0..8, v north to south 0..6 (squares of 3.5 m); the front door is on v = 6 at u = 4.

   THE PLAN
     cellar   (3.5)  u 0..2 x v 0..6 + the stair's foot (2,0): the furnace, the well, the racks, the coal chute, the box on trestles, the way down (the mystery dungeon)
     ground   (7)    the HALL u 2..6 x v 3..6 (two storeys high in its middle) · the grand stair u 3..5, v 3 -> 1 · the cellar stair u 2..3, v 3 -> 1 behind THE CELLAR DOOR
                     · the east passage u 5..6, v 1..3 · the BACK LOBBY v 0..1 (the back door) · the KITCHEN u 0..2, v 0..3 · the DINING ROOM u 0..2, v 3..6
                     · the LIBRARY u 6..8, v 0..3 (round the chimney mass) · the PARLOUR u 6..8, v 3..6 (THE HEARTH)
     first    (10.5) the LANDING v 0..1 · two GALLERIES u 2..3 and u 5..6 over the hall · bedrooms 1, 2 and THE NURSERY (237) in the west wing ·
                     the attic stair's passage, bedroom 3 and bedroom 4 (THE WARDROBE) in the east wing
     attic    (14)   one room under the roof: the trunk, the one bulb, the mattress, the home movies

   module.exports(ctx) -> { row (the shell row's options), outside(a, w, d) (the look: ctx.building's parts callback), inside() (everything else; call it
   after ctx.building) } */
'use strict';
const C = 3.5, NU = 8, NV = 6, SX = 14, SY = 50;
const CEL = 3.5, G0 = 7, F1 = 10.5, AT = 14, TOP = 17.5, DW = 1.75, DH = 2.3;
/* the sheets (the urban pack + the rooms' own): clapboard, dark timber, shingles, boards, brick, plaster */
const U = n => 'urban:' + n, WD = U('WoodGeneric1b'), WD2 = U('WoodGeneric1a'), SHG = U('WoodGeneric2a'), FLR = U('WoodFlooring1d'), FLR2 = U('WoodFlooring1a'), GLS = U('GlassWindowTall1a'), BRK = U('BrickMasonry1a'), PLS = U('PlasterWallPainted1b');
const WALL = 0x8a8494, TRIM = 0x26222a, ROOF = 0x2c2830, LIT = 0xf0c868, DARK = 0x2a3040, SHUTC = 0x3a4440, BASE = 0x6a6068, PLANK = 0x6a5a48, IRON = 0x1c1c20, AMBER = 0xff9a30;
/* the rooms' colours (the five old rooms' own: the Hall's plum plaster over a dark dado, the landing's grey, the Nursery's pink, the attic's bare boards, the cellar's brick) */
const T_HALL = 0x7a5c62, T_UP = 0x6e6270, T_NURS = 0xc8a8b0, T_ATTIC = 0x6a5238, T_CEL = 0x6a5a52, T_DADO = 0x5a3c2c, T_KIT = 0x7c7a66, T_LIB = 0x4e3a34, T_PARL = 0x5c4a58, T_DIN = 0x5a2f34, T_CEIL = 0x9a8c80, T_FLOOR = 0x6a4a34;

module.exports = function (ctx) {
    const { gx, r2, feat, props, npc } = ctx;
    const cx = gx(SX + NU / 2), cz = gx(SY + NV / 2);
    const LX = u => r2((u - NU / 2) * C), LZ = v => r2((v - NV / 2) * C);            // the building's frame (its middle; +z = the front, south)
    const X = u => r2(cx + (u - NU / 2) * C), Z = v => r2(cz + (v - NV / 2) * C);    // the home room's metres
    const PARTS = [], INNER = [];
    const part = p => { PARTS.push(p); return p; };
    const box = (u, v, y, w, h, d, key, tint, x) => { const p = Object.assign({ s: 'box', p: [LX(u), r2(y), LZ(v)], size: [r2(w), r2(h), r2(d)] }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; return part(p); };
    const cyl = (u, v, y, r, h, key, tint, x) => { const p = Object.assign({ s: 'cyl', p: [LX(u), r2(y), LZ(v)], r, h, seg: 10 }, x || {}); if (key) p.key = key; if (tint != null) p.tint = tint; return part(p); };
    const ghost = (x0, z0, x1, z1, y0, y1, t) => feat({ k: 'wall', absY: true, x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), t: t || 0.3, ghost: true, rail: false, h: r2(y1 - y0), y: r2(y1), y0: r2(y0) });

    /* ── THE KIT ──
       wall(axis, at, a, b, o)   a wall on a line. axis 'u' = west-east on the line v = at, 'v' = north-south on the line u = at.
                                 o: y0 (its foot, absolute), h (3.5), key / tint (the wall's own sheet), sk: [tint on its north / west side, tint on its south / east side]
                                 (a room's own colour on its side), dado: true (a dark timber dado both sides), doors: [[middle, leaf | 'none', double]], gaps: [[from, to]],
                                 draw: false (walked only), walk: false (drawn only), t (its thickness, 0.18)
       thick(axis, at, a, b, y0, h, side, key, tint)   a 0.95 m mass on a line, grown to `side` (-1 north / west, +1 south / east): it hides the bank the ground makes at a pit's or a
                                 stair's foot (the higher ground wins on a line: the fall is in the lower square's first 0.875 m) and the walker stops at its face
       deck / guard / stair      an upper floor, a balustrade, a flight */
    const wall = (axis, at, a, b, o) => { o = o || {}; const y0 = o.y0 != null ? o.y0 : G0, h = o.h || 3.5, T = o.t || 0.18, key = o.key || PLS, tint = o.tint != null ? o.tint : T_HALL;
        const seg = (s0, s1) => { if (s1 - s0 < 0.02) return; const m = (s0 + s1) / 2, L = (s1 - s0) * C, bx = (yy, hh, tt, kk, tn, off, x) => axis === 'u' ? box(m, at + (off || 0) / C, yy, L, hh, tt, kk, tn, x) : box(at + (off || 0) / C, m, yy, tt, hh, L, kk, tn, x);
            if (o.draw !== false) { bx(y0, h, T, key, tint, 0, { uv: [3.5, 1.75] });
                if (o.sk) { if (o.sk[0] != null) bx(y0, h, 0.03, key, o.sk[0], -(T / 2 + 0.015), { uv: [3.5, 1.75] }); if (o.sk[1] != null) bx(y0, h, 0.03, key, o.sk[1], T / 2 + 0.015, { uv: [3.5, 1.75] }); }
                if (o.dado) { bx(y0, 1.0, T + 0.1, WD2, T_DADO, 0, { uv: [1.75, 1.75] }); bx(y0 + 1.0, 0.07, T + 0.16, WD2, TRIM, 0); }
                bx(y0, 0.16, T + 0.12, WD2, TRIM, 0); }                                                                                       // the skirting
            if (o.walk !== false) { const e = Math.min(0.15, L / 2 - 0.01); if (axis === 'u') ghost(X(s0) + e, Z(at), X(s1) - e, Z(at), y0, y0 + h); else ghost(X(at), Z(s0) + e, X(at), Z(s1) - e, y0, y0 + h); } };
        const cuts = (o.doors || []).map(d => ({ a: d[0] - DW / 2 / C, b: d[0] + DW / 2 / C, d })).concat((o.gaps || []).map(g => ({ a: g[0], b: g[1] }))).sort((p, q) => p.a - q.a);
        let cur = a;
        cuts.forEach(c => { seg(cur, c.a); cur = c.b; if (!c.d) return; const m = c.d[0];
            if (h > DH + 0.05 && o.draw !== false) { if (axis === 'u') box(m, at, y0 + DH, DW, h - DH, T, key, tint, { uv: [3.5, 1.75], under: true }); else box(at, m, y0 + DH, T, h - DH, DW, key, tint, { uv: [3.5, 1.75], under: true }); }
            for (const sd of [-1, 1]) { if (axis === 'u') box(m + sd * (DW / 2 + 0.06) / C, at, y0, 0.12, DH + 0.1, T + 0.1, WD2, TRIM); else box(at, m + sd * (DW / 2 + 0.06) / C, y0, T + 0.1, DH + 0.1, 0.12, WD2, TRIM); }
            if (axis === 'u') box(m, at, y0 + DH, DW + 0.24, 0.12, T + 0.1, WD2, TRIM); else box(at, m, y0 + DH, T + 0.1, 0.12, DW + 0.24, WD2, TRIM);
            if (c.d[1] && c.d[1] !== 'none') { const r = { x: axis === 'u' ? LX(m) : LX(at), z: axis === 'u' ? LZ(at) : LZ(m), rot: axis === 'u' ? 0 : 90, w: DW - 0.1, h: DH, leaf: c.d[1], y: r2(y0 - G0) }; if (c.d[2]) r.double = true; INNER.push(r); } });
        seg(cur, b); };
    const thick = (axis, at, a, b, y0, h, side, key, tint, x) => { const W = 0.95, m = (a + b) / 2, L = (b - a) * C, off = side * W / 2 / C;
        if (axis === 'u') { box(m, at + off, y0, L, h, W, key, tint, Object.assign({ uv: [1.75, 1.75] }, x || {})); ghost(X(a) + 0.1, Z(at + off), X(b) - 0.1, Z(at + off), y0, y0 + h, W - 0.1); }
        else { box(at + off, m, y0, W, h, L, key, tint, Object.assign({ uv: [1.75, 1.75] }, x || {})); ghost(X(at + off), Z(a) + 0.1, X(at + off), Z(b) - 0.1, y0, y0 + h, W - 0.1); } };
    /* a deck: the squares u0..u1 x v0..v1 at y. `g` = how far it runs past each side [w, n, e, s] in metres (decks lap each other and solid ground by 0.5 m; never through an outer wall) */
    const deck = (ua, va, ub, vb, y, g, key) => { g = g || [0, 0, 0, 0]; const x0 = X(ua) - g[0], z0 = Z(va) - g[1], x1 = X(ub) + g[2], z1 = Z(vb) + g[3], ew = (x1 - x0) >= (z1 - z0);
        feat(Object.assign({ k: 'bridge', absY: true }, ew ? { x0: r2(x0), z0: r2((z0 + z1) / 2), x1: r2(x1), z1: r2((z0 + z1) / 2), w: r2(z1 - z0) } : { x0: r2((x0 + x1) / 2), z0: r2(z0), x1: r2((x0 + x1) / 2), z1: r2(z1), w: r2(x1 - x0) },
            { y, thick: 0.22, key: key || FLR, tint: key ? T_ATTIC : T_FLOOR, rails: false, plain: true, mouths: false }));
        /* the boards you see: the same thin stained slab as the hall's floor, laid on the deck (one floor colour through the house) */
        box(((x0 + x1) / 2 - X(0)) / C, ((z0 + z1) / 2 - Z(0)) / C, y, r2(x1 - x0), 0.04, r2(z1 - z0), key || FLR, key ? T_ATTIC : T_FLOOR, { sides: false, uv: 3.5 }); };
    const guard = (axis, at, a, b, y) => { const m = (a + b) / 2, L = (b - a) * C, n = Math.max(2, Math.round(L / 0.35));
        if (axis === 'u') { box(m, at, y + 1.0, L, 0.09, 0.14, WD2, TRIM); box(m, at, y, L, 0.1, 0.12, WD2, TRIM); box(a + 0.05 / C, at, y + 0.1, 0.07, 0.9, 0.07, WD2, 0x3a2c24, { n, step: [r2((L - 0.1) / (n - 1)), 0, 0] }); ghost(X(a) + 0.1, Z(at), X(b) - 0.1, Z(at), y, y + 1.1); }
        else { box(at, m, y + 1.0, 0.14, 0.09, L, WD2, TRIM); box(at, m, y, 0.12, 0.1, L, WD2, TRIM); box(at, a + 0.05 / C, y + 0.1, 0.07, 0.9, 0.07, WD2, 0x3a2c24, { n, step: [0, 0, r2((L - 0.1) / (n - 1))] }); ghost(X(at), Z(a) + 0.1, X(at), Z(b) - 0.1, y, y + 1.1); } };
    const stair = (ua, va, ub, vb, w, h0, h1) => feat({ k: 'ramp', absY: true, x0: X(ua), z0: Z(va), x1: X(ub), z1: Z(vb), w, h0, h1, stairs: true, model: 'wood', edge: 0.15, rails: false, noShade: true });   // (no pack rail: the house's own dark balustrade, or the stairwell's walls; noShade: the sun's map never lies on a tread indoors)
    /* a thing on a floor: `lvl` = the floor it stands on (absolute); a wall piece gives `m` (its mount height on the wall); `up` = on a table (metres over the floor) */
    const P = (key, u, v, lvl, face, o) => { o = Object.assign({}, o || {}); const r = { key, x: X(u), z: Z(v) }; if (face != null) r.face = face;
        if (o.m != null) { r.mount = o.m; delete o.m; r.y = lvl; }   // (the cellar's too: a wall piece with no y hangs over the floor ABOVE it) else if (o.ceil) { r.ceil = true; r.y = r2(lvl); delete o.ceil; }
        else { const up = o.up || 0; delete o.up; r.y = r2(lvl + up); }
        if (lvl === CEL && !r.ceil) r.floor = true;   // the cellar's pieces stand on the pit's own ground (a rack at the wall's foot stood on the wall's top: the kitchen)
        if (!o.light) r.noLight = true; delete o.light; props.push(Object.assign(r, o)); return r; };
    const who = (race, u, v, lvl, face, o) => { const n = Object.assign({ x: X(u), z: Z(v), face: face || 0, race }, o || {}); n.y = lvl; npc.push(n); return n; };
    const sign = (words, u, v, y, w, h, ry, fg, bg, font) => part({ s: 'quad', p: [LX(u), y, LZ(v)], size: [w, h], ry: ry || 0, key: 'txt:' + words + '|' + (fg || '#e8dcc0') + '|' + (bg || '') + '|' + r2(w / h) + '||' + (font || 'fell'), uv: 'fit', kind: bg ? 'wall' : 'over' });

    /* ── THE WINDOWS: one list for the outside and the inside. [face, the square's middle along it, the floor (0 ground, 1 first), o] ── */
    const WINS = [];
    { const add = (face, m, fl, o) => WINS.push({ face, m, fl, o: o || {} });
      [0.5, 1.5, 2.5, 5.5, 6.5, 7.5].forEach((m, i) => { add('f', m, 0, { boards: i === 1, lit: i === 4 }); add('f', m, 1, { lit: i === 0, shut: i === 5 ? 'l' : undefined }); });
      [0.5, 1.5, 2.5, 3.5, 5.5, 6.5, 7.5].forEach((m, i) => add('b', m, 0, { boards: i === 5 })); [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5].forEach((m, i) => add('b', m, 1, { lit: i === 3 }));
      [0.5, 1.5, 2.5, 3.5, 4.5, 5.5].forEach((m, i) => { add('l', m, 0, { boards: i === 1 }); add('l', m, 1, { lit: i === 4 }); });
      [0.5, 3.5, 4.5, 5.5].forEach((m, i) => add('r', m, 0, { boards: i === 2 })); [0.5, 3.5, 5.5].forEach((m, i) => add('r', m, 1, { shut: i === 0 ? 'r' : undefined })); }
    const WY = [1.1, 4.5], WH = 1.7, WW = 1.3;

    /* ══ THE OUTSIDE (the building's own frame: x along the front, +z out of it, y over the house's foot at 7) ══ */
    const outside = (a, w, d) => { const f = d / 2, h2 = w / 2, TH = 0.24;
        const B = (face, u, y0, dn, su, sh, sn, key, tint, x) => { const fb = face === 'f' || face === 'b', sg = (face === 'f' || face === 'r') ? 1 : -1, base = fb ? f : h2;
            return fb ? a.box(u, y0, sg * (base + dn), su, sh, sn, key, tint, x) : a.box(sg * (base + dn), y0, u, sn, sh, su, key, tint, x); };
        /* the walls: clapboard, two storeys, cut for the two doorways */
        const run = (face, a0, a1, y0, hh) => B(face, (a0 + a1) / 2, y0, -TH / 2, a1 - a0, hh, TH, WD, WALL, { uv: [3.5, 1.75] });
        run('f', -h2, -1.05, 0, 7); run('f', 1.05, h2, 0, 7); run('f', -1.05, 1.05, 2.5, 4.5);
        run('b', -h2, 1.75 - 0.75, 0, 7); run('b', 1.75 + 0.75, h2, 0, 7); run('b', 1.0, 2.5, 2.4, 4.6);
        run('l', -f, f, 0, 7); run('r', -f, f, 0, 7);
        /* the brick base, the corner boards, the belt course, the cornice and its brackets */
        for (const s of [-1, 1]) { a.box(s * (h2 / 2 + 0.65), 0, f + 0.1, h2 - 1.3 + 0.3, 0.6, 0.2, BRK, BASE); a.box(s * (h2 + 0.1), 0, 0, 0.2, 0.6, d + 0.4, BRK, BASE); }
        a.box(-h2 / 2 - 0.25 + 0.5, 0, -f - 0.1, h2 + 1.5, 0.6, 0.2, BRK, BASE); a.box(h2 / 2 + 1.25, 0, -f - 0.1, h2 - 2.5 + 0.3, 0.6, 0.2, BRK, BASE);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * h2, 0.6, sz * f, 0.34, 6.2, 0.34, WD2, TRIM);
        for (const s of [-1, 1]) { a.box(0, 3.42, s * (f + 0.05), w + 0.26, 0.2, 0.14, WD2, TRIM); a.box(s * (h2 + 0.05), 3.42, 0, 0.14, 0.2, d + 0.26, WD2, TRIM);
            a.box(0, 6.72, s * (f + 0.25), w + 0.9, 0.28, 0.5, WD2, TRIM, { roof: true, under: true }); a.box(s * (h2 + 0.25), 6.72, 0, 0.5, 0.28, d + 0.9, WD2, TRIM, { roof: true, under: true });
            a.box(-h2 + 0.9, 6.32, s * (f + 0.22), 0.16, 0.4, 0.36, WD2, TRIM, { n: 16, step: [(w - 1.8) / 15, 0, 0] }); a.box(s * (h2 + 0.22), 6.32, -f + 0.9, 0.36, 0.4, 0.16, WD2, TRIM, { n: 12, step: [0, 0, (d - 1.8) / 11] }); }
        /* the mansard: the attic's storey in the roof (a steep slate face all round, a flat top with an iron cresting) */
        { const O = 0.45, IN = 1.25, RH = 3.5, hx = h2 + O, hz = f + O;
          a.P.push({ s: 'sweep', p: [0, 7, 0], closed: true, path: [[-hx, -hz, -1, -1], [hx, -hz, 1, -1], [hx, hz, 1, 1], [-hx, hz, -1, 1]], prof: [[-(IN + O), RH], [0, 0]], key: SHG, tint: ROOF, roof: true, ds: true, uv: [3.5, 1.75] });
          a.box(0, 7 + RH - 0.02, 0, w - 2 * IN + 0.3, 0.14, d - 2 * IN + 0.3, WD2, TRIM, { roof: true });
          a.box(0, 7, 0, w + 2 * O, 0.06, d + 2 * O, WD2, 0x4a3626, { roof: true, top: false, sides: false, under: true });
          for (const s of [-1, 1]) { a.box(-h2 + IN + 0.3, 7 + RH + 0.12, s * (f - IN), 0.06, 0.5, 0.06, null, IRON, { n: Math.round((w - 2 * IN - 0.6) / 0.6) + 1, step: [0.6, 0, 0], roof: true }); a.box(0, 7 + RH + 0.5, s * (f - IN), w - 2 * IN, 0.05, 0.05, null, IRON, { roof: true });
              a.box(s * (h2 - IN), 7 + RH + 0.12, -f + IN + 0.3, 0.06, 0.5, 0.06, null, IRON, { n: Math.round((d - 2 * IN - 0.6) / 0.6) + 1, step: [0, 0, 0.6], roof: true }); a.box(s * (h2 - IN), 7 + RH + 0.5, 0, 0.05, 0.05, d - 2 * IN, null, IRON, { roof: true }); }
          /* the dormers in the mansard: one over every second window */
          const dormer = (face, u, lit) => { const fb = face === 'f' || face === 'b', sg = (face === 'f' || face === 'r') ? 1 : -1, base = (fb ? f : h2) - 0.35, ry = fb ? 0 : 90;
              if (fb) { a.box(u, 7.5, sg * (base - 0.5), 1.7, 1.9, 1.5, WD, WALL, { top: false, uv: [3.5, 1.75], roof: true }); a.roof('gable', u, 9.4, sg * (base - 0.5), 1.9, 0.8, 2.1, SHG, ROOF, { ry: 90, keyEnd: WD, tintEnd: WALL });
                  a.box(u, 7.8, sg * (base + 0.27), 1.0, 1.3, 0.06, GLS, lit ? LIT : DARK, { glow: lit ? 0.6 : 0.05, roof: true }); a.box(u, 7.68, sg * (base + 0.3), 1.4, 0.12, 0.16, WD2, TRIM, { roof: true }); a.box(u, 9.12, sg * (base + 0.3), 1.4, 0.12, 0.16, WD2, TRIM, { roof: true }); }
              else { a.box(sg * (base - 0.5), 7.5, u, 1.5, 1.9, 1.7, WD, WALL, { top: false, uv: [3.5, 1.75], roof: true }); a.roof('gable', sg * (base - 0.5), 9.4, u, 1.9, 0.8, 2.1, SHG, ROOF, { keyEnd: WD, tintEnd: WALL });
                  a.box(sg * (base + 0.27), 7.8, u, 0.06, 1.3, 1.0, GLS, lit ? LIT : DARK, { glow: lit ? 0.6 : 0.05, roof: true }); a.box(sg * (base + 0.3), 7.68, u, 0.16, 0.12, 1.4, WD2, TRIM, { roof: true }); a.box(sg * (base + 0.3), 9.12, u, 0.16, 0.12, 1.4, WD2, TRIM, { roof: true }); }
              void ry; };
          [-10.5, -6.1, 6.1, 10.5].forEach((x, i) => dormer('f', x, i === 3)); [-10.5, -3.5, 3.5, 10.5].forEach(x => dormer('b', x)); [-6, 0, 6].forEach((z, i) => { dormer('l', z, i === 0); dormer('r', z); }); }
        /* the tower over the door: it stands on the hall's front and rises past the roof, a louvred top, a steep cap, the weathervane */
        { const tz = f - 2.8, TW = 5.6;
          for (const sx of [-1, 1]) a.box(sx * 2.8, 0.6, f + 0.02, 0.3, 6.2, 0.3, WD2, TRIM);                                                  // its corners on the front
          a.box(0, 7, tz, TW, 7.0, TW, WD, WALL, { top: false, uv: [3.5, 1.75], roof: true }); a.roof('pyramid', 0, 14, tz, TW + 1.0, 6.0, TW + 1.0, SHG, ROOF);
          a.box(0, 13.7, tz, TW + 0.5, 0.3, TW + 0.5, WD2, TRIM, { roof: true }); a.box(0, 10.4, tz, TW + 0.3, 0.2, TW + 0.3, WD2, TRIM, { top: false, roof: true });
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * 2.8, 7, tz + sz * 2.8, 0.3, 6.7, 0.3, WD2, TRIM, { roof: true });
          for (const s of [-1, 1]) { a.box(0, 11.3, tz + s * 2.83, 1.7, 0.12, 0.08, WD2, TRIM, { n: 7, step: [0, 0.24, 0], roof: true }); a.box(0, 11.2, tz + s * 2.81, 1.9, 1.8, 0.05, null, 0x121014, { roof: true });
              a.box(s * 2.83, 11.3, tz, 0.08, 0.12, 1.7, WD2, TRIM, { n: 7, step: [0, 0.24, 0], roof: true }); a.box(s * 2.81, 11.2, tz, 0.05, 1.8, 1.9, null, 0x121014, { roof: true }); }
          a.box(0, 7.9, tz + 2.84, 1.3, 2.0, 0.06, GLS, LIT, { glow: 0.6, roof: true }); a.box(0, 7.78, tz + 2.88, 1.8, 0.12, 0.2, WD2, TRIM, { roof: true }); a.box(0, 9.9, tz + 2.88, 1.8, 0.14, 0.2, WD2, TRIM, { roof: true });
          a.box(0, 7.9, tz + 2.9, 0.06, 2.0, 0.04, WD2, TRIM, { roof: true }); a.box(0, 9.0, tz + 2.9, 1.3, 0.06, 0.04, WD2, TRIM, { roof: true });
          a.cyl(0, 20, tz, 0.07, 1.7, null, IRON, { roof: true }); a.box(0, 21.2, tz, 1.0, 0.07, 0.05, null, IRON, { roof: true }); a.box(0.42, 21.1, tz, 0.2, 0.28, 0.05, null, IRON, { roof: true });
          /* the tall window over the door (the hall's own, two storeys of it) */
          a.box(0, 3.3, f + 0.05, 1.5, 3.0, 0.08, GLS, LIT, { glow: 0.55 }); a.box(0, 3.16, f + 0.1, 2.0, 0.14, 0.3, WD2, TRIM); a.box(0, 6.3, f + 0.1, 2.0, 0.16, 0.24, WD2, TRIM);
          for (const s of [-1, 1]) a.box(s * 0.81, 3.3, f + 0.1, 0.12, 3.0, 0.1, WD2, TRIM); a.box(0, 3.3, f + 0.11, 0.06, 3.0, 0.04, WD2, TRIM); [4.3, 5.3].forEach(y => a.box(0, y, f + 0.11, 1.5, 0.06, 0.04, WD2, TRIM)); }
        /* the windows: a sill, a head, jambs, glazing bars, shutters (some boarded up) */
        WINS.forEach(q => { const o = q.o, fb = q.face === 'f' || q.face === 'b', u = fb ? LX(q.m) : LZ(q.m), y = WY[q.fl], lit = !!o.lit, hh = WH, ww = WW;
            const b = (du, y0, dn, su, sh, sn, key, tint, x) => B(q.face, u + du, y0, dn, su, sh, sn, key, tint, x);
            b(0, y, 0.05, ww, hh, 0.08, GLS, lit ? LIT : DARK, { glow: lit ? 0.6 : 0.05 });
            b(0, y - 0.12, 0.11, ww + 0.5, 0.12, 0.3, WD2, TRIM); b(0, y + hh, 0.09, ww + 0.4, 0.16, 0.24, WD2, TRIM);
            b(-ww / 2 - 0.06, y, 0.08, 0.12, hh, 0.1, WD2, TRIM); b(ww / 2 + 0.06, y, 0.08, 0.12, hh, 0.1, WD2, TRIM);
            b(0, y, 0.11, 0.06, hh, 0.04, WD2, TRIM); b(0, y + hh * 0.55, 0.11, ww, 0.06, 0.04, WD2, TRIM);
            if (o.shut !== false) { if (o.shut !== 'r') b(-ww / 2 - 0.42, y, 0.08, 0.5, hh, 0.07, WD, SHUTC); if (o.shut !== 'l') b(ww / 2 + 0.42, y, 0.08, 0.5, hh, 0.07, WD, SHUTC); }
            if (o.boards) [0.22, 0.78, 1.3].forEach((t, i) => b(i === 1 ? 0.07 : -0.05, y + t, 0.16, ww + 0.5, 0.2, 0.05, WD, PLANK)); });
        /* the two chimneys: the hearth's stack over the east wing (the attic stair climbs beside it), the furnace's over the west */
        a.box(12.25, 7, -2.6, 1.5, 6.0, 2.0, BRK, 0x7a5a50, { roof: true }); a.box(12.25, 13, -2.6, 1.8, 0.3, 2.3, BRK, 0x5a4640, { roof: true }); a.box(12.25, 13.3, -2.6, 0.7, 0.5, 0.9, BRK, 0x3a2e2a, { roof: true });
        a.box(-12.25, 7, 7.2, 1.4, 5.4, 1.4, BRK, 0x7a5a50, { roof: true }); a.box(-12.25, 12.4, 7.2, 1.7, 0.3, 1.7, BRK, 0x5a4640, { roof: true }); a.box(-12.25, 12.7, 7.2, 0.6, 0.5, 0.6, BRK, 0x3a2e2a, { roof: true });
        /* the back door on its stoop (a real doorway now: the back lobby is behind it) */
        a.box(1.75, 0, -f - 0.95, 2.6, 0.14, 1.7, BRK, BASE); for (const s of [-1, 1]) a.box(1.75 + s * 0.84, 0, -f - 0.02, 0.16, 2.5, 0.34, WD2, TRIM); a.box(1.75, 2.4, -f - 0.02, 1.9, 0.18, 0.36, WD2, TRIM);
        a.box(1.75, 2.75, -f - 0.5, 2.4, 0.1, 1.0, WD2, TRIM, { under: true });
        /* the porch on the square row before the door: boards, posts, rails on the two side bays and the ends, a lean-to roof */
        a.box(0, 0, f + 1.75, 13.6, 0.1, 3.4, FLR, 0x5a5048);
        for (const x of [-6.6, -3.4, 3.4, 6.6]) { a.box(x, 0, f + 3.3, 0.22, 3.0, 0.22, WD2, TRIM); a.box(x, 2.55, f + 3.3, 0.7, 0.12, 0.12, WD2, TRIM); }
        for (const s of [-1, 1]) { for (const y of [0.3, 0.95]) { a.box(s * 5.0, y, f + 3.3, 3.0, 0.08, 0.1, WD2, TRIM); a.box(s * 6.7, y, f + 1.75, 0.1, 0.08, 3.1, WD2, TRIM); }
            a.box(s * 5.0 - 1.35, 0.3, f + 3.3, 0.06, 0.65, 0.06, WD2, TRIM, { n: 10, step: [0.3, 0, 0] }); a.box(s * 6.7, 0.3, f + 0.4, 0.06, 0.65, 0.06, WD2, TRIM, { n: 10, step: [0, 0, 0.3] }); }
        a.roof('shed', 0, 3.0, f + 1.85, 14.2, 0.8, 3.8, SHG, ROOF); a.box(0, 2.82, f + 3.42, 13.9, 0.2, 0.1, WD2, TRIM);
        /* the front door's case: pilasters, a hood, two oil lamps (the leaves are the shell row's own swinging doors) */
        for (const s of [-1, 1]) { a.box(s * 1.2, 0, f + 0.1, 0.26, 2.6, 0.3, WD2, TRIM); a.box(s * 1.75, 1.75, f + 0.2, 0.2, 0.34, 0.2, null, AMBER, { glow: 0.7 }); a.box(s * 1.75, 2.09, f + 0.2, 0.28, 0.07, 0.28, null, IRON); a.box(s * 1.75, 1.68, f + 0.2, 0.28, 0.07, 0.28, null, IRON); }
        a.box(0, 2.5, f + 0.12, 2.9, 0.22, 0.34, WD2, TRIM); a.box(0, 2.72, f + 0.35, 3.2, 0.1, 0.8, WD2, TRIM, { under: true });
        a.sign('13', 0, 2.52, f + 0.3, 0.34, 0.18, '#d8c890', '#26222a', 'fell');
    };

    /* ══ THE INSIDE ══ */
    const inside = () => {
        /* ── the ground: the pad, the cellar's pit, the cellar stair cut into it, the sheets (the tool's PADS) ── */
        /* (the room's ground carries a 0.1 m noise: the pad is levelled 0.12 m low and flat `plateau` rows at 7 are the floor the hall, the east wing and the
           porch stand on. They run 0.9 m past the outer walls and 0.3 m over the pit's edge, and lap each other, so the floor is flat right up to every wall) */
        const flat = (ua, va, ub, vb) => feat({ k: 'plateau', absY: true, x: r2((X(ua) + X(ub)) / 2), z: r2((Z(va) + Z(vb)) / 2), w: r2(X(ub) - X(ua)), d: r2(Z(vb) - Z(va)), h: G0, edge: 0.05 });
        flat(3 - 0.086, -0.257, NU + 0.257, NV + 0.257); flat(2 - 0.086, 3 - 0.086, 3.3, NV + 0.257); flat(2, 5.8, 6, 7.03);
        [[0.27, 0.27, 1.73, 5.73], [1.6, 0.27, 2.73, 1.0]].forEach(q => feat({ k: 'plateau', absY: true, x: r2((X(q[0]) + X(q[2])) / 2), z: r2((Z(q[1]) + Z(q[3])) / 2), w: r2(X(q[2]) - X(q[0])), d: r2(Z(q[3]) - Z(q[1])), h: CEL, edge: 0.05 }));   // the cellar's floor, flat
        ctx.PADS.push({ q: [SX, SY, SX + NU, SY + NV + 1], h: G0 - 0.12, ease: 4,
            pits: [[SX, SY, SX + 2, SY + NV, CEL - 0.12], [SX + 2, SY, SX + 3, SY + 1, CEL - 0.12]],   // (a little low: the flat rows below make the cellar's floor exactly 3.5, as the ground floor's)
            cells: [{ sq: [SX + 2, SY + 2], c: [5.25, 5.25, G0, G0] }, { sq: [SX + 2, SY + 1], c: [CEL, CEL, 5.25, 5.25] }],
            paint: [[SX, SY, SX + NU, SY + NV, 3], [SX, SY, SX + 2, SY + NV, 2], [SX + 2, SY, SX + 3, SY + 3, 2]] });

        /* ── the outer walls' inside faces, floor by floor (the shell draws no lining of its own: `bareIn`) ── */
        const lin = (side, a, b, y0, h, key, tint, x) => { const m = (a + b) / 2, L = (b - a) * C, o = 0.26 / C, e = Object.assign({ uv: [3.5, 1.75] }, x || {});
            if (side === 'n') box(m, o, y0, L, h, 0.04, key, tint, e); else if (side === 's') box(m, NV - o, y0, L, h, 0.04, key, tint, e); else if (side === 'w') box(o, m, y0, 0.04, h, L, key, tint, e); else box(NU - o, m, y0, 0.04, h, L, key, tint, e); };
        const dado = (side, a, b, y0) => { lin(side, a, b, y0, 1.0, WD2, T_DADO, { uv: [1.75, 1.75] }); const m = (a + b) / 2, L = (b - a) * C, o = 0.3 / C;
            if (side === 'n') box(m, o, y0 + 1.0, L, 0.07, 0.08, WD2, TRIM); else if (side === 's') box(m, NV - o, y0 + 1.0, L, 0.07, 0.08, WD2, TRIM); else if (side === 'w') box(o, m, y0 + 1.0, 0.08, 0.07, L, WD2, TRIM); else box(NU - o, m, y0 + 1.0, 0.08, 0.07, L, WD2, TRIM); };
        /* a window from inside: the night in the glass, a frame, a sill */
        WINS.forEach(q => { const y = (q.fl ? F1 : G0) + WY[0] - 0.1, o = 0.3 / C, fb = q.face === 'f' || q.face === 'b', u = fb ? q.m : (q.face === 'l' ? o : NU - o), v = fb ? (q.face === 'b' ? o : NV - o) : q.m;
            const sz = (a, b, c) => fb ? [a, b, c] : [c, b, a], bx = (du, yy, s, key, tint, x) => box(u + (fb ? du / C : 0), v + (fb ? 0 : du / C), yy, s[0], s[1], s[2], key, tint, x);
            bx(0, y, sz(WW, WH, 0.05), GLS, q.o.boards ? 0x1a1820 : 0x27304a, { glow: q.o.boards ? 0.02 : 0.22 });
            bx(0, y - 0.1, sz(WW + 0.4, 0.1, 0.22), WD2, TRIM); bx(0, y + WH, sz(WW + 0.3, 0.14, 0.12), WD2, TRIM);
            bx(-WW / 2 - 0.05, y, sz(0.1, WH, 0.1), WD2, TRIM); bx(WW / 2 + 0.05, y, sz(0.1, WH, 0.1), WD2, TRIM); bx(0, y, sz(0.05, WH, 0.08), WD2, TRIM); bx(0, y + WH * 0.55, sz(WW, 0.05, 0.08), WD2, TRIM); });

        /* ════ THE CELLAR (3.5): brick, cobbles, the furnace lit ════ */
        { const ST = 'bricks_2', H = 3.5;
          /* the cobbles you see: one drawn slab over the pit's ground (the ground under it wears dark ragged patches at the banks) */
          box(1, 3, CEL, 7.0, 0.05, 21.0, 'cobblestone', 0xb0a8a0, { sides: false, uv: 3.5 }); box(2.5, 0.5, CEL, 3.5, 0.05, 3.5, 'cobblestone', 0xb0a8a0, { sides: false, uv: 3.5 });
          thick('v', 0, 0, 6, CEL, H, 1, ST, T_CEL); thick('u', 0, 0, 3, CEL, H, 1, ST, T_CEL); thick('u', 6, 0, 2, CEL, H, -1, ST, T_CEL);       // west, north, south
          thick('v', 2, 3, 6, CEL, H, -1, ST, T_CEL); thick('v', 3, 0, 1, CEL, H, -1, ST, T_CEL);                                                     // east (under the hall), the stair foot's east
          thick('v', 2, 1, 3, CEL, H, -1, ST, T_CEL);                                                                                               // between the cellar and its stair
          /* the stair: down from THE CELLAR DOOR in the hall (v = 3) to the foot at v = 1; its east side is the grand stair's mass */
          stair(2.36, 3, 2.36, 1, 2.5, G0, CEL);
          thick('v', 3, 1, 3, CEL, 7, -1, ST, T_CEL);                                                                                               // the stair's east wall, up to the gallery
          wall('u', 1, 2.02, 3, { y0: G0, h: 3.5, key: WD2, tint: 0x4a3a2c, draw: true });                                                           // over the stair's foot: the back lobby's side
          wall('v', 2, 1, 3, { y0: G0, h: 3.5, key: PLS, tint: T_KIT, t: 0.2 });                                                                    // the kitchen's wall over the stair
          /* the beams under the floor above */
          for (let v = 0.75; v < 6; v += 0.75) box(1, v, CEL + 3.02, 6.6, 0.26, 0.22, WD2, 0x3a2c22, { under: true });
          P('boiler', 1, 5.25, CEL, 180, { light: true });                                                                                          // THE FURNACE: lit when the house was built
          P('railing_1m', 0.62, 3.05, CEL, 0); P('railing_1m', 0.62, 3.75, CEL, 0); P('railing_1m', 1.0, 3.4, CEL, 90);                             // the rails round THE WELL
          P('riser_1', 1.52, 4.3, CEL, 0); P('riser_2', 1.52, 4.3, CEL, 0, { up: 0.3 }); P('mh_sack', 1.3, 4.62, CEL, 40); P('mh_sack_laying', 1.2, 4.2, CEL, 120);   // THE COAL CHUTE
          P('metal_shelving', 1.7, 1.45, CEL, 270, { m: 0 }); P('metal_shelving', 1.7, 2.0, CEL, 270, { m: 0 }); P('metal_shelving', 1.7, 2.55, CEL, 270, { m: 0 });   // THE RACKS
          P('mh_stool', 0.55, 4.5, CEL, 0); P('mh_stool', 0.55, 4.95, CEL, 0); P('psxg_coffin', 0.55, 4.72, CEL, 0, { up: 0.58 });                      // the box on trestles
          P('bare_bulb', 1, 2.2, CEL + 3.0, null, { ceil: true, light: true }); P('bare_bulb', 1, 4.6, CEL + 3.0, null, { ceil: true });
          P('wall_chains', 0.3, 5.3, CEL, 90, { m: 1.5 }); P('breaker_panel', 1.7, 5.4, CEL, 270, { m: 1.4 }); P('wall_shelf', 0.3, 2.6, CEL, 90, { m: 1.5 }); P('paper_sheet', 0.3, 2.2, CEL, 90, { m: 1.5 });
          P('floor_drain', 1, 2.9, CEL, 0, { up: 0.02 }); P('floor_stain', 0.9, 4.0, CEL, 30, { up: 0.02 });
          P('cardboard_box', 0.5, 1.7, CEL, 20); P('cardboard_boxes', 0.55, 2.25, CEL, 80);
          P('mh_barrel', 2.45, 0.42, CEL, 0); P('mh_barrel', 2.68, 0.42, CEL, 40); P('mh_barrel', 2.62, 0.68, CEL, 90); P('mh_crate', 1.62, 0.45, CEL, 10); P('mh_crate', 1.62, 0.45, CEL, 30, { up: 0.66 });
          P('mh_lantern_lit', 1.62, 0.8, CEL, 0); P('mh_pottery', 0.42, 5.6, CEL, 0); P('mh_tub_water', 1.55, 3.5, CEL, 0);
          who('vampire', 1.25, 3.0, CEL, 180, { gender: 'male' }); who('vampire', 0.7, 1.3, CEL, 120, { gender: 'female' }); }

        /* ════ THE GROUND FLOOR (7) ════ */
        /* the floors: boards on the ground under the hall and the east wing; decks over the cellar */
        box(5.5, 3, G0, 17.3, 0.04, 20.7, FLR, T_FLOOR, { sides: false, uv: 3.5 }); box(2.5, 4.5, G0, 3.7, 0.04, 10.3, FLR, T_FLOOR, { sides: false, uv: 3.5 });
        deck(0, 0, 2, 1, G0, [0, 0, 0.25, 0.25]); deck(0, 1, 2, 3, G0, [0, 0.25, 0, 0.25]); deck(0, 3, 2, 6, G0, [0, 0.25, 0.5, 0]); deck(2, 0, 3, 1, G0, [0.25, 0, 0.5, 0]);
        /* the grand stair: in the middle of the hall, 7 m wide, straight up to the landing (it starts 0.4 m into the hall so its head meets the landing's edge) */
        stair(4, 3.114, 4, 1, 6.6, G0, F1);
        /* THE GRAND STAIR'S BALUSTRADES: the galleries' own dark rail, down the slope either side (a handrail, a string, plumb balusters, a newel at the foot and the head) */
        [4 - 3.3 / C, 4 + 3.3 / C].forEach(us => { const d = (3.114 - 1) * C, vm = (3.114 + 1) / 2, n = 21;
            box(us, vm, F1 + 0.98, 0.1, 0.1, d, WD2, TRIM, { shear: [-3.5, d] }); box(us, vm, F1 + 0.06, 0.1, 0.12, d, WD2, TRIM, { shear: [-3.5, d] });
            for (let i = 0; i < n; i++) { const v = 1 + (3.114 - 1) * (i + 0.5) / n; box(us, v, G0 + 3.5 * (3.114 - v) / 2.114 + 0.1, 0.07, 0.9, 0.07, WD2, 0x3a2c24); }
            box(us, 3.114, G0, 0.18, 1.25, 0.18, WD2, TRIM); box(us, 1, F1, 0.18, 1.25, 0.18, WD2, TRIM);
            ghost(X(us), Z(1), X(us), Z(3.114), G0, F1 + 1.1, 0.2); });
        thick('v', 5, 1, 3.1, G0, 3.5, 1, WD2, T_DADO);                                                                                             // its east side: panelling, the passage's wall
        thick('u', 1, 3, 5, G0, 3.5, -1, WD2, T_DADO);                                                                                              // under its head: the back lobby's wall
        for (const s of [-1, 1]) { box(4 + s * 0.99, 3.05, G0, 0.24, 1.25, 0.24, WD2, TRIM); cyl(4 + s * 0.99, 3.05, G0 + 1.25, 0.17, 0.22, null, 0x8a6a3a); }   // the newel posts
        box(4, 2.05, G0 + 0.04, 2.4, 0.02, 7.3, null, 0x5a1f26, { shear: [3.5, 7.3], sides: false });                                                // the runner
        /* the hall */
        lin('s', 2, 6, G0, 7, PLS, T_HALL, null); dado('s', 2, 3.7, G0); dado('s', 4.3, 6, G0);
        wall('v', 2, 3, 6, { dado: true, sk: [T_DIN, null], doors: [[4.5, 'leaf_wooden', true]] });                                                // the hall's west wall: the dining room's doors
        wall('v', 6, 3, 6, { dado: true, sk: [null, T_PARL], doors: [[4.5, 'leaf_wooden', true]] });                                               // the hall's east wall: the parlour's doors
        wall('u', 3, 2, 3, { dado: true, doors: [[2.36, 'leaf_coffee']] }); sign('THE CELLAR', 2.36, 3.034, G0 + 2.5, 1.2, 0.2, 0, '#c8b890', '#2a1c14');   // THE CELLAR DOOR, beside the stairs
        wall('v', 6, 1, 3, { dado: true, sk: [null, T_LIB] });                                                                                     // the east passage's wall (the library behind it)
        box(4, 4.5, AT - 0.2, 14.2, 0.12, 10.7, PLS, T_CEIL, { under: true, top: false, sides: false });                                            // the hall's ceiling, two storeys up
        P('crystal_chandelier', 4, 4.6, AT - 0.25, null, { ceil: true });
        P('rug_round', 4, 4.9, G0, 0, { up: 0.05, h: 0.03 }); P('coffee_table', 4, 4.9, G0, 0, { up: 0.04 }); P('cnd_clump_5', 4, 4.9, G0, 0, { up: 0.5, light: true }); P('cnd_stick_brass', 3.86, 4.84, G0, 0, { up: 0.5 }); P('cnd_floor_iron', 2.85, 3.45, G0, 0); P('cnd_floor_iron', 5.15, 3.45, G0, 0);   // the hall table
        P('umbrella_stand', 3.3, 5.75, G0, 0, { up: 0.04 }); P('gclock', 5.8, 3.3, G0, 270, { up: 0.04 }); P('wall_clock', 2.1, 5.6, G0, 90, { m: 2.3 });
        P('lesson_plaque', 5.2, 5.86, G0, 180, { m: 1.5, lesson: 'ledge' });
        [[2.1, 3.6, 90], [2.1, 5.3, 90], [5.9, 3.6, 270], [5.9, 5.3, 270]].forEach((q, i) => P('wall_torch', q[0], q[1], G0, q[2], { m: 2.0, light: i === 1 || i === 2 }));
        [[2.9, 5.9, 180], [3.5, 5.9, 180], [4.5, 5.9, 180], [5.9, 4.0, 270], [2.1, 4.0, 90]].forEach((q, i) => P(i === 3 ? 'painting_portrait' : 'picture_round_a', q[0], q[1], G0, q[2], { m: i === 3 ? 1.6 : 2.2 }));
        P('paper_sheet', 4.15, 4.85, G0, 20, { up: 0.5 }); P('floor_stain', 4.9, 4.6, G0, 0, { up: 0.06 }); P('marble_bust', 2.4, 5.65, G0, 135, { up: 0.04 }); P('wingback_chair', 5.6, 5.6, G0, 225, { up: 0.04 });
        P('psx_cobweb_1', 2.15, 3.15, G0, 0, { m: 3.0 }); P('psx_cobweb_2', 5.85, 5.85, G0, 180, { m: 3.0 });
        who('ghoul', 3.2, 4.2, G0, 135); who('ghost', 4.9, 5.2, G0, 200, { gender: 'male' });
        /* the east passage and the back lobby (the back door) */
        lin('n', 3, 6, G0, 3.5, PLS, T_HALL, null);
        P('umbrella_stand', 5.8, 0.4, G0, 0, { up: 0.04 }); P('cardboard_box', 3.3, 0.4, G0, 15, { up: 0.04 }); P('cardboard_box', 3.62, 0.36, G0, 70, { up: 0.04 }); P('wall_torch', 4.0, 0.72, G0, 180, { m: 2.0 });
        wall('v', 6, 0, 1, { sk: [null, T_LIB], doors: [[0.5, 'leaf_shabby_wood']] });                                                             // the library's door
        wall('v', 2, 0, 1, { sk: [T_KIT, null], doors: [[0.5, 'leaf_shabby_wood']] });                                                             // the kitchen's door
        lin('n', 2, 3, G0, 3.5, PLS, T_HALL, null);
        /* the kitchen (over the cellar) */
        lin('n', 0, 2, G0, 3.5, PLS, T_KIT, null); lin('w', 0, 3, G0, 3.5, PLS, T_KIT, null);
        wall('u', 3, 0, 2, { tint: T_KIT, sk: [null, T_DIN], doors: [[1, 'none']] });
        P('west_stove', 1.0, 0.36, G0, 0); P('west_hutch', 0.36, 1.0, G0, 90); P('sink', 0.3, 2.0, G0, 90, { m: 0.75 }); P('pot_rack', 1, 1.5, G0 + 3.3, 0, { ceil: true });
        P('west_table', 1, 1.6, G0, 0); P('west_stool', 0.62, 1.6, G0, 90); P('west_stool', 1.4, 1.75, G0, 250); P('west_stew_pot', 0.95, 1.55, G0, 0, { up: 0.8 }); P('mel_meat_cleaver_bloody', 1.12, 1.68, G0, 40, { up: 0.81 });
        P('west_dish_beans', 0.88, 1.72, G0, 0, { up: 0.8 }); P('mel_kitchen_knife', 1.0, 1.42, G0, 110, { up: 0.81 }); P('mh_barrel', 0.4, 2.7, G0, 0); P('mh_sack', 0.72, 2.75, G0, 60); P('mh_crate', 1.68, 2.7, G0, 12);
        P('bare_bulb', 1, 1.6, G0 + 3.25, null, { ceil: true }); P('floor_stain', 1.3, 2.2, G0, 80, { up: 0.02 }); P('mh_shelf', 1.72, 1.9, G0, 270);
        /* the dining room (over the cellar) */
        lin('w', 3, 6, G0, 3.5, PLS, T_DIN, null); lin('s', 0, 2, G0, 3.5, PLS, T_DIN, null); dado('w', 3, 6, G0); dado('s', 0, 2, G0);
        P('west_table', 1, 4.2, G0, 90); P('west_table', 1, 4.9, G0, 90); P('psx_carpet_mp_1', 1, 4.55, G0, 90, { up: 0.02 });
        [[0.55, 4.1, 90], [0.55, 4.6, 90], [0.55, 5.05, 90], [1.45, 4.1, 270], [1.45, 4.6, 270], [1.45, 5.05, 270]].forEach(q => P('west_chair', q[0], q[1], G0, q[2]));
        P('candelabra', 1, 4.55, G0, 0, { up: 0.8, h: 0.7 }); P('cnd_stick_brass', 1, 4.2, G0, 0, { up: 0.8 }); P('cnd_stick_brass', 1, 4.9, G0, 0, { up: 0.8 }); P('west_dish', 0.86, 4.2, G0, 0, { up: 0.8 }); P('west_soup_bowl', 1.14, 4.4, G0, 0, { up: 0.8 }); P('west_dish_zucchini', 0.86, 4.9, G0, 0, { up: 0.8 }); P('west_glass', 1.1, 5.0, G0, 0, { up: 0.8 });
        P('psx_display_cabinet_mp_1', 1, 5.72, G0, 180); P('painting_portrait', 0.3, 4.5, G0, 90, { m: 1.6 }); P('west_deer_head', 1, 3.12, G0, 0, { m: 2.2 }); P('gclock', 0.34, 3.3, G0, 90); P('library_chandelier', 1, 4.55, G0 + 3.3, null, { ceil: true });
        /* the library (round the chimney mass) */
        lin('n', 6, 8, G0, 3.5, WD2, T_LIB, { uv: [1.75, 1.75] }); lin('e', 0, 0.7, G0, 3.5, WD2, T_LIB, { uv: [1.75, 1.75] });
        thick('v', 7, 0.886, 3, G0, 3.5, -1, BRK, 0x6a4a44); thick('u', 0.886, 7, 8, G0, 3.5, -1, BRK, 0x6a4a44);                                    // the chimney mass: its west and north faces
        wall('u', 3, 6, 7, { key: WD2, tint: T_LIB, sk: [null, T_PARL] });
        P('library_shelf_full', 6.35, 1.6, G0, 90, { up: 0.04 }); P('library_shelf_full', 6.35, 2.4, G0, 90, { up: 0.04 }); P('library_shelf_full', 6.6, 0.36, G0, 0, { up: 0.04 }); P('west_bookcase', 7.3, 0.36, G0, 0, { up: 0.04 });
        P('wingback_chair', 6.45, 0.95, G0, 120, { up: 0.04 }); P('table_lamp', 6.2, 0.6, G0, 0, { up: 0.04 }); P('psx_open_book_mp_1', 6.62, 2.86, G0, 30, { up: 0.04 });
        P('instrument_cello', 6.72, 2.7, G0, 200, { up: 0.04 }); P('instrument_cello_bow', 6.6, 2.55, G0, 60, { up: 0.06 }); P('instrument_violin_lying', 6.4, 2.8, G0, 310, { up: 0.06 });
        P('wall_shelf', 6.7, 2.92, G0, 180, { m: 1.6 }); P('rug_round', 6.5, 1.3, G0, 0, { up: 0.05, h: 0.03 });
        /* the parlour: THE HEARTH in the chimney's south face (the way to the North Pole: data.js link `northpole_haunted`) */
        lin('e', 3.27, 6, G0, 3.5, PLS, T_PARL, null); lin('s', 6, 8, G0, 3.5, PLS, T_PARL, null); dado('e', 3.27, 6, G0); dado('s', 6, 8, G0);
        thick('u', 3, 7, 8, G0, 3.5, 1, BRK, 0x6a4a44);
        P('chesterfield_sofa', 7, 5.3, G0, 180, { up: 0.04 }); P('curved_couch', 6.5, 4.4, G0, 100, { up: 0.04 }); P('coffee_table', 7.05, 4.6, G0, 0, { up: 0.04 }); P('table_lamp', 7.05, 4.6, G0, 0, { up: 0.5 });
        P('decor_piano', 7.55, 5.65, G0, 200, { up: 0.04 }); P('rug_round', 7.05, 4.6, G0, 0, { up: 0.05, h: 0.03 }); P('painting_portrait', 7.88, 4.6, G0, 270, { m: 1.9 }); P('wall_torch', 6.1, 5.4, G0, 90, { m: 2.0 }); P('wall_shelf', 6.9, 5.9, G0, 180, { m: 1.7 });
        P('cnd_floor_copper', 7.05, 3.75, G0, 0); P('cnd_floor_copper', 7.95, 3.75, G0, 0); P('cnd_stick_iron', 6.2, 0.6, G0, 0, { up: 0.5 });   // at the hearth's corners; in the library
        who('cursed tv', 6.4, 5.6, G0, 45, { stay: true });

        /* ════ THE FIRST FLOOR (10.5) ════ */
        deck(0, 0, 2, 6, F1, [0, 0, 0.25, 0]); deck(2, 1, 3, 6, F1, [0.25, 0.3, 0.12, 0]); deck(5, 1, 6, 6, F1, [0.12, 0.3, 0.25, 0]); deck(2, 0, 6, 1, F1, [0.25, 0, 0.25, 0.9]);
        deck(6, 0, 7, 6, F1, [0.25, 0, 0, 0]); deck(7, 0, 8, 0.886, F1, [0.25, 0, 0, 0.5]); deck(7, 3, 8, 6, F1, [0.25, 0, 0, 0]);
        guard('v', 3, 1.3, 3.12, F1); guard('v', 3, 3.2, 6, F1); guard('v', 5, 1.3, 3.12, F1); guard('v', 5, 3.2, 6, F1);                                                                                       // the galleries' balustrades over the stair and the hall
        /* the galleries and the landing */
        lin('n', 2, 6, F1, 3.5, PLS, T_UP, null); lin('s', 2, 3, F1, 3.5, PLS, T_UP, null); lin('s', 5, 6, F1, 3.5, PLS, T_UP, null);
        wall('v', 2, 0, 4, { y0: F1, tint: T_UP, doors: [[1.5, 'leaf_shabby_wood'], [3.5, 'leaf_shabby_wood']] }); wall('v', 2, 4, 6, { y0: F1, tint: T_UP, sk: [T_NURS, null], doors: [[4.5, 'leaf_white_wood']] });
        wall('v', 6, 0, 6, { y0: F1, tint: T_UP, doors: [[0.5, 'leaf_shabby_wood'], [2.5, 'leaf_shabby_wood'], [4.5, 'leaf_shabby_wood']] });
        sign('237', 2.034, 4.5, F1 + 2.48, 0.5, 0.2, -90, '#f0e8e0', '#3a2c30'); sign('THE ATTIC', 5.966, 0.5, F1 + 2.48, 1.0, 0.2, 90, '#c8b890', '#2a1c14');
        P('rug_round', 4, 0.5, F1, 0, { up: 0.02, h: 0.03 }); P('coffee_table', 2.5, 5.6, F1, 0); P('cnd_clump_4', 2.5, 5.6, F1, 0, { up: 0.46 }); P('table_lamp', 5.5, 5.6, F1, 0);
        P('wall_torch', 3.0, 0.3, F1, 0, { m: 2.0, light: true }); P('wall_torch', 5.0, 0.3, F1, 0, { m: 2.0 }); P('picture_round_a', 4, 0.3, F1, 0, { m: 2.0 }); P('picture_round_a', 2.12, 2.5, F1, 90, { m: 2.0 });
        P('vent_grille', 5.88, 3.5, F1, 270, { m: 0.4 }); P('library_shelf_full', 5.62, 1.6, F1, 270);
        who('ghost', 3.4, 0.5, F1, 160, { gender: 'female' });
        /* bedroom 1, bedroom 2 (four bedrooms, four beds) */
        const bed = (u, v, face) => P('mh_bed', u, v, F1, face);
        lin('n', 0, 2, F1, 3.5, PLS, T_UP, null); lin('w', 0, 4, F1, 3.5, PLS, T_UP, null);
        wall('u', 2, 0, 2, { y0: F1, tint: T_UP }); wall('u', 4, 0, 2, { y0: F1, tint: T_UP, sk: [null, T_NURS] });
        bed(0.6, 0.75, 90); P('west_dresser', 1.3, 0.36, F1, 0); P('mh_carpet_3_woven', 1.1, 1.2, F1, 0, { up: 0.02 }); P('cheval_mirror', 1.7, 1.7, F1, 225); P('mh_candle_l', 1.3, 0.36, F1, 0, { up: 2.0 });
        bed(0.6, 2.75, 90); P('psx_wardrobe_mp_1', 1.2, 2.36, F1, 0); P('mh_chest', 0.45, 3.6, F1, 90); P('rocking_chair', 1.5, 3.5, F1, 200); P('picture_round_a', 0.3, 3.3, F1, 90, { m: 1.9 }); P('floor_stain', 1.2, 3.0, F1, 0, { up: 0.02 });
        /* THE NURSERY: the fifth bedroom, 237. Five cots, the fifth under the mobile; the nurse beside the chair; THE TAG */
        lin('w', 4, 6, F1, 3.5, PLS, T_NURS, null); lin('s', 0, 2, F1, 3.5, PLS, T_NURS, null);
        [[0.45, 4.35], [0.45, 4.95], [0.45, 5.55], [1.0, 5.6]].forEach((q, i) => P('cot', q[0], q[1], F1, i === 3 ? 0 : 90)); P('cot', 1.5, 5.2, F1, 0); P('crib_mobile', 1.5, 5.2, F1 + 3.2, null, { ceil: true });
        P('rocking_chair', 1.1, 4.5, F1, 150); P('coffee_table', 1.6, 4.35, F1, 0); P('music_box', 1.6, 4.35, F1, 0, { up: 0.46 }); P('rug_round', 1.2, 5.0, F1, 0, { up: 0.02, h: 0.03 });
        P('bare_bulb', 1, 5, F1 + 3.3, null, { ceil: true, light: true }); P('cnd_candle_tall', 0.4, 4.15, F1, 0); P('cnd_candle_stub', 0.47, 4.2, F1, 40); P('cnd_candle_fat', 1.8, 5.8, F1, 0); P('cnd_candle_a', 1.72, 5.76, F1, 70); P('false_window', 1, 5.88, F1, 180, { m: 1.3 });
        P('picture_round_a', 0.3, 4.65, F1, 90, { m: 2.0 }); P('picture_round_a', 0.3, 5.25, F1, 90, { m: 2.0 }); P('wall_shelf', 1.0, 4.12, F1, 0, { m: 1.6 }); P('nameplate', 1.9, 4.9, F1, 270, { m: 1.6 });
        P('paper_sheet', 1.3, 4.12, F1, 0, { m: 1.4 }); P('floor_stain', 1.3, 5.5, F1, 0, { up: 0.02 }); P('cardboard_box', 1.8, 4.2, F1, 30); P('vent_grille', 0.3, 5.85, F1, 90, { m: 0.4 }); P('psx_toy_brick_1', 1.0, 4.9, F1, 40); P('psx_toy_brick_1_2', 0.9, 5.1, F1, 10);
        who('haunted doll', 0.9, 5.1, F1, 90, { stay: true }); who('priest', 1.25, 4.75, F1, 120, { gender: 'female', stay: true, say: ['“Hush. It is asleep.” “What is?” “Hush.”', '“Five beds, four children.” “Where is the fifth?” “You are standing in its room.”', '“The chair rocks it.” “Nobody is in the chair.” “The chair does not need anybody.”'] });
        ctx.COUNTERS.push({ id: 'tag', x: X(1.5), z: Z(5.2), y: F1, atY: F1, face: 0, plateY: 0.9, radius: 1.7, verb: 'READ', label: 'THE TAG', sub: 'ON THE RAIL OF THE FIFTH COT', action: {},
            desc: 'A card tied to the rail with a ribbon. The blanket in the cot is tucked in round something that is not there, and the tuck rises and falls, slowly, at exactly your pace.' });
        /* the attic stair's passage, bedroom 3, bedroom 4 (THE WARDROBE: the way to Came A Lot, data.js link `haunted_camelot`) */
        lin('n', 6, 8, F1, 3.5, PLS, T_UP, null); lin('e', 0, 0.9, F1, 3.5, PLS, T_UP, null); lin('e', 3, 6, F1, 3.5, PLS, T_UP, null); lin('s', 6, 8, F1, 3.5, PLS, T_UP, null);
        stair(7.5, 0.886, 7.5, 3, 3.0, F1, AT);
        wall('u', 1, 6, 7, { y0: F1, tint: T_UP }); wall('v', 7, 1, 3, { y0: F1, tint: T_UP, key: WD2 }); wall('u', 3, 6, 8, { y0: F1, tint: T_UP });
        bed(6.5, 2.5, 180); P('mh_chest', 6.35, 1.3, F1, 90); P('mh_candle_m', 6.35, 1.3, F1, 0, { up: 0.5 }); P('picture_round_a', 6.5, 1.12, F1, 0, { m: 1.9 });
        bed(6.6, 5.3, 90); P('west_dresser', 6.36, 3.6, F1, 90); P('mh_carpet_2_fur', 7.0, 4.6, F1, 0, { up: 0.02 }); P('wingback_chair', 7.5, 5.5, F1, 210); P('table_lamp', 7.6, 3.4, F1, 0); P('floor_stain', 7.45, 4.9, F1, 0, { up: 0.02 });
        P('wall_torch', 7.0, 5.88, F1, 180, { m: 2.0 }); P('picture_round_a', 7.5, 3.12, F1, 0, { m: 1.9 });

        /* ════ THE ATTIC (14): one room under the roof ════ */
        deck(0, 0, 7, 6, AT, [0, 0, 0.25, 0], FLR2); deck(7, 2.857, 8, 6, AT, [0.25, 0, 0, 0], FLR2);
        guard('v', 7, 0.05, 0.6, AT); guard('v', 7, 0.9, 2.857, AT); box(7.5, 0.886, AT, 3.4, 1.05, 0.1, WD2, T_ATTIC); ghost(X(7) + 0.1, Z(0.886), X(8) - 0.1, Z(0.886), AT, AT + 1.1);
        lin('n', 0, 8, AT, 3.4, WD2, T_ATTIC, { uv: [1.75, 1.75] }); lin('s', 0, 8, AT, 3.4, WD2, T_ATTIC, { uv: [1.75, 1.75] }); lin('w', 0, 6, AT, 3.4, WD2, T_ATTIC, { uv: [1.75, 1.75] }); lin('e', 0, 6, AT, 3.4, WD2, T_ATTIC, { uv: [1.75, 1.75] });
        box(4, 3, TOP - 0.12, 27.6, 0.1, 20.6, WD2, 0x4e3a28, { under: true, top: false, sides: false, uv: [1.75, 1.75] });
        for (let u = 1; u < 8; u += 1) box(u, 3, TOP - 0.42, 0.24, 0.3, 20.4, WD2, 0x3a2c22, { under: true });
        for (const q of [[2, 1.5], [6, 1.5], [2, 4.5], [6, 4.5]]) { box(q[0], q[1], AT, 0.3, 3.4, 0.3, WD2, 0x3a2c22); ghost(X(q[0]) - 0.15, Z(q[1]), X(q[0]) + 0.15, Z(q[1]), AT, TOP - 0.1, 0.3); }
        P('bare_bulb', 4, 3, TOP - 0.2, null, { ceil: true, light: true });                                                                         // one bulb. It is enough
        P('cardboard_boxes', 3.2, 2.4, AT, 30); P('mh_chest', 3.6, 2.9, AT, 200, { h: 0.8 }); P('cardboard_box', 4.6, 2.2, AT, 70); P('cardboard_box', 2.6, 3.6, AT, 10);   // THE TRUNK
        P('cot', 5.2, 4.3, AT, 20); P('railing_1m', 1.3, 3.0, AT, 90); P('wall_shelf', 3, 0.32, AT, 0, { m: 1.4 }); P('picture_round_a', 5, 5.7, AT, 0, { m: 1.3 }); P('paper_sheet', 3.8, 3.2, AT, 40, { up: 0.02 });
        P('floor_stain', 4.2, 3.6, AT, 0, { up: 0.02 }); P('vent_grille', 4, 0.32, AT, 0, { m: 2.6 }); P('rug_round', 4, 3.4, AT, 0, { up: 0.02, h: 0.03 });
        P('psx_cobweb_4', 0.4, 0.4, AT, 45, { m: 2.6 }); P('psx_cobweb_5', 7.6, 5.6, AT, 225, { m: 2.6 }); P('rocking_chair', 2.2, 4.6, AT, 60); P('meshy_voodoo_doll', 3.6, 2.9, AT, 0, { up: 0.82 });
        P('psx_armchair_1', 5.6, 2.0, AT, 250); P('cardboard_box', 6.3, 5.2, AT, 45); P('mh_barrel', 0.6, 5.4, AT, 0);

        P('cnd_candle_stub', 3.9, 3.3, AT, 0); P('cnd_candle_a', 3.3, 3.1, AT, 30);   // by the trunk
        P('cnd_candle_stub', 0.9, 4.6, CEL, 0); P('cnd_candle_fat', 1.2, 4.95, CEL, 50); P('cnd_candle_tall', 0.7, 5.05, CEL, 20);   // the cellar: round the coffin
        P('cnd_stick_slim', 0.45, 3.6, F1, 0, { up: 0.55 }); P('cnd_candle_a', 7.6, 3.4, F1, 0);   // bedroom 2's chest, bedroom 4

        /* the words the rooms say (the five old rooms' own lines) */
        ctx.XLINES.push('“The seventh step creaks.” “Nobody is on it.” “The seventh step creaks.”', '“Who pays the lights?” “The house.” “With what?” “The house.”', '“Continuity says one floor.” “The stairs say otherwise.” “The stairs are not on file.”',
            '“Four bedrooms.” “Four beds.” “Who sleeps here?” “Four.”', '“The wardrobe is cold.” “It is a wardrobe.” “There is snow on the floor.” “Then it is a cold wardrobe.”', '“Room 237.” “There is no 237.” “Then whose door is that?”',
            '“One bulb.” “It is enough.” “For what?” “For the bulb.”', '“The trunk is locked.” “From which side?”',
            '“Whose cot is the fifth?” “Read the tag.” “I would rather not.” “It has your handwriting on it.”', '“The mobile turns.” “The window is shut.” “Then what turns it?” “It is turning to see who came in.”',
            '“Who lit the furnace?” “It was lit when the house was built.” “Who built the house?” “The furnace.”', '“The well goes down.” “Wells do.” “This one goes down further than the house is tall.” “Wells do.”', '“That is a coffin.” “It is a box.” “On trestles.” “It is a box on trestles.”');

        ctx.arch({ k: 'arch', id: 'est:house:in', x: cx, z: cz, rot: 0, y: 0, parts: PARTS });
    };

    return { row: { y: G0, cast: true, storeys: 3, h: TOP - G0, hollow: true, skin: false, bareIn: true, doorLx: 0, doorW: 2.0, doorH: 2.4, leaf: 'leaf_wooden', leafDouble: true, keyIn: undefined, floorIn: undefined,
        gaps: [{ side: 'b', u: 1.75, w: 1.5, h: 2.4 }], inner: INNER.concat([{ x: 1.75, z: r2(-NV * C / 2 + 0.14), rot: 0, w: 1.45, h: 2.4, leaf: 'leaf_shabby_wood', y: 0 }]) }, outside, inside, X, Z, G0, F1, AT, CEL };
};
