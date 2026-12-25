#!/usr/bin/env node
/* bake-pvp-map.js (2026-12-25): THE PVP MAPS' OWN ROOMS. Cuts a spot out of a story room into a small room of its own that holds one 5v5 board,
   turns one half of it round onto the other half so both teams get the same ground, and refuses a board that is not fair.
   Notes: docs/notes/maps-terrain-battle.md "THE PVP MAPS' OWN ROOMS".

     node bake-pvp-map.js --find <story room> [--S 13] [--layout corner|edge] [--top 5]     the story room's best spots for a board (metres of the room's middle)
     node bake-pvp-map.js <map file> [--dry-run]                                            build docs/areas/pvp/<map file> into data.js (a refused board is not written)
     node bake-pvp-map.js --check [<room id> ...]                                           judge the PvP rooms that stand in data.js (none named = all of them)

   A MAP FILE (docs/areas/pvp/<name>.js, one thread a file) exports:
     id      the new room's id, 'pvp_<name>'
     from    the story room it is cut from;  x, z = the board's middle there (metres; snapped to the story room's 3.5 m squares)
     S       13 or 11;  layout 'corner' | 'edge';  pad = squares of scenery kept round the board (default 5)
     label   the map's name;  site = the site whose PvP map this becomes ('prebuilt_technoticlan'); left out = a new map with its own card
     half    's' | 'n' | 'e' | 'w': the half that is kept, the other half becomes its half turn (null = no turning, every row as it was cut)
     drop    (row, kind) => true for a row of the story room that must not come along (kind = 'prop' | 'feature' | 'mark' | 'decal')
     edit    (room, K) => {}: what is built on it by hand, after the turning (K below: every K call builds the pair)
     room    instead of `from` and the rest: the finished room itself, drawn by the map file (docs/areas/pvp/spaceship.js); only judged and written
     whole   (src, sb) => room: the map file lays the WHOLE room itself (no cut, no turning; x, z, pad, half, drop, edit are not read); the tool adds the seats and judges it
     flora   true = the story room's scattered plants and stones may stand on the board too (default: only round it)
*/
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { loadGameData } = require('./load-data.js');
const FILE = path.join(__dirname, 'data.js'), Q = 3.5, LV = 1.75;
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : (A[i + 1] == null || A[i + 1].startsWith('--')) ? true : A[i + 1]; };
const r2 = v => { const q = Math.round(v * 1000) / 1000; return Object.is(q, -0) ? 0 : q; };
const clone = o => JSON.parse(JSON.stringify(o));

/* data.js run once; `raw` = the rooms with the sheet keys their authors wrote (the zone looks not yet laid over them) */
function load(src, raw) {
    if (src == null && !raw) return loadGameData({ quiet: true });
    const f = path.join(os.tmpdir(), 'ew-pvp-' + process.pid + '.js');
    fs.writeFileSync(f, (raw ? 'window.EW_NO_ZONE_LOOKS = true; window.EW_NO_ZONE_DECALS = true;\n' : '') + (src == null ? fs.readFileSync(FILE, 'utf8') : src));
    try { return loadGameData({ quiet: true, file: f }); } finally { fs.unlinkSync(f); }
}

