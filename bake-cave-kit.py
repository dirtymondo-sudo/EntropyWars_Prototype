#!/usr/bin/env python3
"""bake-cave-kit.py: THE CAVE KIT (2026-12-24, the Cavern / Agartha / tunnels rebuild). Not run by itself: bake-agartha-city.py and bake-caves.py load it.
Shapes in metres (+X east, +Z south, y up), light painted on the corners (material `ewbaked_*`: three-renderer.js draws it as it stands, no lamp works on it), one
material a sheet, the game's own Horror sheets untouched (the tint rides on the corners), written as one GLB a model.
  K.lamp(...)          a painted lamp; `tag` = it lights only what is made under that tag (a room's inside), None = everything outside
  K.tri / quad / box / lathe / dome / arch / rail
  dig(...)             smooth dug rock (marching cubes): a hollow over the open squares, walls just outside them, a domed roof
Needs numpy, scipy, scikit-image, Pillow."""
import io, json, math, os, struct, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
CDN = 'https://cdn.entropywars.net/Assets/world/terrain/horror/'; CAVE_CDN = 'https://cdn.entropywars.net/Assets/world/terrain/cave/'   # cv_* = THE CAVE SHEETS (12-28), cvd_* = cut-out pictures (murals, loose stones)

def sheet(name, cache='/tmp/ew_sheets'):
    os.makedirs(cache, exist_ok=True); p = os.path.join(cache, name + '.png')
    if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request((CAVE_CDN if name.startswith('cv') else CDN) + name + '.png', headers={'User-Agent': 'curl/8'}), timeout=60).read())
    return open(p, 'rb').read()

