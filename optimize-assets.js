#!/usr/bin/env node
// optimize-assets.js — OPEN_WORLD_PLAN §6.1 / Phase 9 (2026-09-27): compress the game's GLBs offline.
//
//     npm run optimize -- <dir-or-file> [...]      # writes <name>.opt.glb beside each <name>.glb
//     npm run optimize -- <dir> --out <mirror>     # writes them into a mirror of <dir> instead
//     npm run optimize -- <dir> --size 2048        # the texture cap (default 1024)
//     npm run optimize -- <dir> --force            # redo files whose .opt.glb is already newer
//     npm run optimize -- <dir> --dry-run          # list what would be done
//     npm run optimize -- <dir> --check            # parse every result with the game's own three r128
//                                                  #   GLTFLoader + MeshoptDecoder and compare it to the original
//     npm run optimize -- <dir> --lod              # ALSO bake the LOD levels (OPEN_WORLD_PLAN Phase 10):
//                                                  #   <name>.lod1.glb + <name>.lod2.glb beside each prop GLB
//     npm run optimize -- <dir> --ktx2             # the textures as KTX2 / Basis (RENDERER_PLAN R3) instead of WebP:
//                                                  #   they stay compressed ON the GPU (4-8x less video memory)
//     npm run optimize -- <dir> --ktx2 uastc       # every texture UASTC (sharper, ~5x bigger download than etc1s)
//     npm run optimize -- <dir> --lossless         # THE LOSSLESS REPACK (2026-11-14): the file exactly as it is once decoded
//                                                  #   (meshopt on the views in place, PNG → lossless WebP, pixel- and byte-checked);
//                                                  #   the one for the creator's data files and anything whose look must not move
//     npm run optimize -- <mirror>/Assets --flat <mirror>/Assets/opt --root <mirror>
//                                                  # every result in ONE folder (one upload), named <hash>_<name>.opt.glb,
//                                                  #   plus alt.json there: { "<original bucket path>": "<copy's bucket path>" }
//                                                  #   that manifest-assets.js folds into the manifest's `alt` map
//
// Repo-only tooling: not a game file, never uploaded to R2. Needs (once, not saved in package.json so CI and
// the server stay lean):
//     npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp
// and, for --check, three@0.128.0 as well; for --ktx2, ktx2-encoder too (the Basis Universal encoder as WebAssembly, no
// native tool to install):
//     npm i --no-save ktx2-encoder@0.6
//
// What a file gets: dedup + prune, the animation resampled (lossless), the textures to WebP at most <size> px
// (EXT_texture_webp), then meshopt (reorder + EXT_meshopt_compression on the FLOAT attributes). NOT done, on purpose:
// quantization (three r128 reads a normalized-int position / skin weight raw on the CPU: raycasts, bounds and the
// CPU-skinned rig bounds would all break),
// instancing (three r128's loader has no EXT_mesh_gpu_instancing), join / flatten (they would move the bones and nodes
// the rigs and the animation retarget look up by name), simplify on the file itself (the look stays the author's).
// A result that isn't at least 5 % smaller is not written (the original stays the one the game loads).
//
// THE LOD LEVELS (--lod, OPEN_WORLD_PLAN Phase 10, 2026-09-27): a PROP (no skin, no morph, no animation, at least
// LOD_MIN_TRIS triangles) also gets `<name>.lod1.glb` (~LOD_RATIOS[0] of its triangles) and `<name>.lod2.glb`
// (~LOD_RATIOS[1]): welded, simplified with meshoptimizer (the UV seams and the borders kept), meshopt-compressed like
// the .opt.glb (no quantize) and with NO TEXTURES: the game takes only the GEOMETRY of a level and draws it with the
// full file's own materials (three-renderer.js THE LOD LEVELS), so a level costs no second texture in memory. A
// level that doesn't drop at least LOD_MIN_DROP of the triangles above it is not written. The meshes keep their
// names and their order (the game pairs level meshes with the full file's by both, and refuses a file that differs).
//
// THE KTX2 TEXTURES (--ktx2, RENDERER_PLAN R3, 2026-10-02): the .opt.glb's textures become KHR_texture_basisu (KTX2,
// mipmaps baked in, sizes rounded to a multiple of 4). Colour slots (base colour, emissive, any *Color slot) are ETC1S at
// the top quality, sRGB; occlusion / metal-rough ETC1S linear; normal maps UASTC + zstd at most 1024 px, linear (ETC1S smears
// normals; UASTC's RDO pass costs ~100 s a texture, so it is off). `--ktx2 uastc` makes every slot UASTC at full size. The game transcodes them in a worker to the GPU's own format (BC1/BC3/BC7 on a
// Mac, ASTC/ETC2 on phones); a browser that can't (no transcoder, no sRGB variant of its format) loads the ORIGINAL
// .glb, never the .opt.glb: manifest-assets.js flags a KTX2 .opt.glb (a third field, 1) so the game can tell.
//
// The game picks a `.opt.glb` up through ASSET_MANIFEST.json (manifest-assets.js): upload the .opt.glb files
// beside the originals on R2, regenerate the manifest, deploy. The originals stay on R2 (the fallback).

'use strict';

const fs = require('fs');
const path = require('path');

const OPT_SUFFIX = '.opt.glb';
const MIN_GAIN = 0.05;
/* THE LOD LEVELS (Phase 10): the share of the full file's triangles each level keeps, the simplifier's error budget
   (a fraction of the mesh's size), the smallest prop worth levels, the least drop a level must make over the one above */
