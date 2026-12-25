/* HYPERBOLEA, district R: THE SKULL CRAG (was K until 11-30: K is The Cavern's letter in the zone's map, and the map named the Crag "The Cavern") (the room thread, 2026-11-30). bake-hyperbolea.js runs build(ctx). BASE DRESSING: the dressing
   thread adds to this file. The Crag's Foot (x 43..46, y 26..31): the gibbet and its cage · the Crag Stair up the ledges (x 37..47,
   y 36..45), THE SKULL (hb_skull_cliff, 15 m): the crag's face over the stair's first landing (x 43..47, y 36..38); it
   stands in the rock south of the landing (x 43..47, y 39..41) by its own height (`y`), its crown through the top terrace · the Sorcerer's Shelf (x 48..58, y 36..46) and THE BLACK TOWER (x 56..58, y 37..39, door south): a
   walk-in hall of black stone, drawn 24.5 m tall (the plan's 14 levels) with a crown of spikes and a violet light in its slits.
   THE DRESSING (2026-11-30, the thread "Dress the Wicked City and the Skull Crag"): more gibbets and their crows on the cages' path, a bone
   trader's fire at the Crag's Foot, skulls on spears and the Sorcerer's banners up the stair, four harpy nests on the ledges (sticks, eggs,
   bones), the court lined at its edges (its board stays clear: x 48..55, y 38..45), and THE BLACK TOWER'S THREE FLOORS:
     the tower stands on x 56..58, y 37..40 (one row deeper than the base, so two flights fit inside; the door is on row 41's side).
     FLOOR 0 (the court's level, +0) THE SERVANTS' HALL · FLOOR 1 (+7) THE PACT-BOUND · FLOOR 2 (+14, 10.5 m high) THE SORCERER.
     Floors over walked rooms are `bridge` slabs (absY), overlapping 0.5 m; each flight is a `ramp` on the field (a stair can never stand
     over another or over a walked room: bake-camelot-castle.js's rules): flight 1 climbs north up x 58 (rows 39, 38) from floor 0 to
     floor 1's row 37; flight 2 climbs south down x 56 (rows 38, 39) from floor 1's row 37 to floor 2's corner (56, 40). Under flight 2
     the field is solid stone (the stair's core). Each hole has a rail (drawn, and an unseen wall that hangs at that floor). */
