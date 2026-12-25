/* THE ESTATE, THE PLACEMENT POLISH (2026-12-25; mondo: "it could use some polish with the specific placement of stuff").
   The last pass over the Estate's big room (site_prebuilt_skinwalker_ow_lake), in the ROOM's own metres: what still stood on, in or through something else after the districts,
   the height plan and the crop beds have set everything down is moved by hand, one row a piece. bake-route.js runs it (docs/areas/routes/R7.json `polish`) after THE CROP BEDS and
   before THE EDGE STOPPERS, so the corn's edge closes round the new places. Notes: areas-complexes.md "THE ESTATE, THE PLACEMENT POLISH".
     move : [key, x, z,  to x, to z,  face?, more?]   the piece of that key nearest x, z (within 1 m; none = the bake stops, so a row never goes stale unseen). `more` = other fields.
     people: the same for a native (its race).   rails: [x0, z0, x1, z1,  to x0, z0, x1, z1].   looks: [id, dx, dz] shifts a drawn piece.
     add  : new rows, only pieces the bake had dropped for want of room and dressing for ground the approved plan names (the Ridge's lone tree and fence line).
   Nothing is taken out here except a `corn_row` with walked ground on both sides (a curtain of corn across a walk). */
'use strict';
const move = [
    /* ── THE WOODS GATE ── */
    ['hw_fence', -71.75, -365.75, -74.4, -371, 0],                   // the lone panel closes the rail's gap beside the gate
    ['rabbit', -71.4, -365.4, -73.6, -362.4],
    ['meshy_burlap_sack', -89.6, -354.9, -88.1, -354.0],
    ['stump', -72.1, -351.4, -76.0, -350.6],
    ['caterpillar', -71.75, -355.25, -76.4, -356.6, null, { span: 0.3 }],   // it was two metres long
    ['hw_straw', -67, -337.4, -69.1, -337.4],                         // off the middle of County Lane
    /* ── THE SCARECROW'S RISE: the scarecrow stands on top (the approved plan's landmark), the verge's bench and fence are the lookout ── */
    ['hw_scarecrow', -40.25, -313.25, -40.25, -327.25, 0],
    ['crow', -40.25, -313.25, -40.25, -327.25, null, { y: 5.25 + 2.2 }],
    ['hw_pumpkin', -40.06, -313.33, -38.9, -326.2], ['hw_pumpkin_4', -36.21, -314.16, -41.5, -325.9], ['hw_pumpkin_2', -45.85, -316.64, -47.6, -313.4], ['hw_straw', -37.1, -313.6, -36.1, -308.9],
    ['city_bench', -57.75, -323.75, -43.9, -329.6, 0],
    ['hw_fence', -43.75, -330.75, -44.6, -331.9, 0], ['hw_fence', -57.75, -327.25, -42.95, -331.9, 0], ['hw_fence', -57.75, -327.25, -41.3, -331.9, 0],
    ['lantern_post', -54.25, -322, -54.25, -324.9],                   // it stood in the middle of the Farm Track
    ['hw_tree_2', -68.25, -320.25, -70.7, -315.8],                    // and the tree in the crossing
    /* ── THE TALL CORN ── */
    ['hw_straw', -87.01, -309.54, -92.4, -309.6], ['hw_straw', -86.45, -306.6, -97.6, -309.9], ['crow', -96.25, -302.75, -94.3, -301.8],
    /* ── THE CIRCLES + THE CAMP ── */
    ['item_police_barricade', -85.75, -267.4, -88.5, -268.9],       // the camp's roadblock stood across the only way in: pulled half open
    /* ── THE FARM TRACK: round the truck ── */
    ['psx_metal_barrel_mp_2', -82.25, -243.6, -84.1, -242.0], ['traffic_cone', -82.25, -243.25, -84.3, -245.1], ['tool_chest', -75.6, -246.9, -79.4, -240.5], ['hw_straw_2', -84.17, -249.92, -79.2, -251.0],
    ['psx_wooden_crate_6', -73.99, -250.07, -75.6, -249.1], ['psxg_rock_4', -68.25, -231.49, -69.4, -229.6], ['lantern_post', -68.25, -231.5, -69.3, -231.5], ['psxg_rock_2', -83.51, -215.04, -82.0, -216.0],
    ['psxg_dead_bush_1', -42.49, -176.86, -44.6, -175.9], ['hw_pumpkin', -71.75, -181.51, -70.6, -182.7], ['psx_jerrycan_1', -85.15, -175.49, -86.8, -177.4], ['hw_straw_2', -68.25, -175.49, -68.9, -173.6],
    /* ── THE ROWS: the bench looks at the lane; the tractor ploughs the south strip, the plough behind it ── */
    ['city_bench', -68.25, -201.25, -69.0, -201.25, 90], ['hw_pumpkin', -68.6, -200.55, -69.3, -199.6], ['hw_candles', -67.9, -193.9, -67.2, -192.8],
    ['hw_straw_2', -46.9, -190.7, -46.2, -192.0, 90], ['hw_straw', -47, -190.75, -47.7, -190.0, 10], ['hw_pumpkin_2', -46.9, -191.1, -48.4, -191.5],
    ['tractor', -89.2, -194.25, -88.6, -190.75, 0], ['plough', -96.25, -197.4, -92.4, -190.75, 0], ['crow', -90.1, -190.7, -95.2, -191.3], ['hw_pumpkin', -89.8, -189.5, -83.6, -190.2],
    ['hw_straw_2', -81.9, -200.9, -84.0, -199.9],
    /* ── THE SILO YARD ── */
    ['outhouse', -29.75, -197.75, -26.9, -187.2, 270],               // it stood inside the silo
    ['meshy_burlap_sack', -28.85, -202.3, -32.6, -200.6], ['meshy_burlap_sack', -28.65, -201.6, -31.9, -200.2], ['lantern_post', -34.65, -197.75, -34.5, -192.4], ['wooden_barrel', -26.6, -193.9, -28.0, -194.0],
    /* ── COUNTY LANE'S FIELDS: the old jetty stands by the boats left on the dry shore (its posts stood alone in the middle of the lavender's field) ── */
    ['stump', 33.25, -40.25, 35.3, -42.2],
    ['hw_pier', 1.75, 15.75, 32.2, 13.5], ['hw_pier', 1.75, 19.25, 32.2, 17.0], ['hw_pier', 1.75, 22.75, 32.2, 20.5], ['lantern_post', 5.25, 15.75, 30.2, 13.5, 270], ['wooden_barrel', -1.75, 22.75, 30.4, 19.4], ['wooden_bucket', 4.55, 22.4, 33.6, 23.2],
    ['fishing_boat', 36.75, 19.25, 38.6, 17.2],
    /* ── THE LAKE ── */
    ['psxg_rock_2', 51.03, 59.15, 46.6, 62.2], ['meshy_rowboat', 82, 100.35, 77.6, 102.8], ['meshy_fallen_log', -22.75, 114.75, -19.2, 118.6], ['willow_tree', 47.25, 148.75, -8.6, 122.6],
    ['leafy_bush', 54.25, 148.75, 50.9, 150.2], ['garbage_bag', 40.25, 141.8, 39.2, 142.3],
    /* ── THE RANCH GATE: the trailer camp has its own lot west of the track (the two trailers stood on each other's things and in the road) ── */
    ['trailer_home_4', 40.25, 182, 14.0, 196.0, 90], ['trailer_home_6', 33.25, 203, 26.4, 203.2, 180], ['braced_gate', 21.4, 187.25, 21.4, 187.1, 90],
    ['picnic_table', 57.75, 180.25, 25.6, 194.6], ['folding_chair', 57.35, 180.06, 23.6, 193.4, 60], ['folding_chair', 57.53, 176.96, 28.2, 197.4, 300], ['bbq_grill', 61.25, 173.25, 31.0, 195.0], ['beach_cooler', 61.79, 176.53, 28.0, 193.0, 20],
    ['antenna_dish', 57.75, 173.25, 12.6, 186.9, 200], ['metal_trash_can', 57.75, 173.25, 34.0, 196.2], ['garbage_bags', 57.29, 176.74, 34.0, 197.9], ['garbage_bag', 29.35, 194.32, 33.2, 199.2],
    ['dog', 29.33, 191.33, 20.6, 191.6], ['tire_stack', 29.75, 197.75, 18.4, 205.6], ['cave_torch', 26.25, 194.25, 21.4, 198.2],
    ['signpost', 29.75, 183.75, 23.6, 183.4], ['mailbox', 26.25, 183.75, 25.4, 184.3],
    /* ── THE FARMHOUSE ── */
    ['sunflowers', 12.25, 229.25, 12.25, 218.8], ['wheelbarrow', 12.35, 228.87, 14.6, 230.2], ['hw_fence', 6.7, 248.2, -13.7, 243.7, 90], ['hw_fence', 8.7, 248.2, -13.7, 242.0, 90], ['cinder_block', 26.25, 236.25, 25.5, 231.9],
    /* ── THE PASTURE + THE COW FIELD ── */
    ['trailer_home_2', 36.75, 304.5, 43.75, 304.5], ['goat', 50.75, 306.25, 54.6, 309.0], ['cow', 54.6, 302.75, 58.6, 300.2], ['rabbit', 36.2, 302.9, 40.4, 298.2],
    ['decor_sheep', 35.97, 324.14, 27.6, 346.4], ['decor_sheep', 37.1, 323.7, 30.4, 349.4], ['decor_sheep', 30.1, 340.6, 34.8, 347.0], ['decor_sheep', 33.7, 341.9, 36.3, 351.8], ['decor_sheep', 37.2, 340.6, 28.2, 353.6],
    ['hw_straw', 29.75, 341.25, 26.1, 350.6, 90], ['cow', 33.3, 348.2, 43.4, 351.0],
    /* ── THE HAY FIELD ── */
    ['hw_straw_2', 5.25, 299.25, 4.5, 298.5], ['hw_straw_2', 5.25, 299.25, 5.9, 300.5], ['hw_straw_2', -15.75, 309.75, -15.75, 314.9], ['hw_straw', -5.25, 309.75, -9.6, 309.75], ['hw_straw', 5.25, 320.25, 5.25, 325.4],
];
const people = [];   // (the room's people are set down by data.js HQ_NATIVES at load, not here)
/* THE SHEEP PEN stood across the Ranch Track (its rails cut the walk, corn grew inside it, the sheep stood outside): it is in the Cow Field now, its gate to the track, the sheep in it */
const rails = [
    [24.5, 318.5, 38.5, 318.5, 24.5, 357, 38.5, 357], [38.5, 318.5, 38.5, 332.5, 38.5, 343, 38.5, 357], [24.5, 318.5, 24.5, 332.5, 24.5, 343, 24.5, 357], [24.5, 332.5, 31.5, 332.5, 24.5, 343, 31.5, 343], [35, 332.5, 38.5, 332.5, 35, 343, 38.5, 343],
    [-56, -294, -49, -294, -56, -297.5, -49, -297.5],                  // the scarecrow's rows: their fence stands on the track's edge
];
const looks = [['est:rows26_9:look', 0, 3.5], ['est:rows30_9:look', -7, 3.5]];   // the scarecrow's cut rows lay on the Farm Track: on their own strip south of it
const add = [
    /* what the bake had dropped for want of room */
    ['decor_sheep', 32.6, 354.6, 40], ['decor_sheep', 35.6, 355.0, 210], ['kennel', 20.2, 189.0, 180], ['hw_straw', -15.75, 325.5, 0],
    /* THE RIDGE: the fence line along its west edge, two panels down; the bench under the lone tree looks at the Windmill (the approved plan's lookout) */
    ['hw_fence', -48.4, 264.0, 90], ['hw_fence', -48.4, 265.7, 90], ['hw_fence', -48.4, 267.4, 90], ['hw_fence', -48.4, 269.1, 90], ['hw_fence', -48.4, 272.5, 90], ['hw_fence', -48.4, 274.2, 90], ['hw_fence', -48.4, 275.9, 90], ['hw_fence', -48.4, 279.3, 90], ['hw_fence', -48.4, 281.0, 90],
    ['park_bench', -34.6, 272.2, 90], ['psxg_rock_1', -45.3, 281.2, 20], ['psxg_rock_3', -44.0, 282.0, 110], ['crow', -48.4, 270.6, 100], ['cattle_skull', -46.6, 277.6, 60],
    /* THE CREEK POOL + THE DRAW: what a creek leaves (they were bare) */
    ['fallen_log', -6.2, 173.4, 15], ['psxg_rock_1', -9.0, 176.0, 40], ['psxg_rock_3', -8.4, 177.5, 200], ['meshy_frog', -5.0, 175.3, 120], ['reeds', -9.2, 172.6, 0], ['reeds', -8.0, 172.9, 90],
    ['psxg_dead_tree_1', 18.6, 262.0, 0], ['stump', 16.6, 261.2, 0], ['psxg_rock_1', 19.0, 270.8, 70], ['psxg_dead_bush_2', 17.6, 271.6, 0],
];
const bare = [[38, 188], [39, 188], [45, 188]];   // three squares of a boardwalk's floor lay loose in the Paddock's grass, under its ring rail: grass again
const trees = [['rf_oak_2_autumn', -36.75, 274.75, 11]];
/* THE HAUNTED HOUSE's room (its own metres; bake-estate.js calls it): two dead bushes grew out of the skull pile and the rising body, a crate stood in a lantern and one in another */
const house = [
    ['psxg_dead_bush_1', -16.04, 71.33, -18.1, 70.6], ['psxg_dead_bush_2', 9.12, 71.61, 11.2, 70.7], ['psxg_jack_o_lantern_2', 5.73, 29.26, 4.35, 29.1], ['psx_wooden_crate_6', 9.45, 5.15, 9.95, 4.7], ['crow', -12.35, 79.38, -10.9, 78.3], ['crow', 4.7, 78.71, 2.9, 79.6],
];
module.exports = { move, people, rails, looks, add, trees, house };
module.exports.tidy = (props, rows) => { const did = new Set(); rows.forEach(([name, x, z, tx, tz, face]) => { const p = props.find(q => q.key === name && !did.has(q) && Math.hypot(q.x - x, q.z - z) < 0.3); if (!p) throw new Error('THE PLACEMENT POLISH: no ' + name + ' at ' + x + ',' + z); did.add(p); p.x = tx; p.z = tz; if (face != null) p.face = face; }); };

