#!/usr/bin/env python3
# bake-hydra.py — THE HYDRA'S BONES (2026-11-30, thread "Build the Hydra boss"; mondo picked concept 3, the Pit Hydra). Repo-only.
#   python3 -I bake-hydra.py <hydra_body.glb> <hydra_neck.glb> <out.glb> [--heads 7] [--size 3.2] [--stretch 1.4] [--neck 0.5] [--sink 0.2]
# Meshy made the Hydra in TWO pieces from his pick (project files hydra-boss/): the BODY (four legs, a tail, three short neck stumps in
# iron collars, the cut ends raw) and ONE NECK with its head (stood straight up, an iron collar at the foot, head facing +Z). This
# tool, numpy only, no Blender:
#   1. BODY: hangs the mesh on a root, hips, chest, a 7-bone tail (its line found by walking the mesh from the tail's root) and four
#      legs of three bones (hip, knee, ankle). Each vertex takes the nearest bones (the legs only below the hips, the tail only behind
#      them). Front +Z, floor y 0, metres (--size = the body's length, nose to tail).
#   2. NECK: stretches the straight lower half (--stretch: the Meshy neck came short and thick for the concept), scales it to the
#      stumps (--neck), and hangs it on 6 neck bones + the head (ewHyN<i>_0 … _5 > ewHyN<i>H). ONE mesh, used by --heads nodes, each
#      with its own skin: neck i sits on stump i % 3 at rest. The game moves each neck root onto its stump (two heads share a stump
#      when they grow back) and hides the heads the Hydra does not have (three-renderer.js THE HYDRA).
#   3. keeps both Meshy textures byte for byte.
# Node names: ewHyRoot > ewHyHips > ewHyChest, ewHyTail0..6, ewHyLegBL0..2 / BR; ewHyChest > ewHyLegFL0..2 / FR, ewHyN<i>_0.
# The root's extras: stumps (each stump's cap centre + its axis, metres), neckLen. Notes: docs/notes/champions-combat.md "THE HYDRA".
import json, struct, sys, heapq
import numpy as np

args = [a for a in sys.argv[1:] if not a.startswith('--')]
def opt(name, d):
    for i, a in enumerate(sys.argv):
        if a == '--' + name: return float(sys.argv[i + 1])
    return d
BODY, NECK, OUT = args[0], args[1], args[2]
HEADS, SIZE, STRETCH, NSC = int(opt('heads', 7)), opt('size', 3.2), opt('stretch', 1.4), opt('neck', 0.5)

