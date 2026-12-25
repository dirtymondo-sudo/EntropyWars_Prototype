/* DISASTER CITY, THE PLACED STREET (2026-12-25, mondo: "even it could use some polish with the specific placement of stuff"). Read by
   `node bake-disaster-city.js` on the FINISHED room (after the spread and the harbour, just before THE CLEAR WALK, sidewalk-pass.js) and by
   nothing else; repo-only tooling, never loaded by the game.

   The shared street dressing was sprinkled by rule: a pot 4.4 m left of a door and 2.6 m right of it, a bin alone against a fence, a globe lamp
   beside a street lamp, a power box in front of a doorway (the guard for that sat inside a comment in props.js until today). A real street is
   dressed in GROUPS, and a thing stands where it is used:
     THE DOORS     nothing in the ground a door opens on (its width and a stride, 3 m out); the door pots and urns stand as a PAIR, the same way off
                   on both sides of the door
     THE BENCHES   a bench looks at open ground, never at a wall; the bin that stood alone stands at a bench's end, a pot at the other
     THE RACKS     a newspaper rack is by a bus shelter, a kerb or a door's wall, not in the middle of a yard
     THE LAMPS     a globe lamp beside a street lamp lights nothing: the globe lamps stand in pairs at the big doors
     THE STAIRS    no bus shelter at the foot of a stair: it slides along its kerb, its bin with it
     THE BEDS      the shared `planter` is a bare box of soil: every one of the city's gets a clipped hedge (Hero Plaza's had theirs since 11-16, H.js
                   `last`; those rows are written again here, where their planters now stand)
     THE BACK      power boxes, cabinets, fans: on a wall with no door in it when the building has one, together
   It MOVES props. It never adds or drops one (the beds' hedges are the only new rows); a piece with no better place stays where it is and is counted (`stay`).
   ON = the districts it works in. A district thread that wants it adds its letter.
   Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE PLACED STREET". */
'use strict';
const PROPS = require('./props.js');
const { SIZE, solids, foot, sat, obb, bbOf, Grid } = PROPS;
const D2R = Math.PI / 180;
const ON = 'CFUHRISE';
/* where each district's block starts in the finished room (move.js `to`, spread.js `map`) and how wide it is */
const BLOCK_X = [-350, -98, 112], BLOCK_Z = [-252, -42, 168], BLOCK = 168;
const POT = 'psx_planter_pot_mp_1_full', BENCH = /^(city_bench|park_bench|iron_garden_bench)$/, BACK = /^(utility_box|ind_panel|ind_vent)$/;

/* single spots no rule finds, by hand, in the finished room's metres: [key, x, z, to x, to z, face] */
const HAND = [
    ['school_bus', -330.5, -92.75, -330.75, -99.75, null],   // Transit square: the bus stood across the two shop doors behind it; it stands at the shelters, under the terminal's roof
];
/* the hedge of a bed, by district: [length, height, depth, tint] (one height a district, so the beds of two districts in sight of each other differ) */
const HEDGE = { R: [1.6, 0.44, 0.62, 0xd2dcc0], I: [1.6, 0.66, 0.56, 0xc4cdb8], S: [1.74, 0.5, 0.7, 0xffffff], C: [1.74, 0.42, 0.78, 0xffffff], F: [1.6, 0.78, 0.6, 0xc8d8c8], U: [1.74, 0.5, 0.82, 0xffffff], H: [1.74, 0.55, 0.78, 0xffffff], E: [1.74, 0.6, 0.78, 0xffffff] };

