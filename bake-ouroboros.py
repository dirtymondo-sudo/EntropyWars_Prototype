#!/usr/bin/env python3
# bake-ouroboros.py — THE OUROBOROS' BONES (2026-11-30, thread "Build Ouroboros spells and ring rig"). Repo-only dev tooling.
#   python3 -I bake-ouroboros.py <Meshy straight ouroboros.glb> <out.glb> [--kz 0.75] [--dia 2.0]
# mondo 11-29: "wouldnt it be better to make it straight so you can bend it and animate it and curve it later". The Meshy
# model is the dragon laid out STRAIGHT along +Z (head at +Z, back +Y), one mesh, no bones. This tool, numpy only, no Blender:
#   1. shortens the trunk behind the shoulders (--kz) so the ring is as thick as his concept, and scales to metres so the
#      ring's centre line is --dia across;
#   2. hangs the mesh on ONE chain of bones tail -> head: ewOrS0 (tail tip) … ewOrS23, ewOrHead (the skull, stiff), with
#      ewOrJaw under the head and ewOrWingL / ewOrWingR on the shoulders (hinges along the body);
#   3. writes the REST POSE as the ring (the bind pose stays straight): every trunk joint's turn about X closes the circle
#      and puts the tail's tip in the mouth. Each bone's `extras.bend` is that turn, `extras.len` its length;
#   4. keeps Meshy's texture byte for byte.
# The moves are three-renderer.js THE OUROBOROS (procRig `ouroboros`). Notes: docs/notes/champions-combat.md "THE OUROBOROS".
import json, struct, sys, math
import numpy as np

args = [a for a in sys.argv[1:] if not a.startswith('--')]
def opt(name, d):
    for i, a in enumerate(sys.argv):
        if a == '--' + name: return float(sys.argv[i + 1])
    return d
SRC, OUT = args[0], args[1]
KZ, DIA, HOVER = opt('kz', 0.75), opt('dia', 2.0), opt('hover', 0.35)
NT = 24                      # trunk joints
Z_SHOULDER, Z_SKULL, YC = 0.20, 0.36, 0.008   # raw: the trunk is shortened behind Z_SHOULDER; the skull starts at Z_SKULL

