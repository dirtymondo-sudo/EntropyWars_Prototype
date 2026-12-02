#!/usr/bin/env python3
"""bake-tangram.py - THE TANGRAM (2026-12-02; repo-only tooling). The Tangram unit is the seven tans of a classroom tangram set,
cut EXACT (mondo's sizes: the square is 1 x 1; big triangles hypotenuse 1, the middle one hypotenuse sqrt2/2, the small ones 1/2,
the square sides sqrt2/4, the parallelogram sides 1/2 and sqrt2/4) as wooden slabs with a small chamfer, and stained plywood skins
painted by Meshy's text-to-image (a board a tan, its colour, + one bare plywood edge) laid flat on each face (one colour a piece, mondo 12-02). No bones: procRig 'tangram' (three-renderer.js
THE TANGRAM) moves the seven nodes.

  python3 -I bake-tangram.py slabs <dir>                 one GLB a tan (centred, its own UVs) for the retexture
  python3 -I bake-tangram.py paint <dir> [--only K,..]   Meshy text-to-image: each tan's stained plywood board + the edge -> <dir>/<K>.png
  python3 -I bake-tangram.py retex <dir> [--only K,..]   (tried first, not used: Meshy Retexture came out flat on a flat face)
  python3 -I bake-tangram.py build <dir> <out.glb>       the unit: ewTgBody > ewTgLA .. ewTgP in the running man, one atlas
  python3 -I bake-tangram.py forms                       prints THE SHAPES table (three-renderer.js _TG_FORMS)

One tan unit = K metres (the running man stands 1.8 m). The figure is drawn side-on in the YZ plane (front +Z, floor y 0), each
slab T thick along X. A node's origin = its tan's centroid; at rest every node is unturned.
Notes: docs/notes/models-assets.md "THE TANGRAM", champions-combat.md "THE TANGRAM"."""
import json, struct, sys, os, io, math, base64, time, urllib.request
import numpy as np

K = 0.8        # metres a tan unit
T = 0.10       # slab thickness (m)
BEV = 0.012    # the chamfer
KEYS = ['LA', 'LB', 'M', 'SA', 'SB', 'Q', 'P']
COLOUR = {'LA': 'deep cobalt blue', 'LB': 'sunflower yellow', 'M': 'bright orange', 'SA': 'cherry red',
          'SB': 'violet purple', 'Q': 'grass green', 'P': 'sky blue cyan'}

def sc(d, k, flipy=True):
    return {p: [(x / k, y / k) for x, y in v] for p, v in d.items()}
# the plan's layouts (tan units, y DOWN as drawn); the running man + the rocket are mondo's own pictures, piece for piece
SQUARE = {'LA': [(0, 0), (.5, .5), (0, 1)], 'LB': [(0, 0), (1, 0), (.5, .5)], 'M': [(1, .5), (1, 1), (.5, 1)],
          'SA': [(.5, .5), (.75, .25), (.75, .75)], 'Q': [(.5, .5), (.75, .75), (.5, 1), (.25, .75)],
          'SB': [(0, 1), (.25, .75), (.5, 1)], 'P': [(.75, .25), (1, 0), (1, .5), (.75, .75)]}
RUN = sc({'Q': [(58, 47), (125, 8), (162, 72), (95, 112)], 'LA': [(43, 115), (195, 115), (195, 265)],
          'LB': [(100, 175), (100, 328), (252, 328)], 'P': [(198, 115), (275, 190), (275, 267), (198, 190)],
          'M': [(95, 272), (20, 348), (95, 425)], 'SA': [(98, 378), (152, 432), (98, 487)],
          'SB': [(235, 305), (310, 305), (310, 382)]}, 212)
ROCKET = sc({'SA': [(160, 58), (260, 58), (210, 8)], 'M': [(160, 58), (260, 58), (160, 160)],
             'LA': [(260, 58), (160, 160), (260, 260)], 'LB': [(160, 160), (260, 260), (160, 360)],
             'P': [(110, 310), (160, 260), (160, 360), (110, 410)], 'Q': [(210, 310), (260, 260), (310, 310), (260, 360)],
             'SB': [(260, 360), (310, 310), (310, 410)]}, 200)
