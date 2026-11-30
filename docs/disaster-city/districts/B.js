#!/usr/bin/env node
/* ── DISASTER CITY, BAYSIDE: THE ARCHITECTURE (2026-11-13) ──
   mondo: "architect the buildings in their respective districts plots ... use different materials/textures and tint them to match your
   vision for the building ... every building should be unique and purposeful and recognizable ... domes, roof tops, modern architecture,
   curves ... design each building like an architect would, or like how a disney theme park designer would". His OK on the plan + the
   mock-up: 11-13 17:11 ("looks good"). The plan: https://claude.ai/artifact/S8nPJ2AF6soGsNFSgf9VkL; notes: docs/notes/areas-complexes.md
   "DISASTER CITY, BAYSIDE".

   Bayside is a pastel waterfront: coral, mint, aqua, lemon and pink stucco, white trim, terracotta and teal roofs. This file is the
   Bayside part of `node bake-disaster-city.js` (its district hook; not a game file, never uploaded). It only touches Bayside's plots
   (P08-08 .. P11-11):
     tailor(PLAN) before the plan is read: the cinema and the mall turn their fronts WEST (onto the avenue and the Cordon plaza).
     apply(ctx)   after the buildings and the door steps, before the street furniture: every Bayside building's own outside is switched off (`skin: false`: the walls, the doorway, the swing door
                 and the walked roofs stay) and a `k: 'arch'` row (three-renderer.js _hqArchGeometry) draws it instead; the small things
                 the plan has no building for (the lookout, the mall arch, the bandstand, the carports, the harbour master, the taco
                 stand) are added in yard squares, each on squares it takes so nothing else is dressed onto them.
   A building's parts are written in its own frame: x along the front (the left as you face it = −x), +z out of the front, y up. */
'use strict';

/* the sheets (the urban pack, 128 px = 1.75 m) and the tints */
const K = {
    plaster: 'urban:PlasterWallPainted1a', stucco: 'urban:PlasterWallStucco1a', conc: 'urban:ConcreteStriped2c', concA: 'urban:ConcreteStriped1a',
    corr: 'urban:MetalCorrugatedPainted1a', tile: 'urban:TileGeneric1a', marble: 'urban:TileMarble1a', check: 'urban:TileGeneric5a', subway: 'urban:TileSubway1a',
    gSq: 'urban:GlassWindowSquare1a', gSq2: 'urban:GlassWindowSquare2a', gTall: 'urban:GlassWindowTall1a', gRes: 'urban:GlassWindowResidential1a', gFac: 'urban:GlassWindowFactory1a',
    shutter: 'urban:GlassWindowResidentialShutter1', win: 'urban:DecalWindowsResidential1a', shop: 'urban:DoorStorefrontHalf1a', planks: 'wood_planks',
};
const T = {
    CORAL: 0xffa590, MINT: 0xa8ecd6, AQUA: 0x7fdcec, LEMON: 0xffe27a, PINK: 0xffb4d0, SAND: 0xf8dfae, TEAL: 0x38b0aa, NAVY: 0x44669c, TERRA: 0xd9704a,
    CREAM: 0xfff6e2, LILAC: 0xd2bcf6, WHITE: 0xffffff, GLASS: 0xb4e4ff, HOT: 0xff5a7a, RED: 0xe8483c, ORANGE: 0xffa23c, LEAF: 0x58b84c, GREY: 0xb9bcc0, DARK: 0x6c7076, YELLOW: 0xffd23c, STEEL: 0xd8dde2,
};
/* a sheet wears the city's building tint under its own (three-renderer.js HQ_TEXB.tint) and the stucco sheets are a mid grey, so a pastel
   over them reads as mud. A painted wall takes `gain` (the arch row: the tint times it, past white; the light still shades it) and glass a
   little of its own light (`glow`). */
const PAINT = 2.3, GL = 0.3;
const wallM = (tint, key) => ({ key: key || K.stucco, tint, gain: key === K.corr ? 2.0 : PAINT });
const trim = (tint) => ({ tint: tint == null ? T.WHITE : tint });                              // plain painted trim (no sheet)
const glass = (tint, key, glow) => ({ key: key || K.gSq, tint: tint == null ? T.GLASS : tint, glow: glow == null ? GL : glow, gain: 2.2 });
const A = Object.assign;
const box = (x, y, z, w, h, d, o) => A({ s: 'box', p: [x, y, z], size: [w, h, d] }, o);
const cyl = (x, y, z, r, h, o) => A({ s: 'cyl', p: [x, y, z], r, h }, o);
const dome = (x, y, z, r, h, o) => A({ s: 'dome', p: [x, y, z], r, h }, o);
const roof = (form, x, y, z, w, h, d, o) => A({ s: 'roof', form, p: [x, y, z], size: [w, h, d] }, o);
const E = 0.05;                                                                                 // a facade stands this far proud of the footprint
/* a panel on a face of a w × d box: 'f' front (+z), 'b' back, 'l' left (−x), 'r' right (+x); `u` along the face from its middle (left to right
   as you face it), `out` beyond the proud facade */
const pane = (side, W, D, u, y, w, h, o, out) => {
    const e = E + (out || 0);
    const at = side === 'f' ? [u, y, D / 2 + e, 0] : side === 'b' ? [-u, y, -D / 2 - e, 180] : side === 'r' ? [W / 2 + e, y, -u, 270] : [-W / 2 - e, y, u, 90];
    return A({ s: 'quad', p: [at[0], at[1], at[2]], ry: at[3], size: [w, h] }, o);
};
const allFaces = (W, D, y, h, o, out, sides) => (sides || 'fblr').split('').map(c => pane(c, W, D, 0, y, ((c === 'f' || c === 'b') ? W : D) + 2 * E, h, o, out));
/* a band round a w × d box (a cornice, a string course): four boxes, `out` proud, never a lid (a walked roof stays clear) */
const band = (W, D, y, h, out, o) => [
    box(0, y, D / 2 + out / 2, W + 2 * out, h, out, A({ under: true }, o)), box(0, y, -D / 2 - out / 2, W + 2 * out, h, out, A({ under: true }, o)),
    box(W / 2 + out / 2, y, 0, out, h, D, A({ under: true }, o)), box(-W / 2 - out / 2, y, 0, out, h, D, A({ under: true }, o)),
];
/* the front with the doorway cut in it (data.js hqTexbDoor: the door's square of the front, 1 = the left) */
const doorLx = (W, door) => { const L = Math.max(2, W) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols; let col = Math.floor((cols - 1) / 2); if (door >= 1) col = Math.min(cols - 1, Math.round(door) - 1); return -L / 2 + (col + 0.5) * cw; };
const doorFront = (W, D, h, lx, o) => A({ s: 'quad', p: [0, 0, D / 2 + E], size: [W + 2 * E, h], hole: [lx, 1.74, 2.2] }, o);
/* a striped awning: a white lean-to with coloured stripes over it, its high edge on the wall (the row's −z) */
const awning = (x, y, z, w, dep, tint) => {
    const n = Math.max(2, Math.round(w / 1.2)), sw = w / (2 * n);
    return [roof('shed', x, y, z, w, 0.7, dep, { tint: T.WHITE, ds: true }), A(roof('shed', x - w / 2 + sw / 2, y + 0.03, z, sw, 0.7, dep + 0.06, { tint, ds: true }), { n, step: [2 * sw, 0, 0] })];
};
const posts = (x0, z0, n, step, h, r, o) => A(cyl(x0, 0, z0, r || 0.14, h, A({ seg: 8, cap: false }, o || trim())), n > 1 ? { n, step } : {});

/* ── THE BUILDINGS (each: the parts of one building W along its front, D deep; H where the row's own height matters) ── */
const B = {};

/* 1 · THE WATERFRONT HOTEL: a nine-storey coral slab, a white eyebrow over every floor, a round glass corner tower under a mint dome.
   THE SKYLINE (2026-11-23, mondo's OK on the skyline plan, tower 16: "a curved white slab facing the sea", kept at 60 m so the Superhero Tower
   stays the first thing seen from a boat): 17 storeys, the slab white over a coral ground storey, its sea front a shallow bow (HOTEL_BOW m out
   at the middle, the ends square with the sides), every eyebrow following the bow. The corner drum, the fin, the doors and the Miami front keep
   their places and grow with it. No new material: the white is the Miami pylons' own. */
const HOTEL_H = 59.5, HOTEL_BOW = 2.4;
const hotelBow = (W, D) => { const s = HOTEL_BOW, R = (W * W / 4 + s * s) / (2 * s), zc = D / 2 - R, half = Math.asin(W / 2 / R) * 180 / Math.PI;
    return { s, R, zc, half, z: x => zc + Math.sqrt(R * R - x * x), arc: (inset) => { const h = Math.asin(Math.max(0, W / 2 - (inset || 0)) / R) * 180 / Math.PI; return { a0: 90 - h, arc: 2 * h }; } }; };
B.hotel = (W, D, lx) => {
    const H = HOTEL_H, p = [], bw = hotelBow(W, D), s = bw.s, WHT = trim(0xf8f6f0), nf = Math.round(H / 3.5);
    p.push(box(0, 0, 0, W, 3.5, D, A(wallM(T.CORAL), { faces: 'blr', top: false })), doorFront(W, D, 3.5, lx, wallM(T.CREAM)));                 // the ground storey (the front is open behind the doorway: the lobby)
    p.push(box(0, 3.5, -s / 2, W, H - 3.5, D - s, A({}, WHT, { faces: 'blr', keyTop: K.conc, tintTop: T.GREY })));                          // the slab: the back and the two ends
    p.push(cyl(0, 3.5, bw.zc, bw.R, H - 3.5, A({}, WHT, bw.arc(0), { seg: 28, cap: false })));                                              // the bowed sea front
    { const pts = []; for (let i = 0; i <= 12; i++) { const x = -W / 2 + W * i / 12; pts.push([x, bw.z(x)]); }
      p.push({ s: 'poly', p: [0, H - 0.3, 0], pts, h: 0.3, key: K.conc, tint: T.GREY, sides: false }); }                                    // the bow's roof (its ends meet the slab's front line)
    p.push(pane('b', W, D, 0, 3.5, W - 3.5, H - 4.2, { key: K.win, uv: [3.5, 3.5] }, 0.02));                                              // a window a bay, two rows a floor
    p.push(cyl(0, 3.5, bw.zc, bw.R + 0.03, H - 4.2, A({ key: K.win, uv: [3.5, 3.5], kind: 'over' }, bw.arc(1.75), { seg: 28, cap: false })));
    p.push(pane('l', W, D, s / 2, 3.5, 3.5, H - 4.2, glass(T.AQUA, K.gTall), 0.02), pane('r', W, D, -s / 2, 3.5, 3.5, H - 4.2, glass(T.AQUA, K.gTall), 0.02));   // a glass stair slot up each end
    p.push(...band(W, D, 3.4, 0.22, 0.7, trim()));                                                                                           // (the first is a band: a slab would cut through the lobby)
    p.push(A(box(0, 6.9, -s / 2, W + 1.4, 0.22, D - s + 1.4, A(trim(), { under: true })), { n: nf - 2, step: [0, 3.5, 0] }));                // the eyebrows: the back and the ends…
    p.push(A(cyl(0, 6.9, bw.zc, bw.R + 0.7, 0.22, A(trim(), bw.arc(0), { ri: bw.R - 0.6, seg: 28 })), { n: nf - 2, step: [0, 3.5, 0] }));  // …and round the bow
    p.push(box(0, H, -D / 2 - 0.06, W + 0.24, 0.9, 0.12, wallM(T.CREAM)), box(-W / 2 - 0.06, H, -s / 2, 0.12, 0.9, D - s, wallM(T.CREAM)), box(W / 2 + 0.06, H, -s / 2, 0.12, 0.9, D - s, wallM(T.CREAM)));
    p.push(cyl(0, H, bw.zc, bw.R + 0.12, 0.9, A(wallM(T.CREAM), bw.arc(0), { ri: bw.R - 0.1, seg: 28 })));                               // the cornice
    /* the corner tower (the street corner: the front's right) */
    const tx = W / 2 - 2.6, tz = D / 2 - 2.6, tr = 4.0;
    p.push(cyl(tx, 0, tz, tr, 3.5, A(wallM(T.CREAM), { seg: 20, cap: false })));
    p.push(cyl(tx, 3.5, tz, tr, H, A(glass(T.AQUA, K.gTall, 0.4), { seg: 20, cap: false })));
    p.push(A(cyl(tx, 3.4, tz, tr + 0.35, 0.22, A(trim(), { seg: 20 })), { n: nf + 1, step: [0, 3.5, 0] }));
    p.push(dome(tx, H + 3.6, tz, tr + 0.1, 3.4, A(wallM(T.MINT, K.plaster), { seg: 20 })));
    p.push(cyl(tx, H + 7.0, tz, 0.22, 6.5, A(trim(), { r2: 0.02, seg: 6 })));
    /* the fin (the sign), from the bow out; the canopy over the door */
    { const fx = -W / 2 + 5.25, z0 = bw.z(fx) - 0.1, z1 = D / 2 + 1.95, top = H - 7.3;
      p.push(box(fx, 7.2, (z0 + z1) / 2, 0.5, top - 7.2, z1 - z0, A(trim(T.MINT), { glow: 0.45 })));
      p.push(box(fx, 7.0, (z0 + z1) / 2 + 0.05, 0.8, 0.25, z1 - z0 + 0.2, trim()), box(fx, top, (z0 + z1) / 2 + 0.05, 0.8, 0.25, z1 - z0 + 0.2, trim())); }
    p.push(box(lx, 2.75, D / 2 + 1.6, 6.5, 0.28, 3.2, A(trim(), { under: true })), posts(lx - 2.9, D / 2 + 2.9, 2, [5.8, 0, 0], 2.75, 0.16, trim(T.MINT)));
    p.push(box(lx, 3.03, D / 2 + 3.1, 6.5, 0.5, 0.12, A(trim(T.HOT), { glow: 0.5 })));
    return p;
};

/* ── THE SKYLINE (2026-11-23, mondo's OK on the skyline plan, "Build it, plus the mid-rise fill"; plan https://claude.ai/artifact/YEe54svVhVbLufjHdfQ5QY,
   sites /mnt/project-files/skyline-plan/tools/towers.json). Bayside's three towers: 9 the Food Hall Condos (115 m), 16 the Waterfront Hotel
   (60 m, B.hotel above) and 21 the Hole Condo (75 m). A tower is ONE arch row of its own (`dc:<id>:arch`), at most four materials (the arch row
   draws one mesh a material, so a tower is four draw calls however many parts it has), no lamps (lit windows are the glass sheet's own glow),
   standing on its building's own walk-in ground floor or a lobby walked in from the street. Nothing here touches the mall or the beach. ── */
const TW = { white: trim(0xf6f4ee), glass: glass(0x9fd2ea, K.gRes, 0.32), aqua: { tint: 0x3fd0e0, glow: 0.6 } };
/* 9 · THE FOOD HALL CONDOS (Brickell): a white condo slab on the back half of the food hall's roof, a white balcony band round every floor,
   two white blade walls up its ends that frame the top, a rooftop pool. The food hall's front half keeps its roof route; the back half is the
   condos' lobby (apply: the plateau is cut in two). Frame: the food hall's (W x D, the front +z). */
const CONDO = { rows: 4, top: 108, crown: 115 };
B.condos = (W, D) => {
    const p = [], dz = CONDO.rows * 3.5, zc = -D / 2 + dz / 2, w = W - 1.4, d = dz - 0.7, top = CONDO.top, n = Math.floor((top - 10.5) / 3.5) + 1;
    p.push(box(0, 7, zc, w - 1.0, top - 7, d - 1.2, A({}, TW.glass, { top: false })));                                                          // the glass shaft
    p.push(A(box(0, 10.5, zc, w + 0.6, 0.28, d + 1.4, A({}, TW.white, { under: true })), { n, step: [0, 3.5, 0] }));                        // a balcony round every floor
    p.push(A(box(0, 10.78, zc + d / 2 + 0.62, w + 0.6, 0.42, 0.1, TW.white), { n, step: [0, 3.5, 0] }), A(box(0, 10.78, zc - d / 2 - 0.62, w + 0.6, 0.42, 0.1, TW.white), { n, step: [0, 3.5, 0] }));   // their lips
    [-1, 1].forEach(k => p.push(box(k * (w / 2 + 0.2), 7, zc, 1.1, CONDO.crown - 7, d + 1.6, TW.white)));                                     // the blade walls
    p.push(box(0, top, zc, w + 0.6, 0.7, d + 1.4, TW.white), A(box(0, CONDO.crown - 1.4, zc + d / 2 + 0.3, w + 1.4, 1.4, 1.0, TW.white), { n: 2, step: [0, 0, -d - 0.6] }));   // the roof deck, the frame's top beams
    p.push(...band(w, d, top + 0.7, 1.1, 0.25, TW.white));                                                                                      // the deck's parapet
    p.push(box(2.5, top + 0.7, zc + 0.6, 15, 0.22, 5.6, TW.aqua), box(-9.0, top + 0.7, zc - 2.2, 5.6, 3.2, 3.6, TW.white));                // the pool, the lift's housing
    p.push(box(-9.0, top + 3.9, zc - 2.2, 5.0, 0.3, 3.0, TW.aqua));                                                                            // its lit band (glow only)
    return p;
};
/* 21 · THE HOLE CONDO (the Atlantis): a white-framed glass slab set back on the staff apartments' roof, a square hole three floors high right
   through its middle with a palm tree growing in it (apply puts the palm), a stepped white top over an aqua stripe. Frame: the apartments' (W x D, the front +z). */
const HOLE = { x: 7.4, z0: -3.7, z1: 5.4, y0: 10.5, y1: 72, h0: 40, h1: 50.5, hw: 3.1 };
B.holecondo = (W, D) => {
    const p = [], q = HOLE, zc = (q.z0 + q.z1) / 2, d = q.z1 - q.z0, sw = q.x - q.hw, sx = (q.x + q.hw) / 2;
    [-1, 1].forEach(k => p.push(box(k * sx, q.y0, zc, sw, q.y1 - q.y0, d, A({}, TW.glass, { top: false }))));                                 // the two sides of the hole
    p.push(box(0, q.y0, zc, 2 * q.hw, q.h0 - q.y0, d, TW.glass), box(0, q.h1, zc, 2 * q.hw, q.y1 - q.h1, d, A({}, TW.glass, { under: true, top: false })));   // under it, over it
    p.push(box(0, q.h0 - 0.3, zc, 2 * q.hw + 0.2, 0.3, d + 0.2, TW.white), box(0, q.h1, zc, 2 * q.hw + 0.2, 0.3, d + 0.2, A({}, TW.white, { under: true })));   // the hole's floor, its ceiling
    [-1, 1].forEach(k => p.push(box(k * (q.hw - 0.04), q.h0, zc, 0.1, q.h1 - q.h0, d + 0.2, TW.white)));                                      // its two white sides
    const fl = (y0, y1) => Math.max(0, Math.floor((y1 - y0) / 3.5));
    [-1, 1].forEach(k => p.push(A(box(k * sx, 14, zc, sw + 0.3, 0.3, d + 0.4, A({}, TW.white, { under: true })), { n: fl(14, q.y1) + 1, step: [0, 3.5, 0] })));   // the floor lines…
    p.push(A(box(0, 14, zc, 2 * q.hw, 0.3, d + 0.4, A({}, TW.white, { under: true })), { n: fl(14, q.h0 - 1), step: [0, 3.5, 0] }));
    p.push(A(box(0, 52.5, zc, 2 * q.hw, 0.3, d + 0.4, A({}, TW.white, { under: true })), { n: fl(52.5, q.y1) + 1, step: [0, 3.5, 0] }));         // …but none across the hole
    [-1, 1].forEach(k => p.push(box(k * (q.x + 0.2), q.y0, zc, 0.5, q.y1 + 1.5 - q.y0, d + 0.5, TW.white)));                                  // the white end walls
    p.push(box(0, q.y1, zc, 2 * q.x + 0.9, 0.35, d + 0.5, TW.aqua), box(0, q.y1 + 0.35, zc, 2 * q.x + 0.9, 1.15, d + 0.5, TW.white), box(0, q.y1 + 1.5, zc, 2 * q.x - 5, 1.5, d - 2, TW.white));   // the stripe, the stepped top
    return p;
};

/* 2 · THE SURF + BAIT SHACK: aqua corrugated, a lean-to roof, a striped awning, boards stood against the front */
B.surf = (W, D, lx) => {
    const p = [];
    p.push(box(0, 0, 0, W, 4.0, D, A(wallM(T.AQUA, K.corr), { faces: 'blr', top: false })), doorFront(W, D, 4.0, lx, wallM(T.AQUA, K.corr)));   // a walk-in (the interiors pass)
    p.push(roof('shed', 0, 4.0, 0, W, 2.2, D, A(wallM(T.STEEL, K.corr), { over: 0.6, keyEnd: K.corr, tintEnd: T.AQUA, under: true, roof: true })));
    p.push(pane('f', W, D, -1.2, 0.9, 5.25, 1.75, { key: K.shop, uv: [1.75, 1.75] }));
    p.push(...awning(-0.6, 2.9, D / 2 + 1.0, W - 1.6, 2.0, T.RED));
    [[T.LEMON, 0], [T.HOT, 0.75], [T.MINT, 1.5]].forEach(c => p.push(box(-W / 2 + 0.7 + c[1], 0, D / 2 + 2.25, 0.5, 2.3, 0.09, trim(c[0])), cyl(-W / 2 + 0.7 + c[1], 2.3, D / 2 + 2.25, 0.25, 0.4, A(trim(c[0]), { r2: 0.02, seg: 6 }))));
    p.push(box(0, 4.6, D / 2 + 0.25, 5, 1.1, 0.15, A(trim(T.LEMON), { glow: 0.4 })));
    return p;
};

/* 4 · THE ICE CREAM PARLOUR (a roof-route building: flat, 7 m): pink stucco, a mint cornice, striped awnings, a giant cone on its corner */
B.icecream = (W, D) => {
    const p = [];
    p.push(box(0, 0, 0, W + 2 * E, 6.3, D + 2 * E, A(wallM(T.PINK), { top: false })));
    p.push(...band(W, D, 6.3, 0.68, 0.3, wallM(T.MINT, K.plaster)), ...band(W, D, 3.3, 0.2, 0.12, trim()));
    p.push(pane('f', W, D, 0, 0.7, W - 1.75, 1.75, { key: K.shop, uv: [1.75, 1.75] }, 0.02), pane('f', W, D, 0, 4.0, W - 1.75, 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02));
    ['l', 'r'].forEach(s => p.push(pane(s, W, D, 0, 4.0, D - 3.5, 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02), pane(s, W, D, 0, 0.7, D - 7, 1.75, { key: K.shop, uv: [1.75, 1.75] }, 0.02)));
    p.push(...awning(0, 2.65, D / 2 + 0.9, W - 0.8, 1.8, T.MINT));
    /* the cone: on a bracket off the front's right corner */
    const cx = W / 2 + 0.9, cz = D / 2 + 0.9;
    p.push(box(cx - 0.6, 4.3, cz - 0.6, 1.4, 0.2, 1.4, trim()));
    p.push(cyl(cx, 4.4, cz, 0.12, 2.5, { key: K.check, tint: 0xe0a860, r2: 1.05, seg: 12, cap: false, uv: 0.7 }));
    p.push(dome(cx, 6.9, cz, 1.1, 1.15, trim(T.PINK)), dome(cx, 7.75, cz, 0.8, 0.9, trim(T.CREAM)), dome(cx, 8.45, cz, 0.22, 0.25, trim(T.RED)));
    return p;
};

/* 5 · THE BOAT WORKSHOP: teal corrugated under a barrel vault, a roller shutter, a hull on trestles is dressing */
B.boatshop = (W, D, lx) => {
    const p = [];
    p.push(box(0, 0, 0, W, 5.0, D, A(wallM(T.TEAL, K.corr), { faces: 'blr', top: false })), doorFront(W, D, 5.0, lx, wallM(T.TEAL, K.corr)));   // a walk-in (the interiors pass)
    p.push(roof('barrel', 0, 5.0, 0, D, 2.8, W, A(wallM(T.STEEL, K.corr), { ry: 90, over: 0.35, keyEnd: K.corr, tintEnd: T.TEAL, seg: 10, roof: true })));
    p.push(pane('f', W, D, -W / 2 + 4.4, 0, 5.2, 3.8, wallM(T.GREY, K.shutter), 0.02), pane('f', W, D, W / 2 - 3.5, 1.2, 3.5, 1.75, glass(T.GLASS, K.gFac), 0.02));
    p.push(box(-W / 2 + 4.4, 3.8, D / 2 + 0.2, 5.8, 0.3, 0.4, trim(T.YELLOW)));
    p.push(...band(W, D, 4.7, 0.3, 0.1, trim()));
    return p;
};

/* 6 · THE CINEMA: a stepped cream-and-lemon front, a glass drum over a ring marquee, a 26 m blade sign, the auditorium a plain box behind */
B.cinema = (W, D, lx) => {
    const p = [], H = 14, fz = D / 2, fd = 8;
    p.push(box(0, 0, -fd / 2, W, H, D - fd, A(wallM(T.CREAM, K.plaster), { faces: 'blr', keyTop: K.conc, tintTop: T.GREY })));              // the auditorium
    p.push(...band(W, D - fd, H - 0.5, 0.5, 0.1, trim(T.LEMON)).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] - fd / 2] })));
    p.push(box(0, 0, fz - fd / 2, W, 8, fd, A(wallM(T.LEMON, K.plaster), { faces: 'lr', top: false })));                                             // the front, three steps
    p.push(doorFront(W, D, 8, lx, wallM(T.LEMON, K.plaster)));
    p.push(box(0, 8, fz - fd / 2, W, 0.35, fd + 0.6, trim()));
    p.push(box(lx, 8.35, fz - 3.2, W * 0.68, 4.2, 6.4, wallM(T.CREAM)), box(lx, 12.55, fz - 3.2, W * 0.68 + 0.5, 0.3, 6.9, trim()));
    p.push(box(lx, 12.85, fz - 3.0, W * 0.4, 3.6, 5.0, wallM(T.LEMON, K.plaster)), box(lx, 16.45, fz - 3.0, W * 0.4 + 0.5, 0.3, 5.5, trim()));
    [-1, 1].forEach(s => p.push(pane('f', W, D, lx + s * (W * 0.34 + 1.9), 0.9, 2.6, 4.4, glass(T.PINK, K.gTall, 0.45), 0.02)));          // the poster cases
    /* the marquee: a half ring over the doors, a glass drum standing on it */
    p.push(cyl(lx, 3.0, fz, 5.4, 1.3, A(trim(T.HOT), { arc: 180, a0: 0, seg: 24, glow: 0.55 })));
    p.push(cyl(lx, 2.92, fz, 5.55, 0.1, A(trim(T.LEMON), { arc: 180, seg: 24, glow: 0.6, ds: true })), cyl(lx, 4.3, fz, 5.55, 0.1, A(trim(T.LEMON), { arc: 180, seg: 24, glow: 0.6 })));
    p.push(cyl(lx, 4.4, fz, 4.4, 3.6, A(glass(T.AQUA, K.gTall, 0.5), { arc: 180, seg: 24, cap: false })), cyl(lx, 8.0, fz, 4.6, 0.3, A(trim(), { arc: 180, seg: 24 })));
    p.push(posts(lx - 4.6, fz + 2.6, 2, [9.2, 0, 0], 3.0, 0.2, trim(T.CREAM)));
    /* the blade */
    const bx = lx - W * 0.34 - 0.2;
    p.push(box(bx, 8.35, fz + 0.9, 1.0, 17.6, 3.0, A(trim(T.PINK), { glow: 0.5 })));
    p.push(A(box(bx, 9.6, fz + 0.9, 1.12, 0.35, 3.12, A(trim(T.LEMON), { glow: 0.7 })), { n: 6, step: [0, 3.0, 0] }));
    p.push(cyl(bx, 25.95, fz + 0.9, 0.9, 1.6, A(trim(T.LEMON), { r2: 0.05, seg: 8, glow: 0.6 })));
    return p;
};

/* 7 · THE LOOKOUT PAVILION: eight columns on a marble disc, a teal cone roof */
B.lookout = () => {
    const p = [];
    p.push(cyl(0, 0, 0, 3.4, 0.1, { key: K.marble, seg: 16 }));
    p.push(cyl(0, 0, 0, 0.2, 3.3, A(trim(), { seg: 8, cap: false, ring: { n: 8, r: 2.9 } })));
    p.push(cyl(0, 3.3, 0, 3.25, 0.45, A(trim(), { ri: 2.6, seg: 16 })), cyl(0, 3.3, 0, 3.2, 0.05, A(trim(T.CREAM), { seg: 16, ds: true })));
    p.push(cyl(0, 3.75, 0, 3.9, 2.5, A(wallM(T.TEAL, K.corr), { r2: 0.05, seg: 8, ds: true, roof: true })), dome(0, 6.2, 0, 0.3, 0.4, trim(T.LEMON)));
    return p;
};

/* 8 · THE STREET MARKET HALL: three gabled roofs on posts over a low wall, open to the air */
B.market = (W, D, lx) => {
    const p = [], n = 3, bay = W / n, tints = [T.CORAL, T.LEMON, T.AQUA];
    p.push(box(0, 0, -D / 2 + 0.1, W, 1.1, 0.2, wallM(T.CREAM)), box(-W / 2 + 0.1, 0, 0, 0.2, 1.1, D, wallM(T.CREAM)), box(W / 2 - 0.1, 0, 0, 0.2, 1.1, D, wallM(T.CREAM)));
    p.push(A(doorFront(W, D, 1.1, lx, wallM(T.CREAM)), { ds: true }));
    const k = Math.round(W / 3.5);
    p.push(posts(-W / 2 + 0.15, D / 2 - 0.1, k + 1, [(W - 0.3) / k, 0, 0], 4.0, 0.15), posts(-W / 2 + 0.15, -D / 2 + 0.1, k + 1, [(W - 0.3) / k, 0, 0], 4.0, 0.15));
    p.push(box(0, 4.0, D / 2 - 0.1, W + 0.3, 0.3, 0.3, trim()), box(0, 4.0, -D / 2 + 0.1, W + 0.3, 0.3, 0.3, trim()));
    for (let i = 0; i < n; i++) p.push(roof('gable', -W / 2 + bay * (i + 0.5), 4.3, 0, D, 2.3, bay, A(wallM(tints[i], K.corr), { ry: 90, over: 0.45, keyEnd: K.planks, tintEnd: T.CREAM, ds: true, roof: true })));
    p.push(box(lx, 3.0, D / 2 + 0.15, 4.4, 0.9, 0.12, A(trim(T.HOT), { glow: 0.4 })));
    return p;
};

/* 10 · THE FLORIST: a round mint glasshouse on the street, a greenhouse shed behind, a lilac disc roof */
/* (11-30, THE FLORIST'S DOOR: a walk-in. The rotunda is OPEN at its front, FLORIST_GAP degrees either side of the middle, between two mullions, under
   the door frame; the glass goes on over the door's head. Its row is hollow with `bareIn` (the glass is the wall you see), the doorway in the
   middle (`doorLx: 0`). Inside: a tiled floor, a counter in the shed, flower tubs round the glass.) */
const FLORIST_GAP = 10.5, FLORIST_BACK = 23;   // (the round glass stops where it meets the shed behind it, 23 degrees past each side: rotunda and shed are ONE room inside)
const FLORIST_ARCS = [{ arc: 90 - FLORIST_GAP + FLORIST_BACK, a0: 360 - FLORIST_BACK }, { arc: 90 - FLORIST_GAP + FLORIST_BACK, a0: 90 + FLORIST_GAP }];
const florArc = mk => FLORIST_ARCS.map(mk);
B.florist = (W, D) => {
    const p = [], r = W / 2 - 0.1, cz = D / 2 - r;
    p.push(...florArc(a => cyl(0, 0, cz, r, 0.7, A(wallM(T.CREAM), Object.assign({ seg: 12, cap: false }, a)))), ...florArc(a => cyl(0, 0.7, cz, r, 3.1, A(glass(T.MINT, K.gSq2, 0.45), Object.assign({ seg: 12, cap: false }, a)))),
        cyl(0, 2.5, cz, r, 1.3, A(glass(T.MINT, K.gSq2, 0.45), { seg: 24, cap: false, arc: 2 * FLORIST_GAP, a0: 90 - FLORIST_GAP })));
    p.push(cyl(0, 3.8, cz, r + 0.9, 0.35, A(trim(T.LILAC), { seg: 24, ds: true })), dome(0, 4.15, cz, r * 0.55, 1.5, A(glass(T.MINT, K.gSq2, 0.45), { seg: 16 })), dome(0, 5.6, cz, 0.3, 0.4, trim(T.LILAC)));
    const bd = D - r - 0.6;
    p.push(box(0, 0, -D / 2 + bd / 2, W - 1.0, 0.7, bd, A(wallM(T.CREAM), { top: false, faces: 'blr' })), box(0, 0.7, -D / 2 + bd / 2, W - 1.0, 2.3, bd, A(glass(T.MINT, K.gFac, 0.4), { top: false, faces: 'blr' })));   // (no front face: the shed opens into the rotunda)
    p.push(roof('gable', 0, 3.0, -D / 2 + bd / 2, bd, 1.6, W - 1.0, A(glass(T.MINT, K.gFac, 0.4), { ry: 90, over: 0.15, roof: true })));
    return p;
};

/* 11 · THE FOOD HALL (a roof-route building: flat, 7 m): a factory-glass hall inside a ring of sand columns */
B.foodhall = (W, D, lx) => {
    const p = [];
    p.push(box(0, 0, 0, W + 2 * E, 0.8, D + 2 * E, A(wallM(T.SAND, K.plaster), { top: false })), box(0, 0.8, 0, W + 2 * E, 5.0, D + 2 * E, A(glass(T.GLASS, K.gFac, 0.38), { top: false })));
    p.push(...band(W, D, 5.8, 1.18, 0.35, wallM(T.SAND, K.plaster)));
    const col = (x0, z0, n, step) => A(box(x0, 0, z0, 0.7, 5.8, 0.7, wallM(T.SAND, K.plaster)), { n, step });
    const kx = Math.round(W / 3.5), kz = Math.round(D / 3.5);
    p.push(col(-W / 2, D / 2 + 0.2, kx + 1, [W / kx, 0, 0]), col(-W / 2, -D / 2 - 0.2, kx + 1, [W / kx, 0, 0]), col(-W / 2 - 0.2, -D / 2 + D / kz, kz - 1, [0, 0, D / kz]), col(W / 2 + 0.2, -D / 2 + D / kz, kz - 1, [0, 0, D / kz]));
    /* the way in: a terracotta porch on the door side */
    p.push(box(lx, 0, D / 2 + 0.5, 5.0, 4.6, 0.5, A(wallM(T.TERRA), { faces: 'f', top: false })), box(lx, 0, D / 2 + 0.78, 1.9, 2.4, 0.06, trim(T.DARK)));
    p.push(box(lx, 4.6, D / 2 + 1.3, 6.0, 0.3, 2.6, A(trim(), { under: true })), posts(lx - 2.7, D / 2 + 2.4, 2, [5.4, 0, 0], 4.6, 0.16));
    p.push(...awning(-W / 2 + 5.4, 3.0, D / 2 + 1.2, 6.0, 1.8, T.TERRA), ...awning(W / 2 - 5.4, 3.0, D / 2 + 1.2, 6.0, 1.8, T.TERRA));
    return p;
};