module.exports = function placePass(o) {
    const { props, features, REPO } = o, MOVE = require('./move.js'), r3 = v => Math.round(v * 1000) / 1000, LOG = !!o.LOG;
    const distOf = (x, z) => { for (const k in MOVE.to) { const X = BLOCK_X[MOVE.to[k][0]], Z = BLOCK_Z[MOVE.to[k][1]]; if (x >= X && x < X + BLOCK && z >= Z && z < Z + BLOCK) return k; } return null; };
    const works = (x, z) => { const d = distOf(x, z); return d && ON.indexOf(d) >= 0 ? d : null; };
    const fc = new Map(), feet = (x, z) => { const k = Math.round(x * 8) * 100003 + Math.round(z * 8); let v = fc.get(k); if (v === undefined) { v = o.feet(x, z); if (v == null || v !== v) v = null; fc.set(k, v); } return v; };
    const faceOf = (dx, dz) => Math.round((Math.atan2(dx, -dz) / D2R + 360) % 360), faceX = (dx, dz) => Math.round((Math.atan2(-dz, -dx) / D2R + 360) % 360);

    /* ── the buildings, their boxes and their doors ── */
    const blds = [], doors = [];
    features.forEach(f => { if (f.k !== 'texbuilding' || !(f.w > 0) || !(f.d > 0)) return;
        const a = (f.rot || 0) * D2R, cs = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), t = sn !== 0, hx = (t ? f.d : f.w) / 2, hz = (t ? f.w : f.d) / 2;
        const b = { id: f.id, x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz, sides: new Set() }; blds.push(b); if (!f.hollow) return;
        /* a point of the plan in the building's own frame (lx along the front, lz out of it) */
        const at = (lx, lz) => [f.x + lx * cs - lz * sn, f.z + lx * sn + lz * cs];   // three-renderer.js _hqArchDoorGrid's own frame
        const door = (lx, lz, ux, uz, w, main) => { const p = at(lx, lz), n = [ux * cs - uz * sn, ux * sn + uz * cs].map(v => Math.round(v)); doors.push({ b, id: f.id, x: p[0], z: p[1], n, w, main }); b.sides.add(n.join()); };
        const L = Math.max(2, f.w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols, col = (+f.door >= 1) ? Math.min(cols - 1, Math.round(+f.door) - 1) : Math.floor((cols - 1) / 2);
        door(f.doorLx != null ? f.doorLx : -L / 2 + (col + 0.5) * cw, f.d / 2, 0, 1, f.doorW || (f.leafDouble ? 2.1 : 1.2), true);
        (f.gaps || []).forEach(g => { const u = g.u || 0, w = g.w || 1.2;
            if (g.side === 'f') door(u, f.d / 2, 0, 1, w); else if (g.side === 'b') door(u, -f.d / 2, 0, -1, w); else if (g.side === 'l') door(-f.w / 2, u, -1, 0, w); else if (g.side === 'r') door(f.w / 2, u, 1, 0, w); }); });
    const BG = Grid(28); blds.forEach(b => BG.add({ bb: b, b }));
    const bldAt = (x, z, pad) => { const e = pad || 0; for (const g of BG.near({ x0: x - e, x1: x + e, z0: z - e, z1: z + e })) if (x > g.b.x0 - e && x < g.b.x1 + e && z > g.b.z0 - e && z < g.b.z1 + e) return g.b; return null; };

    /* ── what stands: the built things, the doors' own ground, the props ── */
    const S = solids({ features, lamps: o.lamps, busStops: o.busStops, signals: o.signals }), G = Grid(14);
    doors.forEach(d => { const hw = d.w / 2 + 0.3, P = obb(d.x + d.n[0] * 1.5, d.z + d.n[1] * 1.5, d.n[0] ? 1.5 : hw, d.n[0] ? hw : 1.5, 0); d.poly = P; S.push({ type: 'doorway', id: d.id, poly: P, bb: bbOf(P) }); });
    /* a tree's bed in paving and its raised kerb (terrain.beds: a side of the bed + the way into it): nothing is set on the kerb or in the bed */
    (o.beds || []).forEach(b => { const nx = b[4], nz = b[5], x0 = Math.min(b[0], b[2]) - 0.3, x1 = Math.max(b[0], b[2]) + 0.3, z0 = Math.min(b[1], b[3]) - 0.3, z1 = Math.max(b[1], b[3]) + 0.3, d = 3.2; const X0 = x0 + (nx < 0 ? -d : 0), X1 = x1 + (nx > 0 ? d : 0), Z0 = z0 + (nz < 0 ? -d : 0), Z1 = z1 + (nz > 0 ? d : 0);
        const P = obb((X0 + X1) / 2, (Z0 + Z1) / 2, (X1 - X0) / 2, (Z1 - Z0) / 2, 0); S.push({ type: 'bed', poly: P, bb: bbOf(P) }); });
    S.forEach(s => G.add(s));
    const PG = Grid(7), rec = new Map(), put = q => { const P = foot(REPO, q, q.x, q.z, 0), r = { poly: P, bb: bbOf(P), q }; rec.set(q, r); PG.add(r); }, lift = q => { const r = rec.get(q); if (r) r.q = null; };
    const outside = q => !(typeof q.y === 'number' && (q.y >= 0.6 || q.y <= -0.5)) && typeof q.wall !== 'string' && !/street_drain|rug|doormat/.test(q.key) && !bldAt(q.x, q.z) && feet(q.x, q.z) != null;
    const all = props.filter(q => q && typeof q.x === 'number' && q.x > BLOCK_X[0] - 60 && q.x < BLOCK_X[2] + BLOCK + 60);
    all.forEach(q => { if (!(typeof q.y === 'number' && q.y >= 2.2) && !/street_drain/.test(q.key)) put(q); });
    const mine = all.filter(q => works(q.x, q.z) && outside(q));

    /* null = the piece may stand at (x, z); else what it meets */
    const clash = (q, x, z, face, y0, pad) => {
        const row = Object.assign({}, q, { face }), P = foot(REPO, row, x, z, pad == null ? 0.06 : pad), bb = bbOf(P);
        for (const s of G.near(bb)) { if (s.bb.x1 < bb.x0 || s.bb.x0 > bb.x1 || s.bb.z1 < bb.z0 || s.bb.z0 > bb.z1) continue; if (sat(P, s.poly) > 0.02) return s.type; }
        for (const r of PG.near(bb)) { if (!r.q || r.q === q || r.bb.x1 < bb.x0 || r.bb.x0 > bb.x1 || r.bb.z1 < bb.z0 || r.bb.z0 > bb.z1) continue; if (sat(P, r.poly) > 0.02) return 'prop'; }
        for (const c of foot(REPO, row, x, z, 0).concat([[x, z]])) { const f = feet(c[0], c[1]); if (f == null) return 'mass'; if (Math.abs(f - y0) > 0.12) return 'step'; if (o.road(c[0], c[1])) return 'road'; if (o.wet && o.wet(c[0], c[1])) return 'water'; }
        return null; };
    const tally = { seen: mine.length, doorCleared: 0, doorPairs: 0, benchTurnedOut: 0, benchEnds: 0, racks: 0, globes: 0, back: 0, stay: 0, stays: {} };
    const moved = new Set();
    const go = (q, x, z, face, why) => { if (LOG) console.log('PLACE', works(x, z), why, q.key, q.x, q.z, '->', r3(x), r3(z), 'face', face); lift(q); q.x = r3(x); q.z = r3(z); if (face != null) q.face = face; put(q); moved.add(q); };
    const stay = (q, why) => { tally.stay++; tally.stays[why + ' ' + q.key] = (tally.stays[why + ' ' + q.key] || 0) + 1; if (LOG) console.log('STAY', works(q.x, q.z), why, q.key, q.x, q.z); };
    const rel = (d, q) => { const dx = q.x - d.x, dz = q.z - d.z; return { out: dx * d.n[0] + dz * d.n[1], al: dx * d.n[1] - dz * d.n[0] }; };
    const pt = (d, al, out) => [d.x + d.n[0] * out + d.n[1] * al, d.z + d.n[1] * out - d.n[0] * al];
    const myDoors = doors.filter(d => works(d.x + d.n[0], d.z + d.n[1]));
    /* the first clear place out from a wall for a piece that backs on it: `out0`..`out1`, or null */
    const against = (q, d, al, face, out0, out1) => { for (let u = out0; u <= out1; u += 0.05) { const p = pt(d, al, u), y0 = feet(p[0], p[1]); if (y0 == null || bldAt(p[0], p[1])) continue; if (!clash(q, p[0], p[1], face, y0, 0.03)) return p; } return null; };

    /* ── 0. BY HAND, THE STAIRS ── */
    HAND.forEach(h => { const q = all.find(e => e.key === h[0] && Math.hypot(e.x - h[1], e.z - h[2]) < 1.5); if (!q) { console.warn('THE PLACED STREET: no ' + h[0] + ' at ' + h[1] + ', ' + h[2]); return; } go(q, h[3], h[4], h[5], 'by hand'); });
    const foots = features.filter(f => f.k === 'ramp' && f.stairs).map(f => { const lo = f.h0 <= f.h1, dx = lo ? f.x0 - f.x1 : f.x1 - f.x0, dz = lo ? f.z0 - f.z1 : f.z1 - f.z0, l = Math.hypot(dx, dz) || 1; return { x: lo ? f.x0 : f.x1, z: lo ? f.z0 : f.z1, n: [Math.round(dx / l), Math.round(dz / l)], w: f.w || 2 }; });
    all.filter(q => q.key === 'bus_shelter' && works(q.x, q.z)).forEach(q => { const st = (x, z) => foots.find(f => { const dx = x - f.x, dz = z - f.z, out = dx * f.n[0] + dz * f.n[1], al = Math.abs(dx * f.n[1] - dz * f.n[0]); return out > 0 && out < 13 && al < f.w / 2 + 2.2; });
        const f = st(q.x, q.z); if (!f) return; const y0 = feet(q.x, q.z), bin = all.find(b => b.key === 'metro_bin' && Math.hypot(b.x - q.x, b.z - q.z) < 3), al = [Math.abs(f.n[1]), Math.abs(f.n[0])]; if (bin) lift(bin); let hit = null;
        for (const s of [3.5, -3.5, 7, -7, 10.5, -10.5]) { const x = q.x + al[0] * s, z = q.z + al[1] * s; if (st(x, z) || clash(q, x, z, q.face, y0)) continue; if (bin && clash(bin, bin.x + al[0] * s, bin.z + al[1] * s, bin.face || 0, feet(bin.x + al[0] * s, bin.z + al[1] * s))) continue; hit = s; break; }
        if (hit == null && LOG) for (const s of [3.5, -3.5, 7, -7, 10.5, -10.5]) { const x = q.x + al[0] * s, z = q.z + al[1] * s; console.log('  shelter', s, !!st(x, z), clash(q, x, z, q.face, y0), y0, feet(x, z)); }
        if (bin) put(bin); if (hit == null) { stay(q, 'before a stair'); return; }
        go(q, q.x + al[0] * hit, q.z + al[1] * hit, null, 'a shelter off the stair'); if (bin) go(bin, bin.x + al[0] * hit, bin.z + al[1] * hit, null, 'its bin'); });

    /* (a globe lamp has a foot, so the game's THE DOOR LANE leaves it out of the room nearer than 0.85 m to the doorway's side: 1.0 m and more) */
    /* ── 1. THE DOOR PAIRS: the urns first (they are the richer thing), then the pots ── */
    const pairAt = (d, a, b, aMin, aMax) => { lift(a); lift(b); let hit = null;
        const y0 = (p => feet(p[0], p[1]))(pt(d, 0, 0.8));
        for (let al = d.w / 2 + aMin; al <= d.w / 2 + aMax && !hit; al += 0.15) for (let u = 0.3; u <= 1.6; u += 0.1) {
            const p = pt(d, al, u), q = pt(d, -al, u), yp = feet(p[0], p[1]), yq = feet(q[0], q[1]); if (yp == null || yq == null || y0 == null || Math.abs(yp - yq) > 0.05 || Math.abs(yp - y0) > 0.4) continue;
            if (!clash(a, p[0], p[1], a.face || 0, yp) && !clash(b, q[0], q[1], b.face || 0, yq)) { hit = [p, q]; break; } }
        put(a); put(b); return hit; };
    const paired = d => { const L = mine.filter(q => (q.key === POT || q.key === 'stone_urn' || q.key === 'globe_lamp') && Math.abs(q.x - d.x) < 7 && Math.abs(q.z - d.z) < 7).map(q => ({ q, r: rel(d, q) })).filter(e => e.r.out > -0.2 && e.r.out < 2.4 && Math.abs(e.r.al) < 3.6);
        for (const a of L) for (const b of L) if (a.q !== b.q && a.q.key === b.q.key && a.r.al > 0 && b.r.al < 0 && Math.abs(a.r.al + b.r.al) < 0.35 && Math.abs(a.r.out - b.r.out) < 0.35) return [a.q, b.q]; return null; };
    const kept = new Set(), done = new Set();
    myDoors.forEach(d => { const p = paired(d); if (p) { done.add(d); p.forEach(q => kept.add(q)); } });
    /* a lone urn or globe lamp: one that is not at a door */
    const loose = key => mine.filter(q => q.key === key && !kept.has(q));
    const lead = d => (d.main ? 0 : 50) - Math.min(40, (d.b.x1 - d.b.x0) + (d.b.z1 - d.b.z0)) - (d.w > 1.6 ? 12 : 0);   // the big doors first
    const pairUp = (key, reach, aMin, aMax, why) => { const byD = {}; loose(key).forEach(q => { const k = works(q.x, q.z); (byD[k] = byD[k] || []).push(q); });
        Object.keys(byD).forEach(k => { const L = byD[k]; const ds = myDoors.filter(d => !done.has(d) && works(d.x, d.z) === k).sort((a, b) => key === POT ? 0 : lead(a) - lead(b));
            /* a door that has pieces of its own near it is served first, by those */
            const own = d => L.filter(q => { const r = rel(d, q); return r.out > -0.5 && r.out < 5 && Math.abs(r.al) < 7.5; });
            ds.sort((a, b) => own(b).length - own(a).length);
            for (const d of ds) { const near = L.filter(q => !kept.has(q)).sort((a, b) => Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z)); if (near.length < 2) break;
                const a = near[0], b = near[1]; if (Math.hypot(b.x - d.x, b.z - d.z) > reach) continue;
                const hit = pairAt(d, a, b, aMin, aMax); if (!hit) continue;
                go(a, hit[0][0], hit[0][1], a.face, why); go(b, hit[1][0], hit[1][1], b.face, why); kept.add(a); kept.add(b); done.add(d); tally.doorPairs++; } }); };
    pairUp('globe_lamp', 170, 1.0, 3.2, 'globe lamps at a door'); tally.globes = [...kept].filter(q => q.key === 'globe_lamp').length;
    pairUp('stone_urn', 90, 0.6, 2.6, 'urns at a door');
    pairUp(POT, 45, 0.5, 2.6, 'pots at a door');

    /* ── 2. THE CLEAR DOORS: whatever still stands on a door's own ground ── */
    const onDoor = q => { const r = rec.get(q); if (!r) return null; for (const d of myDoors) { if (Math.abs(d.x - q.x) > 9 || Math.abs(d.z - q.z) > 9) continue; if (sat(r.poly, d.poly) > 0.02) return d; } return null; };
    const MOVES = /^(city_bench|park_bench|iron_garden_bench|city_bin|metro_bin|newspaper_rack|vending_machine|public_phone|utility_box|ind_panel|ind_vent|planter|stone_urn|globe_lamp|psx_planter_pot_mp_1_full)$/;
    const slideWall = (q, d, from) => { const fr = /^ind_/.test(q.key) ? faceX(d.n[0], d.n[1]) : faceOf(d.n[0], d.n[1]), half = d.n[0] ? (d.b.z1 - d.b.z0) : (d.b.x1 - d.b.x0); lift(q); let best = null;
        for (let s = from; s <= half && !best; s += 0.25) for (const sg of [1, -1]) { const al = s * sg, p0 = pt(d, al, -0.5); if (!(p0[0] > d.b.x0 && p0[0] < d.b.x1 && p0[1] > d.b.z0 && p0[1] < d.b.z1)) continue; const p = against(q, d, al, fr, 0.1, 1.9); if (p) { best = { p, face: fr }; break; } }
        put(q); return best; };
    mine.forEach(q => { if (!MOVES.test(q.key) || kept.has(q)) return; const d = onDoor(q); if (!d) return;
        let h = null;
        if (q.key === 'planter') { lift(q); const horiz = Math.abs(d.n[1]) > 0, C = o.C;   // it fills a square: the next whole square along the wall
            for (const s of [C, -C, 2 * C, -2 * C, 3 * C, -3 * C]) { const x = q.x + (horiz ? s : 0), z = q.z + (horiz ? 0 : s), y0 = feet(x, z); if (y0 != null && !bldAt(x, z) && !clash(q, x, z, q.face || 0, y0)) { h = { p: [x, z], face: q.face }; break; } } put(q); }
        else h = slideWall(q, d, d.w / 2 + (BENCH.test(q.key) ? 2.3 : 0.9));   // a bench past the door's pots
        if (h) { go(q, h.p[0], h.p[1], h.face, 'off a door'); tally.doorCleared++; } else stay(q, 'on a door'); });

    /* ── 3. THE BACK OF THE HOUSE: boxes, cabinets, fans on a wall with no door ── */
    const wallOf = b => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(n => ({ b, n, x: n[0] ? (n[0] > 0 ? b.x1 : b.x0) : (b.x0 + b.x1) / 2, z: n[1] ? (n[1] > 0 ? b.z1 : b.z0) : (b.z0 + b.z1) / 2, len: n[0] ? b.z1 - b.z0 : b.x1 - b.x0 }));
    const backAt = {};
    /* a box with nothing at its back (the spread cut the city along the plot lines: the wall it stood against went with the other district): the nearest quiet wall */
    const walled = q => { const a = (q.face || 0) * D2R, fr = /^ind_/.test(q.key) ? [-Math.cos(a), -Math.sin(a)] : [Math.sin(a), -Math.cos(a)], x = q.x - fr[0] * 0.7, z = q.z - fr[1] * 0.7, f = feet(x, z), y = feet(q.x, q.z);
        if (f == null || Math.abs(f - y) > 1.2) return true; for (const s of G.near({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 })) if (/^(building|arch|wall)$/.test(s.type) && sat(obb(x, z, 0.4, 0.4, 0), s.poly) > 0) return true; return false; };
    const orphan = q => { const D = works(q.x, q.z), L = []; blds.forEach(b => { if (works((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2) !== D) return; wallOf(b).forEach(w => { if (b.sides.has(w.n.join()) || w.len < 4) return; const d = Math.hypot(w.x - q.x, w.z - q.z); if (d < 60) L.push([d, w]); }); });
        L.sort((a, b) => a[0] - b[0]); lift(q); let hit = null;
        for (const [, w] of L) { const fr = /^ind_/.test(q.key) ? faceX(w.n[0], w.n[1]) : faceOf(w.n[0], w.n[1]); for (let s = w.len / 2 - 0.9; s >= -w.len / 2 + 0.9 && !hit; s -= 0.25) { const p = against(q, w, s, fr, 0.1, 1.2); if (p && !o.road(p[0] + w.n[0] * 1.2, p[1] + w.n[1] * 1.2)) hit = { p, face: fr, w }; } if (hit) break; }
        put(q); if (hit) { go(q, hit.p[0], hit.p[1], hit.face, 'a wall behind it again'); tally.back++; (backAt[hit.w.b.id] = backAt[hit.w.b.id] || []).push({ w: hit.w, q }); } else stay(q, 'no wall'); };
    mine.forEach(q => { if (!BACK.test(q.key)) return; const b = bldAt(q.x, q.z, 1.6); if (!b) { if (!walled(q)) orphan(q); return; }
        const W = wallOf(b), w0 = W.slice().sort((p, r) => Math.abs((q.x - p.x) * p.n[0] + (q.z - p.z) * p.n[1] - 0.3) - Math.abs((q.x - r.x) * r.n[0] + (q.z - r.z) * r.n[1] - 0.3))[0];
        const doorNear = myDoors.some(d => d.b === b && d.n.join() === w0.n.join() && Math.abs(rel(d, q).al) < 4.5);
        if (!b.sides.has(w0.n.join()) || !doorNear) { (backAt[b.id] = backAt[b.id] || []).push({ w: w0, q }); return; }   // already round the side, or well off the door
        lift(q); let hit = null; const mates = backAt[b.id] || [];
        const quiet = W.filter(w => !b.sides.has(w.n.join()));
        for (const w of quiet) { const fr = /^ind_/.test(q.key) ? faceX(w.n[0], w.n[1]) : faceOf(w.n[0], w.n[1]);
            for (let s = w.len / 2 - 0.9; s >= -w.len / 2 + 0.9 && !hit; s -= 0.25) { const p = against(q, w, s, fr, 0.1, 1.2); if (p && !o.road(p[0] + w.n[0] * 1.2, p[1] + w.n[1] * 1.2)) { const m = mates.filter(e => e.w.n.join() === w.n.join()); if (m.length && !m.some(e => Math.hypot(e.q.x - p[0], e.q.z - p[1]) < 2.2)) continue; hit = { p, face: fr, w }; } }
            if (hit) break; }
        put(q);
        if (hit) { go(q, hit.p[0], hit.p[1], hit.face, 'round the back'); tally.back++; (backAt[b.id] = backAt[b.id] || []).push({ w: hit.w, q }); } else stay(q, 'by a door'); });

    /* ── 4. THE BENCHES look at open ground ── */
    const HB = q => { const s = SIZE[q.key]; return s && s.hw ? [s.hw, s.hd] : [0.8, 0.35]; };
    const front = q => { const a = (q.face || 0) * D2R; return [Math.round(Math.sin(a) * 100) / 100, -Math.round(Math.cos(a) * 100) / 100]; };
    const view = (x, z, n, self) => { let y = feet(x, z); for (let t = 0.6; t <= 9; t += 0.3) { const px = x + n[0] * t, pz = z + n[1] * t; if (bldAt(px, pz)) return t; const f = feet(px, pz); if (f == null) return t; if (y != null && f - y > 0.9) return t; y = f;
        for (const r of PG.near({ x0: px, x1: px, z0: pz, z1: pz })) if (r.q && r.q !== self && /car_|bus$|truck|dumpster|planter$|shelter/.test(r.q.key) && t < 3.5 && px > r.bb.x0 && px < r.bb.x1 && pz > r.bb.z0 && pz < r.bb.z1) return t; } return 9; };
    const benches = mine.filter(q => BENCH.test(q.key) && Math.round(q.face || 0) % 90 === 0);
    benches.forEach(q => { const n = front(q), v = view(q.x, q.z, n, q); if (v >= 4.5) return;
        lift(q); let best = null; for (let s = 0.5; s <= 18; s += 0.5) for (const sg of [1, -1]) { const x = q.x + n[1] * s * sg, z = q.z - n[0] * s * sg, y0 = feet(x, z); if (y0 == null || works(x, z) == null || clash(q, x, z, q.face || 0, y0)) continue;
            /* the same thing behind its back as before: a fence, a hedge or a wall */
            let backed = false; const bx = x - n[0] * 0.75, bz = z - n[1] * 0.75; for (const e of G.near({ x0: bx - 0.3, x1: bx + 0.3, z0: bz - 0.3, z1: bz + 0.3 })) if (/fence|hedge|wall|building|arch/.test(e.type) && e.bb.x0 <= bx + 0.3 && e.bb.x1 >= bx - 0.3 && e.bb.z0 <= bz + 0.3 && e.bb.z1 >= bz - 0.3) { backed = true; break; }
            if (!backed) continue; const w = view(x, z, n, q); if (w > v + 2 && (!best || w > best.w + 1.5)) best = { x, z, w }; }
        /* no such place on its own line: beside another bench that looks at open ground (two benches together, room for a bin between) */
        if (!best) for (const b of benches.filter(e => e !== q && works(e.x, e.z) === works(q.x, q.z) && Math.hypot(e.x - q.x, e.z - q.z) < 60).sort((e, f) => Math.hypot(e.x - q.x, e.z - q.z) - Math.hypot(f.x - q.x, f.z - q.z))) { const m = front(b); if (view(b.x, b.z, m, b) < 7) continue;
            for (const s of [2.7, -2.7, 3, -3]) { const x = b.x + m[1] * s, z = b.z - m[0] * s, y0 = feet(x, z); if (y0 != null && !bldAt(x, z) && !clash(q, x, z, b.face || 0, y0) && view(x, z, m, q) >= 7) { best = { x, z, face: b.face || 0 }; break; } } if (best) break; }
        put(q); if (best) { go(q, best.x, best.z, best.face != null ? best.face : q.face, 'a bench with a view'); tally.benchTurnedOut++; } else stay(q, 'faces a wall'); });

    /* ── 5. A BENCH'S ENDS: the lone bin at one, the pots left over at the other ── */
    const ends = q => { const n = front(q), h = HB(q)[0]; return [1, -1].map(sg => ({ q, sg, at: g => [q.x + n[1] * (h + g) * sg, q.z - n[0] * (h + g) * sg] })); };
    const isKerb = q => { for (const e of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) if (o.road(q.x + e[0], q.z + e[1])) return true; return false; };
    const nearBench = (q, r) => benches.some(b => Math.hypot(b.x - q.x, b.z - q.z) < r), nearShelter = (q, r) => all.some(b => b.key === 'bus_shelter' && Math.hypot(b.x - q.x, b.z - q.z) < r);
    const usedEnd = new Set(), endKey = e => benches.indexOf(e.q) + ':' + e.sg;
    const toBench = (q, reach, why, kinds) => { lift(q); let hit = null;
        const L = []; benches.forEach(b => { if (works(b.x, b.z) !== works(q.x, q.z)) return; const d = Math.hypot(b.x - q.x, b.z - q.z); if (d > reach) return; if (kinds && [1, -1].some(sg => usedEnd.has(benches.indexOf(b) + ':' + sg + ':' + kinds))) return; ends(b).forEach(e => { if (!usedEnd.has(endKey(e))) L.push([d, e]); }); });
        L.sort((a, b) => a[0] - b[0]);
        for (const [, e] of L) { for (const g of [0.5, 0.6, 0.75]) { const p = e.at(g), y0 = feet(p[0], p[1]); if (y0 == null || bldAt(p[0], p[1])) continue; if (!clash(q, p[0], p[1], q.face || 0, y0, 0.03)) { hit = { p, e }; break; } } if (hit) break; }
        put(q); if (!hit) return false; go(q, hit.p[0], hit.p[1], q.key === POT ? q.face : hit.e.q.face, why); usedEnd.add(endKey(hit.e)); if (kinds) usedEnd.add(endKey(hit.e) + ':' + kinds); tally.benchEnds++; return true; };
    mine.filter(q => q.key === 'city_bin' || q.key === 'metro_bin').forEach(q => { if (nearBench(q, 1.7) || nearShelter(q, 3)) return;
        const twin = mine.some(b => b !== q && /_bin$/.test(b.key) && Math.hypot(b.x - q.x, b.z - q.z) < 1.2); if (isKerb(q) && !twin) return;
        if (!toBench(q, 60, 'a bin at a bench', 'bin')) stay(q, 'alone'); });

    /* ── 6. THE RACKS: out of the middle of a yard, to a shelter's end or a door's wall ── */
    const shelters = all.filter(q => q.key === 'bus_shelter' && works(q.x, q.z)), rackAt = new Map();
    mine.filter(q => q.key === 'newspaper_rack').forEach(q => { if (isKerb(q)) return; const D = works(q.x, q.z); lift(q); let hit = null;
        const opts = shelters.filter(s => works(s.x, s.z) === D).map(s => ({ s, d: Math.hypot(s.x - q.x, s.z - q.z) })).concat(myDoors.filter(d => d.main && works(d.x, d.z) === D).map(dr => ({ dr, d: Math.hypot(dr.x - q.x, dr.z - q.z) }))).filter(e => e.d < 40 && (rackAt.get(e.s || e.dr) || 0) < 2).sort((a, b) => a.d - b.d);
        for (const e of opts) { if (e.s) { const f = e.s.face || 0, al = (f === 90 || f === 270) ? [0, 1] : [1, 0], nr = [1, 0, -1]; 
                for (const sg of [1, -1]) for (let g = 2.3; g <= 3.6 && !hit; g += 0.2) { for (const c of [0, 0.4, -0.4]) { const x = e.s.x + (al[0] ? sg * g : c), z = e.s.z + (al[1] ? sg * g : c), y0 = feet(x, z); if (y0 != null && !clash(q, x, z, q.face || 0, y0)) { hit = { p: [x, z], face: q.face, k: e.s }; break; } } } }
            else { const fr = faceOf(e.dr.n[0], e.dr.n[1]); for (let s = e.dr.w / 2 + 1.4; s <= e.dr.w / 2 + 4 && !hit; s += 0.2) for (const sg of [1, -1]) { const p = against(q, e.dr, s * sg, fr, 0.25, 1.4); if (p) { hit = { p, face: fr, k: e.dr }; break; } } }
            if (hit) break; }
        put(q); if (hit) { go(q, hit.p[0], hit.p[1], hit.face, 'a rack where people pass'); rackAt.set(hit.k, (rackAt.get(hit.k) || 0) + 1); tally.racks++; } else stay(q, 'in a yard'); });

    /* ── 7. the pots and urns still alone: a bench's free end; an urn or a globe lamp left over stays by its lamp ── */
    mine.filter(q => q.key === POT && !kept.has(q)).forEach(q => { if (nearBench(q, 1.5)) return; if (!toBench(q, 70, 'a pot at a bench')) stay(q, 'alone'); });
    mine.filter(q => (q.key === 'stone_urn' || q.key === 'globe_lamp') && !kept.has(q)).forEach(q => { if (q.key === 'stone_urn' && toBench(q, 70, 'an urn at a bench')) return; stay(q, 'alone'); });

    /* ── 8. THE BEDS ── */
    for (let i = features.length - 1; i >= 0; i--) if (/^arch:(H|dc):beds/.test(features[i].id || '')) features.splice(i, 1);
    const beds = {}; all.filter(q => q.key === 'planter' && outside(q) && distOf(q.x, q.z) && !all.some(e => e !== q && Math.hypot(e.x - q.x, e.z - q.z) < 0.8)).forEach(q => { const D = distOf(q.x, q.z), y = feet(q.x, q.z), k = D + Math.floor((q.x + 350) / 42) + '-' + Math.floor((q.z + 252) / 42) + '-' + Math.round(y * 4); (beds[k] = beds[k] || []).push(q); });
    Object.keys(beds).sort().forEach(k => { const L = beds[k], q0 = L[0], h = HEDGE[k[0]] || HEDGE.H; tally.beds = (tally.beds || 0) + L.length;
        features.push({ k: 'arch', id: 'arch:dc:beds:' + k, x: q0.x, z: q0.z, rot: 0, parts: L.map(q => ({ s: 'roof', form: 'barrel', p: [r3(q.x - q0.x), 0.46, r3(q.z - q0.z)], size: h.slice(0, 3), ry: (q.face === 90 || q.face === 270) ? 90 : 0, key: 'leaves_3', tint: h[3], keyEnd: 'leaves_3', tintEnd: h[3], glow: 0.16, gain: 1.5 })) }); });
    /* ── 9. ON THE GROUND: a prop with no `floor` stands on the highest thing over its spot, and an awning's or a canopy's top counts (the pots at a shop's door stood
       on its awning: Army Surplus, the Courthouse). Every outdoor street prop of the city that stands on plain ground says so. */
    if (o.height) all.forEach(q => { if (q.floor || (typeof q.y === 'number' && q.y !== 0) || !outside(q)) return; const h = o.height(q.x, q.z), f = feet(q.x, q.z); if (h != null && f != null && Math.abs(h - f) < 0.03) { q.floor = true; tally.floor = (tally.floor || 0) + 1; } });
    tally.moved = moved.size; return { tally };
};

