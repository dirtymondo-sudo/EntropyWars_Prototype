/* ANTARCTICA, DISTRICT S · THE STATION (8 plots: P01-03..P04-03, P01-04..P04-04) — the zone's PILOT district.
   The idea: a research base on the ice, in the game's conspiracy register: painted huts on timber pads, a mast and a radome, a drill that found something.
   Read by bake-antarctica.js (stages: plan / houses / pieces / dress; optional airZones). Squares are the room's (sx, sy).
   PLOTS: The Ice Core (P01-03) · The Huts (P02-03) · The Radio Mast (P03-03) · The Garage (P04-03) · The Tank Farm (P01-04) · The Station Yard (P02-04,
   DOOR HQ's bay door + the spawn: the tool's) · The Flag Line (P03-04) · The Weather Field (P04-04).
   THE PASSES (docs/notes/areas-complexes.md "ANTARCTICA, DISTRICT S"):
   1 EXTERIORS (11-16): every hut its own building (cold porch, chimney, stacks, vents, drifts against the weather walls, snow on the roofs, name boards),
     the radome, the 30 m mast with its stay anchors, the drill rig, the fuel line on trestles, hand lines along the walks, the yard's board.
   2 INTERIORS (11-16): all seven huts lined and lit inside and furnished on the squares (`insides`).
   3 DRESSING + THE NIGHT (11-16): the pads and the lanes dressed (`dressing`), instrument screens, smoke, door lamps, three more flood masts, spindrift. */
'use strict';
const ORANGE = 0xff8a30, RED = 0xb23a2e, GREEN = 0x3f7a5a, BLUE = 0x3a6a9a, YELLOW = 0xd8a82a, STEEL = 0x8a9098, DARK = 0x30343a, CREAM = 0xe8e4d8;
const SNOW = 0xf4f8ff, TIMBER = 0x6a5a48;
/* a station hut: corrugated walls on a timber sill, a barrel roof along its depth (a Quonset) with snow lying on its crown, a name board over the
   door, lit panes, a drift against its back and its west wall. `x` = what makes this hut its own: porch, stack(s), vents, tall, wide door */