const LOD_RATIOS = [0.25, 0.06], LOD_ERRORS = [0.004, 0.02], LOD_MIN_TRIS = 3000, LOD_MIN_DROP = 0.3;

function optName(file) { return file.replace(/\.glb$/i, OPT_SUFFIX); }
function lodName(file, level) { return file.replace(/\.glb$/i, '.lod' + level + '.glb'); }
function isDerived(file) { return /\.(opt|lod\d)\.glb$/i.test(file); }
function isSource(file) { return /\.glb$/i.test(file) && !isDerived(file); }

function walk(p, out) {
    let st; try { st = fs.statSync(p); } catch (e) { return out; }
    if (st.isDirectory()) {
        for (const n of fs.readdirSync(p).sort()) { if (n === 'node_modules' || n.startsWith('.')) continue; walk(path.join(p, n), out); }
    } else if (isSource(p)) out.push(p);
    return out;
}

function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 2 : 1) + ' MB'; }

function parseArgs(argv) {
    const o = { inputs: [], out: null, size: 2048, force: false, dry: false, check: false, lod: false, ktx2: null, flat: null, root: null, lossless: false };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--out') o.out = argv[++i];
        else if (a === '--size') o.size = Math.max(64, parseInt(argv[++i], 10) || 2048);
        else if (a === '--force') o.force = true;
        else if (a === '--dry-run') o.dry = true;
        else if (a === '--check') o.check = true;
        else if (a === '--lod') o.lod = true;
        else if (a === '--lossless') o.lossless = true;
        else if (a === '--gpu') o.gpu = true;
        else if (a === '--flat') o.flat = argv[++i];
        else if (a === '--root') o.root = argv[++i];
        else if (a === '--ktx2') o.ktx2 = /^(etc1s|uastc)$/i.test(argv[i + 1] || '') ? argv[++i].toLowerCase() : 'etc1s';
        else o.inputs.push(a);
    }
    return o;
}

/* --flat: the bucket path of a source (relative to the mirror root, forward slashes) and its copy's flat file name */
function bucketKey(src, root) { return path.relative(path.resolve(root), path.resolve(src)).split(path.sep).join('/'); }
function flatName(key) {
    const h = require('crypto').createHash('sha1').update(key).digest('hex').slice(0, 8);
    return h + '_' + path.basename(key).replace(/\.glb$/i, '').replace(/[^A-Za-z0-9._-]+/g, '_') + OPT_SUFFIX;
}

/* where a source's result goes: beside it, or at the same relative path under --out (namer: optName or a level's) */
function targetFor(src, root, out, namer) {
    namer = namer || optName;
    if (!out) return namer(src);
    const rel = path.relative(root, src);
    return path.join(out, namer(rel));
}

async function loadKtx(D) {
    try { D.ktx = await import('ktx2-encoder'); return D; }
    catch (e) {
        console.error('optimize: --ktx2 needs the Basis encoder (' + (e && e.message ? e.message.split('\n')[0] : e) + ').\nRun once:\n    npm i --no-save ktx2-encoder@0.6');
        process.exit(1);
    }
}

function loadDeps() {
    try {
        const core = require('@gltf-transform/core');
        const ext = require('@gltf-transform/extensions');
        const fn = require('@gltf-transform/functions');
        const mo = require('meshoptimizer');
        const sharp = require('sharp');
        return { core, ext, fn, mo, sharp };
    } catch (e) {
        console.error('optimize: missing tools (' + (e && e.message ? e.message.split('\n')[0] : e) + ').\nRun once:\n'
            + '    npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer sharp');
        process.exit(1);
    }
}

/* THE KTX2 TEXTURES (R3): the slots a texture fills (baseColorTexture, normalTexture, ...) */
function texSlots(tex, root) {
    return [...new Set(tex.getGraph().listParentEdges(tex).filter(e => e.getParent() !== root).map(e => e.getName()))];
}
const KTX_COLOR_SLOT = /color|emissive|diffuse/i, KTX_NORMAL_SLOT = /normal/i, KTX_NORMAL_MAX = 1024;
/* every PNG / JPEG / WebP texture of doc → KTX2 (sharp decodes and fits it under `size`, a multiple of 4 each way) */
async function ktx2Textures(D, doc, size, mode) {
    const { sharp, ktx } = D;
    let n = 0;
    for (const tex of doc.getRoot().listTextures()) {
        const mime = tex.getMimeType(), img = tex.getImage();
        if (!img || !/^image\/(png|jpeg|webp)$/.test(mime)) continue;
        const slots = texSlots(tex, doc.getRoot()), color = slots.some(s => KTX_COLOR_SLOT.test(s)), normal = !color && slots.some(s => KTX_NORMAL_SLOT.test(s));
        const meta = await sharp(img).metadata();
        let w = meta.width || 4, h = meta.height || 4;
        const uastc = mode === 'uastc' || normal;
        const k = Math.min(1, (uastc && mode !== 'uastc' ? Math.min(size, KTX_NORMAL_MAX) : size) / Math.max(w, h));
        w = Math.max(4, Math.round(w * k / 4) * 4); h = Math.max(4, Math.round(h * k / 4) * 4);
        const raw = await sharp(img).resize(w, h, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
        const opts = {
            isUASTC: uastc, generateMipmap: true, enableDebug: false,
            isPerceptual: color, isSetKTX2SRGBTransferFunc: color, isNormalMap: normal,
            imageDecoder: async () => ({ data: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength), width: w, height: h })
        };
        if (uastc) Object.assign(opts, { needSupercompression: true, uastcLDRQualityLevel: 1 });
        else Object.assign(opts, { qualityLevel: 255, compressionLevel: 2 });
        const out = await ktx.encodeToKTX2(new Uint8Array(img), opts);
        tex.setImage(new Uint8Array(out)).setMimeType('image/ktx2');
        if (tex.getURI()) tex.setURI(tex.getURI().replace(/\.(png|jpe?g|webp)$/i, '') + '.ktx2');
        n++;
    }
    if (n) doc.createExtension(D.ext.KHRTextureBasisu).setRequired(true);
    return n;
}

