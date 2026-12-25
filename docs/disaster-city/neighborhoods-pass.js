/* THE NEIGHBOURHOODS PASS (2026-12-25, mondo: "Disaster City is the most developed, but even it could use some polish with the specific placement of
   stuff"): Southside (R), Industrial (I), Sports + Culture (S) and Entertainment (E). The bake calls it on the FINISHED room (after the spread, before the
   place pass and the clear walk), so every number here is a place in the room as it is walked. What it does:
     1 the pieces that stood nowhere in particular go where they belong (MOVES), a car on a lawn gets the drive it stands on (DRIVES);
     2 a row of planter boxes 3.5 m apart is pushed together in pairs, a row of the same dumpster is mixed with what else stands in such a yard,
       the second drinks machine of a front becomes a phone or a news rack;
     3 a lamp out in the middle of a lawn or a yard goes to the edge of the nearest walk;
     4 the bare yards get a use (ADDS), from pieces the city already has;
     5 Stadium Drive runs through to the avenue, the coast road turns its corner whole, the taxi rank's stub is pavement.
   Nothing is dropped. A row that finds nothing at its place is printed (the room moved under it: fix the row). DC_HOOD_LOG=1 prints what it did. */
const C = 3.5, r3 = v => Math.round(v * 1000) / 1000;
const BOX = { R: [-350, 168, -182, 336], S: [-98, 168, 70, 336], I: [112, 168, 280, 336], E: [112, -252, 280, -84] };
const inBox = (b, x, z) => x >= b[0] && x < b[2] && z >= b[1] && z < b[3];
const PAVE = 1, SOIL = 2, SLAB = 3, ROAD = 0;                                         // the paint sheet's codes (pal index + 1; 0 = the room's floor, asphalt)

