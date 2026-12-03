#!/usr/bin/env python3
# bake-claysaurus.py — THE CLAYSAURUS' BONES (2026-12-03, thread "Build the Claymation Kid unit"; mondo: "Claysaurus is a velociraptor").
#   python3 -I bake-claysaurus.py <raptor2.glb> <out.glb> [--height 2.4]
# Meshy made the clay velociraptor from Claude's concept (project files claymation-kid/: concepts/raptor2_1.png, models/raptor2.glb), but
# Meshy's rig refused it ("not a humanoid"), so this tool (numpy only, no Blender) hangs the mesh on its own bones, like bake-hydra.py:
#   ewRxRoot > ewRxHips > ewRxChest > ewRxNeck0 > ewRxNeck1 > ewRxHead;  ewRxHips > ewRxTail0..4;  ewRxHips > ewRxLeg{L,R}0..3
#   (thigh, shin, the long foot bone, the toes);  ewRxChest > ewRxArm{L,R}0..2 (upper arm, forearm, the claws).
# The joints were measured off slices of the mesh (the leg / arm / spine table below, raw Meshy units: nose at +Z, about 1.9 long).
# Each vertex takes the nearest bone segments (legs only below the hips on their own side, arms only on their own side in front, the tail
# only behind the hips), top 4, normalised. The texture is kept byte for byte. Out: metres, floor y 0, nose +Z, --height tall.
# three-renderer.js THE CLAYMATION KID moves the bones in code on his twos (walk, stomp, roar); there is no clip. Notes:
# docs/notes/champions-combat.md "THE CLAYMATION KID".
import json, struct, sys
import numpy as np

args = [a for a in sys.argv[1:] if not a.startswith('--')]
def opt(name, d):
    for i, a in enumerate(sys.argv):
        if a == '--' + name: return float(sys.argv[i + 1])
    return d
SRC, OUT = args[0], args[1]; HEIGHT = opt('height', 2.4)

