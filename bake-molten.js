#!/usr/bin/env node
/* bake-molten.js — THE MOLTEN MAPS SCI-FI PACK (2026-12-24): `node bake-molten.js <unzipped pack>/Assets/gtlf <out dir>` copies the pieces the
   Spaceship uses as `mlt_<name>.glb`, art unchanged, and writes their catalogue rows into data.js between the MLT marks (4 m modules → our 3.5 m
   squares = scale 0.875). More pieces: a row in WANT. Pack = CC0, by Moltenbolt; R2 `Assets/world/packs/moltenmaps_scifi/`. Notes: models-assets.md
   "THE MOLTEN MAPS SCI-FI PACK". */
'use strict';
const fs = require('fs'), path = require('path');
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.log('node bake-molten.js <gtlf dir> <out dir>'); process.exit(1); }
const K = 0.875, DIR = 'world/packs/moltenmaps_scifi/';
const WANT = { Large_Monitor_Blue: 1, Large_Monitor_Orange: 1, Railing_Flat: 1, Orrery: 1.2, Command_Wall: 1, Generator_Pile_Chonky: 1, Hydroponics_Full: 1.2, Cryo_Tube_ON: 1, Cryo_Tube_OFF: 1,
    Bunk_Double_Orange: 1, Bunk_Double_Blue: 1, Bunk_Double_Green: 1, Battery_Orange: 1, Wall_Display_Green: 1, Wall_Display_Blue: 1, Wall_Display_Red: 1 };
const RENAME = { Command_Wall: 'command_wall_half' };   // (the pack's own Command_Wall is one half of the wall)
fs.mkdirSync(out, { recursive: true });
const rows = Object.keys(WANT).map(n => {
    const b = fs.readFileSync(path.join(src, n + '.glb')), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString());
    let lo = Infinity, hi = -Infinity;
    j.meshes.forEach(m => m.primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; lo = Math.min(lo, a.min[1]); hi = Math.max(hi, a.max[1]); }));
    const key = 'mlt_' + (RENAME[n] || n.toLowerCase());
    fs.writeFileSync(path.join(out, key + '.glb'), b);
    return '    ' + key + ": { file: '" + DIR + key + ".glb', base: 'asset', h: " + Math.round((hi - lo) * K * WANT[n] * 100) / 100 + ", foot: 0, group: 'Molten Maps Sci-Fi pack' },";
});
const file = path.join(__dirname, 'data.js'); let s = fs.readFileSync(file, 'utf8');
const block = '    /* MLT-BEGIN (bake-molten.js) */\n' + rows.join('\n') + '\n    /* MLT-END */\n', re = /    \/\* MLT-BEGIN[\s\S]*?\/\* MLT-END \*\/\n/;
s = re.test(s) ? s.replace(re, () => block) : s.replace('    meshy_ejection_seat: {', () => block + '    meshy_ejection_seat: {');
fs.writeFileSync(file, s);
console.log(rows.length + ' pieces -> ' + out);
