/* docs/disaster-city/districts/R.js (2026-11-13) — DISASTER CITY, SOUTHSIDE: the district's buildings, each its own architecture.
   mondo: "architect the buildings in their respective districts plots ... Every building should be unique and purposeful and
   recognizable ... overhangs ... different roofs ... domes, roof tops, modern architecture, curves ... its also okay to make the
   more reptitive buildings look similar like apartments". His OK on the plan + mock-up: 11-13 17:14 ("pizza yes, ok").

   Repo-only tooling, loaded by bake-disaster-city.js (THE DISTRICT FILES: `apply` before the street furniture, `build` last). It REDRAWS the rows the tool already wrote for Southside's plots and never touches another district's:
     · a building's LOOK is one `k: 'arch'` row (three-renderer.js _hqArchGeometry: parts, each its own sheet + tint);
     · its COLLISION stays the tool's own row with its faces off: a `texbuilding` with `skin: false` (the walk-in ones `hollow`,
       so the city's swing door hangs in the doorway), a roof-route `plateau` with `bld.skin: false` (its 7 m roof still walked);
     · the whole pack buildings (city_house, city_laundry, city_quequis_house, city_pizzeria) are catalogue props at REAL size;
     · the corner shop block is a Buildings-pack block at its own width (its door is taller than the player).
   Every part is written in the building's own frame: x along the front, +z out of the front, metres. Notes:
   docs/notes/areas-complexes.md "DISASTER CITY, SOUTHSIDE". */