/* THE HUTS' OWN INSIDES (2026-12-28): the lining's sheet + colour, the boards at its foot, the painted bands, and the real lamps [across, out, height, colour, strength, reach] */
const HUT_IN = {
    bunk: { key: 'urban:WoodCladding2a', wall: 0xc89a6a, dado: 0x7a4a34, bands: [0xb8443a, 0xf0a04a, 0xf4dca0], lamps: [[8.4, 2.6, 1.3, 0xff7a30, 3.1, 10], [3.6, 2.2, 2.4, 0xffc070, 2.1, 9], [-5.5, -1, 2.4, 0xff9a60, 2.2, 11], [-8.6, -2.6, 1.2, 0x7090ff, 2.0, 7]] },
    mess: { wall: 0x5aa89c, dado: 0x7a5038, bands: [0xf08a4a, 0xf4cc70, 0xe8604a], lamps: [[-6.5, -2, 2.4, 0xffd090, 2.5, 10], [1.8, -2.2, 2.2, 0xffa050, 2.7, 10], [8.2, -2.4, 1.3, 0xff7038, 2.8, 9], [4, 3, 2.4, 0x70e8d8, 1.8, 9]] },
    radio: { wall: 0x3a5a54, dado: 0x4a3a30, bands: [0x58e0a0, 0x2a8a70, 0xf0b050], lamps: [[-3.6, -2.4, 1.7, 0x60ffa0, 2.8, 9], [2.6, -2.4, 1.8, 0x50d0ff, 2.4, 9], [5, 2.6, 1.8, 0xffb060, 2.5, 8], [-4.8, 2.2, 1.6, 0xff5080, 1.8, 7]] },
    garage: { key: 'urban:MetalCorrugatedPainted1a', wall: 0xc8a050, dado: 0x5a5048, bands: [0x2a2c30, 0xf0c040, 0x2a2c30], lamps: [[-5.2, 1, 2.6, 0xffa840, 3.1, 13], [5.2, 1.4, 2.6, 0xfff0c0, 2.5, 13], [8, -4.8, 1.8, 0xff5030, 2.2, 8], [-2, -4.8, 2.0, 0x60d0ff, 2.0, 8]] },
    core: { wall: 0xa8c4d8, dado: 0x4a6a88, bands: [0x50d8f0, 0xffffff, 0xc070ff], lamps: [[0.4, -0.6, 2.2, 0x50e0ff, 1.8, 9], [-3, 1.8, 1.8, 0x9080ff, 1.8, 8], [3, 2.4, 2.2, 0xffc890, 1.7, 8]] },
    power: { key: 'urban:MetalCorrugatedPainted1a', wall: 0x9a5a48, dado: 0x3a3c42, bands: [0xf0c040, 0x2a2c30, 0xf0c040], lamps: [[3.2, -2, 1.4, 0xff5028, 3.4, 10], [-2, -2, 2.4, 0xffb050, 2.4, 9], [2.6, 1.6, 1.8, 0x60ff90, 1.5, 6]] },
    balloon: { wall: 0x6a5a98, dado: 0x3a3458, bands: [0xff8a60, 0xffc880, 0xff70a0], lamps: [[-2.6, 0, 1.8, 0xff80c0, 2.7, 10], [3, 0.6, 2.4, 0xffc080, 2.4, 9], [0, -2.6, 2.6, 0x70a0ff, 2.2, 9]] },
};
function hut(ctx, id, q, tint, name, x, o) {
    const { building, COR, WD2 } = ctx; x = x || {}; const wallH = x.wallH || 3.5, rh = x.rh || 1.5;   // the walls stand as high as the building itself (3.5 m): lower, and the building's own flat roof came out through the vault at the eaves (seen 11-16)
    return building(id, q, 3.5, o || {}, (a, w, d, door) => {
        a.shell(w, wallH, d, COR, tint, door, null, { gain: tint === ORANGE ? 2.0 : 1.5 });
        a.roof('barrel', 0, wallH, 0, d + 0.3, rh, w + 0.3, COR, CREAM, { ry: 90, keyEnd: COR, tintEnd: tint, gain: 1.4 });
        a.P.push({ s: 'roof', form: 'barrel', p: [0, wallH + rh * 0.62, 0], size: [d - 0.4, rh * 0.42, w * 0.6], roof: true, ry: 90, key: 'ice', tint: SNOW, gain: 1.5, ends: false });   // snow on the crown (pushed raw: a.roof adds an under-sheet, which stood out of the roof as a grey plate, seen 11-16)
        a.box(0, -0.25, 0, w + 0.6, 0.25, d + 0.6, WD2, TIMBER);                                                            // the timber sill
        for (let lx = -w / 2 + 1.75; lx < w / 2; lx += 3.5) { if (Math.abs(lx - door.lx) < 1.7) continue;
            a.box(lx, 1.1, d / 2 + 0.06, 1.0, 0.8, 0.08, 'marble_light', 0xffc070, { glow: 1.0 }); a.box(lx, 1.02, d / 2 + 0.1, 1.2, 0.08, 0.12, COR, DARK); a.box(lx, 1.9, d / 2 + 0.1, 1.2, 0.08, 0.12, COR, DARK); a.box(lx, 1.1, d / 2 + 0.1, 0.06, 0.8, 0.1, COR, DARK); }
        for (let lz = -d / 2 + 1.75; lz < d / 2; lz += 3.5) for (const s of [-1, 1]) { a.box(s * (w / 2 + 0.06), 1.2, lz, 0.08, 0.6, 0.9, 'marble_light', 0xffc070, { glow: 1.0 }); a.box(s * (w / 2 + 0.1), 1.12, lz, 0.12, 0.07, 1.1, COR, DARK); a.box(s * (w / 2 + 0.1), 1.8, lz, 0.12, 0.07, 1.1, COR, DARK); }
        a.roof('shed', 0, 0, -d / 2 - 0.8, w + 1.2, 1.1, 1.6, 'ice', SNOW, { ry: 180, keyEnd: 'ice', tintEnd: SNOW });        // the drift against the back wall
        a.roof('shed', -w / 2 - 0.7, 0, -0.6, d - 1.2, 0.8, 1.4, 'ice', SNOW, { ry: 270, keyEnd: 'ice', tintEnd: SNOW });     // …and along the west wall
        if (x.porch) { const pw = door.cw + 1.2; a.box(door.lx - pw / 2, 0, d / 2 + 0.8, 0.14, 2.5, 1.6, COR, tint, { gain: 1.3 }); a.box(door.lx + pw / 2, 0, d / 2 + 0.8, 0.14, 2.5, 1.6, COR, tint, { gain: 1.3 });
            a.roof('shed', door.lx, 2.5, d / 2 + 0.8, pw + 0.3, 0.35, 1.7, COR, CREAM, { keyEnd: COR, tintEnd: tint }); a.box(door.lx, -0.2, d / 2 + 1.9, pw, 0.2, 0.7, WD2, TIMBER); }
        else a.frame(door, d, COR, DARK);
        (x.stacks || []).forEach(k => { a.cyl(k[0], wallH + rh * 0.6, k[1], k[2] || 0.16, k[3] || 1.6, COR, 0x4a4e54, { roof: true }); a.cyl(k[0], wallH + rh * 0.6 + (k[3] || 1.6), k[1], (k[2] || 0.16) + 0.08, 0.14, COR, DARK, { roof: true }); });
        (x.vents || []).forEach(k => a.box(k[0], wallH + rh * 0.8, k[1], 0.7, 0.5, 0.7, COR, 0x9aa0a8, { roof: true }));
        if (x.aerial) { a.cyl(x.aerial[0], wallH + rh * 0.5, x.aerial[1], 0.03, 4.2, COR, 0xc8ccd2, { roof: true }); a.box(x.aerial[0], wallH + rh * 0.5 + 3.4, x.aerial[1], 1.4, 0.03, 0.03, COR, 0xc8ccd2, { roof: true }); a.box(x.aerial[0], wallH + rh * 0.5 + 2.8, x.aerial[1], 1.0, 0.03, 0.03, COR, 0xc8ccd2, { roof: true }); }
        a.sign(name, door.lx, x.porch ? 2.95 : 2.6, d / 2 + (x.porch ? 1.68 : 0.14), Math.min(w - 0.6, 0.34 * name.length + 0.6), 0.5, '#f4f0e6', '#23262b', 'stencil');
        { const lz = d / 2 + (x.porch ? 1.72 : 0.2); a.box(door.lx + door.cw / 2 + 0.45, 2.25, lz, 0.22, 0.3, 0.18, 'marble_light', 0xffd9a0, { glow: 1.0 }); a.box(door.lx + door.cw / 2 + 0.45, 2.55, lz, 0.3, 0.05, 0.26, COR, DARK); }   // the lamp by the door (pass 3)
        if (x.more) x.more(a, w, d, door, wallH, rh);
        /* THE INSIDE (pass 2): the building's own inside takes no light, so the walls are lined 0.3 m in with a lit board dado + a pale wall, and a
           lit ceiling with ribs closes it (the Mountains' kit: thin boxes, `glow` + `gain`; a quad there loses to the building's own wall) */
        { const i = 0.3, t = 0.04, e = w / 2 - i, x0 = door.lx - door.cw / 2, x1 = door.lx + door.cw / 2, IN9 = HUT_IN[id] || {}, WALLC = IN9.wall || 0xd8d4c8, WK = IN9.key || 'urban:PlasterWallPainted1a', top = 3.14;
          const band = (y0, y1, key, tn, g) => { const q = { glow: g, gain: 1.4 }, hh = y1 - y0;
              a.box(0, y0, -(d / 2 - i), w - 2 * i, hh, t, key, tn, q); for (const sd of [-1, 1]) a.box(sd * (w / 2 - i), y0, 0, t, hh, d - 2 * i, key, tn, q);
              a.box((-e + x0) / 2, y0, d / 2 - i, x0 + e, hh, t, key, tn, q); a.box((x1 + e) / 2, y0, d / 2 - i, e - x1, hh, t, key, tn, q); };
          band(0, 0.9, ctx.WD, IN9.dado || 0x8a6a48, 0.16); band(0.9, top, WK, WALLC, 0.16); a.box(door.lx, 2.2, d / 2 - i, door.cw, top - 2.2, t, WK, WALLC, { glow: 0.16, gain: 1.4 });
          /* THE BARE INSIDES PASS (2026-12-28): three painted bands round each hut in its own colours, so no two huts are the same room */
          (IN9.bands || []).forEach((c, k) => { const y = 1.02 + k * 0.17, q = { glow: 0.14, gain: 1.4 }; a.box(0, y, -(d / 2 - i) + 0.04, w - 2 * i - 0.1, 0.15, t, 'urban:PlasterWallPainted1a', c, q); for (const sd of [-1, 1]) a.box(sd * (w / 2 - i - 0.04), y, 0, t, 0.15, d - 2 * i - 0.1, 'urban:PlasterWallPainted1a', c, q); });
          a.box(0, top - 0.1, 0, w - 2 * i, 0.02, d - 2 * i, COR, 0xc8ccd0, { sides: false, top: false, under: true, glow: 0.14, gain: 1.2 });          // the lit ceiling
          for (let lx = -w / 2 + 1.75; lx < w / 2 - 1; lx += 3.5) a.box(lx, top - 0.24, 0, 0.14, 0.14, d - 2 * i, COR, 0x5a5e64, { glow: 0.1 });                  // its ribs
          a.box(0, 0, 0, w - 2 * i, 0.03, d - 2 * i, x.floorIn || ctx.FLR, x.floorIn ? 0xa8a8a8 : 0xb89a74, { sides: false, glow: 0.12, gain: 1.3 }); }                                                // the lit floor (the inside's own floor lay half black)
    });
}
exports.houses = ctx => {
    const { COR } = ctx;
    hut(ctx, 'bunk', [21, 38, 24, 44, 'E'], ORANGE, 'BUNK HUT', { porch: true, stacks: [[0, -6, 0.14, 1.4], [0, 4, 0.14, 1.4]] });
    hut(ctx, 'mess', [62, 37, 68, 40, 'S'], RED, 'MESS HUT', { porch: true, stacks: [[1.5, -5, 0.22, 2.2]], vents: [[-1.2, 3], [-1.2, 6]] }, { pad: 12.25 });
    hut(ctx, 'radio', [61, 42, 65, 45, 'S'], GREEN, 'RADIO', { aerial: [4.5, -2], vents: [[-4, 0]] });
    /* THE GARAGE: wide and low, a roller door painted beside the walked one, an apron lamp */
    hut(ctx, 'garage', [48, 38, 54, 42, 'S'], YELLOW, 'GARAGE', { floorIn: 'concrete', rh: 2.2, vents: [[-6, 0], [6, 0]], more: (a, w, d, door) => {
        for (const lx of [-7.2, 6.4]) { a.box(lx, 0, d / 2 + 0.07, 4.6, 2.5, 0.08, COR, 0x5a5e64); for (let y = 0.3; y < 2.5; y += 0.35) a.box(lx, y, d / 2 + 0.12, 4.6, 0.04, 0.04, COR, DARK); a.box(lx, 2.5, d / 2 + 0.1, 5.0, 0.16, 0.16, COR, DARK); }
        a.box(0, 3.1, d / 2 + 0.2, 0.5, 0.3, 0.3, 'marble_light', 0xfff0c0, { glow: 1.0 }); } }, { leafDouble: true });
    hut(ctx, 'core', [14, 38, 17, 41, 'S'], BLUE, 'CORE STORE', { porch: true, vents: [[2.5, 0]], more: (a, w, d) => { for (const lx of [-4.2, -3.2]) a.cyl(lx, 0, d / 2 + 0.7, 0.24, 1.5, COR, 0xc8ccd2); } });   // two core tubes stood by the door
    /* THE POWER HUT: two exhaust stacks, a louvred side, the fuel line coming in */
    hut(ctx, 'power', [14, 51, 17, 54, 'E'], STEEL, 'POWER', { floorIn: 'concrete', stacks: [[-3, -3, 0.2, 3.2], [-3, -1.6, 0.2, 3.2]], vents: [[2, 2]], more: (a, w, d) => { for (let y = 0.5; y < 2.0; y += 0.22) a.box(3.4, y, d / 2 + 0.08, 2.0, 0.08, 0.1, COR, DARK); a.box(-3.9, 1.4, d / 2 + 0.12, 0.7, 0.7, 0.04, 'marble_light', 0xe8c020, { gain: 1.4 }); } });
    /* THE BALLOON SHED: the tall one, a wide door for the balloon, gas bottles in a rack on its wall */
    hut(ctx, 'balloon', [62, 51, 65, 54, 'S'], ORANGE, 'BALLOON SHED', { wallH: 4.4, rh: 2.4, more: (a, w, d) => { for (let i = 0; i < 4; i++) a.cyl(w / 2 + 0.3, 0, -2.5 + i * 0.5, 0.16, 1.5, COR, i % 2 ? 0xb23a2e : 0x9aa0a8); a.box(w / 2 + 0.3, 1.0, -1.75, 0.5, 0.06, 2.2, COR, DARK); } });
};
exports.pieces = ctx => {
    const { look, gx, gc, COR, WD2 } = ctx;
    /* THE RADIO MAST: a lattice mast 30 m banded red and white, a red lamp, three stay anchors on the snow */
    look('mast', gc(68), gc(43), 0, a => {
        for (let y = 0; y < 30; y += 2) { const s = 1.1 - y * 0.027; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(k => a.box(k[0] * s / 2, y, k[1] * s / 2, 0.09, 2, 0.09, COR, (y % 8) < 4 ? 0xc03a2a : 0xe8e8e8, { gain: 1.3 })); a.box(0, y + 1.9, 0, s + 0.09, 0.06, s + 0.09, COR, 0xb8bcc2); a.box(0, y + 0.9, 0, s + 0.05, 0.04, 0.04, COR, 0xb8bcc2); a.box(0, y + 0.9, 0, 0.04, 0.04, s + 0.05, COR, 0xb8bcc2); }
        a.box(0, 30, 0, 0.25, 0.25, 0.25, 'marble_light', 0xff3020, { glow: 1.0 }); a.box(0, 15, 0, 0.2, 0.2, 0.2, 'marble_light', 0xff3020, { glow: 1.0 });
        a.box(0, 0, 0, 1.8, 0.3, 1.8, WD2, TIMBER);
        [[5.25, 5.25], [-5.25, 5.25], [5.25, -5.25]].forEach(k => { a.box(k[0], 0, k[1], 0.7, 0.4, 0.7, 'rocks_5', 0xa8a8b0); a.cyl(k[0], 0.4, k[1], 0.05, 0.5, COR, 0xb8bcc2); });
    });
    /* THE RADOME: a white dome on a steel drum, beside the radio hut */
    look('radome', gx(68), gx(46), 0, a => { a.cyl(0, 0, 0, 2.2, 1.6, COR, 0x9aa0a8); a.P.push({ s: 'dome', p: [0, 1.6, 0], r: 2.7, h: 3.0, key: 'marble_light', tint: 0xf2f4f6, seg: 14, rings: 6, roof: true });
        a.box(0, 0, 2.25, 0.9, 1.5, 0.08, COR, DARK); a.box(0, 0.9, 2.3, 0.3, 0.3, 0.04, 'marble_light', 0xe8c020, { gain: 1.4 }); });
    /* THE DRILL RIG over the bore hole: a derrick 11 m, the crown block, the drill string, the winch, a core on the rack */
    look('rig', gx(16), gc(42), 0, a => {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(k => { for (let y = 0; y < 11; y += 1.5) { const r = 1.6 - y * 0.11; a.box(k[0] * r, y, k[1] * r, 0.12, 1.6, 0.12, COR, 0xc8a030, { gain: 1.3 }); } });
        for (let y = 1.5; y < 11; y += 3) { const r = 1.6 - y * 0.11; a.box(0, y, r, 2 * r, 0.08, 0.08, COR, 0xc8a030); a.box(0, y, -r, 2 * r, 0.08, 0.08, COR, 0xc8a030); a.box(r, y, 0, 0.08, 0.08, 2 * r, COR, 0xc8a030); a.box(-r, y, 0, 0.08, 0.08, 2 * r, COR, 0xc8a030); }
        a.box(0, 11, 0, 1.2, 0.3, 1.2, COR, DARK); a.cyl(0, 0.3, 0, 0.09, 10.7, COR, 0xb8bcc2); a.cyl(0, 0, 0, 0.6, 0.3, COR, DARK);
        a.box(2.2, 0, 0.4, 1.0, 0.9, 0.8, COR, RED); a.cyl(2.2, 0.9, 0.4, 0.3, 0.3, COR, DARK);
        a.box(-2.6, 0.5, 0, 0.1, 0.1, 3.2, WD2, TIMBER); a.box(-2.6, 0, -1.4, 0.12, 0.5, 0.12, WD2, TIMBER); a.box(-2.6, 0, 1.4, 0.12, 0.5, 0.12, WD2, TIMBER); a.box(-2.6, 0.6, 0, 0.22, 0.22, 3.0, 'ice_1', 0xbfe6ff, { gain: 1.4 });
        a.box(0, 9.6, 0.02, 0.5, 0.5, 0.5, 'marble_light', 0xfff0c0, { glow: 1.0 });
    });
    /* THE FUEL LINE: a pipe on trestles from the tanks to the power hut (along the south edge of the Tank Farm's pad) */
    look('fuel', gx(19), gx(55), 0, a => { a.box(0, 0.7, 0, 9.5, 0.16, 0.16, COR, 0x8a4a2a); for (let lx = -4.5; lx <= 4.5; lx += 2.25) { a.box(lx, 0, 0, 0.1, 0.7, 0.4, COR, DARK); } a.cyl(-4.9, 0.55, 0, 0.18, 0.5, COR, RED); });
    /* THE HAND LINES: a rope on posts along the north side of the cross track (the way between the huts in a white-out) */
    [[13, 24], [47, 58]].forEach((q, i) => look('line' + i, gx((q[0] + q[1]) / 2), gx(47) - 0.3, 0, a => { const w = (q[1] - q[0]) * 3.5; for (let lx = -w / 2; lx <= w / 2 + 0.01; lx += 3.5) a.cyl(lx, 0, 0, 0.05, 1.3, WD2, 0xc8b070); a.box(0, 1.15, 0, w, 0.035, 0.035, WD2, 0xd8c080); a.box(0, 0.7, 0, w, 0.03, 0.03, WD2, 0xd8c080); }));
    /* THE FLAG LINE (PLAN 3): the flags went to the South Hole's rim, the safety line (THE SOUTH HOLE below); the last of them still mark the way
       down to the shelf, south of the rim */
    for (let y = 58; y <= 60; y += 2) look('flag' + y, gx(44) + 0.4, gc(y), 0, a => { a.cyl(0, 0, 0, 0.03, 2.4, WD2, 0xc8b070); a.box(0.3, 1.9, 0, 0.6, 0.4, 0.02, 'marble_light', 0xd02a20, { gain: 1.4 }); });
    /* THE YARD'S BOARD: the station's name on two posts, facing the Traverse from the south */
    look('board', gx(52), gx(58), 0, a => { a.box(-1.7, 0, 0, 0.16, 2.6, 0.16, WD2, TIMBER); a.box(1.7, 0, 0, 0.16, 2.6, 0.16, WD2, TIMBER); a.box(0, 1.5, 0, 3.8, 1.1, 0.1, WD2, 0x23262b);
        a.sign('THE STATION', 0, 2.05, 0.07, 3.4, 0.46, '#f4f0e6', '#23262b', 'stencil'); a.sign('90 S', 0, 1.58, 0.07, 1.4, 0.4, '#ffd070', '#23262b', 'stencil'); });
};
/* ── PASS 2, THE INSIDES. A hut's frame: x along its front, +z out of the front, the back wall at -d/2. A hut covers whole squares, so a thing that
   BLOCKS stands on a square's middle (the grid below) and the door's square + a way to every free square stay open; small things stand off the middles.
   Every inside prop is `floor: true` (without it a prop within a body's reach of a wall stands on the wall's top). ── */
