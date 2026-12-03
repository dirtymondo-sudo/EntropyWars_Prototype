"""THE NEON SIGN GIRL (2026-12-03, thread "Design the Neon Sign Girl"; mondo picked look 8A, approved the plan).
python3 -I bake-neon-girl.py <charactercreation dir> <out.glb> [--hair mh_elvs_ashley_may_hair] [--box box_1.glb] [--sign <sign out.glb>]

Builds her ONE battle GLB on the MPFB rig (Meshy bone names, so the shared animation libraries drive her):
  ns_body   the MPFB female, shaped up (bust, waist, hips) by MakeHuman's own targets (mpfb_shapes.glb, the creator's
            sliders); the game draws it depth-only + the pink neon rim (three-renderer.js THE NEON SIGN GIRL)
  ns_hair   a creator hair style fitted to her head, rigid on Head; rimmed like the body
  ns_tube_* the glass tubes inside the rim (blue swimsuit, inner lines), round tubes along curves laid on her skin,
            weighted from the nearest body vertices; drawn lit
Needs `pip install bpy`. Notes: docs/notes/champions-combat.md "THE NEON SIGN GIRL"."""
import bpy, bmesh, sys, os, json, struct, math
import numpy as np
from mathutils import Vector, kdtree
# every material its OWN colour: the optimizer (find-unoptimized.js) merges identical materials, and the game tells the
# hidden body from each tube by the material's name (ns_blue / ns_pink / ns_dark / ns_hidden / ns_glow)
_NS_COL = {'ns_hidden': (0, 0, 0, 1), 'ns_blue': (0.25, 0.78, 1, 1), 'ns_pink': (1, 0.25, 0.68, 1), 'ns_dark': (0.07, 0.07, 0.08, 1), 'ns_glow': (1, 0.16, 0.6, 1)}
def _nsmat(name):
    m = bpy.data.materials.new(name); m.diffuse_color = _NS_COL.get(name, (1, 1, 1, 1))
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    if b: b.inputs['Base Color'].default_value = _NS_COL.get(name, (1, 1, 1, 1))
    return m

A = sys.argv[1:]
CC, OUT = A[0], A[1]
BOX = A[A.index('--box') + 1] if '--box' in A else None   # the Meshy transformer box (box_1.glb)
HAIR = A[A.index('--hair') + 1] if '--hair' in A else 'mh_elvs_ashley_may_hair'   # 8A: wavy, shoulder length, side part, the face clear
MP = os.path.join(CC, 'mpfb')
# her figure: creator slider values (-1..1) x the creator's own SHAPE_GAIN (three-renderer.js), so 1:1 with the forge
SHAPE = {'bust': (0.85, 1.0), 'bustHeight': (0.35, 1.5), 'waist': (-0.65, 1.8), 'hips': (0.35, 1.6), 'glutes': (0.5, 2.0),
         'thighs': (0.15, 1.5), 'weight_f': (-0.1, 2.4)}

def glb(path):
    b = open(path, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl]); bin0 = 20 + jl + 8
    return j, b[bin0:]
def acc(j, binb, i, comps):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    n = a['count'] * comps
    return np.frombuffer(binb, dtype=dt, count=n, offset=off).reshape(a['count'], comps).astype(np.float64)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(MP, 'mpfb_female.glb'))
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
body = bpy.data.objects['mpfb_female']; old_hair = bpy.data.objects.get('mpfb_female_hair')

# ── the figure: MakeHuman targets by _BASE_INDEX (glTF space y-up -> Blender z-up: (x, -z, y)) ──
sj, sb = glb(os.path.join(MP, 'mpfb_shapes.glb'))
keys = next(n for n in sj['nodes'] if n.get('extras', {}).get('ewShapes'))['extras']['ewShapes']
prim = sj['meshes'][0]['primitives'][0]
D = acc(sj, sb, prim['attributes']['POSITION'], 3); I = acc(sj, sb, prim['attributes']['_I'], 1)[:, 0].astype(np.int64)
me = body.data
if me.shape_keys:
    body.shape_key_clear()
