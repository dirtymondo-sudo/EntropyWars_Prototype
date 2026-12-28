/* LEYLINES · THE LEY LINE, THE ROOM DESIGN (2026-11-20, world polish thread 12: docs/plans/world-polish/WORLD_POLISH_PLAN.md, mondo's OK of 11-20 on
   docs/plans/world-polish/plans/leylines-line.js: "yep looks good"). Repo tooling only: bake-leylines.js THE ROOM DESIGN lays the plan's squares and
   levels on `site_prebuilt_gobekli_ow_line` as it stands on the One World, then calls `dress(a)` here.

   WHY THIS FILE AND NOT Y.js: Y.js is written in the zone's HOME frame (the old 9 x 7 room), where the Ley Line was one row of nine plots and nothing
   stood north or south of it. The plan grows the room by 18 plots in its own box and draws the walk across plot lines: that is THE ROOM'S OWN FRAME,
   squares x 0..143 (west to east), y 0..35 (north to south), a plot = 12 x 12 of them, exactly as the room is baked (thread 3's lesson 1). Y.js still
   stands what it stood (the menhirs, the obelisks, the people); the tool takes what the walk now runs over off it (`dropHome`, `dropProp`).

   THE ROOM (12 x 3 plots; G = Göbekli Tepe, left as built; the rest = the Ley Line):
        x 0..35        36..47          48..59         60..71           72..83          84..95       | 96..143 (east half: built 12-24)
     y  0  G G G       North Bank 1    Terrace 3      North Knoll 4    Lone Stone 2    Rise 1       |
       12  G G G       West Mouth 0    Niches 1       Forks 2          Great Line 0    Nexus 0      |
       24  G G G       Dry Field 0     Low Ground -1  South Bank 1     Sink -2         Fork's End -1|
   THE LINE: dead straight and level (0) on squares y 17..18, x 44..143: a kerbed bed of light you CROSS (the Nexus ring, the slabs) and never walk along.

   THE PILOT (11-20) was the west half, x 36..95. THE GATES + THE RING (2026-12-24, mondo: "Yes, build the Ley Line"): the east half too, and the look of the
   whole Line: the models of bake-leyline.py (`ley_*`, on whole squares): the bed of light in its cut with stone walls, a gate every few squares standing over
   it, a ring of giant T-pillars round the Nexus, the watch tower on the High Stone. Notes: areas-complexes.md "THE LEY LINE, THE GATES + THE RING".
   New buildings are ANCIENT (mondo 11-20: "ancient right? or at least one of the early civilizations"): dry stone, built like Göbekli Tepe's enclosures. */
'use strict';
const SLABS = [[65, 67, 2], [102, 104, 1], [124, 126, 1]];   // the plan's slabs over the cut: [x0, x1, level] (it draws them as 'c' squares over y 16..19)
const X1 = 143;
/* THE GATES over the bed: [square along the Line, model]; a leg on y 16 and one on y 19, both closed ground (`dress` says so if not). The two GREAT ones
   stand in the mouths' paving, legs on y 15 and y 20: those squares are SOLID. */
