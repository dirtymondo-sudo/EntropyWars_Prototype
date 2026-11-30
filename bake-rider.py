# THE RIDER'S RAPTOR (2026-11-30, thread "Build the Rider, Mammoth and Beast Tamer"): mondo's picks 1 + 3 (the tribe's riders on the
# feathered raptor). Two Meshy files go in: the raptor (a still model, no bones) and the rider (Meshy's own humanoid rig). Out comes
# ONE file, the mounted unit:
#   * the raptor gets a skeleton made here (rpHips, rpSpine, rpChest, rpNeck, rpHead, four tail bones, two arms, two legs of three
#     bones), its skin weighted to the nearest bone (a leg only takes its own side), and seven clips keyed here on those bones:
#     Idle, Trot (the walk), Gallop (the run), Bite, Roar, Hit, Death;
#   * the rider is scaled, sat in the saddle (the thighs out and forward, the knees bent: that pose becomes the rider's rest), and
#     its Hips bone becomes a child of the raptor's rpSpine, so the rider goes wherever the raptor's back goes.
# The game animates the rider with the shared library like any Meshy unit and lays the raptor's clips under it, the way THE CENTAUR
# does (three-renderer.js THE RIDER, procRig `riderMount`; the rider's Hips and legs are held at this rest). On foot the rider is
# Meshy's rigged file as it came. Usage (needs `pip install bpy`):
#   python3 -I bake-rider.py <raptor.glb> <rider_rigged.glb> <out.glb> [--seat 0.0] [--scale 2.4] [--rider-scale 1.0]
# Notes: docs/notes/champions-combat.md "THE RIDER".
import bpy, sys, math, mathutils, os
A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
RAP, HUM, OUT = A[0], A[1], A[2]


def opt(k, d):
    return float(A[A.index(k) + 1]) if k in A else d


S = opt('--scale', 2.4); RS = opt('--rider-scale', 1.0); SEATZ = opt('--seat', 0.0)
bpy.ops.wm.read_factory_settings(use_empty=True)


def imp(p):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in before]


R = imp(RAP)
rap = [o for o in R if o.type == 'MESH'][0]
mw = rap.matrix_world.copy(); rap.parent = None; rap.matrix_world = mw
for o in R:
    if o is not rap: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = rap; rap.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
z0 = min(v.co.z for v in rap.data.vertices)
for v in rap.data.vertices: v.co = mathutils.Vector((v.co.x * S, v.co.y * S, (v.co.z - z0) * S))
rap.data.update(); rap.name = 'Raptor'


def P(x, y, z):   # a point in the Meshy model's own units (its feet at z -0.34) -> the scaled, floored raptor
    return mathutils.Vector((x * S, y * S, (z - z0) * S))


# --- the skeleton (the head on -Y, like every unit file before export)
J = {
    'rpHips': (P(0, 0.03, 0.05), P(0, -0.08, 0.07), None),
    'rpSpine': (P(0, -0.08, 0.07), P(0, -0.19, 0.08), 'rpHips'),
    'rpChest': (P(0, -0.19, 0.08), P(0, -0.27, 0.13), 'rpSpine'),
    'rpNeck': (P(0, -0.27, 0.13), P(0, -0.33, 0.2), 'rpChest'),
    'rpHead': (P(0, -0.33, 0.2), P(0, -0.475, 0.21), 'rpNeck'),
    'rpTail1': (P(0, 0.03, 0.05), P(0, 0.14, 0.08), 'rpHips'),
    'rpTail2': (P(0, 0.14, 0.08), P(0, 0.25, 0.15), 'rpTail1'),
    'rpTail3': (P(0, 0.25, 0.15), P(0, 0.35, 0.23), 'rpTail2'),
    'rpTail4': (P(0, 0.35, 0.23), P(0, 0.475, 0.32), 'rpTail3'),
    'rpArmL': (P(0.04, -0.24, 0.03), P(0.045, -0.29, -0.1), 'rpChest'),
    'rpArmR': (P(-0.04, -0.24, 0.03), P(-0.045, -0.29, -0.1), 'rpChest'),
    # the file stands mid-stride: the left foot back, the right forward
    'rpThighL': (P(0.05, 0.0, 0.02), P(0.05, -0.04, -0.13), 'rpHips'),
    'rpShinL': (P(0.05, -0.04, -0.13), P(0.05, 0.1, -0.25), 'rpThighL'),
    'rpFootL': (P(0.05, 0.1, -0.25), P(0.058, 0.03, -0.335), 'rpShinL'),
    'rpThighR': (P(-0.05, 0.0, 0.02), P(-0.05, -0.08, -0.12), 'rpHips'),
    'rpShinR': (P(-0.05, -0.08, -0.12), P(-0.045, -0.01, -0.24), 'rpThighR'),
    'rpFootR': (P(-0.045, -0.01, -0.24), P(-0.057, -0.14, -0.335), 'rpShinR'),
}
ad = bpy.data.armatures.new('RaptorRig'); arm = bpy.data.objects.new('RaptorRig', ad)
bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, p) in J.items():
    b = ad.edit_bones.new(n); b.head = h; b.tail = t
