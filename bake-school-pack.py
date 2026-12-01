#!/usr/bin/env python3
# bake-school-pack.py — THE JAPANESE SCHOOL PACK + THE TAPE RECORDER (2026-12-01, mondo's upload to R2 dirtymondo inbox/: "Japanese School -
# Blender.zip" (BitSoft, fab.com) and "Taperecorder.zip" (cgtrader): "you can use some of the assets like the desks and stuff for the school and
# classroom, also put the tape recorder in the classroom"). Repo-only dev tooling, never uploaded. Turns the pack's classroom pieces into one GLB a
# piece, the way the game wants a prop: base at y 0, centred in plan, the FRONT at +Z (glTF). For a seat, a desk and the teacher's podium the front
# is the way the person using it LOOKS (a pupil's desk set placed with face F looks the same way as a chair placed with face F); for a wall piece
# (the board, a cabinet, the cubbies, the clock, a poster) the front is the room side. The pack's own pictures untouched, nearest filter, each
# material's alpha mode from what its picture really holds (bake-western-pack.py's rule).
#   pip install bpy pillow numpy
#   python3 -I bake-school-pack.py "<unzipped Japanese School - Blender>/Japanese School - single classroom.blend" <unzipped Taperecorder dir> <out dir> [key,key…] [--noprev]
#   -> <out>/jsch_<name>.glb (+ <out>/prev/<name>.png, a Cycles look at each from the front)
# Then: node sync-zip.js --put <out>/jsch_x.glb Assets/world/packs/bitsoft_japanese_school/jsch_x.glb …, the catalogue rows (data.js
# HQ_CATALOGUE_ALL jsch_*), node find-unoptimized.js --fix --keys …, node list-models.js. Notes: docs/notes/models-assets.md "THE JAPANESE SCHOOL PACK".
# The zips are data: Python runs with -I and no script of a .blend is run (use_scripts=False). LICENCE (the pack's readme): personal + commercial use,
# never redistributed or resold as an asset: the GLBs live only in the game's bucket, as every pack's do.
import bpy, sys, os, math, json, struct, io, glob
from mathutils import Vector, Matrix
blend, tape, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True); os.makedirs(out + '/prev', exist_ok=True)
# key, [object names] | ('near', x, y, r, [name prefixes]) = every mesh whose origin stands within r m of (x, y) in plan and whose name starts so, opts
# (the single classroom: the front board on the +Y wall, the pupils look +Y; the cubbies on the -Y wall)
DESK_SET = ('desk', 'chair', 'notebook', 'pencil')
J = [
 ('desk',          ['desk.001'], {'rz': 180}),   # (the master copies at the origin carry a live mirror half: the placed copies are whole)
 ('chair',         ['chair.001'], {'rz': 180}),
 ('desk_set',      ('near', -0.70, -0.10, 0.35, DESK_SET), {'rz': 180}),   # a pupil's desk + its chair pulled in, a blue notebook and a pencil on it
 ('desk_set_red',  ('near', 2.10, -0.10, 0.35, DESK_SET), {'rz': 180}),   # the same with a red notebook
 ('desk_set_bare', ('near', 0.70, 1.90, 0.3, ('desk', 'chair')), {'rz': 180}),
 ('podium',        ['podium.002'], {}),
 ('platform',      ['platform'], {}),
 ('board',         ['board front', 'board front posts', 'board writing 1'], {}),
 ('board_blank',   ['board front', 'board front posts'], {}),
 ('cabinet',       ('near', -2.25, 4.25, 0.6, ('cabinet', 'books')), {}),
 ('cubby',         ['cubby.001'], {'rz': 180}),
 ('cubby_small',   ['cubby.002'], {'rz': 180}),
 ('clock',         ['clock', 'clock hour', 'clock minute'], {}),
 ('intercom',      ['intercom'], {}),
 ('ceiling_ac',    ['AC'], {}),
 ('ceiling_light', ['ceiling light.001'], {}),
 ('bag',           ['bag'], {}),
 ('notebook',      ['notebook blue'], {}),
 ('pointer',       ['pointer'], {}),
 ('exit_sign',     ['sign'], {}),   # a small green EXIT sign, a running man and an arrow
 ('poster_1',      ['poster.002'], {}), ('poster_2', ['poster.003'], {}), ('poster_3', ['poster.004'], {}),
 ('poster_4',      ['poster.005'], {}), ('poster_5', ['poster.006'], {}), ('poster_6', ['poster.007'], {}),
 ('notice_1',      ['doc'], {}), ('notice_2', ['doc.001'], {}), ('notice_3', ['doc.002'], {}), ('notice_4', ['doc.007'], {}),
 ('tape_recorder', 'TAPE', {}),
]
_a = [x for x in sys.argv[4:] if not x.startswith('--')]
only = _a[0].split(',') if _a else None
info = {}
for key, names, o in J:
    if only and key not in only: continue
    if names == 'TAPE':
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=os.path.join(tape, 'taperecorder.fbx')); root = tape
    else:
        bpy.ops.wm.open_mainfile(filepath=blend, load_ui=False, use_scripts=False); root = os.path.dirname(blend)
    sc = bpy.context.scene
    idx = {}
    for dp, dn, fn in os.walk(root):
        for n in fn: idx.setdefault(n.lower(), os.path.join(dp, n))
    for img in bpy.data.images:
        if img.packed_file or not img.filepath: continue
        if os.path.exists(bpy.path.abspath(img.filepath)): continue
        q = idx.get(os.path.basename(img.filepath.replace('\\', '/')).lower())
        if q: img.filepath = q; img.reload()
        else: print('MISSING IMAGE', key, img.filepath)
    if names == 'TAPE':
        keep = [ob for ob in sc.objects if ob.type == 'MESH']
        for ob in keep:   # the FBX names its picture by the author's disk: give every material the pack's own taperecorder.png
            for s in ob.material_slots:
                m = s.material
                if not m: continue
                m.use_nodes = True; nt = m.node_tree; bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
                tex = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None)
                if tex is None and bsdf is not None:
                    tex = nt.nodes.new('ShaderNodeTexImage'); nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
                if tex is not None and (tex.image is None or not tex.image.has_data):
                    tex.image = bpy.data.images.load(os.path.join(tape, 'taperecorder.png'))
    elif isinstance(names, tuple):
        _, nx, ny, nr, pre = names
        keep = [ob for ob in sc.objects if ob.type == 'MESH' and any(ob.name.startswith(p) for p in pre) and math.hypot(ob.location.x - nx, ob.location.y - ny) <= nr]
    else:
        keep = [ob for ob in sc.objects if ob.type == 'MESH' and ob.name in names]
    if not keep: print('NOTHING FOR', key); continue
    for ob in list(sc.objects):
        if ob not in keep: bpy.data.objects.remove(ob, do_unlink=True)
    for ob in keep: ob.hide_set(False); ob.hide_render = False; ob.hide_viewport = False
    bpy.ops.object.select_all(action='DESELECT')
    for ob in keep: ob.select_set(True)
    bpy.context.view_layer.objects.active = keep[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(keep) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    if o.get('rz'): ob.data.transform(Matrix.Rotation(math.radians(o['rz']), 4, 'Z'))
    ob.name = 'jsch_' + key; ob.data.name = 'jsch_' + key
    vs = [v.co.copy() for v in ob.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs))); mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    ob.data.transform(Matrix.Translation(-Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, mn.z)))); ob.data.update()
    for s in ob.material_slots:
        m = s.material
        if m:
            m.use_backface_culling = False   # the posters and notices are one-sided quads
            if m.node_tree:
                for n in m.node_tree.nodes:
                    if n.type == 'TEX_IMAGE': n.interpolation = 'Closest'
    size = mx - mn
    info[key] = {'x': round(size.x, 3), 'y': round(size.z, 3), 'z': round(size.y, 3), 'tris': sum(len(pp.vertices) - 2 for pp in ob.data.polygons), 'mats': [s.material.name for s in ob.material_slots if s.material]}
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'jsch_' + key + '.glb'), export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_image_format='AUTO', export_animations=False, export_cameras=False, export_lights=False)
    if '--noprev' not in sys.argv:
        sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.render.resolution_x = 320; sc.render.resolution_y = 320
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.75, 0.78, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.4
        R = max(size.x, size.y, size.z)
        cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
        tgt = Vector((0, 0, size.z / 2)); d = Vector((0.35, -1.5, 0.45)).normalized() * R * 2.3; cam.location = tgt + d   # from Blender -Y = the glTF front (+Z)
        cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.5; sun.rotation_euler = (0.9, 0.2, 0.6); sc.collection.objects.link(sun)
        sc.render.filepath = os.path.join(out, 'prev', key + '.png'); bpy.ops.render.render(write_still=True)
json.dump(info, open(os.path.join(out, 'info.json'), 'w'), indent=1)
print(json.dumps(info))

# THE ALPHA MODES (bake-western-pack.py's rule): OPAQUE unless the picture really has holes (MASK) or soft alpha (BLEND)
from PIL import Image
import numpy as np
for f in sorted(glob.glob(out + '/jsch_*.glb')):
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
        m.pop('alphaMode', None); m.pop('alphaCutoff', None)
        if mode != 'OPAQUE': m['alphaMode'] = mode
        if mode == 'MASK': m['alphaCutoff'] = 0.5
        modes.append(mode)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    nb = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest
    open(f, 'wb').write(nb); print(os.path.basename(f), modes)
