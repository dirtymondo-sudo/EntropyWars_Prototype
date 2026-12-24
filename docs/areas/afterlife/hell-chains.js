/* HELL'S FOUR CHAINS (2026-12-24): one Meshy link hung link by link from the four posts to the Plinth, one mesh, one draw. Where they hang = districts/hell-room.js
   chains(). node docs/areas/afterlife/hell-chains.js <hell_link.glb> <out hell_chains.glb>   (needs the gltf-transform packages of optimize-assets.js)
   Also writes docs/areas/afterlife/hell-chains.json (where the model stands) and prints its height for the catalogue row `hell_chains`. */
'use strict';
const fs = require('fs'), path = require('path');
const { NodeIO } = require('@gltf-transform/core'), { ALL_EXTENSIONS } = require('@gltf-transform/extensions'), { dequantize, prune, dedup, weld, simplify } = require('@gltf-transform/functions'), { MeshoptSimplifier } = require('meshoptimizer'), THREE = require('three');
const LINK = 3.4, PITCH = 2.3, SAG = 0.13, r2 = v => Math.round(v * 100) / 100;
(async () => {
    const [inp, out] = process.argv.slice(2), L = require('./layout.json').rooms.find(r => r.key === 'hell'), hh = L.heights.map(r => r.split(',').map(v => +v / 100)), W = require('./districts/hell-room.js').chains(hh);
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(inp); await doc.transform(dequantize()); await MeshoptSimplifier.ready; await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.38, error: 0.05 }));
    const node = doc.getRoot().listNodes().find(n => n.getMesh()), prim = node.getMesh().listPrimitives()[0], M0 = new THREE.Matrix4().fromArray(node.getWorldMatrix());
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(prim.getAttribute('POSITION').getArray()), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(prim.getAttribute('NORMAL').getArray()), 3)); geo.applyMatrix4(M0); geo.computeBoundingBox();
    const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3()), k = LINK / (bb.max.y - bb.min.y); geo.translate(-c.x, -c.y, -c.z); geo.scale(k, k, k * 1.25);
    const uv = prim.getAttribute('TEXCOORD_0').getArray(), idx = prim.getIndices().getArray(), P = [], N = [], UV = [], I = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), end = new THREE.Vector3(...W.to); let n = 0;
    W.from.forEach(f => { const a = new THREE.Vector3(...f), len = a.distanceTo(end), cnt = Math.round(len * 1.045 / PITCH), at = t => { const q = a.clone().lerp(end, t); q.y -= Math.sin(Math.PI * t) * len * SAG; return q; };
        for (let i = 0; i <= cnt; i++) { const t = i / cnt, d = at(Math.min(1, t + 0.01)).sub(at(Math.max(0, t - 0.01))).normalize(), q = new THREE.Quaternion().setFromUnitVectors(up, d).multiply(new THREE.Quaternion().setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0)), m = new THREE.Matrix4().compose(at(t), q, new THREE.Vector3(1, 1, 1)), b = P.length / 3, pa = geo.attributes.position, na = geo.attributes.normal;
            for (let j = 0; j < pa.count; j++) { v.fromBufferAttribute(pa, j).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(na, j).applyQuaternion(q); N.push(v.x, v.y, v.z); UV.push(uv[j * 2], uv[j * 2 + 1]); } idx.forEach(j => I.push(b + j)); n++; } });
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; P.forEach((q, i) => { mn[i % 3] = Math.min(mn[i % 3], q); mx[i % 3] = Math.max(mx[i % 3], q); }); const o = [(mn[0] + mx[0]) / 2, mn[1], (mn[2] + mx[2]) / 2]; for (let i = 0; i < P.length; i++) P[i] -= o[i % 3];
    const buf = doc.getRoot().listBuffers()[0], acc = (t, a) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf);
    prim.setAttribute('POSITION', acc('VEC3', new Float32Array(P))).setAttribute('NORMAL', acc('VEC3', new Float32Array(N))).setAttribute('TEXCOORD_0', acc('VEC2', new Float32Array(UV))).setIndices(acc('SCALAR', new Uint32Array(I))); prim.getMaterial().setMetallicFactor(0);
    ['TANGENT', 'TEXCOORD_1', 'COLOR_0'].forEach(s => prim.setAttribute(s, null)); node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]); let pn = node.getParentNode && node.getParentNode(); if (pn) { pn.removeChild(node); doc.getRoot().listScenes()[0].addChild(node); }
    await doc.transform(prune(), dedup()); await io.write(out, doc);
    fs.writeFileSync(path.join(__dirname, 'hell-chains.json'), JSON.stringify({ x: r2(o[0]), y: r2(o[1]), z: r2(o[2]), h: r2(mx[1] - mn[1]) }) + '\n'); console.log(n + ' links, ' + I.length / 3 + ' triangles, w x h x d', mx.map((q, i) => r2(q - mn[i])).join(' x '));
})();
