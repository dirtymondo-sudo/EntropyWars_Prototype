#!/usr/bin/env python3
"""bake-shapes.py -- THE SHAPE KEYS (2026-12-02, thread "Rework the Black Goo as a shape-shifter").

mondo picked the Black Goo rework: the same unit, but its body pours itself into every spell. This tool writes the shapes INTO a
rigged model as glTF morph targets (shape keys), so three.js blends them on the GPU on top of the skin. The model, its skin, its
bones and its texture are kept byte for byte; only `targets` are added to the mesh (+ `extras.targetNames`, which GLTFLoader
turns into morphTargetDictionary). three-renderer.js THE SHAPE KEYS (`ThreeRenderer.shapeAct`) plays them; a unit opts in with
`shapeKeys: '<recipe>'` on its sprites.js model def.

How a shape is made (no hand sculpting, so it can be tuned by look and reused):
  - every body vertex gets a place on a sphere round the body's middle (its direction from a point at `mid` of the height):
    pol (0 = straight up .. pi = straight down) and az round the up axis, with +z = the front (the way the eye looks);
  - a recipe shape is a function of that place (and of the vertex's own rest position for shapes that bend the body,
    like the spout), written in "mock units": the body 1.6 tall, its feet at y 0, the middle of x / z at 0;
  - a RIGID piece (a connected part picked by the recipe, the Goo's eye) never deforms: in each shape it moves as one
    with the body around its socket (the body vertices within `socket` metres of it), or to the shape's own `anchor`.
Normals get their own targets (the shading follows the shape).

    python3 -I bake-shapes.py <in.glb> <recipe> <out.glb> [--debug <dir>]

Recipes: `goo` (the Black Goo: spout puddle column ring wave maw split flood). Claymation Kid = a new recipe in RECIPES, same tool.
--debug writes a flat side + front picture of every shape (needs pillow). Needs numpy. Upload under a NEW name when it changes
(assets are long-cached). Notes: docs/notes/models-assets.md "THE SHAPE KEYS".
"""
import json, struct, sys, os
import numpy as np

CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read(path):
    b = open(path, 'rb').read(); l = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + l]); o = 20 + l; bl = struct.unpack('<I', b[o:o + 4])[0]
    return j, bytearray(b[o + 8:o + 8 + bl])


def acc(j, B, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; n = NC[a['type']]; dt = CT[a['componentType']]
    off = v.get('byteOffset', 0) + a.get('byteOffset', 0); cnt = a['count']; st = v.get('byteStride'); isz = np.dtype(dt).itemsize * n
    if st and st != isz:
        arr = np.frombuffer(bytes(B[off:off + st * cnt]), dtype=np.uint8).reshape(cnt, st)[:, :isz].copy().view(dt).reshape(cnt, n)
    else:
        arr = np.frombuffer(bytes(B[off:off + isz * cnt]), dtype=dt).reshape(cnt, n)
    return arr


def add_acc(j, B, arr, typ):
    while len(B) % 4: B.append(0)
    off = len(B); data = np.ascontiguousarray(arr.astype(np.float32)).tobytes(); B.extend(data)
    j['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data)})
    a = {'bufferView': len(j['bufferViews']) - 1, 'componentType': 5126, 'count': int(arr.shape[0]), 'type': typ,
         'min': [float(x) for x in arr.min(0)], 'max': [float(x) for x in arr.max(0)]}
    j['accessors'].append(a); return len(j['accessors']) - 1


def write(path, j, B):
    while len(B) % 4: B.append(0)
    j['buffers'][0]['byteLength'] = len(B)
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(B)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(B), 0x004E4942)); f.write(bytes(B))


