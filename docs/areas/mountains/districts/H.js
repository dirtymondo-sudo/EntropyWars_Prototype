/* THE MOUNTAINS · THE NORTH HOLE (district H, 8 plots of room `site_prebuilt_northpole_plots`, the room's two east columns; 2026-12-01)
   mondo 12-01: "i want to make an entry point into the earth at the north pole and in antarctica"; the connected underground plan (layout A, his OK
   12-01: the North Hole leads down to Agartha; https://claude.ai/artifact/T5tMofwgWzsXi2JE6KmMKi) and the height plan (his "looks good" 12-01,
   /mnt/project-files/north-hole/height_plan.png). His board calls the North Pole a surveillance state: the hole is a GUARDED BORDER, fenced,
   gated, watched (the southern hole in Antarctica is the open dig site).
   THE SQUARES AND THE HEIGHTS ARE THE PLAN, hole.js (read by bake-mountains.js: makeRoom `east`); this file is what stands on them.
   After an edit: `node bake-mountains.js`, then RULE #1.

   WHAT STANDS HERE
   - THE FENCE: chain-link panels on every square of the fence line `F` (a ring round the hole, level, not walked), each panel along the ring; one
     gate on the south side (two squares), the boom gate standing open beside it, a guard booth you walk into, floodlight masts either side
   - THE WATCH TOWERS: four steel towers on the rim inside the fence (NW, NE, SW, SE), a deck 7 m up with a rail, a roof and a searchlight
     (`followspot`) on it, a ladder up one leg (drawn: nobody climbs)
   - THE LIP: barbed wire along the hole's edge on the rim (the wall below is rock: nobody steps off; the wire says so)
   - THE LEDGE: one turn down the hole's wall, 16 levels, from the entry square south of the hole (by the gate) west, north and east to its foot;
     barbed wire along its edge over the drop; a lamp every quarter turn
   - THE TUNNEL MOUTH at the ledge's foot: the link `northpole_agartha` (ctx.anchor('shaft')), Agartha's own vault leaf, timbers round it
   - THE HOLE: steam rising out of the dark (`chimney_smoke`, tall), a green light far down (the room's shell `suns`, bake-mountains.js)
   - THE CHECKPOINT (P04-03): the guard house you walk into (a counter, a desk, lockers, a heater, a map board); THE MOTOR POOL (P05-03): the
     military pack's Bradley, two jeeps, a container, cable drums, crates
   KNOWN MISSING: nobody stands guard (the board's people for the North Pole are the village's; mondo's call who watches the hole). */
'use strict';
const HOLE = require('./hole.js');
const TOWERS = [[52, 13], [67, 13], [53, 27], [66, 27]];   // room squares, the rim's corners inside the fence

exports.apply = ctx => {
    const R = ctx, { building, S, N, U } = ctx;
    const at = (x, y) => { const px = Math.floor(x / N), py = Math.floor(y / N); return ['P' + String(px).padStart(2, '0') + '-' + String(py).padStart(2, '0'), x - px * N, y - py * N]; };
    const CONC = U('ConcreteSlab2a'), CORR = U('MetalCorrugatedPainted1a');
    /* THE GUARD BOOTH at the gate (2 x 2 squares east of the road, its door on the road side) */
    { const [p, lx, ly] = at(62, 31);
      building('np_booth', p, [lx, ly, lx + 2, ly + 2, 'W'], 3.2, { leaf: 'leaf_window_medium', keyIn: CONC, floorIn: CONC }, (a, w, d, dr) => {
          a.shell(w, 3.2, d, CORR, 0x6a7468, dr, [3.5, 1.75]); a.box(0, 0, 0, w + 0.3, 0.5, d + 0.3, 'rocks_5', 0x9a9aa0, { faces: 'blr', top: false });
          a.box(0, 3.2, 0, w + 0.8, 0.3, d + 0.8, 'ice', 0xf4f8ff, { roof: true });                                               // a flat roof under its snow
          for (const s of [-1, 1]) a.box(s * w / 4, 1.3, d / 2 + 0.06, 1.6, 1.1, 0.06, 'marble_light', 0x9fc4e0, { glow: 0.9 });   // the long window onto the gate
          a.box(0, 0.95, -d / 2 + 0.5, w - 0.6, 0.9, 0.6, CONC, 0x8a8a84); }); }
    /* THE GUARD HOUSE (P04-03, 5 x 4 squares, its door north onto the yard) */
    { const [p, lx, ly] = at(51, 37);
      building('np_guardhouse', p, [lx, ly, lx + 5, ly + 4, 'N'], 3.6, { leaf: 'leaf_shabby_wood', keyIn: CONC, floorIn: CONC }, (a, w, d, dr) => {
          a.shell(w, 3.6, d, CORR, 0x55604f, dr, [3.5, 1.75]); a.box(0, 0, 0, w + 0.4, 0.6, d + 0.4, 'rocks_5', 0x9a9aa0, { faces: 'blr', top: false });
          a.box(0, 0, 0, w - 0.1, 0.14, d - 0.1, CONC, 0x8c8a84);
          a.roof('gable', 0, 3.6, 0, w + 1.2, 1.6, d + 1.2, 'ice', 0xf4f8ff, { keyEnd: CORR, tintEnd: 0x55604f });
          for (const x of [-w / 2 + 2.4, w / 2 - 2.4]) a.box(x, 1.3, d / 2 + 0.06, 1.8, 1.2, 0.06, 'marble_light', 0xffd8a0, { glow: 1.0 });   // lit windows either side of the door
          for (const s of [-1, 1]) a.box(s * (w / 2 + 0.06), 1.3, 0, 0.06, 1.2, 1.8, 'marble_light', 0xffd8a0, { glow: 1.0 }); });
      R.count.guardhouse = 1; }
};

