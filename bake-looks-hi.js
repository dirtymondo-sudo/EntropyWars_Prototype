#!/usr/bin/env node
// bake-looks-hi.js - THE SHARP FACES (2026-12-14, Fantasy Mansion hand-off item 6): the creator looks at 2048 px for the rigs whose
// face fills the screen (sprites.js EW_MH_LOOKS_HI; docs/notes/character-creator.md "THE FANTASY MANSION PORT").
//
//   python3 -I bake-mpfb.py --mpfb /tmp/mpfb2 --packs /tmp/mhpacks --looks <hi> --tex 2048      # skins, eyes, brows, pack lashes, fixed
//   python3 -I bake-lashes.py --mpfb /tmp/mpfb2 --sys /tmp/mhpacks/sys --out <lid> --px 2048     # Lashes 1-4 on the lids
//   node bake-looks-hi.js <hi> <lid> [--out <upload dir>]
//
// Keeps only the layers the game's 1024 table already lists (a 1024 file in charactercreation/mpfb/looks/), takes Lashes 1-4 from
// <lid> (bake-mpfb.py draws them on the cut helper), writes the EW_MH_LOOKS_HI block into sprites.js and copies the kept files to
// <upload dir> (default <hi>/upload): `node sync-zip.js --put` each to Assets/characters/creator/mpfb/looks_hi/<file>.
// Repo-only tooling, no dependencies.
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const HI = args[0], LID = args[1];
if (!HI || !LID) { console.error('usage: node bake-looks-hi.js <hi looks dir> <lid lashes dir> [--out <dir>]'); process.exit(1); }
const oi = args.indexOf('--out'), OUT = oi >= 0 ? args[oi + 1] : path.join(HI, 'upload');
const LO = path.join(__dirname, 'charactercreation', 'mpfb', 'looks');
const SPR = path.join(__dirname, 'sprites.js');
const J = JSON.parse(fs.readFileSync(path.join(HI, 'looks.json'), 'utf8'));
const lid = JSON.parse(fs.readFileSync(path.join(LID, 'lid_lashes.json'), 'utf8'));
if (J.px !== lid.px) throw new Error('the two bakes are not one size: ' + J.px + ' vs ' + lid.px);
fs.mkdirSync(OUT, { recursive: true });
const have = f => fs.existsSync(path.join(LO, f));
const copy = (from, f) => fs.copyFileSync(path.join(from, f), path.join(OUT, f));
const T = { px: J.px, skins: [], eyes: {}, brows: {}, lashes: {}, fixed: {} };
for (const r of J.skins) { const f = 'skin_' + r.id + '.jpg'; if (have(f)) { T.skins.push(r.id); copy(HI, f); } }
for (const r of J.eyes) { const f = 'eyes_' + r.id + '.png'; if (have(f)) { T.eyes[r.id] = r.box; copy(HI, f); } }
for (const r of J.eyebrows) { const f = 'eyebrow_' + r.id + '.png'; if (have(f)) { T.brows[r.id] = r.box; copy(HI, f); } }
for (const r of J.eyelashes) {
  const f = 'eyelash_' + r.id + '.png'; if (!have(f)) continue;
  if (lid.lashes[r.id]) { T.lashes[r.id] = lid.lashes[r.id]; copy(LID, f); } else { T.lashes[r.id] = r.box; copy(HI, f); }
}
for (const b of Object.keys(J.fixed || {})) { const f = 'look_fixed_' + b + '.png'; if (have(f) && J.fixed[b]) { T.fixed[b] = J.fixed[b]; copy(HI, f); } }
const src = fs.readFileSync(SPR, 'utf8');
const A = '// EW_MH_LOOKS_HI:BEGIN (written by bake-looks-hi.js)\n', B = '// EW_MH_LOOKS_HI:END';
const a = src.indexOf(A), b = src.indexOf(B);
if (a < 0 || b < a) throw new Error('no EW_MH_LOOKS_HI block in sprites.js');
fs.writeFileSync(SPR, src.slice(0, a + A.length) + 'const EW_MH_LOOKS_HI = ' + JSON.stringify(T) + ';\n' + src.slice(b));
const n = fs.readdirSync(OUT).length, bytes = fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0);
console.log(`EW_MH_LOOKS_HI: ${T.skins.length} skins, ${Object.keys(T.eyes).length} eyes, ${Object.keys(T.brows).length} brows, ${Object.keys(T.lashes).length} lashes, ${Object.keys(T.fixed).length} fixed; ${n} files (${(bytes / 1048576).toFixed(1)} MB) in ${OUT}`);
