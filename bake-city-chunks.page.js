// bake-city-chunks.page.js — the half of bake-city-chunks.js that runs IN THE GAME'S PAGE (injected by the tool; never loaded by the game).
(function () {
  var CK = window.__ck = window.__ck || {};
  CK.U = 73; CK.Q = 4;   // (Q: a piece's place is named in steps of 4 units, 5.5 cm: THE PIECES A SQUARE REPLACES)
  /* a small content hash of a file's bytes (the tool makes the same one of every file it serves: a texture inside a GLB is named by its file) */
  CK.hash = function (buf) {
    var u = new Uint8Array(buf), n = u.length, h = 2166136261 >>> 0, W = 16384;
    var eat = function (a, b) { for (var i = a; i < b; i++) { h ^= u[i]; h = Math.imul(h, 16777619) >>> 0; } };
    if (n <= W * 3) eat(0, n); else { eat(0, W); eat((n >> 1) - (W >> 1), (n >> 1) + (W >> 1)); eat(n - W, n); }
    return n + ':' + h.toString(16);
  };
  /* WHERE A PICTURE CAME FROM: every GLB the game parses is noted on its textures (file hash + the texture's index in it) */
  CK.hook = function () {
    if (CK.hooked || !window.THREE || !THREE.GLTFLoader) return !!CK.hooked;
    CK.hooked = true; CK.src = new WeakMap(); CK.glbs = 0;
    var P = THREE.GLTFLoader.prototype, parse = P.parse;
    P.parse = function (data, path, onLoad, onError) {
      var hh = null; try { if (data && data.byteLength) hh = CK.hash(data); } catch (e) {}
      return parse.call(this, data, path, function (g) {
        try { CK.glbs++; var A = g.parser && g.parser.associations, J = g.parser && g.parser.json;
          if (A && hh) A.forEach(function (v, k) { if (k && k.isTexture && v && v.textures != null && k.source && !CK.src.has(k.source)) { var td = (J.textures || [])[v.textures] || {}, ii = td.source; if (td.extensions) for (var e in td.extensions) if (td.extensions[e] && td.extensions[e].source != null) ii = td.extensions[e].source; CK.src.set(k.source, { glb: hh, tex: v.textures, img: ii }); } });
        } catch (e) { console.log('[CHUNK] hook failed ' + e.message); }
        onLoad(g);
      }, onError);
    };
    return true;
  };
})();

/* ══ THE CAPTURE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
   The settled room is read AS THE RENDERER DRAWS IT (the merge's batches and stand-ins, the instance pass's copies, the loose
   pieces), never rebuilt: what a square's chunk holds is what the game draws there today, by construction. */