FISH = {'LA': [(-.5, 0), (0, -.5), (.5, 0)], 'LB': [(-.5, 0), (.5, 0), (0, .5)], 'M': [(-.5, 0), (-.854, -.354), (-.854, .354)],
        'Q': [(.5, 0), (.75, -.25), (1, 0), (.75, .25)], 'SA': [(0, -.5), (-.25, -.75), (-.25, -.25)],
        'SB': [(0, .5), (-.25, .75), (-.25, .25)], 'P': [(0, -.5), (.25, -.75), (.75, -.75), (.5, -.5)]}
# the exact sizes, checked against the drawn layouts (each layout's pieces must be these shapes)
EXACT = {'LA': [1, .7071, .7071], 'LB': [1, .7071, .7071], 'M': [.7071, .5, .5], 'SA': [.5, .3536, .3536], 'SB': [.5, .3536, .3536],
         'Q': [.3536] * 4, 'P': [.5, .3536, .5, .3536]}

def to_fig(layout):
    """tan units, y down -> figure metres (x2 forward, y2 up), the lowest point on the floor"""
    ymax = max(y for v in layout.values() for _, y in v)
    return {p: [(x * K, (ymax - y) * K) for x, y in v] for p, v in layout.items()}
def cen(v): v = np.array(v, float); return v.mean(0)
def canon(p):
    """the exact outline of tan p, centred on its centroid, in the running man's orientation (taken from RUN, then made exact)"""
    v = np.array(to_fig(RUN)[p], float)
    # snap to the exact shape: keep the first edge's direction, rebuild from exact edge lengths / angles of the square layout
    sq = np.array(SQUARE[p], float) * K * np.array([1, -1])
    # find the rigid map from sq to v (allowing a mirror), then use sq mapped (exact) instead of the hand-picked pixels
    R, t, mir, err = fit(sq, v)
    out = (sq * ([-1, 1] if mir else [1, 1])) @ R.T + t
    return out
def fit(a, b):
    """best rigid (or mirrored) map of polygon a onto b: tries every vertex shift + both windings; among the equal fits (a
       symmetric tan fits several ways) the one with no mirror and the smallest turn"""
    fits = []
    n = len(a)
    for mir in (False, True):
        A = a * ([-1, 1] if mir else [1, 1])
        for rev in (False, True):
            B0 = b[::-1] if rev else b
            for s in range(n):
                B = np.roll(B0, s, 0)
                ca, cb = A.mean(0), B.mean(0)
                H = (A - ca).T @ (B - cb)
                U, S, Vt = np.linalg.svd(H)
                R = Vt.T @ U.T
                if np.linalg.det(R) < 0: continue
                e = np.abs((A - ca) @ R.T + cb - B).max()
                fits.append((R, cb - ca @ R.T, mir, e))
    emin = min(f[3] for f in fits)
    ok = [f for f in fits if f[3] < emin + 0.01]
    return min(ok, key=lambda f: (f[2], abs(math.atan2(f[0][1, 0], f[0][0, 0]))))

def outline(p):
    return canon(p) - cen(canon(p))

