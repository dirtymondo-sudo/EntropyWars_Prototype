/* cave-shell.js — THE DUG CAVES (2026-12-24, the Cavern / tunnels rebuild). Shared by bake-ug.js and bake-underground.js (repo-only tooling).
   A room whose design file says `cave: { ... }` has its rock drawn as ONE model (walls, roof, floors, cliffs, dripstone) by bake-caves.py from the
   room's own squares, in place of the box walls and the block roof. Three steps:
       node <the room's tool> <key> --cells       writes docs/areas/cavern/caves/<key>.json (the squares, their floors, roofs, places, lamps)
       python3 bake-caves.py <key> <out dir>      draws cave_<key>.glb and writes caves/<key>.out.json (the lamps' places, the springs)
       node <the room's tool> <key>               lays the room (floor squares `low`: walked and fought on here, drawn by the model)
   THE GRID: a wall stands just outside its square, never in it; every open square stays whole. `fieldOut` closes the rock, the dripstones and the Needle.
   Notes: docs/notes/areas-complexes.md "THE DUG CAVES". */
'use strict';
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, 'caves'), r2 = v => Math.round(v * 100) / 100;
/* the lights a prop throws on the painted rock: [colour, strength, reach, height] */
const AMB = [1, 0.62, 0.26], CY = [0.4, 0.85, 1], TEAL = [0.35, 1, 0.75];
const GLOW = { cave_torch: [AMB, 1.5, 15, 1.7], brazier: [AMB, 1.5, 15, 1.7], campfire: [AMB, 1.6, 15, 0.9], ship_lantern: [AMB, 0.9, 11, 1.5], lit_candle: [AMB, 0.35, 6, 0.5], crystal_cluster: [CY, 1.2, 13, 1], meshy_crystal_shards: [CY, 0.7, 10, 0.8],
    woods_glowcap: [TEAL, 0.5, 8, 0.8], light_glow: [[1, 0.3, 0.2], 1.0, 12, 0.6], railway_lantern: [AMB, 0.9, 11, 1] };
/* S = { key, W, H, C, gx, gz, open(x,y) (dry or wet), wet(x,y), blocked(x,y) (a square the model fills), floor(x,y) m (a wet square: its bed), ceil(x,y) m, high(x,y) m of air over the spring line, theme(x,y), props, CAT, extras, doors: [[x,y]], sh } */
module.exports = S => {
    const { W, H, C, gx, gz } = S, file = path.join(DIR, S.key + '.json'), outFile = path.join(DIR, S.key + '.out.json'), key = 'cave_' + S.key;
    const grid = f => { const o = []; for (let y = 0; y < H; y++) { const r = []; for (let x = 0; x < W; x++) r.push(f(x, y)); o.push(r); } return o; };
    return {
        key,
        cells() {
            const lamps = []; S.props.forEach(p => { const g = GLOW[p.key]; if (g) lamps.push([p.x, r2((p.y || 0) + g[3]), p.z, g[0], g[1], g[2]]); });
            fs.mkdirSync(DIR, { recursive: true });
            fs.writeFileSync(file, JSON.stringify({ about: 'written by --cells, read by bake-caves.py (cave-shell.js says how)', key: S.key, W, H, C, x0: gx(0), z0: gz(0), top: S.sh,
                open: grid((x, y) => S.open(x, y) ? 1 : 0), wet: grid((x, y) => S.wet(x, y) ? (S.wet(x, y) === 'lava' ? 2 : 1) : 0), floor: grid((x, y) => S.open(x, y) ? r2(S.floor(x, y)) : 0),
                ceil: grid((x, y) => S.open(x, y) ? r2(S.ceil(x, y)) : 0), high: grid((x, y) => S.open(x, y) ? r2(S.high(x, y)) : 0), wide: grid((x, y) => S.open(x, y) ? S.wide(x, y) : 0), theme: grid((x, y) => S.open(x, y) ? S.theme(x, y) : ''), doors: S.doors || [], extras: S.extras || [], climbs: S.climbs || [], bands: S.bands || null, sky: !!S.sky, ownFloor: !!S.ownFloor, lamps }));
            console.log('written: ' + path.relative(process.cwd(), file) + ' (' + lamps.length + ' lamps, ' + (S.extras || []).length + ' set pieces)');
        },
        out() { if (!fs.existsSync(outFile)) throw new Error('run bake-caves.py ' + S.key + ' first'); return JSON.parse(fs.readFileSync(outFile, 'utf8')); },
        /* the terrain's rows: every square drawn by the model; the rock, the wet edges' stones and the filled squares out of a fight */
        fieldOut() { const b = Buffer.alloc(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) b[y * W + x] = !S.open(x, y) ? 7 : S.blocked(x, y) ? 3 : 0;   /* (7 = rock: bits 1 + 2 no battle square, bit 4 a wall on the small map) */ return "{ nx: " + W + ', nz: ' + H + ', x0: ' + gx(0) + ', z0: ' + gz(0) + ', C: ' + C + ", d: '" + b.toString('base64') + "' }"; },
        low() { const b = Buffer.alloc(W * H, 2); if (S.ownFloor) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (S.open(x, y)) b[y * W + x] = 0; return b.toString('base64'); },   /* (`ownFloor`: the room's own ground is drawn, the model only its rock) */
        /* the model and its real lamps (for the people and the props) */
        rows() { const O = this.out(), a = [{ key, x: 0, z: 0, face: 180, y: O.y0, sunk: true }]; O.lamps.forEach(l => a.push({ key: 'lamp_light', x: l[0], y: l[1], z: l[2], sunk: true, noBlock: true, light: { color: parseInt(l[3], 16), intensity: l[4], dist: l[5], y: 0 } })); return a; },
        springs() { return this.out().springs.map((s, i) => ({ k: 'fall', id: 'cave:' + S.key + ':spring' + i, x: s[0], z: s[1], face: s[2], w: s[5], y0: s[3], y1: s[4], key: 'water' })); },
    };
};
/* THE POOLS of a dug cave: each is ONE `stream` row (`rects`): its own squares and the rock squares round them, so the water runs on under the rock and no dry strip is left at a wall. The ground under it is flat
   at the rim's height: the water's own carve makes the soft shore. S = { W, H, C, gx, gz, open, wet(x,y), level(x,y), rim(x,y) m, kind(x,y) 'lava' or nothing } */
