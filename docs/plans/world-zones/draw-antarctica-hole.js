/* ANTARCTICA PLAN 3, THE SOUTH HOLE: THE HEIGHT PICTURE (2026-12-01; repo-only tooling).
       ANT_PIC=/tmp/ant.json node bake-antarctica.js --dry-run && node docs/plans/world-zones/draw-antarctica-hole.js /tmp/ant.json <out.png>
   Reads the bake's own squares and heights (bake-antarctica.js writes them when ANT_PIC is set) and draws the Station band from above, coloured by
   height, with what stands where, and a cut through the hole west to east. */
'use strict';
const fs = require('fs');
const [IN, OUT] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(IN, 'utf8')), W = A.W, H = (x, y) => A.h[y * W + x], ch = (x, y) => A.cells[y][x], PIT = A.pit;
const X0 = 0, X1 = 71, Y0 = 19, Y1 = 63, S = 17, MX = 40, MY = 120;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const o = [], T = (x, y, s, sz = 13, fill = '#f2f5f8', w = 400, anchor = 'start') => o.push(`<text x="${x}" y="${y}" font-size="${sz}" fill="${fill}" font-weight="${w}" text-anchor="${anchor}" stroke="#000" stroke-width="3" stroke-opacity=".85" paint-order="stroke">${esc(s)}</text>`);
const px = x => MX + (x - X0) * S, py = y => MY + (y - Y0) * S;
const lerp = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const snow = h => { const t = Math.max(0, Math.min(1, h / 20)); return lerp([70, 110, 150], [250, 252, 255], t); };
const MASSC = { x: [47, 134, 184], r: [110, 150, 175], k: [200, 212, 225], a: [15, 29, 58], z: [29, 74, 102], h: [43, 47, 56], B: [168, 127, 85] };
for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const c = ch(x, y), h = H(x, y); let col;
    if (c === 'o') col = [8, 10, 14]; else if (c === 'B') col = [168, 110, 70]; else if (MASSC[c]) col = MASSC[c].map(v => Math.round(v * 0.75));
    else { col = snow(h); if (c === 'p') col = lerp(col, [150, 160, 170], 0.35); if (c === 'f') col = lerp(col, [168, 127, 85], 0.45); if (c === 'g') col = [122, 90, 58]; if (c === 'q') col = [96, 170, 210]; if (c === 'e') col = [150, 120, 220]; if (c === 'i') col = lerp(col, [140, 205, 235], 0.5); }
    o.push(`<rect x="${px(x)}" y="${py(y)}" width="${S + 0.5}" height="${S + 0.5}" fill="rgb(${col.join(',')})"/>`);
    if (!/[xrkazhoB]/.test(c) && (x + y) % 2 === 0 && h > 0) o.push(`<text x="${px(x) + S / 2}" y="${py(y) + S / 2 + 3.5}" font-size="8.5" fill="#1b2430" fill-opacity=".55" text-anchor="middle">${Math.round(h / 1.75)}</text>`); }