async function optimizeOne(D, io, src, dst, size, ktx2) {
    const { fn, mo, sharp } = D;
    const doc = await io.read(src);
    const steps = [fn.dedup(), fn.prune({ keepLeaves: true, keepAttributes: true }), fn.resample()];
    if (doc.getRoot().listTextures().length) {
        if (ktx2) await ktx2Textures(D, doc, size, ktx2);
        else steps.push(fn.textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size] }));
    }
    /* meshopt WITHOUT quantizing: three r128 reads a normalized-int attribute raw on the CPU (BufferAttribute.getX,
       Vector3.fromBufferAttribute), so a quantized POSITION / skinWeight breaks every raycast, computeBoundingBox and
       the CPU-skinned bounds the renderer scales rigs by. Float attributes are compressed losslessly (reorder + the
       meshopt byte codec); the textures are where the megabytes are. */
    steps.push(fn.reorder({ encoder: mo.MeshoptEncoder, target: 'size' }));
    await doc.transform(...steps);
    if (doc.getRoot().listAccessors().length) {
        doc.createExtension(D.ext.EXTMeshoptCompression).setRequired(true)
            .setEncoderOptions({ method: D.ext.EXTMeshoptCompression.EncoderMethod.QUANTIZE });   // no quantize() ran, so every filter is NONE: lossless
    }
    const bytes = await io.writeBinary(doc);
    return Buffer.from(bytes);
}

/* ══ THE LOSSLESS REPACK (--lossless, 2026-11-14, mondo: "make optimized versions of all of the glbs that dont have one yet") ══
   The same file, byte for byte once decoded: no gltf-transform round trip (it interleaves, pads a 3-byte attribute to 4 —
   three then hands the game an InterleavedBufferAttribute whose .array is not the attribute — reorders vertices, dedups
   and prunes accessors the creator's data files reach by range or by vertex). Every bufferView keeps its place, its stride
   and its accessors; only its BYTES are stored smaller:
   - a vertex / animation / matrix view whose stride is a multiple of 4: EXT_meshopt_compression ATTRIBUTES, filter NONE
     (the meshopt byte codec: lossless); an index view (u16 / u32): INDICES (the plain sequence codec: the triangle list
     comes back in the same order, not even rotated). Anything else (a 3- or 6-byte custom attribute of the creator's
     clothes, a u8 index, a view two kinds of accessor share) stays as it is.
   - a PNG texture: WebP LOSSLESS (`exact`: the colour under a clear pixel kept too), kept only when every pixel decodes
     back identical and it is smaller; a 16-bit or colour-profiled PNG stays PNG. A JPEG stays the same JPEG (re-coding a
     JPEG either loses or grows).
   - a file that is already compressed (meshopt, Draco, WebP, KTX2) or keeps its data outside the GLB is left alone.
   losslessVerify() decodes the result with meshoptimizer's own decoder and compares every view and every texture's pixels
   to the original; main() writes nothing that fails it. */
