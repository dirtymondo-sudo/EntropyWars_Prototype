#!/usr/bin/env python3
"""bake-hyperbolea-land.py: HYPERBOLEA'S CLIFFS (2026-12-24, the rebuild). Run after `node bake-hyperbolea.js`, which writes docs/areas/hyperbolea/land.json (every square's kind + height).
   python3 -I bake-hyperbolea-land.py <dir with the pack pictures red.png pale.png> <out.glb>
Cuts the cliffs round every rock square and under every ledge: STRATA (rounded, stepped layers of the desert pack's own sandstone, red on the steppe and round the city,
pale on the giant's ground, mossy stone in the jungle) and BASALT (six-sided columns) on the Skull Crag. The rock stays inside the squares the plan closes; under a ledge it
stands out under 0.4 m. Metres, +X east, +Z south, y up, the room's own middle at 0, 0. Needs numpy, scipy, scikit-image, shapely, mapbox_earcut, Pillow."""
import sys, json, struct, io, os, urllib.request
import numpy as np, shapely, mapbox_earcut
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from scipy import ndimage as nd
from skimage import measure
from PIL import Image
TEX, OUT = sys.argv[1], sys.argv[2]
G = json.load(open(sys.argv[sys.argv.index('--land') + 1] if '--land' in sys.argv else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'docs/areas/hyperbolea/land.json')))   # --land <file> = another room's squares (docs/areas/pvp/hyperbolea.js writes hyperbolea-land.json)
W, H, C, LV, X0, Z0 = (G[k] for k in ('W', 'H', 'C', 'LV', 'x0', 'z0')); KIND = np.array([list(r) for r in G['kind']]); DIST = np.array([list(r) for r in G['dist']]); HT = np.array(G['h'], np.float32)
M = 14; q = C / M; PAD = 2
up = lambda a: np.kron(a, np.ones((M, M), a.dtype))
pad = lambda a, m='edge': np.pad(a, PAD, mode=m)
K, D, T = pad(KIND), pad(DIST), pad(HT); ny, nx = K.shape[0] * M, K.shape[1] * M
rock = up((K == 'r').astype(np.uint8)) > 0; openm = up(np.isin(K, ['o', 'p', 'w']).astype(np.uint8)) > 0; ramp = up((K == 'p').astype(np.uint8)) > 0; top = up(T)
gx = X0 - PAD * C + (np.arange(nx) + .5) * q; gz = Z0 - PAD * C + (np.arange(ny) + .5) * q; XX, ZZ = np.meshgrid(gx, gz)
for bx0, bz0, bx1, bz1, bh in G.get('flat', []): top = np.where((XX > bx0) & (XX < bx1) & (ZZ > bz0) & (ZZ < bz1), bh, top).astype(np.float32)   # `flat` + `rounds` (optional): a round pit or mound in place of its stepped squares
for bx, bz, br, bh in G.get('rounds', []): top = np.where(np.hypot(XX - bx, ZZ - bz) < br, bh, top).astype(np.float32)
def noise(s, seed, y=0.):
    r = np.random.default_rng(seed); a = np.zeros_like(XX)
    for k in range(7):
        t = r.uniform(0, 6.28); f = 1.7 ** (k / 1.6); a += np.sin((XX * np.cos(t) + ZZ * np.sin(t)) / s * f * 3 + r.uniform(0, 6.28) + y * r.uniform(-.25, .25)) / f
    return a / 2.4