/* plot lines */
for (let i = 0; i <= 6; i++) { const g = i * 12; if (g >= X0 && g <= X1 + 1) o.push(`<line x1="${px(g)}" y1="${py(Y0)}" x2="${px(g)}" y2="${py(Y1 + 1)}" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/>`); if (g >= Y0 && g <= Y1 + 1) o.push(`<line x1="${px(X0)}" y1="${py(g)}" x2="${px(X1 + 1)}" y2="${py(g)}" stroke="#000" stroke-opacity=".45" stroke-width="1.5"/>`); }
A.plots.forEach(([x, y, name]) => { const gx = x * 12, gy = y * 12; if (gy + 12 <= Y0 || gy > Y1) return; T(px(gx) + 5, py(Math.max(gy, Y0)) + 14, name, 11.5, '#ffe9a8', 700, 'start'); });
/* the hole's rings */
const cx = px(PIT.cx), cy = py(PIT.cy);
o.push(`<circle cx="${cx}" cy="${cy}" r="${PIT.r * S}" fill="none" stroke="#ffd24a" stroke-width="2.5" stroke-dasharray="6 4"/>`);
o.push(`<circle cx="${cx}" cy="${cy}" r="${(PIT.r + PIT.lip + PIT.road) * S}" fill="none" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.5"/>`);
const note = (x, y, s, col = '#ffffff', sz = 12.5) => T(px(x), py(y), s, sz, col, 700);
note(PIT.cx - 4.2, PIT.cy - 1.2, 'THE SOUTH HOLE', '#7fe8ff', 15); note(PIT.cx - 4.8, PIT.cy + 0.3, '70 m across · floor 13 m down', '#cfe8f0', 11.5); note(PIT.cx - 4.4, PIT.cy + 1.6, 'black, glowing fissures, steam', '#cfe8f0', 11.5);
note(PIT.cx - 3, PIT.cy - 12.7, 'rim road + rail (the safety line)', '#ffffff', 11);
/* cage, bay, spawn */
const dot = (x, y, col, label, dx = 0.8, dy = 0.3) => { o.push(`<circle cx="${px(x) + S / 2}" cy="${py(y) + S / 2}" r="7" fill="${col}" stroke="#000" stroke-width="2"/>`); if (label) T(px(x + dx) + 4, py(y + dy) + 4, label, 11.5, col, 700); };
dot(A.cage.sx, A.cage.sy, '#c58cff', 'THE GANTRY + LIFT CAGE: down the South Shaft to Hollow Earth', 1.4, -1.6);
dot(55.5, 52, '#ff8a5c', 'DOOR HQ (90S)', 1, -0.6); dot(A.spawn[0], A.spawn[1], '#ffd24a', 'spawn', 0.9, 0.6);
note(1.2, 43.3, 'THE ADMIRAL\'S TUNNEL: mouth ->', '#ffcf9a', 11); note(8, 46.6, 'timber gallery, falls 3 m under the station to the ledge', '#ffcf9a', 11);
note(27.3, 49.8, 'THE LEDGE (L4)', '#9fe0ff', 11); note(27.6, 37.6, 'THE CUT RAMP', '#d8c8ff', 11); note(22.6, 47.7, 'deck', '#ffffff', 10);
note(61, 35.6, 'THE HUTS (moved): mess, radio, mast', '#ffe9a8', 11); note(48, 37.4, 'garage', '#ffe9a8', 11); note(49, 58.8, 'THE STATION YARD (moved)', '#ffe9a8', 11); note(61, 49.6, 'weather field (moved)', '#ffe9a8', 11);
note(13.5, 37.4, 'ice core', '#ffe9a8', 11); note(20.6, 37.4, 'bunk hut', '#ffe9a8', 11); note(14, 57.8, 'tank farm, power', '#ffe9a8', 11);
o.push(`<rect x="${px(X0)}" y="${py(Y0)}" width="${(X1 - X0 + 1) * S}" height="${(Y1 - Y0 + 1) * S}" fill="none" stroke="#fff" stroke-opacity=".6"/>`);
/* THE CUT, west to east through the hole's middle row (the tunnel's row) */
const CY = PIT.tunnel[0], SX = MX, SY = py(Y1 + 1) + 110, SH = 9;   // 1 m = SH px
o.push(`<rect x="${SX}" y="${SY - 24 * SH}" width="${(X1 - X0 + 1) * S}" height="${26 * SH}" fill="#0f151c"/>`);
for (let m = 0; m <= 20; m += 5) { const yy = SY - m * SH; o.push(`<line x1="${SX}" y1="${yy}" x2="${SX + (X1 - X0 + 1) * S}" y2="${yy}" stroke="#fff" stroke-opacity=".12"/>`); T(SX - 6, yy + 4, m + ' m', 10, '#9aa6b2', 400, 'end'); }
const sea = SY; o.push(`<line x1="${SX}" y1="${sea}" x2="${SX + (X1 - X0 + 1) * S}" y2="${sea}" stroke="#3fa0d0" stroke-width="2"/>`);
let pts = []; for (let x = X0; x <= X1; x++) { const h = H(x, CY); pts.push([px(x), SY - h * SH], [px(x) + S, SY - h * SH]); }
o.push(`<polygon points="${[[SX, SY]].concat(pts, [[SX + (X1 - X0 + 1) * S, SY]]).map(p => p.join(',')).join(' ')}" fill="#cfdde8" stroke="#ffffff" stroke-width="1.5"/>`);
for (let x = X0; x <= X1; x++) { const c = ch(x, CY), h = H(x, CY); if (c === 'o') o.push(`<rect x="${px(x)}" y="${SY - h * SH}" width="${S}" height="${h * SH}" fill="#05070a"/>`); if (c === 'g') o.push(`<rect x="${px(x)}" y="${SY - (h + 3.1) * SH}" width="${S}" height="${3.1 * SH}" fill="none" stroke="#c8a070" stroke-width="1.5"/>`); }
T(SX, SY - 22 * SH, 'THE CUT, west to east along the tunnel\'s row: the gallery (brown frame) falls from its mouth to the ledge; the rim stands 14 m, the floor 1.2 m over the sea', 12.5, '#f2f5f8', 700);
T(px(PIT.cx) - 30, SY - 4 * SH, 'the hole', 12, '#7fe8ff', 700); T(px(26), SY - 9 * SH, 'ledge 7 m', 11, '#9fe0ff', 700); T(px(20), SY - 16.5 * SH, 'rim 14 m', 11, '#ffffff', 700);
const Wd = MX * 2 + (X1 - X0 + 1) * S, Ht = SY + 3 * SH + 60;
T(MX, 40, 'ANTARCTICA · THE SOUTH HOLE · height plan (plan 3)', 24, '#f2f5f8', 700);
T(MX, 66, 'North is up. One square = 3.5 m; the small numbers are levels (1.75 m) over the sea. The Station band (rows 19 to 63 of 72): the Ice Wall is above, the shelf and the sea below.', 12.5, '#c9d3dc');
T(MX, 86, 'Black = the hole (not walked). Blue = the ledge. Violet = the ramp cut down the wall. Brown = the Admiral\'s Tunnel. Tan blocks = huts. White ring = the rim road; yellow dashes = the rail on the lip.', 12.5, '#c9d3dc');
T(MX, Ht - 22, 'Nobody falls in: the hole is not walkable ground and a rail runs round the lip. Every drop has a way back up (the ramp, the tunnel).', 12, '#9aa6b2');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Ht}" viewBox="0 0 ${Wd} ${Ht}" font-family="DejaVu Sans, Arial, sans-serif"><rect width="${Wd}" height="${Ht}" fill="#0d1218"/>${o.join('')}</svg>`;
(async () => { const pw = require('playwright'); const b = await pw.chromium.launch(); const pg = await b.newPage({ viewport: { width: Wd, height: Ht }, deviceScaleFactor: 1.5 });
    await pg.setContent(`<body style="margin:0">${svg}</body>`); await pg.screenshot({ path: OUT }); await b.close(); console.log('wrote ' + OUT + ' ' + Wd + 'x' + Ht); })();
