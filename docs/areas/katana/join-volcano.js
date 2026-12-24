/* KATANA ISLAND + THE VOLCANO ISLAND, ONE ROOM (2026-11-30, mondo on the swim between the two islands: "Can we make it a seamless swim? It's not as
   big as disaster city and the beach so it should be fine"; his rule 11-17: smaller than Disaster City = one room).
   Read by bake-katana.js as ITS last step. Notes: docs/notes/areas-complexes.md "THE EMPIRE'S ISLANDS, ONE ROOM".

   WHAT IT DOES. The two islands' rooms touched along one line of the world map (Katana 9 x 9 plots at 21,-13; the Volcano Island 6 x 6 at 22,-19) and
   the line was a loading card. This file sets BOTH down in one room of 9 x 15 plots (378 x 630 m, at 21,-19 on the world), every square where it
   stood on the world: nothing of either island is redesigned.

       Katana's own frame (bake-katana.js, 9 x 9)        ->  the room:  x,      z + 126     (rows 6..14)
       the Volcano Island's frame (bake-beach.js, 6 x 6) ->  the room:  x - 21, z - 189     (rows 0..5, columns 1..6)

   bake-katana.js still designs Katana in its own 9 x 9 frame and its district files are unchanged; the Volcano Island's block stays in data.js
   as THE SOURCE (bake-beach.js writes it; `docs/areas/beach/districts/O.js` is still its design) and the room itself is retired (data.js
   DOOR_HQ.retired). After an edit of the Volcano Island: `node bake-beach.js`, then `node bake-katana.js`, then `node bake-map.js site_prebuilt_bermuda_katana`.

   THE GROUND. One grid of 108 x 180 squares; the two islands' squares are copied, the three columns of water that had no room (west and east of
   the Volcano Island's box) are sea floor. The Volcano Island's painted sheets are a GROUND ZONE of their own (three-renderer.js THE GROUND ZONES:
   a piece of ground reads 8 sheets; the two islands have 9 between them).
   THE BOAT. The boat door between the two islands (`katana_volcano`) is gone with the line it crossed: a skiff is moored at each of its ends, you
   sail it yourself (or swim). The other boats' places (data.js DOOR_HQ.links `beach_volcano`, `volcano_frozen`), the island's flags
   (HQ_ZONE_FLAGS rows) and the residents (HQ_NPC_PLACES) are written in the ROOM's metres: this file's `KZ`, `VX`, `VZ` are the shifts. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = path.join(__dirname, '../../..');
const C = 3.5, COLS = 9, ROWS = 15, W = COLS * 12, H = ROWS * 12, HW = W * C / 2, HD = H * C / 2;
const KZ = 126, VX = -21, VZ = -189, SEA_BED = -350;
const VOLCANO = 'site_prebuilt_bermuda_ow_volcano';
const r3 = v => Math.round(v * 1000) / 1000;
const MOOR = [   // the two ends of the old boat door, in the ROOM's metres: [x, z, face]
    [145.25, -43.75 + KZ, 0], [-106.75 + VX, -57.75 + VZ, 180],
];

function volcanoRoom() {
    const src = fs.readFileSync(path.join(REPO, 'data.js'), 'utf8'), a = src.indexOf('/* BEACH140-BEGIN'), b = src.indexOf('BEACH140-END');
    if (a < 0 || b < a) throw new Error('THE ISLANDS: no BEACH140 block in data.js (run node bake-beach.js)');
    const o = vm.runInNewContext('({' + src.slice(a, src.lastIndexOf('/*', b)) + '})', { hqSeaShell: q => ({ __sea: q }), hqAncientShell: q => q, HQ_ROOM_LOOKS: new Proxy({}, { get: () => ({}) }) });
    if (!o[VOLCANO]) throw new Error('THE ISLANDS: the Volcano Island is not in the BEACH140 block');
    return o[VOLCANO];
}
function moveFeat(f0, dx, dz) {
    const f = JSON.parse(JSON.stringify(f0)), mx = x => r3(x + dx), mz = z => r3(z + dz);
    if (f.x != null) { f.x = mx(f.x); f.z = mz(f.z); }
    if (f.x0 != null) { f.x0 = mx(f.x0); f.z0 = mz(f.z0); f.x1 = mx(f.x1); f.z1 = mz(f.z1); }
    if (f.pts) f.pts = f.pts.map(p => [mx(p[0]), mz(p[1])].concat(p.slice(2)));
    return f;
}
function movePoint(p0, dx, dz) {
    const p = Object.assign({}, p0, { x: r3(p0.x + dx), z: r3(p0.z + dz) });
    if (Array.isArray(p.route)) p.route = p.route.map(q => [r3(q[0] + dx), r3(q[1] + dz)].concat(q.slice(2)));
    return p;
}

/* K = { W, H, slope (Buffer, 4 Int16 a square), paint (Uint8Array), PAL, feats, props, npc, SP, names, districts } : Katana as bake-katana.js made it */
function join(K) {
    if (K.W !== 108 || K.H !== 108) throw new Error('THE ISLANDS: Katana is not the 9 x 9 this file was written for');
    const V = volcanoRoom(), VT = V.terrain, vc = VT.slope.cells;
    if (vc.nx !== 72 || vc.nz !== 72 || vc.x0 !== -126 || vc.z0 !== -126 || vc.res !== C) throw new Error('THE ISLANDS: the Volcano Island is not the 6 x 6 this file was written for');
    const vs = Buffer.from(vc.d, 'base64'), vp = Buffer.from(VT.paint.d, 'base64');
    const slope = Buffer.alloc(W * H * 8), paint = new Uint8Array(W * H);
    for (let i = 0; i < W * H * 4; i++) slope.writeInt16LE(SEA_BED, i * 2);
    /* the palette: Katana's eight first (the room's own ground reads them), then whatever else the Volcano Island paints */
    const pal = K.PAL.slice(), vpal = VT.paint.pal, vix = vpal.map(n => { let i = pal.indexOf(n); if (i < 0) { pal.push(n); i = pal.length - 1; } return i + 1; });
    if (pal.length > 16) throw new Error('THE ISLANDS: more than 16 painted sheets');
    const KJ = (-K.H * C / 2 + KZ + HD) / C, VI = (vc.x0 + VX + HW) / C, VJ = (vc.z0 + VZ + HD) / C;   // the first row / column of each island's grid in the room's
    if (KJ !== 72 || VI !== 12 || VJ !== 0) throw new Error('THE ISLANDS: the islands do not fall on whole squares');
    for (let y = 0; y < K.H; y++) { K.slope.copy(slope, ((y + KJ) * W) * 8, y * K.W * 8, (y + 1) * K.W * 8); for (let x = 0; x < K.W; x++) paint[(y + KJ) * W + x] = K.paint[y * K.W + x]; }
    for (let y = 0; y < vc.nz; y++) { vs.copy(slope, ((y + VJ) * W + VI) * 8, y * vc.nx * 8, (y + 1) * vc.nx * 8); for (let x = 0; x < vc.nx; x++) { const v = vp[y * vc.nx + x]; paint[(y + VJ) * W + x + VI] = v ? vix[v - 1] : 0; } }
    /* (the line the two rooms shared: both sides were sea floor there, so nothing is blended) */
    const hAt = (i, j) => { const o = (j * W + i) * 8; return Math.max(slope.readInt16LE(o), slope.readInt16LE(o + 2), slope.readInt16LE(o + 4), slope.readInt16LE(o + 6)) / 100; };

    const ids = {}; K.feats.forEach(f => { if (f.id) ids[f.id] = 1; });
    const feats = K.feats.map(f => moveFeat(f, 0, KZ)).concat(VT.features.map(f0 => { const f = moveFeat(f0, VX, VZ); if (f.id && ids[f.id]) f.id = 'vi:' + f.id; return f; }));
    const props = K.props.map(p => movePoint(p, 0, KZ)).concat(V.props.map(p => movePoint(p, VX, VZ)));
    const npc = K.npc.map(p => movePoint(p, 0, KZ)).concat((V.npcSpots || []).map(p => movePoint(p, VX, VZ)));
    /* the skiffs: the nearest open water (1.2 m deep or more, water all round) to each end of the old boat door */
    const skiffs = [];
    MOOR.forEach(m => { const ci = Math.floor((m[0] + HW) / C), cj = Math.floor((m[1] + HD) / C); let best = null;
        for (let dj = -7; dj <= 7; dj++) for (let di = -7; di <= 7; di++) { const i = ci + di, j = cj + dj; if (i < 2 || j < 2 || i >= W - 2 || j >= H - 2) continue;
            let ok = true; for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1; a++) if (hAt(i + a, j + b) > -1.2) { ok = false; break; }
            if (!ok) continue; const d = di * di + dj * dj; if (!best || d < best.d) best = { d, i, j }; }
        if (!best) throw new Error('THE ISLANDS: no water for a skiff near ' + m[0] + ', ' + m[1]);
        const p = { key: 'skiff', x: r3(-HW + (best.i + 0.5) * C), z: r3(-HD + (best.j + 0.5) * C), face: m[2] }; props.push(p); skiffs.push([p.x, p.z]); });
    const pid = (c, r) => 'P' + String(c).padStart(2, '0') + '-' + String(r).padStart(2, '0'), cr = id => /^P(\d+)-(\d+)$/.exec(id).slice(1).map(Number);
    const names = K.names.map(n => { const q = cr(n[0]); return [pid(q[0], q[1] + 3)].concat(n.slice(1)); })
        .concat(((V.plots || {}).names || []).map(n => { const q = cr(n[0]); return [pid(q[0] + 1, q[1])].concat(n.slice(1)); }));
    const VB = [r3(vc.x0 + VX), r3(vc.z0 + VZ), r3(vc.x0 + VX + vc.nx * C), r3(vc.z0 + VZ + vc.nz * C)];
    return {
        W, H, HW, HD, COLS, ROWS, slope, paint, pal, feats, props, npc, names, skiffs,
        zones: [{ x0: VB[0], z0: VB[1], x1: VB[2], z1: VB[3], floor: VT.floor, cliff: VT.cliff, path: VT.path, pal: vpal.slice(0, 8) }],
        districts: Object.assign({}, K.districts, { O: 'The Volcano Island' }),
        SP: { x: K.SP.x, z: r3(K.SP.z + KZ) },
        count: { volcanoRows: VT.features.length, volcanoProps: V.props.length, volcanoPeople: (V.npcSpots || []).length, pal: pal.length, skiffs: skiffs.length },
    };
}
module.exports = { join, KZ, VX, VZ, COLS, ROWS, VOLCANO };
