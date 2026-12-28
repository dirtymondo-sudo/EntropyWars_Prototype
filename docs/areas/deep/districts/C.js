/* THE DEEP, district C · ATLANTIS, THE CITADEL (9 plots: P02-01 .. P04-03) — the PILOT district of the Deep zone thread (2026-11-16).
   The middle of the ring city: the island (the Agora, level 11) with the Temple of the Deep on its podium at the north end (level 12), the
   inner canal (level 7) crossed by four causeways, and the inner ring (level 10) with the Palace, the Columns, the Statues and the Obelisks.
   Read by bake-deep.js (its header lists the stages and the ctx helpers). Squares are the room's: sx 0..95, sy 0..59; the city's middle is
   the corner 42,30. The ways (the vault door, the drowned stair, the spawn) are the tool's.
   `inside(ctx)` writes the Temple's dry room (site_prebuilt_atlantis_pocket, 18 x 18 squares; its own squares 0..17, g() a line, m() a middle).
   STANDS TODAY: see the notes, docs/notes/areas-complexes.md "THE DEEP, THE CITADEL". */
'use strict';
const TEAL = 0x9fd8d0, PALE = 0xdfeeee, SEAGREEN = 0x4fa898, DARK = 0x6f8f98;

exports.plan = ctx => {
    /* THE PALACE's podium on the inner ring's north-west (the old Abyss's own, 4.7 m over its agora; here a level over the ring) */
    ctx.setRect(27, 16, 33, 20, 'B', 11);
};

