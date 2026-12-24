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
        ctx.clear(25, 72, 35, 82);
        ctx.feat({ k: 'plateau', x: X(32), z: Z(77.5), w: 6 * C, d: 7 * C, h: 3.5, edge: 0.05 });
        ctx.feat({ k: 'ramp', x0: X(26), z0: Z(77), x1: X(29), z1: Z(77), w: 2 * C, h0: 0, h1: 3.5, edge: 0.05 });
        for (let y = 74; y < 81; y++) for (let x = 29; x < 35; x++) ctx.setPaint(x, y, 'rocks_5');
        at(ctx, 'timber_lookout', 32.5, 75.5, { y: 3.5, face: 90 }); at(ctx, 'coin_telescope', 34.5, 78.5, { y: 3.5, face: 90 }); at(ctx, 'park_bench', 33.5, 79.5, { y: 3.5, face: 90 }); 
        /* THE GAP: two blocks of red rock, the road between them */
        ctx.clear(12, 92, 22, 106); ctx.clear(26, 92, 35, 106);
        at(ctx, 'wdes_canyon_rock', 17, 98, { h: 9, face: 0 }); at(ctx, 'wdes_canyon_rock', 31, 101, { h: 8, face: 180 });
        /* THE CAMPER: a lay-by on the land side */
        ctx.clear(15, 48, 21, 55); at(ctx, 'camper_van', 18, 51, { face: 180 }); at(ctx, 'picnic_table', 19.5, 53.5, {}); at(ctx, 'patio_umbrella', 19.5, 53.5, {}); at(ctx, 'bbq_grill', 17.5, 54.5, {}); at(ctx, 'surfboard_long', 16.4, 49.6, { face: 30 });
    },
};
