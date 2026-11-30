#!/usr/bin/env python3
# bake-desert-pack.py — THE PSX WESTERN DESERT PACK (2026-11-30, mondo's upload "psx-style-western-desert-pack.zip", NiKo Gillsky, itch.io:
# "more cactus and rocks and stuff just for variation"). Repo-only dev tooling, never uploaded. The sister of bake-western-pack.py: turns the
# pack's .fbx files into one GLB a piece the way the game wants a prop: base at y 0, centred in plan, the pack's own pictures untouched
# (nearest filter), each material's alpha mode set from what its picture really holds (cut-out for the bushes, the cacti's needles, the skull).
# The three stones come in the pack's two rock pictures (`rock_1..3` the pale detailed sandstone, `rock_1..3_red` the red banded one).
#   pip install bpy pillow numpy
#   python3 -I bake-desert-pack.py <unzipped pack dir (holds the loose .fbx files + the inner PSX_Western_desert_pack/)> <out dir> [key,key…] [--noprev]
#   -> <out>/wdes_<name>.glb (+ <out>/prev/<name>.png, a Cycles look at each) + info.json (sizes, triangles)
# Then: node sync-zip.js --put <out>/wdes_x.glb Assets/world/packs/nikogillsky_psx_western_desert/wdes_x.glb …, the catalogue rows
# (data.js HQ_CATALOGUE_ALL wdes_*), node find-unoptimized.js --fix --keys …, node list-models.js. Notes: docs/notes/models-assets.md
# "THE PSX WESTERN DESERT PACK". The zip is treated as data: Python runs with -I, nothing in the pack is run.
import bpy, sys, os, math, json, struct, io, glob
from mathutils import Vector, Matrix
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True); os.makedirs(out + '/prev', exist_ok=True)
idx = {}
for dp, dn, fn in os.walk(root):
    for n in fn: idx.setdefault(n.lower(), os.path.join(dp, n))
# key, fbx (by file name, found anywhere under root), the picture(s) to wear when the .fbx names none that is found: {material index or '*': picture}
J = [
 ('bush_1',      'Desert_bush_01.fbx', {'*': 'Bush1_texture.png'}),
 ('bush_2',      'Desert_bush_02.fbx', {'*': 'Bush2_texture.png'}),
 ('bush_3',      'Desert_bush_03.fbx', {'*': 'Bush3_texture.png'}),
 ('bush_4',      'Desert_bush_04.fbx', {'*': 'Bush4_texture.png'}),
 ('cactus_1',    'Desert_cactus_01.fbx', {'*': 'Desert_cactus_01_texture.png'}),
 ('cactus_2',    'Desert_cactus_02.fbx', {'*': 'Desert_cactus_02_texture.png'}),
 ('opuntia',     'Opuntia_cactus.fbx', None),
 ('canyon_rock', 'Desert_Canyone.fbx', {'*': 'Desert_Canyone_texture.png'}),
 ('rock_1',      'Desert_rock_01.fbx', {'*': 'Desert_rock_texture_2.png'}),
 ('rock_2',      'Desert_rock_02.fbx', {'*': 'Desert_rock_texture_2.png'}),
 ('rock_3',      'Desert_rock_03.fbx', {'*': 'Desert_rock_texture_2.png'}),
 ('rock_1_red',  'Desert_rock_01.fbx', {'*': 'Desert_rock_texture_1.png'}),
 ('rock_2_red',  'Desert_rock_02.fbx', {'*': 'Desert_rock_texture_1.png'}),
 ('rock_3_red',  'Desert_rock_03.fbx', {'*': 'Desert_rock_texture_1.png'}),
 ('bison_skull', 'WildSkull.fbx', {'*': 'Skull_texture256.png'}),
]
_a = [x for x in sys.argv[3:] if not x.startswith('--')]
only = _a[0].split(',') if _a else None
info = {}
def tex_of(m):
    if not m or not m.node_tree: return None
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image: return n
    return None