def slab(poly2):
    """a bevelled slab of a convex outline (x2 forward, y2 up, centred): node frame X = thickness, Y = y2, Z = x2.
       Returns pos, nrm, uv, idx (flat shaded)"""
    P = np.array(poly2, float)
    def _c2(a, b): return a[0] * b[1] - a[1] * b[0]
    if _c2(P[1] - P[0], P[2] - P[1]) < 0: P = P[::-1]          # counter-clockwise
    n = len(P)
    # the inset outline (each edge moved in by BEV)
    lines = []
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; d = (b - a) / np.linalg.norm(b - a); nin = np.array([-d[1], d[0]])
        lines.append((a + nin * BEV, d))
    I = []
    for i in range(n):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        M = np.array([d1, -d2]).T; s = np.linalg.solve(M, p2 - p1); I.append(p1 + d1 * s[0])
    I = np.array(I)
    lo, hi = P.min(0), P.max(0); S = (hi - lo).max()
    def uvf(q, col):
        u = (q[0] - lo[0]) / S; v = (q[1] - lo[1]) / S
        if col == 1: u, v = 1 - v, u   # the back face reads the board another way round
        return (0.02 + 0.96 * u, 0.02 + 0.96 * v, 0)
    pos, nrm, uv, idx = [], [], [], []
    def tri(a, b, c, nn, uva, uvb, uvc):
        k = len(pos); pos.extend([a, b, c]); nrm.extend([nn] * 3); uv.extend([uva, uvb, uvc]); idx.append([k, k + 1, k + 2])
    def V(x, q): return (x, q[1], q[0])   # node frame: X thickness, Y up, Z forward
    hf, hw = T / 2, T / 2 - BEV
    # caps: +X face (front, col 0) and -X face (back, col 1)
    for i in range(1, n - 1):
        a, b, c = I[0], I[i], I[i + 1]
        # winding: ccw in (z, y) seen from +X ... (z,y) ccw means normal along -X in a right-handed (x,y,z)? check: Z x Y = -X
        tri(V(hf, a), V(hf, c), V(hf, b), (1, 0, 0), uvf(a, 0), uvf(c, 0), uvf(b, 0))
        tri(V(-hf, a), V(-hf, b), V(-hf, c), (-1, 0, 0), uvf(a, 1), uvf(b, 1), uvf(c, 1))
    per = np.concatenate([[0], np.cumsum([np.linalg.norm(P[(i + 1) % n] - P[i]) for i in range(n)])]); L = per[-1]
    def suv(i, xx): return (0.05 + 0.9 * (xx + hf) / T * 0.12 + 0.4 * (len(P) % 2), 0.02 + 0.96 * per[i] / L * min(1.0, L / 2.5), 1)
    for i in range(n):
        j = (i + 1) % n; jj = i + 1
        e = P[j] - P[i]; e = e / np.linalg.norm(e); out = np.array([e[1], -e[0]])
        wn = (0, out[1], out[0])
        # wall
        a0, a1, b0, b1 = V(hw, P[i]), V(-hw, P[i]), V(hw, P[j]), V(-hw, P[j])
        tri(a0, b0, b1, wn, suv(i, hw), suv(jj, hw), suv(jj, -hw)); tri(a0, b1, a1, wn, suv(i, hw), suv(jj, -hw), suv(i, -hw))
        # chamfers (45 degrees)
        for sgn in (1, -1):
            cn = np.array([sgn * 0.7071, out[1] * 0.7071, out[0] * 0.7071])
            c0, c1, d0, d1 = V(sgn * hf, I[i]), V(sgn * hw, P[i]), V(sgn * hf, I[j]), V(sgn * hw, P[j])
            ua, ub = suv(i, sgn * hf), suv(jj, sgn * hf)
            if sgn > 0:
                tri(c0, c1, d1, tuple(cn), ua, suv(i, hw), suv(jj, hw)); tri(c0, d1, d0, tuple(cn), ua, suv(jj, hw), ub)
            else:
                tri(c0, d1, c1, tuple(cn), ua, suv(jj, -hw), suv(i, -hw)); tri(c0, d0, d1, tuple(cn), ua, ub, suv(jj, -hw))
    pos, nrm, idx = np.array(pos, np.float32), np.array(nrm, np.float32), np.array(idx, np.uint32)
    uv = np.array(uv, np.float32); reg = uv[:, 2].astype(np.int32); uv = uv[:, :2]
    for t in idx:   # every triangle wound to face its own normal
        a, b, c = pos[t]
        if np.dot(np.cross(b - a, c - a), nrm[t[0]]) < 0: t[1], t[2] = t[2], t[1]
    return (pos, nrm, uv, idx.ravel(), reg)