/* run it: `on` = is this point walked ground, `die` = stop the bake with a message */
module.exports.run = ({ props, npc, F, cat, on, r2, sheet, die }) => {
    const near = (list, name, x, z, not) => { let b = null, bd = 1.05; list.forEach(p => { if ((p.key || p.race) !== name || not.has(p)) return; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }); return b; };
    const did = new Set(), bad = [];
    const go = (list, rows) => rows.forEach(([name, x, z, tx, tz, face, more]) => { const p = near(list, name, x, z, did); if (!p) { const q = list.filter(o => (o.key || o.race) === name).sort((m, n) => Math.hypot(m.x - x, m.z - z) - Math.hypot(n.x - x, n.z - z))[0]; bad.push('no ' + name + ' at ' + x + ',' + z + (q ? ' (nearest: ' + q.x + ',' + q.z + ')' : '')); return; } if (!on(tx, tz)) bad.push(name + ' set on ground nobody walks: ' + tx + ',' + tz);
        did.add(p); p.x = tx; p.z = tz; if (face != null) p.face = face; if (more) Object.assign(p, more); });
    go(props, move); go(npc, people);
    rails.forEach(([a, b, c, d, a2, b2, c2, d2]) => { const f = F.find(q => q.k === 'rail' && q.x0 === a && q.z0 === b && q.x1 === c && q.z1 === d); if (!f) { bad.push('no rail ' + [a, b, c, d]); return; } Object.assign(f, { x0: a2, z0: b2, x1: c2, z1: d2 }); });
    looks.forEach(([id, dx, dz]) => { const f = F.find(q => q.id === id); if (!f) { bad.push('no look ' + id); return; } f.x = r2(f.x + dx); f.z = r2(f.z + dz); });
    add.forEach(([key, x, z, face]) => { if (!cat[key]) bad.push('no ' + key + ' in the catalogue'); if (!on(x, z)) bad.push(key + ' added on ground nobody walks: ' + x + ',' + z); props.push({ key, x, z, face }); });
    trees.forEach(([kind, x, z, h]) => { if (!on(x, z)) bad.push('a tree on ground nobody walks: ' + x + ',' + z); F.push({ k: 'tree', x, z, kind, h, r: 0.8 }); });
    bare.forEach(([i, j]) => sheet(i, j));
    let corn = 0; for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (p.key !== 'corn_row') continue; const a = (p.face || 0) * Math.PI / 180, nx = Math.sin(a), nz = Math.cos(a); if ([-1.3, -0.7, 0, 0.7, 1.3].every(d => on(p.x + nx * d, p.z + nz * d))) { props.splice(i, 1); corn++; } }
    if (bad.length) die('THE PLACEMENT POLISH:\n  ' + bad.join('\n  '));
    console.log('THE PLACEMENT POLISH: ' + (move.length + people.length) + ' pieces moved, ' + rails.length + ' rails, ' + (add.length + trees.length) + ' set down, ' + corn + ' corn rows across a walk taken out');
};