/* 12 · THE SECURITY OFFICE (a roof-route building: flat, 7 m): a two-grey bunker, the upper floor oversailing, slit windows, a yellow cap */
B.security = (W, D, lx) => {
    const p = [];
    p.push(box(0, 0, 0, W - 0.5, 3.5, D - 0.5, { key: K.conc, tint: T.DARK, gain: 1.5, top: false }));
    p.push(box(0, 3.5, 0, W + 0.5, 2.9, D + 0.5, { key: K.conc, tint: T.STEEL, gain: 1.7, top: false, under: true }));
    p.push(...band(W + 0.4, D + 0.4, 6.4, 0.58, 0.12, trim(T.YELLOW)));
    ['f', 'b'].forEach(s => p.push(A(pane(s, W + 0.5, D + 0.5, -W / 2 + 2.6, 4.6, 2.4, 0.6, glass(T.GLASS, K.gSq, 0.5), 0.02), { n: Math.floor((W - 3) / 3.5) + 1, step: [s === 'f' ? 3.5 : -3.5, 0, 0] })));
    p.push(box(lx, 0, D / 2 - 0.2, 2.0, 2.4, 0.08, trim(T.NAVY)), box(lx, 2.5, D / 2 + 0.1, 3.0, 0.25, 0.9, trim(T.YELLOW)));
    p.push(pane('f', W - 0.5, D - 0.5, W / 2 - 4.2, 0, 4.2, 3.0, wallM(T.GREY, K.shutter), 0.02));
    /* the mast and the dish stand off the right end (the roof is a route) */
    p.push(cyl(W / 2 + 1.2, 0, -D / 2 + 1.4, 0.14, 13, A(trim(T.STEEL), { seg: 6 })), box(W / 2 + 1.2, 10.5, -D / 2 + 1.4, 1.8, 0.1, 0.1, trim(T.STEEL)), box(W / 2 + 1.2, 11.6, -D / 2 + 1.4, 1.2, 0.1, 0.1, trim(T.STEEL)));
    p.push(dome(W / 2 + 1.2, 8.2, -D / 2 + 2.0, 1.0, 0.45, A(trim(T.WHITE), { ds: true })), dome(W / 2 + 1.2, 13, -D / 2 + 1.4, 0.16, 0.2, A(trim(T.RED), { glow: 0.9 })));
    return p;
};

/* 13 · THE STAFF APARTMENTS: a mint three-storey walk-up, balconies, a coral stair tower, a water tank.
   2026-11-14 (the residents: mondo 02:21 "District threads add them"): a walk-in, the city's swing door on the front's left square, the
   ground floor the Pirate, the Chef and the Hippie's flat (interiors, room 7); the ground-floor front windows stop short of the door */
const aptWin = (s, W, D, y) => s === 'f' && y < 1 ? 7 : ((s === 'f' || s === 'b') ? W : D) - 3.5;
B.apartments = (W, D, lx) => {
    const p = [], H = 10.5;
    p.push(box(0, 0, 0, W, H, D, A(wallM(T.MINT), { faces: 'blr', keyTop: K.conc, tintTop: T.GREY })), doorFront(W, D, H, lx, wallM(T.MINT)));
    'fblr'.split('').forEach(s => [0.9, 4.4, 7.9].forEach(y => p.push(pane(s, W, D, 0, y, aptWin(s, W, D, y), 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02))));
    p.push(A(box(-1.75, 3.4, D / 2 + 0.7, W - 5.2, 0.16, 1.4, A(trim(), { under: true })), { n: 2, step: [0, 3.5, 0] }), A(box(-1.75, 3.56, D / 2 + 1.36, W - 5.2, 0.95, 0.08, trim(T.CORAL)), { n: 2, step: [0, 3.5, 0] }));
    p.push(...band(W, D, H, 0.6, 0.1, trim()));
    p.push(box(W / 2 - 1.75, 0, D / 2 + 0.3, 3.5, H + 2.2, 3.4, wallM(T.CORAL)), pane('f', 3.5, 3.4, 0, 1.0, 1.2, H, glass(T.AQUA, K.gTall, 0.4), 0.02));   // (squared onto the front right square, 11-14: its foot is the flat's stair cupboard)
    p[p.length - 1].p = [W / 2 - 1.75, 1.0, D / 2 + 2.0 + E + 0.02];
    p.push(cyl(-W / 2 + 3.2, H + 1.6, -D / 2 + 3.2, 1.4, 1.9, A(wallM(T.CREAM, K.planks), { seg: 12 })), cyl(-W / 2 + 3.2, H + 3.5, -D / 2 + 3.2, 1.55, 0.8, A(trim(T.CORAL), { r2: 0.05, seg: 12 })));
    p.push(A(cyl(-W / 2 + 2.3, H, -D / 2 + 2.3, 0.1, 1.6, A(trim(T.DARK), { seg: 6, cap: false })), { n: 2, step: [1.8, 0, 0] }), A(cyl(-W / 2 + 2.3, H, -D / 2 + 4.1, 0.1, 1.6, A(trim(T.DARK), { seg: 6, cap: false })), { n: 2, step: [1.8, 0, 0] }));
    return p;
};

/* 14 · THE LOADING DOCK: a corrugated warehouse, a six-tooth sawtooth roof in navy with glass in every tooth, a yellow dock canopy, three shutters */
B.dock = (W, D, lx) => {
    const p = [], H = 7, n = 6, tw = W / n;
    p.push(box(0, 0, 0, W, H, D, A(wallM(T.STEEL, K.corr), { faces: 'blr', top: false })));
    p.push(doorFront(W, D, H, lx, wallM(T.STEEL, K.corr)));
    p.push(A(roof('shed', -W / 2 + tw / 2, H, 0, D, 2.0, tw, A(wallM(T.NAVY, K.corr), { ry: 90, keyEnd: K.gFac, tintEnd: T.GLASS, roof: true })), { n, step: [tw, 0, 0] }));
    p.push(...band(W, D, 0, 1.1, 0.06, { key: K.conc, tint: T.DARK }));
    for (let i = 0; i < 3; i++) { const u = -W / 2 + 4.4 + i * 5.25; if (Math.abs(u - lx) > 3.2) p.push(pane('f', W, D, u, 1.1, 3.6, 3.2, wallM(T.GREY, K.shutter), 0.03)); }
    p.push(box(-W / 2 + 9.6, 4.5, D / 2 + 1.4, 15.5, 0.25, 2.8, A(trim(T.YELLOW), { under: true })), posts(-W / 2 + 2.2, D / 2 + 2.6, 4, [4.95, 0, 0], 4.5, 0.12, trim(T.YELLOW)));
    return p;
};

/* 15 · THE PARKING BOOTH (a roof-route building: flat, 7 m): a lemon box in navy bands, a glass strip */
B.booth = (W, D) => {
    const p = [];
    p.push(box(0, 0, 0, W + 2 * E, 7 - 0.02, D + 2 * E, A(wallM(T.LEMON, K.plaster), { top: false })));
    p.push(...band(W, D, 2.9, 0.5, 0.1, trim(T.NAVY)), ...band(W, D, 6.3, 0.68, 0.14, trim(T.NAVY)));
    p.push(...allFaces(W - 1.75, D - 1.75, 1.0, 1.75, glass(T.GLASS, K.gSq, 0.4), (1.75 / 2) + 0.02));
    p.push(box(0, 3.5, D / 2 + 0.3, 2.2, 2.2, 0.3, A(trim(T.NAVY), { glow: 0.3 })), box(0, 4.0, D / 2 + 0.47, 1.0, 1.2, 0.04, A(trim(T.WHITE), { glow: 0.6 })));   // the P sign's plate
    return p;
};

/* 16 · THE MALL ARCH: two coral pylons under aqua domes, a span between them, a barrel crown (x runs across the walk) */
B.arch = (half) => {
    const p = [];
    [-1, 1].forEach(s => {
        p.push(box(s * half, 0, 0, 2.4, 8.2, 2.4, wallM(T.PINK)), box(s * half, 0, 0, 2.7, 0.9, 2.7, wallM(T.CREAM, K.plaster)), box(s * half, 8.2, 0, 2.9, 0.35, 2.9, trim()));
        p.push(dome(s * half, 8.55, 0, 1.25, 1.5, A(wallM(T.MINT, K.plaster), { seg: 14 })), cyl(s * half, 10.0, 0, 0.1, 1.6, A(trim(), { r2: 0.01, seg: 6 })));
    });
    p.push(box(0, 5.6, 0, 2 * half - 2.4, 1.7, 1.3, A(trim(T.CREAM), { under: true, glow: 0.25 })));
    p.push(box(0, 5.95, 0, 2 * half - 4.4, 1.0, 1.42, A(trim(T.HOT), { glow: 0.55 })));                                                       // the name band
    p.push(roof('barrel', 0, 7.3, 0, 1.3, 1.5, 2 * half - 2.4, A(wallM(T.MINT, K.plaster), { ry: 90, seg: 12 })));
    return p;
};

/* 17 · THE BANDSTAND: eight columns on a marble octagon, an aqua dome */
B.bandstand = () => {
    const p = [];
    p.push(cyl(0, 0, 0, 4.3, 0.12, { key: K.marble, seg: 8 }));
    p.push(cyl(0, 0, 0, 0.22, 3.6, A(trim(), { seg: 8, cap: false, ring: { n: 8, r: 3.7, a0: 22.5 } })));
    p.push(cyl(0, 3.6, 0, 4.1, 0.5, A(trim(), { ri: 3.3, seg: 8 })), cyl(0, 3.6, 0, 3.32, 0.06, A(trim(T.CREAM), { seg: 8, ds: true })));
    p.push(dome(0, 4.1, 0, 4.0, 2.6, A(wallM(T.AQUA, K.plaster), { seg: 16, roof: true })), cyl(0, 6.7, 0, 0.12, 1.4, A(trim(T.LEMON), { r2: 0.01, seg: 6 })));
    return p;
};

/* 18 · THE MALL CONCOURSE: four hip-roofed sand wings round a glass cross vault, a glass dome on the crossing, a coral portal on the plaza */
B.mall = (W, D, lx) => {
    const p = [], H = 10.5, arm = 8.4, cw = (W - arm) / 2, cd = (D - arm) / 2;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => {
        const x = c[0] * (arm / 2 + cw / 2), z = c[1] * (arm / 2 + cd / 2);
        p.push(box(x, 0, z, cw + (c[0] ? 2 * E : 0), H, cd + 2 * E, A(wallM(c[0] * c[1] > 0 ? T.SAND : T.CREAM), { top: false })));
        p.push(roof('hip', x, H + 0.3, z, cw, 2.7, cd, A(wallM(T.TERRA, K.corr), { over: 0.55, roof: true })), box(x, H, z, cw + 0.7, 0.3, cd + 0.7, trim()));
        ['f', 'b', 'l', 'r'].forEach(s => { const out = (s === 'f' && c[1] > 0) || (s === 'b' && c[1] < 0) || (s === 'l' && c[0] < 0) || (s === 'r' && c[0] > 0); if (!out) return;
            const len = (s === 'f' || s === 'b') ? cw : cd, q = pane(s, cw, cd, 0, 0.6, len - 1.75, 3.0, glass(T.GLASS, K.gSq, 0.4), 0.03), q2 = pane(s, cw, cd, 0, 5.3, len - 1.75, 3.5, { key: K.win, uv: [3.5, 3.5] }, 0.03);
            [q, q2].forEach(v => { v.p = [v.p[0] + x, v.p[1], v.p[2] + z]; p.push(v); }); });
    });
    /* the arcades on the plaza side: an awning along each wing */
    [-1, 1].forEach(s => p.push(...awning(s * (arm / 2 + cw / 2), 3.9, D / 2 + 1.1, cw - 0.6, 2.2, T.CORAL)));
    /* the cross vault: glass ends, glass barrels, the dome */
    const vh = 9.0;
    p.push(pane('b', arm, D, 0, 0, arm, vh, glass(T.AQUA, K.gTall, 0.45)), pane('l', W, arm, 0, 0, arm, vh, glass(T.AQUA, K.gTall, 0.45)), pane('r', W, arm, 0, 0, arm, vh, glass(T.AQUA, K.gTall, 0.45)));
    p.push(A(doorFront(arm, D, vh, lx, glass(T.AQUA, K.gTall, 0.45)), { size: [arm, vh] }));
    p.push(roof('barrel', 0, vh, 0, D + 2 * E, 3.4, arm, A(glass(T.AQUA, K.gFac, 0.45), { ry: 90, seg: 12, ds: true, roof: true })), roof('barrel', 0, vh, 0, W + 2 * E, 3.4, arm, A(glass(T.AQUA, K.gFac, 0.45), { seg: 12, ds: true, roof: true })));
    p.push(cyl(0, vh + 2.6, 0, 5.6, 1.3, A(wallM(T.CREAM, K.plaster), { seg: 24, cap: false, roof: true })), cyl(0, vh + 3.9, 0, 5.9, 0.3, A(trim(), { seg: 24, ri: 5.2, roof: true })));
    p.push(dome(0, vh + 4.2, 0, 5.5, 4.6, A(glass(T.AQUA, K.gSq2, 0.5), { seg: 24, rings: 8, roof: true })), cyl(0, vh + 8.7, 0, 0.5, 0.5, A(trim(), { seg: 8, roof: true })), cyl(0, vh + 9.2, 0, 0.14, 3.2, A(trim(T.LEMON), { r2: 0.01, seg: 6, roof: true })));
    /* the portal on the plaza: two coral piers, a lintel, a barrel crown (the doorway is in the glass behind it) */
    const pz = D / 2 + 0.9;
    [-1, 1].forEach(s => p.push(box(s * (arm / 2 + 0.3), 0, pz, 1.5, 11.2, 1.8, wallM(T.CORAL)), box(s * (arm / 2 + 0.3), 11.2, pz, 1.9, 0.35, 2.2, trim()), dome(s * (arm / 2 + 0.3), 11.55, pz, 0.8, 1.0, A(wallM(T.AQUA, K.plaster), { seg: 12 }))));
    p.push(box(0, 9.2, pz, arm - 0.9, 1.6, 1.5, A(trim(T.CREAM), { under: true, glow: 0.25 })), box(0, 9.5, pz + 0.05, arm - 2.6, 1.0, 1.52, A(trim(T.HOT), { glow: 0.55 })));
    p.push(roof('barrel', 0, 10.8, pz, 1.5, 2.3, arm - 0.9, A(wallM(T.CORAL), { ry: 90, seg: 12 })));
    /* the service door (the back wing), the shutter exit (the right arm) */
    p.push(pane('b', W, D, W / 2 - cw / 2 - 2, 0, 1.4, 2.3, trim(T.DARK), 0.05), pane('r', W, D, 0, 0, 5.2, 3.6, wallM(T.GREY, K.shutter), 0.05));
    return p;
};

/* 20 · THE JUICE BAR: a round orange with a leaf, a low cream wing either side */
B.juice = (W, D) => {
    const p = [], r = Math.min(D / 2 - 0.05, 5.2);
    p.push(box(0, 0, -0.6, W, 3.3, D - 1.2, A(wallM(T.CREAM), { keyTop: K.conc, tintTop: T.GREY })));
    p.push(...band(W, D - 1.2, 3.3, 0.35, 0.12, trim(T.ORANGE)).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] - 0.6] })));
    [-1, 1].forEach(s => p.push(pane('f', W, D - 1.2, s * (W / 2 - (W / 2 - r) / 2 - 0.2), 0.7, W / 2 - r - 0.9, 1.75, { key: K.shop, uv: [1.75, 1.75] }, -0.58), ...awning(s * (W / 2 - (W / 2 - r) / 2 - 0.2), 2.6, D / 2 - 0.4, W / 2 - r - 0.4, 1.6, T.ORANGE)));
    p.push(cyl(0, 0, 0, r, 3.4, A(wallM(T.ORANGE, K.plaster), { seg: 24, cap: false })), dome(0, 3.4, 0, r, r * 0.92, A(wallM(T.ORANGE, K.plaster), { seg: 24, rings: 8 })));
    p.push(box(0, 0.9, r - 0.5, 4.2, 1.6, 1.3, A(glass(T.GLASS, K.gSq, 0.5), { top: false })), box(0, 0, r - 0.5, 4.4, 0.9, 1.4, wallM(T.CREAM)));                                                           // the serving hatch
    p.push(box(0, 2.6, r + 0.5, 5.0, 0.16, 1.2, A(trim(), { under: true })));
    p.push(cyl(0, 3.4 + r * 0.92 - 0.1, 0, 0.16, 1.1, A(trim(0x7a5a34), { seg: 6 })), box(0.9, 3.4 + r * 0.92 + 0.75, 0, 1.9, 0.1, 0.95, A(trim(T.LEAF), { ry: 20, under: true })));
    return p;
};

/* 21 · THE CARPORTS: butterfly shade roofs on a post row behind the cars (x along the row; the long wing reaches forward, +z, over them) */
B.carport = (len) => {
    const p = [], k = Math.round(len / 3.5);
    p.push(posts(-len / 2 + 0.4, 0, k + 1, [(len - 0.8) / k, 0, 0], 3.0, 0.13, trim(T.NAVY)));
    p.push(box(0, 2.5, 0, len, 0.18, 0.3, trim(T.NAVY)));
    p.push(roof('shed', 0, 2.6, 2.6, len, 1.3, 5.2, { ry: 180, key: K.corr, tint: T.AQUA, gain: 2.0, ds: true }), roof('shed', 0, 2.6, -0.7, len, 0.5, 1.4, { key: K.corr, tint: T.AQUA, gain: 2.0, ds: true }));
    return p;
};

/* 22 · THE HARBOUR MASTER: a white house under a navy hip roof, a tower with a glazed lantern room, a flagpole */
B.harbour = (W, D, lx) => {
    const p = [], H = 7, tx = W / 2 - 1.75;
    p.push(box(0, 0, 0, W, H, D, A(wallM(T.WHITE, K.plaster), { faces: 'blr', top: false })), doorFront(W, D, H, lx, wallM(T.WHITE, K.plaster)), roof('hip', 0, H, 0, W, 2.2, D, A(wallM(T.NAVY, K.corr), { over: 0.5, roof: true })));
    p.push(...band(W, D, 0, 0.9, 0.06, trim(T.NAVY)).slice(1), box((-W / 2 + lx - 0.9) / 2, 0, D / 2 + 0.03, lx - 0.9 + W / 2, 0.9, 0.06, trim(T.NAVY)), box((lx + 0.9 + W / 2) / 2, 0, D / 2 + 0.03, W / 2 - lx - 0.9, 0.9, 0.06, trim(T.NAVY)));   // (the dado stops either side of the doorway)
    p.push(pane('f', W, D, -2.6, 1.0, 1.5, 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02), pane('f', W, D, -1.75, 4.4, W - 5.25, 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02), pane('b', W, D, 0, 4.4, W - 3.5, 1.75, { key: K.win, uv: [3.5, 1.75] }, 0.02));
    p.push(box(tx, 0, D / 2 - 1.2, 3.3, 12.5, 3.3, wallM(T.WHITE, K.plaster)), box(tx, 0, D / 2 + 0.47, 1.2, 2.3, 0.06, trim(T.NAVY)));
    p.push(box(tx, 12.5, D / 2 - 1.2, 4.3, 0.25, 4.3, A(trim(T.NAVY), { under: true })), cyl(tx, 12.75, D / 2 - 1.2, 1.5, 2.1, A(glass(T.GLASS, K.gSq, 0.6), { seg: 12, cap: false })));
    p.push(cyl(tx, 14.85, D / 2 - 1.2, 2.0, 1.5, A(trim(T.NAVY), { r2: 0.05, seg: 12 })), cyl(tx, 16.35, D / 2 - 1.2, 0.07, 3.2, A(trim(), { seg: 6 })), box(tx + 0.75, 18.5, D / 2 - 1.2, 1.4, 0.85, 0.04, { key: 'mark:flag:dc', tint: 0xffffff, ds: true }));   // the city's flag (THE ZONE FLAGS)
    return p;
};


/* ══ THE BEACH (2026-11-13, mondo 17:05: "bayside needs to have the actual bayside in it too (the beach), with sand and a pier and stuff,
   thats like the whole point"; 17:11 "yes add sea wall and water") ══
   Past the plot grid's east edge, along Bayside's four plot rows (cells cx 144.., cy 96..143; bake-disaster-city.js `room.east`):
     cx 144-145  THE BOARDWALK: a plank promenade on top of the sea wall (the city's level, 0)
                 (2026-11-16 THE WIDE BOARDWALK: the planks run on west to the coast road's kerb, cx 140-143, and over the mole; see beach())
     cx 146-151  THE SAND: a shelf 1.05 m under the boardwalk (the sea wall is that drop), four ramps down to it
     cx 152..    THE BAY: the shelf slopes under the water (terrain.sea at -1.45) to 3.6 m down
     THE PIER on the mall's axis (the mall dome, the East shops), a square head with a pavilion; a bait hut half way
     THE BREAKWATER: a concrete mole off the boardwalk's north end, the lighthouse on its head
     THE GRILL DECK: the BurgerPiz (the pack's own building, real size) on a plank deck at the south end
   North of Bayside the strip is open water under a quay wall (the city's east edge). */
const EAST = 32, SEA_Y = -1.45, SHELF = -1.05, DEEP = -3.6;
/* no skyline in the water: the whole east side, the north side past the quay, the south side past the grill deck */
const room = { east: EAST, sea: { y: SEA_Y, key: 'water', field: true }, backdropOpen: [[252 + EAST * 3.5 - 1, -400, 400, 400], [254, -400, 400, -250], [252 + 14 * 3.5 - 4, 250, 400, 400]] };