/* THE SHUT LEDGES (2026-12-25): a cornice, a cap or a ring that stands out over the wall below it was drawn with no underside (a box's `under` is a flag the
   district files forgot in places; a drum's rim and a roof with no overhang have none at all), so from the street the sky showed through as a bright slit under
   the Courthouse's gable. Every ledge 2 m up or more whose foot is wider than what carries it gets its underside: a face or two each, in the ledge's own sheet, so
   no new draw. City-wide. */
module.exports.ledges = function (features) {
    const n = { box: 0, drum: 0, roof: 0 }, solid = P => !P.alpha && !P.ds && P.kind !== 'over' && P.kind !== 'decal' && P.kind !== 'sign', E = 0.07;
    features.forEach(f => { if (f.k !== 'arch' || !Array.isArray(f.parts) || !/^arch:/.test(f.id || '')) return;
        const sq = P => (P.ry || 0) % 90 === 0, half = P => { const t = Math.abs((P.ry || 0) / 90) % 2 === 1; return t ? [P.size[2] / 2, P.size[0] / 2] : [P.size[0] / 2, P.size[2] / 2]; }, add = [];
        const carries = (Q, y, x0, x1, z0, z1, r) => { if (!solid(Q) || Q.shear || Q.p[1] > y - 0.02) return false;
            if (Q.s === 'box') { if (!sq(Q) || Q.p[1] + Q.size[1] < y - 0.05) return false; const h = half(Q); return Q.p[0] - h[0] <= x0 + E && Q.p[0] + h[0] >= x1 - E && Q.p[2] - h[1] <= z0 + E && Q.p[2] + h[1] >= z1 - E; }
            if (Q.s === 'cyl' && r) return Q.p[1] + (Q.h || 1) >= y - 0.05 && !(Q.arc < 360) && Math.hypot(Q.p[0] - (x0 + x1) / 2, Q.p[2] - (z0 + z1) / 2) + r <= (Q.r2 != null ? Q.r2 : Q.r) + E; return false; };
        f.parts.forEach(P => { if (!solid(P) || P.shear || P.glow >= 0.9 || !P.p || !(P.p[1] >= 2)) return; const y = P.p[1];
            if (P.s === 'box' && !P.under && P.sides !== false && (!P.faces || P.faces.length === 4) && P.size[0] >= 0.5 && P.size[2] >= 0.5) {
                if (sq(P)) { const h = half(P); if (f.parts.some(Q => Q !== P && carries(Q, y, P.p[0] - h[0], P.p[0] + h[0], P.p[2] - h[1], P.p[2] + h[1], 0))) return; } P.under = true; n.box++; }
            else if (P.s === 'cyl' && !(P.arc < 360) && !(P.ri > 0) && P.r >= 0.8 && P.key) { if (f.parts.some(Q => Q !== P && carries(Q, y, P.p[0] - P.r, P.p[0] + P.r, P.p[2] - P.r, P.p[2] + P.r, P.r))) return;
                add.push(Object.assign({}, P, { r: Math.max(0.05, P.r * 0.55), r2: P.r, h: 0.012, cap: false, p: [P.p[0], y - 0.012, P.p[2]] })); n.drum++; }   // a ring that flares from the wall to the rim: its face looks down
            else if (P.s === 'roof' && !(P.over > 0) && (!P.form || P.form === 'gable' || P.form === 'hip' || P.form === 'pyramid') && sq(P) && P.key) { const h = half(P);
                if (f.parts.some(Q => Q !== P && carries(Q, y, P.p[0] - h[0], P.p[0] + h[0], P.p[2] - h[1], P.p[2] + h[1], 0))) return;
                const U = { s: 'box', p: [P.p[0], y - 0.01, P.p[2]], size: [P.size[0], 0.01, P.size[2]], ry: P.ry || 0, key: P.key, sides: false, top: false, under: true }; ['tint', 'uv', 'glow', 'gain'].forEach(k => { if (P[k] != null) U[k] = P[k]; }); add.push(U); n.roof++; } });
        add.forEach(P => f.parts.push(P)); });
    return n; };

