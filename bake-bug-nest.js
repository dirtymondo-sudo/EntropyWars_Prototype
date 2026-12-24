#!/usr/bin/env node
/* bake-bug-nest.js — THE INSIDE OF THE GIANT TREE: the trunk hall and the ant nest under it (2026-12-24, step 4 of 6 of the Bug Colony; repo-only tooling).

       node bake-bug-nest.js --cells           writes docs/areas/bugs/nest-cells.json (the floor, for the walls' tool)
       python3 bake-bug-nest.py …              draws the walls and roofs from it (bug_nest.glb: see its header)
       node bake-bug-nest.js [--dry-run]       writes the room between BUGNEST-BEGIN / END in data.js

   THE ROOM `site_prebuilt_fairy_forest_nest`: 5 x 5 plots (60 x 60 squares, the grounds' own frame: a spot in here lies straight under the same spot out there), one room from the hall's roof to the bottom, no loading between.
   THE PLAN is docs/areas/bugs/nest-plan.js (chambers + tunnels; why nothing crosses over anything else is in its header).
   THE FLOOR is the room's own ground (slope cells, four corners a square); every other square stands 50 m high: rock, never seen, because
   THE WALLS AND ROOFS are one drawn model, `bug_nest` (smooth earth tunnels, the hollow trunk, the winding ledge), solid by its own triangles (catalogue
   `woodUnder`, three-renderer.js THE GIANT WOOD). They stand at least a metre inside the open squares' edge, where the ground's own cliff would show.
   THE HALL'S FLOOR is a round slab (`bridge` with `arc`) over the Deepest Chamber, the shaft its hole.
   THE HIVE (step 5): the plan's HIVE; the guard hall is a slab, the Queen's court and the honey nursery the room's own ground, raised. LATER: step 6 brings the bugs. Notes: docs/notes/areas-complexes.md "THE GIANT TREE, THE INSIDE". */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const REPO = __dirname, DRY = process.argv.includes('--dry-run'), PLAN = require('./docs/areas/bugs/nest-plan.js'), { G, CH, TU, R, HIVE } = PLAN;
const ROOM = 'site_prebuilt_fairy_forest_nest', OUT = 'site_prebuilt_fairy_forest_bugs', C = 3.5, W = 60, H = 60, HX = 105, ROCK = 50;
const r2 = v => Math.round(v * 100) / 100, J = v => JSON.stringify(v).replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:').replace(/'/g, "\\'").replace(/"/g, "'");
const mid = i => -HX + (i + 0.5) * C, cor = i => -HX + i * C, inG = (x, y) => x >= 0 && y >= 0 && x < W && y < H, sq = v => Math.floor((v + HX) / C);
let seed = 4122026; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const errs = [];

/* ── THE FLOOR ── */
/* the nearest point of a tunnel's line: [distance, floor there] */
const along = (t, x, z) => { let b = [1e9, 0]; for (let i = 0; i + 1 < t.p.length; i++) { const a = t.p[i], q = t.p[i + 1], dx = q[0] - a[0], dz = q[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u); if (d < b[0]) b = [d, a[2] + (q[2] - a[2]) * u]; } return b; };
/* a square belongs to HIGH (0, 0 .. the gate's passage and the first of the way down: beside the hall, at the ground's own level) or to the nest */
const high = (x, z) => (Math.abs(x) < 5.3 && z > 17.5) || (Math.abs(z) < 5.3 && x < -17.5 && x > -28);
const ENDS = [];   // squares behind a way out: dug in the drawn walls only
const open = Array.from({ length: H }, () => new Array(W).fill(0)), HI = Array.from({ length: H }, () => new Array(W).fill(0));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = mid(x), Z = mid(y);
    for (const k in CH) if (Math.hypot(X - CH[k].x, Z - CH[k].z) < CH[k].r + (k === 'deep' ? 0 : 0.7 * Math.sin(Math.atan2(Z - CH[k].z, X - CH[k].x) * 3 + CH[k].x))) open[y][x] = k;
    for (const t of TU) { if (open[y][x]) break; if (t.id !== 'gate' && along(t, X, Z)[0] < t.w / 2) { if (Z > (t.z1 || 999) || X > (t.x1 || 999)) ENDS.push([y, x]); else open[y][x] = t.id; } }
    if (Math.abs(X) < 5.3 && Z > 35 && Z < 42) ENDS.push([y, x]);
    if (high(X, Z) && Z < 35) { open[y][x] = 'high'; HI[y][x] = 1; } }
/* a corner's floor: level in a chamber, by its line in a tunnel */
const flAt = (X, Z) => { let best = null; for (const k in CH) { const d = Math.hypot(X - CH[k].x, Z - CH[k].z) - CH[k].r; if (best == null || d < best[0]) best = [d, CH[k].h]; } if (best[0] <= 1.8) return best[1]; let te = 1e9; TU.forEach(t => { if (t.id !== 'gate') te = Math.min(te, along(t, X, Z)[0] - t.w / 2); }); if (best[0] < te) return best[1];
    let s = 0, w = 0; TU.forEach(t => { if (t.id === 'gate') return; const q = along(t, X, Z), d = Math.max(0, q[0] - 0.2); const k = 1 / Math.pow(d * d + 0.05, 2.2); s += q[1] * k; w += k; }); return s / w; };
const K = new Float32Array((W + 1) * (H + 1)); for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) K[y * (W + 1) + x] = flAt(cor(x), cor(y));
/* THE BATTLE GRID (mondo 12-24: "a circle would take up a 2x2 or a 3x3": every solid thing fills whole squares, the squares beside it are clear). The round
   wall never stands in an open square: it runs through THE RING, the squares just outside, whose ground lies level with the open one beside it.
   `out` (a square's bits: 1 = the ground, 2 = the hall's floor over it) tells the battle board which squares are wall or thing (data.js hqFieldOutOf). */
const CUT = [], ring = Array.from({ length: H }, () => new Uint8Array(W)), out = Array.from({ length: H }, () => new Uint8Array(W));   // ring: 1 = the nest's, 2 = beside the high way
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!open[y][x]) { let a = 0, hi = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inG(x + i, y + j) && open[y + j][x + i]) { if (HI[y + j][x + i]) hi++; else a++; } if (!a && !hi) continue;
    let lo = 1e9, up = -1e9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inG(x + i, y + j) && open[y + j][x + i]) for (let k = 0; k < 4; k++) { const v = HI[y + j][x + i] ? G : K[(y + j + (k >> 1)) * (W + 1) + x + i + (k & 1)]; lo = Math.min(lo, v); up = Math.max(up, v); }
    if (up - lo < 4.5) ring[y][x] = a ? 1 : 2; else CUT.push([x, y]); }   // (between two storeys the rock stays; the open squares beside it are wall)