/* ── THE FAIR BOARD ── */
const ok = c => !!(c && c.in && !c.rock && !c.hazard);
function wallsOf(R, S) { const W = {}; (R.walls || []).forEach(w => { W[w.x + ',' + w.y + ',' + w.side] = w; }); return W; }
/* every square's steps from the squares `from`: along the four sides, one level up or down a step, no thin wall crossed */
function steps(R, S, from) {
    const W = wallsOf(R, S), D = {}, q = from.map(p => p.slice()); q.forEach(p => { D[p] = 0; });
    const wall = (x, y, nx, ny) => { const w = nx > x ? W[x + ',' + y + ',E'] : nx < x ? W[nx + ',' + y + ',E'] : ny > y ? W[x + ',' + y + ',S'] : W[x + ',' + ny + ',S']; return w && !w.low; };
    while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
            const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= S || ny >= S || D[[nx, ny]] != null) continue;
            const a = R.cells[y][x], b = R.cells[ny][nx]; if (!ok(b) || Math.abs((a.tile | 0) - (b.tile | 0)) > 1 || wall(x, y, nx, ny)) continue;
            D[[nx, ny]] = D[[x, y]] + 1; q.push([nx, ny]);
        }
    }
    return D;
}
const WANT = { '13corner': [18, 7], '13edge': [10, 4], '11corner': [14, 5], '11edge': [8, 3] };
function judge(R, S, H, layout) {
    const bad = [], note = [], T = (x, y) => [S - 1 - x, S - 1 - y], W = wallsOf(R, S), at = (x, y) => R.cells[y][x];
    const lv = c => !ok(c) ? (c.hazard ? 'pool' : 'solid') : (c.tile | 0), odd = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const [tx, ty] = T(x, y); if (ty < y || (ty === y && tx < x)) continue;
        const a = at(x, y), b = at(tx, ty);
        if (lv(a) !== lv(b)) odd.push(`${x},${y} ${lv(a)} / ${tx},${ty} ${lv(b)}`);
        else if (a.rock && Math.abs((a.rockTop || 0) - (b.rockTop || 0)) > LV) odd.push(`${x},${y} top ${r2(a.rockTop || 0)} m / ${tx},${ty} top ${r2(b.rockTop || 0)} m`);
        else if (ok(a) && (a.seat !== false) !== (b.seat !== false)) odd.push(`${x},${y} / ${tx},${ty}: a low piece stands in one of them`);
        else if (ok(a) && String(a.fluid || '') !== String(b.fluid || '')) odd.push(`${x},${y} ${a.fluid || 'dry'} / ${tx},${ty} ${b.fluid || 'dry'}`);
    }
    Object.keys(W).forEach(k => { const w = W[k], t = w.side === 'E' ? [S - 2 - w.x, S - 1 - w.y, 'E'] : [S - 1 - w.x, S - 2 - w.y, 'S'], v = W[t]; if (!v || !!v.low !== !!w.low || !!v.see !== !!w.see) odd.push(`thin wall ${k} has no twin at ${t}`); });
    if (odd.length) bad.push(`not the same turned half round, ${odd.length} place(s): ${odd.slice(0, 8).join(' · ')}${odd.length > 8 ? ' …' : ''}`);
    const z1 = H.zones[1].map(p => [p.x, p.y]).concat([[H.cubes[1].x, H.cubes[1].y]]), z2 = H.zones[2].map(p => [p.x, p.y]).concat([[H.cubes[2].x, H.cubes[2].y]]), mid = [];
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nz; i++) mid.push([H.nexus.x + i, H.nexus.y + j]);
    [['team 1\'s zone', z1], ['team 2\'s zone', z2], ['the middle', mid]].forEach(([n, z]) => {
        const l0 = lv(at(z[0][0], z[0][1])), no = z.filter(([x, y]) => { const c = at(x, y); return !ok(c) || (c.tile | 0) !== l0 || c.seat === false || c.fluid; });
        if (no.length) bad.push(`${n} is not flat, dry and clear: ${no.map(p => p.join(',')).join(' ')}`);
    });
    if (H.zones[1].length !== H.team || H.zones[2].length !== H.team) bad.push(`a zone holds ${H.zones[1].length} / ${H.zones[2].length} seats, not ${H.team}`);
    const d1 = steps(R, S, z1), d2 = steps(R, S, z2), near = (D, z) => Math.min(...z.map(p => D[p] == null ? Infinity : D[p]));
    const go = { en1: near(d1, z2), en2: near(d2, z1), mid1: near(d1, mid), mid2: near(d2, mid) }, want = WANT[S + (layout || 'edge')];
    if (!isFinite(go.en1)) bad.push('the two zones are not joined (a step climbs one level at most)');
    if (!isFinite(go.mid1) || !isFinite(go.mid2)) bad.push('a team cannot walk to the middle');
    if (go.en1 !== go.en2 || go.mid1 !== go.mid2) bad.push(`the walks are not the same: to the enemy ${go.en1} / ${go.en2}, to the middle ${go.mid1} / ${go.mid2}`);
    const shut = []; let solid = 0, pool = 0, high = 0, top = 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const c = at(x, y); if (!ok(c)) { c.hazard ? pool++ : solid++; continue; } if (c.tile | 0) high++; top = Math.max(top, c.tile | 0); if (d1[[x, y]] == null) shut.push([x, y]); }
    if (shut.length) bad.push(`${shut.length} open square(s) nobody can walk to: ${shut.slice(0, 10).map(p => p.join(',')).join(' ')}`);
    if (solid > S * S / 3) bad.push(`${solid} solid squares, more than a third of the board`);
    if (want && isFinite(go.en1) && (go.en1 > want[0] + 4 || go.mid1 > want[1] + 3)) note.push(`the walk is long: an open board of this layout is ${want[0]} to the enemy, ${want[1]} to the middle`);
    if (solid + pool + high < S * S * 0.08) note.push(`only ${solid + pool + high} squares of cover, water or high ground: a bare board`);
    return { bad, note, go, solid, pool, high, top, walls: Object.keys(W).length, odd: odd.length };
}
function draw(R, S, H) {
    const M = {}; H.zones[1].forEach(p => { M[[p.x, p.y]] = 'a'; }); H.zones[2].forEach(p => { M[[p.x, p.y]] = 'b'; }); M[[H.cubes[1].x, H.cubes[1].y]] = 'A'; M[[H.cubes[2].x, H.cubes[2].y]] = 'B';
    for (let j = 0; j < H.nz; j++) for (let i = 0; i < H.nz; i++) M[[H.nexus.x + i, H.nexus.y + j]] = '+';
    return R.cells.map((row, y) => '   ' + String(y).padStart(2) + '  ' + row.map((c, x) => { const m = M[[x, y]] || ''; return (ok(c) ? (c.seat === false ? 'o' : (c.tile | 0) || (c.fluid ? '~' : '.')) : c.hazard ? '!' : '#') + (m || ' '); }).join(' ')).join('\n');
}
function boardOf(sb, id) {
    const b = sb.DOOR_HQ.rooms[id].battle, H = sb.hqBattleMapHouse(b), S = H.S, sq = sb.hqBattleMapSq(b), Lt = sb.hqFieldLattice(id, false, sq);
    if (!Lt || Lt.w < S || Lt.h < S) throw new Error(id + ': the room holds no ' + S + ' x ' + S + ' board');
    const at = sb.hqBattleMapWindow(Lt, b.x, b.z, S);
    return { b, H, S, R: sb.hqFieldRaster(id, at.ox, at.oz, S, S, { cell: sq, solid: true }), off: Math.hypot(at.cx - (+b.x || 0), at.cz - (+b.z || 0)) };
}
function report(sb, id) {
    const B = boardOf(sb, id), J = judge(B.R, B.S, B.H, B.b.layout);
    if (B.off > 0.1) J.bad.push(`the board is ${r2(B.off)} m off the room's squares`);
    console.log(`\n${id}  "${B.b.label || sb.DOOR_HQ.rooms[id].label}"  ${B.S} x ${B.S} ${B.b.layout || 'edge'}  map id ${sb.hqBattleMapIdOf(id)}`);
    console.log(draw(B.R, B.S, B.H));
    console.log(`   steps to the enemy ${J.go.en1}, to the middle ${J.go.mid1} · solid ${J.solid}, water / pits ${J.pool}, raised ${J.high} (highest ${J.top}), thin walls ${J.walls}`);
    J.note.forEach(n => console.log('   note: ' + n)); J.bad.forEach(n => console.log('   NOT FAIR: ' + n)); if (!J.bad.length) console.log('   FAIR');
    return J;
}

