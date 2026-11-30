#!/usr/bin/env python3
# bake-military-pack.py — THE MILITARY VEHICLES PACK (2026-11-30, mondo's upload "Military+Vehicles+-+Blender.zip" / "- FBX.zip", BitSoft).
# Repo-only dev tooling, never uploaded. Writes each vehicle of the pack's one .blend as one GLB the way the game wants a prop: wheels (or
# keel) at y 0, centred in plan, THE NOSE AT +Z (glTF), real size in metres as the pack made them, the pack's own pictures untouched,
# nearest filter, each material's alpha mode set from what its picture really holds. The rotors and the Bradley's turret stay nodes of
# their own (`rotor_main`, `rotor_tail`, `turret`), each with its pivot on its own axle, so the game can turn them.
#   pip install bpy pillow numpy
#   python3 -I bake-military-pack.py "<unzipped pack>/Military Vehicles.blend" <out dir> [key,key…] [--noprev]
#   -> <out>/mil_<name>.glb (+ <out>/prev/<name>.png, <out>/info.json)
# Then: node sync-zip.js --put <out>/mil_x.glb Assets/world/packs/bitsoft_military_vehicles/mil_x.glb …, the catalogue rows (data.js
# HQ_CATALOGUE_ALL mil_*), node find-unoptimized.js --fix --keys …, node list-models.js. Notes: docs/notes/models-assets.md "THE MILITARY
# VEHICLES PACK". The zip is treated as data: Python runs with -I and no script of the .blend is run (use_scripts=False).
import bpy, sys, os, math, json, struct, io, glob
from mathutils import Vector, Matrix
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True); os.makedirs(out + '/prev', exist_ok=True)
# key, body object, {node name: object} (parts kept as nodes of their own)
J = [
 ('ah64',  'AH-64', {'rotor_main': 'AH-64 main rotor', 'rotor_tail': 'AH-64 rear rotor'}),
 ('ch53',  'CH-53', {'rotor_main': 'CH-53 main rotor', 'rotor_tail': 'CH-53 rear rotor'}),
 ('f15',   'F-15', {}),
 ('f22',   'F-22', {}),
 ('m3',    'M3', {'turret': 'M3 turret', 'turret_missiles': 'M3 missiles'}),
 ('cg47',  'CG-47', {}),
 ('tree1', 'Tree', {}),
 ('tree2', 'Tree2', {}),
]
_a = [x for x in sys.argv[3:] if not x.startswith('--')]
only = _a[0].split(',') if _a else None
info = {}
for key, body, parts in J:
    if only and key not in only: continue
    bpy.ops.wm.open_mainfile(filepath=src, use_scripts=False)
    sc = bpy.context.scene
    want = {body: 'mil_' + key}; want.update({v: k for k, v in parts.items()})
    for ob in list(sc.objects):
        if ob.name not in want: bpy.data.objects.remove(ob, do_unlink=True)
    for c in bpy.data.collections: c.hide_viewport = False; c.hide_render = False
    def unhide(lc):
        lc.exclude = False; lc.hide_viewport = False
        for ch in lc.children: unhide(ch)
    unhide(bpy.context.view_layer.layer_collection)
    keep = list(sc.objects)
    for ob in keep:
        ob.hide_set(False); ob.hide_render = False; ob.hide_viewport = False
        ob.animation_data_clear()
    bpy.context.view_layer.update()
    # bake every object's world matrix into its mesh, then turn the pack's frame (nose at -Y, Z up) so the nose is at Blender +Y... the
    # exporter (Y up) turns Blender -Y into glTF +Z: the nose must sit at Blender -Y. --nose prints where it is.
    for ob in keep:
        ob.data = ob.data.copy(); ob.data.transform(ob.matrix_world); ob.matrix_world = Matrix.Identity(4)
    B = bpy.data.objects[body]
    def bounds(obs):
        vs = [v.co for ob in obs for v in ob.data.vertices]
        return Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))), Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    mn, mx = bounds([B] if key in ('ah64', 'ch53') else keep)      # a helicopter is centred on its hull, not on its rotor disc
    amn, amx = bounds(keep)
    c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, amn.z))
    T = Matrix.Translation(-c)
    for ob in keep: ob.data.transform(T); ob.data.update()
    # the parts: pivot on their own middle (the axle), children of the body
    for ob in keep:
        ob.name = want[ob.name] if ob is not B else 'mil_' + key; ob.data.name = ob.name
    B.name = 'mil_' + key
    for ob in keep:
        if ob is B: continue
        a, b = bounds([ob]); p = (a + b) / 2
        if ob.name == 'turret_missiles': continue
        ob.data.transform(Matrix.Translation(-p)); ob.location = p
        ob.parent = B
    tm = bpy.data.objects.get('turret_missiles'); tu = bpy.data.objects.get('turret')
    if tm and tu:                                                   # the missile box rides the turret
        tm.data.transform(Matrix.Translation(-tu.location)); bpy.ops.object.select_all(action='DESELECT'); tm.select_set(True); tu.select_set(True)
        bpy.context.view_layer.objects.active = tu; bpy.ops.object.join(); keep = [o for o in sc.objects]
    for ob in keep:
        for s in ob.material_slots:
            m = s.material
            if m and m.node_tree:
                for n in m.node_tree.nodes:
                    if n.type == 'TEX_IMAGE': n.interpolation = 'Closest'
    amn, amx = bounds([B]); size = mx - mn
    allv = [ob.matrix_world @ v.co for ob in keep for v in ob.data.vertices]
    full = Vector((max(v.x for v in allv) - min(v.x for v in allv), max(v.y for v in allv) - min(v.y for v in allv), max(v.z for v in allv)))
    info[key] = {'hull': [round(size.x, 2), round(size.y, 2)], 'x': round(full.x, 2), 'y': round(full.z, 2), 'z': round(full.y, 2),
                 'tris': sum(len(pp.vertices) - 2 for ob in keep for pp in ob.data.polygons), 'mats': sorted({s.material.name for ob in keep for s in ob.material_slots if s.material}),
                 'nodes': {ob.name: [round(ob.location.x, 3), round(ob.location.z, 3), round(-ob.location.y, 3)] for ob in keep if ob is not B}}
    bpy.ops.object.select_all(action='DESELECT')
    for ob in keep: ob.select_set(True)
    bpy.context.view_layer.objects.active = B
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'mil_' + key + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='AUTO', export_animations=False, export_cameras=False, export_lights=False)
    if '--noprev' not in sys.argv:
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.render.resolution_x = 520; sc.render.resolution_y = 400; sc.render.film_transparent = False
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.75, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.2
        R = max(full.x, full.y, full.z)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_end = 5000
        tgt = Vector((0, 0, full.z / 2)); d = Vector((0.9, -1.2, 0.55)).normalized() * R * 1.5; cam.location = tgt + d
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.5; sun.rotation_euler = (0.9, 0.2, 0.6); sc.collection.objects.link(sun)
        sc.render.filepath = os.path.join(out, 'prev', key + '.png'); bpy.ops.render.render(write_still=True)
json.dump(info, open(os.path.join(out, 'info.json'), 'w'), indent=1)
print(json.dumps(info))

# THE ALPHA MODES: set each material's from what its picture really holds (the exporter writes BLEND for every picture with an alpha channel)
from PIL import Image
import numpy as np
for f in sorted(glob.glob(out + '/mil_*.glb')):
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
                mode = 'BLEND' if mid > 0.2 else ('MASK' if a0 > 0.02 else 'OPAQUE')
                modes.append((m.get('name'), mode, round(float(a0), 3), round(float(mid), 3))); 
        m.pop('alphaMode', None); m.pop('alphaCutoff', None)
        if mode != 'OPAQUE': m['alphaMode'] = mode
        if mode == 'MASK': m['alphaCutoff'] = 0.5
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    nb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(f, 'wb').write(nb); print(os.path.basename(f), len(nb), modes)