base = np.array([d.value for d in me.attributes['_BASE_INDEX'].data]).round().astype(np.int64)
by_base = {}
for vi, bi in enumerate(base): by_base.setdefault(int(bi), []).append(vi)
P = np.array([v.co[:] for v in me.vertices])
for k, s, st, cnt in keys:
    if k not in SHAPE: continue
    val, gain = SHAPE[k]
    if (val > 0) != (s == '+'): continue
    f = abs(val) * gain
    for r in range(st, st + cnt):
        for vi in by_base.get(int(I[r]), ()):
            P[vi] += f * np.array([D[r, 0], -D[r, 2], D[r, 1]])
for vi, v in enumerate(me.vertices): v.co = P[vi]
bmk = bmesh.new(); bmk.from_mesh(me); bmk.verts.ensure_lookup_table()
# pieces by position (the glTF split her skin at its UV seams, so weld by place first)
wid = {}; root = list(range(len(bmk.verts)))
def find(a):
    while root[a] != a: root[a] = root[root[a]]; a = root[a]
    return a
for v in bmk.verts:
    k = tuple(round(c * 1e5) for c in v.co)
    if k in wid: root[find(v.index)] = find(wid[k])
    else: wid[k] = v.index
for e in bmk.edges:
    a, c = find(e.verts[0].index), find(e.verts[1].index)
    if a != c: root[a] = c
size = {}
for v in bmk.verts: r = find(v.index); size[r] = size.get(r, 0) + 1
big = max(size, key=size.get)
bmesh.ops.delete(bmk, geom=[v for v in bmk.verts if find(v.index) != big], context='VERTS')
bmk.to_mesh(me); bmk.free(); print('SKIN', len(me.vertices))
body.name = 'ns_body'; me.name = 'ns_body'

# ── the hair: a creator style (made on the MPFB male), fitted head to head, rigid on Head ──
def head_box(obj):
    g = obj.vertex_groups.get('Head'); co = []
    for v in obj.data.vertices:
        for ge in v.groups:
            if ge.group == g.index and ge.weight > 0.6: co.append(v.co[:])
    co = np.array(co); return co.min(0), co.max(0)
fmin, fmax = head_box(body)
bpy.ops.import_scene.gltf(filepath=os.path.join(MP, 'mpfb_male.glb'))
male = bpy.data.objects['mpfb_male']; mmin, mmax = head_box(male)
for o in [o for o in bpy.data.objects if o.name.startswith('mpfb_male') or (o.type == 'ARMATURE' and o != arm)]:
    bpy.data.objects.remove(o, do_unlink=True)
if old_hair: bpy.data.objects.remove(old_hair, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(CC, 'hair', 'mh', HAIR + '.glb'))
hair = [o for o in bpy.context.selected_objects if o.type == 'MESH'][0]
hair.name = 'ns_hair'; hair.data.name = 'ns_hair'
bpy.context.view_layer.update()
mw = hair.matrix_world.copy()
sc = (fmax - fmin) / (mmax - mmin); print("HEADBOX", fmin, fmax, mmin, mmax, sc); sc[:] = (sc[0] + sc[1]) / 2 * 1.1   # a little fuller than the male's fit: 8A's hair stands off the head
for v in hair.data.vertices:
    w = np.array((mw @ v.co)[:])
    c = (w - np.array([(mmin[0] + mmax[0]) / 2, (mmin[1] + mmax[1]) / 2, mmax[2]])) * sc
    v.co = Vector(c + np.array([(fmin[0] + fmax[0]) / 2, (fmin[1] + fmax[1]) / 2, fmax[2]]))