/* ── THE FINDER ── */
function find(roomId) {
    const sb = load(), S = +opt('S', 13), layout = opt('layout', 'corner'), Lt = sb.hqFieldLattice(roomId, false, Q); if (!Lt) throw new Error(roomId + ' has no battle squares');
    const all = sb.hqFieldRaster(roomId, 0, 0, Lt.w, Lt.h, { cell: Q, solid: true }), H = sb.hqBattleMapHouse({ S, layout }), out = [];
    const need = sb.hqBattleMapTiles(H);
    for (let oz = 0; oz + S <= Lt.h; oz++) for (let ox = 0; ox + S <= Lt.w; ox++) {
        const g = (x, y) => all.cells[oz + y][ox + x], l0 = g(S >> 1, S >> 1).tile | 0; let clear = 0, odd = 0, solid = 0, high = 0;
        need.forEach(p => { const c = g(p.x, p.y); if (ok(c) && (c.tile | 0) === l0 && c.seat !== false) clear++; });
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = g(x, y), b = g(S - 1 - x, S - 1 - y), v = ok(a) ? a.tile | 0 : 99, w = ok(b) ? b.tile | 0 : 99; if (v !== w) odd++; if (v === 99) solid++; else if (v !== l0) high++; }
        if (solid > S * S * 0.4) continue;
        const cover = solid + high;
        out.push({ x: r2(Lt.x0 + (ox + S / 2) * Q), z: r2(Lt.z0 + (oz + S / 2) * Q), odd: odd / 2, solid, high, blocked: need.length - clear, score: odd / 2 + (need.length - clear) * 3 + Math.max(0, S * S * 0.15 - cover) * 1.5 });
    }
    out.sort((a, b) => a.score - b.score); const pick = [];
    out.forEach(o => { if (pick.length < +opt('top', 5) && pick.every(p => Math.hypot(p.x - o.x, p.z - o.z) > S * Q / 2)) pick.push(o); });
    console.log(`${roomId}: ${out.length} spots of ${S} x ${S}, ${layout} zones, best first`);
    pick.forEach(p => console.log(`   x ${p.x}, z ${p.z}   uneven pairs ${p.odd}, solid ${p.solid}, raised ${p.high}, zone / middle squares to clear ${p.blocked}`));
}

