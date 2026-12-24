/* look.js — THE SEWERS REBUILT, PLAN 2 (2026-12-24, mondo: "Build all of it"): the five sections' tunnels and the big rooms.
   Read by docs/areas/sewers/look.js (how a square is drawn, what each key means) through districts/room.js `look`. Metres; heights over the hall's own floor.
   `district.<L>`: shape (round / box / rock) · crown = a tunnel's height over the highest ground near it · rise = its vault · node = a node's ceiling · ceil ·
   wall / vault / beam sheets · foot = the band at a wall's foot · rib = what stands every two squares in a tunnel two squares wide · run = what runs along it · lamp.
   `halls`: { d, r: [x0, y0, x1, y1] squares, sp = the walls' height (raised by the tool when a way in is higher), axis + rise = a barrel vault along x / z (none = flat),
   wall / vault / tint, floor (index into room.js `pal`), build(S, h) }. */
'use strict';
const C = 3.5, AMBER = [0xffa04a, 1.5, 15], WARM = [0xffc98a, 1.5, 15], COLD = [0xd4ecff, 1.5, 15], LANT = [0xffa850, 2.2, 17], GREEN = [0x8cff6a, 1.3, 16], PALE = [0xdfe8ff, 1.6, 18];
const RUST = 'urban:MetalSubwayGrill2a', STEEL = 'urban:MetalPanel2a', IRON = 'urban:MetalWallRibbed1a', CONC = 'urban:ConcretePanels1a', STONE = 'urban:ConcreteGeneric3a', PIPE = 'urban:MetalGeneric1a', PIPET = [0x9a5a34, 0x7c4a30, 0x5c5a48];
const FACEOF = (dx, dy) => dy < 0 ? 180 : dy > 0 ? 0 : dx < 0 ? 90 : 270;
/* a caged lamp on a wall, its light a hand in front of it */
const wallLamp = (l, key, up) => (S, X, yf, Z, dx, dy) => { S.prop(key || 'cage_lamp', X + dx * 0.12, yf + (up || 2.7), Z + dy * 0.12, FACEOF(dx, dy), { h: 0.42, light: undefined }); S.box(X + dx * 0.16, yf + (up || 2.7) + 0.12, Z + dy * 0.16, 0.16, 0.2, 0.16, null, l[0], { glow: 1, under: true }); S.lamp(X - dx * 0.5, yf + (up || 2.7) + 0.1, Z - dy * 0.5, l); };
const tubeLamp = l => (S, X, yf, Z, dx, dy, x, y) => { const cx = S.gcx(x), cz = S.gcz(y), al = dx ? [0.16, 1.9] : [1.9, 0.16]; S.box(cx, yf + 3.98, cz, al[0] + 0.14, 0.14, al[1] + 0.1, STEEL, 0xd8dcd8, { under: true }); S.box(cx, yf + 3.92, cz, al[0], 0.06, al[1], null, 0xf2fbff, { glow: 1, under: true }); S.lamp(cx, yf + 3.6, cz, l); };
const slime = (tint, h) => (S, X, y, Z, w, nx, nz) => S.face(X + nx * 0.04, y - 0.05, Z + nz * 0.04, w, h || 0.55, nx, nz, 'urban:BrickMasonry2a', tint);
const rib = key => (S, X, y, Z, hor) => S.prop(key, X, y, Z, hor ? 90 : 0);
/* the stone rib: the model's blocks, its underside faced with one clean course of stone */
const stoneRib = (S, X, y, Z, hor) => { rib('sw_tunnel_rib')(S, X, y, Z, hor); const pr = [[3.04, y - 0.05], [3.04, y + 1.9]]; for (let i = 1; i <= 12; i++) { const q = Math.PI * i / 12; pr.push([3.04 * Math.cos(q), y + 1.9 + 3.04 * Math.sin(q)]); } pr.push([-3.04, y - 0.05]); const o = 0.43; S.sweep(X - (hor ? o : 0), Z - (hor ? 0 : o), X + (hor ? o : 0), Z + (hor ? 0 : o), pr, STONE, 0xd8ccac); };
/* big round pipes along one side of a tunnel, on straps (`side` -1 / 1; [out from the middle, up, radius, tint]) */
const pipes = rows => (S, t, xa, za, xb, zb, hor) => { if (t.w !== 2 || t.n < 2) return; const u = hor ? [0, 1] : [1, 0]; rows.forEach(q => { S.pipe([[xa + u[0] * q[0], za + u[1] * q[0]], [xb + u[0] * q[0], zb + u[1] * q[0]]], t.yf + q[1], q[2], PIPE, q[3]);
    for (let i = 1; i < t.n; i += 2) { const X = xa + (hor ? i * C : 0) + u[0] * q[0], Z = za + (hor ? 0 : i * C) + u[1] * q[0]; S.pipe(hor ? [[X - 0.1, Z], [X + 0.1, Z]] : [[X, Z - 0.1], [X, Z + 0.1]], t.yf + q[1], q[2] + 0.07, PIPE, 0x3a2c22); } }); };
