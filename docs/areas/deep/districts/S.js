/* THE DEEP, district S · THE SEA FLOOR (9 plots: the west column P00-00 .. P00-04 and the four corners of the city's square) — first build by the
   Deep zone thread (2026-11-16). What the old Abyss scattered over its floor, each on a plot of its own: the Kelp Forest, the Wreck (the Dutchman
   below, her hatch = the tool's link), the open Sea Floor, the Upwelling (the tool's link, under the Triangle's Maelstrom), the Reef Wall, the
   Station and its bathyscaphe, the Spire, the Dunes, the Drowned Circle.
   Read by bake-deep.js (its header lists the stages and the ctx helpers). Squares are the room's.
   STANDS TODAY + NOT YET: docs/notes/areas-complexes.md "THE DEEP ON PLOTS". */
'use strict';
exports.build = ctx => {
    const { gx, gz, cx, cz, look, feat, MB, scatter } = ctx;
    /* (2026-12-24, ATLANTIS + THE DEEP, REBUILT: the Station on its legs, the tall kelp, the Spire's rock and the Reef Wall's coral are docs/areas/deep/open-floor.js's) */
    /* the open floor: rocks and weed */
    scatter('ocean_rock_3', 4, 6, 30, 6, 51); scatter('ocean_rock_4', 4, 17, 52, 6, 52); scatter('ocean_rock', 5, 66, 8, 5, 53); scatter('ocean_seaweed_2', 12, 6, 30, 6, 54); scatter('ocean_rock_2', 5, 66, 52, 6, 55);
};
exports.dress = ctx => {
    const { P, dec, swim } = ctx;
    P('submarine', 20, 4, { face: 90 });                                                         // THE BATHYSCAPHE, moored off the station (first: its lamp keeps under the light cap)
    /* THE WRECK (P00-01): the Dutchman below, on her side; her gear spilled round her */
    P('ship_wreck', 5, 17, { face: 350 }); P('ship_anchor', 9, 15, { face: 60 }); P('ship_cannon', 3, 20, { face: 200 }); P('ship_cannon', 8, 21, { face: 130 }); dec('sea_chest', 6, 20); dec('sea_chest', 10, 19); dec('skull_pile', 4, 14); P('ship_wheel', 2, 16, { face: 80 }); dec('ships_bell', 9, 20);
    swim('ocean_shark', 5, 17, 7); swim('ocean_hammerhead', 9, 22, 5);
    /* THE KELP FOREST: the humpback over it, small fish in it */
    swim('ocean_humpback', 8, 8, 12); swim('ocean_fish', 4, 5, 1); swim('ocean_fish_3', 8, 9, 1.5); swim('ocean_clownfish', 5, 9, 1); swim('ocean_turtle', 9, 4, 3);
    /* THE SEA FLOOR (P00-02): the road's lamps, schools, a ray */
    P('crystal_cluster', 3, 28); P('crystal_cluster', 9, 31); dec('fish_school', 5, 26); dec('fish_school', 8, 33); swim('ocean_stingray', 6, 32, 1); swim('ocean_manta', 5, 27, 8); swim('ocean_dolphin', 9, 34, 10);
    dec('ocean_starfish', 2, 31); dec('ocean_conch', 10, 27); dec('ocean_crab', 4, 33); dec('ocean_lobster', 7, 25);
    /* THE UPWELLING (P00-03): the jelly bloom up the way down from the Triangle */
    [[5, 41, 4], [7, 43, 7], [6, 40, 10], [4, 43, 13], [8, 41, 16], [5, 44, 19], [7, 40, 22], [6, 43, 25]].forEach((q, i) => swim(['ocean_bioluminescent_jelly', 'ocean_moon_jelly_pulsing', 'ocean_box_jelly', 'ocean_moon_jelly'][i % 4], q[0], q[1], q[2]));
    P('sea_buoy', 3, 39); dec('giant_clam', 9, 45);
    /* THE REEF WALL: clownfish, an eel, an octopus */
    swim('ocean_clownfish', 5, 55, 3); swim('ocean_dory', 12, 56, 3.5); swim('ocean_eel', 16, 54, 2.5); swim('ocean_octopus', 8, 57, 3); swim('ocean_fish_2', 3, 54, 4); dec('fish_school', 10, 52);
    /* THE SPIRE (P05-00): a tuna round it */
    swim('ocean_tuna', 66, 6, 9); swim('ocean_shark', 64, 9, 6); dec('ocean_starfish', 65, 8);
    /* THE DUNES (P01-04): crabs, a lobster, shells */
    dec('ocean_crab', 15, 50); dec('ocean_crab', 20, 56); dec('ocean_lobster', 17, 58); dec('ocean_conch', 22, 51); dec('ocean_sand_dollar_2', 14, 55); swim('ocean_stingray', 18, 53, 0.8);
    /* THE DROWNED CIRCLE (P05-04): eight stones on the mound, an octopus among them */
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P(i % 4 === 0 ? 'sarsen' : 'menhir', Math.round(65.5 + 2.8 * Math.cos(a)), Math.round(54.5 + 2.6 * Math.sin(a)), { face: Math.round(i * 45) }); }
    swim('ocean_octopus', 66, 55, 0.5); swim('ocean_squid', 68, 51, 5);
};
exports.people = ctx => { const { native, sayOf, O_ABYSS } = ctx;
    native('atlantean', 18, 7, 200, sayOf(O_ABYSS, 'atlantean', 1));                             // "The bathyscaphe is Records'."
    native('sharkman', 11, 17, 250); native('jellyfish', 9, 40, 300); native('deep sea fish', 3, 44, 40); native('mermaid', 12, 53, 0); native('pirate', 7, 14, 160); };
