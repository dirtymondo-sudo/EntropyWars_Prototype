/* A MINOR CATASTROPHE, the jazz club of Disaster City (2026-12-25, mondo: "I really want there to be a jazz lounge/night bar in disaster city ... Complete
   with a kitchen, backroom, stage, sketchy alleway out the backdoor, all of that stuff ... If an existing building(s) need to be removed to fit it, so be
   it"; his OK on the plan the same day, https://claude.ai/artifact/BjUxpxQqcxarr3cyLZx5SE). Entertainment, on the boulevard beside the cab stand.

   Runs on the FINISHED room (bake-disaster-city.js, right after THE NEIGHBOURHOODS), so every number here is a place as it is walked: metres, north = -z.
   THE SITE: the Upper Crust Bakery's lot + the bare yard behind it. The bakery stands across the boulevard now (31.5 m south, the same building), the
   yard's fair pieces in the Arcade's yard, the noodle stall beside the other one on Lantern Lane. Nothing is dropped (`clear`).
   THE LEVELS are the ground's own: the floor 7 (z > -126), the bar terrace, kitchen, backroom, green room and alley 8.75, the lounge wing 10.5 (x < 154).
   Where two levels meet the ground banks 0.875 m into the LOWER square: a built mass stands over every such line (the banquettes, the ledges, the stage).
   THE SHELL = two hollow texbuildings (`dc:E-jazz`, `dc:E-jazz:lounge`: unseen walls, roof, swinging doors); everything seen = the arch rows. */
'use strict';
const C = 3.5, r3 = v => Math.round(v * 1000) / 1000;
/* ---------- THE SITE ---------- */
const BAKERY = 31.5, LOT = [154, -126, 172.6, -115];                                                     // the bakery's lot as it stood (its two door pots included)
/* [key, from x, z, to x, z, face] */
const MOVES = [
    ['palm_tree', 159.25, -92.75, 152.25, -92.75], ['palm_tree', 166.25, -92.75, 148.75, -92.75], ['palm_tree', 145.25, -131.25, 145.25, -124.25],
    ['fortune_tent', 145.25, -138.25, 247.9, -130.4, 180], ['high_striker', 148.75, -138.25, 242.4, -129.6, 60], ['popcorn_cart', 161, -138.3, 250.4, -138.9, 270],      // the yard's fair joins the Arcade's
    ['picnic_table', 159.4, -133.2, 243.4, -138.6], ['picnic_table', 165.9, -131.4, 253, -129.9], ['picnic_table', 170.6, -135.6, 252.8, -141.2],
    ['item_police_barricade', 152.25, -127.75, 156.3, -140.75, 172], ['traffic_cone', 147.875, -126.25, 157.9, -140.5], ['traffic_cone', 149.625, -126.25, 176, -142.6],
    ['dumpster', 155.75, -85.75, 168.4, -142.45, 180], ['city_bin', 167.3, -127.11, 165.4, -114.85, 180], ['city_bin', 153.265, -130.2, 142.75, -135.6, 90]
];
const PALE = 2, SLAB = 3;                                                                                // the paint sheet: planting, slab
function clear(o) {
  /* the two street beds on the lot (their palms left with the yard): the one inside the lounge goes, the one behind it stops short of its wall */
  const TB = o.room.terrain; TB.beds = (TB.beds || []).filter(b => !(Math.min(b[0], b[2]) >= 143.4 && Math.max(b[0], b[2]) <= 147.1 && Math.min(b[1], b[3]) >= -133.1 && Math.max(b[1], b[3]) <= -129.4));
  TB.beds.forEach(b => { if (Math.min(b[0], b[2]) < 143.4 || Math.max(b[0], b[2]) > 147.1 || Math.min(b[1], b[3]) < -143.6) return; [1, 3].forEach(k => { if (b[k] === -140) b[k] = -140.5; }); });
    const { room, say } = o, T = room.terrain, F = T.features, props = room.props, inLot = (x, z) => x >= LOT[0] && x <= LOT[2] && z >= LOT[1] && z <= LOT[3];
    let n = 0;
    F.forEach(f => { const own = /P09-07-B1/.test(f.id || ''), blk = f.k === 'wall' && f.block && inLot((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2);
        if (!own && !blk) return; n++; ['z', 'z0', 'z1'].forEach(k => { if (typeof f[k] === 'number') f[k] = r3(f[k] + BAKERY); }); });
    props.forEach(p => { if (inLot(p.x, p.z) && !/fire_hydrant/.test(p.key)) { p.z = r3(p.z + BAKERY); n++; } });
    if (n < 25) say.push('the bakery moved only ' + n + ' rows');
    MOVES.forEach(m => { let b = null, bd = 0.9; props.forEach(q => { if (q.key !== m[0]) return; const d = Math.hypot(q.x - m[1], q.z - m[2]); if (d < bd) { bd = d; b = q; } });
        if (!b) { say.push('no ' + m[0] + ' at ' + m[1] + ', ' + m[2]); return; } b.x = m[3]; b.z = m[4]; if (m[5] != null) b.face = m[5]; });
    /* the noodle stall: beside its twin on Lantern Lane; the tour map: to the cab stand's corner; the lane's signs + lamp: off the alley's wall */
    const at = (re, dx, dz) => { let k = 0; F.forEach(f => { if (re.test(f.id || '')) { f.x = r3(f.x + dx); f.z = r3(f.z + dz); k++; } }); if (!k) say.push('no ' + re); };
    at(/^dc:E-yatai-1:/, -7, 0); F.forEach(f => { if (f.k === 'wall' && f.block && f.x0 === 159.25 && f.z0 === -141.75) { f.x0 -= 7; f.x1 -= 7; } });
    at(/^dc:E-tourmap-0:/, -12.05, 0.35); at(/^dc:E-lane-w-s[13]:/, 0, -0.42);
    const l = T.gen.lamps.find(q => Math.abs(q.x - 163.85) < 0.1 && Math.abs(q.z + 143.05) < 0.1); if (l) l.z = -143.95; else say.push('no lane lamp');
    /* the pipe rails on the old retaining edges, the double flight up to the lane (one square of it is the club's own stair now) */
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; if (f.id === 'dc:stair:P09-06S' || (f.k === 'rail' && ((f.z0 === -126 && f.z1 === -126 && f.x0 === 154) || (f.x0 === 154 && f.x1 === 154 && f.z0 === -143.28)))) F.splice(i, 1); }
    F.push({ k: 'ramp', id: 'dc:stair:P09-06S', absY: true, x0: 176.75, z0: -122.5, x1: 176.75, z1: -126, w: 3.5, h0: 7, h1: 8.75, stairs: true, model: 'concrete', edge: 0.01 });
    /* the ground: the lounge's west squares lay on the avenue's fall, the bakery's new front row on the pavement's */
    const S = T.slope.cells, H = new Int16Array(Uint8Array.from(Buffer.from(S.d, 'base64')).buffer), P = T.paint, buf = Buffer.from(P.d, 'base64');
    const cells = (x0, z0, x1, z1, fn) => { for (let z = z0 + C / 2; z < z1; z += C) for (let x = x0 + C / 2; x < x1; x += C) fn(x, z); };
    const level = (x0, z0, x1, z1, h) => cells(x0, z0, x1, z1, (x, z) => { const k = (Math.floor((z - S.z0) / C) * S.nx + Math.floor((x - S.x0) / C)) * 4; for (let q = 0; q < 4; q++) H[k + q] = Math.round(h * 100); });
    const paint = (x0, z0, x1, z1, v) => cells(x0, z0, x1, z1, (x, z) => { buf[Math.round((z - P.z0) / P.res) * P.nx + Math.round((x - P.x0) / P.res)] = v; });
    level(143.5, -140, 147, -126, 10.5); level(154, -94.5, 171.5, -91, 7);
    paint(143.5, -140, 154, -126, SLAB); paint(154, -143.5, 178.5, -115.5, SLAB); paint(154, -94.5, 171.5, -84, SLAB); paint(147, -94.5, 154, -91, PALE); paint(143.5, -126, 147, -122.5, PALE);
    S.d = Buffer.from(H.buffer).toString('base64'); P.d = buf.toString('base64');
    return n;
}

