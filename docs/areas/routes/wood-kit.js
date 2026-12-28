/* wood-kit.js: THE WOODLAND ROADS, DRESSED (2026-12-28, weakest visuals sweep 2, batch C): what the forest roads' hooks (R1 R3 R4 R6 R12 L3 L4) use to fill
   their empty grass. Repo tooling, read by bake-route.js through the hooks; never loaded by the game. The order of a scene is the brief's: one big piece you
   see from the path and walk to, middling pieces round it, drifts of ONE colour, open grass left quiet between.
     const K = require('./wood-kit.js')(ctx);
     const S = K.spot(sx, sy, r)      the nearest open ground to square (sx, sy): a (2r+1) x (2r+1) block, all walked, no path, none of the places on the way in
                                      it. The kit's own scatter and trees on it step aside (they are moved to the nearest free square, never dropped).
     S.put(key, lx, lz, o)            a piece in METRES in the spot's own frame: +lz = toward the nearest path, `face: 0` = its front looks that way, more turns it toward +lx; o.lift = metres over the ground; o.b: it takes its square
     K.drift(sx, sy, o)               flowers in a long soft-ended drift: { mix, n, len, wid, a } (metres, degrees); never on a path or in a blocker
     K.verges({ mix, gap, off, n })   clumps of flowers along both sides of the way, one colour a stretch
     K.grove(sx, sy, kinds, n, r)     trees round a spot, open to the path
     K.bushes()                       the clipped green balls (`leafy_bush`, 8,200 triangles each) stand as wild ferns and flowering shrubs instead
     S.lamp(dx, dz, y, colour, i, dist, size)   a real light with a soft glow
   Everything is seeded by the room and has its own dice: the route kit's own scatter does not move. */
