/* THE INTERNET'S SCREENS (2026-12-25, mondo: "these boards and signs still look really generic to me, like flat and no texture", then "think old
   school windows OS from like the early 2000s for the internet"). Every post, ad, pop-up, board and page is a WINDOW of a made-up desktop of
   2001: a drawn picture (bake-net-art.js draws them all, in HTML, on two sheets `NetOS1` / `NetOS2`), hung on a beige plastic slab.
   win() asks for a picture; finish() packs the asked pictures on the sheets and writes each one's crop. The words are the district files' own. */
'use strict';
const SIZE = 2048, GAP = 4, WANT = new Map(), LIVE = [];
/* a picture asked again at another size keeps the sheet's first copy when the shapes are near */
const fit = (spec, w, h) => { const k = JSON.stringify(spec); for (const e of WANT.values()) if (JSON.stringify(e.spec) === k && Math.abs(e.W / e.H / (w / h) - 1) < 0.22) return [e.W, e.H]; return null; };
const r2 = v => Math.round(v * 100) / 100;
/* one window on a sheet `a`: its foot at (x, y, z), w x h metres, facing `ry`; both = the same picture on its back; px = pixels a metre */
exports.win = (a, spec, x, y, z, w, h, o) => { o = o || {}; const ry = o.ry || 0, t = ry * Math.PI / 180, d = o.d == null ? 0.3 : o.d, px = o.px || 58;
    const [W, H] = o.tex || fit(spec, w, h) || [Math.round(w * px * 0.68 / 4) * 4, Math.round(h * px * 0.68 / 4) * 4], key = JSON.stringify([spec, W, H]); if (!WANT.has(key)) WANT.set(key, { spec, W, H });
    if (o.slab !== false) a.box(x, y - 0.08, z, w + 0.16, h + 0.16, d, null, o.tint == null ? 0xd8d2bc : o.tint, { ry, glow: 0.25 });
    const face = (s, r) => { const p = { s: 'quad', p: [r2(x - s * Math.sin(t) * (d / 2 + 0.03)), r2(y), r2(z + s * Math.cos(t) * (d / 2 + 0.03))], size: [r2(w), r2(h)], ry: r, kind: 'wall', uv: 'fit', glow: o.glow == null ? 2.6 : o.glow * 3, tint: 0x606060 };   // mostly its own light: the day never washes a page out
         LIVE.push([p, key]); a.P.push(p); };
    face(1, ry); if (o.both) face(-1, ry + 180); };
/* the pictures already asked for (a second copy costs nothing) */
exports.asked = f => [...WANT.values()].find(e => f(e.spec)); exports.all = f => [...WANT.values()].filter(e => f(e.spec));
/* every flat board still left (words on one colour) becomes a small piece of the same desktop: a balloon tip, a message, a button, a console */
exports.boards = arches => { arches.forEach(row => (row.parts || []).forEach(p => { if (p.s !== 'quad' || !/^txt:/.test(p.key || '')) return; const k = p.key.split('|'), bg = k[2]; if (!bg || bg === '#0a2a90') return;   // (a file's name under its icon stays a label)
    const px = 100, [w, h] = p.size, W = Math.max(96, Math.min(720, Math.round(w * px / 4) * 4)), H = Math.max(40, Math.round(W * h / w / 4) * 4), dark = /^#(0a0204|1a0608|020602|2a0a3a)$/.test(bg), spec = { t: 'note', w: k[0].slice(4), bg, dark };
    const key = JSON.stringify([spec, W, H]); if (!WANT.has(key)) WANT.set(key, { spec, W, H }); p.kind = 'wall'; p.uv = 'fit'; p.glow = 2.6; p.tint = 0x606060; LIVE.push([p, key]); })); };
exports.finish = () => { const list = [...WANT.entries()].sort((p, q) => q[1].H - p[1].H || q[1].W - p[1].W), pages = [];
    list.forEach(([, e]) => { let hit = null; for (let i = 0; i <= pages.length && !hit; i++) { if (!pages[i]) pages[i] = { shelves: [], top: 0 }; const g = pages[i];
        let s = g.shelves.find(s => s.h >= e.H && s.h <= e.H * 1.35 && s.x + e.W + GAP <= SIZE); if (!s && g.top + e.H + GAP <= SIZE) { s = { y: g.top, h: e.H, x: 0 }; g.top += e.H + GAP; g.shelves.push(s); }
        if (!s) s = g.shelves.find(s => s.h >= e.H && s.x + e.W + GAP <= SIZE); if (s) { hit = [i, s.x, s.y]; s.x += e.W + GAP; } }
        e.page = hit[0]; e.x = hit[1]; e.y = hit[2]; });
    LIVE.forEach(([p, key]) => { const e = WANT.get(key), k = v => Math.round(v / SIZE * 1e5) / 1e5; p.key = 'urban:NetOS' + (e.page + 1); p.crop = [k(e.x + 1), k(SIZE - e.y - e.H + 1), k(e.x + e.W - 1), k(SIZE - e.y - 1)]; });
    return { pages: pages.length, windows: [...WANT.values()] }; };
