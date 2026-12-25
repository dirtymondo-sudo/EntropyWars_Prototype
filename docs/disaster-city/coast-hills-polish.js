/* DISASTER CITY, THE COAST + THE HILLS, THE PLACEMENT PASS (2026-12-25, mondo: "Disaster City is the most developed, but even it could use some polish
   with the specific placement of stuff").
   Read by docs/disaster-city/florida.js as its last line (so by `node bake-disaster-city.js`, after the Hills pass, the Harbour and the Florida pack,
   before the sidewalk pass). It works on the FINISHED room, in the room's own metres, on four districts: Bayside (not the mall's inside), the Shore,
   the Harbour, the Hollywood Hills. Notes: docs/notes/areas-complexes.md "THE COAST + THE HILLS, THE PLACEMENT PASS". `DC_NO_COASTPOLISH=1` = without it.

   WHAT IT DOES. It MOVES; it takes nothing of the city away. A row names a thing by its key and where it stands, and says where it goes. A row whose
   thing is not there any more (its district file moved it) is skipped and named in the bake's log: fix or drop the row. */
'use strict';
const r3 = v => Math.round(v * 1000) / 1000;

/* [key, x, z, new x, new z, new face (left out = kept), what else changes, how far off (x, z) it may stand (0.12 m)] */
const MOVES = [
    /* ── BAYSIDE, THE CORDON AT THE MALL'S WEST DOOR. The mall's outside took 24 m of this plaza (districts/B.js mallShell) and squeezed the cordon's
       two lines into 8 m: barricades and sandbags stood in one another, two police cars in the bandstand. Each line is a line again. */
    ['item_police_barricade', 155.444, 57.75, 155.3, 57.75], ['meshy_sandbags', 157.1, 57.75, 157.1, 57.75], ['item_police_barricade', 159.25, 57.75, 158.9, 57.75],
    ['meshy_sandbags', 159.343, 57.75, 160.7, 57.75], ['item_police_barricade', 159.889, 57.75, 152.25, 43.9, 90], ['item_police_barricade', 161.667, 57.75, 162.5, 57.3, 0],
    ['item_police_barricade', 155.444, 68.25, 155.3, 68.25], ['meshy_sandbags', 157.1, 68.25, 157.1, 68.25], ['item_police_barricade', 159.25, 68.25, 158.9, 68.25],
    ['meshy_sandbags', 159.343, 68.25, 160.7, 68.25], ['item_police_barricade', 159.889, 68.25, 148.75, 97.3, 0], ['item_police_barricade', 161.667, 68.25, 162.5, 68.75, 0],
    ['item_police_barricade', 162.556, 68.25, 155.75, 80.7, 0], ['item_police_barricade', 162.556, 75.25, 158.9, 80.7, 0], ['meshy_sandbags', 162.556, 80.1, 161.1, 80.7, 0],
    ['item_police_barricade', 145.25, 96.25, 145.25, 97.3],                                             // on the kerb band, with the one from the plaza beside it
    ['car_cop', 160.998, 50.25, 157.4, 75.4, 215], ['car_cop', 161.884, 50.25, 148.4, 46.6, 200],         // one by the ambulance, one at the plaza's road side
    ['traffic_cone', 156.333, 73.01, 154.6, 72.2], ['traffic_cone', 159, 73.01, 160.2, 71.9], ['traffic_cone', 160.189, 51.222, 150.6, 43.6],
    ['item_police_barricade', 162.556, 82.25, 236.25, 71.75, 90], ['item_police_barricade', 236.4, 82.25, 236.25, 78.75, 90],   // off the benches, onto the east door's own line
    ['traffic_cone', 154, 86.35, 152.3, 87.1], ['traffic_cone', 153.5, 86.35, 152.3, 84.4], ['traffic_cone', 238, 95.05, 239.8, 95.05],
    ['iron_garden_bench', 159.889, 84.75, 163.6, 84.75],                                                 // it stood in the palm's bed, against the trunk
    ['palm_tree', 161.667, 78.75, 271.25, -8.75],                                                        // it grew out of the ambulance and out of paving: into one of the promenade's empty beds
    ['item_police_barricade', 222.25, 40.25, 214.6, 40.25], ['metro_bin', 140.9, 96.25, 146.9, 83.3, 180, null, 1.6], ['car_cop', 127.75, 99.75, 120.75, 99.75],
    ['psx_planter_pot_mp_1_full', 202.26, 44.95, 201.35, 44.95], ['psx_planter_pot_mp_1_full', 202.51, 44.95, 203.5, 44.95],
    ['public_phone', 231.29, 82.25, 232.7, 84.75, 180], ['ind_vent', 213.29, 82.25, 213.29, 84.08, 180],   // walled up inside the mall: on its canal side
    /* ── THE JUICE BAR's counter things. The bar was moved 21 m north (districts/B.js juiceMove); its till, its rack and its machine stayed outdoors. */
    ['cash_register', 240.467, 54.15, 240.467, 33.15], ['brochure_rack', 245.383, 58.9, 245.383, 37.9], ['psx_vending_machine_1', 245.383, 56.2, 245.383, 35.2],
    /* ── THE HOUSE THAT IS GONE (in104, north of the mall): its furniture stood in the open air. It furnishes the house next door (in103), whose own
       coat rack and mirror hung outside its wall. */
    ['dorm_bed', 180.417, 39.84, 158.5, 44.42, 0], ['psx_sofa_1', 187.083, 39.475, 154.95, 41.6, 90], ['home_floor_lamp_04', 188.533, 39.125, 154.6, 40.2, 90],
    ['potted_plant', 182.4, 42.425, 160.5, 39.1], ['table_lamp', 185.1, 42.425, 160.5, 40.3], ['home_old_wooden_dark_wall_clock', 183.75, 38.83, 159.6, 38.83, 180],
    ['home_wooden_coat_rack', 161.04, 44.925, 160.45, 44.9], ['home_wall_mirror_02', 160.735, 45.17, 160.35, 45.17],
    /* ── THE PROMENADE. A cone stood beside every lamp, a pot alone in the walk, a machine with its back to nothing. */
    ['traffic_cone', 266.85, -25.8, 263.5, -12.3], ['traffic_cone', 266.85, -4.8, 264.9, -12.5], ['traffic_cone', 266.85, 16.2, 263.5, 26.2], ['traffic_cone', 266.85, 37.2, 264.9, 26.0],
    ['traffic_cone', 266.85, 58.2, 263.5, 71.7], ['traffic_cone', 266.85, 79.2, 264.9, 71.5], ['traffic_cone', 266.85, 121.2, 264.2, 110.2],      // behind the four police cars that stand in the kerb lane
    ['vending_machine', 269.06, 26.25, 267.1, 31.5, 90], ['vending_machine', 269.16, 68.25, 267.1, 32.75, 90],                                       // side by side, their backs to the road, beside the bin
    ['psx_planter_pot_mp_1_full', 268.76, 15.75, 267, 34.1], ['psx_planter_pot_mp_1_full', 269.01, 22.75, 267, 28.6],
    ['psx_planter_pot_mp_1_full', 269.01, 57.75, 285.6, 56.4], ['psx_planter_pot_mp_1_full', 269.01, 64.75, 285.6, 59.1],                              // the rest at the benches' ends
    ['psx_planter_pot_mp_1_full', 249.24, 12.25, 285.6, 14.4], ['psx_planter_pot_mp_1_full', 248.99, 19.25, 285.6, 17.1],
    ['psx_planter_pot_mp_1_full', 248.99, 54.25, 285.6, 35.4], ['psx_planter_pot_mp_1_full', 248.99, 61.25, 285.6, 38.1],
    ['planter', 267.75, -1.75, 285.9, -2.9, 90],
    /* the lobster traps: off the hydrants and out of the walk, in two stacks by the pier (its mouth, and the bait shop on it) */
    ['lobster_traps', 284.1, 58.4, 285.8, 67.9], ['lobster_traps', 284.2, 67.7, 285.8, 69.6],
    ['lobster_traps', 251.15, 8.3, 308.7, 54.6, 270], ['lobster_traps', 251.15, 50.3, 308.7, 56.2, 270], ['lobster_traps', 251.15, 92.3, 314.4, 54.6, 90],
    ['lobster_traps', 246.75, 39.7, 314.4, 56.2, 90],

    /* ── THE SHORE */
    ['fl_beach_umbrella', 341.25, -103.25, 334.25, -103.25], ['fl_beach_lounger', 341.5, -104.4, 334.5, -104.4], ['fl_beach_lounger', 341.5, -102.1, 334.5, -102.1],
    ['fl_surfboard_short', 343.4, -105.9, 347.8, -108.1],                                              // the sunbathers' set and a board lay inside the lifeguard's tower
    ['beach_cooler', 338.43, -103.7, 336.4, -105.3], ['beach_cooler', 312.88, -148.69, 315, -147.8],
    ['lobster_traps', 326.11, -225.75, 327.6, -225.1], ['metro_bin', 266.9, -96.25, 285.9, -143.4, 270],
    ['flamingo', 351.75, -194.25, 357.9, -181.4],                                                       // it stood alone on the Quay's landing: with its two friends in the shallows

    /* ── THE HARBOUR */
    ['ship_anchor', 393.75, -190.75, 390.6, -191.9], ['fish_boxes', 397.25, -190.75, 411.3, -189.1], ['wooden_barrel', 411.25, -187.25, 410.1, -187.1],   // the quay's walking line is clear
    ['meshy_burlap_sack', 404.75, -191.25, 398.6, -193.6], ['meshy_burlap_sack', 403.75, -190.45, 397.3, -192.9],
    ['cardboard_boxes', 386.97, -173.33, 385.85, -173.33], ['sea_chest', 403.5, -148, 403.5, -149.75, 180], ['drying_fish', 386.75, -141.75, 385.9, -141.75], ['lobster_traps', 386.75, -134.75, 385.8, -136.8],
    ['wheelbarrow', 398.65, -207.25, 400.3, -204.4], ['traffic_cone', 405.6, -207.25, 406, -208.7], ['meshy_rope', 392.6, -206, 392.4, -204.4], ['rope_coils', 400.75, -208.25, 404, -204.3],
    ['seagull', 396.3, -185.75, 398.3, -185.75], ['railway_lantern', 445.35, -168.85, 446.7, -169.1], ['ocean_sand_dollar', 435.1, 61.47, 436, 62.3], ['ocean_lobster', 443.24, -148.86, 443.3, -147.6],

    /* ── THE HOLLYWOOD HILLS */
    ['car_truck', -71.75, -323.75, -73.2, -322.5], ['hw_bricks', -71.13, -320.77, -68.3, -320.6], ['pickaxe', -71.31, -323.32, -73.4, -325.3], ['hw_shovel', -74.7, -324.52, -76.2, -324.9],   // the quarry's truck stood in its container
    ['ocean_rock_2', -319.47, -274.25, -318.5, -277.5],                                                  // a boulder in the middle of the trail
    ['traffic_cone', -212.1, -260.28, -206.8, -260.3],                                                   // under the fire engine
    ['stone_urn', 233.06, -270.66, 234.6, -270.1], ['stone_urn', 229.39, -327.99, 229.3, -329.1], ['psxg_rock_2', -275.3, -347.98, -272.9, -349.7],
];