def sm(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def g(t, c, w):
    return np.exp(-((t - c) / w) ** 2)


# ── THE GOO'S SHAPES (mock units: 1.6 tall, feet at 0, +z front). V = dict of per-vertex arrays: hx hz dy pol az (the sphere
# place), R (n,3 rest position in mock units), t (rest height 0..1). Each returns (n,3). The same shapes as the mock-up page. ──
def goo_spout(V):
    R = V['R'].copy(); t = V['t']
    d = np.stack([V['hx'] * np.sin(V['pol']), V['dy'], V['hz'] * np.sin(V['pol'])], 1)
    f = np.array([0, 0.05, 1.0]); f /= np.linalg.norm(f)
    w = sm(0.55, 0.97, d @ f) ** 1.3
    R[:, 2] -= 0.18 * t
    R[:, 0] *= 1 - 0.35 * w
    R[:, 1] = R[:, 1] + (1.08 - R[:, 1]) * 0.6 * w
    R[:, 2] += 1.45 * w
    lip = np.clip((w - 0.92) * 8, 0, None)
    R[:, 0] *= 1 + 1.6 * lip; R[:, 1] += (R[:, 1] - 1.08) * 1.2 * lip
    return R


def goo_puddle(V):
    sp = np.sin(V['pol']); az = V['az']; dy = V['dy']
    Rp = 1.25 * sp ** 0.35 * (1 + 0.07 * np.sin(az * 7) + 0.04 * np.sin(az * 3 + 1))
    y = np.where(dy > 0, 0.03 + 0.1 * np.clip(dy, 0, 1) ** 1.5, 0.012 + 0.015 * (1 + dy))
    return np.stack([V['hx'] * Rp, y, V['hz'] * Rp], 1)


def goo_flood(V):
    """the finisher (mondo 12-02: "stretching out over the whole board"): a puddle ~20 wide, a skin of oil over the squares"""
    sp = np.sin(V['pol']); az = V['az']; dy = V['dy']
    Rp = 20.0 * sp ** 0.25 * (1 + 0.05 * np.sin(az * 11) + 0.04 * np.sin(az * 4 + 2))
    y = np.where(dy > 0, 0.025 + 0.05 * np.clip(dy, 0, 1) ** 2, 0.008)
    return np.stack([V['hx'] * Rp, y, V['hz'] * Rp], 1)


def goo_column(V):
    pol = V['pol']; s = np.sin(pol) ** 0.6; t = 1 - pol / np.pi
    R = 0.26 + 0.16 * g(t, 0.93, 0.06) + 0.24 * g(t, 0.04, 0.06)
    return np.stack([V['hx'] * R * s, 1.35 * (1 + V['dy']), V['hz'] * R * s], 1)


def goo_ring(V):
    a = 2 * V['pol']; r = 0.2; rr = 1.15 + r * np.cos(a)
    y = 0.16 - r * 0.75 * np.cos(a + np.pi / 2)
    y = y + np.clip(-np.sin(a), 0, None) * 0.3 * (0.5 + 0.5 * np.sin(V['az'] * 9)) ** 6
    return np.stack([V['hx'] * rr, np.maximum(0.01, y), V['hz'] * rr], 1)


def _wave_c(u):
    ph = u * np.pi * 0.86; R = 1.1 * (1 - 0.25 * u)
    return -R * np.cos(ph) - 0.1, 0.02 + 1.7 * R * np.sin(ph) + 0.15 * (1 - u)


def goo_wave(V):
    pol = V['pol']; u = 1 - pol / np.pi
    cz, cy = _wave_c(u); z2, y2 = _wave_c(np.minimum(1, u + 0.01)); z1, y1 = _wave_c(np.maximum(0, u - 0.01))
    tz, ty = z2 - z1, y2 - y1; L = np.hypot(tz, ty) + 1e-9; tz /= L; ty /= L
    nz, ny = -ty, tz
    rad = 0.75 * (1 - u) ** 1.6 + 0.12
    sp = np.where(u < 0.2, np.maximum(np.sin(pol), 0.9), np.sin(pol))
    halfW = 0.4 + 0.75 * np.sin(np.minimum(1, u * 1.15) * np.pi * 0.85)
    x = V['hx'] * sp * halfW + V['hx'] * 0.05; off = V['hz'] * sp * rad
    W = np.stack([x, cy + ny * off, cz + nz * off], 1)
    W[:, 1] -= W[:, 1].min() - 0.01                                  # the base sits on the floor
    W[:, 2] = 0.2 + (W[:, 2] - 0.2) * 0.8                            # and no further back than the square
    return W


def goo_maw(V):
    R = V['R'].copy(); t = V['t']; hz = V['hz']
    w = sm(-0.1, 0.8, hz) * g(t, 0.62, 0.24)
    gap = g(t, 0.62, 0.045) * sm(0.3, 0.9, hz)
    R[:, 2] += 0.95 * w + 0.15 * t - 0.75 * gap
    R[:, 0] *= 1 + 0.55 * w
    lip = np.where(t > 0.62, sm(0.62, 0.74, t), -sm(0.62, 0.5, t))   # sm with a > b runs backwards: 0 at 0.62, 1 at 0.5
    R[:, 1] += np.where(lip > 0, 0.45, 0.35) * lip * w
    return R


def goo_split(V):
    sp = np.sin(V['pol']); hx = V['hx']; hz = V['hz']; dy = V['dy']
    ax = np.abs(hx * sp); sg = np.where(hx >= 0, 1.0, -1.0)
    lx = 2 * ax - 1; rr = np.sqrt(np.clip(1 - lx * lx, 0, 1))
    yz = np.hypot(dy, hz * sp) + 1e-9; ny = dy / yz; nz = hz * sp / yz
    k = np.maximum(rr, 0.28)
    return np.stack([sg * (0.58 + 0.5 * lx), 0.52 + 0.5 * ny * k, 0.5 * nz * k], 1)


RECIPES = {
    'goo': {
        'height': 1.6, 'mid': 0.53,                     # the sphere's middle at 53 % of the height
        'rigid': {'pick': 'smallest', 'socket': 0.13},  # the eye: its own piece in the Meshy model, carried by its socket
        'shapes': [
            ('spout', goo_spout, None),
            ('puddle', goo_puddle, [0, 0.27, 0.12]),
            ('column', goo_column, [0, 2.55, 0.24]),
            ('ring', goo_ring, [0, 0.36, 1.18]),
            ('wave', goo_wave, None),
            ('maw', goo_maw, None),
            ('split', goo_split, [0.58, 0.98, 0.42]),
            ('flood', goo_flood, [0, 0.2, 0.0]),
        ],
    },
}


def components(P, I):
    n = len(P); par = np.arange(n)

    def f(x):
        r = x
        while par[r] != r: r = par[r]
        while par[x] != r: par[x], x = r, par[x]
        return r
    for a, b, c in I.reshape(-1, 3):
        ra, rb, rc = f(a), f(b), f(c); par[rb] = ra; par[f(rc)] = ra
    key = {}
    for i, p in enumerate(map(tuple, np.round(P, 5))):
        if p in key: par[f(i)] = f(key[p])
        else: key[p] = i
    return np.array([f(i) for i in range(n)])


def normals(P, I, weld):
    T = I.reshape(-1, 3); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    acc_ = np.zeros((weld.max() + 1, 3))
    for k in range(3): np.add.at(acc_, weld[T[:, k]], fn)
    N = acc_[weld]; L = np.linalg.norm(N, axis=1, keepdims=True); L[L == 0] = 1
    return N / L


def main():
    args = sys.argv[1:]; dbg = None
    if '--debug' in args: k = args.index('--debug'); dbg = args[k + 1]; del args[k:k + 2]
    if len(args) != 3 or args[1] not in RECIPES: print(__doc__); sys.exit(1)
    src, rname, dst = args; RC = RECIPES[rname]
    j, B = read(src)
    mesh = j['meshes'][0]; prim = mesh['primitives'][0]
    if len(j['meshes']) != 1 or len(mesh['primitives']) != 1: sys.exit('one mesh with one primitive only (a Meshy rig)')
    if prim.get('targets'): sys.exit('the model already has shape keys')
    P = acc(j, B, prim['attributes']['POSITION']).astype(np.float64)
    N0 = acc(j, B, prim['attributes']['NORMAL']).astype(np.float64)
    I = acc(j, B, prim['indices']).reshape(-1).astype(np.int64)
    lo, hi = P.min(0), P.max(0); H = hi[1] - lo[1]; S = H / RC['height']
    cx, cz = (lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2
    Rm = np.stack([(P[:, 0] - cx) / S, (P[:, 1] - lo[1]) / S, (P[:, 2] - cz) / S], 1)
    # the rigid piece
    comp = components(P, I); u, c = np.unique(comp, return_counts=True)
    rig = np.zeros(len(P), bool)
    if RC.get('rigid') and len(u) > 1:
        rig = comp == u[np.argmin(c)]
    body = ~rig
    # the sphere place of every vertex
    C = np.array([0, RC['height'] * RC['mid'], 0])
    D = Rm - C; L = np.linalg.norm(D, axis=1, keepdims=True); L[L == 0] = 1; D /= L
    dy = np.clip(D[:, 1], -1, 1); pol = np.arccos(dy); spn = np.sqrt(np.clip(1 - dy * dy, 0, 1))
    safe = spn > 1e-6
    hx = np.where(safe, D[:, 0] / np.where(safe, spn, 1), 1.0); hz = np.where(safe, D[:, 2] / np.where(safe, spn, 1), 0.0)
    az = np.arctan2(hz, -hx)
    V = {'hx': hx, 'hz': hz, 'dy': dy, 'pol': pol, 'az': az, 'R': Rm, 't': Rm[:, 1] / RC['height']}
    eyeC = Rm[rig].mean(0) if rig.any() else None
    sock = body & (np.linalg.norm(Rm - (eyeC if eyeC is not None else 0), axis=1) < RC['rigid']['socket'] / S) if rig.any() else None
    weld_key = {}; weld = np.zeros(len(P), np.int64)
    for i, p in enumerate(map(tuple, np.round(P, 5))):
        weld[i] = weld_key.setdefault(p, len(weld_key))
    names, targets, report = [], [], []
    for name, fn, anchor in RC['shapes']:
        T = fn(V)
        if rig.any():
            if anchor is not None: d = np.array(anchor) - eyeC
            else: d = T[sock].mean(0) - Rm[sock].mean(0)
            T[rig] = Rm[rig] + d
        Pt = np.stack([T[:, 0] * S + cx, T[:, 1] * S + lo[1], T[:, 2] * S + cz], 1)
        Nt = normals(Pt, I, weld)
        dP = Pt - P; dN = Nt - N0
        targets.append({'POSITION': add_acc(j, B, dP, 'VEC3'), 'NORMAL': add_acc(j, B, dN, 'VEC3')})
        names.append(name)
        report.append((name, Pt.min(0).round(2).tolist(), Pt.max(0).round(2).tolist()))
        if dbg: _debug(dbg, name, Pt, I, rig)
    prim['targets'] = targets
    mesh['weights'] = [0.0] * len(targets)
    mesh.setdefault('extras', {})['targetNames'] = names
    write(dst, j, B)
    print('%s: %d vertices (rigid piece %d), height %.2f m' % (os.path.basename(src), len(P), int(rig.sum()), H))
    for r in report: print('  %-7s min %s max %s' % r)
    print('wrote', dst, os.path.getsize(dst), 'bytes')


def _debug(d, name, Pt, I, rig):
    from PIL import Image, ImageDraw
    os.makedirs(d, exist_ok=True)
    im = Image.new('RGB', (800, 400), (32, 36, 44)); dr = ImageDraw.Draw(im)
    T = I.reshape(-1, 3)
    for k, (ax, ox) in enumerate(((2, 200), (0, 600))):          # side (z right), front (x right)
        for t in T:
            pts = [(ox + Pt[v, ax] * 110, 380 - Pt[v, 1] * 110) for v in t]
            dr.polygon(pts, fill=(240, 240, 235) if rig[t[0]] else (10, 10, 14), outline=(70, 70, 90))
    dr.text((10, 10), name, fill=(200, 230, 255))
    im.save(os.path.join(d, 'shape_%s.png' % name))


if __name__ == '__main__':
    main()
