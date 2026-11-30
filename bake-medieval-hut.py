#!/usr/bin/env python3
"""bake-medieval-hut.py — THE MEDIEVAL HUT PACK (2026-11-30, mondo's upload "ps1-style-medieval-hut-interior-game-ready-assets-pack.zip":
"i have this medieval pack to dress the camelot interiors").

    python3 -I bake-medieval-hut.py <Medieval_Assets_Pack.blend> <out dir>          (needs `pip install bpy`)

The pack is ONE .blend of 21 pieces (the .obj files beside it name textures that are only packed in the .blend). This writes each piece as
its own GLB, `mh_<name>.glb`, UNCHANGED: the pack's own meshes, UVs and pictures (never repainted, never resized), Y up, the piece's foot on
the ground at the origin as the pack has it. The only edits are to the material's glTF rows, which carry no art:
  - a picture with see-through pixels is a CUT-OUT (alphaMode MASK, cutoff 0.5: Blender's exporter writes BLEND, which sorts wrongly behind
    glass and smoke); a picture with none is OPAQUE;
  - the pack's "Closest" sampling is kept (NEAREST: its 64 / 128 px pictures stay crisp);
  - no metal, full roughness (PS1 pieces: the pack's materials are a bare picture on the default shader).
R2: Assets/world/packs/medieval_hut_interior/ · data.js HQ_CATALOGUE_ALL `mh_*` · notes: docs/notes/models-assets.md "THE MEDIEVAL HUT PACK"."""
import bpy, sys, os, json, struct

SRC, OUT = sys.argv[-2], sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=SRC)
for im in bpy.data.images:          # the pictures are packed in the .blend; nothing is read from the pack's folder
    if im.source == 'FILE' and not im.packed_file:
        raise SystemExit('picture not packed: ' + im.name)


def has_alpha(img):
    if not img or img.channels < 4:
        return False
    px = img.pixels[:]
    return any(a < 0.5 for a in px[3::4])


def patch(path, cut):
    """the material rows only: alphaMode, metal / rough, NEAREST"""
    b = open(path, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl].decode('utf8'))
    rest = b[20 + jl:]
    for m in j.get('materials', []):
        m['name'] = 'mh_' + os.path.basename(path)[3:-4]
        pbr = m.setdefault('pbrMetallicRoughness', {})
        pbr['metallicFactor'] = 0
        pbr['roughnessFactor'] = 1
        if cut:
            m['alphaMode'] = 'MASK'; m['alphaCutoff'] = 0.5
        else:
            m.pop('alphaMode', None); m.pop('alphaCutoff', None)
    for s in j.get('samplers', []):
        s['magFilter'] = 9728; s['minFilter'] = 9984          # NEAREST, NEAREST_MIPMAP_NEAREST
    js = json.dumps(j, separators=(',', ':')).encode('utf8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(path, 'wb').write(out)


for o in bpy.data.objects:          # the pack ships every piece hidden but one: the exporter skips a hidden object
    o.hide_set(False); o.hide_viewport = False
rows = []
for o in sorted(bpy.data.objects, key=lambda o: o.name):
    if o.type != 'MESH':
        continue
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True); bpy.context.view_layer.objects.active = o
    img = None
    for m in o.data.materials:
        for n in (m.node_tree.nodes if m and m.node_tree else []):
            if n.type == 'TEX_IMAGE' and n.image:
                img = n.image
    name = 'mh_' + o.name.lower()
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_image_format='AUTO', export_materials='EXPORT', export_animations=False, export_skins=False)
    cut = has_alpha(img)
    patch(path, cut)
    bb = [o.matrix_world @ __import__('mathutils').Vector(c) for c in o.bound_box]
    mn = [min(v[i] for v in bb) for i in range(3)]; mx = [max(v[i] for v in bb) for i in range(3)]
    rows.append(dict(key=name, w=round(mx[0] - mn[0], 3), d=round(mx[1] - mn[1], 3), h=round(mx[2] - mn[2], 3), z0=round(mn[2], 3),
                     cx=round((mn[0] + mx[0]) / 2, 3), cy=round((mn[1] + mx[1]) / 2, 3), tris=sum(len(p.vertices) - 2 for p in o.data.polygons),
                     tex=img.name if img else None, px=list(img.size) if img else None, cut=cut, bytes=os.path.getsize(path)))
json.dump(rows, open(os.path.join(OUT, '_pieces.json'), 'w'), indent=1)
for r in rows:
    print(r)