exports.build = ctx => {
    const { gx, gz, cx, cz, look, feat, MB, RU } = ctx;
    /* ── THE TEMPLE OF THE DEEP: a round hall under a dome behind an eight-column porch (the podium = squares 38..45 x 20..23) ── */
    look('temple', gx(42), gz(22), 0, a => {
        /* the three great steps down to the Agora, the porch's whole width */
        a.box(0, -1.75, 7 + 1.8, 22, 0.6, 3.6, MB, PALE); a.box(0, -1.15, 7 + 1.2, 22, 0.6, 2.4, MB, PALE); a.box(0, -0.55, 7 + 0.6, 22, 0.55, 1.2, MB, PALE);
        /* the rotunda: a drum, a cornice, the dome, its lantern */
        /* (12-24) taller: a second drum of fourteen lit windows between buttresses, a ribbed dome with a lit eye: seen from the far end of the Long Road */
        a.cyl(0, 0, -0.6, 6.1, 9, MB, TEAL, { seg: 28 }); a.cyl(0, 9, -0.6, 6.6, 0.7, MB, PALE, { seg: 28 }); a.cyl(0, 9.7, -0.6, 5.5, 4.6, null, 0x8ff4ff, { seg: 28, glow: 0.95 });
        for (let i = 0; i < 14; i++) { const t = i * Math.PI / 7, X = Math.sin(t), Z = Math.cos(t); a.box(X * 5.7, 9.7, -0.6 + Z * 5.7, 1.15, 4.6, 1.0, MB, PALE, { ry: t * 180 / Math.PI }); }
        a.cyl(0, 14.3, -0.6, 6.3, 0.8, MB, PALE, { seg: 28 }); a.dome(0, 15.1, -0.6, 5.9, 5.4, MB, SEAGREEN, { seg: 28, glow: 0.3 });
        a.cyl(0, 20.2, -0.6, 1.5, 0.4, MB, PALE, { seg: 14 }); a.cyl(0, 20.6, -0.6, 1.0, 1.7, null, 0xcffcff, { seg: 14, glow: 1 }); a.dome(0, 22.3, -0.6, 1.4, 1.2, MB, SEAGREEN, { seg: 14 });
        /* the porch: eight columns, the beam, the pediment (its ridge runs front to back) */
        for (let i = 0; i < 8; i++) { if (i === 3 || i === 4) { /* the two middle columns stand wider: the door between them */ } a.column(-9.8 + i * 2.8, 0, 6.1, 8, 0.5, PALE); }
        for (let i = 0; i < 2; i++) for (const s of [-1, 1]) a.column(s * 9.8, 0, 3.3 - i * 2.8, 8, 0.5, PALE);
        a.box(0, 8, 4.6, 21.2, 1.0, 4.4, MB, PALE); a.roof('gable', 0, 9, 4.6, 4.6, 2.6, 21.4, MB, TEAL, { ry: 90, keyEnd: MB });
        /* the door's surround in the drum's front */
        a.box(-2.3, 0, 5.2, 0.7, 5.2, 0.9, MB, DARK); a.box(2.3, 0, 5.2, 0.7, 5.2, 0.9, MB, DARK); a.box(0, 5.2, 5.2, 5.3, 0.8, 0.9, MB, DARK);
        /* the podium's two wings: a low wall and three stumps each side */
        for (const s of [-1, 1]) { a.box(s * 12.4, 0, -6.6, 3.2, 1.1, 0.6, MB, PALE); for (let i = 0; i < 3; i++) a.stump(s * 12.4, 0, -4.2 + i * 3.4, 1.2 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.9, 0.5, PALE); }
    });
    /* ── THE AGORA's two stoas: a colonnade down each flank of the square, a beam over it ── */
    for (const s of [-1, 1]) look('stoa' + (s < 0 ? 'W' : 'E'), gx(42) + s * 19.25, gz(30), 0, a => {
        for (let i = 0; i < 9; i++) a.column(0, 0, -14 + i * 3.5, 6, 0.42, PALE);
        a.box(0, 6, 0, 1.3, 0.7, 29.4, MB, PALE);
        /* pass 1: a real stoa: the back wall with three doorways' worth of gaps, the lean-to roof, a bench along the wall */
        for (let i = 0; i < 4; i++) a.box(s * 3.6, 0, -11.4 + i * 7.6, 0.6, 6.2, 5.4, MB, TEAL);
        a.box(s * 3.6, 6.2, 0, 0.8, 0.5, 29.4, MB, PALE);
        a.roof('shed', s * 1.8, 6.7, 0, 29.8, 1.3, 5.2, MB, DARK, { ry: s < 0 ? 90 : 270 });
        a.box(s * 2.9, 0, 0, 0.7, 0.5, 24, MB, PALE);
    });
    /* ── THE PALACE (P02-01): a hall behind a front of nine metre columns; the old dome, lit from within, stands on it (a prop) ── */
    look('palace', gx(30), gz(18), 0, a => {
        for (let i = 0; i < 6; i++) a.column(-8.75 + i * 3.5, 0, 6.2, 9, 0.55, PALE);
        a.box(0, 9, 6.2, 19.6, 1.1, 1.6, MB, PALE); a.roof('gable', 0, 10.1, 6.2, 1.6, 2.4, 19.8, MB, TEAL, { ry: 90, keyEnd: MB });
        /* pass 1: the hall's three walls to the beam's height, a cornice, corner piers; the old dome stands inside, open to the sea above */
        a.box(0, 0, -6.2, 20.4, 9, 1.2, MB, TEAL); a.box(-9.6, 0, 0, 1.2, 9, 11.2, MB, TEAL); a.box(9.6, 0, 0, 1.2, 9, 11.2, MB, TEAL);
        a.box(0, 9, -6.2, 21, 0.6, 1.8, MB, PALE); a.box(-9.6, 9, 0, 1.8, 0.6, 12, MB, PALE); a.box(9.6, 9, 0, 1.8, 0.6, 12, MB, PALE);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.box(sx * 9.6, 0, sz * 6.2, 1.8, 9.6, 1.8, MB, PALE);
        for (let i = 0; i < 5; i++) a.box(-7 + i * 3.5, 3.2, -5.55, 1.2, 3.6, 0.1, null, 0x7fe8e0, { glow: 0.7 });   // five tall lit niches in the back wall
    });
    ctx.solid(gx(30), gz(18) - 6.2, 20.4, 1.2, 9); ctx.solid(gx(30) - 9.6, gz(18), 1.2, 11.2, 9); ctx.solid(gx(30) + 9.6, gz(18), 1.2, 11.2, 9);
    /* its stair down onto the ring, toward the Agora */
    look('palacestep', gx(30), gz(20), 0, a => { a.box(0, -1.75, 1.2, 10, 0.6, 2.4, MB, PALE); a.box(0, -1.15, 0.6, 10, 0.6, 1.2, MB, PALE); });
    /* ── THE COLUMNS (P04-01): a colonnade round the inner ring's north-east, half of it fallen; the fallen lintel across the ring (a grind) ── */
    look('columns', gx(42), gz(30), 0, a => {
        for (let i = 0; i < 9; i++) { const r = 16 * 3.5, X = Math.sin((30 + i * 7.5) * Math.PI / 180) * r, Z = -Math.cos((30 + i * 7.5) * Math.PI / 180) * r;
            if (i % 3 === 1) a.stump(X, 0, Z, 1.4 + (i % 4) * 0.8, 0.5, PALE); else a.column(X, 0, Z, 7, 0.5, PALE); }
    });
    feat({ k: 'wall', x0: cx(53), z0: gz(17) , x1: cx(56), z1: gz(19), h: 1.0, t: 0.7, key: MB, tint: '#eaf6f6', rail: false });
    /* ── the four causeways' lamps: a pair of crystal-topped piers at each end (the crystals are props, in dress) ── */
    [[42, 17.5, 0], [42, 42.5, 0], [29.5, 30, 90], [54.5, 30, 90]].forEach((q, i) => look('pier' + i, gx(q[0]), gz(q[1]), q[2], a => {
        for (const s of [-1, 1]) for (const e of [-1, 1]) { a.box(s * 7.6, 0, e * 4.6, 1.1, 2.6, 1.1, MB, PALE); a.box(s * 7.6, 2.6, e * 4.6, 1.5, 0.3, 1.5, MB, TEAL); }
        /* pass 1: the causeway's balustrades, a run each side with a gap in the middle */
        for (const s of [-1, 1]) for (const e of [-1, 1]) { a.box(s * 7.6, 0, e * 2.3, 0.5, 1.0, 3.4, MB, PALE); for (let k = 0; k < 3; k++) a.cyl(s * 7.6, 1.0, e * (1.1 + k * 1.2), 0.16, 0.5, MB, TEAL); a.box(s * 7.6, 1.5, e * 2.3, 0.6, 0.18, 3.6, MB, PALE); }
    }));
    /* ══ PASS 1, THE EXTERIORS (2026-11-16): the inner ring's small buildings, the Agora's middle, the south propylon ══ */
    const ring = (deg, r) => [gx(42) + Math.sin(deg * Math.PI / 180) * r * 3.5, gz(30) - Math.cos(deg * Math.PI / 180) * r * 3.5];
    /* a small temple: a stepped base, four columns in front, the cella, a gable roof; its front faces the Agora */
    const naos = (id, deg, w, d, h, tint) => { const q = ring(deg, 15.75); look(id, q[0], q[1], (deg + 180) % 360, a => {
        a.box(0, 0, 0, w + 1.6, 0.35, d + 3.4, MB, PALE); a.box(0, 0.35, 0, w + 0.8, 0.35, d + 2.6, MB, PALE);
        a.box(0, 0.7, -0.9, w, h, d - 1.4, MB, tint); a.box(0, 0.7, d / 2 - 1.55, 1.5, 2.6, 0.12, null, 0x0c2a30);
        for (let i = 0; i < 4; i++) a.column(-w / 2 + 0.5 + i * (w - 1) / 3, 0.7, d / 2 + 0.5, h, 0.36, PALE);
        a.box(0, 0.7 + h, 0, w + 0.5, 0.6, d + 2.2, MB, PALE); a.roof('gable', 0, 1.3 + h, 0, d + 2.4, 1.7, w + 0.7, MB, DARK, { ry: 90, keyEnd: MB });
        a.dome(0, 3 + h, d / 2 + 0.9, 0.28, 0.28, null, 0x9ff8f0, { glow: 1 }); });
        const t = (deg + 180) * Math.PI / 180; ctx.solid(q[0], q[1], Math.abs(Math.cos(t)) > 0.7 ? w : d, Math.abs(Math.cos(t)) > 0.7 ? d : w, h + 0.7); };
    /* a round temple: a ring of columns, a drum, a dome */
    const tholos = (id, deg, r, tint) => { const q = ring(deg, 15.75); look(id, q[0], q[1], 0, a => {
        a.cyl(0, 0, 0, r + 1.2, 0.35, MB, PALE, { seg: 24 }); a.cyl(0, 0.35, 0, r + 0.6, 0.35, MB, PALE, { seg: 24 });
        for (let i = 0; i < 10; i++) a.column(Math.sin(i * 0.6283) * r, 0.7, Math.cos(i * 0.6283) * r, 5, 0.3, PALE);
        a.cyl(0, 0.7, 0, r - 1.5, 5, MB, tint, { seg: 18 }); a.cyl(0, 5.7, 0, r + 0.5, 0.55, MB, PALE, { seg: 24 }); a.dome(0, 6.25, 0, r + 0.2, r * 0.6, MB, SEAGREEN, { seg: 24 }); a.dome(0, 6.25 + r * 0.6, 0, 0.35, 0.35, null, 0x9ff8f0, { glow: 1 }); });
        ctx.solid(q[0], q[1], 2 * r - 3, 2 * r - 3, 5.7); };
    naos('treasury', 20, 6.4, 8.2, 4.6, TEAL); naos('shrineS', 160, 5.6, 7.4, 4.2, 0xb8d8c8); naos('shrineSW', 200, 5.6, 7.4, 4.2, TEAL); naos('house290', 292, 6.4, 7.6, 4.0, 0xb8c8d8);
    tholos('tholosE', 110, 4.2, TEAL); tholos('tholosW', 250, 4.2, 0xb8d8c8);
    /* an exedra (a curved stone bench with a back) north of the Agora's west side */
    { const q = ring(340, 15.75); look('exedra', q[0], q[1], 160, a => { a.cyl(0, 0, 0, 4.6, 1.9, MB, TEAL, { ri: 4.1, arc: 180, a0: 90, seg: 18 }); a.cyl(0, 0, 0, 4.1, 0.55, MB, PALE, { ri: 3.3, arc: 180, a0: 90, seg: 18 }); a.stump(0, 0, -0.4, 1.1, 0.5, PALE); }); }
    /* the Agora's middle: a round stepped plinth (the marble dolphins on it are props) */
    look('nexus', gx(42), gz(30), 0, a => { a.cyl(0, 0, 0, 3.1, 0.4, MB, PALE, { seg: 24 }); a.cyl(0, 0.4, 0, 2.3, 0.4, MB, TEAL, { seg: 24 }); a.cyl(0, 0.8, 0, 1.2, 1.5, MB, PALE, { seg: 16 }); a.cyl(0, 2.3, 0, 1.5, 0.25, MB, TEAL, { seg: 16 }); });
    /* the south propylon: the gate onto the Agora at the top of the Drowned Road */
    look('propylon', gx(42), gz(39.5), 0, a => { for (const s of [-1, 1]) { a.box(s * 8.2, 0, 0, 2.2, 7.5, 2.6, MB, TEAL); a.column(s * 5.6, 0, 1.2, 7.5, 0.5, PALE); a.column(s * 5.6, 0, -1.2, 7.5, 0.5, PALE); }
        a.box(0, 7.5, 0, 19, 1.1, 3.4, MB, PALE); a.roof('gable', 0, 8.6, 0, 19.2, 2.2, 3.8, MB, TEAL, { keyEnd: MB }); });
    /* the temple's acroteria: a lit finial on the pediment's peak and at its two corners */
    look('acroteria', gx(42), gz(22), 0, a => { a.dome(0, 11.6, 6.6, 0.45, 0.6, null, 0xbff8f0, { glow: 1 }); a.box(-10.4, 9, 6.6, 0.5, 1.1, 0.5, MB, PALE); a.box(10.4, 9, 6.6, 0.5, 1.1, 0.5, MB, PALE); });
};