# ---------------------------------------------------------------- GLB writing
class W:
    def __init__(s): s.bin = bytearray(); s.bvs = []; s.accs = []
    def view(s, data, target=None):
        while len(s.bin) % 4: s.bin += b'\0'
        bv = {'buffer': 0, 'byteOffset': len(s.bin), 'byteLength': len(data)}
        if target: bv['target'] = target
        s.bin += data; s.bvs.append(bv); return len(s.bvs) - 1
    def acc(s, arr, ctype, typ, target=None, minmax=False):
        arr = np.ascontiguousarray(arr); v = s.view(arr.tobytes(), target)
        a = {'bufferView': v, 'componentType': ctype, 'count': int(arr.shape[0]), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        s.accs.append(a); return len(s.accs) - 1
def save(path, j, w):
    j['bufferViews'] = w.bvs; j['accessors'] = w.accs; j['buffers'] = [{'byteLength': len(w.bin)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    b = bytes(w.bin)
    while len(b) % 4: b += b'\0'
    tot = 12 + 8 + len(js) + 8 + len(b)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, tot) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + b)
def prim(w, pos, nrm, uv, idx, mat):
    return {'attributes': {'POSITION': w.acc(pos, 5126, 'VEC3', 34962, True), 'NORMAL': w.acc(nrm, 5126, 'VEC3', 34962),
            'TEXCOORD_0': w.acc(uv, 5126, 'VEC2', 34962)}, 'indices': w.acc(idx, 5125, 'SCALAR', 34963), 'material': mat, 'mode': 4}
def load(path):
    b = open(path, 'rb').read(); off = 12; j = None; bin_ = b''
    while off < len(b):
        l, t = struct.unpack('<II', b[off:off + 8]); c = b[off + 8:off + 8 + l]
        if t == 0x4E4F534A: j = json.loads(c)
        else: bin_ = c
        off += 8 + l
    return j, bin_

def cmd_slabs(d):
    os.makedirs(d, exist_ok=True)
    for p in KEYS:
        pos, nrm, uv, idx, _ = slab(outline(p))
        # for Meshy: stood up with its big face to the front (+Z), so its front and back pictures see the painted faces
        R = np.array([[0, 0, -1], [0, 1, 0], [1, 0, 0]], np.float32)   # X(thickness) -> Z
        w = W(); j = {'asset': {'version': '2.0', 'generator': 'bake-tangram.py slabs'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
                      'nodes': [{'name': 'tan_' + p, 'mesh': 0}],
                      'materials': [{'name': 'wood', 'pbrMetallicRoughness': {'baseColorFactor': [0.8, 0.7, 0.55, 1], 'metallicFactor': 0, 'roughnessFactor': 0.8}}]}
        j['meshes'] = [{'name': 'tan_' + p, 'primitives': [prim(w, pos @ R.T, nrm @ R.T, uv, idx, 0)]}]
        save(f'{d}/tan_{p}.glb', j, w)
        e = outline(p); sides = [np.linalg.norm(e[(i + 1) % len(e)] - e[i]) / K for i in range(len(e))]
        print(p, 'sides (tan units)', np.round(sorted(sides, reverse=True), 4), 'tris', len(idx) // 3)

def meshy(method, path, body=None):
    req = urllib.request.Request('https://api.meshy.ai/openapi/v1' + path, method=method,
                                 data=json.dumps(body).encode() if body else None,
                                 headers={'Authorization': 'Bearer msy_dummy', 'Content-Type': 'application/json'})
    return json.loads(urllib.request.urlopen(req, timeout=120).read())

def cmd_retex(d, only=None):
    st = f'{d}/tasks.json'; tasks = json.load(open(st)) if os.path.exists(st) else {}
    for p in KEYS:
        if only and p not in only: continue
        if p in tasks and tasks[p].get('status') in ('SUCCEEDED', 'PENDING', 'IN_PROGRESS'): continue
        b64 = base64.b64encode(open(f'{d}/tan_{p}.glb', 'rb').read()).decode()
        prompt = (f'{COLOUR[p]} stained wood. Both big flat faces are birch wood coloured with a translucent {COLOUR[p]} wood stain, '
                  f'strong saturated {COLOUR[p]}, the wood grain lines and growth rings clearly visible through the colour, '
                  f'slightly worn with a few small dents and scuffs, the paint rubbed off at the corners showing pale wood, '
                  f'the thin side edges bare natural plywood with layered stripes. Old classroom tangram toy.')
        r = meshy('POST', '/retexture', {'model_url': 'data:application/octet-stream;base64,' + b64, 'text_style_prompt': prompt,
                                         'enable_original_uv': True, 'enable_pbr': False})
        tasks[p] = {'id': r.get('result'), 'status': 'PENDING'}; print(p, r); json.dump(tasks, open(st, 'w'), indent=1)
    while True:
        busy = False
        for p, t in tasks.items():
            if t.get('status') in ('SUCCEEDED', 'FAILED', 'CANCELED') and (t.get('status') != 'SUCCEEDED' or os.path.exists(f'{d}/{p}_base.png')): continue
            r = meshy('GET', '/retexture/' + t['id']); t['status'] = r['status']
            if r['status'] == 'SUCCEEDED':
                urllib.request.urlretrieve(r['model_urls']['glb'], f'{d}/{p}_retex.glb')
                tx = (r.get('texture_urls') or [{}])[0].get('base_color')
                if tx: urllib.request.urlretrieve(tx, f'{d}/{p}_base.png')
                print(p, 'done')
            elif r['status'] in ('FAILED', 'CANCELED'): print(p, r['status'], r.get('task_error'))
            else: busy = True; print(p, r['status'], r.get('progress'))
        json.dump(tasks, open(st, 'w'), indent=1)
        if not busy: break
        time.sleep(20)

def _board(path, tile):
    """the generated picture's board, cut out of its grey surround, square"""
    from PIL import Image
    im = Image.open(path).convert('RGB'); a = np.asarray(im).astype(np.int32)
    bg = a[4, 4]; m = np.abs(a - bg).sum(2) > 40
    ys, xs = np.where(m)
    if len(xs) > 1000:
        x0, x1, y0, y1 = np.percentile(xs, 1), np.percentile(xs, 99), np.percentile(ys, 1), np.percentile(ys, 99)
        pad = 0.04 * (x1 - x0); im = im.crop((int(x0 + pad), int(y0 + pad), int(x1 - pad), int(y1 - pad)))
    return im.resize((tile, tile), Image.LANCZOS)

def cmd_build(d, out):
    from PIL import Image
    TILE = 512; A = Image.new('RGB', (TILE * 4, TILE * 2), (200, 180, 150))
    A.paste(_board(f'{d}/edge.png', TILE), (3 * TILE, TILE))
    w = W(); nodes = [{'name': 'ewTgBody', 'children': []}]; meshes = []
    for i, p in enumerate(KEYS):
        ox, oy = (i % 4) * TILE, (i // 4) * TILE
        A.paste(_board(f'{d}/{p}.png', TILE), (ox, oy))
        pos, nrm, uv, idx, reg = slab(outline(p))
        tx = np.where(reg == 1, 3 * TILE, ox); ty = np.where(reg == 1, TILE, oy)
        uv = np.stack([(tx + uv[:, 0] * TILE) / A.width, (ty + uv[:, 1] * TILE) / A.height], 1).astype(np.float32)
        meshes.append({'name': 'tan_' + p, 'primitives': [prim(w, pos, nrm, uv, idx, 0)]})
        c = canon(p).mean(0)
        nodes[0]['children'].append(len(nodes))
        nodes.append({'name': 'ewTg' + p, 'mesh': i, 'translation': [0.0, float(c[1]), float(c[0])]})
    bio = io.BytesIO(); A.save(bio, 'JPEG', quality=88); A.save(out.rsplit('.', 1)[0] + '_atlas.jpg', quality=88)
    j = {'asset': {'version': '2.0', 'generator': 'bake-tangram.py (exact tans, Meshy text-to-image stained wood)'}, 'scene': 0,
         'scenes': [{'nodes': [0]}], 'nodes': nodes, 'meshes': meshes,
         'materials': [{'name': 'tangram_wood', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 0.62}}],
         'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]}
    j['images'] = [{'bufferView': w.view(bio.getvalue()), 'mimeType': 'image/jpeg', 'name': 'tangram_wood'}]
    save(out, j, w)
    print('wrote', out, os.path.getsize(out), 'bytes')

def cmd_paint(d, only=None):
    """THE WOOD: Meshy text-to-image paints each tan's board (stained plywood, its colour) and one bare plywood edge"""
    st = f'{d}/paint.json'; tasks = json.load(open(st)) if os.path.exists(st) else {}
    want = {p: (f'Flat top-down texture photo of a birch plywood board stained {COLOUR[p]} with translucent wood stain, the wood '
                f'grain lines clearly visible through the strong {COLOUR[p]} colour, a few tiny dents and scuffs, even soft lighting, '
                f'no shadows, a close-up of the wood surface only, edge to edge, no background, no border, no round shapes') for p in KEYS}
    want['edge'] = ('Close-up texture of the side of a birch plywood board: thin stacked layers of pale birch wood in horizontal '
                    'stripes, natural light wood colour, soft even light, the wood fills the frame edge to edge')
    for k, pr in want.items():
        if only and k not in only: continue
        if k in tasks and tasks[k].get('status') != 'FAILED': continue
        req = urllib.request.Request('https://api.meshy.ai/openapi/v1/text-to-image', method='POST',
                                     data=json.dumps({'ai_model': 'nano-banana', 'prompt': pr}).encode(),
                                     headers={'Authorization': 'Bearer msy_dummy', 'Content-Type': 'application/json'})
        tasks[k] = {'id': json.loads(urllib.request.urlopen(req, timeout=60).read())['result'], 'status': 'PENDING'}
        json.dump(tasks, open(st, 'w'), indent=1)
    while True:
        busy = False
        for k, t in tasks.items():
            if t['status'] == 'SUCCEEDED' and os.path.exists(f'{d}/{k}.png'): continue
            if t['status'] == 'FAILED': continue
            r = json.loads(urllib.request.urlopen(urllib.request.Request('https://api.meshy.ai/openapi/v1/text-to-image/' + t['id'],
                           headers={'Authorization': 'Bearer msy_dummy'}), timeout=60).read())
            t['status'] = r['status']
            if r['status'] == 'SUCCEEDED': urllib.request.urlretrieve(r['image_urls'][0], f'{d}/{k}.png'); print(k, 'done')
            elif r['status'] == 'FAILED': print(k, 'FAILED', r.get('task_error'))
            else: busy = True
        json.dump(tasks, open(st, 'w'), indent=1)
        if not busy: break
        time.sleep(8)

def cmd_forms():
    """each shape as (centre z, centre y, turn, mirror) a tan, relative to the running man (metres, radians: + = nose up)"""
    rest = {p: canon(p) for p in KEYS}
    out = {}
    for name, L in (('run', RUN), ('rocket', ROCKET), ('fish', FISH), ('square', SQUARE)):
        F = to_fig(L); o = {}
        for p in KEYS:
            R, t, mir, e = fit(rest[p] - rest[p].mean(0), np.array(F[p]) - np.array(F[p]).mean(0))
            assert e < 0.03, (name, p, e)
            c = np.array(F[p]).mean(0); ang = math.atan2(R[1, 0], R[0, 0])
            o[p] = [round(float(c[0]), 4), round(float(c[1]), 4), round(ang, 4), 1 if mir else 0]
        # centre each shape over the running man's centre line (x2), floor at 0
        xs = [v[0] for v in o.values()]; mid = (min(xs) + max(xs)) / 2
        rx = [c.mean(0)[0] for c in rest.values()]; rmid = (min(rx) + max(rx)) / 2
        for p in o: o[p][0] = round(o[p][0] - mid + rmid, 4)
        out[name] = o
    print(json.dumps(out))

if __name__ == '__main__':
    a = sys.argv[1:]
    if a[0] == 'slabs': cmd_slabs(a[1])
    elif a[0] == 'retex': cmd_retex(a[1], a[a.index('--only') + 1].split(',') if '--only' in a else None)
    elif a[0] == 'paint': cmd_paint(a[1], a[a.index('--only') + 1].split(',') if '--only' in a else None)
    elif a[0] == 'build': cmd_build(a[1], a[2])
    elif a[0] == 'forms': cmd_forms()