for n, (h, t, p) in J.items():
    if p: ad.edit_bones[n].parent = ad.edit_bones[p]; ad.edit_bones[n].use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')


# --- the weights: the nearest bone segment (inverse fourth power over the bones within 1.6x the nearest); a leg bone only takes
# vertices on its own side, an arm only the small arms' place, the head only the head's
def segd(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab)))); return (p - (a + ab * t)).length


for n in J: rap.vertex_groups.new(name=n)
for v in rap.data.vertices:
    p = v.co
    ds = []
    for n, (h, t, par) in J.items():
        if n.endswith('L') and n[-2] != 'i' and ('Thigh' in n or 'Shin' in n or 'Foot' in n or 'Arm' in n) and p.x < 0.01 * S: continue
        if n.endswith('R') and ('Thigh' in n or 'Shin' in n or 'Foot' in n or 'Arm' in n) and p.x > -0.01 * S: continue
        ds.append((segd(p, h, t), n))
    ds.sort(); dmin = max(ds[0][0], 1e-4)
    use = [(d, n) for d, n in ds if d < dmin * 1.6][:3]
    ws = [(1.0 / max(d, 1e-4) ** 4, n) for d, n in use]; tot = sum(w for w, n in ws)
    for w, n in ws: rap.vertex_groups[n].add([v.index], w / tot, 'REPLACE')
rap.parent = arm
m = rap.modifiers.new('Armature', 'ARMATURE'); m.object = arm

# --- the rider
U = imp(HUM)
uarm = [o for o in U if o.type == 'ARMATURE'][0]
hum = [o for o in U if o.type == 'MESH'][0]
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o not in (hum, rap): bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
if uarm.animation_data: uarm.animation_data.action = None
uarm.scale = tuple(c * RS for c in uarm.scale)
bpy.context.view_layer.update()
# sit: the pose bones turned about world axes (X across, Y nose-to-tail, Z up; the rider faces -Y like the raptor)
bpy.context.view_layer.objects.active = uarm; bpy.ops.object.mode_set(mode='POSE')


def turn(bn, axis, ang):
    pb = uarm.pose.bones[bn]
    Rw = (uarm.matrix_world @ pb.bone.matrix_local).to_3x3().normalized()
    ax = (Rw.inverted() @ mathutils.Vector(axis)).normalized()
    pb.rotation_mode = 'QUATERNION'
    pb.rotation_quaternion = mathutils.Quaternion(ax, ang) @ pb.rotation_quaternion
    bpy.context.view_layer.update()


for side, sg in (('Left', 1), ('Right', -1)):
    turn(side + 'UpLeg', (0, 1, 0), -sg * math.radians(32))     # out to the side, over the raptor's flanks
    # the rider faces -Y: a turn about +X swings a hanging limb toward +Y (the tail), so FORWARD is a NEGATIVE turn (11-30: the first
    # bake had these signs the other way round, the thighs went back and the knees bent backwards; mondo saw it)
    turn(side + 'UpLeg', (1, 0, 0), -math.radians(62))          # forward
    turn(side + 'Leg', (1, 0, 0), math.radians(88))             # the knee bent, the shin back down the flank
    turn(side + 'Foot', (1, 0, 0), -math.radians(16))           # the sole near level, the toes a little down
bpy.ops.object.mode_set(mode='OBJECT')
# the pose becomes the rest: bake the skin in that pose, then the bones' rest
bpy.context.view_layer.objects.active = hum
for md in hum.modifiers:
    if md.type == 'ARMATURE':
        bpy.ops.object.modifier_apply(modifier=md.name)
