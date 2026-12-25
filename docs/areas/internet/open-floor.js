/* THE INTERNET, REBUILT (2026-12-24, area 19 of the story area brief): every tile is one big thing you walk into. Run by bake-internet.js after the district
   files. Nothing here moves a walk, a height, a way, the mail, a person or a find. A solid piece fills whole 3.5 m squares. */
'use strict';
const KIT = require('./kit.js'), OS = require('./os.js');
/* the land of the globe, 48 columns (7.5 degrees) x 20 rows (80 N to 70 S, 7.5 degrees) */
const LAND = ['..............####........................####....', '..###########..###......#...##################..', '..############.##......##.###################...', '....###########.......##.####################...', '.....#########........########################..', '......########........#######################...', '.......######..........##.##################....', '........####..........######.##############.....', '.........###.........########.##..####.##.......', '..........##.#.......#########.....##..##.#.....', '...........####......#########......#..#..#.....', '............#####......######........#.##.##....', '............######......#####............#.##...', '............#####.......#####.#..........####...', '.............####.......####.#..........######..', '.............###.........###............######..', '.............##..........##..............##.##..', '.............#..............................#...', '.............#..................................', '................................................'];
exports.lay = function ({ ctx, props, npc, ARCH, taken, errs }) {
    const S = ctx.S, F = ctx.F, H = ctx.H, C = S.C, r2 = S.r2;
    const drop = re => { for (let i = ARCH.length - 1; i >= 0; i--) if (re.test(ARCH[i].id)) ARCH.splice(i, 1); };
    const cull = (c, ids, test) => { for (let i = props.length - 1; i >= 0; i--) { const p = props[i], sx = Math.floor((p.x - c.gx(0)) / C), sy = Math.floor((p.z - c.gx(0)) / C); if (ids.some(id => { const q = c.plot[id]; return sx >= q.sx && sx < q.sx + 12 && sy >= q.sy && sy < q.sy + 12; }) && test(p.key)) { props.splice(i, 1); taken.delete(sx + ':' + sy); } } };
    const solid = (c, id, lx, ly, w, d, h) => { const p = c.plot[id]; c.feat({ k: 'wall', absY: true, x0: c.gx(p.sx + lx), z0: c.gx(p.sy + ly) + d * C / 2, x1: c.gx(p.sx + lx + w), z1: c.gx(p.sy + ly) + d * C / 2, t: d * C, h, y: p.base, ghost: true, block: true, rail: false });
        for (let y = 0; y < d; y++) for (let x = 0; x < w; x++) { const k = (p.sx + lx + x) + ':' + (p.sy + ly + y); if (c.isWalk(p.sx + lx + x, p.sy + ly + y)) errs.push('a solid on the walk ' + id + ' ' + (lx + x) + ',' + (ly + y)); taken.add(k); } };
    /* ── THE SERVER FARM: canyons of machines, both sides of every aisle ── */
    const HALL = ['P01-00', 'P00-01', 'P01-01', 'P02-01', 'P01-02', 'P00-00']; cull(S, HALL, k => /server_rack|cyber_dish|cable_drum/.test(k)); drop(/^net:cloud:/);
    let n = 0;
    HALL.forEach(id => [[2, 0], [7, 0], [2, 7], [7, 7]].forEach(([lx, ly], q) => { if (id === 'P00-01' && q === 2) return; if (id === 'P00-00' && q !== 3) return;
        const p = S.plot[id], w = 3, d = 5; for (let i = 0; i < npc.length; i++) { const sx = Math.floor((npc[i].x - S.gx(0)) / C) - p.sx, sy = Math.floor((npc[i].z - S.gx(0)) / C) - p.sy; if (sx >= lx && sx < lx + w && sy >= ly && sy < ly + d) { npc[i].x = S.gc(p.sx + (q % 2 ? 10 : 1)); } }
        const h = [12, 14, 10, 12][(n + q) % 4]; n++;
        S.look('racks_' + id + q, id, lx + w / 2, ly + d / 2, 0, a => { const X = w * C, Z = d * C; a.box(0, 0, 0, X - 0.1, h, Z - 0.1, 'gunmetal', 0x8a98ac, { glow: 0.2, gain: 1.6 });
            for (let k = 0; k < d; k++) for (const s of [1, -1]) { a.P.push({ s: 'leds', p: [r2(s * X / 2), 0.3, r2((k - (d - 1) / 2) * C)], ry: -s * 90, unit: 2, size: [3.2, h - 0.8], seed: n * 50 + k + (s > 0 ? 7 : 0), cols: [[0x30ff70, 0x40e0ff], [0x40e0ff, 0xffffff], [0x30ff70, 0xffb030]][n % 3] }); a.box(s * (X / 2 + 0.03), 0, (k - (d - 1) / 2) * C + C / 2, 0.4, h, 0.24, 'gunmetal', 0xc8d4e4, { glow: 0.3, gain: 1.6 }); }
            for (let k = 0; k < w; k++) for (const s of [1, -1]) a.P.push({ s: 'leds', p: [r2((k - 1) * C), 0.3, r2(s * Z / 2)], ry: s > 0 ? 0 : 180, unit: 2, size: [3.2, h - 0.8], seed: n * 90 + k + (s > 0 ? 7 : 0) });
            a.box(0, h, 0, X + 0.4, 0.5, Z + 0.4, 'gunmetal', 0x4a5666); a.box(0, h + 0.5, 0, X + 0.5, 0.12, Z + 0.5, null, 0x40e0ff, { glow: 1 });
            for (let k = 0; k < 5; k++) { const col = [0x40e0ff, 0xff5fb0, 0xffe040, 0x30ff70, 0xb070ff][k]; { const x0 = -3 + k * 1.5; let px = x0, py = h + 0.5; for (let v = 0; v <= 14; v++) { const t = v / 14 * Math.PI, x = x0 + (1 - Math.cos(t)) * (2 + k * 0.4) * (q % 2 ? -1 : 1), y = h + 0.5 + Math.sin(t) * (4 + k * 0.7); if (v) a.box((px + x) / 2, Math.min(py, y) - 0.2, -5 + k * 2.4, Math.abs(x - px) + 0.4, Math.abs(y - py) + 0.4, 0.4, null, col, { glow: 0.7 }); px = x; py = y; } } } });
        solid(S, id, lx, ly, w, d, h); }));
    /* light falling out of the Cloud into the machines */
    S.look('cloudrain', 'P01-01', 6, 6, 0, a => { for (let i = 0; i < 90; i++) { const t = i * 2.399, r = 2.5 + Math.sqrt(i) * 1.75, h = 2 + (i * 7) % 9; a.box(Math.cos(t) * r, 15.5 + (i * 5) % 11, Math.sin(t) * r, 0.12, h * 0.6, 0.12, null, [0xffffff, 0x40e0ff, 0xffffff][i % 3], { glow: 1 }); }
        KIT.words(a, 'THE CLOUD', 0, 12.5, 0, 16, 2.8, '#ffffff', 'archivo'); KIT.words(a, 'IT IS SOMEBODY ELSE\'S COMPUTER', 0, 11.2, 0, 14, 1.0, '#7fffd0'); });
    /* ── THE FEED: a street of screens as high as the scroll is long ── */
    drop(/^net:post\d+:/); drop(/^net:foryou:/); cull(F, ['P05-01', 'P06-01', 'P07-01'], k => /bench/.test(k));
    const POST = [['@MAIN_CHARACTER', 'POV: YOU OPENED THE APP FOR ONE MINUTE', '#1a1030', '#ffffff'], ['@DAILY_DOSE', 'YOU WON\'T BELIEVE NUMBER 7', '#ffe23a', '#111111'], ['@USER_48213', 'THIS IS FINE', '#ff6a2a', '#ffffff'], ['@HOT_TAKES', 'UNPOPULAR OPINION: WATER IS WET', '#2a2a2a', '#ff5fb0'], ['@GLOW_UP', 'GET READY WITH ME', '#ffc0dc', '#5a1038'], ['@PERSISTENT', 'DAY 412 OF ASKING', '#3fa0ff', '#ffffff'], ['@SUSPENSE', 'WAIT FOR IT...', '#101010', '#7fffd0'], ['@NEWS_NOW', 'BREAKING: NOTHING HAPPENED', '#b01020', '#ffffff'], ['@STORYTIME', 'STORYTIME (NOT CLICKBAIT)', '#6a3fd0', '#ffffff'], ['@TESTED_IT', 'I TRIED IT SO YOU DON\'T HAVE TO', '#20c080', '#08221c'], ['@REPLY_GUY', 'RATIO', '#f4f4f4', '#111111'], ['@SLEEP_AID', '10 HOURS OF RAIN SOUNDS', '#0c2a4a', '#bfe4ff']];
    let k = 0;
    ['P05-01', 'P06-01', 'P07-01'].forEach((id, pi) => [[1, 1, 0], [7, 1, 0], [1, 9, 180], [7, 9, 180]].forEach(([lx, ly, ry], q) => { if (pi === 2 && q % 2) return; const w = 4, d = 2;
        const m = 3 + (q + pi) % 2;
        F.look('wall' + pi + q, id, lx + 2, ly + 1, ry, a => { let y = 0; for (let i = 0; i < m; i++) { const n = (k++ * 5) % 12, P = POST[n], h = [8, 6, 9.5, 7][n % 4], W = 13.6;   // a stack of old monitors, each with its own page up
                a.box(0, y, -0.1, W, h, 6.4, null, 0xd6cfb6, { glow: 0.28 }); a.box(0, y + 0.35, 3.15, W - 0.5, h - 0.7, 0.2, null, 0xbdb59a, { glow: 0.25 });
                OS.win(a, { t: 'post', n, who: P[0], w: P[1] }, 0, y + 0.6, 3.2, W - 1.1, h - 1.2, { slab: false, px: 50, d: 0.12 });
                for (const s of [-1, 1]) OS.win(a, { t: 'case', n: n % 3 }, s * (W / 2), y + 0.2, -0.1, 5.8, h - 0.4, { slab: false, ry: -s * 90, tex: [216, 288], d: 0.02, glow: 0.8 });
                y += h; }
            OS.win(a, { t: 'case', n: 3 }, 0, 0.2, -3.3, 13, y - 0.4, { slab: false, ry: 180, tex: [400, 480], d: 0.02, glow: 1.0 }); });
        solid(F, id, lx, ly, w, d, 24); }));
    /* THE BIG MONITOR at the street's end, the page that looks back; out of its top the error box somebody dragged across the sky */
    F.look('foryou', 'P07-01', 10.5, 6, 90, a => { a.box(0, 0, 0, 12, 2.2, 3.3, null, 0xc8c1a8, { glow: 0.25 }); a.box(0, 2.2, 0, 21, 17.4, 3.3, null, 0xd6cfb6, { glow: 0.28 }); a.box(0, 3.0, 1.6, 20, 15.8, 0.2, null, 0xb8b095, { glow: 0.25 });
        OS.win(a, { t: 'eye' }, 0, 4.4, 1.7, 18.4, 13.8, { slab: false, px: 48, d: 0.1 });
        for (let i = 0; i < 22; i++) { const u = i / 21; OS.win(a, { t: 'dlg', title: 'Error', lines: ['IT KNOWS WHAT', 'YOU WANT'], btns: ['KEEP SCROLLING'] }, -13 + i * 1.3 + Math.sin(u * 7) * 1.2, 20.5 + Math.sin(u * 3.6) * 9 + i * 0.32, 1.2 + i * 0.13, 7, 4, { d: 0.1, both: true }); } });
    ARCH.forEach(r => { r.parts = r.parts.filter(p => !p.face); });
    require('./tiles.js').lay({ ctx, props, taken, npc, solid, drop, errs });
    /* ── THE START BAR: over the Desktop's south gate, the whole tile long ── */
    H.look('startbar', 'P04-04', 6, 11.4, 180, a => { for (const x of [-19, 19]) a.box(x, 0, 0, 1.2, 9, 1.2, null, 0x2a5ad8, { glow: 0.4 }); OS.win(a, { t: 'taskbar' }, 0, 8.6, 0, 40, 3.4, { both: true, d: 1.0, px: 44, tint: 0x2a5ad8 }); });
    /* ── THE WALLPAPER: green hills and a blue sky all round, three hundred metres off ── */
    H.sky('wallpaper', 0, 0, -70, 0, a => { const n = 16, R = 330, w = 2 * R * Math.tan(Math.PI / n); for (let i = 0; i < n; i++) { const t = i / n * 360, q = t * Math.PI / 180; a.P.push({ s: 'quad', p: [r2(-Math.sin(q) * R), 0, r2(-Math.cos(q) * R)], size: [r2(w + 1), 262], ry: -t, key: 'urban:NetWall', uv: 'fit', crop: [(3 - i % 4) / 4, 0, (4 - i % 4) / 4, 1], kind: 'wall', glow: 6, tint: 0x3a3a3a }); a.P.push({ s: 'quad', p: [r2(-Math.sin(q) * R), 262, r2(-Math.cos(q) * R)], size: [r2(w + 1), 400], ry: -t, key: 'urban:NetWall', uv: 'fit', crop: [(3 - i % 4) / 4, 0.994, (4 - i % 4) / 4, 0.998], kind: 'wall', glow: 6, tint: 0x3a3a3a }); } a.box(0, 0.5, 0, r2(2.1 * R), 0.5, r2(2.1 * R), 'urban:NetLawn', 0x3a3a3a, { uv: 90, kind: 'wall', glow: 6 }); });
    /* ── THE GLOBE: ninety metres of world in wire and light, over the Desktop: seen from every tile ── */
    drop(/^net:globe:/);
    H.sky('globe', 0, 0, 92, 0, a => { const R = 45; const at = (la, lo) => { const A = la * Math.PI / 180, B = lo * Math.PI / 180; return [r2(Math.cos(A) * Math.cos(B) * R), r2(Math.sin(A) * R), r2(Math.cos(A) * Math.sin(B) * R)]; };
        [-60, -30, 0, 30, 60].forEach(la => { const r = R * Math.cos(la * Math.PI / 180); a.cyl(0, R * Math.sin(la * Math.PI / 180), 0, r, 0.35, null, 0x40e0ff, { seg: 48, ri: r - 0.35, glow: 1 }); });
        for (let m = 0; m < 6; m++) { const pr = []; for (let i = 0; i < 72; i++) { const t = i / 72 * 2 * Math.PI, st = R * 2 * Math.PI / 72, ang = m * 30, c0 = Math.cos(t) * R, hh = Math.abs(Math.cos(t)) * st + 0.35; a.box(c0 * Math.cos(ang * Math.PI / 180), Math.sin(t) * R - hh / 2, -c0 * Math.sin(ang * Math.PI / 180), Math.abs(Math.sin(t)) * st + 0.35, hh, 0.35, null, 0x40e0ff, { glow: 1, ry: ang }); } }
        LAND.forEach((row, y) => { for (let x = 0; x < 48; x++) if (row[x] === '#') { const la = 78 - y * 7.5, lo = -180 + x * 7.5 + 3.75, q = at(la, lo), w = 7.5 * Math.PI / 180 * R * Math.cos(la * Math.PI / 180) * 0.84; a.box(q[0], q[1] - 2.3, q[2], w, 4.6, 0.7, null, (x + y) % 3 ? 0xffffff : 0x30ff70, { glow: 0.95, ry: 90 - lo }); } }); });
};
/* THE CLOUD: a real one (the cloud cards), forty metres across, over the hall's middle */
exports.cloud = function ({ plot, gx }) { const p = plot['P01-01'], X = gx(p.sx + 6), Z = gx(p.sy + 6), rows = []; let s = 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120; i++) { const t = rnd() * 6.283, d = Math.sqrt(rnd()), up = (1 - d * d) * rnd(); rows.push([X + Math.cos(t) * d * 23, p.base + 27 + up * 14, Z + Math.sin(t) * d * 19, 4.5 + rnd() * 4 * (1.2 - d), 0.95]); }
    const b = Buffer.alloc(rows.length * 10); rows.forEach((r, i) => { for (let k = 0; k < 4; k++) b.writeInt16LE(Math.round(r[k] * 10), i * 10 + k * 2); b.writeInt16LE(Math.round(r[4] * 100), i * 10 + 8); });
    return { bed: false, far: 0, n: rows.length, d: b.toString('base64') }; };
