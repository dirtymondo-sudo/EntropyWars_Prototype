/* DISASTER CITY, THE CLEAR WALK (2026-11-30, mondo, by the mall's canal doors: "this little walkway/sidewalk outside the mall is too thin to have a
   bench just randomly placed in the middle, this is the lazy and bad placement and layout we are trying to fix. Fix this and any other similar issues
   with the sidewalks"). Read by `node bake-disaster-city.js` (last of all, on the finished room: after the spread and the harbour) and by `node find-cramped.js`
   (the same room, moving nothing); repo-only tooling, never loaded by the game.

   A street is laid out like a real one: a WALKING LINE that stays clear, and two bands street furniture may stand in:
     the FRONTAGE band   against the wall, fence, hedge or rail on the walk's inner side (a bench sits with its back to it, looking out);
     the KERB band       along the road's edge (bins, hydrants, urns, racks, a bench with its back to the traffic).
   For every outdoor piece of street furniture this measures the walk it stands on, on the ground the walker really walks (data.js hqTerrainFeet):
   the free ground to each side of it, ACROSS the walk, up to the first wall / fence / mass / step / water / road / standing prop.
     MID     it stands in the walking line: off both edges, on a walk under 9 m wide (wider = a plaza or a yard, where a thing may stand free);
     PINCH   whichever side people pass on is under 1.5 m (or, on a walk too thin for that, under what the walk could give).
   A piece that fails goes to a band: a bench / a planter pot to the frontage (else the kerb), turned to lie ALONG the walk with its front to the
   open side; the rest to its nearer edge. The nearest spot along the walk (up to 10 m) that leaves the walking line 1.5 m, on flat ground, clear of
   every door, tree, lamp and prop. A walk too thin to keep 1.2 m beside the piece gets none: it moves on to where the walk widens; with no such
   place in reach it is reported and left (never dropped). Decor keeps OFF its battle square's middle (mondo 11-13), as in props.js.
   Only free-standing street furniture is moved (MOVES below): a thing that blocks a square (a planter, a dumpster, a barricade), a wall thing
   (a vending machine, a utility box), a car, a landmark and a set (a table with its chairs) are measured and REPORTED, never moved.
   Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE CLEAR WALK". */
'use strict';
const fs = require('fs'), path = require('path');
const PROPS = require('./props.js');
const { SIZE, WALLED, FIXED, solids, foot, sat, obb, bbOf, rotP, Grid } = PROPS;
const D2R = Math.PI / 180;

const CLEAR = 1.5, CLEAR_MIN = 1.2, OPEN = 9, REACH = 12;
/* the street furniture this pass may move */
const MOVES = /^(city_bench|park_bench|iron_garden_bench|metro_bench|steel_bench|city_bin|metro_bin|metal_trash_can|stone_urn|newspaper_rack|lobster_traps|popcorn_cart|hot_dog_stand|tire_stack|cardboard_boxes|garbage_bags?|psx_metal_barrel_mp_\d|psx_wooden_crate_\d|psx_supply_crate_1|psx_cardboard_box_1|psx_planter_pot_mp_1_full|psx_potted_cactus_mp_1|potted_plant|fire_hydrant|globe_lamp|cable_drum)$/;
const BENCH = /bench$/, BACKED = /bench$|planter_pot|potted/;                    // sits in the frontage band when there is one
const SETS = /table|chair|umbrella|lounger|stool|stanchion|easel|towel|parasol/;   // a composed set: nothing beside one is moved
const THIN = /^(tree|lamp|pole|ladder|doorway)$/;                                 // not an edge of a walk: a post is walked round, a doorway is open ground
const WALLISH = /^(building|arch|wall|mass|bank|fence|hedge|landing)$/, HARD = /^(building|arch|wall|mass|bank)$/;   // an edge a piece may stand against; HARD = a real wall (a bench's first choice)

function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }

/* o: { feet(x, z) -> y | null, wet(x, z), road(x, z), features, lamps, busStops, signals, props, CAT, C, HALF, HALFZ (the battle squares' frame: x = -HALF + i * C, z = -HALFZ + j * C),
        REPO, fix: bool, skip(q) -> bool (a row this run leaves alone), LOG } */