const LL_SKIP_EXT = /^(EXT_meshopt_compression|KHR_draco_mesh_compression|EXT_texture_webp|KHR_texture_basisu|EXT_texture_avif)$/;
function glbParse(buf) {
    if (buf.length < 20 || buf.readUInt32LE(0) !== 0x46546C67 || buf.readUInt32LE(16) !== 0x4E4F534A) return null;
    const jl = buf.readUInt32LE(12), json = JSON.parse(buf.slice(20, 20 + jl).toString('utf8'));
    let bin = null, o = 20 + jl;
    if (o + 8 <= buf.length && buf.readUInt32LE(o + 4) === 0x004E4942) bin = buf.slice(o + 8, o + 8 + buf.readUInt32LE(o));
    return { json, bin };
}
function glbWrite(json, bin) {
    let js = Buffer.from(JSON.stringify(json), 'utf8');
    if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
    if (bin && bin.length % 4) bin = Buffer.concat([bin, Buffer.alloc(4 - bin.length % 4)]);
    const total = 12 + 8 + js.length + (bin ? 8 + bin.length : 0), h = Buffer.alloc(12), jh = Buffer.alloc(8);
    h.writeUInt32LE(0x46546C67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(total, 8);
    jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4E4F534A, 4);
    const parts = [h, jh, js];
    if (bin) { const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004E4942, 4); parts.push(bh, bin); }
    return Buffer.concat(parts);
}
const LL_COMP = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, LL_NUM = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
/* what reads each bufferView: { sizes: Set of element sizes, idx: used as primitive indices, other: used otherwise, offs: [byteOffset...] } */
function llViewUse(json) {
    const use = (json.bufferViews || []).map(() => ({ sizes: new Set(), idx: false, other: false, offs: [] }));
    const idxAcc = new Set();
    (json.meshes || []).forEach(m => (m.primitives || []).forEach(p => { if (p.indices != null) idxAcc.add(p.indices); }));
    (json.accessors || []).forEach((a, ai) => {
        if (a.bufferView != null && use[a.bufferView]) {
            const u = use[a.bufferView]; u.sizes.add((LL_COMP[a.componentType] || 0) * (LL_NUM[a.type] || 0)); u.offs.push(a.byteOffset || 0);
            if (idxAcc.has(ai)) u.idx = true; else u.other = true;
        }
        if (a.sparse) {   // the sparse side views: read as their own element sizes
            const si = a.sparse.indices, sv = a.sparse.values;
            if (si && use[si.bufferView]) { use[si.bufferView].sizes.add(LL_COMP[si.componentType] || 0); use[si.bufferView].offs.push(si.byteOffset || 0); use[si.bufferView].idx = true; }
            if (sv && use[sv.bufferView]) { use[sv.bufferView].sizes.add((LL_COMP[a.componentType] || 0) * (LL_NUM[a.type] || 0)); use[sv.bufferView].offs.push(sv.byteOffset || 0); use[sv.bufferView].other = true; }
        }
    });
    return use;
}
async function losslessOne(D, buf) {
    const { mo, sharp } = D;
    const g = glbParse(buf);
    if (!g) return { skip: 'not a GLB' };
    const J = JSON.parse(JSON.stringify(g.json)), bin = g.bin;
    const used = (J.extensionsUsed || []).filter(e => LL_SKIP_EXT.test(e));
    if (used.length) return { skip: 'already compressed (' + used.join(', ') + ')' };
    if ((J.buffers || []).length !== 1 || J.buffers[0].uri != null || !bin) return { skip: 'data outside the GLB' };
    if ((J.images || []).some(im => im.uri != null)) return { skip: 'a texture outside the GLB' };
    const views = J.bufferViews || [], use = llViewUse(J);
    const imgView = new Map();
    (J.images || []).forEach((im, i) => { if (im.bufferView != null) imgView.set(im.bufferView, i); });
    /* the textures: PNG → lossless WebP, pixel-checked */
    const newImg = new Map(), webpImgs = new Set();
    for (const [bv, ii] of imgView) {
        const im = J.images[ii]; if (im.mimeType !== 'image/png') continue;
        const v = views[bv], src = bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
        let meta; try { meta = await sharp(src).metadata(); } catch (e) { continue; }
        if (meta.depth !== 'uchar' || meta.hasProfile || meta.icc) continue;
        let out; try { out = await sharp(src).webp({ lossless: true, exact: true, effort: 4 }).toBuffer(); } catch (e) { continue; }
        if (out.length > src.length * (1 - MIN_GAIN)) continue;
        const a = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), b = await sharp(out).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        if (a.info.width !== b.info.width || a.info.height !== b.info.height || Buffer.compare(a.data, b.data) !== 0) continue;
        newImg.set(bv, out); webpImgs.add(ii);
    }
    /* the views: meshopt where it is exact, else the same bytes */
    const pieces = [], fbIdx = J.buffers.length;
    let fbLen = 0, mopt = 0;
    for (let i = 0; i < views.length; i++) {
        const v = views[i], off = v.byteOffset || 0, raw = bin.slice(off, off + v.byteLength);
        if (newImg.has(i)) { pieces.push({ i, data: newImg.get(i) }); continue; }
        if (imgView.has(i) || v.extensions) { pieces.push({ i, data: raw }); continue; }
        const u = use[i];
        let mode = null, stride = 0;
        if (u.sizes.size === 1 && !(u.idx && u.other)) {
            const es = [...u.sizes][0];
            if (u.idx && v.byteStride == null && (es === 2 || es === 4)) { mode = 'INDICES'; stride = es; }
            else if (!u.idx) { stride = v.byteStride || es; if (stride % 4 || stride > 256 || (v.byteStride == null && u.offs.some(x => x % stride))) stride = 0; else mode = 'ATTRIBUTES'; }
        }
        if (!mode || !stride || v.byteLength % stride) { pieces.push({ i, data: raw }); continue; }
        const count = v.byteLength / stride;
        let enc;
        try { enc = Buffer.from(mo.MeshoptEncoder.encodeGltfBuffer(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength), count, stride, mode)); }
        catch (e) { pieces.push({ i, data: raw }); continue; }
        if (enc.length > raw.length * (1 - MIN_GAIN)) { pieces.push({ i, data: raw }); continue; }
        pieces.push({ i, data: enc, mo: { stride, count, mode } }); mopt++;
    }
    if (!mopt && !newImg.size) return { skip: 'nothing smaller' };
    /* the new BIN, each view 4-aligned; a meshopt view's plain bytes live in the fallback buffer (never fetched) */
    const chunks = []; let pos = 0;
    for (const p of pieces) {
        if (pos % 4) { chunks.push(Buffer.alloc(4 - pos % 4)); pos += 4 - pos % 4; }
        const v = views[p.i];
        if (p.mo) {
            if (fbLen % 4) fbLen += 4 - fbLen % 4;
            v.extensions = Object.assign({}, v.extensions || {}, { EXT_meshopt_compression: { buffer: 0, byteOffset: pos, byteLength: p.data.length, byteStride: p.mo.stride, count: p.mo.count, mode: p.mo.mode } });
            v.buffer = fbIdx; v.byteOffset = fbLen; fbLen += v.byteLength;
        } else { v.buffer = 0; v.byteOffset = pos; v.byteLength = p.data.length; }
        chunks.push(p.data); pos += p.data.length;
    }
    if (pos % 4) chunks.push(Buffer.alloc(4 - pos % 4));
    const nb = Buffer.concat(chunks);
    J.buffers[0].byteLength = nb.length;
    const addExt = (name) => { J.extensionsUsed = J.extensionsUsed || []; J.extensionsRequired = J.extensionsRequired || []; if (J.extensionsUsed.indexOf(name) < 0) J.extensionsUsed.push(name); if (J.extensionsRequired.indexOf(name) < 0) J.extensionsRequired.push(name); };
    if (mopt) { J.buffers.push({ byteLength: fbLen, extensions: { EXT_meshopt_compression: { fallback: true } } }); addExt('EXT_meshopt_compression'); }
    if (webpImgs.size) {
        webpImgs.forEach(ii => { J.images[ii].mimeType = 'image/webp'; });
        (J.textures || []).forEach(t => { if (t.source != null && webpImgs.has(t.source)) { t.extensions = Object.assign({}, t.extensions || {}, { EXT_texture_webp: { source: t.source } }); delete t.source; } });
        addExt('EXT_texture_webp');
    }
    return { buf: glbWrite(J, nb), views: mopt, images: newImg.size };
}
/* the proof: every view decodes to the original bytes, every texture to the original pixels, the JSON is the original's
   but for the fields the repack owns → null when exact, else what differs */
