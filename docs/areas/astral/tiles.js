/* THE ASTRAL REALM, A BIG THING ON EVERY ISLAND (2026-12-25, mondo's yes to the plan): a dream keeps its things at the wrong size. Mostly the realm's own
   props, stood as big as houses. Run by open-floor.js; big() finds the free block of whole 3.5 m squares nearest the wanted corner and stands a solid on it. */
'use strict';
exports.lay = function ({ ctx, npc, solid, drop }) {
    const S = ctx.S, M = ctx.N, L = ctx.L, SQ = L.C, r2 = L.r2, none = [], WD = 'wood', DARK = 0x5a2c24;
    const big = (c, id, w, d, lx, ly, h, fn) => { const p = c.plot[id], sq = (x, y) => (p.sx + x) + ':' + (p.sy + y), who = n => [Math.floor((n.x - c.gx(0)) / SQ) - p.sx, Math.floor((n.z - c.gx(0)) / SQ) - p.sy].join(':'), men = new Set(npc.map(who));
        let best = null; for (let y = 0; y <= 12 - d; y++) for (let x = 0; x <= 12 - w; x++) { const y0 = c.lift(id, x + 0.5, y + 0.5); let ok = true; for (let j = 0; j < d && ok; j++) for (let i = 0; i < w && ok; i++) if (!c.open(p.sx + x + i, p.sy + y + j) || c.isWalk(p.sx + x + i, p.sy + y + j) || c.taken.has(sq(x + i, y + j)) || men.has((x + i) + ':' + (y + j)) || c.lift(id, x + i + 0.5, y + j + 0.5) !== y0) ok = false; if (!ok) continue;
            const q = Math.hypot(x + w / 2 - lx, y + d / 2 - ly); if (!best || q < best[0]) best = [q, x, y, y0]; }
        if (!best) { none.push(id + ' ' + w + 'x' + d); return; } const [, x, y, up] = best, cx = x + w / 2, cy = y + d / 2, face = Math.round(Math.atan2(6 - cx, 6 - cy) * 180 / Math.PI);
        fn(cx, cy, r2(c.base(id) + up), face); solid(c, id, x, y, w, d, h); };
    const prop = (c, id, key, w, d, lx, ly, h, o) => big(c, id, w, d, lx, ly, h, (x, y, b, face) => c.at(key, id, x, y, Object.assign({ y: r2(b + ((o || {}).dy || 0)), face: face + ((o || {}).turn || 0), noLight: true }, (o || {}).span ? { span: o.span } : { h })));
    /* c.look() stands the piece at its corner's own height already: the parts start at 0 (2026-12-25, the lift was added twice) */
    const look = (c, id, name, w, d, lx, ly, h, fn, rot) => big(c, id, w, d, lx, ly, h, (x, y, b, face) => c.look(name, id, x, y, rot == null ? (360 - Math.round(face / 90) * 90) % 360 : rot, a => fn(a, 0, w * SQ, d * SQ)));

    /* ── THE SEA ── */
    prop(S, 'P02-00', 'crystal_cluster', 2, 2, 2, 9, 13); prop(S, 'P02-00', 'giant_hourglass', 2, 2, 9, 9, 11);
    look(S, 'P03-00', 'bigmirror', 3, 1, 6, 1, 15, (a, y, W) => { for (const s of [-1, 1]) { a.cyl(s * (W / 2 - 0.7), y, 0, 0.7, 13, 'gold', 0xffffff, { seg: 10, r2: 0.55, glow: 0.4 }); a.dome(s * (W / 2 - 0.7), y + 13, 0, 0.9, 1.3, 'gold', 0xffffff, { glow: 0.5 }); } a.box(0, y, 0, W, 1.2, 2.2, 'gold', 0xe8d8b0, { glow: 0.3 }); a.box(0, y + 1.2, -0.1, W - 1.6, 11.6, 0.4, 'gold', 0xa08040, { glow: 0.3 }); a.box(0, y + 1.4, 0.16, W - 2.2, 11.2, 0.1, 'crystal', 0xe8f4ff, { glow: 0.8, gain: 1.6 }); a.box(0, y + 1.4, -0.36, W - 2.2, 11.2, 0.1, 'crystal', 0x40306a, { glow: 0.5 }); a.box(0, y + 12.8, 0, W - 1, 0.9, 1.1, 'gold', 0xffffff, { glow: 0.4 }); a.dome(0, y + 13.7, 0, 1.8, 1.6, 'gold', 0xffffff, { glow: 0.4 }); });
    prop(S, 'P04-00', 'psx_wardrobe_mp_1', 3, 2, 9, 9, 14); prop(S, 'P04-00', 'door_stack', 2, 2, 2.5, 9, 9);
    S.at('galleon_bow', 'P02-01', -2.5, 2, { y: S.base('P02-01') - 5, h: 22, face: 70 });   /* a ship that ran aground on the Near Shore, half in the cloud */
    prop(S, 'P03-01', 'angel_statue', 2, 2, 3, 3, 15);
    prop(S, 'P03-02', 'brass_telescope', 2, 2, 9, 3, 11, { turn: 150 });
    prop(S, 'P02-03', 'ocean_coral_3', 2, 2, 2.5, 2.5, 12); prop(S, 'P02-03', 'ocean_coral_5', 2, 2, 9.5, 9, 10);
    prop(S, 'P03-03', 'bird_cage', 2, 2, 9, 9, 13); prop(S, 'P03-04', 'marble_bust', 2, 2, 9.5, 8.5, 12);
    prop(S, 'P03-05', 'astronomical_clock', 2, 2, 2.5, 3, 11, { span: 11 }); prop(S, 'P05-00', 'pearly_gate', 2, 1, 6, 1, 9);
    prop(S, 'P00-05', 'lighthouse', 2, 2, 3, 3.5, 27);

    /* ── THE NIGHTMARE ── */
    prop(M, 'P04-01', 'costume_rack', 3, 1, 2.5, 2, 9); prop(M, 'P04-01', 'costume_rack', 3, 1, 9, 9, 9);
    big(M, 'P05-01', 2, 2, 9, 9.5, 14, (x, y, b, f) => { for (let i = 0; i < 6; i++) M.at('psx_bed_1', 'P05-01', x + (i % 2 ? 0.12 : -0.1), y, { y: r2(b + i * 2.3), h: 2.7, face: f + [0, 14, -9, 90, 78, 100][i] }); });
    /* the Stage: a proscenium with its curtains half drawn, sixteen metres high */
    look(M, 'P04-02', 'proscenium', 4, 1, 9, 9, 16, (a, y, W) => { for (const s of [-1, 1]) { a.box(s * (W / 2 - 0.8), y, 0, 1.6, 14, 3, 'gold', 0xd8b060, { glow: 0.3 }); for (let k = 0; k < 8; k++) a.box(s * (W / 2 - 1.9 - k * 0.62), y + 0.3 + k * 0.5, 0.2, 0.66, 13.2 - k * 0.5, 0.5 + (k % 2) * 0.5, 'carpet_2', k % 2 ? 0xb01a2c : 0x7c1222, { glow: 0.4, gain: 1.6 }); } a.box(0, y + 13.4, 0, W, 2.2, 3.2, 'gold', 0xd8b060, { glow: 0.3 }); for (let k = 0; k < 10; k++) a.box((k - 4.5) * 1.3, y + 11.2 - Math.abs(k - 4.5) * 0.25, 0.7, 1.34, 2.6 + Math.abs(k - 4.5) * 0.25, 0.5 + (k % 2) * 0.4, 'carpet_2', k % 2 ? 0xb01a2c : 0x7c1222, { glow: 0.4, gain: 1.6 }); a.dome(0, y + 15.6, 0, 2, 1.8, 'gold', 0xffffff, { glow: 0.4 }); a.box(0, y + 0.3, -0.8, W - 3, 13, 0.3, null, 0x07040c, { glow: 0.02 }); for (let k = 0; k < 13; k++) a.box((k - 6) * 0.95, y + 0.3, -1.1, 0.98, 13.2, 0.3 + (k % 2) * 0.3, 'carpet_2', k % 2 ? 0x8c1626 : 0x5c0e1a, { glow: 0.35, gain: 1.5 }); a.box(0, y, 0, W, 0.4, 3.4, WD, DARK); });
    [[2, 2], [9.5, 9.5], [2, 9.5]].forEach(([x, y]) => look(M, 'P05-02', 'tank' + x + y, 2, 2, x, y, 11, (a, b) => { /* a glass of green water with something asleep in it */ a.cyl(0, b, 0, 3.3, 1.2, 'gunmetal', 0x50545c, { seg: 18 }); a.cyl(0, b + 1.2, 0, 2.8, 8, 'crystal', 0x50c89a, { seg: 18, glow: 0.7 }); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283; a.cyl(Math.cos(t) * 2.95, b + 1.2, Math.sin(t) * 2.95, 0.2, 8, 'gunmetal', 0x50545c, { seg: 6 }); } a.cyl(0, b + 9.2, 0, 3.3, 1.2, 'gunmetal', 0x50545c, { seg: 18 }); a.dome(0, b + 10.4, 0, 1.6, 1, 'gunmetal', 0x50545c, { seg: 14 }); for (let i = 0; i < 3; i++) a.dome(0, b + 2.4 + i * 2.2, 2.55, 0.45, 0.5, null, 0xe8ffd8, { glow: 1 }); }));
    /* the Stairs Down: a flight that broke off on its way up */
    look(M, 'P04-03', 'brokenstair', 3, 2, 2, 2.5, 13, (a, y, W, D) => { for (let i = 0; i < 9; i++) { const h = 1.2 + i * 1.25; a.box(-W / 2 + 0.6 + i * 1.12, y + (i > 5 ? h - 1.1 : 0), 0, 1.14, i > 5 ? 1.1 : h, D - 0.8, 'stone', 0x8a5058, { glow: 0.2 }); a.box(-W / 2 + 0.6 + i * 1.12, y + h, 0, 1.2, 0.14, 3.2, 'carpet_2', 0x8c1424, { glow: 0.35 }); } a.box(W / 2 + 1.0, y + 14.4, 0.4, 1.2, 1.1, D - 1.4, 'stone', 0x8a5058, { ry: 14, glow: 0.2 }); a.box(W / 2 + 2.6, y + 16.6, -0.4, 1.2, 1.1, D - 2, 'stone', 0x8a5058, { ry: -24, glow: 0.2 }); });
    prop(M, 'P04-03', 'door_stack', 2, 2, 9, 9, 10);
    [[2, 2.5], [9.5, 2.5], [2, 9.5]].forEach(([x, y], i) => prop(M, 'P04-04', 'goo_tendril', 2, 2, x, y, [15, 12, 18][i], { turn: i * 50 }));
    look(M, 'P05-04', 'filmscreen', 4, 1, 2.5, 9, 11, (a, y, W) => { for (const s of [-1, 1]) a.box(s * (W / 2 - 0.5), y, 0, 0.5, 10.6, 0.5, 'gunmetal', 0x30343a); a.box(0, y + 1.4, 0, W, 9.2, 0.6, 'gunmetal', 0x18181c); a.box(0, y + 1.8, 0.34, W - 0.8, 8.4, 0.06, null, 0xf4ecd8, { glow: 0.8 }); for (let k = 1; k < 5; k++) for (let i = 0; i < 24; i++) { const t = i / 24 * 6.283; a.box(Math.cos(t) * k * 0.95, y + 5.8 + Math.sin(t) * k * 0.95, 0.4, 0.28, 0.12, 0.05, null, 0x1a1210, { glow: 0.1 }); } a.box(0, y + 1.9, 0.4, 0.1, 8.2, 0.05, null, 0x1a1210); a.box(0, y + 5.8, 0.4, W - 1, 0.1, 0.05, null, 0x1a1210); });
    prop(M, 'P05-04', 'film_projector', 2, 2, 9.5, 2.5, 9);
    prop(M, 'P04-05', 'demon_statue', 2, 2, 2.5, 2.5, 17); prop(M, 'P04-05', 'nightmare_bloom', 2, 2, 9, 9, 12);
    if (none.length) console.log('no room for: ' + none.join(' | '));
};