const GATES = [[47, 'ley_gate'], [59, 'ley_gate_low'], [71, 'ley_gate'], [74, 'ley_gate_broken'], [79, 'ley_gate'], [97, 'ley_gate'], [101, 'ley_gate_low'], [107, 'ley_gate'], [111, 'ley_gate_broken'], [115, 'ley_gate'], [119, 'ley_gate_low'], [129, 'ley_gate'], [134, 'ley_gate_low']];
const GREAT = [43, 142];
/* THE RING: [x, y, the way it looks (face; the model looks along +X), model]: eleven T-pillars round the 9 x 9 crossing, the four on its corners stand on it (solid) */
const RING = [[86, 14, 0, 'a'], [94, 14, 180, 'b'], [86, 22, 0, 'b'], [94, 22, 180, 'a'], [88, 13, 270, 'a'], [92, 13, 270, 'b'], [88, 23, 90, 'b'], [92, 23, 90, 'a'], [95, 16, 180, 'b'], [95, 20, 180, 'a'], [85, 16, 0, 'a']];
/* THE SHRINES: [x, y of the closed square, face (0 = opens south), what lies in it]; the open square in front of it is one step that way */
const SHRINES = [[50, 15, 0, 'sarcophagus'], [56, 15, 0, 'brazier'], [50, 22, 180, 'skull_pile'], [56, 22, 180, 'brazier'], [112, 13, 90, 'brazier'], [132, 32, 270, 'skull_pile'], [134, 30, 0, 'brazier'], [136, 34, 180, 'brazier']];
const K = (x, y) => x + ',' + y, SOLID = [].concat(...GREAT.map(x => [K(x, 15), K(x, 20)]), RING.slice(0, 4).map(q => K(q[0], q[1])));
const HELD = [].concat(...GATES.map(g => [[g[0], 16], [g[0], 19]]), ...GREAT.map(x => [[x, 15], [x, 20]]), RING.map(q => [q[0], q[1]]), SHRINES.map(q => [q[0], q[1]])), HELDK = new Set(HELD.map(q => K(q[0], q[1])));
const TOWER = [117, 1, 118, 2], TOP = 8;   // the watch tower: 2 x 2 squares, its top three levels over the High Stone, a flight of three squares up its south side
module.exports = {
    wx: 19, wy: 29, x0: 36, x1: X1, letters: ['Y'], lineRows: [17, 18],
    slabs: SLABS.filter(b => b[1] <= X1),
    solid: new Set(SOLID), low: new Set([].concat(...[1, 2].map(y => [117, 118].map(x => K(x, y))))), noTree: HELD.concat(...[1, 2, 3, 4, 5].map(y => [[117, y], [118, y]])),
    sheer: [[43, 16, 136, 19], [115, 0, 120, 6]],   // where a step between squares is a sheer face on their line (a stone side covers it); the land's own ledges keep their lean
    cuts: [[44, 17, 135, 18], [115, 0, 120, 0]], shut: [[45, 17, 64, 18], [68, 17, 84, 18], [96, 17, 101, 18], [105, 17, 123, 18], [127, 17, 134, 18], [115, 0, 120, 0]],   // (shut = the edge itself is closed too, not at a slab or a mouth)
    // closed squares whose ground stays down beside higher open ground (data.js gen.pits): the Line's bed in its cut, the scrub behind the tower
    extra: [TOWER.concat(['k', TOP])],   // squares on top of the plan: [x0, y0, x1, y1, tile, level]
    /* the paint (the tool's eight sheets: 0 the room's grass, 1 wasteland, 2 desert, 3 dirt_2, 4 marble_light, 5 cobblestone, 6 bricks_1, 7 gold, 8 grass_dark_fantasy) */
    paint: { p: 2, q: 2, d: 2, g: 0, c: 5, k: 5, m: 1, line: 5, mass: 3 },   // (first probe: dirt_2 on the walk read dark grey, the scrub's ground pale: the walk is the pale earth now, the scrub's ground the dark)
    /* THE MASS: low dry scrub and bare thorn trees (the generator's trees on the designed plots' closed squares; the stones are `dress`) */
    gen: { depth: 5.25, maxTrees: 520, gap: 3.6, treeH: [1.8, 3.2], kinds: ['fl_joshua_tree', 'tree_14', 'tree_5', 'rf_oak_4_autumn', 'tree_17', 'fl_joshua_tree', 'pine_2', 'tree_13'] },   // (first probe: 1,400 trees of 2.6-4.6 m read as a wood that hid the land: low and sparse, the bushes and stones below fill it)
    /* the home frame's rows on the designed squares that go: the gold paint of the line, its forks and its old ring (the bed and the ring's floor are models now), the old niches */
    dropHome: f => /^ley:(line|nexus|fork|niche):?/.test(f.id || ''),
    /* the home frame's props there that go: the fork signposts, the old niches' fittings, the mouths' camp and fires (laid again below), the old trilithon (the
       great gate), the stones that stood where the plan opens or a new stone stands (the ones in the mass stay) */
    dropProp: (p, open, x, y) => /^(signpost|sarcophagus|skull_pile|brazier|campfire|sea_chest|paper_sheet|cattle_skull|trilithon|obelisk)$/.test(p.key) || open && p.key === 'menhir' || HELDK.has(K(x, y)),
    dress(a) {
        const { P, look, feat, gx, gz, gcx, gcz, C, r2, B } = a, STONE = 'rock_wall_1', ST = 0xc4b8a0;
        const M = (key, x, y, o) => P(key, x, y, Object.assign({ mass: true }, o || {}));
        /* a model of bake-leyline.py, set down by its box: `at` = the level (metres) its own y 0 stands at */
        const FOOT = { ley_gate: -2.3, ley_gate_low: -2.3, ley_gate_broken: -2.3, ley_gate_great: -2.3, ley_pillar_a: -2.3, ley_pillar_b: -2.3, ley_bed: -0.4, ley_bed_1: -0.4, ley_bed_flat: -0.1, ley_wall_1: -0.5, ley_wall_2: -0.5, ley_ring_floor: -0.1, ley_watch_tower: -2.1, ley_niche: -0.7, ley_rest_house: -0.9, ley_beam: 0 };
        const S = (key, x, z, at, face) => a.stone(key, x, z, at + FOOT[key], (540 - (face || 0)) % 360);   // (`face` here: 0 = the model's +Z looks south, 90 = east; a prop row counts from the north)
        /* ── THE BED OF LIGHT, x 44..135 (four squares a piece, single ones to fill), and the cut's walls: a stone wall on each side square whose bank stands
           over the bed, its coping at the bank's own height ── */
        { for (let x = 44; x <= 135;) { let n = 0; while (n < 4 && x + n <= 135 && a.line(x + n, 17)) n++; if (n === 4) { S('ley_bed', gx(x + 2), 0, 0.02); x += 4; } else { if (n) S('ley_bed_1', gcx(x), 0, 0.02); x++; } }
          for (let x = 44; x <= 135; x++) { if (!a.line(x, 17)) continue;
              [[16, 1, 17, 0], [19, 0, 19, 180]].forEach(([y, q, edge, face]) => { if (HELDK.has(K(x, y))) return; const h = Math.max(a.corner(x, y, 0, q), a.corner(x, y, 1, q)); if (h < 0.6) return;
                  const k = h > 1.95 ? 2 : 1; S('ley_wall_' + k, gcx(x), gz(edge) + q * 0.34 - (1 - q) * 0.34, h - k * 1.75, face); }); } }
        /* ── THE GATES ── */
        GATES.forEach(([x, key], i) => { [16, 19].forEach(y => { if (a.open(x, y) || a.line(x, y)) throw new Error('Y-room.js: the gate at ' + x + ' stands a leg on open ground, y ' + y); }); S(key, gcx(x), 0, 0, i % 2 ? 180 : 0); });
        GREAT.forEach(x => S('ley_gate_great', gcx(x), 0, 0));
        /* ── THE RING at the Nexus: its floor (nine squares across), the shaft of light, eleven T-pillars ── */
        S('ley_ring_floor', gcx(90), gcz(18), 0.02); S('ley_beam', gcx(90), gcz(18), 0);
        RING.forEach(([x, y, face, m]) => { if (a.open(x, y)) throw new Error('Y-room.js: a ring stone on open ground at ' + x + ',' + y); S('ley_pillar_' + m, gcx(x), gcz(y), 0, face); });
        /* ── THE CARVED BACKS (2026-12-28, THE BARE EDGES): the gates' outer sides and the ring stones' backs were blank stone: each wears one of two old reliefs, worn thin ── */
        { const REL = ['mur_ley_relief_a', 'mur_ley_relief_b'], rel = (id, x, z, ry, w, y, i) => look('relief:' + id, x, z, 0, A => A.P.push({ s: 'quad', p: [0, y, 0], size: [w, r2(w * 1.875)], ry, key: 'hq:' + REL[i % 2], uv: 'fit', kind: 'over', gain: 1.15, glow: 0.05 }), 0);
          GATES.forEach(([x, key], i) => { if (key === 'ley_gate_broken') return; [-1, 1].forEach((q, k) => rel('gate' + x + k, gcx(x), q * 6.74, q > 0 ? 0 : 180, 2.25, 1.75, i + k)); });
          RING.forEach(([x, y, face], i) => { const t = { 0: [-1, 0, 90], 180: [1, 0, 270], 270: [0, -1, 180], 90: [0, 1, 0] }[face]; rel('ring' + i, r2(gcx(x) + t[0] * 1.57), r2(gcz(y) + t[1] * 1.57), t[2], 1.7, 1.9, i); }); }
        /* ── THE WATCH TOWER on the High Stone (the approved plan's second building): a hewn block you climb by the flight up its south side ── */
        { const x = gx(118), f = a.h(119, 1); S('ley_watch_tower', x, gz(2), f, 0);
          feat({ k: 'ramp', id: 'ley:y:tower:flight', absY: true, x0: x, z0: gz(6), x1: x, z1: gz(3), w: 7, h0: f, h1: TOP * 1.75, stairs: true, built: true, hide: true, edge: 0.05, key: STONE }); }

        /* ── THE REST HOUSE (new; ancient dry stone, squares 45..47 x 13..15, its door west on the West Mouth): one round room built the way Göbekli Tepe's
           enclosures were, a dry-stone ring with two T-pillars standing in the middle, a stone bench round the inside, a hearth and an offering table.
           Open to the sky, as the enclosures are seen today. Its walls are walls you bump (terrain `wall` rows): the inside is the outside's own ring. ── */
        { const mx = gcx(46), mz = gcz(14), R0 = 4.3, R1 = 3.42, n = 18, seg = (r, h, t, id, skip) => { for (let k = 0; k < n; k++) { const a0 = k * 2 * Math.PI / n, a1 = (k + 1) * 2 * Math.PI / n, am = (a0 + a1) / 2;
                if (skip(am)) continue; feat({ k: 'wall', x0: r2(mx + r * Math.cos(a0)), z0: r2(mz + r * Math.sin(a0)), x1: r2(mx + r * Math.cos(a1)), z1: r2(mz + r * Math.sin(a1)), h, t, key: STONE, ring: id }); } };
          const west = am => Math.abs(Math.atan2(Math.sin(am - Math.PI), Math.cos(am - Math.PI))) < 0.36;   // the doorway faces west
          seg(R0, 2.5, 0.7, 'ley:y:resthouse', west);
          seg(R1, 0.45, 0.6, 'ley:y:resthouse:bench', am => Math.abs(Math.atan2(Math.sin(am - Math.PI), Math.cos(am - Math.PI))) < 0.7);
          S('ley_rest_house', mx, mz, 0);   // (12-24: the look; the wall rows above stand inside its stone)
          P('t_pillar', 46, 14, { dx: 0, dz: -1.25, h: 3.4, face: 90 }); P('t_pillar', 46, 14, { dx: 0, dz: 1.25, h: 3.4, face: 90 });
          P('hearth_fire', 46, 14, { dx: 1.9 }); P('stone_altar', 47, 14, { dx: 0.4, face: 270 }); P('stone_urn', 46, 13, { dx: 1.2, dz: -0.3 }); P('woven_baskets', 46, 15, { dx: 1.0, dz: 0.4 });
          M('cave_torch', 44, 13, { dz: 1.2 }); M('cave_torch', 44, 15, { dz: -1.2 }); }

        /* ── THE WEST MOUTH: where the Line starts. Its camp (it stood here at home) and two fires either side of the bed ── */
        P('campfire', 40, 20); P('firewood_stack', 41, 20, { dx: 0.6 }); P('cattle_skull', 39, 20, { dx: -0.5 }); P('grindstone', 37, 14);
        P('brazier', 42, 14); P('brazier', 42, 20); P('milestone', 38, 13, { dx: 0.9 });

        /* ── THE SHRINES of the old places: hewn alcoves in the banks, each with its fitting. The thin trails arrive before them ── */
        SHRINES.forEach(([x, y, f, key]) => { const dx = f === 90 ? 1 : f === 270 ? -1 : 0, dy = f === 0 ? 1 : f === 180 ? -1 : 0; if (a.open(x, y) || !a.open(x + dx, y + dy)) throw new Error('Y-room.js: a shrine that does not open at ' + x + ',' + y);
            S('ley_niche', r2(gcx(x) + dx * 0.85), r2(gcz(y) + dy * 0.85), a.h(x + dx, y + dy), f); P(key, x + dx, y + dy, { dx: -dx * 0.95, dz: -dy * 0.95, face: (540 - f) % 360 }); });

        /* ── THE NORTH KNOLL (level 4, an open top a board fits on): a ring of standing stones round its rim, in the scrub; a cairn on the lookout ── */
        [[61, 2], [61, 7], [70, 2], [70, 7], [64, 0], [68, 0]].forEach((q, i) => M('menhir', q[0], q[1], { h: 2.6 + (i % 3) * 0.4, face: (i * 47) % 360 }));
        P('cairn', 71, 9);

        /* ── THE LONE STONE (a secret north of the Great Line): one great standing stone on a knoll in the scrub, an offering at its foot ── */
        P('sarsen', 76, 10, { h: 5.6, face: 20 }); P('stone_altar', 76, 11, { face: 180 }); P('cattle_skull', 75, 11, { dx: 0.4, dz: 0.3 });

        /* ── THE SINK (level -2: the lowest ground on the Line, the walk drops in by its switchback and climbs out to the Nexus) ── */
        P('meshy_campfire_ring', 81, 32); P('cattle_skull', 80, 33, { dx: 0.3 }); P('woven_baskets', 82, 30, { dx: 0.5 }); P('psxg_rock_1', 83, 34, { dx: 0.5 });

        /* ── THE FORK'S END (a secret: where the south fork dies in the low ground) ── */
        P('stone_altar', 93, 32, { face: 0 }); P('golden_idol', 93, 32, { y: 0.95, face: 0 }); M('cave_torch', 92, 34, { dz: -1 }); M('cave_torch', 94, 34, { dz: -1 });

        /* ── THE DRY FIELD (an open field a board fits on) and the field by the Low Ground ── */
        P('grindstone', 37, 33); P('woven_baskets', 38, 33, { dx: 0.5 });

        /* ── THE EAST HALF: the Nexus's four old obelisks stand along the High Stone's rim, the East Mouth's two fires, a signpost at the Flat and one at the mouth ── */
        [[107, 1], [107, 5], [111, 10], [115, 10]].forEach(q => M('obelisk', q[0], q[1], { h: 7 }));
        P('brazier', 140, 15); P('brazier', 140, 20); P('signpost', 98, 28, { face: 90 }); P('signpost', 137, 14, { face: 90 });
        P('cairn', 109, 2); P('meshy_campfire_ring', 129, 31); P('grindstone', 103, 33); P('woven_baskets', 104, 33, { dx: 0.4 }); P('cattle_skull', 131, 34, { dx: 0.4 }); P('stone_urn', 138, 33, { dx: 0.6 });

        /* ── THE MASS beside the walk: boulders, dry bushes and here and there a standing stone, on about one mass square in two beside the walk and one in four inside it ── */
        { let n = 0; const hs = (x, y, k) => { let v = (x * 374761393 + y * 668265263 + k * 2147483647) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
          const KEYS = ['rf_rock_1', 'psxg_dead_bush_1', 'leafy_bush', 'rf_rock_2', 'psxg_dead_bush_2', 'menhir', 'psxg_dead_bush_1', 'rf_rock_3', 'leafy_bush', 'psxg_rock_1', 'fl_barrel_cactus', 'psxg_dead_bush_2'];
          for (let y = 0; y < B.H; y++) for (let x = 36; x <= X1; x++) { if (a.open(x, y) || a.line(x, y) || y === 0 || y === B.H - 1) continue;
              const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => a.open(x + dx, y + dy));
              if (hs(x, y, 3) > (edge ? 0.45 : 0.28) || HELDK.has(K(x, y)) || y < 7 && x > 115 && x < 121 || [[45, 13], [44, 13], [44, 15]].some(q => Math.abs(q[0] - x) <= 1 && Math.abs(q[1] - y) <= 1)) continue;
              const key = KEYS[Math.floor(hs(x, y, 5) * KEYS.length)];
              try { M(key, x, y, Object.assign({ face: Math.round(hs(x, y, 7) * 360), dx: r2((hs(x, y, 8) - 0.5) * 1.2), dz: r2((hs(x, y, 9) - 0.5) * 1.2) }, key === 'menhir' ? { h: r2(2.2 + hs(x, y, 4)) } : {})); n++; } catch (e) { if (!/off the designed/.test(e.message)) throw e; } }
          a.scattered = n; }
    },
};