module.exports = function sidewalkPass(o) {
    const { props, CAT, REPO } = o, C = o.C || 3.5, LOG = !!o.LOG;
    let SIZES = {}; try { SIZES = JSON.parse(fs.readFileSync(path.join(__dirname, 'prop-sizes.json'), 'utf8')); } catch (e) {}
    const r3 = v => Math.round(v * 1000) / 1000;
    const fc = new Map(), feet = (x, z) => { const k = Math.round(x * 8) * 100003 + Math.round(z * 8); let v = fc.get(k); if (v === undefined) { v = o.feet(x, z); if (v == null || v !== v) v = null; fc.set(k, v); } return v; };
    /* half sizes (across, along its own +z) as the game draws the piece */
    const half = q => { const s = SIZE[q.key], c = CAT[q.key] || {}, m = SIZES[q.key];
        if (s) return s.r ? [s.r, s.r, true] : [s.hw, s.hd, false];
        if (m) { const k = (q.h && c.h) ? q.h / c.h : (q.span && c.span) ? q.span / c.span : 1; return [m[0] / 2 * k, m[2] / 2 * k, false]; }
        if (c.rect) return [c.rect.hw, c.rect.hd, false];
        const r = Math.max(0.2, c.foot || 0.25); return [r, r, true]; };
    const poly = (q, x, z, pad, face) => { const h = half(q); if (h[2]) return PROPS.circ(x, z, h[0] + pad); return obb(x, z, h[0] + pad, h[1] + pad, Math.PI - (face != null ? face : (q.face || 0)) * D2R); };
    /* the half extent of the piece along a room axis (ax = 0: x, 1: z) at a face */
    const ext = (q, ax, face) => { const P = poly(q, 0, 0, 0, face); let m = 0; P.forEach(p => { if (Math.abs(p[ax]) > m) m = Math.abs(p[ax]); }); return m; };

    const S = solids({ features: o.features, lamps: o.lamps, busStops: o.busStops, signals: o.signals }), G = Grid(14);
    /* the buildings' boxes: a prop inside one is indoors */
    const blds = []; o.features.forEach(f => { if (f.k !== 'texbuilding' || !(f.w > 0) || !(f.d > 0)) return; const t = Math.round((f.rot || 0) / 90) % 2 !== 0, hx = (t ? f.d : f.w) / 2, hz = (t ? f.w : f.d) / 2; blds.push({ x0: f.x - hx, x1: f.x + hx, z0: f.z - hz, z1: f.z + hz }); });
    const BG = Grid(28); blds.forEach(b => BG.add({ bb: b }));
    const inBld = (x, z) => { for (const b of BG.near({ x0: x, x1: x, z0: z, z1: z })) if (x > b.bb.x0 && x < b.bb.x1 && z > b.bb.z0 && z < b.bb.z1) return true; return false; };
    /* the doorway of every walk-in building (1.9 m out from the door: nothing is moved into it; exterior-polish.js, data.js hqTexbDoor) */
    o.features.forEach(f => { if (f.k !== 'texbuilding' || !f.hollow || !(f.w > 0) || !(f.d > 0)) return;
        const L = Math.max(2, f.w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols, col = (isFinite(+f.door) && +f.door >= 1) ? Math.min(cols - 1, Math.round(+f.door) - 1) : Math.floor((cols - 1) / 2), lx = -L / 2 + (col + 0.5) * cw;
        const a = (f.rot || 0) * D2R, c = Math.round(Math.cos(a)), sn = Math.round(Math.sin(a)), wx = f.x + lx * c + (f.d / 2) * sn, wz = f.z - lx * sn + (f.d / 2) * c;
        const P = obb(wx + sn * 0.95, wz + c * 0.95, sn ? 0.95 : 1.0, sn ? 1.0 : 0.95, 0); S.push({ type: 'doorway', id: f.id, poly: P, bb: bbOf(P) }); });
    S.forEach(s => G.add(s));
    const isVeh = q => !!(CAT[q.key] || {}).vehicle;
    /* the props that stand on the outdoor ground */
    const outdoor = q => { const c = CAT[q.key]; if (!c) return false;
        if (typeof q.wall === 'string' || c.ceil || q.ceil || c.float) return false;
        if (typeof q.y === 'number' && (q.y >= 0.6 || q.y <= -0.5)) return false;
        if (/street_drain|rug|doormat|decal|manhole/.test(q.key)) return false;
        if (inBld(q.x, q.z)) return false;
        return feet(q.x, q.z) != null || feet(q.x + 0.4, q.z) != null || feet(q.x - 0.4, q.z) != null || feet(q.x, q.z + 0.4) != null || feet(q.x, q.z - 0.4) != null; };
    const out = props.filter(outdoor), PG = Grid(7), recOf = new Map();
    const put = q => { const P = poly(q, q.x, q.z, 0), h = half(q), r = { poly: P, bb: bbOf(P), q, big: Math.max(h[0], h[1]) >= 0.3 || !!(CAT[q.key] || {}).block }; recOf.set(q, r); PG.add(r); };
    out.forEach(put);
    const groundY = q => { let y = feet(q.x, q.z); if (y == null) for (const d of [[0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) { y = feet(q.x + d[0], q.z + d[1]); if (y != null) break; } return y; };

    /* what stops a walker at a point of the walk a piece stands on (y0 = that walk's height): null = free ground */
    const stop = (x, z, y0, self) => {
        const bb = { x0: x, x1: x, z0: z, z1: z };
        for (const s of G.near(bb)) { if (THIN.test(s.type) || x < s.bb.x0 || x > s.bb.x1 || z < s.bb.z0 || z > s.bb.z1) continue; if (inPoly(s.poly, x, z)) return s.type; }
        const f = feet(x, z); if (f == null) return 'mass';
        if (f - y0 > 0.3) return 'bank'; if (y0 - f > 0.3) return 'drop';             // (y0 follows the ground along a ray: a street's own slope is no step)
        if (o.wet && o.wet(x, z)) return 'water';
        if (o.road(x, z)) return 'road';
        for (const r of PG.near(bb)) { if (!r.q || r.q === self || !r.big || (self && r.q.key === self.key) || x < r.bb.x0 || x > r.bb.x1 || z < r.bb.z0 || z > r.bb.z1) continue; if (inPoly(r.poly, x, z)) return 'prop'; }
        return null;
    };
    /* the free ground from a point, one way along a room axis: [metres, what ends it] (three rays over the piece's own length, the shortest) */
    const ray = (x, z, y0, ax, sg, e, spread, self) => { let best = [REACH, null];
        for (const k of spread > 0.25 ? [0, -spread, spread] : [0]) { const px = ax === 0 ? x : x + k, pz = ax === 0 ? z + k : z; let t = e, w = null;
            if (k && stop(px, pz, y0, self)) continue;                               // (a side ray that starts in something reads nothing)
            let y = y0; for (; t < REACH; t += 0.1) { const qx = ax === 0 ? px + sg * t : px, qz = ax === 0 ? pz : pz + sg * t; w = stop(qx, qz, y, self); if (w) break; const f = feet(qx, qz); if (f != null) y = f; }
            if (t - e < best[0]) best = [Math.max(0, t - e), w]; }
        return best; };
    /* the walk at a point for a piece at a face: per room axis the free ground to either side */
    const measure = (q, x, z, y0, face) => [0, 1].map(ax => { const e = ext(q, ax, face), sp = ext(q, 1 - ax, face) * 0.8, a = ray(x, z, y0, ax, -1, e, sp, q), b = ray(x, z, y0, ax, 1, e, sp, q);
        return { ax, e, lo: a[0], hi: b[0], loBy: a[1], hiBy: b[1], W: a[0] + b[0] + 2 * e }; });
    /* the verdict: null = well placed (or not on a walk at all) */
    const judge = (q, M) => { const m = M[0].W <= M[1].W ? M[0] : M[1], al = m === M[0] ? M[1] : M[0];
        if (m.W >= OPEN) return null;                                                // a plaza, a yard, a beach
        const h = half(q), thin = Math.min(h[0], h[1]);
        if (m.loBy === 'prop' && m.hiBy === 'prop') return null;                     // a gap in a row of things (a planter line, a stack): the row is the edge, not a walk
        if (al.W < 4 || m.W < 2 * thin + 0.9) return null;                           // a nook, a gap between two things: nobody walks through it
        const hug = Math.min(m.lo, m.hi), clear = Math.max(m.lo, m.hi), by = m.lo <= m.hi ? m.loBy : m.hiBy;
        const can = m.W - 2 * thin - 0.15, need = Math.min(CLEAR, can);
        if (clear < need - 0.05) return { why: 'PINCH', m, al, hug, clear };
        if (hug > (by === 'road' ? 1.0 : 0.5) && clear < 6) return { why: 'MID', m, al, hug, clear };
        return null; };
    const HZ = o.HALFZ != null ? o.HALFZ : o.HALF, offCentre = (x, z) => { if (o.HALF == null) return true; const fx = (((x + o.HALF) / C) % 1 + 1) % 1, fz = (((z + HZ) / C) % 1 + 1) % 1; return Math.hypot(fx - 0.5, fz - 0.5) * C >= 0.6; };
    const clash = (q, x, z, face, y0) => {
        const P = poly(q, x, z, 0.1, face), bb = bbOf(poly(q, x, z, 0.3, face)); let P2 = null;
        for (const s of G.near(bb)) { if (s.bb.x1 < bb.x0 || s.bb.x0 > bb.x1 || s.bb.z1 < bb.z0 || s.bb.z0 > bb.z1) continue;
            const fence = (s.type === 'fence' || s.type === 'hedge' || s.type === 'wall') && /bench|_bin$/.test(q.key);
            if (sat(fence ? (P2 || (P2 = poly(q, x, z, 0.2, face))) : P, s.poly) > 0.02) return s.type; }
        for (const r of PG.near(bb)) { if (!r.q || r.q === q || r.bb.x1 < bb.x0 || r.bb.x0 > bb.x1 || r.bb.z1 < bb.z0 || r.bb.z0 > bb.z1) continue; if (sat(P, r.poly) > 0.02) return 'prop'; }
        for (const c of poly(q, x, z, 0, face).concat([[x, z]])) { const f = feet(c[0], c[1]); if (f == null) return 'mass'; if (Math.abs(f - y0) > 0.07) return 'step'; if (o.road(c[0], c[1])) return 'road'; if (o.wet && o.wet(c[0], c[1])) return 'water'; }
        return null; };
    const faceOf = (dx, dz) => Math.round((Math.atan2(dx, -dz) / D2R + 360) % 360);  // a +z front looking (dx, dz)

    /* a band spot for a piece: along the walk from where it stands, the nearest that passes */
    const place = (q, v, y0) => {
        const ax = v.m.ax, bench = BENCH.test(q.key), cands = [];
        for (let s = 0; s <= 10.01; s += 0.5) for (const sg of s ? [1, -1] : [1]) cands.push(s * sg);
        for (const s of cands) {
            const cx = ax === 0 ? q.x : q.x + s, cz = ax === 0 ? q.z + s : q.z;       // slid along the walk
            if (stop(cx, cz, y0, q)) continue;
            /* the walk here, read with a round probe (the piece's thin half) */
            const h = half(q), thin = Math.min(h[0], h[1]);
            const a = ray(cx, cz, y0, ax, -1, 0, 0.5, q), b = ray(cx, cz, y0, ax, 1, 0, 0.5, q), W = a[0] + b[0];
            if (W >= OPEN || W < 2 * thin + 0.15 + CLEAR_MIN) continue;              // off the walk, or a walk too thin to keep a piece at all
            const sides = [{ sg: -1, d: a[0], by: a[1] }, { sg: 1, d: b[0], by: b[1] }];
            const rank = sd => (BACKED.test(q.key) ? (HARD.test(sd.by) ? 0 : WALLISH.test(sd.by) ? 1 : sd.by === 'road' ? 2 : 3) : (sd.by === 'road' || WALLISH.test(sd.by)) ? 0 : 3) * 100 + sd.d;
            sides.sort((p, r) => rank(p) - rank(r));
            for (const sd of sides) {
                if (!WALLISH.test(sd.by) && sd.by !== 'road') { if (sd.by === 'stairs' || sd.by === 'prop' || sides.some(t => t !== sd && (WALLISH.test(t.by) || t.by === 'road'))) continue; }   // never a quay's lip or a drop when there is a wall or a kerb; never a stair's side, never another prop
                /* a bench lies along the walk, its front to the open side; the rest keep their turn */
                const face = bench ? faceOf(ax === 0 ? -sd.sg : 0, ax === 1 ? -sd.sg : 0) : (q.face || 0);
                const e = ext(q, ax, face), gap = sd.by === 'road' ? 0.45 : (sd.by === 'fence' || sd.by === 'hedge' || sd.by === 'wall') ? 0.28 : WALLISH.test(sd.by) ? 0.14 : 0.45;
                for (const g of [gap, gap + 0.1, gap + 0.25]) {
                    let off = sd.sg * (sd.d - e - g), x = ax === 0 ? cx + off : cx, z = ax === 0 ? cz : cz + off, M = null, m = null;
                    /* the piece's own rays (its whole length, at its new turn) read the edge again: twice, it settles on the band */
                    for (let k = 0; k < 3; k++) { M = measure(q, x, z, y0, face); m = M[ax]; const side = sd.sg < 0 ? m.lo : m.hi; if (Math.abs(side - g) < 0.06 || side >= REACH - e - 0.2) break;
                        off = sd.sg * (side - g); if (ax === 0) x += off; else z += off; }
                    if (!offCentre(x, z)) continue;
                    if (clash(q, x, z, face, y0)) continue;
                    M = measure(q, x, z, y0, face); m = M[ax]; const clear = Math.max(m.lo, m.hi);
                    if (judge(q, M) || clear < CLEAR_MIN) continue;                    // the verdict's own rule: it must pass where it now stands
                    return { x: r3(x), z: r3(z), face, by: sd.by, clear, W: m.W, slid: s };
                }
            }
        }
        return null;
    };

    const tally = { outdoor: out.length, judged: 0, mid: 0, pinch: 0, moved: 0, left: 0, reported: 0, by: {} }, report = [];
    const bump = k => { tally.by[k] = (tally.by[k] || 0) + 1; };
    const nearSet = q => { for (const r of PG.near({ x0: q.x - 1.6, x1: q.x + 1.6, z0: q.z - 1.6, z1: q.z + 1.6 })) if (r.q && r.q !== q && SETS.test(r.q.key) && Math.hypot(r.q.x - q.x, r.q.z - q.z) < 1.6) return true;
        if (/garbage|trash_can/.test(q.key)) for (const r of PG.near({ x0: q.x - 3, x1: q.x + 3, z0: q.z - 3, z1: q.z + 3 })) if (r.q && r.q.key === 'dumpster' && Math.hypot(r.q.x - q.x, r.q.z - q.z) < 3) return true;   // the rubbish by a dumpster is the dumpster's
        return false; };
    for (const q of out) {
        if (isVeh(q) || FIXED.test(q.key) || /^roads_g_sign|signpost|power_pole|traffic_cone|traffic_barrel|barricade|sandbags|dumpster/.test(q.key)) continue;   // a car, a landmark, a kerb's pole, the cordon, a dumpster (a plot edge's barrier)
        if (o.skip && o.skip(q)) continue;
        const y0 = groundY(q); if (y0 == null) continue;
        if (stop(q.x, q.z, y0, q) === 'road' || (o.wet && o.wet(q.x, q.z))) continue; // a road's own thing, a thing afloat
        const v = judge(q, measure(q, q.x, q.z, y0)); tally.judged++;
        if (!v) continue;
        tally[v.why === 'MID' ? 'mid' : 'pinch']++;
        const row = { key: q.key, x: q.x, z: q.z, why: v.why, W: r3(v.m.W), clear: r3(v.clear), hug: r3(v.hug), across: v.m.ax ? 'z' : 'x', edges: [v.m.loBy, v.m.hiBy] };
        const may = MOVES.test(q.key) && !WALLED.test(q.key) && !nearSet(q);
        if (!o.fix || !may) { row.act = may ? 'found' : 'reported (not street furniture this pass moves)'; report.push(row); tally.reported++; bump(q.key + ' ' + v.why); continue; }
        const c = place(q, v, y0);
        if (!c) { row.act = 'left: no band spot within 10 m'; report.push(row); tally.left++; bump(q.key + ' ' + v.why + ' LEFT'); continue; }
        const r = recOf.get(q); if (r) r.q = null;
        row.to = [c.x, c.z, c.face]; row.act = 'moved to the ' + (c.by === 'road' ? 'kerb' : c.by) + ' band'; report.push(row);
        if (LOG) console.log('WALK move', q.key, q.x, q.z, '->', c.x, c.z, 'face', c.face, v.why, 'W', r3(c.W), 'clear', r3(c.clear));
        q.x = c.x; q.z = c.z; if (BENCH.test(q.key)) q.face = c.face; put(q);
        tally.moved++; bump(q.key + ' ' + v.why + ' > ' + (c.by === 'road' ? 'kerb' : c.by));
    }
    return { tally, report };
};
