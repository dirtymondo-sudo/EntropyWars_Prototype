/* THE D.U.M.B., district K · CERN, THE RING (22 plots: the outer ring of the base).
   One thread a file (docs/notes/claims.md). Read by `node bake-dumb.js`; rules: docs/notes/areas-complexes.md "THE D.U.M.B. ON PLOTS".
   BRIEF: the collider tunnel as an octagon round the whole base ("The ring is round." "It is an octagon." "It is round enough for the
   beam."): four squares wide, the beam pipe on its outer wall. On its four sides: the Control Room + the Vent (north), the Detector Hall
   (east, the landmark: THE BEAM), the Blast Door (south: Room 999's way in from the bay), the Beam Dump (west). A service room in each
   corner. Level P3's tunnel crosses it at the West and East Gantries (district P).
   THE REBUILD (2026-12-24, mondo: "Build all of it"; plan + mock-ups /mnt/project-files/dumb-rebuild/): THE COLLIDER HALL is the whole plot P06-03, a
   cavern 24.6 m high with its floor at level 0; the machine (Meshy, `dumb_detector`) fills 7 x 6 squares with the ring's beam through its
   middle; decks at the ring's floor on three sides, a gallery over the west one, two stairs and a ladder to the pit. THE RING is a round
   vaulted tunnel with ribs, a cable tray, painted pipes and a lamp every three squares; a Meshy magnet stands on every second square of its
   outer row, each square of that row filled whole (you cross on the steel crossovers, as before). ── */