bpy.context.view_layer.objects.active = uarm; bpy.ops.object.mode_set(mode='POSE')
bpy.ops.pose.armature_apply(selected=False)
bpy.ops.object.mode_set(mode='OBJECT')
md = hum.modifiers.new('Armature', 'ARMATURE'); md.object = uarm
# seat: the rider's crotch (between the thighs' heads) on the saddle's top over rpSpine
hb = uarm.data.bones['Hips']
lh = uarm.matrix_world @ uarm.data.bones['LeftUpLeg'].head_local; rh = uarm.matrix_world @ uarm.data.bones['RightUpLeg'].head_local
crotch = (lh + rh) / 2
sy = P(0, -0.1, 0).y
top = max((v.co.z for v in rap.data.vertices if abs(v.co.y - sy) < 0.06 * S and abs(v.co.x) < 0.03 * S), default=P(0, 0, 0.18).z)
target = mathutils.Vector((0, sy, top + SEATZ))
uarm.location = uarm.location + (target - crotch) + mathutils.Vector((0, 0, -0.04))
bpy.context.view_layer.update()
print('saddle top z', round(top, 3), 'rider crotch now', tuple(round(c, 3) for c in (uarm.matrix_world @ uarm.data.bones['LeftUpLeg'].head_local)))
# one skeleton: join the rider's armature into the raptor's, Hips under rpSpine
hum.name = 'Rider'
HUMW = hum.matrix_world.copy()   # (the join removes the rider's armature object, its parent, and with it the 0.01 scale)
bpy.ops.object.select_all(action='DESELECT')
uarm.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.join()
bpy.ops.object.mode_set(mode='EDIT')
ad.edit_bones['Hips'].parent = ad.edit_bones['rpSpine']; ad.edit_bones['Hips'].use_connect = False
for n in ('Armature', 'char1'):
    if n in ad.edit_bones: pass
bpy.ops.object.mode_set(mode='OBJECT')
for o in (hum, rap):
    for md in o.modifiers:
        if md.type == 'ARMATURE': md.object = arm
    wm = HUMW if o is hum else o.matrix_world.copy(); o.parent = arm; o.matrix_world = wm
# the rider's skin in metres (Meshy's file is in centimetres under a 0.01 armature)
bpy.ops.object.select_all(action='DESELECT'); hum.select_set(True); bpy.context.view_layer.objects.active = hum
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# --- the raptor's clips (the rider's bones are left out of them)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='POSE')
RW = {b.name: (arm.matrix_world @ b.matrix_local).to_3x3().normalized() for b in arm.data.bones if b.name in J}
PB = arm.pose.bones
# the mid-stride file: each thigh is turned back to under the hip in every clip (left forward, right back)
OFF = {'rpThighL': math.radians(-14), 'rpThighR': math.radians(14), 'rpShinL': 0, 'rpShinR': 0}


def rot(n, axis, ang):
    ax = (RW[n].inverted() @ mathutils.Vector({'X': (1, 0, 0), 'Y': (0, 1, 0), 'Z': (0, 0, 1)}[axis])).normalized()
    return mathutils.Quaternion(ax, ang)


def sm(x, a, b):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)


def bump(u, a, mm, b): return sm(u, a, mm) * (1 - sm(u, mm, b))


def make(name, frames, fn):
    act = bpy.data.actions.new(name)
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        u = f / frames
        for n in J:
            PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = (1, 0, 0, 0); PB[n].location = (0, 0, 0)
        pose = fn(u)
        for n, a in OFF.items():
            if a: pose.append((n, 'X', a))
        for n, axis, ang in pose:
            PB[n].rotation_quaternion = rot(n, axis, ang) @ PB[n].rotation_quaternion
        loc = getattr(fn, 'loc', None)
        if loc:
            dx, dy, dz = loc(u)
            PB['rpHips'].location = (RW['rpHips'].inverted() @ mathutils.Vector((dx, dy, dz)))
        for n in J:
            PB[n].keyframe_insert('rotation_quaternion', frame=f + 1); PB[n].keyframe_insert('location', frame=f + 1)
    act.use_fake_user = True


TAU = 2 * math.pi


def legs(ph, sw, lift):
    """a stride at phase ph (0..1): the thighs swing +-sw, the knee folds on the forward swing"""
    out = []
    for n, o in (('L', 0.0), ('R', 0.5)):
        a = TAU * (ph + o)
        out.append(('rpThigh' + n, 'X', sw * math.sin(a)))
        k = max(0.0, math.cos(a))   # the leg coming forward folds
        out.append(('rpShin' + n, 'X', -lift * k))
        out.append(('rpFoot' + n, 'X', lift * 0.8 * k))
    return out


def idle(u):
    b = math.sin(TAU * u)
    return [('rpHips', 'X', 0.02 * b), ('rpNeck', 'X', -0.05 * b), ('rpHead', 'Z', 0.25 * math.sin(TAU * u * 1) * sm(u, 0.2, 0.4) * (1 - sm(u, 0.7, 0.9))),
            ('rpTail2', 'Z', 0.1 * math.sin(TAU * u)), ('rpTail3', 'Z', 0.12 * math.sin(TAU * u - 0.6)), ('rpTail4', 'Z', 0.15 * math.sin(TAU * u - 1.2))]