b = open(SRC, 'rb').read()
jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); BIN = b[20 + jl + 8:]
def acc(i):
    a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1}[a['type']]
    dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
    return np.frombuffer(BIN, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
prim = J['meshes'][0]['primitives'][0]
P, Nn, UV = acc(prim['attributes']['POSITION']).astype(np.float64), acc(prim['attributes']['NORMAL']).astype(np.float64), acc(prim['attributes']['TEXCOORD_0'])
IDX = acc(prim['indices']).astype(np.uint32).reshape(-1)
ibv = J['bufferViews'][J['images'][0]['bufferView']]; IMG = BIN[ibv.get('byteOffset', 0): ibv.get('byteOffset', 0) + ibv['byteLength']]
raw = P.copy()
zmin, zmax = raw[:, 2].min(), raw[:, 2].max()

def zc(z):   # the trunk shortened
    return np.where(z < Z_SHOULDER, Z_SHOULDER + (z - Z_SHOULDER) * KZ, z)
L_raw = float(zc(zmax) - zc(zmin))
MOUTH_RAW = 0.452            # raw z of the back of the open mouth: the tail's tip sits here
circ = float(zc(MOUTH_RAW) - zc(zmin)) - 0.012
S = math.pi * DIA / circ     # metres a raw unit
def tz(z): return (zc(z) - zc(zmin)) * S          # raw z -> metres along the body from the tail's tip
V = np.stack([raw[:, 0] * S, (raw[:, 1] - YC) * S, tz(raw[:, 2])], 1)
nz = np.where(raw[:, 2] < Z_SHOULDER, Nn[:, 2] / KZ, Nn[:, 2]); Nv = np.stack([Nn[:, 0], Nn[:, 1], nz], 1)
Nv /= np.maximum(1e-9, np.linalg.norm(Nv, axis=1))[:, None]
LEN = float(tz(zmax)); SK = float(tz(Z_SKULL)); MOUTH = float(tz(MOUTH_RAW))

# the joints: NT down the trunk (even), then the head
JZ = [SK * k / NT for k in range(NT)] + [SK]
names = ['ewOrS%d' % k for k in range(NT)] + ['ewOrHead']
NH = NT                      # the head's index
seg = [JZ[k + 1] - JZ[k] for k in range(NT)] + [LEN - SK]
cen = [JZ[k] + seg[k] * 0.5 for k in range(NT)] + [SK + seg[0] * 0.5]
def sstep(x, a, c):
    t = np.clip((x - a) / (c - a), 0, 1); return t * t * (3 - 2 * t)
z = V[:, 2]
ci = np.clip(np.searchsorted(np.array(cen), z) - 1, 0, NT - 1)       # between cen[ci] and cen[ci+1]
ca, cb = np.array(cen)[ci], np.array(cen)[ci + 1]
t = sstep(z, ca, cb)
t = np.where(z <= cen[0], 0.0, np.where(z >= cen[NH], 1.0, t))
W = np.zeros((len(V), len(names) + 3)); JAW, WL, WR = NH + 1, NH + 2, NH + 3
W[np.arange(len(V)), ci] += 1 - t; W[np.arange(len(V)), ci + 1] += t
# the wings: everything out to the side above the shoulders
rx, ry, rz = raw[:, 0], raw[:, 1], raw[:, 2]
wing = sstep(np.abs(rx), 0.026, 0.046) * (ry > 0.010) * (rz > 0.19) * (rz < 0.355)
W *= (1 - wing)[:, None]; W[:, WL] = wing * (rx > 0); W[:, WR] = wing * (rx < 0)
# the lower jaw
jaw = sstep(rz, 0.418, 0.446) * (1 - sstep(ry, -0.004, 0.006)) * (wing == 0)
W *= (1 - jaw)[:, None]; W[:, JAW] = jaw
# four strongest
order = np.argsort(-W, axis=1)[:, :4]
JN = order.astype(np.uint8); WT = np.take_along_axis(W, order, 1); WT /= WT.sum(1)[:, None]
JN[WT == 0] = 0

# where each bone sits in the straight (bind) pose
WING_Z = float(tz(0.262)); WING_X, WING_Y = 0.030 * S, (0.034 - YC) * S
JAW_Z, JAW_Y = float(tz(0.420)), (0.000 - YC) * S
kW = max(k for k in range(NT) if JZ[k] <= WING_Z)                    # the wings' parent
bind = [(0, 0, JZ[k]) for k in range(NT + 1)] + [(0, JAW_Y, JAW_Z), (WING_X, WING_Y, WING_Z), (-WING_X, WING_Y, WING_Z)]
allnames = names + ['ewOrJaw', 'ewOrWingL', 'ewOrWingR']
parent = [-1] + list(range(NT)) + [NH, kW, kW]

# THE RING: bends[k] = joint k's turn about X (k >= 1). The trunk turns evenly; the last quarter by the tail's tip turns a
# little less or more (a) so the tip lands in the mouth. Solved by a walk over (kappa, a).
def chain(bends):
    pts = [(0.0, 0.0)]; ang = 0.0; dirs = []                          # (z, y) in S0's frame
    for k in range(NT + 1):
        ang += bends[k]; d = (math.cos(ang), -math.sin(ang)); dirs.append((ang, d))
        pts.append((pts[-1][0] + d[0] * seg[k], pts[-1][1] + d[1] * seg[k]))
    return pts, dirs
def mk(kap, a, hb):
    bd = [0.0] * (NT + 1)
    for k in range(1, NT): bd[k] = kap * (seg[k - 1] + seg[k]) * 0.5 * (a if k <= NT // 4 else 1.0)
    bd[NT] = hb
    return bd
def miss(kap, a, hb):
    bd = mk(kap, a, hb); pts, dirs = chain(bd)
    ang, d = dirs[NH]; m = MOUTH - SK
    mz, my = pts[NH][0] + d[0] * m, pts[NH][1] + d[1] * m            # the mouth
    tipz, tipy = 0.03 * S * 1.0, 0.0                                   # a point just inside the tail's tip
    return (mz - tipz) ** 2 + (my - tipy) ** 2 + 0.02 * ((ang - 2 * math.pi + 0.10) ** 2)
best = (1e9, 0, 0, 0)
for hb in (0.10, 0.16, 0.22):
    for kap in np.linspace(1.6 / DIA, 2.8 / DIA, 121):
        for a in np.linspace(0.2, 1.8, 81):
            e = miss(kap, a, hb)
            if e < best[0]: best = (e, kap, a, hb)
_, KAP, A, HB = best
BEND = mk(KAP, A, HB)
pts, dirs = chain(BEND)
cz, cy = sum(p[0] for p in pts[:NT + 1]) / (NT + 1), sum(p[1] for p in pts[:NT + 1]) / (NT + 1)
rad = max(math.hypot(p[0] - cz, p[1] - cy) for p in pts)
print('S %.3f  length %.2f m  kappa %.3f  a %.2f  head %.2f  miss %.4f  centre (z %.2f y %.2f) radius %.2f' % (S, LEN, KAP, A, HB, math.sqrt(best[0]), cz, cy, rad))

def qx(a): return [math.sin(a / 2), 0.0, 0.0, math.cos(a / 2)]
SPIN0 = 0.75                                                           # the rest: the head at the upper front
c0, s0 = math.cos(SPIN0), math.sin(SPIN0)
CY = rad + 0.16 * S * 0.0 + HOVER + 0.02 * S
# S0 in the root's frame: turn SPIN0 about X round the centre, the centre at (0, CY, 0). A turn a about X: (z, y) -> (z cos a + y sin a, y cos a - z sin a)
dz, dy = -cz, -cy
s0pos = [0.0, CY + (dy * c0 - dz * s0), dz * c0 + dy * s0]
nodes = [{'name': 'ewOrRoot', 'children': [1, 2], 'extras': {'ewOr': 1, 'cy': CY, 'radius': rad, 'len': LEN, 'spin0': SPIN0, 'seg': seg, 'mouth': MOUTH - SK}},
         {'name': 'ewOrMesh', 'mesh': 0, 'skin': 0}]
B0 = len(nodes)
for i, n in enumerate(allnames):
    p = parent[i]
    if p < 0: tr, rot, ex = s0pos, qx(SPIN0), {'bend': 0.0, 'len': seg[0]}
    else:
        tr = [bind[i][0] - bind[p][0], bind[i][1] - bind[p][1], bind[i][2] - bind[p][2]]
        if i <= NH: rot, ex = qx(BEND[i]), {'bend': BEND[i], 'len': seg[i]}
        else: rot, ex = [0, 0, 0, 1], {}
    nodes.append({'name': n, 'translation': [float(v) for v in tr], 'rotation': rot, 'extras': ex})
for i, p in enumerate(parent):
    if p >= 0: nodes[B0 + p].setdefault('children', []).append(B0 + i)
IBM = np.zeros((len(allnames), 16), np.float32)
for i, bp in enumerate(bind):
    m = np.eye(4, dtype=np.float32); m[3, 0], m[3, 1], m[3, 2] = -bp[0], -bp[1], -bp[2]   # column-major: the translation is the last column
    IBM[i] = m.reshape(-1)

chunks, views, accs = [], [], []
def add(arr, target, ctype, typ, minmax=False):
    data = arr.tobytes(); off = sum(len(c) for c in chunks)
    pad = (-len(data)) % 4; chunks.append(data + b'\0' * pad)
    v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v)
    a = {'bufferView': len(views) - 1, 'componentType': ctype, 'count': len(arr) if typ != 'SCALAR' else arr.size, 'type': typ}
    if minmax: a['min'], a['max'] = [float(x) for x in arr.min(0)], [float(x) for x in arr.max(0)]
    accs.append(a); return len(accs) - 1
aI = add(IDX, 34963, 5125, 'SCALAR')
aP = add(V.astype(np.float32), 34962, 5126, 'VEC3', True)
aN = add(Nv.astype(np.float32), 34962, 5126, 'VEC3')
aU = add(UV.astype(np.float32), 34962, 5126, 'VEC2')
aJ = add(JN, 34962, 5121, 'VEC4')
aW = add(WT.astype(np.float32), 34962, 5126, 'VEC4')
aM = add(IBM, None, 5126, 'MAT4')
off = sum(len(c) for c in chunks); pad = (-len(IMG)) % 4; chunks.append(IMG + b'\0' * pad)
views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(IMG)})
mat = dict(J['materials'][0]); mat['name'] = 'ouroboros'
G = {'asset': {'version': '2.0', 'generator': 'bake-ouroboros.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': nodes,
     'meshes': [{'name': 'ouroboros', 'primitives': [{'attributes': {'POSITION': aP, 'NORMAL': aN, 'TEXCOORD_0': aU, 'JOINTS_0': aJ, 'WEIGHTS_0': aW}, 'indices': aI, 'material': 0}]}],
     'skins': [{'joints': [B0 + i for i in range(len(allnames))], 'inverseBindMatrices': aM, 'skeleton': B0}],
     'materials': [mat], 'textures': J.get('textures', [{'source': 0}]), 'images': [{'mimeType': J['images'][0].get('mimeType', 'image/jpeg'), 'bufferView': len(views) - 1}],
     'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': sum(len(c) for c in chunks)}]}
if 'samplers' in J: G['samplers'] = J['samplers']
js = json.dumps(G, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
bn = b''.join(chunks)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(bn)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bn), b'BIN\0') + bn)
print('wrote', OUT, 12 + 16 + len(js) + len(bn), 'bytes;', len(allnames), 'bones; wings on', allnames[kW])