sd = lambda m: (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) * q
dr = nd.gaussian_filter(sd(rock).astype(np.float32), .95 / q)                                   # how far inside the rock, corners rounded
nr = nd.distance_transform_edt(~openm | ramp * 0 > 0, return_distances=False, return_indices=True); foot = nd.gaussian_filter(top[tuple(nr)], 1.0 / q)   # the ground it stands by
topR = np.where(rock, top, -99); ir = nd.distance_transform_edt(~rock, return_distances=False, return_indices=True); topS = nd.gaussian_filter(top[tuple(ir)], .5 / q)
topS = np.round((topS + noise(7, 3) * .35) / .875) * .875                                       # a table's top is flat, its steps whole layers
DD = up(np.vectorize(ord)(D)); 
for ax in range(12):                                                                             # the foot of a ledge wears the rock of the ground above it
    u, v = int(round(.75 / q * np.sin(ax * np.pi / 6))), int(round(.75 / q * np.cos(ax * np.pi / 6))); t2, d2, o2 = (np.roll(np.roll(b, u, 0), v, 1) for b in (top, DD0 if ax else DD, openm)); DD0 = DD.copy() if not ax else DD0; DD = np.where(openm & o2 & (t2 > top + .9), d2, DD)
isR = DD == ord('R'); isG = DD == ord('G'); isJ = DD == ord('J')
buf = {}                                                                                         # material -> [P, N, U, C] lists of triangles
def put(m, P, N, U, col): b = buf.setdefault(m, [[], [], [], []]); [l.append(np.asarray(a, np.float32)) for l, a in zip(b, (P, N, U, col))]
PROF = [0, .28, .12, .5, .42, .8, .66, 1.05, .9, 1.3, 1.15, 1.6]; BAND = {'red': [(1.0, .86, .8), (1.12, 1.0, .92), (.82, .66, .62), (1.05, .9, .82), (.92, .74, .68)], 'pale': [(1, 1, 1), (1.08, 1.06, 1.02), (.9, .86, .82)], 'moss': [(.9, 1, .85), (.75, .85, .7), (1, 1.05, .9)]}
TS = {'red': 4.2, 'pale': 13.0, 'moss': 3.5}; TV = {'red': 4.2, 'pale': 1.9, 'moss': 3.5}
def polys(f):
    """the region f > 0 as smooth polygons, metres"""
    g = np.pad(f, 1, constant_values=-1.); cs = measure.find_contours(g, 0); rings = []
    for c in cs:
        if len(c) < 8: continue
        c = measure.approximate_polygon(c, .55); p = np.stack([gx[0] + (c[:, 1] - 1) * q, gz[0] + (c[:, 0] - 1) * q], 1)
        if len(p) >= 4: rings.append(Polygon(p))
    rings = [r if r.is_valid else r.buffer(0) for r in rings]; out = None
    for r in sorted(rings, key=lambda r: -r.area): out = r if out is None else out.symmetric_difference(r)
    return out if out is not None else Polygon()
def flat(m, geo, y, tint, down=False):
    for g in (geo.geoms if hasattr(geo, 'geoms') else [geo]):
        if g.geom_type != 'Polygon' or g.area < .05: continue
        rs = [np.array(g.exterior.coords)[:-1]] + [np.array(i.coords)[:-1] for i in g.interiors]; v = np.concatenate(rs); e = np.cumsum([len(r) for r in rs]).astype(np.uint32); t = mapbox_earcut.triangulate_float64(v, e).reshape(-1, 3)
        if not len(t): continue
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; cr = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); fl = (cr > 0) != down; t[fl] = t[fl][:, ::-1]
        p = v[t.reshape(-1)]; P = np.stack([p[:, 0], np.full(len(p), y), p[:, 1]], 1); put(m, P, np.tile([0, -1 if down else 1, 0], (len(P), 1)), p / [TS[m], TV[m] * 2.2], np.tile(tint, (len(P), 1)))