/* the harbour lamps that stood ON the rail and the parapet (a metre up, their light left hanging halfway down the post): 0.6 m in from the edge,
   the model and its drawn light together. [x, z, new x, new z] */
const LAMPS = [[371.3, -185.8, 371.3, -186.5], [391.6, -185.8, 391.2, -186.6], [412.7, -192.8, 411.9, -192.8], [388.8, -202.6, 388.8, -201.9],
    [393.75, -209.6, 392.4, -208.95], [404.25, -209.6, 402.3, -208.95], [412.6, -206.5, 411.95, -206.5]];

/* the promenade's empty beds, and the Shore boardwalk's five that had lost their palm and their kerb (hard against the buildings: the short palm) */
const PALMS = [[271.25, -33.25, 60], [274.75, -5.25, 200], [282.1, -148.75, 10], [282.1, -138.25, 130], [282.1, -127.75, 250], [282.1, -117.25, 75], [282.1, -106.75, 190]];
const BEDS = [-148.75, -138.25, -127.75, -117.25, -106.75].map(z => [280, z - 1.75, 283.5, z + 1.75]);

/* THE PROMENADE'S FURNITURE (mondo 12-25, his tap on the trial picture): 18 m of bare boards between the coast road and the sand. Four short palm beds down
   the middle (a soil square, a kerb, two benches back to back, a bin), coin telescopes at the rail beside the benches there, the two food carts at the
   pier's mouth with the way on to the pier left open between them. */