exports.dress = ctx => {
    const { P, dec, swim, scatter } = ctx;
    /* THE AGORA: the four crystal pylons round its middle (lit), the statues at the temple's steps, clams and coral at the stoas' feet */
    P('crystal_cluster', 39, 27, { h: 4.5 }); P('crystal_cluster', 44, 27, { h: 4.5 }); P('crystal_cluster', 39, 32, { h: 4.5 }); P('crystal_cluster', 44, 32, { h: 4.5 });
    P('angel_statue', 38, 24, { face: 180 }); P('angel_statue', 45, 24, { face: 180 });
    /* pass 1: the marble dolphins on the Agora's plinth (the ocean pack's dolphin cast in marble, held still), lions at the steps' foot */
    ctx.props.push({ key: 'ocean_dolphin', x: ctx.gx(42) - 0.5, z: ctx.gz(30), y: 1.2, face: 200, statue: 0xdfe8e8 }, { key: 'ocean_dolphin', x: ctx.gx(42) + 0.5, z: ctx.gz(30), y: 1.6, face: 20, statue: 0xdfe8e8 });
    P('lion_statue', 39, 25, { face: 180 }); P('lion_statue', 44, 25, { face: 180 });
    [[37, 26], [37, 33], [46, 26], [46, 33]].forEach(q => dec('giant_clam', q[0], q[1]));
    [[36, 28, 'ocean_coral'], [36, 31, 'ocean_coral_5'], [47, 28, 'ocean_coral_5'], [47, 31, 'ocean_coral']].forEach(q => dec(q[2], q[0], q[1], { h: 2.6 }));
    /* THE PALACE: the old dome on its podium, the throne before it, crystals at its corners */
    P('temple_dome', 30, 18, { face: 180 }); P('royal_throne', 30, 19, { face: 180 }); P('crystal_cluster', 27, 19); P('crystal_cluster', 32, 16);
    /* THE STATUES (P02-03): a row round the inner ring's south-west */
    [[26, 36], [27, 39], [29, 42], [31, 44], [34, 45]].forEach((q, i) => P('angel_statue', q[0], q[1], { face: 45 + i * 12 }));
    /* THE OBELISKS (P04-03): two obelisks and the two pylons */
    P('obelisk', 55, 40); P('obelisk', 51, 44); P('meshy_tesla_coil', 57, 37); P('meshy_tesla_coil', 48, 45);
    /* the causeways' lamps */
    P('crystal_cluster', 39, 16); P('crystal_cluster', 44, 43);
    /* the canal: coral, weed and a chest on its bed */
    scatter('ocean_coral_3', 10, 42, 30, 12.6, 301, { r0: 37 }); scatter('ocean_seaweed_2', 18, 42, 30, 13, 302, { r0: 38 }); scatter('ocean_coral_6', 8, 42, 30, 13, 303, { r0: 38 });
    dec('sea_chest', 33, 30 - 9); dec('sea_chest', 52, 39);
    /* the life: schools in the canal, a manta and two dolphins high over the Agora, turtles, lantern jellies over the stoas */
    [[31, 24], [53, 24], [31, 36], [53, 37], [42, 18]].forEach(q => dec('fish_school', q[0], q[1]));
    swim('ocean_manta', 42, 30, 13); swim('ocean_dolphin', 36, 22, 11); swim('ocean_dolphin', 49, 37, 12); swim('ocean_turtle', 30, 30, 3); swim('ocean_turtle', 54, 28, 4);
    [[36, 26, 7], [36, 30, 8], [36, 34, 7], [47, 26, 7], [47, 30, 8], [47, 34, 7]].forEach((q, i) => swim(i % 3 === 1 ? 'ocean_moon_jelly_pulsing' : 'ocean_bioluminescent_jelly', q[0], q[1], q[2]));
    swim('ocean_clownfish', 37, 27, 1.2); swim('ocean_dory', 46, 32, 1.4); swim('ocean_fish_2', 40, 25, 2); swim('ocean_stingray', 50, 30, 1);
    exports.dress3(ctx);
};

