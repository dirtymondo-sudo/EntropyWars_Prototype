/* 2026-12-24, HELL, THE REBUILD: the walls, ground, stairs' look, piers, Plinth and lava falls are in `hell-room.js`; this file still lays the district's own props, people and finds. */
/* HELL · L · THE BOWL (4 plots of room `site_prebuilt_hell_plots`: P02-01 the Lava Lake, P01-02 the Bowl, P02-02 the Plinth, P02-03 the Far Shore)
   One thread a file (docs/plans/DISTRICT_THREAD_BRIEF.md); the tool is bake-afterlife.js.
   THE IDEA: the floor of the pit (3.5 m over the lava) round the lake. THE PLINTH stands on its island (squares 28-30 x 27-29), reached by the
   causeway (the tool's bridge): "Who is chained to the plinth?" "Nobody, now." THE BOWL: the altar, the chains, the queue ("take a number").
   STANDS TODAY (the first build): the Plinth, the altar, braziers round the lake, the old Pit's two people + three more.
   NOT YET: the queue's rail and its number machine (the fire extinguisher of the old room stands by the altar), the lake's rim stones,
   the Far Shore's cages, heat haze + embers over the lake (the air pass). */
'use strict';
exports.build = ctx => { const { gx, gz, look } = ctx;
    /* the Plinth itself is hell-room.js's (12-24) */
};
exports.dress = ctx => { const { P, at, gx, gz } = ctx;
    ctx.take(29, 28); at('wall_chains', gx(29.5), gz(28.5) + 1.85, { y: 4.9, face: 0 }); at('wall_chains', gx(29.5), gz(28.5) - 1.85, { y: 4.9, face: 180 });
    P('stone_altar', 17, 24, { face: 90 }); at('cnd_clump_5', gx(15) + 2.75, gz(28) + 1.1, { noLight: true }); at('cnd_clump_4', gx(15) + 2.75, gz(28) + 2.4, { noLight: true });   // mondo's PSX candles (11-30): the candles at the demon's feet (the altar's standing candlesticks are THE CANDLE PASS's)
    P('fire_extinguisher', 16, 25); P('wall_chains', 15, 26); P('stocks', 18, 31, { face: 90 }); P('demon_statue', 15, 28, { face: 90 });
    [[21, 25], [21, 33], [27, 19], [33, 20], [27, 36], [33, 35], [28, 27], [30, 29]].forEach(q => P('brazier', q[0], q[1])); [[19, 30], [24, 35], [34, 22]].forEach(q => P('skull_pile', q[0], q[1]));
};
exports.people = ctx => { const { native, say } = ctx;
    native('demon', 19, 26, 200, say('hell_pit', 'demon')); native('demon prince', 30, 28, 270); native('demon princess', 30, 19, 180); native('skeleton', 26, 35, 0); native('ghoul', 17, 33, 45);
};