/* the pier head's pavilion: an octagon of columns under a pink cone, a glazed lantern on top */
B.pavilion = () => {
    const p = [];
    p.push(cyl(0, 0.05, 0, 6.6, 0.12, { key: K.planks, seg: 8 }));
    p.push(cyl(0, 0, 0, 0.24, 4.0, A(trim(), { seg: 8, cap: false, ring: { n: 8, r: 6.0, a0: 22.5 } })));
    p.push(cyl(0, 4.0, 0, 6.5, 0.5, A(trim(), { ri: 5.6, seg: 8 })), cyl(0, 4.0, 0, 5.62, 0.06, A(trim(T.CREAM), { seg: 8, ds: true })));
    p.push(cyl(0, 4.5, 0, 7.2, 2.6, A(wallM(T.PINK, K.corr), { r2: 2.2, seg: 8, cap: false, ds: true, roof: true })));
    p.push(cyl(0, 7.1, 0, 2.0, 1.5, A(glass(T.GLASS, K.gSq, 0.6), { seg: 8, cap: false, roof: true })), cyl(0, 8.6, 0, 2.6, 1.5, A(wallM(T.PINK, K.corr), { r2: 0.05, seg: 8, roof: true })), cyl(0, 10.1, 0, 0.08, 1.8, A(trim(), { seg: 6, roof: true })));
    p.push(cyl(0, 0, 0, 1.3, 1.0, A(wallM(T.CREAM), { seg: 8 })));                                                                       // the kiosk counter in the middle
    return p;
};
/* the pier: lamp posts down both sides, piles under it (x along the pier, from its root) */
B.pier = (len, w) => {
    const p = [], n = Math.floor(len / 10.5);
    [-1, 1].forEach(s => {
        p.push(A(cyl(5.25, 0, s * (w / 2 - 0.25), 0.07, 3.4, A(trim(T.NAVY), { seg: 6, cap: false })), { n, step: [10.5, 0, 0] }), A(dome(5.25, 3.4, s * (w / 2 - 0.25), 0.22, 0.26, A(trim(T.CREAM), { glow: 0.9, seg: 8 })), { n, step: [10.5, 0, 0] }));
        p.push(A(cyl(3.5, -4.2, s * (w / 2 - 0.5), 0.22, 4.1, { key: K.planks, tint: 0x8a6a48, seg: 6, cap: false }), { n: Math.floor(len / 3.5), step: [3.5, 0, 0] }));
    });
    return p;
};
/* the bait + tackle hut on its own bit of deck */
B.bait = () => {
    const p = [];
    p.push(box(0, 0.05, 0, 4.2, 2.6, 4.2, A(wallM(T.LEMON, K.corr), { top: false })), roof('gable', 0, 2.65, 0, 4.2, 1.2, 4.2, A(wallM(T.RED, K.corr), { over: 0.4, keyEnd: K.planks, tintEnd: T.CREAM, roof: true })));
    p.push(pane('f', 4.2, 4.2, 0.4, 1.0, 2.2, 1.1, glass(T.GLASS, K.gSq, 0.5), 0.02), ...awning(0.4, 2.1, 2.1 + 0.6, 3.0, 1.2, T.RED), box(-1.5, 0.05, 2.14, 0.9, 2.1, 0.06, trim(T.NAVY)));
    return p;
};
/* the lifeguard station: a hut on stilts over the sand, a red hip roof, a ramp, a flag (its floor at the boardwalk's level) */
B.lifeguard = () => {
    const p = [], y0 = 1.3;
    [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(c => p.push(cyl(c[0], 0, c[1], 0.12, y0, { key: K.planks, seg: 6, cap: false })));
    p.push(box(0, y0, 0, 5.0, 0.16, 5.0, { key: K.planks, under: true }), box(0, y0 + 0.16, -0.5, 3.6, 2.3, 3.0, A(wallM(T.WHITE, K.planks), { top: false })));
    p.push(roof('hip', 0, y0 + 2.46, -0.5, 3.6, 1.3, 3.0, A(wallM(T.RED, K.corr), { over: 0.7, roof: true })));
    p.push(pane('f', 3.6, 3.0, 0, y0 + 0.9, 2.6, 1.1, glass(T.GLASS, K.gSq, 0.5), 0.02)); p[p.length - 1].p[2] -= 0.5;
    p.push(A(box(0, y0 + 0.16, 2.4, 5.0, 0.06, 0.06, trim(T.RED)), { n: 2, step: [0, 0.5, 0] }), box(-2.45, y0 + 0.16, 2.4, 0.08, 1.0, 0.08, trim(T.RED)), box(2.45, y0 + 0.16, 2.4, 0.08, 1.0, 0.08, trim(T.RED)));
    p.push(cyl(1.9, y0 + 2.4, -1.9, 0.05, 3.4, A(trim(), { seg: 6 })), box(2.45, y0 + 5.0, -1.9, 1.1, 0.7, 0.04, { key: 'mark:flag:dc', tint: 0xffffff, ds: true }));   // the city's flag (THE ZONE FLAGS)
    p.push(box(-3.4, 0.55, 1.4, 2.4, 0.1, 1.2, { key: K.planks, under: true }), box(-3.9, 0, 1.4, 0.1, 0.55, 1.2, { key: K.planks }));           // the step up
    return p;
};
/* the volleyball net: two posts, the net between them (x along it) */
B.net = () => [posts(-4.5, 0, 2, [9, 0, 0], 2.5, 0.07, trim(T.NAVY)), { s: 'quad', p: [0, 1.45, 0], size: [9, 1.0], key: 'urban:MetalTruss1a', kind: 'over', ds: true, uv: [0.5, 0.5], tint: T.WHITE }, box(0, 2.43, 0, 9, 0.05, 0.05, trim())];

/* ══ THE POLISH PASS (2026-11-13, mondo 20:15: "one more polish pass on the exteriors ... go one or two more layers deep with the detail,
   the foundation is already there and is good"; 20:18 "roofs and ac units"; 20:19 "and textures, different textures or decals for different
   parts of the building") ══
   A second layer over every building above (POLISH.<name> gets the same arguments and the parts list to add to): the building's NAME in
   letters (the arch row's `text` part), a base course in a sheet of its own (tile, subway tile, marble, bare concrete), window sills and
   heads, pilasters and dentils, downpipes with hoppers, wall AC units with grilles, vent grilles, service doors (the pack's door sheets),
   wall lamps, and the roof: a membrane sheet, parapet coping, AC plant, vent stacks, hatches, aerials. Roof-route buildings (ice cream,
   food hall, security, parking booth) keep their roofs clear: their plant hangs on the walls. */
const KP = {
    subway: 'urban:TileSubway1a', subwayB: 'urban:TileSubway3a', tileB: 'urban:TileGeneric3a', tileC: 'urban:TileGeneric6a', tileD: 'urban:TileGeneric2a', marbleB: 'urban:TileMarble2a',
    under: 'urban:ConcreteUnderTiles1a', bare: 'urban:ConcreteUnderTiles1a', metal: 'urban:MetalCorrugatedPainted1a', wallTile: 'urban:TileSubway2a',   // (the metro pack's sheets drew black on an arch row: the urban pack's only)
    rubber: 'urban:RubberNonSlip1a', rubberB: 'urban:RubberNonSlip3a',
    grill: 'urban:MetalSubwayGrill1a', grillB: 'urban:MetalSubwayGrill2a', truss: 'urban:MetalTruss1a', ceil: 'urban:FibreCeilingTile1a',
    doorP: 'urban:DoorPaintedHalf1a', doorP2: 'urban:DoorPaintedHalf3a', doorW: 'urban:DoorWoodenHalf1a', hazard: 'urban:SignHazard1a', caution: 'urban:SignCaution1a', strip: 'urban:ConcreteStriped1a',
};
const mat = (key, tint, gain) => ({ key, tint: tint == null ? T.WHITE : tint, gain: gain || 1.6 });
const flen = (s, W, D) => (s === 'f' || s === 'b') ? W : D;
const stepOf = (s, du) => s === 'f' ? [du, 0, 0] : s === 'b' ? [-du, 0, 0] : s === 'r' ? [0, 0, -du] : [0, 0, du];
/* a box proud of a face (u along the face from its middle, as `pane`) */
const bar = (s, W, D, u, y, w, h, dep, o, off) => { const q = (off || 0) + dep / 2; return s === 'f' ? box(u, y, D / 2 + q, w, h, dep, o) : s === 'b' ? box(-u, y, -D / 2 - q, w, h, dep, o) : s === 'r' ? box(W / 2 + q, y, -u, dep, h, w, o) : box(-W / 2 - q, y, u, dep, h, w, o); };
const bars = (s, W, D, u0, du, n, y, w, h, dep, o, off) => A(bar(s, W, D, u0, y, w, h, dep, o, off), n > 1 ? { n, step: stepOf(s, du) } : {});
const spot = (s, W, D, u, out) => s === 'f' ? [u, D / 2 + out] : s === 'b' ? [-u, -D / 2 - out] : s === 'r' ? [W / 2 + out, -u] : [-W / 2 - out, u];
/* the word on a face: `proud` metres off the footprint's face */
const sign = (s, W, D, u, y, w, h, text, o, proud) => pane(s, W, D, u, y, w, h, A({ text, ink: '#ffffff' }, o), (proud == null ? 0.03 : proud) - E);
/* a sign board: a backing box and the word on it */
const board = (s, W, D, u, y, w, h, text, bgTint, o, dep) => [bar(s, W, D, u, y, w, h, dep || 0.12, A(trim(bgTint), (o && o.glow) ? { glow: o.glow * 0.5 } : {})), sign(s, W, D, u, y + h * 0.08, w * 0.92, h * 0.84, text, o, (dep || 0.12) + 0.015)];
/* a window row's sill and head */
const winTrim = (s, W, D, u, y, w, h, tint) => [bar(s, W, D, u, y - 0.13, w + 0.3, 0.13, 0.18, trim(tint)), bar(s, W, D, u, y + h, w + 0.2, 0.12, 0.1, trim(tint))];
/* pilasters along a face: `k` bays */
const pilasters = (s, W, D, k, y, h, o, w, dep) => bars(s, W, D, -(flen(s, W, D) - (w || 0.4)) / 2, (flen(s, W, D) - (w || 0.4)) / k, k + 1, y, w || 0.4, h, dep || 0.1, o);
/* a dentil course under a cornice */
const dentils = (s, W, D, y, o) => { const L = flen(s, W, D), n = Math.max(2, Math.floor(L / 0.55)); return bars(s, W, D, -L / 2 + 0.2, (L - 0.4) / (n - 1), n, y, 0.26, 0.2, 0.14, o); };
/* a downpipe: the hopper under the eaves, the pipe, its brackets, a shoe */
const pipe = (s, W, D, u, H, tint, y0) => { const c = spot(s, W, D, u, 0.1), o = trim(tint == null ? T.STEEL : tint), b = y0 || 0;
    return [cyl(c[0], b, c[1], 0.065, H - b - 0.3, A({ seg: 6, cap: false }, o)), box(c[0], H - 0.34, c[1], 0.3, 0.34, 0.26, o), A(box(c[0], b + 0.9, c[1], 0.22, 0.05, 0.22, trim(T.DARK)), { n: Math.max(1, Math.floor((H - b - 1) / 2.6)), step: [0, 2.6, 0] })]; };
/* a wall AC unit: the box, its grille, the drip stain under it (the wall's own sheet, darker) */
const ac = (s, W, D, u, y, wall) => { const p = [bar(s, W, D, u, y, 0.95, 0.62, 0.42, mat(KP.metal, T.STEEL, 1.5)), pane(s, W, D, u, y + 0.07, 0.72, 0.46, { key: KP.grill, uv: 'fit', tint: T.GREY, kind: 'wall' }, 0.43 - E), bar(s, W, D, u, y - 0.07, 0.8, 0.07, 0.3, trim(T.DARK))];
    if (wall) p.push(pane(s, W, D, u, Math.max(0, y - 1.5), 0.5, Math.min(1.43, y), { key: wall.key, tint: wall.tint, gain: (wall.gain || 1) * 0.74 }, 0.012));
    return p; };
const acRow = (s, W, D, u0, du, n, y, wall) => { const p = []; for (let i = 0; i < n; i++) p.push(...ac(s, W, D, u0 + du * i, y, wall)); return p; };
/* a vent grille, a service door (the pack's painted door, a step, a lamp over it), a wall lamp */
const vent = (s, W, D, u, y, w, h) => [pane(s, W, D, u, y, w, h, { key: KP.grillB, uv: 'fit', tint: T.GREY, kind: 'wall' }, 0.03), bar(s, W, D, u, y - 0.06, w + 0.12, 0.06, 0.08, trim(T.DARK))];
const lamp = (s, W, D, u, y) => [bar(s, W, D, u, y, 0.12, 0.3, 0.2, trim(T.DARK)), bar(s, W, D, u, y - 0.16, 0.26, 0.26, 0.26, A(trim(T.CREAM), { glow: 0.95 }), 0.16)];
const svcDoor = (s, W, D, u, key, tint) => [pane(s, W, D, u, 0, 1.15, 2.2, { key: key || KP.doorP, uv: 'fit', tint: tint == null ? T.WHITE : tint, kind: 'wall', gain: 1.5 }, 0.03), bar(s, W, D, u, 2.2, 1.4, 0.1, 0.12, trim()), bar(s, W, D, u, 0, 1.5, 0.14, 0.5, mat(KP.bare, T.GREY)), ...lamp(s, W, D, u, 2.5)];
/* the roof: an AC plant unit on a kerb (its fan on top, a grille on its face), a mushroom vent, a hatch, an aerial, a duct run */
const plant = (x, y, z, big) => { const w = big ? 2.6 : 1.7, h = big ? 1.3 : 0.95, d = big ? 1.5 : 1.1;
    return [box(x, y, z, w + 0.3, 0.14, d + 0.3, mat(KP.bare, T.GREY)), box(x, y + 0.14, z, w, h, d, mat(KP.metal, T.STEEL, 1.5)), { s: 'quad', p: [x, y + 0.24, z + d / 2 + 0.01], size: [w * 0.8, h * 0.72], key: KP.grill, uv: 'fit', tint: T.GREY, kind: 'wall' },
        cyl(x - (big ? 0.6 : 0), y + 0.14 + h, z, 0.42, 0.1, A(trim(T.DARK), { seg: 10 })), ...(big ? [cyl(x + 0.6, y + 0.14 + h, z, 0.42, 0.1, A(trim(T.DARK), { seg: 10 }))] : [])]; };
const stack = (x, y, z, h) => [cyl(x, y, z, 0.16, h || 0.8, A(trim(T.STEEL), { seg: 8, cap: false })), cyl(x, y + (h || 0.8), z, 0.32, 0.1, A(trim(T.STEEL), { seg: 8 }))];
const hatch = (x, y, z) => [box(x, y, z, 1.1, 0.35, 1.1, mat(KP.bare, T.GREY)), box(x, y + 0.35, z, 1.2, 0.06, 1.2, mat(KP.metal, T.STEEL, 1.5))];
const aerial = (x, y, z, h) => [cyl(x, y, z, 0.035, h, A(trim(T.DARK), { seg: 5 })), box(x, y + h * 0.72, z, 1.1, 0.03, 0.03, trim(T.DARK)), box(x, y + h * 0.86, z, 0.8, 0.03, 0.03, trim(T.DARK)), box(x, y + h - 0.05, z, 0.5, 0.03, 0.03, trim(T.DARK))];
const duct = (x0, y, z0, x1, z1) => box((x0 + x1) / 2, y, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.4, 0.4, Math.abs(z1 - z0) + 0.4, mat(KP.metal, T.STEEL, 1.5));
/* a flat roof's finish: the membrane sheet just over the slab, a coping on the parapet line */
const roofSkin = (W, D, y, key, tint, cx, cz) => A({ s: 'quad', flat: true, p: [cx || 0, y + 0.02, cz || 0], size: [W - 0.3, D - 0.3], key, tint: tint == null ? T.GREY : tint, gain: 1.5, roof: true });
const coping = (W, D, y, tint, cx, cz) => band(W, D, y, 0.1, 0.16, trim(tint)).map(q => A(q, { p: [q.p[0] + (cx || 0), q.p[1], q.p[2] + (cz || 0)] }));
const moved = (parts, dx, dz) => parts.map(q => A({}, q, { p: [q.p[0] + dx, q.p[1], q.p[2] + dz] }));
/* a base course round a box in a sheet of its own */
const plinth = (W, D, h, key, tint, gain) => band(W, D, 0, h, 0.07, mat(key, tint, gain));
/* a planter: a tiled box, green in it */
const planter = (x, z, w, d) => [box(x, 0, z, w, 0.55, d, mat(KP.tileB, T.TERRA, 1.8)), box(x, 0.5, z, w - 0.16, 0.34, d - 0.16, trim(T.LEAF))];

/* a rail between the columns of a ring (n columns at radius r, the first at a0 degrees), `skip` = the bays left open (their index).
   Written out one by one: the arch row's `ring` turns a part the mirrored way, right only for a part that is the same all round. */
const ringRails = (cx, cz, n, r, a0, y, skip, o) => { const out = [], st = 360 / n, rr = r * Math.cos(st * Math.PI / 360), L = 2 * r * Math.sin(st * Math.PI / 360) - 0.3;
    for (let i = 0; i < n; i++) { if ((skip || []).indexOf(i) >= 0) continue; const a = (a0 + st * (i + 0.5)) * Math.PI / 180; out.push(A(box(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr, L, 0.07, 0.07, o || trim()), { ry: a * 180 / Math.PI + 90 })); }
    return out; };
/* THE LETTERING (three-renderer.js _hqArchSignTex, the city's shared sign part: key 'txt:WORDS|ink|bg|aspect'): a part written here with
   `text` becomes that key; `vert: true` (a blade sign) becomes one square part a letter, stacked. */
const lettered = (parts) => { const out = [];
    parts.forEach(q => { if (q.text == null) { out.push(q); return; }
        const o = A({}, q), word = String(q.text).replace(/'/g, ''), ink = q.ink || '#ffffff', bg = q.bg || '', w = q.size[0], h = q.size[1]; delete o.text; delete o.ink; delete o.bg; delete o.vert;
        if (!q.vert) { out.push(A(o, { key: 'txt:' + word + '|' + ink + '|' + bg + '|' + (Math.round(w / h * 100) / 100), uv: 'fit', kind: bg ? 'wall' : 'over' })); return; }
        const n = word.length, ch = h / n;
        for (let i = 0; i < n; i++) out.push(A({}, o, { p: [q.p[0], q.p[1] + h - ch * (i + 1) + ch * 0.06, q.p[2]], size: [w, ch * 0.88], key: 'txt:' + word[i] + '|' + ink + '|' + bg + '|' + (Math.round(w / (ch * 0.88) * 100) / 100), uv: 'fit', kind: bg ? 'wall' : 'over' })); });
    return out; };
const POLISH = {};
POLISH.hotel = (p, W, D, lx) => {
    const H = HOTEL_H, body = wallM(T.CORAL), bw = hotelBow(W, D), s = bw.s, nb = Math.round(H / 3.5) - 2;   // (THE SKYLINE, 11-23: 17 storeys, the sea front bowed: see B.hotel)
    p.push(...plinth(W, D, 0.8, KP.marbleB, T.CREAM, 1.7), ...band(W, D, 3.05, 0.3, 0.1, trim()));
    ['l', 'r', 'b'].forEach(s => p.push(pane(s, W, D, 0, 0.8, flen(s, W, D) + 2 * E, 2.25, mat(KP.subway, T.CREAM, 1.9), 0.01)));                       // the ground storey: cream tile, not the body's stucco
    /* the balconies: a glass balustrade on every eyebrow, fins between the bays (the back flat, the sea front round the bow) */
    const k = Math.max(2, Math.round((W - 3.5) / 3.5)), rail = A(glass(T.AQUA, K.gSq, 0.25), { uv: [1.75, 0.9], win: 'keep' });
    p.push(A(bar('b', W, D, 0, 3.62, W - 3.5, 0.9, 0.05, rail, 0.62), { n: nb, step: [0, 3.5, 0] }), A(bar('b', W, D, 0, 4.52, W - 3.5, 0.05, 0.08, trim(), 0.6), { n: nb, step: [0, 3.5, 0] }));
    p.push(bars('b', W, D, -(W - 3.5) / 2, (W - 3.5) / k, k + 1, 3.62, 0.09, H - 3.9, 0.66, trim(T.CREAM)));
    p.push(A(cyl(0, 3.62, bw.zc, bw.R + 0.66, 0.9, A({}, rail, bw.arc(1.75), { seg: 28, cap: false })), { n: nb, step: [0, 3.5, 0] }));
    p.push(A(cyl(0, 4.52, bw.zc, bw.R + 0.7, 0.05, A(trim(), bw.arc(1.75), { ri: bw.R + 0.62, seg: 28 })), { n: nb, step: [0, 3.5, 0] }));
    for (let i = 0; i <= k; i++) { const x = -(W - 3.5) / 2 + i * (W - 3.5) / k; p.push(box(x, 3.62, bw.z(x) + 0.33, 0.09, H - 3.9, 0.66, trim(T.CREAM))); }
    /* the roof: membrane, the lift overrun, plant, stacks, the letters on a truss along the front (back from the bow, over the slab's own roof) */
    p.push(roofSkin(W, D - s, H, KP.rubber, T.GREY, 0, -s / 2), ...coping(W, D - s, H + 0.9, T.WHITE, 0, -s / 2).slice(1));
    p.push(cyl(0, H + 0.9, bw.zc, bw.R + 0.16, 0.1, A(trim(T.WHITE), bw.arc(0), { ri: bw.R - 0.05, seg: 28 })));
    p.push(box(-W / 4, H, -D / 4, 4.2, 2.8, 3.6, wallM(T.CREAM, K.plaster)), box(-W / 4, H + 2.8, -D / 4, 4.6, 0.2, 4.0, trim()), ...moved(svcDoor('f', 4.2, 3.6, 0, KP.doorP2), -W / 4, -D / 4).map(q => A(q, { p: [q.p[0], q.p[1] + H, q.p[2]] })));
    p.push(...plant(-W / 2 + 4, H, D / 4 - 1, true), ...plant(-W / 2 + 8, H, D / 4 - 1, true), ...plant(2, H, -D / 4, false), ...stack(4.5, H, -D / 4), ...stack(5.6, H, -D / 4), ...hatch(0, H, D / 4), duct(-W / 2 + 4, H + 0.5, D / 4 - 3, -W / 4, D / 4 - 3), ...aerial(-W / 4 + 1, H + 3.0, -D / 4, 4.5));
    const sw = Math.min(W * 0.5, 15), zt = D / 2 - s - 0.1;
    p.push({ s: 'quad', p: [-W / 2 + sw / 2 + 2, H + 0.9, zt], size: [sw, 3.4], key: KP.truss, kind: 'over', ds: true, uv: [1.75, 1.75], tint: T.STEEL });
    p.push({ s: 'quad', p: [-W / 2 + sw / 2 + 2, H + 1.2, zt + 0.06], size: [sw - 0.6, 2.8], text: 'HOTEL', ink: '#ff5a7a', glow: 0.9 });
    /* the fin's letters, the canopy's, the door's lamps and planters */
    const fx = -W / 2 + 5.25, fz = D / 2 + 1.0;
    p.push({ s: 'quad', p: [fx - 0.26, 7.7, fz], ry: 90, size: [1.6, 16], text: 'HOTEL', vert: true, ink: '#ffffff', glow: 0.8 }, { s: 'quad', p: [fx + 0.26, 7.7, fz], ry: 270, size: [1.6, 16], text: 'HOTEL', vert: true, ink: '#ffffff', glow: 0.8 });
    p.push({ s: 'quad', p: [lx, 3.06, D / 2 + 3.17], size: [3.2, 0.44], text: 'HOTEL', ink: '#ffffff', glow: 0.7 });
    p.push(...lamp('f', W, D, lx - 2.4, 2.0), ...lamp('f', W, D, lx + 2.4, 2.0), ...planter(lx - 3.6, D / 2 + 0.6, 1.2, 0.9), ...planter(lx + 3.6, D / 2 + 0.6, 1.2, 0.9));
    p.push({ s: 'quad', flat: true, p: [lx, 0.03, D / 2 + 1.7], size: [3.0, 3.2], key: KP.rubberB, tint: T.RED, gain: 1.6 });                                 // the door mat (a red carpet)
    /* the back: the service door, a vent bank, the pipes down the back corners */
    p.push(...svcDoor('b', W, D, W / 2 - 3, KP.doorP2), ...vent('b', W, D, W / 2 - 6, 1.2, 1.6, 1.0), ...vent('b', W, D, -W / 2 + 4, 1.2, 1.6, 1.0), ...pipe('b', W, D, W / 2 - 0.5, H, T.CREAM), ...pipe('b', W, D, -W / 2 + 0.5, H, T.CREAM));
    p.push(...acRow('l', W, D, -D / 2 + 3, 0, 1, 1.4, null), ...acRow('r', W, D, D / 2 - 3, 0, 1, 1.4, null));
    void body;
};
POLISH.surf = (p, W, D) => {
    p.push(...plinth(W, D, 0.5, K.planks, 0x9a7a54, 1.4));
    ['f', 'b'].forEach(s => p.push(bar(s, W, D, -W / 2 + 0.09, 0, 0.18, 4.0, 0.06, trim()), bar(s, W, D, W / 2 - 0.09, 0, 0.18, 4.0, 0.06, trim())));
    p.push(sign('f', W, D, 0, 4.66, 4.6, 0.98, 'SURF SHOP', { ink: '#2c4470' }, 0.335));
    p.push(...board('f', W, D, W / 2 - 1.9, 2.45, 1.1, 0.42, 'OPEN', T.RED, { glow: 0.5 }, 0.08));
    p.push(pane('l', W, D, 0, 1.3, 1.6, 1.3, A(glass(T.GLASS, K.gRes, 0.3), { uv: 'fit' }), 0.02), ...winTrim('l', W, D, 0, 1.3, 1.6, 1.3), pane('r', W, D, 0, 1.3, 1.6, 1.3, A(glass(T.GLASS, K.gRes, 0.3), { uv: 'fit' }), 0.02), ...winTrim('r', W, D, 0, 1.3, 1.6, 1.3));
    p.push(box(-W / 2 + 1.45, 1.7, D / 2 + 2.3, 2.3, 0.07, 0.07, { key: K.planks }), box(-W / 2 + 1.45, 0.25, D / 2 + 2.3, 2.3, 0.07, 0.3, { key: K.planks }));       // the board rack
    p.push(...svcDoor('b', W, D, 0, KP.doorW), ...ac('b', W, D, -W / 2 + 1.5, 2.2, wallM(T.AQUA, K.corr)), ...pipe('b', W, D, W / 2 - 0.3, 4.0, T.WHITE));
    const c = spot('b', W, D, W / 2 - 0.3, 0.55); p.push(cyl(c[0], 0, c[1], 0.42, 0.95, { key: K.planks, tint: 0x8a6a48, seg: 10 }));                                // the rain barrel under the pipe
    p.push(...stack(W / 4, 4.9, -D / 4, 0.9));
};
POLISH.icecream = (p, W, D, lx) => {
    const body = wallM(T.PINK);
    p.push(...plinth(W, D, 0.7, KP.tileC, T.MINT, 1.9));
    p.push(pilasters('f', W, D, Math.max(2, Math.round(W / 5.25)), 0.7, 5.6, wallM(T.CREAM, K.plaster)), ...['f', 'l', 'r'].map(s => dentils(s, W, D, 6.08, trim())));
    p.push(...winTrim('f', W, D, 0, 4.0, W - 1.75, 1.75), ...winTrim('l', W, D, 0, 4.0, D - 3.5, 1.75), ...winTrim('r', W, D, 0, 4.0, D - 3.5, 1.75));
    p.push(sign('f', W, D, 0, 6.36, Math.min(W - 2, 8), 0.56, 'ICE CREAM', { ink: '#ffffff' }, 0.31));
    p.push(...board('f', W, D, 0, 3.42, Math.min(W - 3, 6), 0.5, 'SUNDAES  SHAKES  CONES', T.HOT, { glow: 0.4 }, 0.1));
    p.push(...lamp('f', W, D, -W / 2 + 0.6, 2.9), ...lamp('f', W, D, W / 2 - 0.6, 2.9));
    p.push(...svcDoor('b', W, D, W / 2 - 2, KP.doorP), ...acRow('b', W, D, -W / 2 + 2, 2.2, 3, 4.1, body), ...vent('b', W, D, 0, 1.0, 1.4, 0.9), ...pipe('b', W, D, W / 2 - 0.4, 6.3, T.MINT), ...pipe('b', W, D, -W / 2 + 0.4, 6.3, T.MINT));
    p.push(pane('b', W, D, 0, 0.7, W + 2 * E, 2.3, mat(KP.wallTile, T.CREAM, 1.8), 0.008));                                                                       // the yard side's ground storey: white tile
};
POLISH.boatshop = (p, W, D) => {
    p.push(...plinth(W, D, 0.7, KP.bare, T.GREY, 1.5));
    'fb'.split('').forEach(s => p.push(bar(s, W, D, -W / 2 + 0.1, 0.7, 0.2, 4.0, 0.06, trim()), bar(s, W, D, W / 2 - 0.1, 0.7, 0.2, 4.0, 0.06, trim())));
    p.push(...board('f', W, D, 0, 5.25, Math.min(W - 3, 7), 1.0, 'BOAT REPAIR', T.WHITE, { ink: '#2c4470' }, 0.14));
    p.push(box(-W / 2 + 4.4, 4.2, D / 2 + 1.1, 0.22, 0.32, 2.2, mat(KP.metal, T.DARK, 1.3)), cyl(-W / 2 + 4.4, 3.0, D / 2 + 1.9, 0.03, 1.2, A(trim(T.DARK), { seg: 5, cap: false })), box(-W / 2 + 4.4, 2.8, D / 2 + 1.9, 0.22, 0.22, 0.1, trim(T.YELLOW)));   // the hoist beam, chain and hook
    p.push(pane('f', W, D, -W / 2 + 1.2, 1.2, 0.6, 0.6, { key: KP.hazard, uv: 'fit', kind: 'wall' }, 0.03), pane('f', W, D, -W / 2 + 7.6, 1.2, 0.6, 0.6, { key: KP.caution, uv: 'fit', kind: 'wall' }, 0.03));
    p.push(...winTrim('f', W, D, W / 2 - 3.5, 1.2, 3.5, 1.75, T.WHITE), ...lamp('f', W, D, -W / 2 + 4.4, 4.45));
    ['l', 'r'].forEach(s => p.push(pane(s, W, D, 0, 2.4, D - 5, 1.4, A(glass(T.GLASS, K.gFac, 0.3), { uv: [1.75, 1.4] }), 0.02), ...winTrim(s, W, D, 0, 2.4, D - 5, 1.4), ...vent(s, W, D, D / 2 - 1.5, 3.4, 1.2, 0.8)));
    p.push(...svcDoor('b', W, D, 0, KP.doorP2), ...pipe('f', W, D, W / 2 - 0.3, 5.0, T.WHITE), ...pipe('b', W, D, W / 2 - 0.3, 5.0, T.WHITE), ...ac('b', W, D, -W / 2 + 2, 2.4, wallM(T.TEAL, K.corr)));
    [-D / 4, 0, D / 4].forEach(z => p.push(cyl(0, 7.7, z, 0.4, 0.55, A(mat(KP.metal, T.STEEL, 1.5), { seg: 10, roof: true })), cyl(0, 8.25, z, 0.5, 0.25, A(trim(T.STEEL), { r2: 0.1, seg: 10, roof: true }))));   // the ridge ventilators
};
POLISH.cinema = (p, W, D, lx) => {
    const H = 14, fz = D / 2, fd = 8, AW = W, AD = D - fd, az = -fd / 2;
    /* the front: a marble base, fluting on the upper tiers, neon lines, the letters */
    p.push(pane('f', W, D, 0, 0, W + 2 * E, 0.9, mat(KP.marbleB, T.PINK, 1.7), 0.012), box(0, 0.9, fz + 0.06, W + 0.2, 0.1, 0.12, trim()));
    const t2 = W * 0.68, n2 = Math.max(3, Math.floor((t2 - 1.2) / 1.3) + 1);
    p.push(A(box(lx - (n2 - 1) * 0.65, 8.35, fz + 0.08, 0.26, 4.2, 0.16, trim()), { n: n2, step: [1.3, 0, 0] }));
    p.push(A(box(lx, 13.4, fz - 0.44, W * 0.4 - 0.6, 0.14, 0.1, A(trim(T.HOT), { glow: 0.8 })), { n: 3, step: [0, 1.0, 0] }));
    const bx = lx - W * 0.34 - 0.2;
    p.push({ s: 'quad', p: [bx - 0.51, 9.2, fz + 0.9], ry: 90, size: [2.3, 15.8], text: 'CINEMA', vert: true, ink: '#ffe27a', glow: 0.95 }, { s: 'quad', p: [bx + 0.51, 9.2, fz + 0.9], ry: 270, size: [2.3, 15.8], text: 'CINEMA', vert: true, ink: '#ffe27a', glow: 0.95 });
    p.push(box(lx, 3.05, fz + 5.45, 5.6, 1.2, 0.16, A(trim(T.WHITE), { glow: 0.45 })), { s: 'quad', p: [lx, 3.15, fz + 5.54], size: [5.2, 1.0], text: 'NOW SHOWING', ink: '#30343c' });
    p.push(A(box(0, 2.84, 0, 0.16, 0.14, 0.16, A(trim(T.CREAM), { glow: 1 })), { p: [lx, 2.84, fz], ring: { n: 15, r: 5.15, a0: 6, arc: 168 } }));                            // the chaser bulbs under the marquee
    [-1, 1].forEach(s => { const u = lx + s * (W * 0.34 + 1.9); p.push(bar('f', W, D, u, 0.78, 2.9, 0.12, 0.14, trim(T.LEMON)), bar('f', W, D, u, 5.3, 2.9, 0.12, 0.14, trim(T.LEMON)), bar('f', W, D, u - 1.39, 0.9, 0.12, 4.4, 0.14, trim(T.LEMON)), bar('f', W, D, u + 1.39, 0.9, 0.12, 4.4, 0.14, trim(T.LEMON))); });
    p.push(...board('f', W, D, lx + 3.4, 2.5, 1.9, 0.4, 'TICKETS', T.HOT, { glow: 0.5 }, 0.08), pane('f', W, D, lx + 3.4, 1.1, 1.3, 1.2, A(glass(T.GLASS, K.gSq, 0.5), { uv: 'fit' }), 0.02), bar('f', W, D, lx + 3.4, 1.0, 1.6, 0.08, 0.3, trim()));
    /* the auditorium: a tile base, pilasters, exits, plant on the roof */
    const mv = q => moved(q, 0, az);
    p.push(...mv(plinth(AW, AD, 1.0, KP.subwayB, T.CREAM, 1.8).slice(1)));
    ['l', 'r'].forEach(s => p.push(...mv([pilasters(s, AW, AD, Math.max(2, Math.round(AD / 5.25)), 1.0, H - 1.5, wallM(T.LEMON, K.plaster), 0.5, 0.12)]), ...mv(svcDoor(s, AW, AD, -AD / 4, KP.doorP2, T.HOT)), ...mv(board(s, AW, AD, -AD / 4, 2.95, 1.2, 0.34, 'EXIT', T.LEAF, { glow: 0.6 }, 0.06)), ...mv(pipe(s, AW, AD, AD / 2 - 0.5, H - 0.5, T.CREAM))));
    p.push(...mv(svcDoor('b', AW, AD, 0, KP.doorP2, T.HOT)), ...mv(acRow('b', AW, AD, -AW / 2 + 3, 0, 1, 2.6, wallM(T.CREAM, K.plaster))), ...mv(vent('b', AW, AD, AW / 2 - 3, 2.0, 2.0, 1.2)));
    p.push(roofSkin(AW, AD, H, KP.rubber, T.GREY, 0, az), ...coping(AW, AD, H, T.LEMON, 0, az), ...plant(-AW / 4, H, az - 1, true), ...plant(AW / 4, H, az - 1, true), duct(-AW / 4, H + 0.5, az + 1.2, AW / 4, az + 1.2), ...stack(0, H, az - AD / 2 + 2), ...hatch(AW / 2 - 2.5, H, az - AD / 2 + 2.5));
};
POLISH.lookout = (p) => {
    p.push(cyl(0, 0, 0, 3.95, 0.05, { key: KP.bare, tint: T.GREY, gain: 1.5, seg: 16 }));
    p.push(box(0, 0.1, 0, 0.56, 0.14, 0.56, A(trim(T.CREAM), { ring: { n: 8, r: 2.9 } })), box(0, 3.14, 0, 0.56, 0.16, 0.56, A(trim(T.CREAM), { ring: { n: 8, r: 2.9 } })));
    [0.95, 0.5].forEach(y => p.push(...ringRails(0, 0, 8, 2.9, 0, y, [0])));
    p.push(cyl(0, 0.1, 0, 1.15, 0.45, { key: K.planks, ri: 0.75, seg: 12 }), cyl(0, 0.1, 0, 0.75, 0.9, A(mat(KP.tileB, T.TEAL, 1.8), { seg: 12 })), dome(0, 1.0, 0, 0.6, 0.45, trim(T.LEAF)));
    p.push(box(0, 6.5, 0, 0.9, 0.04, 0.04, trim(T.DARK)), box(0, 6.5, 0, 0.04, 0.04, 0.9, trim(T.DARK)), box(0.3, 6.62, 0, 0.5, 0.22, 0.03, A(trim(T.RED), { ds: true })));
    p.push(A(box(0, 3.0, 0, 0.14, 0.14, 0.14, A(trim(T.CREAM), { glow: 1 })), { ring: { n: 8, r: 2.45, a0: 22.5 } }));
};
POLISH.market = (p, W, D, lx) => {
    p.push(box(0, 1.1, -D / 2 + 0.1, W + 0.1, 0.08, 0.34, trim()), box(-W / 2 + 0.1, 1.1, 0, 0.34, 0.08, D + 0.1, trim()), box(W / 2 - 0.1, 1.1, 0, 0.34, 0.08, D + 0.1, trim()));
    p.push(pane('b', W, D, 0, 0, W, 1.1, mat(KP.tileD, T.AQUA, 1.8), 0.11), pane('l', W, D, 0, 0, D, 1.1, mat(KP.tileD, T.AQUA, 1.8), 0.11), pane('r', W, D, 0, 0, D, 1.1, mat(KP.tileD, T.AQUA, 1.8), 0.11));
    p.push({ s: 'quad', p: [lx, 3.07, D / 2 + 0.22], size: [4.0, 0.76], text: 'MARKET', ink: '#ffffff', glow: 0.6 });
    /* bunting under the front beam, lamps hung from it */
    const nb = Math.max(4, Math.floor((W - 1) / 1.8));
    [T.RED, T.LEMON, T.AQUA].forEach((c, i) => p.push(A(box(-W / 2 + 0.6 + i * 0.6, 3.55, D / 2 - 0.1, 0.34, 0.4, 0.03, A(trim(c), { ds: true })), { n: nb, step: [1.8, 0, 0] })));
    const k = Math.round(W / 3.5);
    p.push(A(cyl(-W / 2 + 0.15 + (W - 0.3) / k / 2, 3.2, 0, 0.02, 0.8, A(trim(T.DARK), { seg: 4, cap: false })), { n: k, step: [(W - 0.3) / k, 0, 0] }), A(dome(-W / 2 + 0.15 + (W - 0.3) / k / 2, 3.0, 0, 0.2, 0.22, A(trim(T.CREAM), { glow: 0.9, seg: 8 })), { n: k, step: [(W - 0.3) / k, 0, 0] }));
    p.push(A(box(-W / 2 + 0.15, 3.8, 0, 0.2, 0.2, D - 0.2, trim()), { n: k + 1, step: [(W - 0.3) / k, 0, 0] }));                                              // the tie beams
    /* the stalls along the back wall: a plank counter, a striped valance, crates of fruit */
    const ns = Math.max(2, Math.floor((W - 2) / 4.2));
    for (let i = 0; i < ns; i++) { const x = -W / 2 + 1.75 + i * 7, z = -D / 2 + 1.75, c = [T.ORANGE, T.LEAF, T.RED, T.LEMON][i % 4];
        p.push(box(x, 0, z, 2.8, 0.95, 1.0, mat(K.planks, T.WHITE, 2.0)), ...awning(x, 2.3, z + 0.5, 3.0, 1.3, [T.CORAL, T.AQUA, T.LEMON][i % 3]), box(x - 0.7, 0.95, z, 0.9, 0.22, 0.7, mat(K.planks, 0xc8a070, 1.9)), box(x - 0.7, 1.1, z, 0.8, 0.14, 0.6, trim(c)), box(x + 0.6, 0.95, z, 0.9, 0.22, 0.7, mat(K.planks, 0xc8a070, 1.9)), box(x + 0.6, 1.1, z, 0.8, 0.14, 0.6, trim([T.RED, T.LEMON, T.ORANGE, T.LEAF][i % 4]))); }
    p.push({ s: 'quad', flat: true, p: [0, 0.03, 0], size: [W - 0.6, D - 0.6], key: KP.tileD, tint: T.CREAM, gain: 1.7 });                                         // the hall's tiled floor
};
POLISH.florist = (p, W, D, lx) => {
    const r = W / 2 - 0.1, cz = D / 2 - r, bd = D - r - 0.6, sz = -D / 2 + bd / 2;
    p.push(...florArc(a => cyl(0, 0, cz, r + 0.06, 0.7, A(mat(KP.tileC, T.LILAC, 1.9), Object.assign({ seg: 12, cap: false }, a)))), ...florArc(a => cyl(0, 0.7, cz, r + 0.12, 0.08, A(trim(), Object.assign({ seg: 12, ri: r - 0.05 }, a)))), ...florArc(a => cyl(0, 2.3, cz, r + 0.06, 0.08, A(trim(), Object.assign({ seg: 12, ri: r - 0.02 }, a)))));
    /* the inside (11-30): the tiled floor, the counter in the shed, six tubs of flowers round the glass */
    p.push(cyl(0, 0, cz, r - 0.04, 0.03, A(mat(KP.tileB, T.CREAM, 1.9), { seg: 24 })), box(0, 0, sz, W - 1.2, 0.03, bd - 0.2, mat(KP.tileB, T.CREAM, 1.9)));
    p.push(box(0, 0, sz - 0.6, 3.2, 0.95, 0.7, wallM(T.CREAM)), box(0, 0.95, sz - 0.6, 3.4, 0.07, 0.9, trim(T.LILAC)));
    [[T.PINK, 20], [T.LEMON, 55], [T.HOT, 125], [T.LILAC, 160], [T.PINK, -1], [T.LEMON, -2]].forEach(c => { const a = c[1] * Math.PI / 180, x = c[1] < 0 ? (c[1] === -1 ? 3.7 : -3.7) : Math.cos(a) * (r - 0.9), z = c[1] < 0 ? sz + 1.5 : cz + Math.sin(a) * (r - 0.9);
        p.push(cyl(x, 0.03, z, 0.45, 0.5, A(mat(KP.tileB, T.TERRA, 1.8), { seg: 10 })), dome(x, 0.53, z, 0.5, 0.4, trim(T.LEAF)), dome(x + 0.15, 0.81, z, 0.2, 0.2, trim(c[0])), dome(x - 0.2, 0.77, z + 0.1, 0.17, 0.17, trim(c[0]))); });
    [-15, 15, 45, 75, 105, 135, 165, 195].forEach(d => { const a = d * Math.PI / 180; p.push(box(Math.cos(a) * (r + 0.03), 0.78, cz + Math.sin(a) * (r + 0.03), 0.09, 3.0, 0.09, A(trim(), { ry: 90 - d }))); });                                               // the mullions
    p.push(...[-1, 1].map(s => box(lx + s * 1.0, 0, D / 2 + 0.06, 0.16, 2.4, 0.22, trim())), box(lx, 2.4, D / 2 + 0.06, 2.3, 0.16, 0.26, trim()));
    p.push(cyl(r * 0.78, 0, D / 2 + 0.5, 0.06, 3.0, A(trim(T.DARK), { seg: 6 })), box(r * 0.78 - 0.9, 2.9, D / 2 + 0.5, 1.9, 0.06, 0.06, trim(T.DARK)), box(r * 0.78 - 0.9, 2.1, D / 2 + 0.5, 1.9, 0.7, 0.06, trim(T.LILAC)),
        { s: 'quad', p: [r * 0.78 - 0.9, 2.16, D / 2 + 0.54], size: [1.75, 0.58], text: 'FLOWERS', ink: '#ffffff' }, { s: 'quad', p: [r * 0.78 - 0.9, 2.16, D / 2 + 0.46], ry: 180, size: [1.75, 0.58], text: 'FLOWERS', ink: '#ffffff' });
    [[T.PINK, 40], [T.LEMON, 140], [T.HOT, 320], [T.LILAC, 220]].forEach(c => { const a = c[1] * Math.PI / 180, x = Math.cos(a) * (r + 0.6), z = cz + Math.sin(a) * (r + 0.6);
        p.push(cyl(x, 0, z, 0.45, 0.5, A(mat(KP.tileB, T.TERRA, 1.8), { seg: 10 })), dome(x, 0.5, z, 0.5, 0.4, trim(T.LEAF)), dome(x + 0.15, 0.78, z, 0.2, 0.2, trim(c[0])), dome(x - 0.2, 0.74, z + 0.1, 0.17, 0.17, trim(c[0]))); });
    /* the greenhouse shed: glazing bars, a ridge cresting, the water butt */
    const nb = Math.max(3, Math.round(bd / 1.3));
    ['l', 'r'].forEach(s => p.push(...moved([bars(s, W - 1.0, bd, -bd / 2 + 0.05, (bd - 0.1) / nb, nb + 1, 0.7, 0.08, 2.3, 0.06, trim())], 0, sz)));
    p.push(box(0, 4.58, sz, 0.1, 0.14, bd + 0.3, trim()), ...moved(band(W - 1.0, bd, 2.95, 0.12, 0.08, trim()), 0, sz), ...moved(svcDoor('b', W - 1.0, bd, 0, KP.doorW), 0, sz));
    p.push(cyl(-W / 2 + 0.2, 0, sz, 0.4, 1.0, A(mat(KP.metal, T.TEAL, 1.6), { seg: 10 })), ...moved(pipe('l', W - 1.0, bd, 0, 3.0, T.WHITE), 0, sz));
};
POLISH.foodhall = (p, W, D, lx) => {
    p.push(...band(W, D, 0, 0.8, 0.05, mat(KP.tileB, T.TERRA, 1.8)), ...band(W, D, 3.2, 0.22, 0.05, wallM(T.SAND, K.plaster)));
    const col = (x0, z0, n, step, y, h, s) => A(box(x0, y, z0, s, h, s, trim(T.CREAM)), { n, step });
    const kx = Math.round(W / 3.5), kz = Math.round(D / 3.5);
    [[0, 0.35, 0.95], [5.5, 0.3, 1.0]].forEach(c => p.push(col(-W / 2, D / 2 + 0.2, kx + 1, [W / kx, 0, 0], c[0], c[1], c[2]), col(-W / 2, -D / 2 - 0.2, kx + 1, [W / kx, 0, 0], c[0], c[1], c[2]), col(-W / 2 - 0.2, -D / 2 + D / kz, kz - 1, [0, 0, D / kz], c[0], c[1], c[2]), col(W / 2 + 0.2, -D / 2 + D / kz, kz - 1, [0, 0, D / kz], c[0], c[1], c[2])));
    ['f', 'l', 'r', 'b'].forEach(s => p.push(dentils(s, W, D, 5.58, trim(T.CREAM))));
    p.push(box(lx, 4.9, D / 2 + 2.45, 5.6, 0.08, 0.1, trim(T.DARK)), { s: 'quad', p: [lx, 4.95, D / 2 + 2.5], size: [5.4, 1.1], text: 'FOOD HALL', ink: '#d9704a', glow: 0.6 }, { s: 'quad', p: [lx, 4.95, D / 2 + 2.48], ry: 180, size: [5.4, 1.1], text: 'FOOD HALL', ink: '#d9704a', glow: 0.3 });
    p.push(box(lx, 0, D / 2 + 0.77, 5.04, 0.9, 0.04, mat(KP.tileB, T.CREAM, 1.8)), ...lamp('f', W, D, lx - 1.7, 2.6).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] + 0.75] })), ...lamp('f', W, D, lx + 1.7, 2.6).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] + 0.75] })));
    [-1, 1].forEach(s => p.push(...board('f', W, D, s * (W / 2 - 5.4), 3.95, 4.4, 0.5, s < 0 ? 'GRILL  NOODLES  TACOS' : 'COFFEE  JUICE  SWEETS', T.TERRA, { glow: 0.35 }, 0.42)));
    /* the back: the kitchen door, AC units, the grease duct up the wall (the roof is a route: nothing stands on it) */
    p.push(...svcDoor('b', W, D, W / 2 - 3, KP.doorP2), ...acRow('b', W, D, -W / 2 + 3, 2.4, 3, 3.6, null), ...vent('b', W, D, 0, 1.2, 1.8, 1.0));
    const c = spot('b', W, D, W / 2 - 5.5, 0.32); p.push(box(c[0], 1.6, c[1], 0.55, 5.9, 0.55, mat(KP.metal, T.STEEL, 1.5)), cyl(c[0], 7.5, c[1], 0.45, 0.14, A(trim(T.STEEL), { seg: 8 })));
    p.push(...pipe('l', W, D, D / 2 - 0.5, 5.8, T.SAND), ...pipe('r', W, D, -D / 2 + 0.5, 5.8, T.SAND));
};
POLISH.security = (p, W, D, lx) => {
    const W1 = W + 0.5, D1 = D + 0.5, W0 = W - 0.5, D0 = D - 0.5;
    p.push(...plinth(W0, D0, 0.6, KP.strip, T.YELLOW, 1.6));
    p.push(...board('f', W1, D1, lx, 3.68, 4.4, 0.72, 'SECURITY', T.NAVY, {}, 0.08));
    const n = Math.floor((W - 3) / 3.5) + 1;
    ['f', 'b'].forEach(s => p.push(bars(s, W1, D1, -W / 2 + 2.6, 3.5, n, 4.5, 2.6, 0.1, 0.12, trim(T.DARK)), bars(s, W1, D1, -W / 2 + 2.6, 3.5, n, 5.2, 2.6, 0.08, 0.2, trim(T.DARK))));
    ['l', 'r'].forEach(s => p.push(pane(s, W1, D1, 0, 4.6, D - 3, 0.6, A(glass(T.GLASS, K.gSq, 0.5), { uv: [2.4, 0.6] }), 0.02), bar(s, W1, D1, 0, 4.5, D - 2.8, 0.1, 0.12, trim(T.DARK)), ...vent(s, W0, D0, 0, 1.6, 1.4, 0.9), ...acRow(s, W0, D0, D0 / 2 - 2, 0, 1, 1.9, null)));
    /* cameras under the oversail's front corners, floodlights on the cap, the keypad, the shutter's hazard jambs */
    [-1, 1].forEach(s => p.push(box(s * (W1 / 2 - 0.3), 3.2, D1 / 2 - 0.2, 0.08, 0.3, 0.08, trim(T.DARK)), box(s * (W1 / 2 - 0.3), 3.06, D1 / 2 - 0.05, 0.16, 0.14, 0.36, trim(T.WHITE)), box(s * (W1 / 2 - 1.2), 6.98, D1 / 2 + 0.1, 0.5, 0.3, 0.2, A(trim(T.CREAM), { glow: 0.9 }))));
    p.push(bar('f', W0, D0, lx + 1.35, 1.2, 0.2, 0.3, 0.06, trim(T.STEEL)), bar('f', W0, D0, lx + 1.35, 1.38, 0.06, 0.06, 0.02, A(trim(T.RED), { glow: 1 }), 0.06));
    [-2.2, 2.2].forEach(d => p.push(bar('f', W0, D0, W / 2 - 4.2 + d, 0, 0.16, 3.1, 0.06, mat(KP.strip, T.YELLOW, 1.7))));
    p.push(pane('f', W0, D0, W / 2 - 1.2, 1.5, 0.55, 0.55, { key: KP.hazard, uv: 'fit', kind: 'wall' }, 0.03));
    /* the back: a door, a ladder to the roof, pipes */
    p.push(...svcDoor('b', W0, D0, -W / 2 + 2.5, KP.doorP2, T.STEEL));
    const c = spot('b', W1, D1, W / 2 - 2, 0.1); p.push(cyl(c[0] - 0.25, 0.4, c[1], 0.03, 7.0, A(trim(T.STEEL), { seg: 5, cap: false })), cyl(c[0] + 0.25, 0.4, c[1], 0.03, 7.0, A(trim(T.STEEL), { seg: 5, cap: false })), A(box(c[0], 0.6, c[1], 0.5, 0.03, 0.03, trim(T.STEEL)), { n: 19, step: [0, 0.35, 0] }));
    p.push(...pipe('b', W1, D1, -W / 2 + 0.3, 6.4, T.DARK, 3.5), ...pipe('f', W1, D1, -W / 2 + 0.3, 6.4, T.DARK, 3.5));
    p.push(...aerial(W / 2 + 1.2, 9.0, -D / 2 + 1.4, 2.0));
};
POLISH.apartments = (p, W, D, lx) => {
    const H = 10.5, body = wallM(T.MINT);
    p.push(...plinth(W, D, 0.8, KP.subwayB, T.TEAL, 1.9));
    'fblr'.split('').forEach(s => [0.9, 4.4, 7.9].forEach(y => p.push(...winTrim(s, W, D, 0, y, aptWin(s, W, D, y), 1.75))));
    ['b', 'l'].forEach(s => { const len = flen(s, W, D), n = Math.max(1, Math.floor((len - 5) / 3.5)); [3.45, 6.95].forEach(y => p.push(...acRow(s, W, D, -(n - 1) * 1.75, 3.5, n, y, body))); });
    /* the balconies' posts and top rails, the door's hood and letter boxes */
    const bw = W - 5.2, kb = Math.max(2, Math.round(bw / 3.5));
    p.push(A(box(-1.75 - bw / 2 + 0.05, 3.56, D / 2 + 1.36, 0.08, 2.5, 0.08, trim()), { n: kb + 1, step: [(bw - 0.1) / kb, 0, 0] }), A(box(-1.75 - bw / 2 + 0.05, 7.06, D / 2 + 1.36, 0.08, 1.05, 0.08, trim()), { n: kb + 1, step: [(bw - 0.1) / kb, 0, 0] }));
    p.push(A(box(-1.75, 4.51, D / 2 + 1.36, bw, 0.06, 0.1, trim()), { n: 2, step: [0, 3.5, 0] }));
    p.push(...awning(lx, 2.45, D / 2 + 0.55, 2.4, 1.0, T.CORAL), ...lamp('f', W, D, lx + 1.3, 2.0), bar('f', W, D, lx - 1.6, 1.0, 1.0, 0.5, 0.14, mat(KP.metal, T.STEEL, 1.5)), ...board('f', W, D, lx - 1.6, 1.62, 1.0, 0.26, 'MAIL', T.NAVY, {}, 0.05));
    p.push(...pipe('b', W, D, W / 2 - 0.4, H, T.WHITE), ...pipe('b', W, D, -W / 2 + 0.4, H, T.WHITE), ...pipe('l', W, D, D / 2 - 0.4, H, T.WHITE), ...svcDoor('b', W, D, 0, KP.doorW));
    /* the roof: membrane, coping, the tank's ladder, a hatch, stacks, an aerial, plant */
    p.push(roofSkin(W, D, H, KP.under, T.GREY), ...coping(W, D, H + 0.6, T.CORAL), ...hatch(W / 4, H, -D / 4), ...stack(0, H, 0), ...stack(1.2, H, 0), ...stack(-W / 4, H, D / 4, 1.1), ...aerial(W / 4 + 2, H, D / 4, 3.2), ...plant(W / 4, H, D / 4 - 0.5, false));
    p.push(box(W / 2 - 1.75, H + 2.2, D / 2 + 0.3, 3.9, 0.22, 3.8, trim()), ...band(3.5, 3.4, 0, 0.8, 0.07, mat(KP.subwayB, T.TEAL, 1.9)).map(q => A(q, { p: [q.p[0] + W / 2 - 1.75, q.p[1], q.p[2] + D / 2 + 0.3] })));
};
POLISH.dock = (p, W, D, lx) => {
    const H = 7;
    p.push(...board('f', W, D, W / 2 - 6.5, 5.25, 9.5, 1.2, 'LOADING DOCK', T.NAVY, {}, 0.1));
    let bay = 0;
    for (let i = 0; i < 3; i++) { const u = -W / 2 + 4.4 + i * 5.25; if (Math.abs(u - lx) <= 3.2) continue; bay++;
        p.push(...board('f', W, D, u, 4.85, 0.9, 0.8, String(bay), T.YELLOW, { ink: '#20242c' }, 0.08), bar('f', W, D, u - 1.6, 0.35, 0.3, 0.6, 0.18, mat(KP.rubber, T.DARK, 1.2), 0.06), bar('f', W, D, u + 1.6, 0.35, 0.3, 0.6, 0.18, mat(KP.rubber, T.DARK, 1.2), 0.06),
            pane('f', W, D, u, 0.25, 3.6, 0.6, { key: KP.strip, tint: T.YELLOW, gain: 1.7, uv: [0.9, 0.6] }, 0.07), ...lamp('f', W, D, u, 4.3), bar('f', W, D, u - 1.9, 1.1, 0.14, 3.3, 0.08, trim(T.YELLOW)), bar('f', W, D, u + 1.9, 1.1, 0.14, 3.3, 0.08, trim(T.YELLOW))); }
    p.push(pane('f', W, D, -W / 2 + 1.2, 1.6, 0.6, 0.6, { key: KP.caution, uv: 'fit', kind: 'wall' }, 0.03));
    ['l', 'r'].forEach(s => p.push(...vent(s, W, D, -D / 4, 4.6, 1.8, 1.1), ...vent(s, W, D, D / 4, 4.6, 1.8, 1.1), pane(s, W, D, 0, 1.1, D - 2, 0.12, trim(T.YELLOW), 0.02), ...pipe(s, W, D, D / 2 - 0.4, H, T.NAVY), ...pipe(s, W, D, -D / 2 + 0.4, H, T.NAVY)));
    p.push(...svcDoor('r', W, D, D / 2 - 3, KP.doorP2, T.YELLOW), ...svcDoor('b', W, D, 0, KP.doorP2, T.YELLOW), ...acRow('b', W, D, -W / 2 + 3, 3.0, 2, 3.0, null));
    [-W / 4, W / 4].forEach(x => p.push(cyl(x, H, -D / 2 + 1.3, 0.36, 3.6, A(mat(KP.metal, T.STEEL, 1.5), { seg: 10, cap: false, roof: true })), cyl(x, H + 3.6, -D / 2 + 1.3, 0.5, 0.14, A(trim(T.DARK), { seg: 10, roof: true }))));
    p.push(A(box(-W / 2 + 2.2, 4.4, D / 2 + 1.4, 0.1, 0.12, 2.6, trim(T.YELLOW)), { n: 4, step: [4.95, 0, 0] }));
};
POLISH.booth = (p, W, D) => {
    p.push(...plinth(W, D, 0.6, KP.strip, T.YELLOW, 1.6));
    p.push({ s: 'quad', p: [0, 4.05, D / 2 + 0.5], size: [0.9, 1.1], text: 'P', ink: '#2c4470' });
    ['f', 'l', 'r'].forEach(s => p.push(sign(s, W, D, 0, 6.37, Math.min(flen(s, W, D) - 1, 5), 0.54, 'PARKING', {}, 0.15)));
    p.push(bar('f', W, D, 0, 0.93, W - 1.5, 0.08, 0.36, mat(KP.metal, T.STEEL, 1.5)), ...board('f', W, D, 0, 3.0, Math.min(W - 1, 3.4), 0.36, 'PAY HERE', T.WHITE, { ink: '#2c4470' }, 0.11));
    p.push(...ac('l', W, D, 0, 4.2, wallM(T.LEMON, K.plaster)), ...svcDoor('b', W, D, 0, KP.doorP, T.NAVY), ...pipe('b', W, D, W / 2 - 0.3, 6.3, T.NAVY), ...vent('r', W, D, 0, 4.2, 1.2, 0.8));
    [-1, 1].forEach(s => p.push(box(s * (W / 2 - 0.2), 6.98, D / 2 + 0.2, 0.4, 0.26, 0.2, A(trim(T.CREAM), { glow: 0.9 }))));
};
POLISH.arch = (p, half) => {
    p.push({ s: 'quad', p: [0, 6.0, 0.725], size: [2 * half - 4.8, 0.9], text: 'THE MALL', ink: '#ffffff', glow: 0.7 }, { s: 'quad', p: [0, 6.0, -0.725], ry: 180, size: [2 * half - 4.8, 0.9], text: 'THE MALL', ink: '#ffffff', glow: 0.7 });
    [-1, 1].forEach(s => {
        p.push(box(s * half, 0, 0, 2.74, 0.9, 2.74, mat(KP.marbleB, T.CREAM, 1.7)));
        [1, -1].forEach(f => p.push(box(s * half, 1.5, f * 1.23, 1.5, 5.2, 0.06, wallM(T.CREAM, K.plaster)), box(s * half, 2.4, f * 1.27, 0.8, 3.0, 0.04, trim(f > 0 ? T.AQUA : T.LEMON)), box(s * half, 5.4, f * 1.29, 1.0, 0.08, 0.1, trim(T.DARK))));
        p.push(box(s * (half - 1.35), 4.4, 0, 0.3, 0.5, 0.3, A(trim(T.CREAM), { glow: 0.95 })), box(s * (half - 1.28), 4.9, 0, 0.16, 0.1, 0.16, trim(T.DARK)));
        p.push(A(box(s * half - 1.2, 7.92, 1.3, 0.26, 0.22, 0.14, trim()), { n: 5, step: [0.6, 0, 0] }), A(box(s * half - 1.2, 7.92, -1.3, 0.26, 0.22, 0.14, trim()), { n: 5, step: [0.6, 0, 0] }));
    });
};
POLISH.bandstand = (p) => {
    p.push(cyl(0, 0, 0, 4.8, 0.05, { key: KP.bare, tint: T.GREY, gain: 1.5, seg: 8 }));
    p.push(box(0, 0.12, 0, 0.6, 0.16, 0.6, A(trim(T.CREAM), { ring: { n: 8, r: 3.7, a0: 22.5 } })), box(0, 3.42, 0, 0.6, 0.18, 0.6, A(trim(T.CREAM), { ring: { n: 8, r: 3.7, a0: 22.5 } })));
    [1.0, 0.55].forEach(y => p.push(...ringRails(0, 0, 8, 3.7, 22.5, y, [1])));
    p.push(A(box(0, 3.3, 0, 0.14, 0.14, 0.14, A(trim(T.CREAM), { glow: 1 })), { ring: { n: 16, r: 3.2 } }));
    p.push(dome(0, 8.0, 0, 0.26, 0.3, trim(T.LEMON)), cyl(0, 4.1, 0, 4.12, 0.14, A(trim(T.CREAM), { ri: 3.9, seg: 16, roof: true })));
    p.push(box(0, 0, 4.55, 2.6, 0.08, 0.5, { key: K.marble }));
};
POLISH.mall = (p, W, D, lx) => {
    const H = 10.5, arm = 8.4, cw = (W - arm) / 2, cd = (D - arm) / 2, vh = 9.0, pz = D / 2 + 0.9;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => {
        const x = c[0] * (arm / 2 + cw / 2), z = c[1] * (arm / 2 + cd / 2), mv = q => moved(q, x, z), body = wallM(c[0] * c[1] > 0 ? T.SAND : T.CREAM);
        const outS = (c[1] > 0 ? 'f' : 'b'), outX = (c[0] > 0 ? 'r' : 'l');
        [outS, outX].forEach(s => { const len = flen(s, cw, cd);
            p.push(...mv([pane(s, cw, cd, 0, 0, len + 2 * E, 0.6, mat(KP.marbleB, T.TERRA, 1.7), 0.035), bar(s, cw, cd, 0, 4.45, len + 0.2, 0.28, 0.12, trim()), pilasters(s, cw, cd, Math.max(2, Math.round(len / 5.25)), 0.6, H - 0.6, wallM(T.CREAM, K.plaster), 0.5, 0.09)]));
            p.push(...mv(winTrim(s, cw, cd, 0, 5.3, len - 1.75, 3.5)), ...mv([dentils(s, cw, cd, H - 0.26, trim())])); });
        p.push(...mv(pipe(outX, cw, cd, c[1] > 0 ? -cd / 2 + 0.4 : cd / 2 - 0.4, H, T.CREAM)));
        if (c[1] < 0) p.push(...mv(acRow('b', cw, cd, -cw / 2 + 2.5, 2.6, Math.max(1, Math.floor((cw - 4) / 2.6)), 4.0, body)));
        /* a lantern on each hip */
        p.push(box(x, H + 2.6, z, 1.3, 0.9, 1.3, A(wallM(T.CREAM, K.plaster), { roof: true })), roof('pyramid', x, H + 3.5, z, 1.3, 0.9, 1.3, A(mat(KP.tileB, T.TERRA, 1.8), { over: 0.3, roof: true })), ...allFaces(1.3, 1.3, H + 2.75, 0.6, { key: KP.grillB, uv: 'fit', tint: T.GREY, kind: 'wall', roof: true }, 0.01).map(q => A(q, { p: [q.p[0] + x, q.p[1], q.p[2] + z], size: [0.9, 0.6] })));
    });
    /* the plaza side: shop names over the awnings */
    p.push(...moved(board('f', cw, cd, 0, 4.78, Math.min(cw - 2, 5), 0.48, 'SHOPS', T.CORAL, { glow: 0.4 }, 0.14), -(arm / 2 + cw / 2), arm / 2 + cd / 2), ...moved(board('f', cw, cd, 0, 4.78, Math.min(cw - 2, 5), 0.48, 'CAFE', T.CORAL, { glow: 0.4 }, 0.14), arm / 2 + cw / 2, arm / 2 + cd / 2));
    p.push({ s: 'quad', p: [0, 9.56, pz + 0.82], size: [arm - 3.0, 0.88], text: 'THE MALL', ink: '#ffffff', glow: 0.8 });
    [-1, 1].forEach(s => p.push(box(s * (arm / 2 + 0.3), 0, pz, 1.56, 0.9, 1.86, mat(KP.marbleB, T.CREAM, 1.7)), box(s * (arm / 2 + 0.3), 2.0, pz + 0.92, 0.9, 5.6, 0.05, wallM(T.CREAM, K.plaster)), box(s * (arm / 2 + 0.3), 6.0, pz + 1.06, 0.3, 0.5, 0.3, A(trim(T.CREAM), { glow: 0.95 }))));
    /* the vault's glass ends: mullions and a transom */
    [['b', arm, D], ['l', W, arm], ['r', W, arm]].forEach(c => p.push(bars(c[0], c[1], c[2], -arm / 2 + 0.06, (arm - 0.12) / 4, 5, 0, 0.14, vh, 0.1, trim()), bar(c[0], c[1], c[2], 0, 3.3, arm, 0.14, 0.1, trim()), bar(c[0], c[1], c[2], 0, vh - 0.2, arm + 0.2, 0.3, 0.14, trim())));
    p.push(bar('f', arm, D, -arm / 2 + 0.07, 0, 0.14, vh, 0.1, trim()), bar('f', arm, D, arm / 2 - 0.07, 0, 0.14, vh, 0.1, trim()), bar('f', arm, D, 0, 3.3, arm, 0.14, 0.1, trim()));
    p.push(A(box(0, vh + 3.3, 0, 0.3, 0.5, 0.2, A(trim(), { roof: true })), { ring: { n: 12, r: 5.75 } }));                                                     // brackets round the drum
};
POLISH.juice = (p, W, D) => {
    const r = Math.min(D / 2 - 0.05, 5.2), top = 3.4 + r * 0.92, WD = D - 1.2;
    p.push(...moved(plinth(W, WD, 0.5, KP.tileC, T.ORANGE, 1.9), 0, -0.6), cyl(0, 0, 0, r + 0.05, 0.5, A(mat(KP.tileC, T.ORANGE, 1.9), { seg: 24, cap: false })));
    p.push(box(0, 2.76, r + 1.06, 3.8, 0.66, 0.08, trim()), { s: 'quad', p: [0, 2.8, r + 1.11], size: [3.5, 0.58], text: 'JUICE', ink: '#ff8a1c' });
    p.push(cyl(-1.3, top - 1.0, 0.8, 0.26, 3.4, A(trim(), { seg: 10 })), A(cyl(-1.3, top - 0.3, 0.8, 0.275, 0.28, A(trim(T.RED), { seg: 10, cap: false })), { n: 4, step: [0, 0.62, 0] }));        // the straw
    p.push(box(-0.9, top + 0.75, 0, 1.6, 0.1, 0.8, A(trim(T.LEAF), { ry: -25, under: true })));
    p.push(roofSkin(W, WD, 3.3, KP.under, T.GREY, 0, -0.6), ...plant(-W / 2 + 2, 3.3, -D / 2 + 1.6, false), ...plant(W / 2 - 2, 3.3, -D / 2 + 1.6, false), ...stack(-W / 2 + 4, 3.3, -D / 2 + 1.4), ...stack(W / 2 - 4, 3.3, -D / 2 + 1.4));
    p.push(...moved([...svcDoor('b', W, WD, W / 2 - 2, KP.doorP, T.ORANGE), ...ac('b', W, WD, -W / 2 + 2, 1.9, wallM(T.CREAM)), ...pipe('b', W, WD, 0, 3.3, T.ORANGE), ...lamp('f', W, WD, -W / 2 + 0.5, 2.3), ...lamp('f', W, WD, W / 2 - 0.5, 2.3)], 0, -0.6));
    p.push(bar('f', 4.4, 1.4, 0, 0.9, 4.6, 0.07, 0.3, { key: K.marble }, r - 0.5));
};
POLISH.carport = (p, len) => {
    const k = Math.round(len / 3.5);
    p.push(A(box(-len / 2 + 0.4, 2.42, 2.3, 0.12, 0.2, 4.6, trim(T.NAVY)), { n: k + 1, step: [(len - 0.8) / k, 0, 0] }), box(0, 3.8, 5.2, len, 0.16, 0.08, trim()), box(0, 2.56, -1.4, len, 0.14, 0.14, trim()));
    p.push(A(box(-len / 2 + 0.4 + (len - 0.8) / k / 2, 2.36, 2.0, 1.2, 0.06, 0.16, A(trim(T.CREAM), { glow: 0.9 })), { n: k, step: [(len - 0.8) / k, 0, 0] }));
    p.push(A(box(-len / 2 + 0.4, 0, 0, 0.4, 0.5, 0.4, mat(KP.strip, T.YELLOW, 1.6)), { n: k + 1, step: [(len - 0.8) / k, 0, 0] }), cyl(len / 2 - 0.4, 0, -1.4, 0.05, 2.56, A(trim(T.STEEL), { seg: 6, cap: false })));
};
POLISH.harbour = (p, W, D) => {
    const H = 7, tx = W / 2 - 1.75, tz = D / 2 - 1.2;
    p.push(...band(W, D, 0, 0.9, 0.075, mat(KP.subwayB, T.NAVY, 2.0)), ...band(W, D, 3.5, 0.16, 0.08, trim(T.NAVY)));
    p.push(...winTrim('f', W, D, -1.75, 1.0, W - 5.25, 1.75, T.NAVY), ...winTrim('f', W, D, -1.75, 4.4, W - 5.25, 1.75, T.NAVY), ...winTrim('b', W, D, 0, 4.4, W - 3.5, 1.75, T.NAVY));
    p.push(sign('f', W, D, -1.75, 3.0, Math.min(W - 5.5, 3.4), 0.42, 'HARBOUR MASTER', { ink: '#2c4470' }, 0.02));
    p.push(...band(3.3, 3.3, 7.4, 0.3, 0.06, trim(T.NAVY)).map(q => A(q, { p: [q.p[0] + tx, q.p[1], q.p[2] + tz] })), ...band(3.3, 3.3, 10.4, 0.3, 0.06, trim(T.RED)).map(q => A(q, { p: [q.p[0] + tx, q.p[1], q.p[2] + tz] })));
    [4.4, 8.2, 11.0].forEach(y => p.push({ s: 'quad', p: [tx, y, tz + 1.65 + E + 0.02], size: [0.7, 1.2], key: K.gSq, tint: T.GLASS, glow: 0.4, gain: 2.2, uv: 'fit' }));
    p.push(...band(4.1, 4.1, 13.65, 0.06, 0.05, trim()).map(q => A(q, { p: [q.p[0] + tx, q.p[1], q.p[2] + tz] })), cyl(0, 12.75, 0, 0.04, 0.95, A(trim(), { seg: 5, cap: false, p: [tx, 12.75, tz], ring: { n: 4, r: 2.9, a0: 45 } })));
    p.push(box(tx, 2.45, D / 2 + 0.75, 1.8, 0.12, 0.7, A(trim(T.NAVY), { under: true })), ...lamp('f', W, D, tx + 1.0, 1.9).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] + 0.45] })));
    p.push(box(tx, 17.6, tz, 1.6, 0.04, 0.04, trim()), box(tx - 0.6, 17.0, tz, 0.5, 0.5, 0.03, A(trim(T.LEMON), { ds: true })), box(tx + 0.6, 17.0, tz, 0.5, 0.5, 0.03, A(trim(T.HOT), { ds: true })));
    p.push(box(-W / 4, H + 0.6, -D / 5, 0.8, 1.9, 0.8, A(wallM(T.WHITE, K.plaster), { roof: true })), box(-W / 4, H + 2.5, -D / 5, 1.0, 0.14, 1.0, A(trim(T.NAVY), { roof: true })));
    p.push(...pipe('l', W, D, D / 2 - 0.3, H, T.NAVY), ...pipe('b', W, D, W / 2 - 0.3, H, T.NAVY), ...ac('b', W, D, -W / 2 + 1.5, 1.6, wallM(T.WHITE, K.plaster)), ...svcDoor('l', W, D, -1, KP.doorW));
};
POLISH.bait = (p) => { p.push(...board('f', 4.2, 4.2, 0.4, 3.0, 2.2, 0.55, 'BAIT', T.WHITE, { ink: '#2c4470' }, 0.5), ...plinth(4.2, 4.2, 0.4, K.planks, 0x8a6a48, 1.4), ...pipe('l', 4.2, 4.2, 1.8, 2.6, T.WHITE), ...stack(1.2, 3.3, -0.8, 0.6)); };
POLISH.lifeguard = (p) => { const y0 = 1.3; p.push({ s: 'quad', p: [0, y0 + 0.3, 1.03], size: [2.8, 0.42], text: 'LIFEGUARD', ink: '#ffffff', bg: '#e8483c' }, box(1.2, y0 + 2.0, 1.1, 0.5, 0.5, 0.08, trim(T.RED)), box(1.2, y0 + 2.12, 1.15, 0.26, 0.26, 0.04, trim()), ...aerial(-1.6, y0 + 2.46, -1.6, 1.6)); };
POLISH.pavilion = (p) => {
    p.push(box(0, 0.17, 0, 0.62, 0.16, 0.62, A(trim(T.CREAM), { ring: { n: 8, r: 6.0, a0: 22.5 } })), box(0, 3.82, 0, 0.62, 0.18, 0.62, A(trim(T.CREAM), { ring: { n: 8, r: 6.0, a0: 22.5 } })));
    [1.0, 0.55].forEach(y => p.push(...ringRails(0, 0, 8, 6.0, 22.5, y, [3, 7])));
    p.push(A(box(0, 3.7, 0, 0.14, 0.14, 0.14, A(trim(T.CREAM), { glow: 1 })), { ring: { n: 24, r: 5.4 } }), cyl(0, 1.0, 0, 1.45, 0.08, { key: K.marble, seg: 8 }));
};
Object.keys(POLISH).forEach(name => { const base = B[name]; B[name] = (...a) => { const p = base(...a); try { POLISH[name](p, ...a); } catch (e) { console.warn('[bayside] polish failed', name, e); } return lettered(p); }; });

