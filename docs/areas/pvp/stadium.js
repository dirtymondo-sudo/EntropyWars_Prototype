/* docs/areas/pvp/stadium.js: THE FOOTBALL STADIUM, Calamity Mutual Field as a lane map (13 x 13 at midfield, a team at each end).
   Build: node bake-pvp-map.js docs/areas/pvp/stadium.js     Notes: docs/notes/areas-complexes.md "THE FOOTBALL STADIUM, THE PVP MAP"
   The city's stadium (Sports + Culture, docs/disaster-city/districts/S.js) has a field 22 squares long between two straight stands. This one is as long (mondo 12-25: "you can
   still make a long field"): the board is the middle 13 squares, the field runs on past it to both end zones, and the same stands (rows, seats, limestone, columns, masts, signs) run round it as one closed oval, so no corner of the board is a corner of the place.
   A change to the board = a change to BOARD first; the baker refuses it when one side gets more than the other. */
'use strict';
/* THE PLAN, north at the top. S = a tackling sled, K = kit (balls, coolers), M = the band's speakers and drums (all solid),
   0 / 1 / 2 = levels of 1.75 m: west a dugout roof (1) and a camera deck (2, its step 1), east the same turned half round. */
const BOARD = [
    '0000000000000',
    '0000000000000',
    '000K00000M000',
    '1000SS0000012',
    '1000000000012',
    '100M000000012',
    '0K000000000K0',
    '210000000M001',
    '2100000000001',
    '2100000SS0001',
    '000M00000K000',
    '0000000000000',
    '0000000000000'
];
const TALL = { S: 1.75, K: 1.5, M: 2 };             // how tall each solid square stands to a shot or a sight line, metres (its twin stands as tall)
const S = 13, Q = 3.5, LV = 1.75, NX = 61, NZ = 73, HALFX = NX * Q / 2, HALFZ = NZ * Q / 2, GOAL = 9 * Q, END = 11 * Q;   // GOAL / END = the goal and end lines, metres from midfield
const HX = 24, HZ = 45, RC = 20.25, CN = 8, LEAD = 0.3, ROWS = 14, RISE = 0.42, TREAD = 0.875, WALK = 3.5, WALLT = 1;   // the oval: the field wall's line, the city stand's own rows
const RED = 0xb02a2a, NAVY = 0x2a4ab0, U = k => 'urban:' + k;
const WHITE = U('PlasterWallPainted1a'), LIMEST = 0xf2e6cc, CREAM = 0xfff4dc, CONC = U('ConcretePrecast1c'), GRILL = U('MetalSubwayGrill1a'), TRUSS = U('MetalTruss1b'), RUBBER = U('RubberNonSlip1a'), YEL = U('RubberNonSlip3a'),
    M_RED = U('MetalCorrugatedPainted2a'), M_BLUE = U('MetalCorrugatedPainted5a'), PLANK = U('WoodFlooring1a'), STEEL = 0x4a5058;
const OPEN_LIGHT = 1.35;                                       // the battle view draws the city's concrete near black without it
const r3 = v => Math.round(v * 1000) / 1000, deg = 180 / Math.PI, c = i => (i - 6) * Q;

