#!/usr/bin/env python3
"""bake-parts.py - THE SEPARATE PARTS (2026-12-01; repo-only tooling). Builds the stone Golem and the Skeleton out of WHOLE Meshy
models, one a part (docs/models/parts/meshy_parts.py makes them: text-to-3D, image-referenced texture, Meshy remesh -> <part>.lo.glb),
each set on the rig of the old model (its bones, bind and clips kept) and skinned 100 % to one bone, so the breakable body
cut (three-renderer.js THE BREAKABLE BODIES) finds whole parts and never cuts a rock or a bone. One atlas (a tile a part).
Layouts: docs/models/parts/layout_<race>.json (make_skel_layout.py writes the skeleton one: the ten ribs a side).
Usage: python3 -I bake-parts.py <golem|skeleton> <rig.glb> <parts dir> <out.glb> --suffix .lo
Notes: docs/notes/models-assets.md "THE SEPARATE PARTS"."""
import json, struct, numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(path):
    b=open(path,'rb').read(); off=12; j=None; bin_=b''
    while off<len(b):
        l,t=struct.unpack('<II',b[off:off+8]); c=b[off+8:off+8+l]
        if t==0x4E4F534A: j=json.loads(c)
        else: bin_=c
        off+=8+l
    return j,bin_
def acc(j,bin_,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; n=NC[a['type']]; dt=CT[a['componentType']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0); isz=np.dtype(dt).itemsize*n
    if st and st!=isz:
        raw=np.frombuffer(bin_,np.uint8,count=st*(a['count']-1)+isz,offset=o)
        out=np.stack([np.frombuffer(raw[k*st:k*st+isz].tobytes(),dt) for k in range(a['count'])])
    else: out=np.frombuffer(bin_,dt,count=a['count']*n,offset=o).reshape(a['count'],n)
    if a.get('normalized'):
        out=out.astype(np.float32)/np.iinfo(dt).max
    return out.squeeze() if n==1 else out
def image_bytes(j,bin_,i):
    im=j['images'][i]; bv=j['bufferViews'][im['bufferView']]; o=bv.get('byteOffset',0)
    return bin_[o:o+bv['byteLength']], im.get('mimeType')
class W:
    def __init__(s): s.bin=bytearray(); s.bvs=[]; s.accs=[]
    def view(s,data,target=None):
        while len(s.bin)%4: s.bin+=b'\0'
        bv={'buffer':0,'byteOffset':len(s.bin),'byteLength':len(data)}
        if target: bv['target']=target
        s.bin+=data; s.bvs.append(bv); return len(s.bvs)-1
    def acc(s,arr,ctype,typ,target=None,minmax=False,normalized=False):
        arr=np.ascontiguousarray(arr); v=s.view(arr.tobytes(),target)
        a={'bufferView':v,'componentType':ctype,'count':int(arr.shape[0]),'type':typ}
        if normalized: a['normalized']=True
        if minmax: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
        s.accs.append(a); return len(s.accs)-1
def save(path,j,bin_):
    js=json.dumps(j,separators=(',',':')).encode();
    while len(js)%4: js+=b' '
    bin_=bytes(bin_)
    while len(bin_)%4: bin_+=b'\0'
    tot=12+8+len(js)+8+len(bin_)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,tot)+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bin_)
