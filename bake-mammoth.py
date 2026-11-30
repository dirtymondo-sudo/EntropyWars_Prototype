# THE MAMMOTH'S BONES (2026-11-30, thread "Build the Rider, Mammoth and Beast Tamer"): mondo's pick 5 (the red woolly mammoth with the
# tribe's saddle), a still Meshy model, stood on the skeleton of HIS elephant (Assets/world/animals/elephant/elephant-3d.fbx: 42 bones,
# IDLE / WALK / RUN). The mammoth is scaled so its feet stand on the elephant's feet, every vertex takes the weights of the nearest
# point of the elephant's own skin (a data transfer), the elephant's mesh goes, and the file keeps the elephant's three clips (renamed
# Idle / Walk / Run) + four made here from the same bones: Toss (the tusks dip and fling up), Trumpet (head and trunk up), Hit (a
# flinch back) and Death (it rolls over onto its side). The elephant file itself is untouched.
# Usage (needs `pip install bpy`): python3 -I bake-mammoth.py <elephant-3d.fbx> <mammoth.glb (Meshy)> <out.glb> [render.png]
# The game side: three-renderer.js THE MAMMOTH (procRig `mammothBody`). Notes: docs/notes/champions-combat.md "THE MAMMOTH".
import bpy, sys, math, mathutils
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
FBX, MAM, OUT = A[0], A[1], A[2]
REN = A[3] if len(A) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True)


def imp(fn, **kw):
    before = set(bpy.data.objects); fn(**kw); return [o for o in bpy.data.objects if o not in before]


E = imp(bpy.ops.import_scene.fbx, filepath=FBX)
arm = [o for o in E if o.type == 'ARMATURE'][0]
ele = [o for o in E if o.type == 'MESH'][0]
for o in E:
    if o.type not in ('ARMATURE', 'MESH'): bpy.data.objects.remove(o, do_unlink=True)
arm.data.pose_position = 'REST'
bpy.context.view_layer.update()
M = imp(bpy.ops.import_scene.gltf, filepath=MAM)
mam = [o for o in M if o.type == 'MESH'][0]
for o in M:
    if o is not mam and o.type != 'MESH':
        pass
# flatten the mammoth's own transforms into its vertices
bpy.ops.object.select_all(action='DESELECT')
mw = mam.matrix_world.copy(); mam.parent = None; mam.matrix_world = mw
bpy.context.view_layer.objects.active = mam; mam.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in M:
    if o is not mam: bpy.data.objects.remove(o, do_unlink=True)


def feet(vs, zcut):
    lo = [v for v in vs if v.z < zcut]
    ys = sorted(v.y for v in lo); mid = (ys[0] + ys[-1]) / 2
    f = [v.y for v in lo if v.y < mid]; h = [v.y for v in lo if v.y >= mid]
    return sum(f) / len(f), sum(h) / len(h), min(v.z for v in vs)


# both face -Y (the head) in Blender
ev = [ele.matrix_world @ v.co for v in ele.data.vertices]
mv = [v.co.copy() for v in mam.data.vertices]
ez0 = min(v.z for v in ev); mz0 = min(v.z for v in mv)
ef, eh, _ = feet(ev, ez0 + 0.12)
mf, mh, _ = feet(mv, mz0 + 0.03)
s = (eh - ef) / (mh - mf)
print('elephant feet', round(ef, 3), round(eh, 3), 'mammoth feet', round(mf, 3), round(mh, 3), 'scale', round(s, 3))
cx = sum(v.x for v in mv) / len(mv)
for v in mam.data.vertices:
    c = v.co
    v.co = mathutils.Vector(((c.x - cx) * s, (c.y - mf) * s + ef, (c.z - mz0) * s + ez0))
mam.data.update()
# the weights: the nearest point of the elephant's skin
for g in ele.vertex_groups: mam.vertex_groups.new(name=g.name)
dt = mam.modifiers.new('dt', 'DATA_TRANSFER')
dt.object = ele; dt.use_vert_data = True; dt.data_types_verts = {'VGROUP_WEIGHTS'}
dt.vert_mapping = 'POLYINTERP_NEAREST'; dt.layers_vgroup_select_src = 'ALL'; dt.layers_vgroup_select_dst = 'NAME'
bpy.context.view_layer.objects.active = mam
bpy.ops.object.modifier_apply(modifier='dt')
# a leg's weight never crosses to the other side (the nearest skin of the inner thigh can be the other leg's)
VG = {g.index: g.name for g in mam.vertex_groups}
for v in mam.data.vertices:
    x = v.co.x
    for n, w in [(VG[g.group], g.weight) for g in v.groups]:
        if not n.startswith('leg_'): continue
        wrong = (x > 0.04 and '_right_' in n) or (x < -0.04 and '_left_' in n) or abs(x) <= 0.04
        if wrong:
            mam.vertex_groups[n].remove([v.index])
            mam.vertex_groups['pelvis' if '_hind_' in n else 'body_bot'].add([v.index], w, 'ADD')