hair.matrix_world = arm.matrix_world.copy() if False else hair.matrix_world.Identity(4)
# the fringe off her face: hair in front of the brows / eyes / nose hid the face tubes (her face IS its tubes), so every hair
# face over the middle of the face and in front of the skin goes (the locks framing the cheeks stay)
_fv = np.array([v.co[:] for v in body.data.vertices]); _fm = (np.abs(_fv[:, 0]) < 0.06) & (_fv[:, 2] > 1.45) & (_fv[:, 2] < 1.56)
_front = _fv[_fm][:, 1].max() if False else _fv[_fm][:, 1].min()   # (Blender: the front is -y)
_hbm = bmesh.new(); _hbm.from_mesh(hair.data)
_cut = [f for f in _hbm.faces if abs(f.calc_center_median().x) < 0.062 and 1.44 < f.calc_center_median().z < 1.565 and f.calc_center_median().y < _front + 0.045]
bmesh.ops.delete(_hbm, geom=_cut, context='FACES'); _hbm.to_mesh(hair.data); _hbm.free(); print('FRINGE CUT', len(_cut), 'faces, face front y', round(float(_front), 3))
hair.parent = arm
for g in list(hair.vertex_groups): hair.vertex_groups.remove(g)
vg = hair.vertex_groups.new(name='Head'); vg.add(range(len(hair.data.vertices)), 1.0, 'REPLACE')
md = hair.modifiers.new('Armature', 'ARMATURE'); md.object = arm


# ── THE TUBES: the lines inside the rim, round glass tubes along curves on her skin ──
from mathutils.bvhtree import BVHTree
R_TUBE = 0.0085                                     # 17 mm glass, the rim's own width
dg = bpy.context.evaluated_depsgraph_get()
bm = bmesh.new(); bm.from_mesh(body.data); bm.transform(body.matrix_world)
bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
bvh = BVHTree.FromBMesh(bm)
BP = np.array([v.co[:] for v in bm.verts])

def proj(pts2, side=-1, lift=0.0):
    """(x, z) points drawn in the front view (side -1) or back view (+1), laid on her skin."""
    out = []
    for x, z in pts2:
        o = Vector((x, side * 1.0, z)); d = Vector((0, -side, 0))
        hit = bvh.ray_cast(o, d, 3.0)
        if hit[0] is None: continue
        out.append((hit[0] + hit[1].normalized() * (R_TUBE * 0.6 + lift), hit[1]))
    return out

def cut(co, no, pick, keep=None):
    """the loop where a plane meets her body nearest `pick`, optionally only the points keep() likes (in order)."""
    b2 = bm.copy()
    geom = b2.verts[:] + b2.edges[:] + b2.faces[:]
    r = bmesh.ops.bisect_plane(b2, geom=geom, plane_co=co, plane_no=no, dist=1e-5)
    cut_e = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    # walk edge chains into loops
    adj = {}
    for e in cut_e:
        a, c = e.verts; adj.setdefault(a, []).append(c); adj.setdefault(c, []).append(a)
    seen, loops = set(), []
    for v0 in adj:
        if v0 in seen: continue
        loop, v, prev = [v0], v0, None; seen.add(v0)
        while True:
            nx = [u for u in adj[v] if u is not prev and u not in seen]
            if not nx: break
            prev, v = v, nx[0]; seen.add(v); loop.append(v)
        loops.append([(u.co.copy()) for u in loop])
    b2.free()
    P0 = Vector(pick)
    print('CUT', [(len(L), round(min(p.y for p in L),3), round(max(p.y for p in L),3)) for L in loops[:6]])
    loops.sort(key=lambda L: min((p - P0).length for p in L))
    L = loops[0]
    if keep:
        # rotate the loop so it starts outside `keep`, then keep the longest inside run
        bad = [i for i, p in enumerate(L) if not keep(p)]
        if bad:
            L = L[bad[0]:] + L[:bad[0]]
            runs, cur = [], []
            for p in L:
                if keep(p): cur.append(p)
                elif cur: runs.append(cur); cur = []
            if cur: runs.append(cur)
            L = max(runs, key=len)
    out = []
    for p in L:
        loc, nrm, _, _ = bvh.find_nearest(p)
        out.append((loc + nrm.normalized() * R_TUBE * 0.6, nrm))
    return out

def smooth(pts, step=0.012, closed=False):
    P = [p for p, n in pts]
    if len(P) < 2: return P
    # resample by length, then a light average
    L = [P[0]]
    for p in P[1:]:
        if (p - L[-1]).length >= step: L.append(p)
    if closed and len(L) > 3: L.append(L[0])
    for _ in range(2):
        L = [L[0]] + [(L[i - 1] + L[i] * 2 + L[i + 1]) / 4 for i in range(1, len(L) - 1)] + [L[-1]]
    return L