def wear(m, pic):
    m.use_nodes = True; nt = m.node_tree; n = tex_of(m)
    if n is None:
        n = nt.nodes.new('ShaderNodeTexImage'); b = next((x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'), None)
        if b: nt.links.new(n.outputs['Color'], b.inputs['Base Color']); nt.links.new(n.outputs['Alpha'], b.inputs['Alpha'])
    n.image = bpy.data.images.load(idx[pic.lower()], check_existing=True)
for key, f, pics in J:
    if only and key not in only: continue
    p = idx.get(f.lower())
    if not p: print('MISSING FILE', f); continue
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=p)
    sc = bpy.context.scene
    keep = [ob for ob in sc.objects if ob.type == 'MESH']
    for ob in list(sc.objects):
        if ob not in keep: bpy.data.objects.remove(ob, do_unlink=True)
    # the pictures: one the .fbx names and that is found beside it or anywhere in the pack stays; else the table's
    for ob in keep:
        if not ob.material_slots:
            m = bpy.data.materials.new(key); ob.data.materials.append(m)
        for i, s in enumerate(ob.material_slots):
            m = s.material
            if m is None: m = bpy.data.materials.new(key + str(i)); s.material = m
            n = tex_of(m); found = None
            if n is not None:
                b = os.path.basename(n.image.filepath.replace('\\', '/')).lower()
                if n.image.packed_file or os.path.exists(bpy.path.abspath(n.image.filepath)): found = True
                elif b in idx: n.image.filepath = idx[b]; n.image.reload(); found = True
            force = pics and (pics.get(i) or pics.get('*'))
            if force and (not found or key.startswith('rock_') or key == 'bison_skull'): wear(m, force)
            elif not found: print('NO PICTURE', key, i, m.name, n.image.filepath if n else None)
    bpy.ops.object.select_all(action='DESELECT')
    for ob in keep: ob.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(keep) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.name = 'wdes_' + key; ob.data.name = 'wdes_' + key
    vs = [v.co.copy() for v in ob.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    ob.data.transform(Matrix.Translation(-c)); ob.data.update()
    for s in ob.material_slots:
        m = s.material
        if m and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE': n.interpolation = 'Closest'
            b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
            if b:
                for nm, v in (('Metallic', 0.0), ('Roughness', 1.0)):
                    if nm in b.inputs and not b.inputs[nm].is_linked: b.inputs[nm].default_value = v
    size = mx - mn
    info[key] = {'x': round(size.x, 3), 'y': round(size.z, 3), 'z': round(size.y, 3), 'tris': sum(len(pp.vertices) - 2 for pp in ob.data.polygons),
                 'mats': [(s.material.name, os.path.basename(tex_of(s.material).image.filepath) if tex_of(s.material) else None) for s in ob.material_slots if s.material]}
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'wdes_' + key + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='AUTO', export_animations=False, export_cameras=False, export_lights=False)
    if '--noprev' not in sys.argv:
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.render.resolution_x = 360; sc.render.resolution_y = 360; sc.render.film_transparent = False
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.75, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.2
        R = max(size.x, size.y, size.z)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        tgt = Vector((0, 0, size.z / 2)); d = Vector((0.35, -1.5, 0.45)).normalized() * R * 2.3; cam.location = tgt + d
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.5; sun.rotation_euler = (0.9, 0.2, 0.6); sc.collection.objects.link(sun)
        sc.render.filepath = os.path.join(out, 'prev', key + '.png'); bpy.ops.render.render(write_still=True)
json.dump(info, open(os.path.join(out, 'info.json'), 'w'), indent=1)
print(json.dumps(info))

# THE ALPHA MODES: set each material's from what its picture really holds
from PIL import Image
import numpy as np
for f in sorted(glob.glob(out + '/wdes_*.glb')):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); rest = b[20 + n:]
    binstart = 20 + n + 8; modes = []
    for m in j.get('materials', []):
        t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture'); mode = 'OPAQUE'
        if t is not None:
            img = j['images'][j['textures'][t['index']]['source']]; bv = j['bufferViews'][img['bufferView']]
            data = b[binstart + bv.get('byteOffset', 0): binstart + bv.get('byteOffset', 0) + bv['byteLength']]
            im = Image.open(io.BytesIO(data))
            if im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info:
                a = np.array(im.convert('RGBA'))[..., 3]; a0 = (a < 8).mean(); mid = ((a >= 8) & (a <= 247)).mean()
                mode = 'MASK' if a0 > 0.2 else 'BLEND' if mid > 0.2 else ('MASK' if a0 > 0.02 else 'OPAQUE')   # (a picture that is mostly holes is a cut-out, soft edge or not: the bushes)
        m.pop('alphaMode', None); m.pop('alphaCutoff', None)
        if mode != 'OPAQUE': m['alphaMode'] = mode; m['doubleSided'] = True
        if mode == 'MASK': m['alphaCutoff'] = 0.4
        modes.append(mode)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    nb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(f, 'wb').write(nb); print(os.path.basename(f), modes)