/* ── the plan: the cinema and the mall face WEST ── */
const WEST = { 'P10-08-B1': { x: 2, y: 5, ox: 1, oy: 5, side: 'W' }, 'P10-10-B1': { x: 2, y: 5, ox: 1, oy: 5, side: 'W' } };
/* the ways out onto the boardwalk: pavement through the yard and the edge band of the four east plots (plot cells x, rows y0..y1) */
const WAYS = { 'P11-08': [9, 11, 5, 6], 'P11-09': [9, 11, 9, 10], 'P11-10': [9, 11, 9, 10], 'P11-11': [9, 11, 3, 6] };
/* ── MIAMI (2026-11-15, mondo 12:19: "I want each district to be based off of a major city ... bayside could be Miami"; his "Build it as drawn"
   on the real-cities plan, 12:32; /mnt/project-files/disaster-city-real-cities/plan.html, section d-b) ──
   A third layer over the buildings as they stand (nothing is taken away; every building keeps its name, use, doors and roof routes): the
   deco kit (white rounded corner pylons, window eyebrows, racing stripes, a tall sign fin with a lit stripe), the hotel's three-step front
   with portholes, the cinema's bulbs, the lookout's candy stripes. The fins stand proud of the fronts, so a walked roof stays clear. No new
   lights: `glow` only. The lifeguard towers, the yachts, the palms and the flamingos are in miamiStreet(). */
const DECO = {
    /* a white pylon rounding a front corner */
    corner: (p, W, D, H, sides) => (sides || [-1, 1]).forEach(s => p.push(cyl(s * (W / 2 - 0.45), 0, D / 2 - 0.45, 0.8, H, A(trim(0xf8f6f0), { seg: 12 })))),
    /* three racing stripes across the front, under the parapet (or at `y`) */
    stripes: (p, W, D, y, tint, w) => p.push(A(box(0, y, D / 2 + E + 0.04, w || (W - 1.8), 0.1, 0.06, trim(tint)), { n: 3, step: [0, 0.22, 0] })),
    /* an eyebrow over a window row */
    brow: (p, W, D, y, w) => p.push(box(0, y, D / 2 + 0.36, w || (W - 2.4), 0.12, 0.62, A(trim(), { under: true }))),
    /* the sign fin: a white blade from `y0` to `y1`, a lit stripe down its edge, a cap */
    fin: (p, x, D, y0, y1, tint) => p.push(box(x, y0, D / 2 + 0.75, 0.4, y1 - y0, 1.4, trim()), box(x, y0 + 0.4, D / 2 + 1.47, 0.46, y1 - y0 - 0.8, 0.12, { tint, glow: 0.7 }), box(x, y1, D / 2 + 0.75, 0.7, 0.16, 1.7, trim(tint))),
    /* a porthole on a front at depth z: a white ring and dark glass, built from three boxes each (the arch parts turn about y only) */
    port: (p, x, y, z, r) => { [[2, 1.1], [1.1, 2], [1.6, 1.6]].forEach(k => p.push(box(x, y - r * k[1] / 2, z, r * k[0], r * k[1], 0.06, trim()), box(x, y - r * k[1] * 0.39, z + 0.04, r * k[0] * 0.78, r * k[1] * 0.78, 0.05, { tint: 0x35506e, glow: 0.25 }))); },
};
const MIAMI = {
    /* the Waterfront hotel: a three-step white front over the doors, the neon fin up its middle, portholes down both shoulders, a rounded left corner */
    hotel: (p, W, D, lx) => { const H = HOTEL_H, z = D / 2, nf = Math.round(H / 3.5), bw = hotelBow(W, D);
        /* (THE SKYLINE, 11-23: the front bows out behind the steps, so each step reaches 1 m further back into the slab) */
        p.push(box(lx, 3.6, z - 0.2, 10.5, H - 1.6, 1.6, trim(0xf8f6f0)), box(lx, 3.6, z + 0.25, 7.0, H + 1.2, 1.9, trim(0xf8f6f0)), box(lx, 3.6, z + 0.8, 3.6, H + 4.0, 2.1, trim(0xf8f6f0)));
        p.push(box(lx, H + 2.0, z + 0.3, 11.0, 0.2, 0.9, trim(T.MINT)), box(lx, H + 4.8, z + 0.75, 7.5, 0.2, 1.2, trim(T.MINT)), box(lx, H + 7.6, z + 1.3, 4.1, 0.2, 1.4, trim(T.MINT)));
        p.push(box(lx, 5.0, z + 1.95, 0.9, H + 5.0, 0.22, { tint: T.HOT, glow: 0.75 }), box(lx, H + 10.0, z + 1.9, 1.3, 0.2, 0.5, trim()));          // the neon fin
        for (let f = 1; f < nf; f++) [-1, 1].forEach(s => DECO.port(p, lx + s * 2.65, 3.5 * f + 1.9, z + 1.22, 0.42));
        for (let f = 1; f < nf; f += 2) [-1, 1].forEach(s => p.push(A(box(lx + s * 4.5, 3.5 * f + 1.3, z + 0.62, 1.4, 0.09, 0.05, trim(T.MINT)), { n: 3, step: [0, 0.2, 0] })));
        /* the rounded left corner: the ground storey's at the front line, the slab's where the bow meets the end */
        p.push(cyl(-(W / 2 - 0.45), 0, D / 2 - 0.45, 0.8, 3.5, A(trim(0xf8f6f0), { seg: 12 })), cyl(-(W / 2 - 0.45), 3.5, D / 2 - bw.s + 0.05, 0.8, H - 3.5, A(trim(0xf8f6f0), { seg: 12 })));
    },
    /* the cinema: bulbs round the marquee (top and bottom rims), racing stripes down both flanks */
    cinema: (p, W, D, lx) => { const fz = D / 2, bulb = { tint: 0xfff2b0, glow: 1 };
        p.push(A(dome(lx, 4.38, fz, 0.16, 0.16, A({ seg: 6 }, bulb)), { ring: { n: 19, r: 5.5, a0: 0, arc: 180 } }), A(box(lx, 2.76, fz, 0.18, 0.16, 0.18, bulb), { ring: { n: 19, r: 5.5, a0: 0, arc: 180 } }));
        ['l', 'r'].forEach(s => [0, 1, 2].forEach(i => p.push(pane(s, W, D, 0, 6.2 + i * 0.3, D - 2, 0.12, trim(T.HOT), 0.04))));
        DECO.corner(p, W, D, 8, [-1, 1]);
    },
    icecream: (p, W, D) => { DECO.fin(p, -W / 2 + 1.3, D, 3.4, 11.0, T.MINT); DECO.corner(p, W, D, 6.98, [-1]); },
    apartments: (p, W, D, lx) => { [3.3, 6.8].forEach(y => DECO.brow(p, W, D, y)); DECO.stripes(p, W, D, 9.75, T.HOT); DECO.fin(p, W / 2 - 1.5, D, 2.9, 13.6, T.HOT); DECO.corner(p, W, D, 10.5); },
    foodhall: (p, W, D, lx) => { DECO.fin(p, lx + (lx > 0 ? -3.2 : 3.2), D, 3.2, 10.6, T.AQUA); },
    boatshop: (p, W, D, lx) => { p.push(...awning(lx, 2.75, D / 2 + 0.9, 3.4, 1.8, T.AQUA)); },
    /* the Marina lookout: candy stripes up every post, a red and white fascia */
    lookout: (p) => { [0.35, 1.15, 1.95, 2.75].forEach(y => p.push(cyl(0, y, 0, 0.215, 0.4, A(trim(T.RED), { seg: 8, cap: false, ring: { n: 8, r: 2.9 } }))));
        p.push(A(box(0, 3.42, 0, 0.5, 0.26, 0.06, trim(T.RED)), { ring: { n: 16, r: 3.27 } })); },
};
Object.keys(MIAMI).forEach(name => { const base = B[name]; B[name] = (...a) => { const p = base(...a); try { MIAMI[name](p, ...a); } catch (e) { console.warn('[bayside] miami failed', name, e); } return p; }; });

