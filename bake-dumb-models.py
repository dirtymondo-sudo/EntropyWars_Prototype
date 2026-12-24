#!/usr/bin/env python3
"""bake-dumb-models.py: THE D.U.M.B.'S MESHY MODELS (2026-12-24, the rebuild).
python3 -I bake-dumb-models.py <raw Meshy dir> <out dir>
Seats every raw model on y 0, centres it, scales it to metres, turns its front to +z, and does the two jobs Meshy left:
  vat      its liquid came out as an opaque painted wall with the figure stuck on it: the green faces become their own see-through
           glass material and the figure moves to the middle of the tube.
  detector (made here) = two wheels back to back with sixteen chamber panels round the barrel between them: one model, two pictures, 24.5 m
           across (seven whole squares) and 21 m long (six). Its middle is at y 0, so the room hangs it on the beam's line.
  others   seat / turn / scale only.
KEEP = the share of triangles a model keeps (meshoptimizer through @gltf-transform, `npm i --no-save` the packages optimize-assets.js names).
Pictures are never touched. Plain Python + numpy (Pillow reads the vat's sheet to find the green faces)."""
import sys, os, json, struct, io, subprocess
import numpy as np
from PIL import Image
RAW, OUT = sys.argv[1], sys.argv[2]
# name: (axis the size is along, metres, turn about y in degrees)
SPEC = dict(wheel=('y', 24.5, 0), chamber=('x', 7.0, 0), magnet=('x', 3.46, 0), tram=('x', 10.0, 0), blastdoor=('y', 4.4, 0), lift=('x', 4.6, 0), tarpjet=('x', 20.0, 90), vat=('y', 4.6, 0), console=('x', 2.6, 0))
KEEP = dict(wheel=0.42, chamber=0.32, magnet=0.32, tram=0.6, vat=0.5, blastdoor=0.6, lift=0.7, console=0.6)
SIMPLIFY = '''const {NodeIO}=require('@gltf-transform/core'),F=require('@gltf-transform/functions'),{MeshoptSimplifier:S}=require('meshoptimizer');
(async()=>{await S.ready;const io=new NodeIO(),d=await io.read(process.argv[1]);await d.transform(F.weld(),F.simplify({simplifier:S,ratio:+process.argv[2],error:0.02}),F.prune());await io.write(process.argv[1],d);})()'''
def simplify(f, ratio): subprocess.run(['node', '-e', SIMPLIFY, f, str(ratio)], check=True, cwd=os.path.dirname(os.path.abspath(__file__)))

def read(f):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 20 + n; m = struct.unpack('<I', b[o:o + 4])[0]; B = b[o + 8:o + 8 + m]
    def acc(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        o0 = v.get('byteOffset', 0) + a.get('byteOffset', 0); sz = np.dtype(t).itemsize; st = v.get('byteStride') or sz * c
        x = np.ndarray((a['count'], c), t, B, o0, (st, sz)).copy(); return x if c > 1 else x.ravel()
    p = J['meshes'][0]['primitives'][0]; A = p['attributes']; v = J['bufferViews'][J['images'][0]['bufferView']]
    nd = J['nodes'][next(i for i, q in enumerate(J['nodes']) if 'mesh' in q)]
    if any(k in nd for k in ('rotation', 'scale', 'translation')): print('  (node transform ignored:', {k: nd[k] for k in nd if k != 'mesh'}, ')')
    return acc(A['POSITION']), acc(A['NORMAL']), acc(A['TEXCOORD_0']), acc(p['indices']).astype(np.uint32).reshape(-1, 3), B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']], J['images'][0].get('mimeType', 'image/jpeg')

def write(f, prims, imgs, name):
    bl, views, accs, P, mats = bytearray(), [], [], [], []
    def view(d, tgt=None):
        while len(bl) % 4: bl.append(0)
        views.append(dict(buffer=0, byteOffset=len(bl), byteLength=len(d), **({'target': tgt} if tgt else {}))); bl.extend(d); return len(views) - 1
    for k, (p, n, t, i, mat) in enumerate(prims):
        used, inv = np.unique(i.ravel(), return_inverse=True); p, n, t, i = p[used], n[used], t[used], inv.astype(np.uint32); a = len(accs)
        accs += [dict(bufferView=view(p.astype('<f4').tobytes(), 34962), componentType=5126, count=len(p), type='VEC3', min=p.min(0).tolist(), max=p.max(0).tolist()),
                 dict(bufferView=view(n.astype('<f4').tobytes(), 34962), componentType=5126, count=len(n), type='VEC3'), dict(bufferView=view(t.astype('<f4').tobytes(), 34962), componentType=5126, count=len(t), type='VEC2'),
                 dict(bufferView=view(i.astype('<u4').tobytes(), 34963), componentType=5125, count=len(i), type='SCALAR')]
        P.append(dict(attributes=dict(POSITION=a, NORMAL=a + 1, TEXCOORD_0=a + 2), indices=a + 3, material=k)); mats.append(mat)
    ims = [dict(bufferView=view(b), mimeType=m) for b, m in imgs]
    J = dict(asset=dict(version='2.0', generator='bake-dumb-models.py'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name=name)], meshes=[dict(name=name, primitives=P)], materials=mats, textures=[dict(source=k, sampler=0) for k in range(len(ims))],
             samplers=[dict(magFilter=9728, minFilter=9987)], images=ims, accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bl))])
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); bl += b'\0' * (-len(bl) % 4)
    open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(bl)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(bl), b'BIN\0') + bytes(bl))

