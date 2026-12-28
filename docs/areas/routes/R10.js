/* R10 THE COAST ROAD, the north end by hand (2026-11-22, the coast + underground entrances thread; mondo: "every single entrance/exit in the game needs to
   look good and natural"). Since ONE BEACH (11-20) the road's north end is Disaster City's port: the city draws a concrete causeway 110 m south from its
   quay across the bay's mouth (docs/disaster-city/districts/Q.js `dc:coastroad:arch`). This room showed none of it: the dirt road ran to the room's line
   and ended in open sea. THE TWO SIDES OF A GATE SHOW THE SAME COUNTRY: the same causeway is drawn on north from this room's line (the same deck, kerbs
   and piles, Q.js's own numbers), and at its far end the port it leads to: the quay, the container line on its city side, the cranes on its water side,
   the yard and two sheds behind (the city's own props and sheets: no new model, no new sheet). Scenery past the line: the room changes 6 m onto the deck. */
'use strict';
const CON = 'urban:ConcreteStriped2a', MET = 'urban:MetalCorrugated1a', LEN = 110;
module.exports = {
    dress(ctx) {
        const r = v => Math.round(v * 1000) / 1000, e = ctx.ENDS.find(q => q.side === 'n' && q.onWall); if (!e) return;
        const x0 = e.along, z0 = r(-ctx.D * ctx.C / 2 + 0.4), y0 = ctx.r2(Math.max(0, ctx.hAt(e.sq[0], 0)));
        const parts = [
            /* the causeway: Q.js's deck, kerbs and pile pairs, run north */
            { s: 'box', p: [0, -0.5, r(-LEN / 2)], size: [10.5, 0.5, LEN], key: CON, uv: [3.5, 3.5] },
            { s: 'box', p: [-5.05, 0, r(-LEN / 2)], size: [0.4, 0.45, LEN], key: CON }, { s: 'box', p: [5.05, 0, r(-LEN / 2)], size: [0.4, 0.45, LEN], key: CON },
            { s: 'box', p: [-3.8, -5.2, -5], size: [1.0, 4.8, 1.0], key: CON, tint: 0x9a9a94, n: 11, step: [0, 0, -10] }, { s: 'box', p: [3.8, -5.2, -5], size: [1.0, 4.8, 1.0], key: CON, tint: 0x9a9a94, n: 11, step: [0, 0, -10] },
            /* the port: the quay (three squares wide, the causeway's own line) and the yard west of it, one height, a wall down into the water */
            { s: 'box', p: [0, -6, r(-LEN - 110)], size: [10.5, 6, 220], key: CON, uv: [3.5, 3.5] },
            { s: 'box', p: [-50.25, -6, r(-LEN - 110)], size: [90, 6, 220], key: CON, tint: 0xd8d8d2, uv: [3.5, 3.5] },
            /* two sheds in the yard: corrugated walls, a low gable each */
            { s: 'box', p: [-52, 0, r(-LEN - 62)], size: [56, 9, 30], key: MET, tint: 0xd6dce0 }, { s: 'roof', form: 'gable', size: [57, 4, 31], p: [-52, 9, r(-LEN - 62)], over: 0.5, key: MET, tint: 0xb4bcc2, keyEnd: MET, roof: true },
            { s: 'box', p: [-52, 0, r(-LEN - 150)], size: [56, 9, 30], key: MET, tint: 0xe0d2bc }, { s: 'roof', form: 'gable', size: [57, 4, 31], p: [-52, 9, r(-LEN - 150)], over: 0.5, key: MET, tint: 0xc0b09a, keyEnd: MET, roof: true }];
        ctx.feat({ k: 'arch', id: 'ow:r10:port', x: x0, z: z0, rot: 0, y: y0, parts });
        /* the container line on the city side of the quay, the cranes on its water side (Q.js's own places: the west and the east column) */
        for (let i = 0, z = z0 - LEN - 12; i < 13; i++, z -= 14) { const hi = 1 + (i * 7 + 3) % 3; for (let l = 0; l < hi; l++) ctx.props.push({ key: 'ind_container', x: r(x0 - 3.5), z: r(z), face: 0, y: r(y0 + l * 2.15) }); }
        [30, 100, 170].forEach(d => ctx.props.push({ key: 'babel_crane', x: r(x0 + 3.5), z: r(z0 - LEN - d), face: 90, y: y0 }));
        /* ── THE ROADSIDE (2026-12-24, the roads thread). Squares: 36 x 204, the sea on the east (x > 35). ── */
        const K = require('./south-kit.js'), { at, mx, mz } = K, X = s => mx(ctx, s), Z = s => mz(ctx, s), C = ctx.C, SAND = 'desert';
        /* THE BEACHED TRAWLER: 6 x 2 squares, heeled over on the sand, her nets and crates out */
        ctx.clear(27, 52, 34, 64);
        at(ctx, 'trawler', 31, 58.5, { face: 90, span: 24, y: -1.3, sunk: true, pose: [0.16, 0, 0], mid: 3 });
        [['fish_boxes', 28.5, 55.5, 20], ['rope_coils', 28.5, 60.5, 0], ['lobster_traps', 29.5, 61.5, 40], ['mooring_bollard', 27.5, 57.5, 0], ['drying_fish', 27.5, 63.5, 90]].forEach(q => at(ctx, q[0], q[1], q[2], { face: q[3] }));
        /* THE LOOKOUT: a rock head two levels up over the sea, seven squares by seven, steps up from the road */
        ctx.clear(24, 72, 35, 82);
        ctx.level(29, 74, 35, 81, 3.5); ctx.level(25, 77, 29, 79, 0, 3.5, 'x');
        for (let y = 74; y < 81; y++) for (let x = 29; x < 35; x++) ctx.setPaint(x, y, 'rocks_5');
        at(ctx, 'timber_lookout', 32.5, 75.5, { y: 3.5, face: 90 }); at(ctx, 'coin_telescope', 34.5, 78.5, { y: 3.5, face: 90 }); at(ctx, 'park_bench', 33.5, 79.5, { y: 3.5, face: 90 }); 
        /* THE GAP: two blocks of red rock, the road between them */
        ctx.clear(12, 92, 22, 106); ctx.clear(26, 92, 35, 106);
        at(ctx, 'wdes_canyon_rock', 17, 98, { h: 9, face: 0 }); at(ctx, 'wdes_canyon_rock', 31, 101, { h: 8, face: 180 });
        /* THE CAMPER: a lay-by on the land side */
        ctx.clear(15, 48, 21, 55); at(ctx, 'camper_van', 18, 51, { face: 180 }); at(ctx, 'picnic_table', 19.5, 53.5, {}); at(ctx, 'patio_umbrella', 19.5, 53.5, {}); at(ctx, 'bbq_grill', 17.5, 54.5, {}); at(ctx, 'surfboard_long', 16.4, 49.6, { face: 30 });
        /* ── DECKS + SEA (2026-12-28): THE GIANT CONCH on the sand, the shore's one odd thing, seen up and down the road: shells and starfish in a drift round it, palms, a lamp in its mouth; two sea arches and
           two television buoys standing offshore; flowers and dune brush in belts by the road, not one by one ── */
        ctx.clear(27, 26, 34, 35);
        at(ctx, 'giant_conch', 31, 30.5, { h: 8.2, face: 60, y: ctx.r2(ctx.hAt(31, 30) - 0.5), sunk: true, noSeat: true });
        const glow = (sx, sy, y, color, i, d) => at(ctx, 'light_glow', sx, sy, { y, noBlock: true, noSeat: true, light: { color, intensity: i, dist: d, y: 0 } });
        glow(30.2, 31.6, 2.6, 0xff70b8, 1.6, 18); glow(18, 52.4, 3, 0xffa050, 1.2, 14); glow(31.5, 60, 4, 0x40e0c8, 1.3, 16);
        const drift = (key, n, sx, sy, rx, ry, h0, h1, seed) => { let v = seed; const R = () => (v = (v * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.pow(R(), 0.7); at(ctx, key, sx + Math.cos(a) * d * rx, sy + Math.sin(a) * d * ry, Object.assign({ face: Math.floor(R() * 360), noBlock: true }, h0 ? { h: ctx.r2(h0 + R() * (h1 - h0)) } : {})); } };
        drift('ocean_conch', 5, 30, 32.4, 2.6, 1.6, 0, 0, 11); drift('ocean_starfish', 6, 30.4, 33, 2.8, 1.6, 0, 0, 12); drift('ocean_sand_dollar', 5, 29, 29, 2, 2.4, 0, 0, 13); drift('giant_clam', 2, 28.6, 33.6, 0.8, 0.8, 0.8, 1.3, 14);
        [['beach_towel', 28.4, 28.2, 20], ['beach_towel', 29.2, 27.6, 40], ['patio_umbrella', 28.8, 27.4, 0], ['beach_cooler', 29.6, 28.3, 10], ['fl_pool_float_flamingo', 28.2, 34.4, 130], ['home_boombox_01', 29.4, 27.1, 60]].forEach(q => at(ctx, q[0], q[1], q[2], { face: q[3], noBlock: true }));
        [['sea_arch', 47, 36, 20, -2.6], ['sea_arch', 52, 118, 70, -2.6]].forEach(q => at(ctx, q[0], q[1], q[2], { face: q[3], y: q[4], sunk: true, noSeat: true })); at(ctx, 'tv_buoy', 42, 31, { y: -1.6, face: 260, sunk: true, noSeat: true }); at(ctx, 'tv_buoy', 44, 82, { y: -1.6, face: 300, sunk: true, noSeat: true });
        /* THE DRY MIDDLE (rows 112..156 were one bare brown sheet): tongues of dune sand and dry grass over it, cactus and brush standing in belts off the road, a red rock either side, and one stack of
           televisions out on its own that nobody has unplugged */
        const road = new Set(); for (let y = 0; y < ctx.D; y++) for (let x = 0; x < ctx.W; x++) if (ctx.nearPath(x, y, 2)) road.add(x + ':' + y);
        [['desert', 29, 124, 7, 5], ['desert', 24, 148, 6, 6], ['grass_rocky', 5, 132, 5, 6], ['desert', 3, 118, 4, 4], ['grass_rocky', 30, 138, 5, 4], ['dirt_2', 21, 131, 5, 4], ['desert', 5, 150, 5, 4], ['grass_rocky', 6, 98, 5, 4], ['grass_rocky', 10, 172, 4, 3], ['grass_rocky', 24, 180, 5, 5], ['dirt_2', 30, 166, 4, 5]].forEach(([k, cx, cy, rx, ry], g) => {
            for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) if (Math.hypot((x - cx) / rx, (y - cy) / ry) < 0.8 + 0.25 * Math.sin(x * 1.7 + y * 0.9 + g) && !road.has(x + ':' + y)) ctx.setPaint(x, y, k); });
        const belt = (key, n, sx, sy, rx, ry, h0, h1, seed) => { let v = seed, m = 0; const R = () => (v = (v * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n * 3 && m < n; i++) { const a = R() * 6.283, d = Math.pow(R(), 0.6), x = sx + Math.cos(a) * d * rx, y = sy + Math.sin(a) * d * ry; if (road.has(Math.floor(x) + ':' + Math.floor(y)) || !ctx.free(Math.floor(x), Math.floor(y))) continue; m++;
            at(ctx, key, x, y, Object.assign({ face: Math.floor(R() * 360), noBlock: true }, h0 ? { h: ctx.r2(h0 + R() * (h1 - h0)) } : {})); } };
        [[29, 122], [6, 130], [28, 142], [22, 152], [5, 147], [7, 97], [25, 178]].forEach(([x, y], g) => { belt('wdes_cactus_1', 4, x, y, 3.2, 2.2, 1.8, 4.2, 100 + g); belt('rf_plant_4', 6, x + 1, y - 1, 3.6, 2.6, 0.7, 1.4, 200 + g); belt('wild_flowers', 7, x - 1, y + 1.4, 3.4, 1.8, 0, 0, 300 + g); belt('fl_barrel_cactus', 4, x + 1.6, y + 1, 2, 1.4, 0.5, 1.1, 400 + g); });
        ctx.clear(29, 131, 33, 135); at(ctx, 'wdes_canyon_rock', 31, 133, { h: 7, face: 70 }); ctx.clear(1, 137, 6, 142); at(ctx, 'wdes_canyon_rock', 3.5, 139.5, { h: 8.5, face: 200 });
        ctx.clear(20, 127, 23, 130); at(ctx, 'tv_statue', 21.5, 128.5, { h: 6.4, face: 270 }); glow(20.6, 128.5, 2.4, 0x50d8ff, 1.8, 20); glow(22.6, 129.6, 1.6, 0xff50a8, 1.4, 14);
    },
};