/* [key, from x, z, to x, z, face] (face left out = as it was) */
const MOVES = [
    /* the stadium's six team benches looked into the stands: they look at the pitch */
    ['park_bench', -70, 232.1, -70, 232.1, 180], ['park_bench', -70, 271.9, -70, 271.9, 0], ['park_bench', -56, 232.1, -56, 232.1, 180], ['park_bench', -56, 271.9, -56, 271.9, 0], ['park_bench', -42, 232.1, -42, 232.1, 180], ['park_bench', -42, 271.9, -42, 271.9, 0],
    /* Southside */
    ['dumpster', -327.25, 201.25, -344.75, 229.25, 84], ['garbage_bags', -329, 201.1, -344.9, 231.4],       // off the church's front lawn, to the Community kitchen's bins
    ['vending_machine', -185.99, 327.25, -212.9, 281.6, 90],                                                // alone on a lawn: by the bus shelter
    ['quarter_pipe', -218.75, 302.75, -222.1, 323.6, 90], ['quarter_pipe', -218.75, 323.75, -222.1, 327.8, 90],   // one ramp stood on the ball court, one alone on the lawn: side by side against the wall, a skate pad in front
    ['bus_shelter', -344.75, 285.25, -191.6, 287, 270],                                                     // a shelter on a lawn with no road: the bus stop's other kerb
    /* Entertainment */
    ['dumpster', 152.25, -96.25, 155.75, -85.75, 0], ['popcorn_cart', 165.15, -135.25, 161, -138.3, 180],
    ['planter', 124.25, -89.25, 120.75, -85.75, 0],
    /* Industrial */
    ['wrapped_pallet', 166.25, 288.75, 158.6, 285.25, 0], ['tire_stack', 160.25, 277.35, 158.9, 280.2], ['psx_metal_barrel_mp_2', 165.1, 284.75, 165.3, 282.6],
    ['traffic_barrel', 141.75, 302.75, 144.6, 307.9], ['traffic_barrel', 145.25, 306.25, 147.3, 308],
    ['con_wooden_light_ladder', 187.85, 294.25, 181.6, 287.55, 180],                                        // a ladder that leaned on nothing
    ['psx_metal_barrel_mp_0', 264.75, 307.1, 269.6, 306.2],                                                 // (its square is road now)
    ['psx_wooden_crate_1', 155.75, -152.25, 154.7, -153.5], ['psx_wooden_crate_1', 152.25, -89.25, 153.4, -86.8], ['psx_wooden_crate_1', 236.25, -193.5, 237.4, -195.6],
    ['power_pole', 252, 311.85, 251, 313.2]
];
/* a drive under a parked car: the squares [x0, z0, x1, z1) painted from the lawn to the slab */
const DRIVES = [
    [-304.5, 192.5, -301, 199.5], [-241.5, 213.5, -238, 220.5], [-325.5, 238, -322, 252], [-343, 245, -332.5, 248.5], [-346.5, 168, -332.5, 171.5],
    [-192.5, 196, -185.5, 199.5], [-262.5, 294, -259, 311.5], [-294, 294, -290.5, 301], [-220.5, 280, -217, 287], [-217, 283.5, -213.5, 287],
    [-224, 318.5, -217, 336], [-192.5, 283.5, -189, 290.5]
];
const ADDS = [
    /* Southside: the hot dog stand on the bare forecourt gets somewhere to eat; the corner by the highway its trees */
    { key: 'picnic_table', x: -187.25, z: 226.2, face: 78 }, { key: 'picnic_table', x: -184.1, z: 230.4, face: 8 }, { key: 'metal_trash_can', x: -189.6, z: 228.6 },
    /* Entertainment, the Backstage yard: a crew at work beside its truck */
    { key: 'car_truck', x: 198.6, z: -202.6, face: 0 }, { key: 'con_wooden_dark_large_box', x: 203, z: -207.6, face: 96 }, { key: 'con_wooden_dark_large_box', x: 204.9, z: -206.6, face: 12 },
    { key: 'costume_rack', x: 208.4, z: -207.4, face: 176 }, { key: 'costume_rack', x: 210.7, z: -207, face: 190 }, { key: 'studio_light', x: 210.4, z: -201.4, face: 225 },
    { key: 'film_camera', x: 206.8, z: -196.2, face: 20 }, { key: 'directors_chair', x: 209, z: -195.4, face: 340 }, { key: 'directors_chair', x: 210.3, z: -195.8, face: 325 },
    { key: 'pa_speaker', x: 202.1, z: -203.2, face: 90 }, { key: 'pa_speaker', x: 202.2, z: -202.4, face: 98 },
    /* its loading corner by the studio */
    { key: 'car_pack_8', x: 223.4, z: -178.9, face: 0 }, { key: 'wrapped_pallet', x: 227.6, z: -181.9, face: 6 }, { key: 'wrapped_pallet', x: 229.2, z: -181.6, face: 352 }, { key: 'cable_drum', x: 235.9, z: -175.2, face: 30 },
    { key: 'con_wooden_dark_large_box', x: 236.3, z: -181.4, face: 88 }, { key: 'cardboard_boxes', x: 226.9, z: -178.7, face: 40 },
    /* the Cabaret's yard: tables by the popcorn cart */
    { key: 'picnic_table', x: 159.4, z: -133.2, face: 12 }, { key: 'picnic_table', x: 165.9, z: -131.4, face: 97 }, { key: 'picnic_table', x: 170.6, z: -135.6, face: 24 },
    /* the Arcade's yard, on the way to the boardwalk: the high striker and somewhere to sit */
    { key: 'high_striker', x: 241.9, z: -132.9, face: 60 }, { key: 'picnic_table', x: 246.8, z: -139.9, face: 100 }, { key: 'picnic_table', x: 251.6, z: -134.6, face: 15 },
    /* Sports: the practice lawn has a practice on it */
    { key: 'tackling_sled', x: 43.6, z: 204.9, face: 285 }, { key: 'ball_cart', x: 46.6, z: 197.4, face: 20 }, { key: 'football', x: 45.4, z: 198.4, face: 30 }, { key: 'football', x: 46.9, z: 199.1, face: 110 },
    { key: 'traffic_cone', x: 40.6, z: 203.4 }, { key: 'traffic_cone', x: 40.9, z: 206.2 }
];
const TREES = [[-187.25, 331.25, 'tree_2', 4.3], [-183.75, 327.75, 'tree', 3.9], [-187.25, 205.25, 'tree_3', 3.8],
    [64.75, 297.5, 'tree_2', 4.4], [61.25, 301, 'tree_3', 3.7], [68.25, 301, 'tree', 4]];