/* ---------- THE CLUB ---------- */
function club() {
  const P = [], props = [], CX = 160, CZ = -128;           // the arch row stands at CX, CZ, y 0: every height is absolute
  const L = 7, T = 8.75, U = 10.5, ROOF = 14.6, PAR = 15.6; // floor, terrace, lounge, roof slab, parapet
  const C = { tile: 0x23303a, brick: 0xc9a598, brass: 0xc89b52, black: 0x15161a, walnut: 0x6a4630, wall: 0x24424a, wine: 0x7c1f2c, ivory: 0xefe6d2, dark: 0x1c1a1e, amber: 0xffb45a, cream: 0xd8c7a4 };
  const K = { brick: 'urban:BrickUrban2a', tile: 'urban:TileSubway4a', wood: 'urban:WoodFlooring1a', plank: 'urban:WoodFlooring1b', plaster: 'urban:PlasterWallPainted1a', stucco: 'urban:PlasterWallStucco1a', marble: 'urban:TileMarble2a', win: 'urban:GlassWindowSquare3a-Glow', fac: 'urban:GlassWindowFactory1a-Glow', kitT: 'urban:TileSubway1a', kitF: 'urban:TileGeneric5b', conc: 'urban:ConcreteGeneric3a', truss: 'urban:MetalTruss1a', metal: 'urban:MetalCorrugatedPainted1a' };
  const add = o => { const q = o.p; o.p = [+(q[0] - CX).toFixed(3), +q[1].toFixed(3), +(q[2] - CZ).toFixed(3)]; P.push(o); return o; };
  const box = (x, y, z, w, h, d, o) => add(Object.assign({ s: 'box', p: [x, y, z], size: [w, h, d], tint: 0xffffff }, o));
  const cyl = (x, y, z, r, h, o) => add(Object.assign({ s: 'cyl', p: [x, y, z], r, h, seg: 10, tint: 0xffffff }, o));
  const quad = (x, y, z, w, h, ry, o) => add(Object.assign({ s: 'quad', p: [x, y, z], size: [w, h], ry, tint: 0xffffff }, o));
  const txt = (x, y, z, w, h, ry, words, fg, font, o) => quad(x, y, z, w, h, ry, Object.assign({ key: `txt:${words}|${fg}||${(w / h).toFixed(2)}||${font}||${(o && o.look) || 'none.none.neon.0'}`, uv: 'fit', kind: 'over', glow: 1 }, o));
  const prop = (key, x, y, z, face, o) => props.push(Object.assign({ key, x, z, face: face || 0, y, floor: true, mount: 0, noLight: true, abs: 1 }, o));
  const feat = [], light = (x, y, z, color, intensity, dist) => props.push({ key: 'light_glow', x, z, y, floor: true, light: { color, intensity, dist, y: 0 } });
  /* what the walker and a fight read: an unseen wall from (x0, z0) to (x1, z1), its foot and top; a table's own small block */
  const ghost = (x0, z0, x1, z1, y0, y1, t) => feat.push({ k: 'wall', absY: true, x0: r3(x0), z0: r3(z0), x1: r3(x1), z1: r3(z1), t: t || 0.3, ghost: true, rail: false, h: r3(y1 - y0), y: r3(y1), y0: r3(y0) });
  const block = (x, y, z, t, h) => feat.push({ k: 'wall', absY: true, x0: r3(x), z0: r3(z), x1: r3(x), z1: r3(z), t, ghost: true, rail: false, block: true, h, y: r3(y + h), y0: y });
  /* a wall along x (ax 'x', at z = c) or along z: from a to b, y0..y1, holes [[from, to, bottom, top]]; two skins */
  const wall = (ax, c, a, b, y0, y1, holes, ext, int_, side) => {
    const seg = (a0, b0, lo, hi) => { if (b0 - a0 < 0.02 || hi - lo < 0.02) return; const m = (a0 + b0) / 2, w = b0 - a0;
      const put = (off, th, st) => { if (!st) return; ax === 'x' ? box(m, lo, c + off, w, hi - lo, th, st) : box(c + off, lo, m, th, hi - lo, w, st); };
      put(0.06 * side, 0.12, ext); put(-0.06 * side, 0.12, int_); };
    let u = a; (holes || []).slice().sort((p, q) => p[0] - q[0]).forEach(h => { seg(u, h[0], y0, y1); seg(h[0], h[1], y0, h[2]); seg(h[0], h[1], h[3], y1); u = h[1]; }); seg(u, b, y0, y1);
  };
  const X0 = 154, X1 = 175, XW = 143.6, ZN = -140, ZM = -126, ZS = -115.5;
  const brick = { key: K.brick, tint: C.brick }, inn = { key: K.plaster, tint: C.wall }, kit = { key: K.kitT, tint: 0xf2f2ec }, off = { key: K.plaster, tint: 0x5a2f2a }, grn = { key: K.plaster, tint: 0x7a3a44 };
  /* ---------- FLOORS, CEILINGS, ROOF ---------- */
  box((X0 + X1) / 2, L - 0.1, -120.75, 21, 0.14, 10.5, { key: K.wood, tint: 0x7a5238 });
  box((X0 + X1) / 2, T - 0.1, -133, 21, 0.14, 14, { key: K.wood, tint: 0x6d4833 });
  box(148.8, U - 0.1, -133, 10.4, 0.14, 14, { key: K.wood, tint: 0x5f3f30 });
  box(169.75, T + 0.045, -136.5, 10.5, 0.02, 7, { key: K.kitF, tint: 0xe4e0d4 });
  box((X0 + X1) / 2, ROOF, (ZN + ZS) / 2, 21, 0.3, 24.5, { key: K.stucco, tint: 0x2a2224, under: true, keyTop: K.conc, tintTop: 0x55565a });
  box(148.8, ROOF, -133, 10.4, 0.3, 14, { key: K.stucco, tint: 0x2a2224, under: true, keyTop: K.conc, tintTop: 0x55565a });
  /* the low rooms' ceiling (kitchen, corridor, office, green room) */
  box(164.5, 12.05, -136.5, 21, 0.12, 7, { key: K.stucco, tint: 0xcfc6b8, under: true });
  box(157.5, 12.05, -131.25, 7, 0.12, 3.5, { key: K.stucco, tint: 0xcfc6b8, under: true });
  /* ---------- OUTER WALLS ---------- */
  const winS = [[155.2, 157.4], [158.3, 160.5], [161.4, 163.6], [164.5, 166.7]].map(w => [w[0], w[1], 8.35, 10.25]);
  wall('x', ZS, X0, X1, L, PAR, [...winS, [168.35, 171.15, L, 9.75]], brick, inn, 1);
  wall('x', ZN, X0, X1, T, PAR, [[162.0, 163.5, T, 10.95]], brick, null, -1); wall('x', ZN + 0.13, X0, 161, T, 12.05, [], null, off, -1); wall('x', ZN + 0.13, 161, 164.5, T, 12.05, [[162.0, 163.5, T, 10.95]], null, off, -1); wall('x', ZN + 0.13, 164.5, X1, T, 12.05, [], null, kit, -1);
  wall('x', ZN, XW, X0, U, PAR, [[145.0, 147.4, 11.4, 13.4], [149.6, 152.0, 11.4, 13.4]], brick, inn, -1);
  wall('z', X1, ZN, ZS, L, PAR, [[-139.0, -137.5, T, 10.95], [-120.0, -118.5, L, 9.2]], brick, null, 1);
  wall('z', X1 - 0.13, ZM - 7, ZS, L, ROOF, [[-120.0, -118.5, L, 9.2]], null, inn, 1);
  wall('z', X1 - 0.13, ZN, ZM - 7, T, 12.05, [[-139.0, -137.5, T, 10.95]], null, kit, 1);
  wall('z', X0, ZM, ZS, L, PAR, [], brick, inn, -1); box(X0 + 0.2, L, -120.75, 0.1, 1.9, 10.5, { key: K.plank, tint: C.walnut });
  wall('z', XW, ZN, ZM, U - 1, PAR, [[-139.25, -137.25, U, 12.8], [-134.9, -132.6, 11.3, 13.3], [-131.6, -129.7, 11.3, 13.3]], brick, inn, -1);
  wall('x', ZM, XW, X0, U - 1.8, PAR, [[145.0, 146.0, 12.2, 13.2], [148.4, 149.4, 12.2, 13.2], [151.2, 153.2, 11.3, 13.3]], brick, inn, 1);
  /* the lit panes in the window holes (warm glass, thin black bars) */
  const pane = (x, y, z, w, h, ry) => { quad(x, y, z, w, h, ry, { key: K.win, glow: 0.8, tint: 0xffc070, gain: 1.5, ds: true, uv: 'fit' });
    const c = ry % 180 === 0; for (const f of [-0.5, 0.5]) c ? box(x + f * w, y, z, 0.07, h, 0.2, { tint: C.black }) : box(x, y, z + f * w, 0.2, h, 0.07, { tint: C.black });
    for (const g of [0, 1]) c ? box(x, y + g * h - 0.03, z, w + 0.07, 0.07, 0.2, { tint: C.black }) : box(x, y + g * h - 0.03, z, 0.2, 0.07, w + 0.07, { tint: C.black }); };
  winS.forEach(w => pane((w[0] + w[1]) / 2, 8.35, ZS, 2.2, 1.9, 0));
  [[146.2, 2.4], [150.8, 2.4]].forEach(w => pane(w[0], 11.4, ZN, w[1], 2, 180));
  pane(XW, 11.3, -133.75, 2.3, 2, 90); pane(XW, 11.3, -130.65, 1.9, 2, 90); pane(152.2, 11.3, ZM, 2, 2, 0); pane(145.5, 12.2, ZM, 1, 1, 0); pane(148.9, 12.2, ZM, 1, 1, 0);
  /* ---------- THE FRONT: black glazed tile, brass lines, the KEYBOARD, the marquee ---------- */
  const F = ZS + 0.12;
  for (const [a, b] of [[X0, 155.2], [157.4, 158.3], [160.5, 161.4], [163.6, 164.5], [166.7, 168.35], [171.15, X1]]) { box((a + b) / 2, L - 0.1, F + 0.06, b - a, 3.6, 0.14, { key: K.tile, tint: C.tile }); }
  winS.forEach(w => { box((w[0] + w[1]) / 2, L - 0.1, F + 0.06, 2.2, 1.45, 0.14, { key: K.tile, tint: C.tile }); box((w[0] + w[1]) / 2, 8.35 - 0.12, F + 0.14, 2.5, 0.12, 0.34, { tint: C.brass }); box((w[0] + w[1]) / 2, 10.25, F + 0.12, 2.5, 0.16, 0.26, { tint: C.brass }); });
  box(164.5, 10.5, F + 0.1, 21.3, 0.12, 0.3, { tint: C.brass }); box(164.5, 10.62, F + 0.08, 21.1, 0.5, 0.22, { tint: C.black }); box(164.5, 11.1, F + 0.2, 21.5, 0.16, 0.6, { tint: C.brass });
  /* 21 white keys, a metre each, black keys 2 + 3; the lip under them carries a steady light line */
  const kz = F + 0.28; box(164.5, 11.26, F + 0.12, 21.2, 0.1, 0.5, { tint: 0xffe2b0, glow: 0.9 });
  for (let i = 0; i < 21; i++) { box(X0 + 0.5 + i, 11.4, F + 0.16, 0.94, 3.3, 0.34, { key: K.plaster, tint: C.ivory, gain: 1.7, glow: 0.4 }); box(X0 + 0.5 + i, 11.36, F + 0.24, 0.94, 0.34, 0.4, { key: K.plaster, tint: C.ivory, gain: 1.8, glow: 0.45 }); }
  for (let i = 0; i < 20; i++) if (![2, 6].includes(i % 7)) box(X0 + 1 + i, 12.75, F + 0.36, 0.56, 1.95, 0.5, { tint: C.black });
  box(164.5, 14.7, F + 0.3, 21.6, 0.4, 0.9, { tint: C.black }); box(164.5, 15.1, F + 0.34, 21.8, 0.14, 1.0, { tint: C.brass }); box(164.5, 15.24, F + 0.1, 21.3, 0.55, 0.4, { tint: C.black }); void kz;
  /* the brick sides get a brass-topped parapet and pilasters */
  box(153.9, PAR, -120.75, 0.5, 0.16, 10.7, { tint: C.black }); box(175.05, PAR, -127.75, 0.5, 0.16, 24.7, { tint: C.black }); box(148.8, PAR, -125.95, 10.6, 0.16, 0.5, { tint: C.black }); box(XW, PAR, -133, 0.5, 0.16, 14.2, { tint: C.black }); box(159.3, PAR, ZN, 31.6, 0.16, 0.5, { tint: C.black });
  for (const z of [-139.8, -136.4, -131.9 - 0.25, -129, -126.2]) box(XW - 0.2, U - 1.4, z, 0.22, PAR - U + 1.4, 0.6, { key: K.brick, tint: 0xa58377 });
  box(XW - 0.16, U - 1.4, -131.3, 0.2, 2.1, 10.8, { key: K.tile, tint: C.tile }); box(XW - 0.2, 11.15, -131.4, 0.3, 0.12, 10.8, { tint: C.brass });
  box(148.8, T, ZM + 0.18, 10.4, 2.3, 0.12, { key: K.tile, tint: C.tile }); box(148.8, 11.05, ZM + 0.22, 10.4, 0.12, 0.24, { tint: C.brass });
  /* the marquee: a drum-nosed canopy over the door, bulbs under it, the letter board on its face */
  const MX = 169.75, MZ = F + 1.35;
  box(MX, 9.95, MZ, 7.4, 1.15, 2.7, { tint: C.black, under: true }); box(MX, 9.88, MZ + 0.02, 7.6, 0.1, 2.84, { tint: C.brass, under: true }); box(MX, 11.08, MZ + 0.02, 7.6, 0.1, 2.84, { tint: C.brass });
  box(MX, 10.06, MZ + 1.38, 6.9, 0.94, 0.06, { tint: 0xfff0cf, glow: 0.85 }); for (const s of [-1, 1]) box(MX + s * 3.73, 10.06, MZ, 0.06, 0.94, 2.3, { tint: 0xfff0cf, glow: 0.85 });
  txt(MX, 10.52, MZ + 1.43, 6.5, 0.42, 0, 'TONIGHT  THE LAST SET BEFORE THE FLOOD', '#1a1216', 'bebas', { glow: 0.2, look: 'none.none.vinyl.0' });
  txt(MX, 10.1, MZ + 1.43, 6.0, 0.36, 0, 'NO REQUESTS  NO REFUNDS  NO SURVIVORS', '#8a1620', 'bebas', { glow: 0.2, look: 'none.none.vinyl.0' });
  for (const s of [-1, 1]) txt(MX + s * 3.78, 10.16, MZ, 2.1, 0.7, s > 0 ? 270 : 90, 'LIVE  TIL  LATE', '#1a1216', 'bebas', { glow: 0.2, look: 'none.none.vinyl.0' });
  for (let i = 0; i < 17; i++) cyl(MX - 3.6 + i * 0.45, 9.78, MZ + 1.42, 0.075, 0.13, { seg: 6, tint: 0xffe0a0, glow: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) cyl(MX + s * 3.78, 9.78, MZ - 1.2 + i * 0.45, 0.075, 0.13, { seg: 6, tint: 0xffe0a0, glow: 1 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cyl(MX - 2.6 + i * 1.3, 9.82, MZ - 0.8 + j * 0.8, 0.09, 0.07, { seg: 8, tint: 0xffe6b8, glow: 1 });
  for (const x of [-1, 1]) box(MX + x * 1.48, L, ZS, 0.16, 2.9, 0.42, { tint: C.brass });
  box(MX, 9.75, ZS, 3.1, 0.16, 0.42, { tint: C.brass });
  box(MX, L + 0.02, F + 1.6, 2.6, 0.03, 3.0, { key: 'urban:CarpetPattern1a', tint: 0xa02436 });
  /* THE BLADE: J A Z Z down the south-west corner, two faces, steady neon */
  const BX = 154.6, BZ = ZS + 1.25; box(BX, 9.6, BZ, 0.34, 8.4, 1.7, { tint: 0x20141c }); box(BX, 9.5, BZ, 0.44, 0.14, 1.84, { tint: C.brass }); box(BX, 18.0, BZ, 0.44, 0.14, 1.84, { tint: C.brass }); cyl(BX, 18.1, BZ, 0.2, 0.9, { r2: 0, tint: C.brass, seg: 8 });
  for (const s of [-1, 1]) { ['J', 'A', 'Z', 'Z'].forEach((c, i) => txt(BX + s * 0.2, 16.05 - i * 1.98, BZ, 1.55, 1.8, s > 0 ? 270 : 90, c, '#ffcf7a', 'limelight')); for (const e of [-0.8, 0.8]) box(BX + s * 0.19, 9.8, BZ + e, 0.05, 8.0, 0.06, { tint: 0xff5f6d, glow: 1 }); }
  /* THE NAME on the roof: script neon on a truss; the second word has slipped */
  const RZ = -117.6, RY = 16.2; for (let i = 0; i < 6; i++) { const x = 157.2 + i * 2.7; box(x, ROOF + 0.3, RZ - 0.5, 0.14, 5.1, 0.14, { tint: 0x2c2c31 }); box(x, ROOF + 0.3, RZ - 1.8, 0.12, 2.6, 0.12, { tint: 0x2c2c31 }); box(x, 17.1, RZ - 1.15, 0.1, 0.1, 1.4, { tint: 0x2c2c31 }); }
  for (const y of [16.3, 18.3, 19.9]) box(164, y, RZ - 0.5, 14, 0.12, 0.12, { tint: 0x2c2c31 });
  txt(159.8, 18.3, RZ, 6.4, 1.8, 0, 'A Minor', '#7fe0ff', 'yellow', { ds: true }); txt(165.4, 16.2, RZ + 0.05, 11, 2.4, 0, 'Catastrophe', '#ff7a66', 'yellow', { ds: true });
  /* roof plant, the kitchen flue, the skylight over the floor */
  box(170.5, ROOF + 0.3, -136.5, 2.6, 1.5, 2, { key: K.metal, tint: 0x8a8f94 }); cyl(172.8, ROOF + 0.3, -133.4, 0.35, 2.6, { tint: 0x9aa0a5 }); cyl(172.8, ROOF + 2.9, -133.4, 0.55, 0.25, { tint: 0x7a8085 }); box(164.5, ROOF + 0.3, -124, 5, 0.6, 3, { key: K.fac, glow: 0.5, tint: 0xffd59a });
  /* the painted wall over the cab stand */
  quad(X0 - 0.14, 9.3, -120.4, 8.8, 5.6, 90, { key: K.plaster, tint: 0x8e2f36 }); txt(X0 - 0.2, 12.0, -120.4, 7.8, 2.4, 90, 'JAZZ TIL IT HURTS', '#f0dcae', 'limelight', { glow: 0.35, look: 'none.none.paint.2' }); txt(X0 - 0.2, 10.6, -120.4, 6.2, 0.95, 90, 'LAST CAB HOME LEAVES FROM HERE', '#f0dcae', 'poiret', { glow: 0.35, look: 'none.none.paint.2' }); box(X0 - 0.75, 15.1, -120.4, 1.2, 0.06, 0.06, { tint: C.black });
  for (const z of [-123.4, -120.4, -117.4]) { box(X0 - 0.7, 15.1, z, 1.2, 0.06, 0.06, { tint: C.black }); box(X0 - 1.3, 14.95, z, 0.3, 0.2, 0.5, { tint: C.black }); box(X0 - 1.25, 14.9, z, 0.2, 0.05, 0.4, { tint: 0xffe2b0, glow: 1 }); }
  /* the lounge's own door to the avenue: a small round-headed canvas canopy */
  box(XW - 0.95, 12.75, -138.25, 1.9, 0.12, 2.5, { key: K.plaster, tint: C.wine, under: true }); box(XW - 1.9, 12.35, -138.25, 0.08, 0.5, 2.5, { key: K.plaster, tint: C.wine }); txt(XW - 1.95, 12.4, -138.25, 2.1, 0.42, 90, 'the lounge', '#f0dcae', 'playball', { glow: 0.5, look: 'none.none.paint.1' });

  /* ---------- INSIDE WALLS ---------- */
  const Tn = 12.05;
  wall('x', -133, X0, X1, T, ROOF, [[161.9, 163.6, T, 11.05], [166.2, 172.2, 9.95, 11.35]], inn, kit, 1);                 // corridor mouth, pass hatch
  wall('z', 164.5, ZN, -133, T, Tn, [[-134.6, -133.4, T, 10.95]], kit, off, 1);                                     // kitchen | corridor
  wall('z', 161, ZN, -133, T, Tn, [[-137.6, -136.3, T, 10.95]], grn, off, 1);                                       // corridor | backroom
  wall('x', -129.5, X0, 161, T, Tn, [], inn, grn, 1); wall('z', 161, -133, -129.5, T, Tn, [[-131.9, -130.6, T, 10.95]], inn, grn, 1);   // green room
  box(157.5, Tn, -129.5, 7, ROOF - Tn, 0.2, inn); box(161, Tn, -131.25, 0.2, ROOF - Tn, 3.5, inn);
  wall('z', X0, ZN, ZM, T, ROOF, [[-129.3, -126.2, T, 13.2]], null, inn, 1); wall('z', X0 + 0.16, ZN, -133, T, 12.05, [], off, null, 1); box(X0 + 0.55, T, -136.5, 0.95, 1.85, 6.8, { key: K.plank, tint: 0x4d3022, keyTop: K.plank, tintTop: 0x6a4630 }); wall('z', X0 + 0.16, -133, -129.5, T, 12.05, [], grn, null, 1); box(X0 + 0.1, 12.05, -134.75, 0.12, 2.5, 10.5, inn);                                         // lounge | club (the stair's mouth)
  wall('x', -129.5, XW, 150.5, U, ROOF, [[144.7, 145.9, U, 12.7], [148.1, 149.3, U, 12.7]], inn, kit, -1); wall('z', 147, -129.5, ZM, U, ROOF, [], kit, kit, 1); wall('z', 150.5, -129.5, ZM, U, ROOF, [], inn, kit, 1);   // washrooms
  /* walnut dado and brass line round the public rooms */
  const dado = (ax, c, a, b, y) => { ax === 'x' ? (box((a + b) / 2, y, c, b - a, 1.15, 0.06, { key: K.plank, tint: C.walnut }), box((a + b) / 2, y + 1.15, c, b - a, 0.06, 0.1, { tint: C.brass })) : (box(c, y, (a + b) / 2, 0.06, 1.15, b - a, { key: K.plank, tint: C.walnut }), box(c, y + 1.15, (a + b) / 2, 0.1, 0.06, b - a, { tint: C.brass })); };
  dado('x', ZS - 0.16, X0, 168.2, L); dado('x', ZS - 0.16, 171.3, X1, L); dado('z', X1 - 0.3, -118.4, ZS, L); dado('z', X1 - 0.3, -126, -120.1, L); dado('z', X1 - 0.3, -133, -126, T); dado('x', -129.3, X0, 160.9, T); dado('x', -132.83, 163.7, X1, T);
  dado('x', ZN + 0.16, XW, X0, U); dado('z', XW + 0.16, -137.1, -129.6, U); dado('z', X0 - 0.16, ZN, -129.4, U);
  /* the retaining face between floor and terrace, the stair and the rail */
  box(161 + 5.25, L, ZM + 0.05, 10.5, T - L, 0.12, { key: K.plank, tint: 0x4a3024 }); for (const x of [162.75, 166.25, 169.75]) box(x, L + 0.3, ZM + 0.13, 2.7, 1.1, 0.05, { key: K.plaster, tint: C.wine });
  const rail = (ax, c, a, b, y) => { const n = Math.round((b - a) / 0.35); for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; ax === 'x' ? cyl(u, y, c, 0.03, 0.95, { seg: 6, tint: C.brass }) : cyl(c, y, u, 0.03, 0.95, { seg: 6, tint: C.brass }); } ax === 'x' ? box((a + b) / 2, y + 0.95, c, b - a, 0.09, 0.12, { key: K.plank, tint: C.walnut }) : box(c, y + 0.95, (a + b) / 2, 0.12, 0.09, b - a, { key: K.plank, tint: C.walnut }); };
  rail('x', ZM - 0.12, X0 + 3.6, 171.5, T); rail('x', ZM - 0.12, X0, X0 + 3.5, U - 0.2);
  /* lounge stair: 10.5 -> 8.75 across column 0 */
  /* ---------- THE STAGE, west wall, facing the room ---------- */
  box(157.5, L, -122.5, 7, 0.9, 7, { key: K.plank, tint: 0x3a2620, keyTop: K.wood, tintTop: 0x8a5e3e }); box(161.02, L + 0.8, -122.5, 0.12, 0.12, 7.1, { tint: C.brass });
  for (let i = 0; i < 9; i++) { cyl(161.1, L + 0.98, -125.6 + i * 0.78, 0.13, 0.16, { seg: 8, tint: C.brass }); box(161.0, L + 1.02, -125.6 + i * 0.78, 0.05, 0.1, 0.16, { tint: 0xffe6b8, glow: 1 }); }
  for (let i = 0; i < 40; i++) cyl(154.62 + (i % 2) * 0.1, L + 0.9, -125.7 + i * 0.17, 0.13, 6.4, { seg: 6, key: K.plaster, tint: i % 2 ? 0x8a1f2e : 0x6c1522 });     // the back curtain, real folds
  for (const z of [-125.45, -119.2]) for (let i = 0; i < 9; i++) cyl(158.9 + i * 0.23, L + 0.9, z + (i % 2) * 0.09, 0.14, 5.4, { seg: 6, key: K.plaster, tint: i % 2 ? 0x9a2434 : 0x751826 });
  for (let i = 0; i < 24; i++) cyl(154.5 + i * 0.2, L + 0.9, -125.5 + (i % 2) * 0.09, 0.13, 1.75, { seg: 6, key: K.plaster, tint: i % 2 ? 0x9a2434 : 0x751826 });
  /* the hall's walls and ceiling: walnut pilasters with brass fans and steady wall lamps, framed nights, beams */
  const fan = (x, y, z, d) => { for (let i = -2; i <= 2; i++) box(x + d * 0.08, y + 0.05, z + i * 0.13, 0.06, 0.62 - Math.abs(i) * 0.13, 0.09, { tint: C.brass }); box(x + d * 0.14, y, z, 0.16, 0.14, 0.6, { tint: C.brass }); box(x + d * 0.17, y + 0.14, z, 0.1, 0.24, 0.34, { tint: 0xffdca0, glow: 1 }); };
  for (const z of [-117.0, -121.6, -125.2]) { box(X1 - 0.34, L, z, 0.14, ROOF - L, 0.5, { key: K.plank, tint: C.walnut }); fan(X1 - 0.4, 10.4, z, -1); }
  for (const z of [-127.9, -131.6]) { box(X1 - 0.34, T, z, 0.14, ROOF - T, 0.5, { key: K.plank, tint: C.walnut }); fan(X1 - 0.4, 11.4, z, -1); }
  prop('west_painting_trio', X1 - 0.3, 9.5, -123.4, 270, { span: 1.7 }); prop('painting_portrait', X1 - 0.3, 9.75, -119.25, 270, { span: 1.1 }); prop('west_painting_lady', X1 - 0.3, 10.9, -129.75, 270, { span: 1.4 });
  for (const z of [-117.6, -121.0, -124.4, -127.8]) box(168.2, ROOF - 0.4, z, 13.5, 0.4, 0.35, { key: K.plank, tint: 0x3a2620, under: true }); for (const x of [164.5, 170.5]) box(x, ROOF - 0.36, -122.5, 0.3, 0.34, 14, { key: K.plank, tint: 0x3a2620, under: true });
  /* proscenium: a stepped deco frame in black and brass */
  for (const [d, w, h, t] of [[0, 0.5, 6.0, C.black], [0.16, 0.24, 6.3, C.brass], [0.3, 0.5, 6.7, 0x2c1a1c]]) { for (const s of [-1, 1]) box(161 - d, L, -122.5 + s * (3.55 + d * 1.6), 0.3, h, w, { tint: t }); box(161 - d, L + h - 0.5, -122.5, 0.3, w * 1.4, 7.3 + d * 3, { tint: t }); }
  box(160.75, L + 5.75, -122.5, 0.12, 0.5, 6.6, { key: K.plaster, tint: C.wine }); for (let i = 0; i < 12; i++) cyl(160.85, L + 5.35, -125.5 + i * 0.545, 0.27, 0.55, { seg: 8, key: K.plaster, tint: 0x9a2434 });
  txt(161.22, L + 6.15, -122.5, 5.2, 0.62, 270, 'A Minor Catastrophe', '#ffd48a', 'yellow'); 
  /* ---------- THE BAR on the terrace, the hatch behind it ---------- */
  box(169.6, T, -130.75, 8.4, 1.05, 0.7, { key: K.plank, tint: 0x4d3022 }); box(169.6, T + 1.05, -130.7, 8.7, 0.08, 0.95, { key: K.marble, tint: 0x3a3432 }); cyl(165.4, T, -130.75, 0.55, 1.05, { seg: 14, key: K.plank, tint: 0x4d3022 }); cyl(165.4, T + 1.05, -130.75, 0.68, 0.08, { seg: 14, key: K.marble, tint: 0x3a3432 });
  box(169.6, T + 0.22, -130.25, 8.4, 0.06, 0.06, { tint: C.brass }); for (let i = 0; i < 8; i++) box(166.2 + i, T + 0.18, -130.39, 0.72, 0.72, 0.04, { key: K.plaster, tint: C.wine }); box(169.6, T + 0.98, -130.36, 8.4, 0.04, 0.04, { tint: C.amber, glow: 1 });
  box(169.2, T, -132.6, 9.0, 0.95, 0.5, { key: K.plank, tint: 0x4d3022 }); box(169.2, T + 0.95, -132.55, 9.1, 0.06, 0.6, { key: K.marble, tint: 0x3a3432 });
  /* bottle shelves over and beside the hatch, lit from behind */
  for (const [x, w] of [[165.35, 1.4], [173.5, 2.2]]) { quad(x, T + 1.05, -132.8, w, 2.7, 0, { key: K.plaster, tint: 0xff8a2a, gain: 1.6, glow: 0.6 }); for (let i = 0; i < 4; i++) box(x, T + 1.05 + i * 0.68, -132.62, w, 0.05, 0.34, { key: K.plank, tint: C.walnut }); for (const s of [-1, 1]) box(x + s * w / 2, T + 1.0, -132.62, 0.09, 2.85, 0.36, { key: K.plank, tint: C.walnut }); }
  quad(169.2, 11.5, -132.8, 6, 1.0, 0, { key: K.plaster, tint: 0xff8a2a, gain: 1.6, glow: 0.6 }); box(169.2, 11.45, -132.62, 6, 0.05, 0.34, { key: K.plank, tint: C.walnut });
  box(169.2, 12.6, -131.6, 9.4, 0.5, 2.3, { key: K.plank, tint: 0x3a2620, under: true }); box(169.2, 12.55, -130.5, 9.5, 0.08, 0.1, { tint: C.brass }); txt(169.2, 12.62, -130.42, 6, 0.44, 0, 'POUR DECISIONS', '#ffd48a', 'limelight');
  const col = [0x5b8f4a, 0x9a5a28, 0x3f6f8f, 0xb8862c, 0x7a2430, 0xd9cfae]; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const bottles = (x0, x1, y, z) => { for (let x = x0; x < x1; x += 0.13 + rnd() * 0.05) { const h = 0.24 + rnd() * 0.1, t = col[Math.floor(rnd() * 6)]; cyl(x, y, z, 0.042, h, { seg: 6, tint: t, glow: 0.35 }); cyl(x, y + h, z, 0.016, 0.1, { seg: 5, tint: t, glow: 0.3 }); } };
  for (let i = 0; i < 3; i++) { bottles(164.8, 165.95, T + 1.1 + i * 0.68, -132.6); bottles(172.55, 174.5, T + 1.1 + i * 0.68, -132.6); } bottles(166.4, 172.0, 11.5, -132.6);
  for (let i = 0; i < 7; i++) prop('bar_stool', 166.6 + i * 1.15, T, -129.7, 180);
  prop('cash_register', 172.8, T + 1.13, -130.8, 180); prop('west_glass', 167.4, T + 1.13, -130.6); prop('west_beer_bottle', 168.6, T + 1.13, -130.7); prop('west_glass', 170.3, T + 1.13, -130.6); prop('xmas_champagne', 171.4, T + 1.13, -130.75);
  prop('jukebox', 162.0, T, -127.2, 180 + 45);
  /* terrace two-tops along the rail */
  const table = (x, y, z, ring, key) => { cyl(x, y, z, 0.24, 0.05, { seg: 12, tint: C.black }); cyl(x, y + 0.05, z, 0.04, 0.66, { seg: 8, tint: C.brass }); cyl(x, y + 0.7, z, 0.44, 0.05, { seg: 18, key: K.plank, tint: 0x3a221a }); cyl(x, y + 0.5, z, 0.45, 0.22, { seg: 18, r2: 0.43, key: K.plaster, tint: C.wine }); prop('cnd_candle_stub', x, y + 0.75, z, 0, { h: 0.2 }); prop('west_glass', x + 0.2, y + 0.75, z + 0.12); block(x, y, z, 0.8, 0.75); for (const d of ring) { const a = d * Math.PI / 180; prop(key || 'psx_chair_mp_3', x + Math.sin(a) * 0.78, y, z - Math.cos(a) * 0.78, (d + 180) % 360); } };
  for (const x of [163.6, 166.6, 169.6]) table(x, T, -127.0, [90, 270]);
  /* the main floor's candle tables */
  for (const [x, z, a] of [[162.9, -124.0, [90, 160, 210]], [166.35, -124.0, [150, 215]], [169.7, -124.0, [155, 215]]]) table(x, L, z, a);         // at the banquette
  table(162.9, L, -120.8, [30, 150, 270]); table(166.4, L, -120.8, [0, 90, 180, 270]);                                                            // the middle of the floor
  table(156.4, L, -117.2, [0]); table(163.0, L, -117.2, [330, 40]);                                                                               // the window booth
  /* THE BAND STAND */
  const S = L + 0.92;
  prop('grand_piano', 156.0, S, -123.75, 180); prop('bar_stool', 156.0, S, -122.3, 0, { h: 0.5 }); prop('drum_kit', 156.2, S, -120.4, 90);
  prop('double_bass', 158.0, S, -122.7, 90); cyl(157.82, S, -122.7, 0.02, 0.95, { seg: 6, tint: C.black }); for (const s of [-1, 1]) box(157.95, S + 0.28, -122.7 + s * 0.3, 0.3, 0.05, 0.04, { tint: C.black }); box(157.84, S + 0.28, -122.7, 0.04, 0.05, 0.64, { tint: C.black }); box(157.86, S, -122.7, 0.4, 0.04, 0.5, { tint: C.black });      // on its stand
  prop('tenor_sax', 159.3, S + 0.12, -120.7, 100); cyl(159.3, S, -120.7, 0.03, 0.34, { seg: 6, tint: C.black }); for (let i = 0; i < 3; i++) box(159.3 + Math.sin(i * 2.094) * 0.14, S, -120.7 + Math.cos(i * 2.094) * 0.14, 0.06, 0.05, 0.06, { tint: C.black }); cyl(159.3, S, -120.7, 0.17, 0.03, { seg: 12, tint: C.black });
  cyl(160.3, S, -122.3, 0.17, 0.03, { seg: 14, tint: C.black }); cyl(160.3, S + 0.03, -122.3, 0.014, 1.04, { seg: 6, tint: C.brass }); cyl(160.29, S + 1.06, -122.3, 0.035, 0.09, { seg: 8, r2: 0.05, tint: C.black }); cyl(160.29, S + 1.15, -122.3, 0.055, 0.11, { seg: 10, r2: 0.04, tint: 0xb8b8bc }); prop('music_stand', 159.0, S, -119.75, 270); prop('music_stand', 158.9, S, -124.2, 270); prop('bar_stool', 158.2, S, -119.8, 0, { h: 0.5 }); prop('meshy_trumpet', 158.2, S + 0.5, -119.8, 60);
  prop('pa_speaker', 160.4, S, -119.6, 90, { h: 1.1 }); prop('pa_speaker', 160.4, S, -125.0, 90, { h: 1.1 });
  prop('home_old_wooden_coat_rack', 174.2, L, -116.4, 0); prop('home_old_wooden_coat_rack', 173.3, L, -116.2, 0); box(172.6, L, -117.1, 0.6, 1.05, 2.2, { key: K.plank, tint: 0x4d3022 }); box(172.6, L + 1.05, -117.1, 0.75, 0.07, 2.35, { key: K.marble, tint: 0x3a3432 });
  prop('rope_stanchion', 167.5, L, -116.6); prop('rope_stanchion', 167.5, L, -118.0);
  /* chandeliers and steady spots */
  prop('library_chandelier', 166.5, 11.6, -121.5, 0, { h: 1.7 }); box(166.5, 13.2, -121.5, 0.05, 1.4, 0.05, { tint: C.brass }); prop('library_chandelier', 159.3, 12.2, -127.8, 0, { h: 1.1 });
  for (const x of [166.5, 169.5, 172.5]) { cyl(x, 11.25, -130.6, 0.16, 0.22, { r2: 0.05, seg: 10, tint: C.brass }); cyl(x, 11.2, -130.6, 0.09, 0.08, { seg: 8, tint: 0xffe0a0, glow: 1 }); box(x, 11.47, -130.6, 0.02, 1.1, 0.02, { tint: C.black }); }
  /* ---------- THE LOUNGE ---------- */
  prop('psx_carpet_mp_1', 149.6, U + 0.045, -134.6, 0, { span: 4.8 });
  prop('chesterfield_sofa', 152.95, U, -137.9, 270); prop('chesterfield_sofa', 152.95, U, -134.4, 270); prop('wingback_chair', 150.6, U, -138.6, 135); prop('wingback_chair', 150.4, U, -133.2, 45); prop('west_table', 151.0, U, -136.2, 0, { h: 0.56 }); prop('cnd_stick_brass', 151.0, U + 0.56, -136.2);
  prop('chesterfield_sofa', 145.0, U, -132.9, 90); prop('wingback_chair', 147.0, U, -131.5, 315); cyl(146.8, U, -133.2, 0.35, 0.58, { seg: 14, key: K.plank, tint: 0x4d3022 }); prop('home_gramophone', 146.8, U + 0.58, -133.2, 90); prop('home_floor_lamp_01', 144.4, U, -135.0); prop('home_floor_lamp_01', 153.2, U, -139.3);
  prop('crystal_chandelier', 149, 12.6, -135, 0, { h: 1.3 }); 
  prop('painting_seascape', X0 - 0.2, 11.95, -138.2, 270, { span: 1.4 }); prop('west_painting_oak', X0 - 0.2, 12.3, -136.4, 270, { span: 1.2 }); prop('psx_painting_1', X0 - 0.2, 12.0, -135.0, 270); prop('west_painting_mesa', X0 - 0.2, 12.2, -133.5, 270, { span: 1.2 }); prop('painting_landscape', X0 - 0.2, 11.95, -131.6, 270, { span: 1.4 });
  /* ---------- THE KITCHEN (3 x 2 squares) ---------- */
  prop('kitchen_range', 166.6, T, -139.45, 180); prop('kitchen_range', 168.3, T, -139.45, 180); prop('range_hood', 166.6, T + 1.75, -139.5, 180); prop('range_hood', 168.3, T + 1.75, -139.5, 180); prop('sink_row', 171.2, T, -139.45, 180);
  prop('steel_table', 167.8, T, -136.6, 0); prop('steel_table', 169.5, T, -136.6, 0); prop('stock_pots', 167.8, T + 0.76, -136.6); prop('steam_table', 169.3, T, -133.75, 0); prop('metal_shelving', 173.0, T, -133.5, 0); prop('metal_shelving', 165.0, T, -138.6, 90); box(174.4, T, -134.7, 0.8, 2.0, 1.3, { key: K.metal, tint: 0xc9ced2 }); box(173.98, T + 0.95, -134.7, 0.05, 0.5, 0.06, { tint: 0x50555a }); prop('mop_bucket', 165.2, T, -135.6);
  for (const x of [167.5, 171.5]) box(x, 11.95, -136.5, 1.6, 0.08, 0.5, { tint: 0xfff4dc, glow: 1 });
  prop('psx_supply_crate_1', 173.9, T, -136.2, 10);
  /* ---------- THE BACKROOM ---------- */
  prop('blackjack_table', 156.9, T, -136.6, 0); box(156.9, T, -136.6, 1.16, 0.66, 0.62, { key: K.plank, tint: 0x3a221a }); for (const [x, z, f] of [[155.6, -136.4, 90], [158.4, -136.0, 270], [156.2, -135.2, 0], [157.7, -135.2, 0], [156.9, -138.1, 180]]) prop('psx_chair_mp_3', x, T, z, f); prop('money_sacks', 155.4, T, -139.2, 20); prop('floor_safe', 160.3, T, -139.4, 180); prop('filing_cabinet', 158.9, T, -139.5, 180); prop('west_cigarettes', 156.4, T + 0.97, -136.7); prop('west_glass', 157.6, T + 0.97, -136.8); prop('wooden_barrel', 155.6, T, -133.8);
  cyl(156.9, 10.75, -136.6, 0.4, 0.28, { r2: 0.08, seg: 12, tint: 0x1f5a3a }); cyl(156.9, 10.72, -136.6, 0.2, 0.05, { seg: 10, tint: 0xffe6b8, glow: 1 }); box(156.9, 11.03, -136.6, 0.02, 1.0, 0.02, { tint: C.black });
  /* ---------- THE GREEN ROOM ---------- */
  box(X0 + 0.55, T, -131.25, 0.95, 1.85, 3.3, { key: K.plank, tint: C.walnut }); prop('makeup_vanity', 155.6, T, -131.3, 90); prop('costume_rack', 157.5, T, -132.5, 180); prop('chesterfield_sofa', 157.5, T, -130.05, 0, { span: 1.9 }); 
  /* washrooms */
  prop('sink', 144.4, U + 0.6, -126.4, 0); prop('sink', 148.2, U + 0.6, -126.4, 0); prop('psx_toilet_mp_1', 146.3, U, -126.6, 0); prop('psx_toilet_mp_1', 149.8, U, -126.6, 0);

  /* ---------- THE ALLEY: down the flank, then behind the club ---------- */
  box(176.75, T + 0.02, -134.75, 3.4, 0.03, 17.4, { key: 'urban:ConcreteGeneric3a', tint: 0x5a5a5c }); box(164.5, T + 0.02, -141.75, 21, 0.03, 3.4, { key: 'urban:ConcreteGeneric3a', tint: 0x55555a }); box(176.75, T + 0.02, -141.75, 3.5, 0.03, 3.5, { key: 'urban:ConcreteGeneric3a', tint: 0x55555a });
  box(164.4, T + 0.045, -141.75, 20.6, 0.02, 0.9, { tint: 0x101317 });     // the wet gutter line
  wall('x', -143.5, X0, X1, T, 12.35, [], { key: K.brick, tint: 0xa08478 }, { key: K.brick, tint: 0x8f776c }, -1); box(164.5, 12.35, -143.5, 21.2, 0.14, 0.44, { key: K.conc, tint: 0x6a6a6a }); box(154.45, T, -141.75, 0.95, 1.9, 3.5, { key: K.conc, tint: 0x6a6a6c }); box(154.05, T, -141.75, 0.2, 3.6, 3.5, { key: K.conc, tint: 0x5c5c5e });
  for (const s of [162.0, 163.55]) box(s, T, ZN, 0.12, 2.3, 0.34, { tint: 0x2a2a2e }); box(162.77, 10.95, ZN, 1.7, 0.12, 0.34, { tint: 0x2a2a2e }); box(162.77, 11.35, ZN - 0.55, 1.9, 0.07, 1.0, { key: K.metal, tint: 0x3a3a40, under: true });
  box(162.77, 11.2, ZN - 0.2, 0.34, 0.12, 0.2, { tint: 0xffc070, glow: 1 }); txt(162.77, 11.5, ZN - 0.26, 1.7, 0.4, 180, 'STAGE DOOR', '#ff5f5f', 'poiret');
  prop('dumpster', 168.4, T, -142.5, 180); prop('garbage_bags', 166.4, T, -142.7, 30); prop('garbage_bags', 171.4, T, -140.7, 200); prop('metal_trash_can', 164.6, T, -140.55); prop('metal_trash_can', 165.2, T, -140.7, 60); prop('psx_supply_crate_1', 155.6, T, -142.7, 12, { h: 0.75 }); prop('psx_supply_crate_1', 155.65, T + 0.75, -142.7, 40, { h: 0.6 }); prop('wooden_barrel', 156.8, T, -142.9); prop('con_small_light_wooden_pallet_01', 158.0, T, -143.1, 0); prop('cat', 155.65, T + 1.35, -142.7, 60); prop('public_phone', 160.2, T, -140.5, 180); prop('newspaper_bundles', 157.4, T, -140.6, 10); 
  prop('wooden_barrel', 174.2, T, -143.0); prop('garbage_bags', 178.0, T, -136.2, 90); prop('metal_trash_can', 175.6, T, -136.2);
  quad(170.6, T + 0.5, -143.27, 4.4, 2.4, 0, { tint: 0xffffff, key: 'txt:PLAY IT AGAIN OR ELSE|#d64a7a||1.83||marker||none.none.paint.0', uv: 'fit', kind: 'over' }); quad(158.6, T + 0.7, -143.27, 3.4, 1.5, 0, { key: 'txt:B FLAT|#6fc3d0||2.27||goo||none.none.paint.0', uv: 'fit', kind: 'over' });
  for (const [x, w] of [[157.6, 1], [159.0, 2], [166.0, 3], [173.6, 4]]) prop('jsch_poster_' + w, x, T + 0.9, w === 4 ? -139.99 - 0.16 : -140.16, 180);
  /* pipes, meter boxes, the fire stair on the flank, wires over the alley */
  for (const x of [161.3, 165.9, 172.2]) cyl(x, T, ZN - 0.2, 0.08, 6.4, { seg: 7, tint: 0x4a3a34 }); box(167.2, T + 1.2, ZN - 0.22, 0.6, 0.8, 0.24, { tint: 0x5a6266 }); box(168.6, 11.6, ZN - 0.32, 1.1, 0.9, 0.5, { key: K.metal, tint: 0x9aa0a5 });
  for (const y of [12.1]) { box(176.0, y, -131.5, 1.7, 0.07, 6, { key: 'urban:MetalGratingGrid1a', tint: 0x3c3c42, under: true }); for (let i = 0; i <= 12; i++) box(176.82, y, -134.5 + i * 0.5, 0.05, 1.0, 0.05, { tint: 0x2c2c31 }); box(176.82, y + 1, -131.5, 0.06, 0.06, 6, { tint: 0x2c2c31 }); }
  for (let i = 0; i < 9; i++) box(175.6, T + 0.4 + i * 0.4, -128.2, 0.7, 0.05, 0.05, { tint: 0x2c2c31 }); for (const s of [-1, 1]) box(175.6 + s * 0.35, T + 0.4, -128.2, 0.05, 3.6, 0.05, { tint: 0x2c2c31 });
  pane(X1 + 0.02, 12.4, -133, 1.6, 1.5, 270); pane(X1 + 0.02, 12.4, -130.2, 1.6, 1.5, 270); 
  cyl(X1 + 0.35, 10.9, -138.25, 0.16, 0.2, { seg: 8, tint: 0x2c2c31 }); cyl(X1 + 0.35, 10.8, -138.25, 0.1, 0.1, { seg: 8, tint: 0xffc070, glow: 1 });
  /* the giant horn on the corner of the roof */
  box(172.6, PAR - 0.6, -116.6, 0.9, 1.0, 0.9, { tint: 0x2c2c31 }); prop('meshy_trumpet', 172.2, PAR + 0.4, -116.4, 90, { span: 4.5 });

  /* ---------- LIGHT: steady, warm, low ---------- */
  /*A*/ light(158.6, 12.2, -122.5, 0xffc27a, 1.5, 9); light(157.2, 9.6, -124.0, 0xff8a5a, 0.7, 6); light(166.5, 11.5, -121.5, 0xffb46a, 1.2, 12); light(169.2, 11.0, -130.0, 0xffa050, 1.2, 9); light(149, 12.4, -135, 0xffb46a, 1.1, 10); light(158, 12.4, -127.6, 0xffb46a, 0.7, 7);
  /*B*/ light(169.5, 11.4, -136.5, 0xfff0d8, 1.3, 8); light(156.9, 10.6, -136.6, 0xffcf8a, 1.1, 6); light(157.5, 11.3, -131.3, 0xffd8a8, 0.8, 5); light(162.75, 11.4, -137, 0xffc890, 0.6, 5);
  light(162.77, 11.0, -140.8, 0xffb060, 1.0, 9); light(175.9, 10.7, -138.4, 0xffb060, 0.8, 8); light(169.75, 9.5, -113.9, 0xffd49a, 1.4, 9); light(161, 10.8, -114.2, 0xffd8a0, 0.7, 8); light(152.6, 13.5, -120.4, 0xffd8a0, 0.9, 8); light(147, 12.2, -127.7, 0xfff0d8, 0.5, 5);
  light(157.5, 13.0, -120.6, 0xffb070, 1.6, 8); light(164.5, 9.8, -119.5, 0xffb46a, 0.9, 7); light(170, 10.5, -123.5, 0xffb46a, 1.0, 8); light(171, 12.6, -127.6, 0xffa860, 0.8, 7); light(151.5, 12.6, -137.5, 0xffb46a, 0.9, 8);

  /* ---------- THE MASSES over the banks: the banquettes, the plinth outside the lounge ---------- */
  const seat = (ax, c, d, a, b, y, back) => { const m = (a + b) / 2, w = b - a, put = (off, th, h, y0, o) => ax === 'x' ? box(m, y0, c + d * off, w, h, th, o) : box(c + d * off, y0, m, th, h, w, o);      // `c` = the wall's face, `d` = the way it looks
    put(0.31, 0.62, back, y, { key: K.plank, tint: 0x4d3022, keyTop: K.plank, tintTop: 0x6a4630 }); put(0.66, 0.1, back - 0.62, y + 0.5, { key: K.plaster, tint: C.wine }); put(0.86, 0.5, 0.42, y, { key: K.plank, tint: 0x3a221a }); put(0.86, 0.54, 0.12, y + 0.42, { key: K.plaster, tint: C.wine }); put(0.31, 0.68, 0.05, y + back, { tint: C.brass });
    const n = Math.max(1, Math.round(w / 0.9)); for (let i = 1; i < n; i++) { const u = a + w * i / n; ax === 'x' ? box(u, y + 0.52, c + d * 0.72, 0.03, back - 0.66, 0.03, { tint: 0x4c1019 }) : box(c + d * 0.72, y + 0.52, u, 0.03, back - 0.66, 0.03, { tint: 0x4c1019 }); }
    ax === 'x' ? ghost(a, c + d * 0.31, b, c + d * 0.31, y, y + back, 0.62) : ghost(c + d * 0.31, a, c + d * 0.31, b, y, y + back, 0.62); };
  seat('x', ZM, 1, 161.2, 171.4, L, T - L + 0.02);                       // at the terrace's foot
  seat('z', X0 + 0.12, 1, -118.95, -115.7, L, 1.55); seat('x', ZS - 0.12, -1, 155.3, 164.6, L, 1.3);         // the window booth
  box(148.8, 8.6, ZM + 0.5, 10.4, 1.9, 1.0, { key: K.conc, tint: 0x6a6a6c }); box(148.8, 10.5, ZM + 0.5, 10.5, 0.1, 1.06, { key: K.conc, tint: 0x86868a });       // the plinth
  /* ---------- THE STAIRS, their rails ---------- */
  const flight = (x0, z0, x1, z1, w, h0, h1) => feat.push({ k: 'ramp', id: 'dc:E-jazz:stair' + feat.length, absY: true, x0, z0, x1, z1, w, h0, h1, stairs: true, model: 'dark_wood', treadTint: 0x7a4e36, sideTint: 0x4d3022, edge: 0.01, rails: false, noShade: true });
  flight(173.25, -122.5, 173.25, -126, 3.5, L, T); flight(157.5, -127.75, X0, -127.75, 3.5, T, U); flight(159.4, -117.7, 159.4, -119, 1.6, L, L + 0.9);
  box(173.25, T + 0.04, -124.25, 1.7, 0.02, 3.5, { key: 'urban:CarpetPattern1a', tint: 0xa02436, shear: [L - T, 3.5], sides: false });
  /* the stair's open side in two walnut steps: the ground under a flight slopes 0.875 m out past its edge */
  box(171.28, T - 1.77, -124.25, 0.44, 1.75, 3.5, { key: K.plank, tint: 0x4d3022, shear: [L - T, 3.5] }); box(170.84, T - 1.9, -124.25, 0.44, 1.04, 3.5, { key: K.plank, tint: 0x3a221a, shear: [(L - T) / 2, 3.5] });
  box(171.56, T + 0.95, -124.25, 0.1, 0.09, 3.5, { key: K.plank, tint: C.walnut, shear: [L - T, 3.5] }); for (let i = 0; i <= 9; i++) cyl(171.56, T - (i / 9) * 1.75, -126 + i * 3.5 / 9, 0.03, 0.96, { seg: 6, tint: C.brass }); ghost(171.56, -125.9, 171.56, -122.6, L, T + 1, 0.16);
  /* ---------- WHAT IS WALKED: the stage, the inner walls, the counters ---------- */
  feat.push({ k: 'plateau', id: 'dc:E-jazz:stage', absY: true, x: 157.5, z: -122.5, w: 6.8, d: 6.9, h: L + 0.88, edge: 0.05 });
  const gx = (z, a, b, holes, y0, y1) => { let u = a; holes.concat([[b, b]]).forEach(h => { if (h[0] - u > 0.05) ghost(u, z, h[0], z, y0, y1); u = h[1]; }); }, gz = (x, a, b, holes, y0, y1) => { let u = a; holes.concat([[b, b]]).forEach(h => { if (h[0] - u > 0.05) ghost(x, u, x, h[0], y0, y1); u = h[1]; }); };
  gx(-133, X0 + 0.2, X1 - 0.2, [[161.9, 163.6]], T, ROOF); gz(164.5, ZN, -133, [[-134.6, -133.4]], T, Tn); gz(161, ZN, -129.5, [[-137.6, -136.3], [-131.9, -130.6]], T, Tn); gx(-129.5, X0 + 0.2, 161, [], T, ROOF);
  gx(-129.5, XW, 150.5, [[144.7, 145.9], [148.1, 149.3]], U, ROOF); gz(147, -129.5, ZM, [], U, ROOF); gz(150.5, -129.5, ZM, [], U, ROOF);
  ghost(157.6, ZM - 0.12, 171.5, ZM - 0.12, T, T + 1.02, 0.2); ghost(X0, ZM - 0.12, 157.5, ZM - 0.12, T, U + 0.9, 0.2);
  ghost(165, -130.75, 173.9, -130.75, T, T + 1.13, 0.8); ghost(164.7, -132.6, 173.7, -132.6, T, T + 1.0, 0.5); ghost(172.6, -118.1, 172.6, -116.1, L, L + 1.12, 0.65);
  ghost(X0 + 0.6, ZN + 0.1, X0 + 0.6, -129.6, T, T + 1.85, 0.8);
  ghost(X0, -143.5, X1, -143.5, T, 12.35); ghost(X0 + 0.45, -143.4, X0 + 0.45, -140.1, T, T + 3.6, 0.9);

  /* the doors, every one swings: [x, z, turn, width, head, sill, leaf, double] */
  const inner = [[175, -138.25, 90, 1.5, 2.2, T, 'leaf_security'], [175, -119.25, 90, 1.5, 2.2, L, 'leaf_exit'], [162.75, -140, 0, 1.5, 2.2, T, 'leaf_security'], [164.5, -134, 90, 1.2, 2.2, T, 'leaf_window_medium'], [161, -136.95, 90, 1.3, 2.2, T, 'leaf_shabby_wood'], [161, -131.25, 90, 1.3, 2.2, T, 'leaf_white_wood']];
  const cx = 164.5, cz = -127.75, cxl = 148.8, czl = -133;
  const shell = [
    { k: 'texbuilding', id: 'dc:E-jazz', x: cx, z: cz, w: 21, d: 24.5, rot: 0, y: L, storeys: 2, h: ROOF - L, hollow: true, skin: false, bareIn: true, doorLx: r3(MX - cx), doorW: 2.8, doorH: 2.75, leaf: 'leaf_wooden', leafDouble: true,
      gaps: [{ side: 'b', u: r3(162.75 - cx), w: 1.5, h: 3.95 }, { side: 'r', u: r3(-138.25 - cz), w: 1.5, h: 3.95 }, { side: 'r', u: r3(-119.25 - cz), w: 1.5, h: 2.2 }, { side: 'l', u: r3(-127.75 - cz), w: 3.1, h: 6.2 }],
      inner: inner.map(d => ({ x: r3(d[0] - cx), z: r3(d[1] - cz), rot: d[2], w: d[3], h: d[4], leaf: d[6], double: false, y: r3(d[5] - L) })) },
    { k: 'texbuilding', id: 'dc:E-jazz:lounge', x: cxl, z: czl, w: 10.4, d: 14, rot: 90, y: U, storeys: 1, h: ROOF - U, hollow: true, skin: false, bareIn: true, leaf: 'none', gaps: [], inner: [] }];
  /* the lounge's front is its avenue door (west): laid turned, so its own frame has the avenue at +z */
  Object.assign(shell[1], { w: 14, d: 10.4, rot: 90, doorLx: r3(-138.25 - czl), doorW: 2.0, doorH: 2.3, leaf: 'leaf_wooden', leafDouble: true, gaps: [{ side: 'b', u: r3(-127.75 - czl), w: 3.1, h: 2.7 }],
    inner: [[145.3, -129.5], [148.7, -129.5]].map(d => ({ x: r3(d[1] - czl), z: r3(-(d[0] - cxl)), rot: 90, w: 1.2, h: 2.2, leaf: 'leaf_bathroom', double: false, y: 0 })) });

  /* ---------- THE PEOPLE: units of the roster, one each. The Siren sings; the Gangster (his night, data.js HQ_CITY_RESIDENTS) deals in the backroom; the Kitchen lane's
     chef has his shift in the kitchen; two guests sit ---------- */
  const people = [
    { race: 'siren', gender: 'female', x: 159.75, z: -122.5, face: 90, fixed: true, say: ['“You sang that one already.” “It was not finished.” “Will it be?” “Ask the last boat.”', '“Any requests?” “Something happy.” “I do not know who wrote those.”'] },
    { id: 'jazz_dealer', race: 'gangster', x: 156.9, z: -134.9, face: 0, fixed: true, say: ['“You did not see a door.” “I came through it.” “Then you did not see me.”', '“What is the buy in?” “How attached are you to the car?”'] },
    { id: 'jazz_chef', race: 'chef', x: 168.4, z: -138.2, face: 180, fixed: true, say: ['“What is the special?” “It was on fire a minute ago.” “And now?” “Now it is the special.”'] },
    { race: 'music producer', x: 166.4, z: -120.05, face: 0, pose: 'hqSit', y: L + 0.02, fixed: true, say: ['“I can get you a record.” “We have a record.” “I mean one you can play to the police.”'] },
    { race: 'actor', gender: 'female', x: 150.5, z: -133.2, face: 45, pose: 'hqSit', y: U + 0.02, fixed: true, say: ['“Do you come here often?” “I was written in.”'] }];
  const both = P.length; void both;
  return { arch: [{ k: 'arch', id: 'dc:E-jazz:arch', x: CX, z: CZ, y: 0, rot: 0, cast: true, parts: P }], shell, feat, props, people };
}
module.exports = function (o) {
    const { room } = o, say = [], F = room.terrain.features, moved = clear({ room, say }), J = club();
    J.shell.concat(J.arch, J.feat).forEach(f => F.push(f));
    J.props.forEach(p => { delete p.abs; ['x', 'y', 'z'].forEach(k => { p[k] = r3(p[k]); }); room.props.push(p); });
    room.npcSpots = (room.npcSpots || []).concat(J.people);
    return { tally: { moved, parts: J.arch[0].parts.length, walked: J.feat.length, props: J.props.length, people: J.people.length }, say };
};