/* a painted lifeguard tower (the beach's row: each its own colour): a plank hut on stilts, a white pyramid roof, a shutter, a rail, steps, a flag */
B.tower = (tint, flag) => {
    const p = [], y0 = 1.5;
    [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(c => p.push(cyl(c[0], 0, c[1], 0.1, y0, A(trim(), { seg: 6, cap: false }))));
    p.push(box(0, y0, 0, 3.3, 0.14, 3.3, A(mat(K.planks, T.WHITE, 2.0), { under: true })), box(0, y0 + 0.14, -0.3, 2.4, 2.0, 2.1, A(wallM(tint), { top: false })));
    p.push(roof('pyramid', 0, y0 + 2.14, -0.3, 2.4, 1.1, 2.1, A(wallM(T.WHITE, K.corr), { over: 0.55 })), ...band(2.4, 2.1, y0 + 1.94, 0.2, 0.06, trim()).map(q => A(q, { p: [q.p[0], q.p[1], q.p[2] - 0.3] })));
    p.push(box(0, y0 + 0.8, 0.77, 1.5, 0.85, 0.05, { tint: 0x35506e, glow: 0.2 }), box(0, y0 + 1.65, 1.0, 1.7, 0.06, 0.5, A(trim(), { under: true })));                 // the shutter, propped open
    p.push(A(box(0, y0 + 0.55, 1.6, 3.3, 0.06, 0.06, trim()), { n: 2, step: [0, 0.45, 0] }), box(-1.62, y0 + 0.14, 1.6, 0.07, 0.95, 0.07, trim()), box(1.62, y0 + 0.14, 1.6, 0.07, 0.95, 0.07, trim()));
    p.push(A(box(-2.0, 1.0, 0.9, 0.7, 0.1, 1.1, mat(K.planks, T.WHITE, 2.0)), { n: 3, step: [-0.55, -0.42, 0] }));                                           // three steps down to the sand
    p.push(cyl(1.0, y0 + 2.5, -1.1, 0.04, 2.6, A(trim(), { seg: 6 })), box(1.5, y0 + 4.5, -1.1, 0.95, 0.55, 0.04, { key: 'mark:flag:dc', tint: 0xffffff, ds: true }));   // the city's flag (mondo 11-23: the beach is in the city, no yellow / blue flags; it waves: THE ZONE FLAGS)
    return p;
};
/* a white motor yacht, its waterline at the row's y: a pointed hull, a navy boot stripe, a cabin with a band of dark glass, a flybridge, a mast */
B.yacht = (L) => {
    const p = [], hull = [[-1.7, -L / 2], [1.7, -L / 2], [1.8, L / 5], [0, L / 2], [-1.8, L / 5]];
    p.push({ s: 'poly', p: [0, -0.7, 0], pts: hull, h: 1.9, tint: T.WHITE }, { s: 'poly', p: [0, 0.1, 0], pts: hull.map(q => [q[0] * 1.02, q[1] * 1.01]), h: 0.16, tint: T.NAVY, top: false });
    p.push(box(0, 1.2, -L / 9, 2.5, 1.1, L * 0.42, trim()), box(0, 1.6, -L / 9, 2.56, 0.42, L * 0.38, { tint: 0x24384e, glow: 0.15, top: false }), box(0, 2.3, -L / 9, 2.7, 0.1, L * 0.46, A(trim(), { under: true })));
    p.push(box(0, 2.4, -L / 6, 1.8, 0.55, L * 0.2, trim()), cyl(0, 2.95, -L / 6, 0.04, 1.9, A(trim(T.STEEL), { seg: 6 })), box(0.3, 4.4, -L / 6, 0.55, 0.32, 0.03, A(trim(T.HOT), { ds: true })));
    p.push(A(box(-1.55, 1.2, L / 4, 0.04, 0.5, 0.04, trim(T.STEEL)), { n: 2, step: [3.1, 0, 0] }), box(0, 1.68, L / 3.4, 2.2, 0.04, 0.04, trim(T.STEEL)));     // the bow rail
    return p;
};
/* THE MIAMI STREET: the lifeguard towers, the yachts at the mole, tall palms in sand beds (the promenade, the palm court at the mall arch),
   flamingos by the hotel's doors, lobster traps on the boardwalk */
function miamiStreet(ctx, push, ghost) {
    const { lateRows, features, props, take, free, gc, gx, r3, N, paintCell } = ctx, out = { towers: 0, yachts: 0, palms: 0 };
    [[114, T.AQUA, T.HOT], [118.5, T.LEMON, T.RED], [135, T.PINK, T.AQUA]].forEach(   /* (THE SKATE PARK, 2026-11-16: the towers at rows 112 and 107 stood on the park's bank and pad; now 114 and 135) */ (t, i) => { const x = gc(150), z = gx(t[0]); push('bay-tower' + (i + 1), x, z, 270, B.tower(t[1], t[2]), SHELF); ghost(x, z, 3.0, 3.4); out.towers++; });   // (on the sand: see the lifeguard station in beach())
    /* the yachts: afloat (the sea's own level, whatever level the plot beside it stands at) */
    const lv = (ctx.lvOf && ctx.plotOf['P11-08']) ? ctx.lvOf(ctx.plotOf['P11-08']) * ctx.LEVELS.M : 0;
    [[157.4, 100.2, 0, 12], [157.4, 103.6, 180, 10], [162.8, 101.5, 0, 13]].forEach((y, i) => { push('bay-yacht' + (i + 1), gx(y[0]), gx(y[1]), y[2], B.yacht(y[3])); lateRows[lateRows.length - 1].y = r3(SEA_Y - lv); out.yachts++; });
    /* tall palms, each in its own sand bed, on the middle of its square (a tree blocks) */
    const palm = (cx, cy, h) => { paintCell(cx, cy, 'desert'); take(cx, cy); features.push({ k: 'tree', x: gc(cx), z: gc(cy), kind: 'palm', h }); out.palms++; };
    /* MALL, ROAD, BEACH (2026-11-20, mondo, a picture with the strip between the coast road and the beach circled: "this whole strip of buildings, I want gone.
       It's blocking the view from the beach and vice versa ... I could see some shorter palm trees lined up in the median of the road. It's supposed to be
       mall, then road, then beach, Not a whole row of buildings and tall trees blocking the ocean view"): along BAYSIDE (rows 96+) the promenade's tall
       palms are gone; short palms (3.2 to 3.6 m, the tall ones are 7 to 9) stand down the middle line of the coast road, one every three squares, clear of the
       crossings. North of the mole (Entertainment's rows, the Shore's back under its sea wall) the tall palms stay. */
    for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (q.key === 'palm_tree' && Math.abs(q.x - (gx(144) + 0.9)) < 0.05) { const cy = Math.round((q.z + ctx.HALF) / ctx.C); props.splice(i, 1); if (cy < 8 * N) palm(144, cy, r3(7.2 + (cy % 4) * 0.5)); } }   // (the promenade's short palms grow tall, north of the mole only)
    /* (the median's palms are set in last(): the tool's passes move a prop off a carriageway and take a tree off paving) */
    [[9, 3], [11, 3], [9, 8], [11, 8], [8, 5], [8, 6]].forEach((c, i) => { const cx = 8 * N + c[0], cy = 10 * N + c[1]; if (free(cx, cy, '.')) palm(cx, cy, 7.4 + (i % 3) * 0.6); });   // the palm court at the mall arch
    /* flamingos either side of the hotel's doors, lobster traps where the pier leaves the boardwalk (decor: off the squares' middles) */
    [[96.2, 107.9, 200], [97.0, 108.8, 250], [96.4, 100.3, 300], [97.2, 99.5, 160]].forEach(f => props.push({ key: 'flamingo', x: f[0], z: f[1], face: f[2] }));
    props.push({ key: 'lobster_traps', x: r3(gx(145) + 0.6), z: r3(gx(10 * N + 6) - 4.6), face: 90 }, { key: 'lobster_traps', x: r3(gx(145) + 0.7), z: r3(gx(10 * N + 6) + 4.7), face: 60 });
    console.warn('[bayside miami]', JSON.stringify(out));
}

function tailor(PLAN) {
    PLAN.plots.forEach(p => p.buildings.forEach(b => { const w = WEST[b.id]; if (w && !(b.doors[0] && b.doors[0].side === 'W')) b.doors.unshift(Object.assign({}, w)); }));
    PLAN.plots.forEach(p => { const w = WAYS[p.id]; if (!w) return; p.cells = p.cells.map((r, y) => (y < w[2] || y > w[3]) ? r : r.split('').map((ch, x) => (x >= w[0] && x <= w[1]) ? 'P' : ch).join('')); });
}

/* ── the build ── */
const SIDE_ROT = { S: 0, W: 90, N: 180, E: 270 };
const DESIGN = {
    'P08-08-B1': { fn: 'hotel', storeys: 2, floorIn: 'urban:TileMarble1a' }, 'P08-08-B2': { fn: 'surf', storeys: 1, door: 5 },
    'P09-08-B2': { fn: 'icecream' }, 'P09-08-B3': { fn: 'boatshop', storeys: 1, door: 6, keyIn: 'urban:MetalCorrugatedPainted1a' },
    'P10-08-B1': { fn: 'cinema', storeys: 4 },
    'P08-09-B1': { fn: 'market', storeys: 1 }, 'P08-09-B2': { fn: 'florist', storeys: 1, doorLx: 0, doorW: 1.5, bareIn: true },
    'P09-09-B1': { fn: 'foodhall' }, 'P10-09-B1': { fn: 'security' }, 'P10-09-B2': { fn: 'apartments', storeys: 3, door: 2 },
    'P11-09-B1': { fn: 'dock', storeys: 2, keyIn: 'urban:MetalCorrugatedPainted1a' }, 'P11-09-B2': { fn: 'booth' },
    'P10-10-B1': { fn: 'mall', storeys: 3 }, 'P11-10-B2': { fn: 'juice', storeys: 1, solid: true },
};
function apply(ctx) {
    const { features, lateRows, props, bInfo, take, gc, gx, r3, N } = ctx, out = { arch: 0, parts: 0 };
    const byId = {}; features.forEach(f => { if (f.id) byId[f.id] = f; });
    const push = (id, x, z, rot, parts, y) => { const row = { k: 'arch', id: 'dc:' + id + ':arch', x: r3(x), z: r3(z), rot, parts: parts.map(q => round(q, r3)) }; if (y) row.y = r3(y);   /* `y` = the ground the row stands on, metres from the city's level 0 (the tool adds the plot's level to it) */ lateRows.push(row); out.arch++; out.parts += parts.length; };
    Object.keys(DESIGN).forEach(id => {
        const d = DESIGN[id], row = byId['dc:' + id], info = bInfo.find(b => b.id === id);
        if (!row || !info) { console.warn('[bayside] no row for', id); return; }
        let W, D, rot, lx = 0;
        if (row.k === 'plateau') { row.bld = Object.assign({}, row.bld, { skin: false }); rot = SIDE_ROT[info.side]; const ew = info.side === 'E' || info.side === 'W'; W = ew ? row.d : row.w; D = ew ? row.w : row.d;
            const p = ctx.plotOf[info.plot], b = p.buildings.find(q => q.id === id), dr = b.doors[0];
            const k = info.side === 'S' ? (dr.x - b.x) : info.side === 'N' ? (b.x + b.w - 1 - dr.x) : info.side === 'E' ? (b.y + b.h - 1 - dr.y) : (dr.y - b.y); lx = doorLx(W, Math.round(k * 3.5 / 1.75) + 1); }
        else { row.skin = false; delete row.key; if (d.storeys) row.storeys = d.storeys; if (d.solid) { delete row.hollow; delete row.door; delete row.style; } if (d.door) { row.hollow = true; row.door = d.door; } if (d.doorLx != null) { row.hollow = true; delete row.door; delete row.style; row.doorLx = d.doorLx; row.doorW = d.doorW || 1.5; if (d.bareIn) row.bareIn = true; } if (d.keyIn) row.keyIn = d.keyIn; if (d.floorIn) row.floorIn = d.floorIn; W = row.w; D = row.d; rot = row.rot || 0; lx = d.doorLx != null ? d.doorLx : doorLx(W, row.door); }
        push(id, row.x, row.z, rot, B[d.fn](W, D, lx));
    });
    skyline(ctx, byId, push);
    /* the things the plan has no building for: each on yard squares it takes (so no tree, bench or bin is dressed onto them) */
    const cell = (px, py, cx, cy) => [px * N + cx, py * N + cy];
    const takeRect = (px, py, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) take(px * N + x, py * N + y); };
    const ghost = (x, z, t, h) => lateRows.push({ k: 'wall', x0: r3(x), z0: r3(z), x1: r3(x), z1: r3(z), h, t, key: K.stucco, ghost: true, rail: false });
    /* 7 the lookout: the Marina lookout's east strip, on the cross walk's line */
    { const x = gx(11 * N + 10), z = gx(8 * N + 8); takeRect(11, 8, 9, 7, 10, 8); push('bay-lookout', x, z, 0, B.lookout()); }
    /* 9 the taco stand: the market's yard, serving the cross walk */
    { const c = cell(8, 9, 1, 7); takeRect(8, 9, 1, 7, 2, 8); props.push({ key: 'city_taco_stand', x: r3(gx(c[0] + 1)), z: r3(gc(c[1])), face: 180 }); }
    /* 16 the mall arch: over the Arrival court's east walk, a pylon in the yard either side */
    { const x = gc(8 * N + 10), z = gx(10 * N + 6), half = 5.25; takeRect(8, 10, 10, 4, 10, 4); takeRect(8, 10, 10, 7, 10, 7); push('bay-arch', x, z, 90, B.arch(half)); ghost(x, z - half, 2.4, 8); ghost(x, z + half, 2.4, 8); }
    /* 17 the bandstand: the Cordon plaza's north lawn */
    { const x = gx(9 * N + 6), z = gx(10 * N + 3); takeRect(9, 10, 4, 1, 7, 4); push('bay-bandstand', x, z, 0, B.bandstand()); }
    /* 21 the carports: the Loading / parking plot's south band, three in a row */
    { const z = gx(11 * N + 10.55); takeRect(9, 11, 1, 10, 10, 10); [1, 3, 4, 6, 7, 9, 10].forEach(c => take(9 * N + c, 11 * N + 9));   // (the parked cars keep their squares: 2, 5, 8)
      [2.5, 6, 9.5].forEach((c, i) => push('bay-carport' + (i + 1), gx(9 * N + c), z, 180, B.carport(10.5))); }
    /* 22 the harbour master: the Boardwalk exit's south-west yard, its front to the road. THE ROAD AUDIT (mondo 11-15): the coast road was cut
       through the plot's squares 4..7 after this was placed on squares 3..4, so the east half of the office stood in the road's west lane (the
       trucks drove through its desk). Two squares west: squares 1..2, the pavement (square 3) left clear. */
    { const x = gx(11 * N + 2), z = gx(11 * N + 10), W = 7, D = 7; takeRect(11, 11, 1, 9, 2, 10);
      const hm = { k: 'texbuilding', id: 'dc:bay-harbourmaster', x: r3(x), z: r3(z), w: W, d: D, rot: 180, storeys: 1, seed: 7711, skin: false, hollow: true, door: 2 }; lateRows.push(hm); byId[hm.id] = hm; push('bay-harbourmaster', x, z, 180, B.harbour(W, D, doorLx(W, 2))); }
    beach(ctx, push, ghost);
    interiors(ctx, byId, push);
    miamiStreet(ctx, push, ghost);
    console.warn('[bayside]', JSON.stringify(out));
}
/* ── THE SKYLINE, the footings (2026-11-23): the condos' lobby cut out of the food hall, the two towers' rows, the palm in the hole ── */
function skyline(ctx, byId, push) {
    const { lateRows, props, bInfo, r3, plotOf, lvOf, LEVELS } = ctx;
    /* 9 · the Food Hall Condos. The food hall is a roof-route block (a plateau): both its bridges land on its front (north) rows, so the plateau
       keeps the front rows (the route) and the back CONDO.rows become a walk-in lobby, its door the food hall's own east door (the plan's).
       A ghost wall on the roof along the seam: the route never walks into the tower. */
    { const row = byId['dc:P09-09-B1'], info = bInfo.find(b => b.id === 'P09-09-B1');
      const pb = info && plotOf[info.plot].buildings.find(q => q.id === 'P09-09-B1'), dr = pb && pb.doors.find(q => q.side === 'E');
      if (!row || row.k !== 'plateau' || info.side !== 'N' || !dr || dr.y - pb.y !== info.ch - CONDO.rows) console.warn('[bayside] the condos\' footing is not as drawn: no tower');
      else {
          const z0 = row.z - row.d / 2, front = row.d - CONDO.rows * 3.5, W = row.w, D = row.d, cx = row.x, cz = row.z;
          push('bay-condos', cx, cz, 180, B.condos(W, D));
          row.z = r3(z0 + front / 2); row.d = r3(front);
          const k = pb.y + pb.h - 1 - dr.y, lobby = { k: 'texbuilding', id: 'dc:bay-condos-lobby', x: r3(cx), z: r3(z0 + front + CONDO.rows * 1.75), w: CONDO.rows * 3.5, d: r3(W), rot: 270,
              storeys: 2, style: 'office', seed: 9091, skin: false, hollow: true, door: Math.round(k * 3.5 / 1.75) + 1, floorIn: 'urban:TileMarble1a' };
          lateRows.push(lobby); byId[lobby.id] = lobby;
          const y = lvOf(plotOf[info.plot]) * LEVELS.M + 7;
          lateRows.push({ k: 'wall', absY: true, x0: r3(cx - W / 2), z0: r3(z0 + front), x1: r3(cx + W / 2), z1: r3(z0 + front), y: r3(y), h: 3, t: 0.3, key: K.stucco, ghost: true, rail: false });
      } }
    /* 21 · the Hole Condo, on the staff apartments' roof (their flat below is its lobby: the lift doors in their hall) */
    { const row = byId['dc:P10-09-B2']; if (!row) console.warn('[bayside] no apartments row: no Hole Condo');
      else { push('bay-holecondo', row.x, row.z, row.rot || 0, B.holecondo(row.w, row.d));
        const q = (row.rot || 0) * Math.PI / 180, lz = (HOLE.z0 + HOLE.z1) / 2;
        props.push({ key: 'palm_tree', x: r3(row.x - lz * Math.sin(q)), z: r3(row.z + lz * Math.cos(q)), y: HOLE.h0, h: 7.5, face: 30 }); } }
}
/* ── THE INTERIORS (2026-11-13, mondo 21:04 "let's go ahead and do the interiors"; his OK on plan 2, 21:24) ──
   Six walk-ins, each one room behind the city's swinging door, laid out ON THE 3.5 m BATTLE SQUARES (his rule, 21:14 + 21:17: "if its gonna
   be a barrier it needs to snap to the grid/be centered on a cell, if its just a prop or dressing ... it needs to be not centered"; "a
   intended walkway still needs to be one cell wide, not have stuff halfway on 2 cells"):
     - a BLOCKER (a desk, a counter, a seat block, racking, the boat) is built over whole squares, centred, and each of its squares is shut
       with a ghost wall, so nothing stands half on it;
     - DECOR (plants, lamps, stools, boards on a wall, barrels in a corner) hugs the walls and the corners, off the squares' middles;
     - every walk is whole empty squares, door to back wall.
   A room's frame is its building's: x along the front, +z out of the front door; square (c, r): c from the −x wall, r from the BACK wall.
   `hd` on a prop is the way its front looks in that frame (0 = to the back wall, 90 = +x, 180 = to the door, 270 = −x). */
/* ── THE INTERIORS, SECOND PASS (2026-11-13, mondo 22:33: "do another interior pass ... make a list of models needed/wanted but not in the
   bucket or game, and make meshy versions of them. The surfboards, for example ... Focus on aesthetic, vibe, atmosphere for the interiors") ──
   New pieces (data.js catalogue, THE BAYSIDE INTERIOR PIECES): 15 Meshy models (surfboards, the board rack, the wetsuit rail, the sunglasses
   spinner, the bellhop cart, cinema seat rows, the forklift, wrapped pallets, the outboard, lobster traps, the net, the ship's wheel and bell)
   + the elegantcrow Beach Props Pack (life ring, swim ring, air mattresses, cool box, beach ball). Pieces other districts made (the claims list,
   project files meshy/interior-claims.md) are placed only once their catalogue row is on main (`CAT.has`): rerunning the bake picks them up.
   Same grid rule as the first pass: a blocker centred on whole shut squares, decor against the walls off the squares' middles.
   A wall piece = a floor prop at a height (`y`) a few cm off the wall's paint (the liner stands 0.34 in). */
const CAT = (() => { let c = null; const load = () => { if (c) return c; try { c = require('../../../load-data.js').loadGameData().DOOR_HQ.catalogue; } catch (e) { console.warn('[bayside] catalogue not read', e.message); c = {}; } return c; };
    return { has: k => !!load()[k], row: k => load()[k] || null }; })();
const quad = (x, y, z, w, h, ry, o) => A({ s: 'quad', p: [x, y, z], ry, size: [w, h] }, o);
const glowT = (tint, g) => ({ tint, glow: g == null ? 1 : g });
/* a wall sconce: a brass back plate and a lit shade, on the wall `side` ('b' back, 'f' front, 'l' left, 'r' right) of a W x D room */
const sconce = (W, D, side, u, y, tint) => { const e = 0.36, sh = glowT(tint || 0xffe2a8, 1), br = mat('gold', T.WHITE, 1.5);
    if (side === 'b') return [box(u, y, -D / 2 + e, 0.18, 0.34, 0.04, br), box(u, y + 0.08, -D / 2 + e + 0.14, 0.3, 0.3, 0.22, sh)];
    if (side === 'f') return [box(u, y, D / 2 - e, 0.18, 0.34, 0.04, br), box(u, y + 0.08, D / 2 - e - 0.14, 0.3, 0.3, 0.22, sh)];
    if (side === 'l') return [box(-W / 2 + e, y, u, 0.04, 0.34, 0.18, br), box(-W / 2 + e + 0.14, y + 0.08, u, 0.22, 0.3, 0.3, sh)];
    return [box(W / 2 - e, y, u, 0.04, 0.34, 0.18, br), box(W / 2 - e - 0.14, y + 0.08, u, 0.22, 0.3, 0.3, sh)]; };
/* a hung chandelier (the hotel, when the Entertainment district's crystal one is not on main): a chain, a brass drum, a ring of lit candles */
const chandelier = (x, z, top) => { const br = mat('gold', T.WHITE, 1.6), p = [cyl(x, top - 1.2, z, 0.03, 1.2, A(trim(T.DARK), { seg: 5 })), cyl(x, top - 1.9, z, 0.22, 0.7, A(br, { seg: 10 })),
        cyl(x, top - 1.75, z, 1.05, 0.1, A(br, { seg: 16, cap: false })), cyl(x, top - 2.25, z, 0.65, 0.08, A(br, { seg: 14, cap: false })), dome(x, top - 2.1, z, 0.3, 0.3, glowT(0xfff0c8, 0.9))];
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; p.push(cyl(x + Math.cos(a) * 1.0, top - 1.65, z + Math.sin(a) * 1.0, 0.045, 0.22, A(glowT(0xfff4d8, 1), { seg: 6 }))); }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; p.push(cyl(x + Math.cos(a) * 0.62, top - 2.17, z + Math.sin(a) * 0.62, 0.04, 0.18, A(glowT(0xfff4d8, 1), { seg: 6 }))); }
    return p; };
