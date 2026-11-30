'use strict';
/* THE CANDLE PASS (2026-11-30, mondo: "place them ... literally anywhere that could use candles"). docs/notes/areas-complexes.md "THE CANDLE PASS".
   A zone tool calls `dress(props, CAT, { zone })` once its district files have run: it reads the room's own prop rows and adds mondo's PSX candles
   (`cnd_*`, bake-candles.py) where a candle belongs, and nowhere else:
     - AT AN ALTAR (`stone_altar`): a standing candlestick on the floor at each end of it (1.2 m out along its length: the altar the game draws
       is the Meshy block, 0.8 m wide, not the 2.1 m slab of its footprint, so nothing stands on the slab's ends);
     - ON A SET TABLE (a table that already has something standing on it: the room says how a thing stands on that table, and the candle copies
       that row's `y` / `floor` word for word, so it can not hang in the air or sink): one candlestick, clump or fat candle, on a free spot;
     - ON A CLOSED COFFIN's lid: a clump;
     - ON A SIGIL (`ritual_circle`): seven loose candles on the star's points (the old ring of candles lay on these; a ring only ever belonged here).
   Never where a light already stands (a candle, lantern, lamp, candelabra or torch within 2.5 m), never on a spot something stands on.
   Every row is `noLight: true` (the flame card and its glow are the light: a room has ten real lights and the lamps come first), no row blocks.
   The same rows every run (the pick is the anchor's own place, hashed). */
const TABLES = { mh_table: 0.84, west_table: 0.87, psx_dinner_table_1: 0.86, psx_table_large_2: 0.97, psx_table_large_3: 0.91, round_desk: 0.76, coffee_table: 0.46,
    psx_coffee_table_1: 0.66, psx_bedside_table_1: 0.64, trestle_table: 0.86, tulip_table: 0.74 };
const COFFINS = { psxg_coffin: 0.45 };
const LIT = /candle|cnd_|lantern|lamp|candelabra|torch|brazier|votive|campfire|hearth/;
const ON_TABLE = ['cnd_stick_brass', 'cnd_stick_copper', 'cnd_clump_4', 'cnd_stick_iron', 'cnd_candle_fat', 'cnd_stick_slim', 'cnd_clump_5'];
const SMALL = ['cnd_candle_a', 'cnd_candle_tall', 'cnd_candle_stub', 'cnd_candle_fat'];
const r2 = v => Math.round(v * 100) / 100;
const hash = (x, z, k) => { let h = Math.imul(Math.round(x * 100) | 0, 73856093) ^ Math.imul(Math.round(z * 100) | 0, 19349663) ^ Math.imul((k | 0) + 7, 83492791); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
/* a prop's own (lx, lz) in the room: three-renderer.js stands a row at rotation.y = PI - face */
const turn = (p, lx, lz) => { const t = Math.PI - (p.face || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [lx * c + lz * s, -lx * s + lz * c]; };

function dress(props, CAT, opts) {
    opts = opts || {};
    const want = opts.rules || { altar: true, table: true, coffin: true, sigil: true }, every = opts.every || 1, out = [];
    const all = props.filter(p => p && p.key && p.x != null && p.z != null && !p.wall && !p.ceil);
    const lvl = p => (p.y || 0);
    const near = (x, z, y, r, test, dy) => all.concat(out).some(q => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r && Math.hypot(q.x - x, q.z - z) < r && Math.abs(lvl(q) - y) < (dy || 2.5) && test(q));
    const plain = p => p.h == null && p.span == null && p.s == null && p.scale == null && !p.pd;
    const push = (key, x, z, like, extra) => { const o = { key, x: r2(x), z: r2(z) }; if (like.y != null) o.y = like.y; if (like.floor != null) o.floor = like.floor; if (like.plot != null) o.plot = like.plot;
        o.face = Math.round(hash(x, z, 3) * 360); o.noLight = true; o.noBlock = true; Object.assign(o, extra || {}); out.push(o); return o; };
    all.forEach(p => {
        if (!plain(p)) return;
        const c = CAT[p.key]; if (!c) return;
        if (want.altar && p.key === 'stone_altar') {
            if (near(p.x, p.z, lvl(p), 3.0, q => q !== p && /cnd_|candelabra/.test(q.key))) return;
            const like = {}; if (p.y != null) like.y = p.y; if (p.floor != null) like.floor = p.floor;
            const k = hash(p.x, p.z, 1) < 0.5 ? 'cnd_floor_brass' : 'cnd_floor_iron';
            [-1.2, 1.2].forEach(lx => { const d = turn(p, lx, 0), x = p.x + d[0], z = p.z + d[1];
                if (!near(x, z, lvl(p), 0.3, q => q !== p && !/rug|carpet|stain|circle/.test(q.key), 1.2)) push(k, x, z, like, { face: 0 }); });
            return;
        }
        if (want.table && TABLES[p.key] != null) {
            if (hash(p.x, p.z, 2) >= 1 / every) return;
            const top = TABLES[p.key], reach = Math.max(0.45, (c.foot || 0.5) * 0.8);
            const sib = all.find(q => q !== p && q.y != null && Math.hypot(q.x - p.x, q.z - p.z) < reach && Math.abs(lvl(q) - lvl(p) - top) < 0.04 && !/rug|carpet|cloth/.test(q.key));
            if (!sib) return;
            if (near(p.x, p.z, lvl(sib), 2.5, q => LIT.test(q.key), 1.6)) return;
            const spots = [[0, 0], [0.22, 0.1], [-0.22, -0.1], [0.18, -0.2], [-0.18, 0.2], [0.3, 0], [-0.3, 0]];
            const spot = spots.find(s => !near(p.x + s[0], p.z + s[1], lvl(sib), 0.24, q => q !== p && q.y != null && !/rug|carpet/.test(q.key), 0.5));
            if (!spot) return;
            const small = top < 0.7;
            push((small ? SMALL : ON_TABLE)[Math.floor(hash(p.x, p.z, 4) * (small ? SMALL : ON_TABLE).length)], p.x + spot[0], p.z + spot[1], { y: sib.y, floor: sib.floor });
            return;
        }
        if (want.coffin && COFFINS[p.key] != null) {
            if (near(p.x, p.z, lvl(p), 2.0, q => LIT.test(q.key))) return;
            if (near(p.x, p.z, lvl(p) + COFFINS[p.key], 0.5, q => q !== p && q.y != null && lvl(q) > lvl(p) + 0.2, 0.6)) return;
            const d = turn(p, 0, 0.55); push(hash(p.x, p.z, 5) < 0.5 ? 'cnd_clump_4' : 'cnd_clump_5', p.x + d[0], p.z + d[1], { y: r2(lvl(p) + COFFINS[p.key]), floor: p.floor });
            return;
        }
        if (want.sigil && p.key === 'ritual_circle') {
            if (near(p.x, p.z, lvl(p), 2.2, q => /^cnd_/.test(q.key))) return;
            const like = {}; if (p.floor != null) like.floor = p.floor; if (p.y != null && p.y > 0.05) like.y = r2(p.y);
            for (let i = 0; i < 7; i++) { const a = (i * 3 / 7) * Math.PI * 2 - Math.PI / 2, d = turn(p, Math.cos(a) * 1.68, Math.sin(a) * 1.68);
                push(SMALL[(i * 3 + Math.floor(hash(p.x, p.z, 6) * 4)) % 4], p.x + d[0], p.z + d[1], like); }
        }
    });
    out.forEach(o => props.push(o));
    return out;
}
module.exports = { dress, TABLES };