idle.loc = lambda u: (0, 0, 0.012 * S * math.sin(TAU * u * 2))


def trot(u):
    return legs(u, 0.42, 0.7) + [('rpHips', 'Z', 0.05 * math.sin(TAU * u)), ('rpNeck', 'X', 0.06 * math.sin(TAU * u * 2)),
                                  ('rpTail2', 'Z', -0.12 * math.sin(TAU * u)), ('rpTail3', 'Z', -0.14 * math.sin(TAU * u - 0.5)), ('rpTail4', 'Z', -0.16 * math.sin(TAU * u - 1))]
trot.loc = lambda u: (0, 0, 0.02 * S * abs(math.sin(TAU * u)))


def gallop(u):
    return legs(u, 0.7, 1.1) + [('rpHips', 'X', 0.08 * math.sin(TAU * u * 2)), ('rpChest', 'X', -0.06 * math.sin(TAU * u * 2)), ('rpNeck', 'X', 0.1 * math.sin(TAU * u * 2)),
                                 ('rpTail1', 'X', 0.06 * math.sin(TAU * u * 2)), ('rpTail3', 'Z', 0.1 * math.sin(TAU * u)), ('rpArmL', 'X', 0.4), ('rpArmR', 'X', 0.4)]
gallop.loc = lambda u: (0, 0, 0.04 * S * abs(math.sin(TAU * u)))


def bite(u):
    coil = bump(u, 0, 0.3, 0.45); go = bump(u, 0.35, 0.5, 0.9)
    return [('rpNeck', 'X', -0.35 * coil + 0.5 * go), ('rpHead', 'X', -0.2 * coil + 0.35 * go), ('rpHips', 'X', 0.06 * go),
            ('rpTail1', 'X', -0.15 * go), ('rpThighL', 'X', -0.2 * coil), ('rpThighR', 'X', -0.2 * coil)]
bite.loc = lambda u: (0, -0.25 * S * bump(u, 0.35, 0.5, 0.9) * 0.4, -0.04 * S * bump(u, 0, 0.3, 0.45))


def roar(u):
    k = bump(u, 0, 0.3, 1)
    return [('rpHips', 'X', -0.12 * k), ('rpNeck', 'X', -0.45 * k), ('rpHead', 'X', -0.35 * k), ('rpArmL', 'X', -0.5 * k), ('rpArmR', 'X', -0.5 * k),
            ('rpTail1', 'X', 0.2 * k), ('rpTail2', 'Z', 0.2 * k * math.sin(TAU * u * 3))]


def hit(u):
    k = bump(u, 0, 0.2, 1)
    return [('rpHips', 'X', -0.1 * k), ('rpNeck', 'X', -0.3 * k), ('rpHead', 'Z', 0.3 * k), ('rpTail2', 'Z', 0.3 * k)]
hit.loc = lambda u: (0, 0.15 * S * bump(u, 0, 0.2, 1) * 0.3, 0)


def death(u):
    k = sm(u, 0.15, 0.8); buck = bump(u, 0, 0.2, 0.45)
    return [('rpHips', 'Y', 1.45 * k), ('rpNeck', 'X', -0.3 * buck + 0.3 * k), ('rpHead', 'X', 0.4 * k), ('rpThighL', 'X', 0.5 * k), ('rpThighR', 'X', 0.3 * k),
            ('rpShinL', 'X', -0.6 * k), ('rpShinR', 'X', -0.4 * k), ('rpTail2', 'Z', 0.3 * k)]
death.loc = lambda u: (0.25 * S * sm(u, 0.15, 0.8), 0, -0.2 * S * sm(u, 0.3, 0.8))

make('Idle', 72, idle); make('Trot', 26, trot); make('Gallop', 18, gallop); make('Bite', 22, bite); make('Roar', 40, roar)
make('Hit', 14, hit); make('Death', 40, death)
bpy.ops.object.mode_set(mode='OBJECT')
arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
MINE = ('Idle', 'Trot', 'Gallop', 'Bite', 'Roar', 'Hit', 'Death')
for a in list(bpy.data.actions):
    if a.name not in MINE: bpy.data.actions.remove(a)
for a in bpy.data.actions:
    t = arm.animation_data.nla_tracks.new(); t.name = a.name; t.strips.new(a.name, int(a.frame_range[0]), a); t.mute = True
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); rap.select_set(True); hum.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS',
                          export_force_sampling=True, export_frame_range=False, export_yup=True, export_apply=False)
print('wrote', OUT, [a.name for a in bpy.data.actions])