/* eased along the open squares only (two corners of one open square never differ by more than a walk) */
const MAXS = 1.05; for (let it = 0; it < 600; it++) { let mv = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open[y][x] || HI[y][x]) continue; const o = y * (W + 1) + x; for (const [a, b] of [[o, o + 1], [o + W + 1, o + W + 2], [o, o + W + 1], [o + 1, o + W + 2]]) { const d = K[b] - K[a]; if (Math.abs(d) > MAXS) { const e = (Math.abs(d) - MAXS) / 2 * Math.sign(d); K[a] += e; K[b] -= e; mv = 1; } } } if (!mv) break; }
/* the nest beside the first of the way down meets its level */
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (HI[y][x] && mid(x) < -24.5) [0, W + 1].forEach(q => { K[y * (W + 1) + x + q] = G; });
/* THE HIVE's floor: HV = 'g' (the guard hall and its neck: a slab) or 'q' / 'h' (the room's own ground, raised); hring = the squares its walls run through */
const HV = Array.from({ length: H }, () => new Array(W).fill('')), HENDS = [], hring = Array.from({ length: H }, () => new Uint8Array(W));
const hf = (X, Z) => HIVE.y + HIVE.lift * (Math.max(0, Math.min(1, Math.max((X - 52.5) / 7, X > 52 ? (-3.5 - Z) / 3.5 : 0))) + Math.max(0, Math.min(1, (-7 - Z) / 7)));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = mid(x), Z = mid(y), inn = c => Math.hypot(X - HIVE[c].x, Z - HIVE[c].z) < HIVE[c].r, K0 = HIVE.neck; if (X > 21 && X < 49 && inn('guard') || X > 42 && X < 49 && Z > -3.5 && Z < 10.5 || X > K0.x0 && X < K0.x1 && Z > K0.z0 && Z < K0.z1) HV[y][x] = 'g'; else if (X > 49 && X < 73.5 && inn('queen') && (Z > -7 && Z < (X < 56 ? 7 : 10.5) || X > 56) || X > 49 && X < 59.5 && Z > -3.5 && Z < (X < 56 ? 7 : 10.5)) HV[y][x] = 'q'; else if (X > 49 && X < 73.5 && (inn('honey') || X > 56 && X < 66.5 && Z < -7 && Z > -14)) HV[y][x] = 'h'; if (X > HIVE.ends[0] && X < HIVE.ends[1] && Z > 0 && Z < 7) HENDS.push([y, x]); }
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mid(x) > 49 && !HV[y][x]) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inG(x + i, y + j) && HV[y + j][x + i] && HV[y + j][x + i] !== 'g') hring[y][x] = 1;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((hring[y][x] || HV[y][x] && HV[y][x] !== 'g') && (open[y][x] || ring[y][x])) errs.push('the hive stands on the nest at square ' + x + ', ' + y);
const hg = (x, y) => hring[y][x] || HV[y][x] && HV[y][x] !== 'g';
const flo = (x, y, k) => hg(x, y) ? hf(cor(x + (k & 1)), cor(y + (k >> 1))) : HI[y][x] || ring[y][x] === 2 ? G : K[(y + (k >> 1)) * (W + 1) + x + (k & 1)];
const floorAt = (X, Z) => { const fx = (X + HX) / C, fz = (Z + HX) / C, x = Math.max(0, Math.min(W - 1, Math.floor(fx))), y = Math.max(0, Math.min(H - 1, Math.floor(fz))), u = fx - x, v = fz - y; return (flo(x, y, 0) * (1 - u) + flo(x, y, 1) * u) * (1 - v) + (flo(x, y, 2) * (1 - u) + flo(x, y, 3) * u) * v; };
if (process.argv.includes('--map')) console.log(open.map((r, y) => r.map((c, x) => HV[y][x] || (hring[y][x] ? '.' : !c ? ' ' : c === 'high' ? 'H' : CH[c] ? c[0] : '+')).join('')).join('\n'));
/* one piece of ground from the gate and from the bottom; the steepest square */
{ let steep = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open[y][x]) { const q = [0, 1, 2, 3].map(k => flo(x, y, k)); steep = Math.max(steep, Math.max(...q) - Math.min(...q)); }
  const st = [sq(0), sq(0)], seen = new Set([st.join()]), q = [st]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[i][0] + dx, y = q[i][1] + dy, k = x + ',' + y; if (!inG(x, y) || !open[y][x] || seen.has(k) || Math.abs(flo(x, y, 0) - flo(q[i][0], q[i][1], 0)) > 3) continue; seen.add(k); q.push([x, y]); }
  let n = 0, miss = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open[y][x]) { n++; if (!seen.has(x + ',' + y) && !(HI[y][x] && mid(y) > 17)) miss.push([x, y, open[y][x]]); } if (miss.length) errs.push('not reached from the bottom: ' + miss.length + ' squares ' + JSON.stringify(miss.slice(0, 6)));
  console.log(JSON.stringify({ open: n, steepest: r2(steep) + ' m a square', cut: CUT.length })); }

/* ── THE DRESSING ── */
const D = require('./load-data.js').loadGameData(), CAT = vm.runInContext('DOOR_HQ.catalogue', D), props = [], F = [], LAMPS = { warm: 0xffb060, honey: 0xffa830, teal: 0x58f0c8, violet: 0xa088ff, green: 0xb8e860, bone: 0xffe0b0, day: 0xffe8b8 };
const isOpen = (X, Z) => { const x = sq(X), y = sq(Z); return inG(x, y) && !!open[y][x]; };
/* A LAMP: a light with no body (catalogue `lamp_light`; a model's own row carries none), and its place for the walls' painted light */
const LIT = [], lampAt = (l, X, Z, y) => { LIT.push([r2(X), r2(y + l.y), r2(Z), l.color, l.intensity, l.dist]); props.push({ key: 'lamp_light', x: r2(X), z: r2(Z), y: r2(y + l.y), sunk: true, noBlock: true, light: { color: l.color, intensity: l.intensity, dist: l.dist, y: 0 } }); };
/* the four big lights: the hall's daylight, its middle, the light down the shaft, the garden's own (`bake`: how strong in the walls' painted light) */
const SUNS = [{ x: 0, y: G + 34, z: 0, color: 0xffe8b8, intensity: 2.2, dist: 80, decay: 1, bake: .5 }, { x: 0, y: G + 9, z: 0, color: 0xffcf90, intensity: 1.1, dist: 40, decay: 1.1, bake: .45 }, { x: 0, y: 12, z: 0, color: 0xffe8b8, intensity: 1.5, dist: 34, decay: 1.1, bake: 1.2 }, { x: CH.fungus.x, y: CH.fungus.h + 9, z: CH.fungus.z, color: 0x70f0d0, intensity: 1.2, dist: 34, decay: 1.1, bake: .8 },
    { x: 61, y: HIVE.y + 14, z: 3, color: 0xffc040, intensity: 1.3, dist: 34, decay: 1.1, bake: .5 }, { x: 33, y: HIVE.y + 9, z: 2, color: 0xffb040, intensity: 1, dist: 28, decay: 1.1, bake: .45 }, { x: 57, y: HIVE.y + 16, z: -21, color: 0xffd070, intensity: 1, dist: 26, decay: 1.1, bake: .45 }];   // (the hive's three)
