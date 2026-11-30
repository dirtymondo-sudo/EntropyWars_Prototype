/* DISASTER CITY · THE LANDMARKS (file L: no district of its own; the old Downtown's pieces put into the 144 plots) — 2026-11-15, mondo:
   "add a canal, like a little mini venice or san antonoio board walk, leading out to the ocean" · "add a parking deck and overpass" · the
   Collapse "still fits among the other plots" · "Add whatever makes sense in a plot or district where it makes sense". His OK on the drawn
   plan 08:15 ("Build it as drawn"). Repo tooling only: `node bake-disaster-city.js` loads this file with the district files (the one hook)
   and runs it AFTER Bayside and Hero Plaza (file order), so their rows exist. Notes: docs/notes/areas-complexes.md "DISASTER CITY, THE
   LANDMARKS". Cells are city squares (cx west to east 0..143, cy north to south 0..143; one square = 3.5 m); gx(c) = a square LINE.

   1. THE CANAL (Bayside, the row-11 plots' north yard: squares cy 133-134): the ground sunk under the room's one sea (data.js terrain.sea,
      -1.45), so the bay's own water stands in it. From the west avenue's kerb (cx 105) east to the bay road (a culvert under its six
      squares), on under the boardwalk and through the sand to the bay. A plank walk on the north bank (cy 132), the south road's kerb walk
      the south bank (cy 135). Four footbridges, the boardwalk's bridge, a water stair at the west end. Nothing of Bayside's is removed: the
      staging's props that stood in the yard move to the banks, the plot fences that crossed the yard end at the walk.
   2. THE CAR PARK + THE OVERPASS (the Medical staging plot's south band, cx 123-130 · cy 141-143). 11-30: THE DECK IS GONE (mondo: cars
      hanging off its edge, one ramp one car wide). A car park on the ground: a drive in across the pavement at its west end, one lane one
      way east, six bays at 45 degrees, a drive out at the east end. The footbridge (square column 131) runs from a landing at the car
      park's east end over the south road AND the canal to a landing on the north walk; a stair east along the walk at the north end, a stair up from the car park's back at the south end. The ambulance stands in
      the first bay, the tent on the yard west of the car park.
   3. THE COLLAPSE (Hero Plaza, Memorial walk P05-06, the open west half; the memorial stays as Hero Plaza built it): the rubble mound,
      the fallen pillars, the wrecks, the barrel fires in the north-west quarter; THE TERRACE (3.5 m, a stair up its north side) in the
      south-west quarter.
   4. THE SET PIECES of the old city that had no place yet: the fortune tent + the high striker (Entertainment, Night market), the subway
      cart (Industrial, Rail service). Each stands on a free yard square found at bake time; with none free it is reported, never forced.
   PERFORMANCE: every piece is a catalogue prop (the instance pass, inside the plot chunks) or a terrain row; no new model, no new sheet. */
'use strict';
const N = 12;
const CAN = { x0: 105, x1: 135, y0: 133, y1: 135, bed: -2.6, mouth0: 141, mouth1: 154 };   // squares; the culvert is cx 135..140
const FOOT = [[108.5, 3.5], [114, 7], [121.5, 3.5], [130.5, 3.5]];                        // a footbridge: its middle (square lines), its width (m)
const LOT = { x0: 123, x1: 131, y0: 141, y1: 144 };                                        // the car park's squares: the lane on row y0, the bays on the two rows behind it
const BAY_FACE = 135, LINE_RY = -45;                                                        // a parked car's heading (nose in, south-east), a bay line's turn
const OVER = { cx: 131, h: 3.5 };                                                           // the overpass's square column, its height
const COL = { plot: 'P05-06' };

/* before the street furniture: the ground sheets (the bake reads the paint before `build`), the infill shop on the canal's mouth */
function apply(ctx) {
    const { features, gx, paintCell, cellAt } = ctx;
    for (let cx = CAN.x0; cx < 144; cx++) if ('.#'.indexOf(cellAt(cx, 132)) >= 0) paintCell(cx, 132, 'wood_planks');   // the north walk: planks
    /* the car park: the road's own sheet on its squares and on the two drives across the pavement */
    for (let cy = LOT.y0; cy < LOT.y1; cy++) for (let cx = LOT.x0; cx < LOT.x1; cx++) paintCell(cx, cy, 'asphalt');
    paintCell(LOT.x0, LOT.y0 - 1, 'asphalt'); paintCell(LOT.x1 - 1, LOT.y0 - 1, 'asphalt');
    /* the back-lot shop that closed the yard's east end (an infill of the tool's, 10.5 m along the plot line): one square now, north of the water */
    const X = gx(143) + 1.75;
    features.forEach(f => { if (f.k === 'texbuilding' && /^dc:in\d+$/.test(f.id || '') && Math.abs(f.x - X) < 0.1 && Math.abs(f.z - (gx(132) + 5.25)) < 0.1) { f.w = 3.5; f.z = ctx.r3(gx(132) + 1.75); } });
}