/* ── THE CUT ── */
const b64 = u8 => Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength).toString('base64'), dec = s => new Uint8Array(Buffer.from(s, 'base64'));
/* a row (feature, prop, mark, box) moved by (-ox, -oz) */
const XZ = [['x', 'z'], ['x0', 'z0'], ['x1', 'z1']], PT = { pts: 1, quad: 1 }, NEST = { exact: 1, arc: 1 };
const LOCAL = new Set(['parts', 'inner', 'median', 'paths', 'gaps', 'front', 'mover', 'light', 'glow', 'swim', 'off']);   // measured from the row itself (or handled below)
function shift(o, ox, oz) {
    const q = clone(o);
    XZ.forEach(([a, b]) => { if (typeof q[a] === 'number') q[a] = r2(q[a] - ox); if (typeof q[b] === 'number') q[b] = r2(q[b] - oz); });
    Object.keys(q).forEach(k => {
        if (PT[k] && Array.isArray(q[k])) q[k] = q[k].map(p => [r2(p[0] - ox), r2(p[1] - oz)].concat(p.slice(2)));
        else if (NEST[k] && q[k] && typeof q[k] === 'object') q[k] = shift(q[k], ox, oz);
        else if (k === 'rects') q[k] = q[k].map(p => [r2(p[0] - ox), r2(p[1] - oz), r2(p[2] - ox), r2(p[3] - oz)].concat(p.slice(4)));
        else if (k === 'off' && o.k === 'scatter') { const v = q[k]; for (let i = 0; i + 1 < v.length; i += 2) { v[i] = r2(v[i] - ox); v[i + 1] = r2(v[i + 1] - oz); } }
    });
    return q;
}
/* the same row turned half round the room's middle (0, 0) */
const BOXES = new Set(['box', 'zone', 'pit', 'crop']);
function turn(o, kind) {
    const q = clone(o), a180 = v => ((v % 360) + 540) % 360, neg = v => r2(-v);
    XZ.forEach(([a, b]) => { if (typeof q[a] === 'number') q[a] = neg(q[a]); if (typeof q[b] === 'number') q[b] = neg(q[b]); });
    if (BOXES.has(kind) && typeof q.x1 === 'number') { [q.x0, q.x1] = [q.x1, q.x0]; [q.z0, q.z1] = [q.z1, q.z0]; }
    if (kind === 'prop' || q.k === 'climb' || q.k === 'fall' || typeof q.face === 'number') q.face = a180(+q.face || 0);
    if (q.k === 'landing') q.back = a180(+q.back || 0);
    if (q.k === 'arch' || q.k === 'texbuilding' || q.k === 'text' || typeof q.rot === 'number') q.rot = a180(+q.rot || 0);
    if (q.k === 'ring' || q.k === 'spiral') ['a0', 'a1'].forEach(k => { if (typeof q[k] === 'number') q[k] = r2(q[k] + (q.k === 'ring' && Math.abs(q[k]) <= 7 && q.a1 <= 7 ? Math.PI : 180)); });
    if (q.arc) { q.arc.x = neg(q.arc.x || 0); q.arc.z = neg(q.arc.z || 0); q.arc.a0 = r2(q.arc.a0 + 180); q.arc.a1 = r2(q.arc.a1 + 180); }
    if (q.exact) { q.exact.x = neg(q.exact.x); q.exact.z = neg(q.exact.z); }
    if (Array.isArray(q.front)) q.front = q.front.map(neg);
    if (Array.isArray(q.pts)) q.pts = q.pts.map(p => [neg(p[0]), neg(p[1])].concat(p.slice(2)));
    if (Array.isArray(q.quad)) q.quad = q.quad.map(p => [neg(p[0]), neg(p[1])].concat(p.slice(2)));
    if (Array.isArray(q.rects)) q.rects = q.rects.map(p => [neg(p[2]), neg(p[3]), neg(p[0]), neg(p[1])].concat(p.slice(4)));
    if (typeof q.id === 'string') q.id += ':t';
    if (typeof q.seed === 'number' && q.k === 'texbuilding') q.seed = o.seed;
    return q;
}
/* the ground a row takes: [x0, z0, x1, z1] (metres), its middle */
function extent(o, kind, cat) {
    let P = [];
    if (o.arc) { const r = o.arc.r1 || o.arc.r || 0; P = [[o.arc.x - r, o.arc.z - r], [o.arc.x + r, o.arc.z + r]]; }
    else if (Array.isArray(o.pts)) { const w = (+o.w || 0) / 2; o.pts.forEach(p => P.push([p[0] - w, p[1] - w], [p[0] + w, p[1] + w])); }
    else if (typeof o.x0 === 'number') { const w = (+o.w || +o.t || 0) / 2; P = [[Math.min(o.x0, o.x1) - w, Math.min(o.z0, o.z1) - w], [Math.max(o.x0, o.x1) + w, Math.max(o.z0, o.z1) + w]]; }
    else if (typeof o.x === 'number') {
        let hw = 0, hd = 0; const c = kind === 'prop' && cat ? cat[o.key] : null;
        if (o.k === 'arch') (o.parts || []).forEach(p => { const s = Array.isArray(p.size) ? p.size : [1, 1, 1], u = p.p || [0, 0, 0], m = Math.max(s[0] || 0, s[2] || 0) / 2; hw = Math.max(hw, Math.abs(u[0]) + m); hd = Math.max(hd, Math.abs(u[2]) + m); });
        else if (o.r) { hw = +o.r; hd = +o.rz || hw; } else if (o.w) { hw = o.w / 2; hd = (+o.d || o.w) / 2; }
        else if (c) hw = hd = (c.rect ? Math.max(c.rect.hw || 0, c.rect.hd || 0) : (+c.foot || 0.3));
        if (Math.abs(Math.round((+o.rot || 0) / 90)) % 2 === 1) [hw, hd] = [hd, hw];
        P = [[o.x - hw, o.z - hd], [o.x + hw, o.z + hd]];
    }
    if (!P.length) return null;
    const X = P.map(p => p[0]), Z = P.map(p => p[1]), b = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
    return { b, x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2 };
}
/* a straight row trimmed to the box |x| <= h, |z| <= h (null = nothing of it inside) */
function trim(o, h) {
    let t0 = 0, t1 = 1; const dx = o.x1 - o.x0, dz = o.z1 - o.z0;
    for (const [p, d] of [[o.x0, dx], [o.z0, dz]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return null; continue; } let a = (-h - p) / d, b = (h - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); }
    if (t1 - t0 < 1e-6) return null; if (t0 <= 1e-9 && t1 >= 1 - 1e-9) return o;
    const q = clone(o), L = Math.hypot(dx, dz); q.x0 = r2(o.x0 + dx * t0); q.z0 = r2(o.z0 + dz * t0); q.x1 = r2(o.x0 + dx * t1); q.z1 = r2(o.z0 + dz * t1);
    [['h0', 'h1'], ['y0', 'y1']].forEach(([a, b]) => { if (typeof o[a] === 'number' && typeof o[b] === 'number' && (o.k === 'ramp' || o.k === 'rail')) { q[a] = r2(o[a] + (o[b] - o[a]) * t0); q[b] = r2(o[a] + (o[b] - o[a]) * t1); } });
    if (Array.isArray(o.gaps)) q.gaps = o.gaps.map(g => [r2(g[0] - t0 * L), r2(g[1] - t0 * L)]).filter(g => g[1] > 0 && g[0] < (t1 - t0) * L);
    if (o.quad) delete q.quad;
    return q;
}