'use strict';
const SCATTER = /^(fern|giant_fern|tropical_bush|moss_clump|fallen_log|stump|wild_flowers|psxg_rock_\d|psxg_dead_bush_\d|leafy_bush|cave_stone|lake_rock|dead_snag|reeds|snow_heap|tumbleweed)$/;
/* the drifts: one colour each, tall ones first */
const MIX = {
    violet: [['hp_purple_flower', 5], ['hp_violet', 3], ['rf_flower_8', 2]],
    pink: [['rf_flower_1', 4], ['hp_violet', 4], ['rf_flower_11', 2]],
    blue: [['hp_bluebell', 7], ['rf_flower_7', 2]],
    gold: [['rf_flower_4', 5], ['hp_flameflower', 3], ['rf_flower_3', 2]],
    red: [['rf_flower_10', 6], ['hp_orange_flower', 2]],
    white: [['hp_daisy', 4], ['hp_daisy_bunch', 3], ['rf_flower_6', 3]],
};
module.exports = ctx => {
    const { C, W, D, r2, cell, walked, props, F, taken, CAT, feat } = ctx, HX = W * C / 2, HZ = D * C / 2;
    let seed = 7; for (const ch of ctx.ID) seed = (seed * 131 + ch.charCodeAt(0)) % 2147483647;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const mx = s => r2(s * C - HX), mz = s => r2(s * C - HZ), sqx = x => Math.floor((x + HX) / C), sqz = z => Math.floor((z + HZ) / C);
    const isWay = (x, y) => { const c = (cell[y] || [])[x]; return c === 'p' || c === 'm' || c === 's'; };
    const held = new Set(), sight = new Set();   // the squares of the scenes laid so far; the squares between a scene and its path, where no tree stands
    const pickW = L => { let t = 0; L.forEach(q => { t += q[1]; }); let r = rnd() * t; for (const q of L) { r -= q[1]; if (r <= 0) return q[0]; } return L[0][0]; };
    /* a square a moved piece may take: walked grass, nothing on it, off the path */
    const isFree = (x, y) => walked(x, y) && !isWay(x, y) && !held.has(x + ':' + y) && !sight.has(x + ':' + y) && !props.some(p => sqx(p.x) === x && sqz(p.z) === y) && !F.some(f => f.k === 'tree' && sqx(f.x) === x && sqz(f.z) === y);
    const stepOut = (o, x, y) => { for (let r = 1; r < 16; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r || !isFree(x + i, y + j) || isWay(x + i + 1, y + j) || isWay(x + i - 1, y + j) || isWay(x + i, y + j + 1) || isWay(x + i, y + j - 1)) continue;
            o.x = r2(o.x + i * C); o.z = r2(o.z + j * C); taken.add((x + i) + ':' + (y + j)); return; } throw new Error('wood-kit: no room for ' + (o.key || o.k) + ' from ' + x + ',' + y); };
    const lines = () => F.filter(f => (f.k === 'rail' || f.k === 'wall') && f.x0 != null);
    function spot(sx, sy, r, reach) {
        const places = new Set(props.filter(p => !SCATTER.test(p.key)).map(p => sqx(p.x) + ':' + sqz(p.z)));
        F.forEach(f => { if (f.k === 'texbuilding') for (let y = sqz(f.z - f.d / 2) - 1; y <= sqz(f.z + f.d / 2) + 1; y++) for (let x = sqx(f.x - f.w / 2) - 1; x <= sqx(f.x + f.w / 2) + 1; x++) places.add(x + ':' + y); });
        ctx.doors.concat(ctx.npc || []).forEach(d => { if (d.x != null && d.z != null) places.add(sqx(d.x) + ':' + sqz(d.z)); });
        const rails = lines(), ok = (X, Y) => { for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) if (!walked(x, y) || isWay(x, y) || places.has(x + ':' + y) || held.has(x + ':' + y)) return false;
            return !rails.some(f => { const x0 = Math.min(f.x0, f.x1), x1 = Math.max(f.x0, f.x1), z0 = Math.min(f.z0, f.z1), z1 = Math.max(f.z0, f.z1); return x1 > mx(X - r) && x0 < mx(X + r + 1) && z1 > mz(Y - r) && z0 < mz(Y + r + 1); }); };
        let best = null; const R = reach || 9;
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if ((!best || d < best[2]) && ok(sx + i, sy + j)) best = [sx + i, sy + j, d]; }
        if (!best) throw new Error('wood-kit ' + ctx.ID + ': no open ground of ' + (2 * r + 1) + ' squares near ' + sx + ',' + sy);
        const [X, Y] = best; for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) { held.add(x + ':' + y); taken.add(x + ':' + y); }
        props.concat(F.filter(f => f.k === 'tree')).forEach(o => { if (o.x == null) return; const x = sqx(o.x), y = sqz(o.z); if (Math.abs(x - X) <= r && Math.abs(y - Y) <= r) stepOut(o, x, y); });
        const cx = mx(X + 0.5), cz = mz(Y + 0.5); console.log('  spot ' + ctx.ID + ' ' + X + ',' + Y + ' (asked ' + sx + ',' + sy + ') = ' + cx + ',' + cz);
        /* the spot's front: the way to the nearest path square */
        let bd = 1e9, fx = 0, fz = 1; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (isWay(x, y)) { const d = Math.hypot(x - X, y - Y); if (d < bd) { bd = d; fx = (x - X) / d; fz = (y - Y) / d; } }
        /* the sight line: a wedge from the spot to the path (and a little way past its sides) kept clear of trees */
        for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const ax = x - X, ay = y - Y, u = ax * fx + ay * fz, v = Math.abs(ax * fz - ay * fx); if (u > r - 0.5 && u <= bd + 0.5 && v <= r + 0.6 + (u - r) * 0.35) sight.add(x + ':' + y); }
        F.filter(f => f.k === 'tree').forEach(f => { const x = sqx(f.x), y = sqz(f.z); if (sight.has(x + ':' + y) && walked(x, y)) stepOut(f, x, y); });
        const to = (lx, lz) => [r2(cx + lx * fz + lz * fx), r2(cz - lx * fx + lz * fz)], turn = Math.atan2(fx, -fz) * 180 / Math.PI;   // (a row's `face` = a compass heading, 0 north, 90 east)
        const S = { x: cx, z: cz, sx: X, sy: Y, to, turn,
            put(key, lx, lz, o) { o = Object.assign({}, o); const lift = o.lift; delete o.lift; if (!CAT[key]) throw new Error('wood-kit: no such piece: ' + key);
                const q = to(lx, lz), p = Object.assign({ key, x: q[0], z: q[1] }, o); if (p.face != null) p.face = Math.round(((turn - p.face) % 360 + 360) % 360); if (lift) { p.liftY = r2(lift); p.noBlock = true; p.floor = false; } props.push(p); return S; },
            ring(key, n, rad, o) { o = o || {}; const gap = o.gap != null ? o.gap : null; for (let i = 0; i < n; i++) { const a = (i / n) * 360 + (o.a || 0); if (gap != null && Math.abs(((a - gap) % 360 + 540) % 360 - 180) < (o.gapW || 30)) continue; const t = a * Math.PI / 180, rr = rad * (1 + (rnd() - 0.5) * (o.jit != null ? o.jit : 0.12));
                    S.put(Array.isArray(key) ? key[i % key.length] : key, Math.sin(t) * rr, Math.cos(t) * rr, Object.assign({ face: o.out ? a : a + 180 }, o.h ? { h: r2(o.h[0] + rnd() * (o.h[1] - o.h[0])) } : {}, o.o)); } return S; },
            lamp(lx, lz, y, color, intensity, dist, size) { const q = to(lx, lz); props.push(Object.assign({ key: 'light_glow', x: q[0], z: q[1], light: { color, intensity, dist, y } }, size ? { glow: { y, size, color } } : null)); return S; },
            ground(key, rad) { for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) if (Math.hypot(x - X, y - Y) <= (rad || r) - 0.2 + rnd() * 0.5) ctx.setPaint(x, y, key); return S; } };
        return S;
    }
    const solid = (x, z, m) => props.some(p => (CAT[p.key] || {}).block && Math.hypot(p.x - x, p.z - z) < ((CAT[p.key].foot || 0.5) + m));
    /* a drift: long, soft-ended, bent a little; its tall flowers in the middle. `o.at` = metres in place of squares */
    function drift(sx, sy, o) {
        const mix = Array.isArray(o.mix) ? o.mix : MIX[o.mix], a = (o.a || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), x0 = o.at ? sx : mx(sx + 0.5), z0 = o.at ? sy : mz(sy + 0.5), len = o.len || 14, wid = o.wid || 4, bend = (rnd() - 0.5) * 0.35; let n = 0;
        const flowers = mix.map(q => q[0]);
        for (let i = 0; i < (o.n || 40); i++) { const u = (rnd() + rnd() - 1), v = (rnd() + rnd() + rnd() - 1.5) / 1.5 * (1 - 0.6 * Math.abs(u)), lx = u * len / 2, ly = v * wid / 2 + bend * u * u * len, x = x0 + lx * ca - ly * sa, z = z0 + lx * sa + ly * ca, X = sqx(x), Y = sqz(z);
            if (!walked(X, Y) || isWay(X, Y) || solid(x, z, 0.35)) continue; const key = pickW(mix), base = (CAT[key].h || 0.4), k = (1.2 + rnd() * 0.7) * (1 - 0.25 * Math.abs(v));
            props.push({ key, x: r2(x), z: r2(z), face: Math.floor(rnd() * 360), h: r2(base * k) }); n++; }
        return flowers.length && n;
    }
    /* the verges: a clump of flowers every `gap` metres along both sides of the way, `off` squares from it, one colour a stretch (`run` metres), a stone or a fern in some; nothing beside a door */
    function verges(o) {
        const L = o.mix, gap = o.gap || 13, off = o.off || 1, run = o.run || 55, near = (x, y, r) => { let b = null; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (isWay(x + i, y + j)) { const d = Math.hypot(i, j); if (!b || d < b[2]) b = [i, j, d]; } return b; };
        const at = [], S = []; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { if (!walked(x, y) || isWay(x, y) || held.has(x + ':' + y)) continue; const w = near(x, y, off + 1); if (w && w[2] >= off && w[2] < off + 1) S.push([x, y, w, rnd()]); }
        S.sort((a, b) => a[3] - b[3]).forEach(([x, y, w]) => { const X = mx(x + 0.5), Z = mz(y + 0.5); if (at.some(q => Math.hypot(q[0] - X, q[1] - Z) < gap) || ctx.doors.some(d => d.x != null && Math.hypot(d.x - X, d.z - Z) < 7)) return; at.push([X, Z]);
            const a = Math.atan2(w[1], w[0]) * 180 / Math.PI + 90, m = L[Math.floor((X + HX) / run + (Z + HZ) / run) % L.length];
            drift(X, Z, { at: true, mix: m, n: o.n || 22, len: 6 + rnd() * 5, wid: 2.6, a });
            const s = rnd(); if (s < 0.6 && !solid(X, Z, 0.8)) props.push(s < 0.35 ? { key: 'giant_fern', x: X, z: Z, h: r2(0.6 + rnd() * 0.5), face: Math.floor(s * 900) } : { key: 'rf_rock_4', x: X, z: Z, h: r2(0.35 + rnd() * 0.3), face: Math.floor(s * 900) }); });
        return at.length;
    }
    /* a grove: trees round (sx, sy) at r metres, open on the side of the nearest path */
    function grove(sx, sy, kinds, n, r, h) {
        const x0 = mx(sx + 0.5), z0 = mz(sy + 0.5); let bd = 1e9, pa = 0; for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) if (isWay(x, y)) { const d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; pa = Math.atan2(y - sy, x - sx); } }
        let k = 0; for (let i = 0; i < n * 3 && k < n; i++) { const a = pa + Math.PI + (rnd() - 0.5) * 2 * 2.1, rr = r * (0.9 + rnd() * 0.55), x = r2(x0 + Math.cos(a) * rr), z = r2(z0 + Math.sin(a) * rr), X = sqx(x), Y = sqz(z);
            if (!isFree(X, Y) || isWay(X + 1, Y) || isWay(X - 1, Y) || isWay(X, Y + 1) || isWay(X, Y - 1)) continue;
            feat({ k: 'tree', x: r2(mx(X + 0.5) + (rnd() - 0.5) * 1.4), z: r2(mz(Y + 0.5) + (rnd() - 0.5) * 1.4), kind: kinds[k % kinds.length], h: r2((h || 6.5) + rnd() * 3), r: 0.6 }); taken.add(X + ':' + Y); k++; }
        return k;
    }
    /* lanterns hung in the trees nearest a spot, at the crown's foot on the side of the walk */
    function lanterns(S, n, key, o) {
        const T = F.filter(f => f.k === 'tree' && walked(sqx(f.x), sqz(f.z))).map(f => [Math.hypot(f.x - S.x, f.z - S.z), f]).sort((a, b) => a[0] - b[0]).slice(0, n);
        T.forEach(([d, f], i) => { const ux = (S.x - f.x) / (d || 1), uz = (S.z - f.z) / (d || 1), out = 1.25; props.push(Object.assign({ key: key || (i % 2 ? 'mh_lantern_lit' : 'mh_kerosene_lantern_lit'), h: 0.62, x: r2(f.x + ux * out), z: r2(f.z + uz * out), liftY: r2((f.h || 7) * 0.4 + (i % 3) * 0.3), noBlock: true, floor: false }, o)); });
    }
    function bushes() { let n = 0; props.forEach((p, i) => { if (p.key !== 'leafy_bush') return; const q = ['giant_fern', 'giant_fern', 'tropical_bush', 'giant_fern'][n++ % 4]; p.key = q; p.h = r2(q === 'giant_fern' ? 1.0 + (i * 7 % 5) * 0.14 : 1.1 + (i * 3 % 4) * 0.14); }); return n; }
    /* ── THE SCENES. Each is one spot (r = its half side in squares) + its drifts. `gap` in a ring = the side left open, 0 = the front. ── */
    const around = (S, mix, n, o) => { o = o || {}; const k = o.k || 3, R = o.r || 7; for (let i = 0; i < k; i++) { const a = (o.a != null ? o.a : 180) + (i - (k - 1) / 2) * (o.step || 80), t = a * Math.PI / 180, q = S.to(Math.sin(t) * R, Math.cos(t) * R); drift(q[0], q[1], { at: true, mix: Array.isArray(mix) && typeof mix[0] === 'string' ? mix[i % mix.length] : mix, n: Math.round(n * 1.5 / k), len: o.len || 11, wid: o.wid || 4.5, a: S.turn - 90 - a + 90 }); } };
    const SCENES = {
        /* the shrine of televisions: the heap, sets left lying round it, an armchair before it, a ring of small caps */
        tv(sx, sy, mix) { const S = spot(sx, sy, 1); S.ground('dirt_2', 1.6); S.put('wood_tv_shrine', 0, -1.2, { face: 0 });
            S.put('meshy_tube_tv', -3.6, 0.6, { face: 24, h: 0.8 }).put('home_tv_01', 3.5, 0.2, { face: 330, h: 0.8 }).put('home_tv_05', 4.2, 1.4, { face: 300, h: 0.6 }).put('wingback_chair', 0.5, 3.7, { face: 176 }).put('woods_glowcap', -2.7, 2.2).put('woods_glowcap', -3.2, 2.9, { h: 0.45 }).put('woods_glowcap', 2.9, 2.5, { h: 0.55 });
            S.lamp(0, 2.2, 1.4, 0x50e8ff, 1.0, 10); around(S, mix || 'violet', 90); return S; },
        /* the caravans: one or two painted wagons round a fire, a lantern each, a line of lamps between */
        caravans(sx, sy, n, mix) { const S = spot(sx, sy, n > 1 ? 2 : 1), w = n > 1 ? 4.7 : 0; S.ground('dirt_2', n > 1 ? 1.9 : 1.2); S.put('wood_vardo', -w, n > 1 ? -2.4 : -1.2, { face: n > 1 ? 340 : 12 }); if (n > 1) S.put('wood_vardo', w, -2.6, { face: 28, h: 3.3 }).put('string_lights', 0, -4.6, { face: 0, span: 5.4 });
            const fz = n > 1 ? 1.6 : 2.6; S.put('meshy_campfire_ring', 0, fz).put('stump', -1.8, fz + 0.9).put('stump', 1.7, fz + 1.1, { h: 0.5 }).put('mh_lantern_lit', -1.9, fz - 0.9, { h: 0.45 }).put('mh_lantern_lit', 2.3, fz - 0.6, { h: 0.45 });
            if (n > 1) S.put('wooden_barrel', 7.4, -0.3).put('wooden_bucket', 6.6, 0.5).put('firewood_stack', -7.2, 0.8, { face: 90 });
            S.lamp(0, fz, 0.9, 0xff9040, 1.2, 10, 1.8); around(S, mix || 'gold', 70, { r: n > 1 ? 10 : 6.5 }); return S; },
        /* the sleeping giant: his head on his hand, ferns in the crook of his arm, one colour of flowers running from him */
        giant(sx, sy, mix, r, flip) { const S = spot(sx, sy, r || 2); S.put('wood_moss_giant', 0, -1.5, { face: flip ? 320 : 340 });
            [[-5.4, 1.6, 1.4], [-6.0, -1.5, 1.2], [5.3, 1.4, 1.5], [5.9, -2.4, 1.2], [2.2, 4.6, 0.9]].forEach((q, i) => S.put('giant_fern', q[0], q[1], { h: q[2], face: i * 77 })); S.put('rf_rock_3', -3.6, 4.4, { face: 40 }).put('rf_rock_4', -4.6, 3.6, { face: 130, h: 0.5 }).put('moss_clump', 3.4, 3.8, { span: 1.4 });
            around(S, mix || 'pink', 150, { r: 7.5, k: 4, step: 62, len: 13 }); return S; },
        /* the balloon on its ropes: sandbag rocks, a crate or two, a wide meadow drift under it */
        balloon(sx, sy, mix) { const S = spot(sx, sy, 2); S.put('wood_balloon', 0, 0, { face: 0 }).put('wooden_barrel', 2.6, -1.4).put('wooden_barrel', 3.4, -0.7, { h: 0.8 }).put('backpack', 1.9, 0.9, { face: 30 }).put('mh_lantern_lit', -1.8, 1.2, { h: 0.42 });
            S.lamp(0, 0, 4.4, 0xffa040, 1.3, 13); around(S, mix || 'red', 170, { r: 8, k: 5, step: 72, a: 180, len: 14, wid: 5.5 }); return S; },
        /* the candle grotto: two hooded figures, candles down to the path */
        grotto(sx, sy, mix) { const S = spot(sx, sy, 2); S.put('wood_candle_grotto', 0, -2.2, { face: 0 }).put('hooded_statue', -4.9, 0.4, { face: 40 }).put('hooded_statue', 4.9, 0.4, { face: 320 }).put('kt_stone_lantern', -3.0, 4.6).put('kt_stone_lantern', 3.0, 4.6);
            for (let i = 0; i < 5; i++) for (const s of [-1, 1]) S.put('candle', s * (1.5 + (i % 2) * 0.25), 1.6 + i * 1.15); S.put('giant_fern', -4.6, -3.4, { h: 1.6 }).put('giant_fern', 4.7, -3.6, { h: 1.4, face: 90 });
            around(S, mix || 'violet', 120, { r: 8, k: 4, step: 66, len: 12 }); return S; },
        /* the tall mushrooms in a fairy ring: small caps round them, open to the path */
        caps(sx, sy, mix, r) { r = r || 2; const S = spot(sx, sy, r); S.put('wood_glow_caps', 0, r > 1 ? -0.6 : 0, r > 1 ? { face: 0 } : { face: 0, h: 5.6 }).ring(['fae_toadstool', 'woods_glowcap', 'mushroom2', 'woods_glowcap'], r > 1 ? 15 : 12, r > 1 ? 6.4 : 4.5, { gap: 0, gapW: 22, h: [0.45, 1.15] });
            S.put('giant_fern', -3.0, -2.8, { h: 1.3 }).put('giant_fern', 3.2, -2.4, { h: 1.1, face: 70 }); S.lamp(0, 3.2, 1.0, 0x50e0ff, 0.8, 9); around(S, mix || 'blue', 120, { r: 8.6, k: 4, step: 62 }); return S; },
        /* the split boulder and what fell out of it */
        geode(sx, sy, mix) { const S = spot(sx, sy, 1); S.put('wood_geode', 0, -0.6, { face: 225 }).put('meshy_crystal_shards', 3.0, 1.6, { h: 0.7, face: 40 }).put('meshy_crystal_shards', -2.6, 2.2, { h: 0.45, face: 160 }).put('rf_rock_3', -3.6, -1.6, { face: 20 }).put('rf_rock_4', 3.4, -2.2, { face: 200 });
            if (mix) around(S, mix, 60); return S; },
        /* the spiral stones: three in a bow, the middle one tall, a bed of one colour before them */
        stones(sx, sy, mix) { const S = spot(sx, sy, 1); S.put('wood_spiral_stone', 0, -1.8, { face: 0, h: 4.8 }).put('wood_spiral_stone', -3.4, 0.2, { face: 34, h: 3.5 }).put('wood_spiral_stone', 3.4, 0.2, { face: 326, h: 3.8 }).put('candle', -0.5, 0.1).put('candle', 0.4, 0.3);
            around(S, mix || 'white', 90, { r: 6.5, k: 3, step: 95 }); return S; },
        /* somebody's front room, in the wood */
        parlour(sx, sy, mix) { const S = spot(sx, sy, 1); S.put('home_floor_lamp_02', -1.7, -0.9, { face: 0, h: 1.8 }).put('wingback_chair', -0.4, -1.4, { face: 8 }).put('meshy_tube_tv', 0.1, 2.0, { face: 186, h: 0.75 }).put('home_gramophone', 1.6, -1.2, { face: 340 }).put('lone_door', 3.6, -0.4, { face: 24 });
            S.lamp(-1.7, -0.9, 1.6, 0xffb050, 1.3, 9, 1.4).lamp(0.1, 1.6, 0.6, 0x60d0ff, 0.9, 6); if (mix) around(S, mix, 70, { r: 5.6 }); return S; },
        /* the piano under the mirror ball */
        piano(sx, sy, mix) { const S = spot(sx, sy, 1); S.put('grand_piano', 0, -0.6, { face: 30 }).put('stump', -1.9, 0.9, { h: 0.55 }).put('mirror_ball', 0.2, 0.6, { lift: 4.2, h: 1.3 }).put('candle', 1.9, 0.8).put('candle', 2.1, 0.5).put('giant_fern', 2.9, -2.0, { h: 1.2 });
            S.lamp(0.2, 1.4, 3.6, 0xff70c0, 1.3, 11).lamp(-2.4, -1.6, 1.8, 0x50d8ff, 1.0, 9); around(S, mix || 'white', 90, { r: 6 }); return S; },
    };
    return Object.assign({ spot, drift, verges, grove, lanterns, bushes, around, MIX, rnd, mx, mz, isWay }, SCENES);
};