/* A SOLID THING ON WHOLE SQUARES: its drawn width (per metre of `h` / `span`) decides 1 x 1, 2 x 2 …; it is moved to the nearest place where all those squares are
   open, free and off the ways through (LANES), made no wider than them, turned square to the grid, and they go out of the battle board */
const DIM = { bug_egg_pile: [1, 1], bug_larva: [1, 1], bug_curled_leaf: [1, .57], bug_fungus_comb: [1.33, 1.33], bug_cocoon: [.65, .48], bug_comb_chunk: [.76, .42], bug_cicada_shell: [.72, .33], bug_mantis_throne: [.88, .77], bug_bell_caps: [.61, .43], mushroom: [.62, .58], mushroom2: [1, 1], skull_pile: [1, 1], bug_root_arch: [1, .46], bug_wax_pillar: [.52, .52], bug_pollen_heap: [1, 1], bug_queen_seat: [.82, .56], bug_honey_vat: [1.07, 1.24], bug_brood_comb: [.97, .33] };
const LANES = PLAN.LANES, laneD = (X, Z, hall) => { let b = 1e9; (hall ? PLAN.HALL : LANES).forEach(l => { for (let i = 0; i + 1 < l.length; i++) { const a = l[i], q = l[i + 1], dx = q[0] - a[0], dz = q[1] - a[1], u = Math.max(0, Math.min(1, ((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(X - a[0] - dx * u, Z - a[1] - dz * u)); } }); return b; };
const snap = (key, X, Z, o, bit, ok) => { const dm = DIM[key], sz = o.span || o.h; if (!dm || !sz) { errs.push('no width for ' + key); return null; } o.face = Math.round((o.face == null ? rnd() * 360 : o.face) / 90) % 4 * 90; const tn = o.face % 180 ? 1 : 0, w = [dm[tn] * sz, dm[1 - tn] * sz], n = w.map(q => Math.max(1, Math.ceil(q / C - .22))), k = Math.min(1, n[0] * C / w[0], n[1] * C / w[1]);
    let best = null; const X0 = Math.floor((X + HX) / C - n[0] / 2 + .5), Z0 = Math.floor((Z + HX) / C - n[1] / 2 + .5); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { let good = true; for (let b = 0; b < n[1] && good; b++) for (let a = 0; a < n[0] && good; a++) { const x = X0 + i + a, y = Z0 + j + b; good = inG(x, y) && !(out[y][x] & bit) && ok(x, y); } if (!good) continue;
        const cx = -HX + (X0 + i + n[0] / 2) * C, cz = -HX + (Z0 + j + n[1] / 2) * C, d = Math.hypot(cx - X, cz - Z); if (!best || d < best[0]) best = [d, X0 + i, Z0 + j, cx, cz]; }
    if (!best) { errs.push('no free squares for ' + key + ' at ' + r2(X) + ', ' + r2(Z)); return null; } for (let b = 0; b < n[1]; b++) for (let a = 0; a < n[0]; a++) out[best[2] + b][best[1] + a] |= bit; if (o.span) o.span = sz * k; else o.h = sz * k; return [best[3], best[4]]; };
/* a thing on the nest's floor (`up`: that far over it); `h` on an insect is its span */
const P = (key, X, Z, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } o = Object.assign({}, o); if (DIM[key] && !o.noBlock && !o.up) { const q = snap(key, X, Z, o, 1, (x, y) => open[y][x] && laneD(mid(x), mid(y)) > 2.6); if (!q) return; X = q[0]; Z = q[1]; } if (!isOpen(X, Z)) errs.push(key + ' in the rock at ' + r2(X) + ', ' + r2(Z)); if (o.h && CAT[key].h == null) { o.span = o.h; delete o.h; }
    const f = floorAt(X, Z), row = Object.assign({ key, x: r2(X), z: r2(Z), face: Math.round(rnd() * 360) }, o); const li = row.light; delete row.light; delete row.up; row.y = r2(f + (o.up || 0)); if (row.y < 1 && !o.up) delete row.y; if (row.noBlock && key !== 'bug_root_arch') row.mesh = false; if (row.span) row.span = r2(row.span); if (row.h) row.h = r2(row.h); props.push(row); if (li) lampAt(li, X, Z, f + (o.up || 0)); return row; };
/* the hall's floor: whole squares inside its fluted wall, clear of the shaft (4 x 4 squares) and of the ledge's first turn, where it is still low */
const hallIn = (x, y) => { const X = Math.abs(mid(x)), Z = Math.abs(mid(y)), far = Math.hypot(X + C / 2, Z + C / 2), a = Math.atan2(mid(y), mid(x)) * 180 / Math.PI; if (HI[y][x]) return true; if (X < 7 && Z < 7) return false; return far < (a > -12 && a < 66 ? 12.9 : 16.1); };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ring[y][x]) { const q = [0, 1, 2, 3].map(k => flo(x, y, k)); if (Math.max(...q) - Math.min(...q) > 5) { ring[y][x] = 0; CUT.push([x, y]); } }
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (HI[y][x] || ring[y][x] === 2) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + d[0], b = y + d[1]; if (inG(a, b) && open[b][a] && !HI[b][a] && flo(a, b, 0) < G - 8) out[b][a] |= 1; }   // (the high way's own bank stands beside the chamber under it)
CUT.forEach(q => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(d => { const x = q[0] + d[0], y = q[1] + d[1]; if (inG(x, y) && open[y][x]) out[y][x] |= 1; }));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!open[y][x] && !hg(x, y) || hring[y][x]) out[y][x] |= 1; if (!hallIn(x, y) && HV[y][x] !== 'g') out[y][x] |= 2; }
/* a thing on the hall's own floor or its ledge */
const HP = (key, X, Z, y, o) => { if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } o = Object.assign({}, o); if (DIM[key] && !o.noBlock && y < G + 1) { const q = snap(key, X, Z, o, 2, (x, y) => hallIn(x, y) && laneD(mid(x), mid(y), 1) > 2.6); if (!q) return; X = q[0]; Z = q[1]; } if (o.h && CAT[key].h == null) { o.span = o.h; delete o.h; } const li = o.light; delete o.light; if (o.noBlock && key !== 'bug_root_arch') o.mesh = false; props.push(Object.assign({ key, x: r2(X), z: r2(Z), y: r2(y), face: Math.round(rnd() * 360) }, o)); if (li) lampAt(li, X, Z, y); };
const lamp = (c, i, d, y) => ({ color: LAMPS[c], intensity: i || 1, dist: d || 14, y: y || 1 });
const at = (c, deg, d) => [CH[c].x + Math.cos(deg * Math.PI / 180) * d, CH[c].z + Math.sin(deg * Math.PI / 180) * d];   // 0 = east, 90 = south
const faceTo = (x, z, tx, tz) => Math.round((Math.atan2(tx - x, -(tz - z)) * 180 / Math.PI + 360) % 360);
/* A ROOT ARCH, 4 squares by 2 when 14 m wide: a leg on the outer square each side, the two middle ones the way through */
const arch = (X, Z, w, face, bit, y) => { props.push({ key: 'bug_root_arch', x: X, z: Z, y: r2(y == null ? floorAt(X, Z) : y), face, span: w, noBlock: true }); if (props[props.length - 1].y < 1) delete props[props.length - 1].y; const L = face % 180 ? [0, 1] : [1, 0]; for (const s of [-1, 1]) for (const d of [-1, 1]) { const cx = X + L[0] * s * (w / 2 - C / 2) + L[1] * d * C / 2, cz = Z + L[1] * s * (w / 2 - C / 2) + L[0] * d * C / 2; if (inG(sq(cx), sq(cz))) out[sq(cz)][sq(cx)] |= 3; } };
/* THE TUNNELS: a glowing cap every dozen metres, now one side, now the other, small growth between */
const GLOW = { down: 'warm', west: 'warm', north: 'teal', north2: 'honey', hill: 'warm', east: 'bone', south: 'violet', in: 'green', out: 'violet' };
TU.forEach(t => { if (t.id === 'gate') return; let acc = 5, n = 0; for (let i = 0; i + 1 < t.p.length; i++) { const a = t.p[i], b = t.p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let s = acc; for (; s < L; s += 6, n++) { const sd = n % 2 ? 1 : -1, off = t.w / 2 - 2.0, X = a[0] + ux * s - uz * sd * off, Z = a[1] + uz * s + ux * sd * off;
        if (!isOpen(X, Z) || !isOpen(X - uz * sd * 1.2, Z + ux * sd * 1.2) || high(X, Z)) continue; if (n % 2 === 0) { const gl = GLOW[t.id], bell = n % 4 === 0 || gl === 'teal' || gl === 'violet' || gl === 'green'; P(bell ? 'bug_bell_caps' : n % 6 ? 'mushroom' : 'mushroom2', X, Z, { h: (bell ? 2 : 1.7) + rnd() * 1.3, noBlock: true, light: lamp(gl, 1.2, 15, 1.6) }); } else P(['woods_glowcap', 'giant_fern', 'mushroom2', 'moss_clump'][n % 8 >> 1], X, Z, { h: 0.7 + rnd() * 0.7, noBlock: true, noLight: true }); } acc = s - L; } });