const PROM = { x: 274.75, beds: [12.25, 33.25, 92.75, 113.75], scopes: [[285.5, 26.25], [285.5, 47.25], [285.5, 85.75]],
    carts: [['popcorn_cart', 281.75, 56.6, 180], ['hot_dog_stand', 281.75, 69.4, 0]] };

/* THE CLEAR WALK leaves these benches and bins be (sidewalk-pass.js `skip`): the boards are 18 m wide and pass on both sides of a bed */
const atBed = q => /^city_(bench|bin)$/.test(q.key) && Math.abs(q.x - PROM.x) < 2.8 && PROM.beds.some(z => Math.abs(q.z - z) < 1.8);

function promenade(room, T, c) {
    const P = T.paint, d = Buffer.from(P.d, 'base64'), soil = P.pal.indexOf('desert') + 1, x = PROM.x, put = (key, px, pz, face) => { room.props.push({ key, x: r3(px), z: r3(pz), face }); c.prom++; };
    c.prom = 0; if (!soil) { c.missing.push('the desert sheet'); return; }
    PROM.beds.forEach((z, i) => {
        d[Math.round((z - P.z0) / P.res) * P.nx + Math.round((x - P.x0) / P.res)] = soil;
        const x0 = x - 1.75, x1 = x + 1.75, z0 = z - 1.75, z1 = z + 1.75;
        T.beds.push([x1, z0, x1, z1, -1, 0], [x0, z0, x0, z1, 1, 0], [x0, z1, x1, z1, 0, -1], [x0, z0, x1, z0, 0, 1]);
        put('palm_tree', x, z, i * 80); put('city_bench', x + 2.6, z, 90); put('city_bench', x - 2.6, z, 270); put('city_bin', x + 2.6, z + 1.6, 0);
        put('planter', x, z - 2.6, 0); put('planter', x, z + 2.6, 0);
    });
    /* the city's hedge for bare planters (place-pass.js) counts by district block, and the two northern beds stand in the gap between two blocks */
    const low = PROM.beds.filter(z => z < 60).flatMap(z => [z - 2.6, z + 2.6]);
    T.features.push({ k: 'arch', id: 'arch:prom:hedges', x, z: r3(low[0]), rot: 0, parts: low.map(z => ({ s: 'roof', form: 'barrel', p: [0, 0.46, r3(z - low[0])], size: [1.74, 0.55, 0.78], ry: 0, key: 'leaves_3', tint: 0xffffff, keyEnd: 'leaves_3', tintEnd: 0xffffff, glow: 0.16, gain: 1.5 })) });
    PROM.scopes.forEach(q => put('coin_telescope', q[0], q[1], 90)); PROM.carts.forEach(q => put(...q));
    P.d = d.toString('base64');
}