async function losslessVerify(D, srcBuf, optBuf) {
    const { mo, sharp } = D;
    const A = glbParse(srcBuf), B = glbParse(optBuf);
    if (!A || !B) return 'does not parse';
    const va = A.json.bufferViews || [], vb = B.json.bufferViews || [];
    if (va.length !== vb.length) return 'view count ' + va.length + ' → ' + vb.length;
    for (let i = 0; i < va.length; i++) {
        const a = va[i], b = vb[i], ra = A.bin.slice(a.byteOffset || 0, (a.byteOffset || 0) + a.byteLength);
        const imA = (A.json.images || []).findIndex(im => im.bufferView === i);
        const m = b.extensions && b.extensions.EXT_meshopt_compression;
        let rb;
        if (m) {
            const out = new Uint8Array(m.count * m.byteStride);
            mo.MeshoptDecoder.decodeGltfBuffer(out, m.count, m.byteStride, new Uint8Array(B.bin.buffer, B.bin.byteOffset + m.byteOffset, m.byteLength), m.mode, m.filter);
            rb = Buffer.from(out);
            if (b.byteLength !== a.byteLength) return 'view ' + i + ' length';
        } else rb = B.bin.slice(b.byteOffset || 0, (b.byteOffset || 0) + b.byteLength);
        if ((a.byteStride || null) !== (b.byteStride || null)) return 'view ' + i + ' stride ' + a.byteStride + ' → ' + b.byteStride;
        if (imA >= 0 && B.json.images[imA].mimeType !== A.json.images[imA].mimeType) {
            const x = await sharp(ra).ensureAlpha().raw().toBuffer(), y = await sharp(rb).ensureAlpha().raw().toBuffer();
            if (Buffer.compare(x, y) !== 0) return 'texture ' + imA + ' pixels differ';
        } else if (Buffer.compare(ra, rb) !== 0) return 'view ' + i + ' bytes differ';
    }
    /* the JSON: everything but the repack's own fields is the original's */
    const strip = (j, webp) => {
        const c = JSON.parse(JSON.stringify(j));
        delete c.extensionsUsed; delete c.extensionsRequired; c.buffers = (c.buffers || []).slice(0, 1).map(b => ({}));
        (c.bufferViews || []).forEach(v => { delete v.buffer; delete v.byteOffset; delete v.byteLength; if (v.extensions) { delete v.extensions.EXT_meshopt_compression; if (!Object.keys(v.extensions).length) delete v.extensions; } });
        (c.images || []).forEach(im => { delete im.mimeType; });
        (c.textures || []).forEach(t => { if (t.extensions && t.extensions.EXT_texture_webp) { t.source = t.extensions.EXT_texture_webp.source; delete t.extensions.EXT_texture_webp; if (!Object.keys(t.extensions).length) delete t.extensions; } });
        const canon = x => Array.isArray(x) ? '[' + x.map(canon).join(',') + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}' : JSON.stringify(x);
        return canon(c);   // (key order free: a texture's source comes back last)
    };
    if (strip(A.json) !== strip(B.json)) return 'the JSON differs beyond the repack';
    return null;
}

/* the triangles a document draws (indexed or not; TRIANGLES mode only) */
function docTris(doc) {
    let n = 0;
    for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
        if (prim.getMode() !== 4) continue;
        const idx = prim.getIndices(), pos = prim.getAttribute('POSITION');
        n += Math.floor((idx ? idx.getCount() : (pos ? pos.getCount() : 0)) / 3);
    }
    return n;
}
/* is this file a prop the LOD levels may simplify? (a rig, a morph or a clip keeps its full mesh everywhere) */
function lodEligible(doc) {
    const root = doc.getRoot();
    if (root.listSkins().length || root.listAnimations().length) return false;
    for (const mesh of root.listMeshes()) for (const prim of mesh.listPrimitives()) if (prim.listTargets().length) return false;
    return docTris(doc) >= LOD_MIN_TRIS;
}
/* one LOD level of src: the geometry only (every texture dropped), welded + simplified to `ratio`, meshopt, no quantize.
   → { buf, tris, full } or null (not a prop, or the level would not drop enough) */
