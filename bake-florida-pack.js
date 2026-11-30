#!/usr/bin/env node
/* bake-florida-pack.js — THE PSX FLORIDA BEACHFRONT PACK (2026-11-30, mondo's upload
   "free-psx-80s-florida-beachfront-sampler-free-sample.zip": "i have this beach pack to dress the beach and shores").

       node bake-florida-pack.js <unzipped pack>/ps1/glb <out dir>

   The pack (AssetsFactory, "PSX 80s Florida Beachfront 3D Kit", the free sampler: 15 pieces) ships each piece as a GLB already, in two looks
   (`detailed/` and `ps1/`). The game wears the PS1 look. This writes each `SM_Florida_<Name>.glb` as `fl_<name>.glb`, UNCHANGED but for two
   things that carry no art:
     - the pack's collision shells (nodes named `…-colonly`, a Godot convention: a renderer that does not know it draws them as grey boxes)
       are taken out, with their meshes and their bytes;
     - the piece is moved so its foot is on the ground at the origin, the middle of its footprint (the pack hangs a wall or a tile from its
       corner, a lounger from its end).
   Meshes, UVs, materials and pictures are the pack's own (never repainted, never resized; its NEAREST samplers kept).
   No Blender, no packages. Repo-only tooling (never uploaded to R2).
   R2: Assets/world/packs/assetsfactory_psx_florida_beachfront/ · data.js HQ_CATALOGUE_ALL `fl_*` · notes: docs/notes/models-assets.md
   "THE PSX FLORIDA BEACHFRONT PACK". */
const fs = require('fs'), path = require('path');
const [SRC, OUT] = process.argv.slice(2);
if (!SRC || !OUT) { console.error('use: node bake-florida-pack.js <pack>/ps1/glb <out dir>'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });

/* the pack's name -> the game's key */
const NAME = {
    BeachBall: 'beach_ball', BeachLounger: 'beach_lounger', BeachUmbrella: 'beach_umbrella', FireHydrant: 'fire_hydrant',
    HotelCorner_Round: 'hotel_corner_round', HotelFloor_Terrazzo_2m: 'hotel_floor_terrazzo', HotelWallWindow_2m: 'hotel_wall_window',
    HotelWall_Pink_2m: 'hotel_wall_pink', PalmChristmas_Short: 'palm_christmas', PoolDeck_Pink_2m: 'pool_deck_pink',
    PoolFloat_Flamingo: 'pool_float_flamingo', PoolLounger: 'pool_lounger', Road_CenterLine_2m: 'road_centerline', Sidewalk_2m: 'sidewalk',
    Surfboard_Short: 'surfboard_short',
};

function readGlb(file) {
    const b = fs.readFileSync(file);
    if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB: ' + file);
    const jl = b.readUInt32LE(12), json = JSON.parse(b.slice(20, 20 + jl).toString('utf8'));
    const bo = 20 + jl, bl = b.readUInt32LE(bo);
    return { json, bin: b.slice(bo + 8, bo + 8 + bl) };
}
function writeGlb(file, json, bin) {
    let js = Buffer.from(JSON.stringify(json), 'utf8'); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
    if (bin.length % 4) bin = Buffer.concat([bin, Buffer.alloc(4 - bin.length % 4)]);
    const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8);
    const jh = Buffer.alloc(8); jh.writeUInt32LE(js.length, 0); jh.writeUInt32LE(0x4e4f534a, 4);
    const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
    fs.writeFileSync(file, Buffer.concat([head, jh, js, bh, bin]));
}

