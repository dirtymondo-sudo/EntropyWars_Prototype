#!/usr/bin/env python3
# bake-western-pack.py — THE PSX WESTERN INTERIOR PACK (2026-11-30, mondo's upload "PSXWesternInteriorPack.zip", NiKo Gillsky, itch.io).
# Repo-only dev tooling, never uploaded. Turns the pack's .blend / .fbx files into one GLB a piece, the way the game wants a prop:
# base at y 0, centred in plan, the front at +Z (glTF), the pack's own pictures untouched (found beside each file: the .blend files name
# them by the author's disk), nearest filter, and each material's alpha mode set from what its picture really holds (the exporter writes
# BLEND for every picture with an alpha channel: OPAQUE when it has no holes, MASK when it has, BLEND only for the glass and the light shafts).
#   pip install bpy pillow numpy
#   python3 -I bake-western-pack.py <unzipped PSXWesternInteriorPack dir> <out dir> [key,key…] [--noprev]
#   -> <out>/west_<name>.glb (+ <out>/prev/<name>.png, a Cycles look at each from the front)
# Then: node sync-zip.js --put <out>/west_x.glb Assets/world/packs/nikogillsky_psx_western_interior/west_x.glb …, the catalogue row
# (data.js HQ_CATALOGUE_ALL west_*), node find-unoptimized.js --fix --keys …, node list-models.js. Notes: docs/notes/models-assets.md
# "THE PSX WESTERN INTERIOR PACK". The zip is treated as data: Python runs with -I and no script of a .blend is run (use_scripts=False).
import bpy, sys, os, math, json, struct, io, glob
from mathutils import Vector, Matrix
root, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True); os.makedirs(out + '/prev', exist_ok=True)
# key, file, [object names] (None = every mesh), opts
J = [
 ('hutch',        '#U0421loset/#U0421loset.blend', None, {}),
 ('chair',         'Chair/Chair.blend', None, {}),
 ('door_decor',    'Decor door/Decor door.blend', None, {}),
 ('deer_head',     'DeerHead/DeerHead.blend', None, {}),
 ('floor_panel',   'Floor/Floor.fbx', None, {'ry': 90}),
 ('wall_panel',    'Wall/Wall.fbx', None, {'rz': 90}),
 ('wall_panel_paper',  'Wall/Wall.fbx', None, {'rz': 90, 'swap': {'Wall.png': 'Wall2.png'}}),
 ('wall_panel_brick',  'Wall/Wall.fbx', None, {'rz': 90, 'swap': {'Wall.png': 'Wall3.png'}}),
 ('beer_bottle',   'Food/Beer_Bottle/Beer_Bottle.fbx', None, {}),
 ('soup_bowl',     'Food/Bowl_Soup/Bowl_Soup_with_spoon.fbx', None, {}),
 ('cigarettes',    'Food/Cigarettes/cigarettes.fbx', None, {'rz': -90}),
 ('tonic_purple', 'Food/DrAtkerTonic/dratker_bottle.fbx', None, {}),
 ('tonic_green',    'Food/LoveTonic/love_tonic_bottle.fbx', None, {}),
 ('meat_can',      'Food/Meat_Can/meat_can.fbx', None, {}),
 ('cigarettes_open', 'Food/RabelAndBlack_cig/RabelBlack.fbx', None, {'rz': -90}),
 ('strawberry_can','Food/Strawberry_Can/strawberry_can.fbx', None, {}),
 ('glass',         'Glass/Glass.blend', None, {}),
 ('dish_beans',    'JustDish/JustDish.blend', ['Dish', 'Beans'], {}),
 ('dish_zucchini', 'JustDish/JustDish.blend', ['Dish', 'Zucchini'], {}),
 ('dish',          'JustDish/JustDish.blend', ['Dish'], {}),
 ('painting_lady',    'Paintings/Paintings.blend', ['Painting 1'], {}),
 ('painting_mesa',    'Paintings/Paintings.blend', ['Painting 2'], {}),
 ('painting_oak',    'Paintings/Paintings.blend', ['Painting 3'], {}),
 ('painting_trio',    'Paintings/Paintings.blend', ['Painting 4'], {}),
 ('stew_pot',           'Pot/Pot.fbx', None, {}),
 ('potted_sapling','PottedPlants/PottedPlant.fbx', None, {}),
 ('potted_fern','PottedPlants/PottedPlant_02.blend', None, {}),
 ('bookcase',     'Shelves/Shelves1.fbx', None, {'rz': -90}),
 ('dresser',     'Shelves/Shelves2.fbx', None, {'rz': -90}),
 ('stool',         'Stool/Stool.fbx', None, {}),
 ('stove',         'Stove/Stove.fbx', None, {}),
 ('table',         'Table/Table.fbx', None, {}),
 ('window',        'Window1/Window.fbx', ['Cube.026'], {}),
 ('window_night',  'Window1/Window.fbx', ['Cube.026'], {'swap': {'Window1Texture.png': 'Window1nightTexture.png'}}),
 ('window_light',  'Window1/Window.fbx', None, {}),
]
_a = [x for x in sys.argv[3:] if not x.startswith('--')]
only = _a[0].split(',') if _a else None
info = {}
for key, f, names, o in J:
    if only and key not in only: continue
    p = os.path.join(root, f)
    if p.endswith('.blend'): bpy.ops.wm.open_mainfile(filepath=p, use_scripts=False)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=p)
    sc = bpy.context.scene
    idx = {}
    for dp, dn, fn in os.walk(root):
        for n in fn: idx.setdefault(n.lower(), os.path.join(dp, n))
    here = os.path.dirname(p)
    for img in bpy.data.images:
        if img.packed_file or not img.filepath: continue
        if os.path.exists(bpy.path.abspath(img.filepath)): continue
        b = os.path.basename(img.filepath.replace('\\', '/')).lower()
        cand = os.path.join(here, os.path.basename(img.filepath.replace('\\', '/')))
        q = cand if os.path.exists(cand) else idx.get(b)
        if q: img.filepath = q; img.reload()
        else: print('MISSING IMAGE', key, img.filepath)
    if o.get('swap'):
        for a, b in o['swap'].items():
            for img in bpy.data.images:
                if os.path.basename(img.filepath) == a: img.filepath = os.path.join(here, b); img.reload(); img.name = b
    keep = [ob for ob in sc.objects if ob.type == 'MESH' and (names is None or ob.name in names)]
    for ob in list(sc.objects):
        if ob not in keep: bpy.data.objects.remove(ob, do_unlink=True)
    for ob in keep:
        ob.hide_set(False); ob.hide_render = False; ob.hide_viewport = False
        for m in ob.modifiers: pass
    bpy.ops.object.select_all(action='DESELECT')
    for ob in keep: ob.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(keep) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    if o.get('rx'): ob.data.transform(Matrix.Rotation(math.radians(o['rx']), 4, 'X'))
    if o.get('ry'): ob.data.transform(Matrix.Rotation(math.radians(o['ry']), 4, 'Y'))
    if o.get('rz'): ob.data.transform(Matrix.Rotation(math.radians(o['rz']), 4, 'Z'))
    ob.name = 'west_' + key; ob.data.name = 'west_' + key
    vs = [v.co.copy() for v in ob.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z))
    ob.data.transform(Matrix.Translation(-c)); ob.data.update()
    # materials: nearest filtering (the pack's look), one name each
    for i, s in enumerate(ob.material_slots):
        m = s.material
        if m and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE': n.interpolation = 'Closest'
    size = mx - mn
    info[key] = {'x': round(size.x, 3), 'y': round(size.z, 3), 'z': round(size.y, 3), 'tris': sum(len(pp.vertices) - 2 for pp in ob.data.polygons), 'mats': [s.material.name for s in ob.material_slots if s.material]}
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'west_' + key + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='AUTO', export_animations=False, export_cameras=False, export_lights=False)
    # preview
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
for f in sorted(glob.glob(out + '/west_*.glb')):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); rest = b[20 + n:]
    binstart = 20 + n + 8; out = []
    for m in j.get('materials', []):
        t = m.get('pbrMetallicRoughness', {}).get('baseColorTexture'); mode = 'OPAQUE'
        if t is not None:
            img = j['images'][j['textures'][t['index']]['source']]; bv = j['bufferViews'][img['bufferView']]
            data = b[binstart + bv.get('byteOffset', 0): binstart + bv.get('byteOffset', 0) + bv['byteLength']]
            im = Image.open(io.BytesIO(data))
            if im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info:
                a = np.array(im.convert('RGBA'))[..., 3]; a0 = (a < 8).mean(); mid = ((a >= 8) & (a <= 247)).mean()
                mode = 'BLEND' if mid > 0.2 else ('MASK' if a0 > 0.02 else 'OPAQUE')
        m.pop('alphaMode', None); m.pop('alphaCutoff', None)
        if mode != 'OPAQUE': m['alphaMode'] = mode
        if mode == 'MASK': m['alphaCutoff'] = 0.5
        out.append(mode)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    nb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(f, 'wb').write(nb); print(os.path.basename(f), out)
