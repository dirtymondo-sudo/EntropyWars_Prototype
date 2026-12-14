#!/usr/bin/env node
// bake-body-sculpts.js - THE BODY SCULPTS (2026-12-14, from the Fantasy Mansion creator): three female body sliders, Soft curvy,
// Slender and Petite, written as custom shapes (charactercreation/mpfb/custom_shapes/body*.json) for bake-custom-shape.js.
//
//     node bake-body-sculpts.js          # write the three JSON files from the MakeHuman shapes already in mpfb_shapes.glb
//     node bake-custom-shape.js          # then add them to mpfb_shapes.glb (as for every custom shape)
//
// Each sculpt is a blend of MakeHuman's own adult female targets that bake-mpfb.py --shapes already put in mpfb_shapes.glb
// (weight_f / muscle_f = the female-young macros, bust = the cup, waist / hips = the measure circumferences, the body
// modifiers), at the strength the creator's own sliders use (three-renderer.js SHAPE_GAIN), so slider 1 = the recipe below.
// Skin only, the bones stay (like every body slider). Petite is also 10 % shorter: sprites.js scales the look's height by it.
// The recipes copy the Fantasy Mansion ones in spirit (its body_mh.py stayed on mondo's PC): if his own JSON files are dropped
// in custom_shapes/ under the same keys, they simply replace these (12-14: they did; this tool never overwrites a file it did not write). Repo-only tooling, no dependencies.
'use strict';
const fs = require('fs'), path = require('path');
const GLB = path.join(__dirname, 'charactercreation', 'mpfb', 'mpfb_shapes.glb');
const DIR = path.join(__dirname, 'charactercreation', 'mpfb', 'custom_shapes');

/* the creator's own slider strengths (three-renderer.js SHAPE_GAIN; [+, -] where they differ) */
const GAIN = { chest: 1.6, bust: 1, waist: 1.8, hips: 1.6, weight_f: 2.4, muscle_f: 1.8, shoulders: 1.8, vshape: 1.8, belly: 1,
  glutes: 2, thighs: 1.5, calves: 1.8, upperArms: 1.7, neckThick: 1.3 };
/* slider values (-1 .. 1, the creator's units) a sculpt at 1 sets */
const SCULPTS = {
  bodySoftCurvy: { label: 'Soft curvy: fuller bust, narrow waist, round hips, low muscle tone',
    mix: { bust: 0.55, waist: -0.55, hips: 0.6, glutes: 0.5, thighs: 0.3, muscle_f: -0.5, weight_f: 0.1, belly: -0.2 } },
  bodySlender: { label: 'Slender: lean, tapered torso, narrow hips and shoulders',
    mix: { weight_f: -0.65, muscle_f: -0.15, waist: -0.45, hips: -0.45, shoulders: -0.35, chest: -0.25, thighs: -0.35, calves: -0.2, upperArms: -0.35, glutes: -0.2, neckThick: -0.3 } },
  bodyPetite: { label: 'Petite: small frame, narrower shoulders (+ 10 % shorter, sprites.js)',
    mix: { shoulders: -0.55, chest: -0.3, hips: -0.2, upperArms: -0.3, weight_f: -0.15, neckThick: -0.35, calves: -0.15 } }
};

function readGlb(file) {
  const raw = fs.readFileSync(file);
  const jlen = raw.readUInt32LE(12), json = JSON.parse(raw.toString('utf8', 20, 20 + jlen));
  const blen = raw.readUInt32LE(20 + jlen);
  return { json, bin: raw.subarray(20 + jlen + 8, 20 + jlen + 8 + blen) };
}

const { json, bin } = readGlb(GLB);
const node = json.nodes.find(n => n.extras && n.extras.ewShapes);
const prim = json.meshes[node.mesh].primitives[0];
const aPos = json.accessors[prim.attributes.POSITION], aIdx = json.accessors[prim.attributes._I];
const vPos = json.bufferViews[aPos.bufferView], vIdx = json.bufferViews[aIdx.bufferView];
const p0 = (vPos.byteOffset || 0) + (aPos.byteOffset || 0), i0 = (vIdx.byteOffset || 0) + (aIdx.byteOffset || 0);
const shapes = {};
for (const s of node.extras.ewShapes) shapes[s[0] + s[1]] = s;
function rows(key, sign) {
  const s = shapes[key + sign]; if (!s) throw new Error('mpfb_shapes.glb has no ' + key + sign);
  const out = [];
  for (let i = 0; i < s[3]; i++) {
    const j = s[2] + i;
    out.push([bin.readUInt16LE(i0 + j * 2), bin.readFloatLE(p0 + j * 12), bin.readFloatLE(p0 + j * 12 + 4), bin.readFloatLE(p0 + j * 12 + 8)]);
  }
  return out;
}
fs.mkdirSync(DIR, { recursive: true });
for (const key of Object.keys(SCULPTS)) {
  const S = SCULPTS[key], acc = new Map();
  for (const k of Object.keys(S.mix)) {
    const v = S.mix[k]; if (!v) continue;
    const g = Math.abs(v) * (GAIN[k] || 1);
    for (const r of rows(k, v > 0 ? '+' : '-')) {
      const a = acc.get(r[0]) || [0, 0, 0];
      a[0] += r[1] * g; a[1] += r[2] * g; a[2] += r[3] * g; acc.set(r[0], a);
    }
  }
  const idx = [...acc.keys()].filter(i => { const a = acc.get(i); return Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) > 1e-6; }).sort((x, y) => x - y);
  const off = [];
  let big = 0;
  for (const i of idx) { const a = acc.get(i); off.push(+a[0].toFixed(5), +a[1].toFixed(5), +a[2].toFixed(5)); big = Math.max(big, Math.hypot(a[0], a[1], a[2])); }
  const dst = path.join(DIR, key + '.json');
  try { const had = JSON.parse(fs.readFileSync(dst, 'utf8')); if (!/bake-body-sculpts\.js/.test(had.note || '')) { console.log(key + ': kept mondo\'s own file (Fantasy Mansion), not overwritten'); continue; } } catch (e) {}
  fs.writeFileSync(dst, JSON.stringify({ key, sign: '+', note: key + ': ' + S.label + '. Made by bake-body-sculpts.js from ' + JSON.stringify(S.mix) + ' (creator slider units)', idx, off }));
  console.log(key + ': ' + idx.length + ' offsets, largest ' + (big * 100).toFixed(1) + ' cm');
}
