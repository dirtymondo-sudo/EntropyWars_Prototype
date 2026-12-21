// bake-city-chunks.js — THE CITY IN CHUNK FILES, the offline half (2026-12-19; plan https://claude.ai/artifact/PZZ5gBgQjg2oZZYfejXuCC).
// Repo-only dev tooling (never uploaded to R2). Notes: docs/notes/rendering-loading-perf.md "THE CITY IN CHUNK FILES".
// Run: node bake-city-chunks.js [room] --cells=3,-1;2,-1 | --cells=all  [--proof --views=<json>] [--census] [--serve] [--exact] [--out=<dir>]. Format: docs/plans/dc-chunks/FORMAT.md.
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
const fast = require('./probe-fast.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T0 = Date.now(), lap = (l) => console.log('TIME ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s  ' + l);
const argv = process.argv.slice(2), args = argv.filter(a => !a.startsWith('--')), flags = argv.filter(a => a.startsWith('--'));
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };
const ROOM = args[0] || 'site_prebuilt_downtown_streets';
const OUT = path.resolve(String(flag('out', path.join(REPO, 'shots/chunks', ROOM)))); fs.mkdirSync(OUT, { recursive: true });
const NPM_MIRROR = [
  [/\/socket\.io\.min\.js$/, 'socket.io/client-dist/socket.io.min.js'], [/\/react\.production\.min\.js$/, 'react/umd/react.production.min.js'],
  [/\/react-dom\.production\.min\.js$/, 'react-dom/umd/react-dom.production.min.js'],
];
const PAGE_FILE = path.join(REPO, 'bake-city-chunks.page.js'); let PAGE_LIB = fs.readFileSync(PAGE_FILE, 'utf8');
const SERVED = { n: 0, bytes: 0 };   // what the room asked the CDN for (files, bytes)
const GLB_BY_HASH = {};   // content hash → the CDN path it was served from
const ckHash = (b) => { const n = b.length, W = 16384; let h = 2166136261 >>> 0; const eat = (a, e) => { for (let i = a; i < e; i++) { h ^= b[i]; h = Math.imul(h, 16777619) >>> 0; } }; if (n <= W * 3) eat(0, n); else { eat(0, W); eat((n >> 1) - (W >> 1), (n >> 1) + (W >> 1)); eat(n - W, n); } return n + ':' + h.toString(16); };
const CT = { '.js': 'application/javascript', '.css': 'text/css' };