TUBES = []   # (points, material, closed)
def tube(pts, mat, closed=False, r=None):
    if len(pts) >= 2: TUBES.append((pts, mat, closed, r or R_TUBE))

FRONT = lambda p: p.y < -0.02

# ── 8A's lines (Blender: front = -y, z up, her feet at 0, 1.59 m tall). Mirrored pairs are drawn on her left (+x). ──
def mirror(pts2): return [(-x, z) for x, z in pts2]
def both(pts2, mat, side=-1, r=None):
    for P2 in (pts2, mirror(pts2)): tube(smooth(proj(P2, side), 0.006), mat, r=r)
# blue: the top
tube(smooth(cut(Vector((0, 0, 1.072)), Vector((0, 0, 1)), (0, -0.12, 1.072)), closed=True), 'ns_blue', True)          # under the bust, all round
both([(0.08, 1.33), (0.088, 1.29), (0.105, 1.23), (0.14, 1.16), (0.158, 1.10), (0.16, 1.075)], 'ns_blue')            # the straps, front
both([(0.08, 1.33), (0.09, 1.27), (0.11, 1.20), (0.13, 1.13), (0.14, 1.075)], 'ns_blue', side=1)                    # the straps, back
for sx in (1, -1):
    tube(smooth(cut(Vector((sx * 0.08, 0, 1.3)), Vector((1, 0, 0)), (sx * 0.08, 0, 1.36), keep=lambda p: p.z > 1.28)), 'ns_blue')   # over the shoulder
tube(smooth(proj([(-0.08, 1.31), (-0.065, 1.26), (-0.035, 1.228), (0, 1.22), (0.035, 1.228), (0.065, 1.26), (0.08, 1.31)])), 'ns_blue')  # the neckline
# blue: the bottom (a low band + high-cut leg holes)
tube(smooth(cut(Vector((0, 0, 0.885)), Vector((0, -0.25, 1)).normalized(), (0, -0.12, 0.89)), closed=True), 'ns_blue', True)
for sx in (1, -1):
    a, b, c = Vector((sx * 0.012, -0.075, 0.742)), Vector((sx * 0.178, -0.02, 0.885)), Vector((sx * 0.04, 0.075, 0.775))
    n = (b - a).cross(c - a).normalized()
    tube(smooth(cut(a, n, (sx * 0.13, -0.07, 0.81), keep=lambda p, sx=sx: p.x * sx > 0.004), 0.012), 'ns_blue')
# pink: the knees, the face
both([(0.112, 0.485), (0.114, 0.458), (0.128, 0.44)], 'ns_pink')
both([(0.112, 0.485), (0.114, 0.458), (0.128, 0.44)], 'ns_pink', side=1)
both([(0.014, 1.527), (0.03, 1.533), (0.05, 1.526)], 'ns_pink', r=0.0045)                                              # brows
both([(0.015, 1.509), (0.03, 1.516), (0.047, 1.51), (0.03, 1.504), (0.015, 1.509)], 'ns_pink', r=0.0042)               # eyes
tube(smooth(proj([(0.006, 1.49), (0.011, 1.468), (0.004, 1.461), (-0.004, 1.461)]), 0.004), 'ns_pink', r=0.004)          # nose
tube(smooth(proj([(-0.022, 1.441), (-0.008, 1.446), (0, 1.444), (0.008, 1.446), (0.022, 1.441)]), 0.004), 'ns_pink', r=0.0045)   # lips
tube(smooth(proj([(-0.02, 1.439), (0, 1.431), (0.02, 1.439)]), 0.004), 'ns_pink', r=0.0045)
# dark: the box's cables (the box itself is a Meshy model on Spine02)
both([(0.05, 0.975), (0.085, 0.955), (0.115, 0.92), (0.125, 0.895)], 'ns_dark', r=0.004)
both([(0.05, 0.99), (0.08, 1.02), (0.1, 1.05), (0.11, 1.075)], 'ns_dark', r=0.004)