const SECOND = {
    /* 1 the hotel lobby: marble pilasters + a crown moulding + a gilt line, sconces, two chandeliers over the walk, a backlit bar, desk lamps,
       a rug under the sofas, the bellhop cart against the front wall */
    'P08-08-B1': (R) => { const { P, cx, cz, W, D, H } = R, back = -D / 2 + 0.3, stone = mat('marble_light', T.CREAM, 1.7), gilt = mat('gold', T.WHITE, 1.5);
        const pil = (x, zf) => P.push(box(x, 0, zf, 0.55, H - 0.4, 0.22, stone), box(x, H - 0.55, zf, 0.75, 0.25, 0.3, trim(T.CREAM)), box(x, 0, zf, 0.7, 0.3, 0.3, stone));
        [0.5, 1.5, 2.5, 5.5, 6.5].forEach(k => { pil(cx(k), -D / 2 + 0.45); P.push(...sconce(W, D, 'b', cx(k), 2.7)); });
        [0.5, 1.5, 4.5, 5.5, 6.5, 7.5].forEach(k => { pil(cx(k), D / 2 - 0.45); P.push(...sconce(W, D, 'f', cx(k), 2.7)); });
        P.push(box(0, H - 0.42, -D / 2 + 0.42, W - 0.8, 0.3, 0.16, trim(T.CREAM)), box(0, H - 0.42, D / 2 - 0.42, W - 0.8, 0.3, 0.16, trim(T.CREAM)), box(-W / 2 + 0.42, H - 0.42, 0, 0.16, 0.3, D - 0.8, trim(T.CREAM)), box(W / 2 - 0.42, H - 0.42, 0, 0.16, 0.3, D - 0.8, trim(T.CREAM)));   // the crown moulding
        P.push(box(0, 1.0, -D / 2 + 0.39, W - 0.8, 0.05, 0.04, gilt), box(-W / 2 + 0.39, 1.0, 0, 0.04, 0.05, D - 0.8, gilt), box(W / 2 - 0.39, 1.0, 0, 0.04, 0.05, D - 0.8, gilt));   // the gilt line on the dado
        const ch = CAT.row('crystal_chandelier');                                                                                                // two chandeliers over the walk row
        [cx(2), cx(6)].forEach(x => { if (ch) R.prop('crystal_chandelier', x, cz(1), 0, ch.ceil ? { y: H } : { y: H - (ch.h || 1.6) }); else P.push(...chandelier(x, cz(1), H)); });
        P.push(quad(cx(7.5), 1.2, back + 0.09, 6.2, 1.4, 0, glowT(0xffb060, 0.55)), box(cx(7.5), 2.65, back + 0.14, 6.4, 0.12, 0.3, WOODT(0x70442c)));   // the bar's back light, a top shelf
        [-2.6, 2.4].forEach(dx => P.push(cyl(cx(3.5) + dx, 1.13, cz(0) - 0.3, 0.07, 0.36, A(gilt, { seg: 6 })), cyl(cx(3.5) + dx, 1.45, cz(0) - 0.3, 0.2, 0.2, A(glowT(0x5ec080, 0.7), { seg: 8, r2: 0.12 }))));   // green desk lamps
        P.push(quad(cx(0.5), 0.065, cz(0) + 0.2, 5.6, 3.0, 0, A(mat(KP.rubber, 0xc8a040, 1.7), { flat: true })), quad(cx(0.5), 0.07, cz(0) + 0.2, 5.0, 2.4, 0, A(mat(KP.rubber, 0x283a68, 1.7), { flat: true })));   // a rug under the sofas
        R.prop('luggage_cart', cx(5) + 0.6, D / 2 - 0.8, 0);                                                                                    // the bellhop cart by the front wall
        /* THE GUEST ROOM (2026-11-14, the residents: the Popstar sleeps here, not in the lobby): the front row's squares 5-7 walled off, full
           height; its door is the whole of square 5 (a lintel over it), the couples bed on square 6 (its head on the front wall), the make-up
           vanity on square 7; both shut. The bellhop cart stays at the door: the guest's luggage. */
        { const zw = cz(1) + 1.75, xa = cx(5) - 1.75, xb = cx(6) - 1.75, xc = cx(7) + 1.75, zf = D / 2 - 0.34, wall = wallM(T.CREAM, K.plaster), rose = mat(K.plaster, 0xe8b8c4, 1.8);
          P.push(box((xb + xc) / 2, 0, zw, xc - xb, H, 0.24, wall), box(cx(5), 2.7, zw, 3.5, H - 2.7, 0.24, wall), box(xa, 0, (zw + zf) / 2, 0.24, H, zf - zw, wall), box(xc, 0, (zw + zf) / 2, 0.24, H, zf - zw, wall));
          P.push(box(cx(5), 2.55, zw, 3.62, 0.16, 0.34, gilt), box(xa + 0.17, 0, zw, 0.12, 2.7, 0.34, trim(T.CREAM)), box(xb - 0.06, 0, zw, 0.12, 2.7, 0.34, trim(T.CREAM)));   // the door's gilt head, its jambs
          R.line(xb, zw, xc, zw, H); R.line(xa, zw, xa, D / 2, H); R.line(xc, zw, xc, D / 2, H);
          P.push(quad((xb + xc) / 2, 0, zw + 0.13, xc - xb, H - 0.4, 0, rose), quad(xa + 0.13, 0, (zw + zf) / 2, zf - zw, H - 0.4, 270, rose), quad(xc - 0.13, 0, (zw + zf) / 2, zf - zw, H - 0.4, 90, rose));   // the room's rose walls
          P.push(quad(cx(5), 2.7, zw + 0.13, 3.5, H - 3.1, 0, rose));
          P.push(quad(cx(6), 0.065, cz(2) - 0.2, 3.0, 2.6, 0, A(mat(KP.rubber, 0xf0e4e8, 1.8), { flat: true })), quad(cx(6), 0.07, cz(2) - 0.2, 2.6, 2.2, 0, A(mat(KP.rubber, 0xc04878, 1.7), { flat: true })));
          R.prop('couples_bed', cx(6), cz(2), 0); R.prop('makeup_vanity', cx(7), cz(2), 270); R.shut(6, 2, 7, 2, 1.0);
          [-1.3, 1.3].forEach(dx => R.prop('psx_bedside_table_2', cx(6) + dx, zf - 0.35, 180));
          R.prop('table_lamp', cx(6) - 1.3, zf - 0.35, 180, { y: 0.59 }); R.prop('mirror_ball', cx(6), cz(2) - 0.2, 0, { y: H - 1.1 });
          R.lamps([[cx(5), cz(2)], [cx(7), cz(2)]]); }
    },
    /* 2 the cinema: the seat rows (in the first pass's place), wall sconces down both sides of the hall, a gold runner up the centre aisle,
       exit signs, NOW SHOWING over the hall's door, a menu board over the snack counter, the old projector on show in the foyer's front-left square */
    'P10-08-B1': (R) => { const { P, cx, cz, W, D } = R, zp = -D / 2 + 21;
        [0, 1, 2, 3, 4, 5].forEach(r => { P.push(...sconce(W, D, 'l', cz(r), 4.2, 0xffc890), ...sconce(W, D, 'r', cz(r), 4.2, 0xffc890));
            P.push(quad(-W / 2 + 0.37, 3.2, cz(r), 1.4, 2.6, 90, glowT(0xffb070, 0.18)), quad(W / 2 - 0.37, 3.2, cz(r), 1.4, 2.6, 270, glowT(0xffb070, 0.18))); });   // the soft wash over each
        P.push(quad(0, 0.07, (cz(0) - 1.75 + zp) / 2, 1.3, zp - cz(0) + 1.75, 0, A(mat(KP.rubber, 0xc89a3c, 1.7), { flat: true })));            // the gold runner
        const ex = CAT.row('exit_sign') ? (x, z, y, hd) => R.prop('exit_sign', x, z, hd, { y, mount: 0 }) : () => {};
        ex(cx(3), zp - 0.3, 2.85, 0); ex(-0.87, D / 2 - 0.45, 2.55, 0);
        P.push(quad(0, 2.95, zp + 0.17, 3.0, 0.62, 0, { text: 'NOW SHOWING', ink: '#ffe08a', bg: '#200c14', glow: 0.9 }));                         // over the hall's door, foyer side
        P.push(A(box(-1.6, 3.62, zp + 0.2, 0.09, 0.09, 0.06, glowT(0xfff0c0, 1)), { n: 17, step: [0.2, 0, 0] }), A(box(-1.6, 2.84, zp + 0.2, 0.09, 0.09, 0.06, glowT(0xfff0c0, 1)), { n: 17, step: [0.2, 0, 0] }));   // its marquee bulbs
        P.push(quad(-W / 2 + 0.37, 2.2, cz(6), 2.8, 1.0, 90, { text: 'POPCORN  SODA  CANDY', ink: '#fff2c0', bg: '#30121c', glow: 0.8 }));
        if (CAT.has('film_projector')) { R.prop('film_projector', cx(0), cz(7), 90); R.shut(0, 7, 0, 7, 1.8); }                                // the old projector on show (a blocker: centred on its square, shut)
    },
    /* 3 the loading dock: the forklift and two wrapped pallets on shut squares, a roller shutter + LOADING BAY over them, hazard paint along
       the racking, high-bay lamps, a fire extinguisher by the door, the pallet jack when it is on main */
    'P11-09-B1': (R, WOOD) => { const { P, cx, cz, D, H } = R, back = -D / 2 + 0.3;
        R.prop('forklift', cx(7), cz(2), 270); R.shut(7, 2, 7, 2, 2.0);
        R.prop('wrapped_pallet', cx(5), cz(0), 0); R.prop('wrapped_pallet', cx(6), cz(0), 90); R.shut(5, 0, 6, 0, 1.0);
        if (CAT.has('pallet_jack')) R.prop('pallet_jack', cx(5) + 1.15, cz(0) + 1.1, 90);
        P.push(quad(cx(5.5), 0, back + 0.08, 6.0, 4.3, 0, mat(K.corr, T.GREY, 1.5)), box(cx(5.5), 4.3, back + 0.15, 6.4, 0.45, 0.3, mat(KP.metal, T.DARK, 1.5)), box(cx(5.5) - 3.1, 0, back + 0.12, 0.2, 4.3, 0.2, trim(T.YELLOW)), box(cx(5.5) + 3.1, 0, back + 0.12, 0.2, 4.3, 0.2, trim(T.YELLOW)));   // the roller shutter
        P.push(quad(cx(5.5), 4.9, back + 0.09, 3.6, 0.7, 0, { text: 'LOADING BAY', ink: '#1c1c1c', bg: '#e8c020' }));
        P.push(quad(cx(1.5), 0.066, cz(0) + 1.62, 14.0, 0.22, 0, A(trim(T.YELLOW), { flat: true })), A(quad(cx(0) - 1.4, 0.07, cz(0) + 1.62, 0.3, 0.22, 0, A(trim(0x1c1c1c), { flat: true })), { n: 20, step: [0.7, 0, 0] }));   // the hazard paint
        [2.5, 5.5].forEach(k => P.push(cyl(cx(k), H - 1.2, cz(1), 0.025, 1.2, A(trim(T.DARK), { seg: 4 })), cyl(cx(k), H - 1.55, cz(1), 0.45, 0.35, A(trim(0x50545c), { seg: 10, r2: 0.18 })), cyl(cx(k), H - 1.6, cz(1), 0.4, 0.05, A(glowT(0xf4f6ff, 1), { seg: 10 }))));   // the high-bay lamps
        if (CAT.has('fire_extinguisher')) R.prop('fire_extinguisher', cx(4) + 1.3, D / 2 - 0.45, 0, { y: 0.95, mount: 0 });
    },
    /* 4 the surf shop: the board rack on its square, boards up both walls, the wetsuit rail, the sunglasses spinner, life ring, swim rings,
       air beds, a cool box and a bin of beach balls, coloured bulbs strung under the ceiling, the shop's sign */
    'P08-08-B2': (R) => { const { P, cx, cz, W, D, H } = R, back = -D / 2 + 0.3;
        R.prop('surfboard_rack', cx(0), cz(0), 180); R.shut(0, 0, 0, 0, 2.3);
        ['surfboard_long', 'surfboard_short', 'surfboard_fish', 'surfboard_short'].forEach((k, i) => R.prop(k, -W / 2 + 0.48, cz(0) + 0.6 + i * 2.3, 90));   // boards up the left wall
        ['surfboard_long', 'surfboard_fish'].forEach((k, i) => R.prop(k, W / 2 - 0.48, cz(1) + 0.4 + i * 2.6, 270));                                 // and the right
        R.prop('wetsuit_rail', cx(1), back + 0.45, 180);
        R.prop('sunglasses_spinner', cx(1) - 1.2, D / 2 - 0.75, 0);
        R.prop('beach_life_ring', 0.6, D / 2 - 0.42, 0, { y: 1.75 }); R.prop('beach_life_ring', W / 2 - 0.42, cz(3) - 1.3, 270, { y: 1.6 });
        [0, 0.29, 0.58].forEach(y => R.prop('beach_swim_ring', W / 2 - 0.92, cz(3) + 1.0, 0, { y }));
        R.prop('beach_air_mattress_blue', W / 2 - 0.85, cz(2) + 1.1, 0); R.prop('beach_air_mattress_pink', W / 2 - 0.85, cz(2) + 1.1, 0, { y: 0.25 });
        R.prop('beach_cooler', cx(1) + 1.2, back + 0.4, 0);
        P.push(cyl(cx(1) - 1.2, 0, back + 0.55, 0.42, 0.55, A(trim(T.STEEL), { seg: 10, cap: false })));                                       // the bin of beach balls
        [[-0.12, -0.1], [0.14, 0.08], [-0.05, 0.16]].forEach((o, i) => R.prop('beach_ball', cx(1) - 1.2 + o[0], back + 0.55 + o[1], i * 40, { y: 0.25 + i * 0.12 }));
        const bulbs = [0xff6060, 0xffd040, 0x60e0ff, 0x80ff90, 0xff90e0];
        [cz(1), cz(3)].forEach(z => { P.push(box(0, H - 0.34, z, W - 0.9, 0.02, 0.02, trim(T.DARK))); for (let i = 0; i < 9; i++) P.push(dome(-W / 2 + 0.75 + i * (W - 1.5) / 8, H - 0.48, z, 0.08, 0.14, glowT(bulbs[i % 5], 1))); });
        P.push(quad(cx(1), 2.15, back + 0.09, 3.0, 0.62, 0, { text: 'SURF SHOP', ink: '#ffffff', bg: '#1f6f8b', glow: 0.6 }));
    },
    /* 5 boat repair: the outboard (in the first pass's engine place, SECOND only adds), lobster pots, the net on the left wall, life rings,
       paint tins on the bench, a work lamp over the hull */
    'P09-08-B3': (R) => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3;
        R.prop('lobster_traps', cx(1) + 0.95, D / 2 - 0.75, 0);
        R.prop('fishing_net_wall', -W / 2 + 0.4, cz(1), 90, { y: 0.55 });
        R.prop('beach_life_ring', W / 2 - 0.42, cz(1), 270, { y: 1.7 }); R.prop('beach_life_ring', cx(2.5), back + 0.12, 180, { y: 2.15 });
        [[T.RED, -0.2], [T.WHITE, 0.15], [T.NAVY, 0.5], [T.YELLOW, 0.85]].forEach(k => P.push(cyl(cx(0.5) - 2.6 + k[1], 0.9, cz(0) - 0.35, 0.12, 0.2, A(trim(k[0]), { seg: 8 }))));   // paint tins
        P.push(cyl(cx(2.5), 2.6, cz(1), 0.02, 0.58, A(trim(T.DARK), { seg: 4 })), cyl(cx(2.5), 2.45, cz(1), 0.28, 0.2, A(trim(0x2c5a40), { seg: 10, r2: 0.12 })), cyl(cx(2.5), 2.43, cz(1), 0.24, 0.04, A(glowT(0xfff0c8, 1), { seg: 10 })));   // the work lamp
        P.push(quad(cx(2.5), 0.065, cz(1), 4.4, 2.0, 0, A(trim(0x3a3630), { flat: true, glow: 0 })));                                          // the stain under the hull
    },
    /* 6 the harbour master: the ship's wheel over the cabinets, the bell by the door, a life ring, a chart on the wall, the chart lamp */
    'bay-harbourmaster': (R) => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3;
        R.prop('ship_wheel', cx(0) - 0.45, back + 0.2, 180, { y: 1.7 });
        R.prop('ships_bell', -W / 2 + 0.38, cz(1) - 0.2, 90, { y: 1.55 });
        R.prop('beach_life_ring', cx(0) + 1.2, back + 0.12, 180, { y: 1.55 });
        P.push(quad(W / 2 - 0.36, 1.35, cz(0), 1.7, 1.15, 270, trim(0x4a3a2a)), quad(W / 2 - 0.37, 1.42, cz(0), 1.5, 1.0, 270, trim(0xf0e6c8)), quad(W / 2 - 0.38, 1.6, cz(0) + 0.2, 0.7, 0.5, 270, trim(T.AQUA)));   // a chart in a frame
        P.push(cyl(cx(1) - 0.9, 1.02, cz(0) + 0.45, 0.06, 0.35, A(mat('gold', T.WHITE, 1.5), { seg: 6 })), cyl(cx(1) - 0.9, 1.33, cz(0) + 0.45, 0.18, 0.16, A(glowT(0x60c088, 0.75), { seg: 8, r2: 0.1 })));   // the chart lamp
    },
};
const WOODT = (tint) => mat(K.planks, tint, 1.9);
function interiors(ctx, byId, push) {
    const { lateRows, props, r3 } = ctx, n = { rooms: 0, parts: 0, blocked: 0, props: 0 };
    const WOOD = (tint, g) => mat(K.planks, tint == null ? 0xc89868 : tint, g || 1.9), LAMP = { tint: 0xfff2cc, glow: 1, under: true };
    const room = (id, fn) => {
        const row = byId['dc:' + id]; if (!row || !row.hollow) { console.warn('[bayside] no walk-in row for', id); return; }
        const W = row.w, D = row.d, rot = row.rot || 0, q = rot * Math.PI / 180, c = Math.cos(q), s = Math.sin(q), P = [];
        const at = (lx, lz) => [r3(row.x + lx * c - lz * s), r3(row.z + lx * s + lz * c)];
        const R = {
            W, D, P, cols: Math.round(W / 3.5), rows: Math.round(D / 3.5), H: row.storeys * 3.5 - 0.32,
            cx: col => -W / 2 + (col + 0.5) * 3.5, cz: rw => -D / 2 + (rw + 0.5) * 3.5,
            /* shut whole squares (c0..c1, r0..r1), h high */
            shut(c0, r0, c1, r1, h) { for (let a = c0; a <= (c1 == null ? c0 : c1); a++) for (let b = r0; b <= (r1 == null ? r0 : r1); b++) { const w = at(R.cx(a), R.cz(b)); lateRows.push({ k: 'wall', x0: w[0], z0: w[1], x1: w[0], z1: w[1], h: h || 1.2, t: 3.3, key: K.stucco, ghost: true, rail: false }); n.blocked++; } },
            /* a ghost wall along a line of the frame (a partition) */
            line(x0, z0, x1, z1, h) { const a = at(x0, z0), b = at(x1, z1); lateRows.push({ k: 'wall', x0: a[0], z0: a[1], x1: b[0], z1: b[1], h, t: 0.3, key: K.stucco, ghost: true, rail: false }); },
            prop(key, lx, lz, hd, o) { const w = at(lx, lz); props.push(A({ key, x: w[0], z: w[1], face: (((hd || 0) + rot) % 360 + 360) % 360, floor: true }, o)); n.props++; },   // `floor`: on the room's floor, never on the roof slab over it (three-renderer.js THE FLOOR UNDER IT)
            lamps(list, y) { list.forEach(l => P.push(box(l[0], (y || R.H) - 0.14, l[1], 1.0, 0.12, 1.0, LAMP))); },
            rug(x, z, w, d, o) { P.push(A({ s: 'quad', flat: true, p: [x, 0.06, z], size: [w, d] }, o)); },
            /* the room's own paint over the inside walls (the row's inside is the bare sheet): a wall coat `h` high, a dado under it, a ceiling */
            liner(wall, dado, ceil, h) { const lx = doorLx(W, row.door), coat = (m, hh, e, hole) => { if (!m) return;
                P.push({ s: 'quad', p: [0, 0, -D / 2 + e], ry: 0, size: [W - 2 * e, hh], ...m }, A({ s: 'quad', p: [0, 0, D / 2 - e], ry: 180, size: [W - 2 * e, hh], hole: [-lx, 1.74, Math.min(2.2, hole)] }, m), { s: 'quad', p: [-W / 2 + e, 0, 0], ry: 270, size: [D - 2 * e, hh], ...m }, { s: 'quad', p: [W / 2 - e, 0, 0], ry: 90, size: [D - 2 * e, hh], ...m }); };
                coat(wall, h || R.H, 0.34, 2.2); coat(dado, 1.0, 0.36, 1.0);
                if (ceil) P.push(box(0, R.H - 0.07, 0, W - 0.7, 0.04, D - 0.7, A({ under: true, roof: true, top: false, glow: 0.5 }, ceil))); },
        };
        fn(R); if (SECOND[id]) SECOND[id](R, WOOD, LAMP); const LP = lettered(P); push(id + ':in', row.x, row.z, rot, LP); n.rooms++; n.parts += LP.length;
    };
    /* 1 the hotel lobby (9 x 3; the door on square 3): the walk is the whole middle row */
    room('P08-08-B1', R => { const { P, cx, cz, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.CREAM, K.plaster), mat(K.marble, T.CORAL, 1.9), mat(KP.ceil, T.WHITE, 1.8));
        R.rug(cx(3), cz(1.5), 2.3, 6.6, mat(KP.rubber, 0xc03048, 1.7));                                                                          // the red carpet, door to desk
        P.push(box(cx(3.5), 0, cz(0), 6.4, 1.05, 1.5, WOOD(0xa87048)), box(cx(3.5), 1.05, cz(0), 6.7, 0.08, 1.8, mat(K.marble, T.WHITE, 1.8)));   // the reception desk
        P.push(dome(cx(3.5) + 2.2, 1.13, cz(0) + 0.3, 0.12, 0.1, trim(T.YELLOW)), box(cx(3.5), 1.5, back + 0.05, 4.2, 1.4, 0.08, WOOD(0x7a5030)));  // the bell, the key rack
        P.push(A(box(cx(3.5) - 1.8, 1.62, back + 0.11, 0.08, 0.22, 0.03, trim(T.YELLOW)), { n: 10, step: [0.4, 0, 0] }), A(box(cx(3.5) - 1.8, 2.2, back + 0.11, 0.08, 0.22, 0.03, trim(T.YELLOW)), { n: 10, step: [0.4, 0, 0] }));
        R.shut(3, 0, 4, 0, 1.2);
        P.push(box(cx(7.5), 0, cz(0), 6.4, 1.1, 1.3, WOOD(0x70442c)), box(cx(7.5), 1.1, cz(0), 6.6, 0.07, 1.55, trim(0x2c2c34)));                  // the bar
        P.push(box(cx(7.5), 1.3, back + 0.12, 6.0, 0.06, 0.3, WOOD(0x70442c)), box(cx(7.5), 2.0, back + 0.12, 6.0, 0.06, 0.3, WOOD(0x70442c)));
        [T.LEAF, T.ORANGE, T.AQUA, T.RED].forEach((t, i) => P.push(A(cyl(cx(7.5) - 2.7 + i * 0.35, 1.36 + (i % 2) * 0.7, back + 0.12, 0.07, 0.36, A(trim(t), { seg: 6 })), { n: 4, step: [1.4, 0, 0] })));
        P.push(A(cyl(cx(7.5) - 2.0, 0, cz(0) + 1.45, 0.22, 0.78, A(trim(T.HOT), { seg: 10 })), { n: 3, step: [2.0, 0, 0] }));                    // three stools, on the squares' edge
        R.shut(7, 0, 8, 0, 1.2);
        R.prop('psx_sofa_1', cx(0), cz(0), 90); R.prop('psx_sofa_3', cx(1), cz(0), 180); R.prop('psx_sofa_4', cx(0), cz(2), 90);
        P.push(cyl(cx(8), 0, cz(2), 1.55, R.H, A(glass(T.AQUA, K.gTall, 0.5), { seg: 16, cap: false })), box(cx(8) - 1.56, 0, cz(2), 0.06, 2.3, 1.1, trim(T.MINT)));   // the tower stair's drum, its door
        R.shut(8, 2, 8, 2, 3);
        [5, 6].forEach(k => P.push(box(cx(k), 0, back + 0.02, 2.5, 2.7, 0.06, trim(0x50545c)), box(cx(k) - 0.52, 0, back + 0.07, 1.0, 2.4, 0.04, trim(T.STEEL)), box(cx(k) + 0.52, 0, back + 0.07, 1.0, 2.4, 0.04, trim(T.STEEL)), box(cx(k), 2.8, back + 0.05, 0.5, 0.2, 0.05, { tint: T.ORANGE, glow: 1 })));   // the lifts
        R.prop('office_plant', cx(2) + 0.9, cz(0) - 1.0); R.prop('office_plant', cx(1) + 1.2, cz(2) + 1.15); R.prop('office_plant', cx(6) + 1.2, cz(2) + 1.15); R.prop('office_plant', cx(5) + 1.75, cz(0) - 1.1);
        P.push(box(cx(4) + 1.2, 0, cz(2) + 1.2, 0.8, 0.55, 0.4, trim(T.NAVY)), box(cx(4) + 0.4, 0, cz(2) + 1.25, 0.5, 0.7, 0.3, trim(T.TERRA)));  // luggage by the wall
        R.lamps([1, 3, 5, 7].map(k => [cx(k), cz(1)]));
    });
    /* 2 the cinema (7 x 8; the door on square 3): the foyer is rows 6-7, the hall rows 0-5; the centre aisle and both cross aisles are whole squares */
    room('P10-08-B1', R => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3, zp = -D / 2 + 21, FH = 4.4;
        R.liner(wallM(0x8a3040, K.plaster), mat(KP.rubber, 0x40242c, 1.6), mat(KP.ceil, 0x6a5058, 1.5));
        R.rug(0, 0, W - 0.7, D - 0.7, mat(KP.rubber, 0xa02c40, 1.7));
        [[-W / 2 + 0.3, cx(3) - 1.75], [cx(3) + 1.75, W / 2 - 0.3]].forEach(e => { P.push(box((e[0] + e[1]) / 2, 0, zp, e[1] - e[0], R.H, 0.3, wallM(T.CREAM, K.plaster))); R.line(e[0], zp, e[1], zp, R.H); });   // the wall between the foyer and the hall
        P.push(box(cx(3), 2.7, zp, 3.5, R.H - 2.7, 0.3, wallM(T.CREAM, K.plaster)), box(cx(3), 2.5, zp, 3.9, 0.2, 0.5, trim(T.LEMON)));
        P.push(box(0, FH, zp + 3.5, W - 0.6, 0.15, 6.8, A(mat(KP.ceil, T.WHITE, 1.6), { under: true, roof: true, glow: 0.5 })));                              // the foyer's ceiling
        R.lamps([[cx(1), cz(6.5)], [cx(3), cz(6.5)], [cx(5), cz(6.5)]], FH);
        P.push(box(0, 2.2, back + 0.1, 17.5, 7.4, 0.12, { tint: 0xf4f6ff, glow: 0.55 }), box(0, 2.0, back + 0.06, 18.1, 7.8, 0.08, trim(0x202028)));   // the screen
        [-1, 1].forEach(k => P.push(A(box(k * 10.4, 0, back + 0.25, 0.42, 10.4, 0.3, trim(0x9c1c30)), { n: 4, step: [k * 0.46, 0, 0.02] })));     // the curtains
        P.push(box(0, 10.4, back + 0.3, W - 0.7, 0.9, 0.5, trim(0x9c1c30)));
        [2, 3, 4].forEach(rw => [0, 4].forEach(c0 => { const x = cx(c0 + 1);                                                                    // the seat blocks: two benches a square, facing the screen
            [-0.8, 0.8].forEach(dz => [-3.6, -1.2, 1.2, 3.6].forEach(dx => R.prop('cinema_seat_row', x + dx, cz(rw) + dz, 0)));   // (second pass: the Meshy seat rows in place of the plain benches)
            R.shut(c0, rw, c0 + 2, rw, 1.3); }));
        P.push(box(cx(3), 7.4, zp - 1.1, 6.5, 2.6, 1.9, A(wallM(T.LEMON, K.plaster), { under: true })), box(cx(3), 8.3, zp - 2.08, 1.0, 0.6, 0.06, { tint: 0xfff0b0, glow: 1 }));   // the projector booth, over the cross aisle
        P.push(A(box(cx(3) - 1.6, 0.02, cz(1), 0.12, 0.03, 0.5, { tint: 0xffe08a, glow: 0.9 }), { n: 5, step: [0, 0, 3.5] }), A(box(cx(3) + 1.6, 0.02, cz(1), 0.12, 0.03, 0.5, { tint: 0xffe08a, glow: 0.9 }), { n: 5, step: [0, 0, 3.5] }));   // the aisle lights
        P.push(box(cx(0), 0, cz(6), 3.0, 1.05, 1.5, wallM(T.LEMON, K.plaster)), box(cx(0), 1.05, cz(6), 3.2, 0.07, 1.7, trim()), box(cx(0) - 0.6, 1.12, cz(6), 1.3, 0.55, 0.9, A(glass(T.GLASS, K.gSq, 0.5), { top: true })));   // the snack counter
        P.push(A(box(cx(0) - 1.35, 0.25, cz(6) + 0.76, 0.3, 0.6, 0.02, trim(T.RED)), { n: 5, step: [0.6, 0, 0] }));
        R.prop('cash_register', cx(0) + 0.9, cz(6), 180, { y: 1.12 }); R.shut(0, 6, 0, 6, 1.2);
        R.prop('popcorn_cart', cx(1), cz(6), 180); R.shut(1, 6, 1, 6, 1.7);
        R.prop('ticket_booth', cx(5), cz(6), 180); R.shut(5, 6, 5, 6, 2.6);
        R.prop('psx_sofa_5', cx(6), cz(7), 270);
        R.prop('office_plant', cx(0) - 1.1, cz(7) + 1.15); R.prop('office_plant', cx(6) + 1.15, cz(6) - 1.1);
        [[1, T.HOT], [2, T.AQUA], [4, T.LEMON], [5, T.MINT]].forEach(k => P.push({ s: 'quad', p: [cx(k[0]), 1.2, D / 2 - 0.3], ry: 180, size: [1.5, 2.1], tint: 0x202028 }, { s: 'quad', p: [cx(k[0]), 1.3, D / 2 - 0.32], ry: 180, size: [1.3, 1.9], tint: k[1], glow: 0.35 }));   // poster frames on the front wall
    });
    /* 3 the loading dock (9 x 3; the door on square 5): the walk is the whole middle row */
    room('P11-09-B1', R => { const { P, cx, cz, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.STEEL, K.corr), mat(K.conc, T.YELLOW, 1.6), mat(K.corr, T.GREY, 1.6));
        P.push(A(cyl(cx(0) - 1.55, 0, cz(0) - 0.6, 0.06, 4.4, A(trim(T.ORANGE), { seg: 4, cap: false })), { n: 5, step: [3.4, 0, 0] }), A(cyl(cx(0) - 1.55, 0, cz(0) + 0.6, 0.06, 4.4, A(trim(T.ORANGE), { seg: 4, cap: false })), { n: 5, step: [3.4, 0, 0] }));   // the racking
        P.push(A(box(cx(1.5), 0.2, cz(0), 13.7, 0.1, 1.3, trim(T.NAVY)), { n: 4, step: [0, 1.35, 0] }));
        [0.3, 1.65, 3.0].forEach((y, i) => P.push(A(box(cx(0) - 0.9 + i * 0.5, y, cz(0), 1.1, 0.9, 1.0, WOOD(i === 1 ? 0xb89060 : 0xd0a870)), { n: 6, step: [2.2, 0, 0] })));
        R.shut(0, 0, 3, 0, 4.4);
        R.prop('exec_desk', cx(8), cz(0), 180); R.prop('office_chair', cx(8), cz(0) - 1.0, 180); R.shut(8, 0, 8, 0, 1.0);
        [0, 1, 2].forEach(k => R.prop('office_locker', cx(7) - 0.9 + k * 0.85, back + 0.35, 180));
        R.prop('ind_container', cx(0.5), cz(2), 90); R.shut(0, 2, 1, 2, 2.2);
        [3, 8].forEach((c0, i) => { P.push(box(cx(c0), 0, cz(2), 2.7, 1.3, 2.7, WOOD(0xc49a62)), box(cx(c0) + (i ? -0.4 : 0.4), 1.3, cz(2) + 0.3, 1.4, 1.2, 1.4, A(WOOD(0xd8b078), { ry: 20 })), box(cx(c0) - (i ? -0.7 : 0.7), 1.3, cz(2) - 0.6, 0.9, 0.7, 0.9, WOOD(0xb08850))); R.shut(c0, 2, c0, 2, 2.5); });
        R.prop('psx_metal_barrel_mp_0', cx(4) - 1.2, back + 0.5); R.prop('psx_metal_barrel_mp_2', cx(4) - 0.35, back + 0.55);
        R.prop('psx_wooden_crate_1', cx(6) + 1.2, cz(2) + 1.2, 30); P.push(box(cx(2) + 1.0, 0, cz(2) + 1.15, 1.2, 0.14, 1.0, WOOD(0xb89060)));     // a crate, a pallet by the wall
        R.lamps([1, 4, 7].map(k => [cx(k), cz(1)]));
    });
    /* 4 the surf shop (3 x 5; the door on square 2): a walk down both sides of the tables */
    room('P08-08-B2', R => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.AQUA, K.plaster), WOOD(0xf0e0c0, 2.0), mat(KP.ceil, T.WHITE, 1.8));
        R.rug(0, 0, W - 0.6, D - 0.6, WOOD(0xd8b888, 1.8));                                                                                     // the plank floor
        P.push(box(cx(2), 0, cz(0), 3.0, 2.5, 3.0, A(wallM(T.NAVY, K.corr), { faces: 'blr' })), A(box(cx(2) - 1.3, 0.2, cz(0) + 1.5, 0.44, 2.2, 0.05, trim(T.RED)), { n: 6, step: [0.52, 0, 0] }), box(cx(2), 2.4, cz(0) + 1.5, 3.1, 0.1, 0.1, trim()));   // the changing booth, its curtain
        R.shut(2, 0, 2, 0, 2.5);
        [1, 3].forEach(rw => { P.push(box(cx(1), 0.8, cz(rw), 3.0, 0.1, 3.0, WOOD(0xe0c090)), A(cyl(cx(1) - 1.3, 0, cz(rw) - 1.3, 0.07, 0.8, A(trim(), { seg: 6, cap: false })), { n: 2, step: [2.6, 0, 0] }), A(cyl(cx(1) - 1.3, 0, cz(rw) + 1.3, 0.07, 0.8, A(trim(), { seg: 6, cap: false })), { n: 2, step: [2.6, 0, 0] }));
            [T.AQUA, T.HOT, T.LEMON, T.MINT, T.CORAL, T.WHITE].forEach((t, i) => P.push(box(cx(1) - 0.9 + (i % 3) * 0.9, 0.9, cz(rw) - 0.6 + Math.floor(i / 3) * 1.2, 0.6, 0.12 + (i % 2) * 0.08, 0.7, trim(t))));   // folded shirts
            R.shut(1, rw, 1, rw, 1.0); });
        P.push(box(cx(0), 0, cz(4), 3.0, 1.05, 1.4, WOOD(0xc89868)), box(cx(0), 1.05, cz(4), 3.2, 0.06, 1.6, trim(T.AQUA))); R.prop('cash_register', cx(0) + 0.7, cz(4), 90, { y: 1.1 }); R.shut(0, 4, 0, 4, 1.2);
        /* (the second pass: the boards on both walls and the wetsuit rail are the Meshy surfboards + wetsuit rail, SECOND below) */
        R.prop('office_plant', cx(2) + 1.15, cz(4) - 1.0);
        R.lamps([[cx(0), cz(2)], [cx(2), cz(2)]]);
    });
    /* 5 the boat repair (5 x 3; the door on square 2): the walk goes all round the hull */
    room('P09-08-B3', R => { const { P, cx, cz, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.TEAL, K.corr), mat(K.conc, T.GREY, 1.6), mat(K.corr, T.STEEL, 1.6));
        P.push(box(cx(0.5), 0, cz(0), 6.4, 0.9, 1.3, WOOD(0xb89060)), box(cx(0.5), 1.3, back + 0.05, 5.6, 1.2, 0.06, trim(0x40444c)));             // the workbench, its tool board
        [T.RED, T.YELLOW, T.STEEL, T.ORANGE].forEach((t, i) => P.push(A(box(cx(0.5) - 2.4 + i * 0.3, 1.5 + (i % 2) * 0.4, back + 0.1, 0.12, 0.5, 0.03, trim(t)), { n: 4, step: [1.3, 0, 0] })));
        P.push(box(cx(0.5) - 2.0, 0.9, cz(0), 0.7, 0.3, 0.5, trim(T.RED)), box(cx(0.5) + 1.6, 0.9, cz(0) + 0.1, 0.5, 0.2, 0.9, trim(T.STEEL)));
        R.shut(0, 0, 1, 0, 1.2);
        R.prop('outboard_motor', cx(4), cz(0), 180);                                                                                            // the engine on its stand (second pass: the Meshy outboard)
        P.push(A(cyl(cx(4) - 1.3, 0, cz(0), 0.08, 2.9, A(trim(T.YELLOW), { seg: 4, cap: false })), { n: 2, step: [2.6, 0, 0] }), box(cx(4), 2.9, cz(0), 3.0, 0.16, 0.16, trim(T.YELLOW)), box(cx(4), 1.7, cz(0), 0.04, 1.2, 0.04, trim(T.DARK)));   // the hoist
        R.shut(4, 0, 4, 0, 2.9);
        [-1.3, 1.3].forEach(dx => P.push(box(cx(2.5) + dx, 0.9, cz(1), 0.12, 0.1, 1.9, WOOD(0xb89060)), A(box(cx(2.5) + dx, 0, cz(1) - 0.8, 0.1, 0.9, 0.1, WOOD(0xb89060)), { n: 2, step: [0, 0, 1.6] })));   // the trestles
        R.prop('rowboat', cx(2.5), cz(1), 90, { y: 1.0 }); R.shut(2, 1, 3, 1, 1.8);
        P.push(A(box(cx(4), 0, cz(2), 3.0, 0.14, 0.5, WOOD(0xd8b078)), { n: 4, step: [0, 0.3, 0] }), A(box(cx(4), 0.15, cz(2) - 0.9, 3.0, 0.14, 0.5, WOOD(0xc8a068)), { n: 4, step: [0, 0.3, 0] }), A(box(cx(4), 0.15, cz(2) + 0.9, 3.0, 0.14, 0.5, WOOD(0xc8a068)), { n: 4, step: [0, 0.3, 0] }));   // the timber stack
        R.shut(4, 2, 4, 2, 1.3);
        R.prop('ship_anchor', cx(0), cz(2), 90); P.push(cyl(cx(0) + 0.9, 0, cz(2) + 0.7, 0.45, 0.22, A(WOOD(0xd8c090), { seg: 10 })), cyl(cx(0) - 0.8, 0, cz(2) - 0.8, 0.38, 0.3, A(WOOD(0xd8c090), { seg: 10 })));   // the spare anchor, coils of rope
        R.shut(0, 2, 0, 2, 1.9);
        [0, 1, 2].forEach(k => R.prop('office_locker', cx(2.5) - 0.85 + k * 0.85, back + 0.35, 180));
        R.prop('psx_metal_barrel_mp_1', cx(3) + 1.25, cz(2) + 1.2); R.prop('psx_metal_barrel_mp_3', cx(1) - 1.3, cz(2) + 1.2);
        R.lamps([[cx(1), cz(1)], [cx(3), cz(1) + 1.75]]);
    });
    /* 7 the staff apartments' ground floor (5 x 5; the door on square 0; 2026-11-14 the residents: the Pirate, the Chef and the Hippie sleep
       here, mondo 02:21). A flat under a ceiling at 3.3 m: the hall is column 0 from the door to the bedroom's door (square (0,1)), the walk to
       the stair is row 4; the kitchen, the table and the sofa on rows 2-3; the bedroom is rows 0-1 behind a wall: three singles on squares
       (2..4,0), their heads on the back wall, two wardrobes on (0..1,0), row 1 its walk. Every bed, wardrobe, table, counter, sofa on a whole
       square and shut; lamps, rugs, the nightstands, the guitar, the plant off centre. */
    room('P10-09-B2', R => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3, CH = 3.3, zw = cz(1) + 1.75, x0 = cx(1) - 1.75, e = 0.35;
        const plaster = wallM(0xf0e2c4, K.plaster), sea = mat(K.plaster, 0xb4d4cc, 1.8);
        R.liner(plaster, WOOD(0x5a8a7a, 1.9), null, CH + 0.1);
        P.push(box(0, CH, 0, W - 0.7, 0.06, D - 0.7, A({ under: true, roof: true, top: false, glow: 0.5 }, mat(KP.ceil, T.WHITE, 1.8))));          // the ground floor's ceiling
        R.rug(0, 0, W - 0.6, D - 0.6, WOOD(0xb88a5c, 1.8));                                                                                     // the floorboards
        /* the bedroom wall: from square 1 to the right wall, the hall's square 0 its door (a lintel over it) */
        P.push(box((x0 + W / 2 - e) / 2, 0, zw, W / 2 - e - x0, CH, 0.24, plaster), box((-W / 2 + e + x0) / 2, 2.5, zw, x0 + W / 2 - e, CH - 2.5, 0.24, plaster), box((-W / 2 + e + x0) / 2, 2.42, zw, x0 + W / 2 - e, 0.1, 0.3, WOOD(0x6a4a30)));
        R.line(x0, zw, W / 2, zw, CH);
        P.push(quad(0, 0, -D / 2 + e, W - 0.72, CH, 0, sea), quad(-W / 2 + e, 0, (zw - D / 2) / 2, zw + D / 2 - e, CH, 270, sea), quad(W / 2 - e, 0, (zw - D / 2) / 2, zw + D / 2 - e, CH, 90, sea), quad((x0 + W / 2 - e) / 2, 0, zw - 0.13, W / 2 - e - x0, CH, 180, sea));   // the bedroom's sea-glass walls
        /* the bedroom: three singles, a nightstand by each, two wardrobes, a window over each bed */
        [['psx_bed_5_1', 2], ['psx_bed_5_2', 3], ['psx_bed_5_3', 4]].forEach(b => { R.prop(b[0], cx(b[1]), cz(0), 180);
            P.push(quad(cx(b[1]), 1.35, -D / 2 + 0.37, 1.9, 1.35, 0, trim(T.WHITE)), quad(cx(b[1]), 1.42, -D / 2 + 0.38, 1.7, 1.2, 0, glowT(0xc4e4ff, 0.55)), box(cx(b[1]), 2.85, -D / 2 + 0.45, 2.3, 0.06, 0.06, trim(T.STEEL)));
            [-1, 1].forEach(k => P.push(A(box(cx(b[1]) + k * 1.08, 1.05, -D / 2 + 0.48, 0.12, 1.78, 0.08, trim([0xd06030, 0x3060a0, 0x60a040][b[1] - 2])), { n: 3, step: [k * 0.1, 0, 0.03] }))); });   // the curtains, hung from the rail in folds
        R.shut(2, 0, 4, 0, 1.0);
        [cx(2) + 1.75, cx(3) + 1.75].forEach(x => R.prop('psx_bedside_table_1', x, back + 0.3, 180));
        R.prop('table_lamp', cx(3) + 1.75, back + 0.3, 180, { y: 0.64 }); R.prop('lava_lamp', cx(2) + 1.75, back + 0.3, 0, { y: 0.64 });
        R.prop('psx_wardrobe_mp_1', cx(0), cz(0), 180); R.prop('psx_wardrobe_mp_1_2', cx(1), cz(0), 180); R.shut(0, 0, 1, 0, 2.1);
        R.prop('instrument_guitar', cx(1) + 1.4, back + 0.35, 180);                                                                             // the Hippie's guitar against the wall
        R.prop('ships_bell', W / 2 - 0.38, cz(0) + 1.3, 270, { y: 1.55 });                                                                     // the Pirate's bell on the wall by his bed
        P.push(quad(cx(3), 0.07, cz(1) - 0.6, 9.2, 1.1, 0, A(mat(KP.rubber, 0x2c5868, 1.7), { flat: true })), quad(cx(2) - 1.1, 0.075, cz(0) + 0.2, 0.9, 1.6, 0, A(mat(KP.rubber, 0xd89040, 1.7), { flat: true })));   // a runner, the Hippie's rug
        /* the living room: the TV on square (1,2), the sofa facing it on (2,2), the table on (2,3) with three chairs; the kitchen on the right wall */
        R.prop('psx_tv_table_1', cx(1), cz(2), 90); R.prop('psx_tv_mp_1', cx(1), cz(2), 90, { y: 0.74 }); R.prop('psx_sofa_1', cx(2), cz(2), 270); R.shut(1, 2, 2, 2, 1.0);
        P.push(quad(cx(1.5), 0.07, cz(2) + 0.2, 2.8, 2.2, 0, A(mat(KP.rubber, 0xc8783a, 1.7), { flat: true })));
        R.prop('psx_dinner_table_1', cx(2), cz(3), 0); R.prop('psx_chair_mp_1', cx(2) - 0.85, cz(3), 90); R.prop('psx_chair_mp_1', cx(2) + 0.85, cz(3), 270); R.prop('psx_chair_mp_1', cx(2), cz(3) + 0.8, 0); R.shut(2, 3, 2, 3, 0.9);
        R.prop('sink_row', cx(4), cz(2), 270); R.prop('kitchen_range', cx(4), cz(3), 270); R.shut(4, 2, 4, 3, 1.0);
        P.push(quad(W / 2 - 0.37, 0.95, cz(2.5), 6.6, 0.75, 90, mat(KP.subwayB, T.WHITE, 1.9)), box(W / 2 - 0.5, 1.8, cz(2.5), 0.3, 0.05, 5.0, WOOD(0x7a5030)));   // the tiles, a shelf
        [T.RED, T.LEMON, T.AQUA, T.HOT].forEach((t, i) => P.push(cyl(W / 2 - 0.5, 1.85, cz(2.5) - 1.8 + i * 1.2, 0.09, 0.22, A(trim(t), { seg: 6 }))));   // jars on it
        /* the hall: letter boxes by the door, a plant; the stair cupboard fills the front right square (the tower's foot) */
        P.push(A(box(-W / 2 + 0.42, 1.25, cz(4) - 1.2, 0.12, 0.34, 0.42, trim(T.STEEL)), { n: 3, step: [0, 0, -0.48] }));
        R.prop('potted_plant', cx(0) - 1.2, cz(3) + 1.3);
        /* THE SKYLINE (11-23): the Hole Condo's lift, up from the hall (the tower stands on this roof): steel doors on the left wall, the floor light over them */
        P.push(box(-W / 2 + 0.38, 0, cz(3) - 0.3, 0.06, 2.7, 2.5, trim(0x50545c)), box(-W / 2 + 0.43, 0, cz(3) - 0.82, 0.04, 2.4, 1.0, trim(T.STEEL)), box(-W / 2 + 0.43, 0, cz(3) + 0.22, 0.04, 2.4, 1.0, trim(T.STEEL)), box(-W / 2 + 0.42, 2.8, cz(3) - 0.3, 0.05, 0.2, 0.5, { tint: T.ORANGE, glow: 1 }));
        P.push(box(cx(4) + 0.15, 0, cz(4) + 0.15, 3.2, CH, 3.2, wallM(T.CORAL, K.plaster)), box(cx(4) - 1.63, 0, cz(4), 0.05, 2.3, 1.1, trim(T.MINT))); R.shut(4, 4, 4, 4, CH);
        R.lamps([[cx(3), cz(0) + 0.6], [cx(0.5), cz(0.5)], [cx(1.5), cz(2.5)], [cx(4), cz(2.5)], [cx(0), cz(4)], [cx(2), cz(4)]], CH);
    });
    /* 6 the harbour master (2 x 2; the door on square 0): the tower's foot fills the front right square, the chart table the back right */
    room('bay-harbourmaster', R => { const { P, cx, cz, W, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.WHITE, K.plaster), WOOD(0x8a6a4a, 1.9), mat(KP.ceil, T.WHITE, 1.8));
        R.rug(cx(0), 0, 2.4, D - 1.2, mat(KP.rubber, 0xb83848, 1.7));
        P.push(box(cx(1) + 0.05, 0, D / 2 - 1.72, 3.3, R.H, 3.2, A(wallM(T.WHITE, K.plaster), { faces: 'bl', top: false })), box(cx(1) - 1.62, 0, D / 2 - 1.6, 0.05, 2.2, 1.0, trim(T.NAVY)));   // the tower's foot, its door
        R.shut(1, 1, 1, 1, 3);
        P.push(box(cx(1), 0, cz(0), 2.7, 1.0, 1.7, WOOD(0xa87850)), { s: 'quad', flat: true, p: [cx(1) - 0.2, 1.02, cz(0)], size: [1.7, 1.2], tint: 0xf4ecd0 }, { s: 'quad', flat: true, p: [cx(1) - 0.3, 1.03, cz(0) + 0.1], size: [0.9, 0.6], tint: T.AQUA });   // the chart table, a chart
        R.prop('retro_radio', cx(1) + 0.95, cz(0) - 0.3, 180, { y: 1.02 }); R.shut(1, 0, 1, 0, 1.2);
        R.prop('filing_cabinet', cx(0) - 0.9, back + 0.35, 180); R.prop('filing_cabinet', cx(0) - 0.05, back + 0.35, 180);
        R.prop('brass_telescope', -W / 2 + 0.85, cz(0) + 1.3, 270);
        R.lamps([[cx(0), cz(0.5)]]);
    });
    /* THE SKYLINE (11-23): the Food Hall Condos' lobby (4 x 8; the door on square 3, the food hall's east door): the walk is the door's column, door
       to back wall, and the back row; the lifts on the back wall, the concierge's desk on squares 0..1 of row 4, a sofa corner at the back */
    room('bay-condos-lobby', R => { const { P, cx, cz, D } = R, back = -D / 2 + 0.3;
        R.liner(wallM(T.CREAM, K.plaster), mat(K.marble, T.AQUA, 1.8), mat(KP.ceil, T.WHITE, 1.8));
        R.rug(cx(3), 0, 2.3, D - 1.2, mat(KP.rubber, 0x2a8a90, 1.7));                                                                              // the runner, door to lifts
        [1, 2].forEach(k => P.push(box(cx(k), 0, back + 0.02, 2.5, 2.7, 0.06, trim(0x50545c)), box(cx(k) - 0.52, 0, back + 0.07, 1.0, 2.4, 0.04, trim(T.STEEL)), box(cx(k) + 0.52, 0, back + 0.07, 1.0, 2.4, 0.04, trim(T.STEEL)), box(cx(k), 2.8, back + 0.05, 0.5, 0.2, 0.05, { tint: T.ORANGE, glow: 1 })));   // the lifts
        P.push(box(cx(0.5), 0, cz(4), 6.4, 1.05, 1.4, mat(K.marble, T.WHITE, 1.8)), box(cx(0.5), 1.05, cz(4), 6.7, 0.08, 1.7, trim(T.AQUA)));   // the concierge's desk
        R.shut(0, 4, 1, 4, 1.2); R.prop('exec_chair', cx(0.5), cz(4) - 1.2, 0);
        P.push(A(box(-R.W / 2 + 0.42, 1.2, cz(6) - 1.0, 0.12, 0.34, 0.42, trim(T.STEEL)), { n: 4, step: [0, 0, 0.48] }), A(box(-R.W / 2 + 0.42, 1.6, cz(6) - 1.0, 0.12, 0.34, 0.42, trim(T.STEEL)), { n: 4, step: [0, 0, 0.48] }));   // the letter boxes
        R.prop('psx_sofa_1', cx(0), cz(1), 90); R.prop('psx_sofa_3', cx(0), cz(2), 90); R.shut(0, 1, 0, 2, 1.0);
        R.prop('office_plant', cx(0) - 1.1, back + 0.6); R.prop('office_plant', cx(3) + 1.2, back + 0.6); R.prop('office_plant', cx(2) + 1.2, cz(7) + 1.1);
        R.lamps([1, 3, 5, 7].map(r => [cx(3), cz(r)]).concat([[cx(1.5), cz(0)]]));
    });
    /* 7 the market hall (5 x 3, open): the stalls stand on squares 0, 2, 4 of the back row; a till on each, a crate stack on the middle of the front row's square 2 */
    room('P08-09-B1', R => { const { P, cx, cz } = R;
        [0, 2, 4].forEach(k => { R.prop('cash_register', cx(k) + 0.05, cz(0), 180, { y: 1.0 }); R.shut(k, 0, k, 0, 1.2); });
        P.push(box(cx(2), 0, cz(2), 2.6, 0.9, 2.6, WOOD(0xc49a62)), box(cx(2) - 0.5, 0.9, cz(2) + 0.4, 1.3, 0.8, 1.3, A(WOOD(0xd8b078), { ry: 15 })), box(cx(2) + 0.7, 0.9, cz(2) - 0.6, 0.9, 0.35, 0.7, trim(T.ORANGE)));
        R.shut(2, 2, 2, 2, 1.7);
    });
    console.warn('[bayside interiors]', JSON.stringify(n));
}

