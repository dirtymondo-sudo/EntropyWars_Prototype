/* KATANA ISLAND, district V: THE VOLCANO (world polish thread 21, 2026-11-20). bake-katana.js runs build(ctx). ISLAND squares.
   mondo 11-20: "Still with volcano/mountain, but it might have to be a little bigger". Five plots of rolling black ground under one cone: the Black
   Cape (x 24..35, y 0..11) · the West Flank (x 24..35, y 12..23) · the Crater (x 36..47, y 12..23; the rim 31.5 m, the lava inside 26.5 m) · the East
   Flank (x 48..59, y 12..23) · the Lava Field (x 36..47, y 24..35). The tool shapes the cone; this file dresses it.
   The Mountain Road reaches the rim by switchbacks on the West Flank; the Wild Way comes up the East Flank. The volcano is the island's landmark.
   No modelled smoke (mondo 11-16). Lava = the game's own lava sheet lying in the crater and in pools on the Lava Field. */
'use strict';
module.exports = {
    reach: [[39, 15, 'the crater’s rim (the Mountain Road’s end)'], [46, 17, 'the rim, east (the Wild Way’s end)'], [31, 5, 'the Black Cape']],
    build(ctx) {
        const { rnd } = ctx;
        const soft = (x, y) => ctx.kindAt(x, y) === 'v' && ctx.free(x, y) && !ctx.onWay(x, y);
        /* lava lying on the Lava Field (the game's lava sheet in shallow pools; they glow at night) */
        /* (11-22, the soft-lock finder: two of the four lay on the cone's foot, where a level pool cuts a bank up to 2.9 m into the slope, a crevice
           at the lava's edge; a third lay half over the Mountain Road. All four lie on the field's level ground now, clear of the ways.) */
        [[41, 31, 3.2], [44, 31, 2.4], [43.5, 33.5, 2.0], [46, 29, 1.8]].forEach(q => { for (const d of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (ctx.onWay(Math.floor(q[0]) + d[0], Math.floor(q[1]) + d[1])) throw new Error('district V: a lava pool on a way ' + q);
            ctx.feat({ k: 'pool', x: ctx.gx(q[0]), z: ctx.gz(q[1]), r: q[2], y: -0.1, depth: 0.3, key: 'lava' }); const r = Math.ceil(q[2] / 3.5); for (let y = Math.floor(q[1]) - r; y <= Math.floor(q[1]) + r; y++) for (let x = Math.floor(q[0]) - r; x <= Math.floor(q[0]) + r; x++) ctx.take(x, y); });
        /* black rocks and burnt snags over the cone's lower slopes; nothing on the ways */
        let rocks = 0;
        /* (12-25: the boulders stood on the slope's middle height, so the downhill side hung in the air, and they were pale grey on black ground. Each is sunk by
           the ground's own fall under it (`sunk` = a height from the room's floor) and wears the dark tint. Same boulders, same squares.) */
        const DARK_ROCK = [0.42, 0.39, 0.4], bed = (x, y, r) => { const hs = [ctx.hAt(x, y), ctx.hAt(x - 1, y), ctx.hAt(x + 1, y), ctx.hAt(x, y - 1), ctx.hAt(x, y + 1)]; return ctx.r2(hs[0] - Math.min(1.6, 0.15 + r * Math.hypot(hs[2] - hs[1], hs[4] - hs[3]) / 7)); };
        for (let y = 0; y <= 35; y++) for (let x = 24; x <= 59; x++) { const v = rnd(); if (v > 0.07 || !soft(x, y)) continue; const d = Math.hypot(x - 41.5, y - 17.5); if (d < 5) continue; ctx.take(x, y);
            ctx.props.push(v < 0.045 ? (q => Object.assign(q, { y: bed(x, y, q.h * 0.75), sunk: true, tint: DARK_ROCK }))({ key: ['psxg_rock_1', 'psxg_rock_2', 'psxg_rock_3', 'psxg_rock_4'][Math.floor(rnd() * 4)], x: ctx.mx(x), z: ctx.mz(y), face: Math.round(rnd() * 360), h: ctx.r2(1.2 + rnd() * 1.8) }) : { key: 'burnt_tree', x: ctx.mx(x), z: ctx.mz(y), face: Math.round(rnd() * 360) }); rocks++; }
        /* the rim's gate: where the Mountain Road ends, a red gate looks down the island to the bay (drawn, like the others) */
        ctx.at('kt_torii_gate', 39.8, 14.5, { h: 5.0, face: 0, y: -0.45 });   // (12-25: on the level of the rim; at 39.5,15.4 one foot hung over the crater and one was buried)
        if (soft(38, 13)) { ctx.take(38, 13); ctx.props.push({ key: 'kt_stone_lantern', x: ctx.mx(38), z: ctx.mz(13) }); } if (soft(41, 13)) { ctx.take(41, 13); ctx.props.push({ key: 'kt_stone_lantern', x: ctx.mx(41), z: ctx.mz(13) }); }
        /* the Black Cape: a watch fire and a cairn at the island's north point */
        if (soft(31, 3)) { ctx.take(31, 3); ctx.props.push({ key: 'campfire', x: ctx.mx(31), z: ctx.mz(3) }); } if (soft(29, 4)) { ctx.take(29, 4); ctx.props.push({ key: 'cairn', x: ctx.mx(29), z: ctx.mz(4) }); }
        ctx.npc.push({ x: ctx.mx(42), z: ctx.mz(14), face: 180, race: 'dragon' }); ctx.take(42, 14);
        console.log('the Volcano: ' + rocks + ' rocks and snags');
    },
};
