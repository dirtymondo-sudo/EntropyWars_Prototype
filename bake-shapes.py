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

Recipes: `goo` (the Black Goo: spout puddle column ring wave maw split flood); `clay` (the Claymation Kid + Girl, 2026-12-03:
mallet slam snake pancake tall ball lump split dent1..dent4). A SKIN recipe (`'skin': True`, the clay) is made in metres on the
real body from its own bones (the bind position of each joint, read off the skin's inverse bind matrices) and its skin weights
(an arm shape moves the vertices the arm bones carry), so the same recipe fits the Kid (1.2 m) and the Girl (1.65 m). Shapes that
move only part of the body (an arm, a dent) are written as SPARSE accessors (only the vertices that move). `--weld` first joins
vertices that share a place + UV and gives them smooth normals (the Girl's model came back from Meshy's rig with flat normals).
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


# ── THE CLAY SHAPES (2026-12-03, thread "Build the Claymation Kid unit"; mondo approved the plan: every move re-sculpts his own body).
# Skin recipe: fn(C) -> (n,3) new positions in METRES. C: P (n,3 rest), N (n,3 smooth normals), H (height), J {bone: bind pos},
# w(*bones) -> per-vertex weight carried by those bones, side (+1/-1: the x sign of the RIGHT arm), fwd (+1/-1: the z sign of the face). ──
def _rot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(a @ b); s = np.linalg.norm(v)
    if s < 1e-8: return np.eye(3)
    k = v / s; K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + np.sin(np.arctan2(s, c)) * K + (1 - c) * K @ K


def _arm(C, to, stretch=1.0, thin=1.0):
    """the right arm swung round its shoulder to point along `to` (body space, +z = his front), stretched (a clay snake) and thinned"""
    P = C['P']; sh = C['J']['RightArm']; hd = C['J']['RightHand']
    d0 = hd - sh; L = np.linalg.norm(d0); to = np.array(to, float); to[2] *= C['fwd']; to[0] *= C['side']
    R = _rot(d0, to); dn = to / np.linalg.norm(to)
    w = np.clip(C['w']('RightArm', 'RightForeArm', 'RightHand') * 1.0, 0, 1)
    # only the arm itself: a braid or a scarf end the rig also hung on the arm bones stays where it is (the Girl's right braid)
    tq = np.clip((P - sh) @ (d0 / L), 0, L + 0.12 * C['H']); dd = np.linalg.norm(P - sh - np.outer(tq, d0 / L), axis=1)
    core = w > 0.9; rad = np.percentile(dd[core], 80) if core.sum() > 50 else 0.07 * C['H']
    w = w * np.clip((rad * 1.35 - dd) / (rad * 0.35), 0, 1)
    Q = (P - sh) @ R.T
    t = Q @ dn; perp = Q - np.outer(t, dn)
    tt = np.where(t < L, t * stretch, L * stretch + (t - L))       # the hand rides the end, its own size
    th = np.where(t < L * 0.95, thin, 1.0)
    Q2 = np.outer(tt, dn) + perp * th[:, None]
    return P + (sh + Q2 - P) * w[:, None], R, dn, L


def _mallet(C, to, stretch=1.0):
    """the right fist rolled out into a mallet head at the end of the swung arm: a fat barrel across the swing"""
    P2, R, dn, L = _arm(C, to, stretch=stretch)
    H = C['H']; P = C['P']; hd = C['J']['RightHand']; sh = C['J']['RightArm']
    wh = C['w']('RightHand')
    k = np.clip((wh - 0.25) / 0.45, 0, 1); hand = k > 0
    cen = sh + dn * (L * stretch + 0.08 * H)                         # the barrel's middle, just past the wrist
    side = np.array([C['side'], 0.0, 0.0]); ax = np.cross(dn, side); ax /= np.linalg.norm(ax)   # across the swing (in his front plane)
    e3 = np.cross(dn, ax)
    r, hl = 0.11 * H, 0.17 * H
    D = P2 - (P2[hand].mean(0) if hand.any() else cen)
    a_, b_, c_ = D @ dn, D @ ax, D @ e3
    def nrm(x): m = np.abs(x[hand]).max() if hand.any() else 1; return np.clip(x / (m + 1e-9), -1, 1)
    bn = nrm(b_); th = np.arctan2(nrm(c_), nrm(a_))                  # round the barrel: the hand's length + thickness; along it: its width
    rr = r * np.clip((1 - np.abs(bn) ** 6) ** 0.5 * 1.15, 0, 1)
    Bp = cen + np.outer(bn * hl, ax) + np.outer(np.cos(th) * rr, dn) + np.outer(np.sin(th) * rr, e3)
    return P2 + (Bp - P2) * k[:, None]


def clay_mallet(C): return _mallet(C, [0.1, 1.0, -0.3], 1.45)       # up over his head, a little behind, the arm drawn out
def clay_slam(C): return _mallet(C, [0.05, -0.62, 1.0], 1.9)        # down in front of him, the head on the floor ahead
def clay_snake(C): return _arm(C, [0.0, 0.05, 1.0], stretch=5.5, thin=0.62)[0]   # a long clay snake straight out in front


def clay_pancake(C):
    P = C['P'].copy(); H = C['H']; f = 0.2
    P[:, 1] *= f; P[:, 0] *= 1.75; P[:, 2] *= 1.75
    return P


def clay_tall(C):
    P = C['P'].copy(); P[:, 1] *= 1.32; P[:, 0] *= 0.84; P[:, 2] *= 0.84
    return P


def _blob(C, rx, ry, cy, lumps):
    P = C['P']; H = C['H']; c = np.array([0, H * 0.52, 0])
    D = (P - c) * np.array([1, 0.45, 1]);                             # flattened first, so the face comes out on the FRONT of the ball
    L = np.linalg.norm(D, axis=1, keepdims=True); L[L == 0] = 1; D = D / L
    az = np.arctan2(D[:, 2], D[:, 0]); pol = np.arccos(np.clip(D[:, 1], -1, 1))
    k = 1 + lumps * (np.sin(az * 5 + 1.3) * np.sin(pol * 3) + 0.6 * np.sin(az * 3 - pol * 4))
    return np.stack([D[:, 0] * rx * H * k, cy * H + D[:, 1] * ry * H * k, D[:, 2] * rx * H * k], 1)


def clay_ball(C): return _blob(C, 0.29, 0.29, 0.29, 0.035)            # a lumpy rolled ball, his face on its top front
def clay_lump(C): return _blob(C, 0.4, 0.2, 0.2, 0.07)                # a slumped lump on the square


def clay_split(C):
    """Say Cheese: the head pulls toward its LEFT side (where the demon head grows), the cheek stretched out in strands"""
    P = C['P'].copy(); H = C['H']; hc = (C['J']['Head'] + C['J'].get('head_end', C['J']['Head'] + [0, 0.2 * H, 0])) / 2
    wh = np.clip(C['w']('Head') * 1.2, 0, 1)
    sx = -C['side']                                                  # his left
    x = (P[:, 0] - hc[0]) * sx
    pull = np.clip(x / (0.12 * H), 0, 1.6) * wh
    P[:, 0] += sx * 0.09 * H * pull
    P[:, 1] += 0.015 * H * pull
    return P


def _dent(C, where, off):
    """a thumb-sized hollow pressed in where a hit landed (Soft Clay: one shape key a dent)"""
    P = C['P']; N = C['N']; H = C['H']
    a = np.array(C['J'][where], float); a = a + np.array([off[0] * C['side'], off[1], off[2] * C['fwd']]) * H
    near = np.argmin(np.linalg.norm(P - a, axis=1)); c = P[near]
    r = 0.08 * H; d = np.linalg.norm(P - c, axis=1)
    k = np.exp(-(d / r) ** 2 * 1.6) * (d < r * 1.6)
    k *= np.clip(N @ N[near], 0, 1)                                   # only the surface facing the same way (not the far side)
    rim = np.exp(-((d - r * 1.05) / (r * 0.3)) ** 2) * (d < r * 1.8) * np.clip(N @ N[near], 0, 1)
    return P - N * (0.05 * H * k)[:, None] + N * (0.012 * H * rim)[:, None]


def clay_dent1(C): return _dent(C, 'Spine02', [0.04, 0.0, 0.15])     # the chest
def clay_dent2(C): return _dent(C, 'Spine02', [0.11, 0.02, 0.15])   # the right chest, clear of a scarf
def clay_dent3(C): return _dent(C, 'Head', [-0.08, 0.1, 0.05])       # the head, his left side
def clay_dent4(C): return _dent(C, 'Spine01', [0.0, 0.03, -0.15])    # the back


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
    'clay': {
        'skin': True,
        'shapes': [('mallet', clay_mallet), ('slam', clay_slam), ('snake', clay_snake), ('pancake', clay_pancake), ('tall', clay_tall),
                   ('ball', clay_ball), ('lump', clay_lump), ('split', clay_split),
                   ('dent1', clay_dent1), ('dent2', clay_dent2), ('dent3', clay_dent3), ('dent4', clay_dent4)],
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
    args = [a for a in sys.argv[1:] if a != '--weld']; dbg = None
    if '--debug' in args: k = args.index('--debug'); dbg = args[k + 1]; del args[k:k + 2]
    if len(args) != 3 or args[1] not in RECIPES: print(__doc__); sys.exit(1)
    src, rname, dst = args; RC = RECIPES[rname]
    if RC.get('skin'): return main_skin(src, RC, dst, dbg, weld='--weld' in sys.argv)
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


def add_sparse(j, B, d, typ, n):
    """a target that moves only some vertices: a sparse accessor (indices + values), zeros everywhere else"""
    idx = np.nonzero(np.abs(d).max(1) > 1e-7)[0].astype(np.uint32)
    if len(idx) > n * 0.6 or len(idx) == 0:
        if len(idx) == 0: idx = np.array([0], np.uint32)
        else: return add_acc(j, B, d, typ)
    while len(B) % 4: B.append(0)
    io_ = len(B); B.extend(idx.tobytes()); j['bufferViews'].append({'buffer': 0, 'byteOffset': io_, 'byteLength': int(idx.nbytes)})
    iv = len(j['bufferViews']) - 1
    vals = np.ascontiguousarray(d[idx].astype(np.float32)); vo = len(B); B.extend(vals.tobytes())
    j['bufferViews'].append({'buffer': 0, 'byteOffset': vo, 'byteLength': int(vals.nbytes)}); vv = len(j['bufferViews']) - 1
    full = np.zeros_like(d, dtype=np.float32); full[idx] = vals
    j['accessors'].append({'componentType': 5126, 'count': int(n), 'type': typ, 'min': [float(x) for x in full.min(0)], 'max': [float(x) for x in full.max(0)],
                           'sparse': {'count': int(len(idx)), 'indices': {'bufferView': iv, 'componentType': 5125}, 'values': {'bufferView': vv}}})
    return len(j['accessors']) - 1


def weld_mesh(j, B, prim):
    """join the vertices that share a place + UV (Meshy's rig returned the Girl split per face, flat normals) and give them smooth normals"""
    at = prim['attributes']; P = acc(j, B, at['POSITION']).astype(np.float64); U = acc(j, B, at['TEXCOORD_0']).astype(np.float64)
    key = np.round(np.c_[P, U], 5); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1); I = acc(j, B, prim['indices']).reshape(-1).astype(np.int64)
    I2 = inv[I]; keep = first
    for k in list(at.keys()):
        if k == 'TANGENT': del at[k]; continue                      # three.js makes its own when a normal map has none
        a = j['accessors'][at[k]]; arr = acc(j, B, at[k])[keep]
        if a['componentType'] == 5126: at[k] = add_acc(j, B, arr.astype(np.float32), a['type'])
        else:
            while len(B) % 4: B.append(0)
            o = len(B); data = np.ascontiguousarray(arr).tobytes(); B.extend(data)
            j['bufferViews'].append({'buffer': 0, 'byteOffset': o, 'byteLength': len(data)})
            j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': a['componentType'], 'count': int(len(arr)), 'type': a['type'], **({'normalized': True} if a.get('normalized') else {})})
            at[k] = len(j['accessors']) - 1
    P2 = P[keep]; wk = {}; weld = np.array([wk.setdefault(p, len(wk)) for p in map(tuple, np.round(P2, 5))])
    at['NORMAL'] = add_acc(j, B, normals(P2, I2, weld).astype(np.float32), 'VEC3')
    while len(B) % 4: B.append(0)
    o = len(B); data = I2.astype(np.uint32).tobytes(); B.extend(data)
    j['bufferViews'].append({'buffer': 0, 'byteOffset': o, 'byteLength': len(data)})
    j['accessors'].append({'bufferView': len(j['bufferViews']) - 1, 'componentType': 5125, 'count': int(len(I2)), 'type': 'SCALAR'})
    prim['indices'] = len(j['accessors']) - 1
    print('welded %d -> %d vertices' % (len(P), len(keep)))


def compact(j, B):
    """drop the buffer views nothing points at any more (after a weld) and pack the buffer again"""
    used = set()
    for a in j['accessors']:
        if 'bufferView' in a: used.add(a['bufferView'])
        sp = a.get('sparse')
        if sp: used.add(sp['indices']['bufferView']); used.add(sp['values']['bufferView'])
    for im in j.get('images', []):
        if 'bufferView' in im: used.add(im['bufferView'])
    live = [i for i in range(len(j['bufferViews'])) if i in used]
    # accessors nothing points at stay (harmless) but their views must exist: drop accessors not referenced
    ref = set()
    for m in j['meshes']:
        for p in m['primitives']:
            ref.update(p['attributes'].values()); ref.add(p.get('indices'))
            for t in p.get('targets', []): ref.update(t.values())
    for s in j.get('skins', []):
        if 'inverseBindMatrices' in s: ref.add(s['inverseBindMatrices'])
    for an in j.get('animations', []):
        for sm_ in an['samplers']: ref.add(sm_['input']); ref.add(sm_['output'])
    ref.discard(None)
    amap = {}; acc2 = []
    for i, a in enumerate(j['accessors']):
        if i in ref: amap[i] = len(acc2); acc2.append(a)
    used = set()
    for a in acc2:
        if 'bufferView' in a: used.add(a['bufferView'])
        sp = a.get('sparse')
        if sp: used.add(sp['indices']['bufferView']); used.add(sp['values']['bufferView'])
    for im in j.get('images', []):
        if 'bufferView' in im: used.add(im['bufferView'])
    vmap = {}; nb = bytearray(); views = []
    for i, v in enumerate(j['bufferViews']):
        if i not in used: continue
        while len(nb) % 4: nb.append(0)
        o = v.get('byteOffset', 0); nv = dict(v); nv['byteOffset'] = len(nb); nb.extend(B[o:o + v['byteLength']])
        vmap[i] = len(views); views.append(nv)
    for a in acc2:
        if 'bufferView' in a: a['bufferView'] = vmap[a['bufferView']]
        sp = a.get('sparse')
        if sp: sp['indices']['bufferView'] = vmap[sp['indices']['bufferView']]; sp['values']['bufferView'] = vmap[sp['values']['bufferView']]
    for im in j.get('images', []):
        if 'bufferView' in im: im['bufferView'] = vmap[im['bufferView']]
    for m in j['meshes']:
        for p in m['primitives']:
            p['attributes'] = {k: amap[v] for k, v in p['attributes'].items()}
            if 'indices' in p: p['indices'] = amap[p['indices']]
            if 'targets' in p: p['targets'] = [{k: amap[v] for k, v in t.items()} for t in p['targets']]
    for s in j.get('skins', []):
        if 'inverseBindMatrices' in s: s['inverseBindMatrices'] = amap[s['inverseBindMatrices']]
    for an in j.get('animations', []):
        for sm_ in an['samplers']: sm_['input'] = amap[sm_['input']]; sm_['output'] = amap[sm_['output']]
    j['accessors'] = acc2; j['bufferViews'] = views
    return nb


def main_skin(src, RC, dst, dbg, weld=False):
    j, B = read(src)
    mesh = j['meshes'][0]; prim = mesh['primitives'][0]
    if len(j['meshes']) != 1 or len(mesh['primitives']) != 1: sys.exit('one mesh with one primitive only (a Meshy rig)')
    if prim.get('targets'): sys.exit('the model already has shape keys')
    if weld: weld_mesh(j, B, prim)
    at = prim['attributes']
    P = acc(j, B, at['POSITION']).astype(np.float64); N0 = acc(j, B, at['NORMAL']).astype(np.float64)
    I = acc(j, B, prim['indices']).reshape(-1).astype(np.int64)
    JI = acc(j, B, at['JOINTS_0']).astype(np.int64); JW = acc(j, B, at['WEIGHTS_0']).astype(np.float64)
    if JW.max() > 1.5: JW = JW / 255.0
    sk = j['skins'][0]; names = [j['nodes'][n]['name'] for n in sk['joints']]
    IBM = acc(j, B, sk['inverseBindMatrices']).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1)   # column-major
    J = {nm: np.linalg.inv(IBM[k])[:3, 3] for k, nm in enumerate(names)}
    def w(*bones):
        ids = [names.index(b) for b in bones if b in names]; out = np.zeros(len(P))
        for c in range(4): out += np.where(np.isin(JI[:, c], ids), JW[:, c], 0)
        return out
    H = P[:, 1].max() - P[:, 1].min()
    side = 1.0 if J['RightHand'][0] > J['LeftHand'][0] else -1.0
    fwd = 1.0 if J.get('headfront', J['Head'] + [0, 0, 1])[2] >= J['Head'][2] else -1.0
    wk = {}; weld_ = np.array([wk.setdefault(p, len(wk)) for p in map(tuple, np.round(P, 5))])
    C = {'P': P, 'N': normals(P, I, weld_), 'H': H, 'J': J, 'w': w, 'side': side, 'fwd': fwd}
    print('%s: %d vertices, height %.2f m, right arm x %+d, face z %+d' % (os.path.basename(src), len(P), H, side, fwd))
    tn, targets = [], []
    for name, fn in RC['shapes']:
        Pt = fn(C); Nt = normals(Pt, I, weld_)
        dP = Pt - P; dN = np.where(np.abs(dP).max(1, keepdims=True) > 1e-7, Nt - C['N'], 0)
        targets.append({'POSITION': add_sparse(j, B, dP, 'VEC3', len(P)), 'NORMAL': add_sparse(j, B, dN, 'VEC3', len(P))})
        tn.append(name); mv = int((np.abs(dP).max(1) > 1e-7).sum())
        print('  %-8s moves %6d  min %s max %s' % (name, mv, Pt.min(0).round(2).tolist(), Pt.max(0).round(2).tolist()))
        if dbg: _debug(dbg, name, Pt, I, np.zeros(len(P), bool))
    prim['targets'] = targets; mesh['weights'] = [0.0] * len(targets)
    mesh.setdefault('extras', {})['targetNames'] = tn
    if weld: B = compact(j, B)
    write(dst, j, B)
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