async function lodOne(D, io, src, ratio, error, prevTris) {
    const { fn, mo, ext } = D;
    const doc = await io.read(src);
    if (!lodEligible(doc)) return null;
    const full = docTris(doc);
    doc.getRoot().listTextures().forEach(t => t.dispose());   // the game draws a level with the full file's materials
    await doc.transform(
        fn.dedup(),
        fn.weld(),
        fn.simplify({ simplifier: mo.MeshoptSimplifier, ratio, error, lockBorder: false }),
        fn.prune({ keepLeaves: true, keepAttributes: true }),
        fn.reorder({ encoder: mo.MeshoptEncoder, target: 'size' })
    );
    const tris = docTris(doc);
    if (tris > (prevTris || full) * (1 - LOD_MIN_DROP)) return null;
    if (doc.getRoot().listAccessors().length) doc.createExtension(ext.EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: ext.EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    return { buf: Buffer.from(await io.writeBinary(doc)), tris, full };
}
/* the mesh names in the order three r128's GLTFLoader walks them — what the game pairs a level's meshes by */
function meshOrder(THREE, scene) { const out = []; scene.traverse(n => { if (n.isMesh) out.push(n.name || ''); }); return out; }

/* --check: parse with the game's loader (three r128 + the decoder index.html loads) and compare to the original */
function makeChecker() {
    let THREE;
    try { THREE = require('three'); } catch (e) { return null; }
    if (!/^0\.128\./.test(require('three/package.json').version)) { console.warn('optimize: --check wants three@0.128.0 (the game\'s release); found ' + require('three/package.json').version); }
    const vm = require('vm');
    const c = { THREE, console, TextDecoder, URL, Blob, setTimeout, clearTimeout, performance, WebAssembly, self: null, window: null };
    c.self = c; c.window = c;
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(require.resolve('three/examples/js/loaders/GLTFLoader.js'), 'utf8'), c);
    vm.runInContext(fs.readFileSync(require.resolve('three/examples/js/libs/meshopt_decoder.js'), 'utf8') + '\nthis.MeshoptDecoder = MeshoptDecoder;', c);
    /* Node has no <img>: a texture becomes an empty Texture (the geometry, the bones and the clips are what's compared) */
    THREE.TextureLoader.prototype.load = function (url, onLoad) { const t = new THREE.Texture(); if (onLoad) setTimeout(() => onLoad(t), 0); return t; };
    THREE.ImageBitmapLoader && (THREE.ImageBitmapLoader.prototype.load = THREE.TextureLoader.prototype.load);
    /* a KTX2 texture (--ktx2) becomes an empty texture the same way */
    const ktxStub = { load: THREE.TextureLoader.prototype.load, detectSupport() { return this; } };
    /* the loader's WebP probe (EXT_texture_webp) loads a 1-px image: every browser the game runs on decodes WebP */
    c.Image = function () { const im = this; im.height = 1; Object.defineProperty(im, 'src', { set() { setTimeout(() => im.onload && im.onload(), 0); } }); };
    const parse = buf => new Promise((ok, fail) => {
        const l = new THREE.GLTFLoader(); l.setMeshoptDecoder(c.MeshoptDecoder);
        if (l.setKTX2Loader) l.setKTX2Loader(ktxStub);
        l.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', ok, fail);
    });
    /* the bounds the renderer measures: world positions, CPU-skinned for a rig (r128's own boneTransform) */
    function bounds(scene, s) {
        const box = new THREE.Box3(), v = new THREE.Vector3();
        scene.updateMatrixWorld(true);
        scene.traverse(n => {
            if (!n.isMesh || !n.geometry.attributes.position) return;
            const A = n.geometry.attributes;
            ['position', 'normal', 'skinWeight'].forEach(k => { if (A[k] && A[k].normalized) s.cpuRaw.push(k); });
            if (n.isSkinnedMesh) n.skeleton.update();
            const P = A.position, step = Math.max(1, Math.floor(P.count / 20000));
            for (let i = 0; i < P.count; i += step) {
                if (n.isSkinnedMesh) n.boneTransform(i, v); else v.fromBufferAttribute(P, i);
                box.expandByPoint(v.applyMatrix4(n.matrixWorld));
            }
        });
        return box;
    }
    function sum(g) {
        const s = { meshes: 0, skinned: 0, bones: 0, verts: 0, clips: (g.animations || []).length, tracks: 0, cpuRaw: [] };
        const box = bounds(g.scene, s);
        g.scene.traverse(n => { if (n.isMesh) { s.meshes++; s.verts += n.geometry.attributes.position ? n.geometry.attributes.position.count : 0; } if (n.isSkinnedMesh) s.skinned++; if (n.isBone) s.bones++; });
        (g.animations || []).forEach(a => { s.tracks += a.tracks.length; });
        s.size = box.isEmpty() ? [0, 0, 0] : box.getSize(new THREE.Vector3()).toArray();
        return s;
    }
    const chk = async (srcBuf, optBuf) => {
        const a = sum(await parse(srcBuf)), b = sum(await parse(optBuf));
        const bad = b.cpuRaw.length ? ['normalized-int ' + [...new Set(b.cpuRaw)].join('/') + ' (three r128 reads it raw on the CPU)'] : [];
        ['meshes', 'skinned', 'bones', 'clips', 'tracks'].forEach(k => { if (a[k] !== b[k]) bad.push(k + ' ' + a[k] + ' → ' + b[k]); });
        const big = Math.max(1e-6, ...a.size);
        a.size.forEach((v, i) => { if (Math.abs(v - b.size[i]) > big * 0.01) bad.push('size ' + a.size.map(x => x.toFixed(3)) + ' → ' + b.size.map(x => x.toFixed(3))); });
        return { ok: !bad.length, bad, a, b };
    };
    /* a LOD level: the same meshes, named and in the same order as the full file's, each with the attributes it has */
    chk.lod = async (srcBuf, lodBuf) => {
        const A = await parse(srcBuf), B = await parse(lodBuf), bad = [];
        const na = meshOrder(THREE, A.scene), nb = meshOrder(THREE, B.scene);
        if (na.join('|') !== nb.join('|')) bad.push('meshes ' + na.length + ' → ' + nb.length + ' (names / order differ)');
        const ma = [], mb = []; A.scene.traverse(n => { if (n.isMesh) ma.push(n); }); B.scene.traverse(n => { if (n.isMesh) mb.push(n); });
        ma.forEach((m, i) => { const l = mb[i]; if (!l) return; Object.keys(m.geometry.attributes).forEach(k => { if (!l.geometry.attributes[k]) bad.push(m.name + ': no ' + k); }); });
        return { ok: !bad.length, bad };
    };
    return chk;
}