def make_tube(i, pts, mat, closed, r):
    cu = bpy.data.curves.new(f'ns_c{i}', 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for k, p in enumerate(pts): sp.points[k].co = (p.x, p.y, p.z, 1)
    sp.use_cyclic_u = closed
    cu.bevel_depth = r; cu.bevel_resolution = 2; cu.use_fill_caps = True
    ob = bpy.data.objects.new(f'ns_c{i}', cu); bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); bpy.ops.object.convert(target='MESH')
    ob = bpy.context.view_layer.objects.active
    m = bpy.data.materials.get(mat) or _nsmat(mat)
    ob.data.materials.append(m)
    return ob
parts = [make_tube(i, *t) for i, t in enumerate(TUBES)]
tubes_ob = None
if parts:
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    tubes_ob = bpy.context.view_layer.objects.active; tubes_ob.name = 'ns_tubes'; tubes_ob.data.name = 'ns_tubes'
    # weights from her skin (nearest face, interpolated), then bound to her rig
    for g in body.vertex_groups: tubes_ob.vertex_groups.new(name=g.name)
    dt = tubes_ob.modifiers.new('dt', 'DATA_TRANSFER'); dt.object = body
    dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}; dt.vert_mapping = 'POLYINTERP_NEAREST'
    dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
    bpy.context.view_layer.objects.active = tubes_ob; bpy.ops.object.modifier_apply(modifier='dt')
    tubes_ob.parent = arm
    md = tubes_ob.modifiers.new('Armature', 'ARMATURE'); md.object = arm
    print('TUBES', len(TUBES), len(tubes_ob.data.vertices))

# ── THE BOX: the Meshy transformer at her navel, rigid on Spine01, its sheets cut to 256 px ──
box = None
if BOX:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=BOX)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    box = bpy.context.view_layer.objects.active
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in new:
        if o != box and o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    V = np.array([v.co[:] for v in box.data.vertices]); lo, hi = V.min(0), V.max(0)
    k = 0.105 / (hi[0] - lo[0])                                   # 10.5 cm across, cables and all
    hit = bvh.ray_cast(Vector((0, -1, 0.975)), Vector((0, 1, 0)), 3.0)[0]
    for v in box.data.vertices:
        c = (Vector(v.co) - Vector(((lo[0] + hi[0]) / 2, hi[1], (lo[2] + hi[2]) / 2))) * k
        v.co = c + Vector((0, hit.y - 0.004, 0.975))
    box.name = 'ns_box'; box.data.name = 'ns_box'
    for m in box.data.materials:
        if m and m.use_nodes:
            for nd in m.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image and nd.image.size[0] > 256: nd.image.scale(256, 256)
    box.parent = arm
    vg = box.vertex_groups.new(name='Spine01'); vg.add(range(len(box.data.vertices)), 1.0, 'REPLACE')
    md = box.modifiers.new('Armature', 'ARMATURE'); md.object = arm

# ── the head as its own mesh: the game rims the body raw (inner contours: arms over her, the bust) but the head at its edge
#    only (its eye sockets and lips would scribble), so her face is its tubes, like 8A ──
head = body.copy(); head.data = body.data.copy(); bpy.context.scene.collection.objects.link(head)
head.name = 'ns_head'; head.data.name = 'ns_head'
def head_face(me_, f):
    g = body.vertex_groups['Head'].index
    for vi in f.vertices:
        w = next((ge.weight for ge in me_.vertices[vi].groups if ge.group == g), 0)
        if w < 0.5: return False
    return True
for ob, keep_head in ((head, True), (body, False)):
    bmh = bmesh.new(); bmh.from_mesh(ob.data); bmh.faces.ensure_lookup_table()
    hf = [head_face(ob.data, ob.data.polygons[i]) for i in range(len(ob.data.polygons))]
    bmesh.ops.delete(bmh, geom=[f for f in bmh.faces if hf[f.index] != keep_head], context='FACES')
    bmh.to_mesh(ob.data); bmh.free()
print('HEAD', len(head.data.vertices), 'BODY', len(body.data.vertices))
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in (body, hair, tubes_ob, head, box) and not o.name.startswith('ns_'): bpy.data.objects.remove(o, do_unlink=True)


