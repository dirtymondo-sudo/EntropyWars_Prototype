// list-flags.js — THE FLAGS ARE THERE, kept by a tool (2026-12-04, the steady 60 FPS thread). Repo-only dev tooling.
//
// Firefox cannot cache a read of a property that does NOT exist on `window` (it asks the page for an element of that name every
// time: nsOuterWindowProxy::get, 0.5-1 µs a read), and the game's kill-switches (`window.EW_...`, nearly always unset) are read in
// per-object, per-tuft and per-particle loops. three-renderer.js gives every flag name a place on `window` at its top (value
// undefined, hidden from key listings) so the same read is a plain cached one. That list was kept by hand and only for two files:
// on 12-04 it held 373 names while the game's scripts read 817 (data.js, the VFX, the battle and the AI were never in it).
//
//   node list-flags.js            rewrite the list in three-renderer.js from every script index.html loads (+ index.html itself)
//   node list-flags.js --check    exit 1 and print the names that are missing (nothing is written)
//
// Run it in any PR that adds a `window.EW_...` flag (then bump the ?v= token: three-renderer.js changed).
const fs = require('fs'), path = require('path');
const REPO = __dirname, CHECK = process.argv.includes('--check');
const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
const files = new Set(['index.html']);
(html.match(/cdn\.entropywars\.net\/[A-Za-z0-9_./-]+\.js/g) || []).forEach((u) => { const f = u.split('/').pop(); if (fs.existsSync(path.join(REPO, f))) files.add(f); });
['three-splitscreen.js', 'anim-sheets.js', 'asset_cache.js'].forEach((f) => { if (fs.existsSync(path.join(REPO, f))) files.add(f); });   // (loaded by another script, not by a tag)
const used = new Set();
files.forEach((f) => { const s = f === 'index.html' ? html : fs.readFileSync(path.join(REPO, f), 'utf8'); (s.match(/\bwindow\.EW_[A-Za-z0-9_]+/g) || []).forEach((m) => used.add(m.slice(7))); });
const file = path.join(REPO, 'three-renderer.js');
let src = fs.readFileSync(file, 'utf8');
const a = src.indexOf('        var names = (\n'), b = a < 0 ? -1 : src.indexOf(").split(' ');", a);
if (a < 0 || b < 0) { console.error('list-flags: the list was not found in three-renderer.js (var names = ( … ).split(\' \');)'); process.exit(2); }
const had = new Set(src.slice(a, b).match(/EW_[A-Za-z0-9_]+/g) || []);
const all = [...new Set([...used, ...had])].sort();   // a listed name no script reads any more stays (an init script or a probe may still set it)
const missing = [...used].filter((k) => !had.has(k)).sort();
if (CHECK) {
    if (missing.length) { console.log('list-flags: ' + missing.length + ' flag names read by the game are not in the list (run `node list-flags.js`):\n  ' + missing.join(' ')); process.exit(1); }
    console.log('list-flags: all ' + used.size + ' flag names are in the list (' + all.length + ' listed)'); process.exit(0);
}
const lines = []; let cur = '';
all.forEach((k) => { if (cur.length + k.length + 1 > 150) { lines.push(cur); cur = ''; } cur += (cur ? ' ' : '') + k; });
if (cur) lines.push(cur);
const block = '        var names = (\n' + lines.map((l, i) => "            '" + l + (i < lines.length - 1 ? " ' +" : "'")).join('\n');
src = src.slice(0, a) + block + src.slice(b);
fs.writeFileSync(file, src);
console.log('list-flags: ' + all.length + ' names listed (' + missing.length + ' added) from ' + files.size + ' files');