'use strict';
const VIOLET = 0xb070ff, NIGHT = 0x2a2630, NIGHT2 = 0x1c1a22;
module.exports = {
    reach: [[44, 29, 'the Crag’s Foot'], [45, 33, 'the foot of the Crag Stair'], [40, 40, 'the Crag Stair'], [50, 42, 'the Sorcerer’s Shelf'], [57, 41, 'the Black Tower’s door'], [57, 38, 'inside the Black Tower']],
    build(ctx) {
        const { C, LV, r2, rnd, TX, BONE, TIMBER } = ctx;
        const P = (k, x, y, o) => ctx.free(x, y) ? (ctx.P(k, x, y, o), true) : false, D = (k, x, y, o) => { if (ctx.open(x, y)) ctx.dec(k, x, y, o); };
        /* ── THE SKULL in the cliff ── */
        { const SH = 15, SD = 35.3 * SH / 30; ctx.piece('skull_cliff', 45.5, 39 + SD / 2 / C, { h: SH, face: 0, y: r2(8 * LV), noBlock: true }); ctx.solid(44, 42, 47, 43, 5); }   // its crown comes up through the top terrace's north half: rock there
        /* ── THE CRAG'S FOOT: a gibbet, a cage hung from its arm, bones under it ── */
        if (ctx.free(46, 30)) { const g = ctx.h(46, 30); ctx.solid(46, 30, 46, 30, 5.5);
            ctx.look('gibbet', 46.5, 30.5, 0, a => { a.box(0, 0, 0, 0.35, 5.6, 0.35, TX.wood, TIMBER); a.box(0, 5.25, -1.75, 0.3, 0.3, 4.2, TX.wood, TIMBER); a.box(0, 3.9, -0.9, 0.2, 0.2, 2.1, TX.wood, TIMBER, { rx: 45 }); a.box(0, 4.6, -3.5, 0.06, 0.7, 0.06, TX.dark, 0x2a2420); });
            ctx.at('hb_hanging_cage', 46.5, 29.5, { y: r2(g + 2.3), noBlock: true }); D('skull_pile', 46, 29); D('skull', 45, 30); }
        ctx.fence(48, 52, 36, 'n'); ctx.fence(55, 58, 36, 'n');   // the Shelf's edges (12-24, in place of the stone kerb)
        P('gallows', 43, 27, { face: 90 }); P('cave_torch', 43, 31); P('cave_torch', 46, 26);
        /* ── up the stair: torches and warnings ── */
        [[42, 32], [47, 34], [39, 35], [43, 38], [37, 41], [43, 43], [47, 44], [48, 41]].forEach(([x, y]) => P('cave_torch', x, y));
        [[42, 34], [40, 38], [38, 43], [45, 42], [49, 44]].forEach(([x, y], i) => { D(i % 2 ? 'skull_pile' : 'spear', x, y); D('skull', x, y); });
        D('meshy_crystal_shards', 52, 37); D('crystal_cluster', 49, 46);
        /* ── THE DRESSING (2026-11-30) ── */
        /* more gibbets along the cages' path (x 44 is the path: they stand either side and hang their cages over it), vultures and crows on them */
        const gibbet = (id, x, y, rot) => { if (!ctx.free(x, y)) return false; const g = ctx.h(x, y); ctx.solid(x, y, x, y, 5.5);
            ctx.look(id, x + 0.5, y + 0.5, rot, a => { a.box(0, 0, 0, 0.35, 5.6, 0.35, TX.wood, TIMBER); a.box(0, 5.25, -1.75, 0.3, 0.3, 4.2, TX.wood, TIMBER); a.box(0, 3.9, -0.9, 0.2, 0.2, 2.1, TX.wood, TIMBER, { rx: 45 }); a.box(0, 4.6, -3.5, 0.06, 0.7, 0.06, TX.dark, 0x2a2420);
                a.box(0, 0, 0, 1.1, 0.5, 1.1, TX.rock, 0x5a5048); });
            return g; };
        { const g1 = gibbet('gibbet2', 43, 29, 90), g2 = gibbet('gibbet3', 45, 27, 270);
          if (g1 != null) { ctx.at('hb_hanging_cage', 44.5, 29.5, { y: r2(g1 + 2.3), noBlock: true }); ctx.at('vulture', 43.5, 29.5, { y: r2(g1 + 5.55), face: 90, noBlock: true }); }
          if (g2 != null) { ctx.at('hb_hanging_cage', 44.5, 27.5, { y: r2(g2 + 2.3), noBlock: true }); ctx.at('crow', 45.5, 27.6, { y: r2(g2 + 5.55), face: 250, noBlock: true }); ctx.at('crow', 45.3, 26.2, { y: r2(g2 + 5.55), face: 200, noBlock: true }); }
          ctx.at('crow', 46.5, 31.6, { y: r2(ctx.h(46, 30) + 5.55), face: 30, noBlock: true }); D('skull_pile', 43, 28); D('cattle_skull', 45, 28); D('skull', 43, 30); D('floor_stain', 44, 28, { face: 0 }); }
        /* the bone trader's fire at the Crag's Foot: a rack of horns and skulls, a hide tent, a ring of stones */
        P('hb_hide_tent', 43, 33, { face: 90 }); P('hb_trophy_rack', 46, 32, { face: 270 }); P('meshy_campfire_ring', 44, 35); D('wdes_bison_skull', 46, 34); D('cattle_skull', 42, 34); D('fur_rug', 43, 34); D('woven_baskets', 42, 32);
        /* skulls on spears and the Sorcerer's banners up the Crag Stair (on the ledges' outer edges, never on a landing's way) */
        const pike = (x, y) => { if (!ctx.open(x, y) || ctx.isTaken(x, y)) return; const g = ctx.h(x, y), fx = x + 0.2 + rnd() * 0.6, fy = y + 0.2 + rnd() * 0.6; ctx.at('spear', fx, fy, { y: g, face: Math.round(rnd() * 360), noBlock: true }); ctx.at('skull', fx, fy, { y: r2(g + 1.95), face: Math.round(rnd() * 360), noBlock: true }); };
        [[39, 37], [41, 39], [37, 40], [38, 45], [42, 45], [44, 45], [46, 42], [47, 37], [44, 37]].forEach(([x, y]) => pike(x, y));
        const flag = (id, x, y, rot) => { if (!ctx.free(x, y)) return; ctx.take(x, y); ctx.look(id, x + 0.5, y + 0.5, rot, a => { a.cyl(0, 0, 0, 0.09, 6.4, TX.wood, 0x2a2420, { seg: 6 }); a.box(0, 6.2, 0.6, 0.08, 0.08, 1.5, TX.wood, 0x2a2420);
            a.box(0, 3.3, 0.75, 0.05, 2.9, 1.3, TX.thatch, 0x4a2a6a, { uv: [1.75, 1.75] }); a.cyl(0, 4.9, 0.75, 0.32, 0.06, TX.bone, BONE, { seg: 10, rz: 90 }); a.roof('pyramid', 0, 6.4, 0, 0.25, 0.5, 0.25, TX.bone, BONE); }); };
        flag('flagA', 41, 36, 90); flag('flagB', 37, 41, 0); flag('flagC', 42, 44, 0); flag('flagD', 47, 45, 270);
        /* THE HARPY NESTS on the ledges: a ring of sticks, a lining of fur, eggs, the bones of what they carried up */
        const nest = (id, x, y, eggs) => { if (!ctx.free(x, y)) return; ctx.take(x, y); const g = ctx.h(x, y);
            ctx.look(id, x + 0.5, y + 0.5, Math.round(rnd() * 360), a => { for (let i = 0; i < 14; i++) { const t = i / 14 * 360, rr = 1.05; a.box(rr * Math.cos(t * Math.PI / 180), 0.05 + (i % 3) * 0.12, rr * Math.sin(t * Math.PI / 180), 0.16, 0.14, 1.25, TX.wood, 0x5a4630, { ry: 90 - t + (i % 2 ? 18 : -18) }); }
                for (let i = 0; i < 9; i++) { const t = (i / 9 + 0.05) * 360, rr = 0.8; a.box(rr * Math.cos(t * Math.PI / 180), 0.3, rr * Math.sin(t * Math.PI / 180), 0.12, 0.12, 1.0, TX.wood, 0x6a5238, { ry: 70 - t }); }
                a.cyl(0, 0, 0, 0.85, 0.18, TX.thatch, 0x8a7a5a, { seg: 10 });
                for (let i = 0; i < eggs; i++) { const t = i / eggs * 6.28 + 0.4; a.dome(0.32 * Math.cos(t), 0.12, 0.32 * Math.sin(t), 0.17, 0.3, TX.bone, 0xd8d0bc); } }, g);
            D('skull', x, y); };
        nest('nest1', 50, 33, 3); nest('nest2', 56, 34, 2); nest('nest3', 51, 29, 3); nest('nest4', 56, 29, 2); nest('nest5', 55, 25, 3);
        [[49, 32], [54, 33], [52, 28], [57, 30], [52, 25]].forEach(([x, y], i) => D(i % 2 ? 'cattle_skull' : 'skull_pile', x, y));
        P('raven_perch', 48, 35); P('cave_torch', 57, 32); P('cave_torch', 50, 28);
        /* ── THE BLACK TOWER: four rows deep, three floors ── */
        const TH = 24.5, F1 = 7, F2 = 14, NIGHT3 = 0x3a3444, IRON = 0x2a2a30, CLOTH = 0x4a2a6a;
        const T = ctx.building('tower', [56, 37, 59, 41, 'S'], TH, { storeys: 7, keyIn: TX.dark, floorIn: TX.dark, leaf: 'leaf_shabby_wood' }, (a, w, d, door) => {
            a.shell(w, TH, d, TX.dark, NIGHT, door, [1.75, 1.75], 1.2); a.frame(door, d, TX.bone, BONE);
            a.box(0, 0, 0, w + 1.0, 1.2, d + 1.0, TX.dark, NIGHT2, { top: false, faces: 'blr', uv: [1.75, 1.75] });                                  // the foot (open at the door's side)
            for (const k of [7, 14, 21]) a.box(0, k, 0, w + 0.5, 0.5, d + 0.5, TX.dark, NIGHT2, { roof: true, top: false });                         // three bands (the floors' lines)
            a.box(0, TH, 0, w + 1.6, 1.2, d + 1.6, TX.dark, NIGHT2, { roof: true, uv: [1.75, 1.75] });                                                // the crown
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.roof('pyramid', sx * (w / 2 + 0.3), TH + 1.2, sz * (d / 2 + 0.3), 1.6, 4.5, 1.6, TX.dark, NIGHT, { roof: true });
            a.roof('pyramid', 0, TH + 1.2, 0, w * 0.7, 9, d * 0.7, TX.dark, NIGHT, { roof: true }); a.box(0, TH + 1.2, 0, w * 0.5, 1.4, d * 0.5, TX.dark, VIOLET, { glow: 1.6, roof: true });
            /* the corner buttresses: three steps narrowing to the crown */
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) [[0, 8, 1.5], [8, 8, 1.1], [16, 8.5, 0.75]].forEach(([y0, h, t]) => a.box(sx * (w / 2 + t / 2 - 0.2), y0, sz * (d / 2 + t / 2 - 0.2), t, h, t, TX.dark, NIGHT2, { uv: [1.75, 1.75] }));
            /* spikes on the bands, pointing out of every face */
            for (const k of [7.5, 14.5]) { for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) { a.roof('pyramid', i * (w / 5.5), k, s * (d / 2 + 0.4), 0.35, 0.9, 0.35, TX.bone, BONE); }
                for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) a.roof('pyramid', s * (w / 2 + 0.4), k, i * (d / 7.5), 0.35, 0.9, 0.35, TX.bone, BONE); }
            /* the violet slits, every side: floor 1's and floor 2's (two rows), and one each side of the door at floor 0 */
            for (const k of [9, 16, 20.5]) { for (const s of [-1, 1]) { for (const lz of [-d / 4, d / 4]) a.box(s * (w / 2 + 0.03), k, lz, 0.06, 2.6, 0.5, TX.dark, VIOLET, { glow: 1.5 }); a.box(0, k, s * (d / 2 + 0.03), 0.5, 2.6, 0.06, TX.dark, VIOLET, { glow: 1.5 }); } }
            for (const s of [-1, 1]) a.box(door.lx + s * 3.2, 2.4, d / 2 + 0.03, 0.4, 1.8, 0.06, TX.dark, VIOLET, { glow: 1.4 });
            /* two banners of the Sorcerer down the front, a bone ring on each */
            for (const s of [-1, 1]) { const bx = door.lx + s * 2.6; a.box(bx, 8.2, d / 2 + 0.32, 1.5, 5.4, 0.06, TX.thatch, CLOTH, { uv: [1.75, 1.75] }); a.box(bx, 13.55, d / 2 + 0.3, 1.8, 0.14, 0.14, TX.wood, IRON);
                a.cyl(bx, 10.6, d / 2 + 0.38, 0.42, 0.06, TX.bone, BONE, { seg: 10, rx: 90 }); a.box(bx, 8.2, d / 2 + 0.36, 1.5, 0.25, 0.04, TX.bone, BONE); }
            /* a skull over the door, horns of bone */
            a.box(door.lx, 2.6, d / 2 + 0.3, 0.9, 0.8, 0.5, TX.bone, BONE); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a.box(door.lx + s * (0.6 + i * 0.3), 3.0 + i * 0.35, d / 2 + 0.3, 0.2, 0.45, 0.2, TX.bone, BONE);
            /* INSIDE: the rails round the stair holes (posts + two bars), the stair's black iron newels */
            const lxA = -w / 2 + C, lxB = -w / 2 + 2 * C, lzR = k => -d / 2 + k * C;       // the lines x 57 / x 58 and the rows' lines (row 37 = 0)
            const rail = (x0, z0, x1, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), mx0 = (x0 + x1) / 2, mz0 = (z0 + z1) / 2, ew = Math.abs(x1 - x0) > Math.abs(z1 - z0);
                for (const yy of [0.5, 1.0]) a.box(mx0, y + yy, mz0, ew ? L : 0.07, 0.07, ew ? 0.07 : L, TX.wood, IRON);
                const n = Math.max(1, Math.round(L / 0.9)); for (let i = 0; i <= n; i++) a.box(x0 + (x1 - x0) * i / n, y, z0 + (z1 - z0) * i / n, 0.08, 1.1, 0.08, TX.wood, IRON); };
            rail(lxB, lzR(1) + 0.3, lxB, lzR(4), F1);                    // floor 1: along flight 1's hole (x 58, rows 38..40)
            rail(lxA, lzR(3) + 0.5, lxA, lzR(4), F1);                    // floor 1: over the drop at (56, 40)
            rail(lxA, lzR(1), lxA, lzR(3) - 0.3, F2);                    // floor 2: along flight 2's hole (x 56, rows 38..39)
            rail(-w / 2 + 0.3, lzR(1), lxA, lzR(1), F2);                 // floor 2: the hole's north end
        });
        /* THE FLOORS (absolute heights: the tower's ground is the court's, level 16) */
        { const G = T.g, Y1 = r2(G + F1), Y2 = r2(G + F2), E = 0.5, X = c => ctx.gx(c), Z = c => ctx.gz(c), sl = F1 / (2 * C + 0.4);
          const slab = (id, x0, z0, x1, z1, y) => { const ew = (x1 - x0) >= (z1 - z0);
              ctx.feat(ew ? { k: 'bridge', id: 'hyp:tower:' + id, absY: true, x0: r2(x0), z0: r2((z0 + z1) / 2), x1: r2(x1), z1: r2((z0 + z1) / 2), w: r2(z1 - z0), y, key: 'cobblestone', tint: 0x6a6272, rails: false, plain: true }
                          : { k: 'bridge', id: 'hyp:tower:' + id, absY: true, x0: r2((x0 + x1) / 2), z0: r2(z0), x1: r2((x0 + x1) / 2), z1: r2(z1), w: r2(x1 - x0), y, key: 'cobblestone', tint: 0x6a6272, rails: false, plain: true }); };
          const hang = (x0, z0, x1, z1, y) => ctx.feat({ k: 'wall', absY: true, x0: r2(x0), z0: r2(z0), x1: r2(x1), z1: r2(z1), t: 0.3, h: 1.1, y: r2(y + 1.1), y0: r2(y), ghost: true, rail: false });
          /* flight 1: up x 58 from row 40's line to row 38's line (floor 0 -> floor 1), 0.4 m into the landing */
          ctx.feat({ k: 'ramp', id: 'hyp:tower:flight1', absY: true, x0: r2(X(58) + 1.65), z0: Z(40), x1: r2(X(58) + 1.65), z1: r2(Z(38) - 0.4), w: 3.0, h0: r2(G), h1: Y1, stairs: true, model: 'stone', edge: 0 });
          /* flight 2: down x 56 from row 38's line to row 40's line (floor 1 -> floor 2), leaving 0.5 m under floor 1's slab */
          ctx.feat({ k: 'ramp', id: 'hyp:tower:flight2', absY: true, x0: r2(X(56) + 1.85), z0: r2(Z(38) - E), x1: r2(X(56) + 1.85), z1: r2(Z(40) + 0.4), w: 3.0, h0: r2(Y1 - E * sl), h1: Y2, stairs: true, model: 'stone', edge: 0 });
          /* floor 1: row 37 whole, and x 57 rows 38..40 */
          slab('f1a', X(56), Z(37), X(59), Z(38), Y1); slab('f1b', X(57), r2(Z(38) - E), X(58), Z(41), Y1);
          /* floor 2: row 37 whole, x 57..58 rows 38..40, and the landing (56, 40) */
          slab('f2a', X(56), Z(37), X(59), Z(38), Y2); slab('f2b', X(57), r2(Z(38) - E), X(59), Z(41), Y2); slab('f2c', X(56), Z(40), r2(X(57) + E), Z(41), Y2);
          /* the rails' unseen walls (they hang: a floor below walks under them) */
          hang(X(58), r2(Z(38) + 0.3), X(58), Z(41), Y1); hang(X(57), r2(Z(40) + 0.5), X(57), Z(41), Y1);
          hang(X(57), Z(38), X(57), r2(Z(40) - 0.3), Y2); hang(r2(X(56) + 0.3), Z(38), X(57), Z(38), Y2);
          ctx.count.towerFloors = 3; }
        /* FLOOR 0, THE SERVANTS' HALL (x 57 is the hall; flight 1's foot at (58, 40) and the door's square stay clear) */
        ctx.put(T, 'mh_table', 0, -1.6); ctx.put(T, 'mh_stool', -1.1, -2.6, { noBlock: true }); ctx.put(T, 'mh_stool', 1.1, -0.6, { noBlock: true }); ctx.put(T, 'mh_stool', -1.1, -0.4, { noBlock: true });
        ctx.put(T, 'west_stew_pot', 0.2, -1.6, { y: r2(T.g + 0.84), noBlock: true }); ctx.put(T, 'cnd_clump_4', -0.4, -1.3, { y: r2(T.g + 0.84), noBlock: true });
        ctx.put(T, 'mh_bed', -5.3, -5.5, { face: 90 }); ctx.put(T, 'mh_carpet_2_fur', -5.2, -4.6, { noBlock: true });
        ctx.put(T, 'west_stove', -5.9, 6.2, { face: 90 }); ctx.put(T, 'mh_barrel', -4.4, 6.4);
        ctx.put(T, 'mh_barrel', 5.6, -6.2); ctx.put(T, 'mh_sack', 4.4, -6.3, { noBlock: true }); ctx.put(T, 'mh_crate', 6.1, -4.8); ctx.put(T, 'mh_shelf', 0, -6.75, { face: 0 }); ctx.put(T, 'mh_lantern_lit', 0, -6.6, { y: r2(T.g + 1.6), noBlock: true });
        ctx.put(T, 'brazier', 1.2, 3.0);
        /* FLOOR 1, THE PACT-BOUND (row 37 is the way from flight 1 to flight 2: kept clear; the side hall x 57 rows 38..40 holds the circle) */
        { const y1 = r2(T.g + F1), o = { y: y1 };
          ctx.put(T, 'ritual_circle', 0, 1.75, { y: r2(y1 + 0.02), noBlock: true }); ctx.put(T, 'cauldron', 0, 5.3, o); ctx.put(T, 'brazier', 1.0, 5.6, o);
          for (const [lx, lz] of [[-1.3, 0.4], [1.3, 0.4], [-1.3, 3.1], [1.3, 3.1]]) ctx.put(T, 'cnd_floor_iron', lx, lz, { y: y1, noBlock: true });
          ctx.put(T, 'lectern', 0, -1.2, Object.assign({ face: 0 }, o)); ctx.put(T, 'psx_open_book_mp_1', 0, -1.15, { y: r2(y1 + 1.12), noBlock: true });
          ctx.put(T, 'mh_shelf', 0, -6.75, { face: 0, y: y1 }); ctx.put(T, 'cnd_candle_tall', -0.3, -6.7, { y: r2(y1 + 1.0), noBlock: true }); ctx.put(T, 'cnd_candle_stub', 0.4, -6.7, { y: r2(y1 + 1.0), noBlock: true });
          ctx.put(T, 'skull', 0.6, 4.6, { y: y1, noBlock: true }); ctx.put(T, 'mh_carpet_1_leather', -5.2, -5.4, { y: r2(y1 + 0.02), noBlock: true }); }
        /* FLOOR 2, THE SORCERER (10.5 m high: his throne on the north wall, the orb in the middle, his books on the east wall) */
        { const y2 = r2(T.g + F2), o = { y: y2 };
          ctx.put(T, 'royal_throne', 0, -6.0, Object.assign({ face: 0 }, o)); ctx.put(T, 'fur_rug', 0, -3.6, { y: r2(y2 + 0.02), noBlock: true });
          ctx.put(T, 'candelabra', -2.6, -6.2, o); ctx.put(T, 'candelabra', 2.6, -6.2, o);
          ctx.put(T, 'ritual_circle', 1.75, 1.75, { y: r2(y2 + 0.02), noBlock: true }); ctx.put(T, 'floating_orb', 1.75, 1.75, o);
          ctx.put(T, 'west_bookcase', 6.3, -1.2, Object.assign({ face: 90 }, o)); ctx.put(T, 'west_bookcase', 6.3, 1.6, Object.assign({ face: 90 }, o));
          ctx.put(T, 'west_table', 4.6, 5.0, o); ctx.put(T, 'crystalBall', 4.6, 5.0, { y: r2(y2 + 0.8), noBlock: true }); ctx.put(T, 'cnd_stick_brass', 4.1, 4.7, { y: r2(y2 + 0.8), noBlock: true }); ctx.put(T, 'psx_open_book_mp_1', 5.1, 5.2, { y: r2(y2 + 0.8), noBlock: true });
          ctx.put(T, 'lectern', -5.2, -4.3, Object.assign({ face: 135 }, o)); ctx.put(T, 'meshy_crystal_shards', 5.6, -5.6, { y: y2, noBlock: true }); ctx.put(T, 'skull_pile', -5.4, -6.0, o);
          ctx.put(T, 'bird_cage', 0.6, 6.1, o); ctx.put(T, 'cnd_floor_brass', -1.2, 5.8, { y: y2, noBlock: true }); ctx.put(T, 'wdes_bison_skull', 6.3, 3.6, { y: r2(y2 + 2.05), face: 90, noBlock: true }); }
        /* the court before the door: two braziers, the hooded pair, the demon pair on the court's north edge (the board x 48..55, y 38..45 stays clear) */
        P('hooded_statue', 56, 41, { face: 180 }); P('hooded_statue', 58, 41, { face: 180 }); P('brazier', 56, 43); P('brazier', 58, 43);
        P('demon_statue', 48, 37, { face: 180 }); P('demon_statue', 55, 37, { face: 180 }); P('cave_torch', 56, 46); P('cave_torch', 48, 46);
        D('skull_pile', 58, 45); D('meshy_crystal_shards', 57, 46);
        void C;
    }
};