const rows = [];
for (const f of fs.readdirSync(SRC).filter(f => /^SM_Florida_.+\.glb$/.test(f)).sort()) {
    const stem = f.replace(/^SM_Florida_|\.glb$/g, ''), key = 'fl_' + (NAME[stem] || stem.toLowerCase());
    const { json: j, bin } = readGlb(path.join(SRC, f));
    if ((j.skins || []).length || (j.animations || []).length) throw new Error(f + ': a rig or a clip, not handled');
    /* 1. the collision shells out: keep the nodes that are not `-colonly` (the pack's pieces are flat: every node is a scene root) */
    const keepNode = j.nodes.map(n => !/-colonly$/.test(n.name || ''));
    j.nodes.forEach((n, i) => { if (n.children) throw new Error(f + ': a node tree, not handled (' + n.name + ')'); });
    const nodeMap = []; let nn = 0; keepNode.forEach((k, i) => { nodeMap[i] = k ? nn++ : -1; });
    const meshUsed = new Set(); j.nodes.forEach((n, i) => { if (keepNode[i] && n.mesh != null) meshUsed.add(n.mesh); });
    const meshMap = []; let mm = 0; j.meshes.forEach((m, i) => { meshMap[i] = meshUsed.has(i) ? mm++ : -1; });
    const accUsed = new Set();
    j.meshes.forEach((m, i) => { if (meshMap[i] < 0) return; m.primitives.forEach(p => { Object.values(p.attributes).forEach(a => accUsed.add(a)); if (p.indices != null) accUsed.add(p.indices); if (p.targets) throw new Error(f + ': morph targets, not handled'); }); });
    const viewUsed = new Set(); j.accessors.forEach((a, i) => { if (accUsed.has(i) && a.bufferView != null) viewUsed.add(a.bufferView); if (a.sparse) throw new Error(f + ': a sparse accessor'); });
    (j.images || []).forEach(im => { if (im.bufferView != null) viewUsed.add(im.bufferView); else throw new Error(f + ': a picture outside the file (' + im.uri + ')'); });
    /* 2. the bytes: only the views still used, in their old order, each on a 4 byte line */
    const viewMap = [], parts = []; let off = 0, vv = 0;
    j.bufferViews.forEach((v, i) => {
        if (!viewUsed.has(i)) { viewMap[i] = -1; return; }
        if (v.buffer !== 0) throw new Error(f + ': more than one buffer');
        const piece = bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength), pad = (4 - piece.length % 4) % 4;
        viewMap[i] = vv++; v.byteOffset = off; parts.push(piece); if (pad) parts.push(Buffer.alloc(pad)); off += piece.length + pad;
    });
    const accMap = []; let aa = 0; j.accessors.forEach((a, i) => { accMap[i] = accUsed.has(i) ? aa++ : -1; });
    j.bufferViews = j.bufferViews.filter((v, i) => viewMap[i] >= 0);
    j.accessors = j.accessors.filter((a, i) => accMap[i] >= 0); j.accessors.forEach(a => { if (a.bufferView != null) a.bufferView = viewMap[a.bufferView]; });
    (j.images || []).forEach(im => { im.bufferView = viewMap[im.bufferView]; });
    j.meshes = j.meshes.filter((m, i) => meshMap[i] >= 0);
    j.meshes.forEach(m => m.primitives.forEach(p => { for (const k in p.attributes) p.attributes[k] = accMap[p.attributes[k]]; if (p.indices != null) p.indices = accMap[p.indices]; }));
    j.nodes = j.nodes.filter((n, i) => keepNode[i]); j.nodes.forEach(n => { if (n.mesh != null) n.mesh = meshMap[n.mesh]; });
    j.scenes.forEach(s => { s.nodes = s.nodes.map(i => nodeMap[i]).filter(i => i >= 0); });
    const out = Buffer.concat(parts); j.buffers = [{ byteLength: out.length }];
    /* 3. the foot on the ground at the origin (the nodes carry no turn and no scale in this pack: checked) */
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; let tris = 0;
    j.nodes.forEach(n => {
        if (n.rotation || n.scale || n.matrix) throw new Error(f + ': a turned or scaled node (' + n.name + ')');
        const t = n.translation || [0, 0, 0];
        j.meshes[n.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a.min[k] + t[k]); mx[k] = Math.max(mx[k], a.max[k] + t[k]); } tris += (p.indices != null ? j.accessors[p.indices].count : a.count) / 3; });
    });
    const move = [-(mn[0] + mx[0]) / 2, -mn[1], -(mn[2] + mx[2]) / 2];
    j.nodes.forEach(n => { const t = n.translation || [0, 0, 0]; n.translation = t.map((v, k) => +(v + move[k]).toFixed(5)); n.name = key; });
    j.asset = Object.assign({}, j.asset, { extras: { pack: 'PSX 80s Florida Beachfront 3D Kit (free sampler) · AssetsFactory', piece: 'SM_Florida_' + stem } });
    writeGlb(path.join(OUT, key + '.glb'), j, out);
    const r = { key, from: f, w: +(mx[0] - mn[0]).toFixed(3), h: +(mx[1] - mn[1]).toFixed(3), d: +(mx[2] - mn[2]).toFixed(3), tris, mats: (j.materials || []).length, pics: (j.images || []).length, bytes: fs.statSync(path.join(OUT, key + '.glb')).size };
    rows.push(r); console.log(JSON.stringify(r));
}
fs.writeFileSync(path.join(OUT, '_pieces.json'), JSON.stringify(rows, null, 1));
console.log(rows.length + ' pieces -> ' + OUT);