const mouth = (S, X, y, Z, fx, fz, h, o) => S.prop('sw_pipe_mouth', X, y, Z, S.look(fx, fz), Object.assign({ h }, o || {}));
const daylight = (S, X, y, Z, r, l) => { S.ring(X, Z, r, [[0, y], [-r + 0.02, y]], null, 0xe8f2ff, { glow: 1 }); S.lamp(X, y - 1.2, Z, l); };
/* a timber frame across a mine passage: two posts and a cap */
const timber = (S, X, y, Z, hor) => { [-1, 1].forEach(s => S.box(X + (hor ? 0 : s * 3.1), y, Z + (hor ? s * 3.1 : 0), 0.42, 4.2, 0.42, 'urban:WoodBeams2a', 0xd8b890)); S.box(X, y + 4.1, Z, hor ? 0.46 : 6.9, 0.46, hor ? 6.9 : 0.46, 'urban:WoodBeams2a', 0xc8a880, { under: true }); };
const portal = (S, X, y, Z, hor) => { [-1, 1].forEach(s => S.box(X + (hor ? 0 : s * 3.32), y, Z + (hor ? s * 3.32 : 0), 0.34, 4.9, 0.34, STEEL, 0xc8b89a)); S.box(X, y + 4.52, Z, hor ? 0.36 : 7, 0.4, hor ? 7 : 0.36, STEEL, 0xc8b89a, { under: true }); };

const district = {
    W: { shape: 'round', crown: 5.4, rise: 3.5, node: 6.7, ceil: 'arches', wall: 'urban:BrickUrban2a', vault: 'urban:BrickUrban2a', tint: 0xffffff, beam: STONE, beamTint: 0xe8dcc0, foot: slime(0x5c7048), rib: stoneRib, run: pipes([[2.35, 4.15, 0.42, PIPET[0]], [1.75, 4.75, 0.2, PIPET[2]]]), lamp: wallLamp(AMBER) },
    R: { shape: 'box', crown: 4.9, rise: 0, node: 6.3, ceil: 'flat', wall: 'urban:ConcretePanels3a', vault: 'urban:ConcreteGeneric3a', tint: 0xd8dcc4, beam: STEEL, beamTint: 0xb8a888, rib: portal, run: pipes([[-2.75, 3.6, 0.5, 0x7a7a4a], [-2.9, 2.55, 0.3, 0x5e6a4e]]), lamp: wallLamp(GREEN),
        foot: (S, X, y, Z, w, nx, nz) => { S.face(X + nx * 0.04, y - 0.05, Z + nz * 0.04, w, 1.25, nx, nz, STEEL, 0xb8b0a0); S.face(X + nx * 0.05, y + 1.2, Z + nz * 0.05, w, 0.2, nx, nz, 'urban:MetalWarningStripe1', 0xffe070, { uv: 1.2 }); } },
    T: { shape: 'round', crown: 5.4, rise: 3.5, node: 6.7, ceil: 'flat', ceilTint: 0xb0b0b0, wall: 'urban:BrickMasonry1a', vault: IRON, tint: 0xe0d8cc, beam: IRON, beamTint: 0xb0a8a0, rib: rib('sw_iron_ring'), run: pipes([[3.05, 2.5, 0.09, 0x2a2a2a], [3.1, 2.25, 0.09, 0x2a2a2a], [3.12, 2.0, 0.07, 0x5a3020]]), lamp: wallLamp(WARM), foot: slime(0x4c4840, 0.35) },
    H: { shape: 'box', crown: 4.2, rise: 0, node: 4.2, ceil: 'flat', ceilTint: 0xd0d8d0, wall: 'urban:PlasterWallPainted1a', vault: 'urban:ConcretePrecast1c', tint: 0xb4e4c8, lampGap: 9, lamp: tubeLamp(COLD), foot: (S, X, y, Z, w, nx, nz) => { S.face(X + nx * 0.04, y - 0.05, Z + nz * 0.04, w, 1.35, nx, nz, 'urban:PlasterWallPainted1e', 0xd0e8d0); S.face(X + nx * 0.05, y + 1.3, Z + nz * 0.05, w, 0.07, nx, nz, null, 0x20382a); },
        run: (S, t, xa, za, xb, zb, hor) => { const len = t.n * C, h = t.w * C / 2; [-1, 1].forEach(s => { const X = (xa + xb) / 2 + (hor ? 0 : s * (h - 0.04)), Z = (za + zb) / 2 + (hor ? s * (h - 0.04) : 0); S.face(X, t.yf - 0.05, Z, len, 1.35, hor ? 0 : -s, hor ? -s : 0, 'urban:PlasterWallPainted1e', 0xd0e8d0); }); } },
    O: { shape: 'rock', crown: 5.4, rise: 1.9, node: 6.6, ceil: 'rock', jag: 0.38, wall: 'hz_stone_01', vault: 'hz_stone_01', tint: 0xf0dcc0, rib: timber, lamp: wallLamp(LANT, 'mh_lantern_lit', 2.2) },
};