/* the browser, the game's page, the room entered and standing (the city probe's way: playtest_city.js) */
async function open(o) {
  o = o || {};
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy || null;
  const browser = await fast.launch(chromium, { headless: true, executablePath: fast.EXE, proxy: proxy ? { server: proxy, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors', '--js-flags=--max-old-space-size=8192'] });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: Number(flag('w', 1280)), height: Number(flag('h', 800)) } });
  const CACHE = process.env.EW_CDN_CACHE || path.join(REPO, 'shots/.cdn-cache'); fs.mkdirSync(CACHE, { recursive: true });
  await context.route('**/*', async (route) => {
    const url = route.request().url(); let u; try { u = new URL(url); } catch (e) { return route.continue(); }
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return route.continue();
    const base = path.basename(u.pathname), ext = path.extname(base).toLowerCase();
    if (o.local) { const hit = o.local(u); if (hit) return route.fulfill(Object.assign({ status: 200, headers: { 'access-control-allow-origin': '*' } }, hit)); }
    for (const [re, target] of NPM_MIRROR) { const m = re.exec(u.pathname); if (m) { const abs = path.join(REPO, 'node_modules', target); if (fs.existsSync(abs)) return route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(abs) }); } }
    if (base === 'ASSET_MANIFEST.json' && fs.existsSync(path.join(REPO, base))) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(REPO, base)) });
    if (u.hostname === 'cdn.entropywars.net' && (ext === '.js' || ext === '.css') && fs.existsSync(path.join(REPO, base))) return route.fulfill({ status: 200, contentType: CT[ext], headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(REPO, base)) });
    if (/^https?:/.test(url)) {
      const key = (u.hostname + u.pathname).replace(/[^a-zA-Z0-9._-]/g, '_').slice(-200), cf = path.join(CACHE, key), cm = cf + '.meta';
      if (fs.existsSync(cf) && fs.existsSync(cm)) { const bd = fs.readFileSync(cf); if (ext === '.glb') GLB_BY_HASH[ckHash(bd)] = { path: decodeURIComponent(u.pathname.slice(1)), file: cf }; return route.fulfill({ status: 200, contentType: fs.readFileSync(cm, 'utf8'), headers: { 'access-control-allow-origin': '*' }, body: bd }); }
      try {
        const resp = await route.fetch(); const body = await resp.body(); const ctype = resp.headers()['content-type'] || 'application/octet-stream';
        if (resp.status() === 200 && body.length) { try { fs.writeFileSync(cf, body); fs.writeFileSync(cm, ctype); } catch (e) {} if (ext === '.glb') GLB_BY_HASH[ckHash(body)] = { path: decodeURIComponent(u.pathname.slice(1)), file: cf }; }
        return route.fulfill({ status: resp.status(), contentType: ctype, headers: { 'access-control-allow-origin': '*' }, body });
      } catch (e) { return route.fulfill({ status: 404, body: '' }); }
    }
    return route.continue();
  });
  const page = await context.newPage(); const errs = [], logs = [];
  page.on('response', (r) => { try { const u = r.url(); if (/cdn\.entropywars\.net\/Assets\//.test(u)) { SERVED.n++; r.body().then(b => { SERVED.bytes += b.length; }).catch(() => {}); } } catch (e) {} });
  page.on('crash', () => console.log('PAGE CRASHED — last logs:', JSON.stringify(logs.slice(-6))));
  page.on('pageerror', e => errs.push(String(e && e.message || e).slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/\[CHUNKS?\]/.test(t)) console.log(t.slice(0, 2000)); else if (/\[HQ\]|\[FREEZE\]|error/i.test(t)) logs.push(t.slice(0, 300)); });
  await page.addInitScript((fl) => { fl.forEach(k => { window[k] = true; }); }, ['EW_HQ_NO_SURVEY'].concat(String(flag('flags', '')).split(',').filter(Boolean)));
  if (o.init) await page.addInitScript(o.init);
  if (o.expose) for (const k in o.expose) await page.exposeFunction(k, o.expose[k]);
  await page.goto('http://localhost:3000/?hq&nomenu3d' + (flag('gpu', false) ? '&ew_gpu=' + flag('gpu', '') : '') + (o.query || ''), { waitUntil: 'commit', timeout: 60000 });
  const t0 = Date.now(); let ok = false;
  while (Date.now() - t0 < 120000) { try { const st = await page.evaluate(() => [typeof window._hqEnter, typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq]); if (st[0] === 'function' && st[1]) { ok = true; break; } } catch (e) {} await sleep(800); }
  if (!ok) { await browser.close(); throw new Error('page never ready ' + JSON.stringify(errs.slice(0, 5))); }
  await page.evaluate(() => { window.EW_HQ_NO_POST = true; window.EW_HQ_DEBUG = true; window.EW_DISABLE_CAST = true; window.EW_HQ_VARIANT = 'none'; });
  await page.evaluate(PAGE_LIB); const hooked = await page.evaluate(() => window.__ck.hook()); if (!hooked) console.log('NO GLTF HOOK');
  if (o.pre) await page.evaluate(o.pre);
  await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, ROOM);
  lap('entering ' + ROOM);
  const rdy = await fast.roomReady(page, { timeout: 600000 });
  if (!rdy.ok) console.log('ROOM NOT READY');
  /* the first merge has worked through the room (both passes at rest) */
  { let last = '', same = 0;
    for (let i = 0; i < 300 && same < 12; i++) { const b = await page.evaluate(() => { try { return ThreeRenderer.hq.batch(); } catch (e) { return null; } }); const ks = b ? Object.keys(b) : [];
      const busy = !ks.length || ks.some(k => /^(wait|watch|build)$/.test(b[k].phase)), sig = JSON.stringify(ks.map(k => [b[k].batches, b[k].pieces]));
      same = (!busy && sig === last) ? same + 1 : 0; last = sig; if (i % 15 === 0) console.log('merge', JSON.stringify(b)); await sleep(1000); } }
  lap('room ready + merged · ' + SERVED.n + ' asset files, ' + (SERVED.bytes / 1048576).toFixed(0) + ' MB asked from the CDN');
  await page.evaluate(() => { for (const id of ['hqLoad', 'hqPrompt', 'hqStrip', 'hqToast']) { const h = document.getElementById(id); if (h) h.style.display = 'none'; } });
  return { browser, context, page, errs, logs };
}

/* ── in the page: the census (what the settled room holds, as the renderer sees it) ── */
function pageCensus() {
  const sc = ThreeRenderer.hq.dev.hqScene(), U = 73;
  const out = { top: [], kinds: {}, mats: {}, tex: {}, flags: {} };
  const say = (o) => (o.name || o.type) + ' [' + o.children.length + ']';
  sc.children.forEach(c => { out.top.push(say(c) + ' → ' + c.children.slice(0, 14).map(say).join(', ')); });
  const hidden = (o) => !!o._ew_bRec || o.visible === false;
  const walk = (o, pathS, depth) => {
    if (hidden(o)) { out.kinds['(hidden) ' + (o._ew_bRec ? 'merged piece' : 'invisible')] = (out.kinds['(hidden) ' + (o._ew_bRec ? 'merged piece' : 'invisible')] || 0) + 1; if (!o._ew_bRec) return; }
    if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && !o._ew_bRec) {
      const k = (o.isInstancedMesh ? 'InstancedMesh' : o.isSkinnedMesh ? 'SkinnedMesh' : o.isBatchedMesh ? 'BatchedMesh' : o.type) + ' · ' + (o.name || '') + ' · under ' + pathS.split('/').slice(1, 4).join('/');
      out.kinds[k] = (out.kinds[k] || 0) + 1;
      for (const f in o) if (f.indexOf('_ew_') === 0) out.flags[f] = (out.flags[f] || 0) + 1;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m) return; const mk = m.type + (m._ewNode ? ' node:' + (typeof m._ewNode === 'string' ? m._ewNode : 'y') : '') + (m.isNodeMaterial ? ' N' : '') + ' ' + Object.keys(m).filter(q => q.indexOf('_ew') === 0).join(','); out.mats[mk] = (out.mats[mk] || 0) + 1;
        ['map', 'emissiveMap', 'alphaMap', 'normalMap'].forEach(s => { const t = m[s]; if (!t) return; const im = t.image, tk = s + ' ' + t.type + ' ' + (t.isCompressedTexture ? 'compressed' : t.isDataArrayTexture ? 'array' : t.isCanvasTexture ? 'canvas' : im ? (im.tagName || (im.constructor && im.constructor.name)) : 'none') + (t._ew_src ? ' src' : '') + (t.name ? ' named' : ''); out.tex[tk] = (out.tex[tk] || 0) + 1; }); });
    }
    if (depth < 40) for (const c of o.children) walk(c, pathS + '/' + (c.name || c.type), depth + 1);
  };
  walk(sc, '', 0);
  const srt = (o) => Object.keys(o).sort((a, b) => o[b] - o[a]).map(k => o[k] + '  ' + k);
  out.kinds = srt(out.kinds); out.mats = srt(out.mats); out.tex = srt(out.tex); out.flags = srt(out.flags);
  out.batch = ThreeRenderer.hq.batch(); out.inst = ThreeRenderer.hq.dev.hqInst();
  return out;
}


/* ══ THE CHUNK FILE ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
   One standard GLB a square (glTF 2.0, EXT_meshopt_compression: the game's GLTFLoader reads it as it reads every .opt.glb).
   - a merged piece = one mesh with one primitive; its look is `extras.ew.look`, an id into the file's `extras.ew.looks`
   - a table of copies = one node with `extras.ew.matrix` (an accessor of 4 x 4 places, the square's frame) on its mesh
   - `extras.ew.looks / tex / src`: every look as a recipe, every picture as a POINTER to the file it already lives in
     (a loose sheet's path; a model's path + the byte range of the picture inside it); a picture painted in code is the
     one thing saved new (pic/<sha1>.png). Ids are content hashes: the same look or picture has the same id in every square. */