async function main() {
    const o = parseArgs(process.argv.slice(2));
    if (!o.inputs.length) { console.error('usage: npm run optimize -- <dir-or-file> [...] [--out <mirror>] [--size 2048] [--force] [--dry-run] [--check] [--lod] [--ktx2 [uastc]]'); process.exit(1); }
    const jobs = [];
    if (o.flat && !o.root) { console.error('optimize: --flat needs --root <the mirror folder that holds Assets/>'); process.exit(1); }
    for (const inp of o.inputs) {
        const root = fs.statSync(inp).isDirectory() ? inp : path.dirname(inp);
        for (const src of walk(inp, [])) {
            if (o.flat && path.resolve(src).startsWith(path.resolve(o.flat) + path.sep)) continue;   // never the copies themselves
            const key = o.flat ? bucketKey(src, o.root) : null;
            jobs.push({ src, root, key, dst: o.flat ? path.join(o.flat, flatName(key)) : targetFor(src, root, o.out) });
        }
    }
    const altFile = o.flat ? path.join(o.flat, 'alt.json') : null, alt = {};
    if (altFile && fs.existsSync(altFile)) { try { Object.assign(alt, JSON.parse(fs.readFileSync(altFile, 'utf8'))); } catch (e) {} }
    const flatPrefix = o.flat ? bucketKey(path.resolve(o.flat), path.resolve(o.root)) + '/' : '';
    /* re-read before each write: several optimizer runs may share one --flat folder */
    const saveAlt = () => {
        if (!altFile) return;
        fs.mkdirSync(o.flat, { recursive: true });
        let cur = {}; try { cur = JSON.parse(fs.readFileSync(altFile, 'utf8')); } catch (e) {}
        for (const j of jobs) if (j.key) { if (alt[j.key]) cur[j.key] = alt[j.key]; else delete cur[j.key]; }
        fs.writeFileSync(altFile, JSON.stringify(cur, null, 1) + '\n');
    };
    if (!jobs.length) { console.log('optimize: no .glb files under ' + o.inputs.join(', ')); return; }
    const todo = jobs.filter(j => o.force || !fs.existsSync(j.dst) || fs.statSync(j.dst).mtimeMs < fs.statSync(j.src).mtimeMs);
    console.log(`optimize: ${jobs.length} GLB, ${todo.length} to do (${jobs.length - todo.length} already have a newer .opt.glb)` + (o.ktx2 ? ` · textures as KTX2 (${o.ktx2 === 'uastc' ? 'all UASTC' : 'ETC1S, normal maps UASTC'}; ~15 s per 2048 px texture)` : ''));
    if (o.dry) { todo.forEach(j => console.log('  ' + j.src + '  →  ' + j.dst)); if (o.lod) console.log('  (and the LOD levels of every prop: <name>.lod1.glb, <name>.lod2.glb)'); return; }
    const D = loadDeps();
    if (o.ktx2) await loadKtx(D);
    await D.mo.MeshoptEncoder.ready; await D.mo.MeshoptDecoder.ready;
    const io = new D.core.NodeIO().registerExtensions(D.ext.ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': D.mo.MeshoptEncoder, 'meshopt.decoder': D.mo.MeshoptDecoder });
    const check = o.check ? makeChecker() : null;
    if (o.check && !check) console.warn('optimize: --check needs three@0.128.0 installed (npm i --no-save three@0.128.0); skipping the check');
    let inB = 0, outB = 0, wrote = 0, kept = 0, failed = 0;
    for (const j of todo) {
        const before = fs.statSync(j.src).size;
        let buf;
        if (o.lossless) {   // THE LOSSLESS REPACK: the same bytes once decoded, proven before it is written
            let r;
            try { r = await losslessOne(D, fs.readFileSync(j.src)); }
            catch (e) { failed++; console.log(`  FAIL  ${j.src}: ${e && e.message ? e.message.split('\n')[0] : e}`); continue; }
            if (r.skip) {
                kept++; console.log(`  keep  ${mb(before).padStart(9)}  ${j.src}  (${r.skip})`);
                try { if (fs.existsSync(j.dst)) fs.unlinkSync(j.dst); } catch (e) {}
                if (j.key && alt[j.key]) { delete alt[j.key]; saveAlt(); }
                continue;
            }
            let bad = null;
            try { bad = await losslessVerify(D, fs.readFileSync(j.src), r.buf); } catch (e) { bad = 'verify: ' + (e && e.message ? e.message : e); }
            if (bad) { failed++; console.log(`  BAD   ${j.src}: ${bad} (not written)`); continue; }
            buf = r.buf;
        } else {
        try { buf = await optimizeOne(D, io, j.src, j.dst, o.size, o.ktx2); }
        catch (e) { failed++; console.log(`  FAIL  ${j.src}: ${e && e.message ? e.message.split('\n')[0] : e}`); continue; }
        }
        /* THE GPU GAIN (--gpu, 2026-12-02, mondo's D.U.M.B. at 1897 of 700 MB): a KTX2 copy whose DOWNLOAD is not smaller still
           holds its sheets compressed on the graphics card (a 2048 x 2048 WebP colour sheet is 22 MB there as RGBA, ~5.6 MB as BC7 /
           ETC with its levels): with --gpu it is kept unless it is more than 3x the original + 2 MB to download. */
        const gpuKeep = o.gpu && o.ktx2 && buf.length <= before * 3 + 2 * 1048576;
        if (!gpuKeep && buf.length > before * (1 - MIN_GAIN)) {
            kept++; console.log(`  keep  ${mb(before).padStart(9)}  ${j.src}  (the result was ${mb(buf.length)}: not worth a second file)`);
            try { if (fs.existsSync(j.dst)) fs.unlinkSync(j.dst); } catch (e) {}
            if (j.key && alt[j.key]) { delete alt[j.key]; saveAlt(); }
            continue;
        }
        if (check) {
            let r; try { r = await check(fs.readFileSync(j.src), buf); } catch (e) { r = { ok: false, bad: ['parse: ' + (e && e.message ? e.message : e)] }; }
            if (!r.ok) { failed++; console.log(`  BAD   ${j.src}: ${r.bad.join('; ')} (not written)`); continue; }
        }
        fs.mkdirSync(path.dirname(j.dst), { recursive: true });
        fs.writeFileSync(j.dst, buf);
        if (j.key) { alt[j.key] = flatPrefix + path.basename(j.dst); saveAlt(); }
        wrote++; inB += before; outB += buf.length;
        console.log(`  ${mb(before).padStart(9)} → ${mb(buf.length).padStart(9)}  ×${(before / buf.length).toFixed(1).padEnd(5)} ${j.dst}`);
    }
    console.log(`optimize: wrote ${wrote}, kept ${kept} originals, ${failed} failed` + (wrote ? ` · ${mb(inB)} → ${mb(outB)} (×${(inB / outB).toFixed(1)})` : ''));
    if (o.lod) {
        /* THE LOD LEVELS: every source (not only the ones whose .opt.glb was redone) whose levels are missing or older */
        let lw = 0, lskip = 0, lbad = 0;
        for (const j of jobs) {
            const srcBuf = fs.readFileSync(j.src), full0 = j.src;
            let prev = 0;
            for (let L = 1; L <= LOD_RATIOS.length; L++) {
                const dst = targetFor(j.src, j.root, o.out, f => lodName(f, L));
                if (!o.force && fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= fs.statSync(j.src).mtimeMs) { prev = 0; continue; }
                let r = null;
                try { r = await lodOne(D, io, full0, LOD_RATIOS[L - 1], LOD_ERRORS[L - 1], prev); }
                catch (e) { lbad++; console.log(`  FAIL  lod${L} ${j.src}: ${e && e.message ? e.message.split('\n')[0] : e}`); break; }
                if (!r) { lskip++; try { if (fs.existsSync(dst)) fs.unlinkSync(dst); } catch (e) {} break; }
                if (check && check.lod) {
                    let c; try { c = await check.lod(srcBuf, r.buf); } catch (e) { c = { ok: false, bad: ['parse: ' + (e && e.message ? e.message : e)] }; }
                    if (!c.ok) { lbad++; console.log(`  BAD   lod${L} ${j.src}: ${c.bad.slice(0, 4).join('; ')} (not written)`); break; }
                }
                fs.mkdirSync(path.dirname(dst), { recursive: true });
                fs.writeFileSync(dst, r.buf);
                lw++; prev = r.tris;
                console.log(`  lod${L}  ${String(r.full).padStart(8)} → ${String(r.tris).padStart(7)} tris  ${mb(r.buf.length).padStart(9)}  ${dst}`);
            }
        }
        console.log(`optimize: ${lw} LOD level(s) written, ${lskip} file(s) not a prop or too small for a level, ${lbad} failed`);
        if (lbad) failed += lbad;
    }
    if (wrote || o.lod) console.log('next: upload the .opt.glb / .lodN.glb files beside their originals on R2, then `npm run manifest -- <bucket mirror>` and `npm run deploy`');
    if (failed) process.exitCode = 1;
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { losslessOne, losslessVerify, glbParse, glbWrite, flatName, bucketKey, optName, lodName, isSource, isDerived, targetFor, parseArgs, walk, OPT_SUFFIX, LOD_RATIOS, LOD_MIN_TRIS, lodEligible, docTris, texSlots };