exports.build = ctx => {
    const R = ctx, { props, feat, look, sheet, ARCH, mx, mz, gx, gz, C, N, r2, taken, cell, anchor } = ctx;
    const B = R.BUILT_H = R.BUILT_H || {};
    const sq = (x, y) => { if (!R.open(x, y) || taken.has(x + ':' + y) || cell[y][x] === 'B') throw new Error('H.js: square ' + x + ',' + y + ' is not free (' + cell[y][x] + ')'); taken.add(x + ':' + y); };
    const P = (key, x, z, q) => props.push(Object.assign({ key, x: r2(x), z: r2(z) }, q || {}));
    const CX = gx(HOLE.CX), CZ = gz(HOLE.CY);   // the hole's middle, metres
    const ang = (x, z) => Math.atan2(z - CZ, x - CX);   // (radians, east = 0, south = +pi/2)
    const tangentFace = (x, z) => { const a = ang(x, z); return Math.round((90 + a * 180 / Math.PI + 360 * 2) % 360); };
    /* (a prop's face turns it the other way round from atan2's angle: face 90 + the angle lays a panel along the circle; 90 - it stood them across it, mondo 12-01) */
    /* ── THE FENCE: chain-link panels end to end on a true circle through the fence line's squares (the squares `F` are the barrier; the panels are
       their look, round, not stepped), the gate's two squares left open ── */
    let panels = 0;
    { const RM = (HOLE.R_LINE + 0.55) * C, n = Math.round(2 * Math.PI * RM / 3.5), gateHalf = (C + 0.4) / RM * 180 / Math.PI;
      for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI, deg = ((a * 180 / Math.PI - 90) % 360 + 360) % 360;   // (deg: from the south point, as hole.js theta)
          if (deg < gateHalf || deg > 360 - gateHalf) continue;
          const px = CX + Math.cos(a) * RM, pz = CZ + Math.sin(a) * RM;
          P('chain_fence', px, pz, { face: tangentFace(px, pz), span: r2(2 * Math.PI * RM / n + 0.05), noBlock: true }); panels++; } }
    R.count.fencePanels = panels;
    /* the gate: the boom standing open on the outside of the two gate squares, floodlights either side, a warning plate on the booth */
    { const gxm = (mx(HOLE.GATE[0][0]) + mx(HOLE.GATE[1][0])) / 2, gzm = mz(HOLE.GATE[0][1]);
      P('boom_gate', gxm - 3.0, gzm + 2.6, { face: 0, span: 4.4, noBlock: true });
      [[57, 32], [64, 32]].forEach(([x, y]) => { sq(x, y); P('flood_mast', mx(x), mz(y), {}); }); }
    /* ── THE WATCH TOWERS: four legs, a deck 7 m up with its rail, a roof, a searchlight turned on the hole and one on the fence ── */
    TOWERS.forEach(([x, y], i) => { sq(x, y); const tx = mx(x), tz = mz(y), H = 7, L = 1.35, STEEL = 0x4a5048, a = sheet();
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * L, 0, sz * L, 0.22, H, 0.22, 'urban:MetalCorrugatedPainted1a', STEEL);
        for (const yy of [2.2, 4.6]) { for (const s of [-1, 1]) { a.box(0, yy, s * L, 2 * L, 0.12, 0.12, 'urban:MetalCorrugatedPainted1a', STEEL); a.box(s * L, yy, 0, 0.12, 0.12, 2 * L, 'urban:MetalCorrugatedPainted1a', STEEL); } }
        a.box(0, H, 0, 3.6, 0.22, 3.6, 'urban:WoodGeneric1a', 0x6a5a48);                                                      // the deck
        for (const s of [-1, 1]) { a.box(0, H + 1.0, s * 1.75, 3.6, 0.08, 0.08, 'urban:MetalCorrugatedPainted1a', STEEL); a.box(s * 1.75, H + 1.0, 0, 0.08, 0.08, 3.6, 'urban:MetalCorrugatedPainted1a', STEEL);
            a.box(0, H + 0.2, s * 1.75, 3.6, 0.7, 0.05, 'urban:MetalCorrugatedPainted1a', 0x55604f); }                         // the rail and its kick plate
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * 1.6, H + 0.2, sz * 1.6, 0.12, 2.4, 0.12, 'urban:MetalCorrugatedPainted1a', STEEL);
        a.box(0, H + 2.6, 0, 4.2, 0.2, 4.2, 'urban:MetalCorrugatedPainted1a', 0x55604f); a.box(0, H + 2.8, 0, 4.0, 0.14, 4.0, 'ice', 0xf4f8ff);   // the roof + its snow
        for (let k = 0; k < 14; k++) a.box(-L - 0.18, 0.35 + k * 0.5, -0.0, 0.06, 0.06, 0.6, 'urban:MetalCorrugatedPainted1a', STEEL);           // the ladder up the west legs
        ARCH.push({ k: 'arch', id: 'pole:np_tower_' + i, x: r2(tx), z: r2(tz), rot: 0, parts: a.P });
        const toHole = Math.round((90 - ang(tx, tz) * 180 / Math.PI + 180 + 720) % 360);
        P('followspot', tx + 0.6, tz, { y: H + 0.12, face: toHole, noBlock: true }); P('followspot', tx - 0.6, tz, { y: H + 0.12, face: (toHole + 180) % 360, noBlock: true }); });
    R.count.towers = TOWERS.length;
    /* ── THE LIP + THE LEDGE'S EDGE: barbed wire on every edge between a walked square and the drop (the rim over the wall, the ledge over the dark) ── */
    let wire = 0;
    const walk = (x, y) => R.open(x, y), dropOf = (x, y) => cell[y] && (cell[y][x] === 'r' || cell[y][x] === 'v');
    for (let y = 0; y < R.H; y++) for (let x = HOLE.X0; x < HOLE.X0 + HOLE.W; x++) { if (!walk(x, y)) continue; const r = HOLE.rad(x + 0.5, y + 0.5);
        if (r > HOLE.R_LINE) continue;
        const rimSq = r >= HOLE.R_FACE;
        [[1, 0, 90], [-1, 0, 90], [0, 1, 0], [0, -1, 0]].forEach(([dx, dy, f]) => { const X = x + dx, Y = y + dy; if (!dropOf(X, Y)) return;
            if (rimSq ? cell[Y][X] !== 'r' : cell[Y][X] !== 'v') return;                                                         // the rim's wire is over the wall, the ledge's over the dark
            if (HOLE.theta(X + 0.5, Y + 0.5) < HOLE.ENTRY + 2 && rimSq) return;                                                // (the entry: no wire where the rim steps onto the ledge)
            P('barbed_wire_fence', mx(x) + dx * 1.45, mz(y) + dy * 1.45, { face: f, span: 3.5, noBlock: true }); wire++; }); }
    R.count.wire = wire;
    /* ── THE LEDGE'S LAMPS: a flood mast at each quarter turn, on the ledge's outer square (the wall side) ── */
    [70, 160, 250].forEach(t => { let best = null;
        for (let y = 0; y < R.H; y++) for (let x = HOLE.X0; x < HOLE.X0 + HOLE.W; x++) { if (!walk(x, y) || taken.has(x + ':' + y)) continue; const r = HOLE.rad(x + 0.5, y + 0.5); if (r >= HOLE.R_FACE || r < HOLE.R_LEDGE - 1) continue;
            const d = Math.abs(((HOLE.theta(x + 0.5, y + 0.5) - t) + 540) % 360 - 180); if (!best || d < best[0]) best = [d, x, y]; }
        sq(best[1], best[2]); P('flood_mast', mx(best[1]), mz(best[2]), {}); });
    /* ── THE TUNNEL MOUTH: the ledge's last square (its foot, at the turn's end), the door in the wall outside it ── */
    { let best = null;
      for (let y = 0; y < R.H; y++) for (let x = HOLE.X0; x < HOLE.X0 + HOLE.W; x++) { if (!walk(x, y)) continue; const r = HOLE.rad(x + 0.5, y + 0.5); if (r >= HOLE.R_FACE) continue;
          const t = HOLE.theta(x + 0.5, y + 0.5); if (t > 360 - HOLE.SEAM) continue; if (!best || t > best[0] || (t === best[0] && r > best[3])) best = [t, x, y, r]; }
      const [, x, y] = best; taken.add(x + ':' + y);
      const out = ang(mx(x), mz(y)), face = Math.round((90 - out * 180 / Math.PI + 720) % 360);   // the door faces back into the hole: its leaf in the wall behind the square
      const dx = Math.cos(out) * 1.2, dz = Math.sin(out) * 1.2;
      anchor('shaft', { x: r2(mx(x) + dx), z: r2(mz(y) + dz), face: (face + 180) % 360 });
      const a = sheet(); a.box(-1.9, 0, 0, 0.45, 4.4, 0.45, 'urban:WoodGeneric1a', 0x5a4636); a.box(1.9, 0, 0, 0.45, 4.4, 0.45, 'urban:WoodGeneric1a', 0x5a4636); a.box(0, 4.4, 0, 4.3, 0.45, 0.5, 'urban:WoodGeneric1a', 0x5a4636);   // the timbered portal round the vault leaf
      ARCH.push({ k: 'arch', id: 'pole:np_mouth', x: r2(mx(x) + dx * 1.15), z: r2(mz(y) + dz * 1.15), rot: face, parts: a.P });
      R.count.mouth = [x, y]; }
    /* ── THE LIP'S ROCKS: a broken rock on every square of the wall's top ring (the ground is a 3.5 m grid: without them the lip read as a stepped
       square from above; mondo's reference is a round pit) ── */
    { const ROCKS = ['psxg_rock_1', 'psxg_rock_2', 'psxg_rock_3', 'psxg_rock_4']; let n = 0;
      for (let y = 0; y < R.H; y++) for (let x = HOLE.X0; x < HOLE.X0 + HOLE.W; x++) { if (cell[y][x] !== 'r') continue; const r = HOLE.rad(x + 0.5, y + 0.5), t = HOLE.theta(x + 0.5, y + 0.5); if (r < HOLE.R_LEDGE - 0.3 || t < HOLE.ENTRY + 14 || t > 360 - HOLE.SEAM - 6) continue;   // (none over the entry and the seam: the way down stays in sight from the gate)
          P(ROCKS[Math.floor(R.rnd() * 4)], mx(x) + (R.rnd() - 0.5) * 1.2, mz(y) + (R.rnd() - 0.5) * 1.2, { h: r2(0.9 + R.rnd() * 0.9), face: Math.round(R.rnd() * 360), noBlock: true }); n++; }
      R.count.lipRocks = n; }
    /* ── THE HOLE: steam rising out of the dark ── */
    [[0, 0], [-6, 4], [5, -5], [4, 6], [-5, -6]].forEach(([dx, dz]) => P('chimney_smoke', CX + dx, CZ + dz, { rise: 95, noBlock: true }));
    /* ── THE CHECKPOINT YARD + THE MOTOR POOL ── */
    [[51, 33], [68, 33], [51, 41], [68, 41]].forEach(([x, y]) => { sq(x, y); P('flood_mast', mx(x), mz(y), {}); });
    const veh = (key, x0, y0, x1, y1, face) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) sq(x, y); P(key, (mx(x0) + mx(x1)) / 2, (mz(y0) + mz(y1)) / 2, { face }); };
    veh('mil_m3', 63, 36, 63, 37, 0); veh('military_jeep', 65, 36, 65, 37, 0); veh('military_jeep', 67, 36, 67, 37, 0);
    veh('ind_container', 63, 40, 64, 41, 90);
    [[66, 40, 'cable_drum'], [67, 40, 'cable_drum'], [66, 41, 'psx_supply_crate_1'], [60, 38, 'psx_wooden_crate_2'], [60, 39, 'psx_wooden_crate_1']].forEach(([x, y, k]) => { sq(x, y); P(k, mx(x), mz(y), { face: 90 }); });
};