def islands(p, tri):
    q = np.round(p, 4); _, w = np.unique(q, axis=0, return_inverse=True); w = w.ravel(); t = w[tri]; par = np.arange(w.max() + 1)
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for a, b, c in t:
        x, y, z = find(a), find(b), find(c); par[y] = x; par[find(z)] = x
    return np.array([find(a) for a in t[:, 0]])

SOLID = lambda n: dict(name=n, pbrMetallicRoughness=dict(baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.9))
os.makedirs(OUT, exist_ok=True)
for name, (ax, size, turn) in SPEC.items():
    f = os.path.join(RAW, name + '.glb')
    if not os.path.exists(f): print('missing', name); continue
    p, n, t, tri, img, mime = read(f); a = np.radians(turn); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); p, n = p @ R.T, n @ R.T
    p = p * (size / np.ptp(p[:, 'xyz'.index(ax)])); p -= [(p[:, 0].min() + p[:, 0].max()) / 2, p[:, 1].min(), (p[:, 2].min() + p[:, 2].max()) / 2]
    prims = [(p, n, t, tri, SOLID('dumb_' + name))]
    if name == 'vat':
        im = np.asarray(Image.open(io.BytesIO(img)).convert('RGB')).astype(int); H, W = im.shape[:2]; uv = t[tri].mean(1); c = im[np.clip((uv[:, 1] % 1 * H).astype(int), 0, H - 1), np.clip((uv[:, 0] % 1 * W).astype(int), 0, W - 1)]
        green = (c[:, 1] > c[:, 0] + 14) & (c[:, 1] > 110); isl = islands(p, tri); cen = p[tri].mean(1); best = None
        for k in np.unique(isl):   # the figure: a grey island wholly inside the glass' height
            m = isl == k; q = p[tri[m]].reshape(-1, 3)
            if m.sum() > 300 and q[:, 1].min() > 1.2 and q[:, 1].max() < 3.9 and green[m].mean() < 0.3 and (best is None or m.sum() > best.sum()): best = m
        print('  vat: glass faces', int(green.sum()), 'figure', None if best is None else int(best.sum()), 'islands', len(np.unique(isl)))
        if best is not None:
            v = np.unique(tri[best]); q = p[v]; mid = (q.min(0) + q.max(0)) / 2; p[v] = p[v] - [mid[0], 0, mid[2]]; green &= ~best
        GL = dict(name='dumb_vat_glass', alphaMode='BLEND', doubleSided=False, emissiveFactor=[0.35, 0.75, 0.5], pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 0.42], baseColorTexture=dict(index=0), metallicFactor=0, roughnessFactor=0.4))
        prims = [(p, n, t, tri[~green], SOLID('dumb_vat')), (p, n, t, tri[green], GL)]
    g = os.path.join(OUT, 'dumb_' + name + '.glb'); write(g, prims, [(img, mime)], 'dumb_' + name)
    if name in KEEP: simplify(g, KEEP[name])
    print(name, len(tri), 'tris', np.ptp(p, axis=0).round(2).tolist(), os.path.getsize(g))

if all(os.path.exists(os.path.join(OUT, 'dumb_' + k + '.glb')) for k in ('wheel', 'chamber')):
    LEN, HUB, NP = 21.0, 24.5 / 2, 16
    W, Ch = read(os.path.join(OUT, 'dumb_wheel.glb')), read(os.path.join(OUT, 'dumb_chamber.glb')); depth = np.ptp(W[0][:, 2]); gap = LEN - 2 * depth
    P, N, T, I, n0 = [], [], [], [], 0; Y = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    for sd in (1, -1):   # the two wheels, their faces out along z
        R = Y(0 if sd > 0 else np.pi); P.append((W[0] - [0, HUB, 0]) @ R.T + [0, 0, sd * (LEN - depth) / 2]); N.append(W[1] @ R.T); T.append(W[2]); I.append(W[3] + n0); n0 += len(W[0])
    a = (np.vstack(P), np.vstack(N), np.vstack(T), np.vstack(I), dict(SOLID('dumb_wheel')))
    P, N, T, I, n0 = [], [], [], [], 0; long = (gap + 0.6) / np.ptp(Ch[0][:, 0]); wide = np.ptp(Ch[0][:, 1]) * long; ap = wide / 2 / np.tan(np.pi / NP)
    for k in range(NP):   # a panel: its long side along the barrel (z), its face out
        q = (Ch[0] - [0, np.ptp(Ch[0][:, 1]) / 2, 0]) * long; B = np.array([[0, 1, 0], [0, 0, 1], [1, 0, 0]], float)   # x -> z, y -> x, z -> y
        t = 2 * np.pi * k / NP; Rz = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]]); R = Rz @ B
        P.append((q @ B.T + [0, ap, 0]) @ Rz.T); N.append(Ch[1] @ R.T); T.append(Ch[2]); I.append(Ch[3] + n0); n0 += len(q)
    m2 = SOLID('dumb_chamber'); m2['pbrMetallicRoughness'] = dict(m2['pbrMetallicRoughness'], baseColorTexture=dict(index=1))
    b = (np.vstack(P), np.vstack(N), np.vstack(T), np.vstack(I), m2)
    g = os.path.join(OUT, 'dumb_detector.glb'); write(g, [a, b], [W[4:6], Ch[4:6]], 'dumb_detector'); print('detector', len(a[3]) + len(b[3]), 'tris, barrel gap', round(gap, 2), 'panel', round(wide, 2), 'at', round(ap, 2), os.path.getsize(g))