/* ── ONE BEACH, THE SHORELINE (2026-11-20). COAST = the waterline, [square row cy, square column cx] in this file's frame (Entertainment's rows are
   48..96 here, Bayside's 96..144), joined by a smooth curve (`waterAt`). The Shore's bay: out of the Cove's corner, in past the huts and the
   surf, out again to the mole's head. Bayside's bay: tight against the mole (the yachts need their water), widest off the lifeguard station,
   in to the canal's mouth and the grill deck. MOLE = the breakwater: planks from the boardwalk to square x1, a round head (hx, hy, radius hr m). ── */
const COAST = {
    /* (the first point lies ON the Cove's own waterline, a circle of 32 m round (310, -94) here, 20 degrees west of its south point, and the curve leaves it
       along the circle's own tangent, so the Cove's arc and the Shore's sweep are one line with no corner: mondo 11-20, "that slight bend still looks stupid") */
    shore: [[53.74, 157.46], [54.6, 159.7], [55.8, 162.0], [57.4, 164.3], [59.6, 166.3], [62.5, 167.5], [66, 167.6], [71, 166.6], [76, 165.4], [82, 165.0], [88, 166.2], [93, 167.4], [96.5, 168.2]],
    bay: [[98.1, 155.4], [102, 155.3], [106, 155.6], [110, 156.6], [116, 159.4], [121, 159.0], [126, 156.4], [131, 154.2], [136, 153.2]],
};
const MOLE = { x1: 166, hx: 168, hy: 97, hr: 10.5 };
function waterAt(pts, cy) {   // the waterline's column on row cy (a cubic through the points, each point's slope from its two neighbours)
    const n = pts.length; if (cy <= pts[0][0]) return pts[0][1]; if (cy >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (i < n - 2 && cy > pts[i + 1][0]) i++;
    const m = k => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const h = pts[i + 1][0] - pts[i][0], t = (cy - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * pts[i + 1][1] + (t3 - t2) * h * m(i + 1);
}
/* the sea along one stretch: a round sink every few metres, its rim on the curve's landward side so the water stands ON the curve (the sea's
   -1.45 lies 0.442 of the way down a bank that falls 0 -> DEEP); `capN` / `capS` (metres, this file's frame) = lines no sink may cross, so
   near them the circles shrink (and their banks with them: the sand steepens against a wall, as it does at a real breakwater). Behind each
   circle a flat deep band runs out past the room's east edge. */
function coastCut(ctx, pts, o) {
    const { lateRows, gx, r3 } = ctx, XE = gx(144 + EAST), RMAX = 40, BANK = 16, WATER = 0.442;
    const rowOf = z => (z + 252) / 3.5, xw = z => gx(waterAt(pts, rowOf(z)));
    const z0 = gx(pts[0][0]), z1 = gx(pts[pts.length - 1][0]); let n = 0;
    for (let z = z0; z <= z1 + 0.01;) {
        const sl = (xw(z + 0.5) - xw(z - 0.5)), nl = Math.hypot(1, sl), nx = 1 / nl, nz = -sl / nl;   // the seaward normal
        /* (the cap is kept by the circle's FAR side: where the coast turns and the normal leans toward the line, the circle's middle lies nearer to it) */
        let R = RMAX; if (o.capN != null) R = Math.min(R, (z - o.capN) / (1 + Math.max(0, -nz))); if (o.capS != null) R = Math.min(R, (o.capS - z) / (1 + Math.max(0, nz)));
        const step = (R < 16 || Math.abs(sl) > 0.6) ? 1.75 : 3.5;
        if (R >= 3) {
            const edge = Math.min(BANK, R * 0.9);
            const rx = xw(z) - nx * WATER * edge, rz = z - nz * WATER * edge;                                                      // the rim's point
            lateRows.push({ k: 'plateau', x: r3(rx + nx * R), z: r3(rz + nz * R), r: r3(R), h: DEEP, sink: true, edge: r3(edge), absY: true });
            const bx = rx + nx * Math.min(R, 33);
            lateRows.push({ k: 'plateau', x: r3((bx + XE + 20) / 2), z: r3(z), w: r3(XE + 20 - bx), d: r3(step + 1.2), h: DEEP, sink: true, edge: 0.4, absY: true });
            n++;
        }
        z += step;
    }
    console.warn('[bayside coast]', n, 'round cuts along', pts.length, 'points');
}
function beach(ctx, push, ghost) {
    const { lateRows, props, take, gc, gx, r3, N, paintCell } = ctx;
    const X0 = gx(144), XB = gx(146), XE = gx(144 + EAST), Z0 = gx(8 * N), Z1 = gx(12 * N);     // the city's east edge, the sea wall, the room's east edge; Bayside's north and south
    const rect = (x0, z0, x1, z1, h, o) => lateRows.push(Object.assign({ k: 'plateau', x: r3((x0 + x1) / 2), z: r3((z0 + z1) / 2), w: r3(x1 - x0), d: r3(z1 - z0), h, absY: true }, o));   // absY: the beach is at sea level whatever the city's levels beside it
    const ZN = Z0 + 7, ZS = gx(136), XG = gx(158), XD = gx(151.5);                              // the mole's south side; the grill deck's north side and east side; where the shelf starts down
    /* the water: north of Bayside (under the quay wall), the shelf, the deep, east of the mole's arm, east of the grill deck */
    /* THE LEVELS: the ground east of the city would carry the edge plot's level out to sea (the Marina plot stands a level up), so the whole
       beach strip is first cut flat to level 0; the Marina's way out comes down a ramp across the boardwalk's width */
    rect(X0 + 0.4, Z0 - 0.5, XE + 2, Z1 + 2, 0, { sink: true, edge: 0.3 });   // (2026-11-15: half a metre past Z0, so this cut and the bay's cut north of it overlap: where the two met on z = Z0 exactly neither one cut, and a rim of the city's level, 5 m high, stood the whole length of the mole's north side)
    { const lv = (ctx.lvOf && ctx.plotOf['P11-08']) ? ctx.lvOf(ctx.plotOf['P11-08']) * ctx.LEVELS.M : 0;
      if (lv > 0) lateRows.push({ k: 'ramp', x0: r3(X0 + 0.2), z0: gx(8 * N + 6), x1: r3(XB - 0.4), z1: gx(8 * N + 6), w: 7, h0: lv, h1: 0, edge: 0.2, absY: true }); }
    /* THE NORTH BEACH (2026-11-15, mondo: "Beach needs to extend to the entertainment district, cliffs at that end of the beach"; his OK on the
       Hollywood Hills plan 2): the boardwalk, the sea wall and the sand run on north of the mole, along Entertainment's four plot rows, to the
       city's north line, where the hills fall into the bay (bake-disaster-city.js EDGES.n: the range runs across the strip now). ZNN = that line
       in this file's frame (Entertainment stands straight north of Bayside: squares cy 4N..8N here). Was: open water under a quay wall. */
    const ZNN = gx(4 * N);
    rect(X0 + 0.4, ZNN - 2, XB + 0.2, Z0, 0, { sink: true, edge: 0.3 });        // the boardwalk on its sea wall (the city's level 0)
    /* THE SHORE IS THIS BEACH (2026-11-16, mondo: "the city has its own beach and you just made a beach, its supposed to be the same ... combine it
       ... make it bigger"): the north beach is THE SHORE now (districts/W.js stands the Beach zone's Shore here: the huts, the snow cone stand, the
       lifeguard hut, the court, the palms, the tide pools). Its sand is WIDE (17 squares) and stands at the boardwalk's own level, falling to the
       sea in its last squares; no sea wall drop, so no ramps and no rail on this stretch (the room is 32 squares past the plots for it, was 20). */
    rect(XB, ZNN - 2, XE + 2, Z0, 0, { sink: true, edge: 0.3 });                // the Shore's sand, level with the boardwalk
    /* ONE BEACH, THE SHORELINE IS A CURVE (2026-11-20, mondo: "the shoreline is all messed up and has sharp cuts and long thin parts that stick out
       for no reason"). What was wrong: the sea was cut with RECTANGLES, each with a 12 m bank on all four sides, so wherever two cuts met the bank
       of each stood up between them as a wall of sand running out to sea (two off the mole, one off the grill deck), and the waterline was three
       straight lines with square corners. Now the waterline is ONE CURVE a stretch (COAST: the Shore's bay north of the mole, Bayside's bay
       south of it), cut by `coastCut` as a run of overlapping ROUND sinks whose rims follow the curve (the sea is whatever any of them covers,
       so no rim stands up inside the water), with flat deep bands behind them out past the room's edge. What stands in the water is RAISED
       again after the cuts (the mole, its head, the marina arm, the grill deck), so each keeps a clean wall. */
    rect(XB, ZN, XE + 20, ZS, SHELF, { sink: true, edge: 0.3 });                // Bayside's sand, a step under the sea wall (as before)
    coastCut(ctx, COAST.bay, { capN: Z0, capS: Z1 });                           // …its bay (no cut north of the mole, none south of the grill deck)
    coastCut(ctx, COAST.shore, { capN: ZNN - 16 });                             // the Shore's bay
    rect(gx(163), ZNN - 16, XE + 16, gx(52), DEEP, { sink: true, edge: 12 });   // the open water north of it, to the Hills' foot. Its west bank and its south bank lie wholly inside the Cove's round cut and the first circles' deep water, so neither stands up as a bar
    /* THE COVE (2026-11-16, mondo: "at the end of the beach/shore, at the north, where it meets the hills, there are hard right angles and straight lines ...
       that would be a good spot to turn into a cove"): the sand's north end was a square corner in the sea on the room's old north line. One ROUND sink
       bites the bay out of that corner, on both sides of the line (districts/N.js `cove` holds its place and size and builds the rest: the crescent of
       sand under the cliff, the rock headland round it). ZNN - 10 = the bay's middle, 10 m north of the line in this file's frame. */
    { const CV = require('./N.js').cove, sinkR = CV.r + CV.bank * 0.442;   // the waterline (-1.45 on a bank that falls 0 -> DEEP over `bank` metres) stands 0.442 of the bank inside the sink's rim
      lateRows.push({ k: 'plateau', x: r3(CV.x), z: r3(ZNN + (CV.z + 252)), r: r3(sinkR), h: DEEP, sink: true, edge: CV.bank, absY: true }); }
    rect(XG, ZS - 0.4, XE + 20, Z1 + 2, DEEP, { sink: true, edge: 0.4 });       // east of the grill deck
    /* THE MOLE (the boardwalk's level, planks): out from the boardwalk to a ROUND HEAD in the open water, where THE LIGHTHOUSE stands (mondo 11-20:
       "the lighthouse is too small": the 11 m light stood on the marina arm's 6 m head; the tall one, 30 m, has a head of its own, 21 m across,
       seen from both bays). The arm south of it is the marina's jetty (the yachts lie along it); its small head keeps a bench and a glass. */
    rect(XB, Z0, gx(MOLE.x1), ZN, 0, { id: 'dc:mole', edge: 0.4 });
    lateRows.push({ k: 'plateau', id: 'dc:mole:head', x: gx(MOLE.hx), z: gx(MOLE.hy), r: MOLE.hr, h: 0, edge: 0.4, absY: true });
    rect(gx(159), ZN - 0.5, gx(161), gx(104), 0, { edge: 0.4 });
    lateRows.push({ k: 'plateau', x: gx(160), z: gx(105), r: 6.2, h: 0, edge: 0.4, absY: true });
    rect(XB, ZS, XG, Z1 + 1.5, 0, { id: 'dc:grill:deck', edge: 0.4 });           // the grill deck (HQ_CITY_RESIDENTS.walkOn names it and the mole: residents walk them)
    /* the ramps down to the sand, off the boardwalk at each way out of the city */
    const RAMPS = [gx(9 * N + 10), gx(10 * N + 10), gx(11 * N + 3.5)];   // (THE SKATE PARK, 2026-11-16: the first one, at row 8N+6, stood where the park's pad is now; the pad meets the boardwalk level and its bank is the way down)   // (the fourth one square south, 2026-11-15: THE CANAL's mouth runs through the sand on squares 133-134, districts/L.js)
    const RAMPS_N = [];   // THE SHORE (2026-11-16): the sand stands at the boardwalk's level here, no ramp (was one at each plot row)
    RAMPS_N.forEach(z => lateRows.push({ k: 'ramp', x0: XB - 0.2, z0: r3(z), x1: r3(XB + 7), z1: r3(z), w: 3.5, h0: 0, h1: SHELF, edge: 0.2, absY: true }));
    RAMPS.forEach(z => lateRows.push({ k: 'ramp', x0: XB - 0.2, z0: r3(z), x1: r3(XB + 7), z1: r3(z), w: 3.5, h0: 0, h1: SHELF, edge: 0.2, absY: true }));
    /* the pier (the mall's axis: rows 5-6 of the row-10 plots), its head, the bait hut's bit of deck */
    const ZP = gx(10 * N + 6), XH0 = gx(157), XH1 = gx(163);
    lateRows.push({ k: 'deck', x0: XB - 0.3, z0: ZP, x1: XH0, z1: ZP, w: 7, y: 0, absY: true }, { k: 'deck', x0: XH0, z0: ZP, x1: XH1, z1: ZP, w: 21, y: 0, rails: false, absY: true }, { k: 'deck', x0: gx(152), z0: r3(ZP - 7), x1: gx(154), z1: r3(ZP - 7), w: 7, y: 0, rails: false, absY: true });
    push('bay-pier', XB, ZP, 0, B.pier(XH0 - XB, 7));
    push('bay-pavilion', (XH0 + XH1) / 2, ZP, 0, B.pavilion()); ghost((XH0 + XH1) / 2, ZP, 2.6, 1.0);
    push('bay-bait', gx(153), ZP - 7.6, 0, B.bait()); ghost(gx(153), ZP - 7.6, 4.2, 2.6);
    /* the ground sheets: planks (the boardwalk, the grill deck, the mole since THE WIDE BOARDWALK below), sand (the shelf and the bay's floor) */
    for (let cy = 8 * N; cy < 12 * N; cy++) for (let cx = 144; cx < 144 + EAST; cx++) {
        const mole = (cy < 8 * N + 2 && cx >= 146 && cx < MOLE.x1) || (cx >= 159 && cx < 161 && cy < 8 * N + 8) || (Math.hypot(cx + 0.5 - 160, cy + 0.5 - (8 * N + 9)) < 2.2);
        if (Math.hypot(cx + 0.5 - MOLE.hx, cy + 0.5 - MOLE.hy) * 3.5 < MOLE.hr + 0.6) { paintCell(cx, cy, 'urban:ConcreteStriped2a'); continue; }   // the light's head: concrete
        const deck = cx < 146 || (cy >= 136 && cx < 158);
        paintCell(cx, cy, (mole && cx >= 146) || deck ? 'wood_planks' : 'desert');   // (THE WIDE BOARDWALK: the mole is planks too, was 'urban:ConcreteStriped2a')
    }
    for (let cy = 4 * N; cy < 8 * N; cy++) for (let cx = 144; cx < 144 + EAST; cx++) paintCell(cx, cy, cx < 146 ? 'wood_planks' : 'desert');   // THE NORTH BEACH: planks and sand
    /* THE WIDE BOARDWALK (2026-11-16, mondo, a picture of the coast road with the ground east of it circled, the mole and its arm too: "this whole
       ground right here that is between the road and the beach, can we make it wooden planks so its like a boardwalk, only along one side of that
       street, closest to the beach. but keep the ground under industrial as is, concrete"). Every OPEN square (yard '.', pavement 'P' or edge band '#'; a building's
       floor and its door square keep their own) between the coast road and the old two-square boardwalk is planks: squares cx 140-143 beside the
       carriageway (cx 136-139), down Bayside's four plots and up the road's last rows in Entertainment; north of the road's corner (Entertainment's
       row 40) the line is cx 139, the east side of that district's lane, so the ground round its beach-front buildings is planks as well. Nothing
       west of the road is touched, and nothing south of Bayside's last row: Industrial's ground stays concrete. Paint only: no height, wall, prop
       or square changes. (A tree's soil bed is painted by the tool after this, so the palms keep their sand.) */
    { const open = (cx, cy) => '.P#'.indexOf(ctx.cellAt(cx, cy)) >= 0; let n = 0;   // ('#' = a plot's edge band: ground too, under its fence or hedge)
      for (let cy = 4 * N; cy < 12 * N; cy++) for (let cx = (cy < 4 * N + 40 ? 139 : 140); cx < 144; cx++) if (open(cx, cy)) { paintCell(cx, cy, 'wood_planks'); n++; }
      for (let cy = 8 * N; cy < 12 * N; cy++) for (let cx = 140; cx < 144; cx++) if ('ID'.indexOf(ctx.cellAt(cx, cy)) >= 0) { paintCell(cx, cy, 'wood_planks'); n++; }   // MALL, ROAD, BEACH (2026-11-20): the strip's buildings are gone (last()), their floors are boardwalk
      console.warn('[bayside boardwalk]', n, 'squares of planks between the coast road and the beach'); }
    /* (THE SHORE: no rail between the boardwalk and the sand on the north stretch: you step off the boards onto the beach anywhere) */
    for (let cy = 4 * N + 2; cy < 8 * N; cy += 3) props.push({ key: 'palm_tree', x: r3(X0 + 0.9), z: gx(cy) });
    for (let cy = 4 * N + 4; cy < 8 * N - 3; cy += 9) props.push({ key: 'city_bench', x: r3(XB - 1.0), z: gc(cy), face: 90 });
    props.push({ key: 'signpost', x: gc(144), z: gc(4 * N + 2), face: 0 });   // (THE SHORE: the north stretch's umbrellas, chair, boat and buoys are districts/W.js' now)
    /* the promenade's rail along the sea wall, open at the ramps, the pier and the mole */
    const gaps = RAMPS.map(z => [z - 2, z + 2]).concat([[ZP - 3.7, ZP + 3.7], [Z0, ZN + 0.2], [ZS, Z1], [gx(SKATE.cy0), gx(SKATE.cy1 + 1)]]);   // (the skate park's whole side is open to the boardwalk)
    { let z = Z0; const cuts = gaps.slice().sort((a, b) => a[0] - b[0]); cuts.push([Z1, Z1]);
      cuts.forEach(g => { if (g[0] - z > 1) lateRows.push({ k: 'rail', x0: r3(XB - 0.25), z0: r3(z), x1: r3(XB - 0.25), z1: r3(g[0]), model: 'spear' }); z = Math.max(z, g[1]); }); }
    /* the life on it */
    for (let cy = 8 * N + 1; cy < 12 * N; cy += 3) props.push({ key: 'palm_tree', x: r3(X0 + 0.9), z: gx(cy) });
    for (let cy = 8 * N + 4; cy < 12 * N - 9; cy += 6) props.push({ key: 'city_bench', x: r3(XB - 1.0), z: gc(cy), face: 90 });
    const sand = (cx, cy) => [gc(cx), gc(cy)];
    [[147, 128], [150, 121], [149, 116], [147, 123], [149, 129], [149, 131], [147, 133]].forEach((c, i) => { const q = sand(c[0], c[1]);
        props.push({ key: 'pool_umbrella', x: q[0], z: q[1] }, { key: 'pool_lounger', x: gc(c[0] + 1), z: q[1], face: 90 }, { key: 'pool_lounger', x: gc(c[0] + 1), z: gc(c[1] + 1), face: 90 }); });
    props.push({ key: 'lifeguard_chair', x: gc(151), z: gc(8 * N + 16), face: 90 }, { key: 'lifeguard_chair', x: gc(150), z: gc(10 * N + 13), face: 90 });
    props.push({ key: 'rowboat', x: r3(gc(151) + 0.4), z: gc(8 * N + 4), face: 70 }, { key: 'rowboat', x: gc(150), z: gc(11 * N + 1), face: 110 });
    for (let i = 0; i < 5; i++) { const cy = 8 * N + 5 + i * 7.5; props.push({ key: 'sea_buoy', x: gx(waterAt(COAST.bay, cy) + 3.2), z: gx(cy) }); }   // (ONE BEACH: the swim line follows the curved shore, 11 m out)
    push('bay-net', gc(148), gx(9 * N + 7), 90, B.net(), SHELF);   // (one square south since THE SKATE PARK: the park's bank lands on squares 111-112)
    push('bay-lifeguard', gc(148), gx(10 * N + 2), 270, B.lifeguard(), SHELF); ghost(gc(148), gx(10 * N + 2), 3.4, 3.0);   // (ONE BEACH, mondo 11-20 "there are huts not on the ground": a drawn row stands at its own `y`, and these were typed at the boardwalk's 0 over sand that lies at -1.05: the stilts ended a metre up in the air)
    /* the light on the mole's head (the Marina lookout's own lighthouse moves out here: its yard square is taken, so the city's is skipped) */
    take(11 * N + 9, 8 * N + 5); take(11 * N + 10, 8 * N + 5); take(11 * N + 9, 8 * N + 6); take(11 * N + 10, 8 * N + 6);
    props.push({ key: 'lighthouse_tall', x: gx(MOLE.hx), z: gx(MOLE.hy), face: 90 });   // ONE BEACH (2026-11-20): the tall light on the mole's own head (data.js catalogue `lighthouse_tall`, 30 m)
    props.push({ key: 'city_bench', x: gx(160), z: gx(105.6), face: 180 }, { key: 'coin_telescope', x: r3(gx(160) + 2.6), z: gx(105.9), face: 180 });   // the marina arm's head, where the small light stood
    /* the grill: the BurgerPiz at its own size on the deck, its long windowed front to the beach */
    props.push({ key: 'city_burgerpiz', x: gx(152), z: gx(140.5), face: 180 });
    skatePark(ctx, push);
    /* ONE BEACH (2026-11-20, mondo: "combine the best parts of them"): WHAT THE BEACH ZONE'S SHORE HAD AND THE CITY'S BEACH DID NOT. The Shore's rows south
       of the Lifeguard Hut (docs/areas/beach/districts/S.js rows 72+: the Dunes, the Sandbar, the fishermen's camp, the chest by the wrecked boat) had
       no place in the city (districts/W.js left them out) and stood only in the sea room, which has no shore now. They stand on Bayside's sand, set by hand:
         THE DUNE: a ridge of sand on the wide part of the beach (a `hill` over the sand), dry scrub on it, a bench and a brass telescope on its crest (the
           Shore's "high bench and its glass": the one height on this beach, and it looks out over both bays to the lighthouse);
         THE SANDBAR: a bar awash out in the bay, 25 m off the dune (swim or sail to it): the low-water life and the starfish who lives there;
         THE FISHERMEN'S CAMP: under the mole, beside the hauled-up boat that already lay there;
         THE CHEST: half dug out of the dune's seaward foot, beside a wrecked rowboat. */
    { const sq = (cx, cy, key, o) => props.push(Object.assign({ key, x: gx(cx), z: gx(cy) }, o || {}));
      lateRows.push({ k: 'hill', id: 'dc:beach:dune', x: gx(154.6), z: gx(116), r: 8.5, rz: 15, h: 1.9 }, { k: 'hill', id: 'dc:beach:dune2', x: gx(153.6), z: gx(121.2), r: 5.5, rz: 7, h: 1.1 });
      sq(154.6, 115.4, 'park_bench', { face: 90 }); sq(154.9, 116.9, 'brass_telescope', { face: 90 }); sq(153.4, 113.2, 'fallen_log', { face: 30 });
      [[153.2, 112], [155.8, 113.6], [153.3, 117.8], [155.6, 119.4], [153.9, 121.6], [152.6, 120.2], [156.2, 116.2]].forEach((q, i) => sq(q[0], q[1], 'psxg_dead_bush_' + (1 + i % 2), { face: i * 67 % 360 }));
      ctx.npcSpots.push({ x: gx(154.2), z: gx(116.2), face: 90, race: 'homosapien' });
      lateRows.push({ k: 'plateau', id: 'dc:beach:sandbar', x: gx(165), z: gx(114), r: 17, rz: 9, rot: 20, h: -1.05, edge: 5, blend: 'ground', absY: true });
      sq(164.2, 113.6, 'ocean_starfish', { face: 40 }); sq(166.6, 114.6, 'ocean_conch', { face: 200 }); sq(165.6, 113.3, 'ocean_seal_resting', { face: 250 }); sq(163.4, 114.4, 'ocean_crab', { face: 120 }); sq(167.3, 113.9, 'ocean_sand_dollar_3');
      ctx.npcSpots.push({ x: gx(165), z: gx(114.1), face: 270, race: 'starfish' });
      sq(152.6, 102.6, 'camping_tent', { face: 60 }); sq(153.7, 104.2, 'meshy_campfire_ring'); sq(154.2, 105.2, 'fallen_log', { face: 100 }); sq(152.2, 100.9, 'lobster_traps', { face: 20 }); sq(153.1, 100.5, 'lobster_traps', { face: 75 }); sq(152.1, 104.4, 'wooden_bucket');
      sq(157.6, 118.6, 'sea_chest', { face: 140, y: -0.25 }); sq(157.9, 120.6, 'meshy_rowboat', { face: 200 }); sq(157.2, 119.6, 'psx_glass_bottle_1'); sq(158.2, 117.9, 'ocean_conch'); }
}
/* ── THE SKATE PARK (2026-11-16, mondo: "yeah add a skatepark", on the map pass audit: the plot-built world had 5 skate pieces in all; the
   new units thread's plan puts the Skater's home here, a beach skate park beside the boardwalk). On the sand east of the boardwalk, squares
   cx SKATE.cx0..cx1 x cy SKATE.cy0..cy1: a concrete pad at the boardwalk's level (0), so the boardwalk runs straight onto it, its spear rail open
   along the whole side. On it, north to south:
     - THE BOWL: one round sunk bowl (6 m radius, 1.2 m deep, a 3 m transition all round; its floor stays over the sea's -1.45);
     - THE FUNBOX: a block 0.6 m high on squares cx 147-149 x cy 105-106, a half-square bank on every side, a pipe rail along its flat top;
     - THE FLAT BAR: a pipe rail 0.4 m high down the middle of column cx 150, rows 104-106;
     - THE MINI RAMP: two quarter pipes facing each other across the pad on rows 107-110;
     - THE BANK: a two-square ramp off the pad's south side down to the sand, a handrail down its middle line.
   Every rail runs on a square line or a square's middle, whole squares long (the Skater's grind and the board's read the same `rail` rows);
   a pipe rail (no model, under 0.7 m) is a grind only, never a wall. Nothing else stands on the pad, so every kicker's lane is clear
   (HQ_TERRAIN_RULES rampRunUp). The umbrellas, the lifeguard chair and the rowboat that stood here moved down the sand; the net one square. ── */
const SKATE = { cx0: 146, cx1: 150, cy0: 99, cy1: 110 };
function skatePark(ctx, push) {
    const { lateRows, props, gc, gx, r3, paintCell } = ctx, S = SKATE;
    const rail = (x0, z0, x1, z1, h) => lateRows.push({ k: 'rail', id: 'dc:skate:rail', x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), h });
    /* ONE BEACH (2026-11-20, mondo: "the skate park is all messed up and has rails floating in the above the ground"): the tool lifts every drawn
       row by the level of the plot whose strip it stands on, and the pad lies on the Marina plot's strip (a level up, 1.75 m) though the pad itself is
       cut to 0: the coping, the funbox's iron, the bar's posts and the sign all hung 1.75 m over the concrete. Each row takes that level back off
       (as the yachts do), so the steel sits on the pad. */
    const lv = (ctx.lvOf && ctx.plotOf['P11-08']) ? ctx.lvOf(ctx.plotOf['P11-08']) * ctx.LEVELS.M : 0, push0 = push; push = (id, x, z, rot, parts) => { push0(id, x, z, rot, parts); if (lv) lateRows[lateRows.length - 1].y = r3(-lv); };
    /* the pad: one flat tier at the boardwalk's level over the sand (absY: sea level, like the rest of the beach), a sharp lip on the sand */
    lateRows.push({ k: 'plateau', id: 'dc:skate:pad', x: r3((gx(S.cx0) + gx(S.cx1 + 1)) / 2), z: r3((gx(S.cy0) + gx(S.cy1 + 1)) / 2), w: r3(gx(S.cx1 + 1) - gx(S.cx0)), d: r3(gx(S.cy1 + 1) - gx(S.cy0)), h: 0, edge: 0.05, absY: true });
    for (let cy = S.cy0; cy <= S.cy1; cy++) for (let cx = S.cx0; cx <= S.cx1; cx++) paintCell(cx, cy, 'urban:ConcreteStriped2a');
    for (let cy = S.cy1 + 1; cy <= S.cy1 + 2; cy++) for (let cx = 147; cx <= 149; cx++) paintCell(cx, cy, 'urban:ConcreteStriped2a');   // the bank's squares
    /* the bowl */
    lateRows.push({ k: 'plateau', id: 'dc:skate:bowl', x: gx(148.5), z: gx(101.5), r: 6, h: -1.2, edge: 3, sink: true, absY: true });
    /* the funbox and its rail */
    lateRows.push({ k: 'plateau', id: 'dc:skate:funbox', x: gc(148), z: gx(106), w: 10.5, d: 7, h: 0.6, edge: 1.75, absY: true });
    rail(gx(147.5), gx(106), gx(149.5), gx(106), 0.4);   // over the funbox's flat top only (a rail row is straight between its two ends' ground)
    /* the flat bar */
    rail(gc(150), gx(104), gc(150), gx(107), 0.4);
    /* the mini ramp: two quarter pipes face each other across the pad */
    props.push({ key: 'quarter_pipe', x: r3(gx(S.cx0) + 1.3), z: gx(109), face: 90 }, { key: 'quarter_pipe', x: r3(gx(S.cx1 + 1) - 1.3), z: gx(109), face: 270 });
    /* the bank down to the sand and its handrail */
    lateRows.push({ k: 'ramp', id: 'dc:skate:bank', x0: gx(148.5), z0: r3(gx(S.cy1 + 1) - 0.2), x1: gx(148.5), z1: r3(gx(S.cy1 + 2.6)), w: 7, h0: 0, h1: SHELF, edge: 0.2, absY: true });
    rail(gx(148.5), r3(gx(S.cy1 + 1) - 0.6), gx(148.5), r3(gx(S.cy1 + 2.5)), 0.6);
    /* the steel: a coping ring round the bowl's lip, angle iron round the funbox's top, posts under the rails; a sign on two posts at the
       boardwalk corner (drawn rows at the pad's level, base 0) */
    const STEEL = { tint: 0xd4d8de }, DARK = { tint: 0x3c4046 };
    push('skate-bowl', gx(148.5), gx(101.5), 0, [cyl(0, -0.02, 0, 6.05, 0.09, A({ cap: false, seg: 40 }, STEEL)), cyl(0, -0.03, 0, 5.92, 0.07, A({ cap: false, seg: 40 }, DARK))]);
    push('skate-funbox', gc(148), gx(106), 0, [box(0, 0.58, -1.75, 7.0, 0.06, 0.08, STEEL), box(0, 0.58, 1.75, 7.0, 0.06, 0.08, STEEL), box(-3.5, 0.58, 0, 0.08, 0.06, 3.5, STEEL), box(3.5, 0.58, 0, 0.08, 0.06, 3.5, STEEL),
        box(-2.9, 0.6, 0, 0.06, 0.4, 0.06, DARK), box(2.9, 0.6, 0, 0.06, 0.4, 0.06, DARK)]);
    push('skate-bar', gc(150), gx(105.5), 0, [box(0, 0, -4.6, 0.06, 0.4, 0.06, DARK), box(0, 0, 0, 0.06, 0.4, 0.06, DARK), box(0, 0, 4.6, 0.06, 0.4, 0.06, DARK)]);
    push('skate-sign', r3(gx(S.cx0) + 0.6), r3(gx(S.cy0) + 0.6), 270, [box(-1.3, 0, 0, 0.1, 2.7, 0.1, DARK), box(1.3, 0, 0, 0.1, 2.7, 0.1, DARK),
        { s: 'quad', p: [0, 2.0, 0.06], size: [2.8, 0.75], text: 'SKATE PARK', ink: '#ffffff', bg: '#e8483c', ds: true }]);
    console.warn('[bayside skate park] pad, bowl, funbox + rail, flat bar, two quarter pipes, bank + handrail');
}
/* numbers to the millimetre (the data.js block stays short) */
function round(q, r3) { const o = {}; Object.keys(q).forEach(k => { const v = q[k]; o[k] = typeof v === 'number' && !/^(tint|tintTop|tintEnd)$/.test(k) ? r3(v) : Array.isArray(v) ? v.map(a => typeof a === 'number' ? r3(a) : Array.isArray(a) ? a.map(r3) : a) : (v && typeof v === 'object') ? round(v, r3) : v; }); return o; }

/* after every row exists: the city's own edge fences across the ways out to the boardwalk come down */
function build(ctx) {
    const { features, gx, N } = ctx, X0 = gx(144);
    const open = Object.keys(WAYS).map(id => { const py = +id.slice(4), w = WAYS[id]; return [gx(py * N + w[2]), gx(py * N + w[3] + 1)]; });
    for (let i = features.length - 1; i >= 0; i--) { const f = features[i];
        if ((f.k === 'rail' || f.k === 'wall') && !f.ghost && Math.abs(f.x0 - X0) < 0.5 && Math.abs(f.x1 - X0) < 0.5 && open.some(o => Math.min(f.z0, f.z1) >= o[0] - 0.1 && Math.max(f.z0, f.z1) <= o[1] + 0.1)) features.splice(i, 1); }
}
/* MALL, ROAD, BEACH (2026-11-20, mondo: "this whole strip of buildings, I want gone"): THE VERY END. Everything that stands between the coast road's east
   pavement and the boardwalk along Bayside (squares 141..143, rows 96..143 in this file's frame) is taken out of the room after every pass has run: the
   loading dock (P11-09-B1, its look and its inside), the East shops (P11-10-B1 and its second block), the tool's four back-lot buildings there, the Marina
   lookout's kiosk, every prop, blocker and fence on those squares. Done here and not in the plan (`tailor`) so not one of the city's dice moves: every
   other building in Disaster City bakes as before. KEPT: the canal and its culvert, the Marina plot's ramp and its retaining rail (that plot stands a
   level up), road signs. The mall (P10-10-B1) now looks straight across the road and the boardwalk at the pier and the water. */
const STRIP = { x0: 141, x1: 144, y0: 96, y1: 144 };
function last(ctx) {
    const { features, props, gx, N } = ctx, X0 = gx(STRIP.x0) - 0.05, X1 = gx(STRIP.x1) + 0.3, Z0 = gx(STRIP.y0), Z1 = gx(STRIP.y1), ZM = gx(9 * N);
    const pt = f => typeof f.x === 'number' ? [f.x, f.z] : typeof f.x0 === 'number' ? [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2] : null, inS = q => q && q[0] >= X0 && q[0] < X1 && q[1] >= Z0 && q[1] < Z1;
    const out = { rows: 0, props: 0 };
    for (let i = features.length - 1; i >= 0; i--) { const f = features[i], q = pt(f); if (!inS(q)) continue;
        if (/^dc:canal/.test(f.id || '') || /^dc:skate|^shore:/.test(f.id || '')) continue;
        if (f.k === 'ramp' || f.k === 'mark' || f.k === 'tree') continue;
        if ((f.k === 'rail' || (f.k === 'wall' && !f.ghost)) && q[1] < ZM) continue;                 // the Marina plot's retaining rail (rows 96..107)
        if (f.k === 'plateau' && !f.bld) continue;
        features.splice(i, 1); out.rows++; }
    for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (q.x >= X0 && q.x < gx(STRIP.x1) - 0.3 && q.z >= Z0 && q.z < Z1 && !/^roads_/.test(q.key)) { props.splice(i, 1); out.props++; } }
    /* THE MEDIAN (2026-11-20, mondo: "the median needs to be connected, like a raised median. Not individual little patches ... Just a normal street
       median"): ONE raised kerbed strip down the coast road's middle line, 1.5 m wide and 0.2 m high, sand on top, unbroken from crossing to crossing
       (it stops only where a cross street or a crossing meets the road: GAPS), a rounded nose at each end; a short palm (the catalogue's 3.2 m `palm_tree`)
       every three squares along it. It follows the road's own height (the road falls a storey off the Marina plot): the strip is laid in pieces under a
       metre long, each at the ground's height under it (`ctx.at`, the city's own squares: this file's are 48 rows on). Set here, at the very end: earlier
       the lane pass would draw the palms out to the kerb and the soil pass would paint a lane square as a sand bed under each. The cars keep 2.5 to
       4.5 m off the middle line. Was: fourteen separate planters. */
    { const road = cy => [136, 137, 138, 139].every(cx => ctx.cellAt(cx, cy) === 'R') && ctx.cellAt(135, cy) !== 'R' && ctx.cellAt(140, cy) !== 'R';
      const DZ = (ctx.plotOf['P11-08'].wy != null ? (ctx.plotOf['P11-08'].wy - 8) : -4) * 42, at = z => (typeof ctx.at === 'function') ? ctx.at(gx(138), z + DZ) : 0, r3 = ctx.r3, X = gx(138), CON = 'urban:ConcreteStriped2a';
      /* THE CROSSINGS (mondo 11-20: "might as well fix that now"): the median opens, two squares wide, where the plan crosses the road on foot: the Marina
         plot's walk out to the mole (rows 101-102), the Service court's (113-114) and the mall's own axis, mall arch to pier (125-126). */
      const GAPS = [101, 102, 113, 114, 125, 126];
      const runs = []; let a0 = -1; for (let cy = 8 * N; cy <= 12 * N; cy++) { const ok = cy < 12 * N && road(cy) && GAPS.indexOf(cy) < 0; if (ok && a0 < 0) a0 = cy; else if (!ok && a0 >= 0) { if (cy - a0 >= 2) runs.push([a0, cy]); a0 = -1; } }
      let n = 0, pieces = 0;
      runs.forEach((rn, ri) => { const z0 = gx(rn[0]) + 1.2, z1 = gx(rn[1]) - 1.2, L = z1 - z0, k = Math.max(1, Math.round(L / 0.875)), st = L / k, y0 = at(z0), parts = [];
          /* THE SLANTED MEDIAN (2026-11-24, mondo: "the medians with the palm trees ... SHOULD be slanted but they step up"): each piece is SHEARED from the
             ground at its north end to the ground at its south end (`shear: [rise, length]`, three-renderer.js _hqArchGeometry), so the strip runs down the
             hill as one smooth slope. Was: each piece a level box at the height under its middle, a 6 to 12 cm step at every joint. */
          for (let i = 0; i < k; i++) { const za = z0 + i * st, zb = za + st, ya = at(za) - y0, rise = r3(at(zb) - at(za)), dz = r3(za + st / 2 - z0), sh = Math.abs(rise) > 0.001 ? { shear: [rise, r3(st + 0.02)] } : null;
              parts.push(Object.assign({ s: 'box', p: [0, r3(ya - 0.3 - rise * 0.01 / (st + 0.02)), dz], size: [1.5, 0.5, r3(st + 0.02)], key: CON, tint: 0xd8d4c8 }, sh), Object.assign({ s: 'box', p: [0, r3(ya + 0.2 - rise * 0.01 / (st + 0.02)), dz], size: [1.14, 0.03, r3(st + 0.02)], key: 'desert', top: true }, sh)); pieces++; }
          [[0, 0], [L, at(z1) - y0]].forEach(e => parts.push({ s: 'cyl', p: [0, r3(e[1] - 0.3), r3(e[0])], r: 0.75, h: 0.5, key: CON, tint: 0xd8d4c8, seg: 12 }, { s: 'cyl', p: [0, r3(e[1] + 0.2), r3(e[0])], r: 0.57, h: 0.03, key: 'desert', seg: 12 }));
          const row = { k: 'arch', id: 'dc:bay-median' + ri + ':arch', x: X, z: r3(z0), rot: 0, parts, median: [0, 0, 0, r3(z1 - z0)] };   /* `median`: [x0, z0, x1, z1] off the row's origin (a district move shifts the origin only); the road marks draw a lane line down each side in place of the centre dashes (three-renderer.js THE SPLIT ROAD) */ if (Math.abs(y0) > 0.001) row.y = r3(y0); features.push(row);
          /* IT IS REAL GROUND (mondo 11-20: "if you know how to do something right then do it the first time, otherwise ill be here in 3 months ... telling you to
             fix the collisions"): under the drawn kerb the field itself is raised, a `ramp` row a square long each (a ramp is a straight slope between two
             heights, so it follows the road down the hill exactly), so the walker steps up onto the median and down off it; nothing is only drawn. */
          /* (where the road is level the median is a `bridge` row: a slab with an exact flat top, kerb to kerb. The field's own grid is 0.875 m, so a raise
             1.5 m wide comes out as a ridge with a 0.2 m crest; that is used only on the hill, where a bridge, which is one height, cannot follow the road) */
          { let flat = true; for (let za = z0; za <= z1 + 0.01; za += 0.875) if (Math.abs(at(za) - y0) > 0.004) flat = false;
            if (flat) features.push({ k: 'bridge', id: 'dc:bay-median' + ri + ':top', x0: X, z0: r3(z0), x1: X, z1: r3(z1), w: 1.5, y: r3(y0 + 0.2), thick: 0.2, rails: false, key: CON, plain: true, absY: true });
            else for (let za = z0; za < z1 - 0.01; za += 3.5) { const zb = Math.min(z1, za + 3.5); features.push({ k: 'ramp', id: 'dc:bay-median' + ri + ':g', x0: X, z0: r3(za), x1: X, z1: r3(zb), w: 1.5, h0: r3(at(za) + 0.2), h1: r3(at(zb) + 0.2), edge: 0.05, absY: true }); } }
          for (let cy = rn[0] + 1; cy < rn[1] - 0; cy += 3) { props.push({ key: 'palm_tree', x: X, z: ctx.gc(cy), face: (cy * 53) % 360 }); n++; } });
      console.warn('[bayside median] runs ' + JSON.stringify(runs) + ', heights at its ends ' + JSON.stringify(runs.map(rn => [r3(at(gx(rn[0]) + 1.2)), r3(at(gx(rn[1]) - 1.2))])));
      out.median = n; out.medianPieces = pieces; }
    console.warn('[bayside strip] cleared', JSON.stringify(out));
}