module.exports.pools = S => {
    const { W, H, C, gx, gz } = S, r2 = v => Math.round(v * 100) / 100, used = new Set(), out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!S.wet(x, y) || used.has(x + ',' + y)) continue;
        const c = [[x, y]], all = new Set([x + ',' + y]); used.add(x + ',' + y);
        for (let i = 0; i < c.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = c[i][0] + dx, Y = c[i][1] + dy, k = X + ',' + Y; if (S.wet(X, Y) && !used.has(k) && S.level(X, Y) === S.level(x, y)) { used.add(k); all.add(k); c.push([X, Y]); } }
        c.forEach(([a, b]) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (a + dx >= 0 && b + dy >= 0 && a + dx < W && b + dy < H && !S.open(a + dx, b + dy)) all.add((a + dx) + ',' + (b + dy)); });
        const rects = [], left = new Set(all); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { if (!left.has(a + ',' + b)) continue; let w = 1; while (left.has((a + w) + ',' + b)) w++; let h = 1; while (Array.from({ length: w }, (_, i) => left.has((a + i) + ',' + (b + h))).every(Boolean)) h++;
            for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) left.delete((a + i) + ',' + (b + j)); rects.push([gx(a), gz(b), gx(a + w), gz(b + h)]); }
        const side = (dx, dy) => c.every(([a, b]) => S.wet(a + dx, b + dy) || !S.open(a + dx, b + dy)) ? C : 0, cx = c.map(q => q[0]), cy = c.map(q => q[1]), lava = S.kind && S.kind(x, y) === 'lava',
            X0 = r2(gx(Math.min(...cx)) - side(-1, 0)), X1 = r2(gx(Math.max(...cx) + 1) + side(1, 0)), Z0 = r2(gz(Math.min(...cy)) - side(0, -1)), Z1 = r2(gz(Math.max(...cy) + 1) + side(0, 1)), flat = X1 - X0 >= Z1 - Z0;
        out.push({ k: 'stream', key: lava ? 'lava' : 'water', absY: true, pts: flat ? [[X0, r2((Z0 + Z1) / 2)], [X1, r2((Z0 + Z1) / 2)]] : [[r2((X0 + X1) / 2), Z0], [r2((X0 + X1) / 2), Z1]], w: r2(flat ? Z1 - Z0 : X1 - X0),
            y: r2(S.rim(x, y) - (lava ? 0 : 0.3)), depth: lava ? 0.1 : 0.55, bank: 0, rects, ...(lava ? {} : { look: 'deep_water' }) }); }
    return out;
};
/* THE CAVE'S OWN STONE (12-28): a loose rock prop asked for in a dug cave is drawn by the model in the stone of the place it lies in (black sea rocks stood on red sandstone):
   `block` = a boulder that fills its square, else a loose stone no higher than a step. Returns the set piece, or null for any other prop */
module.exports.stone = (key, x, y, z, o, block) => { if (!/^(ocean_rock_\d+|lake_rock|cave_stone|rf_rock_\d+|psxg_rock_\d+|hw_stone_2)$/.test(key)) return null; const h = (o && o.h) || (block ? 1.5 : 0.5);
    return { t: block ? 'boulder' : 'stone', x, y, z, h: r2(block ? Math.max(1.1, Math.min(h, 2.4)) : Math.min(h, 0.6)) }; };