(function () {
  var CK = window.__ck, U = CK.U;
  var BOOK = /^_ew_(addHookR|bvhRaycast|sphRaycast|shadowFlagged|occSkip|mwSum|mwN|mwT|mwStale|seatG|seatT|ckRec|ckFar|ckOut|ckN|ckAt|ckSph|ckAdd|ckDirty|ckSmall|bv|bp|bRec|bAnc|lodRoot|lodL|lodCull|instSeen|instK|instSrc|instHidden|hqBatch|bSingle|hqInst|sh[A-Z]\w*|fz\w*|bun\w*|mm|pcNo|chunk|sCell|pChunk|dChunk|instCell|imSph|mcKeep|mc\w*|hqProp|trunkR|onTrunk)$/;
  var LIVE = /^_ew_(mover|bunOut|animal|hqCar|hqSignal|pd|hqDoor|cover|flora|facingSprite|text|hqMarker|fieldPick|botInst|kick)$/;
  var _v = null, _m = null, _m2 = null, _n3 = null;
  CK.env = function () {
    var sc = ThreeRenderer.hq.dev.hqScene(), part = null, roots = [];
    sc.children.forEach(function (c) { if (/^hq_part/.test(c.name)) { part = c; roots.push(c); } else if (c.name === 'hq_instances' || c.name === 'hq_edge') roots.push(c); });
    part.updateWorldMatrix(true, false);
    return { sc: sc, part: part, roots: roots, inv: new THREE.Matrix4().copy(part.matrixWorld).invert() };
  };
  /* THE STILL TEST: every candidate's place is noted; a piece found elsewhere at the bake moves, so it stays the game's own live object */
  CK.snap = function () {
    var E = CK.env(), S = CK.still = new WeakMap(), n = 0;
    E.roots.forEach(function (r) { r.traverse(function (o) { if (o.isMesh || o.isSprite) { o.updateWorldMatrix(true, false); S.set(o, Float32Array.from(o.matrixWorld.elements)); n++; } }); });
    CK.snapAt = performance.now(); return n;
  };
  function moved(o) { var a = CK.still && CK.still.get(o); if (!a) return false; var e = o.matrixWorld.elements; for (var i = 0; i < 16; i++) if (Math.abs(e[i] - a[i]) > 1e-3 * (1 + Math.abs(a[i]))) return true; return false; }
  function flagsOf(o) { var f = {}; for (var k in o) if (k.indexOf('_ew_') === 0 && !BOOK.test(k)) { var v = o[k]; if (v === null || v === undefined || v === false) continue; f[k] = (typeof v === 'object' || typeof v === 'function') ? '@' : v; } return f; }
  /* every piece the renderer draws, with what its ancestors say about it: { o, far (metres: hidden beyond), live (why it is not baked), path } */
  CK.collect = function () {
    var E = CK.env(), items = [], live = [], lights = [], recs = new Map();
    var walk = function (o, far, why, path) {
      if (o._ew_bRec) { if (o._ew_bRec.mesh && !recs.has(o._ew_bRec.mesh)) recs.set(o._ew_bRec.mesh, o._ew_bRec); return; }   // a merged piece: its batch draws it (the record is kept: THE PIECES A SQUARE REPLACES)
      if (o.visible === false && !o._ew_ckOut) return;          // hidden by the game (a chunk's distance cull is not "hidden")
      if (o._ew_ckFar > 0 && o._ew_ckFar < far) far = o._ew_ckFar;
      if (!why) { if (/^hq_hq-/.test(o.name)) why = 'person'; else for (var k in o) if (o[k] && LIVE.test(k)) { why = k.slice(4); break; } }
      var p2 = path.length < 6 ? path.concat([o.name || o.type]) : path;
      if (o.isLight) lights.push(o);
      if (o.isMesh || o.isSprite || o.isPoints || o.isLine) {
        var w = why || (o.isSkinnedMesh ? 'bones' : (o.isPoints || o.isLine) ? 'points' : (o.morphTargetInfluences && o.morphTargetInfluences.length) ? 'morph' : o.isBatchedMesh ? 'batched' : null);
        if (!w && o.material && !Array.isArray(o.material) && (o.material.isShaderMaterial || o.material.isRawShaderMaterial)) w = 'own shader';
        if (!w && o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender && !o._ew_hqBatch) w = 'draw hook';
        o.updateWorldMatrix(true, false);
        if (!w && moved(o)) w = 'moves';
        (w ? live : items).push({ o: o, far: far / U, why: w, path: p2.slice(1).join('/') });
      }
      var ch = o.children; for (var i = 0; i < ch.length; i++) walk(ch[i], far, why, p2);
    };
    E.roots.forEach(function (r) { walk(r, Infinity, null, []); });
    return { E: E, items: items, live: live, lights: lights, recs: recs };
  };

  /* ── THE LOOK'S RECIPE: everything a material is, as data ── */
  var ids = new WeakMap(), idN = 0; function idOf(x) { var i = ids.get(x); if (!i) { i = ++idN; ids.set(x, i); } return i; }
  CK.newBook = function () { return { src: [], srcBy: new Map(), tex: [], texBy: new Map(), looks: [], lookBy: new Map(), lookOf: new WeakMap(), canv: [], data: [], unknown: 0 }; };
  function srcOf(B, t) {
    var S = t.source || t.image, hit = B.srcBy.get(S); if (hit != null) return hit;
    var im = t.image, d = { w: im ? (im.width || im.videoWidth || 0) : 0, h: im ? (im.height || 0) : 0 }, g = CK.src && CK.src.get(S);
    if (t.name) d.name = String(t.name).slice(0, 120);
    if (t.isCompressedTexture) { d.gpu = t.format; d.mips = t.mipmaps ? t.mipmaps.length : 0; }
    if (t.isDataArrayTexture || t.isData3DTexture) { d.kind = 'stack'; d.depth = im.depth; }
    else if (t._ew_src) { d.kind = 'url'; d.url = String(t._ew_src); }
    else if (g) { d.kind = 'glb'; d.glb = g.glb; d.gt = g.tex; d.gi = g.img; }
    else if (im && (im.tagName === 'CANVAS' || (typeof OffscreenCanvas !== 'undefined' && im instanceof OffscreenCanvas))) { d.kind = 'canvas'; d.canvas = B.canv.length; B.canv.push(im); }
    else if (im && im.tagName === 'IMG' && im.src) { d.kind = 'url'; d.url = im.src; }
    else if (t.isDataTexture && im && im.data) { d.kind = 'data'; d.data = B.data.length; d.format = t.format; d.type = t.type; B.data.push(im.data); }
    else { d.kind = 'unknown'; d.ctor = im && im.constructor ? im.constructor.name : 'none'; B.unknown++; }
    var i = B.src.length; B.src.push(d); B.srcBy.set(S, i); if (!B.live) B.live = []; B.live[i] = t; return i;
  }
  function texOf(B, t) {
    var d = { s: srcOf(B, t), rp: [t.repeat.x, t.repeat.y], of: [t.offset.x, t.offset.y], ce: [t.center.x, t.center.y], ro: t.rotation, ws: t.wrapS, wt: t.wrapT, mg: t.magFilter, mn: t.minFilter, an: t.anisotropy, cs: t.colorSpace, fy: t.flipY, gm: t.generateMipmaps, pm: t.premultiplyAlpha, ch: t.channel, mu: t.matrixAutoUpdate, mp: t.mapping };
    if (!t.matrixAutoUpdate) d.mx = Array.from(t.matrix.elements);
    var k = JSON.stringify(d), i = B.texBy.get(k); if (i == null) { i = B.tex.length; B.tex.push(d); B.texBy.set(k, i); } return i;
  }
  function val(B, v, depth) {
    if (v === null || v === undefined) return null;
    var ty = typeof v; if (ty === 'number' || ty === 'string' || ty === 'boolean') return v;
    if (ty === 'function') return { $fn: idOf(v), name: v.name || '' };
    if (v.isTexture) return { $tex: texOf(B, v) };
    if (v.isColor) return { $color: [v.r, v.g, v.b] };
    if (v.isVector2) return { $v2: [v.x, v.y] }; if (v.isVector3) return { $v3: [v.x, v.y, v.z] }; if (v.isVector4) return { $v4: [v.x, v.y, v.z, v.w] };
    if (v.isMatrix3 || v.isMatrix4) return { $m: Array.from(v.elements) };
    if (v.isPlane) return { $plane: [v.normal.x, v.normal.y, v.normal.z, v.constant] };
    if (ArrayBuffer.isView(v)) return { $arr: Array.from(v.length > 64 ? v.subarray(0, 64) : v), n: v.length };
    if (depth > 3) return { $deep: 1 };
    if (Array.isArray(v)) return v.map(function (x) { return val(B, x, depth + 1); });
    if (v.isObject3D || v.isMaterial || v.isBufferGeometry || v.isNode) return { $obj: v.type || 'object', id: idOf(v) };
    if (v.value !== undefined && Object.keys(v).length <= 3) return { $uniform: val(B, v.value, depth + 1) };   // a shared uniform (its value at the bake)
    var o = {}; for (var k in v) o[k] = val(B, v[k], depth + 1); return o;
  }
  var SKIP = { uuid: 1, id: 1, version: 1, ewNodeKey: 1, _listeners: 1, userData: 1, onBeforeCompile: 1, _ewNode: 1, type: 1, name: 1 };
  CK.lookOf = function (B, m) {
    var hit = B.lookOf.get(m); if (hit != null) return hit;
    var R = { type: m.type, p: {}, ew: {} };
    for (var k in m) { if (SKIP[k] || k.indexOf('_ew_bun') === 0) continue; var v = m[k]; if (typeof v === 'function') continue; if (k.charAt(0) === '_' && k.indexOf('_ew') !== 0) { if (k === '_alphaTest') R.p.alphaTest = v; continue; }
      (k.indexOf('_ew') === 0 ? R.ew : R.p)[k] = val(B, v, 0); }
    if (m._ewNode) R.node = val(B, m._ewNode, 0);
    /* the shader's dress: the layers hung on the look, then the hook under them (named by what the game's own dresser tests) */
    var h = m.onBeforeCompile, L = []; while (h && h._ew_layer) { L.push(val(B, h._ew_layer, 0)); h = h._ew_base; }
    if (L.length) R.layers = L;
    if (h && h !== THREE.Material.prototype.onBeforeCompile) R.hook = { id: idOf(h), name: h.name || '' };
    if (m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) { try { R.progKey = String(m.customProgramCacheKey()); } catch (e) {} }
    if (m.userData && Object.keys(m.userData).length) R.userData = val(B, m.userData, 0);
    var key = JSON.stringify(R), i = B.lookBy.get(key);
    if (i == null) { i = B.looks.length; if (m.name) R.name = m.name; B.looks.push(R); B.lookBy.set(key, i); if (!B.liveLook) B.liveLook = []; B.liveLook[i] = m; }
    B.lookOf.set(m, i); return i;
  };
})();