/* THE SIGNS ON THEIR CANOPIES (2026-12-25): a name board screwed to the wall just over its own canopy or awning cannot be read from the pavement: the canopy hides
   it (ARMY SURPLUS, TIME BUREAU, BAIL BONDS…; THE SIGN CHECK looks level along the board's middle, never up from the eye). Each such board of the ON districts is looked at from
   an eye 7 and 11 m out, 1.6 m up; when its own canopy hides half of it or more, the board (and the backing it sits on) moves onto the canopy's front edge, where
   a shop hangs it. Nothing is resized or renamed. */
module.exports.signs = function (features, LOG) {
    const SC = require('./sign-check.js'), MOVE = require('./move.js'), r3 = v => Math.round(v * 1000) / 1000, n = { looked: 0, moved: 0, left: [] };
    const on = (x, z) => { for (const k of ON) { const X = BLOCK_X[MOVE.to[k][0]], Z = BLOCK_Z[MOVE.to[k][1]]; if (x >= X && x < X + BLOCK && z >= Z && z < Z + BLOCK) return true; } return false; };
    const within = (P, v) => { const S = P.size || [1, 1, 1], ov = P.over || 0; if (P.s === 'box') return Math.abs(v[0]) < S[0] / 2 && v[1] > 0 && v[1] < S[1] && Math.abs(v[2]) < S[2] / 2;
        if (Math.abs(v[0]) > S[0] / 2 + ov || Math.abs(v[2]) > S[2] / 2 + ov || v[1] < 0) return false; return P.form === 'shed' ? v[1] < S[1] * (0.5 - v[2] / (S[2] + 2 * ov)) : v[1] < S[1] * (1 - Math.abs(v[2]) / (S[2] / 2 + ov)); };
    /* the two temple fronts: the name goes up on the stone band over the columns, big enough for the avenue ([row, name, x, y, z of its foot in the row, width]) */
    [['arch:P06-00-B1', 'CITY HALL', 21, 12.7, 34.09, 6.46], ['arch:P07-01-B1', 'COURTHOUSE', 10.5, 11.68, 12.39, 5.8]].forEach(([id, name, x, y, z, w]) => { const row = features.find(f => f.id === id), P = row && row.parts.find(q => q.s === 'quad' && String(q.key).indexOf('txt:' + name + '|') === 0);
        if (!P) { console.warn('THE PLACED STREET: no ' + name + ' sign'); return; } const k = w / P.size[0], back = row.parts.find(q => q.s === 'box' && Math.abs(q.p[0] - P.p[0]) < 0.05 && Math.abs(q.p[2] - P.p[2]) < 0.12 && q.size[0] > P.size[0] && q.size[0] < P.size[0] + 0.3 && q.size[1] < 0.8);
        P.p = [x, y, z]; P.size = P.size.map(v => r3(v * k)); if (back) { back.size = [r3(P.size[0] + 0.16), r3(P.size[1] + 0.16), 0.08]; back.p = [x, r3(y - 0.08), r3(z - 0.05)]; } n.moved++; });
    features.forEach(row => { if (row.k !== 'arch' || !row.parts || SC.inRow(row)) return; const tex = row.parts.filter(P => P.s === 'quad' && !P.flat && SC.isTxt(P) && P.size[0] >= 1.2); if (!tex.length) return;
        const covers = row.parts.filter(P => (P.s === 'box' || (P.s === 'roof' && (P.form === 'shed' || P.form === 'gable'))) && !P.alpha && !P.ring && !P.n && P.size[1] <= 1.3).map(P => ({ P, F: SC.frame(row, P) })), y0 = (row.y || 0) + (row.base || 0);
        const hidden = P => { const F = SC.frame(row, P), c = F.toWorld([0, 0, 0]), hits = new Map(); let hit = 0;
            for (const out of [7, 11]) { const eye = [c[0] + F.n[0] * out, y0 + 1.6, c[2] + F.n[2] * out]; for (const u of [-0.4, 0, 0.4]) for (const v of [0.15, 0.85]) { const t = F.toWorld([P.size[0] * u, P.size[1] * v, 0.03]), l = Math.hypot(eye[0] - t[0], eye[1] - t[1], eye[2] - t[2]); let b = null;
                for (let e = 0.05; e < 4.5 && !b; e += 0.05) { const p = t.map((q, i) => q + (eye[i] - q) * e / l); b = covers.find(s => within(s.P, s.F.toLocal(p))); } if (b) { hit++; hits.set(b, (hits.get(b) || 0) + 1); } } }
            return { share: hit / 12, by: [...hits].sort((a, b) => b[1] - a[1]).map(e => e[0]), F, c }; };
        tex.forEach(P => { const h = hidden(P); if (!on(h.c[0], h.c[2])) return; n.looked++; if (h.share < 0.5 || !h.by.length) return;
            /* the canopy: the piece that hides most of it; how far its front edge stands out of the board */
            const s = h.by[0], S = s.P.size, ov = s.P.over || 0; let far = 0; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(k => { const w = s.F.toWorld([k[0] * (S[0] / 2 + ov), 0, k[1] * (S[2] / 2 + ov)]); far = Math.max(far, (w[0] - h.c[0]) * h.F.n[0] + (w[2] - h.c[2]) * h.F.n[2]); });
            const name = String(P.key).slice(4).split('|')[0], drop = s.P.p[1] - P.p[1]; if (far < 0.1 || far > 4 || Math.abs(drop) > 1.2) { n.left.push(name); return; }
            const mates = row.parts.filter(Q => { if (Q === P || Q.s !== 'box' || !Q.p) return false; const v = h.F.toLocal(SC.frame(row, Q).toWorld([0, 0, 0])), q = ((Q.ry || 0) - (P.ry || 0)) % 180 === 0 ? [Q.size[0], Q.size[2]] : [Q.size[2], Q.size[0]];
                return q[1] <= 0.16 && Math.abs(v[2]) < 0.2 && Math.abs(v[0]) < 0.15 && v[1] > -0.2 && v[1] < 0.05 && q[0] >= P.size[0] - 0.05 && q[0] < P.size[0] + 0.5 && Q.size[1] < P.size[1] + 0.4; });
            const d = h.F.rowDir([h.F.n[0], 0, h.F.n[2]]), g = far + (mates.length ? 0.12 : 0.03), was = [P].concat(mates).map(Q => [Q, Q.p.slice()]);
            was.forEach(([Q, p]) => { Q.p = [p[0] + d[0] * g, p[1] + drop, p[2] + d[2] * g].map(v => Math.round(v * 1000) / 1000); });
            if (hidden(P).share > 0.25) { was.forEach(([Q, p]) => { Q.p = p; }); n.left.push(name); return; }
            n.moved++; if (LOG) console.log('SIGN', row.id, name, 'out', g.toFixed(2), 'down', drop.toFixed(2), 'with', mates.length); }); });
    n.left = n.left.join(', '); return n; };