b = open(SRC, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + jl]); BIN = b[20 + jl + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]; n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1, 'VEC4': 4}[a['type']]
    dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
    return np.frombuffer(BIN, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']
P = acc(at['POSITION']).astype(np.float64); NRM = acc(at['NORMAL']).astype(np.float32) if 'NORMAL' in at else None
UV = acc(at['TEXCOORD_0']).astype(np.float32); I = acc(pr['indices']).reshape(-1).astype(np.uint32)

# ─── the skeleton (raw units) ───
SP = {'ewRxHips': [0, 0.03, 0.05], 'ewRxChest': [0, 0.06, 0.30], 'ewRxNeck0': [0, 0.15, 0.42], 'ewRxNeck1': [0, 0.30, 0.50], 'ewRxHead': [0, 0.40, 0.58]}
SNOUT = [0, 0.31, 0.95]
TAIL = [[0, 0.07, -0.10], [0, 0.09, -0.30], [0, 0.11, -0.50], [0, 0.12, -0.68], [0, 0.12, -0.82], [0, 0.11, -0.96]]
LEG = [[0.09, -0.03, 0.10], [0.14, -0.20, 0.14], [0.15, -0.37, -0.02], [0.16, -0.50, 0.10], [0.18, -0.54, 0.26]]   # hip knee ankle ball toe-tip
ARM = [[0.12, -0.02, 0.33], [0.155, -0.12, 0.48], [0.178, -0.20, 0.62], [0.18, -0.28, 0.72]]                        # shoulder elbow wrist claw-tip
J = {}   # name -> (parent, raw pos, raw end)
J['ewRxRoot'] = (None, [0, P[:, 1].min(), 0], None)
J['ewRxHips'] = ('ewRxRoot', SP['ewRxHips'], SP['ewRxChest'])
J['ewRxChest'] = ('ewRxHips', SP['ewRxChest'], SP['ewRxNeck0'])
J['ewRxNeck0'] = ('ewRxChest', SP['ewRxNeck0'], SP['ewRxNeck1'])
J['ewRxNeck1'] = ('ewRxNeck0', SP['ewRxNeck1'], SP['ewRxHead'])
J['ewRxHead'] = ('ewRxNeck1', SP['ewRxHead'], SNOUT)
for t in range(5): J['ewRxTail%d' % t] = ('ewRxHips' if t == 0 else 'ewRxTail%d' % (t - 1), TAIL[t], TAIL[t + 1])
for s, sg in (('L', 1), ('R', -1)):
    L_ = [[p[0] * sg, p[1], p[2]] for p in LEG]; A_ = [[p[0] * sg, p[1], p[2]] for p in ARM]
    for k in range(4): J['ewRxLeg%s%d' % (s, k)] = ('ewRxHips' if k == 0 else 'ewRxLeg%s%d' % (s, k - 1), L_[k], L_[k + 1])
    for k in range(3): J['ewRxArm%s%d' % (s, k)] = ('ewRxChest' if k == 0 else 'ewRxArm%s%d' % (s, k - 1), A_[k], A_[k + 1])

def seg_dist(P, a, b):
    a = np.array(a, float); b = np.array(b, float); ab = b - a; t = np.clip(((P - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)
def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

skinned = [n for n in J if J[n][2] is not None]
W = np.zeros((len(P), len(skinned)))
x, y, z = P[:, 0], P[:, 1], P[:, 2]
for i, n in enumerate(skinned):
    par, a, e = J[n]; w = 1.0 / (seg_dist(P, a, e) + 0.01) ** 4
    if n.startswith('ewRxLeg'):
        sg = 1 if n[7] == 'L' else -1
        w *= (x * sg > 0.02) * (1 - smooth(y, -0.07, 0.0)) * (z < 0.33)
    elif n.startswith('ewRxArm'):
        sg = 1 if n[7] == 'L' else -1
        w *= smooth(x * sg, 0.07, 0.10) * (z > 0.3) * (1 - smooth(y, 0.0, 0.06))
    elif n.startswith('ewRxTail'):
        w *= smooth(-z, 0.0, 0.08)
    else:
        legzone = (y < -0.07) & (np.abs(x) > 0.03) & (z < 0.33)
        armzone = (np.abs(x) > 0.1) & (z > 0.33) & (y < 0.0)
        w *= ~(legzone | armzone)
        if n in ('ewRxNeck0', 'ewRxNeck1', 'ewRxHead'): w *= smooth(z, 0.3, 0.38)
        if n == 'ewRxHead': w = np.where((z > 0.56) & (y > 0.12) & ~armzone, w * 50 + 1e3, w)   # the whole head, jaw and all, one piece
    W[:, i] = w
bad = W.sum(1) == 0
if bad.any():   # a stray vertex no zone took: its nearest bone
    for i, n in enumerate(skinned): W[bad, i] = 1.0 / (seg_dist(P[bad], J[n][1], J[n][2]) + 0.01) ** 4
top = np.argsort(-W, 1)[:, :4]; TW = np.take_along_axis(W, top, 1); TW /= TW.sum(1, keepdims=True) + 1e-12
JI = top.astype(np.uint16); JW = TW.astype(np.float32)

# ─── metres ───
y0 = P[:, 1].min(); S = HEIGHT / (P[:, 1].max() - y0)
def M(v): return (np.asarray(v, float) - np.array([0, y0, 0])) * S
Pm = M(P); world = {n: M(J[n][1]) for n in J}

bin_ = bytearray(); views = []; accs = []
def addview(data, target=None):
    while len(bin_) % 4: bin_.append(0)
    off = len(bin_); bin_.extend(data); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1
def addacc(arr, comp, typ, target=None, minmax=False):
    a = np.ascontiguousarray(arr); vi = addview(a.tobytes(), target)
    d = {'bufferView': vi, 'componentType': comp, 'count': int(a.shape[0]), 'type': typ}
    if minmax: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    accs.append(d); return len(accs) - 1
nodes = []; nid = {}
def addnode(name, t, parent=None, **kw):
    n = {'name': name, 'translation': [float(v) for v in t]}; n.update(kw); nodes.append(n); nid[name] = len(nodes) - 1
    if parent is not None: nodes[nid[parent]].setdefault('children', []).append(nid[name])
    return nid[name]
for n in J:
    par = J[n][0]; addnode(n, world[n] - (world[par] if par else 0), par)
# images + material: Meshy's, byte for byte
imgs = []
for im in G['images']:
    bv = G['bufferViews'][im['bufferView']]; o = bv.get('byteOffset', 0)
    imgs.append({'bufferView': addview(BIN[o:o + bv['byteLength']]), 'mimeType': im.get('mimeType', 'image/png')})
if NRM is None: sys.exit('the model has no normals')
attrs = {'POSITION': addacc(Pm.astype(np.float32), 5126, 'VEC3', 34962, True), 'NORMAL': addacc(NRM, 5126, 'VEC3', 34962),
         'TEXCOORD_0': addacc(UV, 5126, 'VEC2', 34962), 'JOINTS_0': addacc(JI, 5123, 'VEC4', 34962), 'WEIGHTS_0': addacc(JW, 5126, 'VEC4', 34962)}
prim = {'attributes': attrs, 'indices': addacc(I, 5125, 'SCALAR', 34963), 'material': pr.get('material', 0)}
ibm = []
for n in skinned:
    m = np.eye(4, dtype=np.float32); m[:3, 3] = -world[n].astype(np.float32); ibm.append(m.T.reshape(-1))
skin = {'name': 'ewRxSkin', 'joints': [nid[n] for n in skinned], 'inverseBindMatrices': addacc(np.array(ibm, np.float32), 5126, 'MAT4'), 'skeleton': nid['ewRxRoot']}
mesh_node = addnode('ewRxBody', [0, 0, 0], None, mesh=0, skin=0)
nodes[nid['ewRxRoot']]['extras'] = {'height': HEIGHT, 'length': float(np.ptp(Pm[:, 2]))}
top_ = addnode('ewClaysaurus', [0, 0, 0], None, children=[nid['ewRxRoot'], mesh_node])
gl = {'asset': {'version': '2.0', 'generator': 'bake-claysaurus.py'}, 'scene': 0, 'scenes': [{'nodes': [top_]}], 'nodes': nodes,
      'meshes': [{'name': 'ewRxBodyMesh', 'primitives': [prim]}], 'skins': [skin], 'materials': G['materials'], 'textures': G['textures'],
      'samplers': G.get('samplers', [{}]), 'images': imgs, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
while len(bin_) % 4: bin_.append(0)
gl['buffers'][0]['byteLength'] = len(bin_)
js = json.dumps(gl, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
open(OUT, 'wb').write(out)
print('wrote', OUT, len(out), 'bytes;', len(Pm), 'verts on', len(skinned), 'bones; %.2f m tall, %.2f m long' % (np.ptp(Pm[:, 1]), np.ptp(Pm[:, 2])))