/* ══ THE BAYSIDE MALL, THE OUTSIDE (2026-11-20; mondo: "the mall needs to be redone, since its outside looks nothing like its inside. It needs to be a real
   physical building inside disaster city" · "it is supposed to be a bayside mall" · "Own room, 2 or 3 plots. 2 floors. Yes. Sure. GO ahead").
   ONE BUILDING: its numbers are `docs/disaster-city/mall/box.js`, and `bake-mall.js` writes its INSIDE (the room `site_prebuilt_bayside_mall`) from the
   same file, so a door, a window, the vault and the dome stand at the same place on both sides. It takes the old mall's plot and the east of the
   Cordon plaza: x 136.5..206.5, z 3.5..42 (70 x 38.5 m), the dome where the old dome stood, on the pier's line.
   Done at THE VERY END (`last`), like the strip above, so not one of the city's dice moves: the plan's building P10-10-B1 keeps its row and its id
   (the residents' tables name it) and is grown to the new box as a solid block; its old look goes; the two back-lot fillers against it go
   (`dc:in104`, `dc:in105`: mondo's "Yes" on the plan's question 4); the bandstand moves 15.75 m west onto the forecourt; what stood loose on the
   new ground is moved to the forecourt or to the nearest walk, never dropped. The doors are in `build` (the tool writes its doors before `last`).
   NEVER TOUCHED: the canal, the Juice dome, the coast road, the planks, the boardwalk, the pier, the sand, the waterline. ══ */
const MALL = require('../mall/box.js');
const MALL_ROOM = 'site_prebuilt_bayside_mall';
const mallDoorAt = d => { const x = MALL.X0 + d.u * MALL.C, z = MALL.Z0 + d.v * MALL.C, o = 0.12; return { x: r3m(x + (d.side === 'e' ? o : d.side === 'w' ? -o : 0)), z: r3m(z + (d.side === 's' ? o : d.side === 'n' ? -o : 0)), face: d.out }; };
const r3m = v => Math.round(v * 1000) / 1000;
const MALL_WORDS = {
    sea: 'The sea doors of the mall, under the coral portal. The pier is straight behind you; the fountain is straight ahead.',
    canal: 'Glass doors on the quay, under the end of the glass vault. The canal slides past with its boats.',
    canalw: 'The second pair of glass doors on the quay, at the foot of the west hall.',
    staff: 'DELIVERIES. A steel door beside the loading bay, round the back where the signs stop.', };
function mallDoors(ctx) {
    MALL.DOORS.forEach(d => { if (d.id === 'main') return; const a = mallDoorAt(d);
        ctx.doors.push({ id: 'mall_' + d.id, wall: 'free', x: a.x, z: a.z, face: a.face, noEntrance: true, bare: d.id === 'staff' ? undefined : true, gate: MALL.GATES[d.id], frame: d.id === 'staff' ? undefined : MALL.FRAME, leaf: d.id === 'staff' ? 'leaf_exit' : null, proc: d.id === 'staff' ? undefined : 'glass_slide', wide: d.id === 'staff' ? undefined : true,
            label: 'THE BAYSIDE MALL', sub: d.name + ' · INTO THE MALL', action: { room: MALL_ROOM, at: d.id }, desc: MALL_WORDS[d.id] }); });
}
/* the outside's drawn parts, in the building's own frame (the middle of the box, x east, z south: the same frame as the room's) */
function mallParts() {
    const { W, D, C, UP, EAVE, VAULT, lx, lz } = MALL, MT = MALL.T, MK = MALL.K, p = [], e = 0.06;
    const face = { n: [0, -1, 180], s: [0, 1, 0], w: [-1, 0, 90], e: [1, 0, 270] };
    /* a flat piece on a wall: side, a..b along the wall in squares (u for n / s, v for w / e), y, h, the look, how far proud */
    const pane = (side, a, b, y, h, o, out) => { const f = face[side], m = (a + b) / 2, L = (b - a) * C, d = e + (out || 0);
        const x = side === 'n' || side === 's' ? lx(m) : f[0] * (W / 2 + d), z = side === 'n' || side === 's' ? f[1] * (D / 2 + d) : lz(m);
        return A({ s: 'quad', p: [r3m(x), y, r3m(z)], ry: f[2], size: [r3m(L), h] }, o); };
    const lump = (side, m, y, w, h, dep, o, out) => { const f = face[side], d = (out || 0) + dep / 2;
        const x = side === 'n' || side === 's' ? lx(m) : f[0] * (W / 2 + d), z = side === 'n' || side === 's' ? f[1] * (D / 2 + d) : lz(m);
        return A({ s: 'box', p: [r3m(x), y, r3m(z)], size: side === 'n' || side === 's' ? [w, h, dep] : [dep, h, w] }, o); };
    const dark = glass(MT.DARKGLASS, MK.gSq, 0.18), shopG = glass(MT.DARKGLASS, K.gSq2, 0.3);
    /* the body: one block to the eaves, then each wing's own colour on its faces */
    p.push(box(0, 0, 0, W, EAVE, D, A(wallM(MT.SAND), { top: false })));
    const WING = { n: [[0, 3, MT.CREAM], [7, 13, MT.SAND], [17, 20, MT.CREAM]], s: [[0, 3, MT.SAND], [7, 13, MT.CREAM], [17, 20, MT.SAND]], w: [[0, 3, MT.CREAM], [7, 11, MT.SAND]], e: [[0, 3, MT.CREAM], [7, 11, MT.SAND]] };
    Object.keys(WING).forEach(side => WING[side].forEach(q => {
        p.push(pane(side, q[0], q[1], 0.6, EAVE - 0.6, wallM(q[2]), 0.0), pane(side, q[0], q[1], 0, 0.6, { key: MK.marble, tint: MT.TERRA, gain: 1.7 }, 0.02));
        p.push(lump(side, (q[0] + q[1]) / 2, UP - 0.15, (q[1] - q[0]) * C + 0.1, 0.3, 0.14, trim()), lump(side, (q[0] + q[1]) / 2, EAVE - 0.3, (q[1] - q[0]) * C + 0.3, 0.3, 0.2, trim())); }));
    /* the windows: every one is a shop inside. Ground = a shop window with a coral awning; upper = a tall window a bay */
    const bays = (side, a, b, awn, groundOnly) => { const n = Math.max(1, Math.round((b - a) / 1.5)), st = (b - a) / n;
        for (let i = 0; i < n; i++) { const m0 = a + st * (i + 0.5);
            p.push(pane(side, m0 - st * 0.36, m0 + st * 0.36, 0.75, 3.0, shopG, 0.03)); if (!groundOnly) p.push(pane(side, m0 - st * 0.27, m0 + st * 0.27, UP + 1.0, 3.0, dark, 0.03));
            if (!groundOnly) p.push(lump(side, m0, UP + 0.86, st * 0.54 * C + 0.24, 0.14, 0.16, trim()), lump(side, m0, UP + 4.0, st * 0.54 * C + 0.24, 0.12, 0.12, trim()));
            if (awn) { const f = face[side], x = side === 'n' || side === 's' ? lx(m0) : f[0] * (W / 2 + 0.75), z = side === 'n' || side === 's' ? f[1] * (D / 2 + 0.75) : lz(m0);
                p.push(roof('shed', r3m(x), 3.85, r3m(z), r3m(st * 0.8 * C), 0.6, 1.4, { tint: MT.CORAL, ds: true, ry: f[2] })); } } };
    bays('s', 0, 3, true); bays('s', 7, 13, true); bays('s', 17, 20, true); bays('w', 0, 3, true); bays('w', 7, 11, true);
    bays('n', 0, 3, false); bays('n', 7, 13, false); bays('e', 0, 3, true);
    bays('e', 7, 11, true, true);   // THE CLEAR SEA FRONT (mondo 11-22): the terrace that hid this wall is gone, so its ground floor wears the mall's shop windows and awnings like the rest; the food court's glass is above
    /* the service end (north-east): a blank wall, the loading bay's shutter, air units */
    p.push(pane('n', 19.1, 19.9, 0, 3.4, { key: K.corr, tint: MT.NAVY, gain: 1.6 }, 0.03), lump('n', 19.5, 3.4, 3.2, 0.2, 0.3, trim(T.GREY)));
    p.push(BOX_SIGN('DELIVERIES', 'n', 18.5, 3.0, 2.6, 0.4, '#1c2330', '#ffe27a'));
    [17.5, 18.5, 19.5].forEach(u => p.push(lump('n', u, UP + 1.4, 1.1, 0.8, 0.7, { key: K.corr, tint: T.GREY, gain: 1.6 })));
    /* the east wing south of the sea doors: the food court's glass wall upstairs */
    p.push(pane('e', 7, 11, UP + 0.3, EAVE - UP - 0.9, glass(MT.AQUA, MK.gTall, 0.45), 0.03));
    for (let v = 7; v <= 11; v += 1) p.push(lump('e', v, UP, 0.14, EAVE - UP - 0.4, 0.12, trim(), 0.03));
    /* the hall ends: glass from the ground to the eaves, white mullions, a fanlight under the vault's end */
    const hallEnd = (side, m, name, doors) => { const g = glass(MT.AQUA, MK.gTall, 0.5);
        p.push(pane(side, m - 2, m + 2, 0, EAVE, g, 0.02));
        [[1.72, 1.3], [1.36, 1.2], [0.86, 1.0]].forEach((q, i) => p.push(pane(side, m - q[0], m + q[0], EAVE + [0, 1.3, 2.5][i], q[1], g, 0.02)));
        for (let k = -2; k <= 2; k += 0.5) p.push(lump(side, m + k, 0, 0.12, EAVE, 0.1, trim(), 0.03));
        p.push(lump(side, m, 3.3, 14, 0.14, 0.1, trim(), 0.03), lump(side, m, EAVE - 0.15, 14.2, 0.3, 0.16, trim(), 0.03));
        /* the coral portal: two pylons, a lintel, the name */
        if (name) { [-1.16, 1.16].forEach(k => p.push(lump(side, m + k, 0, 1.3, EAVE + 2.6, 1.3, wallM(MT.CORAL, MK.plaster), 0.05), lump(side, m + k, 0, 1.6, 0.9, 1.6, { key: MK.marble, tint: MT.CREAM, gain: 1.7 }, 0.0), lump(side, m + k, EAVE + 2.6, 1.7, 0.35, 1.7, trim(), 0.0)));
            p.push(lump(side, m, 5.9, 6.9, 1.5, 0.9, wallM(MT.CORAL, MK.plaster), 0.3), BOX_SIGN(name, side, m, 6.18, 6.3, 0.92, '#ffffff', '', 0.9, 1.22));
            [-1.16, 1.16].forEach(k => p.push(lump(side, m + k, 4.0, 0.34, 0.6, 0.34, A(trim(MT.CREAM), { glow: 0.95 }), 1.36))); }
        else p.push(lump(side, m, 3.5, 7.2, 0.9, 0.2, wallM(MT.CORAL, MK.plaster), 0.04), BOX_SIGN(doors, side, m, 3.62, 6.4, 0.62, '#ffffff', '', 0.8, 0.26)); };
    hallEnd('w', 5, 'THE BAYSIDE MALL'); hallEnd('e', 5, 'THE BAYSIDE MALL'); hallEnd('s', 15, null, 'THE BAYSIDE MALL'); hallEnd('s', 5, null, 'CANAL DOORS'); hallEnd('n', 5, null, 'THE BAYSIDE MALL'); hallEnd('n', 15, null, 'THE BAYSIDE MALL');
    /* the names over the two halls you walk into */
    p.push(lump('w', 1.5, 4.5, 8.4, 0.9, 0.16, { tint: MT.LILAC }, 0.03), BOX_SIGN('ARCADE', 'w', 1.5, 4.62, 5.0, 0.66, '#1c2330', '', 0.5, 0.2));
    p.push(lump('w', 9, 4.5, 11.5, 0.9, 0.16, { tint: MT.NAVY }, 0.03), BOX_SIGN('DEPARTMENT STORE', 'w', 9, 4.62, 9.6, 0.62, '#ffffff', '', 0.6, 0.2));
    p.push(...MALL.roofParts());
    return p;
}
/* a name on a wall of the box: side, its middle along the wall (squares), y, w x h, proud by `out` */
function BOX_SIGN(words, side, m, y, w, h, fg, bg, glow, out) { const { W, D, lx, lz } = MALL, f = { n: [0, -1, 180], s: [0, 1, 0], w: [-1, 0, 90], e: [1, 0, 270] }[side], d = 0.1 + (out || 0);
    return MALL.sign(words, side === 'n' || side === 's' ? lx(m) : f[0] * (W / 2 + d), y, side === 'n' || side === 's' ? f[1] * (D / 2 + d) : lz(m), w, h, f[2], fg, bg, glow); }
function mallShell(ctx) {
    /* THE DISTRICT MOVE: this file's rows and props stand in Bayside's HOME frame (one block south of where the district stands: z + DZ); the tool moves them
       after `last`. box.js is in the room's true metres, so every z written or read here takes DZ. The doors (ctx.doors, joins) are true metres already. */
    const DZ = ctx.gx(10 * ctx.N + 6) - 21;
    const { features, props } = ctx, X0 = MALL.X0, X1 = MALL.X0 + MALL.W, Z0 = MALL.Z0 + DZ, Z1 = MALL.Z0 + MALL.D + DZ, CZ = MALL.CZ + DZ, out = { gone: 0, moved: 0, dz: DZ };
    const pt = f => typeof f.x === 'number' ? [f.x, f.z] : typeof f.x0 === 'number' ? [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2] : null;
    const inBox = (q, m) => q && q[0] > X0 - m && q[0] < X1 + m && q[1] > Z0 - m && q[1] < Z1 + m;
    /* the bandstand moves west onto the forecourt (its row and anything of its own) */
    features.forEach(f => { if (/^dc:bay-bandstand/.test(f.id || '')) { f.x = r3m(f.x - 15.75); out.band = f.x; } });
    /* the plan's building: the same row and id, grown to the box, solid (nobody walks into the shell: the doors lead to the room) */
    const row = features.find(f => f.id === 'dc:P10-10-B1'); if (!row) throw new Error('THE BAYSIDE MALL: the plan\'s building dc:P10-10-B1 was not found');
    ['hollow', 'door', 'leaf', 'keyIn', 'floorIn', 'inner', 'style'].forEach(k => delete row[k]);
    A(row, { x: MALL.CX, z: CZ, w: MALL.W, d: MALL.D, rot: 0, storeys: 3, skin: false });
    for (let i = features.length - 1; i >= 0; i--) { const f = features[i], id = f.id || '', q = pt(f); if (f === row) continue;
        const mine = /^dc:P10-10-B1:/.test(id) || id === 'dc:in104' || id === 'dc:in105' || /^dc:in10[45]:/.test(id);
        const loose = inBox(q, 0.3) && (f.k === 'tree' || f.k === 'rail' || (f.k === 'wall' && !/^dc:(canal|bay-)/.test(id)) || (f.k === 'arch' && !/^dc:(bay-|P11|canal)/.test(id)));
        if (mine || loose) { features.splice(i, 1); out.gone++; } }
    /* what stood loose on the new ground: the plaza's things go to the forecourt (the same rows, squeezed west of the main doors), the rest to the nearest walk */
    /* THE CLEAR QUAY (2026-11-30, mondo, on the canal quay by the Canal Doors: "this little walkway/sidewalk outside the mall is too thin to have a bench
       just randomly placed in the middle, this is the lazy and bad placement"). The quay is ONE square wide (3.5 m, the mall's wall to the canal's lip),
       and this mover stood everything the mall's box displaced on its middle line, 1.6 m out: benches, a vending machine, a palm, cones, and the desks,
       chairs, monitors and cabinets of the two office buildings the mall replaced. Now:
         - the INSIDES of the buildings that are gone go with them (office furniture has no place on a street);
         - what is left stands in the FRONTAGE BAND, its back on the mall's wall, its front to the canal, packed along the wall clear of the two glass
           hall ends (the Canal Doors) and of the quay's benches, so the walking line (2.3 m and more) is one clear strip beside the water. */
    const INSIDES = /tanker_desk|office_chair|computer_chair|pc_monitor|filing_cabinet|water_cooler|office_plant|desk_lamp|exec_|crt_terminal/;
    const QUAY = [], lxw = u => r3m(MALL.CX + MALL.lx(u));
    out.cleared = 0;
    for (let i = props.length - 1; i >= 0; i--) { const q = props[i]; if (/^roads_/.test(q.key)) continue; const at = [q.x, q.z];
        const onQuay = q.x > X0 + 0.5 && q.x < X1 + 0.5 && q.z >= Z1 - 0.3 && q.z < Z1 + 2.6 && !(q.x < 168 && inBox(at, 1.2));   // (the quay strip: a wall thing whose own wall the mall took stands here too)
        if (!inBox(at, 1.2) && !onQuay) continue;
        if (q.x >= 168 && INSIDES.test(q.key)) { props.splice(i, 1); out.cleared++; continue; }
        if (q.x < 168 && !onQuay) q.x = r3m(127 + (q.x - X0) * 8 / 31.5);
        else { const dn = q.z - Z0, ds = Z1 - q.z, de = X1 - q.x;
            if (!onQuay && de <= dn && de <= ds) q.x = r3m(X1 + 1.9); else if (!onQuay && dn <= ds) q.z = r3m(Z0 - 0.55); else QUAY.push(q); }
        delete q.floor; if (q.y) delete q.y; out.moved++; }
    /* the quay's own benches: one on each stretch of wall between the glass hall ends (squares 3..7 and 13..17), never in front of a door */
    const BENCH_U = [1.5, 10, 18.5], busy = [[lxw(3) - 0.3, lxw(7) + 0.3], [lxw(13) - 0.3, lxw(17) + 0.3]].concat(BENCH_U.map(u => [lxw(u) - 1.3, lxw(u) + 1.3]));
    /* [half width along the wall, its middle's distance from the wall, face] : a +z front looks at the canal with face 180 (the fan unit's front is its +x) */
    const band = q => /vending/.test(q.key) ? [0.55, 0.45, 180] : /public_phone/.test(q.key) ? [0.35, 0.34, 180] : /utility_box/.test(q.key) ? [0.4, 0.42, 180] : /ind_vent|ind_panel/.test(q.key) ? [0.42, 0.38, 270]
        : /bench/.test(q.key) ? [0.9, 0.5, 180] : /tulip_table|round_table/.test(q.key) ? [0.6, 0.6, q.face || 0] : /palm_tree/.test(q.key) ? [1.1, 0.64, q.face || 0] : /urn|planter_pot|cactus|_bin$/.test(q.key) ? [0.4, 0.5, q.face || 0] : /traffic_cone/.test(q.key) ? [0.3, 0.4, q.face || 0] : [0.55, 0.6, q.face || 0];
    const seatOf = t => QUAY.find(c => /chair/.test(c.key) && Math.abs(c.x - t.x) < 0.3 && Math.abs(c.z - t.z) < 0.9);
    const chairs = new Map(); QUAY.forEach(t => { if (/tulip_table|round_table/.test(t.key)) { const c = seatOf(t); if (c) chairs.set(c, t); } });
    QUAY.filter(q => !chairs.has(q)).sort((a, b) => a.x - b.x).forEach(q => { const b = band(q), hw = b[0] + 0.3; let hit = null;
        for (let d = 0; d <= 40 && hit == null; d += 0.25) for (const sg of d ? [1, -1] : [1]) { const x = q.x + d * sg;
            if (x - hw < X0 + 0.4 || x + hw > X1 - 0.4 || busy.some(r => x + hw > r[0] && x - hw < r[1])) continue; hit = x; break; }
        if (hit == null) return;                                                         // (no room on the wall: it stays where the mover of old put it; none today)
        busy.push([hit - hw, hit + hw]); q.x = r3m(hit); q.z = r3m(Z1 + b[1]); q.face = b[2];
        if (/palm_tree/.test(q.key)) props.push({ key: 'planter', x: q.x, z: q.z });     // (a palm stands in soil: the sea front's planter)
        chairs.forEach((t, c) => { if (t === q) { c.x = q.x; c.z = r3m(q.z + 0.5); } }); });
    /* THE OUTSIDE: one drawn row */
    const rows = [{ k: 'arch', id: 'dc:P10-10-B1:arch', x: MALL.CX, z: CZ, rot: 0, y: 0, parts: lettered(mallParts()) }];
    /* THE CLEAR SEA FRONT (2026-11-22, mondo, looking at the mall from the boardwalk: "what are these 2 buildings right in front of the mall that are blocking
       the view of the building? ... The other one that is just a building with random stairs in front of it can go entirely"). That one was THE SEA
       TERRACE (a deck at the upper floor's height against the food court's glass, an outside stair on its sea side): it is not built any more, and its two
       doors are out of box.js, so the food court's glass is a whole wall on both sides. The ground it stood on is the plan's own, level. The other one,
       the Juice Bar, is moved north of the mall at the file's very end (`juiceMove`). */
    /* the sea front and the quay: short palms in planters either side of the sea doors, benches on the quay (against the wall), the directory by the main doors */
    [[X1 + 4.4, 17.2 + DZ], [X1 + 4.4, 24.8 + DZ]].forEach(q => props.push({ key: 'planter', x: q[0], z: q[1] }, { key: 'palm_tree', x: q[0], z: q[1], face: 40 }));
    BENCH_U.forEach(u => props.push({ key: 'iron_garden_bench', x: lxw(u), z: r3m(Z1 + 0.55), face: 180 }));   // THE CLEAR QUAY: backs on the wall, between the hall ends (were 1.5 m out, mid-quay, one in front of the Canal Doors' glass)
    /* THE SERVICE YARD (pass 4): behind the staff door and the loading bay, round the corner from the view (the north face) */
    [['dumpster', 196.6, -1.2, 0], ['dumpster', 194.3, -1.2, 0], ['ind_skip_full', 190.5, -3.5, 90], ['wrapped_pallet', 203.0, -1.6, 0], ['wrapped_pallet', 204.6, -1.6, 15],
     ['pallet_jack', 202.2, 0.6, 200], ['forklift', 199.0, -5.4, 300], ['garbage_bags', 192.6, 1.6, 0], ['hand_cart', 205.4, 1.4, 270]]
        .forEach(q => props.push({ key: q[0], x: q[1], z: r3m(q[2] + DZ), face: q[3] }));
    props.push({ key: 'stone_urn', x: r3m(X0 - 1.6), z: 16.6 + DZ }, { key: 'stone_urn', x: r3m(X0 - 1.6), z: 25.4 + DZ });
    try { require('../urban-decay.js')({ features: rows, props: [], dOf: () => 'B' }); } catch (e2) { console.warn('[bayside mall] the urban decay pass was not run on its rows:', e2.message); }
    rows.forEach(r => features.push(r));
    console.warn('[bayside mall] the one building stands', JSON.stringify(out));
}
const joins = { mall: A(mallDoorAt(MALL.DOORS[0]), { noEntrance: true, bare: true, gate: MALL.GATES.main, frame: MALL.FRAME, sub: 'THE MAIN DOORS · INTO THE MALL' }) };
/* THE JUICE BAR MOVES (2026-11-22, mondo: "with the one on the right, there is an empty space to the right of the mall where it could go maybe"): the
   orange dome (P11-10-B2) stood on the mall's sea front, across half of its east face and beside the sea doors. It goes six squares (21 m) north onto
   the empty lot past the mall's north-east corner, between the service yard and the coast road's pavement: the same building, the same row and id, its
   front still to the road, on whole squares. Everything of its own goes with it (its drawn row, the board on its wall); what stood loose on the lot
   it takes is stood on the nearest square beside it, never dropped. Done at the very end, so not one of the city's dice moves. */
const JUICE_DZ = -21;
function juiceMove(ctx) {
    const { features, props } = ctx, row = features.find(f => f.id === 'dc:P11-10-B2'); if (!row) throw new Error('THE JUICE BAR: the plan\'s building dc:P11-10-B2 was not found');
    const ew = row.rot === 90 || row.rot === 270, hw = (ew ? row.d : row.w) / 2, hd = (ew ? row.w : row.d) / 2, out = { rows: 0, props: 0, aside: 0 };
    const on = (x, z, cz, m) => Math.abs(x - row.x) < hw + m && Math.abs(z - cz) < hd + m, oldZ = row.z, newZ = r3m(row.z + JUICE_DZ);
    props.forEach(q => { if (/^roads_/.test(q.key)) return;
        if (on(q.x, q.z, newZ, 0.4)) { q.z = r3m(newZ + hd + 1.2); out.aside++; } });       // loose on the new lot: to its south side, by the mall's corner (nothing of the bar's own stands loose: the palm in a planter on its old squares is the mall's, by the sea doors, and stays)
    features.forEach(f => { if (f !== row && /P11-10-B2/.test(f.id || '') && typeof f.z === 'number') { f.z = r3m(f.z + JUICE_DZ); out.rows++; } });
    for (let i = features.length - 1; i >= 0; i--) { const f = features[i]; if (f.k === 'tree' && on(f.x, f.z, newZ, 0.6)) { f.z = r3m(newZ + hd + 1.75); out.aside++; } }
    row.z = newZ;
    console.warn('[bayside juice bar] moved', JSON.stringify(out), 'to z', newZ, '(this file\'s frame)');
}
const build1 = ctx => { build(ctx); mallDoors(ctx); }, last1 = ctx => { last(ctx); mallShell(ctx); juiceMove(ctx); };
module.exports = { room, tailor, apply, build: build1, last: last1, joins, B, K, T, COAST, MOLE, waterAt };