const halls = [
    /* ══ THE GREAT SHAFT: 8 x 8 squares, 42 m, round brick; the balcony's open lip is the plan's 24-level drop ══ */
    { id: 'shaft', d: 'W', r: [28, 1, 35, 8], level: 120, noWall: true, noRoof: true, sp: 53, mouth: 7, openTo: 'balcony', lamps: false, floor: 7, build(S, h) {
        const X = h.xm, Z = h.zm, R = 15.6, F = h.yf, B = 'urban:BrickUrban2a', drum = (y, H, a0, arc) => S.cyl(X, y, Z, R + 0.4, H, B, 0xffffff, { ri: R, cap: false, a0, arc, seg: 48 }), top = S.Y(144);
        drum(F - 0.05, 7.05, 167, 296); drum(F - 0.05, 7.05, 132.5, 5); drum(F + 7, top - F - 7, 0, 360); drum(top, 11, 27, 306);
        S.cyl(X, F - 0.06, Z, R, 0.07, 'urban:ConcreteSlab2a', 0xd8d0c0, { cap: true, seg: 40 });
        for (let i = 1; i <= 5; i++) { const y = F + 7 * i; S.ring(X, Z, R + 0.05, [[0, y - 0.3], [-0.6, y - 0.1], [-0.6, y + 0.45], [0, y + 0.45]], STONE, 0xe8dcc0); }
        S.ring(X, Z, R, [[0, top + 11], [-8.4, top + 11]], B, 0xd8d0c8); S.ring(X, Z, R - 8.4, [[0, top + 10.6], [0, top + 14]], STONE, 0xd8d0c0); S.ring(X, Z, R - 8.4, [[0.9, top + 10.55], [0, top + 10.55]], STONE, 0xe8dcc0);
        for (let i = -3; i <= 3; i++) { S.box(X + i * 1.9, top + 11.4, Z, 0.22, 0.3, 14.4, STEEL, 0x504a44, { under: true }); S.box(X, top + 11.35, Z + i * 1.9, 14.4, 0.3, 0.22, STEEL, 0x504a44, { under: true }); }
        S.box(X, top + 14, Z, 15, 0.1, 15, null, 0xdfeaff, { glow: 1, under: true, sides: false, top: false }); S.lamp(X, top + 9, Z, [0xcfe0ff, 3.2, 46]); S.lamp(X, F + 24, Z, [0xa8b8c8, 1.4, 34]);
        S.box((S.gx(36) + S.gx(38)) / 2, top + 11, Z, 7.4, 0.2, 21.4, B, 0xd8d0c8, { under: true, sides: false });
        /* the caged lamps, a ring of them over every course */
        [[3.4, 8, 12], [10.2, 6, 40], [17.2, 6, 10], [24.2, 6, 40], [31.2, 6, 10], [38.2, 7, 60]].forEach(([yy, n, a0], k) => { const y = F + yy; for (let i = 0; i < n; i++) { const a = (a0 + 360 * i / n) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), deg = ((a * 180 / Math.PI) % 360 + 360) % 360; if (k === 0 && ((deg > 100 && deg < 170))) continue;
            S.prop('cage_lamp', X + c * (R - 0.25), y, Z + s * (R - 0.25), S.look(-c, -s), { h: 0.8 }); S.box(X + c * (R - 0.35), y + 0.25, Z + s * (R - 0.35), 0.3, 0.4, 0.3, null, AMBER[0], { glow: 1, under: true, top: true }); if (i % (k < 2 ? 2 : 3) === (k & 1)) S.lamp(X + c * (R - 3), y + 0.4, Z + s * (R - 3), [AMBER[0], 2.3, 22]); /* (a lamp costs every pixel over its ground square, whatever its height: two or three real ones a course) */ } });
        /* the pipes, each pouring into the Fall Pool */
        [[180, 39.5, 5.2], [205, 11.5, 4.6], [246, 17.5, 4.2], [288, 26, 3.8], [322, 13, 4.6], [18, 21, 4.2], [98, 32, 3.8]].forEach(([deg, yy, d]) => { const y = F + yy, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), len = d * 1.48; mouth(S, X + c * (R - 0.9), y, Z + s * (R - 0.9), -c, -s, d); S.fall(X + c * (R - 0.9 - len / 2 - 0.05), Z + s * (R - 0.9 - len / 2 - 0.05), S.look(-c, -s), d * 0.5, y + d * 0.2, F - 0.2); });
        S.WPOOL({ k: 'pool', round: true, x: S.r2(X), z: S.r2(Z), r: 10.2, y: S.r2(F - 0.1), depth: 0.55, bank: 0.2 }); S.ring(X, Z, 10.4, [[0, F], [0, F + 0.22], [0.7, F + 0.22], [0.7, F]], STONE, 0xd8ccb0, { flip: false });
    } },
    { id: 'balcony', d: 'W', r: [36, 2, 37, 7], noRoof: true, sp: 11, lamps: false, floor: 7, build(S, h) {
        const x = S.gx(36) + 0.3; /* the rail: open at its middle, over the old drop */
        [[2, 4], [6, 8]].forEach(([a, b]) => { const z0 = S.gz(a), z1 = S.gz(b), n = 5; [0.5, 1.05].forEach(y => S.box(x, h.yf + y, (z0 + z1) / 2, 0.09, 0.09, z1 - z0, STEEL, 0x8a5a3a, { under: true })); for (let i = 0; i <= n; i++) S.box(x, h.yf, z0 + (z1 - z0) * i / n, 0.1, 1.12, 0.1, STEEL, 0x6a4a34); });
        S.box(S.gx(36) + 0.1, h.yf - 0.35, h.zm, 0.6, 0.38, 21, STONE, 0xe0d4b8, { under: true });
    } },
    /* ══ THE PUMPING STATION: its west side is the balcony ══ */
    { id: 'pumps', d: 'W', r: [38, 2, 45, 9], sp: 7.6, noRoof: true, floor: 8, build(S, h) { S.arches(h.X0, h.Z0, 8, 8, h.yf + h.sp, district.W);
        S.pipe([[h.X1 - 0.8, h.Z0], [h.X1 - 0.8, h.Z1]], h.yf + 5.2, 0.62, PIPE, PIPET[0]); S.pipe([[h.X0, h.Z1 - 0.8], [h.X1, h.Z1 - 0.8]], h.yf + 5.9, 0.42, PIPE, PIPET[2]);
        [3, 6].forEach(y => S.cyl(S.gcx(45) + 0.95, h.yf, S.gcz(y), 0.4, 5.1, PIPE, PIPET[1])); } },
    /* ══ THE JUNCTION: the main riser, two squares by two, and what meets it ══ */
    { id: 'junction', d: 'W', r: [62, 2, 69, 9], axis: 'x', sp: 6.4, rise: 4.6, floor: 8, build(S, h) { const X = S.gx(66), Z = S.gz(5) + C / 2 * 0 + 0;
        const zc = S.gz(5); S.cyl(X, h.yf, zc, 2.75, 12, PIPE, PIPET[0], { cap: false, seg: 24 }); [0, 3.6, 7.2].forEach(y => { S.cyl(X, h.yf + y, zc, 3.3, 0.5, PIPE, 0x5a3a26, { seg: 24 }); S.ring(X, zc, 2.7, [[0, h.yf + y], [0.6, h.yf + y]], PIPE, 0x3a281c, { flip: true }); }); S.cyl(X, h.yf, zc, 3.45, 0.35, 'urban:ConcreteSlab2a', 0xc8c0b0, { seg: 24 });
        S.pipe([[h.X0, zc], [X - 2.4, zc]], h.yf + 5.6, 0.95, PIPE, PIPET[1]); S.pipe([[X + 2.4, zc], [h.X1, zc]], h.yf + 4.9, 0.95, PIPE, PIPET[2]); S.pipe([[X, zc + 2.4], [X, h.Z1]], h.yf + 5.3, 0.8, PIPE, PIPET[0]); S.pipe([[X, h.Z0], [X, zc - 2.4]], h.yf + 5.3, 0.8, PIPE, PIPET[0]);
        S.prop('sw_sluice', X, h.yf, zc + 3.05, 180, { h: 2.6 }); S.prop('sw_fatberg', S.gx(79), S.Y(138) - 0.5, S.gz(5), 20, { noBlock: false }); /* (the East Return's fatberg, 2 x 2: no hall of its own) */ } },
    /* ══ THE STORM HALL: 8 x 20 squares, 17 m, two rows of pillars ══ */
    { id: 'storm', d: 'W', r: [86, 2, 93, 21], sp: 17, wall: CONC, tint: 0xd0ccc0, vault: CONC, vaultTint: 0xb0aca4, floor: 3, lampGap: 12, foot: (S, X, y, Z, w, nx, nz) => { S.face(X + nx * 0.05, y - 0.05, Z + nz * 0.05, w, 2.1, nx, nz, CONC, 0x5e6650); S.face(X + nx * 0.04, y + 2, Z + nz * 0.04, w, 0.9, nx, nz, CONC, 0x8c8e78); }, build(S, h) {
        [6, 10, 14, 19].forEach(y => { [87, 92].forEach(x => S.prop('sw_storm_pillar', S.gcx(x), h.yf, S.gz(y + 1), 90, { h: 17, noBlock: false })); S.box(h.xm, h.yf + 15.9, S.gz(y + 1), 28, 1.2, 3.2, CONC, 0xb8b4aa, { under: true }); });
        const X = S.gx(90); mouth(S, X, h.yf + 4.2, h.Z0 + 1.2, 0, 1, 9); S.fall(X, h.Z0 + 1.2 + 6.7, 180, 4.2, h.yf + 6.2, h.yf); S.lamp(X, h.yf + 11, h.Z0 + 10, [0xd8e8ff, 2.6, 34]); S.lamp(X, h.yf + 12, S.gz(12), [0xb8c8d8, 1.8, 34]); S.lamp(X, h.yf + 12, S.gz(19), [0xb8c8d8, 1.8, 34]);
        S.water(88, 5, 91, 21); S.prop('shopping_cart', S.gcx(88) - 0.8, h.yf - 0.1, S.gcz(12), 200, { h: 1.25 }); S.prop('shopping_cart', S.gcx(93) - 0.4, h.yf, S.gcz(17), 80, { h: 1.25, pose: [0, 0, 1.5], mid: 0.3 }); S.prop('tire_stack', S.gcx(86) + 0.2, h.yf, S.gcz(13), 40); S.prop('tire_stack', S.gcx(93) + 0.4, h.yf, S.gcz(9), 40); S.prop('con_wooden_wide_barrier', S.gcx(91) + 0.6, h.yf, S.gcz(8), 60); S.prop('fallen_log', S.gcx(87), h.yf, S.gcz(9), 40);
    } },
    /* ══ THE CISTERN: 8 x 10, columns in shallow water ══ */
    { id: 'cistern', d: 'W', r: [50, 12, 57, 21], sp: 12.4, noRoof: true, floor: 7, wall: 'urban:BrickClassic1a', vault: 'urban:BrickClassic1a', build(S, h) { const V = 'urban:BrickClassic1a', xa = S.gcx(51), xb = S.gcx(56), y = h.yf + 7;
        const bar = (x0, x1, sp, rise) => { const a = (x1 - x0) / 2, pr = []; for (let i = 0; i <= 10; i++) { const q = Math.PI * i / 10; pr.push([a * Math.cos(q), sp + rise * Math.sin(q)]); } S.sweep((x0 + x1) / 2, h.Z0, (x0 + x1) / 2, h.Z1, pr, V, 0xffffff); };
        [xa, xb].forEach(x => { S.box(x, y, h.zm, 1.7, 1.5, h.Z1 - h.Z0, STONE, 0xe8dcc0, { under: true }); }); bar(xa + 0.8, xb - 0.8, y + 1.4, 3.6); bar(h.X0, xa - 0.8, y + 1.4, 1.7); bar(xb + 0.8, h.X1, y + 1.4, 1.7);
        [[51, 13], [56, 13], [51, 15], [56, 15], [51, 18], [56, 18], [51, 20], [56, 20]].forEach(([x, z]) => { S.box(S.gcx(x), h.yf - 0.3, S.gcz(z), 3.4, 0.75, 3.4, STONE, 0xd8ccb0); S.prop('sw_cistern_column', S.gcx(x), h.yf + 0.4, S.gcz(z), 0, { h: 6.65, noBlock: false }); });
        S.water(50, 12, 52, 15); S.water(55, 12, 57, 15); S.water(50, 18, 52, 21); S.water(55, 18, 57, 21);
        [[52, 13], [55, 15], [52, 18], [55, 20]].forEach(([x, z]) => S.lamp(S.gcx(x), h.yf + 1.6, S.gcz(z), [0xffa850, 1.3, 15])); } },
    /* ══ THE RADIOACTIVE DRAIN: the Sludge Pit's round tank (4 x 4) under its pouring pipe and a catwalk; the Settling Tank's two steel tanks (3 x 3) ══ */
    { id: 'sludge', d: 'R', r: [86, 38, 93, 45], sp: 10.5, wall: 'urban:ConcretePanels3a', vault: 'urban:ConcretePanels3a', vaultTint: 0xa0a890, floor: 3, build(S, h) { const X = S.gx(90), Z = S.gz(42), y = h.yf;
        S.WPOOL({ k: 'pool', round: true, key: 'sludge', x: S.r2(X), z: S.r2(Z), r: 5.9, y: S.r2(y - 0.05), depth: 0.55, bank: 0.2 });
        S.ring(X, Z, 6, [[0, y - 0.4], [0, y + 0.5], [0.95, y + 0.5], [0.95, y - 0.1]], 'urban:MetalWarningStripe1', 0xffe070, { uv: 1.8 });
        S.pipe([[X, h.Z0], [X, Z - 5.9]], y + 6.4, 1.2, PIPE, 0x8a7a50); mouth(S, X, y + 5.05, Z - 6.4, 0, 1, 2.75); S.fall(X, Z - 4.35, 180, 1.9, y + 5.9, y - 0.1, { key: 'sludge' }); [2, 4.6].forEach(o => S.box(X, y + 7.3, h.Z0 + o, 0.16, 3.2, 0.16, STEEL, 0x4a4438));
        [-8.4, 8.4].forEach(o => mouth(S, X + o, y + 5, h.Z0 + 1.1, 0, 1, 2.9)); 
        /* the catwalk, across the south half, hung from the roof */
        const zc = S.gz(44) + 0.8, cy = y + 5.6; S.box(h.xm, cy, zc, 28, 0.22, 2.2, 'urban:MetalSubwayGrill1a', 0xb8a890, { under: true }); [-1.05, 1.05].forEach(o => { [0.55, 1.1].forEach(u => S.box(h.xm, cy + 0.2 + u, zc + o, 28, 0.07, 0.07, STEEL, 0xa08868, { under: true })); for (let i = 0; i <= 8; i++) S.box(h.X0 + 0.1 + i * 3.475, cy, zc + o, 0.08, i % 2 ? 1.35 : 4.9, 0.08, STEEL, 0x8a745a); });
        S.lamp(X, y + 1.6, Z, [0x7dff50, 2.6, 24]); S.lamp(X, y + 7.4, S.gz(39), [0x9cff70, 1.2, 18]); } },
    { id: 'settling', d: 'R', r: [86, 50, 93, 57], sp: 10.5, wall: 'urban:ConcretePanels3a', vault: 'urban:ConcretePanels3a', vaultTint: 0xa0a890, floor: 3, build(S, h) { [52, 56].forEach((z, i) => { S.cyl(S.gcx(88), h.yf, S.gcz(z), 5.0, 0.3, 'urban:ConcreteSlab2a', 0xc0c0b0, { seg: 24 }); S.prop('sw_steel_tank', S.gcx(88), h.yf + 0.25, S.gcz(z), i ? 60 : 90, { h: 7.5, noBlock: false }); });
        S.pipe([[S.gcx(88), h.Z0], [S.gcx(88), h.Z1]], h.yf + 8.9, 0.55, PIPE, 0x8a7a50); S.pipe([[S.gcx(88), S.gcz(54)], [h.X1, S.gcz(54)]], h.yf + 8.9, 0.45, PIPE, 0x6a6a50); S.lamp(S.gcx(91), h.yf + 6, S.gcz(54), [0xc8ff9a, 1.6, 24]); } },
    /* ══ THE RUNNING TUNNELS ══ */
    { id: 'ghost', d: 'T', r: [50, 38, 57, 45], level: 136, axis: 'x', sp: 3.5, rise: 5.6, wall: 'urban:TileSubway1a', wallEnd: 'urban:TileGeneric1a', vault: 'urban:TileGeneric1a', tint: 0xf4ead4, vaultTint: 0xe8dcc4, floor: 5, lamps: false, holes: [[50, 41, -1, 0], [50, 42, -1, 0]],
        foot: (S, X, y, Z, w, nx, nz) => { if (nx) S.face(X + nx * 0.04, y - 0.05, Z, w, 3.55, nx, nz, 'urban:TileSubway1a', 0xf4ead4); }, build(S, h) { const tr = S.Y(135.5), zc = S.gz(42), top = h.yf + h.sp + h.rise, x = h.X0, L = district.T;
        /* the round mouth in the west wall, the dead line going on into the dark */
        S.wallArch(x, tr - 0.05, zc, 7, top - tr + 0.25, true, 6.7, 1.9, 3.35, 'urban:TileGeneric1a', 0xf4ead4); const pr = [[3.45, tr], [3.45, tr + 1.9]]; for (let i = 1; i <= 10; i++) { const q = Math.PI * i / 10; pr.push([3.45 * Math.cos(q), tr + 1.9 + 3.45 * Math.sin(q)]); } pr.push([-3.45, tr]); S.sweep(x - 14, zc, x, zc, pr, IRON, 0x908880); S.box(x - 7, tr - 0.1, zc, 14, 0.1, 7, 'urban:ConcreteGeneric2a', 0x808080); S.face(x - 14, tr, zc, 7, 6, 1, 0, null, 0x040404); S.prop('sw_iron_ring', x + 0.1, tr, zc, 90);
        S.prop('metro_car', (S.gx(50) + S.gx(55)) / 2, tr + 0.12, S.gcz(41), 90, { noBlock: false });
        [41, 43].forEach(y => { S.box((S.gx(50) + S.gx(56)) / 2, h.yf, S.gz(y) + (y === 41 ? -0.35 : 0.35), 21, 0.03, 0.4, null, 0xe8e0c8); S.box((S.gx(50) + S.gx(56)) / 2, h.yf - 0.25, S.gz(y), 21, 0.27, 0.3, STONE, 0xe0d8c8, { under: true }); }); S.box(S.gx(56), h.yf - 0.25, zc, 0.3, 0.27, 7, STONE, 0xe0d8c8);
        [[51, 39], [54, 39], [57, 39], [51, 44], [54, 44], [57, 44]].forEach(([a, b], i) => { const X = S.gcx(a), Z = S.gcz(b), y = h.yf + 4.7; S.box(X, y + 0.4, Z, 0.05, 3, 0.05, STEEL, 0x303030); S.ball(X, y, Z, 0.32, i === 3 ? 0xff9a40 : 0xfff0d0); S.lamp(X, y - 0.3, Z, i === 3 ? [0xff9040, 1.4, 14] : [0xfff0d4, 1.4, 15]); });
        S.prop('metro_map', S.gcx(53) + 1.7, h.yf + 1, h.Z0 + 0.1, 180); [[51, 1], [54, 3], [56, 5]].forEach(([a, k]) => S.prop('metro_poster_' + k, S.gcx(a) + 1.2, h.yf + 1.1, h.Z0 + 0.1, 180)); [[52, 2], [55, 6]].forEach(([a, k]) => S.prop('metro_poster_' + k, S.gcx(a), h.yf + 1.1, h.Z1 - 0.1, 0)); S.prop('metro_bin', S.gcx(53) + 1.6, h.yf, S.gz(38) + 0.8, 180); } },
    { id: 'depot', d: 'T', r: [38, 62, 45, 69], axis: 'x', sp: 6.6, rise: 4, floor: 0, build(S, h) { const y = h.yf; S.prop('metro_car', (S.gx(38) + S.gx(43)) / 2, y + 0.5, S.gcz(66), 90, { noBlock: false, pose: [0, 0, 0.09], mid: 0 }); [-6, 0, 6].forEach(o => S.box((S.gx(38) + S.gx(43)) / 2 + o, y, S.gcz(66), 1.1, 0.55, 3, 'urban:WoodBeams2a', 0xc0a080));
        [39, 43].forEach(x => { S.box(S.gx(x) + 0.4, y + 7.2, h.zm, 0.55, 0.8, 28, STEEL, 0xd8a838, { under: true }); }); S.box(S.gx(41) + 0.4, y + 6.7, S.gcz(66), 16, 0.6, 0.8, STEEL, 0xe8b840, { under: true }); S.prop('chain_hoist', S.gx(41) + 0.6, y + 4.7, S.gcz(66), 90, { h: 2.1 }); [40, 44].forEach(x => { S.box(S.gx(x), y + 6.4, S.gcz(64), 0.5, 0.16, 0.5, null, 0xffe2b0, { glow: 1, under: true }); S.lamp(S.gx(x), y + 6, S.gcz(64), [0xffd8a0, 1.8, 20]); }); } },
    { id: 'freight', d: 'T', r: [50, 62, 57, 69], axis: 'z', sp: 6.6, rise: 3.8, floor: 0 },
    { id: 'cutting', d: 'T', r: [62, 26, 69, 33], axis: 'x', sp: 6.6, rise: 3.8, floor: 0 },
    { id: 'siding', d: 'T', r: [62, 50, 69, 57], axis: 'x', sp: 6.6, rise: 3.8, floor: 0 },
    /* ══ THE HOLDING CELLS: a block of barred cells, two squares by two, round one corridor ══ */
    { id: 'cells', d: 'H', r: [14, 38, 21, 45], sp: 4.2, floor: 2, lampGap: 7, build(S, h) { const y = h.yf, G = 0x4a5450;
        const bars = (x0, x1, yl, gate) => { const z = S.gz(yl); for (let x = x0; x <= x1; x++) { const X = S.gx(x); S.box(X + 1.75, y + 3.1, z, 3.5, 0.12, 0.14, STEEL, G, { under: true }); S.box(X + 0.06, y, z, 0.14, 4.2, 0.14, STEEL, G); S.box(X + 3.44, y, z, 0.14, 4.2, 0.14, STEEL, G); if (x === gate) { const a = 0.5; for (let i = 0; i <= 8; i++) { const r = i * 0.4; S.box(X + 0.15 + Math.cos(a) * r, y + 0.1, z + (yl === 40 ? 1 : -1) * Math.sin(a) * r * 1.9, 0.06, 2.9, 0.06, STEEL, 0x5a6460); } continue; }
            for (let i = 1; i < 9; i++) S.box(X + i * 0.39, y, z, 0.06, 4.2, 0.06, STEEL, 0x5a6460); S.box(X + 1.75, y + 1.3, z, 3.5, 0.08, 0.1, STEEL, G, { under: true }); } };
        bars(14, 15, 40, 15); bars(20, 21, 40, 20); bars(14, 15, 44, 15); bars(18, 19, 44, 19); bars(20, 21, 44, 20); S.box(S.gx(20), y, S.gz(45), 0.3, 4.2, 7, 'urban:PlasterWallPainted1a', 0xb4e4c8);
        [[14, 38], [21, 38], [14, 45], [18, 45], [21, 45]].forEach(([x, z], i) => { S.prop('chain_bunk', S.gcx(x) + (x === 21 ? 1 : -1), y, S.gcz(z), 90, { h: undefined }); S.prop('steel_toilet', S.gcx(x) + (x === 21 ? -1.9 : 1.9), y, S.gcz(z) + (z === 38 ? -1.2 : 1.2), z === 38 ? 180 : 0); if (i % 2) S.prop('psx_old_mattress_mp_1', S.gcx(x), y, S.gcz(z) + 0.6, 30); }); } },
    /* ══ THE OLD WORKINGS: rock halls propped with timber ══ */
    ...[['chimney', [2, 62, 9, 69]], ['flood', [14, 62, 21, 69]], ['ledge', [2, 26, 9, 33]], ['sump', [2, 14, 9, 21]]].map(([id, r]) => ({ id, d: 'O', r, axis: 'z', sp: 6.8, rise: 4.4, jag: 0.6, floor: 6, build(S, h) { const y = h.yf;
        [2, 6].forEach(o => { const z = h.Z0 + o * C; S.box(h.xm, y + 5.7, z, 27.6, 0.62, 0.62, 'urban:WoodBeams2a', 0xd8b890, { under: true }); [-13.4, -4.6, 4.6, 13.4].forEach((q, i) => { if (i === 0 || i === 3) S.box(h.xm + q, y, z, 0.6, 5.75, 0.6, 'urban:WoodBeams2a', 0xc8a880); else S.box(h.xm + q, y + 6.3, z, 0.4, 4, 0.4, 'urban:WoodBeams2a', 0xc8a880); }); });
        [[2, -9], [6, 9]].forEach(([o, q]) => { S.prop('mh_lantern_lit', h.xm + q, y + 4.6, h.Z0 + o * C, 0, { h: 0.5, light: undefined }); S.lamp(h.xm + q, y + 4.3, h.Z0 + o * C, [LANT[0], 2, 20]); });
        if (id === 'flood' || id === 'chimney') { const X = id === 'flood' ? h.xm : S.gcx(6), Z = id === 'flood' ? h.zm : S.gcz(66), t = y + h.sp + h.rise; S.ring(X, Z, 2.6, [[0.7, t - 1.7], [0, t - 1.7], [0, t + 1]], 'hz_stone_01', 0xf0dcc0); daylight(S, X, t - 1.35, Z, 2.62, [0xcfe4ff, 3.4, 30]); }
        if (id === 'flood') { S.water(15, 63, 20, 68); [[15, 63], [20, 67], [16, 68]].forEach(([a, b], i) => S.prop('crystal_cluster', S.gcx(a) - 0.9, y - 0.2, S.gcz(b) - 0.6, i * 80, { h: 1.6, light: { color: 0x5ad8d0, intensity: 1.1, dist: 10, y: 0.9 } })); S.prop('con_metal_pipe', S.gcx(19), y - 0.05, S.gcz(64), 30); S.prop('psx_wooden_crate_2', S.gcx(18), y - 0.05, S.gcz(65), 20); } } })),
];
module.exports = { ambient: 0.2, lampGap: 11, lampK: 1.8, district, halls };