const crypto = require('crypto'), zlib = require('zlib');
const sha = (x) => crypto.createHash('sha1').update(x).digest('hex');
const CTYPE = { Float32Array: [5126, 4], Uint8Array: [5121, 1], Int8Array: [5120, 1], Uint16Array: [5123, 2], Int16Array: [5122, 2], Uint32Array: [5125, 4], Uint8ClampedArray: [5121, 1] };
const GLTF_ATTR = { position: 'POSITION', normal: 'NORMAL', tangent: 'TANGENT', uv: 'TEXCOORD_0', uv1: 'TEXCOORD_1', uv2: 'TEXCOORD_2', uv3: 'TEXCOORD_3', color: 'COLOR_0' };
const VEC = { 1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 9: 'MAT3', 16: 'MAT4' };
const glbCache = {};
function glbInfo(file) {   // the JSON of a GLB + where its binary chunk starts
  if (glbCache[file]) return glbCache[file];
  const fd = fs.openSync(file, 'r'), head = Buffer.alloc(20); fs.readSync(fd, head, 0, 20, 0);
  const jl = head.readUInt32LE(12), jb = Buffer.alloc(jl); fs.readSync(fd, jb, 0, jl, 20); fs.closeSync(fd);
  return (glbCache[file] = { json: JSON.parse(jb.toString('utf8')), bin: 20 + jl + 8 });
}
const MAGIC = [['image/ktx2', Buffer.from([0xAB, 0x4B, 0x54, 0x58, 0x20, 0x32, 0x30, 0xBB])], ['image/png', Buffer.from([0x89, 0x50, 0x4E, 0x47])], ['image/jpeg', Buffer.from([0xFF, 0xD8, 0xFF])], ['image/webp', Buffer.from('RIFF')]];
/* a picture's pointer: checked against the file (the bytes there start as that kind of picture, and a KTX2's size is the size the game drew) */
function resolveSrc(d, picDir, got, tag, bad) {
  const o = { w: d.w, h: d.h }; if (d.name) o.name = d.name; if (d.gpu) o.gpu = d.gpu;
  if (d.kind === 'url') { let u = d.url; try { const U2 = new URL(d.url, 'http://localhost:3000/'); u = (/cdn\.entropywars\.net$/.test(U2.hostname) ? '' : (U2.hostname === 'localhost' ? 'site:' : U2.origin + '/')) + decodeURIComponent(U2.pathname.slice(1)); } catch (e) {} o.kind = 'file'; o.path = u; }
  else if (d.kind === 'glb') {
    const G = GLB_BY_HASH[d.glb]; if (!G) { bad.push('no file for model hash ' + d.glb); o.kind = 'lost'; return o; }
    const I = glbInfo(G.file), img = (I.json.images || [])[d.gi]; o.kind = 'model'; o.path = G.path; o.texture = d.gt; o.image = d.gi;
    if (img && img.bufferView != null) { const bv = I.json.bufferViews[img.bufferView]; o.at = I.bin + (bv.byteOffset || 0); o.bytes = bv.byteLength; o.mime = img.mimeType;
      const fd = fs.openSync(G.file, 'r'), hb = Buffer.alloc(32); fs.readSync(fd, hb, 0, 32, o.at); fs.closeSync(fd);
      const mg = MAGIC.find(m => hb.subarray(0, m[1].length).equals(m[1])); if (!mg) bad.push('not a picture at ' + G.path + ' @' + o.at); else { o.mime = mg[0]; if (mg[0] === 'image/ktx2') { const fw = hb.readUInt32LE(20), fh = hb.readUInt32LE(24), k = fw / d.w; if (fw !== d.w || fh !== d.h) { if (k > 1 && Number.isInteger(Math.log2(k)) && fh / d.h === k) { o.fileW = fw; o.fileH = fh; }   /* the game drew a lower level of the same file (its memory rule): the pointer is the whole file */ else bad.push('size differs ' + G.path + ' image ' + d.gi + ': file ' + fw + 'x' + fh + ', drawn ' + d.w + 'x' + d.h); } } } }
    else if (img && img.uri) { o.uri = img.uri; } else bad.push('no image ' + d.gi + ' in ' + G.path);
  }
  else if (d.kind === 'canvas') { const png = got.canvas[d.canvas]; if (!png) { bad.push('a painted picture did not arrive'); o.kind = 'lost'; return o; } const f = 'pic/' + sha(png) + '.png'; if (!fs.existsSync(path.join(picDir, '..', f))) fs.writeFileSync(path.join(picDir, '..', f), png); o.kind = 'painted'; o.path = f; o.bytes = png.length; }
  else if (d.kind === 'data') { const raw = got.data[d.data]; const f = 'pic/' + sha(raw) + '.bin'; if (!fs.existsSync(path.join(picDir, '..', f))) fs.writeFileSync(path.join(picDir, '..', f), raw); o.kind = 'data'; o.path = f; o.format = d.format; o.type = d.type; o.bytes = raw.length; }
  else { o.kind = d.kind; bad.push('a picture of kind ' + d.kind + (d.ctor ? ' (' + d.ctor + ')' : '')); }
  return o;
}
let MO = null, SIMP = null; const EXACT = !!flag('exact', false);
async function writeChunk(got, file) {
  if (!MO) { MO = require('meshoptimizer').MeshoptEncoder; await MO.ready; SIMP = require('meshoptimizer').MeshoptSimplifier; await SIMP.ready; }
  const leanStat = { from: 0, to: 0 };
  const meta = JSON.parse(got.meta.toString('utf8')), bin = Buffer.concat(got.bin), bad = [], picDir = path.join(path.dirname(file), 'pic'); fs.mkdirSync(picDir, { recursive: true });
  /* ids by content: picture → sampler → look */
  const srcId = [], srcT = {}; meta.src.forEach((d, i) => { const o = resolveSrc(d, picDir, got, file, bad), id = 's' + sha(JSON.stringify([o.kind, o.path, o.image, o.at])).slice(0, 12); srcId[i] = id; srcT[id] = o; });
  const texId = [], texT = {}; meta.tex.forEach((t, i) => { const o = Object.assign({}, t, { s: srcId[t.s] }), id = 't' + sha(JSON.stringify(o)).slice(0, 12); texId[i] = id; texT[id] = o; });
  const reTex = (v) => { if (v && typeof v === 'object') { if (v.$tex != null) return { $tex: texId[v.$tex] }; if (Array.isArray(v)) return v.map(reTex); const o = {}; for (const k in v) o[k] = reTex(v[k]); return o; } return v; };
  const lookId = [], lookT = {}; meta.looks.forEach((L, i) => { const o = reTex(L), nm = o.name; delete o.name; const id = 'l' + sha(JSON.stringify(o)).slice(0, 12); if (nm) o.name = nm; lookId[i] = id; lookT[id] = o; });
  /* the binary: every view meshopt-packed when its stride allows */
  const out = [], views = [], accessors = []; let size = 0, rawSize = 0;
  const addView = (a, count, elemBytes, mode) => {
    const src = a.buf || bin.subarray(a.at, a.at + a.bytes); let enc = null, filter = 'NONE';
    if (elemBytes % 4 === 0 || mode === 'TRIANGLES') { try {
      /* THE FLOATS ROUNDED FOR THE WIRE (meshopt's EXPONENTIAL filter; still float32 once read): a place to 20 bits of its own size (under a tenth of a
         millimetre in a 96 m square), a sheet coordinate to 20 bits, a normal to 12. `--exact` keeps every float bit for bit. */
      if (a.bits && a.ctor === 'Float32Array' && !EXACT) { const cp = new Float32Array(src.buffer.slice(src.byteOffset, src.byteOffset + src.byteLength)); enc = Buffer.from(MO.encodeVertexBuffer(MO.encodeFilterExp(cp, count, elemBytes, a.bits, 'Separate'), count, elemBytes)); filter = 'EXPONENTIAL'; }
      else enc = Buffer.from(MO.encodeGltfBuffer(new Uint8Array(src.buffer, src.byteOffset, src.byteLength), count, elemBytes, mode)); } catch (e) { enc = null; filter = 'NONE'; } }
    const pad = (4 - (size % 4)) % 4; if (pad) { out.push(Buffer.alloc(pad)); size += pad; }
    const body = enc || src, v = { buffer: enc ? 1 : 0, byteOffset: enc ? rawSize : size, byteLength: src.length };
    if (mode === 'ATTRIBUTES') v.byteStride = elemBytes;
    if (mode === 'TRIANGLES') v.target = 34963; else if (mode === 'ATTRIBUTES' && a.vertex) v.target = 34962;
    if (enc) { v.extensions = { EXT_meshopt_compression: { buffer: 0, byteOffset: size, byteLength: enc.length, byteStride: elemBytes, count, mode, filter } }; rawSize += src.length + ((4 - (src.length % 4)) % 4); }
    out.push(body); size += body.length; views.push(v); return views.length - 1;
  };
  const addAcc = (a, count, itemSize, norm, mode, box) => { const ct = CTYPE[a.ctor]; if (!ct) throw new Error('array type ' + a.ctor); const acc = { bufferView: addView(a, count, ct[1] * itemSize, mode), componentType: ct[0], count, type: VEC[itemSize] }; if (norm) acc.normalized = true; if (box) { acc.min = box[0]; acc.max = box[1]; } accessors.push(acc); return accessors.length - 1; };
  const meshes = [], nodes = [], materials = [], matOf = {};
  const material = (lk) => { if (matOf[lk] != null) return matOf[lk]; const L = meta.looks[lk], c = L.p.color && L.p.color.$color ? L.p.color.$color : [1, 1, 1], m = { name: lookId[lk], pbrMetallicRoughness: { baseColorFactor: [c[0], c[1], c[2], typeof L.p.opacity === 'number' ? L.p.opacity : 1], metallicFactor: 0, roughnessFactor: 1 }, extras: { ew: lookId[lk] } }; if (L.p.side === 2) m.doubleSided = true; if (L.p.alphaTest > 0) { m.alphaMode = 'MASK'; m.alphaCutoff = L.p.alphaTest; } else if (L.p.transparent) m.alphaMode = 'BLEND'; materials.push(m); return (matOf[lk] = materials.length - 1); };
  const TA = { Float32Array, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Uint8ClampedArray: Uint8Array };
  const typed = (a) => new TA[a.ctor](bin.buffer.slice(bin.byteOffset + a.at, bin.byteOffset + a.at + a.bytes));
  /* the points and triangles in the order the packer (and the card's cache) likes: the same mesh, smaller on the wire */
  const reorder = (G, lean) => { try { let idx = Uint32Array.from(typed(G.index));
      /* THE FAR VERSION'S MODELS (a prop's model, never the walls or the ground): fewer triangles, the surface kept within 0.1 m where the piece lies in the
         square's frame (under one pixel from 150 m) or 2 % of a copied model's own size */
      if (lean && idx.length >= 600) { const pos = typed(G.attrs.position), r = SIMP.simplify(idx, pos, 3, Math.max(60, Math.floor(idx.length * 0.12 / 3) * 3), lean === 'abs' ? 0.1 * meta.units : 0.02, lean === 'abs' ? ['ErrorAbsolute'] : []); if (r && r[0] && r[0].length >= 3 && r[0].length < idx.length) { leanStat.from += idx.length / 3; leanStat.to += r[0].length / 3; idx = Uint32Array.from(r[0]); } }
      const rr = MO.reorderMesh(idx, true, false), remap = rr[0], uq = rr[1]; if (uq > G.n) return;
      if (uq < G.n || idx.length !== G.index.count) { G.index.count = idx.length; }
      Object.keys(G.attrs).forEach((n) => { const a = G.attrs[n], src = typed(a), out = new src.constructor(uq * a.size); for (let i = 0; i < G.n; i++) { const r = remap[i]; if (r === 0xffffffff) continue; for (let c = 0; c < a.size; c++) out[r * a.size + c] = src[i * a.size + c]; } a.buf = Buffer.from(out.buffer, out.byteOffset, out.byteLength); });
      if (uq < G.n) { const p = new Float32Array(G.attrs.position.buf.buffer, G.attrs.position.buf.byteOffset, uq * 3), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) { if (p[i + c] < mn[c]) mn[c] = p[i + c]; if (p[i + c] > mx[c]) mx[c] = p[i + c]; } G.box = [mn, mx]; G.n = uq; }
      const io = new TA[G.index.ctor](idx); G.index.buf = Buffer.from(io.buffer, io.byteOffset, io.byteLength); } catch (e) { bad.push('reorder: ' + String(e && e.message).slice(0, 80)); } };
  const BITS = { position: 20, normal: 12, tangent: 12, uv: 20, uv1: 20, uv2: 20 };
  const geo = (G, lean) => { reorder(G, lean); Object.keys(G.attrs).forEach((n) => { if (BITS[n]) G.attrs[n].bits = BITS[n]; }); const prim = { attributes: {}, mode: 4 }, names = {};
    Object.keys(G.attrs).forEach((n) => { const a = G.attrs[n], gn = GLTF_ATTR[n] || ('_' + n.replace(/[^A-Za-z0-9]/g, '').toUpperCase()); a.vertex = true; prim.attributes[gn] = addAcc(a, G.n, a.size, a.norm, 'ATTRIBUTES', n === 'position' ? G.box : null); names[gn] = n; });
    prim.indices = addAcc(G.index, G.index.count, 1, false, 'TRIANGLES'); prim.extras = { ew: { attr: names } }; return prim; };
  meta.prims.forEach((P) => { const prim = geo(P.geo, meta.far && P.far != null && !P.batches ? 'abs' : null); prim.material = material(P.look); Object.assign(prim.extras.ew, { look: lookId[P.look], obj: P.obj, far: P.far, pieces: P.pieces }); if (P.sorted) prim.extras.ew.sorted = true; meshes.push({ primitives: [prim] }); nodes.push({ mesh: meshes.length - 1 }); });
  meta.insts.forEach((P) => { const prim = geo(P.geo, meta.far ? 'rel' : null); prim.material = material(P.look); Object.assign(prim.extras.ew, { look: lookId[P.look], obj: P.obj, far: P.far });
    const ex = { count: P.count, matrix: addAcc(P.matrix, P.count, 16, false, 'ATTRIBUTES') }; if (P.color) ex.color = addAcc(P.color, P.count, 3, false, 'ATTRIBUTES'); if (P.name) ex.name = P.name;
    meshes.push({ primitives: [prim] }); nodes.push({ mesh: meshes.length - 1, extras: { ew: { copies: ex } } }); });
  let walk = meta.walk || undefined; if (walk && walk.ground) walk = Object.assign({}, walk, { ground: addAcc(walk.ground, walk.n * walk.n, 1, false, 'ATTRIBUTES') });
  const kids = nodes.map((n, i) => i); nodes.push({ name: 'ew_chunk ' + meta.cell.join(','), children: kids, scale: [1 / meta.units, 1 / meta.units, 1 / meta.units], translation: [meta.origin[0] / meta.units, 0, meta.origin[2] / meta.units] });
  const body = Buffer.concat(out), padB = (4 - (body.length % 4)) % 4, binChunk = padB ? Buffer.concat([body, Buffer.alloc(padB)]) : body;
  const ew = { v: 1, room: meta.room, cell: meta.cell, cellM: meta.cellM, units: meta.units, origin: meta.origin, far: meta.far || undefined, farM: meta.farM, looks: lookT, tex: texT, src: srcT, sprites: meta.sprites.map(s => Object.assign({}, s, { look: lookId[s.look] })), lights: meta.lights, live: meta.live, walk, stats: meta.stats };
  const json = { asset: { version: '2.0', generator: 'Entropy Wars bake-city-chunks.js' }, extensionsUsed: ['EXT_meshopt_compression'], extensionsRequired: ['EXT_meshopt_compression'], scene: 0, scenes: [{ nodes: [nodes.length - 1] }], nodes, meshes, materials, accessors, bufferViews: views,
    buffers: [{ byteLength: binChunk.length }, { byteLength: Math.max(rawSize, 4), extensions: { EXT_meshopt_compression: { fallback: true } } }], extras: { ew } };
  if (!rawSize) { json.buffers.pop(); delete json.extensionsUsed; delete json.extensionsRequired; }
  let jb = Buffer.from(JSON.stringify(json), 'utf8'); const pj = (4 - (jb.length % 4)) % 4; if (pj) jb = Buffer.concat([jb, Buffer.alloc(pj, 0x20)]);
  const head = Buffer.alloc(12); head.writeUInt32LE(0x46546C67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + jb.length + 8 + binChunk.length, 8);
  const jh = Buffer.alloc(8); jh.writeUInt32LE(jb.length, 0); jh.writeUInt32LE(0x4E4F534A, 4); const bh = Buffer.alloc(8); bh.writeUInt32LE(binChunk.length, 0); bh.writeUInt32LE(0x004E4942, 4);
  const glb = Buffer.concat([head, jh, jb, bh, binChunk]); fs.writeFileSync(file, glb);
  const kinds = {}; Object.values(srcT).forEach(o => { kinds[o.kind] = (kinds[o.kind] || 0) + 1; });
  /* THE PIECES A SQUARE REPLACES: the keys as they came, the witnesses by the looks' content ids (the same look has the same id in every square) */
  let takenOut = null;
  if (meta.taken) { const wit = {}; for (const lk in meta.taken.wit) { const id = lookId[lk], W = wit[id] || (wit[id] = []); meta.taken.wit[lk].forEach(w => { if (W.length < 6) W.push(w); }); }
    takenOut = { n: meta.taken.n, q: meta.taken.q, keys: Buffer.from(bin.subarray(meta.taken.keys.at, meta.taken.keys.at + meta.taken.keys.bytes)), wit, stats: meta.taken.stats };
    const need = new Set(); meta.prims.forEach(P => need.add(lookId[P.look])); meta.insts.forEach(P => need.add(lookId[P.look])); meta.sprites.forEach(P => need.add(lookId[P.look]));
    need.forEach(id => { if (!wit[id]) bad.push('no piece wears look ' + id + ' (' + (lookT[id].name || lookT[id].type) + ')'); }); }
  const lookIds = Array.from(new Set(meta.prims.map(P => lookId[P.look]).concat(meta.insts.map(P => lookId[P.look]), meta.sprites.map(P => lookId[P.look]))));
  return { file: path.basename(file), bytes: glb.length, raw: bin.length, gz: zlib.gzipSync(glb, { level: 6 }).length, sha: sha(glb).slice(0, 8), draws: meta.prims.length + meta.insts.length, pieces: meta.stats.pieces, copies: meta.stats.copies, tris: Math.round(meta.stats.tris), lean: leanStat.from ? [Math.round(leanStat.from), Math.round(leanStat.to)] : undefined, looks: Object.keys(lookT).length, pictures: kinds, sprites: meta.sprites.length, lights: meta.lights.length, live: meta.stats.liveIn, bad, taken: takenOut, lookIds, ids: { looks: lookId, tex: texId, src: srcId } };
}