function cut(sb, spec) {
    const src = sb.DOOR_HQ.rooms[spec.from], cat = sb.DOOR_HQ.catalogue; if (!src || !src.terrain) throw new Error('no such story room: ' + spec.from);
    const S = spec.S || 13, pad = spec.pad != null ? spec.pad : 5, N = S + 2 * pad, W = r2(N * Q), hw = W / 2, bh = S * Q / 2, warn = [];
    if (S % 2 === 0) throw new Error('S is odd: 13 or 11');
    /* the middle square of the board, on the story room's own squares */
    const Lt = sb.hqFieldLattice(spec.from, false, Q), sn = (v, v0) => r2(v0 + (Math.round((v - v0) / Q - 0.5) + 0.5) * Q), ox = sn(spec.x, Lt.x0), oz = sn(spec.z, Lt.z0);
    if (Math.abs(ox - spec.x) > 0.02 || Math.abs(oz - spec.z) > 0.02) console.log(`   the board's middle moved onto the squares: ${spec.x}, ${spec.z} -> ${ox}, ${oz}`);
    const T = src.terrain, dropped = {}, gone = (kind, o) => { const k = kind + ':' + (o.k || o.key || '?'); dropped[k] = (dropped[k] || 0) + 1; }, half = spec.half || null;
    const kept = (x, z) => { const e = 0.02; if (half === 's') return z > e || (z >= -e && x < -e); if (half === 'n') return z < -e || (z <= e && x > e); if (half === 'e') return x > e || (x >= -e && z > e); return x < -e || (x <= e && z < -e); };
    const inRoom = (E, m) => E.b[2] > -hw + m && E.b[0] < hw - m && E.b[3] > -hw + m && E.b[1] < hw - m;
    const across = [];
    /* one list of rows: shifted, cut to the room, the kept half and its half turn */
    const take = (rows, kind) => {
        const out = [];
        (rows || []).forEach(o0 => {
            if (!o0) return; if (spec.drop && spec.drop(o0, kind)) { gone('dropped by the map file', o0); return; }
            let o = shift(o0, ox, oz);
            if (kind === 'feature' || kind === 'mark') {
                if (typeof o.x0 === 'number' && ['wall', 'rail', 'line', 'bridge', 'ramp', 'deck'].includes(o.k)) { o = trim(o, hw + ((+o.w || +o.t || 0) / 2)); if (!o) return; }
                if (o.k === 'scatter' && typeof o.x !== 'number') o.n = Math.max(1, Math.round(o.n * Math.min(1, W * W / (src.shell.w * src.shell.d))));
                if (o.k === 'arch' && (o.parts || []).length > 1) {   // a building or a whole floor drawn as one row: its parts one by one
                    const a = (+o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = p => { const u = p.p || [0, 0, 0]; return [o.x + u[0] * c - u[2] * -s, o.z - u[0] * s + u[2] * c]; };   // (data.js zoneLookDecals: the same turn)
                    const E = extent(o, kind, cat); if (!inRoom(E, 0)) return;
                    const inside = o.parts.filter(p => { const [x, z] = at(p); return Math.abs(x) <= hw + 0.5 && Math.abs(z) <= hw + 0.5; }); if (!inside.length) return;
                    const big = Math.max(E.b[2] - E.b[0], E.b[3] - E.b[1]) > S * Q / 2;
                    if (!half) { out.push(Object.assign(o, { parts: inside })); return; }
                    if (!big) { if (kept(o.x, o.z)) { const q = Object.assign(o, { parts: inside }); out.push(q, turn(q, kind)); } return; }
                    const mine = inside.filter(p => { const [x, z] = at(p); return kept(x, z); }), mid = inside.filter(p => { const [x, z] = at(p); return Math.hypot(x, z) < 0.03; });
                    if (mine.length) { const q = Object.assign(clone(o), { parts: mine }); out.push(q, turn(q, kind)); }
                    if (mid.length) out.push(Object.assign(clone(o), { id: (o.id || 'arch') + ':mid', parts: mid }));
                    return;
                }
            }
            const E = extent(o, kind, cat);
            if (!E) { if (o.k === 'scatter') out.push(o); else { gone('has no place', o); } return; }
            if (kind === 'prop' ? (Math.abs(o.x) > hw - 0.05 || Math.abs(o.z) > hw - 0.05) : !inRoom(E, 0.05)) return;
            if (!half) { out.push(o); return; }
            if (Math.hypot(E.x, E.z) < 0.3) { out.push(o); return; }   // it stands on the middle: one of it, no twin
            if (!kept(E.x, E.z)) return;
            const mate = kept(E.b[0], E.b[1]) && kept(E.b[2], E.b[3]) && kept(E.b[0], E.b[3]) && kept(E.b[2], E.b[1]); if (!mate && kind === 'feature' && o.k !== 'space') across.push(`${o.k}${o.id ? ' ' + o.id : ''} at ${r2(E.x)},${r2(E.z)}`);
            out.push(o, turn(o, kind));
        });
        return out;
    };
    /* the ground sheets: u8 a node (`paint`) or a square (`keepClear`, `slope.cells.low`), cut and turned */
    const grid = (g, cellular, read, turnVal, nv, Arr, fill) => {   // nv values a cell
        const res = +g.res, off = cellular ? res / 2 : 0, cx = i => g.x0 + i * res + off - ox, cz = j => g.z0 + j * res + off - oz, eps = res * 0.25;
        let i0 = Infinity, i1 = -1, j0 = Infinity, j1 = -1;
        const lo = Math.ceil((-hw - eps + ox - off - g.x0) / res), hi = Math.floor((hw + eps + ox - off - g.x0) / res), lz = Math.ceil((-hw - eps + oz - off - g.z0) / res), hz = Math.floor((hw + eps + oz - off - g.z0) / res);
        i0 = lo; i1 = hi; j0 = lz; j1 = hz; const nx = i1 - i0 + 1, nz = j1 - j0 + 1, out = new Arr(nx * nz * nv);
        const rd = (i, j, v) => { if (i < 0 || j < 0 || i >= g.nx || j >= g.nz) { if (fill != null) return fill; i = Math.max(0, Math.min(g.nx - 1, i)); j = Math.max(0, Math.min(g.nz - 1, j)); } return read((j * g.nx + i) * nv + v); };
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
            const x = cx(i + i0), z = cz(j + j0), use = !half || kept(x, z) || Math.hypot(x, z) < 0.05;
            const si = use ? i + i0 : Math.round((-x + ox - off - g.x0) / res), sj = use ? j + j0 : Math.round((-z + oz - off - g.z0) / res);
            for (let v = 0; v < nv; v++) out[(j * nx + i) * nv + v] = rd(si, sj, use ? v : turnVal(v));
        }
        return { x0: r2(cx(i0) - off), z0: r2(cz(j0) - off), nx, nz, out };
    };
    const terrain = {};
    const PLAIN = ['res', 'floor', 'cliff', 'path', 'noise', 'base', 'backdrop', 'outer', 'crag', 'bed', 'ghostM', 'levelM', 'floorTint', 'grassField', 'plays', 'stairs', 'stalactites', 'walkM', 'waterLook', 'void', 'float', 'pits', 'sea', 'edgeOut', 'noRescue'];
    PLAIN.forEach(k => { if (T[k] !== undefined) terrain[k] = clone(T[k]); });
    terrain.oddField = true;   // an odd number of squares a side: the board's middle square is the room's middle
    terrain.seedOf = spec.from;
    if (T.edges) { terrain.edges = clone(T.edges); delete terrain.edges.ways; delete terrain.edges.roads; delete terrain.edges.views; }
    if (T.slope && T.slope.cells) {
        const g = T.slope.cells, a = sb.hqSlopeCellsDecode(g).a, G = grid(g, true, k => a[k], v => 3 - v, 4, Int16Array, null), c = { res: g.res, x0: G.x0, z0: G.z0, nx: G.nx, nz: G.nz };
        if (Array.isArray(g.sheer)) { c.sheer = []; g.sheer.forEach(q => { const p = [q[0] - ox, q[1] - oz, q[2] - ox, q[3] - oz].map(r2); if (p[2] > -hw && p[0] < hw && p[3] > -hw && p[1] < hw) { c.sheer.push(p); if (half) c.sheer.push([-p[2], -p[3], -p[0], -p[1]].map(r2)); } }); if (!c.sheer.length) delete c.sheer; } else if (g.sheer) c.sheer = true;
        ['low', 'f'].forEach(k => { if (typeof g[k] === 'string') { const u = dec(g[k]); const L = grid(g, true, q => u[q], v => v, 1, Uint8Array, 0); if (L.out.some(v => v)) c[k] = b64(L.out); } });
        c.d = b64(G.out); terrain.slope = { cells: c };
    } else if (T.slope) warn.push('the story room lies on a slope row (`terrain.slope.pts`): not carried, the new room is level there');
    if (T.paint && T.paint.d) { const u = dec(T.paint.d); const G = grid(T.paint, false, k => u[k], v => v, 1, Uint8Array, 0); terrain.paint = { pal: T.paint.pal.slice(), t: T.paint.t || 'u8', res: T.paint.res, x0: G.x0, z0: G.z0, nx: G.nx, nz: G.nz, d: b64(G.out) }; }
    const boxes = (l, kind) => take(l, kind);
    if (T.zones) { const z = boxes(T.zones.map(q => { const c = clone(q); delete c.out; return c; }), 'zone'); if (z.length) terrain.zones = z; }
    if (T.gen) {
        terrain.gen = {}; Object.keys(T.gen).forEach(k => { if (['zones', 'pits', 'open', 'solid', 'chambers'].includes(k)) { const z = boxes(T.gen[k], k === 'pits' && T.gen[k].some(q => typeof q.r === 'number') ? 'round' : 'zone'); if (z.length) terrain.gen[k] = z; }
            else if (['lamps', 'lines', 'streets', 'districts', 'roadLines', 'looks', 'fronts'].includes(k)) { if (T.gen[k] && T.gen[k].length) warn.push('gen.' + k + ' not carried (the city builder\'s own rows): lay the piece you need by hand'); } else terrain.gen[k] = clone(T.gen[k]); });
        if (terrain.gen.maxTrees > 0) terrain.gen.maxTrees = Math.max(20, Math.round(terrain.gen.maxTrees * W * W / (src.shell.w * src.shell.d) * 2));
    }
    ['cloudCards', 'cropBeds', 'floraFields', 'moored', 'race', 'shops', 'signals', 'traffic', 'busStops', 'fieldOut', 'fieldStack', 'beds'].forEach(k => { if (T[k]) warn.push('terrain.' + k + ' not carried'); });
    terrain.marks = take(T.marks, 'mark'); terrain.features = take(T.features, 'feature'); if (!terrain.marks.length) delete terrain.marks;
    /* THE BOARD STAYS CLEAR of the scattered plants and stones (they are random, so never the same for both sides) */
    { const K = new Uint8Array(N * N); if (!spec.flora) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) K[(j + pad) * N + i + pad] = 1; terrain.keepClear = { res: Q, x0: r2(-hw), z0: r2(-hw), nx: N, nz: N, d: b64(K) }; }
    const shell = clone(src.shell); shell.w = W; shell.d = W; shell.lights = take(shell.lights, 'light');
    shell.plate = { x: 0, z: r2(-hw), y: (shell.plate && shell.plate.y) || 5 };
    if (shell.atmos && Array.isArray(shell.atmos.zones)) shell.atmos.zones = boxes(shell.atmos.zones, 'zone');
    if (shell.sky && Array.isArray(shell.sky.landmarks)) shell.sky.landmarks = clone(shell.sky.landmarks);
    const props = take(src.props, 'prop'), room = { label: String(spec.label || spec.id).toUpperCase(), sub: 'THE PVP BOARD · CUT FROM ' + String(src.label || spec.from).toUpperCase(), kind: 'box', noWalkers: true, of: { room: spec.from, x: ox, z: oz }, typology: src.typology || 'grid', shell, terrain, doors: [], counters: [], props, agents: [], npcSpots: [], onlineSpots: [], lines: [] };
    const dc = take((sb.DOOR_HQ.decals || {})[spec.from], 'decal'), sh = take((sb.DOOR_HQ.lightShafts || {})[spec.from], 'light'); if (dc.length) room.decals = dc; if (sh.length) room.shafts = sh;
    const D = sb.hqBattleMapDefaults(S, spec.layout || 'corner');
    room.spawn = { x: r2(-bh + (D.p1[0][0] + 0.5) * Q), z: r2(-bh + (D.p1[0][1] + 0.5) * Q), face: 0 }; room.placed = true;
    room.battle = Object.assign({ on: true, pvp: true, label: spec.label || spec.id }, spec.site ? { site: spec.site } : {}, { S, sq: Q, x: 0, z: 0, layout: spec.layout || 'corner' }, D, spec.battle || {});
    if (across.length) warn.push(`${across.length} feature(s) lie over the turning line and stand twice there, look at them: ${across.slice(0, 8).join(' · ')}${across.length > 8 ? ' …' : ''}`);
    return { room, warn, dropped, S, N, pad, W, src };
}