def small_model(key, name, tris):
    """one of the game's own models with few corners (R2 Assets/<key>): ((points, uv, triangles) standing 0..1 high on its foot), and its sheet at 256 px under `name`"""
    import fast_simplification as fs
    p = '/tmp/ew_sheets/' + name + '.glb'; os.makedirs('/tmp/ew_sheets', exist_ok=True)
    if not os.path.exists(p): open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request('https://cdn.entropywars.net/Assets/' + key, headers={'User-Agent': 'curl/8'}), timeout=90).read())
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); o = 28 + n
    def acc(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; t = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]; return np.frombuffer(b, t, a['count'] * c, o + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    q = J['meshes'][0]['primitives'][0]; P, U, I = acc(q['attributes']['POSITION']), acc(q['attributes']['TEXCOORD_0']), acc(q['indices']).reshape(-1, 3).astype(np.int64); im = J['images'][J['textures'][J['materials'][q['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = J['bufferViews'][im['bufferView']]
    Image.open(io.BytesIO(b[o + v.get('byteOffset', 0):o + v.get('byteOffset', 0) + v['byteLength']])).convert('RGB').resize((256, 256), Image.LANCZOS).save('/tmp/ew_sheets/' + name + '.png'); _, f, k = np.unique(np.round(P * 5000), axis=0, return_index=True, return_inverse=True); W = P[f]; T = k.reshape(-1)[I]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]
    w, t = fs.simplify(W.astype(np.float32), T.astype(np.int32), target_count=tris) if len(T) > tris else (W.astype(np.float32), T); from_ = nd_tree(P).query(w)[1]; lo, hi = w.min(0), w.max(0); m = (lo + hi) / 2; return ((w - [m[0], lo[1], m[2]]) / (hi[1] - lo[1]), U[from_], t.astype(np.int64)), name
def nd_tree(P):
    from scipy.spatial import cKDTree; return cKDTree(P)

def noise(P, s, seed=0):
    """soft noise in space, about -1..1"""
    q = np.asarray(P, np.float32) / s + seed * 17.13; a = np.zeros(len(q), np.float32); rng = np.random.default_rng(seed)
    for k in range(9):
        d = rng.normal(size=3); d /= np.linalg.norm(d); f = 2 ** (k / 3.) * 1.3; a += np.sin(q @ d.astype(np.float32) * f * 2 + rng.uniform(0, 6.28)) / f
    return a / 3

class Kit:
    def __init__(s, mats, amb=(.05, .066, .105), gain=1.9):
        s.M, s.amb, s.gain, s.q, s.L, s.tag = mats, amb, gain, {}, [], None; s.ao = None; s.amb_in = (.16, .12, .09)
    def lamp(s, x, y, z, c, I, r, tag=None): s.L.append((x, y, z, *c, I, r, tag))
    def tri(s, k, P, I, N=None, emit=None, smooth=False, uv=None, side=None, warp=0):
        """triangles of material k; `emit` = its own colour (a lit window), one or one a corner; smooth = round shading; `side` = a direction a triangle that says which way its picture is laid (a calmer one than its own), `warp` = metres the picture wanders"""
        P = np.asarray(P, float); I = np.asarray(I).reshape(-1, 3); fn = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); ok = np.linalg.norm(fn, axis=1) > 1e-9; I, fn = I[ok], fn[ok]; side = None if side is None else np.asarray(side)[ok]
        if N is not None: N = np.asarray(N, float)[I.reshape(-1)]
        elif smooth:
            N = np.zeros_like(P)
            for a in range(3): np.add.at(N, I[:, a], fn)
            N = N[I.reshape(-1)]
        else: N = np.repeat(fn, 3, 0)
        N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9); fn = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-9); ax = np.repeat(np.argmax(np.abs(fn) * [1, 1.2, 1] if side is None else np.abs(side) * [1, .85, 1], 1), 3)
        if emit is not None: emit = np.asarray(emit, float); emit = emit[I.reshape(-1)] if emit.ndim == 2 and len(emit) == len(P) else np.broadcast_to(emit, (len(I) * 3, 3))
        uv = np.asarray(uv, float)[I.reshape(-1)] if uv is not None else None; P = P[I.reshape(-1)]; t, t2 = s.M[k][1] if isinstance(s.M[k][1], tuple) else (s.M[k][1],) * 2   # (a sheet twice as wide as high: metres across, metres up)
        if uv is None: uv = np.stack([np.where(ax == 0, P[:, 2], P[:, 0]) / t, np.where(ax == 1, P[:, 2], -P[:, 1]) / t2], 1)
        if warp and uv is not None: uv = uv + np.stack([noise(P, 5, 31), noise(P, 5, 32)], 1) * (warp / t)
        s.q.setdefault((k, s.tag), []).append((P, N, uv, emit))
    def grid(s, k, f, nu, nv, flip=False, smooth=True, emit=None, uv=None):
        u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1)); u, v = u.ravel(), v.ravel(); w = nu + 1; a = (np.arange(nv)[:, None] * w + np.arange(nu)[None]).ravel()
        I = np.concatenate([np.stack([a, a + w, a + 1], 1), np.stack([a + 1, a + w, a + w + 1], 1)]); s.tri(k, f(u, v), I[:, ::-1] if flip else I, smooth=smooth, emit=emit, uv=uv(u, v) if uv else None)
    def quad(s, k, a, b, c, d, emit=None, sub=3.5):
        """a b c d counter-clockwise seen from its front"""
        a, b, c, d = (np.array(q, float) for q in (a, b, c, d)); nu = max(1, round(np.linalg.norm(b - a) / sub)); nv = max(1, round(np.linalg.norm(d - a) / sub))
        s.grid(k, lambda u, v: a * ((1 - u) * (1 - v))[:, None] + b * (u * (1 - v))[:, None] + c * (u * v)[:, None] + d * ((1 - u) * v)[:, None], nu, nv, flip=True, smooth=False, emit=emit)
    def box(s, k, x, y, z, w, h, d, ry=0, emit=None, sub=3.5, bottom=False):
        c, q = math.cos(ry), math.sin(ry); p = lambda i, j, l: (x + i * w / 2 * c + l * d / 2 * q, y + j * h, z - i * w / 2 * q + l * d / 2 * c)
        F = [((-1, 0, 1), (1, 0, 1), (1, 1, 1), (-1, 1, 1)), ((1, 0, -1), (-1, 0, -1), (-1, 1, -1), (1, 1, -1)), ((1, 0, 1), (1, 0, -1), (1, 1, -1), (1, 1, 1)), ((-1, 0, -1), (-1, 0, 1), (-1, 1, 1), (-1, 1, -1)), ((-1, 1, 1), (1, 1, 1), (1, 1, -1), (-1, 1, -1))]
        if bottom: F.append(((-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)))
        for f in F: s.quad(k, *[p(*e) for e in f], emit=emit, sub=sub)
    def lathe(s, k, x, y, z, prof, seg=20, emit=None, smooth=True, a0=0., a1=2 * math.pi, inside=False, sub=1, rx=1., rz=1.):
        """a profile [(r, h) ...] turned round (x, z), or part of the way (a0 .. a1, 0 = east, on toward south)"""
        pr = np.array(prof, float); n = (len(pr) - 1) * sub
        def f(u, v):
            i = v * (len(pr) - 1); r = np.interp(i, range(len(pr)), pr[:, 0]); h = np.interp(i, range(len(pr)), pr[:, 1]); a = a0 + u * (a1 - a0); return np.stack([x + np.cos(a) * r * rx, y + h, z + np.sin(a) * r * rz], 1)
        R = pr[:, 0].max(); t = s.M[k][1] if not isinstance(s.M[k][1], tuple) else s.M[k][1][0]; turns = max(1, round(R * (rx + rz) / 2 * abs(a1 - a0) / t)); ln = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pr, axis=0).T))])
        s.grid(k, f, seg, n, flip=inside, smooth=smooth, emit=emit, uv=lambda u, v: np.stack([u * turns, -np.interp(v * (len(pr) - 1), range(len(pr)), ln) / t], 1))
    def dome(s, k, x, y, z, r, h, seg=20, rows=6, **o): s.lathe(k, x, y, z, [(r * math.cos(a), h * math.sin(a)) for a in np.linspace(0, math.pi / 2, rows)], seg, **o)
    def arch(s, x, y, z, n, w, h, rim='cream', lit=None, deep=.3, fill=True, seg=6):
        """an arched opening drawn on a wall that faces n = (nx, nz): a lit window or a dark niche, with a stone ring"""
        nx, nz = n; sx, sz = nz, -nx; hw = w / 2; sp = h - hw; g = lambda p, o: (x + sx * p[0] + nx * o, y + p[1], z + sz * p[0] + nz * o); A = np.linspace(math.pi, 0, seg + 1)
        if fill:
            pts = [(hw, 0)] + [(hw * math.cos(a), sp + hw * math.sin(a)) for a in A[::-1]] + [(-hw, 0)]; c = np.array(lit if lit is not None else (.012, .014, .02)); P = [g((0, h * .45), .05)] + [g(p, .05) for p in pts]; m = len(pts)
            s.tri('glow', P, [(0, i + 1, (i + 1) % m + 1) for i in range(m)], emit=np.array([c * 1.15] + [c * (.55 + .5 * p[1] / h) for p in pts]))
        t = max(.16, w * .13); out = [(-hw - t, 0)] + [((hw + t) * math.cos(a), sp + (hw + t) * math.sin(a)) for a in A] + [(hw + t, 0)]; inn = [(-hw, 0)] + [(hw * math.cos(a), sp + hw * math.sin(a)) for a in A] + [(hw, 0)]
        P = [g(p, deep) for p in out] + [g(p, deep) for p in inn] + [g(p, 0) for p in out] + [g(p, 0) for p in inn]; m = len(out); I = []
        for i in range(m - 1): I += [(i + 1, i, m + i), (i + 1, m + i, m + i + 1), (i, i + 1, 2 * m + i + 1), (i, 2 * m + i + 1, 2 * m + i), (m + i + 1, m + i, 3 * m + i), (m + i + 1, 3 * m + i, 3 * m + i + 1)]
        s.tri(rim, P, I)
    def rail(s, pts, h=.95, k='cream', step=1.75, t=.3):
        """a balustrade along a line of points (its floor is each point's y): posts, a top rail"""
        P = [np.array(p, float) for p in pts]
        for a, b in zip(P[:-1], P[1:]):
            d = b - a; ln = np.linalg.norm(d[[0, 2]]); ry = -math.atan2(d[2], d[0]); m = (a + b) / 2; n = max(1, round(ln / step))
            if abs(d[1]) < .05: s.box(k, m[0], m[1] + h - .18, m[2], ln + .1, .18, t, ry, bottom=True)
            else:
                e = d / np.linalg.norm(d); sd = np.array([-d[2], 0, d[0]]) / ln * t / 2; up = np.array([0, h - .18, 0]); q = [a + up, b + up, b + up + [0, .18, 0], a + up + [0, .18, 0]]
                s.quad(k, *[p + sd for p in q]); s.quad(k, *[p - sd for p in (q[1], q[0], q[3], q[2])]); s.quad(k, q[3] + sd, q[2] + sd, q[2] - sd, q[3] - sd); s.quad(k, q[1] + sd, q[0] + sd, q[0] - sd, q[1] - sd)
            for i in range(n): p = a + d * ((i + .5) / n); s.box(k, p[0], p[1], p[2], .2, h - .15, .2, ry)
    # ------------------------------------------------ the light
    def light(s, P, N, tag):
        inn = isinstance(tag, str) and tag.startswith('in:'); C = np.tile(np.array(s.amb_in if inn else s.amb, np.float32), (len(P), 1)) * (1 + .35 * N[:, 1:2]); LA = [l for l in s.L if l[8] == (tag if inn else None)]
        for i in range(0, len(P), 6000):                                        # by pieces: a lamp far from a piece is skipped
            p, n = P[i:i + 6000], N[i:i + 6000]; lo, hi = p.min(0), p.max(0); c = C[i:i + 6000]
            for x, y, z, r, g, b, I, R, _ in LA:
                q = np.array([x, y, z]); far = np.linalg.norm(np.maximum(np.maximum(lo - q, q - hi), 0))
                if far > R: continue
                d = q - p; l = np.linalg.norm(d, axis=1) + 1e-6; w = np.clip(1 - (l / R) ** 2, 0, 1) ** 2 / (1 + (l / (R * .28)) ** 2); c += (w * np.clip((n * d).sum(1) / l * .75 + .25, 0, 1) * I)[:, None] * np.array([r, g, b])
        if s.ao and not inn: C *= s.ao(P, N)[:, None]
        return C
    def write(s, path, box, name, solid=lambda k: True):
        """`box` = ((x0, y0, z0), (x1, y1, z1)): two specks keep the model's middle and height, so the game never moves or resizes it. A sheet's part named ..._moss is
        never solid (three-renderer.js THE GIANT WOOD)"""
        J = {'asset': {'version': '2.0', 'generator': 'Entropy Wars bake-cave-kit.py'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'accessors': [], 'bufferViews': [], 'buffers': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9728, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}; b = bytearray(); tot = 0; order = np.argsort
        def view(d, tg=None):
            while len(b) % 4: b.append(0)
            v = {'buffer': 0, 'byteOffset': len(b), 'byteLength': len(d)}; b.extend(d); v.update({'target': tg} if tg else {}); J['bufferViews'].append(v); return len(J['bufferViews']) - 1
        groups, mats = {}, {}
        for (k, tag), parts in s.q.items(): groups.setdefault((s.M[k][0], solid(k)), []).append((k, tag, parts))
        for gi, ((sh, sol), G) in enumerate(sorted(groups.items(), key=lambda q: str(q[0]))):
            P, N, U, C = [], [], [], []
            for k, tag, parts in G:
                lit = [q for q in parts if q[3] is None]; em = [q for q in parts if q[3] is not None]
                if lit:
                    p, n, u = (np.concatenate([q[i] for q in lit]).astype(np.float32) for i in range(3)); c = 1 - np.exp(-s.gain * np.maximum(s.light(p, n, tag) * np.array(s.M[k][2]), 0)); P.append(p); N.append(n); U.append(u); C.append(c)
                for q in em: P.append(q[0]); N.append(q[1]); U.append(q[2]); C.append(np.clip(q[3], 0, 1))
            P, N, U, C = (np.concatenate(q).astype(np.float32) for q in (P, N, U, C)); C = np.round(np.clip(C, 0, 1) * 255).astype(np.uint8)
            if gi == 0: a, z = np.array(box[0], np.float32), np.array(box[1], np.float32); P = np.concatenate([P, [a, a, a, z, z, z]]).astype(np.float32); N = np.concatenate([N, [[0, 1, 0]] * 6]).astype(np.float32); U = np.concatenate([U, [[0, 0]] * 6]).astype(np.float32); C = np.concatenate([C, [[0, 0, 0]] * 6]).astype(np.uint8)
            key = np.concatenate([np.round(P * 500), np.round(U * 2000), C], 1).astype(np.int64); key = np.ascontiguousarray(key).view([('', key.dtype)] * key.shape[1]).ravel(); _, first, inv = np.unique(key, return_index=True, return_inverse=True); i = inv.reshape(-1); p, n, u, c = P[first], N[first], U[first], C[first]; tot += len(i) // 3
            if sh not in mats:
                J['images'].append({'bufferView': view(sheet(sh) if sh else png(Image.new('RGB', (8, 8), (255, 255, 255)))), 'mimeType': 'image/png', 'name': sh or 'white'}); J['textures'].append({'sampler': 0, 'source': len(J['images']) - 1}); J['materials'].append({'name': 'ewbaked_%s_%s' % (name, (sh or 'glow').lower()), 'doubleSided': False, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(J['textures']) - 1}, 'metallicFactor': 0}, **({'alphaMode': 'MASK', 'alphaCutoff': .5} if (sh or '').startswith('cvd_') else {})}); mats[sh] = len(J['materials']) - 1
            at = {}
            for nm, arr, ct, ty in (('POSITION', p, 5126, 'VEC3'), ('NORMAL', n, 5126, 'VEC3'), ('TEXCOORD_0', u, 5126, 'VEC2'), ('COLOR_0', np.concatenate([c, np.full((len(c), 1), 255, np.uint8)], 1), 5121, 'VEC4')):
                d = {'bufferView': view(arr.tobytes(), 34962), 'componentType': ct, 'count': len(arr), 'type': ty}
                if nm == 'COLOR_0': d['normalized'] = True
                if nm == 'POSITION': d.update(min=p.min(0).tolist(), max=p.max(0).tolist())
                J['accessors'].append(d); at[nm] = len(J['accessors']) - 1
            i = i.astype(np.uint16 if len(p) < 65536 else np.uint32); J['accessors'].append({'bufferView': view(i.tobytes(), 34963), 'componentType': 5123 if i.dtype == np.uint16 else 5125, 'count': len(i), 'type': 'SCALAR'})
            nn = '%s_%s%s' % (name, (sh or 'glow').lower(), '' if sol else '_moss'); J['meshes'].append({'name': nn, 'primitives': [{'attributes': at, 'indices': len(J['accessors']) - 1, 'material': mats[sh]}]}); J['nodes'].append({'mesh': len(J['meshes']) - 1, 'name': nn}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
        while len(b) % 4: b.append(0)
        J['buffers'] = [{'byteLength': len(b)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
        print('%-24s %7d triangles, %d draws, %5d KB' % (os.path.basename(path), tot, len(J['meshes']), os.path.getsize(path) // 1024), flush=True)

def png(im): b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()

# ---------------------------------------------------------------- the dug rock
def depth_in(mask, C, x0, z0, gx, gz, soft=1.2, through=False):
    """how far inside the open squares each column (gx, gz) lies, metres (less than nothing outside), corners softened; `through` = a square on the room's edge runs on out of it (a tunnel's mouth)"""
    m = 8; pad = 6; f = np.pad(np.kron(mask, np.ones((m, m), bool)), pad * m // 2, constant_values=False) if not through else np.pad(np.kron(mask, np.ones((m, m), bool)), pad * m // 2, mode='edge'); q = C / m; d = nd.distance_transform_edt(f) * q - nd.distance_transform_edt(~f) * q; d = nd.gaussian_filter(d.astype(np.float32), soft / q)
    zz, xx = np.meshgrid((gz - z0) / q + pad * m // 2 - .5, (gx - x0) / q + pad * m // 2 - .5, indexing='ij'); return nd.map_coordinates(d, [zz, xx], order=1, mode='nearest')
def field(V, C, x0, z0, gx, gz, soft=0.):
    """a value a square, read smoothly between their middles"""
    V = nd.gaussian_filter(V.astype(np.float32), soft) if soft else V.astype(np.float32); zz, xx = np.meshgrid((gz - z0) / C - .5, (gx - x0) / C - .5, indexing='ij'); return nd.map_coordinates(V, [zz, xx], order=1, mode='nearest')
def fill_out(V, mask):
    """each closed square takes its nearest open square's value"""
    i = nd.distance_transform_edt(~mask, return_distances=False, return_indices=True); return V[tuple(i)]
def skin(f, S, x0, y0, z0, blur=.6):
    """the skin of a hollow (f > 0 = air), turned to face the air: points, normals, triangles"""
    f = nd.gaussian_filter(f, blur); f[0] = f[-1] = -1; f[:, 0] = f[:, -1] = -1; f[:, :, 0] = f[:, :, -1] = -1; p, t, _, _ = measure.marching_cubes(f, 0, allow_degenerate=False)
    P = np.stack([x0 + p[:, 2] * S, y0 + p[:, 0] * S, z0 + p[:, 1] * S], 1); g = np.stack([nd.map_coordinates(q, p.T, order=1) for q in np.gradient(nd.gaussian_filter(f, .8))], 1); n = np.stack([g[:, 2], g[:, 0], g[:, 1]], 1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    a, b, c = (P[t[:, k]] for k in range(3)); fl = (np.cross(b - a, c - a) * n[t].mean(1)).sum(1) < 0; t[fl] = t[fl][:, ::-1]; return P, n, t