import sys, io
from PIL import Image
race, rig, pdir, out = sys.argv[1:5]
SUF = sys.argv[sys.argv.index('--suffix')+1] if '--suffix' in sys.argv else ''
TILE = int(sys.argv[sys.argv.index('--tile')+1]) if '--tile' in sys.argv else 512
L = json.load(open(__file__.rsplit('/',1)[0] + f'/docs/models/parts/layout_{race}.json'))
j, b = load(rig); sk = j['skins'][0]
names = [j['nodes'][k]['name'] for k in sk['joints']]
ibm = acc(j, b, sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
JP = {n: np.linalg.inv(ibm[i])[:3,3] for i, n in enumerate(names)}
def P(x): return np.array(JP[x]) if isinstance(x, str) else np.array(x, float)
def nrm(v): return v / np.linalg.norm(v)
def pre_rot(spec):   # turn the Meshy model into canonical: +Y = the part's "up"/long end, +Z = its front
    M = np.eye(3)
    for ax, deg in spec or []:
        a = np.radians(deg); c, s = np.cos(a), np.sin(a)
        R = {'x': [[1,0,0],[0,c,-s],[0,s,c]], 'y': [[c,0,s],[0,1,0],[-s,0,c]], 'z': [[c,-s,0],[s,c,0],[0,0,1]]}[ax]
        M = np.array(R) @ M
    return M
parts = {}; slots = []
BLANCH = {e['part']: e['blanch'] for e in L['parts'] if 'blanch' in e}
DROP = {e['part']: e['drop'] for e in L['parts'] if 'drop' in e}
GAIN = {e['part']: e['gain'] for e in L['parts'] if 'gain' in e}
def part_mesh(name):
    if name in parts: return parts[name]
    pj, pb = load(f'{pdir}/{name}{SUF}.glb')
    prims = [p for m in pj['meshes'] for p in m['primitives']]
    assert len(prims) == 1, (name, len(prims))
    p = prims[0]
    # node transform of the mesh node (Meshy: usually identity)
    V = acc(pj, pb, p['attributes']['POSITION']).astype(np.float64)
    N = acc(pj, pb, p['attributes']['NORMAL']).astype(np.float64) if 'NORMAL' in p['attributes'] else None
    UV = acc(pj, pb, p['attributes']['TEXCOORD_0']).astype(np.float64)
    I = acc(pj, pb, p['indices']).astype(np.uint32).reshape(-1,3) if 'indices' in p else np.arange(len(V), dtype=np.uint32).reshape(-1,3)
    for n in pj['nodes']:
        if 'mesh' in n:
            if 'matrix' in n:
                M = np.array(n['matrix']).reshape(4,4).T; V = V @ M[:3,:3].T + M[:3,3]
                if N is not None: N = N @ np.linalg.inv(M[:3,:3])
            else:
                if 'rotation' in n:
                    x,y,z,w = n['rotation']; Rq = np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
                    V = V @ Rq.T; N = N @ Rq.T if N is not None else None
                if 'scale' in n: V = V * np.array(n['scale'])
                if 'translation' in n: V = V + np.array(n['translation'])
    # a stray chip Meshy left beside a part (layout `drop`: islands under that share of its triangles) is dropped
    key = np.round(V / 1e-4).astype(np.int64); _, wid = np.unique(key, axis=0, return_inverse=True); wid = wid.ravel()
    par = np.arange(wid.max() + 1)
    def fr(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in wid[I]:
        a0 = fr(t[0]); par[fr(t[1])] = a0; par[fr(t[2])] = a0
    rt = np.array([fr(x) for x in wid[I[:, 0]]]); u, cnt = np.unique(rt, return_counts=True)
    keepI = np.isin(rt, u[cnt >= DROP.get(name, 0) * len(I)])
    if not keepI.all(): print(f'  {name}: dropped {int((~keepI).sum())} tris of stray chips'); I = I[keepI]
    mat = pj['materials'][p.get('material', 0)]
    def img(texinfo):
        if not texinfo: return None
        src = pj['textures'][texinfo['index']]['source']; by, _ = image_bytes(pj, pb, src)
        return Image.open(io.BytesIO(by)).convert('RGB')
    pbr = mat.get('pbrMetallicRoughness', {})
    T = {'base': img(pbr.get('baseColorTexture')), 'mr': img(pbr.get('metallicRoughnessTexture')),
         'normal': img(mat.get('normalTexture')), 'emis': img(mat.get('emissiveTexture'))}
    T['blanch'] = BLANCH.get(name, 1.2); T['gain'] = GAIN.get(name, 1.0); slot = len(slots); slots.append(T)
    parts[name] = (V, N, UV, I, slot); return parts[name]
POS=[]; NOR=[]; TUV=[]; IDX=[]; JNT=[]; base = 0
per_row = None
def place(e, mirror):
    global base
    V, N, UV, I, slot = part_mesh(e['part'])
    R0 = np.array(e['pre_m']) if 'pre_m' in e else pre_rot(e.get('pre')); V0 = V @ R0.T; N0 = N @ R0.T if N is not None else None
    lo, hi = V0.min(0), V0.max(0); mc = (lo + hi) / 2; ms = hi - lo
    if e['mode'] == 'seg':
        a, bb = P(e['a']), P(e['b'])
        if 'a_off' in e: a = a + np.array(e['a_off'])
        if 'b_off' in e: bb = bb + np.array(e['b_off'])
        y = nrm(a - bb); length = np.linalg.norm(a - bb) * e.get('len', 1.0)
        f = np.array(e.get('front', [0,0,1]), float); z = nrm(f - y * f.dot(y)); x = np.cross(y, z)
        C = (a + bb) / 2 + y * e.get('shift', 0.0) * length
        if e.get('uniform'): S = ms * (length / ms[1])
        else: S = np.array([e['thick'][0], length, e['thick'][1]])
    else:
        x, y, z = pre_rot(e.get('rot')).T; C = np.array(e['c'], float)
        if 'c_rel' in e: C = C + P(e['c_rel'])
        if e.get('uniform'):
            k = e.get('ref', 1); S = ms * (e['size'][k] / ms[k])
        else: S = np.array(e['size'], float)
    Rw = np.stack([x, y, z], 1)
    Vw = C + ((V0 - mc) / ms * S) @ Rw.T
    if 'ends_x' in e:   # a rib: both its ends (front and back) pulled in to this x, onto the breastbone and the spine
        f, bk = Vw[np.argmax(Vw[:, 2])], Vw[np.argmin(Vw[:, 2])]; Vw = Vw + [e['ends_x'] - (f[0] + bk[0]) / 2, 0, 0]
    Nw = None
    if N0 is not None:
        Nw = (N0 / np.where(S == 0, 1, S) * ms) @ Rw.T; Nw /= np.linalg.norm(Nw, axis=1, keepdims=True) + 1e-12
    Ii = I.copy(); bone = e['bone']
    if mirror:
        Vw = Vw * [-1,1,1]; Nw = Nw * [-1,1,1] if Nw is not None else None; Ii = Ii[:, [0,2,1]]
        bone = bone.replace('Left', 'Right')
    bi = names.index(bone)
    POS.append(Vw); NOR.append(Nw if Nw is not None else np.zeros_like(Vw)); TUV.append((UV, slot)); IDX.append(Ii + base)
    JNT.append(np.full(len(Vw), bi)); base += len(Vw)
    print(f"  {e['part']:12s} -> {bone:14s} tris {len(I):6d} centre {np.round(Vw.mean(0),3)} size {np.round(Vw.max(0)-Vw.min(0),3)}")
for e in L['parts']:
    place(e, False)
    if e.get('pair'): place(e, True)
# THE ATLAS: one tile per part (8 px of edge kept round each, so mip maps do not bleed)
n = len(slots); per_row = int(np.ceil(np.sqrt(n))); A = per_row * TILE; PAD = max(4, TILE // 64)
FILL = {'base': (200,200,200), 'mr': (0,255,0), 'normal': (128,128,255), 'emis': (0,0,0)}
atl = {k: Image.new('RGB', (A, A), FILL[k]) for k in FILL}
has = {k: any(s[k] is not None for s in slots) for k in FILL}
MEDG = float(np.median(np.concatenate([np.asarray(s['base'].resize((128,128))).mean(2).ravel() for s in slots if s['base'] is not None])))
for i, s in enumerate(slots):
    ox, oy = (i % per_row) * TILE, (i // per_row) * TILE
    for k in FILL:
        im = s[k] if s[k] is not None else Image.new('RGB', (8,8), FILL[k])
        if k == 'base' and s.get('gain', 1.0) != 1.0:   # a part whose colour came out darker than the rest of the body
            im = Image.fromarray(np.clip(np.asarray(im).astype(np.float32) * s['gain'], 0, 255).astype(np.uint8))
        if k == 'base' and L.get('deblanch'):
            # the sides Meshy's front picture did not reach come out pale grey: darken those to the tile's own stone
            a = np.asarray(im).astype(np.float32); lum = a.mean(2); sat = (a.max(2) - a.min(2)) / np.maximum(a.max(2), 1)
            med = MEDG; m = (lum > med * s.get('blanch', 1.2)) & (sat < 0.22)
            a[m] *= (med * (0.95 + 0.25 * (lum[m] - med) / max(1, 255 - med)) / lum[m])[:, None]
            im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
        inner = im.resize((TILE - 2*PAD, TILE - 2*PAD), Image.LANCZOS)
        tile = Image.new('RGB', (TILE, TILE)); 
        big = np.array(inner); big = np.pad(big, ((PAD,PAD),(PAD,PAD),(0,0)), mode='edge')
        atl[k].paste(Image.fromarray(big), (ox, oy))
UVs = []
for UV, slot in TUV:
    ox, oy = (slot % per_row) * TILE, (slot // per_row) * TILE
    u = (ox + PAD + np.clip(UV[:,0], 0, 1) * (TILE - 2*PAD)) / A
    v = (oy + PAD + np.clip(UV[:,1], 0, 1) * (TILE - 2*PAD)) / A
    UVs.append(np.stack([u, v], 1))
POSa = np.concatenate(POS).astype(np.float32); NORa = np.concatenate(NOR).astype(np.float32); UVa = np.concatenate(UVs).astype(np.float32)
IDXa = np.concatenate(IDX).astype(np.uint32).ravel(); JN = np.zeros((len(POSa),4), np.uint16); JN[:,0] = np.concatenate(JNT)
WT = np.zeros((len(POSa),4), np.float32); WT[:,0] = 1
# ---- write: the rig's nodes, skin and clips as they were; the mesh + material + images new
w = W(); nj = json.loads(json.dumps(j))
def copy_acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; o = bv.get('byteOffset',0) + a.get('byteOffset',0)
    n = NC[a['type']] * np.dtype(CT[a['componentType']]).itemsize * a['count']
    assert not bv.get('byteStride') or bv['byteStride'] == NC[a['type']] * np.dtype(CT[a['componentType']]).itemsize
    v = w.view(bytes(b[o:o+n])); na = {k: vv for k, vv in a.items() if k not in ('bufferView','byteOffset')}; na['bufferView'] = v
    w.accs.append(na); return len(w.accs) - 1
nj['skins'][0]['inverseBindMatrices'] = copy_acc(sk['inverseBindMatrices'])
for an in nj.get('animations', []):
    for s in an['samplers']: s['input'] = copy_acc(s['input']); s['output'] = copy_acc(s['output'])
prim = {'attributes': {'POSITION': w.acc(POSa, 5126, 'VEC3', 34962, minmax=True), 'NORMAL': w.acc(NORa, 5126, 'VEC3', 34962),
        'TEXCOORD_0': w.acc(UVa, 5126, 'VEC2', 34962), 'JOINTS_0': w.acc(JN, 5123, 'VEC4', 34962), 'WEIGHTS_0': w.acc(WT, 5126, 'VEC4', 34962)},
        'indices': w.acc(IDXa, 5125, 'SCALAR', 34963), 'material': 0, 'mode': 4}
nj['meshes'] = [{'name': f'{race}_parts', 'primitives': [prim]}]
imgs = []; texs = []
def add_img(k, fmt):
    bio = io.BytesIO(); atl[k].save(bio, fmt, quality=90) if fmt == 'JPEG' else atl[k].save(bio, fmt, optimize=True)
    imgs.append({'bufferView': w.view(bio.getvalue()), 'mimeType': 'image/jpeg' if fmt == 'JPEG' else 'image/png', 'name': f'{race}_{k}'})
    texs.append({'source': len(imgs) - 1, 'sampler': 0}); atl[k].save(out.rsplit('.',1)[0] + f'_{k}.jpg', quality=88)
    return len(texs) - 1
mat = {'name': f'{race}_parts', 'doubleSided': False, 'pbrMetallicRoughness': {'baseColorTexture': {'index': add_img('base', 'JPEG')}}}
if has['mr']: mat['pbrMetallicRoughness']['metallicRoughnessTexture'] = {'index': add_img('mr', 'JPEG')}
else: mat['pbrMetallicRoughness'].update({'metallicFactor': 0, 'roughnessFactor': 1})
if has['normal']: mat['normalTexture'] = {'index': add_img('normal', 'JPEG')}
if has['emis']: mat['emissiveTexture'] = {'index': add_img('emis', 'JPEG')}; mat['emissiveFactor'] = [1, 1, 1]
nj['materials'] = [mat]; nj['images'] = imgs; nj['textures'] = texs
nj['samplers'] = [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]
nj['bufferViews'] = w.bvs; nj['accessors'] = w.accs; nj['buffers'] = [{'byteLength': len(w.bin)}]
nj.setdefault('asset', {})['generator'] = 'Entropy Wars assemble-parts (separate Meshy parts, one bone each)'
save(out, nj, w.bin)
print('wrote', out, len(POSa), 'verts', len(IDXa)//3, 'tris', 'atlas', A, 'slots', n)