'use strict';
/* before the street furniture: the laundromat's yard on the Canal walk is a building now (no lamp, no bench on it) */
function apply(ctx) { for (let y = 1; y <= 4; y++) for (let x = 7; x <= 10; x++) ctx.setCell(0 * ctx.N + x, 3 * ctx.N + y, 'I'); }
function build(ctx) {
    const { features, props, lateRows, bInfo, r3, ROOF_H } = ctx, lamps = ctx.lamps, PL = ctx.N * ctx.C;
    const rowOf = id => features.find(f => f.id === 'dc:' + id), infoOf = id => bInfo.find(b => b.id === id);
    const ROT = { S: 0, W: 90, N: 180, E: 270 };
    const out = [], claims = [], mine = new Set(), made = { arch: 0, props: 0, walkin: 0, cleared: 0 };

    /* ── the sheets (MODEL_LIST: the urban pack + the terrain sheets), tinted per building ── */
    const K = { plaster: 'urban:PlasterWallPainted1a', stucco: 'urban:PlasterWallStucco1a', rib: 'urban:ConcreteStriped2a', board: 'urban:ConcreteStriped1a',
        brick: 'bricks_1', brick2: 'bricks_2', stone: 'castle_wall', wood: 'wood_planks', metal: 'urban:MetalCorrugatedPainted1a', tile: 'urban:TileGeneric1a', conc: 'urban:ConcreteUnderTiles1',
        winR: 'urban:GlassWindowResidential1a', winT: 'urban:GlassWindowTall1a', winS: 'urban:GlassWindowSquare1a', winF: 'urban:GlassWindowFactory1a',
        doorW: 'urban:DoorWoodenHalf1a', doorS: 'urban:DoorStorefrontHalf1a', doorP: 'urban:DoorPaintedHalf2a' };

    /* ── a frame: a centre, a turn (as a texbuilding: the front is +z), a front width and a depth ── */
    const frame = (x, z, rot, W, D) => {
        const q = -rot * Math.PI / 180, rc = Math.cos(q), rs = Math.sin(q);
        const fr = { x: r3(x), z: r3(z), rot, W, D, hw: W / 2, hd: D / 2 };
        fr.at = (lx, lz) => [r3(x + lx * rc + lz * rs), r3(z - lx * rs + lz * rc)];
        fr.sub = (lx, lz, W2, D2) => { const c = fr.at(lx, lz); return frame(c[0], c[1], rot, W2, D2); };
        fr.face = (180 + rot) % 360;   // a +Z-front prop standing the same way
        /* the frame's box in the room (axis-aligned: every city building stands square) */
        fr.rect = (lx, lz, w, d, pad) => { const a = fr.at(lx - w / 2, lz - d / 2), b = fr.at(lx + w / 2, lz + d / 2), p = pad || 0; return { x0: Math.min(a[0], b[0]) - p, x1: Math.max(a[0], b[0]) + p, z0: Math.min(a[1], b[1]) - p, z1: Math.max(a[1], b[1]) + p }; };
        return fr;
    };
    /* the frame of a row the tool wrote (a texbuilding's own w / d / rot; a plateau's from its plan door side) */
    const frameOf = id => {
        const row = rowOf(id), info = infoOf(id); if (!row) throw new Error('southside: no row ' + id);
        if (row.k === 'texbuilding') return frame(row.x, row.z, row.rot || 0, row.w, row.d);
        const rot = ROT[info.side] || 0, ew = rot === 90 || rot === 270;
        return frame(row.x, row.z, rot, ew ? row.d : row.w, ew ? row.w : row.d);
    };
    const GLASS = [K.winR, K.winT, K.winS, K.winF], DOORS = [K.doorW, K.doorS, K.doorP], TRIM = 0xe6dfd0;   // THE POLISH PASS: what counts as a window / a door, the stone trim's tint
    const num = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    const tidy = o => { const q = {}; Object.keys(o).forEach(k => { const v = o[k]; if (v === undefined || v === null) return; q[k] = Array.isArray(v) ? v.map(e => Array.isArray(e) ? e.map(num) : num(e)) : num(v); }); return q; };

    /* ── THE ARCHITECT: a parts list in a frame ── */
    const arch = (fr, id) => {
        const P = [], a = { fr, P }, bands = new Set();
        /* THE POLISH PASS, THE SHEETS (mondo 11-13 20:19: "different textures or decals for different parts of the building"): every building draws
           its trim (sills, lintels, string courses, door hoods) in ONE sheet of its own, picked by its id; `dress()` then picks the base course, the
           frieze, the corner piers and the wall decals to go with the main block's sheet */
        let hsh = 0; for (let i = 0; i < id.length; i++) hsh = (hsh * 31 + id.charCodeAt(i)) >>> 0;
        const TR = [{ key: 'urban:PlasterWallPainted2a', tint: 0xf0e8d8 }, { key: 'urban:TileMarble1a', tint: 0xe8e4dc }, { key: K.stone, tint: 0xe4dccc }, { key: K.wood, tint: 0xb89878 }, { key: 'urban:PlasterWallStucco2a', tint: 0xf4ecdc }][hsh % 5];
        /* SOUTHSIDE = DETROIT (mondo 11-15 12:19 "I want each district to be based off of a major city ... southside could be dallas or detroit", his
           pick "Build it as drawn" 12:32 on the real-cities plan: Detroit). THE PALETTE: every building's walls go to dark red / soot brown BRICK
           (one tint per authored tint, so a row of three houses stays three), its roofs to dark slate, its pale plaster trim to limestone, its ribbed
           metal to grey or rust. A part with `det: false` keeps what it was authored with (a mural, a sign, the depot's stone). The church and the
           insides are authored by hand. */
        const city = /^(P\d\d-\d\d-B\d+o?|in\d+|P\d\d-\d\d-(boathouse|carwash))$/.test(id) && id !== 'P00-00-B1';
        const DW = [0xc47060, 0xa86454, 0xb87868, 0x98705f, 0xcc7c62], DR = [0x4a4850, 0x565050, 0x40444c], DRIB = [0x9aa0a4, 0xb08060, 0x848c90];
        const tk = t => (((t || 0) ^ ((t || 0) >> 9)) >>> 0), wallT = t => DW[(hsh + tk(t)) % DW.length], lum = c => ((c >> 16 & 255) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11);
        const wk = k => k === K.plaster || k === K.stucco || k === K.board || k === K.brick || k === K.brick2;
        const detroit = o => {
            if (!city || o.det === false) { delete o.det; return o; }
            const big = o.s === 'box' ? (o.size[1] >= 2.2 && Math.max(o.size[0], o.size[2]) >= 2.2 && o.size[0] * o.size[2] >= 1.2) : o.s === 'quad' ? (o.size[1] >= 2.4 && o.size[0] >= 3) : o.s === 'cyl' ? (o.h >= 2.2 && o.r >= 1) : false;
            if (o.s === 'roof' || o.roof) {
                if (!o.under && !o.glow && (o.key === K.rib || o.key === K.plaster)) o.tint = DR[(hsh + tk(o.tint)) % DR.length];
                if (wk(o.keyEnd)) { o.tintEnd = wallT(o.tintEnd); o.keyEnd = o.keyEnd === K.brick2 ? K.brick2 : K.brick; }
                return o;
            }
            if (o.glow) return o;
            if (o.key === K.brick || o.key === K.brick2 || (wk(o.key) && big)) { o.tint = wallT(o.tint); o.key = o.key === K.brick2 ? K.brick2 : K.brick; }
            else if (o.key === K.rib && big) o.tint = DRIB[(hsh + tk(o.tint)) % DRIB.length];
            else if ((o.key === K.plaster || o.key === K.stucco) && typeof o.tint === 'number' && lum(o.tint) > 170) o.tint = 0xd8cdb8;
            return o;
        };
        const add = (o) => { P.push(tidy(detroit(o))); return a; };
        a.box = (x, y, z, w, h, d, key, tint, o) => add(Object.assign({ s: 'box', p: [x, y, z], size: [w, h, d], key, tint }, o));
        /* THE POLISH PASS, THE ROOFS (mondo 11-13 20:18: "roofs and ac units"): a pitched roof of a real size gets a ridge cap and two cowled vents
           on its slope; a barrel roof a row of ridge ventilators (`bare: true` = none) */
        a.roof = (form, x, y, z, w, h, d, key, tint, o) => {
            add(Object.assign({ s: 'roof', form, p: [x, y, z], size: [w, h, d], key, tint, roof: true }, o, { bare: undefined }));
            if ((o && o.bare) || w < 6 || d < 4.5 || h < 1) return a;
            const ry = (o && o.ry) || 0, q = -ry * Math.PI / 180, c = Math.cos(q), sn = Math.sin(q), at = (dx, dz) => [x + dx * c + dz * sn, z - dx * sn + dz * c], DK = 0x4c4f54;
            if (form === 'gable') {
                add({ s: 'box', p: [x, y + h - 0.06, z], size: [w + 0.1, 0.16, 0.34], ry, key: K.metal, tint: DK });
                [[-w * 0.24, d * 0.22], [w * 0.2, -d * 0.24]].forEach(v => { const t = at(v[0], v[1]), yy = y + h * (1 - Math.abs(v[1]) / (d / 2)); add({ s: 'cyl', p: [t[0], yy - 0.15, t[1]], r: 0.16, h: 0.75, tint: DK, seg: 8 }); add({ s: 'cyl', p: [t[0], yy + 0.6, t[1]], r: 0.3, h: 0.14, tint: DK, seg: 8 }); });
            } else if (form === 'hip' || form === 'pyramid') {
                const t = at(w * 0.12, d * 0.2), yy = y + h * 0.6; add({ s: 'cyl', p: [t[0], yy - 0.3, t[1]], r: 0.16, h: 0.9, tint: DK, seg: 8 }); add({ s: 'cyl', p: [t[0], yy + 0.6, t[1]], r: 0.3, h: 0.14, tint: DK, seg: 8 });
            } else if (form === 'barrel') {
                const nn = Math.max(2, Math.floor(w / 5)), st = w / nn, t0 = at(-w / 2 + st / 2, 0), t1 = at(-w / 2 + st * 1.5, 0);
                add({ s: 'box', p: [t0[0], y + h - 0.08, t0[1]], size: [0.9, 0.5, 0.9], ry, key: K.metal, tint: 0xb8bcc0, n: nn, step: [t1[0] - t0[0], 0, t1[1] - t0[1]] });
            }
            return a;
        };
        a.cyl = (x, y, z, r, h, key, tint, o) => add(Object.assign({ s: 'cyl', p: [x, y, z], r, h, key, tint }, o));
        a.dome = (x, y, z, r, h, key, tint, o) => add(Object.assign({ s: 'dome', p: [x, y, z], r, h, key, tint, roof: true }, o));
        a.quad = (x, y, z, w, h, ry, key, tint, o) => add(Object.assign({ s: 'quad', p: [x, y, z], size: [w, h], ry, key, tint }, o));
        /* a spot on a face of the box (cx, cz, w, d): `along` the face, `off` out of it */
        const spot = (f, cx, cz, w, d, along, off) => f === 'f' ? { p: [cx + along, cz + d / 2 + off], ry: 0, st: [1, 0] } : f === 'b' ? { p: [cx + along, cz - d / 2 - off], ry: 180, st: [1, 0] }
            : f === 'l' ? { p: [cx - w / 2 - off, cz + along], ry: 90, st: [0, 1] } : { p: [cx + w / 2 + off, cz + along], ry: 270, st: [0, 1] };
        /* n panels evenly along the faces `fs` of the box (cx, cz, w, d) at height y: windows, shutters, doors */
        a.wins = (fs, cx, cz, w, d, y, o) => {
            o = o || {};
            fs.split('').forEach(f => {
                const L = (f === 'f' || f === 'b') ? w : d, n = o.n || Math.max(1, Math.floor(L / (o.pitch || 2.9))), pitch = (L - 2 * (o.margin || 0)) / n, s = spot(f, cx, cz, w, d, -(L - 2 * (o.margin || 0)) / 2 + pitch / 2, o.off || 0.06);
                add({ s: 'quad', p: [s.p[0], y, s.p[1]], size: [o.ww || 1.7, o.wh || 1.8], ry: s.ry, key: o.key === undefined ? K.winR : o.key, tint: o.tint, glow: o.glow, uv: o.uv || 'fit', kind: o.kind, n, step: [s.st[0] * pitch, 0, s.st[1] * pitch] });
                /* DETROIT: "some windows boarded": one window of a run in three wears planks */
                if (city && n >= 2 && [K.winR, K.winT, K.winF].indexOf(o.key === undefined ? K.winR : o.key) >= 0 && ((hsh >> 2) + Math.round(y) + f.charCodeAt(0)) % 3 === 0) {
                    const j = (hsh + Math.round(y * 3)) % n, sb = spot(f, cx, cz, w, d, -(L - 2 * (o.margin || 0)) / 2 + pitch / 2 + pitch * j, (o.off || 0.06) + 0.05);
                    add({ s: 'quad', p: [sb.p[0], y, sb.p[1]], size: [(o.ww || 1.7) + 0.08, (o.wh || 1.8) + 0.06], ry: s.ry, key: K.wood, tint: 0x9a8468, uv: 'fit', det: false });
                }
                /* THE POLISH PASS (mondo 11-13 20:15: "one or two more layers deep with the detail"): a glazed opening gets a stone sill and a lintel
                   proud of the wall; an upper window on a back or side wall now and then carries a wall unit */
                const key = o.key === undefined ? K.winR : o.key, ww = o.ww || 1.7, wh = o.wh || 1.8, st = [s.st[0] * pitch, 0, s.st[1] * pitch], along0 = -(L - 2 * (o.margin || 0)) / 2 + pitch / 2;
                if (GLASS.indexOf(key) >= 0 && o.trim !== false) {
                    const s1 = spot(f, cx, cz, w, d, along0, 0.12), s2 = spot(f, cx, cz, w, d, along0, 0.07), tr = typeof o.trim === 'number' ? o.trim : TR.tint;
                    add({ s: 'box', p: [s1.p[0], y - 0.1, s1.p[1]], size: [ww + 0.3, 0.1, 0.24], ry: s.ry, key: TR.key, tint: tr, n, step: st });
                    add({ s: 'box', p: [s2.p[0], y + wh, s2.p[1]], size: [ww + 0.24, 0.17, 0.14], ry: s.ry, key: TR.key, tint: tr, n, step: st });
                    if (key === K.winR && y > 3 && (f === 'b' || f === 'l') && n >= 3) {
                        const s3 = spot(f, cx, cz, w, d, along0 + pitch, 0.24);
                        add({ s: 'box', p: [s3.p[0], y - 0.02, s3.p[1]], size: [0.78, 0.44, 0.46], ry: s.ry, key: K.metal, tint: 0xc4c8cc, n: Math.ceil((n - 1) / 3), step: [st[0] * 3, 0, st[2] * 3] });
                    }
                }
            });
            return a;
        };
        /* floors of windows */
        /* THE BIG WINDOWS (mondo 11-13 18:49: "the windows are too small ... the bottom row of these buildings should be different/not windows"):
           a window is 1.7 x 1.8 m, and the ground row is half as many wide shop panes, not the upper floors' windows (`ground: 'same'` keeps it) */
        a.floors = (fs, cx, cz, w, d, n, o) => {
            o = o || {};
            for (let k = 0; k < n; k++) {
                if (k === 0 && o.ground !== 'same') { a.wins(fs, cx, cz, w, d, 0.45, Object.assign({}, o, (city && (hsh >> 4) % 3 === 0) ? { tint: 0x8e9498 } : {}, { key: (city && (hsh >> 4) % 3 === 0) ? K.metal : (o.gkey || K.winS), ww: o.gww || 2.4, wh: 2.1, n: o.n ? Math.max(1, Math.round(o.n / 2)) : undefined, pitch: (o.pitch || 2.9) * 2 })); continue; }
                const yk = (o.y0 == null ? 1.0 : o.y0) + k * (o.per || 3.2), bk = [cx, cz, w, d, yk].join();
                if (o.band !== false && !bands.has(bk)) { bands.add(bk); a.box(cx, yk - 0.5, cz, w + 0.22, 0.18, d + 0.22, TR.key, typeof o.trim === 'number' ? o.trim : TR.tint, { top: false }); }   // a string course under each upper floor's sills
                a.wins(fs, cx, cz, w, d, yk, o);
            }
            return a;
        };
        /* one panel on a face: a sign (plain colour, lit), a door sheet, a shutter */
        a.panel = (f, cx, cz, w, d, along, y, pw, ph, key, tint, o) => {
            if (DOORS.indexOf(key) >= 0 && y < 0.3 && !(o && o.plain)) {   // THE POLISH PASS: a door stands on a stone step under a hood
                const s1 = spot(f, cx, cz, w, d, along, 0.42), s2 = spot(f, cx, cz, w, d, along, 0.34);
                add({ s: 'box', p: [s1.p[0], 0, s1.p[1]], size: [pw + 0.6, 0.16, 0.8], ry: s1.ry, key: K.conc, tint: 0xcfcac0 });
                add({ s: 'box', p: [s2.p[0], y + ph + 0.14, s2.p[1]], size: [pw + 0.5, 0.12, 0.64], ry: s2.ry, key: TR.key, tint: TR.tint, under: true });
            }
            const s = spot(f, cx, cz, w, d, along, (o && o.off) || 0.07); return add(Object.assign({ s: 'quad', p: [s.p[0], y, s.p[1]], size: [pw, ph], ry: s.ry, key, tint, uv: key ? 'fit' : undefined }, o, { off: undefined }));
        };
        /* a canvas awning off a face: the high edge on the wall */
        a.awning = (f, cx, cz, w, d, along, y, len, deep, tint, o) => { if (city && typeof tint === 'number') tint = ((((tint >> 16 & 255) * 0.6 + 0x8a * 0.4) | 0) << 16) | ((((tint >> 8 & 255) * 0.6 + 0x80 * 0.4) | 0) << 8) | (((tint & 255) * 0.6 + 0x78 * 0.4) | 0);   // DETROIT: sun-faded canvas
            const s = spot(f, cx, cz, w, d, along, deep / 2); return add(Object.assign({ s: 'roof', form: 'shed', p: [s.p[0], y, s.p[1]], size: [len, 0.75, deep], ry: s.ry, key: K.plaster, tint, ds: true, under: true }, o)); };
        /* a parapet round a flat roof */
        a.parapet = (cx, y, cz, w, d, h, key, tint) => { const t = 0.3; a.box(cx, y, cz + d / 2 - t / 2, w, h, t, key, tint); a.box(cx, y, cz - d / 2 + t / 2, w, h, t, key, tint); a.box(cx - w / 2 + t / 2, y, cz, t, h, d - 2 * t, key, tint); return a.box(cx + w / 2 - t / 2, y, cz, t, h, d - 2 * t, key, tint); };
        /* the four walls of a walk-in building, the doorway cut where the texbuilding cuts it (data.js hqTexbDoor) */
        a.shell = (w, h, d, key, tint, door) => {
            a.box(0, 0, 0, w + 0.1, h, d + 0.1, key, tint, { faces: 'blr', top: false });
            return add({ s: 'quad', p: [0, 0, d / 2 + 0.05], size: [w + 0.1, h], key, tint, hole: door ? [door.lx, door.cw, 2.2] : undefined });
        };
        /* THE POLISH PASS, the dressing every building gets from its main block (the first part, a box on the ground): a base course in dark
           stone, two downpipes with their hoppers, and on a flat tiled roof a pair of vents and a roof unit */
        const dress = () => {
            const m = P[0]; if (!m || m.s !== 'box' || (m.p && m.p[1]) || !(m.size[1] >= 3) || m.ry) return;
            const x = m.p[0], z = m.p[2], w = m.size[0], d = m.size[2], fc = m.faces || 'fblr'; let h = m.size[1];
            const body = m.key, kind = (body === K.brick || body === K.brick2) ? 'brick' : body === K.stone ? 'stone' : (body === K.rib || body === K.board || body === K.metal || body === K.wood) ? 'shed' : 'plaster';
            const BASE = { brick: [{ key: K.stone, tint: 0xb4ac9c }, { key: 'urban:ConcreteStriped1c', tint: 0xc0bcb4 }], stone: [{ key: K.stone, tint: 0x8c867c }],
                shed: [{ key: 'urban:ConcreteStriped1c', tint: 0xb0aca4 }, { key: K.brick2, tint: 0xb89888 }], plaster: [{ key: K.brick2, tint: 0xc8a090 }, { key: 'urban:TileSubway3a', tint: 0xd8d4cc }, { key: K.stone, tint: 0xc4bcac }] }[kind];
            const bs = BASE[hsh % BASE.length];
            add({ s: 'box', p: [x, 0, z], size: [w + 0.03, 0.4, d + 0.03], key: bs.key, tint: bs.tint, faces: fc, top: false });                    // the base course, in its own sheet
            if (h >= 4.2 && kind !== 'shed') add({ s: 'box', p: [x, h - 0.62, z], size: [w + 0.14, 0.42, d + 0.14], key: kind === 'brick' ? 'urban:PlasterWallStucco2a' : 'urban:TileGeneric1a', tint: kind === 'brick' ? 0xe8dcc4 : TR.tint, faces: fc, top: false });   // the frieze under the eaves
            if (kind !== 'shed' && kind !== 'stone' && (hsh >> 3) % 3 !== 0 && fc === 'fblr') {                                                          // corner piers, the base's sheet run up the corners
                add({ s: 'box', p: [x - w / 2 + 0.2, 0.4, z + d / 2 - 0.2], size: [0.52, h - 0.4, 0.52], key: bs.key, tint: bs.tint, top: false, n: 2, step: [w - 0.4, 0, 0] });
                add({ s: 'box', p: [x - w / 2 + 0.2, 0.4, z - d / 2 + 0.2], size: [0.52, h - 0.4, 0.52], key: bs.key, tint: bs.tint, top: false, n: 2, step: [w - 0.4, 0, 0] });
            }
            /* the wall decals: a works building wears a warning sign by its doors; every other one a vent grille low on a side wall and a meter box */
            if (kind === 'shed') { if (fc.indexOf('f') >= 0) add({ s: 'quad', p: [x + w / 2 - 0.9, 1.5, z + d / 2 + 0.09], size: [0.6, 0.6], ry: 0, key: 'urban:' + ['SignCaution1a', 'SignDanger1b', 'SignHazard1a', 'SignProhibited1a', 'SignProtective1b'][hsh % 5], uv: 'fit' }); }
            else if (fc.indexOf('l') >= 0) {
                add({ s: 'quad', p: [x - w / 2 - 0.09, 0.55, z - d * 0.2], size: [0.8, 0.55], ry: 90, key: 'urban:MetalSubwayGrill1a', uv: 'fit' });
                add({ s: 'box', p: [x - w / 2 - 0.12, 1.0, z + d * 0.22], size: [0.2, 0.7, 0.5], key: K.metal, tint: 0x9aa0a6 });
            }
            /* DETROIT: "faded painted adverts on side walls": a brick building of two storeys or more wears an old trade's words between its floors */
            if (city && kind === 'brick' && h >= 5.5 && d >= 9 && (hsh >> 5) % 2 === 0) {
                const side = (fc.indexOf('l') >= 0 && (hsh >> 6) % 2) ? 'l' : fc.indexOf('r') >= 0 ? 'r' : fc.indexOf('l') >= 0 ? 'l' : null;
                if (side) { const words = ['COAL AND ICE', 'HARDWARE', 'DRY GOODS', 'FURNITURE', 'TOOL AND DIE', 'PAINTS', 'STORAGE', 'PIANOS'][(hsh >> 7) % 8], sh = 1.05, sw = Math.min(d - 1.5, sh * words.length * 0.62);
                    add({ s: 'quad', p: [x + (side === 'l' ? -1 : 1) * (w / 2 + 0.1), 3.0, z], size: [sw, sh], ry: side === 'l' ? 90 : 270, key: 'txt:' + words + '|#cdbf9f||' + (Math.round(sw / sh * 100) / 100), uv: 'fit', tint: 0xffffff, kind: 'over', det: false }); }
            }
            [[-1, 1, 'f', 'l'], [1, -1, 'b', 'r']].forEach(c => {
                if (fc.indexOf(c[2]) < 0 && fc.indexOf(c[3]) < 0) return;
                const px = x + c[0] * (w / 2 + 0.11), pz = z + c[1] * (d / 2 - 0.5);
                add({ s: 'cyl', p: [px, 0, pz], r: 0.07, h: h - 0.3, tint: 0x3a3e42, seg: 6, cap: false });
                add({ s: 'box', p: [px, h - 0.3, pz], size: [0.26, 0.26, 0.26], tint: 0x3a3e42 });
            });
            /* a flat roof nobody walks (the block draws its own top, nothing roofs it): two AC units with their fans, a pair of vents, a hatch */
            const roofed = P.some(q => (q.s === 'roof' || q.s === 'dome') && q.p[1] >= h - 0.6 && Math.abs(q.p[0] - x) < w / 2 && Math.abs(q.p[2] - z) < d / 2);
            if (m.top !== false && !roofed && w > 6 && d > 6) {
                const cap = P.find(q => q !== m && q.s === 'box' && Math.abs(q.p[1] - h) < 0.1 && q.size[0] >= w * 0.9 && q.size[2] >= d * 0.9 && q.top !== false);   // a cornice slab lying on the block
                const AC = 0xc8ccd0, DK = 0x4a4e52, ux = x + w * 0.2, uz = z + d * 0.16, big = w * d > 250; h += cap ? cap.size[1] : 0;
                add({ s: 'box', p: [ux, h + 0.12, uz], size: [1.7, 0.85, 1.15], key: K.metal, tint: AC, n: big ? 2 : 1, step: [0, 0, -2.0] });
                add({ s: 'box', p: [ux, h, uz], size: [1.9, 0.12, 1.3], tint: DK, n: big ? 2 : 1, step: [0, 0, -2.0] });
                add({ s: 'cyl', p: [ux, h + 0.97, uz], r: 0.42, h: 0.1, tint: DK, seg: 10, n: big ? 2 : 1, step: [0, 0, -2.0] });
                add({ s: 'box', p: [x - w * 0.24, h, z - d * 0.2], size: [0.7, 0.9, 0.7], key: K.metal, tint: 0xb4b8bc, n: 2, step: [1.7, 0, 0] });
                add({ s: 'box', p: [x - w * 0.24, h + 0.9, z - d * 0.2], size: [0.95, 0.1, 0.95], tint: DK, n: 2, step: [1.7, 0, 0] });
                add({ s: 'box', p: [x - w * 0.2, h, z + d * 0.26], size: [1.1, 0.35, 1.1], key: K.metal, tint: 0x8c9094 });
            }
        };
        a.done = () => { dress(); out.push({ k: 'arch', id: 'dc:' + id + '-arch', x: fr.x, z: fr.z, y: 0, rot: fr.rot, parts: P }); made.arch++; return a; };
        return a;
    };
    /* the doorway of a hollow texbuilding row, as data.js hqTexbDoor reads it */
    /* THE BEDROOMS (11-14): a walk-in's ground row of shop panes on its front, left and right of the real doorway (a pane never over the door) */
    const groundPanes = (a, W, D, dr) => [[-W / 2 + 0.3, dr.lx - dr.cw / 2 - 0.4], [dr.lx + dr.cw / 2 + 0.4, W / 2 - 0.3]].forEach(v => { const L = v[1] - v[0]; if (L < 3) return;
        a.wins('f', (v[0] + v[1]) / 2, 0, L, D, 0.45, { n: Math.max(1, Math.round(L / 6)), ww: 2.4, wh: 2.1, key: K.winS, margin: 0.3 }); });
    const doorOf = (row) => { const L = Math.max(2, row.w) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols; let col = Math.floor((cols - 1) / 2); if (row.door >= 1) col = Math.min(cols - 1, Math.round(row.door) - 1); return { lx: -L / 2 + (col + 0.5) * cw, cw }; };

    const GYM_FIST = null;   // the bronze fist's catalogue key, once the model is made (see the gym)
    /* ── the collision rows ── */
    /* the tool's row keeps the footprint, draws nothing: h = the eaves; a walk-in one is hollow with a swing leaf */
    const solid = (id, fr, h, o) => {
        const row = rowOf(id); o = o || {};
        Object.keys(row).forEach(k => { if (['k', 'id', 'seed'].indexOf(k) < 0) delete row[k]; });
        Object.assign(row, { x: fr.x, z: fr.z, w: r3(fr.W), d: r3(fr.D), rot: fr.rot, storeys: Math.max(1, Math.round(h / 3.5)), h: r3(h), skin: false });
        if (o.walkin) { Object.assign(row, { hollow: true, leaf: o.leaf || 'leaf_shabby_wood', keyIn: o.keyIn || K.stucco, floorIn: o.floorIn || 'wood_planks' }); if (o.leafDouble) row.leafDouble = true; if (o.door) row.door = o.door; made.walkin++; }
        mine.add(row); return row;
    };
    const roofWalk = (id) => { const row = rowOf(id); row.bld = Object.assign({}, row.bld, { skin: false }); mine.add(row); return row; };
    const drop = (id) => { const i = features.findIndex(f => f.id === 'dc:' + id); if (i >= 0) features.splice(i, 1); };
    /* an invisible block (a tower, a kiosk, a stall: something outside a texbuilding that must stop a unit) */
    const ghost = (fr, lx, lz, w, d, h) => { const a = fr.at(lx - w / 2, lz), b = fr.at(lx + w / 2, lz); const g = { k: 'wall', x0: a[0], z0: a[1], x1: b[0], z1: b[1], h: r3(h), t: r3(d), key: K.conc, ghost: true, rail: false }; out.push(g); return g; };
    const prop = (key, x, z, face, o) => { const p = Object.assign({ key, x: r3(x), z: r3(z) }, face != null ? { face } : {}, o); props.push(p); mine.add(p); made.props++; return p; };
    const propAt = (fr, key, lx, lz, face, o) => { const c = fr.at(lx, lz); return prop(key, c[0], c[1], face == null ? fr.face : face, o); };
    const claim = (rect) => claims.push(rect);
    /* a plot's own frame: front south, x east, z south, origin the plot's middle (for the things that stand in a yard) */
    const plotFrame = (px, py) => frame(-ctx.HALF + (px + 0.5) * PL, -ctx.HALF + (py + 0.5) * PL, 0, PL, PL);
    /* THE LEVELS (docs/disaster-city/levels.js): a plot's ground height in metres. The tool lifts every arch row onto its building's base by
       itself; a row it does not lift (the pack block's texbuilding, the canal's water) asks here. */
    const plotY = (px, py) => (ctx.LEVELS ? ctx.LEVELS.grid[py][px] * ctx.LEVELS.M : 0);
    const sq = n => (n - 6) * 3.5;   // a plot-local square LINE (0..12) in the plot frame

    /* DETROIT, THE MURALS ("big bright murals on blank gables"; drawn panels: flat colour shapes a hand's width off the wall, no sheet, no light).
       `face` = the wall of the box (cx, cz, w, d) it is painted on, mw x mh from y0 up; kind 0 = a sun over two hills, 1 = a skyline at sunset */
    const mural = (a, face, cx, cz, w, d, mw, mh, y0, kind) => {
        const n = face === 'l' ? [-1, 0] : face === 'r' ? [1, 0] : face === 'f' ? [0, 1] : [0, -1], t = [Math.abs(n[1]), Math.abs(n[0])];
        const ry = { f: 0, b: 180, l: 90, r: 270 }[face], tri = (face === 'l' || face === 'r') ? 0 : 90, ox = cx + n[0] * (w / 2 + 0.09), oz = cz + n[1] * (d / 2 + 0.09);
        const at = (u, layer) => [ox + t[0] * u + n[0] * 0.025 * layer, oz + t[1] * u + n[1] * 0.025 * layer];
        const rect = (u, v, rw, rh, tint, layer) => { const q = at(u, layer); a.quad(q[0], y0 + v, q[1], rw, rh, ry, null, tint, { det: false }); };
        const hill = (u, v, base, th, tint, layer) => { const q = at(u, layer); a.roof('gable', q[0], y0 + v, q[1], 0.06, th, base, null, tint, { ry: tri, keyEnd: null, tintEnd: tint, det: false, bare: true }); };
        const disc = (u, vc, r, tint, layer) => { for (let i = -3; i <= 3; i++) { const hw = Math.sqrt(Math.max(0, r * r - Math.pow(i * r / 3.5, 2))); rect(u, vc + (i - 0.5) * r / 3.5, hw * 2, r / 3.5 + 0.01, tint, layer); } };
        if (kind === 0) {
            rect(0, 0, mw, mh, 0x3f8f8c, 0); disc(mw * 0.08, mh * 0.66, mw * 0.17, 0xf2c21c, 1);
            hill(-mw * 0.14, mh * 0.06, mw * 0.68, mh * 0.44, 0xb5503c, 2); hill(mw * 0.24, mh * 0.06, mw * 0.5, mh * 0.3, 0xd8743c, 3); rect(0, 0, mw, mh * 0.07, 0x2c4a4a, 4);
        } else {
            [0x7c4a80, 0xc85870, 0xe87850, 0xf0a040].forEach((c, i) => rect(0, mh * (1 - (i + 1) / 4), mw, mh / 4 + 0.01, c, 0));
            disc(-mw * 0.18, mh * 0.42, mw * 0.13, 0xffe9a8, 1);
            [0.5, 0.78, 0.36, 0.62, 0.9, 0.44, 0.7].forEach((hh, i) => rect(-mw / 2 + mw * (i + 0.5) / 7, 0, mw / 7 - 0.12, mh * 0.5 * hh, i % 2 ? 0x1c2440 : 0x283458, 2));
        }
    };

    /* ════════ P00-00 THE CHURCH (landmark): stone nave, slate gable, aisles + buttresses, apse under a half dome, bell tower ════════ */
    (() => {
        const old = rowOf('P00-00-B1'), lot = frame(old.x, old.z, 270, 24.5, 28);       // the plan's east door is the front now (the nave runs back from it)
        const fr = lot.sub(3, 2, 18.5, 20), row = solid('P00-00-B1', fr, 6.5, { walkin: true, leaf: 'leaf_shabby_wood', leafDouble: true, keyIn: K.stucco, floorIn: 'wood_planks' });
        const a = arch(fr, 'P00-00-B1'), ST = 0xb86452, SL = 0x4a4852, CU = 0x6fb09c, dr = doorOf(row), TH = 27;   // DETROIT: brick gothic (was pale stone), the bell tower 8 m taller
        a.shell(18.5, 6.5, 20, K.brick, ST, dr);
        a.roof('shed', -7.65, 6.5, 0, 20, 1.8, 3.2, K.rib, SL, { ry: 90, keyEnd: K.brick, tintEnd: ST, over: 0.3 });   // the aisles' roofs
        a.roof('shed', 7.65, 6.5, 0, 20, 1.8, 3.2, K.rib, SL, { ry: 270, keyEnd: K.brick, tintEnd: ST, over: 0.3 });
        a.box(0, 6.5, 0, 12.1, 4.2, 20, K.brick, ST, { top: false });                                                  // the clerestory
        a.roof('gable', 0, 10.7, 0, 20, 6.6, 12.1, K.rib, SL, { ry: 90, keyEnd: K.brick, tintEnd: ST, over: 0.5, bare: true });   // the nave's roof
        a.wins('lr', 0, 0, 12.1, 20, 7.6, { n: 5, ww: 1.1, wh: 2.2, key: K.winT, tint: 0xc9a8ff, glow: 0.35 });
        a.wins('lr', 0, 0, 18.5, 20, 1.3, { n: 5, ww: 1.1, wh: 3.4, key: K.winT, tint: 0xc9a8ff, glow: 0.25, off: 0.12 });
        a.box(-9.75, 0, -8, 0.9, 6.2, 0.8, K.stone, 0xcfc4aa, { n: 5, step: [0, 0, 4] });                              // the buttresses
        a.box(9.75, 0, -8, 0.9, 6.2, 0.8, K.stone, 0xcfc4aa, { n: 5, step: [0, 0, 4] });
        a.quad(0, 7.4, 10.08, 3.2, 3.2, 0, K.winS, 0xff9ad0, { glow: 0.5, uv: 'fit' });                                // the rose window
        a.cyl(0, 0, -10, 6, 7, K.brick, ST, { arc: 180, a0: 180, cap: false, seg: 20 });                               // the apse
        a.dome(0, 7, -10, 6.2, 4.2, K.plaster, CU, { arc: 180, a0: 180, ds: true, seg: 20 });
        a.wins('b', 0, -13, 6, 6, 1.6, { n: 1, ww: 1.2, wh: 3.4, key: K.winT, tint: 0xc9a8ff, glow: 0.25, off: 3.05 });
        a.box(-12.25, 0, 7, 6, TH, 6, K.brick, ST); a.box(-12.25, 9, 7, 6.3, 0.4, 6.3, K.stone, 0xd8cdb8, { n: 2, step: [0, 9, 0] });                                                                    // the bell tower
        a.box(-12.25, TH, 7, 6.8, 0.6, 6.8, K.stone, 0xd8cdb8, { under: true });
        a.wins('fblr', -12.25, 7, 6, 6, TH - 5.4, { n: 1, ww: 2.2, wh: 3.8, key: null, tint: 0x15171c });                  // the belfry's openings
        a.roof('pyramid', -12.25, TH + 0.6, 7, 6.8, 11, 6.8, K.rib, SL);
        a.box(-12.25, TH + 11.4, 7, 0.14, 2.2, 0.14, null, 0xd8c9a0); a.box(-12.25, TH + 12.6, 7, 1.2, 0.14, 0.14, null, 0xd8c9a0);   // the cross
        a.box(dr.lx, 0, 11.4, 5, 0.3, 2.6, K.stone, 0xcfc4aa);                                                          // the step
        a.done();
        ghost(fr, -12.25, 7, 6, 6, TH); ghost(fr, 0, -11.5, 12, 3.5, 7);
    })();

    /* ════════ P01-00 TOWNHOUSE COURT ════════ */
    (() => {   // B1 the townhouses (roof walk): three brick houses, bays, stoops, a cornice
        const fr = frameOf('P01-00-B1'); roofWalk('P01-00-B1');
        const a = arch(fr, 'P01-00-B1'), W = fr.W, D = fr.D, bw = W / 3, tints = [0xd98a70, 0xf0a878, 0xb88474];
        for (let i = 0; i < 3; i++) {
            const cx = -W / 2 + bw * (i + 0.5);
            a.box(cx, 0, 0, bw, ROOF_H, D + 0.1, K.brick, tints[i], { top: false, faces: i === 0 ? 'fbl' : i === 2 ? 'fbr' : 'fb' });
            a.box(cx - bw * 0.14, 0, D / 2 + 0.5, bw * 0.5, ROOF_H - 0.5, 1.0, K.brick, tints[i]);                      // the bay
            a.wins('f', cx - bw * 0.14, D / 2 + 0.5, bw * 0.5, 1.0, 1.0, { n: 1, ww: 1.5, wh: 1.7 }); a.wins('f', cx - bw * 0.14, D / 2 + 0.5, bw * 0.5, 1.0, 4.3, { n: 1, ww: 1.5, wh: 1.7 });
            a.box(cx + bw * 0.32, 0, D / 2 + 0.8, 1.5, 0.6, 1.6, K.stone, 0xd8d0c0);                                    // the stoop
            a.panel('f', cx + bw * 0.32, 0, 0, D, 0, 0.6, 1.1, 2.2, K.doorW, [0xa8d0b8, 0xe8c890, 0xb8c8e8][i]);
            a.wins('f', cx + bw * 0.32, 0, 1.2, D, 4.3, { n: 1, ww: 1.0, wh: 1.7 });
        }
        a.floors('b', 0, 0, W, D, 2, { n: 6 });
        a.box(0, ROOF_H - 0.5, D / 2 + 0.2, W + 0.5, 0.5, 0.6, K.plaster, 0xf4ecd8, { under: true });                   // the cornice
        a.parapet(0, ROOF_H, 0, W, D, 0.9, K.brick, 0xc89078);
        a.done();
    })();
    (() => {   // B2 the bakery: cream stucco, a red gable, a brick chimney, striped awnings
        const fr = frameOf('P01-00-B2'); solid('P01-00-B2', fr, 4.2, { walkin: true, leaf: 'leaf_shabby_wood', keyIn: K.stucco, floorIn: K.tile });
        const a = arch(fr, 'P01-00-B2'), W = fr.W, D = fr.D, CR = 0xfff0c8, RD = 0xe07050, dr = doorOf(rowOf('P01-00-B2'));
        a.shell(W, 4.2, D, K.stucco, CR, dr);
        a.box(0, 4.2, -D * 0.18, W, 2.6, D * 0.64, K.stucco, CR, { top: false });
        a.roof('gable', 0, 6.8, -D * 0.18, D * 0.64, 2.8, W, K.rib, RD, { ry: 90, keyEnd: K.stucco, tintEnd: CR, over: 0.5 });
        a.roof('shed', 0, 4.2, D * 0.32, W, 1.3, D * 0.36, K.rib, RD, { keyEnd: K.stucco, tintEnd: CR, over: 0.3 });   // the shop's lean-to
        a.wins('f', dr.lx > 0 ? -W / 4 : W / 4, 0, W / 2, D, 0.7, { n: 1, ww: 3.4, wh: 2.2, key: K.winS });
        a.wins('r', 0, 0, W, D, 0.9, { n: 4, ww: 2.2, wh: 1.9, key: K.winS }); a.wins('lr', 0, -D * 0.18, W, D * 0.64, 4.6, { n: 3 });
        a.awning('f', 0, 0, W, D, 0, 3.4, W - 1, 2.0, 0xf05048); a.awning('r', 0, 0, W, D, 0, 3.3, D - 2, 1.5, 0xfff4e0);
        a.panel('f', 0, 0, W, D, 0, 3.5, W * 0.6, 0.7, null, 0xf8c840, { glow: 0.5, off: 0.1 });
        a.box(-W / 2 + 1.6, 4.2, -D / 2 + 2, 1.3, 6.2, 1.3, K.brick, 0xd98a70);                                        // the oven's chimney
        a.done();
    })();
    (() => {   // B3 the bike workshop (roof walk): blue-grey ribbed metal, two roll-up doors, a water tank on the roof
        const fr = frameOf('P01-00-B3'); roofWalk('P01-00-B3');
        const a = arch(fr, 'P01-00-B3'), W = fr.W, D = fr.D, BL = 0xb4d8e8;
        a.box(0, 0, 0, W + 0.1, ROOF_H, D + 0.1, K.rib, BL, { top: false });
        a.wins('f', 0, 0, W, D, 0, { n: 2, ww: W * 0.34, wh: 3.4, key: K.metal, tint: 0xe8ecf0, margin: 1 });
        a.panel('f', 0, 0, W, D, 0, 4.1, W * 0.7, 1.2, null, 0xf08a2c, { glow: 0.45 });
        a.wins('f', 0, 0, W, D, 5.7, { n: 6, ww: 1.8, wh: 0.9, key: K.winF }); a.wins('lr', 0, 0, W, D, 4.6, { n: 3, key: K.winF, ww: 1.8, wh: 1.4 });  a.wins('b', 0, 0, W, D, 4.6, { n: 5, key: K.winF, ww: 1.8, wh: 1.4 }); a.wins('b', 0, 0, W, D, 1.2, { n: 5, key: K.winF, ww: 1.8, wh: 1.4 });
        a.parapet(0, ROOF_H, 0, W, D, 0.6, K.rib, 0x6f8c98);
        a.cyl(W / 2 - 2.6, ROOF_H + 1.6, -D / 2 + 2.6, 1.5, 2.6, K.wood, 0xd0a070, { seg: 12 }); a.cyl(W / 2 - 2.6, ROOF_H + 4.2, -D / 2 + 2.6, 1.7, 1.2, K.rib, 0x707478, { r2: 0, seg: 12 });
        a.box(W / 2 - 2.6, ROOF_H, -D / 2 + 2.6, 2.4, 1.6, 2.4, null, 0x3a3c40, { top: false });
        a.done();
    })();

    /* ════════ P02-00 LAUNDRY TERRACES (roof walk): a stepped cream block, washing on lines across its roofs ════════ */
    (() => {
        const fr = frameOf('P02-00-B1'); roofWalk('P02-00-B1');
        const a = arch(fr, 'P02-00-B1'), W = fr.W, D = fr.D, CR = 0xf2e2b8, TL = 0x9fd0c6;
        a.box(0, 0, 0, W + 0.1, ROOF_H, D + 0.1, K.stucco, CR, { top: false });
        a.box(0, 3.4, 0, W + 0.3, 0.3, D + 0.3, K.plaster, TL, { top: false });                                        // the string course
        a.floors('fblr', 0, 0, W, D, 2, { n: 7 });
        a.wins('f', 0, 0, W, D, 0.5, { n: 4, ww: 4.2, wh: 2.4, key: K.winS, margin: 3 });                              // the wash house's shop windows
        a.awning('f', 0, 0, W, D, 0, 3.3, W - 4, 1.8, 0x7fc8d8); a.panel('f', 0, 0, W, D, 0, 3.7, W * 0.5, 1.0, null, 0xf0a030, { glow: 0.5, off: 0.12 });
        a.parapet(0, ROOF_H, 0, W, D, 0.8, K.plaster, TL);
        a.box(W / 2 - 4.5, ROOF_H, -D / 2 + 5.5, 8, 3.2, 10, K.stucco, 0xfff2d4, { top: false });                       // the drying loft on the roof
        a.roof('shed', W / 2 - 4.5, ROOF_H + 3.2, -D / 2 + 5.5, 10, 1.0, 8, K.rib, TL, { ry: 270, over: 0.4, keyEnd: K.stucco, tintEnd: 0xfff2d4 });
        a.wins('l', W / 2 - 4.5, -D / 2 + 5.5, 8, 10, ROOF_H + 1.0, { n: 3 });
        for (let i = 0; i < 4; i++) {   // the lines: two posts, a wire, the washing
            const x = -W / 2 + 2.5 + i * 4.2;
            a.box(x, ROOF_H, 1, 0.12, 2.2, 0.12, null, 0xe8e8e8, { n: 2, step: [0, 0, 11] });
            a.box(x, ROOF_H + 2.1, 6.5, 0.05, 0.05, 11, null, 0xf4f4f4);
            a.box(x, ROOF_H + 1.0, 2.4, 0.06, 1.1, 1.4, null, [0xf4ecd8, 0xe87868, 0x78b0d8, 0xf4d870][i], { n: 4, step: [0, 0, 2.5], top: false });
        }
        a.done();
    })();

    /* ════════ P03-00 THE BOXING GYM + a row house ════════ */
    (() => {   // B1 the gym: a red brick hall under a barrel vault, end piers, a painted sign band
        const fr = frameOf('P03-00-B1'), row = solid('P03-00-B1', fr, 6.5, { walkin: true, leaf: 'leaf_exit', leafDouble: true, keyIn: K.brick, floorIn: 'wood_planks', door: rowOf('P03-00-B1').door });
        const a = arch(fr, 'P03-00-B1'), W = fr.W, D = fr.D, BR = 0xd87060, dr = doorOf(row);
        a.shell(W, 6.5, D, K.brick, BR, dr);
        a.roof('barrel', 0, 6.5, 0, D, 4.2, W, K.rib, 0xc8d0d8, { ry: 90, keyEnd: K.brick, tintEnd: BR, seg: 12, over: 0.2 });
        a.box(-W / 2 + 0.8, 0, D / 2 + 0.25, 1.0, 9.2, 0.6, K.brick, 0xa85848, { n: 2, step: [W - 1.6, 0, 0] });        // the front's two piers (THE ROAD AUDIT: 0.5 m in from the corners; the east one stood past the wall line, in the gym lane)
        a.panel('f', 0, 0, W, D, 0, 3.4, W * 0.8, 2.0, null, 0xfff0d0, { glow: 0.35 });
        a.wins('f', dr.lx > 0 ? -W * 0.2 : W * 0.2, 0, W * 0.6, D, 0.8, { n: 3, ww: 2.0, wh: 2.0, key: K.winF });
        a.quad(0, 7.0, D / 2 + 0.08, 4.2, 2.4, 0, K.winF, 0xffe890, { glow: 0.5, uv: 'fit' });                          // the lit lunette
        a.wins('lr', 0, 0, W, D, 4.0, { n: 5, ww: 1.8, wh: 1.4, key: K.winF });
        /* DETROIT: the steel frame over the door that carries the giant bronze fist (the fist = a new Meshy model, hung after mondo's OK on its
           concept: `GYM_FIST`), tight to the wall so the door's square stays clear; the trade's word on the sign band */
        { const IR = 0x30343a, fx = dr.lx, hwF = W * 0.25 + 0.7;
            a.box(-hwF, 0, D / 2 + 0.45, 0.36, 12.6, 0.36, K.metal, IR, { n: 2, step: [hwF * 2, 0, 0], det: false });
            a.box(-hwF, 12.25, D / 2 + 1.15, 0.3, 0.35, 1.75, K.metal, IR, { n: 2, step: [hwF * 2, 0, 0], det: false });
            a.box(0, 12.25, D / 2 + 1.85, hwF * 2 + 0.4, 0.4, 0.4, K.metal, IR, { det: false });
            a.box(0, 9.4, D / 2 + 0.45, hwF * 2, 0.2, 0.2, K.metal, IR, { det: false });
            if (GYM_FIST) { a.box(fx - 0.5, 10.75, D / 2 + 1.85, 0.07, 1.5, 0.07, null, 0x80848a, { n: 2, step: [1.0, 0, 0], det: false }); propAt(fr, GYM_FIST, fx, D / 2 + 1.85, fr.face, { y: 7.4 }); }
            a.panel('f', 0, 0, W, D, 0, 3.7, W * 0.5, 1.4, 'txt:BOXING|#f0c040|#1c1c22|' + (Math.round(W * 0.5 / 1.4 * 100) / 100), 0xffffff, { off: 0.12, det: false });
        }
        a.done();
    })();
    (() => {   // B2 the row house: tan clapboard, a brown gable to the street, a porch
        if (ctx.gone && ctx.gone['P03-00-B2']) return;   // THE ROADS JOIN AGAIN (mondo 11-15): taken out, the west avenue runs where it stood (move.js `gone`)
        const fr = frameOf('P03-00-B2'), row = solid('P03-00-B2', fr, 6.4, { walkin: true, leaf: 'leaf_shabby_wood', keyIn: K.plaster, floorIn: 'wood_planks' });   // THE BEDROOMS (11-14): a walk-in home
        const a = arch(fr, 'P03-00-B2'), W = fr.W, D = fr.D, TN = 0xf0d8a8, BN = 0x8c7468, dr = doorOf(row);
        a.shell(W, 6.4, D, K.board, TN, dr);
        a.roof('gable', 0, 6.4, 0, D, 3.6, W, K.rib, BN, { ry: 90, keyEnd: K.board, tintEnd: TN, over: 0.5 });
        a.floors('blr', 0, 0, W, D, 2, { pitch: 3.6 }); a.wins('f', 0, 0, W, D, 4.2, { pitch: 3.6 }); a.quad(0, 7.0, D / 2 + 0.08, 1.2, 1.4, 0, K.winR, null, { uv: 'fit' });
        groundPanes(a, W, D, dr);                                                                                            // the front's ground panes, either side of the real door
        a.box(0, 0, D / 2 + 1.1, W - 1, 0.12, 2.2, K.wood, 0xc8b090); a.roof('shed', 0, 2.9, D / 2 + 1.2, W - 0.6, 0.6, 2.4, K.rib, BN, { under: true, ds: true });   // the porch deck a step high (walked)
        a.box(-W / 2 + 0.9, 0.12, D / 2 + 2.0, 0.22, 2.78, 0.22, null, 0xf8f0e0, { n: 2, step: [W - 1.8, 0, 0] });
        a.done();
    })();

    /* ════════ P00-01 THE COMMUNITY KITCHEN + apartment row A ════════ */
    (() => {   // B1 the kitchen: a long cream hall, one green roof slope, a yellow canopy on posts, two steel vents
        const fr = frameOf('P00-01-B1'), row = solid('P00-01-B1', fr, 4.6, { walkin: true, leaf: 'leaf_exit', leafDouble: true, keyIn: K.stucco, floorIn: K.tile, door: rowOf('P00-01-B1').door });
        const a = arch(fr, 'P00-01-B1'), W = fr.W, D = fr.D, CR = 0xfff0d0, GN = 0x60b89c, dr = doorOf(row);
        a.shell(W, 4.6, D, K.stucco, CR, dr);
        a.roof('shed', 0, 4.6, 0, W, 2.4, D, K.rib, GN, { keyEnd: K.stucco, tintEnd: CR, over: 0.5 });
        a.roof('shed', 0, 3.0, D / 2 + 1.9, W - 3, 0.5, 3.8, K.plaster, 0xf8c040, { under: true, ds: true });            // the serving canopy
        a.box(-W / 2 + 2, 0, D / 2 + 3.6, 0.22, 3.0, 0.22, K.wood, 0xa07850, { n: 6, step: [(W - 4) / 5, 0, 0] });
        a.wins('f', 0, 0, W, D, 1.1, { n: 7, ww: 2.0, wh: 1.5, key: K.winS }); a.wins('b', 0, 0, W, D, 1.4, { n: 6 });
        a.panel('f', -W * 0.3, 0, W, D, 0, 3.4, 5, 0.8, null, 0xfff8e8, { glow: 0.4, off: 0.1 });
        a.cyl(-W * 0.3, 5.4, -D * 0.2, 0.55, 3.4, K.metal, 0xdde2e6, { seg: 10, n: 2, step: [5, 0, 0] }); a.cyl(-W * 0.3, 8.8, -D * 0.2, 0.9, 0.6, K.metal, 0xb0b6ba, { r2: 0.2, seg: 10, n: 2, step: [5, 0, 0] });
        a.done();
    })();
    const apartment = (id, tint, roofTint, form) => {   // the repeating one: three storeys, balconies / bays to the front
        const fr = frameOf(id), row = solid(id, fr, 9.6, { walkin: true, leaf: 'leaf_shabby_wood', keyIn: K.plaster, floorIn: 'wood_planks', door: form === 'gables' ? undefined : 10 });   // THE BEDROOMS (11-14): walk-ins; the hip one's door between two stair bays
        const a = arch(fr, id), W = fr.W, D = fr.D, dr = doorOf(row);
        a.shell(W, 9.6, D, form === 'gables' ? K.brick : K.plaster, tint, dr);
        if (form === 'gables') {
            for (let i = 0; i < 3; i++) a.roof('gable', -W / 3 + i * W / 3, 9.6, 0, D, 2.8, W / 3, K.rib, roofTint, { ry: 90, keyEnd: K.brick, tintEnd: tint, over: 0.3 });
            a.box(0, 3.9, D / 2 + 0.65, W - 3, 0.15, 1.3, null, 0x34363a, { n: 2, step: [0, 3.2, 0], under: true });      // the balconies
            a.box(0, 3.9, D / 2 + 1.27, W - 3, 1.0, 0.06, K.metal, 0x34363a, { n: 2, step: [0, 3.2, 0], kind: 'wall', ds: true });
        } else {
            a.roof('hip', 0, 9.6, 0, W, 2.8, D, K.rib, roofTint, { over: 0.5 });
            a.box(-W / 3, 0, D / 2 + 0.7, 4.5, 9.9, 1.4, K.plaster, 0xd4e6ec, { n: 3, step: [W / 3, 0, 0] });               // the stair bays
            a.wins('f', 0, D / 2 + 0.7, W, 1.4, 0, { n: 3, ww: 1.2, wh: 2.2, key: K.doorP, tint: 0xd8b890 });
        }
        a.floors('b', 0, 0, W, D, 3, { n: 8 }); a.floors('lr', 0, 0, W, D, 3, { n: 3 }); [4.2, 7.4].forEach(y => a.wins('f', 0, 0, W, D, y, { n: 8 }));
        groundPanes(a, W, D, dr);
        a.done();
    };
    apartment('P00-01-B2', 0xe8a888, 0x786a66, 'gables');
    apartment('P00-02-B2', 0xb8d0d8, 0x6a6470, 'hip');

    /* ════════ P01-01 THE CORNER SHOPS (roof walk): a Buildings-pack shop block at its own size on the corner, a low arcade of four shops round it ════════ */
    (() => {
        const fr = frameOf('P01-01-B1'); roofWalk('P01-01-B1');
        const W = fr.W, D = fr.D, PB = { key: 'pack_bld_09', w: 16.89, d: 13.86 };
        /* the pack block: the front's left corner (as the row's frame runs), a texbuilding row at 1.0 of its true width */
        const blk = fr.sub(-W / 2 + PB.w / 2, D / 2 - PB.d / 2, PB.w, PB.d);
        const prow = { k: 'texbuilding', id: 'dc:P01-01-B1-shop', x: blk.x, z: blk.z, y: plotY(1, 1), w: PB.w, d: PB.d, rot: fr.rot, storeys: 3, seed: 9100, key: PB.key }; out.push(prow);
        const a = arch(fr, 'P01-01-B1'), CR = 0xf0e2c0, SG = 0x9cc4b8;
        const rx = -W / 2 + PB.w, rw = W - PB.w;                      // the wing beside the block
        a.box(rx + rw / 2, 0, 0, rw + 0.05, ROOF_H, D + 0.1, K.stucco, CR, { top: false, faces: 'fbr' });
        a.box(-W / 2 + PB.w / 2, 0, -PB.d / 2, PB.w, ROOF_H, D - PB.d + 0.1, K.stucco, 0xe6d4a8, { top: false, faces: 'bl' });   // the wing behind it
        a.parapet(rx + rw / 2, ROOF_H, 0, rw, D, 0.8, K.plaster, SG);
        const shops = [0xf05048, 0x48b080, 0xf0b840, 0x5890e0], sl = D / 4;
        shops.forEach((c, i) => {   // four shops down the side street: a window, a door, a sign, an awning each
            const along = -D / 2 + sl * (i + 0.5);
            a.wins('r', rx + rw / 2, along, rw, sl, 0.5, { n: 1, ww: sl * 0.5, wh: 2.2, key: K.winS, margin: 0.4 });
            a.panel('r', rx + rw / 2, 0, rw, D, along + sl * 0.34, 0, 1.1, 2.2, K.doorS, 0xffffff);
            a.panel('r', rx + rw / 2, 0, rw, D, along, 3.6, sl * 0.86, 0.9, null, c, { glow: 0.45 });
            a.awning('r', rx + rw / 2, 0, rw, D, along, 3.4, sl * 0.86, 2.2, c);
        });
        a.box(W / 2 + 2.3, 0, -D / 2 + 0.5, 0.2, 2.7, 0.2, null, 0x3a3c40, { n: 5, step: [0, 0, (D - 1) / 4] });        // the arcade's posts
        a.wins('f', rx + rw / 2, 0, rw, D, 0.5, { n: 2, ww: 3.4, wh: 2.2, key: K.winS }); a.wins('fbr', rx + rw / 2, 0, rw, D, 4.4, { pitch: 3.2 });
        a.wins('bl', -W / 2 + PB.w / 2, -PB.d / 2, PB.w, D - PB.d, 1.0, { pitch: 3.4 }); a.wins('bl', -W / 2 + PB.w / 2, -PB.d / 2, PB.w, D - PB.d, 4.4, { pitch: 3.4 });
        a.roof('barrel', rx + rw / 2, ROOF_H, D / 2 - 0.3, 0.5, 2.2, 6, K.plaster, SG, { ry: 90, seg: 10 });            // the arcade's arched gable
        a.done();
    })();

    /* ════════ P02-01 THE TENEMENT STAIR + walk-up flats ════════ */
    (() => {   // B1 the tenement: five dark-brick storeys, the zig-zag fire stair up its front, a water tower
        const fr = frameOf('P02-01-B1'), row = solid('P02-01-B1', fr, 16, { walkin: true, leaf: 'leaf_shabby_wood', keyIn: K.plaster, floorIn: 'wood_planks', door: 3 });   // THE BEDROOMS (11-14): a walk-in, the door where the painted one was
        const a = arch(fr, 'P02-01-B1'), W = fr.W, D = fr.D, BR = 0xc07860, ST = 0xf0e4c8, IR = 0x2a2c30, per = 3.1, dr = doorOf(row);
        a.shell(W, 16, D, K.brick, BR, dr);
        a.box(0, 16, 0, W + 0.7, 0.6, D + 0.7, K.plaster, ST, { under: true }); a.box(0, 3.5, 0, W + 0.4, 0.35, D + 0.4, K.plaster, ST, { top: false });
        a.floors('b', 0, 0, W, D, 5, { n: 9, per, y0: 0.9 }); a.floors('lr', 0, 0, W, D, 5, { n: 4, per, y0: 0.9 }); [1, 2, 3, 4].forEach(k => a.wins('f', 0, 0, W, D, 0.9 + k * per, { n: 9 }));
        groundPanes(a, W, D, dr);
        for (let k = 0; k < 4; k++) {   // a landing a floor, a stair between them, turn and turn about
            const y = 3.6 + k * per, sx = (k % 2 ? 1 : -1) * 4;
            a.box(0, y, D / 2 + 0.75, 16, 0.12, 1.5, K.metal, IR, { under: true }); a.box(0, y, D / 2 + 1.47, 16, 1.0, 0.06, K.metal, IR, { ds: true });
            a.box(sx, y - per, D / 2 + 0.9, 0.9, 0.1, 0.5, K.metal, IR, { n: 8, step: [-sx / 8 * 1.6, per / 8, 0], under: true });
        }
        a.box(W * 0.2, 16.6, -1, 0.2, 2.2, 0.2, null, IR, { n: 2, step: [2.6, 0, 0] }); a.box(W * 0.2, 16.6, 1.6, 0.2, 2.2, 0.2, null, IR, { n: 2, step: [2.6, 0, 0] });
        a.cyl(W * 0.2 + 1.3, 18.8, 0.3, 2.0, 3.0, K.wood, 0xc09868, { seg: 14 }); a.cyl(W * 0.2 + 1.3, 21.8, 0.3, 2.2, 1.6, K.rib, 0x5c5e62, { r2: 0, seg: 14 });
        a.box(-W * 0.25, 16.6, 0, 4, 2.6, 4, K.brick, BR, { keyTop: K.conc });                                         // the stair head
        a.done();
    })();
    (() => {   // B2 the walk-up flats (roof walk): ochre plaster, a roof garden under a pergola
        const fr = frameOf('P02-01-B2'); roofWalk('P02-01-B2');
        const a = arch(fr, 'P02-01-B2'), W = fr.W, D = fr.D, OC = 0xf0c880;
        a.box(0, 0, 0, W + 0.1, ROOF_H, D + 0.1, K.plaster, OC, { top: false });
        a.floors('fbr', 0, 0, W, D, 2, { n: 5 }); a.panel('f', 0, 0, W, D, -W * 0.3, 0, 1.2, 2.2, K.doorW, 0xc8a070);
        mural(a, 'l', 0, 0, W, D, Math.min(D - 1.2, 12), ROOF_H - 1.2, 0.7, 1);                                          // DETROIT: its blank west wall is a mural
        a.box(0, 3.45, 0, W + 0.3, 0.25, D + 0.3, K.plaster, 0xb88848, { top: false });
        a.parapet(0, ROOF_H, 0, W, D, 0.9, K.plaster, 0xc09050);
        a.box(-W / 2 + 2.5, ROOF_H, -D / 2 + 2, 2.6, 0.6, 1.2, 'leaves_3', 0xffffff, { n: 3, step: [4, 0, 0] });        // the planters
        a.box(W / 2 - 5.5, ROOF_H, D / 2 - 5.5, 0.16, 2.5, 0.16, K.wood, 0xa07850, { n: 2, step: [4.4, 0, 0] }); a.box(W / 2 - 5.5, ROOF_H, D / 2 - 1.5, 0.16, 2.5, 0.16, K.wood, 0xa07850, { n: 2, step: [4.4, 0, 0] });
        a.box(W / 2 - 5.7, ROOF_H + 2.5, D / 2 - 3.5, 0.3, 0.14, 4.8, K.wood, 0xa07850, { n: 6, step: [0.96, 0, 0] });
        a.done();
    })();

    /* ════════ P03-01 THE DOJO: a long timber hall, white panels between dark posts, a sweeping tiled roof, a red gate ════════ */
    (() => {
        const fr = frameOf('P03-01-B1'), row = solid('P03-01-B1', fr, 4.6, { walkin: true, leaf: 'leaf_shabby_wood', leafDouble: true, keyIn: K.plaster, floorIn: 'wood_planks' });
        const a = arch(fr, 'P03-01-B1'), W = fr.W, D = fr.D, WH = 0xfff8ec, DK = 0x5a4034, TL = 0x4c6460, RD = 0xe04838, dr = doorOf(row);
        a.shell(W, 4.6, D, K.plaster, WH, dr);
        a.box(-W / 2, 0, D / 2 + 0.12, 0.3, 4.6, 0.2, K.wood, DK, { n: 10, step: [W / 9, 0, 0] }); a.box(-W / 2, 0, -D / 2 - 0.12, 0.3, 4.6, 0.2, K.wood, DK, { n: 10, step: [W / 9, 0, 0] });
        a.box(0, 0, D / 2 + 1.2, W + 2, 0.5, 2.4, K.wood, 0x9c7c5c);                                                    // the veranda
        a.box(-W / 2 + 0.6, 0.5, D / 2 + 2.1, 0.24, 3.6, 0.24, K.wood, RD, { n: 9, step: [(W - 1.2) / 8, 0, 0] });
        a.roof('hip', 0, 4.4, 0.6, W + 1.6, 1.7, D + 3.6, K.rib, TL, { over: 1.3, ds: true });                          // the skirt roof, deep eaves
        a.box(0, 6.0, 0, W - 7, 0.9, D - 4.5, K.plaster, WH, { top: false });
        a.roof('gable', 0, 6.9, 0, W - 7, 2.9, D - 4.5, K.rib, TL, { keyEnd: K.plaster, tintEnd: WH, over: 0.7 });
        a.box(0, 9.7, 0, W - 5.4, 0.35, 0.7, K.plaster, 0xe8c860);                                                      // the ridge
        a.wins('f', 0, 0, W, D, 1.2, { n: 8, ww: 2.2, wh: 2.2, key: K.winS, tint: 0xfff4d8, margin: 1 });
        /* the gate before the door: two posts, a lintel, a tie under it. ON THE PAVEMENT (THE ROAD AUDIT, mondo 11-15: at D / 2 + 5.4 it stood 1.9 m out in the avenue) */
        a.box(dr.lx - 2.6, 0, D / 2 + 2.6, 0.45, 5.0, 0.45, K.plaster, RD, { n: 2, step: [5.2, 0, 0] });
        a.box(dr.lx, 5.0, D / 2 + 2.6, 7.4, 0.5, 0.8, K.plaster, RD, { under: true }); a.box(dr.lx, 4.0, D / 2 + 2.6, 6.0, 0.35, 0.5, K.plaster, RD, { under: true });
        a.done();
    })();

    /* ════════ P00-02 THE BUS DEPOT: a white ticket office, a blue band, a curved canopy over the stands ════════ */
    (() => {
        const lot = frameOf('P00-02-B1'), W = lot.W, D = lot.D, ow = 9;
        const fr = lot.sub(-W / 2 + ow / 2, 0, ow, D); solid('P00-02-B1', fr, 4.2);
        const a = arch(lot, 'P00-02-B1'), WH = 0xf4f6f8, BL = 0x4c98e0, ox = -W / 2 + ow / 2, cw = W - ow - 1, cx = ox + ow / 2 + 0.5 + cw / 2;
        a.box(ox, 0, 0, ow + 0.1, 4.2, D + 0.1, K.tile, WH, { keyTop: K.conc }); a.box(ox, 4.2, 0, ow + 0.7, 0.4, D + 0.7, K.plaster, BL, { under: true });
        a.wins('f', ox, 0, ow, D, 1.0, { n: 2, ww: 2.6, wh: 2.0, key: K.winS }); a.wins('r', ox, 0, ow, D, 1.0, { n: 3, ww: 2.2, wh: 1.6, key: K.winS });
        a.panel('f', ox, 0, ow, D, 0, 3.2, ow * 0.7, 0.8, null, 0xf8c840, { glow: 0.5 });
        a.cyl(ox, 4.6, 0, 1.3, 1.5, K.plaster, WH, { seg: 16 }); a.box(ox, 4.9, 1.32, 0.12, 0.9, 0.06, null, 0x202226);  // the clock drum
        a.roof('barrel', cx, 3.6, 0, cw, 2.4, D - 1, K.rib, BL, { seg: 10, ds: true, keyEnd: null, tintEnd: BL });      // the canopy
        a.box(cx - cw / 2 + 0.4, 0, -D / 2 + 0.9, 0.3, 3.6, 0.3, K.plaster, 0xeeeeee, { n: 3, step: [(cw - 0.8) / 2, 0, 0] });
        a.box(cx - cw / 2 + 0.4, 0, D / 2 - 0.9, 0.3, 3.6, 0.3, K.plaster, 0xeeeeee, { n: 3, step: [(cw - 0.8) / 2, 0, 0] });
        a.done();
        propAt(lot, 'bus_shelter', cx, -D / 2 + 2.2, lot.face); propAt(lot, 'city_bench', cx, D / 2 - 2.0, (lot.face + 180) % 360);
        claim(lot.rect(cx, 0, cw, D, 0));
    })();

    /* ════════ P01-02 THE BACKYARD MARKET: an open striped hall, the pizzeria (pack), a carpenter's shed ════════ */
    (() => {   // B1 the market hall: no walls, four striped roof bays on green posts, stalls under them
        const fr = frameOf('P01-02-B1'), W = fr.W, D = fr.D; drop('P01-02-B1');
        const a = arch(fr, 'P01-02-B1'), GN = 0x4c7858, n = 4, bw = W / n;
        for (let i = 0; i < n; i++) a.roof('shed', -W / 2 + bw * (i + 0.5), 4.2, 0, D + 0.8, 1.6, bw, K.plaster, i % 2 ? 0xfff4e0 : 0xf05048, { ry: 90, ds: true, under: true, keyEnd: null, tintEnd: i % 2 ? 0xfff4e0 : 0xf05048 });
        a.box(-W / 2 + 0.2, 0, -D / 2 + 0.2, 0.3, 4.3, 0.3, K.plaster, GN, { n: 3, step: [(W - 0.4) / 2, 0, 0] }); a.box(-W / 2 + 0.2, 0, D / 2 - 0.2, 0.3, 4.3, 0.3, K.plaster, GN, { n: 3, step: [(W - 0.4) / 2, 0, 0] });
        a.box(-W / 2 + 0.2, 0, 0, 0.3, 4.3, 0.3, K.plaster, GN, { n: 3, step: [(W - 0.4) / 2, 0, 0] });
        const stalls = [[-W / 4, -D / 4, 0xf0b840], [W / 4, -D / 4, 0x70b048], [-W / 4, D / 4, 0xf05048], [W / 4, D / 4, 0xf08838]];
        stalls.forEach(s => { a.box(s[0], 0, s[1], 3.0, 1.0, 1.4, K.wood, 0xc09868); a.box(s[0], 1.0, s[1], 2.8, 0.3, 1.2, null, s[2]); ghost(fr, s[0], s[1], 3.0, 1.4, 1.3); });
        a.done();
    })();
    (() => {   // B2 the pizzeria (the Pizzeria pack's building, the city's chain): its shop front on the yard
        const old = rowOf('P01-02-B2'), fx = old.x, z0 = old.z - 7; drop('P01-02-B2');
        prop('city_pizzeria', fx, z0 + 10.25, 180); claim({ x0: fx - 5.6, x1: fx + 5.6, z0: z0 - 0.3, z1: z0 + 32.5 });   // (+ the tree line in front of its door)
    })();
    (() => {   // B3 the carpenter's shed: timber boards, one grey slope, a lean-to over the saw bench
        const fr = frameOf('P01-02-B3'); solid('P01-02-B3', fr, 4.0);
        const a = arch(fr, 'P01-02-B3'), W = fr.W, D = fr.D, WD = 0xd8b488, GY = 0x8c9498;
        a.box(0, 0, 0, W + 0.1, 4.0, D + 0.1, K.wood, WD, { top: false });
        a.roof('shed', 0, 4.0, 0, W, 2.6, D, K.rib, GY, { keyEnd: K.wood, tintEnd: WD, over: 0.5 });
        a.panel('f', -W * 0.2, 0, W, D, 0, 0, 5.6, 3.3, K.wood, 0x9c7450, { off: 0.1 });                                // the barn doors
        a.roof('shed', W * 0.28, 2.8, D / 2 + 1.5, W * 0.4, 0.6, 3.0, K.rib, GY, { under: true, ds: true });
        a.box(W * 0.28 - W * 0.18, 0, D / 2 + 2.8, 0.2, 2.8, 0.2, K.wood, 0x9c7450, { n: 2, step: [W * 0.36, 0, 0] });
        a.box(W * 0.28, 0, D / 2 + 1.4, 4, 1.1, 1.5, K.wood, 0xe8c890);
        a.wins('lr', 0, 0, W, D, 1.4, { n: 2, key: K.winF, ww: 1.8, wh: 1.4 });
        a.cyl(W / 2 - 2, 5.4, -D / 2 + 2, 0.4, 2.4, K.metal, 0x8c9094, { seg: 8 });
        a.done(); ghost(fr, W * 0.28, D / 2 + 1.4, 4, 1.5, 1.2);
    })();

    /* ═══ THE SKYLINE (mondo 11-23 17:00 "Build it, plus the mid-rise fill"; plan https://claude.ai/artifact/YEe54svVhVbLufjHdfQ5QY) ·
       13 · THE REVIVAL CENTER (Detroit's Renaissance Center): a tall round glass tower ringed by four shorter ones on the Repair Shops' brick
       garage (its bays, its door and its inside untouched; the saw-tooth roof became a flat podium). Half its windows are dark: only some
       floors of each tower are lit, the rest stand empty, and a COMING SOON banner has hung on it for years. 100 m. No lamps; FOUR
       materials (the dark glass, the lit glass, the roof concrete, the banner), one mesh each. ═══ */
    const revivalCenter = (a, W, gd) => {
        const DK = { det: false, uv: [3.5, 3.5] }, GD = Object.assign({ key: K.winT, tint: 0xc8d4e0 }, DK), GL = Object.assign({ key: K.winT, tint: 0xffffff, glow: 0.55 }, DK), CN = { key: K.conc, tint: 0xd8d4cc, det: false };
        const y0 = 6.0, sat = [[-9.4, -3.8], [9.4, -3.8], [-9.4, 3.8], [9.4, 3.8]];
        a.box(0, y0, 0, W + 0.4, 0.5, gd + 0.4, K.conc, 0xd8d4cc, { under: true, det: false });                                  // the podium roof
        a.cyl(0, y0 + 0.5, 0, 6.0, 93.5, GD.key, GD.tint, Object.assign({ seg: 28 }, DK));                                          // the core tower
        [[0, 150, 0], [3.5, 110, 200], [7, 70, 300]].forEach(([dy, arc, a0]) => a.cyl(0, y0 + 4 + dy, 0, 6.04, 3.4, GL.key, GL.tint, Object.assign({ seg: 28, arc, a0, cap: false, n: 12, step: [0, 7.6, 0] }, GL)));   // the lit floors: a few, here and there
        a.cyl(0, y0 + 94, 0, 6.5, 1.6, CN.key, CN.tint, { seg: 28, det: false }); a.cyl(0, y0 + 95.6, 0, 4.2, 4.4, GD.key, GD.tint, Object.assign({ seg: 20 }, DK));   // the crown ring + the drum (the revolving restaurant, shut)
        sat.forEach(([x, z], i) => { a.cyl(x, y0 + 0.5, z, 3.3, 57, GD.key, GD.tint, Object.assign({ seg: 20 }, DK)); a.cyl(x, y0 + 57.5, z, 3.5, 0.9, CN.key, CN.tint, { seg: 20, det: false });
            a.cyl(x, y0 + 6 + i * 3.6, z, 3.34, 3.2, GL.key, GL.tint, Object.assign({ seg: 20, arc: 140, a0: 40 + i * 90, cap: false, n: 4, step: [0, 11.2, 0] }, GL)); });
        a.quad(0, y0 + 24, 6.1, 6.5, 1.45, 0, 'txt:COMING SOON|#f4ecd8|#b8322a|4.48', 0xffffff, { uv: 'fit', det: false });          // the banner, faded: hung there for years
    };
    /* ════════ P02-02 THE REPAIR SHOPS (landmark): an auto garage, a sawtooth roof, three bays, an office, a sign pylon ════════ */
    (() => {
        const lot = frameOf('P02-02-B1'), W = lot.W, D = lot.D, gd = D - 6;
        const fr = lot.sub(0, 3, W, gd), row = solid('P02-02-B1', fr, 6.0, { walkin: true, leaf: 'leaf_security', keyIn: K.rib, floorIn: K.conc });
        const a = arch(fr, 'P02-02-B1'), GY = 0xe0e6ea, RD = 0xf04c3c, dr = doorOf(row), n = 4, tw = W / n;
        a.shell(W, 6.0, gd, K.brick, 0xd98a70, dr);                                                                     // DETROIT: an old car works, in brick
        revivalCenter(a, W, gd);   // THE SKYLINE (11-23): the saw-tooth roof gave way to the Revival Center; the garage is its foot
        [-1, 1].forEach(s => { if (Math.abs(dr.lx - s * W * 0.3) < 3) return; a.panel('f', 0, 0, W, gd, s * W * 0.3, 0, 5.2, 4.2, K.metal, s < 0 ? 0xf4f4f4 : 0x3c3e42); });   // the roll-up doors
        a.panel('f', 0, 0, W, gd, 0, 4.55, W * 0.62, 1.15, 'txt:ENGINES REBUILT|#d8c8a8||' + (Math.round(W * 0.62 / 1.15 * 100) / 100), 0xffffff, { off: 0.1, kind: 'over', det: false });   // the ghost sign
        propAt(fr, 'car_pack_6', -3.2, gd / 2 - 1.05, (fr.face + 90) % 360, { y: 6.5 });                                 // the car body on the roof (11-23: on the podium now, beside the towers)
        a.wins('lr', 0, 0, W, gd, 1.6, { n: 4, key: K.winF, ww: 2.4, wh: 1.8 });
        a.done();
        const b = arch(lot, 'P02-02-B1o');                                                                              // the front yard: the pylon, the tyres
        b.cyl(W / 2 - 3, 0, D / 2 - 2.4, 0.25, 11, K.metal, 0x9a9ea2, { seg: 8 }); b.box(W / 2 - 3, 8.4, D / 2 - 2.4, 3.6, 2.5, 0.3, null, 0xf8c840, { glow: 0.5 });
        b.cyl(-W / 2 + 3, 0, D / 2 - 2.2, 0.75, 0.9, null, 0x1c1c1e, { ri: 0.35, seg: 12, n: 2, step: [1.7, 0, 0] }); b.cyl(-W / 2 + 3.8, 0.9, D / 2 - 2.2, 0.75, 0.5, null, 0x1c1c1e, { ri: 0.35, seg: 12 });
        b.done(); ghost(lot, W / 2 - 3, D / 2 - 2.4, 0.8, 0.8, 11); ghost(lot, -W / 2 + 3.8, D / 2 - 2.2, 3.4, 1.6, 1.4);
        propAt(lot, 'car_pack_2', W * 0.3, D / 2 - 3.0, (lot.face + 90) % 360);
    })();

    /* ════════ P03-02 THE COMMUNITY GATE + a news kiosk ════════ */
    (() => {   // B1 the gatehouse = DETROIT: the front of a grand old train depot. A limestone hall, three huge arched windows (the middle one the shut
        //    gate), a tall buff-brick office block behind it with half its glass gone. The collision stays the 8 m block.
        const fr = frameOf('P03-02-B1'); solid('P03-02-B1', fr, 8);
        const a = arch(fr, 'P03-02-B1'), W = fr.W, D = fr.D, LS = 0xd8cdb8, LS2 = 0xe6decd, GL = 0x56606a, DKG = 0x1e2024, hw = W - 6, hh = 11, N = { det: false };
        a.box(0, 0, 0, hw, hh, D + 0.1, K.plaster, 0xe4dac4, { top: false, det: false });
        a.box(0, hh, 0, hw + 1.2, 0.9, D + 1.2, K.stone, LS2, { under: true, det: false }); a.box(0, hh + 0.9, 0, hw + 0.2, 1.3, D + 0.2, K.plaster, 0xe4dac4, N);
        [-1, 1].forEach(sd => { a.box(sd * (hw / 2 + 1.5), 0, 0, 3.05, 7, D - 1.4, K.plaster, 0xdcd2bc, N); a.box(sd * (hw / 2 + 1.5), 7, 0, 3.4, 0.5, D - 1.0, K.stone, LS2, { under: true, det: false }); });
        [1, -1].forEach(fs => {
            const z = fs * (D / 2 + 0.09), ry = fs > 0 ? 0 : 180;
            [-1, 0, 1].forEach(i => { const x = i * hw / 3, t = i === 0 ? DKG : GL;
                a.quad(x, 1.0, z, 5.2, 5.4, ry, null, t, N); a.roof('barrel', x, 6.4, z, 0.14, 2.6, 5.2, null, t, { ry: 90, seg: 12, keyEnd: null, tintEnd: t, det: false, bare: true });
                if (i !== 0) { a.box(x - 0.87, 1.0, z + fs * 0.05, 0.14, 7.4, 0.1, K.stone, LS2, { n: 2, step: [1.74, 0, 0], det: false }); a.box(x, 2.8, z + fs * 0.05, 5.2, 0.14, 0.1, K.stone, LS2, { n: 3, step: [0, 1.8, 0], det: false });
                    a.quad(x + (i * 1.74), 4.75, z + fs * 0.03, 1.5, 1.6, ry, null, DKG, N); a.quad(x - (i * 1.74), 1.1, z + fs * 0.03, 1.5, 1.6, ry, null, DKG, N); }   // panes knocked out
            });
            a.box(-hw / 6, 0, z + fs * 0.25, 1.0, hh, 0.6, K.stone, LS2, { n: 2, step: [hw / 3, 0, 0], det: false }); a.box(-hw / 2 + 0.5, 0, z + fs * 0.25, 1.0, hh, 0.6, K.stone, LS2, { n: 2, step: [hw - 1.0, 0, 0], det: false });
        });
        a.panel('f', 0, 0, hw, D, 0, 1.0, 5.0, 3.6, K.wood, 0x5c4030, { off: 0.14, det: false }); a.panel('b', 0, 0, hw, D, 0, 1.0, 5.0, 3.6, K.wood, 0x5c4030, { off: 0.14, det: false });   // the gates, shut
        a.box(0, 0, D / 2 + 1.3, hw - 2, 1.0, 2.4, K.stone, 0xc4baa6, N);                                                // the steps
        a.panel('f', 0, 0, hw, D, 0, hh + 1.1, 9.5, 0.9, 'txt:COMMUNITY GATE|#3c362e||10.56', 0xffffff, { off: 0.2, kind: 'over', det: false });
        /* the office block: nine floors, every other floor's glass gone */
        const ow = hw - 8, od = D * 0.62, oz = -D * 0.16, oy = hh + 2.2, per = 3.0, fl = 7, BF = 0xcbbd9f;
        a.box(0, oy, oz, ow, fl * per + 0.6, od, K.brick, BF, N); a.box(0, oy + fl * per + 0.6, oz, ow + 0.8, 0.7, od + 0.8, K.stone, LS2, { under: true, det: false });
        for (let k = 0; k < fl; k++) { const gone = k % 2 === 1, o = gone ? { n: 8, ww: 1.3, wh: 1.7, key: null, tint: 0x141518, trim: false } : { n: 8, ww: 1.3, wh: 1.7, key: K.winR, trim: false };
            a.wins('fb', 0, oz, ow, od, oy + 0.8 + k * per, o); a.wins('lr', 0, oz, ow, od, oy + 0.8 + k * per, Object.assign({}, o, { n: 2 })); }
        a.done();
    })();
    (() => {   // B2 the news kiosk: a green octagon under a gold cone, a little store shed behind
        const fr = frameOf('P03-02-B2'), W = fr.W, D = fr.D; drop('P03-02-B2');
        const a = arch(fr, 'P03-02-B2'), kz = D / 2 - 3.6;
        a.cyl(0, 0, kz, 3.2, 3.2, K.plaster, 0x4c9878, { seg: 8, cap: false }); a.cyl(0, 3.2, kz, 4.2, 2.2, K.rib, 0xe8c050, { r2: 0, seg: 8, roof: true });
        a.cyl(0, 5.3, kz, 0.25, 1.1, null, 0xe8c050, { seg: 6 }); a.cyl(0, 3.0, kz, 4.2, 0.2, K.plaster, 0x3c7860, { seg: 8, ri: 3.1 });
        a.quad(0, 1.1, kz + 3.0, 2.4, 1.4, 0, K.winS, 0xfff4d8, { glow: 0.4, uv: 'fit' });
        a.box(-W / 2 + 3.2, 0, -D / 2 + 2.2, 5, 2.8, 3.4, K.rib, 0xa8b8c4, { top: false }); a.roof('shed', -W / 2 + 3.2, 2.8, -D / 2 + 2.2, 5, 0.6, 3.4, K.rib, 0x6c7880, { over: 0.3 });
        a.done(); ghost(fr, 0, kz, 6, 6, 3.2); ghost(fr, -W / 2 + 3.2, -D / 2 + 2.2, 5, 3.4, 2.8);
    })();

    /* ════════ P01-03 SOUTHSIDE HOMES: two of the House pack's houses, garage to the walk ════════ */
    /* THE CONSPIRACY THEORIST'S GARAGE (2026-12-01, mondo: "I like the conspiracy theorist having a garage", "yes replace the homosapien"):
       B2 is his house, the model with its roll-up door rolled up (`city_house_garage`). data.js HQ_WALK_IN_PROPS.city_house_garage walls the
       garage off and furnishes it; this row draws what the walk-in rows cannot: the partition's faces, the red string between the boards, the
       papers pinned up, THE PROOF shelf and its three things as they WERE (the before of each Mandela Effect), the label on his tapes, the foil
       behind the cot. In the house's own frame (model metres: x its right, +z out its front). */
    const ctGarage = fr => {
        const a = arch(fr, 'P01-03-B2-garage'), WL = 0xe6e0d4, RED = 0xc01c1c, ZW = -0.825;
        a.box(-4.025, 0, -0.9, 5.05, 3.0, 0.12, K.plaster, WL);                                                         // the partition: across the back of the garage
        a.box(-1.5, 0, -0.475, 0.12, 3.0, 0.85, K.plaster, WL); a.box(-1.5, 0, 3.625, 0.12, 3.0, 4.95, K.plaster, WL);  // down its house side, the doorway between
        a.box(-1.5, 2.1, 0.55, 0.12, 0.9, 1.2, K.plaster, WL);                                                          // over the doorway
        /* the papers pinned up: clippings, printouts, photos; a red pin in each */
        const N = [[-5.0, 1.9], [-3.0, 2.25], [-2.45, 1.4], [-5.3, 1.0], [-3.4, 1.2], [-3.2, 1.65], [-2.15, 2.2], [-5.8, 2.25], [-5.85, 1.4], [-4.4, 2.3], [-3.55, 0.75], [-4.6, 0.7], [-2.8, 0.55], [-4.15, 2.65]];
        [[-3.4, 1.2, 0.2, 0.27, 0xf0ead8], [-3.2, 1.65, 0.21, 0.15, 0x8c7c68], [-2.15, 2.2, 0.2, 0.27, 0xece4cc], [-5.8, 2.25, 0.25, 0.18, 0x6c6458], [-5.85, 1.4, 0.18, 0.24, 0xf4eedc],
         [-4.4, 2.3, 0.22, 0.16, 0xe8dcb8], [-3.55, 0.75, 0.2, 0.27, 0xf0ead8], [-4.6, 0.7, 0.24, 0.18, 0x9c8c74], [-2.8, 0.55, 0.2, 0.26, 0xece4cc], [-4.15, 2.65, 0.3, 0.2, 0xf4eedc]]
            .forEach(q => a.quad(q[0], q[1] - q[3] / 2, ZW, q[2], q[3], 0, null, q[4], { det: false }));
        N.forEach(n => a.box(n[0], n[1] - 0.02, ZW + 0.02, 0.035, 0.035, 0.03, null, RED, { det: false }));
        /* the red string, pin to pin (a sheared box: its +z end, turned to point along x, stands `rise` over its start) */
        [[0, 9], [0, 4], [0, 8], [9, 13], [13, 1], [1, 6], [1, 5], [5, 4], [4, 2], [2, 6], [4, 10], [10, 11], [11, 3], [3, 8], [8, 7], [7, 0], [2, 12], [12, 10], [5, 9], [0, 3]].forEach(e => {
            let p = N[e[0]], q = N[e[1]]; if (q[0] < p[0]) { const t = p; p = q; q = t; }
            const L = Math.max(0.05, q[0] - p[0]);
            a.box((p[0] + q[0]) / 2, p[1] - 0.006, ZW + 0.035, 0.012, 0.012, L, null, RED, { ry: 270, shear: [q[1] - p[1], L], det: false });
        });
        /* THE PROOF: one shelf in the middle of the wall, lit; the cereal box, the cartoon sign, the photo (data.js) as they WERE */
        a.box(-4.0, 1.08, -0.72, 1.05, 0.04, 0.26, K.wood, 0x8c6444, { det: false }); a.box(-4.4, 0.92, -0.8, 0.04, 0.16, 0.1, null, 0x2c2c2e, { det: false, n: 2, step: [0.8, 0, 0] });
        a.box(-4.33, 1.12, -0.74, 0.22, 0.32, 0.07, null, 0xd83a2a, { det: false });
        a.quad(-4.33, 1.12, -0.7, 0.22, 0.32, 0, 'txt:FRUIT LOOPS|#fff4d0|#d83a2a|0.69', 0xffffff, { uv: 'fit', det: false });
        a.quad(-3.95, 1.12, -0.77, 0.36, 0.22, 0, 'txt:LOONEY TOONS|#1c1c22|#e8c850|1.64', 0xffffff, { uv: 'fit', det: false });
        a.quad(-4.0, 1.5, ZW + 0.01, 0.72, 0.2, 0, 'txt:THE PROOF|#f4ecd8|#7a1c1c|3.6', 0xffffff, { uv: 'fit', det: false });
        a.quad(-4.0, 1.75, -0.6, 0.9, 0.04, 0, null, 0xfff0c0, { glow: 0.8, det: false });                              // the strip light over it
        /* the tapes: the label down the shelves on the side wall, faced into the garage */
        a.quad(-6.18, 2.25, 1.72, 2.7, 0.34, 270, 'txt:FOR ME. DON’T TRUST ME.|#1a1a1a|#f0ead0|7.94', 0xffffff, { uv: 'fit', det: false });
        /* the foil behind the cot, two sheets, and the hat on its pillow */
        a.quad(-6.2, 0.25, 4.35, 2.1, 1.5, 270, null, 0xa4a9b0, { shine: 2, det: false }); a.quad(-6.19, 0.55, 3.8, 0.9, 0.8, 270, null, 0xc8ccd2, { shine: 2, det: false }); a.quad(-6.19, 0.9, 4.9, 0.7, 0.6, 270, null, 0xb8bcc4, { shine: 2, det: false });
        out.push({ k: 'arch', id: 'dc:P01-03-B2-garage', x: fr.x, z: fr.z, y: 0, rot: fr.rot, parts: a.P }); made.arch++;
        propAt(fr, 'antenna_dish', 4.6, 9.3, fr.face);                                                                  // the dish on the lawn
    };
    ['P01-03-B1', 'P01-03-B2'].forEach(id => {
        const old = rowOf(id), xw = old.x - 8.75, z = old.z; drop(id);                                                  // the footprint's west edge is the front
        const gar = id === 'P01-03-B2';
        prop(gar ? 'city_house_garage' : 'city_house', xw + 10.1, z, 270); claim({ x0: xw - 0.2, x1: xw + 20.5, z0: z - 7.5, z1: z + 7.5 });
        if (gar) ctGarage(frame(xw + 10.1, z, 90, 14.4, 20.2));
    });

    /* ════════ P02-03 PAWNSHOP COURT: the pawnshop, and the Quequis House pack's waffle house along the south side ════════ */
    (() => {   // B1 the pawnshop: dark green brick, gold cornices, barred windows, the three balls on a bracket
        const fr = frameOf('P02-03-B1'), row = solid('P02-03-B1', fr, 7.4, { walkin: true, leaf: 'leaf_security', keyIn: K.plaster, floorIn: 'wood_planks' });
        const a = arch(fr, 'P02-03-B1'), W = fr.W, D = fr.D, GN = 0x7c9070, GD = 0xf0d470, dr = doorOf(row);
        a.shell(W, 7.4, D, K.brick2, GN, dr);
        a.box(0, 7.4, 0, W + 0.8, 0.7, D + 0.8, K.plaster, GD, { under: true, keyTop: K.conc, tintTop: 0xffffff }); a.box(0, 3.7, 0, W + 0.5, 0.3, D + 0.5, K.plaster, GD, { top: false });
        a.wins('f', dr.lx > 0 ? -W * 0.22 : W * 0.22, 0, W * 0.56, D, 0.8, { n: 2, ww: 3.0, wh: 2.3, key: K.winS, tint: 0xa8b8c8 });
        a.wins('f', 0, 0, W, D, 4.6, { n: 5 }); a.floors('lr', 0, 0, W, D, 2, { n: 3, per: 3.7 }); a.floors('b', 0, 0, W, D, 2, { n: 4, per: 3.7 });
        const bx = W / 2 - 0.9, bz = D / 2 + 1.4;
        a.box(bx, 5.0, D / 2 + 0.7, 0.14, 0.14, 1.5, null, 0x2c2c2e);
        [[0, 4.0], [-0.55, 3.1], [0.55, 3.1]].forEach(q => a.dome(bx + q[0], q[1], bz, 0.45, 0.45, 'gold', 0xffffff, { roof: false }).dome(bx + q[0], q[1], bz, 0.45, -0.45, 'gold', 0xffffff, { roof: false, ds: true }));
        a.done();
    })();
    (() => {   // B2 + B3 the waffle house: one long pack building where the plan had two small shops
        const b2 = rowOf('P02-03-B2'), b3 = rowOf('P02-03-B3');
        const x0 = Math.min(b2.x - b2.w / 2, b3.x - b3.w / 2), x1 = Math.max(b2.x + b2.w / 2, b3.x + b3.w / 2), zf = Math.min(b2.z - b2.d / 2, b3.z - b3.d / 2);
        drop('P02-03-B2'); drop('P02-03-B3');
        prop('city_quequis_house', (x0 + x1) / 2, zf + 6.05, 0); claim({ x0: (x0 + x1) / 2 - 16.2, x1: (x0 + x1) / 2 + 16.2, z0: zf - 0.3, z1: zf + 12.4 });
    })();

    /* ════════ P00-03 THE CANAL WALK: the Laundry pack's laundromat on the walk, a boathouse on the water ════════ */
    (() => {
        const pf = plotFrame(0, 3);
        const lx = sq(7) + 8.35 + 0.1, lz = sq(5) - 6.15 - 0.15;                                                        // its front on the east-west walk
        propAt(pf, 'city_laundry', lx, lz, 180); claim(pf.rect(lx, lz, 16.7, 12.3, 0.4));
        /* the canal lies in the levels' sunk ditch (levels.js pieces, P00-03: squares 1..5 x 1..11, two levels deep, its bed along square line 3):
           the water half a metre deep on the bed, north to south */
        const bed = plotY(0, 3) - 2 * (ctx.LEVELS ? ctx.LEVELS.M : 0);
        out.push({ k: 'stream', pts: [pf.at(sq(3), sq(3.1)), pf.at(sq(3), sq(8.9))], w: 2.6, y: r3(bed + 0.5), depth: 0.5, bank: 0.4 });   // the canal (waded)
        claim(pf.rect(sq(3), sq(6), 6, 24, 0));
        const fr = pf.sub(sq(7.3), sq(8.4), 8, 5), a = arch(fr, 'P00-03-boathouse'), BL = 0x9cc0d4, RD = 0xc06454;                     // on the east bank
        a.box(0, 0, 0, 8, 3.2, 5, K.board, BL, { top: false }); a.roof('gable', 0, 3.2, 0, 8, 2.4, 5, K.rib, RD, { keyEnd: K.board, tintEnd: BL, over: 0.5 });
        a.panel('f', 0, 0, 8, 5, 0, 0, 3.6, 2.6, K.wood, 0x8c6444, { off: 0.08 }); a.wins('lr', 0, 0, 8, 5, 1.3, { n: 1 }); a.wins('b', 0, 0, 8, 5, 1.3, { n: 2 });
        a.box(0, 0, 3.6, 7, 0.3, 2.2, K.wood, 0xb89468);                                                                // the slip
        a.done(); ghost(fr, 0, 0, 8, 5, 3.2); claim(fr.rect(0, 1, 9, 8, 0));
        propAt(pf, 'rowboat', sq(3), sq(6), 0, { y: 0.3 });
    })();

    /* ════════ P03-03 THE STREET COURT: a car wash beside the road (the skate ramps stay) ════════
       THE ROAD AUDIT (mondo 11-15): it was 13 m long about square line 3, so its south 3.5 m stood across the pavement and in the south street's
       lane. Now 9.4 m long inside its own yard (square lines 0..3), its mouth on the pavement. */
    (() => {
        const pf = plotFrame(3, 3), fr = pf.sub(sq(10), sq(1.5), 6.4, 9.4), a = arch(fr, 'P03-03-carwash'), WH = 0xf0f2f4, BL = 0x48a4e8;
        a.box(-2.95, 0, 0, 0.5, 4.2, 9.4, K.tile, WH); a.box(2.95, 0, 0, 0.5, 4.2, 9.4, K.tile, WH);
        a.box(0, 4.2, 0, 7.4, 0.8, 10.2, K.plaster, BL, { under: true }); a.panel('f', 0, 0, 7.4, 10.2, 0, 4.25, 5, 0.7, null, 0xfff8e8, { glow: 0.5 }); a.panel('b', 0, 0, 7.4, 10.2, 0, 4.25, 5, 0.7, null, 0xfff8e8, { glow: 0.5 });
        [0xf04c3c, 0x48a4e8, 0xf8c840].forEach((c, i) => { a.cyl(-1.9, 0.2, -3 + i * 3, 0.6, 3.4, K.plaster, c, { seg: 10 }); a.cyl(1.9, 0.2, -3 + i * 3, 0.6, 3.4, K.plaster, [0x48a4e8, 0xf8c840, 0xf04c3c][i], { seg: 10 }); });
        a.done(); ghost(fr, -2.95, 0, 0.5, 9.4, 4.2); ghost(fr, 2.95, 0, 0.5, 9.4, 4.2); claim(fr.rect(0, 0, 7.4, 10.2, 0));
    })();

    /* DETROIT, THE STREET COURT: the party wall of a house long gone along the plot's west edge, a three-storey mural on it, a hoop, a painted
       half court at its foot (between the skate ramps, which stay). The ranch fence it replaces is cleared. */
    (() => {
        const fr = frame(-125.7, -115.5, 270, 14, 0.5), a = arch(fr, 'P03-03-mural'), BR = 0xb86452;
        a.box(0, 0, 0, 14, 10.5, 0.5, K.brick, BR); a.box(0, 10.5, 0, 14.3, 0.25, 0.8, K.stone, 0xd8cdb8); a.box(-6.6, 0, 0.3, 0.8, 10.5, 0.3, K.brick, 0xa85848, { n: 2, step: [13.2, 0, 0] });
        mural(a, 'f', 0, 0, 14, 0.5, 12, 9, 1.0, 0);
        a.box(0, 2.95, 0.5, 1.8, 1.05, 0.06, null, 0xf0f0ea); a.box(0, 3.15, 0.54, 0.6, 0.45, 0.02, null, 0xd04030); a.cyl(0, 3.12, 0.82, 0.24, 0.04, null, 0xe0602c, { ri: 0.2, seg: 10 }); a.box(0, 3.0, 0.4, 0.12, 0.12, 0.3, null, 0x30343a);   // the hoop
        a.box(0, 0, 4.6, 11, 0.05, 8.2, K.conc, 0x66707c);                                                              // the half court, its lines
        a.box(0, 0, 8.66, 11, 0.06, 0.08, null, 0xf0f0ea); a.box(-5.46, 0, 4.6, 0.08, 0.06, 8.2, null, 0xf0f0ea, { n: 2, step: [10.92, 0, 0] }); a.box(-1.8, 0, 3.2, 0.08, 0.06, 5.2, null, 0xf0f0ea, { n: 2, step: [3.6, 0, 0] }); a.box(0, 0, 5.8, 3.68, 0.06, 0.08, null, 0xf0f0ea);
        out.push({ k: 'arch', id: 'dc:P03-03-mural', x: fr.x, z: fr.z, y: 0, rot: fr.rot, parts: a.P });
        ghost(fr, 0, 0, 14, 0.5, 10.5); claim({ x0: -126.3, x1: -125.3, z0: -122.6, z1: -108.4 });
    })();

    /* ── THE CLEARING: what the tool stood where a new, larger building now stands (a fence run, a tree, a bench, a back-lot infill, a lamp) ── */
    const inC = (x, z) => claims.some(c => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1);
    for (let i = features.length - 1; i >= 0; i--) {
        const f = features[i]; if (mine.has(f)) continue;
        let hit = false;
        if (f.k === 'tree') hit = inC(f.x, f.z);
        else if (f.k === 'rail' || (f.k === 'wall' && !f.ghost)) { for (let t = 0; t <= 8 && !hit; t++) hit = inC(f.x0 + (f.x1 - f.x0) * t / 8, f.z0 + (f.z1 - f.z0) * t / 8); }
        else if (f.k === 'texbuilding' && /^dc:in\d+/.test(f.id || '')) { const ew = f.rot === 90 || f.rot === 270, hw = (ew ? f.d : f.w) / 2 - 0.2, hd = (ew ? f.w : f.d) / 2 - 0.2; hit = [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]].some(q => inC(f.x + q[0] * hw, f.z + q[1] * hd)); }
        if (hit) { features.splice(i, 1); made.cleared++; }
    }
    for (let i = props.length - 1; i >= 0; i--) { const p = props[i]; if (!mine.has(p) && inC(p.x, p.z)) { props.splice(i, 1); made.cleared++; } }
    if (lamps) for (let i = lamps.length - 1; i >= 0; i--) if (inC(lamps[i].x, lamps[i].z)) { lamps.splice(i, 1); made.cleared++; }

    /* ════════ THE BACK LOTS: the tool's infill buildings in Southside (a square or two deep, behind the yards), three kinds turn about:
       a row of lock-up garages, a brick store under one slope, a clapboard cottage under a gable ════════ */
    const LIM = -ctx.HALF + 4 * PL;
    features.filter(f => f.k === 'texbuilding' && /^dc:in\d+$/.test(f.id || '') && f.x < LIM && f.z < LIM && !inC(f.x, f.z)).forEach((f, i) => {
        const fr = frame(f.x, f.z, f.rot || 0, f.w, f.d), W = fr.W, D = fr.D, id = f.id.slice(3), kind = (Number(id.slice(2)) + i) % 3, tall = (f.storeys || 1) > 1 && D > 3.6;
        const h = tall ? 6.2 : 3.2, a = arch(fr, id), hue = [0xe8d8b0, 0xd0e0e8, 0xf0c8a8, 0xd8e8c8, 0xe8c8d0][Number(id.slice(2)) % 5];
        solid(id, fr, h);
        if (kind === 0) {
            a.box(0, 0, 0, W + 0.06, h, D + 0.06, K.rib, hue, { top: false }); a.box(0, h, 0, W + 0.6, 0.3, D + 0.6, K.conc, 0xd0d0d0, { under: true });
            a.wins('f', 0, 0, W, D, 0, { pitch: 3.5, ww: 2.6, wh: 2.4, key: K.metal, tint: [0xf0f0f0, 0xa8c0d8, 0xe8b0a0][i % 3] });
            if (tall) a.wins('f', 0, 0, W, D, 3.9, { pitch: 3.5, key: K.winF, ww: 1.8, wh: 1.2 });
        } else if (kind === 1) {
            a.box(0, 0, 0, W + 0.06, h, D + 0.06, K.brick, [0xe09078, 0xc8a890, 0xd8b0a0][i % 3], { top: false });
            a.roof('shed', 0, h, 0, W, 1.2, D, K.rib, 0x808890, { keyEnd: K.brick, tintEnd: [0xe09078, 0xc8a890, 0xd8b0a0][i % 3], over: 0.3 });
            a.floors('f', 0, 0, W, D, tall ? 2 : 1, { pitch: 3.5, per: 3.0 }); a.panel('f', 0, 0, W, D, -W / 2 + 1.2, 0, 1.1, 2.2, K.doorP, 0xffffff);
        } else {   // DETROIT: a brick house with a deep porch; the first of them burnt out and overgrown
            const burnt = !made.burnt; if (burnt) made.burnt = 1;
            const SO = 0x5c4c46, RF = [0x9c6858, 0x607080, 0x6c7c5c][i % 3];
            if (burnt) {
                a.box(0, 0, 0, W + 0.06, h, D + 0.06, K.brick, SO, { top: false, det: false });
                a.box(-W / 2 + 0.5, h, 0, 0.14, 0.16, D + 0.3, K.wood, 0x2a2420, { n: Math.max(2, Math.floor((W - 1) / 1.3) + 1), step: [1.3, 0, 0], det: false }); a.box(0, h + 0.16, 0, W, 0.16, 0.16, K.wood, 0x2a2420, { det: false });   // the bare joists
                a.wins('f', 0, 0, W, D, 0.9, { pitch: 3.5, key: null, tint: 0x101012, trim: false }); a.panel('f', 0, 0, W, D, W / 2 - 1.2, 0, 1.1, 2.2, null, 0x101012, { plain: true });
                a.quad(0, 2.4, D / 2 + 0.09, W * 0.7, h - 2.5, 0, null, 0x241c1a, { det: false, kind: 'over' });                 // the soot over the openings
                a.box(-W / 2 - 0.06, 0, D * 0.12, 0.14, h * 0.85, D * 0.55, 'leaves_3', 0xffffff, { det: false }); a.box(-W * 0.22, 0, D / 2 + 0.1, W * 0.42, h * 0.62, 0.14, 'leaves_3', 0xffffff, { det: false });   // overgrown
                a.box(W * 0.3, 0, D / 2 + 1.4, 1.6, 0.5, 1.2, 'leaves_3', 0xffffff, { det: false });
            } else {
                a.box(0, 0, 0, W + 0.06, h, D + 0.06, K.board, hue, { top: false });
                a.roof('gable', 0, h, 0, W, Math.min(2.4, D * 0.5), D, K.rib, RF, { keyEnd: K.board, tintEnd: hue, over: 0.35 });
                a.floors('f', 0, 0, W, D, tall ? 2 : 1, { pitch: 3.5, per: 3.0 }); a.panel('f', 0, 0, W, D, W / 2 - 1.2, 0, 1.1, 2.2, K.doorW, 0xffffff);
            }
            a.box(0, 0, D / 2 + 0.9, W - 0.6, 0.14, 1.8, K.wood, burnt ? 0x3a302a : 0x8c7458);                             // the porch: a deck, two posts, a roof
            a.box(-W / 2 + 0.6, 0.14, D / 2 + 1.6, 0.18, 2.5, 0.18, null, burnt ? 0x3a302a : 0xd8cdb8, { n: 2, step: [W - 1.2, 0, 0] });
            if (!burnt) a.roof('shed', 0, 2.64, D / 2 + 0.95, W - 0.3, 0.5, 2.0, K.rib, RF, { ds: true });
        }
        a.done(); made.backlots = (made.backlots || 0) + 1;
    });

    /* ════════ THE INSIDES (mondo 11-13 21:04 "let's go ahead and do the interiors", his OK 21:23 on the plan interiors_1/2.jpg) ════════
       THE SQUARES (his 21:14 + 21:17): a room is read on the city's 3.5 m battle squares. A piece a unit cannot walk through fills WHOLE squares and
       stands centred in them (`R.cell`, `R.block` = its ghost wall); every other square is a clear walkway, one square wide or more, and the door
       opens onto one. Decor stands on a wall, in a corner or overhead, never in the middle of a walkway.
       A room's plan: X from the left wall as you face the front from outside, Y from the BACK wall to the front (the door), in metres; (gx, gy) =
       where the first whole square starts (the church and the garage stand a metre off the lines). A piece with no model in the game (the ring, the
       bags, the weights, the lift, the tyres, the mat, the posts, the counters) is a part of the room's own `arch` row `dc:<id>-in`. */
    const SQ = 3.5;
    const inside = (id, gx, gy, fn) => {
        if (ctx.gone && ctx.gone[id]) return;   // a building taken out for a street (move.js `gone`)
        const row = rowOf(id), fr = frame(row.x, row.z, row.rot || 0, row.w, row.d), W = row.w, D = row.d, a = arch(fr, id + '-in');
        const R = { fr, W, D, a, H: Math.max(2.5, (row.h > 0 ? row.h : Math.max(1, row.storeys || 1) * 3.5) - 0.32) };   // the ceiling where the texbuilding draws it (its `h`, else its storeys)
        R.lx = X => X - W / 2; R.lz = Y => Y - D / 2;
        R.cx = (c, n) => gx + (c + (n || 1) / 2) * SQ; R.cy = (r, n) => gy + (r + (n || 1) / 2) * SQ;
        R.face = dir => { const o = fr.at(0, 0), p = fr.at(dir === 'e' ? 1 : dir === 'w' ? -1 : 0, dir === 's' ? 1 : dir === 'n' ? -1 : 0), dx = p[0] - o[0], dz = p[1] - o[1]; return dx > 0.5 ? 90 : dx < -0.5 ? 270 : dz > 0.5 ? 180 : 0; };
        /* THE SECOND PASS: a prop keeps 0.4 m off the outer walls, in front of the room's coat (R.liner); a catalogue `wall` piece hangs at its
           `mount` (+ any `y`): give the height as `mount`, never as `y` (the tapestries, the cross, the shelf and the banner hung above the ceilings) */
        R.put = (key, X, Y, dir, o) => { const m = 0.4; X = Math.min(W - m, Math.max(m, X)); Y = Math.min(D - m, Math.max(m, Y));
            return propAt(fr, key, X - W / 2, Y - D / 2, R.face(dir || 's'), Object.assign({ floor: true }, o)); };   // `floor`: on the room's floor, never on a ghost wall's top (three-renderer.js THE FLOOR UNDER IT)   // `floor`: on the room's floor, never on a ghost wall's top (three-renderer.js THE FLOOR UNDER IT)
        R.cell = (key, c, r, dir, o) => R.put(key, R.cx(c), R.cy(r), dir, o);
        R.block = (c, r, nc, nr, w, d, h) => ghost(fr, R.lx(R.cx(c, nc)), R.lz(R.cy(r, nr)), w, d, h);
        R.box = (X, y, Y, w, h, d, key, tint, o) => a.box(X - W / 2, y, Y - D / 2, w, h, d, key, tint, o);
        R.cyl = (X, y, Y, r, h, key, tint, o) => a.cyl(X - W / 2, y, Y - D / 2, r, h, key, tint, Object.assign({ seg: 10 }, o));
        /* THE SECOND PASS (mondo 11-13 22:33, "focus on aesthetic, vibe, atmosphere for the interiors"): the bare inside of a hollow texbuilding is
           its keyIn sheet under a ceiling that faces down into the dark (the rooms read dim, the ceilings black). `R.liner` paints the room: a wall
           coat 3 cm proud of the inside walls (they stand 0.30 m in) (the doorway cut where the texbuilding cuts it: data.js hqTexbDoor), a dado under it, and a lit
           ceiling (its sheet glowing a little, the room's own light); `R.lamp` a lit ceiling fitting; `R.wq` a panel on a wall (side 'b' back,
           'f' front, 'l' left = X 0, 'r' right = X W), X / Y the room's plan as above. Wall decor stands 0.4 m or more off a wall (in front of the coat). */
        const door = (() => { const L = Math.max(2, W) - 0.12, cols = Math.max(1, Math.round(L / 1.75)), cw = L / cols; let col = Math.floor((cols - 1) / 2); if (row.door >= 1) col = Math.min(cols - 1, Math.round(row.door) - 1); return { lx: -L / 2 + (col + 0.5) * cw, cw }; })();
        R.door = door; R.doorX = door.lx + W / 2;
        R.liner = (wall, dado, ceil, o) => {
            const e0 = 0.33, coat = (m, hh, y0, hole, e) => { if (!m) return;   // (the inside walls stand 0.30 m in: the face 0.06 + the wall 0.24)
                a.quad(0, y0, -D / 2 + e, W - 2 * e, hh, 0, m.key, m.tint, { gain: m.gain, uv: m.uv });
                a.quad(0, y0, D / 2 - e, W - 2 * e, hh, 180, m.key, m.tint, Object.assign({ gain: m.gain, uv: m.uv }, hole ? { hole: [-door.lx, door.cw + 0.04, hole] } : {}));
                a.quad(-W / 2 + e, y0, 0, D - 2 * e, hh, 270, m.key, m.tint, { gain: m.gain, uv: m.uv });
                a.quad(W / 2 - e, y0, 0, D - 2 * e, hh, 90, m.key, m.tint, { gain: m.gain, uv: m.uv }); };
            const e = e0 + 0.015; coat(wall, R.H, 0, 2.24, e0); coat(dado, (o && o.dadoH) || 1.0, 0, 1.0, e);   // the dado 1.5 cm in front of the coat
            if (dado) { const rail = { key: null, tint: (o && o.rail) || 0x4a3424 }, y = ((o && o.dadoH) || 1.0);                  // the dado rail
                a.box(0, y, -D / 2 + e + 0.03, W - 2 * e, 0.06, 0.06, rail.key, rail.tint); a.box(-W / 2 + e + 0.03, y, 0, 0.06, 0.06, D - 2 * e, rail.key, rail.tint); a.box(W / 2 - e - 0.03, y, 0, 0.06, 0.06, D - 2 * e, rail.key, rail.tint);
                [[-W / 2 + e, door.lx - door.cw / 2 - 0.02], [door.lx + door.cw / 2 + 0.02, W / 2 - e]].forEach(v => { if (v[1] - v[0] > 0.1) a.box((v[0] + v[1]) / 2, y, D / 2 - e - 0.03, v[1] - v[0], 0.06, 0.06, rail.key, rail.tint); }); }
            if (ceil) a.box(0, R.H - 0.06, 0, W - 2 * e, 0.04, D - 2 * e, ceil.key, ceil.tint, { under: true, top: false, sides: false, roof: true, glow: ceil.glow == null ? 0.45 : ceil.glow, gain: ceil.gain });
        };
        R.lamp = (X, Y, w, d, tint, o) => { const y = (o && o.y) || R.H - 0.06; a.box(X - W / 2, y - 0.12, Y - D / 2, w + 0.12, 0.1, d + 0.12, null, (o && o.rim) || 0x3a3c40, { under: true });
            return a.box(X - W / 2, y - 0.15, Y - D / 2, w, 0.04, d, null, tint || 0xfff0d0, { under: true, glow: 1 }); };
        R.wq = (side, X, Y, y, w, h, key, tint, o) => { const p = side === 'b' ? [X, 0.37] : side === 'f' ? [X, D - 0.37] : side === 'l' ? [0.37, Y] : [W - 0.37, Y], ry = { b: 0, f: 180, l: 270, r: 90 }[side];
            return a.quad(R.lx(p[0]), y, R.lz(p[1]), w, h, ry, key, tint, Object.assign({ uv: 'fit' }, o)); };
        fn(R);
        if (a.P.length) out.push({ k: 'arch', id: 'dc:' + id + '-in', x: fr.x, z: fr.z, y: 0, rot: fr.rot, parts: a.P });
        made.rooms = (made.rooms || 0) + 1;
    };
    /* a shop counter: a body, a top a hand proud */
    const counter = (R, X, Y, w, d, key, tint, topTint) => { R.box(X, 0, Y, w, 0.95, d, key, tint); R.box(X, 0.95, Y, w + 0.1, 0.06, d + 0.12, 'urban:TileMarble1a', topTint || 0xe8e4dc); };

    /* THE CHURCH, 5 x 5 squares from (1, 1): the aisle up the middle column, a cross walk before the altar, two side aisles */
    inside('P00-00-B1', 1, 1, R => {
        const mid = R.cx(2);
        R.box(R.cx(0, 5), 0, R.cy(0), 17.5, 0.05, 3.5, K.stone, 0xd8d0bc);                                   // the chancel: a stone floor, the same height
        R.box(mid, 0, R.cy(1, 4) + 0.5, 1.5, 0.07, 14.5, K.plaster, 0x9c2c2c);                              // the carpet up the aisle
        R.box(mid, 0, R.cy(1, 4) + 0.5, 1.7, 0.06, 14.7, K.plaster, 0xd8b868);
        [1, 3].forEach(c => { for (let r = 2; r <= 4; r++) [-0.9, 0.9].forEach((dy, i) => R.put(i ? 'church_pew' : 'catholic_pew', R.cx(c), R.cy(r) + dy, 'n')); R.block(c, 2, 1, 3, 3.2, 10, 1.1); });   // the pews face the altar: two a square
        R.cell('stone_altar', 2, 0, 's'); R.put('candle', mid - 0.7, R.cy(0), 's', { y: 1.0 }); R.put('candle', mid + 0.7, R.cy(0), 's', { y: 1.0 });
        R.put('cnd_floor_brass', mid - 1.9, R.cy(0) + 0.6, 's', { noLight: true }); R.put('cnd_floor_brass', mid + 1.9, R.cy(0) + 0.6, 's', { noLight: true });   // mondo's PSX candles (11-30): a standing candlestick each side of the altar
        R.cell('church_podium', 0, 0, 's'); R.cell('decor_piano', 4, 0, 'w'); R.block(4, 0, 1, 1, 2.2, 1.8, 1.3);
        R.put('wooden_cross', mid, 0.4, 's', { mount: 2.3 });
        [12.6, 13.2, 13.8, 14.4, 15.0].forEach((X, i) => R.put('decor_organ_pipe_white', X, 0.35, 's', { h: 3 + (i % 3) * 0.5 }));   // the organ pipes on the back wall
        R.put('angel_statue', 0.55, 19.3, 'e'); R.put('angel_statue', 17.95, 19.3, 'w');                     // in the door corners (the front strip)
        [[0.12, 'e'], [18.38, 'w']].forEach(v => [6.25, 13.25].forEach(Y => R.put('holy_tapestry', v[0], Y, v[1], { mount: 1.5, h: 4.2 })));
        [5, 14.5].forEach(Y => R.put('psx_ceiling_lamp_1_on', mid, Y, 's', { y: R.H - 0.2 }));
        /* THE SECOND PASS: warm limewash over a dark oak dado, a timber ceiling on dark beams, the side windows lit from outside, candlelight */
        R.liner({ key: K.stucco, tint: 0xf0e2c4, gain: 1.45 }, { key: K.wood, tint: 0x6a4630, gain: 1.35 }, { key: K.wood, tint: 0xc89c68, gain: 1.25, glow: 0.3 }, { dadoH: 1.2, rail: 0x3c2818 });
        R.box(R.W / 2, R.H - 0.42, 3.5, R.W - 0.6, 0.36, 0.3, K.wood, 0x4a3020, { n: 5, step: [0, 0, 3.5] });                       // the ceiling beams, one on each square line
        [2.2, 17.6].forEach(Y => { R.wq('l', 0, Y, 1.4, 1.1, 3.4, K.winT, 0xc9a8ff, { glow: 0.65 }); R.wq('r', 0, Y, 1.4, 1.1, 3.4, K.winT, 0xc9a8ff, { glow: 0.65 }); });   // the nave windows, lit
        R.put('stained_glass', 0.45, 9.75, 'e', { mount: 1.9, h: 3.0 }); R.put('stained_glass', 18.05, 9.75, 'w', { mount: 1.9, h: 3.0 });   // between the hangings
        R.put('candelabra', mid - 2.3, 1.75, 's'); R.put('candelabra', mid + 2.3, 1.75, 's');                                         // either side of the altar, off its squares' middles
        R.put('votive_stand', 0.68, 4.0, 'e'); R.put('votive_stand', 0.68, 15.6, 'e');                                                // in the side strip, on the wall
        R.lamp(mid, R.cy(0), 1.0, 1.0, 0xffe2b0); [R.cx(1), R.cx(3)].forEach(X => [7.0, 12.25].forEach(Y => R.lamp(X, Y, 0.7, 0.7, 0xffe2b0)));
        R.box(mid, 0.05, R.cy(0), 3.2, 0.03, 2.2, K.plaster, 0x8c2424);                                                             // a red runner before the altar
    });

    /* THE BAKERY, 3 x 5 squares: the bakehouse (rows 0-1) behind a wall, the shop (rows 2-4); the way runs door > middle column > right column > the doorway */
    inside('P01-00-B2', 0, 0, R => {
        R.box(3.5, 0, 7, 7, R.H, 0.2, K.stucco, 0xf0e4d0); ghost(R.fr, R.lx(3.5), R.lz(7), 7, 0.3, R.H);     // the wall, its doorway the right column's square
        counter(R, 5.2, R.cy(2), 3.4, 0.9, K.wood, 0xb88858); R.block(0, 2, 2, 1, 6.8, 1.1, 1.1);                                  // THE SECOND PASS: the counter's left half is the
        R.put('pastry_case', R.cx(0) - 0.05, R.cy(2), 's', { span: 1.9 });                                                         // pastry case (University's Meshy model), cakes to the shop
        R.put('cash_register', 5.9, R.cy(2), 's', { y: 1.01 });
        R.put('psx_display_cabinet_mp_1', R.cx(0), R.cy(3) - 0.5, 'e'); R.put('psx_display_cabinet_mp_1', R.cx(0), R.cy(3) + 0.5, 'e'); R.block(0, 3, 1, 1, 1.0, 2.2, 2.1);   // the bread cabinets, side by side, their glass to the way (THE SECOND PASS: they stood one behind the other, the first one's glass at the second one's back)
        [[0, 4], [2, 4]].forEach(v => { R.cell('tulip_table', v[0], v[1], 's'); R.put('tulip_chair', R.cx(v[0]) - 0.95, R.cy(v[1]), 'e'); R.put('tulip_chair', R.cx(v[0]) + 0.95, R.cy(v[1]), 'w'); });
        [1.2, 2.3, 3.4, 4.5].forEach(X => R.put('wall_shelf', X, 7.24, 's', { mount: 1.7 }));
        R.put('kitchen_range', R.cx(0, 2) - 0.85, R.cy(0), 's'); R.put('kitchen_range', R.cx(0, 2) + 0.85, R.cy(0), 's'); R.block(0, 0, 2, 1, 3.4, 1.2, 1.2);   // the two ovens
        R.cell('steel_table', 0, 1, 's'); R.put('pot_rack', R.cx(0), R.cy(1), 's', { y: 2.3 });
        R.put('sink', R.cx(2) - 0.6, R.cy(0), 's'); R.put('round_fridge', R.cx(2) + 0.6, R.cy(0), 's'); R.block(2, 0, 1, 1, 2.4, 1.2, 1.2);
        R.put('metal_shelving', 10.2, 5.25, 'w'); R.put('psx_supply_crate_1', 6.4, 6.5, 's'); R.put('psx_supply_crate_1_1', 5.9, 6.55, 's');
        [[5.25, 3.5], [5.25, 12.25]].forEach(v => R.put('psx_ceiling_lamp_1_on', v[0], v[1], 's', { y: R.H - 0.2 }));
        /* THE SECOND PASS: butter-yellow walls over white subway tile, a bright tiled ceiling, flour sacks, the pots on the bench, a menu board, warm pendants */
        R.liner({ key: K.plaster, tint: 0xf6dc9c, gain: 1.5 }, { key: 'urban:TileGeneric1a', tint: 0xfff8ec, gain: 1.45 }, { key: 'urban:FibreCeilingTile1a', tint: 0xfff2dc, gain: 1.4, glow: 0.5 }, { dadoH: 1.35, rail: 0x7c4a2c });
        [[0.75, 6.35, 0], [1.45, 6.45, 1], [0.7, 5.6, 2]].forEach(v => R.put('meshy_burlap_sack', v[0], v[1], 's', { face: [10, 200, 95][v[2]], h: 0.7 }));   // flour, in the bakehouse corner
        R.put('stock_pots', R.cx(0), R.cy(1), 's', { y: 0.78 });
        R.put('bread_rack', 5.95, 7.45, 's', { h: 1.9 });                                                                           // behind the counter, on the bakehouse wall (Entertainment's model)
        R.put('chalkboard', 10.0, 12.0, 'w', { mount: 1.3 });                                                                            // the menu, on the shop's wall
        R.put('wall_clock', 3.5, 7.4, 's', { mount: 2.2 });
        [R.cx(0), R.cx(2)].forEach(X => R.lamp(X, R.cy(4), 0.6, 0.6, 0xffd9a0)); R.lamp(R.cx(1), R.cy(2), 2.4, 0.4, 0xfff0d0);
        R.box(R.cx(1), 0.05, R.cy(3, 2), 3.3, 0.02, 6.8, 'urban:TileGeneric3a', 0xe8d8c0);                                          // the shop floor, a warmer tile up the way
    });

    /* THE BOXING GYM, 5 x 5 squares: the ring on 2 x 2 squares, a bag a square down the left wall, the weights in the back right corner */
    inside('P03-00-B1', 0, 0, R => {
        const rx = R.cx(1, 2), ry = R.cy(1, 2), RD = 0xb02828, BL = 0x2c4c9c;
        R.put('boxing_ring', rx, ry, 's');                                                                                  // THE SECOND PASS: the ring is a model now (Meshy, 2 x 2 squares)
        R.block(1, 1, 2, 2, 6.7, 6.7, 2.4);
        for (let r = 1; r <= 3; r++) { const X = R.cx(0), Y = R.cy(r);                                                      // the heavy bags, each on a bracket off the wall
            R.box(X / 2 + 0.2, 3.25, Y, X - 0.4, 0.12, 0.12, K.metal, 0x40444c); R.box(0.42, 2.6, Y, 0.12, 0.8, 0.5, K.metal, 0x40444c); R.box(X, 2.1, Y, 0.03, 1.15, 0.03, null, 0x808890);
            R.put('punching_bag', X, Y, ['e', 'n', 'e'][r - 1], { y: 0.95 }); R.block(0, r, 1, 1, 0.7, 0.7, 2.2); }              // THE SECOND PASS: the bag is a model, its chains up to the bracket
        R.put('locker', 1.75 - 0.7, R.cy(0), 's'); R.put('locker', 1.75, R.cy(0), 's'); R.put('locker', 1.75 + 0.7, R.cy(0), 's'); R.put('locker', 5.25 - 0.7, R.cy(0), 's'); R.put('locker', 5.25, R.cy(0), 's'); R.put('locker', 5.25 + 0.7, R.cy(0), 's');
        R.block(0, 0, 2, 1, 6.2, 0.8, 1.9);
        R.put('dumbbell_rack', R.cx(4), R.cy(0), 's'); R.block(4, 0, 1, 1, 2.7, 0.9, 1.3);                                   // THE SECOND PASS: the rack and the bench press are models
        R.put('weight_bench', R.cx(4), R.cy(1), 's'); R.block(4, 1, 1, 1, 2.2, 1.9, 1.2);
        R.cell('steel_table', 4, 4, 'w'); [15.2, 15.75, 16.3].forEach(X => R.put('decor_trophy_cup', X, 16.95, 'n', { y: 1.5 })); R.box(15.75, 1.45, 16.97, 1.8, 0.05, 0.3, K.wood, 0x8c6844);   // the front desk, the trophy shelf
        R.wq('r', 0, 8.75, 0.5, 6, 2.2, 'urban:GlassWindowSquare1a', 0xcfe0e8, { glow: 0.15 });                              // the mirror wall (on the coat: it stood inside the wall, facing out)
        [5.1, 5.9, 8.1, 8.9].forEach(X => R.put('folding_chair', X, 10.9, 'n'));                                             // ringside, tight to the ring
        R.put('meshy_water_cooler', 0.4, 17.1, 'e'); [14.6, 16.2].forEach((Y, i) => R.put('metro_poster_' + (i + 2), 0.1, Y, 'e', { y: 1.4 }));
        [[12.25, 5], [12.25, 12.25], [5.25, 15.75]].forEach(v => R.put('psx_ceiling_lamp_1_on', v[0], v[1], 's', { y: R.H - 0.2 }));
        /* THE SECOND PASS: bare brick over an oxblood band, a tin ceiling on steel beams, a light rig over the ring, the speed bags, the gloves on their hooks */
        R.liner(null, { key: K.plaster, tint: 0x7a2420, gain: 1.25 }, { key: K.metal, tint: 0xa8acb0, gain: 1.3, glow: 0.3 }, { dadoH: 1.4, rail: 0x1c1c20 });
        R.box(R.W / 2, R.H - 0.5, 5.25, R.W - 0.6, 0.44, 0.22, K.metal, 0x30343a, { n: 3, step: [0, 0, 3.5] });                     // the steel beams
        { const y = 4.6; [-3.2, 3.2].forEach(s => { R.box(rx + s, y, ry, 0.12, 0.12, 6.5, null, 0x202226); R.box(rx, y, ry + s, 6.5, 0.12, 0.12, null, 0x202226); });   // the light rig over the ring, on its chains
            [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]].forEach(v => { R.box(rx + v[0], y + 0.12, ry + v[1], 0.02, R.H - y - 0.2, 0.02, null, 0x808488); });
            [-3.2, 3.2].forEach(s => { R.lamp(rx + s, ry, 0.3, 4.2, 0xfff6e8, { y: y - 0.02, rim: 0x202226 }); R.lamp(rx, ry + s, 4.2, 0.3, 0xfff6e8, { y: y - 0.02, rim: 0x202226 }); }); }
        [7.6, 10.4].forEach(X => R.put('speed_bag', X, 0.68, 's', { y: 1.25 }));                                               // on the back wall between the lockers and the rack
        R.put('boxing_gloves', 0.45, R.cy(4) - 0.6, 'e', { y: 1.45 }); R.put('boxing_gloves', 9.0, 0.4, 's', { y: 2.35 }); R.put('boxing_gloves', 17.05, 15.0, 'w', { y: 1.6 });
        R.wq('b', 9.0, 0, 3.0, 6.0, 0.8, 'txt:BOXING|#f4ead8|#7a2420|7.5', 0xffffff, { glow: 0.25 });                                 // the trade's word, high on the back wall
        R.box(R.cx(4), 0.05, R.cy(0, 2), 3.3, 0.03, 6.8, 'urban:RubberNonSlip1a', 0x40444a, { gain: 1.2 });                          // rubber under the weights
        [[R.cx(0), 8.75], [R.cx(4) - 0.6, 12.25], [8.75, 15.75]].forEach(v => R.lamp(v[0], v[1], 2.0, 0.3, 0xf4f8ff));
    });

    /* THE PAWNSHOP, 5 x 3 squares: the barred counter across the middle row, the last square the way through */
    inside('P02-03-B1', 0, 0, R => {
        const cx = R.cx(0, 4), cy = R.cy(1);
        counter(R, cx, cy, 13.6, 0.9, K.wood, 0x7c5838, 0x3c3c40); R.cyl(0.3, 1.0, cy - 0.3, 0.02, 1.5, null, 0x30343c, { n: 68, step: [0.2, 0, 0], seg: 5 }); R.box(cx, 2.5, cy - 0.3, 13.6, 0.06, 0.06, null, 0x30343c);
        R.block(0, 1, 4, 1, 13.8, 1.1, 2.6); R.put('cash_register', 6.0, cy + 0.05, 's', { y: 1.02 });
        R.cell('round_cabinet', 0, 0, 's');
        [4.6, 6.6, 8.6, 10.6, 12.6].forEach((X, i) => R.put(i === 2 ? 'west_dresser' : 'psx_shelf_mp_' + [2, 3, 5, 6, 7][i], X, i === 2 ? 0.6 : 0.3, 's'));           // the stock on the back wall
        R.put('psx_display_cabinet_mp_2', R.cx(0), R.cy(2) - 0.68, 'e'); R.put('psx_display_cabinet_mp_2', R.cx(0), R.cy(2) + 0.68, 'e'); R.block(0, 2, 1, 1, 1.0, 2.8, 2.2);   // THE SECOND PASS: side by side, glass to the shop floor (they stood one behind the other)
        [7.6, 8.4, 9.2].forEach(Y => R.put('instrument_guitar', 17.3, Y, 'w', { y: 1.2 }));
        R.put('meshy_tube_tv', 16.9, 0.5, 's'); R.put('tube_tv', 16.9, 0.5, 's', { y: 0.56 }); R.put('retro_radio', 16.2, 0.4, 's');
        R.put('psx_armchair_1', 16.7, 9.8, 'w'); R.put('west_painting_mesa', 2.6, 10.3, 'n', { y: 1.6 });
        /* THE WESTERN PACK (2026-11-30, mondo: "Go ahead and add these to those other places you said"; data.js `west_*`): pawned furniture. The crockery dresser
           stands in the stock behind the bars (above) and the mesa oil hangs for the PSX picture; two bookcases on the front wall right of the door,
           a stag's head over them, two tonics on the counter. */
        R.put('west_bookcase', 12.2, 9.95, 'n'); R.put('west_bookcase', 13.9, 9.95, 'n'); R.put('west_deer_head', 13.0, 10.3, 'n', { y: 2.45 });
        R.put('west_tonic_purple', 9.2, cy + 0.1, 's', { y: 1.02 }); R.put('west_tonic_green', 9.5, cy - 0.05, 's', { y: 1.02 }); R.put('clock', 4.4, 10.3, 'n', { y: 1.8 });
        [[8.75, 1.75], [8.75, 8.75]].forEach(v => R.put('psx_ceiling_lamp_1_on', v[0], v[1], 's', { y: R.H - 0.2 }));
        /* THE SECOND PASS: bottle-green walls over a dark wood dado, a pressed-tin ceiling, a jewellery case on the shop floor, the trade's words in neon */
        R.liner({ key: K.plaster, tint: 0x46705a, gain: 1.25 }, { key: K.wood, tint: 0x5a3c28, gain: 1.3 }, { key: 'urban:TileGeneric3a', tint: 0xe0d0a8, gain: 1.3, glow: 0.35 }, { dadoH: 1.1, rail: 0xb08840 });
        R.cell('jewelry_case', 1, 2, 's'); R.block(1, 2, 1, 1, 1.7, 0.9, 1.0);                                                       // the way through stays the door's row and the last column
        R.wq('b', 4.2, 0, 3.1, 3.2, 0.7, 'txt:WE BUY GOLD|#ffd040||4.6', 0xffffff, { glow: 1, kind: 'over' });
        R.wq('b', 13.3, 0, 3.1, 2.6, 0.75, 'txt:PAWN|#ff5068||3.5', 0xffffff, { glow: 1, kind: 'over' });
        [4.6, 8.6, 12.6].forEach(X => R.lamp(X, 1.2, 1.2, 0.25, 0xfff0c8));                                                       // over the stock
        [R.cx(1), R.cx(3)].forEach(X => R.lamp(X, R.cy(2), 0.6, 0.6, 0xffe2a8));
    });

    /* THE COMMUNITY KITCHEN, 8 x 3 squares: the hall (5 tables, a table a square), the serving line, the kitchen; the middle row is the walkway */
    inside('P00-01-B1', 0, 0, R => {
        [[0, 0], [2, 0], [4, 0], [0, 2], [4, 2]].forEach(v => { R.cell('psx_table_large_2', v[0], v[1], 's'); [-0.9, 0, 0.9].forEach(dx => { R.put('cafeteria_chair', R.cx(v[0]) + dx, R.cy(v[1]) - 0.85, 's'); R.put('cafeteria_chair', R.cx(v[0]) + dx, R.cy(v[1]) + 0.85, 'n'); }); R.block(v[0], v[1], 1, 1, 3.0, 2.4, 1.0); });
        R.put('steam_table', R.cx(5), R.cy(0), 'w'); R.put('steam_table', R.cx(5), R.cy(1), 'w'); R.block(5, 0, 1, 2, 1.4, 6.6, 1.2);   // THE SECOND PASS: the serving line is two steam tables (models)
        R.put('kitchen_range', R.cx(6, 2) - 0.85, R.cy(0), 's'); R.put('kitchen_range', R.cx(6, 2) + 0.85, R.cy(0), 's'); R.block(6, 0, 2, 1, 3.4, 1.2, 1.2); R.put('pot_rack', R.cx(6, 2), R.cy(0) + 0.5, 's', { y: 2.3 });
        R.cell('sink_row', 7, 1, 'w');
        R.put('round_fridge', R.cx(7) - 0.6, R.cy(2), 'n'); R.put('round_fridge', R.cx(7) + 0.6, R.cy(2), 'n'); R.block(7, 2, 1, 1, 2.4, 1.2, 1.2);
        R.put('metal_shelving', 22.75, 10.2, 'n'); [22.2, 22.5, 22.8, 23.1].forEach((X, i) => R.put('psx_canned_food_mp_' + (1 + i % 4), X, 10.2, 'n', { y: 1.0 }));
        R.put('mop_bucket', 27.5, 9.9, 'w'); R.put('chalkboard', 11.4, 10.38, 'n', { y: 0.95 }); R.put('meshy_water_cooler', 3.9, 10.1, 'n'); R.put('mall_bin', 13.6, 10.1, 'n');
        [5.25, 12.25, 22.75].forEach(X => R.put('psx_ceiling_lamp_1_on', X, 5.25, 's', { y: R.H - 0.2 }));
        /* THE SECOND PASS: warm mustard walls over pale tile, a bright tiled ceiling, the pots on the range, the day's word over the line */
        R.liner({ key: K.plaster, tint: 0xf0d48c, gain: 1.5 }, { key: 'urban:TileGeneric1a', tint: 0xdcecf0, gain: 1.4 }, { key: 'urban:FibreCeilingTile1a', tint: 0xffffff, gain: 1.4, glow: 0.5 }, { dadoH: 1.3, rail: 0x7c4a2c });
        R.put('stock_pots', R.cx(6, 2) - 0.85, R.cy(0) - 0.1, 's', { y: 0.92 }); R.put('stock_pots', R.cx(6, 2) + 0.85, R.cy(0) - 0.1, 's', { y: 0.92, face: 200 });
        R.wq('b', R.cx(5), 0, 1.9, 3.2, 0.65, 'txt:HOT MEALS|#3c2a1a|#f4e8c8|4.9', 0xffffff, { glow: 0.3 });
        [R.cx(0), R.cx(2), R.cx(4)].forEach(X => [R.cy(0), R.cy(2)].forEach(Y => { if (X === R.cx(2) && Y === R.cy(2)) return; R.lamp(X, Y, 1.6, 0.35, 0xfff2d8); }));
        R.lamp(R.cx(6, 2), R.cy(1), 2.6, 0.3, 0xf4f8ff);
    });

    /* THE DOJO, 9 x 3 squares: the mat on 5 x 2 squares (walked), the shrine at the west end, the drum and the posts at the east end */
    inside('P03-01-B1', 0, 0, R => {
        const mx = R.cx(2, 5), my = R.cy(0, 2);
        R.box(mx, 0, my, 17.5, 0.06, 7, K.stucco, 0xcdbf82); R.box(R.cx(2) - 1.75, 0, my, 0.05, 0.07, 7, null, 0x3c4a2c, { n: 11, step: [1.75, 0, 0] }); R.box(mx, 0, my - 3.5, 17.5, 0.07, 0.05, null, 0x3c4a2c, { n: 3, step: [0, 0, 3.5] });   // the mat, its seams on the squares
        R.cell('stone_altar', 0, 1, 'e'); R.put('candle', R.cx(0) - 0.2, R.cy(1) - 0.5, 'e', { y: 1.0 }); R.put('candle', R.cx(0) - 0.2, R.cy(1) + 0.5, 'e', { y: 1.0 }); R.put('cnd_clump_4', R.cx(0) + 0.9, R.cy(1) - 1.3, 'e', { noLight: true }); R.put('cnd_clump_5', R.cx(0) + 0.9, R.cy(1) + 1.3, 'e', { noLight: true });   // the shrine's candles on the floor (mondo's PSX candles, 11-30)
        R.put('holy_tapestry', 0.12, R.cy(1), 'e', { mount: 0.55, h: 2.4 }); R.put('potted_plant', 0.45, 10.0, 'e'); R.put('potted_plant', 0.45, 0.5, 'e');
        [9, 10.2, 11.4, 12.6].forEach(X => R.put('psx_sword_mp_1', X, 0.14, 's', { y: 1.6 })); R.box(10.8, 1.5, 0.42, 4.6, 0.08, 0.1, K.wood, 0x5c3c24);   // the sword rack
        R.put('banner', 18.4, 0.14, 's', { mount: 0.5, h: 2.4 });
        R.cell('instrument_drum', 8, 0, 'w', { h: 1.5 }); R.box(R.cx(8), 0, R.cy(0), 1.6, 0.5, 1.2, K.wood, 0x5c3c24); R.block(8, 0, 1, 1, 2.0, 2.0, 1.8);
        [[7, 0], [8, 1]].forEach(v => { R.cell('wing_chun_dummy', v[0], v[1], 'w'); R.block(v[0], v[1], 1, 1, 1.0, 1.0, 1.8); });   // THE SECOND PASS: the striking posts are wooden dummies (models)
        R.cell('psx_shelf_mp_4_1', 3, 2, 'n'); R.block(3, 2, 1, 1, 2.6, 0.8, 1.2); { const X = R.cx(5), Y = R.cy(2); R.box(X, 0.4, Y, 2.8, 0.07, 0.45, K.wood, 0x8c6844); [-1.2, 1.2].forEach(s => R.box(X + s, 0, Y, 0.08, 0.4, 0.4, K.wood, 0x5c3c24)); R.block(5, 2, 1, 1, 2.9, 0.6, 0.6); }   // a plain wooden bench
        R.cell('coffee_table', 8, 2, 's'); R.put('teapot', R.cx(8), R.cy(2), 's', { y: 0.47, h: 0.25 }); R.block(8, 2, 1, 1, 1.2, 1.2, 0.6);
        [10.5, 15.75, 21].forEach(X => R.put('meshy_hanging_lantern', X, 3.5, 's', { y: 2.5 }));
        /* THE SECOND PASS: paper-white walls in a dark timber frame, a plank ceiling on beams, the taiko by the door, the practice weapons racked, warm paper lights */
        R.liner({ key: K.plaster, tint: 0xf4ecd8, gain: 1.45 }, { key: K.wood, tint: 0x5c3c24, gain: 1.3 }, { key: K.wood, tint: 0xb89062, gain: 1.25, glow: 0.35 }, { dadoH: 0.9, rail: 0x2c1c10 });
        for (let i = 1; i < 9; i++) { const X = i * 3.5; R.box(X, 0, 0.36, 0.2, R.H, 0.12, K.wood, 0x4a3020); if (Math.abs(X - R.doorX) > 1.2) R.box(X, 0, R.D - 0.36, 0.2, R.H, 0.12, K.wood, 0x4a3020); }   // the posts of the frame, on the square lines
        R.box(R.W / 2, 2.3, 0.33, R.W - 0.6, 0.12, 0.08, K.wood, 0x4a3020); R.box(R.W / 2, R.H - 0.34, 5.25, R.W - 0.6, 0.28, 0.24, K.wood, 0x4a3020, { n: 1 });   // the head rail, the ridge beam
        R.cell('taiko_drum', 6, 2, 'n'); R.block(6, 2, 1, 1, 1.4, 1.4, 1.3);                                                       // the taiko, by the door; (7, 2) is reached from the mat
        R.put('dojo_weapon_rack', R.cx(1), R.D - 0.62, 'n'); R.put('dojo_weapon_rack', R.cx(7) + 0.7, R.D - 0.62, 'n');
        [R.cx(2, 5) - 5.25, R.cx(2, 5) + 5.25].forEach(X => R.lamp(X, R.cy(1), 1.1, 1.1, 0xffe4b8));
        [R.cx(2) + 1.75, R.cx(4) - 1.75, R.cx(4) + 1.75, R.cx(6) - 1.75].forEach((X, i) => R.put('paper_lantern', X, R.cy(1) + (i % 2 ? 1.2 : -1.2), 's', { y: 2.35, h: 0.6 }));   // paper lanterns over the mat's seams (Entertainment's model) R.lamp(R.cx(0), R.cy(1), 0.8, 0.8, 0xffd8a0); R.lamp(R.cx(8), R.cy(1), 0.8, 0.8, 0xffd8a0);
    });

    /* THE GARAGE, 8 x 6 squares from (0, 1): three cars, each a square wide and two long, the workbenches in the back strip, the office on 2 x 2 squares */
    inside('P02-02-B1', 0, 1, R => {
        const DK = 0x30343c, YL = 0xd8a020;
        { const X = R.cx(1), Y = R.cy(0, 2);                                                                                // the two-post lift (THE SECOND PASS: a model), a car up on its arms
            R.put('car_lift', X, Y, 's'); R.put('car_pack_2', X, Y, 's', { y: 1.0, floor: false }); R.block(1, 0, 1, 2, 3.2, 5.2, 0.98); }   // a car stands on what is under it: the block's top is the height the lift's arms hold it at
        R.put('car_pack_3', R.cx(3), R.cy(0, 2), 's'); R.put('crashed_car', R.cx(5), R.cy(0, 2), 's');
        for (let i = 0; i < 4; i++) { const X = 3.3 + i * 4.7; R.box(X, 0, 0.5, 4.4, 0.85, 0.8, K.metal, 0x687078); R.box(X, 0.85, 0.5, 4.5, 0.05, 0.9, K.wood, 0x8c6844); }   // the workbenches in the back strip
        R.put('psx_car_battery_1', 2.2, 0.5, 's', { y: 0.92 }); R.put('psx_hand_saw_1', 6.6, 0.5, 's', { y: 0.92 }); R.put('psx_screwdriver_mp_1', 8.2, 0.5, 's', { y: 0.92 }); R.put('psx_car_battery_1', 12.4, 0.5, 's', { y: 0.92 }); R.put('psx_jerrycan_1', 16.8, 0.5, 's', { y: 0.92 });
        ghost(R.fr, R.lx(10.35), R.lz(0.5), 19, 0.95, 1.0);
        { const X = R.cx(7), Y = R.cy(0); [[-0.5, -0.5, 1.12, 20], [0.5, -0.5, 0.9, 140], [-0.5, 0.5, 0.68, 75], [0.5, 0.5, 1.12, 300]].forEach(v => R.put('tire_stack', X + v[0], Y + v[1], 's', { h: v[2], face: v[3] })); R.block(7, 0, 1, 1, 2.2, 2.2, 1.2); }   // the tyre stacks (THE SECOND PASS: models)
        [[-0.5, -0.4, 1], [0.5, -0.4, 2], [0, 0.5, 3]].forEach(v => R.put('psx_metal_barrel_mp_' + v[2], R.cx(0) + v[0], R.cy(3) + v[1], 's')); R.block(0, 3, 1, 1, 2.0, 2.0, 1.1);
        [[-0.6, -0.5, 'psx_wooden_crate_2'], [0.6, -0.5, 'psx_wooden_crate_3'], [0, 0.6, 'psx_wooden_crate_4']].forEach(v => R.put(v[2], R.cx(0) + v[0], R.cy(4) + v[1], 's')); R.block(0, 4, 1, 1, 2.4, 2.4, 1.0);
        R.cell('metro_bench', 1, 5, 'n'); R.cell('vending_machine', 5, 5, 'n'); R.block(5, 5, 1, 1, 1.2, 1.0, 1.9);
        R.put('metal_shelving', 0.3, 9.75, 'e'); R.put('psx_jerrycan_1', 0.3, 9.4, 'e', { y: 1.0 }); R.put('psx_jerrycan_1_1', 0.3, 10.1, 'e', { y: 1.0 }); R.put('breaker_panel', 27.85, 8, 'w', { y: 1.25 });
        R.box(24.5, 0, 15, 7, 2.9, 0.2, K.plaster, 0xd8d0c0); ghost(R.fr, R.lx(24.5), R.lz(15), 7, 0.3, 2.9);              // the office: its north wall, its west wall by the door's row
        R.box(21, 0, 20.25, 0.2, 2.9, 3.5, K.plaster, 0xd8d0c0); ghost(R.fr, R.lx(21), R.lz(20.25), 0.3, 3.5, 2.9);
        R.a.quad(R.lx(24.5), 1.0, R.lz(14.88), 3, 1.3, 180, K.winS, 0xcfe0e8, { uv: 'fit' });
        R.cell('exec_desk', 7, 4, 'w'); R.put('office_chair', R.cx(7) + 0.95, R.cy(4), 'w'); R.put('cash_register', R.cx(7), R.cy(4) - 0.7, 'w', { y: 0.78 }); R.put('filing_cabinet', 27.6, 21.5, 'w'); R.put('punch_clock', 21.2, 20.25, 'e', { y: 1.3 });
        [[5.25, 11], [12.25, 4.5], [19.25, 11], [12.25, 18.75], [24.5, 18.5]].forEach(v => R.put('psx_ceiling_lamp_1_on', v[0], v[1], 's', { y: v[0] > 22 ? 2.7 : R.H - 0.2 }));
        /* THE SECOND PASS: pale walls over a blue band, a lit tin ceiling, yellow bay lines, the tool chests, the engine crane by the wreck, strip lights on chains */
        R.liner({ key: K.plaster, tint: 0xdcdcd0, gain: 1.35 }, { key: K.plaster, tint: 0x2c5a80, gain: 1.3 }, { key: K.metal, tint: 0xb8bcc0, gain: 1.3, glow: 0.35 }, { dadoH: 1.2, rail: 0xd8a020 });
        [3.5, 7, 10.5, 14, 17.5, 21].forEach(X => R.box(X, 0, R.cy(0, 2), 0.12, 0.06, 6.6, null, YL));                               // the bay lines, on the square lines
        R.box(R.cx(0, 7), 0, 8.0, 24.4, 0.06, 0.12, null, YL);
        R.put('tool_chest', 20.4, 0.55, 's'); R.put('tool_chest', 21.25, 0.55, 's');                                                // in the back strip, past the benches
        R.cell('engine_hoist', 7, 1, 'w'); R.block(7, 1, 1, 1, 1.6, 2.2, 2.0);                                                        // beside the wreck's bay; col 6 and the rows under stay the way to the office
        R.put('metro_poster_4', 0.4, 5.0, 'e', { y: 1.6 }); R.put('wall_clock', 12.25, 0.4, 's', { mount: 3.2 });
        [[R.cx(1), 4.75], [R.cx(3), 4.75], [R.cx(5), 4.75], [R.cx(2), 12.5], [R.cx(4), 12.5], [R.cx(6), 9.5]].forEach(v => { R.lamp(v[0], v[1], 0.3, 2.6, 0xf2f8ff, { y: 5.2, rim: 0x505458 }); R.box(v[0], 5.2, v[1] - 1.0, 0.02, R.H - 5.2, 0.02, null, 0x707478); R.box(v[0], 5.2, v[1] + 1.0, 0.02, R.H - 5.2, 0.02, null, 0x707478); });
    });

    /* ════════ THE BEDROOMS (11-14; mondo picked "District threads add them" 02:21 on the residents thread's card; brief: project files
       disaster-city-residents/bedrooms-brief.md). The four Southside homes open as walk-ins, each with its bedrooms on the GROUND floor under a
       ceiling of its own (`R.H` a storey, the house above stays shut). Southside has no other home that can open (the townhouses and the walk-up
       flats are roof walks, the homes row is pack houses), so their five residents move in here: the Ki fighter + the Swordfighter to the row
       house, the Cult leader to the tenement, the Gangster + the Homosapien to apartments A. One bed a sleeper (the residents' code takes any
       /bed|cot/ prop inside the home at ground level). THE SQUARES: a bed / desk / sofa / tv stand centred on its square on a ghost; the
       partitions on the square lines, a doorway a whole square; bedside tables, lamps, rugs, candles free decor. ════════ */
    /* a partition from (x0, y0) to (x1, y1) on a square line, the doorways `gaps` ([from, to] along it) left open: a wall part + its ghost */
    const part = (R, x0, y0, x1, y1, gaps, tint) => {
        const alongX = Math.abs(y1 - y0) < 0.01, a0 = alongX ? x0 : y0, a1 = alongX ? x1 : y1, cuts = [[a0, a0]].concat((gaps || []).slice().sort((p, q) => p[0] - q[0]), [[a1, a1]]);
        for (let i = 0; i < cuts.length - 1; i++) { const s0 = cuts[i][1], s1 = cuts[i + 1][0]; if (s1 - s0 < 0.05) continue;
            const m = (s0 + s1) / 2, L = s1 - s0, X = alongX ? m : x0, Y = alongX ? y0 : m, w = alongX ? L : 0.14, d = alongX ? 0.14 : L;
            R.box(X, 0, Y, w, R.H, d, K.plaster, tint, { gain: 1.4 }); R.box(X, 0, Y, w + (alongX ? 0 : 0.03), 0.12, d + (alongX ? 0.03 : 0), K.wood, 0x4a3424);   // the wall, its skirting
            ghost(R.fr, R.lx(X), R.lz(Y), Math.max(w, 0.2), Math.max(d, 0.2), R.H); }
    };
    const bed = (R, key, c, r, dir) => { R.cell(key, c, r, dir); R.block(c, r, 1, 1, dir === 'e' || dir === 'w' ? 1.6 : 2.8, dir === 'e' || dir === 'w' ? 2.8 : 1.6, 0.9); };   // the long side along the wall
    const bedside = (R, X, Y, dir, top) => { R.put('psx_bedside_table_1', X, Y, dir); if (top) R.put(top, X, Y, dir, { y: 0.64 }); };
    const check = (R, id, col) => { const c = Math.floor(R.doorX / SQ); if (c !== col) throw new Error('southside bedrooms: ' + id + ' door in column ' + c + ', the plan wants ' + col); };

    /* APARTMENTS A, 8 x 4 squares: three bedrooms at the back (the Priest; the Gangster; the Homosapien), the hall across row 2, the lobby by the door */
    inside('P00-01-B2', 0, 0, R => {
        R.H = 3.3; check(R, 'P00-01-B2', 3); const WL = 0xead8bc;
        R.liner({ key: K.plaster, tint: WL, gain: 1.45 }, { key: K.wood, tint: 0x6a4a30, gain: 1.3 }, { key: 'urban:FibreCeilingTile1a', tint: 0xfff4e0, gain: 1.4, glow: 0.45 }, { dadoH: 0.9, rail: 0x4a3424 });
        part(R, 0, 7, 28, 7, [[3.5, 7], [14, 17.5], [21, 24.5]], WL); part(R, 10.5, 0, 10.5, 7, [], WL); part(R, 17.5, 0, 17.5, 7, [], WL);
        // the Priest: a plain bed, a cross over it, a candle and a book by it, an armchair to read in
        bed(R, 'psx_bed_5_1', 0, 0, 'e'); bedside(R, 2.95, 0.75, 's', 'candle'); R.put('psx_book_mp_1', 2.85, 0.65, 's', { y: 0.66, face: 30 });
        R.put('psx_cross_1', 1.75, 0.4, 's', { y: 1.75 }); R.cell('psx_armchair_1', 2, 0, 'w'); R.block(2, 0, 1, 1, 1.1, 1.1, 1.0); R.put('rug_round', 5.0, 4.9, 's');
        R.lamp(5.25, 3.5, 0.6, 0.6, 0xffe2b0);
        // the Gangster: the bed, the tube TV on its stand facing it, a poster
        bed(R, 'psx_bed_5_3', 3, 0, 'e'); bedside(R, 13.55, 0.75, 's', 'psx_lamp_1_on'); R.cell('psx_tv_table_1', 4, 0, 'w'); R.block(4, 0, 1, 1, 0.7, 1.8, 0.9);
        R.put('tube_tv', R.cx(4) - 0.05, R.cy(0), 'w', { y: 0.74 }); R.put('metro_poster_5', 17.0, 4.6, 'w', { y: 1.4 }); R.put('shag_rug', 14.0, 4.6, 's', { r: 1.0, color: 0x6c1c24 });
        R.lamp(14.0, 3.5, 0.6, 0.6, 0xffd8a0);
        // the Homosapien: the bed, a desk with its books, a chair
        bed(R, 'psx_bed_1', 7, 0, 'w'); bedside(R, 25.1, 0.75, 's', 'table_lamp'); R.cell('school_desk', 5, 0, 's'); R.block(5, 0, 1, 1, 1.2, 0.9, 0.8);
        R.put('psx_book_mp_4', R.cx(5) - 0.2, R.cy(0), 's', { y: 0.76 }); R.put('psx_book_mp_7', R.cx(5) + 0.25, R.cy(0) - 0.1, 's', { y: 0.76, face: 70 }); R.put('office_chair', R.cx(5), R.cy(0) + 0.95, 'n');
        R.put('potted_plant', 27.4, 6.4, 's'); R.lamp(22.75, 3.5, 0.6, 0.6, 0xffe2b0);
        // the hall + the lobby: the mailboxes by the door, a sofa, a plant, a notice board
        R.put('mailbox_bank', 8.4, R.D - 0.4, 'n', { y: 0.9 }); R.cell('psx_sofa_1', 6, 3, 'n'); R.block(6, 3, 1, 1, 2.7, 1.1, 1.0); R.put('potted_plant', 0.6, 13.4, 's');
        R.put('notice_board', 19.6, R.D - 0.4, 'n'); [5.25, 14, 22.75].forEach(X => R.lamp(X, 8.75, 1.6, 0.35, 0xfff0d0)); R.lamp(12.25, 12.25, 0.6, 0.6, 0xffe2b0);
    });

    /* APARTMENTS B, 7 x 4 squares: the Nun's bedroom at the back left, a lounge open to the hall, the lobby by the door */
    inside('P00-02-B2', 0, 0, R => {
        R.H = 3.3; check(R, 'P00-02-B2', 4); const WL = 0xd8e2e2;
        R.liner({ key: K.plaster, tint: WL, gain: 1.45 }, { key: 'urban:TileGeneric1a', tint: 0xf4f0e6, gain: 1.4 }, { key: 'urban:FibreCeilingTile1a', tint: 0xffffff, gain: 1.4, glow: 0.45 }, { dadoH: 1.0, rail: 0x5a6a70 });
        part(R, 0, 7, 10.5, 7, [[3.5, 7]], WL); part(R, 10.5, 0, 10.5, 7, [], WL);
        // the Nun: a narrow bed, the cross over it, a candle, a plant on the sill
        bed(R, 'psx_bed_1', 0, 0, 'e'); bedside(R, 2.95, 0.75, 's', 'candle'); R.put('psx_cross_1', 1.75, 0.4, 's', { y: 1.75 }); R.put('psx_book_mp_2', 2.85, 0.6, 's', { y: 0.66 });
        R.put('potted_plant', 9.9, 0.6, 's'); R.put('rug_round', 6.0, 4.6, 's'); R.lamp(5.25, 3.5, 0.6, 0.6, 0xffe6c0);
        // the lounge: a sofa, the TV across from it
        R.cell('psx_sofa_1', 5, 0, 's'); R.block(5, 0, 1, 1, 2.7, 1.1, 1.0); R.cell('psx_tv_table_1', 5, 1, 'n'); R.block(5, 1, 1, 1, 1.8, 0.7, 0.9); R.put('tube_tv', R.cx(5), R.cy(1) + 0.05, 'n', { y: 0.74 });
        R.put('rug_office', R.cx(5), 3.9, 's'); R.put('potted_plant', 24.0, 0.6, 's'); [14, 21].forEach(X => R.lamp(X, 3.5, 0.6, 0.6, 0xfff0d0));
        // the hall + the lobby
        R.put('mailbox_bank', 12.0, R.D - 0.4, 'n', { y: 0.9 }); R.put('potted_plant', 0.6, 13.4, 's'); R.put('notice_board', 20.5, R.D - 0.4, 'n');
        [5.25, 15.75].forEach(X => R.lamp(X, 8.75, 1.6, 0.35, 0xfff0d0)); R.lamp(15.75, 12.25, 0.6, 0.6, 0xffe2b0);
    });

    /* THE TENEMENT, 8 x 4 squares: the Conspiracy theorist's room and the Cult leader's at the back, a store at the back right, the hall, the lobby */
    inside('P02-01-B1', 0, 0, R => {
        R.H = 3.1; check(R, 'P02-01-B1', 1); const WL = 0xc8b48c;
        R.liner({ key: K.plaster, tint: WL, gain: 1.3 }, { key: K.wood, tint: 0x4a3424, gain: 1.25 }, { key: 'urban:TileGeneric3a', tint: 0xd8ccb0, gain: 1.25, glow: 0.3 }, { dadoH: 1.0, rail: 0x2c2018 });
        part(R, 0, 7, 21, 7, [[3.5, 7], [14, 17.5]], WL); part(R, 10.5, 0, 10.5, 7, [], WL); part(R, 21, 0, 21, 7, [], WL);
        // the Conspiracy theorist: the bed, the boards of clippings, the desk with its terminal, the papers stacked in the corner
        bed(R, 'psx_bed_5_2', 0, 0, 'e'); bedside(R, 2.95, 0.75, 's', 'retro_radio'); R.cell('school_desk', 2, 0, 's'); R.block(2, 0, 1, 1, 1.2, 0.9, 0.8);
        R.put('crt_terminal', R.cx(2), R.cy(0) - 0.1, 's', { y: 0.76 }); R.put('office_chair', R.cx(2), R.cy(0) + 0.95, 'n');
        R.put('notice_board', 5.6, 0.4, 's'); R.put('notice_board', 10.1, 4.6, 'w'); R.put('newspaper_bundles', 9.9, 6.3, 's', { face: 20 }); R.put('newspaper_bundles', 0.7, 6.3, 's', { face: 110 });
        R.lamp(5.25, 3.5, 0.5, 0.5, 0xfff8e0);
        // the Cult leader: the bed, a ring of candles on the floor, candles round the room, low light
        bed(R, 'psx_bed_5_4', 5, 0, 'w'); bedside(R, 17.95, 0.75, 's', 'candle'); R.put('cnd_clump_5', 12.25, 2.6, 's');
        [[11.0, 0.6], [13.6, 0.6], [11.0, 6.4], [20.4, 6.4]].forEach(v => R.put('candle', v[0], v[1], 's')); R.put('shag_rug', 12.25, 2.6, 's', { r: 1.3, color: 0x3c1018 });
        R.lamp(14.0, 3.5, 0.5, 0.5, 0xff9a60);
        // the store: shelving on the back wall, a barrel, the papers that did not fit upstairs
        R.put('metal_shelving', 23.0, 0.45, 's'); R.put('metal_shelving', 26.0, 0.45, 's'); R.put('psx_metal_barrel_mp_1', 27.4, 6.4, 's'); R.put('newspaper_bundles', 22.0, 6.2, 's', { face: 60 }); R.lamp(24.5, 3.5, 0.5, 0.5, 0xf4f8ff);
        // the hall + the lobby
        R.put('mailbox_bank', 9.6, R.D - 0.4, 'n', { y: 0.9 }); R.put('notice_board', 16.0, R.D - 0.4, 'n'); [5.25, 14, 22.75].forEach(X => R.lamp(X, 8.75, 1.6, 0.3, 0xfff0d0));
    });

    /* THE ROW HOUSE, 4 x 5 squares: the hall up the door's column and across row 2; the Swordfighter's room back left, the Ki fighter's back
       right, the Firefighter's front right, a sitting corner front left */
    inside('P03-00-B2', 0, 0, R => {
        R.H = 3.1; check(R, 'P03-00-B2', 1); const WL = 0xf0e2c4;
        R.liner({ key: K.plaster, tint: WL, gain: 1.45 }, { key: K.wood, tint: 0x8a6440, gain: 1.3 }, { key: K.wood, tint: 0xc8a478, gain: 1.3, glow: 0.35 }, { dadoH: 0.9, rail: 0x5a3c24 });
        part(R, 3.5, 0, 3.5, 7, [[3.5, 7]], WL); part(R, 0, 7, 3.5, 7, [], WL);                                                         // the Swordfighter's
        part(R, 7, 0, 7, 7, [[3.5, 7]], WL); part(R, 7, 7, 14, 7, [], WL);                                                              // the Ki fighter's
        part(R, 7, 10.5, 14, 10.5, [], WL); part(R, 7, 10.5, 7, 17.5, [[10.5, 14]], WL);                                                // the Firefighter's
        // the Swordfighter: the bed, the blades racked on the wall
        bed(R, 'psx_bed_5_3', 0, 0, 'e'); [4.6, 5.4, 6.2].forEach(Y => R.put('psx_sword_mp_1', 0.4, Y, 'e', { y: 1.5 })); R.box(0.42, 1.4, 5.4, 0.1, 0.08, 2.4, K.wood, 0x5c3c24);
        R.lamp(1.75, 3.5, 0.5, 0.5, 0xffe2b0);
        // the Ki fighter: the bed, a mat to sit on, a candle, a plant
        bed(R, 'psx_bed_5_1', 3, 0, 'w'); bedside(R, 10.95, 0.75, 's', 'candle'); R.put('rug_round', 8.7, 4.9, 's'); R.put('candle', 9.6, 5.6, 's'); R.put('potted_plant', 13.4, 6.4, 's');
        R.lamp(10.5, 3.5, 0.6, 0.6, 0xffe6c0);
        // the Firefighter: the bed, the extinguisher on the wall, a lamp by the bed
        bed(R, 'psx_bed_1', 3, 4, 'w'); bedside(R, 10.95, 16.75, 'n', 'psx_lamp_1_on'); R.put('fire_extinguisher', 13.6, 12.2, 'w'); R.put('metro_poster_2', 13.65, 15.0, 'w', { y: 1.4 });
        R.lamp(10.5, 14.0, 0.6, 0.6, 0xffe2b0);
        // the sitting corner, the hall
        R.cell('psx_armchair_1', 0, 3, 'e'); R.block(0, 3, 1, 1, 1.1, 1.1, 1.0); R.put('retro_radio', 0.6, 16.9, 'n'); R.put('potted_plant', 0.6, 9.9, 's'); R.put('rug_round', 3.8, 8.8, 's');
        R.lamp(R.cx(1), 5.25, 0.35, 1.6, 0xfff0d0); R.lamp(8.75, 8.75, 1.6, 0.35, 0xfff0d0); R.lamp(R.cx(1), 14.0, 0.35, 1.6, 0xfff0d0);
    });

    /* ════════ DETROIT, THE STREET (mondo 11-15 12:19, the real-cities plan d-r): old cars (some on blocks), burn barrels, chain-link, power poles
       with sagging wires, hydrants, trash cans, a corner hot dog stand, weeds. Rule of the squares: what blocks (a car, a pole, the stand) stands
       centred on whole squares (a car fills two); what only dresses (a can, bags, weeds, a hydrant) sits off centre. No light: the barrel fires glow. */
    (() => {
        const S0 = 0, S1 = 48, cellAt = ctx.cellAt, gcc = ctx.gc, LV = (cx, cy) => (ctx.LEVELS ? ctx.LEVELS.grid[Math.floor(cy / 12)][Math.floor(cx / 12)] * ctx.LEVELS.M : 0);
        const near = (x, z, r) => props.some(p => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) || features.some(f => {
            if (f.k === 'arch' || f.k === 'texbuilding' || f.k === 'plateau' || f.k === 'rail' || (f.k === 'wall' && f.ghost && f.h >= 7.9)) return false;
            if (f.x0 != null) { for (let t = 0; t <= 6; t++) if (Math.abs(f.x0 + (f.x1 - f.x0) * t / 6 - x) < r + (f.w || 0) / 2 && Math.abs(f.z0 + (f.z1 - f.z0) * t / 6 - z) < r + (f.w || 0) / 2) return true; return false; }
            return f.x != null && Math.abs(f.x - x) < r + (f.w || 0) / 2 && Math.abs(f.z - z) < r + (f.d || 0) / 2; });
        const open = (cx, cy, ok) => cx >= S0 && cy >= S0 && cx < S1 && cy < S1 && ctx.free(cx, cy, ok || '.') && !inC(gcc(cx), gcc(cy)) && !near(gcc(cx), gcc(cy), 1.7);
        const hs = (cx, cy, k) => { let h = (cx * 73856093) ^ (cy * 19349663) ^ (k * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0); };
        const n = { cars: 0, blocks: 0, barrels: 0, cans: 0, bags: 0, weeds: 0, poles: 0, hyd: 0 };
        /* the fences: chain-link */
        features.forEach(f => { if (f.k === 'rail' && f.x0 < -84 && f.z0 < -84 && f.x1 <= -84 && f.z1 <= -84 && /^(wood_fence|spear|ranch)$/.test(f.model || '')) { f.model = 'wire_fence'; made.chain = (made.chain || 0) + 1; } });
        /* the hot dog stand on the corner of the avenue and the cross street */
        if (open(45, 15, 'P')) { prop('hot_dog_stand', gcc(45), gcc(15), 180); ctx.take(45, 15); }
        /* the power poles down the avenue's west kerb and behind the long walk, wires between */
        /* THE WIRES (2026-11-24, mondo: the pole wires "SHOULD be slanted but they step up"): a `wire` row; the tool strings it in its levels pass
           (bake-disaster-city.js THE STRUNG WIRES) from the crossarm of one pole to the next at the ground under EACH pole, every piece sheared along the
           sag. Was: eight level pieces at heights from the plots' levels, a stair. */
        const wires = (A, B) => {
            out.push({ k: 'arch', id: 'dc:R-wire-' + n.poles + '-' + Math.round(A.x) + '_' + Math.round(A.z), x: A.x, z: A.z, y: 0, rot: 0, parts: [],
                wire: { to: [r3(B.x - A.x), r3(B.z - A.z)], top: 9.9, sag: 1.5, offs: [-0.9, 0.9], tint: 0x16181c } });
        };
        const line = (cells, face) => { let last = null; cells.forEach(c => { if (!open(c[0], c[1], '.P')) { return; } const q = { x: gcc(c[0]), z: gcc(c[1]), g: LV(c[0], c[1]) };
            prop('power_pole', q.x, q.z, face); ctx.take(c[0], c[1]); n.poles++; if (last && Math.hypot(q.x - last.x, q.z - last.z) < 40) wires(last, q); last = q; }); };
        line([2, 9, 16, 23, 30, 37, 44].map(cy => [39, cy]), 90);
        line([7, 14, 21, 28, 35].map(cx => [cx, 43]), 0);
        /* the old cars: two squares each, nose to tail in a yard; every third on blocks */
        const CARS = ['car_pack_1', 'car_pack_6', 'car_pack_3', 'car_pack_5', 'car_pack_6', 'car_pack_2', 'car_pack_8', 'car_pack_4'];
        for (let cy = S0; cy < S1 - 1; cy++) for (let cx = S0; cx < S1 - 1; cx++) {
            if (hs(cx, cy, 1) % 11 !== 0 || n.cars >= 16) continue;
            const ew = hs(cx, cy, 2) % 2 === 0, bx = cx + (ew ? 1 : 0), by = cy + (ew ? 0 : 1);
            const tight = (qx, qy) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(d => 'ID'.indexOf(cellAt(qx + d[0], qy + d[1])) >= 0) || features.some(f => f.k === 'rail' && Math.abs((f.x0 + f.x1) / 2 - gcc(qx)) < Math.abs(f.x1 - f.x0) / 2 + 1.2 && Math.abs((f.z0 + f.z1) / 2 - gcc(qy)) < Math.abs(f.z1 - f.z0) / 2 + 1.2);
            if (!open(cx, cy) || !open(bx, by) || LV(cx, cy) !== LV(bx, by) || tight(cx, cy) || tight(bx, by)) continue;
            const x = (gcc(cx) + gcc(bx)) / 2, z = (gcc(cy) + gcc(by)) / 2, up = n.cars % 3 === 1, key = CARS[n.cars % CARS.length];
            prop(key, x, z, (ew ? 90 : 0) + (hs(cx, cy, 3) % 2) * 180, up ? { y: 0.32 } : {}); ctx.take(cx, cy); ctx.take(bx, by); n.cars++;
            if (up) { [[-0.75, -1.35], [0.75, -1.35], [-0.75, 1.35], [0.75, 1.35]].forEach(o => prop('cinder_block', x + (ew ? o[1] : o[0]), z + (ew ? o[0] : o[1]), 0, { floor: true })); n.blocks++; }
        }
        /* the burn barrels (a glow, no light), the cans, the bags, the weeds, a few more hydrants on the kerbs */
        for (let cy = S0; cy < S1; cy++) for (let cx = S0; cx < S1; cx++) {
            const h = hs(cx, cy, 5), ch = cellAt(cx, cy), x = gcc(cx), z = gcc(cy), ox = ((h >>> 4) % 5 - 2) * 0.42, oz = ((h >>> 8) % 5 - 2) * 0.42;
            const by = (c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].find(d => cellAt(cx + d[0], cy + d[1]) === c);
            if (ch === '.' && h % 41 === 0 && n.barrels < 9 && open(cx, cy)) {
                const bx = x + (ox > 0 ? 1.05 : -1.05), bz = z + (oz > 0 ? 1.05 : -1.05);
                prop('psx_metal_barrel_mp_' + (h >>> 3) % 4, bx, bz, 0, { floor: true });
                out.push({ k: 'arch', id: 'dc:R-fire-' + cx + '_' + cy, x: r3(bx), z: r3(bz), y: 0, rot: 0, parts: [
                    { s: 'cyl', p: [0, 0.86, 0], r: 0.24, h: 0.1, tint: 0xff7a1c, glow: 1.0, seg: 8 }, { s: 'dome', p: [0, 0.92, 0], r: 0.2, h: 0.55, tint: 0xff9a24, glow: 1.0 }, { s: 'dome', p: [0.05, 0.95, -0.04], r: 0.11, h: 0.8, tint: 0xffd060, glow: 1.0 }] });
                n.barrels++; continue; }
            if (ch === '.' && h % 9 === 1 && n.weeds < 60 && ctx.free(cx, cy, '.') && !inC(x, z) && !near(x + ox, z + oz, 0.9)) {
                /* (2026-12-25: a clump of the foliage kit's own scrub; it was two dark boxes of the leaf sheet, a block on the lawn) */
                const sp = (h >>> 12) % 3, a = (h >>> 6) % 12 * 30, sc = 0.55 + (h >>> 10) % 4 * 0.12, ca = Math.cos(a * Math.PI / 180), sa = Math.sin(a * Math.PI / 180);
                prop(['rf_plant_9', 'rf_plant_9', 'rf_plant_6'][sp], x + ox, z + oz, a, { floor: true, h: r3(sc) });
                prop(['rf_plant_7', 'rf_plant_8', 'rf_plant_9'][sp], x + ox + 0.55 * ca, z + oz + 0.55 * sa, a + 90, { floor: true, h: r3(sc * 0.6) });
                if ((h >>> 14) % 2) prop('rf_plant_9', x + ox - 0.45 * sa, z + oz + 0.45 * ca, a + 200, { floor: true, h: r3(sc * 0.5) });
                n.weeds++; continue; }
            if (ch === 'P' && by('I') && h % 13 === 2 && n.cans + n.bags < 26 && ctx.free(cx, cy, 'P') && !inC(x, z)) {
                const d = by('I'), px = x + d[0] * 1.0 + (d[0] ? 0 : ox), pz = z + d[1] * 1.0 + (d[1] ? 0 : oz);
                if (!near(px, pz, 0.9)) { if (h % 3) { prop('metal_trash_can', px, pz, (h >>> 5) % 4 * 90, { floor: true }); n.cans++; } else { prop('garbage_bags', px, pz, (h >>> 5) % 4 * 90, { floor: true }); n.bags++; } }
                continue; }
            if (ch === 'P' && by('R') && h % 37 === 3 && n.hyd < 5 && ctx.free(cx, cy, 'P')) { const d = by('R'), px = x + d[0] * 1.3, pz = z + d[1] * 1.3 + (d[0] ? 0.9 : 0); if (!near(px, pz, 2.5)) { prop('fire_hydrant', px, pz, d[0] > 0 ? 90 : d[0] < 0 ? 270 : d[1] > 0 ? 180 : 0, { floor: true }); n.hyd++; } }
        }
        made.street = n;
    })();

    out.forEach(r => lateRows.push(r));
    console.log('SOUTHSIDE', JSON.stringify(made));
}
module.exports = { apply, build };