(async () => {
  const GOT = {};   // what the page hands over, by tag
  const MIME = { '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.bin': 'application/octet-stream' };
  const local = (u) => { if (u.hostname !== 'ewchunk.test') return null; const f = path.join(OUT, decodeURIComponent(u.pathname.slice(1)).replace(ROOM + '/', '')); return fs.existsSync(f) ? { contentType: MIME[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) } : { status: 404, body: '' }; };
  /* --play=on|off: THE LOADER'S PROBE. The game itself reads <out>'s files (on) or draws the city the old way (off); each view's picture + what the loader holds */
  const PLAY = flag('play', false);
  const S = await open({ local, init: PLAY === 'on' ? "window.EW_CHUNKS = true; window.EW_CHUNKS_BASE = 'https://ewchunk.test/';" + (flag('nojoin', false) ? ' window.EW_CHUNKS_NO_JOIN = true;' : '') : PLAY ? 'window.EW_CHUNKS = false;' : undefined, expose: { __ckFile: (tag, kind, i, b64) => { const g = GOT[tag] || (GOT[tag] = { canvas: [], data: [], bin: [], meta: null }); const b = Buffer.from(b64, 'base64'); if (kind === 'meta') g.meta = b; else g[kind][i] = b; return true; } } });
  const run = async (code) => { PAGE_LIB = fs.readFileSync(PAGE_FILE, 'utf8'); await S.page.evaluate(PAGE_LIB); return S.page.evaluate(code); };
  if (PLAY && !flag('serve', false)) {
    const PD = path.join(OUT, 'play'); fs.mkdirSync(PD, { recursive: true }); const views = JSON.parse(fs.readFileSync(String(flag('views', path.join(REPO, 'docs/plans/dc-chunks/trial-views.json'))), 'utf8'));
    const read = `(() => { const r = ThreeRenderer.hq.dev.renderer(), i = r.info || {}, rd = i.render || {}; let v = null; try { v = ThreeRenderer.vram(0); } catch (e) {} return { calls: rd.drawCalls != null ? rd.drawCalls : rd.calls, tris: rd.triangles, geos: i.memory && i.memory.geometries, ck: ThreeRenderer.chunks(), vram: v && [v.texMB, v.bufMB, v.peakMB], build: window.EW_BUILD && window.EW_BUILD.head, who: (() => { try { const C = ThreeRenderer.chunks('raw'); if (!C || !C.cells) return null; let g0 = null; C.cells.some((c) => [c.near, c.far].some((F) => F && F.holder && (g0 = F.holder))); let root = g0; while (root && root.parent) root = root.parent; const o = {}; const walk = (n, tag, d) => { if (!n.visible || n._ew_ckOut) return; let t = tag; if (n.name === 'hq_ckf') t = tag + ' ' + (n._ew_ckfSorted ? 's' : 'b') + (n._ew_ckfFar > 1e11 ? 'all' : Math.round(n._ew_ckfFar / 73)); else if (n.name && n.name.indexOf('hq_ckf_') === 0) t = 'file ' + n.name.slice(7).split(' ')[0]; else if (d <= 2 && t.indexOf('file') !== 0) t = (tag ? tag + '>' : '') + (n.name || n.type).slice(0, 24); if (n.isMesh || n.isSprite || n.isLine || n.isPoints) o[t] = (o[t] || 0) + 1; for (const c of n.children) walk(c, t, d + 1); }; if (root) walk(root, '', 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 40); } catch (e) { return String(e); } })() }; })()`;
    console.log('ENTRY', JSON.stringify(await run(read)));
    for (const v of views) {
      await run(`window.__ck.view(${JSON.stringify(v)}, 20)`);
      for (let i = 0; i < 240; i++) { const c = await run('ThreeRenderer.chunks()'); if (!c.on || (c.st === 'live' && !c.pending && !c.flying && !c.waiting)) break; await sleep(500); }
      await run(`window.__ck.view(${JSON.stringify(v)}, 40)`);
      await S.page.screenshot({ path: path.join(PD, v.name + '_' + PLAY + '.png'), timeout: 240000 });
      console.log('VIEW', v.name, JSON.stringify(await run(read)));
    }
    lap('play ' + PLAY); console.log('ERRORS', JSON.stringify(S.errs.slice(0, 12))); await S.browser.close(); return;
  }
  if (flag('census', false)) { const c = await S.page.evaluate(pageCensus); fs.writeFileSync(path.join(OUT, 'census.json'), JSON.stringify(c, null, 1)); console.log('census →', path.join(OUT, 'census.json')); }
  /* bake squares: --cells "3,-1;2,-1" (or `all`) */
  /* THE PIECES A SQUARE REPLACES, one file for the room (`taken.bin`): 'EWTK', the length of a JSON head, the head
     { v, q, cells: [[cx, cz, n, { lookId: [[piece, material index, kind], …] }], …] }, then every square's keys (4 x int32 a piece) in the head's order */
  const TKD = path.join(OUT, 'taken');
  const writeTaken = (index) => {
    const cells = [], bufs = []; let n = 0;
    Object.keys(index.cells).forEach((k) => { const jf = path.join(TKD, k.replace(',', '_') + '.json'), bf = path.join(TKD, k.replace(',', '_') + '.bin'); if (!index.cells[k].near || !fs.existsSync(jf) || !fs.existsSync(bf)) return;
      const J = JSON.parse(fs.readFileSync(jf, 'utf8')), b = fs.readFileSync(bf); if (b.length !== J.n * 16) { console.log('taken table of', k, 'is not whole: left out'); return; }
      const c = k.split(',').map(Number); cells.push([c[0], c[1], J.n, J.wit]); bufs.push(b); n += J.n; });
    let jb = Buffer.from(JSON.stringify({ v: 1, q: 4, room: ROOM, cells }), 'utf8'); const pj = (4 - (jb.length % 4)) % 4; if (pj) jb = Buffer.concat([jb, Buffer.alloc(pj, 0x20)]);
    const head = Buffer.alloc(8); head.write('EWTK', 0, 'latin1'); head.writeUInt32LE(jb.length, 4);
    const out = Buffer.concat([head, jb].concat(bufs)); fs.writeFileSync(path.join(OUT, 'taken.bin'), out);
    index.taken = { file: 'taken.bin', bytes: out.length, sha: sha(out).slice(0, 8), pieces: n, cells: cells.length };
  };
  const bakeCells = async (list, all) => {
    await run(`window.__ck.snap()`); await sleep(5000);
    const index = fs.existsSync(path.join(OUT, 'index.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8')) : { v: 1, room: ROOM, cellM: 96, cells: {} };
    fs.mkdirSync(TKD, { recursive: true });
    /* A SQUARE THAT IS EMPTY NOW LEAVES (review of PR 3019): its row and its files go, so a rebake never keeps what the room no longer holds */
    const drop = (k, why) => { const t = k.replace(',', '_'); let n = 0; ['c_' + t + '.glb', 'f_' + t + '.glb', 'taken/' + t + '.json', 'taken/' + t + '.bin'].forEach(f => { const a = path.join(OUT, f); if (fs.existsSync(a)) { fs.unlinkSync(a); n++; } }); if (index.cells[k] || n) console.log('square', k, 'left the index (' + why + ', ' + n + ' file(s) removed)'); delete index.cells[k]; };
    const dropHalf = (k, far, why) => { const f = path.join(OUT, (far ? 'f_' : 'c_') + k.replace(',', '_') + '.glb'); if (fs.existsSync(f)) fs.unlinkSync(f); if (index.cells[k] && index.cells[k][far ? 'far' : 'near']) { delete index.cells[k][far ? 'far' : 'near']; console.log('square', k, far ? 'far' : 'near', 'left the index (' + why + ')'); } if (!far) ['json', 'bin'].forEach(x => { const t = path.join(TKD, k.replace(',', '_') + '.' + x); if (fs.existsSync(t)) fs.unlinkSync(t); }); if (index.cells[k] && !index.cells[k].near && !index.cells[k].far) delete index.cells[k]; };
    if (all) { const want = new Set(list.map(c => c[0] + ',' + c[1])); Object.keys(index.cells).forEach(k => { if (!want.has(k)) drop(k, 'nothing stands in it any more'); }); }
    /* THE GAME STANDS STILL FOR THE BAKE (12-21): its frames (seconds each in the cloud) starved the page between two squares; the probe's own hold parks them */
    await run(`(() => { if (typeof window.__ewRelease === 'function') window.__ewHold = true; })()`);
    for (const [cx, cz] of list) for (const far of [false, true]) {
      const tag = (far ? 'f_' : 'c_') + cx + '_' + cz, ck = cx + ',' + cz; delete GOT[tag];
      const st = await run(`(async () => { const s = window.__ck.bake({ cx: ${cx}, cz: ${cz}, far: ${far} }); const r = await window.__ck.send(${JSON.stringify(tag)}); return s; })()`);
      if (!GOT[tag] || !GOT[tag].meta) { console.log('NOTHING ARRIVED for', tag); continue; }
      if (!st.prims && !st.insts && !st.sprites) { console.log(tag, 'empty'); delete GOT[tag]; dropHalf(ck, far, 'baked empty'); continue; }
      const r = await writeChunk(GOT[tag], path.join(OUT, tag + '.glb')); delete GOT[tag];
      await S.page.evaluate(([tag, ids]) => { window.__ck.keep(tag); window.__ck.ids[tag] = ids; }, [tag, r.ids]); delete r.ids;
      if (r.taken && !far) { const base = path.join(TKD, cx + '_' + cz); fs.writeFileSync(base + '.bin', r.taken.keys); fs.writeFileSync(base + '.json', JSON.stringify({ n: r.taken.n, q: r.taken.q, wit: r.taken.wit })); r.pieces1 = r.taken.n; r.takenStats = r.taken.stats; }
      /* a far look no near piece wears could not be dressed by the loader (the far file is made of the near file's own pieces: never expected) */
      if (far) { const nj = path.join(TKD, cx + '_' + cz + '.json'), NJ = fs.existsSync(nj) ? JSON.parse(fs.readFileSync(nj, 'utf8')) : null, W = NJ ? NJ.wit : {};
        /* a far look the near table does not know (a glow whose strength moved between the two bakes): its piece is found in the near table by its place */
        if (NJ && r.taken && r.lookIds.some(id => !W[id])) { const nb = fs.readFileSync(path.join(TKD, cx + '_' + cz + '.bin')), nk = new Int32Array(Uint8Array.from(nb).buffer), at = new Map(); for (let i = NJ.n - 1; i >= 0; i--) at.set(nk[i * 4] + ',' + nk[i * 4 + 1] + ',' + nk[i * 4 + 2] + ',' + nk[i * 4 + 3], i);
          const fk = new Int32Array(Uint8Array.from(r.taken.keys).buffer); let add = 0;
          r.lookIds.forEach(id => { if (W[id] || !r.taken.wit[id]) return; r.taken.wit[id].forEach(w => { const e = at.get(fk[w[0] * 4] + ',' + fk[w[0] * 4 + 1] + ',' + fk[w[0] * 4 + 2] + ',' + fk[w[0] * 4 + 3]); if (e != null) { (W[id] || (W[id] = [])).push([e, w[1], w[2]]); add++; } }); });
          if (add) fs.writeFileSync(nj, JSON.stringify(NJ)); }
        const miss = r.lookIds.filter(id => !W[id]); if (miss.length) r.bad = (r.bad || []).concat(miss.map(id => 'far look ' + id + ' has no piece in the near table')); }
      delete r.taken; delete r.lookIds;
      (index.cells[ck] || (index.cells[ck] = {}))[far ? 'far' : 'near'] = r;
      console.log(tag, JSON.stringify(r));
    }
    await run(`(() => { if (typeof window.__ewRelease === 'function') window.__ewRelease(); })()`);
    writeTaken(index);
    /* THE STAMP: what the room was built from at this bake (the game's loader compares it: a city that changed is drawn the old way until baked again) */
    { const stp = await run(`ThreeRenderer.chunks('stamp')`); if (index.stamp && index.stamp !== stp && !all) console.log('THE CITY CHANGED SINCE THE OTHER SQUARES WERE BAKED (stamp ' + index.stamp + ' -> ' + stp + '): bake --cells=all'); index.stamp = stp; }
    if (all) index.complete = true; else if (!index.complete) index.complete = false;
    index.at = new Date().toISOString(); fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index, null, 1));
    console.log('index:', Object.keys(index.cells).length, 'squares ·', JSON.stringify(index.taken), index.complete ? '· the whole room' : '· PART of the room');
  };
  const parseCells = async (s) => s === 'all' ? run(`window.__ck.cells()`) : String(s).split(';').filter(Boolean).map(c => c.split(',').map(Number));
  let baked = []; if (flag('cells', false)) { baked = await parseCells(flag('cells', '')); await bakeCells(baked, flag('cells', '') === 'all'); }
  /* --proof [--views=<file.json>]: each view four times (the live city, the baked squares' pieces taken out, the chunk FILES read back in their place, the live
     city again), the clock held; then the count of pixels that differ and a side-by-side picture a view (live | chunk | where they differ) */
  const proof = async (cells, views) => {
    const { PNG } = require('pngjs'), tags = cells.map(c => 'c_' + c[0] + '_' + c[1]), PD = path.join(OUT, 'proof'); fs.mkdirSync(PD, { recursive: true });
    const pass = async (k) => { for (const v of views) { await run(`window.__ck.view(${JSON.stringify(v)})`); await S.page.screenshot({ path: path.join(PD, v.name + '_' + k + '.png'), timeout: 240000 }); } lap('pictures: ' + k); };
    await pass('live');
    console.log('taken out', JSON.stringify(await run(`(${JSON.stringify(tags)}).map(t => window.__ck.live(t, false))`))); await pass('out');
    const stood = await run(`(async () => { const o = []; for (const t of ${JSON.stringify(tags)}) o.push(await window.__ck.stand(t, 'https://ewchunk.test/')); return o; })()`); console.log('read back', JSON.stringify(stood)); await pass('chunk');
    await run(`(${JSON.stringify(tags)}).map(t => [window.__ck.unstand(t), window.__ck.live(t, true)])`); await pass('live2');
    const rd = (f) => PNG.sync.read(fs.readFileSync(f)), res = { at: new Date().toISOString(), cells, readBack: stood, views: {} };
    for (const v of views) { const A = rd(path.join(PD, v.name + '_live.png')), w = A.width, h = A.height, row = { view: v };
      for (const k of ['live2', 'out', 'chunk']) { const Bp = rd(path.join(PD, v.name + '_' + k + '.png')); let n = 0, sum = 0; const D = k === 'chunk' ? new PNG({ width: w * 3, height: h }) : null;
        for (let i = 0; i < w * h; i++) { const d = Math.max(Math.abs(A.data[i * 4] - Bp.data[i * 4]), Math.abs(A.data[i * 4 + 1] - Bp.data[i * 4 + 1]), Math.abs(A.data[i * 4 + 2] - Bp.data[i * 4 + 2])); if (d > 16) n++; sum += d;
          if (D) { const x = i % w, y = (i / w) | 0, q = Math.min(255, d * 4); for (const [off, src] of [[0, A.data], [w, Bp.data]]) { const o = (y * w * 3 + x + off) * 4; D.data[o] = src[i * 4]; D.data[o + 1] = src[i * 4 + 1]; D.data[o + 2] = src[i * 4 + 2]; D.data[o + 3] = 255; } const o2 = (y * w * 3 + x + 2 * w) * 4; D.data[o2] = D.data[o2 + 1] = D.data[o2 + 2] = q; D.data[o2 + 3] = 255; } }
        row[k] = { differPct: +(n / (w * h) * 100).toFixed(3), mean: +(sum / (w * h)).toFixed(3) }; if (D) fs.writeFileSync(path.join(PD, v.name + '_side.png'), PNG.sync.write(D)); }
      res.views[v.name] = row; console.log('PROOF', v.name, 'live again ' + row.live2.differPct + ' % · pieces out ' + row.out.differPct + ' % · chunk ' + row.chunk.differPct + ' % of pixels differ'); }
    fs.writeFileSync(path.join(PD, 'proof.json'), JSON.stringify(res, null, 1));
  };
  const viewsFor = (cells) => { if (flag('views', false)) return JSON.parse(fs.readFileSync(String(flag('views', '')), 'utf8')); const o = []; cells.forEach(([cx, cz]) => [0, 90, 180, 270].forEach(f => o.push({ name: 'c' + cx + '_' + cz + '_' + f, x: cx * 96 + 48, z: cz * 96 + 48, y: 35, face: f, pitch: -0.6, fp: true, dist: 4 }))); return o; };
  if (flag('proof', false) && baked.length) await proof(baked, viewsFor(baked));
  /* --serve: the page stays open; a file <out>/cmd.js is run in the page (its value → cmd.out.json); a first line `// shot <file>` takes a picture after it, `// bake 3,-1;2,-1` bakes squares */
  if (flag('serve', false)) {
    console.log('SERVING', OUT); const cf = path.join(OUT, 'cmd.js');
    for (;;) {
      if (fs.existsSync(path.join(OUT, 'stop'))) { fs.unlinkSync(path.join(OUT, 'stop')); break; }
      if (fs.existsSync(cf)) { const code = fs.readFileSync(cf, 'utf8'); fs.unlinkSync(cf); let r;
        try { const bk = /^\/\/ bake (\S+)/.exec(code); if (bk) { await bakeCells(await parseCells(bk[1]), bk[1] === 'all'); r = 'baked'; } else r = await run(code); } catch (e) { r = { error: String(e && e.stack || e).slice(0, 2000) }; }
        const m = /^\/\/ shot (\S+)/.exec(code); if (m) { try { await S.page.screenshot({ path: path.join(OUT, m[1]), timeout: 180000 }); } catch (e) { r = { r, shotError: String(e.message).slice(0, 200) }; } }
        fs.writeFileSync(path.join(OUT, 'cmd.out.json'), JSON.stringify(r === undefined ? null : r, null, 1)); console.log('ran cmd', JSON.stringify(r === undefined ? null : r).slice(0, 300)); }
      await sleep(400);
    }
  }
  console.log('ERRORS', JSON.stringify(S.errs.slice(0, 8)));
  await S.browser.close();
})().catch(e => { console.error('FAIL', e && e.stack || e); process.exit(1); });