def at(a, x, z): return a[np.clip(((z - gz[0]) / q).round().astype(int), 0, ny - 1), np.clip(((x - gx[0]) / q).round().astype(int), 0, nx - 1)]
def walls(m, geo, y0, y1, tint):
    for g in (geo.geoms if hasattr(geo, 'geoms') else [geo]):
        if g.geom_type != 'Polygon': continue
        for ring, sgn in [(g.exterior, 1)] + [(i, -1) for i in g.interiors]:
            p = np.array(ring.coords); area = np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1])
            if (area > 0) != (sgn > 0): p = p[::-1]                                              # outside on the walker's right hand
            d = np.diff(p, axis=0); L = np.hypot(*d.T); d = d / L[:, None]; n = np.stack([d[:, 1], -d[:, 0]], 1); s = np.concatenate([[0], np.cumsum(L)]); k = len(L)
            vn = np.zeros((k + 1, 2)); pv = np.roll(n, 1, 0); vn[:k] = n + pv; vn[k] = vn[0]; vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-6
            sharp = (n * pv).sum(1) < .55; mid = (p[:-1] + p[1:]) / 2; o = mid + n * .5; keep = at(gtop, o[:, 0], o[:, 1]) < y1 - .02; keep &= (np.abs(mid[:, 0]) < W * C / 2 + 5) & (np.abs(mid[:, 1]) < H * C / 2 + 5)
            for i in np.nonzero(keep)[0]:
                j = i + 1; na = n[i] if sharp[i] else vn[i]; nb = n[i] if sharp[j % k] else vn[j]; a, b = p[i], p[j]; u0, u1 = s[i] / TS[m], s[j] / TS[m]; v0, v1 = -y0 / TV[m], -y1 / TV[m]
                fa = float(at(gtop, np.array([a[0] + n[i][0] * .6]), np.array([a[1] + n[i][1] * .6]))[0]); lo = .62 + .38 * min(1, max(0, (y0 - fa) / 2.5)); hi = .62 + .38 * min(1, max(0, (y1 - fa) / 2.5)); c0, c1 = np.array(tint) * lo * .9, np.array(tint) * hi
                A, B_, C_, D_ = (a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1]); NA, NB = (na[0], .15, na[1]), (nb[0], .15, nb[1])
                put(m, [A, D_, C_, A, C_, B_], [NA, NA, NB, NA, NB, NB], [(u0, v0), (u0, v1), (u1, v1), (u0, v0), (u1, v1), (u1, v0)], [c0, c1, c1, c0, c1, c0])
gtop = np.where(rock, -99, top)                                                                 # the walked ground's height, for hiding what is under it
gtop = np.where(rock, foot, gtop)
STEP = .875; lo = float(HT[KIND != 'r'].min()) - .1; zs = np.arange(np.floor(lo / STEP) * STEP, float(np.nanmax(HT)) + STEP, STEP)
mats = {'red': ~isG & ~isJ & ~isR, 'pale': isG, 'moss': isJ}
# the ledges: open ground whose edge drops; its rock stands out a hand under the line
odist = {}
prev = {m: None for m in mats}; prevz = None
for k, z in enumerate(zs):
    h = np.clip(((z - foot) / STEP).round().astype(int), 0, len(PROF) - 1); ins = np.array(PROF)[h] + noise(4.5, 11, z) * .38 + noise(1.6, 12, z * 3) * .1
    f = np.minimum(dr - .12 - ins, (topS - z - STEP * .5) * 2)
    om = openm & (top >= z + STEP - .3); fo = sd(om) + .16 + np.maximum(0, noise(2.2, 21, z * 2)) * .3; near = nd.binary_dilation(openm & (top < z + .3), iterations=int(1.2 / q))
    fo = np.where(nd.binary_dilation(ramp & ~om, iterations=max(1, int(.5 / q))), np.minimum(fo, -.05), fo)             # never across a stair's or ramp's own slope; its flank wears the rock
    F = np.maximum(f, fo)
    for m, mk in mats.items():
        msk = nd.distance_transform_edt(mk) * q - nd.distance_transform_edt(~mk) * q
        P = polys(np.minimum(F, msk + .02)); tint = np.array(BAND[m][k % len(BAND[m])])
        walls(m, P, z, z + STEP, tint)
        openT = getattr(flat, 'o', None)
        if prev[m] is not None and not prev[m].is_empty:
            cap = prev[m].difference(P.buffer(.02)); at_ = polys(sd(openm & (np.abs(top - z) < .5)) + .02); flat(m, cap.difference(at_), z - .015, np.array(tint) * .95)
            und = P.difference(prev[m].buffer(.05)); flat(m, und, z, np.array(tint) * .4, down=True)
        prev[m] = P
