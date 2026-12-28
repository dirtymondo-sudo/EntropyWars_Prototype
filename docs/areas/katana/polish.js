/* KATANA ISLAND + THE VOLCANO ISLAND, THE PLACEMENT PASS (2026-12-25, mondo: "even it could use some polish with the specific placement of stuff").
   Read by bake-katana.js AFTER every district and every stair stands, so nothing here re-throws a district's dice (its trees stay where they were).
     island(ctx)          the small groups of Katana: goods by the wall of the shop they belong to, nets by the net loft, a yard's things in its corner.
     volcano(props, feats) the Volcano Island's rows, already in the ROOM's metres (join-volcano.js): what stood in a trunk steps out of it, the
                          boulders on the black ground are dark and sit in the slope, the dinosaur paddock has something in it.
   THE RULES the helpers hold (a break stops the bake): never on a way's square, never in the 3.5 m before a door, never in a wall, never in a trunk or
   a jungle tree's roots. Only models the game already had; nothing was deleted. Notes: areas-complexes.md "THE EMPIRE'S ISLANDS, THE PLACEMENT PASS". */
'use strict';
const C = 3.5;

function island(ctx) {
    const { props, F, errs, gx, gz, mx, mz } = ctx;
    const B = F.filter(f => f.k === 'texbuilding').map(f => { const side = f.rot % 180 !== 0, t = f.rot * Math.PI / 180, L = Math.max(2, f.w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols, lx = -L / 2 + (Math.floor((cols - 1) / 2) + 0.5) * cw;
        return { id: f.id, x: f.x, z: f.z, hw: (side ? f.d : f.w) / 2, hd: (side ? f.w : f.d) / 2, dx: f.x + lx * Math.cos(t) - f.d / 2 * Math.sin(t), dz: f.z + lx * Math.sin(t) + f.d / 2 * Math.cos(t), nx: -Math.sin(t), nz: Math.cos(t) }; });
    const trees = F.filter(f => f.k === 'tree');
    /* one thing at an exact point (fractions of squares), `r` = its half width in metres */
    const at = (key, fx, fy, o, r) => { r = r == null ? 0.4 : r; const x = gx(fx), z = gz(fy), bad = m => errs.push('the placement pass: ' + key + ' at ' + fx + ',' + fy + ' ' + m);
        if (ctx.onWay(Math.floor(fx), Math.floor(fy)) && !B.some(b => Math.abs(x - b.x) < b.hw + 0.95 && Math.abs(z - b.z) < b.hd + 0.95)) bad('stands on a way');   // (right against a wall a street keeps its width)
        if (ctx.kindAt(Math.floor(fx), Math.floor(fy)) === 'w') bad('stands in the water');
        B.forEach(b => { if (Math.abs(x - b.x) < b.hw + r * 0.6 && Math.abs(z - b.z) < b.hd + r * 0.6) bad('is in the wall of ' + b.id);
            const ex = x - b.dx, ez = z - b.dz, f = ex * b.nx + ez * b.nz, l = Math.abs(ex * b.nz - ez * b.nx); if (f > -0.2 && f < C && l < 1.2 + r) bad('stands before the door of ' + b.id); });
        trees.forEach(t => { if (Math.hypot(t.x - x, t.z - z) < (/jungle/.test(t.kind) ? 2.8 : 0.7) + r) bad('is in a tree (' + t.kind + ')'); });
        props.push(Object.assign({ key, x, z }, o || {})); };
    /* a big thing on a whole free square */
    const on = (key, ix, iy, o) => { if (ctx.onWay(ix, iy)) errs.push('the placement pass: ' + key + ' on a way at ' + ix + ',' + iy); ctx.P(key, ix, iy, o);
        B.forEach(b => { const ex = mx(ix) - b.dx, ez = mz(iy) - b.dz, f = ex * b.nx + ez * b.nz, l = Math.abs(ex * b.nz - ez * b.nx); if (f > -0.2 && f < C && l < 1.75) errs.push('the placement pass: ' + key + ' before the door of ' + b.id + ' at ' + ix + ',' + iy); }); };
    const heap = rows => rows.forEach(q => at(q[0], q[1], q[2], Object.assign({ face: q[3] || 0 }, q[4] != null ? { y: q[4] } : null)));

    props.forEach(p => { if (p.key !== 'fl_rice_clump') return; const t = trees.find(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.9); if (t) { p.x = Math.round((t.x + 1.4) * 100) / 100; } });   // (a clump that grew inside a trunk steps out)
    /* ── THE WATERFRONT: the market keeps to the square's south side, its goods behind the stalls ── */
    heap([['mh_crate', 13.25, 59.3, 10], ['mh_crate', 13.55, 59.35, 40], ['mh_crate', 13.38, 59.33, 65, 0.65], ['mh_sack', 13.3, 59.68, 20], ['mh_sack_laying', 13.65, 59.7, 100],
        ['kt_sake_barrel', 21.25, 59.3, 0], ['kt_sake_barrel', 21.55, 59.3, 60], ['kt_sake_barrel', 21.4, 59.3, 30, 0.9], ['home_wicker_basket_01', 20.8, 59.35, 30], ['home_wicker_basket_03', 20.55, 59.4, 200], ['mh_sack', 21.85, 59.35, 0],
        ['mh_crate', 13.3, 52.3, 15], ['mh_barrel', 18.75, 51.65, 0]]);
    /* ── THE EAST QUAY: the rice goes in at the store's west wall, the inn's sake at its own; cargo waiting on the wide end ── */
    heap([['mh_sack', 27.72, 62.0, 90], ['mh_sack', 27.72, 62.25, 80], ['mh_sack_laying', 27.55, 62.55, 10], ['mh_sack_laying', 27.62, 62.82, 170],
        ['kt_sake_barrel', 26.75, 67.3, 0], ['kt_sake_barrel', 26.75, 67.62, 40], ['kt_sake_barrel', 26.75, 67.46, 70, 0.9], ['home_straw_broom_01', 26.88, 68.6, 90],
        ['mh_crate', 34.3, 62.3, 5], ['mh_crate', 34.55, 62.35, 30], ['mh_crate', 34.42, 62.33, 60, 0.65], ['mh_crate', 34.35, 62.62, 80], ['mh_barrel', 34.75, 62.6, 0], ['mh_sack_laying', 34.6, 62.9, 40],
        ['lobster_traps', 32.6, 70.5, 0], ['rope_coils', 33.1, 70.55, 40], ['mh_barrel', 33.45, 70.4, 0], ['mh_crate', 24.4, 59.35, 0], ['mh_barrel', 24.75, 59.4, 0], ['mh_barrel', 24.5, 59.7, 50]]);
    on('hand_cart', 34, 70, { face: 40 });
    /* ── THE WEST QUAY: a boat up on the shipwright's slip, his timber by his wall, the racks out of the pier's line ── */
    at('meshy_rowboat', 10.9, 62.95, { face: 90 }, 1.4); on('firewood_stack', 3, 65, { face: 0 }); on('drying_fish', 10, 71, { face: 0 }); on('drying_fish', 11, 71, { face: 0 });
    heap([['mh_crate', 7.4, 65.25, 0], ['mh_barrel', 6.95, 65.25, 0], ['mh_barrel', 10.5, 65.2, 0], ['mh_barrel', 10.85, 65.25, 0], ['mh_crate', 10.6, 65.6, 20], ['rope_coils', 11.0, 65.65, 120], ['home_wicker_basket_01', 10.2, 65.5, 0], ['rope_coils', 6.4, 67.2, 20]]);
    /* ── THE LANTERN HEAD: wood for the fire room, the keeper's boat on the small beach ── */
    on('firewood_stack', 6, 80, { face: 90 }); at('meshy_rowboat', 9.4, 77.4, { face: 160 }, 1.4); at('oars', 10.2, 77.5, { face: 150 }, 0.3);
    /* ── THE FISHING BEACH: three racks in a row, nets and a third boat at the west end, logs round the fire ── */
    on('drying_fish', 34, 78, { face: 90 }); on('fishing_net_wall', 26, 80, { face: 20 }); at('meshy_rowboat', 25.6, 78.4, { face: 75 }, 1.4); at('oars', 26.6, 78.9, { face: 60 }, 0.3);
    at('fallen_log', 30.5, 79.35, { face: 0 }, 0.5);
    heap([['lobster_traps', 32.3, 76.3, 0], ['rope_coils', 32.85, 76.35, 60], ['home_wicker_basket_01', 33.2, 76.3, 0], ['mh_barrel', 34.3, 75.3, 0], ['lobster_traps', 26.9, 80.6, 40], ['rope_coils', 25.5, 80.6, 0]]);
    /* ── THE MERCHANTS' TOWN: every shop shows what it sells or burns, against its own wall ── */
    on('firewood_stack', 28, 55, { face: 90 }); on('market_stall', 35, 49, { face: 270 });
    heap([['mh_barrel', 28.7, 56.3, 0], ['mh_barrel', 28.7, 56.62, 0], ['home_wicker_basket_01', 33.3, 51.75, 0],
        ['kt_sake_barrel', 30.25, 56.72, 0], ['kt_sake_barrel', 30.55, 56.72, 40], ['kt_sake_barrel', 30.85, 56.72, 90], ['kt_sake_barrel', 30.4, 56.72, 20, 0.9], ['kt_sake_barrel', 30.7, 56.72, 70, 0.9],
        ['kt_sake_barrel', 34.2, 56.72, 0], ['kt_sake_barrel', 34.5, 56.72, 50], ['mh_sack', 29.7, 57.4, 0], ['mh_sack', 29.7, 57.65, 60], ['mh_sack_laying', 29.6, 57.95, 80],
        ['mh_crate', 24.25, 48.7, 0], ['mh_crate', 24.55, 48.72, 30], ['mh_crate', 24.4, 48.7, 60, 0.65], ['mh_barrel', 25.7, 48.7, 0],
        ['home_wicker_basket_01', 26.3, 56.25, 0], ['home_straw_broom_01', 25.9, 56.15, 0], ['kt_sake_barrel', 34.75, 54.3, 0], ['mh_sack', 34.4, 54.25, 0], ['mh_crate', 35.4, 54.3, 0]]);
    /* ── THE TEMPLE QUARTER: a row of small stone buddhas along the west of the court, their offering box, a cherry at the court's south rim ── */
    [42.4, 43.2, 44.0, 44.8].forEach(y => at('kt_stone_buddha', 24.45, y, { face: 90, h: 1.15 }, 0.4)); at('kt_offering_box', 24.95, 43.6, { face: 90, h: 0.45 }, 0.3);
    on('kt_stone_lantern', 25, 38);
    ctx.tree('cherry_2', 28, 47, 6);
    heap([['home_straw_broom_02', 16.2, 44.85, 180], ['home_wicker_basket_01', 18.8, 44.8, 0]]);   // the monks' broom and basket went with their house to the High Town
    /* ── THE HIGH TOWN ── */
    on('firewood_stack', 23, 46, { face: 90 });
    heap([['kt_sake_barrel', 19.35, 44.7, 0], ['kt_sake_barrel', 19.65, 44.7, 40], ['home_wicker_basket_03', 19.95, 44.72, 0], ['mh_crate', 18.25, 44.3, 0], ['mh_crate', 18.55, 44.3, 30], ['mh_barrel', 18.9, 44.3, 0], ['home_straw_broom_01', 15.6, 44.85, 180], ['home_wicker_basket_01', 13.3, 44.72, 0]]);
    /* ── THE SAMURAI QUARTER: straw targets and a rack behind the dojo, brooms and sacks by the houses ── */
    on('dojo_weapon_rack', 4, 58, { face: 0 }); on('hay_bale', 3, 59, { face: 0 }); on('hay_bale', 5, 59, { face: 0 }); at('hay_bale', 3.5, 59.5, { face: 0, y: 0.6 }, 0.4); at('hay_bale', 5.5, 59.5, { face: 0, y: 0.6 }, 0.4);
    heap([['home_straw_broom_02', 3.15, 49.35, 90], ['mh_barrel', 3.25, 51.6, 0], ['home_wicker_basket_01', 3.3, 49.7, 0], ['mh_sack', 9.25, 49.3, 0], ['mh_barrel', 9.3, 49.7, 0]]);
    /* ── THE CASTLE YARD: fires at the keep's door, a stable corner in the south-west, stores by the guard house ── */
    on('brazier', 6, 36); on('brazier', 6, 39); on('hay_rack', 1, 43, { face: 90 }); on('hay_bale', 1, 44, { face: 20 }); at('water_trough', 2.6, 43.4, { face: 0 }, 0.6);
    heap([['mh_sack', 2.3, 44.3, 0], ['mh_barrel', 11.4, 44.3, 0], ['mh_barrel', 11.4, 44.65, 0], ['mh_crate', 11.4, 45.1, 0], ['mh_crate', 11.4, 45.4, 30], ['mh_crate', 11.4, 45.25, 60, 0.65]]);
    /* ── THE VILLAGE: feed for the cow, sacks at the store, tools by the farms ── */
    on('hay_rack', 58, 53, { face: 270 }); at('water_trough', 57.5, 53.7, { face: 0 }, 0.6);
    heap([['mh_sack', 55.25, 55.3, 0], ['mh_sack', 55.25, 55.55, 60], ['mh_sack_laying', 55.3, 55.85, 90], ['mh_barrel', 51.2, 51.2, 0], ['home_wicker_basket_01', 53.6, 51.2, 0], ['home_wicker_basket_03', 53.35, 51.2, 0], ['home_straw_broom_01', 50.15, 55.6, 90], ['mh_sack', 50.25, 53.3, 0],
        ['lobster_traps', 43.35, 65.4, 0], ['rope_coils', 43.4, 64.6, 0], ['mh_barrel', 38.2, 66.6, 0], ['home_wicker_basket_01', 38.2, 64.3, 0], ['home_wicker_basket_01', 56.8, 46.5, 0], ['mh_barrel', 56.8, 44.35, 0]]);
    /* ── THE BARE EDGES (2026-12-28, notes: areas-complexes.md): three great print boards before the blank stone walls, each a roofed frame on its own two posts: the wave by the
       harbour stair, the koi in the temple court, the dragon by the hot spring. x, z in the ROOM's metres (this frame stands 126 m north of it); `rot` 0 = looks south, 270 = east, `g` = its ground's height ── */
    const { WD, WD2 } = ctx, r2h = v => Math.round(v * 100) / 100, W3 = w => w / 2 + 0.5;
    const board = (id, key, x, z, rot, w, ph, y0, g) => { ctx.look('print:' + id, (x + 147) / C, (z + 21) / C, rot, a => { const W2 = w / 2 + 0.32, H = y0 + ph;
            [-1, 1].forEach(q => { a.box(q * W2, -0.4, 0, 0.42, H + 1.0, 0.42, WD2, 0x6a2c22, { uv: [1.2, 3.5], gain: 1.3 }); a.box(q * W2, -0.1, 0, 0.95, 0.5, 0.95, 'marble_light', 0xb8b4a8, { uv: 2 }); });
            a.box(0, y0 - 0.34, 0, w + 0.7, 0.32, 0.3, WD2, 0x5a2620, { uv: [3.5, 1] }); a.box(0, y0 - 0.05, -0.06, w + 0.3, ph + 0.1, 0.1, WD, 0x8a6a4c, { uv: 3.5 }); a.box(0, H, 0, w + 1.6, 0.4, 0.46, WD2, 0x5a2620, { uv: [3.5, 1] });
            a.P.push({ s: 'quad', p: [0, y0, 0.03], size: [w, ph], key: 'hq:' + key, uv: 'fit', kind: 'over', gain: 1.35, glow: 0.16 }); a.jroof(H + 0.42, w + 0.8, 1.1, { over: 0.7 }); });
        const t = rot * Math.PI / 180; [-1, 1].forEach(q => props.push({ key: 'paper_lantern', x: Math.round((x + q * (w / 2 + 0.75) * Math.cos(t) - 0.4 * Math.sin(t)) * 100) / 100, z: Math.round((z - 126 + q * (w / 2 + 0.75) * Math.sin(t) + 0.4 * Math.cos(t)) * 100) / 100, y: Math.round((g + y0 + ph - 0.75) * 100) / 100, h: 0.8, noBlock: true }));
        F.push({ k: 'wall', x0: r2h(x - W3(w) * Math.cos(t)), z0: r2h(z - 126 - W3(w) * Math.sin(t)), x1: r2h(x + W3(w) * Math.cos(t)), z1: r2h(z - 126 + W3(w) * Math.sin(t)), t: 0.4, h: 3, ghost: true, rail: false }); };
    board('wave', 'mur_kat_wave', -101.6, 183.4, 270, 6.2, 4.96, 1.1, 1.75); board('koi', 'mur_kat_koi', -54.5, 107.9, 0, 9.4, 5.29, 1.0, 8.75); board('dragon', 'mur_kat_dragon', 23.6, 93.5, 270, 10.2, 5.74, 1.2, 10.5);
}

/* the Volcano Island (rows in the ROOM's metres; squares below are the ROOM's: i = 0..107 east, j = 0..179 south) */
function volcano(props, feats, hAt) {
    const HW = 189, HD = 315, rx = i => Math.round((-HW + i * C) * 100) / 100, rz = j => Math.round((-HD + j * C) * 100) / 100, errs = [];
    const mine = p => p.z < -21 - 72 * 0 && p.z < -63, sq = p => [(p.x + HW) / C, (p.z + HD) / C], trees = feats.filter(f => f.k === 'tree' && f.z < -63);
    /* a thing in a trunk steps straight out of it (small things only; what swims, flies or hangs is left) */
    let moved = 0;
    props.forEach(p => { if (!mine(p) || p.swim || p.hover || !/^(coconuts|ocean_seal_resting|wooden_bucket|seagull|ocean_crab|woven_baskets|spear|chicken|parrot|dodo|fern|skull_pile|fallen_log)$/.test(p.key)) return;
        for (let k = 0; k < 4; k++) { const t = trees.find(q => Math.hypot(q.x - p.x, q.z - p.z) < (p.key === 'ocean_seal_resting' ? 3.6 : 1.2)); if (!t) break; const need = p.key === 'ocean_seal_resting' ? 3.7 : 1.35, a = Math.hypot(p.x - t.x, p.z - t.z) > 0.05 ? Math.atan2(p.z - t.z, p.x - t.x) : 1; p.x = Math.round((t.x + Math.cos(a) * need) * 100) / 100; p.z = Math.round((t.z + Math.sin(a) * need) * 100) / 100; moved++; } });
    props.forEach(p => { if (p.key === 'banana_plant' && Math.hypot(p.x + 124.25, p.z + 253.75) < 2) p.x = Math.round((p.x - 2.8) * 100) / 100; });   // (the garden's plant grew where the ninja stands)
    /* the boulders on the scorched ring: dark, and sunk by the ground's fall under them */
    let rocks = 0;
    props.forEach(p => { if (!mine(p) || !/^psxg_rock_/.test(p.key) || !(p.h > 1.5)) return; const q = sq(p), i = Math.floor(q[0]), j = Math.floor(q[1]); if (i > 35 || j > 20) return;
        const fall = Math.hypot(hAt(i + 1, j) - hAt(i - 1, j), hAt(i, j + 1) - hAt(i, j - 1)) / 7; p.tint = [0.42, 0.39, 0.4]; p.y = Math.round((hAt(i, j) - Math.min(1.6, 0.15 + fall * p.h * 0.75)) * 100) / 100; p.sunk = true; rocks++; });
    /* THE DINOSAUR PADDOCK (x 38..52, y 37..51, the gate north at 45): 52 m of bare earth. A feeding place inside the gate, a shady wallow in the south-west, bones and rocks in the east. */
    const put = (key, i, j, o) => props.push(Object.assign({ key, x: rx(i), z: rz(j) }, o || {}));
    put('hay_rack', 42.5, 38.5, { face: 0 }); put('hay_bale', 41.5, 38.5, { face: 15 }); put('hay_bale', 41.5, 39.5, { face: 80 }); put('water_trough', 43.5, 38.4, { face: 0 }); put('mh_crate', 40.4, 38.35, { face: 20 }); put('mh_barrel', 40.4, 38.8);
    put('palm_tree', 39.5, 44.5, { h: 6.2, face: 20 }); put('palm_tree', 40.5, 45.5, { h: 5.2, face: 140 }); put('palm_tree', 39.5, 46.5, { h: 5.8, face: 260 });   // (props, not `tree` rows: a palm row may be swapped for a jungle tree, whose roots fill the wallow)
    put('banana_plant', 41.5, 44.5, { face: 40 }); put('tropical_bush', 40.5, 47.5, { face: 200 }); put('fallen_log', 42.2, 46.5, { face: 60 }); put('rf_rock_1', 41.5, 48.5, { y: -0.35, face: 30 });
    put('rf_rock_2', 51.5, 43.5, { y: -0.35, face: 80 }); put('rf_rock_1', 50.5, 42.5, { y: -0.35, face: 200 }); put('burnt_tree', 51.5, 41.5, { face: 40 }); put('fallen_log', 49.8, 43.4, { face: 100 }); put('skull_pile', 50.4, 41.5, { face: 20 });
    /* THE SOUTH LAWN and the west meadow, 60 m of plain grass: a resting place under palms in each, off the middle */
    put('palm_tree', 46.5, 57.5, { h: 6.4, face: 60 }); put('palm_tree', 47.5, 58.5, { h: 5.4, face: 210 }); put('fallen_log', 45.3, 58.2, { face: 110 }); put('rf_rock_2', 47.5, 57.5, { y: -0.35, face: 130 }); put('fern', 46.4, 58.6); put('fern', 45.6, 57.5, { face: 90 });
    put('rf_rock_2', 33.5, 45.5, { y: -0.35, face: 40 }); put('rf_rock_1', 34.5, 46.5, { y: -0.35, face: 250 }); put('banana_plant', 33.5, 46.5, { face: 120 }); put('fern', 34.6, 45.4); put('fallen_log', 32.4, 47.6, { face: 30 });
    /* THE GREAT BONES (12-28, THE BARE EDGES): the paddock's middle was 25 m of bare earth: the ribs of something far too big for it stand in the ground there */
    const bones = props.length; [[-40.5, 7.5], [-36.5, 9.5], [-32, 10], [-27.5, 8.5]].forEach(([x, h], i) => [-1, 1].forEach(q => props.push({ key: 'hb_giant_rib', x, z: -159.5 + q * 4.4, h, y: -0.7, face: q > 0 ? 0 : 180 })));
    props.slice(bones - 11).forEach(p => trees.forEach(t => { if (Math.hypot(t.x - p.x, t.z - p.z) < 3.4) errs.push(p.key + ' too near a tree at ' + sq(p)); }));
    if (errs.length) throw new Error('the Volcano Island: ' + errs.join('; '));
    return { moved, rocks };
}
module.exports = { island, volcano };