/* a room its map file lays whole: the seats are the layout's, the rest is the file's */
function whole(sb, spec) {
    const src = sb.DOOR_HQ.rooms[spec.from]; if (!src) throw new Error('no such story room: ' + spec.from);
    const S = spec.S || 13, layout = spec.layout || 'corner', room = spec.whole(src, sb), at = room.battle || {}, W = room.shell.w, D = room.shell.d;
    room.battle = Object.assign({ on: true, pvp: true, label: spec.label || spec.id }, spec.site ? { site: spec.site } : {}, { S, sq: Q, layout }, sb.hqBattleMapDefaults(S, layout), at, spec.battle || {});
    return { room, warn: [], dropped: {}, S, N: Math.round(W / Q) + ' x ' + Math.round(D / Q), W, D, src };
}

/* K: what a map file builds with. A square is (bx, by) of the board, 0,0 = its north-west corner; every call lays the row AND its half turn */
function kit(C) {
    const { room, S, W } = C, bh = S * Q / 2, T = room.terrain, at = (bx, by) => [r2(-bh + (bx + 0.5) * Q), r2(-bh + (by + 0.5) * Q)], same = o => Math.hypot(o.x || 0, o.z || 0) < 0.02 && typeof o.x === 'number';
    const bcell = (x, z, m) => { const bx = Math.floor((x + bh) / Q), by = Math.floor((z + bh) / Q); return Math.abs(x) <= bh + (m || 0) && Math.abs(z) <= bh + (m || 0) ? [bx, by] : null; };
    const sheet = (list, f) => {   // the height sheet over squares and their half turns, f(centimetres) => centimetres
        const g = T.slope.cells, a = new Int16Array(dec(g.d).buffer), on = c => list.some(p => (p[0] === c[0] && p[1] === c[1]) || (S - 1 - p[0] === c[0] && S - 1 - p[1] === c[1]));
        for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const c = bcell(g.x0 + (i + 0.5) * g.res, g.z0 + (j + 0.5) * g.res); if (c && on(c)) for (let v = 0; v < 4; v++) a[(j * g.nx + i) * 4 + v] = Math.round(f(a[(j * g.nx + i) * 4 + v])); }
        g.d = b64(new Uint8Array(a.buffer)); if (!g.sheer) g.sheer = true;
    };
    const K = {
        S, W, Q, LV, at, turn, square: bcell,
        /* props and features; `one` = no twin (it stands on the middle, or outside the board where nothing has to match) */
        prop: (o, one) => { room.props.push(o); if (!one && !same(o)) room.props.push(turn(o, 'prop')); return o; },
        propAt: (key, bx, by, face, more, one) => { const [x, z] = at(bx, by); return K.prop(Object.assign({ key, x, z, face: face || 0 }, more || {}), one); },
        feature: (o, one) => { T.features.push(o); if (!one && !same(o)) T.features.push(turn(o, 'feature')); return o; },
        mark: (o, one) => { (T.marks || (T.marks = [])).push(o); if (!one && !same(o)) T.marks.push(turn(o, 'mark')); return o; },
        /* ground raised n levels (1.75 m each) over the squares bx..bx+w-1, by..by+d-1, straight sides */
        raise: (bx, by, n, w, d, more) => {
            w = w || 1; d = d || 1; const l = []; for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) l.push([bx + i, by + j]);
            if (T.slope && T.slope.cells) return sheet(l, v => v + n * LV * 100);   // a room with a height sheet is raised in the sheet itself (a plateau row is not read over it)
            return K.feature(Object.assign({ k: 'plateau', x: r2(-bh + (bx + w / 2) * Q), z: r2(-bh + (by + d / 2) * Q), w: w * Q, d: d * Q, h: r2(n * LV), edge: 0.05 }, more || {}));
        },
        /* take every prop / feature whose middle stands on these squares away, both sides ([[bx, by], ...] or a test (bx, by) => bool) */
        clear: (sq, what) => {
            const on = typeof sq === 'function' ? sq : (x, y) => sq.some(p => p[0] === x && p[1] === y), hit = (x, z) => { const c = bcell(x, z); return !!c && (on(c[0], c[1]) || on(S - 1 - c[0], S - 1 - c[1])); }; let n = 0;
            const f = kind => o => { const E = extent(o, kind); if (!E || o.k === 'space' || (what && !what(o, kind)) || !hit(E.x, E.z)) return true; n++; return false; };
            room.props = room.props.filter(f('prop')); T.features = T.features.filter(f('feature')); return n;
        },
        /* open ground over squares bx..bx+w-1, by..by+d-1 (all of the board by default): a room grown by a generator (`terrain.gen`) is rock or wood wherever no `space` row lies */
        open: (bx, by, w, d) => { if (bx == null) { bx = 0; by = 0; w = S; d = S; } return K.feature({ k: 'space', x: r2(-bh + (bx + w / 2) * Q), z: r2(-bh + (by + d / 2) * Q), w: w * Q, d: d * Q }); },
        /* the painted ground of squares: a sheet of the room's palette (added when it has room: 8 at most) */
        paint: (list, sheet) => {
            const P = T.paint || (T.paint = { pal: [], t: 'u8', res: 1.75, x0: r2(-W / 2 + 0.875), z0: r2(-W / 2 + 0.875), nx: Math.round(W / 1.75), nz: Math.round(W / 1.75), d: b64(new Uint8Array(Math.round(W / 1.75) ** 2)) });
            let v = sheet == null ? 0 : P.pal.indexOf(sheet) + 1; if (sheet != null && !v) { if (P.pal.length >= 8) throw new Error('the room\'s palette is full (8 sheets): ' + P.pal.join(', ')); P.pal.push(sheet); v = P.pal.length; }
            const u = dec(P.d); for (let j = 0; j < P.nz; j++) for (let i = 0; i < P.nx; i++) { const c = bcell(P.x0 + i * P.res, P.z0 + j * P.res); if (c && list.some(p => (p[0] === c[0] && p[1] === c[1]) || (S - 1 - p[0] === c[0] && S - 1 - p[1] === c[1]))) u[j * P.nx + i] = v; } P.d = b64(u);
        },
        /* the ground's own height over squares, metres (a room with `slope.cells` only; else `raise`): flattens what the cut brought along */
        level: (list, y) => { if (!(T.slope && T.slope.cells)) throw new Error('this room has no height sheet: use K.raise'); sheet(list, () => y * 100); }
    };
    return K;
}