/* ══ PASS 3, THE DRESSING + THE AIR (2026-11-16) ══ */
exports.dress3 = ctx => {
    const { P, dec, swim, scatter, look, gx, gz, MB } = ctx, PALE2 = 0xdfeeee;
    /* the Agora: urns and amphorae at the stoas' benches, busts on the stoas' ends, a well, shells on the temple's steps, weed at the walls' feet */
    [[35, 26], [35, 29], [35, 33], [48, 27], [48, 31], [48, 34]].forEach((q, i) => dec(i % 2 ? 'stone_urn' : 'greek_amphora', q[0], q[1]));
    P('marble_bust', 36, 25); P('marble_bust', 47, 25); P('marble_bust', 36, 35); P('marble_bust', 47, 35); P('ancient_well', 45, 36);
    dec('ocean_starfish', 40, 24); dec('ocean_conch', 43, 25); dec('ocean_sand_dollar_2', 41, 26); dec('ocean_starfish', 44, 28);
    scatter('ocean_seaweed', 14, 42, 30, 10, 311, { r0: 26 }); scatter('ocean_seaweed_2', 10, 42, 30, 10, 312, { r0: 24 });
    /* the canal: anemones glowing on its bed, kelp strands rising past the causeways, clams */
    scatter('anemone', 36, 42, 30, 13.3, 313, { r0: 37.5 }); scatter('kelp', 26, 42, 30, 13.2, 314, { r0: 38 }); scatter('giant_clam', 7, 42, 30, 13, 315, { r0: 38 });
    /* the inner ring: Justice before the Treasury and its spilled gold, heroes by the shrines, urns at every small temple's door, a second lintel's drums */
    P('lady_justice', 46, 16, { face: 180 }); dec('sea_chest', 49, 16); dec('psx_gold_bar_pcs_1', 48, 17); dec('greek_amphora', 45, 14);
    P('hero_statue_landing', 49, 43, { face: 0 }); P('hero_statue_crossed', 35, 43, { face: 0 });
    [[58, 33], [58, 37], [26, 33], [26, 37], [38, 46], [45, 46], [25, 25], [38, 14]].forEach((q, i) => dec(i % 3 ? 'stone_urn' : 'greek_amphora', q[0], q[1]));
    look('drums', gx(42), gz(30), 0, a => { [[50, -44, 0.5, 0.9], [53, -41, 0.5, 0.6], [56, -30, 0.5, 1.1], [-52, 40, 0.45, 0.7], [-48, 46, 0.45, 1.0], [-58, -8, 0.5, 0.8], [58, 8, 0.5, 0.5], [22, 50, 0.45, 0.9], [-26, 26, 0.4, 0.6], [27, -24, 0.4, 0.8]].forEach(q => a.stump(q[0], 0, q[1], q[3], q[2], PALE2)); });
    /* more life: schools over the ring, a shark high over the dome, a ray, small fish in the stoas, jellies up the temple's flanks */
    [[28, 28], [56, 32], [42, 44], [35, 17], [50, 43]].forEach(q => dec('fish_school', q[0], q[1]));
    swim('ocean_shark', 42, 22, 22); swim('ocean_stingray', 33, 31, 1); swim('ocean_fish', 36, 29, 2.5); swim('ocean_fish_3', 47, 29, 2.5); swim('ocean_brown_fish', 30, 22, 2); swim('ocean_tuna', 55, 22, 9);
    [[37, 21, 9], [46, 21, 10], [39, 19, 14], [44, 19, 15], [42, 17, 18]].forEach((q, i) => swim(['ocean_bioluminescent_jelly', 'ocean_moon_jelly_pulsing', 'ocean_box_jelly'][i % 3], q[0], q[1], q[2]));
    swim('ocean_octopus', 53, 20, 0.6); swim('ocean_eel', 31, 38, 0.8); dec('ocean_crab', 39, 36); dec('ocean_lobster', 46, 24);
};
/* the air: pale drifting motes over the island and the ring, a glow of plankton round the dome */
exports.airZones = ctx => [
    { sx0: 24, sy0: 12, sx1: 60, sy1: 48, kind: 'motes', color: 0xbfeff0, n: 260 },
    { sx0: 36, sy0: 16, sx1: 48, sy1: 26, kind: 'fireflies', color: 0x7ff8e0, n: 70 },
];