/* an ant column: both ways along a tunnel, a leaf on every one that goes down */
const column = (pts, step, side, key) => { let acc = 2; for (let i = 0; i + 1 < pts.length; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L; for (; acc < L; acc += step) { const X = x0 + ux * acc - uz * side, Z = z0 + uz * acc + ux * side; if (isOpen(X, Z)) P(key, X, Z, { h: key === 'ant_leaf' ? 1.5 : 1.25, face: Math.round((Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360), noBlock: true }); } acc -= L; } };
const xy = id => TU.find(t => t.id === id).p.map(q => [q[0], q[1]]);
column(xy('down').slice(1), 4.6, 1.6, 'ant_leaf'); column(xy('west'), 5.4, 1.6, 'ant_leaf'); column(xy('west').slice().reverse(), 7.2, 1.7, 'ant'); column(xy('hill'), 6.4, 1.5, 'ant'); column(xy('north'), 5.8, 1.5, 'ant');

/* THE HALL */
{ const pol = (deg, r) => [Math.cos(deg * Math.PI / 180) * r, Math.sin(deg * Math.PI / 180) * r];
  [[118, 15.7, 3.1], [131, 15.6, 1.5], [222, 14.4, 2.8], [236, 15.2, 1.7], [292, 14.6, 3.4], [306, 14, 1.8], [340, 15, 2.2]].forEach((q, i) => { const p = pol(q[0], q[1]); HP(['mushroom', 'bug_bell_caps', 'mushroom2'][i % 3], p[0], p[1], G, { h: q[2], light: i % 2 ? undefined : lamp('warm', 1.2, 17, 1.8) }); });
  [[40, 10.5, 5, 30], [149, 15.2, 3.4, 60], [258, 13.6, 3.8, 0], [320, 12.8, 3.8, 310]].forEach(q => { const p = pol(q[0], q[1]); HP('bug_curled_leaf', p[0], p[1], G, { span: q[2], face: q[3] }); });
  for (let i = 0; i < 16; i++) { const p = pol(i * 22.5 + 8, 15.4 - (i % 3) * .5); if (Math.abs(p[0]) < 6 && p[1] > 0 || Math.abs(p[1]) < 6 && p[0] < 0) continue; HP(['giant_fern', 'moss_clump', 'woods_glowcap', 'mushroom2'][i % 4], p[0], p[1], G, { h: 0.8 + rnd() * .9, noBlock: true, noLight: true }); }
  arch(0, 21, 14, 0, 2, G); arch(-21, 0, 14, 90, 2, G);
  [[5.2, 26], [-5.2, 29.7]].forEach((q, i) => P('bug_bell_caps', q[0], q[1], { h: 2.6, light: lamp('warm', 1, 14, 2) }));
  /* the ledge: the same line bake-bug-nest.py draws */
  const L = (t, r) => { const a = Math.PI / 2 - .52 - (2 * Math.PI + Math.PI / 2 - .52) * t; return [Math.cos(a) * r, Math.sin(a) * r, G + 28 * Math.min(1, t / .95), Math.round((Math.atan2(Math.sin(a), -Math.cos(a) * -1) * 180 / Math.PI + 360) % 360)]; };
  for (let i = 1; i < 15; i++) { const t = i / 15, q = L(t, 16.3 - 1.2 * t); HP(['mushroom2', 'bug_bell_caps', 'mushroom'][i % 3], q[0], q[1], q[2] - .05, { h: [1.2, 1.8, 1.2][i % 3] + rnd() * .6, face: faceTo(q[0], q[1], 0, 0), noBlock: true, light: i % 2 ? lamp(i % 3 === 1 ? 'teal' : i > 8 ? 'honey' : 'warm', 1.1, 15, 1.4) : undefined }); }
  for (let i = 0; i < 17; i++) { const t = .05 + i * .053, q = L(t, 14.4); HP(i % 3 ? 'ant' : 'ladybug', q[0], q[1], q[2], { span: 1.2, face: 0, noBlock: true }); const w = L(t + .01, 14.4); props[props.length - 1].face = faceTo(q[0], q[1], w[0], w[1]); }
}
/* THE HIVE: the guard hall (pollen, wax pillars), the Queen's court (her seat, two pools of honey light), the honey nursery (brood comb, vats) */
{ const hy = (X, Z) => hf(X, Z), hlane = (X, Z) => { let b = 1e9; HIVE.lanes.forEach(l => { for (let i = 0; i + 1 < l.length; i++) { const a = l[i], q = l[i + 1], dx = q[0] - a[0], dz = q[1] - a[1], u = Math.max(0, Math.min(1, ((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(X - a[0] - dx * u, Z - a[1] - dz * u)); } }); return b; };
  const HH = (key, X, Z, o, li) => { o = Object.assign({}, o); if (!CAT[key]) { errs.push('not in the catalogue: ' + key); return; } const g = HV[sq(Z)][sq(X)], up = o.up || 0; delete o.up; if (DIM[key] && !o.noBlock) { const flat = (x, y) => { const q = [0, 1, 2, 3].map(k => hf(cor(x + (k & 1)), cor(y + (k >> 1)))); return Math.max(...q) - Math.min(...q) < .1; }, q = snap(key, X, Z, o, g === 'g' ? 2 : 1, (x, y) => HV[y][x] === g && flat(x, y) && hlane(mid(x), mid(y)) > 2.2); if (!q) return; X = q[0]; Z = q[1]; } else if (!g) errs.push(key + ' outside the hive at ' + X + ', ' + Z);
    if (o.h && CAT[key].h == null) { o.span = o.h; delete o.h; } if (o.noBlock) o.mesh = false; if (o.span) o.span = r2(o.span); if (o.h) o.h = r2(o.h); props.push(Object.assign({ key, x: r2(X), z: r2(Z), face: Math.round(rnd() * 360) }, o, { y: r2(hy(X, Z) + up + .04), sunk: true })); if (li) lampAt(li, X, Z, hy(X, Z) + up); };
  const P2 = (c, deg, d) => [HIVE[c].x + Math.cos(deg * Math.PI / 180) * d, HIVE[c].z + Math.sin(deg * Math.PI / 180) * d], F2 = (c, p) => faceTo(p[0], p[1], HIVE[c].x, HIVE[c].z);
  [[235, 10, 5.6], [125, 10, 5], [305, 10, 5.4], [55, 10, 4.6]].forEach((q, i) => { const p = P2('guard', q[0], q[1]); HH('bug_wax_pillar', p[0], p[1], { h: q[2] + 1.5 }, lamp('honey', 1.5, 17, 3)); });
  [[270, 9.5, 4.4], [90, 9.5, 3.6], [200, 8, 2.8], [285, 6.5, 2.4]].forEach(q => { const p = P2('guard', q[0], q[1]); HH('bug_pollen_heap', p[0], p[1], { span: q[2] }); });
  { const p = [66.5, 12.5]; HH('bug_queen_seat', p[0], p[1], { h: 7.6, face: 0 }, lamp('honey', 1.7, 20, 5)); } [[53.5, 11.5, 4.6], [70, -3, 4]].forEach(q => HH('bug_honey_vat', q[0], q[1], { h: q[2] }, lamp('honey', 1.6, 16, q[2] + .8)));
  [[57, 13.5, 6.6], [72, 11.5, 6.4], [68, -7, 6]].forEach(q => HH('bug_wax_pillar', q[0], q[1], { h: q[2] })); 
  [[195, 7.5, 5.4], [228, 9, 6.4], [262, 8.6, 5.6], [292, 8.6, 6.2], [330, 7.5, 5.2]].forEach((q, i) => { const p = P2('honey', q[0], q[1]); HH('bug_brood_comb', p[0], p[1], { h: q[2], face: F2('honey', p) }, i % 2 ? undefined : lamp('bone', 1.3, 15, 3)); });
  [[20, 6, 2.8], [150, 7, 3.4]].forEach(q => { const p = P2('honey', q[0], q[1]); HH('bug_honey_vat', p[0], p[1], { h: q[2] }, lamp('honey', 1.6, 16, q[2] + .8)); }); [[285, 4], [185, 4]].forEach(q => { const p = P2('honey', q[0], q[1]); HH('bug_larva', p[0], p[1], { span: 2.6 }); });
  [['guard', 15, 6, 4], ['guard', 160, 7, 5.5], ['guard', 265, 5, 3], ['queen', 200, 6, 6], ['queen', 100, 7, 9], ['queen', 330, 8, 5], ['queen', 270, 5, 12], ['honey', 90, 5, 4], ['honey', 250, 6, 6], ['honey', 20, 6, 7.5]].forEach((q, i) => { const p = P2(q[0], q[1], q[2]); HH(i % 3 ? 'bee' : 'bumblebee', p[0], p[1], { span: 1.5 + (i % 3) * .3, up: q[3], noBlock: true }); }); }
/* THE SHAFT: the leaf that carries you, up and down */
F.push({ k: 'bridge', id: 'nest:leaf', w: 3.4, y: 0.05, thick: 0.3, plain: true, rails: false, hide: true, absY: true, mover: { to: [0, G, 0], travel: 15, dwell: 6, phase: 0, look: 'leaf' }, x0: 0, z0: -2.55, x1: 0, z1: -5.95 });

/* 1. THE ROOT GALLERY: roots down through the roof, the first stores of leaf */
{ const c = 'gallery'; arch(-49, 35, 14, 0, 1); arch(-59.5, 42, 14, 90, 1);
  [[60, 11, 6.4], [84, 12, 5], [104, 11, 7], [285, 10.5, 5.6], [310, 11, 4.4]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_curled_leaf', p[0], p[1], { span: q[2] }); });
  [[40, 12, 3], [150, 12, 3.6], [165, 11, 2], [255, 12, 2.6], [330, 11.5, 1.8]].forEach((q, i) => { const p = at(c, q[0], q[1]); P(['mushroom', 'mushroom', 'mushroom2'][i % 3], p[0], p[1], { h: q[2] + (i % 3 === 1 ? 1.4 : 0), face: faceTo(p[0], p[1], CH.gallery.x, CH.gallery.z), light: lamp('warm', 1.3, 18, 2) }); });
  [[95, 5, 'snail'], [230, 5, 'beetle'], [130, 7, 'rolypoly'], [10, 8, 'ladybug']].forEach(q => { if (!CAT[q[2]]) return; const p = at(c, q[0], q[1]); P(q[2], p[0], p[1], { h: 1.6 }); }); }
/* 2. THE FUNGUS GARDEN: the ants' farm, lit by what grows on it */
{ const c = 'fungus'; [[272, 15, 5.2], [40, 8, 4.2], [100, 7, 5.8], [180, 13.5, 4.6], [215, 13, 5.2], [238, 14.5, 4], [100, 15.5, 5.4], [62, 15, 3.8], [185, 4, 3.2]].forEach((q, i) => { const p = at(c, q[0], q[1]); P('bug_fungus_comb', p[0], p[1], { h: q[2], light: lamp('teal', 1.5, 17, q[2] + .6) }); });
  for (let i = 0; i < 26; i++) { const p = at(c, i * 47 + rnd() * 20, 5 + rnd() * 11.5); P(['woods_glowcap', 'bug_bell_caps', 'mushroom2'][i % 3], p[0], p[1], { h: i % 3 === 1 ? 1.4 + rnd() * 2 : .6 + rnd() * .8, noBlock: true, noLight: true }); }
  [[20, 12, 6], [350, 13, 4.6], [235, 7, 4]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_curled_leaf', p[0], p[1], { span: q[2] }); });
  for (let i = 0; i < 9; i++) { const p = at(c, i * 40 + 12, 6 + (i % 3) * 3.4); P(i % 3 ? 'ant' : 'ant_leaf', p[0], p[1], { h: 1.4, noBlock: true }); } }
/* 3. THE LARDER: honeypot ants hung from the roof */
{ const c = 'larder', R0 = CH.larder.h; [[0, 0, 5.4, 4.2], [60, 5, 4.4, 3.8], [120, 5.6, 5, 3.4], [180, 5, 4, 4], [240, 5.6, 4.8, 3.2], [300, 5.2, 4.2, 3.6], [90, 8.6, 3.4, 2.6], [270, 8.4, 3.6, 2.8]].forEach((q, i) => { const p = at(c, q[0], q[1]); P('bug_honeypot', p[0], p[1], { h: q[2], up: q[3], noBlock: true, light: i % 2 ? undefined : lamp('honey', 1.6, 16, .6) }); });
  [[70, 8, 3.8], [110, 8.6, 3], [255, 8.8, 4.2]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_curled_leaf', p[0], p[1], { span: q[2] }); }); [[210, 7], [330, 7], [30, 6.5]].forEach(q => { const p = at(c, q[0], q[1]); P('ant', p[0], p[1], { h: 1.5, face: faceTo(p[0], p[1], CH.larder.x, CH.larder.z) }); }); }
/* 4. THE NURSERY: eggs in heaps, grubs, the ones about to wake */
{ const c = 'nursery'; [[250, 11, 4.6], [275, 12.5, 5.6], [300, 11.5, 4.2], [325, 7, 3.6], [235, 6, 3.2], [90, 4, 4], [30, 12, 5], [170, 11.5, 4.4]].forEach((q, i) => { const p = at(c, q[0], q[1]); P('bug_egg_pile', p[0], p[1], { span: q[2], light: i % 2 ? undefined : lamp('bone', 1.4, 15, 1.6) }); });
  [[10, 7, 3.2], [322, 13.5, 2.6], [140, 12.5, 3.4], [135, 8, 2.8], [285, 6.5, 2.4]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_larva', p[0], p[1], { span: q[2] }); }); [[215, 13, 3.4], [222, 11, 2.6], [50, 13.5, 3], [332, 15, 3.6]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_cocoon', p[0], p[1], { h: q[2] }); });
  for (let i = 0; i < 7; i++) { const p = at(c, i * 51 + 20, 4.5 + (i % 3) * 2.6); P('ant', p[0], p[1], { h: 1.45, noBlock: true }); } }
/* 5. THE WEB DEN: silk across the hollow, and what is in it */
{ const c = 'den'; [[205, 16.5, 8.6], [160, 17, 8], [250, 16, 8.4], [335, 17, 9.4], [15, 14, 8], [290, 15, 8.8]].forEach((q, i) => { const p = at(c, q[0], q[1]); P('giant_web', p[0], p[1], { span: q[2], face: faceTo(p[0], p[1], CH.den.x, CH.den.z), up: .5, noBlock: true }); });
  [[0, 4, 5, 6.5], [70, 7, 3.4, 5], [140, 8, 4.2, 5.4], [215, 6, 3.2, 6], [300, 9, 4.4, 5], [35, 12, 3, 4]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_cocoon', p[0], p[1], { h: q[2], up: q[3], noBlock: true }); }); [[190, 9, 2.6], [320, 5, 2], [330, 13, 3.2]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_cocoon', p[0], p[1], { h: q[2] }); });
  [[225, 9.5, 3.4], [20, 9, 2.6], [120, 11, 2.2], [280, 11.5, 4.6]].forEach(q => { const p = at(c, q[0], q[1]); P('spider', p[0], p[1], { h: q[2], face: faceTo(p[0], p[1], CH.den.x, CH.den.z) }); }); [[165, 11], [55, 11], [310, 12.5], [240, 5]].forEach(q => { const p = at(c, q[0], q[1]); P('skull_pile', p[0], p[1], { h: 2 }); });
  [[180, 15], [75, 13], [265, 12], [350, 16]].forEach(q => { const p = at(c, q[0], q[1]); P('bug_bell_caps', p[0], p[1], { h: 3, light: lamp('violet', 1.7, 19, 2.2) }); }); }
/* 6. THE CICADA CELLAR: empty shells, facing the wall they came out of */
{ const c = 'cellar'; [[60, 7.6, 4.2], [85, 7.8, 5.4], [110, 7.6, 3.8], [140, 7.6, 4.8], [165, 7.4, 3.4], [205, 7.4, 3.6]].forEach((q, i) => { const p = at(c, q[0], q[1]); P('bug_cicada_shell', p[0], p[1], { h: q[2], face: faceTo(p[0], p[1], CH.cellar.x, CH.cellar.z), light: i % 2 ? undefined : lamp('green', 1.3, 14, 3) }); }); [[70, 4.6], [120, 5]].forEach(q => { const p = at(c, q[0], q[1]); P('woods_glowcap', p[0], p[1], { h: 1.1, noBlock: true }); }); }
/* 7. THE DEEPEST CHAMBER and THE MANTID'S SEAT: the light comes down the shaft; the seat stands at the back, in its own */
{ P('bug_mantis_throne', 0, -31.5, { h: 8.6, face: 180, light: lamp('honey', 1.6, 20, 5) }); [[-6.6, -27, 2.8], [6.6, -27, 2.8], [-8.4, -21.5, 2], [8.4, -21.5, 2]].forEach(q => P('bug_bell_caps', q[0], q[1], { h: q[2] + .6, light: lamp('green', 1.4, 15, 1.8) }));
  [[-4.6, -33, 5.4, 160], [5.4, -33, 5, 200]].forEach(q => P('bug_curled_leaf', q[0], q[1], { span: 4 })); arch(0, -14, 14, 0, 1);
  [[20, 14], [150, 14.5], [200, 14.6], [340, 14.4], [110, 14.8]].forEach((q, i) => { const p = at('deep', q[0], q[1]); P(['mushroom', 'mushroom2', 'bug_bell_caps'][i % 3], p[0], p[1], { h: 2.6 + (i % 3) * .7, face: faceTo(p[0], p[1], 0, 0), light: i % 2 ? undefined : lamp('warm', 1.3, 18, 2.2) }); }); [[175, 14.4, 5], [35, 15.4, 4.2], [130, 13, 3.6]].forEach(q => { const p = at('deep', q[0], q[1]); P('bug_cocoon', p[0], p[1], { h: q[2] }); });
  [[215, 12.5], [325, 12.5], [185, 11]].forEach(q => { const p = at('deep', q[0], q[1]); P('skull_pile', p[0], p[1], { h: 2.2 }); }); for (let i = 0; i < 14; i++) { const p = at('deep', i * 26, 4 + rnd() * 3); P(['moss_clump', 'giant_fern', 'mushroom2'][i % 3], p[0], p[1], { h: .5 + rnd() * .8, noBlock: true }); } }

if (process.argv.includes('--cells')) { fs.writeFileSync(path.join(REPO, 'docs/areas/bugs/nest-cells.json'), JSON.stringify({ about: 'the nest\'s floor, square by square (node bake-bug-nest.js --cells); read by bake-bug-nest.py', W, H, C, x0: -HX, z0: -HX, G, R, CH, TU, open: open.map(r => r.map(c => c || 0)), K: Array.from(K, r2), ends: ENDS, hi: HI.map((r, y) => r.map((v, x) => v || ring[y][x] === 2 ? 1 : 0)), ring: ring.map(r => Array.from(r)), hive: { y: HIVE.y, plan: HIVE, sq: HV, ends: HENDS, K: Array.from({ length: (W + 1) * (H + 1) }, (_, i) => r2(hf(cor(i % (W + 1)), cor(Math.floor(i / (W + 1)))))) }, lamps: LIT.concat(SUNS.map(q => [q.x, q.y, q.z, q.color, q.bake, q.dist])) })); if (errs.length) { console.log(errs.join('\n')); process.exit(1); } console.log('written: nest-cells.json'); process.exit(0); }

/* ── the floor's sheets ── */
const PAL = ['dirt_3', 'dirt_2', 'leaves_3', 'dirt_4', 'grass_dark_fantasy'], paint = new Uint8Array(W * 2 * H * 2), hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
for (let j = 0; j < H * 2; j++) for (let i = 0; i < W * 2; i++) { const X = -HX + (i + .5) * C / 2, Z = -HX + (j + .5) * C / 2, v = hsh(i, j), k = open[j >> 1][i >> 1]; let c = 0; if (hg(i >> 1, j >> 1)) c = 3; else if (k) { let near = 9; TU.forEach(t => { near = Math.min(near, along(t, X, Z)[0]); }); if (near < 1.9 + v * .8) c = 1;
        if (k === 'gallery' && v > .55 || k === 'high') c = v > .4 ? 2 : 1; if (k === 'fungus' && v > .45) c = 4; if ((k === 'den' || k === 'cellar') && v > .6) c = 3; if (k === 'deep' && Math.hypot(X, Z) < 7 + v * 2) c = 4; } paint[j * W * 2 + i] = c + 1; }
const slope = Buffer.alloc(W * H * 8); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) slope.writeInt16LE(Math.round((open[y][x] || ring[y][x] || hg(x, y) ? flo(x, y, k) : ROCK) * 100), (y * W + x) * 8 + k * 2);
if (errs.length) { console.log(errs.join('\n')); if (!DRY) process.exit(1); }

/* ── the room ── */
props.unshift({ key: 'bug_nest', x: 0, z: 0, face: 180, y: -2, sunk: true });
F.push({ k: 'bridge', id: 'nest:hallfloor', arc: { x: 0, z: 0, r0: R.shaft + 2, r1: R.deck, a0: 0, a1: 360 }, y: G, thick: 0.5, rails: false, plain: true, absY: true, key: 'wood', tint: 0x6a5238 });
F.push({ k: 'bridge', id: 'nest:guardhall', w: 35, y: HIVE.y, thick: 0.5, rails: false, plain: true, hide: true, absY: true, x0: 16.6, z0: 1.75, x1: 50.2, z1: 1.75 });
const nm = Array.from({ length: 25 }, () => ['Solid Earth', 0]), setN = (n, X, Z, h) => { const i = Math.floor((X + HX) / 42), j = Math.floor((Z + HX) / 42); nm[j * 5 + i] = [n, Math.round(h / 1.75)]; };
setN('The Way West', -76, 0, 28); setN('The Anthill\'s Way Down', 86, -20, 36); setN('The East Way', 37, -10, 21); setN('The Way Down', -40, 3, 39); setN('The Way to the Long Tunnel', 90, 57, 14); Object.keys(CH).forEach(k => { if (k !== 'seat' && k !== 'deep') setN(CH[k].n, CH[k].x, CH[k].z, CH[k].h); }); setN('The Trunk Hall', 0, 0, G); setN('The Hive', 40, 0, HIVE.y); setN('The Honey Nursery', 64, -23, HIVE.y + 7);
const NAMES = nm.map((q, i) => ['P0' + (i % 5) + '-0' + Math.floor(i / 5), q[0], 'N', q[1]]);
const zone = (c, kind, color, n) => ({ x0: CH[c].x - CH[c].r, z0: CH[c].z - CH[c].r, x1: CH[c].x + CH[c].r, z1: CH[c].z + CH[c].r, kind, color, n });
const atmos = { kind: 'none', zones: [zone('fungus', 'spores', 0x88ffe0, 90), zone('gallery', 'fireflies', 0xffd070, 26), { x0: -17, z0: -17, x1: 17, z1: 17, kind: 'fireflies', n: 60 }, zone('den', 'spores', 0xc0b0ff, 40)] };
const DOORS = [{ id: 'gate', wall: 'free', x: 0, z: 33.4, face: 0, leaf: null, way: 'open', passage: { w: 8, len: 3, deep: -0.5 }, y: G, label: 'BUG COLONY · THE ROOT GATE', sub: 'OUT UNDER THE GIANT TREE', action: { room: OUT, at: 'gate' }, desc: 'Daylight, and the smell of cut grass.' },
    { id: 'hill', wall: 'free', x: 86, z: 29.6, face: 0, leaf: null, way: 'open', passage: { w: 5, len: 3, deep: -0.5 }, y: G, label: 'BUG COLONY · THE ANTHILL', sub: 'UP · OUT OF THE GREAT MOUND', action: { room: OUT, at: 'hill' }, desc: 'The tunnel comes up inside the mound.' },
    { id: 'lookout', wall: 'free', x: 74.6, z: 3.5, face: 270, leaf: null, way: 'open', passage: { w: 6, len: 3, deep: -0.5 }, y: HIVE.y + HIVE.lift, label: 'BUG COLONY · THE LOOKOUT', sub: 'OUT ON THE BOUGH · OVER THE WOODS', action: { room: OUT, at: 'lookout' }, desc: 'Wind, and a very long way down.' }];
const L = [];
L.push("        /* BUGNEST-BEGIN — THE INSIDE OF THE GIANT TREE (2026-12-24): written by `node bake-bug-nest.js`. Never hand-edit between the markers. */");
L.push('        ' + ROOM + ': {', "            label: 'BUG COLONY · INSIDE THE GIANT TREE',", "            sub: 'THE HIVE · THE TRUNK HALL · THE ANT NEST',", "            kind: 'box', site: 'prebuilt_fairy_forest', part: 'nest',", "            world: { hub: 'bugs', layer: 'under', wx: -22, wy: -7 },");
L.push("            shell: { w: 210, d: 210, h: 112, wallH: 112, dadoH: 1.1, open: false,", "                     floor: 'dirt_3', wall: 'dirt_3', dado: 'dirt_3', trim: 'dirt_3', ceiling: 'dirt_3', floorColor: 0x8a7460, wallColor: 0x4a3a2c, dadoColor: 0x4a3a2c, ceilColor: 0x2a2018,",
    "                     pipes: false, strips: false, lights: [], sunShadow: false, mood: { light: 0xffe2b8, ambient: 1.0, hero: false }, plate: { x: 0, z: 30, y: " + (G + 5) + ' },', "                     fog: { color: 0x1c140c, density: 0.006 }, look: HQ_ROOM_LOOKS.cave,",
    '                     suns: ' + J(SUNS.map(q => { const o = Object.assign({}, q); delete o.bake; return o; })) + ', atmos: ' + J(atmos) + ' },');
L.push("            parti: 'A hollow trunk with a ledge winding up its wall and a hole in its floor; under it one long tunnel winds down round the roots, through the fungus farm, the honey, the eggs and the webs, to the seat at the bottom, right under the hole.',", "            typology: 'grid',");
L.push("            plots: { cell: 3.5, plot: 42, n: 5, nx: 5, nz: 5, districts: { N: 'THE NEST' }, names: " + J(NAMES) + ' },');
L.push('            terrain: {', "                res: 0.875, floor: 'dirt_3', cliff: 'dirt_3', path: 'dirt_2',", '                fieldStack: true, fieldOut: { nx: 60, nz: 60, x0: -105, z0: -105, C: 3.5, d: ' + J(Buffer.from(Uint8Array.from(out.flatMap(r => Array.from(r)))).toString('base64')) + ' },', '                noise: { amp: 0, scale: 5 }, crag: false, stalactites: false, backdrop: false, outer: false,');
L.push('                slope: { cells: { res: 3.5, x0: -105, z0: -105, nx: 60, nz: 60, d: ' + J(slope.toString('base64')) + ' } },');
L.push('                paint: { pal: ' + J(PAL) + ", t: 'u8', res: 1.75, x0: " + r2(-105 + 0.875) + ', z0: ' + r2(-105 + 0.875) + ', nx: 120, nz: 120, d: ' + J(Buffer.from(paint).toString('base64')) + ' },');
L.push('                features: ['); F.forEach(f => L.push('                    ' + J(f) + ',')); L.push('                ],', '            },');
L.push('            doors: ['); DOORS.forEach(d => L.push('                ' + J(d) + ',')); L.push('            ],', '            counters: [],');
L.push('            props: ['); for (let i = 0; i < props.length; i += 4) L.push('                ' + props.slice(i, i + 4).map(J).join(', ') + ','); L.push('            ],');
/* ── THE BUGS (step 6, 2026-12-24; mondo: "Yes, move in, remove the desert one"): who stands where. data.js HQ_NPC_PLACES names the same races, one row a race with the
   same count: change both together. `way` = the loop a spot walks, inside its own chamber; `y` only on a slab (the trunk hall, the hive's guard hall). The lines came with
   them from the desert's hive and nest. ── */
const TALK = ['“Left at the leaves, down past the eggs.” “And then?” “And then she sees you.”', '“They farm.” “Ants farm?” “Mushrooms. Better than you do.”'].concat(['“It hums.” “Everything in here hums.” “The walls hum.”', '“Six sides.” “Every room?” “Every room. Count them.”']);
const PEOPLE = [
    { x: 7, z: 10.5, y: G, face: 200, race: 'antperson' },   // the trunk hall
    { x: -54, z: 33, face: 90, race: 'antperson', way: [[-60, 34], [-50, 31], [-54, 37]] },   // the Root Gallery
    { x: -60.5, z: -42, face: 90, race: 'antperson', way: [[-59, -46], [-49, -48], [-60, -35]] },   // the Fungus Garden, two at work
    { x: -49, z: -39, face: 300, race: 'antperson', way: [[-49, -46], [-42, -39.5]] },
    { x: -5, z: -66, face: 180, race: 'antperson', way: [[-7, -66], [7, -66]] },   // the Larder
    { x: 38, z: -56, face: 0, race: 'antperson', way: [[31, -57], [40, -55], [52, -57]] },   // the Nursery
    { x: 49, z: 39, face: 200, race: 'voidweaver', way: [[44, 50], [60, 47.5], [49, 38.5]] },   // the Web Den
    { x: 15, z: 69, face: 300, race: 'cicada brood', way: [[13, 70], [18.5, 71], [14, 66]] },   // the Cicada Cellar
    { x: 0, z: -26, face: 180, race: 'mantid' },   // before the Mantid's Seat, at the bottom of it all
    { x: 66.5, z: 8.75, face: 0, race: 'bee queen' },   // before her seat in the Queen's Court
];
L.push('            agents: [], npcSpots: ' + J(PEOPLE) + ', onlineSpots: [], lines: ' + J(TALK) + ',', '            spawn: { x: 0, z: 28, y: ' + G + ', face: 0 },', '        },', '        /* BUGNEST-END */');
const BLOCK = L.join('\n') + '\n'; console.log(ROOM + ' ' + JSON.stringify({ props: props.length, lights: props.filter(p => p.light).length, kb: Math.round(BLOCK.length / 1024) })); if (DRY) process.exit(0);
const file = path.join(REPO, 'data.js'); let src = fs.readFileSync(file, 'utf8'); const B0 = '        /* BUGNEST-BEGIN', B1 = '        /* BUGNEST-END */\n', a = src.indexOf(B0), b = src.indexOf(B1);
if (a >= 0) src = src.slice(0, a) + BLOCK + src.slice(b + B1.length); else { const i = src.indexOf('        /* HYPERBOLEA-BEGIN'); if (i < 0) throw new Error('no HYPERBOLEA-BEGIN marker'); src = src.slice(0, i) + BLOCK + src.slice(i); }
fs.writeFileSync(file, src); console.log('written: data.js ' + ROOM);
