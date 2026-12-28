/* docs/areas/pvp-dress.js: THE EMPTY MAPS, DRESSED (2026-12-28): the few things every open PvP map file (docs/areas/pvp/<name>.js) uses to dress the land ROUND its
   board. Nothing here touches a square: the lines lie flat on the ground (arch rows with `hug`, no blocker, no shadow), the lamps are lights with a soft glow.
     const D = require('../pvp-dress.js').kit('pvp:mars', F, props);
     D.lines('canal', [{ pts: D.ring(0, 0, 31), w: 0.3, tint: 0x5ff0dc, glow: 1.2 }]);      one arch row, one draw a colour
     D.lamp(x, z, y, 0xff5ab0, 1.6, 26, 5);                                                a real point light: y over the ground, colour, strength, reach, the glow's size
   About a dozen lamps burn at once near the eye: six to eight new ones a map at the most. Notes: docs/notes/maps-terrain-battle.md "THE EMPTY MAPS, DRESSED". */
'use strict';
const r2 = v => { const q = Math.round(v * 100) / 100; return Object.is(q, -0) ? 0 : q; };
/* a line walked in steps no longer than `step`, so it lies on the ground between two far points */
function walk(pts, step) { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (step || 1.75))); for (let k = 0; k < n; k++) o.push([r2(ax + (bx - ax) * k / n), r2(az + (bz - az) * k / n)]); } o.push(pts[pts.length - 1].map(r2)); return o; }
/* an arc of a circle, degrees clockwise from east (a whole ring closes on itself) */
function ring(x, z, r, a0, a1) { const f = a0 || 0, t = a1 == null ? f + 360 : a1, n = Math.max(6, Math.ceil(Math.abs(t - f) * Math.PI / 180 * r / 1.4)), o = []; for (let i = 0; i <= n; i++) { const a = (f + (t - f) * i / n) * Math.PI / 180; o.push([r2(x + Math.cos(a) * r), r2(z + Math.sin(a) * r)]); } return o; }
/* a smooth bend through points (quadratic, one control point) */
function bend(a, c, b, n) { const o = []; n = n || 24; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([r2(u * u * a[0] + 2 * u * t * c[0] + t * t * b[0]), r2(u * u * a[1] + 2 * u * t * c[1] + t * t * b[1])]); } return o; }
function kit(id, F, props) {
    return { walk, ring, bend,
        /* rows: { pts, w (metres wide), tint, glow, key (a sheet), y (over the ground), step } */
        lines(name, rows, o) { F.push(Object.assign({ k: 'arch', id: id + ':' + name, x: 0, z: 0, rot: 0, y: 0, hug: true, solid: false, cast: false, parts: rows.map(q => { const y = q.y || 0.05, h = (q.w || 0.3) / 2, p = { s: 'sweep', path: walk(q.pts, q.step), prof: [[-h, y], [h, y]], tint: q.tint, ds: true }; if (q.key) { p.key = q.key; p.uv = q.uv || 2; } if (q.glow) p.glow = q.glow; if (q.gain) p.gain = q.gain; return p; }) }, o || {})); },
        lamp(x, z, y, color, intensity, dist, size, o) { props.push(Object.assign({ key: 'light_glow', x: r2(x), z: r2(z), light: { color, intensity, dist, y } }, size ? { glow: { y, size, color } } : null, o || {})); } };
}
module.exports = { kit, walk, ring, bend };