module.exports = function (o) {
    const { room, LOG } = o, props = room.props, T = room.terrain, say = [], tally = {}, n = k => { tally[k] = (tally[k] || 0) + 1; };
    const dOf = q => Object.keys(BOX).find(d => inBox(BOX[d], q.x, q.z)), free = q => !q.y && !(q.floor && !/ladder|vending/.test(q.key));
    const at = (key, x, z, r) => { let b = null, bd = r || 0.8; props.forEach(q => { if (q.key !== key) return; const d = Math.hypot(q.x - x, q.z - z); if (d < bd) { bd = d; b = q; } }); return b; };
    /* the paint sheet */
    const P = T.paint, buf = Buffer.from(P.d, 'base64'), pi = (x, z) => Math.round((z - P.z0) / P.res) * P.nx + Math.round((x - P.x0) / P.res), sheet = (x, z) => buf[pi(Math.floor(x / C) * C + C / 2, Math.floor(z / C) * C + C / 2)];
    const paint = (x0, z0, x1, z1, v, from) => { for (let z = z0 + C / 2; z < z1; z += C) for (let x = x0 + C / 2; x < x1; x += C) { const i = pi(x, z); if (from != null && buf[i] !== from) { say.push('paint at ' + x + ', ' + z + ' is ' + buf[i] + ', not ' + from); continue; } buf[i] = v; n('paint'); } };

    MOVES.forEach(m => { const q = at(m[0], m[1], m[2]); if (!q) { say.push('no ' + m[0] + ' at ' + m[1] + ', ' + m[2]); return; } q.x = m[3]; q.z = m[4]; if (m[5] != null) q.face = m[5]; n('moved'); });
    DRIVES.forEach(d => paint(d[0], d[1], d[2], d[3], SLAB, SOIL));

    /* rows: the same key on one line, a step apart */
    const rows = (key, step, d) => { const out = []; ['x', 'z'].forEach(a => { const b = a === 'x' ? 'z' : 'x', used = new Set();
        const L = props.filter(q => q.key === key && free(q) && dOf(q) === d && !q._row).sort((p, q) => p[b] - q[b] || p[a] - q[a]);
        L.forEach(q => { if (used.has(q)) return; const run = [q]; for (;;) { const l = run[run.length - 1], nx = L.find(p => !used.has(p) && Math.abs(p[b] - l[b]) < 0.05 && Math.abs(p[a] - l[a] - step) < 0.05); if (!nx) break; run.push(nx); }
            if (run.length > 1) { run.forEach(p => { used.add(p); Object.defineProperty(p, '_row', { value: 1, configurable: true }); }); out.push({ a, run }); } }); }); return out; };
    'RISE'.split('').forEach(d => rows('planter', C, d).forEach(r => { r.run.forEach((q, i) => { if (i === r.run.length - 1 && i % 2 === 0) return; q[r.a] = r3(q[r.a] + (i % 2 ? -0.75 : 0.75)); }); n('planterRows'); }));
    /* the dumpster rows: every second one becomes another thing that waits in such a yard, the ones that stay stand a little off the line */
    const MIX = { I: [['con_metal_darkblue_small_dumpster_wheels', 90], ['wrapped_pallet', 0], ['con_metal_blue_small_empty_dumpster', 90], ['cable_drum', 0]], E: [['con_wooden_dark_large_box', 0], ['con_metal_darkblue_small_dumpster_wheels', 90]] };
    const SMALL = { I: ['con_fuel_barrel_01', 'con_fuel_barrel_03', 'con_blue_barrel'], E: ['cardboard_boxes'] }; let mi = 0, si = 0;
    ['I', 'E'].forEach(d => { rows('dumpster', 2 * C, d).forEach(r => { const box = [Math.min(...r.run.map(q => q.x)) - 4, Math.min(...r.run.map(q => q.z)) - 4, Math.max(...r.run.map(q => q.x)) + 4, Math.max(...r.run.map(q => q.z)) + 4];
        r.run.forEach((q, i) => { const f = q.face || 0; if (i % 2 === 0) { q.face = (f + [5, 354, 3, 357][(mi + i) % 4]) % 360; return; } const k = MIX[d][mi++ % MIX[d].length]; q.key = k[0]; q.face = (f + k[1] + [4, 355][mi % 2]) % 360; n('mixed'); });
        let j = 0; props.forEach(q => { if (!/^(traffic_barrel|psx_wooden_crate_1)$/.test(q.key) || q.y || q.floor || !inBox(box, q.x, q.z)) return; if (j++ % 2 === 0) { q.key = SMALL[d][si++ % SMALL[d].length]; q.face = (si * 47) % 360; } const l = r.a === 'x' ? 'z' : 'x'; q[r.a] = r3(q[r.a] + [0.5, -0.45, 0.3][j % 3]); q[l] = r3(q[l] + [0.35, -0.4, -0.2][j % 3]); n('mixed'); }); }); });
    /* the drinks machines: one a front; its twin along the same wall is a phone, a news rack, the other machine */
    const TWIN = ['newspaper_rack', 'public_phone', 'psx_vending_machine_1']; let ti = 0;
    { const L = props.filter(q => q.key === 'vending_machine' && dOf(q) === 'E' && !q.y); L.forEach((q, i) => { if (q.key !== 'vending_machine') return; const t = L.find((p, j) => j > i && p.key === 'vending_machine' && Math.abs((p.face || 0) - (q.face || 0)) < 1 && Math.hypot(p.x - q.x, p.z - q.z) < 17); if (t) { t.key = TWIN[ti++ % TWIN.length]; delete t.y; n('machines'); } }); }
    [['popcorn_cart', 140.75, -172.75, 'hot_dog_stand', 270], ['popcorn_cart', 214.75, -97.2, 'hot_dog_stand', 0], ['popcorn_cart', 125.1, -141.75, 'newspaper_rack', 90]].forEach(s => { const q = at(s[0], s[1], s[2], 3); if (!q) { say.push('no ' + s[0] + ' at ' + s[1] + ', ' + s[2]); return; } q.key = s[3]; q.face = s[4]; n('carts'); });

    ADDS.forEach(a => { props.push(Object.assign({}, a)); n('added'); });
    TREES.forEach(t => { if (sheet(t[0], t[1]) !== SOIL) { say.push('a tree off the soil at ' + t[0] + ', ' + t[1]); return; } T.features.push({ k: 'tree', x: t[0], z: t[1], kind: t[2], h: t[3] }); n('trees'); });

    /* THE ROADS. Stadium Drive (z 315) stopped at a pavement 14 m short of the avenue; the coast road's corner had strips of
       pavement, a lamp and a pole in it; the taxi rank had 3.5 m of asphalt behind the kerb. */
    const ST = T.gen.streets, end = (x, z) => ST.find(s => s.w === 14 && s.pts.some((p, i) => (i === 0 || i === s.pts.length - 1) && p[0] === x && p[1] === z)), lampAt = (x, z) => T.gen.lamps.find(l => Math.hypot(l.x - x, l.z - z) < 0.6);
    { const s = end(49, 315); if (s) { s.pts[s.pts.length - 1] = [80.5, 315]; paint(59.5, 308, 73.5, 322, ROAD, PAVE); const l = lampAt(59.85, 311.5); if (l) Object.assign(l, { x: 66.5, z: 322.35, nx: 0, nz: 1 }); else say.push('no lamp at the South Gate'); n('roads'); } else say.push('Stadium Drive does not end at 49, 315'); }
    { const s = end(259, 315); if (s) { s.pts.push([276.5, 315]); paint(255.5, 304.5, 266, 308, ROAD, PAVE); paint(252, 311.5, 262.5, 318.5, ROAD, PAVE); paint(252, 318.5, 255.5, 322, ROAD, PAVE);
        const a = lampAt(255.5, 311.85); if (a) Object.assign(a, { x: 251.65, z: 318.5, nx: -1, nz: 0 }); else say.push('no lamp in the coast road'); n('roads'); } else say.push('the coast road does not end at 259, 315'); }
    paint(122.5, -112, 126, -98, PAVE, ROAD);

    /* THE YARD LAMPS: a lamp in the middle of a lawn or a yard (the generator's spot: a quarter of the way in) goes to the nearest edge of a walk */
    const near = (x, z) => props.some(q => !q.y && Math.hypot(q.x - x, q.z - z) < 1.7) || T.features.some(f => f.k === 'tree' && Math.hypot(f.x - x, f.z - z) < 1.6);
    /* (an arm reaches the other way from n) */
    T.gen.lamps.forEach(l => { const d = dOf(l); if (!d || Math.abs(l.nx) === 1 || Math.abs(l.nz) === 1) return; const here = sheet(l.x, l.z); if (here === PAVE || here === ROAD) return;
        let best = null; const cx = Math.floor(l.x / C), cz = Math.floor(l.z / C);
        for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (cx + i) * C + C / 2, z = (cz + j) * C + C / 2; if (sheet(x, z) !== here) continue;
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(v => { if (sheet(x + v[0] * C, z + v[1] * C) !== PAVE || (o.wall && o.wall(x, z, x + v[0] * C, z + v[1] * C))) return; for (const s of [0, 1.1, -1.1]) { const px = x + v[0] * 1.3 + v[1] * s, pz = z + v[1] * 1.3 + v[0] * s, dd = Math.hypot(px - l.x, pz - l.z); if ((!best || dd < best.dd - 0.01) && !near(px, pz)) best = { dd, x: px, z: pz, v }; } }); }
        if (!best) { say.push('a yard lamp stays at ' + l.x + ', ' + l.z); return; } if (LOG) console.log('THE NEIGHBOURHOODS: lamp ' + l.x + ', ' + l.z + ' -> ' + r3(best.x) + ', ' + r3(best.z)); Object.assign(l, { x: r3(best.x), z: r3(best.z), nx: 0 - best.v[0], nz: 0 - best.v[1] }); n('lamps'); });

    P.d = buf.toString('base64'); props.forEach(q => { if (q._row) delete q._row; });
    return { tally, say };
};