function whole(src, sb) {
    const hw = 4.5 * Q;                                       // half the field's width
    const F = [], P = [], L = [];
    const p = (key, x, z, o) => P.push(Object.assign({ key, x: r3(x), z: r3(z) }, o || {}));
    const look = (id, x, z, rot, y, parts) => F.push({ k: 'arch', id: 'st:' + id, x: r3(x), z: r3(z), rot, y, cast: true, parts });
    const sign = (x, y, z, ry, w, h, text, ink, back, face) => ({ s: 'quad', p: [r3(x), y, r3(z)], ry: r3(ry), size: [w, h], key: 'txt:' + text + '|' + ink + '|' + back + '|' + r3(w / h) + '||' + face, uv: 'fit', tint: 0xffffff });

    /* ── THE STANDS: the city stand's rows round an oval, a tunnel under each end ── */
    const cor = i => [{ side: 'ne', ci: i }, { side: 'se', ci: i }, { side: 'sw', ci: i }, { side: 'nw', ci: i }];
    F.push(...sb.hqStandBowl({ hx: HX, hz: HZ, rc: RC, rows: ROWS, rise: RISE, tread: TREAD, lead: LEAD, concourse: WALK, facade: WALLT, facadeH: 3.3, fasciaH: 1.1, cornerN: CN,
        key: 'concrete_floor', facadeKey: WHITE, fasciaKey: 'concrete', seats: { w: RED, nw: RED, sw: RED, e: NAVY, ne: NAVY, se: NAVY },
        tunnels: [{ side: 'n', at: 0, w: 7, hc: 3.0 }, { side: 's', at: 0, w: 7, hc: 3.0 }],
        aisles: ['w', 'e'].flatMap(side => [-14, 0, 14].map(at => ({ side, at }))).concat(cor(1), cor(4), cor(7)), aisleGaps: [{ side: 'w', at: 0, w: 1.75 }, { side: 'e', at: 0, w: 1.75 }] }));
    /* a line of points round the oval at `d` metres outside the field wall, one every `step` metres: [x, z, inward x, inward z] */
    const ring = (d, step) => { const sx = HX - RC, sz = HZ - RC, R = RC + d, out = [], len = [2 * sx, R * Math.PI / 2, 2 * sz, R * Math.PI / 2, 2 * sx, R * Math.PI / 2, 2 * sz, R * Math.PI / 2], T = len.reduce((a, b) => a + b), n = Math.round(T / step / 2) * 2;
        for (let i = 0; i < n; i++) { let t = T * i / n - sx, k = 0; if (t < 0) t += T; t = (t + 2 * sx) % T; while (t > len[k]) { t -= len[k]; k++; }
            const s = [[-sx + t, -HZ - d, 0, 1], null, [HX + d, -sz + t, -1, 0], null, [sx - t, HZ + d, 0, -1], null, [-HX - d, sz - t, 1, 0], null][k];
            if (s) { out.push(s); continue; } const a = (k - 1) / 2 * Math.PI / 2 + t / R, C = [[sx, -sz], [sx, sz], [-sx, sz], [-sx, -sz]][(k - 1) / 2]; out.push([C[0] + R * Math.sin(a), C[1] - R * Math.cos(a), -Math.sin(a), Math.cos(a)]); }
        return out; };
    /* boxes laid end to end along that line */
    const band = (o, d, step, y, h, t, m, skip) => { const V = ring(d, step); V.forEach((a, i) => { const b = V[(i + 1) % V.length], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; if (skip && skip(x, z)) return;
        o.push(Object.assign({ s: 'box', p: [r3(x), y, r3(z)], ry: r3(Math.atan2(b[1] - a[1], b[0] - a[0]) * deg), size: [r3(Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.12), h, t] }, m)); }); };
    const LAND = r3((ROWS + 1) * RISE), WT = r3(LAND + 3.3), WD = LEAD + ROWS * TREAD + WALK + WALLT / 2, north = (x, z) => z < -30 && Math.abs(x) < 13;   // the board stands in the north gap
    { const o = [];
      band(o, WD, 5, WT, 0.6, 1.6, { key: WHITE, tint: CREAM });
      ring(WD, 3.5).forEach(q => { if (north(q[0], q[1])) return; const at = y => [r3(q[0]), y, r3(q[1])], ry = r3(Math.atan2(-q[2], q[3]) * deg);
          o.push({ s: 'box', p: at(r3(WT + 0.6)), ry, size: [1, 0.3, 1], key: WHITE, tint: LIMEST }, { s: 'cyl', p: at(r3(WT + 0.9)), r: 0.42, r2: 0.36, h: 4.2, seg: 10, key: WHITE, tint: LIMEST, uv: [1.75, 4.2] }, { s: 'box', p: at(r3(WT + 5.1)), ry, size: [1, 0.3, 1], key: WHITE, tint: LIMEST }); });
      band(o, WD, 5, r3(WT + 5.4), 1.1, 1.8, { key: WHITE, tint: LIMEST, under: true }, north); band(o, WD, 5, r3(WT + 6.5), 0.3, 2.2, { key: WHITE, tint: CREAM, under: true }, north);
      /* pennants on the cornice, the rail on the field wall, the section boards over the top walk */
      ring(WD, 9).forEach((q, i) => { if (north(q[0], q[1])) return; o.push({ s: 'cyl', p: [r3(q[0]), r3(WT + 6.8), r3(q[1])], r: 0.06, h: 2.4, seg: 5, tint: 0xdddddd }, { s: 'quad', p: [r3(q[0] + 0.6), r3(WT + 8.4), r3(q[1])], size: [1.2, 0.75], tint: i % 2 ? RED : NAVY, ds: true }); });
      const gate = (x, z) => (Math.abs(x) < 3.6) || (Math.abs(z) < 0.9);
      band(o, LEAD / 2, 2, 1.95, 0.08, 0.08, { tint: 0xdddddd }, gate); ring(LEAD / 2, 2).forEach(q => { if (!gate(q[0], q[1])) o.push({ s: 'box', p: [r3(q[0]), 1.1, r3(q[1])], size: [0.08, 0.86, 0.08], tint: 0xdddddd }); });
      ring(WD - WALLT / 2 - 0.05, 14).forEach((q, i) => { if (!north(q[0], q[1])) o.push(sign(q[0], LAND + 1.7, q[1], Math.atan2(-q[2], q[3]) * deg, 2.6, 0.7, 'SEC ' + (101 + i), '#f4f4f4', '#1b1e24', 'way')); });
      look('oval', 0, 0, 0, 0, o); }
    /* THE SCOREBOARD over the north end, the city's own board and lettering */
    { const z = -(HZ + WD), y = WT + 0.6, o = [{ s: 'box', p: [-7.5, y, z], size: [0.7, 1.4, 0.7], tint: 0x444a52, n: 2, step: [15, 0, 0] }, { s: 'box', p: [0, r3(y + 1.2), z], size: [20, 8, 1.2], tint: 0x1b1e24 }, { s: 'quad', p: [0, r3(y + 1.6), r3(z + 0.61)], size: [19.2, 7.2], tint: 0x101215 }, { s: 'box', p: [0, r3(y + 9.2), z], size: [20.4, 0.3, 1.4], tint: 0x444a52 }];
      o.push(sign(0, y + 7.0, z + 0.66, 0, 18, 1.5, 'CALAMITY MUTUAL FIELD', '#f4f4f4', '#1b1e24', 'grad'), Object.assign(sign(0, y + 4.3, z + 0.66, 0, 16.4, 2.4, 'HOME 14   VIS 10', '#ffb020', '#101215', 'dot'), { glow: 0.9 }), Object.assign(sign(0, y + 2.5, z + 0.66, 0, 11.6, 1.4, 'QTR 3     08:42', '#ffe2a0', '#101215', 'dot'), { glow: 0.9 }));
      o.push({ s: 'quad', p: [-4.6, r3(y + 1.7), r3(z + 0.66)], size: [8.6, 0.55], tint: NAVY, glow: 0.4 }, { s: 'quad', p: [4.6, r3(y + 1.7), r3(z + 0.66)], size: [8.6, 0.55], tint: RED, glow: 0.4 });
      look('scoreboard', 0, 0, 0, 0, o); }
    /* THE FLOOD MASTS on the top walk, the lamps turned to the middle */
    ring(LEAD + ROWS * TREAD + WALK - 0.8, 7).filter(q => Math.abs(Math.abs(q[0]) - 30) < 3.6 && Math.abs(q[1]) > 20).reduce((a, q) => { const k = (q[0] > 0 ? 1 : 0) + (q[1] > 0 ? 2 : 0); if (!a[k]) { a[k] = q; const l = Math.hypot(q[0], q[1]), ry = Math.atan2(q[0] / l, -q[1] / l) * deg, u = [Math.cos(ry / deg), Math.sin(ry / deg)], f = [-u[1], u[0]], o = [], ST = 0x3a3e44;
        const at = (dx, y, dz) => [r3(dx * u[0] + dz * f[0]), y, r3(dx * u[1] + dz * f[1])];
        o.push({ s: 'box', p: [0, 0, 0], size: [1.5, 0.7, 1.5], key: CONC, uv: 1.75 }, { s: 'cyl', p: [0, 0.7, 0], r: 0.36, r2: 0.2, h: 15.3, seg: 10, tint: ST }, { s: 'cyl', p: [0, 13.6, 0], r: 1, h: 0.1, seg: 12, tint: ST }, { s: 'cyl', p: [0, 13.7, 0], r: 1, ri: 0.94, h: 0.9, seg: 12, cap: false, ds: true, key: GRILL, uv: 0.9, kind: 'over' });
        [15.3, 16.55, 17.8].forEach(y => o.push({ s: 'box', p: at(0, y, 0), ry: r3(ry), size: [4.6, 0.16, 0.16], tint: ST })); [-2.22, 2.22].forEach(x => o.push({ s: 'box', p: at(x, 15.3, 0), ry: r3(ry), size: [0.16, 2.66, 0.16], tint: ST }));
        [15.5, 16.75].forEach(y => [-1.65, -0.55, 0.55, 1.65].forEach(x => o.push({ s: 'box', p: at(x, y, 0.22), ry: r3(ry), size: [0.86, 0.86, 0.4], tint: 0x2a2e34 }, { s: 'quad', p: at(x, r3(y + 0.08), 0.43), ry: r3(ry), size: [0.7, 0.7], tint: 0xeaf4ff, glow: 1 })));
        look('mast' + k, q[0], q[1], 0, LAND, o); } return a; }, {});

    /* ── THE BOARD'S HIGH GROUND: a dugout and a camera deck on each sideline ── */
    const deck = (id, x, z, w, d, h) => F.push({ k: 'plateau', id: 'st:' + id, x: r3(x), z: r3(z), w, d, h, edge: 0.2, bld: { skin: false } });
    [1, -1].forEach(s => { const rot = s > 0 ? 270 : 90, X = v => s * v, Z = v => s * v, tint = s > 0 ? RED : NAVY, metal = s > 0 ? M_RED : M_BLUE, t = s > 0 ? 'w' : 'e';   // s = 1 west (its front, local +z, looks east at the field)
        /* the dugout: a bench under a low roof you can stand on (3 squares) */
        { const W = 10.5, D = 3.5, h = LV, o = []; deck('dugout_' + t, X(-21), Z(-7), D, W, h);
          o.push({ s: 'box', p: [0, 0, -D + 0.15], size: [W, h - 0.1, 0.3], key: CONC, uv: 1.75 }); [-1, 1].forEach(q => o.push({ s: 'box', p: [q * (W / 2 - 0.15), 0, -D / 2], size: [0.3, h - 0.1, D], key: CONC, uv: 1.75 }));
          o.push({ s: 'box', p: [0, 0.02, -D / 2], size: [W - 0.6, 0.04, D - 0.3], key: RUBBER, uv: 1.75 }, { s: 'box', p: [0, h - 0.12, -D / 2], size: [W + 0.1, 0.17, D + 0.1], key: metal, uv: 1.75, under: true });
          o.push({ s: 'box', p: [0, h - 0.42, 0.06], size: [W + 0.14, 0.42, 0.1], key: metal, uv: 1.75, under: true }, sign(0, h - 0.4, 0.12, 0, 7, 0.36, s > 0 ? 'WRECKING CREW' : 'VISITORS', '#f4f4f4', '', 'grad'));
          [-3.5, 0, 3.5].forEach(x => o.push({ s: 'box', p: [x, 0, -0.05], size: [0.12, h - 0.2, 0.12], tint: 0xdddddd })); [-1, 1].forEach(q => o.push({ s: 'box', p: [q * (W / 2 - 0.06), h + 0.05, -D / 2], size: [0.12, 0.05, D], key: YEL, uv: 1.2 })); o.push({ s: 'box', p: [0, h + 0.05, -0.06], size: [W, 0.05, 0.12], key: YEL, uv: 1.2 });
          o.push({ s: 'box', p: [0, 0.42, -2.6], size: [W - 1.4, 0.08, 0.5], key: PLANK, uv: 1.75 }, { s: 'box', p: [0, 0.85, -2.95], size: [W - 1.4, 0.35, 0.07], key: PLANK, uv: 1.75 }, { s: 'box', p: [-W / 2 + 1, 0, -2.6], size: [0.1, 0.42, 0.45], tint: STEEL, n: 5, step: [(W - 2) / 4, 0, 0] });
          look('dugout_' + t, X(-19.25), Z(-7), rot, 0, o);
        }
        /* the camera deck: steel scaffold, planks, a step of one level in front (3 squares at two levels, 3 at one) */
        { const W = 10.5, o = []; deck('cameras_' + t, X(-21), Z(7), 3.5, W, 2 * LV); deck('camstep_' + t, X(-17.5), Z(7), 3.5, W, LV);
          const stage = (z0, d, h) => { const n = 4; for (let i = 0; i < n; i++) [z0 - 0.12, z0 - d + 0.12].forEach(z => o.push({ s: 'box', p: [r3(-W / 2 + 0.12 + i * (W - 0.24) / (n - 1)), 0, r3(z)], size: [0.22, h - 0.1, 0.22], key: TRUSS, uv: [0.22, 0.9], tint: 0xb8bec6 }));
              o.push({ s: 'box', p: [0, r3(h - 0.09), r3(z0 - d / 2)], size: [W, 0.14, d], key: PLANK, tint: 0xf0dcc0, uv: 1.75, under: true }, { s: 'box', p: [0, r3(h - 0.3), r3(z0 - 0.02)], size: [W + 0.04, 0.24, 0.1], tint: STEEL, under: true }, { s: 'box', p: [0, r3(h + 0.05), r3(z0 - 0.06)], size: [W, 0.03, 0.12], key: YEL, uv: 1.2 }); };
          stage(0, 3.5, LV); stage(-3.5, 3.5, 2 * LV);
          o.push({ s: 'box', p: [0, 0.15, 0.04], size: [W - 0.5, LV - 0.5, 0.06], tint, uv: 1 }, sign(-1, 0.4, 0.09, 0, 7.8, 0.8, 'CALAMITY MUTUAL FIELD', '#f4f4f4', '', 'grad'), { s: 'box', p: [0, LV + 0.1, -3.44], size: [W - 0.5, LV - 0.5, 0.06], tint: 0x1b1e24 }, sign(0, LV + 0.32, -3.39, 0, 6, 0.85, 'D.C. SPORTS', '#ffb020', '', 'grad'));
          for (let i = 0; i < 5; i++) o.push({ s: 'box', p: [4.3, r3(LV * (i + 1) / 6 - 0.1), r3(1.25 - i * 0.25)], size: [1.8, 0.1, 0.3], key: GRILL, uv: 0.9, under: true });
          look('cameras_' + t, X(-15.75), Z(7), rot, 0, o);
          [3.6, 10.4].forEach(z => p('studio_camera', X(-22.2), Z(z), { face: s > 0 ? 90 : 270, y: 2 * LV, floor: true })); }
        /* the cover on the field: every piece stands inside its own squares, and its twin across the middle */
        [4, 5].forEach(x => p('tackling_sled', X(c(x)), Z(c(3)), { face: s > 0 ? 180 : 0, span: 3.2 }));
        { const x = X(c(3)), z = Z(c(2)); p('ball_cart', x - s * 0.7, z - 0.6, { face: 20 }); p('beach_cooler', x + s * 0.8, z - s * 0.7, { h: 0.8, face: 90 }); p('beach_cooler', x + s * 0.8, z + s * 0.35, { h: 0.8, face: 80 }); p('medicine_ball_rack', x - s * 0.5, z + s * 0.9, { face: s > 0 ? 180 : 0 }); }
        { const x = X(c(9)), z = Z(c(2)); p('pa_speaker', x - 0.8, z, { h: 1.9, face: s > 0 ? 200 : 20 }); p('pa_speaker', x + 0.8, z, { h: 1.9, face: s > 0 ? 160 : 340 }); p('guitar_amp', x, z + s * 0.9, { h: 1.1, face: s > 0 ? 180 : 0 }); }
        { const x = X(c(3)), z = Z(c(5)); p('drum_kit', x, z, { h: 1.9, face: s > 0 ? 90 : 270 }); }
        { const x = X(c(1)), z = Z(0); p('water_cooler', x - 0.6, z - 0.8, { face: s > 0 ? 90 : 270 }); p('water_cooler', x + 0.3, z - 0.8, { face: s > 0 ? 90 : 270 }); p('footlocker', x, z + 0.7, { span: 1.8, face: s > 0 ? 90 : 270 }); p('ball_cart', x + s * 0.9, z + 0.3, { face: 70 }); }
        p('field_goal_post', 0, s * (END + 1.4), { face: s > 0 ? 0 : 180 });
        [-3.4, 3.4].forEach(x => p('traffic_cone', x, s * (HZ - 0.8))); /* the sideline past the board: the team's benches and its kit, up to the goal line */
        [25.4, 28.2, 31].forEach(z => p('steel_bench', X(-20.6), Z(z), { face: s > 0 ? 90 : 270, floor: true })); p('water_cooler', X(-20.8), Z(33.2), { face: s > 0 ? 90 : 270 }); p('ball_cart', X(-19.4), Z(34.6), { face: 60 });
        p('medicine_ball_rack', X(-20.8), Z(-26), { face: s > 0 ? 90 : 270 }); p('footlocker', X(-20.8), Z(-28.6), { span: 1.8, face: s > 0 ? 90 : 270 }); [-31.5, -34].forEach(z => p('tackling_sled', X(-19.6), Z(z), { face: s > 0 ? 90 : 270, span: 3.2 }));
        [-hw, hw].forEach(x => [GOAL, END].forEach(z => p('traffic_cone', x + Math.sign(x) * 0.9, s * z)));
    });
    p('car_ambulance', 0, 54, { face: 0 }); p('transit_bus', 0, -57, { face: 0 });

    /* ── THE CITY round the stadium: its own towers over the north stand, lower blocks south, read out of the story room each time ── */
    { const F0 = sb.DOOR_HQ.rooms[from].terrain.features;
      [['P04-05-B2', -46, -106, 0], ['P06-06-B1', 8, -110, 0], ['P06-06-B1:tower', 8, -110, 0], ['P07-06-B1', 62, -102, 0], ['P04-06-B2', -84, -56, 90], ['S:P07-10-B2', 86, -46, 270], ['S:P04-08-B1', -62, 100, 180], ['S:P06-09-B1', 0, 106, 180], ['S:P07-08-B2', 64, 98, 180], ['S:P05-08-B2', -84, 20, 90], ['S:P05-08-B1', 86, 22, 270]].forEach(([id, x, z, rot]) => {
          const f = F0.find(q => q.id === 'arch:' + id); if (!f) throw new Error('stadium.js: the city has no arch:' + id);
          F.push(Object.assign({}, f, { id: 'st:' + id, x, z, rot, y: 0, parts: f.parts.map(q => { if (!q.roof) return q; q = Object.assign({}, q); delete q.roof; return q; }) })); }); }

    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, x = 56 * Math.sin(a), z = 78 * Math.cos(a); if (Math.abs(x) > 9) F.push({ k: 'tree', x: r3(x), z: r3(z), kind: ['tree_2', 'tree_3', 'tree'][i % 3], h: 5 + (i * 7 % 5) * 0.4 }); }

    /* ── THE CHALK: a whole field, 22 squares by nine: 100 yards in 18 squares, an end zone two squares deep at each end ── */
    const M = [], INK = 0xf4f4ee, goal = GOAL, end = END, yd = goal / 50, line = (x0, z0, x1, z1, w) => M.push({ k: 'line', x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), w, color: INK });
    for (let i = 0; i < 10; i += 2) M.push({ k: 'rect', x: 0, z: r3(-goal + (i + 0.5) * 10 * yd), w: 2 * hw, d: r3(10 * yd), color: 0x9be070, a: 0.3 });
    [[-1, NAVY, 'WARS'], [1, RED, 'ENTROPY']].forEach(([s, color, text]) => { M.push({ k: 'rect', x: 0, z: s * (goal + end) / 2, w: 2 * hw, d: end - goal, color, a: 0.9 }, { k: 'text', x: 0, z: s * (goal + end) / 2, text, size: 5, rot: s < 0 ? 180 : 0, color: INK }); });
    [-1, 1].forEach(s => { line(s * (hw + 0.3), -end - 0.6, s * (hw + 0.3), end + 0.6, 0.6); line(-hw - 0.6, s * (end + 0.3), hw + 0.6, s * (end + 0.3), 0.6); });
    for (let i = 0; i <= 20; i++) line(-hw, -goal + i * 5 * yd, hw, -goal + i * 5 * yd, i % 20 ? 0.1 : 0.22);
    for (let i = 1; i < 50; i++) { if (i % 5 === 0) continue; const z = -goal + i * 2 * yd; [[-hw, -hw + 0.5], [hw - 0.5, hw], [-2.65, -2.15], [2.15, 2.65]].forEach(q => line(q[0], z, q[1], z, 0.08)); }
    for (let i = 1; i <= 9; i++) [-1, 1].forEach(s => M.push({ k: 'text', x: s * 10.4, z: r3(-goal + i * 10 * yd), text: String(i <= 5 ? i * 10 : (10 - i) * 10), size: 2.3, rot: s * 90, color: INK }));
    M.push({ k: 'ring', x: 0, z: 0, r: 4.8, w: 0.35, color: INK, a: 0.9 }, { k: 'text', x: 0, z: 0, text: 'Δ', size: 3.8, rot: 0, color: 0xffd34a }, { k: 'bare', x: 0, z: 0, w: 2 * HX + 2, d: 2 * HZ + 2 }, { k: 'bare', x: 0, z: 0, w: 9, d: 2 * HALFZ });

    /* ── THE GROUND: grass inside the field wall, the city's pavement outside it; the solid squares ── */
    const PAL = ['grass_2', U('ConcreteSidewalk1a'), U('ConcreteSlab2a')], paint = Buffer.alloc(NX * NZ), out = Buffer.alloc(NX * NZ), top = Buffer.alloc(NX * NZ), px = (NX - S) / 2, pz = (NZ - S) / 2;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * Q - HALFX, z = (j + 0.5) * Q - HALFZ, ax = Math.max(0, Math.abs(x) - (HX - RC)), az = Math.max(0, Math.abs(z) - (HZ - RC)); paint[j * NX + i] = Math.hypot(ax, az) < RC + 2 && Math.abs(z) < HZ + 1 ? 1 : 2; if (Math.abs(x) < 3 && Math.abs(z) > HZ) paint[j * NX + i] = 3; }
    BOARD.forEach((r, y) => [...r].forEach((q, x) => { if (!TALL[q]) return; const k = (y + pz) * NX + x + px; out[k] = 3; top[k] = Math.round(TALL[q] * 4); }));
    const shell = Object.assign(JSON.parse(JSON.stringify(src.shell)), { w: NX * Q, d: NZ * Q, floor: U('ConcreteSidewalk1a'), floorColor: 0xffffff, openLight: OPEN_LIGHT, mood: Object.assign({}, src.shell.mood, { ambient: 1 }), plate: { x: 0, z: -HALFZ, y: 5 }, lights: L });
    return { label: 'FOOTBALL STADIUM', sub: 'DISASTER CITY · CALAMITY MUTUAL FIELD', kind: 'box', noWalkers: true, of: { room: from, x: -54.25, z: 252 }, typology: 'bowl', shell,
        terrain: { oddField: true, res: 1.75, floor: U('ConcreteSidewalk1a'), cliff: 'concrete_floor', path: U('ConcreteSidewalk1a'), noise: { amp: 0, scale: 9 }, backdrop: false, marks: M, features: F,
            paint: { pal: PAL, t: 'u8', res: Q, x0: -HALFX + Q / 2, z0: -HALFZ + Q / 2, nx: NX, nz: NZ, d: paint.toString('base64') },
            fieldOut: { nx: NX, nz: NZ, x0: -HALFX, z0: -HALFZ, C: Q, d: out.toString('base64'), top: top.toString('base64') } },
        doors: [], counters: [], props: P, agents: [], npcSpots: [], onlineSpots: [], lines: [], spawn: { x: 0, z: c(11), face: 0 }, placed: true, battle: { x: 0, z: 0 } };
}
const from = 'site_prebuilt_downtown_streets';
module.exports = { id: 'pvp_stadium', from, S, layout: 'edge', label: 'Football Stadium', site: 'prebuilt_stadium', whole };