print('strata', {m: sum(len(a) for a in b[0]) // 3 for m, b in buf.items()}, flush=True)
# ── BASALT on the crag: six-sided columns, broken shorter toward the edge
rng = np.random.default_rng(7); R = .92; dx, dz = R * 1.5, R * np.sqrt(3); n = 0; TS['basalt'] = 3.2
sdo = {}
lev = np.unique(np.round(HT[(KIND != 'r')], 2))
for i in range(int((gx[-1] - gx[0]) / dx)):
    for j in range(int((gz[-1] - gz[0]) / dz)):
        x = gx[0] + i * dx; z = gz[0] + (j + (i % 2) * .5) * dz; iy, ix = int(round((z - gz[0]) / q)), int(round((x - gx[0]) / q))
        if not (0 <= iy < ny and 0 <= ix < nx) or not isR[iy, ix]: continue
        w = int(1.4 / q) + 1; win = slice(max(0, iy - w), iy + w + 1), slice(max(0, ix - w), ix + w + 1)
        if rock[iy, ix]:
            d = dr[iy, ix]
            if d < .62 or d > 8: continue
            ft = foot[iy, ix]; tp = top[iy, ix]; t = min(1, (d - .4) / 2.6); y1 = ft + (tp - ft) * (.35 + .65 * t) + rng.uniform(-.9, .7) + (rng.uniform(1, 3.2) if rng.random() < .07 else 0); y1 = max(y1, ft + 1.0); y0 = float(gtop[win].min()) - .4; r = R * .985
        elif openm[iy, ix] and not ramp[iy, ix]:
            near = top[win]; om = openm[win]; hi = near[om].max()
            if hi - top[iy, ix] < .9 or ramp[iy, ix]: continue
            hy, hx = np.nonzero((near > hi - .2) & om); oy, ox = iy - win[0].start, ix - win[1].start; e = np.hypot(hy - oy, hx - ox); b_ = int(e.argmin()); c = e[b_] * q
            if c > 1.35: continue
            pull = max(0, c - .45) / max(c, 1e-3); x += (hx[b_] - ox) * q * pull; z += (hy[b_] - oy) * q * pull                 # the column leans up against the ledge it carries
            y1 = hi - rng.uniform(.03, .3) - 0; y0 = top[iy, ix] - .3; r = R * .9
        else: continue
        a = np.arange(6) * np.pi / 3 + rng.uniform(-.05, .05); p = np.stack([x + r * np.cos(a), z + r * np.sin(a)], 1); shade = rng.uniform(.75, 1.15); u = rng.uniform(0, 1); ca = np.array([.5, .46, .58]) * shade
        for s in range(6):
            A, B_ = p[s], p[(s + 1) % 6]; nn = (A + B_) / 2 - [x, z]; nn = nn / np.linalg.norm(nn); NN = (nn[0], 0, nn[1]); u0, u1 = u + s * .3, u + (s + 1) * .3; h = y1 - y0; lo_ = ca * .5
            put('basalt', [(A[0], y0, A[1]), (A[0], y1, A[1]), (B_[0], y1, B_[1]), (A[0], y0, A[1]), (B_[0], y1, B_[1]), (B_[0], y0, B_[1])], [NN] * 6, [(u0, h / 3.2), (u0, 0), (u1, 0), (u0, h / 3.2), (u1, 0), (u1, h / 3.2)], [lo_, ca, ca, lo_, ca, lo_])
        tilt = rng.uniform(-.12, .12, 2); yy = [y1 + tilt @ (v - [x, z]) * 0 for v in p]
        for s in range(1, 5): put('basalt', [(p[0][0], y1, p[0][1]), (p[s + 1][0], y1, p[s + 1][1]), (p[s][0], y1, p[s][1])], [(0, 1, 0)] * 3, [(v[0] / 3.2, v[1] / 3.2) for v in (p[0], p[s + 1], p[s])], [ca * 1.25] * 3)
        n += 1
print('columns', n)
for ax, ay, az in G.get('box', ((-113, 0, -92), (113, 52, 92))): put('red', [(ax, ay, az)] * 3, [(0, 1, 0)] * 3, [(0, 0)] * 3, [(1, 1, 1)] * 3)   # two points that fix the model's box (226 x 52 x 184), so its place never moves when the rock changes
def pic(m):
    if m in ('red', 'pale'): im = Image.open(os.path.join(TEX, m + '.png')).convert('RGB')
    else:
        nm = {'moss': 'Horror_Stone_08', 'basalt': 'Horror_Stone_07'}[m]; f = os.path.join(TEX, nm + '.png')
        if not os.path.exists(f): open(f, 'wb').write(urllib.request.urlopen(urllib.request.Request('https://cdn.entropywars.net/Assets/world/terrain/horror/' + nm + '.png', headers={'User-Agent': 'curl/8'})).read())
        im = Image.open(f).convert('RGB')
    b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()
J = {'asset': {'version': '2.0', 'generator': 'bake-hyperbolea-land.py'}, 'scene': 0, 'scenes': [{'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], 'accessors': [], 'bufferViews': []}; b = bytearray()
def view(d, tg=None):
    while len(b) % 4: b.append(0)
    J['bufferViews'].append({'buffer': 0, 'byteOffset': len(b), 'byteLength': len(d), **({'target': tg} if tg else {})}); b.extend(d); return len(J['bufferViews']) - 1
for m, (P, N, U, Cc) in buf.items():
    P, N, U, Cc = (np.concatenate(a) for a in (P, N, U, Cc)); N = N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-9)
    J['images'].append({'bufferView': view(pic(m)), 'mimeType': 'image/png', 'name': m}); J['textures'].append({'sampler': 0, 'source': len(J['images']) - 1}); J['materials'].append({'name': 'hypland_' + m, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(J['textures']) - 1}, 'metallicFactor': 0, 'roughnessFactor': 1}})
    ch = np.floor((P[::3, 0] + W * C / 2) / 84).clip(0, 2) * 10 + np.floor((P[::3, 2] + H * C / 2) / 84).clip(0, 1)
    for c in np.unique(ch):
        s = np.repeat(ch == c, 3); p, n_, u, co = P[s], N[s], U[s], np.clip(Cc[s] / 1.3 * 255, 0, 255).astype(np.uint8)
        key = np.concatenate([np.round(p * 200), np.round(n_ * 20), np.round(u * 500), co // 4], 1).astype(np.int64); _, fi, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1).astype(np.uint32); at_ = {}
        for nm, arr, ct, ty in (('POSITION', p[fi], 5126, 'VEC3'), ('NORMAL', n_[fi], 5126, 'VEC3'), ('TEXCOORD_0', u[fi], 5126, 'VEC2'), ('COLOR_0', np.concatenate([co[fi], np.full((len(fi), 1), 255, np.uint8)], 1), 5121, 'VEC4')):
            d = {'bufferView': view(arr.tobytes(), 34962), 'componentType': ct, 'count': len(arr), 'type': ty}
            if ct == 5121: d['normalized'] = True
            if nm == 'POSITION': d.update(min=arr.min(0).tolist(), max=arr.max(0).tolist())
            J['accessors'].append(d); at_[nm] = len(J['accessors']) - 1
        J['accessors'].append({'bufferView': view(I.tobytes(), 34963), 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'}); J['meshes'].append({'name': 'hypland_%s_%d' % (m, c), 'primitives': [{'attributes': at_, 'indices': len(J['accessors']) - 1, 'material': len(J['materials']) - 1}]}); J['nodes'].append({'mesh': len(J['meshes']) - 1, 'name': 'hypland_%s_%d' % (m, c)}); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
while len(b) % 4: b.append(0)
J['buffers'] = [{'byteLength': len(b)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(OUT, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
print({m: sum(len(a) for a in v[0]) // 3 for m, v in buf.items()}, len(J['meshes']), 'meshes', os.path.getsize(OUT) // 1024, 'KB')
P = np.concatenate([np.concatenate(v[0]) for v in buf.values()]); print('box', P.min(0), P.max(0))