/* ══ THE SQUARE'S BAKE: the pieces of one square, merged per look, the copies in tables ═══════════════════════════════════════ */
(function () {
  var CK = window.__ck, U = CK.U;
  function plainAttr(a) {
    if (!a.isInterleavedBufferAttribute) return a.array.length === a.count * a.itemSize ? a.array : a.array.subarray(0, a.count * a.itemSize);
    var s = a.data.array, st = a.data.stride, of = a.offset, sz = a.itemSize, out = new s.constructor(a.count * sz);
    for (var i = 0; i < a.count; i++) for (var c = 0; c < sz; c++) out[i * sz + c] = s[i * st + of + c];
    return out;
  }
  function sigOf(g) { return Object.keys(g.attributes).sort().map(function (n) { var a = g.attributes[n], A = a.isInterleavedBufferAttribute ? a.data.array : a.array; return n + ':' + a.itemSize + ':' + ((n === 'position' || n === 'normal' || n === 'tangent') ? 'Float32Array' : A.constructor.name) + ':' + ((n === 'position' || n === 'normal' || n === 'tangent') ? false : !!a.normalized); }).join(','); }
  /* one piece's geometry (a group of it, or all), in the square's frame when M is given: compacted to the points it uses */
  function readGeo(g, M, start, count) {
    var pos = g.attributes.position, ix = g.index, total = ix ? ix.count : pos.count;
    var dr = g.drawRange || { start: 0, count: Infinity }, s0 = Math.max(start || 0, dr.start), s1 = Math.min(total, (count != null ? (start || 0) + count : total), dr.count === Infinity ? total : dr.start + dr.count);
    s1 = s0 + Math.floor(Math.max(0, s1 - s0) / 3) * 3; var nI = s1 - s0; if (nI <= 0) return null;
    var map = new Int32Array(pos.count).fill(-1), used = [], idx = new Uint32Array(nI), ia = ix ? ix.array : null;
    for (var i = 0; i < nI; i++) { var v = ia ? ia[s0 + i] : s0 + i, r = map[v]; if (r < 0) { r = map[v] = used.length; used.push(v); } idx[i] = r; }
    var n = used.length, out = { n: n, idx: idx, attrs: {} }, det = M ? M.determinant() : 1;
    if (det < 0) for (var t = 0; t < nI; t += 3) { var sw = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = sw; }
    var e = M ? M.elements : null, nm = M ? new THREE.Matrix3().getNormalMatrix(M).elements : null;
    for (var name in g.attributes) {
      var a = g.attributes[name], sz = a.itemSize, k, u, x, y, z;
      if (name === 'position' || name === 'normal' || name === 'tangent') {
        var f = new Float32Array(n * sz);
        for (k = 0; k < n; k++) { u = used[k]; x = a.getX(u); y = a.getY(u); z = a.getZ(u);
          if (e && name === 'position') { f[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; f[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; f[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
          else if (e && name === 'normal') { var a0 = nm[0] * x + nm[3] * y + nm[6] * z, a1 = nm[1] * x + nm[4] * y + nm[7] * z, a2 = nm[2] * x + nm[5] * y + nm[8] * z, l = Math.hypot(a0, a1, a2) || 1; f[k * 3] = a0 / l; f[k * 3 + 1] = a1 / l; f[k * 3 + 2] = a2 / l; }
          else if (e && name === 'tangent') { var b0 = e[0] * x + e[4] * y + e[8] * z, b1 = e[1] * x + e[5] * y + e[9] * z, b2 = e[2] * x + e[6] * y + e[10] * z, l2 = Math.hypot(b0, b1, b2) || 1; f[k * sz] = b0 / l2; f[k * sz + 1] = b1 / l2; f[k * sz + 2] = b2 / l2; if (sz > 3) f[k * sz + 3] = a.getW(u); }
          else { f[k * sz] = x; f[k * sz + 1] = y; f[k * sz + 2] = z; if (sz > 3) f[k * sz + 3] = a.getW(u); } }
        out.attrs[name] = { arr: f, size: sz, norm: false };
      } else {
        var src = plainAttr(a), o2 = new src.constructor(n * sz);
        for (k = 0; k < n; k++) { u = used[k] * sz; for (var c = 0; c < sz; c++) o2[k * sz + c] = src[u + c]; }
        out.attrs[name] = { arr: o2, size: sz, norm: !!a.normalized };
      }
    }
    return out;
  }
  function objSig(o) { var f = {}; for (var k in o) if (k.indexOf('_ew_') === 0) { var v = o[k]; if (v === null || v === undefined || v === false || typeof v === 'object' || typeof v === 'function') continue; if (/^_ew_(addHookR|bvhRaycast|sphRaycast|shadowFlagged|occSkip|mwSum|mwN|mwT|mwStale|seatG|seatT|ckRec|bv|bp|lodL|lodCull|instSeen|instK|hqBatch|bSingle|hqInst|sh[A-Z]\w*|fz\w*|bun\w*|imSph|mc\w*|hqPart|contact)$/.test(k)) continue; f[k] = v; }
    return { cs: !!o.castShadow, rs: !!o.receiveShadow, ro: o.renderOrder || 0, ly: (o.layers.mask | (o._ew_lodCull ? 1 : 0)), fc: o.frustumCulled !== false, f: f }; }
  function worldSafe(L) { if (L.node && L.node.k === 'terrain') return true; if (L.node || L.layers) return false; return !L.hook || L.hook.name === '_hqAoHook'; }
  function sorted(m) { return !!(m.transparent && !(m.opacity >= 1 && m.alphaTest > 0 && m.depthWrite !== false) && !(m.blending === THREE.AdditiveBlending && m.depthWrite === false)); }

  /* bake one square. o: { cx, cz, cellM (96), far: false | true (the far version: only what the game still draws from farM, at each model's own lowest level), farM (150) } */
  CK.bake = function (o) {
    /* a page that ran the proof is never baked from: the proof's own switching (pieces out, pieces back) makes the game mark them as
       CHANGERS (`_ew_bunOut`), and a changer is left to the live list. Bake first, prove after (the tool's own order). */
    if (CK.proofRan) throw new Error('this page ran the proof: bake from a fresh page (bake first, prove after)');
    var t0 = performance.now(), C = CK.collect(), E = C.E, B = CK.newBook(), CM = (o.cellM || 96) * U, cx = o.cx, cz = o.cz, far = !!o.far, farM = o.farM || 150;
    var org = new THREE.Vector3(cx * CM, 0, cz * CM), toCell = new THREE.Matrix4().makeTranslation(-org.x, 0, -org.z).multiply(E.inv);
    var v = new THREE.Vector3(), M = new THREE.Matrix4(), acc = new Map(), inst = new Map(), sprites = [], taken = [], stats = { pieces: 0, copies: 0, tris: 0, liveIn: 0, skippedFar: 0, lodUsed: 0 };
    var inCell = function (wx, wz) { return Math.floor(wx / CM) === cx && Math.floor(wz / CM) === cz; };
    var centre = function (g, mw) { if (!g.boundingSphere) g.computeBoundingSphere(); return v.copy(g.boundingSphere.center).applyMatrix4(mw).applyMatrix4(E.inv); };
    var geoFor = function (g) { var b = g._ew_lodBase || g; if (far && b._ew_lods && b._ew_lods.length) { stats.lodUsed++; return b._ew_lods[b._ew_lods.length - 1] || b; } return b; };
    C.items.forEach(function (it) {
      var ob = it.o, g = ob.geometry;
      if (ob.isSprite) { ob.getWorldPosition(v).applyMatrix4(E.inv); if (!inCell(v.x, v.z)) return; if (far && it.far < farM) { stats.skippedFar++; return; } var sc = new THREE.Vector3(); ob.getWorldScale(sc);
        sprites.push({ look: CK.lookOf(B, ob.material), far: isFinite(it.far) && it.far < 1e6 ? it.far : null, p: [v.x - org.x, v.y, v.z - org.z], s: [sc.x, sc.y], c: [ob.center.x, ob.center.y], obj: objSig(ob), path: it.path }); taken.push(ob); return; }
      if (!g || !g.attributes || !g.attributes.position) return;
      var gg = geoFor(g), os = objSig(ob), farK = isFinite(it.far) && it.far < 1e6 ? Math.round(it.far) : null;
      if (ob.isInstancedMesh) {
        var im = ob.instanceMatrix.array, n = ob.count, any = false, mat = Array.isArray(ob.material) ? ob.material : [ob.material];
        if (!gg.boundingSphere) gg.computeBoundingSphere(); var bc = gg.boundingSphere.center, pm = new THREE.Matrix4().multiplyMatrices(E.inv, ob.matrixWorld), keep = [];
        for (var i = 0; i < n; i++) { M.fromArray(im, i * 16).premultiply(pm); v.copy(bc).applyMatrix4(M); if (inCell(v.x, v.z)) keep.push(i); }
        if (!keep.length) return;
        if (far && it.far < farM) { stats.skippedFar += keep.length; return; }
        var groups = (mat.length > 1 && gg.groups && gg.groups.length) ? gg.groups : [{ start: 0, count: Infinity, materialIndex: 0 }];
        groups.forEach(function (gr) { var m = mat[gr.materialIndex || 0]; if (!m || m.visible === false) return;
          var key = 'I|' + gg.uuid + '|' + gr.start + '|' + CK.lookOf(B, m) + '|' + JSON.stringify(os) + '|' + farK, R = inst.get(key);
          if (!R) { R = { look: CK.lookOf(B, m), obj: os, far: farK, geo: readGeo(gg, null, gr.start, gr.count === Infinity ? null : gr.count), mats: [], cols: [], hasCol: false, path: it.path, name: ob.name || (gg.name || '') }; if (!R.geo) return; inst.set(key, R); }
          for (var q = 0; q < keep.length; q++) { M.fromArray(im, keep[q] * 16).premultiply(pm); var e = M.elements; e[12] -= org.x; e[14] -= org.z; for (var z = 0; z < 16; z++) R.mats.push(e[z]);
            if (ob.instanceColor) { R.hasCol = true; var ca = ob.instanceColor.array; R.cols.push(ca[keep[q] * 3], ca[keep[q] * 3 + 1], ca[keep[q] * 3 + 2]); } else R.cols.push(1, 1, 1); }
        });
        stats.copies += keep.length; taken.push({ im: ob, keep: keep }); return;
      }
      centre(g._ew_lodBase || g, ob.matrixWorld); if (!inCell(v.x, v.z)) return;
      if (far && it.far < farM) { stats.skippedFar++; return; }
      M.multiplyMatrices(toCell, ob.matrixWorld);
      var mats = Array.isArray(ob.material) ? ob.material : [ob.material];
      /* A LOOK THAT READS THE PIECE'S OWN SPACE (a sway by the model's own height, any patched shader but the room's AO and the ground's, which read the world):
         the piece is never laid into the square's frame. It stays its own geometry + its place, a row in a table of copies. The game's merge has the same rule. */
      var own = mats.some(function (m) { return m && !worldSafe(B.looks[CK.lookOf(B, m)]); });
      if (own) {
        var grs0 = (Array.isArray(ob.material) && gg.groups && gg.groups.length) ? gg.groups : [{ start: 0, count: Infinity, materialIndex: 0 }], did0 = false;
        grs0.forEach(function (gr) { var m = mats[gr.materialIndex || 0]; if (!m || m.visible === false) return;
          var key = 'I|' + gg.uuid + '|' + gr.start + '|' + CK.lookOf(B, m) + '|' + JSON.stringify(os) + '|' + farK, R = inst.get(key);
          if (!R) { R = { look: CK.lookOf(B, m), obj: os, far: farK, geo: readGeo(gg, null, gr.start, gr.count === Infinity ? null : gr.count), mats: [], cols: [], hasCol: false, path: it.path, name: ob.name || (gg.name || '') }; if (!R.geo) return; inst.set(key, R); }
          for (var z = 0; z < 16; z++) R.mats.push(M.elements[z]); R.cols.push(1, 1, 1); did0 = true; });
        if (did0) { stats.pieces++; stats.own = (stats.own || 0) + 1; taken.push(ob); }
        return;
      }
      var grs = (Array.isArray(ob.material) && gg.groups && gg.groups.length) ? gg.groups : [{ start: 0, count: null, materialIndex: 0 }], sg = sigOf(gg), did = false;
      grs.forEach(function (gr) { var m = mats[gr.materialIndex || 0]; if (!m || m.visible === false) return;
        var rd = readGeo(gg, M, gr.start, gr.count); if (!rd) return; did = true;
        var lk = CK.lookOf(B, m), key = 'M|' + lk + '|' + JSON.stringify(os) + '|' + sg + '|' + farK + (sorted(m) ? '|own' + taken.length + '.' + gr.start : ''), A = acc.get(key);
        if (!A) { A = { look: lk, obj: os, far: farK, sorted: sorted(m), parts: [], n: 0, nI: 0, pieces: 0, path: it.path, batch: 0 }; acc.set(key, A); }
        A.parts.push(rd); A.n += rd.n; A.nI += rd.idx.length; A.pieces++; if (ob._ew_hqBatch) A.batch++; });
      if (did) { stats.pieces++; taken.push(ob); }
    });
    /* the lists → one binary + its table */
    var bufs = [], size = 0, put = function (arr) { var pad = (4 - (size % 4)) % 4; if (pad) { bufs.push(new Uint8Array(pad)); size += pad; } var at = size; bufs.push(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)); size += arr.byteLength; return { at: at, bytes: arr.byteLength, ctor: arr.constructor.name }; };
    var boxOf = function (p) { var mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (var i = 0; i < p.length; i += 3) for (var c = 0; c < 3; c++) { var q = p[i + c]; if (q < mn[c]) mn[c] = q; if (q > mx[c]) mx[c] = q; } return [mn, mx]; };
    var packGeo = function (parts, n, nI) {
      var G = { n: n, attrs: {} }, names = Object.keys(parts[0].attrs);
      names.forEach(function (nmk) { var a0 = parts[0].attrs[nmk], out = new a0.arr.constructor(n * a0.size), at = 0; parts.forEach(function (p) { out.set(p.attrs[nmk].arr, at); at += p.attrs[nmk].arr.length; }); G.attrs[nmk] = Object.assign(put(out), { size: a0.size, norm: a0.norm }); if (nmk === 'position') G.box = boxOf(out); });
      var ix = n > 65535 ? new Uint32Array(nI) : new Uint16Array(nI), io = 0, vo = 0; parts.forEach(function (p) { for (var i = 0; i < p.idx.length; i++) ix[io++] = p.idx[i] + vo; vo += p.n; });
      G.index = Object.assign(put(ix), { count: nI }); return G;
    };
    var prims = [], insts = [];
    acc.forEach(function (A) { var G = packGeo(A.parts, A.n, A.nI); stats.tris += A.nI / 3; prims.push({ look: A.look, obj: A.obj, far: A.far, sorted: A.sorted || undefined, pieces: A.pieces, batches: A.batch, path: A.path, geo: G }); });
    inst.forEach(function (R) { var G = packGeo([R.geo], R.geo.n, R.geo.idx.length), cnt = R.mats.length / 16; stats.tris += cnt * R.geo.idx.length / 3;
      var rec = { look: R.look, obj: R.obj, far: R.far, count: cnt, name: R.name, path: R.path, geo: G, matrix: put(new Float32Array(R.mats)) }; if (R.hasCol) rec.color = put(new Float32Array(R.cols)); insts.push(rec); });
    var lights = []; C.lights.forEach(function (L) { L.getWorldPosition(v).applyMatrix4(E.inv); if (!inCell(v.x, v.z) || L.isAmbientLight || L.isHemisphereLight || L.isDirectionalLight) return; lights.push({ type: L.type, c: L.color.getHex(), i: L.intensity, d: L.distance, k: L.decay, a: L.angle, pn: L.penumbra, on: L.visible !== false, p: [v.x - org.x, v.y, v.z - org.z], cast: !!L.castShadow, name: L.name || '' }); });
    var live = []; C.live.forEach(function (it) { var ob = it.o; if (ob.isInstancedMesh) { v.setFromMatrixPosition(ob.matrixWorld).applyMatrix4(E.inv); } else if (ob.geometry && ob.geometry.attributes && ob.geometry.attributes.position) centre(ob.geometry, ob.matrixWorld); else ob.getWorldPosition(v).applyMatrix4(E.inv); if (!inCell(v.x, v.z)) return; stats.liveIn++; if (live.length < 4000) live.push({ why: it.why, path: it.path, p: [Math.round(v.x / U * 10) / 10, Math.round(v.y / U * 10) / 10, Math.round(v.z / U * 10) / 10] }); });
    /* THE WALK DATA (a first cut, for the loader half to shape): what stops a walker in the square, and the ground's height every 1.75 m */
    var walk = null, D = ThreeRenderer.hq.dev;
    if (!far && o.walk !== false) { try {
      var cmM = o.cellM || 96, x0 = cx * cmM, z0 = cz * cmM, step = 1.75, nG = Math.round(cmM / step) + 1, gy = new Float32Array(nG * nG);
      for (var gj = 0; gj < nG; gj++) for (var gi = 0; gi < nG; gi++) { var w = D.why(x0 + gi * step, z0 + gj * step, null); gy[gj * nG + gi] = (w && typeof w.ground === 'number' && isFinite(w.ground)) ? w.ground : NaN; }
      var bl = D.blockersNear(x0 + cmM / 2, z0 + cmM / 2, cmM).filter(function (b) { return Math.floor(b.x / cmM) === cx && Math.floor(b.z / cmM) === cz; });
      walk = { step: step, n: nG, ground: put(gy), blockers: bl };
    } catch (eW) { walk = { error: String(eW && eW.message) }; } }
    /* THE PIECES A SQUARE REPLACES (the loader half's list): every piece the game BUILDS that this square's file draws in its place, by where it
       stands (the centre of its shape in the room's frame, in steps of CK.Q units) and its point count; a merged mesh is listed as the pieces it was
       merged from, a table of the instance pass as the props it copies. And, per look, a piece that WEARS it (a witness): the loader takes the look
       from that piece itself, never from a recipe. kind 0 = the piece's own look, 1 = the game's one-paint copy of it (_hqBatchVcMat). */
    var takenT = null;
    {   // (the far version lists its own too: a look that differs from the near file's, a glow whose strength moves, finds its piece by the same place)
      var keys = [], eOf = new Map(), wit = {}, tk = { noRec: 0, partial: 0, noWit: 0 }, Q = CK.Q;
      var add = function (o2) { var i2 = eOf.get(o2); if (i2 != null) return i2; var nv = -1; o2.updateWorldMatrix(true, false);
        if (o2.isSprite) o2.getWorldPosition(v).applyMatrix4(E.inv);
        else { var g2 = o2.geometry._ew_lodBase || o2.geometry; if (!g2.boundingSphere) g2.computeBoundingSphere(); v.copy(g2.boundingSphere.center).applyMatrix4(o2.matrixWorld).applyMatrix4(E.inv); nv = g2.attributes.position.count; if (o2.isInstancedMesh) nv = -(2 + nv); }
        i2 = keys.length / 4; keys.push(Math.round(v.x / Q), Math.round(v.y / Q), Math.round(v.z / Q), nv); eOf.set(o2, i2); return i2; };
      var see = function (m, e2, mi, kind) { var lk = B.lookOf.get(m); if (lk == null) return; var W = wit[lk] || (wit[lk] = []); if (W.length < 6) W.push([e2, mi, kind]); };
      taken.forEach(function (t) {
        var ob = t.im || t, ms = Array.isArray(ob.material) ? ob.material : [ob.material];
        if (t.im && ob._ew_hqInst) {   // the instance pass's table: the props it copies
          var rc = ob._ew_ckRec; if (!rc || !rc.copies) { tk.noRec++; return; }
          var first = -1; t.keep.forEach(function (ix) { var c2 = rc.copies[ix]; if (!c2 || !c2.geometry) return; var e3 = add(c2); if (first < 0) first = e3; });
          if (first >= 0) ms.forEach(function (m, mi) { if (m) see(m, first, mi, 0); });
        } else if (ob._ew_hqBatch) {   // a merged mesh: the pieces it was merged from
          var rb = C.recs.get(ob); if (!rb || !rb.cs || !rb.cs.length) { tk.noRec++; return; }
          var es = rb.cs.map(function (c3) { return add(c3.o); });
          ms.forEach(function (m, mi) { if (!m) return; var hit = -1; for (var q2 = 0; q2 < rb.cs.length && hit < 0; q2++) { var cm = rb.cs[q2].m; if (Array.isArray(cm) ? cm[mi] === m : cm === m) hit = q2; }
            if (hit >= 0) see(m, es[hit], mi, 0); else if (m._ew_onePaint && !Array.isArray(rb.cs[0].m)) see(m, es[0], 0, 1); });
        } else { if (t.im && t.keep.length < ob.count) tk.partial++; var e4 = add(ob); ms.forEach(function (m, mi) { if (m) see(m, e4, mi, 0); }); }
      });
      var used = {}; acc.forEach(function (A) { used[A.look] = 1; }); inst.forEach(function (R) { used[R.look] = 1; }); sprites.forEach(function (s2) { used[s2.look] = 1; });
      for (var ul in used) if (!wit[ul]) tk.noWit++;
      takenT = { n: keys.length / 4, q: Q, keys: put(new Int32Array(keys)), wit: wit, stats: tk }; stats.taken = takenT.n; stats.noWit = tk.noWit; stats.noRec = tk.noRec;
    }
    var bin = new Uint8Array(size), at = 0; bufs.forEach(function (b) { bin.set(b, at); at += b.length; });
    stats.ms = Math.round(performance.now() - t0); stats.prims = prims.length; stats.insts = insts.length; stats.sprites = sprites.length; stats.looks = B.looks.length; stats.pictures = B.src.length; stats.unknownPictures = B.unknown; stats.bytes = size;
    var meta = { v: 1, room: ThreeRenderer.hq.room(), cell: [cx, cz], cellM: o.cellM || 96, units: U, far: far, farM: far ? farM : undefined, origin: [org.x, 0, org.z], prims: prims, insts: insts, sprites: sprites, lights: lights, live: live, walk: walk, taken: takenT, looks: B.looks, tex: B.tex, src: B.src, stats: stats };
    CK.last = { meta: meta, bin: bin, book: B, taken: taken, far: far };
    return stats;
  };
  /* every square something stands in (by the same rule the bake files a piece) */
  CK.cells = function (cellM) {
    var C = CK.collect(), E = C.E, CM = (cellM || 96) * U, v = new THREE.Vector3(), M = new THREE.Matrix4(), S = {};
    C.items.forEach(function (it) { var ob = it.o, g = ob.geometry; if (ob.isSprite) { ob.getWorldPosition(v).applyMatrix4(E.inv); S[Math.floor(v.x / CM) + ',' + Math.floor(v.z / CM)] = 1; return; } if (!g || !g.attributes || !g.attributes.position) return; g = g._ew_lodBase || g; if (!g.boundingSphere) g.computeBoundingSphere();
      if (ob.isInstancedMesh) { var pm = new THREE.Matrix4().multiplyMatrices(E.inv, ob.matrixWorld), im = ob.instanceMatrix.array; for (var i = 0; i < ob.count; i++) { M.fromArray(im, i * 16).premultiply(pm); v.copy(g.boundingSphere.center).applyMatrix4(M); S[Math.floor(v.x / CM) + ',' + Math.floor(v.z / CM)] = 1; } }
      else { v.copy(g.boundingSphere.center).applyMatrix4(ob.matrixWorld).applyMatrix4(E.inv); S[Math.floor(v.x / CM) + ',' + Math.floor(v.z / CM)] = 1; } });
    return Object.keys(S).map(function (k) { return k.split(',').map(Number); }).filter(function (c) { return isFinite(c[0]) && isFinite(c[1]); }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  };
  /* hand the last bake to the tool: the table, the binary (in slices), the code-painted pictures as PNGs, the data pictures raw */
  CK.send = async function (tag) {
    var L = CK.last, B = L.book, b64 = function (u8) { var s = '', n = u8.length; for (var i = 0; i < n; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, Math.min(n, i + 32768))); return btoa(s); };
    for (var i = 0; i < B.canv.length; i++) { var c = B.canv[i], url; try { url = c.toDataURL ? c.toDataURL('image/png') : null; if (!url && c.convertToBlob) { var bl = await c.convertToBlob({ type: 'image/png' }); url = await new Promise(function (r) { var fr = new FileReader(); fr.onload = function () { r(fr.result); }; fr.readAsDataURL(bl); }); } } catch (e) { url = null; }
      if (url) await window.__ckFile(tag, 'canvas', i, url.slice(url.indexOf(',') + 1)); }
    for (var d = 0; d < B.data.length; d++) { var a = B.data[d]; await window.__ckFile(tag, 'data', d, b64(new Uint8Array(a.buffer, a.byteOffset, a.byteLength))); }
    var SL = 6 * 1024 * 1024; for (var o = 0, k = 0; o < L.bin.length; o += SL, k++) await window.__ckFile(tag, 'bin', k, b64(L.bin.subarray(o, Math.min(L.bin.length, o + SL))));
    await window.__ckFile(tag, 'meta', 0, btoa(unescape(encodeURIComponent(JSON.stringify(L.meta)))));
    return { canvases: B.canv.length, data: B.data.length, bytes: L.bin.length };
  };
})();

/* ══ THE PROOF'S READER (not the game's loader: that is the other half) ══════════════════════════════════════════════════════════
   Reads a chunk FILE back and stands it in the live room in place of the pieces it was baked from, so one picture of the
   live city and one of the chunk can be laid side by side. Every look is made NEW from its recipe; what a recipe can only
   NAME (the shader hook, a shared uniform) is taken from the game by that name, as the real loader will, and counted. */
(function () {
  var CK = window.__ck, U = CK.U;
  var ARR = { 5126: Float32Array, 5121: Uint8Array, 5120: Int8Array, 5123: Uint16Array, 5122: Int16Array, 5125: Uint32Array }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT3: 9, MAT4: 16 };
  CK.books = CK.books || {}; CK.ids = CK.ids || {}; CK.chunks = CK.chunks || {};
  CK.keep = function (tag) { CK.books[tag] = { book: CK.last.book, taken: CK.last.taken }; return true; };
  CK.readGlb = async function (url) {
    var buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = new Uint8Array(buf, 20 + jl + 8, dv.getUint32(20 + jl, true));
    await MeshoptDecoder.ready;
    var views = json.bufferViews.map(function (v) { var x = v.extensions && v.extensions.EXT_meshopt_compression; if (!x) return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); var out = new Uint8Array(x.count * x.byteStride); MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength), x.mode, x.filter); return out; });
    var acc = function (i) { var a = json.accessors[i], C = ARR[a.componentType], n = a.count * NC[a.type], v = views[a.bufferView], off = (a.byteOffset || 0); var copy = new Uint8Array(n * C.BYTES_PER_ELEMENT); copy.set(v.subarray(off, off + copy.length)); return { arr: new C(copy.buffer), size: NC[a.type], norm: !!a.normalized }; };
    return { json: json, acc: acc, bytes: buf.byteLength };
  };
  function unval(v, live, C) {
    if (v === null || typeof v !== 'object') return v;
    if (v.$color) return new THREE.Color().setRGB(v.$color[0], v.$color[1], v.$color[2]);
    if (v.$v2) return new THREE.Vector2(v.$v2[0], v.$v2[1]); if (v.$v3) return new THREE.Vector3().fromArray(v.$v3); if (v.$v4) return new THREE.Vector4().fromArray(v.$v4);
    if (v.$tex) return C.tex(v.$tex);
    if (v.$plane || v.$m || v.$fn || v.$obj || v.$uniform || v.$deep || v.$arr) { C.n.named++; return live; }   // named, not data: the game's own object
    if (Array.isArray(v)) return v.map(function (x, i) { return unval(x, live ? live[i] : undefined, C); });
    var o = {}; for (var k in v) o[k] = unval(v[k], live ? live[k] : undefined, C); return o;
  }
  /* stand a chunk file in the room. tag = the bake's tag (its live pieces are what the recipes' names are taken from) */
  CK.stand = async function (tag, base) {
    var F = await CK.readGlb(base + tag + '.glb'), ew = F.json.extras.ew, Bk = CK.books[tag], ID = CK.ids[tag], E = CK.env();
    var n = { looks: 0, named: 0, hooks: 0, painted: 0, pointed: 0, meshes: 0, tables: 0, copies: 0, sprites: 0, tris: 0 };
    var liveLook = {}, liveTex = {}; ID.looks.forEach(function (id, i) { liveLook[id] = Bk.book.liveLook[i]; }); ID.src.forEach(function (id, i) { liveTex[id] = Bk.book.live[i]; });
    var texs = {}, mats = {}, waits = [];
    var C = { n: n, tex: function (id) {
      if (texs[id]) return texs[id]; var d = ew.tex[id], s = ew.src[d.s], t;
      if (s.kind === 'painted') { n.painted++; t = new THREE.Texture(); waits.push(new Promise(function (res) { var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { t.image = im; t.needsUpdate = true; res(); }; im.onerror = function () { console.log('[CHUNK] a painted picture did not load ' + s.path); res(); }; im.src = base + s.path; })); }
      else { n.pointed++; t = liveTex[d.s].clone(); }   // the file's pointer (checked by the tool against the file's bytes); the pixels are the ones already on the card
      t.repeat.set(d.rp[0], d.rp[1]); t.offset.set(d.of[0], d.of[1]); t.center.set(d.ce[0], d.ce[1]); t.rotation = d.ro; t.wrapS = d.ws; t.wrapT = d.wt; t.magFilter = d.mg; t.minFilter = d.mn; t.anisotropy = d.an; t.colorSpace = d.cs; t.flipY = d.fy; t.generateMipmaps = d.gm; t.premultiplyAlpha = d.pm; t.channel = d.ch; t.mapping = d.mp; t.matrixAutoUpdate = d.mu; if (d.mx) t.matrix.fromArray(d.mx); else t.updateMatrix();
      if (s.kind === 'file' && liveTex[d.s]._ew_src) t._ew_src = liveTex[d.s]._ew_src;
      t.needsUpdate = true; return (texs[id] = t); } };
    var look = function (id) {
      if (mats[id]) return mats[id]; var L = ew.looks[id], lv = liveLook[id], m = new THREE[L.type](); n.looks++;
      for (var k in L.p) { if (k === 'isMaterial' || /^is[A-Z]/.test(k)) continue; var v = unval(L.p[k], lv[k], C); if (m[k] && m[k].isColor && v && v.isColor) m[k].copy(v); else if (m[k] && m[k].isVector2 && v && v.isVector2) m[k].copy(v); else m[k] = v; }
      for (var f in L.ew) m[f] = L.ew[f] === '@' ? (n.named++, lv[f]) : unval(L.ew[f], lv[f], C);
      if (L.node) { m._ewNode = unval(L.node, lv._ewNode, C); m.ewNodeKey = 'ew' + m.id; }
      if (L.hook || L.layers) { m.onBeforeCompile = lv.onBeforeCompile; n.hooks++; if (lv.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) m.customProgramCacheKey = lv.customProgramCacheKey; }
      if (L.userData) m.userData = unval(L.userData, lv.userData, C);
      if (L.name) m.name = L.name; m.needsUpdate = true; return (mats[id] = m); };
    var G = new THREE.Group(); G.name = 'ew_chunk_proof'; G._ew_noBatch = true; G._ew_noInstance = true; G.position.set(ew.origin[0], 0, ew.origin[2]);
    var geoOf = function (prim) { var g = new THREE.BufferGeometry(), nm = prim.extras.ew.attr; for (var gn in prim.attributes) { var a = F.acc(prim.attributes[gn]); g.setAttribute(nm[gn], new THREE.BufferAttribute(a.arr, a.size, a.norm)); } var ix = F.acc(prim.indices); g.setIndex(new THREE.BufferAttribute(ix.arr, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
    var dress = function (o, x) { o.castShadow = x.cs; o.receiveShadow = x.rs; o.renderOrder = x.ro; o.layers.mask = x.ly; o.frustumCulled = x.fc; for (var k in x.f) o[k] = x.f[k]; o._ew_noBatch = true; o._ew_noInstance = true; o.raycast = function () {}; };
    F.json.nodes.forEach(function (nd) { if (nd.mesh == null) return; var prim = F.json.meshes[nd.mesh].primitives[0], x = prim.extras.ew, g = geoOf(prim), m = look(x.look), o;
      if (nd.extras && nd.extras.ew && nd.extras.ew.copies) { var cp = nd.extras.ew.copies, mx = F.acc(cp.matrix); o = new THREE.InstancedMesh(g, m, cp.count); o.instanceMatrix.array.set(mx.arr); o.instanceMatrix.needsUpdate = true; if (cp.color != null) { o.instanceColor = new THREE.InstancedBufferAttribute(F.acc(cp.color).arr, 3); } o.computeBoundingSphere(); n.tables++; n.copies += cp.count; n.tris += cp.count * g.index.count / 3; }
      else { o = new THREE.Mesh(g, m); n.meshes++; n.tris += g.index.count / 3; }
      dress(o, x.obj); G.add(o); });
    (ew.sprites || []).forEach(function (s) { var sp = new THREE.Sprite(look(s.look)); sp.position.set(s.p[0], s.p[1], s.p[2]); sp.scale.set(s.s[0], s.s[1], 1); sp.center.set(s.c[0], s.c[1]); dress(sp, s.obj); G.add(sp); n.sprites++; });
    await Promise.all(waits);
    G.updateMatrixWorld(true); E.part.add(G); G.updateMatrixWorld(true);
    CK.chunks[tag] = G; n.bytes = F.bytes; return n;
  };
  CK.unstand = function (tag) { var G = CK.chunks[tag]; if (G && G.parent) G.parent.remove(G); delete CK.chunks[tag]; return !!G; };
  /* the live pieces a bake took: out of the picture (on = false) or back. A table of copies that reaches into other squares keeps those copies (a stand-in table of the rest) */
  CK.live = function (tag, on) {
    CK.proofRan = true;
    var T = CK.books[tag].taken, n = 0, M = new THREE.Matrix4();
    T.forEach(function (t) {
      var o = t.im || t;
      if (!t.im) { if (on) { if (o._ck_mask != null) { o.layers.mask = o._ck_mask; o._ck_mask = null; } } else if (o._ck_mask == null) { o._ck_mask = o.layers.mask; o.layers.mask = 0; } n++; return; }
      /* A TABLE OF COPIES THAT STANDS IN SEVERAL PROVED SQUARES (review of PR 3019): the copies still drawn are the ones NO square out of the picture took.
         Each square's own copies are noted by its tag; the stand-in table is made again from the union every time one goes out or comes back. */
      var K = o._ck_took || (o._ck_took = new Map());
      if (on) K.delete(tag); else K.set(tag, t.keep);
      if (o._ck_rest) { o._ck_rest.parent && o._ck_rest.parent.remove(o._ck_rest); o._ck_rest = null; }
      if (!K.size) { if (o._ck_mask != null) { o.layers.mask = o._ck_mask; o._ck_mask = null; } n++; return; }
      if (o._ck_mask == null) { o._ck_mask = o.layers.mask; o.layers.mask = 0; }
      var out = new Set(); K.forEach(function (kp) { for (var q = 0; q < kp.length; q++) out.add(kp[q]); });
      if (out.size < o.count) { var r = new THREE.InstancedMesh(o.geometry, o.material, o.count - out.size), k = 0, c = new THREE.Color(); for (var i = 0; i < o.count; i++) if (!out.has(i)) { o.getMatrixAt(i, M); r.setMatrixAt(k, M); if (o.instanceColor) { o.getColorAt(i, c); r.setColorAt(k, c); } k++; }
        r.layers.mask = o._ck_mask; r.castShadow = o.castShadow; r.receiveShadow = o.receiveShadow; r.renderOrder = o.renderOrder; r.frustumCulled = false; r._ew_noBatch = r._ew_noInstance = true; r.raycast = function () {}; r.matrixAutoUpdate = false; r.matrix.copy(o.matrix); o.parent.add(r); r.updateMatrixWorld(true); o._ck_rest = r; }
      n++; });
    ThreeRenderer.hq.dev.hqScene().traverse(function (x) { if (x._ew_bunDirty !== undefined) { x._ew_bunDirty = true; x._ew_bunFree = true; } });
    return n;
  };
})();

/* ══ THE PROOF'S PICTURES: one view, the clock held (the water, the wind and the sky draw the same frame in every pass) ══════════ */
(function () {
  var CK = window.__ck;
  CK.view = async function (v, frames) {
    if (!window.__ckClock) { var real = performance.now.bind(performance), K = window.__ckClock = { fake: null, left: 0, T0: real() + 3600000 }; performance.now = function () { return K.fake != null ? K.fake : real(); };
      var dn = Date.now.bind(Date), d0 = dn() - real(); Date.now = function () { return K.fake != null ? Math.round(d0 + K.fake) : dn(); };
      var raf = window.requestAnimationFrame.bind(window), lastT = -1; window.requestAnimationFrame = function (cb) { return raf(function (t) { if (K.fake != null) { if (t !== lastT) { lastT = t; if (K.left > 0) { K.fake += 1000 / 60; K.left--; } } cb(K.fake); } else cb(t); }); }; }
    var C = window.__ckClock; C.fake = C.T0; C.left = frames || 30; ThreeRenderer.hq.dev.teleport(v);
    if (!document.getElementById('ckHide')) { var cv = ThreeRenderer.hq.dev.renderer().domElement, keep = new Set(); for (var q = cv; q; q = q.parentElement) keep.add(q); var st = document.createElement('style'); st.id = 'ckHide'; st.textContent = '.ckHide{visibility:hidden !important}'; document.head.appendChild(st); CK.hud = function () { document.querySelectorAll('body *').forEach(function (e) { if (!keep.has(e) && e.tagName !== 'CANVAS') e.classList.add('ckHide'); }); }; }
    await new Promise(function (r) { var i = 0, f = function () { if (C.left <= 0 && ++i >= 4) r(); else requestAnimationFrame(f); }; requestAnimationFrame(f); setTimeout(r, 240000); });
    CK.hud(); return C.left;
  };
})();