# ══ THE SIGN TUBE: one glass tube, N rings, a shape key a spell shape (her outline, arrow, heart, OPEN, CLOSED). Every shape
#    uses the same rings in order, so a blend between two shows the glass unbending and rebending. Strokes inside a shape are
#    joined by a run of rings at radius 0, as a real sign's tube runs blacked-out between its letters. Units: metres, x right,
#    y up, centred on 0 (the game stands it on her square, faces it to the camera, lays the heart on the floor). ══
SIGN_N = 260
def _outline_loop():
    from PIL import Image, ImageDraw
    RES = 0.004; W_, H_ = 300, 430
    img = Image.new('L', (W_, H_), 0); dr = ImageDraw.Draw(img)
    for ob in (body, head, hair):
        mw_ = ob.matrix_world; me_ = ob.data
        for f in me_.polygons:
            pts = [(mw_ @ me_.vertices[i].co) for i in f.vertices]
            dr.polygon([(W_ / 2 + p.x / RES, H_ - 8 - p.z / RES) for p in pts], fill=255)
    M = np.array(img) > 0
    # Moore-neighbour trace of the outer edge, from the top-most pixel
    ys, xs = np.nonzero(M); i0 = np.argmin(ys * 10000 + xs); start = (ys[i0], xs[i0])
    nb = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
    cur, back, path = start, 6, [start]
    for _ in range(20000):
        for k in range(8):
            d = (back + 1 + k) % 8; y, x = cur[0] + nb[d][0], cur[1] + nb[d][1]
            if 0 <= y < H_ and 0 <= x < W_ and M[y, x]:
                back = (d + 4) % 8; cur = (y, x); break
        if cur == start: break
        path.append(cur)
    return [((x - W_ / 2) * RES, (H_ - 8 - y) * RES) for y, x in path]
def _strokes_len(strokes):
    L = 0
    for i, s_ in enumerate(strokes):
        for a, b in zip(s_[:-1], s_[1:]): L += math.dist(a, b)
        if i: L += math.dist(strokes[i - 1][-1], s_[0])
    return L
def _sample(strokes, n):
    """n points along the strokes in order; a point on a join between strokes gets radius 0"""
    segs = []
    for i, s_ in enumerate(strokes):
        if i: segs.append((strokes[i - 1][-1], s_[0], 0.0))
        for a, b in zip(s_[:-1], s_[1:]): segs.append((a, b, 1.0))
    tot = sum(math.dist(a, b) for a, b, _ in segs) or 1
    out, acc_, si = [], 0.0, 0
    lens = [math.dist(a, b) for a, b, _ in segs]
    for k in range(n):
        t = tot * k / (n - 1)
        while si < len(segs) - 1 and acc_ + lens[si] < t: acc_ += lens[si]; si += 1
        a, b, r = segs[si]; u = 0 if lens[si] == 0 else min(1, (t - acc_) / lens[si])
        out.append(((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), r))
    # a join's ends stay lit only if they sit on a stroke: blacken the whole run of a join
    return out
def _arc(cx, cy, rx, ry, a0, a1, n=14):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / (n - 1))), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / (n - 1)))) for i in range(n)]
def _letters(word, h=0.42, w=0.27, gap=0.09):
    G = {   # strokes in a 1 x 1 box, rounded like bent glass
        'O': [_arc(0.5, 0.5, 0.5, 0.5, 90, 450, 24)],
        'P': [[(0, 0), (0, 1), (0.55, 1)] + _arc(0.55, 0.75, 0.4, 0.25, 90, -90, 10) + [(0, 0.5)]],
        'E': [[(0.95, 1), (0, 1), (0, 0), (0.95, 0)], [(0, 0.52), (0.75, 0.52)]],
        'N': [[(0, 0), (0, 1), (1, 0), (1, 1)]],
        'C': [_arc(0.55, 0.5, 0.5, 0.5, 45, 315, 18)],
        'L': [[(0, 1), (0, 0), (0.9, 0)]],
        'S': [_arc(0.5, 0.75, 0.45, 0.25, 20, 270, 12) + _arc(0.5, 0.25, 0.45, 0.25, 90, -160, 12)],
        'D': [[(0, 0), (0, 1), (0.45, 1)] + _arc(0.45, 0.5, 0.55, 0.5, 90, -90, 14) + [(0, 0)]],
    }
    st, x = [], 0.0
    for ch in word:
        for s_ in G[ch]: st.append([(x + px * w, py * h) for px, py in s_])
        x += w + gap
    cx = (x - gap) / 2
    return [[(px - cx, py - h / 2) for px, py in s_] for s_ in st]
