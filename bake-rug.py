#!/usr/bin/env python3
"""bake-rug.py (2026-12-28): THE MEDALLION RUG, the straight rug that replaced the crooked holy carpet everywhere (mondo 12-27).

    python3 -I bake-rug.py <rug.png> <out dir>          (needs `pip install bpy pillow`)

<rug.png> = the flat, straight-on picture of the rug (3:4, Meshy text-to-image nano-banana-pro; the prompt asks for no tilt, no fringe, no writing).
Writes, in Blender: medallion_rug_hung.glb (hangs upright, face +Z, soft folds that grow toward the hem) and medallion_rug_laid.glb (lies flat,
face up, long side along Z). One woven sheet with a real thickness and wool tassels at both short ends, one material, true rectangle.
Notes: docs/notes/models-assets.md "THE MEDALLION RUG"."""
import bpy, math, os, random, sys
from PIL import Image

SRC, OUT = sys.argv[-2], sys.argv[-1]
W, H = 0.75, 1.0                 # the woven part, before the tassels
NX, NY = 24, 32
WOOL = 0.04                      # the strip of the sheet, at its foot, that holds the tassels' wool
os.makedirs(OUT, exist_ok=True)
random.seed(12)

im = Image.open(SRC).convert('RGB'); w, h = im.size
im = im.crop((int(w * .008), int(h * .010), int(w * .992), int(h * .990)))
S = 1024; cut = round(S * (1 - WOOL))
im = im.point([round(255 * .60 * (i / 255) ** 1.4) for i in range(256)] * 3)   # woven wool, not print: a lamp close by must not burn the ivory out
sheet = Image.new('RGB', (S, S), (122, 106, 78)); sheet.paste(im.resize((S, cut), Image.LANCZOS), (0, 0))
ivory = im.crop((int(im.width * .475), int(im.height * .40), int(im.width * .525), int(im.height * .42))).resize((S, S - cut), Image.LANCZOS)
sheet.paste(Image.blend(ivory, Image.new('RGB', ivory.size, (122, 106, 78)), .75), (0, cut))
png = os.path.join(OUT, 'medallion_rug.jpg'); sheet.save(png, quality=93)


def fold(u, v):                  # v = 0 the top edge, 1 the hem: straight where it hangs, loose below
    return (0.011 * math.sin(u * 19 + 0.6) + 0.005 * math.sin(u * 41 + v * 2)) * (0.15 + 0.85 * v)


def build(name, wall):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    V, F, T = [], [], []

    def at(x, y, d):             # x across, y up the rug, d out of its face
        return (x, -d, y) if wall else (x, y, d)
    lift = (lambda u, v: fold(u, v)) if wall else (lambda u, v: 0.0012 * math.sin(u * 9 + v * 7) + 0.0012)
    TH = 0.006
    for side in (0, 1):          # the face, then the back
        for j in range(NY + 1):
            for i in range(NX + 1):
                u, v = i / NX, j / NY
                V.append(at((u - .5) * W, (.5 - v) * H, lift(u, v) + (TH / 2 if side == 0 else -TH / 2)))
    n = (NX + 1) * (NY + 1)
    uv = lambda i, j: (i / NX, 1 - j / NY * (1 - WOOL))
    for side in (0, 1):
        for j in range(NY):
            for i in range(NX):
                q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                if side: q.reverse()
                F.append([side * n + b * (NX + 1) + a for a, b in q]); T.append([uv(a, b) for a, b in q])
    rim = [(i, 0) for i in range(NX)] + [(NX, j) for j in range(NY)] + [(i, NY) for i in range(NX, 0, -1)] + [(0, j) for j in range(NY, 0, -1)]
    for k, (a, b) in enumerate(rim):
        c, d = rim[(k + 1) % len(rim)]; p, q = b * (NX + 1) + a, d * (NX + 1) + c
        F.append([p, q, n + q, n + p]); T.append([uv(a, b), uv(c, d), uv(c, d), uv(a, b)])
    N = 58
    for end in (0, 1):           # the tassels: a flat-sided strand each, splayed a little, never two alike
        for k in range(N):
            u = (k + .5) / N; x = (u - .5) * W; d = lift(u, end); s = -1 if end else 1
            L = 0.034 * random.uniform(.82, 1.08); lean = random.uniform(-.006, .006); hw = W / N * .36
            y0 = (.5 - end) * H; b = len(V); r = random.uniform(-.0015, .0015)
            V += [at(x - hw, y0, d + .0015), at(x + hw, y0, d + .0015), at(x, y0, d - .003),
                  at(x - hw * .75 + lean, y0 + s * L, d + r + .0012), at(x + hw * .75 + lean, y0 + s * L, d + r + .0012), at(x + lean, y0 + s * L, d + r - .002)]
            t0, t1 = (u, WOOL * .8), (u, WOOL * .2)
            for f, t in (([0, 1, 4, 3], (t0, t0, t1, t1)), ([1, 2, 5, 4], (t0, t0, t1, t1)), ([2, 0, 3, 5], (t0, t0, t1, t1)), ([3, 4, 5], (t1, t1, t1))):
                F.append([b + g for g in f]); T.append(list(t))
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); lay = me.uv_layers.new(name='UVMap')
    for p, t in zip(me.polygons, T):
        for li, c in zip(p.loop_indices, t): lay.data[li].uv = c
        p.use_smooth = p.index < NX * NY * 2
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    m = bpy.data.materials.new('medallion_rug'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = 0; b.inputs['Roughness'].default_value = 1
    tx = m.node_tree.nodes.new('ShaderNodeTexImage'); tx.image = bpy.data.images.load(png); m.node_tree.links.new(tx.outputs['Color'], b.inputs['Base Color'])
    me.materials.append(m)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_image_format='AUTO', export_animations=False, export_skins=False)
    xs, ys, zs = zip(*V)
    print(name, 'w %.3f h %.3f d %.3f' % (max(xs) - min(xs), max(zs) - min(zs), max(ys) - min(ys)), 'tris', sum(len(f) - 2 for f in F), os.path.getsize(path), 'bytes')


build('medallion_rug_hung', True)
build('medallion_rug_laid', False)