function insides(ctx) {
    const { put, BUILT, groundAt } = ctx;
    /* what the bare insides pass stood in each hut: things to lie on, look at and wonder about, none of them in the way */
    const more9 = {
        bunk: [['shag_rug', 5.2, 2.2, 20], ['lava_lamp_floor', -9.6, -1.6], ['metro_poster_3', -3.5, -4.85, 180, { mount: 1.7 }], ['metro_poster_6', 3.5, -4.85, 180, { mount: 1.7 }], ['home_guitar_01', 9.7, -1.8, 270], ['retro_radio', 5.4, 3.5, 200, { y: 0.8 }]],
        mess: [['rug_round', 3.5, 0.4], ['tube_tv', 8.75, 3.4, 200, { y: 1.0 }], ['metro_poster_2', 0, -4.85, 180, { mount: 1.7 }], ['metro_poster_8', 3.5, -4.85, 180, { mount: 1.7 }], ['potted_plant', 9.6, 0.8]],
        radio: [['rug_office', 1.2, 0.8], ['lava_lamp_floor', 6.5, -1.9], ['home_map_globe_base', -1.2, 2.2], ['tube_tv', -5.2, 3.5, 170, { y: 1.35 }]],
        core: [['crystal_cluster', 1.7, -1.9, 0, { h: 0.8 }]],
        balloon: [['rug_round', 0.4, 0.8], ['lava_lamp_floor', 4.5, -1.8], ['metro_poster_5', 1.75, -4.85, 180, { mount: 1.8 }]]
    };
    const IN = id => { const B = BUILT[id]; return { B, on: (key, lx, lz, o) => put(B, key, lx, lz, Object.assign({ floor: true }, o || {})),
        mood: g => { (HUT_IN[id].lamps || []).forEach(q => put(B, 'lamp_light', q[0], q[1], { y: Math.round((g + q[2]) * 100) / 100, sunk: true, noBlock: true, light: { color: q[3], intensity: q[4], dist: q[5], y: 0 } })); more9[id] && more9[id].forEach(q => put(B, q[0], q[1], q[2], Object.assign({ floor: true, noBlock: true, face: q[3] || 0 }, q[4] || {}))); },
        lamp: (lx, lz, g) => put(B, 'psx_ceiling_lamp_1_on', lx, lz, { y: g + 2.95, mount: 0, noLight: true }) }; };
    /* BUNK HUT (6 x 3 squares; the door's square is x -1.75 on the front row): six cots along the back wall, the stove and the table in front */
    { const h = IN('bunk'), g = groundAt(22, 41); [-8.75, -5.25, -1.75, 1.75, 5.25, 8.75].forEach((x, i) => { h.on('cot', x, -3.5, { face: 0 }); h.on(i % 2 ? 'footlocker' : 'sea_chest', x + 1.2, -2.2, { face: 0 }); });
      h.on('wood_stove', 8.75, 3.5, { face: 180 }); h.on('psx_dinner_table_1', 5.25, 3.5); h.on('psx_chair_mp_3', 4.1, 2.5, { face: 40 }); h.on('psx_chair_mp_3', 6.3, 2.6, { face: 320 });
      h.on('office_locker', -8.75, 3.5, { face: 180 }); h.on('office_locker', -5.25, 3.5, { face: 180 }); h.on('fur_rug', 1.75, 1.2); h.on('backpack', -6.6, 1.8, { face: 60 }); h.on('sleeping_bag', 3.2, -1.6, { face: 90 }); h.on('firewood_stack', 9.3, 1.3, { h: 0.7 });
      h.lamp(-5.25, 0, g); h.lamp(5.25, 0, g); h.mood(g); }
    /* MESS HUT (6 x 3): the galley at one end (range, steel table, fridge), three tables down the back wall, the coffee by the door */
    { const h = IN('mess'), g = 12.25; h.on('kitchen_range', -8.75, -3.5, { face: 0 }); h.on('steel_table', -5.25, -3.5, { face: 0 }); h.on('mini_fridge', -9.3, -0.9, { face: 90 }); h.on('stock_pots', -7.3, -3.9, { h: 0.5 });
      [-1.75, 1.75, 5.25].forEach((x, i) => { h.on('psx_dinner_table_1' + (i ? '_' + i : ''), x, -3.5); h.on('psx_chair_mp_1', x - 1.1, -2.3, { face: 200 }); h.on('psx_chair_mp_1', x + 1.0, -2.2, { face: 160 }); });
      h.on('wood_stove', 8.75, -3.5, { face: 0 }); h.on('psx_shelf_mp_3', 8.75, 3.5, { face: 180 }); h.on('water_cooler', 5.25, 3.5, { face: 180 }); h.on('coffee_maker', -5.6, 4.3, { y: 0, h: 0.5 }); h.on('trash_bin', 2.9, 4.2);
      h.on('psx_supply_crate_1', -8.75, 3.5); h.on('psx_canned_food_mp_1', -7.4, 3.9); h.on('psx_canned_food_mp_3', -7.1, 3.3); h.on('notice_board', 0.9, 4.6, { face: 180 });
      h.lamp(-5.25, 0, g); h.lamp(5.25, 0, g); h.mood(g); }
    /* RADIO (4 x 3; door square x -1.75 front): the sets along the back wall, the chart table, the operator's desk */
    { const h = IN('radio'), g = groundAt(63, 43); h.on('radio_console', -5.25, -3.5, { face: 0 }); h.on('reel_to_reel', -1.75, -3.5, { face: 0 }); h.on('server_rack', 1.75, -3.5, { face: 0 }); h.on('field_radio', 5.25, -3.5, { face: 0 });
      h.on('map_table', 5.25, 0); h.on('tanker_desk', 5.25, 3.5, { face: 180 }); h.on('crt_terminal', 4.4, 3.6, { y: 0.78, face: 180 }); h.on('computer_chair_grey', 5.0, 2.2, { face: 0 }); h.on('folding_chair', -4.2, -2.1, { face: 190 });
      h.on('filing_cabinet', -5.25, 3.5, { face: 180 }); h.on('retro_radio', -4.6, 2.2, { h: 0.4 }); h.on('evidence_board', -6.4, 0.4, { face: 90 }); h.lamp(0, 0, g); h.mood(g); }
    /* GARAGE (6 x 4; door square x -1.75 front): the tractor on the west bay, the lift and the hoist, the benches along the back */
    { const h = IN('garage'), g = groundAt(51, 40); h.on('aircraft_tug', -5.25, -1.75, { face: 180 }); h.on('car_lift', 5.25, -1.75, { face: 0 }); h.on('engine_hoist', 8.75, 1.75, { face: 200 });
      h.on('tool_chest', -8.75, -5.25, { face: 0 }); h.on('metal_shelving', -5.25, -5.25, { face: 0 }); h.on('air_compressor', -1.75, -5.25, { face: 0 }); h.on('tire_stack', 1.75, -5.25); h.on('welding_cart', 8.75, -5.25, { face: 0 });
      h.on('psx_jerrycan_1', 3.0, -4.6); h.on('psx_metal_barrel_mp_2', 9.4, 5.6); h.on('psx_car_battery_1', -7.5, -4.4); h.on('tool_pegboard', 5.4, -6.4, { face: 0 }); h.on('snow_sled', -8.6, 4.2, { face: 80 });
      h.lamp(-5.25, 1, g); h.lamp(5.25, 1, g); h.mood(g); }
    /* CORE STORE (3 x 3; door square x 0 front): the cores' rack, the casket the tape speaks of, the bench */
    { const h = IN('core'), g = groundAt(15, 39); h.on('specimen_shelf', -3.5, -3.5, { face: 0 }); h.on('iso_tank', 0, -3.5, { face: 0 }); h.on('fume_hood', 3.5, -3.5, { face: 0 });
      h.on('steel_table', -3.5, 0, { face: 90 }); h.on('microscope', -3.6, 0.3, { y: 0.92 }); h.on('lab_glassware', -3.4, -0.6, { y: 0.92 }); h.on('metal_shelving', 3.5, 3.5, { face: 180 }); h.on('psx_supply_crate_1_1', -3.9, 3.9); h.on('folding_chair', -2.2, 0.5, { face: 270 }); h.lamp(0, 0, g); h.mood(g); }
    /* POWER (3 x 3): two sets and the boiler along the back, the gauges, the bottles */
    { const h = IN('power'), g = groundAt(15, 52); h.on('generator', -3.5, -3.5, { face: 0 }); h.on('generator', 0, -3.5, { face: 0 }); h.on('boiler', 3.5, -3.5, { face: 0 });
      h.on('gauge_board', 3.5, 0, { face: 270 }); h.on('utility_box', -4.4, 0.6, { face: 90 }); h.on('psx_jerrycan_1_1', -3.9, 3.8); h.on('psx_metal_barrel_mp_1', -3.5, 3.5); h.on('fire_extinguisher', 2.2, 4.4); h.lamp(0, 0, g); h.mood(g); }
    /* BALLOON SHED (3 x 3): the gas, the filling bench, the charts */
    { const h = IN('balloon'), g = groundAt(63, 52); h.on('gas_cylinder_rack', -3.5, -3.5, { face: 0 }); h.on('steel_table', 0, -3.5, { face: 0 }); h.on('gas_cylinder_rack', 3.5, -3.5, { face: 0 });
      h.on('map_table', 3.5, 0); h.on('star_chart', -4.5, 0.2, { face: 90 }); h.on('psx_supply_crate_1_2', -3.5, 3.5); h.on('meshy_rope', 3.6, 3.7); h.on('telescope', -3.2, 0.6, { face: 30 }); h.lamp(0, 0, g); h.mood(g); }
}
/* ── PASS 3, THE DRESSING + THE NIGHT: what lies between the huts (blockers on square middles, small things off them), the instrument screens,
   smoke over the stacks, three more flood masts (the only real lights; everything else that shines is a drawn part with `glow`). ── */