def _heart(n=60, size=0.5):
    out = []
    for k in range(n):
        t = 2 * math.pi * k / (n - 1)
        out.append((size * 16 * math.sin(t) ** 3 / 16, size * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16))
    return [out]
SHAPES = {
    'outline': [_outline_loop() + [_outline_loop()[0]]],
    'arrow': [[(-0.75, 0), (0.78, 0)], [(0.5, 0.24), (0.8, 0), (0.5, -0.24)], [(-0.75, 0.16), (-0.6, 0), (-0.75, -0.16)]],
    'heart': _heart(),
    'open': _letters('OPEN'),
    'closed': _letters('CLOSED', w=0.22, gap=0.07),
}
SIGN_R = 0.012
SIGN_GLOW_R = 0.045   # the soft glow round the tube (the game draws it additive): a second, fatter tube on the same shape keys
def _sign_mesh(shape_pts, R=SIGN_R):
    """the tube for one shape: rings of 8 round each point, radius 0 on a join"""
    pts = [Vector((p[0], 0, p[1])) for p, _ in shape_pts]; rs = [r for _, r in shape_pts]
    V = []
    for i, p in enumerate(pts):
        tng = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
        if tng.length < 1e-6: tng = Vector((1, 0, 0))
        tng.normalize(); nrm = Vector((0, 1, 0)).cross(tng).normalized() if abs(tng.y) < 0.99 else Vector((1, 0, 0))
        bin_ = tng.cross(nrm).normalized()
        for k in range(8):
            a = 2 * math.pi * k / 8
            V.append(p + (nrm * math.cos(a) + bin_ * math.sin(a)) * R * rs[i])
    return V
def _sign_obj(name, R, mat):
    keys = list(SHAPES)
    vsets = {k: _sign_mesh(_sample(SHAPES[k], SIGN_N), R) for k in keys}
    me_ = bpy.data.meshes.new(name); F = []
    for i in range(SIGN_N - 1):
        for k in range(8):
            a, b = i * 8 + k, i * 8 + (k + 1) % 8
            F.append((a, b, b + 8, a + 8))
    me_.from_pydata([v[:] for v in vsets['outline']], [], F); me_.update()
    ob = bpy.data.objects.new(name, me_); bpy.context.scene.collection.objects.link(ob)
    ob.shape_key_add(name='outline')
    for k in keys[1:]:
        sk = ob.shape_key_add(name=k)
        for i, v in enumerate(vsets[k]): sk.data[i].co = v
    for p_ in me_.polygons: p_.use_smooth = True
    me_.materials.append(bpy.data.materials.get(mat) or _nsmat(mat))
    return ob
def build_sign(out_path):
    """ns_sign = the tube (ns_pink), ns_sign_glow = the glow round it (ns_glow); the same shape keys on both"""
    obs = [_sign_obj('ns_sign', SIGN_R, 'ns_pink'), _sign_obj('ns_sign_glow', SIGN_GLOW_R, 'ns_glow')]
    for o in bpy.context.selected_objects: o.select_set(False)
    for ob in obs: ob.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', use_selection=True, export_animations=False,
                              export_morph=True, export_morph_normal=False, export_apply=False, export_skins=False, export_extras=True)
    print('WROTE SIGN', out_path, [len(o.data.vertices) for o in obs], list(SHAPES))
    for ob in obs: bpy.data.objects.remove(ob, do_unlink=True)

if '--sign' in A: build_sign(A[A.index('--sign') + 1])
hidden = _nsmat('ns_hidden')
for o in (body, head, hair):
    o.data.materials.clear(); o.data.materials.append(hidden)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(export_image_format='JPEG', export_jpeg_quality=85, filepath=OUT, export_format='GLB', use_selection=True, export_animations=False,
                          export_morph=False, export_apply=False, export_skins=True, export_extras=True)
print('WROTE', OUT)