'use strict';
const U = n => 'urban:' + n;
module.exports = {
    look: { wall: U('ConcretePrecast1a'), tint: 0xaab4c0, gain: 1.9, band: 0x3a8fe0, ceil: U('ConcretePanels3a'), ceilTint: 0x8a94a4, light: 0xbfe6ff, every: 9, dado: { key: U('MetalPipePainted5a'), tint: 0xc8d4e8, h: 1.05 } },
    looks: { 'P06-03': { wall: U('ConcretePanels4a'), tint: 0xa8b0bc, gain: 2.0, band: 0xe0b020, light: null, dado: { key: U('MetalWallRibbed1a'), tint: 0xb0b8c4, h: 3.5, uv: 3.5 }, ribs: { w: 0.9, t: 0.5, key: U('MetalBeams1a'), tint: 0xb8c0cc, gain: 1.7 }, beams: { step: 2, w: 0.6, h: 1.1, key: U('MetalBeams1a'), tint: 0x9aa4b0 } } },
    /* ── WORLD POLISH thread 8 (2026-11-20, mondo's OK on the plan): THE RING ON THE SQUARES. The ring is a level under Level P3 now (10.5 m), so
       the tram tunnel crosses it on two bridges (P.js). The beam pipe is SOLID (a low wall all round): you cross it on steel crossovers, a
       stair up, a deck over the pipe, a stair down, to the alcoves on its far side, the Control Room (a step up, 12.25 m, a window on the ring),
       the Blast Door and the Beam Dump. One alcove off each plain plot, inner side or across the pipe. THE DETECTOR HALL is a pit 5.25 m under
       the ring's catwalk (a stair down, a ladder out, a gap in the rail). The beam stays level and straight: that is a collider. ── */
    build(ctx) {
        const { C, r2, gcx, gcz, gx, gz, cell, W, H, plot } = ctx, c = W / 2, BLUE = 0x3a78c0, GR = 0x3a4048;
        const M = ctx.room('P00-00', 0, 0, W, H, 'ring');   // u = x, v = y on the map; heights over the ring's floor (10.5)
        /* THE CROSSOVERS: a stair up from the walk, a deck over the pipe at 1.75, (a stair down the far side) */
        const XO = new Set(), STEEL = U('MetalDiamondPlate1a');
        const cross = (side, a0, a1, down) => { const w = a1 - a0 + 1, m = (a0 + a1 + 1) / 2;
            if (side === 'n') { M.stair(m, 6, m, 5, w, 0, 1.75, 'steel'); M.deck(a0, 4, a1 + 1, 5, 1.75, STEEL); if (down) M.stair(m, 3, m, 4, w, 0, 1.75, 'steel'); M.guard('v', a0, 4, 5, 1.75, BLUE); M.guard('v', a1 + 1, 4, 5, 1.75, BLUE); for (let x = a0; x <= a1; x++) XO.add(x + ':4'); }
            if (side === 's') { M.stair(m, 78, m, 79, w, 0, 1.75, 'steel'); M.deck(a0, 79, a1 + 1, 80, 1.75, STEEL); if (down) M.stair(m, 81, m, 80, w, 0, 1.75, 'steel'); M.guard('v', a0, 79, 80, 1.75, BLUE); M.guard('v', a1 + 1, 79, 80, 1.75, BLUE); for (let x = a0; x <= a1; x++) XO.add(x + ':79'); }
            if (side === 'w') { M.stair(6, m, 5, m, w, 0, 1.75, 'steel'); M.deck(4, a0, 5, a1 + 1, 1.75, STEEL); if (down) M.stair(3, m, 4, m, w, 0, 1.75, 'steel'); M.guard('u', a0, 4, 5, 1.75, BLUE); M.guard('u', a1 + 1, 4, 5, 1.75, BLUE); for (let y = a0; y <= a1; y++) XO.add('4:' + y); }
            if (side === 'e') { M.stair(78, m, 79, m, w, 0, 1.75, 'steel'); M.deck(79, a0, 80, a1 + 1, 1.75, STEEL); if (down) M.stair(81, m, 80, m, w, 0, 1.75, 'steel'); M.guard('u', a0, 79, 80, 1.75, BLUE); M.guard('u', a1 + 1, 79, 80, 1.75, BLUE); for (let y = a0; y <= a1; y++) XO.add('79:' + y); } };
        cross('n', 17, 18, true); cross('n', 65, 66, true); cross('n', 39, 39, false); cross('n', 44, 44, false);
        cross('s', 29, 30, true); cross('s', 53, 54, true); cross('s', 41, 43, true);
        cross('w', 17, 18, true); cross('w', 41, 42, true); cross('e', 29, 30, true); cross('e', 53, 54, true);
        /* ════ THE TUNNEL + THE MAGNETS (2026-12-24). The band's four sides and four cuts as LINES (metres, the room's frame): `at(n)` = the line n squares from
           the middle (34 the inner wall, 36 the middle, 38 the outer). A piece a plot, so each is drawn with its plot. ════ */
        const RB = 10.5, MAG = 0.965, S0 = 27, CONC = U('ConcretePanels3a'), RIB = U('MetalBeams1a');
        const VAULT = [[-7, 4.2], [-6.1, 5.35], [-4.2, 6.35], [-1.6, 6.9], [1.6, 6.9], [4.2, 6.35], [6.1, 5.35], [7, 4.2]];
        const tube = (d, y, r, n) => { const o = []; for (let i = 0; i <= (n || 8); i++) { const a = i / (n || 8) * 2 * Math.PI; o.push([r2(d + Math.cos(a) * r), r2(y + Math.sin(a) * r)]); } return o; };
        /* side: 'n' | 'e' | 's' | 'w'; t runs along it from -S0 to S0 squares */
        const spot = (side, t, n) => side === 'n' ? [t * C, -n * C, 0, -1] : side === 's' ? [t * C, n * C, 0, 1] : side === 'w' ? [-n * C, t * C, -1, 0] : [n * C, t * C, 1, 0];
        const line = (pts, prof, o) => { const mx = r2(pts.reduce((a, p) => a + p[0], 0) / pts.length), mz = r2(pts.reduce((a, p) => a + p[1], 0) / pts.length); ctx.part(Object.assign({ s: 'sweep', p: [mx, RB, mz], prof, path: pts.map(p => [r2(p[0] - mx), r2(p[1] - mz), p[2], p[3]]), ds: true }, o)); };
        const GAPS = { e: [[-6, 6], [18, 30]], w: [[18, 30]], n: [], s: [] };   // no vault: the Collider Hall, the two tram gantries (squares from the middle)
        const inGap = (side, t) => GAPS[side].some(g => t > g[0] && t < g[1]);
        const tunnel = (pts, lit) => { line(pts, VAULT, { key: CONC, tint: 0xa4aebc, gain: 1.9, uv: 3.5 });
            line(pts, [[-6.95, 3.35], [-6.25, 3.35], [-6.25, 3.55]], { key: U('MetalSubwayGrill1a'), tint: 0xb0b8c0, uv: 1.75 });                                        // the cable tray + three cables
            [[-6.75, 0xe07820], [-6.6, 0x2a78d0], [-6.45, 0x18181c]].forEach(q => line(pts, tube(q[0], 3.45, 0.07, 5), { tint: q[1] })); };
        for (const side of ['n', 'e', 's', 'w']) {
            for (let a = -S0; a < S0;) { const b = Math.min(S0, Math.floor((a + 42) / 12) * 12 + 12 - 42); if (!inGap(side, (a + b) / 2)) {
                    tunnel([spot(side, a, 36), spot(side, b, 36)]);
                    const pipes = (p, q) => { if (q - p < 0.5) return; [[6.55, 3.75, 0.2, 'MetalPipePainted2a'], [6.6, 3.2, 0.14, 'MetalConduit1a']].forEach(k => line([spot(side, p, 36), spot(side, q, 36)], tube(k[0], k[1], k[2], 7), { key: U(k[3]), tint: 0xffffff, gain: 1.7, uv: 1.75 })); };
                    if (side === 'n' && a < 5 && b > -5) { pipes(a, Math.min(b, -5)); pipes(Math.max(a, 5), b); } else pipes(a, b); }   // (the Control Room's doors stand where they would run)
                a = b; }
            /* the ribs, one every third square, a lamp between two of them */
            for (let t = -S0 + 1.5; t < S0; t += 3) { if (inGap(side, t)) continue;
                const inset = VAULT.map(q => [r2(q[0] * 0.975), r2(q[1] - 0.16)]); line([spot(side, t - 0.12, 36), spot(side, t + 0.12, 36)], inset, { key: RIB, tint: 0x9aa4b4, gain: 1.6, uv: 1.75 });
                if (t + 1.5 < S0 && !inGap(side, t + 1.5)) { const q = spot(side, t + 1.5, 36), ns = side === 'e' || side === 'w'; M.strip(42 + q[0] / C, 42 + q[1] / C, 6.75, ns ? 'v' : 'u', 0xd6ecff, { i: 1.1, dist: 15 }); } } }
        const diag = (n, m) => [[S0, -n, 0, -1], [n, -S0, 1, 0]].map(p => { const r = [[p[0], p[1], p[2], p[3]], [-p[1], p[0], -p[3], p[2]], [-p[0], -p[1], -p[2], -p[3]], [p[1], -p[0], p[3], -p[2]]][m]; return [r[0] * C, r[1] * C, r[2], r[3]]; });
        for (let m = 0; m < 4; m++) { const g = diag(36, m); tunnel(g); const mid = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2]; for (const f of [0.2, 0.5, 0.8]) M.strip(42 + (g[0][0] + (g[1][0] - g[0][0]) * f) / C, 42 + (g[0][1] + (g[1][1] - g[0][1]) * f) / C, 6.75, 'u', 0xd6ecff, { i: 1.0, dist: 13 }); }
        /* the vault's ends, where it opens on a taller hall */
        for (const q of [['e', -6], ['e', 6], ['e', 18], ['e', 30], ['w', 18], ['w', 30]]) { if (q[1] === 30) continue; const c0 = spot(q[0], q[1], 36); ctx.part({ s: 'archw', p: [r2(c0[0]), RB, r2(c0[1])], size: [14.4, 7.2, 0.5], hole: [13.9, 4.2, 0], rise: 2.6, seg: 16, key: CONC, tint: 0xa4aebc, gain: 1.9, uv: 3.5, faces: 'fb' }); }
        /* THE BEAM LINE: one pipe all the way round, a magnet on every second square of the outer row (n = 37), every square of that row filled whole */
        const beam = (pts) => line(pts, tube(0, MAG, 0.3, 8), { key: U('MetalConduit1a'), tint: 0xe0e8f0, gain: 1.8, uv: 1.75 });
        const magnet = (x, z, face) => ctx.props.push({ key: 'dumb_magnet', x: r2(x), z: r2(z), y: RB, face, noBlock: true, noSeat: true });
        const PL = (x, y) => { ctx.part({ s: 'box', p: [gcx(x), RB, gcz(y)], size: [3.44, 0.16, 3.44], key: U('MetalDiamondPlate1a'), tint: 0x8a9098, gain: 1.6, uv: 1.75 }); };
        const D0 = 26.5;   // where a side's line meets a cut's (the cut's line runs through its squares' middles)
        for (const side of ['n', 'e', 's', 'w']) for (let a = -D0; a < D0;) { const b = Math.min(D0, Math.floor((a + 42) / 12) * 12 + 12 - 42); if (!(side === 'e' && a >= -6 && b <= 6)) beam([spot(side, a, 37.5), spot(side, b, 37.5)]); a = b; }
        for (let m = 0; m < 4; m++) { const P = [[D0, -37.5], [37.5, -D0]].map(p => [[p[0], p[1]], [-p[1], p[0]], [-p[0], -p[1]], [p[1], -p[0]]][m]), nn = [[0.7071, -0.7071], [0.7071, 0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]][m]; beam(P.map(p => [p[0] * C, p[1] * C, nn[0], nn[1]])); }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (cell[y][x] === 'x') continue; const dx = x + 0.5 - c, dy = y + 0.5 - c, ax = Math.abs(dx), ay = Math.abs(dy), n = Math.max(ax, ay, ax + ay - 27); if (n < 37 || n >= 38) continue;
            const cut = ax + ay - 27 >= Math.max(ax, ay), ew = !cut && ax > ay; if (x === 79 && y >= 39 && y <= 44) continue; ctx.taken.add(x + ':' + y);
            const over = XO.has(x + ':' + y), k = ew ? y : x; if (!over) { PL(x, y);
                if (cut) { if ((x + y) % 2 === 0 || x % 2 === 0) magnet(gcx(x), gcz(y), dx * dy > 0 ? 45 : 135); }
                else if (k % 2 === 0) magnet(ew ? r2(dx > 0 ? 37.5 * C : -37.5 * C) : gcx(x), ew ? gcz(y) : r2(dy > 0 ? 37.5 * C : -37.5 * C), ew ? 90 : 0);
                else ctx.part({ s: 'box', p: [gcx(x), RB, gcz(y)], size: [0.5, 0.75, 0.5], key: U('MetalPipePainted3a'), tint: 0xffd850, gain: 1.6 });
                ctx.feat({ k: 'wall', block: true, x0: r2(gcx(x) - 0.02), z0: gcz(y), x1: r2(gcx(x) + 0.02), z1: gcz(y), t: 3.4, h: 3.25, y: r2(RB + 3.25), y0: RB, ghost: true, rail: false }); ctx.SOLIDS.push([gx(x), gz(y), gx(x + 1), gz(y + 1), RB]); } }
        /* the alcoves' ceilings at the vault's foot (their squares: docs/plans/world-zones/draw-dumb.js), the corners', the spurs' */
        const LOW = (a, b, d, e) => M.ceil(a, b, d, e, 4.2, U('MetalWallRibbed1a'), 0x9aa4b0, { gain: 1.5 });
        [[15, 0, 21, 4], [27, 8, 33, 11], [51, 8, 57, 11], [63, 0, 69, 4], [0, 15, 4, 21], [8, 27, 11, 33], [8, 51, 11, 57], [73, 15, 76, 21], [80, 27, 84, 33], [80, 51, 84, 57], [15, 73, 21, 76], [27, 80, 33, 84], [51, 80, 57, 84], [63, 73, 69, 76],
         [41, 8, 44, 12], [44, 8, 47, 10], [41, 80, 44, 84]].forEach(q => LOW(q[0], q[1], q[2], q[3]));
        [[17.5, 2], [30, 9.5], [54, 9.5], [66, 2], [2, 18], [9.5, 30], [9.5, 54], [74.5, 18], [82, 30], [82, 54], [18, 74.5], [30, 82], [54, 82], [66, 74.5], [42.5, 82]].forEach(q => M.strip(q[0], q[1], 4.15, 'u', 0xfff0d8, { i: 0.9, dist: 11 }));
        M.box(4, 42, 4.2, 0.4, 4.6, 8 * C, CONC, 0xa4aebc, { gain: 1.9, uv: 3.5 });   // over the Beam Dump's side of the vault
        /* THE CONTROL ROOM: a step up (12.25), its two doors at the crossovers' heads, a window between them on the ring */
        { const S = 1.75, wl = { key: U('ConcreteStriped2a'), tint: 0xb0b8c4, gain: 1.9 };
          ctx.feat({ k: 'plateau', x: r2((gx(38) + gx(46)) / 2), z: r2((gz(1) + gz(4) + 0.5) / 2), w: 8 * C, d: r2(3 * C + 0.5), h: 12.25, edge: 0.05 });
          M.wall('u', 4, 38, 40, Object.assign({ y0: S, h: 3.5, doors: [[39.5, 'leaf_security']] }, wl)); M.wall('u', 4, 44, 46, Object.assign({ y0: S, h: 3.5, doors: [[44.5, 'leaf_security']] }, wl));
          M.wall('u', 4, 40, 44, Object.assign({ y0: S, h: 1.0 }, wl)); M.pane('u', 4, 40, 44, { y0: S + 1.0, h: 1.6 }); M.wall('u', 4, 40, 44, Object.assign({ y0: S + 2.6, h: 0.9, walk: false }, wl));
          M.sign('CONTROL ROOM', 42, 4.06, S + 3.0, 2.6, 0.4, 0, '#7fd0ff', '#10202c', 'stencil', 0.3);
          for (const x of [38, 39, 40, 44, 45]) M.hung('server_rack', x + 0.5, 1.05, 0, 0); M.hung('monitor_stack', 41.5, 1.05, 0, 1.4);
          for (const x of [40, 43]) { M.B('steel_table', x, 2, 0, { y: 12.25 }); M.dec('crt_terminal', x + 0.5, 2.4, 180, { y: S + 0.78 }); M.dec('computer_chair_grey', x + 0.5, 3.3, 0, { y: S }); }
          M.dec('mixing_console', 38.8, 2.6, 90, { y: S }); M.dec('psx_monitoring_screen_mp_1', 45.3, 2.5, 270, { y: S + 0.78 }); M.dec('water_cooler', 45.6, 1.5, 270, { y: S }); M.dec('desk_lamp', 40.3, 2.2, 0, { y: S + 0.78 });
          M.ceil(38, 1, 46, 4, S + 3.45, U('FibreCeilingTile1a'), 0xc0c8d0, { gain: 1.7 }); for (const x of [39.5, 42, 44.5]) M.strip(x, 2.5, S + 3.42, 'u', 0xcfe4ff, { i: 0.9, dist: 9 });
          M.who('ai', 42.5, 3.4, 0, ctx.sayOf(ctx.O.ring, 'ai')); }
        /* the Vent's head + the service bay */
        ctx.hang('radiation_sign', 'P03-00', 7, 10, 'e'); ctx.dec('warning_tape', 'P03-00', 6, 9); ctx.P('traffic_barrel', 'P03-00', 9, 8); ctx.P('traffic_barrel', 'P03-00', 10, 8); ctx.dec('fire_extinguisher', 'P03-00', 8, 9);
        /* ════ THE COLLIDER HALL (P06-03): u, v = the map's squares, heights over the ring's floor (the pit is 10.5 m under it). The machine's squares: x 76..82, y 39..44 ════ */
        { const PIT = -10.5, DK = U('MetalDiamondPlate1a'), YL = 0xe0b020, xm = 79.5, STL = U('MetalBeams1a');
          M.deck(72, 36, 84, 39, 0, DK); M.deck(72, 45, 84, 48, 0, DK); M.deck(72, 39, 75, 45, 0, DK);                                     // the decks: north, south, west
          M.deck(72, 38, 75, 42, 5.25, STEEL); M.stair(72.5, 45, 72.5, 42, 1, 0, 5.25, 'steel');                                             // the gallery over the west deck
          M.guard('v', 75, 38, 42, 5.25, YL); M.guard('u', 38, 72, 75, 5.25, YL); M.guard('u', 42, 73, 75, 5.25, YL);
          M.stair(75.5, 40, 75.5, 45, 1, PIT, 0, 'steel'); M.stair(83.5, 44, 83.5, 39, 1, PIT, 0, 'steel');                                   // down to the pit: the west stair, the east stair
          M.guard('v', 75, 39, 45, 0, YL); M.guard('u', 39, 75, 83, 0, YL); M.guard('u', 45, 76, 84, 0, YL);
          ctx.feat({ k: 'climb', x: M.X(77.5), z: r2(M.Z(45) - 0.3), face: 180, look: 'ladder', y0: 0, y1: RB });                            // and the ladder, by the machine's south face
          /* the machine: the model hung on the beam's line, its concrete cradle, its squares shut from the pit to the roof */
          ctx.props.push({ key: 'dumb_detector', x: r2(37.5 * C), z: 0, y: r2(RB + MAG - 12.25), face: 0, noBlock: true, noSeat: true });
          M.box(77.2, 42, PIT, 6.6, 3.5, 6 * C - 0.1, U('ConcretePanels3a'), 0xa0a8b0, { gain: 1.8, uv: 3.5 }); M.box(81.8, 42, PIT, 6.6, 3.5, 6 * C - 0.1, U('ConcretePanels3a'), 0xa0a8b0, { gain: 1.8, uv: 3.5 });
          for (const u of [77.2, 81.8]) M.box(u, 42, PIT + 3.5, 6.7, 0.25, 6 * C - 0.05, U('MetalWarningStripe2'), 0xffffff, { gain: 1.4, uv: 1.75 });
          [[76, 39.05, 83, 39.05], [76, 44.95, 83, 44.95], [76.05, 39, 76.05, 45], [82.95, 39, 82.95, 45]].forEach(q => ctx.feat({ k: 'wall', x0: r2(M.X(q[0])), z0: r2(M.Z(q[1])), x1: r2(M.X(q[2])), z1: r2(M.Z(q[3])), t: 0.3, h: 23.5, y: 23.5, y0: 0, ghost: true, rail: false }));
          for (let y = 39; y < 45; y++) for (let x = 76; x < 83; x++) ctx.taken.add(x + ':' + y); ctx.SOLIDS.push([gx(76), gz(39), gx(83), gz(45), 0]);
          beam([[37.5 * C, -21, 1, 0], [37.5 * C, -10.2, 1, 0]]); beam([[37.5 * C, 10.2, 1, 0], [37.5 * C, 21, 1, 0]]);
          cross('e', 37, 37, true); cross('e', 46, 46, true);                                                                                  // over the beam to the hall's east side
          /* the decks' steel: a deep beam along each edge, posts to the pit */
          for (const q of [['u', 39, 72, 84], ['u', 45, 72, 84], ['v', 75, 39, 45]]) { const L = (q[3] - q[2]) * C, m = (q[2] + q[3]) / 2; M.box(q[0] === 'u' ? m : q[1], q[0] === 'u' ? q[1] : m, -1.1, q[0] === 'u' ? L : 0.3, 0.95, q[0] === 'u' ? 0.3 : L, STL, 0xa8b0bc, { gain: 1.6, uv: 1.75, under: true }); }
          for (const q of [[72.1, 38.9], [75, 38.9], [72.1, 45.1], [75, 45.1], [79.5, 38.9], [79.5, 45.1], [83, 38.9], [83, 45.1], [75, 42]]) M.box(q[0], q[1], PIT, 0.6, 9.4, 0.6, STL, 0xa8b0bc, { gain: 1.6, uv: 1.75 });
          for (const q of [[72.1, 38.1], [74.9, 38.1], [74.9, 41.9]]) M.box(q[0], q[1], 0, 0.3, 5.1, 0.3, STL, 0xa8b0bc, { gain: 1.6, uv: 1.75 });
          /* the crane: a yellow girder across the hall under the roof, its hoist over the machine */
          for (const v of [41.3, 42.7]) M.box(78, v, 11.6, 12 * C, 1.0, 0.5, U('MetalPipePainted3a'), 0xffd850, { gain: 1.7, uv: 3.5, under: true }); M.box(77, 42, 12.0, 2.6, 1.1, 5.6, U('MetalPipePainted3a'), 0xffd850, { gain: 1.7, uv: 3.5, under: true });
          M.dec('chain_hoist', 77, 42, 0, { y: 10.2 });
          /* the pit: the men who run it, the coils, the cold */
          const P0 = { y: PIT, floor: true }, at = (k, u, v, f, x) => ctx.props.push(Object.assign({ key: k, x: M.X(u), z: M.Z(v), y: 0, face: f || 0 }, x || {}));
          at('dumb_console', 73.5, 41.5, 90); at('dumb_console', 73.5, 43.5, 90); at('retro_control_panel', 72.6, 39.6, 90); at('meshy_tesla_coil', 72.5, 37.5, 0); at('meshy_tesla_coil', 72.5, 46.5, 0); at('meshy_tesla_coil', 83.4, 37.0, 0); at('meshy_tesla_coil', 83.4, 46.6, 0);
          at('dockring', 74.5, 37.2, 0); at('floating_orb', 74.5, 46.6, 0); at('gauge_board', 77.5, 47.6, 180); at('cable_drum', 78.6, 37.0, 30); at('cable_drum', 80.0, 36.8, 70); at('cable_drum', 79.6, 46.9, 10); at('studio_light', 81.6, 46.4, 340);
          at('gas_cylinder_rack', 77.5, 36.4, 0); at('iso_tank', 81.5, 36.8, 0); at('centrifugal_pump', 81.6, 47.2, 180); at('server_rack', 72.3, 42.5, 90); at('server_rack', 72.3, 44.4, 90);
          M.sign('THE BEAM IS ON', 78, 36.06, 7.7, 7.6, 1.15, 0, '#7fd0ff', '#10202c', 'stencil', 0.7); M.sign('THE BEAM IS ON', 78, 47.94, 7.7, 7.6, 1.15, 180, '#7fd0ff', '#10202c', 'stencil', 0.7);
          M.hung('radiation_sign', 72.05, 37.5, 90, 1.7); M.hung('security_camera', 83.9, 36.2, 225, 4.0); M.dec('fire_extinguisher', 72.3, 46.8, 90); M.B('dumb_console', 73, 47, 0, { y: RB }); M.dec('retro_control_panel', 72.4, 40.6, 90, { y: 5.25 }); M.dec('computer_chair_grey', 73.1, 40.6, 270, { y: 5.25 });
          /* the light: four high lamps, two on each face of the machine, the pit's own under the decks */
          for (const q of [[74, 38.2], [74, 45.8], [82.6, 38.2], [82.6, 45.8]]) { M.lamp(q[0], q[1], 12.6, 0xe8f2ff, { i: 1.7, dist: 26 }); }
          for (const v of [37.2, 46.8]) for (const u of [76.4, 82.6]) M.light(u, v, 6.5, 0xfff2dc, 0.9, 20);
          for (const q of [[73.5, 40.5], [73.5, 46.5], [78, 37.5], [82, 37.5], [78, 46.5], [82, 46.5]]) M.strip(q[0], q[1], -1.0, 'u', 0xffd8a0, { i: 1.3, dist: 13 });
          for (const q of [[73.5, 39.5], [73.5, 43.5]]) M.strip(q[0], q[1], 5.1, 'v', 0xe8f2ff, { i: q[1] < 42 ? 0.9 : 0, dist: 10 });
          M.who('mad scientist', 74.5, 41.5, 270, ctx.sayOf(ctx.O.ring, 'mad scientist'));
          const b = ctx.O.ring.c.find(c => c.id === 'battle'); if (b) { ctx.counters.push(Object.assign({}, b, { x: gcx(74), z: gcz(37), plateY: r2(RB + 2.35) })); ctx.taken.add('74:37'); } }
        /* THE BEAM DUMP: the pile, 3.5 m of it, taped off, past the crossover */
        { const p = plot['P00-03']; ctx.feat({ k: 'plateau', x: r2(gx(1) + C), z: r2(gz(43) + 1.5 * C), w: 7, d: 3 * C, h: r2(p.base + 3.5), edge: 0.15 });
          for (let y = 43; y <= 45; y++) for (let x = 1; x <= 2; x++) ctx.taken.add(x + ':' + y);
          M.hung('radiation_sign', 2, 37.95 + 0.1, 0, 1.7); M.dec('warning_tape', 2.5, 42.6, 0); M.dec('warning_tape', 1.5, 42.6, 0); M.dec('traffic_barrel', 1.4, 38.6); M.dec('traffic_barrel', 3.4, 38.6); M.sign('BEAM DUMP', 0.06, 40, 2.6, 2.0, 0.4, -90, '#ffd23a', '#2a2410', 'stencil'); }
        /* THE ALCOVES (plain labels mine) */
        const lab = (w, x, y, ry) => M.sign(w, x, y, 2.6, Math.max(1.4, w.length * 0.16), 0.36, ry, '#7fd0ff', '#10202c', 'stencil');
        /* N1 MAGNET TEST, across the pipe */ M.dec('psx_magnet_mp_1', 16.5, 1.5, 0); M.dec('chain_hoist', 17.5, 1.6, 0, { y: 4.4 }); M.B('steel_table', 19, 1, 0); M.dec('gauge_board', 15.3, 0.6, 90); M.dec('cable_drum', 19.6, 2.6, 40); lab('MAGNET TEST', 17.5, 0.06, 0);
        /* N2 CABLE VAULT */ for (const x of [27.6, 29.0, 30.4]) M.dec('cable_drum', x, 9.5, 20); M.hung('breaker_panel', 32.95, 9, 270, 1.5); M.dec('utility_box', 31.6, 10.3, 180); lab('CABLE VAULT', 30, 10.94, 180);
        /* N4 MONITORING POST */ M.B('steel_table', 53, 9, 0); M.dec('psx_monitoring_screen_mp_1', 53.5, 9.3, 180, { y: 0.78 }); M.dec('computer_chair_grey', 53.5, 8.4, 0); M.dec('psx_dosimeter_1', 54.3, 9.5, 0, { y: 0.78 }); M.dec('molded_chair', 51.6, 9.6, 60); lab('MONITORING', 54, 10.94, 180);
        /* N5 COOLING, across the pipe */ M.dec('centrifugal_pump', 64.5, 1.4, 90); M.dec('centrifugal_pump', 67.5, 1.4, 270); M.dec('gate_valve', 66, 0.5, 0); M.hung('pipe_run', 66, 0.06, 0, 2.6); lab('COOLING', 66, 0.06, 0);
        /* W1 RAD STORE, across the pipe */ for (const q of [[0.7, 15.6], [1.6, 15.5], [0.7, 16.5], [1.5, 19.6], [0.8, 19.4]]) M.dec('radiation_drum', q[0], q[1], 30); M.dec('hazmat_suit', 0.6, 18, 90); M.hung('radiation_sign', 0.06, 17.5, 90, 1.7); lab('RAD STORE', 0.06, 16.2, -90);
        /* W2 LOCKERS */ for (const y of [27, 28, 29]) M.hung('office_locker', 10.95, y + 0.5, 270, 0); M.dec('scba_rack', 10.6, 31, 270); M.dec('metro_bench', 9.4, 29.5, 90); lab('LOCKERS', 10.94, 31.6, 90);
        /* W4 SURVEY */ M.B('map_table', 9, 53, 90); M.dec('cardboard_boxes', 9.4, 55.6, 20); M.dec('gas_cylinder_rack', 10.6, 51.6, 270); lab('SURVEY', 10.94, 54, 90);
        /* E1 BREAK ROOM */ M.hung('vending_machine', 73.05, 16, 90, 0); M.dec('molded_chair', 74.4, 18, 270); M.dec('molded_chair', 74.6, 19, 250); M.B('tulip_table', 74, 18, 0); M.hung('water_cooler', 73.05, 19.5, 90, 0); lab('BREAK ROOM', 73.06, 17.5, -90);
        /* E2 SPARES, across the pipe */ M.B('psx_shelf_mp_3', 82, 27, 270); M.B('psx_shelf_mp_3', 82, 28, 270); M.dec('wrapped_pallet', 81.4, 31.4, 10); M.dec('cardboard_boxes', 82.4, 32.4, 40); lab('SPARES', 83.94, 30, 90);
        /* E4 PUMPS, across the pipe */ M.dec('centrifugal_pump', 81.5, 51.6, 0); M.dec('centrifugal_pump', 81.5, 55.4, 180); M.dec('valve_wheel', 83.6, 53.5, 270, { y: 1.2 }); lab('PUMPS', 83.94, 52.6, 90);
        /* S1 WORKSHOP */ M.dec('tool_chest', 15.6, 73.4, 0); M.dec('welding_cart', 17.5, 74, 30); M.dec('engine_hoist', 19.4, 74.3, 200); M.B('steel_table', 16, 74, 0); lab('WORKSHOP', 18, 73.06, 0);
        /* S2 HELIUM, across the pipe */ M.dec('gas_cylinder_rack', 28, 82.6, 180); M.dec('gas_cylinder_rack', 31, 82.6, 180); M.dec('iso_tank', 32.4, 81.5, 270); lab('HELIUM', 29.5, 83.94, 180);
        /* S4 BACKUP CONTROL, across the pipe */ M.hung('server_rack', 52.5, 83.95, 180, 0); M.hung('server_rack', 53.5, 83.95, 180, 0); M.B('steel_table', 55, 82, 0); M.dec('crt_terminal', 55.5, 82.4, 180, { y: 0.78 }); lab('BACKUP CONTROL', 54, 83.94, 180);
        /* S5 FIRST AID */ M.B('hospital_bed', 64, 74, 90); M.dec('iv_stand', 65.4, 73.6); M.dec('scba_rack', 67.6, 73.4, 0); M.hung('evac_button', 68.95, 74, 270, 1.3); lab('FIRST AID', 66, 73.06, 0);
        /* ════ THE INTERIORS + POLISH PASS (2026-11-20): a sign on each side of the ring saying which side it is and what is on it, the four corner
           rooms dressed (the Old Experiment is the south-east one), grime along the walk ════ */
        M.sign('THE RING · NORTH · CONTROL ROOM', 24, 7.94, 2.8, 5.4, 0.5, 180, '#7fd0ff', '#10202c', 'stencil'); M.sign('THE RING · SOUTH · BLAST DOOR', 24, 76.06, 2.8, 5.0, 0.5, 0, '#7fd0ff', '#10202c', 'stencil');
        M.sign('THE RING · EAST · COLLIDER HALL', 76.06, 26, 2.8, 5.4, 0.5, -90, '#7fd0ff', '#10202c', 'stencil'); M.sign('THE RING · WEST · BEAM DUMP', 7.94, 45, 2.8, 5.0, 0.5, 90, '#7fd0ff', '#10202c', 'stencil');
        M.dec('utility_box', 9.5, 9.5, 45); M.dec('cable_drum', 10.6, 10.4, 20); M.dec('psx_metal_barrel_mp_1', 11.4, 9.6);
        M.dec('psx_shelf_mp_5', 73.5, 9.5, 315); M.dec('cardboard_boxes', 72.5, 10.6, 30); M.dec('cardboard_boxes', 74.4, 11.4, 80);
        M.dec('iso_tank', 10, 73, 45); M.dec('centrifugal_pump', 11.4, 72.6, 0);
        M.B('time_machine', 73, 73, 315); M.dec('meshy_tesla_coil', 74.5, 74.4, 0); M.dec('warning_tape', 72.5, 74.4, 45); M.dec('floor_stain', 73.6, 72.4);
        for (const g of [[22, 6], [47, 6], [70, 15], [78, 28], [78, 60], [60, 77], [30, 77], [6, 30], [6, 58], [12, 10]]) { const q = { 'P0': 0 }; const px = Math.floor(g[0] / 12), py = Math.floor(g[1] / 12); ctx.grime(g[0] % 3 ? 'grime' : 'oil', 'P0' + px + '-0' + py, g[0] % 12, g[1] % 12, 1.3); }
        M.light(2.5, 41, 5.5, 0xff9a50, 1.2, 12);   // the pile is hot
        M.done();
    },
    dress(ctx) {
        /* the Blast Door's spur, the four service rooms */
        ctx.hang('radiation_sign', 'P03-06', 7, 9, 'e'); { const R = ctx.room('P03-06', 0, 0, 12, 12, 'blast'); R.dec('dumb_blastdoor', 5.5, 9.5, 90, { h: 3.5, noBlock: true }); R.solid(5, 9, 1, 1, 3.5); R.done(); } ctx.dec('evac_button', 'P03-06', 5, 10, { mount: 1.3 });
        [['P00-00', 9, 9], ['P06-00', 2, 9], ['P00-06', 9, 2], ['P06-06', 2, 2]].forEach((q, i) => { if (ctx.free(q[0], q[1], q[2])) ctx.P(i % 2 ? 'cardboard_boxes' : 'traffic_barrel', q[0], q[1], q[2]); });
    },
    people(ctx) { ctx.native('glitch', 'P05-06', 6, 6, 135, ctx.sayOf(ctx.O.ring, 'glitch')); },
};