function dressing(ctx) {
    const { P, dec, look, gx, gc, groundAt, props, native, COR, WD2 } = ctx;
    const smoke = (sx, sy, dx, dz, up) => props.push({ key: 'chimney_smoke', x: gc(sx) + dx, z: gc(sy) + dz, y: groundAt(sx, sy) + up });
    /* The Station Yard: a sledge train loaded for the Traverse, the drum line, pallets, a bench out of the wind */
    /* (PLAN 3: the yard moved east off the hole, 23 squares, and everything on it with it) */
    P('snow_sled', 56, 56); P('snow_sled', 57, 57, { face: 20 }); P('wrapped_pallet', 49, 52); P('wrapped_pallet', 49, 53); P('psx_wooden_crate_3', 58, 53); P('picnic_table', 51, 57); P('trail_sign', 55, 57);
    ['psx_metal_barrel_mp_0', 'psx_metal_barrel_mp_1', 'psx_metal_barrel_mp_3', 'psx_metal_barrel_mp_1'].forEach((k, i) => dec(k, 58, 54 + i)); dec('psx_supply_crate_1_1', 56, 57); dec('meshy_rope', 57, 55); dec('hw_shovel', 50, 56); dec('seagull', 50, 52, { y: 1.3 }); dec('seagull', 58, 53, { y: 1.1 });
    /* The Huts: the lane between the two, and their weather sides */
    /* (PLAN 3: the mess hut and the radio hut moved to the east plot; the lane between them came too: rows 40 and 41 there) */
    P('psx_wooden_crate_1_1', 24, 39); P('psx_metal_barrel_mp_2', 61, 41); dec('hw_shovel', 24, 42); dec('psx_jerrycan_1', 62, 41); dec('backpack', 24, 40); P('flood_mast', 61, 36); dec('icicles', 23, 37, { y: 2.6 }); dec('icicles', 66, 36, { y: 2.6 });
    P('firewood_stack', 20, 40); P('psx_supply_crate_1_3', 68, 41); dec('snow_sled', 69, 40);
    /* The Radio Mast: the dishes' pad */
    P('psx_wooden_crate_5', 69, 45); dec('cable_drum', 69, 41); dec('psx_supply_crate_1', 61, 46); P('utility_box', 67, 42);
    /* The Garage: the apron */
    P('psx_metal_barrel_mp_0', 54, 42); P('pallet_jack', 54, 44); dec('psx_jerrycan_1_1', 50, 44); dec('tire_stack', 52, 44, { h: 0.6 }); P('flood_mast', 48, 43); dec('psx_car_battery_1', 51, 44);
    /* The Ice Core: crates of core, the drum */
    P('psx_supply_crate_1_2', 18, 41); P('psx_wooden_crate_2', 18, 38); dec('psx_supply_crate_1_4', 13, 42); dec('hw_shovel', 17, 42); dec('meshy_rope', 18, 42);
    /* The Tank Farm: the drum line, the bottles, the hazard */
    [20, 21, 22].forEach((x, i) => P('psx_metal_barrel_mp_' + i, x, 51)); P('hand_truck', 22, 56); P('fire_extinguisher', 17, 55); P('flood_mast', 22, 54); dec('psx_jerrycan_1', 21, 56); dec('psx_jerrycan_1_1', 20, 54);
    /* The Weather Field: three instrument screens, a thing that fell out of the sky */
    [[67, 51], [68, 53], [67, 55]].forEach((q, i) => look('screen' + i, gc(q[0]), gc(q[1]), i * 25, a => { [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(k => a.box(k[0], 0, k[1], 0.05, 1.25, 0.05, WD2, 0xe8e8e8, { gain: 1.5 }));
        a.box(0, 1.25, 0, 0.8, 0.7, 0.8, 'marble_light', 0xf2f2ee); for (let y = 1.32; y < 1.9; y += 0.12) a.box(0, y, 0, 0.86, 0.03, 0.86, 'marble_light', 0xd0d0cc); a.roof('pyramid', 0, 1.95, 0, 0.95, 0.2, 0.95, 'marble_light', 0xf2f2ee); }));
    P('satellite', 69, 57, { face: 40 }); dec('warning_tape', 68, 58); dec('traffic_cone', 69, 56); dec('psx_dosimeter_1', 68, 56);
    /* smoke over the stoves and the sets (a particle prop: never a model) */
    smoke(22, 39, 0, -2.5, 5.6); smoke(22, 42, 0, 2.5, 5.6); smoke(64, 38, 3.25, -5, 6.4); smoke(15, 52, -3, -1.2, 7.4); smoke(15, 52, -3, 0.2, 7.4);
    /* two more of the station's own */
    native('men in black', 49, 45, 180, null); native('men in black', 20, 49, 90, null);
}
/* ── PASS 4, THE SOUTH HOLE (PLAN 3, 2026-12-01; mondo: "an entry point into the earth ... in antarctica this is what their base and equipment
   would be set up around"; his picture: a round pit in the ice, steam and a glow coming up, the base round it). The pit, its rim, the ledge, the ramp
   and the Admiral's Tunnel are the room's squares (draw-antarctica.js PIT, bake-antarctica.js THE SOUTH HOLE'S OWN HEIGHTS); here is what stands on them:
   - THE RAIL: yellow steel posts and two rails on the lip's inner edge right round the hole (a red flag on every third post: THE FLAG LINE became
     the safety line), open only at the ramp's head and at the lift cage.
   - THE GANTRY AND THE LIFT CAGE: an A-frame gantry over the north lip, its boom out over the hole, the hoist (chain_hoist) and the cable down; the
     cage under it (a barred box over the edge; its gate is the free door of link `hollow_byrd`, down THE SOUTH SHAFT); the winch's cable drum and
     generator behind it, the scaffold crane (babel_crane) on the rim, warning tape, the trefoil, a watcher.
   - THE GLOW AND THE STEAM: the black floor 13 m down is split by glowing fissures (orange and a cold green, like his picture), one light down there,
     steam rising out of it (`chimney_smoke` puffs + the `steam` air over the hole).
   - THE LEDGE AND THE RAMP: a rope rail on posts on the ledge's open edge and down the ramp; THE ADMIRAL'S TUNNEL's gallery (timber sets and a
     snow-covered corrugated roof, mouth to ledge), its portal on the ledge, and the rim road's timber deck over it.
   - FLOODLIGHTS (flood_mast) round the outside of the rim road. ── */
function hole(ctx) {
    const { PIT, PITSQ, CAGE, look, gx, gc, r2, P, dec, props, native, feat, COR, WD2, groundAt } = ctx;
    if (!PIT) return;
    const C = ctx.C, PX = gx(PIT.cx), PZ = gx(PIT.cy), RIM = PIT.rim, STEEL_Y = 0xd8a82a;
    const at = (deg, rSq) => [PX + Math.cos(deg * Math.PI / 180) * rSq * C, PZ - Math.sin(deg * Math.PI / 180) * rSq * C];   // angle round the hole (east 0, north 90), radius in squares
    const ryOf = (dx, dz) => Math.atan2(-dz, dx) * 180 / Math.PI;
    /* THE RAIL: a post every ~3.4 m on the lip's inner edge, gaps at the ramp's head and the cage */
    const cageAng = (Math.atan2(-(gc(CAGE.sy) - PZ), CAGE.x - PX) * 180 / Math.PI + 360) % 360;
    const gaps = [[PIT.rampArc[0] - 8, PIT.rampArc[0] + 12], [cageAng - 9, cageAng + 9]], inGap = a => gaps.some(([g0, g1]) => a >= g0 && a <= g1);
    const RR = PIT.r + 0.12, NP = Math.round(2 * Math.PI * RR * C / 3.4), posts = [];
    for (let i = 0; i < NP; i++) { const a = i * 360 / NP; posts.push({ a, on: !inGap(a), p: at(a, RR) }); }
    for (let s = 0; s < 8; s++) { const seg = posts.filter(q => q.a >= s * 45 && q.a < (s + 1) * 45 + 0.01); if (!seg.length) continue;
        const mid = at(s * 45 + 22.5, RR);
        look('hole:rail' + s, mid[0], mid[1], 0, a => {
            seg.forEach((q, i) => { if (!q.on) return; const x = q.p[0] - mid[0], z = q.p[1] - mid[1];
                a.cyl(x, 0, z, 0.06, 1.15, COR, STEEL_Y, { gain: 1.3 });
                if (Math.round(q.a * NP / 360) % 3 === 0) { a.cyl(x, 1.15, z, 0.025, 1.0, WD2, 0xc8b070); a.box(x + 0.3, 1.75, z, 0.6, 0.4, 0.02, 'marble_light', 0xd02a20, { gain: 1.4 }); }   // the flag line's flags
                const nx = posts[(posts.indexOf(q) + 1) % posts.length]; if (!nx.on) return;
                const x2 = nx.p[0] - mid[0], z2 = nx.p[1] - mid[1], L = Math.hypot(x2 - x, z2 - z), ry = ryOf(x2 - x, z2 - z);
                [0.55, 1.05].forEach(y => a.box((x + x2) / 2, y, (z + z2) / 2, L, 0.06, 0.06, COR, STEEL_Y, { ry, gain: 1.3 })); });
        }, RIM); }
    /* THE GANTRY over the north lip and THE LIFT CAGE under it (its gate = the free door, CAGE: front to the north) */
    { const cx = CAGE.x, cz = CAGE.z, GY = 0x9aa0a8;
      look('hole:gantry', cx, cz, 0, a => {
          /* the cage: a barred box behind the gate (to the south, out over the edge), roof, floor grating */
          const w = 3.0, d = 3.0, h = 2.9;
          a.box(0, -0.15, d / 2, w, 0.15, d, COR, 0x4a4e54);                                  // the floor grating
          a.box(0, h, d / 2, w + 0.1, 0.12, d + 0.1, COR, 0x5a5e64, { roof: true });          // the roof
          [[-w / 2, 0], [w / 2, 0], [-w / 2, d], [w / 2, d]].forEach(([x, z]) => a.box(x, 0, z, 0.12, h, 0.12, COR, STEEL_Y, { gain: 1.3 }));
          for (let i = 1; i < 8; i++) { const t = i / 8; a.box(-w / 2, 0, t * d, 0.04, h, 0.04, COR, 0x5a5e64); a.box(w / 2, 0, t * d, 0.04, h, 0.04, COR, 0x5a5e64); a.box(-w / 2 + t * w, 0, d, 0.04, h, 0.04, COR, 0x5a5e64); }
          [0.1, 1.4, h - 0.1].forEach(y => { a.box(-w / 2, y, d / 2, 0.06, 0.06, d, COR, STEEL_Y); a.box(w / 2, y, d / 2, 0.06, 0.06, d, COR, STEEL_Y); a.box(0, y, d, w, 0.06, 0.06, COR, STEEL_Y); });
          a.box(-w / 2 - 0.2, 1.3, 0.1, 0.25, 0.4, 0.15, COR, 0x23262b); a.box(-w / 2 - 0.2, 1.42, 0.2, 0.12, 0.12, 0.06, 'marble_light', 0x40e060, { glow: 1.0 });   // the call box, its green lamp
          /* the A-frame gantry: two legs a side on the rim road, a boom out over the hole, the sheave at its end, the cable down through the cage roof */
          const top = 8.5, bz0 = -5.5, bz1 = 6.5;
          [-2.6, 2.6].forEach(x => { a.box(x, 0, -4.2, 0.3, top, 0.3, COR, STEEL_Y, { gain: 1.3 }); a.box(x, 0, 1.2, 0.3, top, 0.3, COR, STEEL_Y, { gain: 1.3 });
              for (let y = 1.6; y < top; y += 2.2) a.box(x, y, -1.5, 0.12, 0.12, 5.4, COR, STEEL_Y); });
          a.box(0, top, (bz0 + bz1) / 2, 5.5, 0.45, 0.45, COR, STEEL_Y, { gain: 1.3 }); [-2.6, 2.6].forEach(x => a.box(x, top, (bz0 + bz1) / 2, 0.35, 0.6, bz1 - bz0, COR, STEEL_Y, { gain: 1.3 }));
          a.cyl(0, top - 0.9, bz1 - 0.6, 0.55, 0.25, COR, 0x30343a); a.box(0, top - 1.2, bz1 - 0.6, 0.3, 0.9, 0.3, COR, 0x30343a);   // the sheave block
          a.cyl(0, h + 0.1, d / 2, 0.035, top - h - 1.2, COR, 0x23262b);                    // the cable down to the cage roof
          a.cyl(0, -(RIM - PIT.floor) + 0.5, bz1 - 0.6, 0.03, RIM - PIT.floor + top - 1.7, COR, 0x23262b);   // and the second fall, down into the hole
          a.box(0, top + 0.45, -3.8, 1.2, 1.0, 1.0, COR, 0xc03a2a);                         // the motor housing on the back of the boom
          a.box(0, top + 1.0, bz1 - 0.6, 0.25, 0.25, 0.25, 'marble_light', 0xff3020, { glow: 1.0 }); // the red lamp on the boom's end
          a.sign('SOUTH SHAFT · LIFT 1', 0, h + 0.35, -0.08, 2.6, 0.4, '#23262b', '#e8c020', 'stencil');
      }, RIM); }
    props.push({ key: 'chain_hoist', x: CAGE.x, z: r2(CAGE.z + 5.9), y: r2(RIM + 5.6) });
    P('cable_drum', CAGE.sx - 2, CAGE.sy - 2, { face: 90 }); P('generator', CAGE.sx + 3, CAGE.sy - 2, { face: 180 }); dec('cable_drum', CAGE.sx - 3, CAGE.sy - 2);
    P('babel_crane', 25, 36, { face: 135 }); P('con_metal_yellow_barrier', CAGE.sx + 3, CAGE.sy - 1, { face: 0 }); P('con_metal_yellow_barrier', CAGE.sx - 3, CAGE.sy - 1, { face: 0 });
    /* (the Polar Opening's warning ring, trefoil and dosimeter came here with the way down: PLAN 3) */
    P('warning_tape', CAGE.sx - 1, CAGE.sy - 2); P('warning_tape', CAGE.sx + 2, CAGE.sy - 1); P('radiation_sign', CAGE.sx + 2, CAGE.sy); dec('psx_dosimeter_1', CAGE.sx + 2, CAGE.sy);
    native('men in black', 43, 34, 200, null);
    /* crates and reels at the rim: the dig's stores */
    P('con_wooden_dark_large_box', 44, 36); P('con_multi_pallet_01', 45, 37); dec('cable_drum', 44, 37); P('con_metal_white_large_closed_container', 45, 34, { face: 90 }); dec('con_fuel_barrel_02', 46, 35);
    /* FLOODLIGHTS round the outside of the rim road */
    P('flood_mast', 27, 35); P('flood_mast', 23, 51); P('flood_mast', 41, 58);
    /* THE GLOW AND THE STEAM down in the hole */
    { const FL = PIT.floor + 0.25;
      /* (the floor's own black lava-cracked sheet is the glow: drawn seams over it read as planks on screen, 12-01) */
      props.push({ key: 'light_glow', x: PX, z: PZ, y: r2(FL + 2), light: { color: 0xff8a3a, intensity: 2.0, dist: 60, y: 0 } });
      [[0, 0], [2.5, 1], [-3, 2], [1, -3.5], [-2, -2.5], [4.5, -1], [-5, 0.5], [3, 4]].forEach(([u, v], i) => props.push({ key: 'chimney_smoke', x: r2(PX + u * C), z: r2(PZ + v * C), y: r2(FL + 0.5 + (i % 3) * 3) })); }
    /* THE LEDGE + THE RAMP: a rope rail on posts on the edge that falls to the floor */
    { const edge = PITSQ.q.concat(PITSQ.e).filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ctx.cell[y + dy] && ctx.cell[y + dy][x + dx] === 'o'));
      edge.forEach(([x, y], i) => { const g = ctx.OVR.get(y * ctx.W + x), hy = g.reduce((s, v) => s + v, 0) / 4, d = Math.hypot(gc(x) - PX, gc(y) - PZ), ux = (gc(x) - PX) / d, uz = (gc(y) - PZ) / d;
          look('hole:ledgerail' + i, r2(gc(x) - ux * 1.4), r2(gc(y) - uz * 1.4), 0, a => { a.cyl(0, 0, 0, 0.06, 1.2, WD2, 0x6a5a48); a.box(0, 1.0, 0, 0.05, 0.05, 3.5, WD2, 0xd8c080, { ry: ryOf(ux, uz) }); a.box(0, 0.55, 0, 0.05, 0.05, 3.5, WD2, 0xd8c080, { ry: ryOf(ux, uz) }); }, r2(hy)); }); }
    /* THE ADMIRAL'S TUNNEL: a timber set every square, mouth to ledge, a corrugated roof with snow on it; its portal on the ledge */
    { const row = PITSQ.g.filter(([, y]) => y === PIT.tunnel[0]).sort((p, q) => p[0] - q[0]), z0 = gx(PIT.tunnel[0] + 1);
      row.forEach(([x], i) => { const g = ctx.OVR.get(PIT.tunnel[0] * ctx.W + x), fy = (g[0] + g[1]) / 2;
          look('hole:gallery' + i, gc(x), z0, 0, a => { const H = 3.1;
              [-3.3, 3.3].forEach(z => a.box(0, 0, z, 0.35, H, 0.35, WD2, 0x5a4630)); a.box(0, H, 0, 0.4, 0.35, 7.4, WD2, 0x5a4630);
              a.box(0, H + 0.35, 0, 3.55, 0.06, 7.6, COR, 0x7a8088, { roof: true }); a.box(0, H + 0.41, 0, 3.55, 0.5, 7.2, 'ice', 0xf4f8ff, { roof: true });
              for (const z of [-3.45, 3.45]) a.box(0, 0, z, 3.55, H, 0.08, WD2, 0x6a5a48);   // the lagging boards between the sets (the gallery's walls)
              if (i % 3 === 0) { a.box(0, H - 0.45, 0, 0.18, 0.18, 0.18, 'marble_light', 0xffd080, { glow: 1.0 }); }   // a bulkhead lamp every third set
          }, r2(fy)); });
      const ledgeX = PITSQ.q.filter(([, y]) => y === PIT.tunnel[0]).reduce((m, [x]) => Math.min(m, x), 99);
      look('hole:tunnelportal', gx(ledgeX), z0, 270, a => { [0, 0.9].forEach((z, i) => { const h = 3.6 - i * 0.2; a.box(-3.4, 0, -z, 0.4, h, 0.4, WD2, 0x5a4630); a.box(3.4, 0, -z, 0.4, h, 0.4, WD2, 0x5a4630); a.box(0, h, -z, 7.6, 0.4, 0.45, WD2, 0x5a4630); });
          a.sign('ADMIRAL\'S TUNNEL · 1947', 0, 3.75, 0.25, 4.2, 0.5, '#f4f0e6', '#23262b', 'stencil'); }, PIT.ledge);
      /* the rim road's timber deck over the gallery (the walk check's links are the tool's) */
      const deck = []; for (let x = 0; x < ctx.W; x++) if (ctx.cell[PIT.tunnel[0]][x] === 'g' && ctx.open(x, PIT.tunnel[0] - 1) && ctx.open(x, PIT.tunnel[1] + 1) && ctx.cell[PIT.tunnel[0] - 1][x] !== 'k') deck.push(x);
      if (deck.length) { const xa = Math.min(...deck), xb = Math.max(...deck) + 1;
          feat({ k: 'bridge', id: 'ant:tunneldeck', absY: true, x0: r2((gx(xa) + gx(xb)) / 2), z0: r2(gx(PIT.tunnel[0]) - 0.4), x1: r2((gx(xa) + gx(xb)) / 2), z1: r2(gx(PIT.tunnel[1] + 1) + 0.4), w: (xb - xa) * C, y: RIM, thick: 0.5, plain: true, rails: true, key: 'wood_planks' }); } }
    /* (the East Berm's flood mast and the watchers' tent came to the weather field: PLAN 3) */
    P('flood_mast', 66, 56); P('canvas_tent', 69, 52, { face: 270 }); dec('campfire', 68, 52); dec('psx_supply_crate_1', 69, 54); P('weather_mast', 61, 52);
}
exports.dress = ctx => {
    const { P, dec, native, sayOf } = ctx;
    /* The Station Yard: cargo either side of the Traverse */
    P('psx_supply_crate_1', 50, 52); P('psx_wooden_crate_1', 50, 53); P('psx_wooden_crate_2', 51, 55); P('snow_sled', 57, 55); P('signpost', 52, 51); P('flood_mast', 49, 57); P('flood_mast', 58, 51);
    dec('psx_metal_barrel_mp_1', 51, 52); dec('psx_metal_barrel_mp_2', 57, 56); dec('psx_jerrycan_1', 50, 54); dec('backpack', 56, 55); dec('psx_supply_crate_1_2', 49, 55);
    /* The Huts: between the two huts */
    P('firewood_stack', 69, 38); dec('snow_sled', 20, 41); dec('psx_metal_barrel_mp_0', 61, 40);
    /* The Radio Mast */
    P('dish', 69, 37); P('dish', 69, 46); dec('cable_drum', 67, 41);
    /* The Garage */
    P('car_truck', 49, 43); P('car_suv', 52, 43); P('tire_stack', 54, 39); dec('psx_jerrycan_1_1', 53, 44); P('tool_chest', 54, 41);
    /* The Ice Core */
    P('psx_wooden_crate_3', 18, 39); dec('cable_drum', 14, 42); P('flood_mast', 19, 39);
    /* The Tank Farm */
    P('ind_silo', 20, 52); P('ind_silo', 22, 52); P('ind_silo', 21, 55); P('generator', 14, 55); dec('psx_metal_barrel_mp_3', 20, 56); dec('gas_cylinder_rack', 17, 56);
    /* The Weather Field */
    P('weather_mast', 66, 51); P('brass_telescope', 65, 55); P('weather_mast', 61, 55); dec('psx_supply_crate_1_3', 66, 54);
    insides(ctx);
    dressing(ctx);
    hole(ctx);
    /* who is there */
    native('men in black', 63, 41, 180, null); native('men in black', 50, 50, 270, null);
};
/* THE AIR (pass 3): spindrift low over the open yard and the cross track, under the room's own falling snow */
exports.airZones = () => [{ sx0: 12, sy0: 45, sx1: 60, sy1: 60, kind: 'dust', color: 0xffffff, n: 260, speed: 0.6 },
    /* THE SOUTH HOLE (PLAN 3): steam rising out of the hole (three-renderer.js HQ_ATMOS_KINDS `steam`) */
    { sx0: 27, sy0: 37, sx1: 46, sy1: 56, kind: 'steam', color: 0xe8f0f6, n: 240, speed: 1 }];
