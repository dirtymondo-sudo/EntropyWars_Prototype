/* snow-dress.js: THE SNOW FIELDS (2026-12-28, the weakest visuals, batch D): what stands in the empty snow of seven rooms. One table, one row a room, in the room's
   own metres; each zone tool lays its room at its end (bake-route.js through R5.js / L6.js, bake-camelot.js through N-room.js, bake-mountains.js, bake-beach.js
   through frozen.js). Repo tooling, never loaded by the game. The snow itself is not touched here: no new ground sheet, only the game's own ice.
   A field = a big thing seen from afar, smaller things about it, frost and drifts in its lee (thick beside it, thinning out), open snow left alone.
   dress(roomId, out): out.prop(row), out.free(x, z) (false on a way, a run, a wall, water: nothing of a belt is laid there), out.props (what already stands).
   Notes: docs/notes/areas-complexes.md "THE SNOW FIELDS". */
'use strict';
const r2 = v => Math.round(v * 100) / 100, D2 = Math.PI / 180;
const MINT = 0x4dffc3, ROSE = 0xff4fc8, TEAL = 0x35d8ff, VIOLET = 0x9a5cff, WARM = 0xffb566;
const FROST = ['rf_grass_5_frost', 'rf_grass_6_frost', 'rf_grass_4_frost', 'rf_grass_3_frost'];
const ROOMS = {
    /* THE POLAR TRAIL: a night train snowed in beside the east leg, its passengers' camps in front of it (the trail's own two camps); a city under the lake; the mammoth at the turn north */
    site_ow_r5: S => {
        S.put('snw_night_loco', 154, -127, { face: 0, y: -0.35 }); S.put('snw_night_coach', 138.6, -127, { face: 0, y: -0.75 }); S.put('snw_night_coach', 121.8, -127.2, { face: 2, y: -0.9 }); S.put('snw_night_coach', 104.6, -129.4, { face: 14, y: -1.0, pose: [0.13, 0, 0.02] });
        S.lamp(163, -126, 2.6, WARM, 2.2, 20); S.lamp(130, -121.5, 2.4, WARM, 1.6, 16); S.lamp(108, -122.5, 1.6, ROSE, 1.8, 17); S.lamp(146, -132.5, 2, TEAL, 1.6, 16);
        S.belt(104, -124.5, 1.5, 9, 40, 170, 16, 11); S.belt(121, -124.4, 0.8, 5, 20, 160, 12, 12); S.belt(138, -131, 1, 7, 200, 340, 13, 13); S.belt(161.5, -128, 2, 8, -70, 60, 10, 14);
        S.set([['home_leather_orange_suitcase', 126.4, -121.3, { face: 30 }], ['home_leather_brown_suitcase', 127.3, -121.9, { face: 300 }], ['home_suitcase_pack', 128.6, -121.6, { face: 160 }], ['luggage_cart', 124.2, -122.3, { face: 70 }], ['psx_armchair_1_2', 143.4, -118.6, { face: 200 }], ['home_gramophone', 145, -118.9, { face: 150 }], ['railway_lantern', 126.9, -120.6, {}]]);
        S.pane('snw_under_city', -80, 84.5, 24, 0.07); S.lamp(-80, 84, 1.2, ROSE, 1.5, 20); S.lamp(-66, 82, 1, TEAL, 1.4, 16);
        S.put('snw_mammoth_ice', 32, 64.5, { face: 270, h: 8 }); S.spire(27.5, 58.6, MINT, 2.4); S.spire(37.6, 69.8, VIOLET, 1.7); S.lamp(26, 66, 1.4, MINT, 1.9, 18); S.belt(33, 65, 5.2, 13, -60, 150, 24, 15); S.pool([[27, 63, 3.8, 2.2, 20], [30, 68.6, 3, 1.6, 100]]);
        S.spire(14.5, -8, TEAL, 2.6); S.spire(16.4, -10.4, ROSE, 1.5); S.belt(15, -9, 1.6, 9, 0, 200, 16, 16); S.pool([[12.6, -11.5, 3.2, 1.9, 60]]);
        S.put('snw_ice_booth', 226.6, -119.4, { face: 270 }); S.lamp(226.6, -117.6, 1.6, MINT, 1.8, 14); S.belt(226.6, -120.6, 1.3, 7, 170, 350, 14, 17); S.pool([[229.5, -116.6, 2.6, 1.5, 30]]);
        S.spire(-140, 36, MINT, 2.3); S.spire(-142.6, 38, TEAL, 1.4); S.belt(-140.6, 37, 1.4, 8, 0, 360, 15, 18); S.pool([[-137, 41, 3.4, 2, 10]]);
    },
    /* THE TRAIL TO THE SKI LODGE: a lit telephone box alone in the snow; a mammoth over the last bend */
    site_ow_l6: S => {
        S.put('snw_ice_booth', -52.5, -33.25, { face: 180 }); S.lamp(-50.8, -33.2, 1.6, MINT, 1.8, 14); S.belt(-53.8, -33.4, 1.3, 7, 90, 270, 15, 21); S.pool([[-49.6, -36, 2.4, 1.4, 70], [-54, -28.6, 2.6, 1.5, 10]]);
        S.put('snw_mammoth_ice', 34, -117.4, { face: 180, h: 6 }); S.lamp(34, -111.4, 1.2, TEAL, 1.7, 15); S.spire(29.4, -115, MINT, 1.8); S.belt(34, -118, 4, 9, 120, 420, 18, 22);
        S.spire(-31, -81.5, VIOLET, 2.1); S.spire(-29.2, -83.2, TEAL, 1.3); S.belt(-30.4, -82, 1.4, 6, 0, 360, 13, 23); S.pool([[-33.4, -79.6, 2.6, 1.6, 40]]);
    },
    /* THE SNOWY PINES: an ice organ at the head of the Drift Field and four snowmen come to hear it; a sleeper under the Frozen Tarn */
    site_prebuilt_camelot_ow_pines: S => {
        S.put('snw_ice_organ', -21, -94.6, { face: 180, y: -0.1 }); S.lamp(-21, -90.6, 1.8, VIOLET, 2.2, 17); S.lamp(-25.6, -93, 1, MINT, 1.3, 11); S.belt(-21, -95.4, 3.4, 9, 150, 390, 20, 31);
        [[-26.25, 'xmas_snowman', 32], [-22.75, 'xmas_snowman_2', 8], [-19.25, 'xmas_snowman_3', 350], [-15.75, 'xmas_snowman', 328]].forEach(q => S.put(q[1], q[0], -85.75, { face: q[2] }));
        S.pane('snw_under_sleeper', 61.2, -50.4, 15, 0.14); S.lamp(61, -50, 1.2, TEAL, 1.6, 16); S.spire(52.6, -41.2, MINT, 1.9); S.spire(71.4, -61.4, VIOLET, 1.7);
        S.spire(-46, 15.4, TEAL, 2.4); S.spire(-43.8, 17.2, ROSE, 1.4); S.belt(-45, 16.2, 1.5, 7, 0, 360, 15, 32); S.pool([[-41, 13.4, 3.2, 1.8, 15]]);
        S.spire(3, -112.4, MINT, 2.2); S.belt(3, -112.6, 1.4, 6.5, 0, 360, 14, 33); S.pool([[6.6, -114.6, 2.8, 1.7, 50]]);
    },
    /* THE LONG DESCENT: a breaker stopped in the middle of its fall beside the lodge's last slope, a surfboard left in it */
    site_prebuilt_shasta_ow_shasta: S => {
        S.put('snw_frozen_wave', 98.9, -32.2, { face: 180, h: 11.5, y: -0.3 }); S.lamp(98.9, -28, 2.2, TEAL, 2.2, 18); S.lamp(93.6, -24.6, 1.2, ROSE, 1.5, 13); S.put('surfboard_long', 95.4, -26.4, { face: 24 }); S.belt(98.9, -31, 7.6, 13, 20, 200, 18, 41);
        S.spire(58.6, -36.4, MINT, 2.6); S.spire(61, -37.6, VIOLET, 1.6); S.belt(59.4, -37, 1.6, 9, 0, 180, 16, 42);
        S.spire(-5, -36.4, TEAL, 2.6); S.spire(-7.6, -35.2, ROSE, 1.5); S.belt(-6, -36, 1.6, 9, 0, 180, 16, 43);
        S.pane('snw_under_sleeper', -130.6, -34.4, 9.5, 0.07); S.lamp(-130.6, -34, 1, VIOLET, 1.7, 14); S.belt(-130.6, -34.4, 5, 9, 0, 360, 14, 44);
        S.spire(-125, 34.2, MINT, 2.2); S.belt(-125, 34.4, 1.4, 6, 0, 360, 10, 45);
    },
    /* THE SKI MOUNTAIN, off its runs: a saucer nose down in the west glade, a mammoth on the high shoulder, one lit telephone box at the end of the High Pass */
    site_prebuilt_shasta_ow_lodge: S => {
        S.put('ship_grey', -219.6, -61.4, { face: 40, y: 0.6, pose: [0.36, 0, 0.2], mid: 2.2, noSeat: true }); S.lamp(-219.6, -55, 1.4, MINT, 2.4, 19); S.lamp(-226, -63, 1.4, MINT, 1.6, 13); S.lamp(-212.6, -64, 1.2, ROSE, 1.5, 13); S.belt(-219.6, -62, 6.4, 13, 0, 360, 30, 51); S.spire(-226.4, -73.6, TEAL, 2);
        S.put('snw_mammoth_ice', 98.9, -176.6, { face: 180, h: 7 }); S.lamp(98.9, -169.6, 1.4, TEAL, 1.9, 16); S.belt(98.9, -177, 4.6, 10, 100, 440, 18, 52);
        S.put('snw_ice_booth', 64, -200.6, { face: 270 }); S.lamp(64, -198.8, 1.6, MINT, 1.9, 15); S.belt(64, -202, 1.3, 9, -20, 200, 18, 53);
        S.pane('snw_under_sleeper', -264.6, 105.6, 9.5, 0.07); S.lamp(-264.6, 105.6, 1, VIOLET, 1.7, 14); S.belt(-264.6, 105.6, 5, 8, 0, 360, 12, 54);
        S.spire(-166, 81.6, TEAL, 2); S.belt(-166.4, 81.6, 1.3, 5, 0, 360, 9, 55);
    },
    /* THE NORTH POLE: the whale under the lake; a carousel frozen on its own ground past the North Hole */
    site_prebuilt_northpole_plots: S => {
        S.pane('snw_under_leviathan', -88, 26.4, 25, 0.13); S.lamp(-88, 26, 1.2, TEAL, 1.7, 22);
        S.put('carousel', 76, 50, { h: 5.4, face: 20, light: { color: ROSE, intensity: 2.2, dist: 20, y: 2.6 } }); S.pool([[76, 50, 7.4, 6.8, 0], [68, 55, 3.4, 2, 40], [86, 42.6, 3, 1.8, 110]]);
        S.spire(97.4, 36.6, MINT, 3); S.spire(94.6, 35.2, TEAL, 1.8); S.spire(92, 57.6, VIOLET, 2.7);
        S.belt(76, 50, 6.4, 14, 20, 200, 26, 61); S.belt(96.4, 36, 1.8, 7, 0, 360, 14, 62); S.belt(92, 57.6, 1.6, 7, 0, 360, 13, 63);
        S.set([['xmas_snowman_2', 71.75, 57.75, { face: 150 }], ['xmas_snowman_3', 82.25, 43.75, { face: 320 }], ['balloons', 82.25, 54.25, {}], ['xmas_gift', 80.6, 52.6, { face: 30 }], ['xmas_gift_3', 81.2, 53.3, { face: 80 }]]);
        [[57.75, 54.25], [101.5, 50.75], [105, 33.25]].forEach((q, i) => S.put('ice_block', q[0], q[1], { face: 40 + i * 70 }));
    },
    /* THE FROZEN SEA: a breaker stopped over the shelf; a whale, a city and a sleeper under the clear floes */
    site_prebuilt_bermuda_ow_frozen: S => {
        S.put('snw_frozen_wave', 17.4, 38.6, { face: 270, h: 13, y: -0.4 }); S.lamp(11, 38.6, 2.4, TEAL, 2.3, 21); S.lamp(12, 46, 1.2, VIOLET, 1.5, 14); S.put('surfboard_fish', 9.6, 43.4, { face: 40 }); S.belt(18, 38.6, 8, 14, -80, 80, 20, 71);
        S.pane('snw_under_leviathan', -41.1, 34.2, 17, 0.1); S.lamp(-41, 34, 1.2, TEAL, 1.6, 17);
        S.pane('snw_under_city', 55.4, 53.4, 17, 0.1); S.lamp(55, 53, 1.2, ROSE, 1.6, 17); S.pane('snw_under_sleeper', 98.9, 34.2, 15, 0.1); S.lamp(99, 34, 1.2, VIOLET, 1.6, 16);
        S.spire(-101, 55, MINT, 2.8); S.spire(-98.4, 56.8, TEAL, 1.6); S.belt(-100, 55.6, 1.6, 8, 0, 360, 14, 72); S.spire(81.6, -51.4, ROSE, 2.4); S.belt(81.6, -51.4, 1.6, 7, 0, 360, 12, 73);
        S.spire(-69.4, -53.6, VIOLET, 2.6); S.belt(-69.4, -53.6, 1.6, 7, 0, 360, 12, 74);
    },
};
exports.rooms = Object.keys(ROOMS);
exports.dress = (id, out) => { const fn = ROOMS[id]; if (!fn) throw new Error('snow-dress: no row for ' + id);
    const laid = []; let n = 0;
    const put = (key, x, z, o) => { out.prop(Object.assign({ key, x: r2(x), z: r2(z) }, o || {})); laid.push([x, z, 1.2]); n++; };
    const S = { put, set: rows => rows.forEach(q => put(q[0], q[1], q[2], q[3])),
        lamp: (x, z, y, color, intensity, dist) => { out.prop({ key: 'light_glow', x: r2(x), z: r2(z), noBlock: true, light: { color, intensity, dist, y } }); n++; },
        /* a spire of the zones' own blue ice with a coloured lamp at its foot */
        spire: (x, z, color, h) => { put('ant_serac', x, z, { h: r2(h * 1.35), face: Math.round(Math.abs(x * 37 + z * 11)) % 360, y: -0.12 }); S.lamp(x, z + h * 0.62, 0.9, color, 1.7, r2(8 + h * 3)); },
        pane: (key, x, z, span, y, face) => { out.prop({ key, x: r2(x), z: r2(z), span, y, face: face || 0, noBlock: true, noSeat: true }); n++; },
        /* bare ice blown clean: [x, z, radius, , turn] a patch */
        pool: rows => rows.forEach((q, i) => S.pane('snw_ice_pool', q[0], q[1], r2(Math.sqrt(q[2] * q[3]) * 2.9), 0.05 + i * 0.012, q[4] * 1)),
        /* the lee: from r0 to r1 m, between two angles (0 = +x, 90 = +z), thick at the foot: heaps first, then brush and stones, frost last */
        belt: (cx, cz, r0, r1, a0, a1, count, seed) => { let t = seed * 7919 + 13; const R = () => { t = (t * 1103515245 + 12345) % 2147483648; return t / 2147483648; };
            for (let i = 0; i < count; i++) for (let k = 0; k < 9; k++) { const u = Math.pow((i + R()) / count, 1.5), r = r0 + (r1 - r0) * u, a = (a0 + (a1 - a0) * R()) * D2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
                const heap = i < count * 0.3, rad = heap ? 1.3 : 0.55; if (!out.free(x, z) || !out.free(x + rad, z) || !out.free(x - rad, z) || !out.free(x, z + rad) || !out.free(x, z - rad)) continue;
                if (laid.some(q => Math.hypot(q[0] - x, q[1] - z) < rad + q[2] * 0.6) || out.props.some(q => q.x != null && Math.hypot(q.x - x, q.z - z) < rad + 0.7)) continue;
                const face = Math.round(R() * 360);
                if (heap) out.prop({ key: 'snow_heap', x: r2(x), z: r2(z), face, span: r2(3.4 - u * 2 - R() * 0.8), y: -0.1 });
                else if (i % 5 === 2) out.prop({ key: i % 2 ? 'psxg_rock_2' : 'psxg_rock_3', x: r2(x), z: r2(z), face });
                else if (i % 7 === 4) out.prop({ key: 'psxg_dead_bush_' + (1 + i % 2), x: r2(x), z: r2(z), face });
                else out.prop({ key: FROST[Math.floor(R() * 4)], x: r2(x), z: r2(z), face });
                laid.push([x, z, rad]); n++; break; } } };
    fn(S); return n; };