const mark = id => ({ a: `        /* PVP-MAP-BEGIN ${id} (bake-pvp-map.js writes this; never by hand) */\n`, z: `        /* PVP-MAP-END ${id} */\n` });
function write(src, id, room) {
    const M = mark(id), text = M.a + '        ' + id + ': ' + JSON.stringify(room).replace(/"@@([\w.]+)@@"/g, '$1') + ',\n' + M.z, i = src.indexOf(M.a), j = src.indexOf(M.z);
    if (i >= 0 && j > i) return src.slice(0, i) + text + src.slice(j + M.z.length);
    const HOOK = '        /* PVP-MAPS (bake-pvp-map.js: the PvP boards\' own rooms stand under this line) */\n', h = src.indexOf(HOOK); if (h < 0) throw new Error('no PVP-MAPS line in data.js');
    return src.slice(0, h + HOOK.length) + text + src.slice(h + HOOK.length);
}

function build(file) {
    const spec = require(path.resolve(file)); if (!/^pvp_[a-z0-9_]+$/.test(spec.id || '')) throw new Error('id must be pvp_<name>');
    if (spec.room) {   // A ROOM DRAWN WHOLE (the Spaceship): the map file hands over the finished room, nothing is cut; '@@NAME@@' = a data.js constant
        console.log(`${spec.id}: drawn whole, ${spec.room.props.length} props, ${spec.room.terrain.features.length} features`);
        put(spec.id, spec.room); return;
    }
    const raw = load(null, true), C = spec.whole ? whole(raw, spec) : cut(raw, spec);
    if (spec.edit && !spec.whole) spec.edit(C.room, kit(C));
    console.log(`${spec.id}: ${C.W} x ${C.D || C.W} m (${C.N} squares), ${C.room.props.length} props, ${C.room.terrain.features.length} features, ${spec.whole ? 'laid whole, the sky of' : 'cut from'} ${spec.from} at ${C.room.of.x}, ${C.room.of.z}` + (spec.half ? `, the ${spec.half} half turned onto the other` : ''));
    C.warn.forEach(w => console.log('   look: ' + w)); if (Object.keys(C.dropped).length) console.log('   left out: ' + JSON.stringify(C.dropped));
    put(spec.id, C.room);
}
function put(id, room) {
    const next = write(fs.readFileSync(FILE, 'utf8'), id, room), J = report(load(next), id);
    if (J.bad.length && !opt('force')) { console.log('\nNOT WRITTEN: the board is not fair. Fix the map file (K.clear, K.raise, drop) and run it again.'); process.exit(1); }
    if (opt('dry-run')) { console.log('\n(dry run: data.js not written)'); return; }
    fs.writeFileSync(FILE, next); console.log(`\ndata.js: ${id} written`);
}

if (require.main === module) {
    try {
        if (A[0] === '--find') find(A[1]);
        else if (A[0] === '--check') {
            const sb = load(), ids = A.slice(1).filter(a => !a.startsWith('--')), all = ids.length ? ids : Object.keys(sb.DOOR_HQ.rooms).filter(id => { const b = sb.DOOR_HQ.rooms[id].battle; return b && b.on && b.pvp && sb.hqArenaTeamFor(b.S) === 5; });
            if (!all.length) console.log('no 5v5 PvP room stands in data.js yet'); let bad = 0; all.forEach(id => { if (report(sb, id).bad.length) bad++; }); process.exit(bad ? 1 : 0);
        } else if (A[0] && !A[0].startsWith('--')) build(A[0]);
        else { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].slice(22)); process.exit(1); }
    } catch (e) { console.error('bake-pvp-map: ' + (e.stack || e)); process.exit(1); }
}
module.exports = { judge, steps, turn, shift, cut, kit };