exports.people = ctx => {
    const { native, sayOf, O_ABYSS } = ctx;
    native('atlantean', 40, 29, 180, sayOf(O_ABYSS, 'atlantean', 0));     // "The road goes up to the temple."
    native('mermaid', 45, 33, 300); native('atlantean', 31, 21, 135); native('starfish', 37, 35, 60);
    /* pass 3: more people (mondo 11-16: more NPCs, none on a road) */
    native('atlantean', 37, 30, 90); native('mermaid', 46, 27, 240); native('siren', 52, 19, 200); native('atlantean', 55, 35, 280); native('starfish', 29, 38, 30); native('mermaid', 33, 44, 10); native('atlantean', 47, 16, 170);
    /* the deep sea diver (11-19, new race): she works the ring city */
    native('deep sea diver', 36, 34, 120); native('deep sea diver', 50, 24, 250);
};

/* ── THE TEMPLE OF THE DEEP, the dry room (18 x 18 squares, the door south, the dais north, the Oracle in its pool) ── */
exports.inside = ctx => {
    const { g, m, feat, P, put, native, sayOf, O_TEMPLE, shaft, look, MB } = ctx;
    feat({ k: 'plateau', x: 0, z: g(3), w: 28, d: 14, h: 3.5, edge: 0.2 });                                   // THE DAIS
    feat({ k: 'ramp', x0: 0, z0: g(9), x1: 0, z1: g(5), w: 7, h0: 0, h1: 3.5, stairs: true, edge: 0.4 });     // its stair (four squares long, two wide: the old room's)
    feat({ k: 'pool', x: 0, z: g(13), r: 8.75, y: -0.3, depth: 0.7 });                                        // THE ORACLE POOL (waded)
    feat({ k: 'plateau', x: 0, z: g(13), r: 3.5, h: 0.9, edge: 0.3 });                                        // THE ORACLE's step (12-28: the 8.4 m stump that stood here is the pearl clam now)
    put('pearl_clam', 0, g(13), { y: 0.9, h: 4.6, face: 180, sunk: true });
    put('royal_throne', 0, g(2) + 0.5, { face: 0 });
    put('brazier', -10.5, g(5) - 1.75); put('brazier', 10.5, g(5) - 1.75);
    [[4, 10], [13, 10], [4, 15], [13, 15]].forEach(q => P('brazier', q[0], q[1]));
    [[2, 2], [15, 2], [2, 6], [15, 6]].forEach(q => P('greek_column', q[0], q[1]));
    [[2, 10], [15, 10], [2, 15], [15, 15]].forEach(q => P('greek_column', q[0], q[1], { h: 5.5 }));
    P('angel_statue', 4, 6, { face: 180 }); P('angel_statue', 13, 6, { face: 180 });
    P('crystal_cluster', 1, 8); P('crystal_cluster', 16, 8);
    put('stained_glass', 0, 0, { wall: 'w', z: -14 }); put('stained_glass', 0, 0, { wall: 'w', z: 14 }); put('stained_glass', 0, 0, { wall: 'e', z: -14 }); put('stained_glass', 0, 0, { wall: 'e', z: 14 });
    put('holy_tapestry', 0, 0, { wall: 'n', x: 0 });
    put('sea_chest', -12, g(2), { face: 30 }); put('skull_pile', 12.5, g(2));
    put('paper_sheet', 3.75, g(3), { y: 3.51, face: 140 });                                                   // the oracle's last answer, on the dais
    put('ocean_clownfish', 0, g(13), { y: -0.85, hover: 0.5, swim: { r: 5.6, v: 0.6, bob: 0.05 } }); put('ocean_dory', 0, g(13), { y: -0.85, hover: 0.5, swim: { r: 7, v: 0.7, bob: 0.05, dir: -1 } });
    put('ocean_fish_3', 0, g(13), { y: -0.85, hover: 0.5, swim: { r: 4.6, v: 0.5, bob: 0.05 } });
    put('ocean_conch', -9.6, g(13) + 2, { face: 40 }); put('ocean_starfish', 9.4, g(13) - 3); put('ocean_sand_dollar_2', 8, g(13) + 5.6);
    native('atlantean', 7, 7, 150, sayOf(O_TEMPLE, 'atlantean', 0)); native('mermaid', 5, 14, 60, sayOf(O_TEMPLE, 'mermaid', 0));
    /* ══ PASS 2, THE INSIDE (2026-11-16): the hall reads as a rotunda under the dome: a ring of twelve columns and its beam, the false dome
       with a lit eye, pilasters and a gilt band round the walls, the pool's kerb and tiled walk, the throne's canopy, the three doors' surrounds ══ */
    const GOLD = 'gold', TILE = 'urban:TileMarble1a', T2 = 0x9fd8d0, PL = 0xdfeeee, DK = 0x6f8f98;
    look('rotunda', 0, 0, 0, a => {
        for (let i = 0; i < 12; i++) { const t = (i + 0.5) * Math.PI / 6; a.column(Math.sin(t) * 24.5, 0, Math.cos(t) * 24.5, 9.4, 0.62, PL); }
        a.cyl(0, 9.4, 0, 25.3, 0.9, MB, PL, { ri: 23.7, seg: 48 }); a.cyl(0, 10.3, 0, 25.1, 0.25, GOLD, null, { ri: 23.9, seg: 48, glow: 0.35 });
        a.dome(0, 10.5, 0, 23.8, 3.3, MB, 0x4fa898, { seg: 48, ds: true, glow: 0.2 }); a.cyl(0, 13.5, 0, 3.2, 0.2, null, 0xcffff6, { seg: 24, glow: 1 });
    });
    look('walls', 0, 0, 0, a => {
        for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const v = -28 + i * 7; if (Math.abs(v) < 1) continue;
            a.box(s * 31.1, 0, v, 0.7, 12.4, 1.3, MB, PL); a.box(v, 0, s * 31.1, 1.3, 12.4, 0.7, MB, PL); }
        for (const s of [-1, 1]) { a.box(s * 31.25, 10.6, 0, 0.3, 0.5, 62.6, GOLD, null, { glow: 0.3 }); a.box(0, 10.6, s * 31.25, 62.6, 0.5, 0.3, GOLD, null, { glow: 0.3 }); }
        /* the three doors' surrounds: the vault door south, the bay's bulkhead east, the drowned stair's hanging west */
        a.box(-3.2, 0, 30.9, 1.1, 6.4, 1.2, MB, DK); a.box(3.2, 0, 30.9, 1.1, 6.4, 1.2, MB, DK); a.box(0, 6.4, 30.9, 7.6, 1.0, 1.2, MB, DK); a.roof('gable', 0, 7.4, 30.9, 7.8, 1.5, 1.4, MB, T2, { keyEnd: MB });
        a.box(30.9, 0, -2.6, 1.2, 4.6, 0.9, MB, DK); a.box(30.9, 0, 2.6, 1.2, 4.6, 0.9, MB, DK); a.box(30.9, 4.6, 0, 1.2, 0.8, 6.1, MB, DK);
        a.box(-30.9, 0, -2.2, 1.2, 4.2, 0.8, MB, DK); a.box(-30.9, 0, 2.2, 1.2, 4.2, 0.8, MB, DK); a.box(-30.9, 4.2, 0, 1.2, 0.7, 5.2, MB, DK); a.box(-31.2, 0.2, 0, 0.08, 4.0, 3.6, null, 0x2a5f6a, { glow: 0.15 });
    });
    look('pool', 0, g(13), 0, a => { a.cyl(0, 0, 0, 9.5, 0.45, MB, PL, { ri: 8.75, seg: 40 }); a.cyl(0, 0, 0, 12.2, 0.04, TILE, 0x9fd0cc, { ri: 9.5, seg: 40, uv: 1.75 }); });
    /* the dais: its front balustrade, the throne's canopy (four columns, a beam, a small pediment), the tiled field under it */
    look('dais', 0, g(3), 0, a => {
        for (const s of [-1, 1]) { a.box(s * 8.75, 3.5, 6.75, 10.4, 0.9, 0.35, MB, PL); for (let k = 0; k < 6; k++) a.cyl(s * (4.2 + k * 1.8), 3.5, 6.75, 0.14, 0.9, MB, T2); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) a.column(sx * 3.1, 3.5, -2.4 + sz * 2.2, 5.6, 0.34, PL);
        a.box(0, 9.1, -2.4, 7.4, 0.5, 5.6, MB, PL); a.roof('gable', 0, 9.6, -2.4, 5.8, 1.4, 7.6, MB, T2, { ry: 90, keyEnd: MB }); a.box(0, 9.3, 0.45, 2.2, 0.5, 0.12, GOLD, null, { glow: 0.5 });
        a.quad(0, 3.53, -1, 12, 9, TILE, 0x8fc8c4, { flat: true, uv: 1.75 });
    });
    /* what stands in it */
    put('stone_altar', 0, g(5) - 3.2, { y: 3.5 }); put('holy_carpet', 0, g(3) + 3.4, { y: 3.52, face: 0 });   // on the dais, before the altar
    put('lion_statue', -5.25, g(9) + 1.75, { face: 180 }); put('lion_statue', 5.25, g(9) + 1.75, { face: 180 });
    [[-29.4, -21], [-29.4, -7], [-29.4, 7], [-29.4, 21], [29.4, -21], [29.4, -7], [29.4, 7], [29.4, 21]].forEach((q, i) => { put(i % 2 ? 'marble_bust' : 'stone_urn', q[0], q[1], { face: q[0] < 0 ? 90 : 270 }); });
    [[-12.25, g(2)], [12.25, g(2) + 3.5], [-13, g(4)]].forEach((q, i) => put(i === 1 ? 'stone_urn' : 'greek_amphora', q[0], q[1], { y: 3.5 }));
    put('greek_amphora', -22.5, 27, {}); put('greek_amphora', -24, 25.6, { face: 70 }); put('stone_urn', 22.75, 27, {}); put('psx_gold_bar_pcs_1', 11.4, g(2) + 1, { y: 3.5 });
    put('scba_rack', 29.6, -6.2, { face: 270 }); put('wetsuit_rail', 29.4, 6.4, { face: 270 });                 // by the bay's bulkhead: you land here dry
    put('ocean_starfish', -7.2, g(13) + 7.4, {}); put('ocean_conch', 6.5, g(13) + 8.2, { face: 200 });
    /* ══ THE BARE INSIDES PASS (2026-12-28): the floor is laid in rings of mosaic, every bay of the wall is a fresco under a small arch, teal light climbs
       the walls from the floor, the oracle's pearl lights the pool pink ══ */
    { const lamp = (x, y, z, color, intensity, dist) => put('lamp_light', x, z, { y, sunk: true, noBlock: true, light: { color, intensity, dist, y: 0 } }), Z = g(13);
      const ring = (r0, r1, key, tint, uv, y) => a => { const n = 48, path = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; path.push([Math.round(Math.cos(t) * r0 * 100) / 100, Math.round(Math.sin(t) * r0 * 100) / 100, Math.round(Math.cos(t) * 100) / 100, Math.round(Math.sin(t) * 100) / 100]); } a.P.push({ s: 'sweep', p: [0, 0, 0], closed: true, ds: true, path, prof: [[0, y], [r1 - r0, y]], key, tint, uv }); };
      look('mosaic', 0, Z, 0, a => { ring(12.2, 13, 'hz_floor_12', 0x7090c0, 1.75, 0.045)(a); ring(13, 15.2, 'hz_floor_11', 0xffc8b0, 3.5, 0.045)(a); ring(15.2, 15.7, 'hz_floor_12', 0x7090c0, 1.75, 0.045)(a); ring(15.7, 23, 'hz_floor_11', 0x9ce0d8, 5.25, 0.03)(a); });
      look('floor', 0, 0, 0, a => { [[0, -13, 62, 9], [-24, 11, 14.5, 41], [24, 11, 14.5, 41]].forEach(q => a.quad(q[0], 0.02, q[1], q[2], q[3], 'hz_floor_11', 0x9ce0d8, { flat: true, uv: 5.25, glow: 0.05 }));
        [[0, 0.2, 7, 3.4]].forEach(q => a.quad(q[0], 0.03, q[1], q[2], q[3], 'hz_floor_11', 0xffc8b0, { flat: true, uv: 3.5 })); });
      const bays = []; for (let i = 0; i < 8; i++) { const v = -24.5 + i * 7; bays.push([-31.35, v, 90], [31.35, v, 270]); if (Math.abs(v) > 6 || true) bays.push([v, -31.35, 0], [v, 31.35, 180]); }
      const free = bays.filter(([x, z]) => !(Math.abs(x) > 31 && Math.abs(z) < 4.5) && !(z > 31 && Math.abs(x) < 7.5) && !(z < -31 && Math.abs(x) < 4));
      free.forEach(([x, z, f], i) => { const nx = x < -31 ? 1 : x > 31 ? -1 : 0, nz = z < -31 ? 1 : z > 31 ? -1 : 0, ry = nx ? (nx > 0 ? -90 : 90) : (nz > 0 ? 0 : 180);
        look('bay' + i, x + nx * 0.12, z + nz * 0.12, 0, a => { const T = [0xffffff, 0xffd8c8, 0xc8f0ff][i % 3]; a.P.push({ s: 'quad', p: [nx * 0.02, 1.2, nz * 0.02], size: [5.2, 8.4], ry, key: 'hz_stone_06', tint: T, uv: 5.2, gain: 1.5, glow: 0.16 }, { s: 'archw', p: [nx * 0.18, 0.9, nz * 0.18], size: [5.7, 9.4, 0.3], hole: [4.4, 5.9, 0], rise: 2.2, seg: 10, ry, key: MB, tint: PL, uv: 5 }, { s: 'box', p: [nx * 0.3, 0.9, nz * 0.3], size: nx ? [0.7, 0.35, 5.7] : [5.7, 0.35, 0.7], key: MB, tint: PL, uv: 5 }); });
        lamp(x + nx * 1.7, 1.0, z + nz * 1.7, i % 3 === 1 ? 0xff60c0 : 0x30f0e0, 2.6, 13); });
      lamp(0, 2.9, Z + 5.5, 0xff70c8, 1.5, 18); lamp(0, 3.0, Z - 4.5, 0xff70c8, 1.3, 14); lamp(0, 3.6, Z + 1.6, 0xff90d0, 0.35, 5); [-1, 1].forEach(s => { lamp(s * 6, 0.7, Z, 0x40d8ff, 1.4, 13); lamp(s * 10.5, 5, g(5) - 1.75, 0xffa050, 1.6, 12); }); lamp(0, 7.6, g(3), 0xffb070, 1.8, 13); lamp(0, 11.6, 0, 0x60ffe0, 1.6, 26); }
    native('starfish', 12, 13, 250);
    [[-27, -14, 90], [-27, 14, 90], [27, -14, 270], [27, 14, 270]].forEach(q => shaft({ x: q[0], z: q[1], top: 11, h: 12, w: 2.8, tilt: 34, dir: q[2], color: 0xbfe8e0, intensity: 0.3 }));
};
