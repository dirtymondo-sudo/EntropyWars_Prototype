/* ANTARCTICA, DISTRICT O · THE ADMIRAL'S TUNNEL (plan 3, 2026-12-01: the west column of rows 3 and 4) — the old way down under the crust.
   PLOTS: The Admiral's Tunnel (P00-03: the tunnel mouth on the west wall; since plan 3 its timber gallery runs east under the station and comes
   out on THE LEDGE inside the South Hole, not a dead end any more) · The Fuel Drums (P00-04: "it starts behind the fuel drums on the station's west side").
   THE POLAR OPENING and THE EAST BERM left this district in plan 3: their plots became the Station's huts and weather field (district S), and the
   way down is THE SOUTH HOLE in the Station's middle (S.js `hole`, link hollow_byrd from its lift cage). Notes: areas-complexes.md "ANTARCTICA, THE SOUTH HOLE". */
'use strict';
exports.pieces = ctx => {
    const { look, gx, WD2 } = ctx;
    /* the tunnel's portal: three timber sets, each lower than the last, at the cut in the west ridge */
    look('tunnel', gx(5), gx(45), 270, a => { [0, 1.6, 3.2].forEach((z, i) => { const h = 3.6 - i * 0.3; a.box(-3.3, 0, -z, 0.35, h, 0.35, WD2, 0x5a4630); a.box(3.3, 0, -z, 0.35, h, 0.35, WD2, 0x5a4630); a.box(0, h, -z, 7.4, 0.35, 0.4, WD2, 0x5a4630); }); });
};
exports.dress = ctx => {
    const { P, dec, native, sayOf } = ctx;
    /* The Fuel Drums */
    for (let i = 0; i < 14; i++) { const x = 4 + (i % 5), y = 50 + Math.floor(i / 5); (i % 3 ? P : dec)('psx_metal_barrel_mp_' + (i % 4), x, y); }
    P('wrapped_pallet', 9, 51); P('wrapped_pallet', 9, 53); dec('psx_jerrycan_1', 8, 54); dec('psx_jerrycan_1_1', 6, 53); P('flood_mast', 3, 49); P('hand_truck', 9, 55);
    /* The Admiral's Tunnel */
    P('signpost', 5, 43); dec('psx_metal_barrel_mp_2', 2, 44); dec('psx_wooden_crate_2', 6, 38); P('railway_lantern', 2, 39);
    native('men in black', 2, 46, 90, sayOf('men in black', 1));
    /* The Polar Opening + The East Berm: PLAN 3 (12-01) gave both plots to the Station (the huts, the weather field) and the way down to the South Hole;
       their warning tapes, the steam, the trefoil, the dosimeter, the mast, the flood mast and the watchers' tent went with it (S.js THE SOUTH HOLE) */
};