function lay(ctx) {
    const { room, T, count } = ctx, props = room.props, c = { moved: 0, lamps: 0, palms: 0, beds: 0, shade: 0, walls: 0, missing: [] };
    const at = (key, x, z, d) => props.find(p => p.key === key && Math.abs(p.x - x) < (d || 0.12) && Math.abs(p.z - z) < (d || 0.12));
    /* every row is looked up first, then moved: a place one thing leaves can be the place the next one takes */
    const todo = MOVES.map(q => { const p = at(q[0], q[1], q[2], q[7]); if (!p) c.missing.push(q[0] + ' ' + q[1] + ',' + q[2]); return [p, q]; });
    todo.forEach(([p, q]) => { if (!p) return; p.x = r3(q[3]); p.z = r3(q[4]); if (q[5] != null) p.face = q[5]; if (q[6]) Object.assign(p, q[6]); c.moved++; });

    /* the lamps: the model + the drawn light in the works' `lamps_quay` row */
    const glow = T.features.find(f => f.k === 'arch' && f.id === 'hb:h_lamps_quay:look');
    LAMPS.forEach(q => { const p = at('iron_lamp_post', q[0], q[1], 0.2); if (!p) { c.missing.push('iron_lamp_post ' + q[0] + ',' + q[1]); return; }
        const part = glow && glow.parts.find(w => w.s === 'cyl' && w.glow && !w.n && Math.abs(glow.x + w.p[0] - p.x) < 0.1 && Math.abs(glow.z + w.p[2] - p.z) < 0.1);
        p.x = q[2]; p.z = q[3]; if (part) { part.p[0] = r3(q[2] - glow.x); part.p[2] = r3(q[3] - glow.z); } c.lamps++; });
    /* every lamp's drawn light: the iron lamp's glass is painted, not clear, so a light inside it never shows. The light is the four panes
       themselves, 1 cm proud of the glass (the model's own: 2.68 m up and 0.13 wide at the foot, 3.05 m and 0.25 at the eave). */
    const pane = (w, y) => { w.s = 'cyl'; w.p[1] = r3(y); w.r = 0.142; w.r2 = 0.262; w.h = 0.37; w.seg = 4; w.cap = false; delete w.size; };
    ['hb:h_lamps_quay:look', 'hb:h_lamps_pier:look'].forEach(id => { const f = T.features.find(w => w.id === id); if (!f) { c.missing.push(id); return; }
        f.parts.forEach(w => { if (w.s === 'cyl' && w.glow && w.r === 0.19) pane(w, w.p[1] - 0.22); }); });
    { const f = T.features.find(w => w.id === 'hills:obs_lamps'); if (f) f.parts.forEach(w => { if (w.s === 'box' && w.glow && w.p[1] === 3.05) pane(w, 2.68); }); else c.missing.push('hills:obs_lamps'); }   // the observatory terrace's eight, the same

    /* the Juice Bar's counters (unseen walls) went with the bar; the vanished house's rug and lamps lie in the open */
    T.features.forEach(f => { if (f.k === 'wall' && f.ghost && f.z0 > 53 && f.z0 < 55.4 && (f.x0 === 240.467 || f.x0 === 238.667) && f.x0 === f.x1) { f.z0 = r3(f.z0 - 21); f.z1 = r3(f.z1 - 21); c.walls++; } });
    { const i = T.features.findIndex(f => f.id === 'arch:in104:kit'); if (i >= 0 && !T.features.some(f => f.id === 'dc:in104')) { T.features.splice(i, 1); c.rug = 1; } }

    /* the beds */
    PALMS.forEach(q => { props.push({ key: 'palm_tree', x: q[0], z: q[1], face: q[2] }); c.palms++; });
    BEDS.forEach(b => { if (T.beds.some(w => w[0] === b[0] && w[2] === b[0] && w[1] === b[1])) return;
        T.beds.push([b[2], b[1], b[2], b[3], -1, 0], [b[0], b[1], b[0], b[3], 1, 0], [b[0], b[3], b[2], b[3], 0, -1], [b[0], b[1], b[2], b[1], 0, 1]); c.beds++; });

    promenade(room, T, c);

    /* THE SHADE: a sun lounger that lay alone 2.5 to 5 m off its umbrella goes under it, at the free side of the pole, feet to the sea */
    { const shades = props.filter(p => /umbrella$/.test(p.key) && p.x > 284 && p.z < 140), beds = props.filter(p => /lounger$/.test(p.key) && p.x > 284 && p.z < 140);
      const free = (x, z, me) => !props.some(p => p !== me && !/towel|umbrella|ball/.test(p.key) && Math.abs(p.x - x) < 1.3 && Math.abs(p.z - z) < 0.9);
      beds.forEach(b => { let u = null, d = 9; shades.forEach(s => { const q = Math.hypot(s.x - b.x, s.z - b.z); if (q < d) { d = q; u = s; } });
          if (!u || d < 2.2 || d > 5) return;
          const side = [1.25, -1.25].find(k => free(u.x + 0.2, u.z + k, b)); if (side == null) return;
          b.x = r3(u.x + 0.2); b.z = r3(u.z + side); if (b.key === 'pool_lounger') b.face = 90; c.shade++; }); }

    /* THE BRUSH: two of the same plant grown into one another read as one broken one: the second steps 1 m aside, away from the first */
    { const plants = props.filter(p => p.z < -252 && /^(leafy_bush|agave|yucca|prickly_pear|psxg_dead_bush_\d)$/.test(p.key)); c.brush = 0;
      plants.forEach((p, i) => plants.slice(i + 1).forEach(q => { if (q.key !== p.key) return; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d >= 0.55) return;
          const k = 1.15 / (d || 1); q.x = r3(p.x + (d ? dx : 1) * k); q.z = r3(p.z + dz * k); c.brush++; })); }

    count.props = props.length; count.features = T.features.length; count.coastHills = c;
    if (Array.isArray(ctx.say)) ctx.say.push('THE COAST + HILLS PASS: ' + JSON.stringify(c)); else console.warn('[the coast + hills pass]', JSON.stringify(c));
    return c;
}
module.exports = { lay, MOVES, LAMPS, PALMS, BEDS, PROM, atBed };