# the tusks are ivory: a tusk that bends with the trunk reads as rubber, so out to the side of the trunk's line the trunk's
# weight eases over to the head (a ramp, not a cut: a cut tears the skin where the two meet)
TR = [g.index for g in mam.vertex_groups if g.name.startswith('trunk')]
hd = mam.vertex_groups['head0']
headY = (arm.matrix_world @ arm.data.bones['head0'].head_local).y


def _ss(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


# in front of the front legs everything rides the head (the trunk's tip lies by the elephant's front legs, so it picked up leg weight)
hoofY = (arm.matrix_world @ arm.data.bones['leg_front_left_hoof'].head_local).y
HT = set(TR) | {hd.index}
for v in mam.data.vertices:
    if v.co.y > hoofY - 0.22: continue
    moved = 0
    for n, w in [(mam.vertex_groups[g.group].name, g.weight) for g in v.groups if g.group not in HT]:
        mam.vertex_groups[n].remove([v.index]); moved += w
    if moved: hd.add([v.index], moved, 'ADD')
# normalise
for v in mam.data.vertices:
    t = sum(g.weight for g in v.groups)
    if t > 0:
        for g in v.groups: g.weight /= t
# smooth the weights twice over the mesh's edges (a seam of nearest-skin picks left alone tears)
nb = [[] for _ in mam.data.vertices]
for e in mam.data.edges:
    a, b = e.vertices; nb[a].append(b); nb[b].append(a)
W = [{g.group: g.weight for g in v.groups} for v in mam.data.vertices]
for _ in range(int(__import__('os').environ.get('SMOOTH', '3'))):
    N = []
    for i, w in enumerate(W):
        acc = dict((k, x * 0.5) for k, x in w.items())
        if nb[i]:
            f = 0.5 / len(nb[i])
            for j in nb[i]:
                for k, x in W[j].items(): acc[k] = acc.get(k, 0) + x * f
        t = sum(acc.values()) or 1
        N.append({k: x / t for k, x in acc.items() if x / t > 0.01})
    W = N
for g in mam.vertex_groups: g.remove(list(range(len(mam.data.vertices))))
for i, w in enumerate(W):
    t = sum(w.values()) or 1
    for k, x in w.items(): mam.vertex_groups[k].add([i], x / t, 'REPLACE')
bpy.data.objects.remove(ele, do_unlink=True)
mam.parent = arm
mam.matrix_parent_inverse = arm.matrix_world.inverted()
mod = mam.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
mam.name = 'Mammoth'; arm.name = 'MammothRig'
arm.data.pose_position = 'POSE'
# the clips: the elephant's three, renamed
keep = {'IDLE': 'Idle', 'WALK': 'Walk', 'RUN': 'Run'}
for a in list(bpy.data.actions):
    k = a.name.split('|')[-1]
    if k in keep: a.name = keep[k]
    else: bpy.data.actions.remove(a)
# the trunk is held at rest in every clip (it rides the head): the elephant's swing is for a longer trunk than this one, and
# the tusks sit in the same skin, so a swinging trunk bends the ivory
def _fcs(a):
    if hasattr(a, 'fcurves') and a.fcurves is not None and len(a.fcurves): return a.fcurves, None
    out = []
    for L in getattr(a, 'layers', []):
        for st in L.strips:
            for cb in st.channelbags: out.append(cb)
    return None, out
for a in bpy.data.actions:
    fc, bags = _fcs(a)
    for coll in ([fc] if fc is not None else [cb.fcurves for cb in bags]):
        for f in [f for f in coll if 'pose.bones["trunk' in f.data_path]: coll.remove(f)
# four more, keyed on the same bones (rotations about WORLD axes, turned into each bone's own frame)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
PB = arm.pose.bones
RW = {b.name: (arm.matrix_world @ b.matrix_local).to_3x3().normalized() for b in arm.data.bones}


def rot(name, axis, ang):
    """a pose rotation about a world axis (X = across the body, Y = nose to tail, Z = up) for bone `name`"""
    R = RW[name]
    ax = mathutils.Vector({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[axis])
    loc = (R.inverted() @ ax).normalized()
    return mathutils.Quaternion(loc, ang)


def make(name, frames, fn):
    act = bpy.data.actions.new(name)
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        u = f / frames
        for pb in PB:
            pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        for bn, q, loc in fn(u):
            pb = PB[bn]; pb.rotation_quaternion = q @ pb.rotation_quaternion
            if loc is not None:
                R = RW[bn]; pb.location = pb.location + (R.inverted() @ mathutils.Vector(loc)) / arm.scale[0]
        for pb in PB:
            pb.keyframe_insert('rotation_quaternion', frame=f + 1); pb.keyframe_insert('location', frame=f + 1)
    act.use_fake_user = True
    return act


def sm(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def bump(u, a, m, b): return sm(u, a, m) * (1 - sm(u, m, b))


TRUNK = ['trunk%d' % i for i in range(1, 11)]


def toss(u):
    dip = bump(u, 0.0, 0.3, 0.5); up = bump(u, 0.35, 0.55, 1.0)
    out = [('head0', rot('head0', 'X', 0.35 * dip - 0.45 * up), None),
           ('body', rot('body', 'X', 0.0), (0, -0.25 * dip + 0.1 * up, -0.08 * dip))]
    for i, t in enumerate(TRUNK): out.append((t, rot(t, 'X', 0.06 * up - 0.03 * dip), None))
    return out


def trumpet(u):
    k = bump(u, 0.0, 0.3, 1.0)
    out = [('head0', rot('head0', 'X', -0.22 * k), None), ('body', rot('body', 'X', 0.0), (0, 0.1 * k, 0.05 * k))]
    # (no trunk curl: the mammoth's trunk is shorter than the elephant's chain, so a curl flings its tip out on a long arm)
    return out


def hit(u):
    k = bump(u, 0.0, 0.15, 1.0)
    return [('body', rot('body', 'X', -0.05 * k), (0, 0.18 * k, 0)), ('head0', rot('head0', 'Z', 0.25 * k * math.sin(u * 12)), None)]


def death(u):
    k = sm(u, 0.1, 0.75); bend = bump(u, 0.0, 0.25, 0.6)
    out = [('body', rot('body', 'Y', 1.45 * k), (0.55 * k, 0, -0.45 * k - 0.15 * bend)), ('head0', rot('head0', 'X', 0.3 * k), None)]
    for leg in ('front_left', 'front_right', 'hind_left', 'hind_right'):
        out.append(('leg_%s_top1' % leg, rot('leg_%s_top1' % leg, 'X', (0.4 if 'front' in leg else -0.4) * bend), None))
    return out


make('Toss', 36, toss); make('Trumpet', 54, trumpet); make('Hit', 18, hit); make('Death', 48, death)
arm.animation_data.action = bpy.data.actions['Idle']
bpy.ops.object.mode_set(mode='OBJECT')
for a in bpy.data.actions:
    t = arm.animation_data.nla_tracks.new(); t.name = a.name; t.strips.new(a.name, int(a.frame_range[0]), a); t.mute = True
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); mam.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_force_sampling=True, export_frame_range=False, export_yup=True, export_apply=False)
print('wrote', OUT, 'actions', [a.name for a in bpy.data.actions])
if REN:
    bpy.context.scene.render.engine = 'BLENDER_WORKBENCH'
    bpy.context.scene.display.shading.color_type = 'TEXTURE'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.scene.collection.objects.link(cam)
    cam.location = (6.5, -5.5, 2.6); cam.rotation_euler = (math.radians(80), 0, math.radians(50))
    bpy.context.scene.camera = cam
    bpy.context.scene.render.resolution_x = 900; bpy.context.scene.render.resolution_y = 600
    shots = [('Idle', 1), ('Walk', 40), ('Toss', 20), ('Trumpet', 25), ('Death', 49)]
    for nm, fr in shots:
        for t in arm.animation_data.nla_tracks: t.mute = True
        arm.animation_data.action = bpy.data.actions[nm]
        bpy.context.scene.frame_set(fr)
        bpy.context.scene.render.filepath = REN.replace('.png', '_%s.png' % nm)
        bpy.ops.render.render(write_still=True)