def load(f):
    b = open(f, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); BIN = b[20 + jl + 8:]
    def acc(i):
        a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1, 'VEC4': 4}[a['type']]
        dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        return np.frombuffer(BIN, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
    p = J['meshes'][0]['primitives'][0]
    im = J['images'][0]; ibv = J['bufferViews'][im['bufferView']]
    return dict(P=acc(p['attributes']['POSITION']).astype(np.float64), N=acc(p['attributes']['NORMAL']).astype(np.float64),
                UV=acc(p['attributes']['TEXCOORD_0']).astype(np.float32), I=acc(p['indices']).reshape(-1).astype(np.uint32),
                IMG=BIN[ibv.get('byteOffset', 0): ibv.get('byteOffset', 0) + ibv['byteLength']], mime=im.get('mimeType', 'image/jpeg'),
                mat=J['materials'][p.get('material', 0)])

def geodesic(P, I, src):
    k = np.round(P / 1e-4).astype(np.int64); _, inv = np.unique(k, axis=0, return_inverse=True); inv = inv.reshape(-1); n = inv.max() + 1
    Q = np.zeros((n, 3)); Q[inv] = P
    T = inv[I].reshape(-1, 3); E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    L = np.linalg.norm(Q[E[:, 0]] - Q[E[:, 1]], axis=1); adj = [[] for _ in range(n)]
    for (a, b), l in zip(E, L): adj[a].append((b, l)); adj[b].append((a, l))
    d = np.full(n, np.inf); i0 = int(np.argmin(np.linalg.norm(Q - np.array(src), axis=1))); d[i0] = 0; h = [(0.0, i0)]
    while h:
        dd, u = heapq.heappop(h)
        if dd > d[u]: continue
        for v, l in adj[u]:
            if dd + l < d[v]: d[v] = dd + l; heapq.heappush(h, (dd + l, v))
    return d[inv]

def seg_dist(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)

def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ─── 1. THE BODY (raw Meshy units: nose at +Z, about 0.95 long; floor = its lowest point) ───
B = load(BODY); P = B['P']
y0 = P[:, 1].min()
J = {}   # name -> (parent, head position raw)
def bone(n, par, p): J[n] = (par, np.array(p, float))
bone('ewHyRoot', None, [0, y0, 0])
bone('ewHyHips', 'ewHyRoot', [0, 0.02, -0.08])
bone('ewHyChest', 'ewHyHips', [0, 0.06, 0.22])
LEGS = {   # hip, knee, ankle, toe (measured off the mesh's leg slices)
    'BL': [[-0.13, 0.0, -0.09], [-0.16, -0.13, -0.05], [-0.17, -0.22, -0.12], [-0.19, -0.285, -0.05]],
    'BR': [[0.11, 0.0, -0.09], [0.13, -0.13, -0.05], [0.13, -0.22, -0.12], [0.15, -0.285, -0.05]],
    'FL': [[-0.12, 0.04, 0.25], [-0.15, -0.10, 0.24], [-0.16, -0.21, 0.25], [-0.16, -0.285, 0.36]],
    'FR': [[0.10, 0.04, 0.25], [0.13, -0.10, 0.24], [0.13, -0.21, 0.25], [0.13, -0.285, 0.36]],
}
for k, pts in LEGS.items():
    par = 'ewHyHips' if k[0] == 'B' else 'ewHyChest'
    for j in range(3): bone('ewHyLeg%s%d' % (k, j), par if j == 0 else 'ewHyLeg%s%d' % (k, j - 1), pts[j])
# the tail's line: walk the mesh behind the hips from the tail's root, ring by ring
tm = P[:, 2] < -0.19
idx = np.where(tm)[0]; rm = -np.ones(len(P), int); rm[idx] = np.arange(len(idx))
TT = rm[B['I'].reshape(-1, 3)]; TT = TT[(TT >= 0).all(1)]
gt = np.full(len(P), np.inf); gt[idx] = geodesic(P[idx], TT.reshape(-1), [-0.04, -0.03, -0.19])
G = gt[np.isfinite(gt)].max()
NT = 7
tail_pts = []
for t in range(NT + 1):
    s = G * t / NT; m = np.isfinite(gt) & (np.abs(gt - s) < G / NT * 0.6)
    tail_pts.append(P[m].mean(0))
tail_pts[0] = np.array([-0.04, 0.0, -0.17])
for t in range(NT): bone('ewHyTail%d' % t, 'ewHyHips' if t == 0 else 'ewHyTail%d' % (t - 1), tail_pts[t])
TAIL_END = tail_pts[NT]

# the stumps: the raw flesh caps (pink in the texture) in the front-top, three clusters
import io
from PIL import Image
im = np.asarray(Image.open(io.BytesIO(B['IMG'])).convert('RGB')).astype(float); H_, W_ = im.shape[:2]
c = im[np.clip(((B['UV'][:, 1]) * H_).astype(int), 0, H_ - 1), np.clip((B['UV'][:, 0] * W_).astype(int), 0, W_ - 1)]
pk = (P[:, 1] > 0.05) & (P[:, 2] > 0.15) & (c[:, 0] > 150) & (c[:, 0] - c[:, 1] > 45) & (c[:, 2] > 60)
q, nq = P[pk], B['N'][pk]
cent = np.array([[-0.15, 0.23, 0.33], [-0.04, 0.27, 0.40], [0.09, 0.23, 0.43]])
for _ in range(30):
    lab = np.argmin(((q[:, None] - cent[None]) ** 2).sum(-1), 1); cent = np.array([q[lab == k].mean(0) for k in range(3)])
STUMPS = []
for k in range(3):
    ax = nq[lab == k].mean(0); ax /= np.linalg.norm(ax)
    STUMPS.append((cent[k], ax))
print('stumps', [(s[0].round(3).tolist(), s[1].round(2).tolist()) for s in STUMPS])

# body weights: nearest bone segments; legs only under the hips and in their own quarter, the tail only behind the hips
names = list(J.keys())
segs = {}
for n in names:
    par, p = J[n]
    kids = [m for m in names if J[m][0] == n]
    if n.startswith('ewHyLeg'):
        k = n[7:9]; j = int(n[9]); end = np.array(LEGS[k][j + 1], float)
    elif n.startswith('ewHyTail'):
        t = int(n[8:]); end = tail_pts[t + 1]
    elif n == 'ewHyHips': end = np.array([0, 0.05, 0.10])
    elif n == 'ewHyChest': end = np.array([0, 0.15, 0.42])
    else: continue
    segs[n] = (p, end)
W = np.zeros((len(P), len(segs))); sn = list(segs.keys())
for i, n in enumerate(sn):
    d = seg_dist(P, *segs[n]); w = 1.0 / (d + 0.012) ** 4
    if n.startswith('ewHyLeg'):
        k = n[7:9]; hip = np.array(LEGS[k][0])
        side = (P[:, 0] * np.sign(hip[0]) > 0.02)
        zone = (np.abs(P[:, 2] - hip[2] - (0.05 if k[0] == 'F' else 0.0)) < 0.17)
        w *= side * zone * (1 - smooth(P[:, 1], hip[1] - 0.10, hip[1] + 0.02))
    elif n.startswith('ewHyTail'):
        w *= smooth(-P[:, 2], 0.15, 0.22)
    W[:, i] = w
# keep the top 4, normalise
top = np.argsort(-W, 1)[:, :4]; TW = np.take_along_axis(W, top, 1); TW /= TW.sum(1, keepdims=True) + 1e-12
JI_body = top.astype(np.uint16); JW_body = TW.astype(np.float32)
body_joint_names = sn   # skin joint order = segs order (root is not skinned: every vertex is on a moving bone)

# ─── 2. THE NECK (raw: base at y -0.475 up to the horns at +0.475, head facing +Z) ───
Nk = load(NECK); NP = Nk['P'].copy()
nb = NP[:, 1].min()
# the straight lower half is stretched (the head keeps its shape: everything above y 0 just rides up)
low = NP[:, 1] < 0.0
NP[low, 1] = nb + (NP[low, 1] - nb) * STRETCH
NP[~low, 1] = NP[~low, 1] + (0.0 - nb) * (STRETCH - 1)
dy = (0.0 - nb) * (STRETCH - 1)
# the neck line (raw, before the stretch) then stretched the same way
line = [[0, -0.475, -0.05], [0, -0.30, -0.045], [0, -0.12, -0.05], [0, 0.02, -0.10], [0, 0.14, -0.16], [0, 0.26, -0.19], [0, 0.34, -0.08]]
line = np.array(line, float)
lw = line[:, 1] < 0
line[lw, 1] = nb + (line[lw, 1] - nb) * STRETCH; line[~lw, 1] += dy
head_end = np.array([0, 0.27 + dy, 0.26])
# the head: in front of the neck's top curve, or above it
head = ((NP[:, 2] > -0.06) & (NP[:, 1] > 0.14 + dy)) | (NP[:, 1] > 0.37 + dy)
NB = 6
WN = np.zeros((len(NP), NB + 1))
for j in range(NB):
    WN[:, j] = 1.0 / (seg_dist(NP, line[j], line[j + 1]) + 0.015) ** 4
WN[:, NB] = 1.0 / (seg_dist(NP, line[NB], head_end) + 0.015) ** 4
WN[head] = 0; WN[head, NB] = 1
# the very top neck bone fades into the head
nearH = (~head) & (np.linalg.norm(NP - line[NB], axis=1) < 0.06)
WN[nearH, NB] += WN[nearH].sum(1) * 0.5
topn = np.argsort(-WN, 1)[:, :4]; TWN = np.take_along_axis(WN, topn, 1); TWN /= TWN.sum(1, keepdims=True) + 1e-12
JI_neck = topn.astype(np.uint16); JW_neck = TWN.astype(np.float32)
# neck-local, scaled to the stumps: base centre at 0, +Y up the neck
base = np.array([0, nb, -0.05])
NPl = (NP - base) * NSC; linel = (line - base) * NSC; head_endl = (head_end - base) * NSC

# ─── 3. one scale to metres: the body's length = SIZE ───
S = SIZE / (P[:, 2].max() - P[:, 2].min())
def M(v): return (np.asarray(v, float) - np.array([0, y0, 0])) * S
Pm = M(P)
NPm = NPl * S; linem = linel * S
Jm = {n: (J[n][0], M(J[n][1])) for n in J}
STm = [(M(c_).tolist(), a.tolist()) for c_, a in STUMPS]

# ─── 4. write the GLB ───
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
    n = {'name': name, 'translation': [float(x) for x in t]}; n.update(kw); nodes.append(n); nid[name] = len(nodes) - 1
    if parent is not None: nodes[nid[parent]].setdefault('children', []).append(nid[name])
    return nid[name]
world = {}
for n in J:
    par, p = Jm[n]
    t = p - (world[par] if par else np.zeros(3)); world[n] = p
    addnode(n, t, par)
# the necks: the chain root on its stump (rest), joints straight up its line
def quat_from_to(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = float(a @ b)
    if d < -0.9999: return [1.0, 0.0, 0.0, 0.0]
    q = np.array([c[0], c[1], c[2], 1 + d]); q /= np.linalg.norm(q); return q.tolist()
neck_joints = []
SINK = opt("sink", 0.2) * S * NSC   # the neck's own collar sits down inside the stump's
for i in range(HEADS):
    sc, ax = STm[i % 3]
    pos = np.array(sc) - np.array(ax) * SINK - world['ewHyChest']
    names_i = []
    for j in range(NB + 1):
        nm = ('ewHyN%dH' % i) if j == NB else ('ewHyN%d_%d' % (i, j))
        if j == 0: addnode(nm, pos, 'ewHyChest', rotation=quat_from_to(np.array([0, 1.0, 0]), np.array(ax)))
        else: addnode(nm, linem[j] - linem[j - 1], names_i[-1])
        names_i.append(nm)
    neck_joints.append(names_i)

# body mesh
im_b = addview(B['IMG']); im_n = addview(Nk['IMG'])
def prim(Pv, Nv, UV, I, JI, JW, mat):
    return {'attributes': {'POSITION': addacc(Pv.astype(np.float32), 5126, 'VEC3', 34962, True), 'NORMAL': addacc(Nv.astype(np.float32), 5126, 'VEC3', 34962),
            'TEXCOORD_0': addacc(UV, 5126, 'VEC2', 34962), 'JOINTS_0': addacc(JI, 5123, 'VEC4', 34962), 'WEIGHTS_0': addacc(JW, 5126, 'VEC4', 34962)},
            'indices': addacc(I.astype(np.uint32), 5125, 'SCALAR', 34963), 'material': mat}
meshes = [{'name': 'ewHyBodyMesh', 'primitives': [prim(Pm, B['N'], B['UV'], B['I'], JI_body, JW_body, 0)]},
          {'name': 'ewHyNeckMesh', 'primitives': [prim(NPm, Nk['N'], Nk['UV'], Nk['I'], JI_neck, JW_neck, 1)]}]
def ibm(names_, worldpos):
    out = []
    for n in names_:
        m = np.eye(4, dtype=np.float32); m[:3, 3] = -np.asarray(worldpos[n], np.float32); out.append(m.T.reshape(-1))
    return addacc(np.array(out, np.float32), 5126, 'MAT4')
skins = [{'name': 'ewHyBodySkin', 'joints': [nid[n] for n in body_joint_names], 'inverseBindMatrices': ibm(body_joint_names, world), 'skeleton': nid['ewHyRoot']}]
neck_local = {}
for j in range(NB + 1): neck_local[j] = linem[j]
for i in range(HEADS):
    wp = {nm: neck_local[j] for j, nm in enumerate(neck_joints[i])}
    skins.append({'name': 'ewHyNeckSkin%d' % i, 'joints': [nid[n] for n in neck_joints[i]], 'inverseBindMatrices': ibm(neck_joints[i], wp)})
mesh_nodes = [addnode('ewHyBody', [0, 0, 0], None, mesh=0, skin=0)]
for i in range(HEADS): mesh_nodes.append(addnode('ewHyNeck%d' % i, [0, 0, 0], None, mesh=1, skin=1 + i))
nodes[nid['ewHyRoot']]['extras'] = {'stumps': STm, 'neckLen': float(np.linalg.norm(head_endl) * S), 'heads': HEADS, 'size': SIZE}
top_ = addnode('ewHydra', [0, 0, 0], None, children=[nid['ewHyRoot']] + mesh_nodes)
mats = []
for k, (D_, img) in enumerate(((B, 0), (Nk, 1))):
    m = dict(D_['mat']); m['name'] = 'ewHyBodyMat' if k == 0 else 'ewHyNeckMat'
    m['pbrMetallicRoughness'] = dict(m.get('pbrMetallicRoughness', {})); m['pbrMetallicRoughness']['baseColorTexture'] = {'index': k}
    m['doubleSided'] = True; mats.append(m)
gl = {'asset': {'version': '2.0', 'generator': 'bake-hydra.py'}, 'scene': 0, 'scenes': [{'nodes': [top_]}], 'nodes': nodes, 'meshes': meshes, 'skins': skins,
      'materials': mats, 'textures': [{'source': 0, 'sampler': 0}, {'source': 1, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
      'images': [{'bufferView': im_b, 'mimeType': B['mime']}, {'bufferView': im_n, 'mimeType': Nk['mime']}],
      'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
while len(bin_) % 4: bin_.append(0)
gl['buffers'][0]['byteLength'] = len(bin_)
js = json.dumps(gl, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
open(OUT, 'wb').write(out)
print('wrote', OUT, len(out), 'bytes; body', len(Pm), 'verts on', len(body_joint_names), 'bones; neck', len(NPm), 'verts x', HEADS,
      '; size %.2f m long, %.2f m tall at the stumps' % (np.ptp(Pm[:, 2]), max(s[0][1] for s in STm)))