function build(ctx) {
    const { features, lateRows, props, gx, gc, r3, take, free, plotOf } = ctx;
    const cellOf = v => Math.floor((v + ctx.HALF) / 3.5);
    const mine = new Set();
    const prop = (key, x, z, face, o) => { const q = Object.assign({ key, x: r3(x), z: r3(z) }, face != null ? { face } : {}, o || {}); props.push(q); mine.add(q); return q; };
    const takeRect = (x0, y0, x1, y1) => { for (let cy = y0; cy < y1; cy++) for (let cx = x0; cx < x1; cx++) take(cx, cy); };
    /* a prop that stands on squares a piece needs moves to the square the piece names for it (never dropped) */
    const moveOut = (x0, y0, x1, y1, to) => props.forEach(q => { if (mine.has(q)) return; const cx = cellOf(q.x), cy = cellOf(q.z); if (cx < x0 || cx >= x1 || cy < y0 || cy >= y1) return; const t = to(q, cx, cy); if (t) { q.x = r3(t[0]); q.z = r3(t[1]); if (t[2] != null) q.face = t[2]; } });

    /* ═══ 1 · THE CANAL ═══ */
    const ZC = gx(134), Z0 = gx(CAN.y0), Z1 = gx(CAN.y1);
    const sink = (x0, x1) => lateRows.push({ k: 'plateau', id: 'dc:canal:' + x0, x: r3((gx(x0) + gx(x1)) / 2), z: ZC, w: r3(gx(x1) - gx(x0)), d: r3(Z1 - Z0), h: CAN.bed, sink: true, edge: 0.25, absY: true });
    /* what stood in the yard: the cars to the deck's forecourt, the row of palms and the cordon's pieces onto the banks (the palms keep their
       spacing on the north walk; a piece from the yard's south row goes to the kerb walk's inner edge) */
    let car = 0;
    moveOut(CAN.x0, CAN.y0, CAN.x1, CAN.y1, (q, cx, cy) => /^car_/.test(q.key) ? null : (cy === CAN.y0 ? [q.x, gc(132) + (q.key === 'palm_tree' ? -0.9 : 0.6)] : [q.x, gx(135) + 0.55]));
    moveOut(CAN.mouth0, CAN.y0, CAN.mouth1, CAN.y1, (q, cx, cy) => { if (cx < 146) return [q.x, gc(132) - 0.9]; if (q.key === 'rowboat') { q.y = r3(-1.62 - CAN.bed); return null; } return [q.x, q.z - (q.key === 'lifeguard_chair' ? 7 : 10.5)]; });   // the boardwalk's palm; the sunbeds and the lifeguard's chair three squares up the sand
    sink(CAN.x0, CAN.x1); sink(CAN.mouth0, CAN.mouth1);
    takeRect(CAN.x0, CAN.y0, CAN.x1, CAN.y1); takeRect(CAN.mouth0, CAN.y0, 144, CAN.y1);
    /* the tool's plot fences that ran north to south across the yard: cut back to the plot line (the walk and the water are one stretch) */
    for (let i = features.length - 1; i >= 0; i--) { const f = features[i];
        if ((f.k !== 'rail' && f.k !== 'wall') || f.ghost || f.x0 !== f.x1 || f.x0 < gx(CAN.x0) || f.x0 > gx(144)) continue;
        const a = Math.min(f.z0, f.z1), b = Math.max(f.z0, f.z1); if (b <= gx(132) + 0.1 || a >= Z1 - 0.1) continue;
        if (a < gx(132) - 0.1) { f.z0 = a; f.z1 = gx(132); } else features.splice(i, 1); }
    /* the water stair at the west end (the way out of the water; the other is the beach) */
    lateRows.push({ k: 'ramp', id: 'dc:canal:stair', absY: true, x0: r3(gx(CAN.x0) + 0.05), z0: ZC, x1: gx(CAN.x0 + 2), z1: ZC, w: 7, h0: 0, h1: CAN.bed, stairs: true, edge: 0.01 });
    /* the footbridges, the boardwalk's own bridge over the mouth */
    /* (BRIDGE rows, a second surface: the water runs on under them and a swimmer passes. A slab 0.3 m over the banks and 0.2 m thick leaves
       the swimmer's headroom over the sea; 0.3 m is a step the walker and the residents take. A `deck` row is written into the ground: a dam.) */
    const span = (id, cx, w, o) => lateRows.push(Object.assign({ k: 'bridge', id: 'dc:canal:' + id, x0: gx(cx), z0: r3(Z0 - 0.75), x1: gx(cx), z1: r3(Z1 + 0.75), w, y: 0.3, thick: 0.2, key: 'wood_planks', absY: true }, o || {}));
    FOOT.forEach(b => span('bridge:' + b[0], b[0], b[1]));
    span('boardwalk', 145, 7);
    /* Bayside's sea-wall rail ran on across the mouth: it stops either side of the boardwalk's bridge */
    features.concat(lateRows).forEach(f => { if (f.k !== 'rail' || f.x0 !== f.x1 || f.x0 < gx(144) || f.x0 > gx(146)) return; const a = Math.min(f.z0, f.z1), b = Math.max(f.z0, f.z1);
        if (a < Z0 - 0.5 && b > Z1 + 0.5) { f.z0 = a; f.z1 = r3(Z0 - 0.8); lateRows.push(Object.assign({}, f, { z0: r3(Z1 + 0.8), z1: b })); } });
    /* the culvert under the bay road: a dark arch in a stone face at either end of the six solid squares, a kerb stone along the two road edges */
    const stone = 0xb9b2a4, dark = 0x0b0e12;
    const mouth = (id, x, rot) => lateRows.push({ k: 'arch', id: 'dc:canal:' + id, x: r3(x), z: ZC, rot, parts: [
        { s: 'box', p: [0, -1.9, 0.02], size: [5.6, 1.7, 0.12], tint: dark },
        { s: 'box', p: [-3.15, -2.6, 0.06], size: [0.7, 2.6, 0.3], key: 'marble_light', tint: stone, uv: 1.75 }, { s: 'box', p: [3.15, -2.6, 0.06], size: [0.7, 2.6, 0.3], key: 'marble_light', tint: stone, uv: 1.75 },
        { s: 'box', p: [0, -0.2, 0.06], size: [7, 0.2, 0.3], key: 'marble_light', tint: stone, uv: 1.75 },
        { s: 'box', p: [0, 0, -0.2], size: [7, 0.55, 0.4], key: 'marble_light', tint: stone, uv: 1.75 } ] });
    mouth('culvert-w', gx(135) - 0.02, 270); mouth('culvert-e', gx(141) + 0.02, 90);
    /* the life on it: boats on the water (a small `y` lifts a prop off the bed, to the surface), benches and urns on the plank walk, café
       tables by the mall's side, the old quay's flood masts at the two ends. Decor stands off the squares' middles (the fence side). */
    const float = r3(-1.62 - CAN.bed);
    [[110.5, 133.45, 92], [117, 134.5, 268], [123.6, 133.45, 88], [127.2, 134.55, 272], [142.4, 134.4, 100]].forEach(b => prop('rowboat', gx(b[0]), gx(b[1]), b[2], { y: float }));
    [111, 116.5, 119.2].forEach(c => prop('iron_garden_bench', gx(c), gx(132) + 0.75, 0));
    FOOT.forEach(b => { for (const s of [-1, 1]) { const x = gx(b[0]) + s * (b[1] / 2 + 0.45); if (x > gx(125) - 0.5 && x < gx(130) + 0.5) continue; prop('stone_urn', x, gx(132) + 2.95); } });   // (not in the back-lot building on squares 125-129)
    [[122.5, 132.28], [123.75, 132.28]].forEach(t => { prop('tulip_table', gx(t[0]), gx(t[1]), 0); prop('cafeteria_chair', gx(t[0]), gx(t[1]) + 1.05, 0); });
    prop('flood_mast', gx(106) - 0.6, gx(132) + 1.2, 0); prop('flood_mast', gx(143) - 0.5, gx(135) + 0.6, 0);

    /* ═══ 2 · THE CAR PARK + THE OVERPASS (2026-11-30: the deck is gone. mondo: "cars hanging off the edge of the building and only one bridge
       that is wide enough for one car as the only way to get up there ... no parking spots where there is no way to physically park there or
       have a flow of traffic". A car park ON THE GROUND: in off the road's eastbound lanes at its west end, one lane one way east, six bays
       at 45 degrees on its right, out at the east end. The footbridge keeps its line and gets its own stair at the south end.) ═══ */
    const rail2 = (x0, z0, x1, z1) => lateRows.push({ k: 'rail', x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), model: 'guard' });
    const H = OVER.h, LX0 = gx(LOT.x0), LX1 = gx(LOT.x1), LZ = gx(LOT.y0 + 1), S45 = Math.SQRT1_2;
    const bay = (k, deep) => [LX0 + 0.4 + 3.5 * k + 1.75 + (deep || 1.95), LZ + 0.45 + (deep || 1.95)];   // a bay's middle (`deep`: how far down the bay)
    const driveX = cx => cx === LOT.x0 || cx === LOT.x1 - 1;
    /* the staging's pieces on the car park's squares: the ambulance into the first bay, the tent on the yard west of it, a palm to the yard
       east of the footbridge, the rest to the pavement's inner edge (never on a drive) */
    moveOut(LOT.x0, LOT.y0 - 1, LOT.x1 + 1, LOT.y1, (q, cx, cy) => { if (cy < LOT.y0 && !driveX(cx)) return null;
        if (q.key === 'car_ambulance') { const c = bay(0, 2.6); return [c[0], c[1], BAY_FACE]; } if (q.key === 'carnival_tent') return [gx(121.6), gx(142.4)];
        if (q.key === 'palm_tree') return [gc(132), gc(143)];
        return [driveX(cx) ? gx(cx === LOT.x0 ? cx : cx + 1) + (cx === LOT.x0 ? -0.6 : 0.6) : q.x, gx(LOT.y0) - 0.55]; });
    props.forEach(q => { if (/^car_/.test(q.key) && !mine.has(q) && cellOf(q.x) >= CAN.x0 && cellOf(q.x) < CAN.x1 && cellOf(q.z) >= CAN.y0 && cellOf(q.z) < CAN.y1) { const c = bay(car++ === 0 ? 3 : 5); q.x = r3(c[0]); q.z = r3(c[1]); q.face = BAY_FACE; delete q.y; } });   // the yard's two parked cars: into bays
    { const c = bay(1); prop('car_suv', c[0], c[1], BAY_FACE); } { const c = bay(4); prop('car_cadillac', c[0], c[1], BAY_FACE); }
    takeRect(120, LOT.y0, LOT.x1 + 1, LOT.y1); take(LOT.x0, LOT.y0 - 1); take(LOT.x1 - 1, LOT.y0 - 1);
    /* its paint: seven bay lines, the lane's edge line, a hatched end, IN and OUT on the drives */
    { const W = LX1 - LX0, D = gx(LOT.y1) - gx(LOT.y0), parts = [], WHITE = 0xe8e6dc, X = x => x - (LX0 + LX1) / 2, Z = z => z - (gx(LOT.y0) + gx(LOT.y1)) / 2;
      for (let k = 0; k <= 6; k++) parts.push({ s: 'box', p: [r3(X(LX0 + 0.4 + 3.5 * k + 1.95)), 0.015, r3(Z(LZ + 0.45 + 1.95))], ry: LINE_RY, size: [0.14, 0.02, 5.5], tint: WHITE });
      for (let k = 0; k < 3; k++) parts.push({ s: 'box', p: [r3(X(LX1 - 2.3 + k * 0.75)), 0.015, r3(Z(LZ + 1.6 + k * 0.75))], ry: -LINE_RY, size: [0.14, 0.02, 2.2 - k * 0.5], tint: WHITE });   // the dead corner past the last bay: hatched
      parts.push({ s: 'quad', flat: true, p: [r3(X(LX0 + 1.75)), 0.02, r3(Z(gx(LOT.y0) - 1.75))], ry: 180, size: [1.9, 1.0], key: 'txt:IN|#e8e6dc||2', uv: 'fit', kind: 'over' });
      parts.push({ s: 'quad', flat: true, p: [r3(X(LX1 - 1.75)), 0.02, r3(Z(gx(LOT.y0) - 1.75))], size: [2.6, 1.0], key: 'txt:OUT|#e8e6dc||2.6', uv: 'fit', kind: 'over' });
      lateRows.push({ k: 'arch', id: 'dc:carpark:paint', x: r3((LX0 + LX1) / 2), z: r3((gx(LOT.y0) + gx(LOT.y1)) / 2), rot: 0, parts }); void W; void D; }
    rail2(LX0 + 0.3, gx(LOT.y1) - 1, gx(OVER.cx) - 0.3, gx(LOT.y1) - 1);   // the back of the bays: a rail between the cars and the avenue's pavement (1 m in: the spread drops a fence within 0.9 m of a district line)
    prop('roads_g_sign_006', LX0 - 0.45, gx(LOT.y0) - 0.5, 0); prop('flood_mast', LX1 - 0.5, gx(LOT.y1) - 0.6, 0);
    /* the overpass: a stair up from the car park's back (north, on the footbridge's own column: a Bayside building stands east of it) → the
       south landing → over the south road and the canal → the landing on the north walk, its stair east along the walk */
    const OX = gc(OVER.cx);
    const rail = (x0, z0, x1, z1) => lateRows.push({ k: 'rail', x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), model: 'guard' });
    lateRows.push({ k: 'plateau', id: 'dc:overpass:landing', x: OX, z: gc(132), w: 3.5, d: 3.5, h: H, edge: 0.05, absY: true });
    lateRows.push({ k: 'plateau', id: 'dc:overpass:south', x: OX, z: gc(LOT.y0), w: 3.5, d: 3.5, h: H, edge: 0.05, absY: true });
    lateRows.push({ k: 'bridge', id: 'dc:overpass', x0: OX, z0: gc(LOT.y0), x1: OX, z1: gc(132), w: 3.2, y: H, absY: true });   // (landing middle to landing middle: a one-square tier's rim reads low on the 0.875 m field)
    lateRows.push({ k: 'ramp', id: 'dc:overpass:stair', absY: true, x0: r3(gx(134) + 0.35), z0: gc(132), x1: r3(gx(132) + 0.1), z1: gc(132), w: 3.2, h0: 0, h1: H, stairs: true, model: 'concrete', edge: 0.01 });
    lateRows.push({ k: 'ramp', id: 'dc:overpass:stair:south', absY: true, x0: OX, z0: r3(gx(LOT.y1) - 0.35), x1: OX, z1: r3(gx(LOT.y0 + 1) + 0.1), w: 3.2, h0: 0, h1: H, stairs: true, model: 'concrete', edge: 0.01 });
    rail(gx(OVER.cx) + 0.3, gx(LOT.y0) + 0.3, gx(OVER.cx) + 0.3, gx(LOT.y0 + 1) - 0.3); rail(gx(OVER.cx + 1) - 0.3, gx(LOT.y0) + 0.3, gx(OVER.cx + 1) - 0.3, gx(LOT.y0 + 1) - 0.3);   // the south landing: railed on its two sides
    moveOut(OVER.cx, 132, 134, 133, q => [q.x, gx(132) - 0.6]);
    takeRect(OVER.cx, 132, 134, 133); 

    /* ═══ 3 · THE COLLAPSE (Memorial walk's west half) ═══ */
    { const p = plotOf[COL.plot], PX = gx(p.x * N), PZ = gx(p.y * N), L = (lx, ly) => [r3(PX + lx * 3.5), r3(PZ + ly * 3.5)];
      const at = (key, lx, ly, face, o) => { const q = L(lx, ly); return prop(key, q[0], q[1], face, o); };
      /* Hero Plaza's benches and trees on these squares move to the walk's edge beside them (never dropped) */
      moveOut(p.x * N + 1, p.y * N + 1, p.x * N + 5, p.y * N + 5, q => [L(4.72, 0)[0], q.z]);
      moveOut(p.x * N + 2, p.y * N + 7, p.x * N + 5, p.y * N + 11, q => [L(4.72, 0)[0], q.z]);
      features.forEach(f => { if (f.k !== 'tree') return; const lx = (f.x - PX) / 3.5, ly = (f.z - PZ) / 3.5; if (lx >= 1 && lx < 5 && ly >= 1 && ly < 5) { f.x = L(0.5, 0)[0]; f.z = L(0, 0.5)[1]; } });   // the north-west tree: onto the plot's corner square
      /* the rubble mound where the tower came down, its stones and blocks, the fallen pillars, the wrecks, the barrel fires, the tape */
      { const c = L(3, 3); lateRows.push({ k: 'hill', id: 'dc:collapse:mound', x: c[0], z: c[1], r: 5.4, h: 1.5, open: true }); }
      [[2.2, 2.3], [3.4, 2.6], [4.2, 3.3], [3.3, 4.3], [1.9, 3.7], [2.55, 3.35], [1.5, 2.6]].forEach((s, i) => at('cave_stone', s[0], s[1], (i * 67) % 360));
      [[1.6, 1.7], [2.7, 1.5], [4.5, 2.7], [4.5, 3.9], [3.9, 4.6], [2.6, 4.6], [2.0, 3.2], [3.1, 3.7], [2.4, 2.6]].forEach((s, i) => at('cinder_block', s[0], s[1], (i * 41) % 360));
      at('concrete_pillar', 1.5, 1.5, 0); at('concrete_pillar', 4.5, 4.5, 0);
      at('crashed_car', 1.5, 4.5, 300); at('crashed_car_2', 3.75, 1.5, 20);
      at('brazier', 1.3, 3.2, 0); at('brazier', 4.7, 3.3, 0); at('brazier', 2.3, 1.25, 0);
      at('warning_tape', 3, 4.95, 0);
      takeRect(p.x * N + 1, p.y * N + 1, p.x * N + 5, p.y * N + 5);
      /* THE TERRACE: 3 x 2 squares at 3.5 m, the stair up its north side on the middle square */
      { const a = L(2, 9), b = L(5, 11), s0 = L(3.5, 7), s1 = L(3.5, 9);
        lateRows.push({ k: 'plateau', id: 'dc:collapse:terrace', x: r3((a[0] + b[0]) / 2), z: r3((a[1] + b[1]) / 2), w: r3(b[0] - a[0]), d: r3(b[1] - a[1]), h: 3.5, edge: 0.05 });
        lateRows.push({ k: 'ramp', id: 'dc:collapse:stair', x0: s0[0], z0: s0[1], x1: s1[0], z1: r3(s1[1] + 0.7), w: 3.2, h0: 0, h1: 3.5, stairs: true, model: 'concrete', edge: 0.01 });
        lateRows.push({ k: 'rail', x0: r3(a[0] + 0.3), z0: r3(b[1] - 0.3), x1: r3(b[0] - 0.3), z1: r3(b[1] - 0.3), model: 'guard' }, { k: 'rail', x0: r3(b[0] - 0.3), z0: r3(a[1] + 0.3), x1: r3(b[0] - 0.3), z1: r3(b[1] - 0.3), model: 'guard' });
        at('brazier', 4.5, 10.5, 0, { y: 3.5 }); at('cinder_block', 2.4, 9.4, 20, { y: 3.5 }); at('cinder_block', 2.6, 10.6, 70, { y: 3.5 });
        takeRect(p.x * N + 2, p.y * N + 7, p.x * N + 5, p.y * N + 11); } }

    /* ═══ 4 · THE SET PIECES ═══ */
    const freeIn = (name, w, h, lx0, ly0) => { const p = ctx.PLAN.plots.find(q => q.name === name); if (!p) return null;
        for (let ly = ly0 || 1; ly + h <= 11; ly++) for (let lx = lx0 || 1; lx + w <= 11; lx++) { let ok = true;
            for (let dy = 0; dy < h && ok; dy++) for (let dx = 0; dx < w && ok; dx++) if (!free(p.x * N + lx + dx, p.y * N + ly + dy, '.')) ok = false;
            if (ok) { takeRect(p.x * N + lx, p.y * N + ly, p.x * N + lx + w, p.y * N + ly + h); return [p.x * N + lx, p.y * N + ly]; } }
        console.warn('[landmarks] no free yard for a set piece on', name); return null; };
    { const c = freeIn('Night market', 2, 1); if (c) { prop('fortune_tent', gc(c[0]), gc(c[1]), 180); prop('high_striker', gc(c[0] + 1), gc(c[1]), 180); } }
    { const c = freeIn('Rail service', 3, 1, 7, 10); if (c) prop('subway_cart', gc(c[0] + 1), gc(c[1]), 90); }
    console.warn('[landmarks]', JSON.stringify({ props: mine.size }));
}

module.exports = { apply, build };
