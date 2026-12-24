#!/usr/bin/env python3
"""bake-bug-hive.py — THE HIVE'S OUTSIDE on the giant tree (2026-12-24, step 5 of the Bug Colony; notes: areas-complexes.md "THE GIANT TREE, THE HIVE").

  python3 bake-bug-hive.py <tree_rt_4.glb (the pack oak, for the bark's grain)> <out dir>   -> bug_hive.glb

The three halls of the inside (docs/areas/bugs/nest-plan.js HIVE) as one hanging hive on the tree's east side, in the tree's own frame (outside height = inside
height - 42), so the model stands with the tree: x 0, z 0, turned with it. One solid, its skin drawn on a grid (marching cubes: scikit-image + scipy):
  THE PAPER   : shingled layers of wax paper, each layer flaring over the one under it
  THE WINDOWS : places where the paper is torn and the comb shows; round doors lit from inside; honey runs out of some
  THE LOOKOUT : the way out of the queen's court and a bough with a flat moss top, y 31.5, on the battle squares x 70..87.5, z -3.5..7 (bake-bug-colony.js
                `bugs:lookout` is the floor one walks on)"""
import sys, os, math, random, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('nest', os.path.join(HERE, 'bake-bug-nest.py')); nest = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(nest)
gt, bt, V = nest.gt, nest.bt, nest.V
S = .8; X0, Y0, Z0 = 8.0, 8.0, -44.0; NX, NY, NZ = int(90 / S), int(56 / S), int(72 / S); LOOK = 31.5
BLOB = [((32, 34, 1), (16, 12.5, 14.5)), ((58.5, 38.5, 3), (14.6, 18.5, 15.5)), ((57, 41, -20), (14, 14.5, 13.5))]                       # guard, queen, honey
WIN = [(1, 35, 12, 5.2), (1, -38, 26, 4.2), (1, 100, -14, 4.6), (2, -60, 4, 5.4), (2, -130, 20, 4.4), (0, 70, 6, 4.8), (0, -80, 10, 5), (1, 20, -36, 3.6), (2, 10, -22, 4.2)]   # torn places: hall, way round, up (degrees), radius
DOOR = [(1, 62, -6, 1.7), (1, -8, 36, 1.5), (2, -25, 26, 1.7), (2, -95, -12, 1.9), (0, 105, -8, 1.7), (0, 40, 24, 1.4), (1, 76, 32, 1.6), (0, -50, -14, 1.6)]
def on(b, a, e):
    """the place on hall b's skin at that way round and up, and the way out from it"""
    c, r = BLOB[b]; a, e = math.radians(a), math.radians(e); d = V(math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)); t = 1 / math.sqrt(sum((d[k] / r[k]) ** 2 for k in range(3))); return V(*c) + d * t, d
def grid(): return np.meshgrid(Y0 + np.arange(NY) * S, Z0 + np.arange(NZ) * S, X0 + np.arange(NX) * S, indexing='ij')
def ball(y, z, x, p, r): return np.sqrt((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) - r
def solid():
    """negative inside"""
    y, z, x = grid(); f = np.full(y.shape, 9., np.float32); rng = np.random.default_rng(5); lump = nd.zoom(rng.random((9, 11, 13)), [a / b for a, b in zip(y.shape, (9, 11, 13))], order=2)[:NY, :NZ, :NX] - .5
    for c, r in BLOB:
        q = np.sqrt(((x - c[0]) / r[0]) ** 2 + ((y - c[1]) / (r[1] * np.where(y < c[1], 1.08, 1))) ** 2 + ((z - c[2]) / r[2]) ** 2); d = (q - 1) * min(r); k = 5.; h = np.clip(.5 + .5 * (f - d) / k, 0, 1); f = f * (1 - h) + d * h - k * h * (1 - h)
    # the paper's layers: 3.1 m high, each flares out at its foot; their line wanders round the hive
    an = np.arctan2(z - 3, x - 50); w = (y + 1.5 * np.sin(an * 2 + 1) + .9 * np.sin(an * 5 + x * .12) + lump * 3) / 3.1; fr = w - np.floor(w); f = f + lump * 2.2 - .85 * (1 - fr) ** 1.5
    for b, a, e, r in WIN: p, d = on(b, a, e); f = np.maximum(f, -ball(y, z, x, p + d * r * .62, r))
    for b, a, e, r in DOOR: p, d = on(b, a, e); f = np.minimum(f, ball(y, z, x, p - d * .5, r + .9)); f = np.maximum(f, -ball(y, z, x, p + d * 1.0, r + .35)); f = np.maximum(f, -ball(y, z, x, p - d * .5, r))
    # the way out: an arch on the lookout's squares, a lip of wax round it
    ar = lambda gw: np.maximum(np.abs(z - 3.5), 0) - gw; arch = lambda gw, h: np.where(y < LOOK + h, np.maximum(np.abs(z - 3.5) - gw, LOOK - y), np.sqrt((z - 3.5) ** 2 + (y - LOOK - h) ** 2) - gw)
    f = np.minimum(f, np.maximum(arch(4.7, 3.2), np.maximum(65 - x, x - 73.4))); f = np.maximum(f, -np.maximum(arch(3.3, 3.2), 67.2 - x))
    return f
def bough():
    """the lookout: a bough under the hive, spread flat at its end"""
    y, z, x = grid(); f = np.full(y.shape, 9., np.float32); P = [((12, 14, 2), 4.6), ((30, 20.5, 5), 3.9), ((50, 25, 5), 3.4), ((68, 28.2, 2.6), 3.0), ((80, 29, 1.8), 2.4), ((93, 30.6, 1), .7)]
    for (a, ra), (b, rb) in zip(P[:-1], P[1:]):
        a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d * d).sum(), 0, 1); f = np.minimum(f, np.sqrt((x - a[0] - d[0] * t) ** 2 + (y - a[1] - d[1] * t) ** 2 + (z - a[2] - d[2] * t) ** 2) - (ra + (rb - ra) * t))
    ex = np.maximum(np.maximum(68.5 - x, x - 86.8), 0); ez = np.maximum(np.abs(z - 1.75) - 4.6, 0); r = np.sqrt(ex ** 2 + ez ** 2) - 1.5 + .35 * np.sin(x * .9 + z) ; d = np.maximum(r, np.maximum(y - LOOK + .02, LOOK - 1.3 - np.clip(-r, 0, 5) * .5 - y)); k = 1.6; h = np.clip(.5 + .5 * (f - d) / k, 0, 1); f = f * (1 - h) + d * h - k * h * (1 - h)
    return np.maximum(f, y - LOOK + .02)
def skin(f):
    f = np.pad(-f, 1, constant_values=-3.).astype(np.float32); p, t, n, _ = measure.marching_cubes(np.clip(f, -3, 3), 0, allow_degenerate=False); g = np.stack([nd.map_coordinates(q, p.T, order=1) for q in np.gradient(nd.gaussian_filter(f, .7))], 1)
    P = np.stack([X0 + (p[:, 2] - 1) * S, Y0 + (p[:, 0] - 1) * S, Z0 + (p[:, 1] - 1) * S], 1); N = -np.stack([g[:, 2], g[:, 0], g[:, 1]], 1); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    a, b, c = (P[t[:, k]] for k in range(3)); flip = (np.cross(b - a, c - a) * N[t].mean(1)).sum(1) < 0; t[flip] = t[flip][:, ::-1]; return P.astype(np.float32), N.astype(np.float32), t
def unroll(P, N, T, tw, th, box=False):
    """the sheet round each hall (whole repeats), its height up the wall; flat from above and below"""
    c = P[T].mean(1); C = np.array([b[0] for b in BLOB], float); R = np.array([b[1] for b in BLOB], float); w = np.stack([(((c - C[k]) / R[k]) ** 2).sum(1) for k in range(3)], 1).argmin(1); p = P[T]; o = C[w][:, None]; r = R[w][:, 0][:, None]; n = np.round(2 * math.pi * r / tw)
    a = np.arctan2(p[:, :, 2] - o[:, :, 2], p[:, :, 0] - o[:, :, 0]); a0 = np.arctan2(c[:, 2] - o[:, 0, 2], c[:, 0] - o[:, 0, 0])[:, None]; a = a0 + (a - a0 + math.pi) % (2 * math.pi) - math.pi; u = a / (2 * math.pi) * n; v = -p[:, :, 1] / th; fl = np.abs(N[T].mean(1)[:, 1]) > .82
    if box: ax = np.argmax(np.abs(N[T].mean(1)), 1)[:, None]; u = np.where(ax == 0, p[:, :, 2], p[:, :, 0]) / tw; v = np.where(ax == 1, p[:, :, 2], -p[:, :, 1]) / th
    else: u = np.where(fl[:, None], p[:, :, 0] / tw, u); v = np.where(fl[:, None], p[:, :, 2] / th, v)
    key = np.stack([T.reshape(-1), np.round(u * 256).astype(np.int64).reshape(-1), np.round(v * 256).astype(np.int64).reshape(-1)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); M = bt.Mesh(); vi = T.reshape(-1)[first]
    M.p = P[vi].tolist(); M.n = N[vi].tolist(); M.uv = np.stack([u.reshape(-1)[first], v.reshape(-1)[first]], 1).tolist(); M.i = inv.reshape(-1).tolist(); return M
def paper(S2=512):
    """wax paper: thin wandering bands of tan, straw and burnt brown, a dark line under each layer"""
    rg = np.random.default_rng(7); nz = gt.noise; y, x = np.mgrid[0:S2, 0:S2] / S2; w = y + (nz(rg, S2, 4, 3) - .5) * .10 + (nz(rg, S2, 12, 6) - .5) * .03; band = w * 26; i = np.floor(band).astype(int) % 26; fr = band - np.floor(band); tone = np.random.default_rng(3).random(26)[i]
    C = np.array([[226, 170, 88], [196, 132, 56], [160, 98, 40], [238, 196, 122], [128, 74, 30]], float); a = C[(tone * 5).astype(int)]; k = (.74 + .34 * fr) * (.82 + .34 * nz(rg, S2, 90, 14)) * (1 - .4 * (fr < .12)); a = a * k[..., None]; return Image.fromarray(np.clip(np.round(a / 6) * 6, 0, 255).astype(np.uint8))
def moss_sheet(S2=256):
    rg = np.random.default_rng(9); n = gt.noise(rg, S2, 7, 7) * .5 + gt.noise(rg, S2, 60, 60) * .5; a = np.array([92, 122, 44.])[None, None] * (.55 + .8 * n)[..., None]; return Image.fromarray(np.clip(np.round(a / 6) * 6, 0, 255).astype(np.uint8))
def main(src, out):
    os.makedirs(out, exist_ok=True); pk = bt.read_glb(src)[0][1]; P, N, T = skin(solid()); c = P[T].mean(1); torn = np.zeros(len(T), bool)
    for b, a, e, r in WIN: p, d = on(b, a, e); torn |= np.linalg.norm(c - (p + d * r * .62), axis=1) < r + .3
    hall = (np.abs(c[:, 2] - 3.5) < 3.7) & (c[:, 1] > LOOK - .5) & (c[:, 1] < LOOK + 7.4) & (c[:, 0] > 66.5) & (c[:, 0] < 73.0) & (N[T].mean(1)[:, 0] < .5); torn |= hall; hid = np.hypot(c[:, 0], c[:, 2]) < 12
    parts = [('bug_hive_paper', unroll(P, N, T[~torn & ~hid], 10, 9), 'bug_hive_paper', gt.png(paper()), False, False), ('bug_hive_comb', unroll(P, N, T[torn], 6.4, 6.4 * .866), 'ewglow_ffa030_30', gt.png(nest.comb()), False, False)]
    P2, N2, T2 = skin(bough()); n2 = N2[T2].mean(1); top = (n2[:, 1] > .8) & (P2[T2][:, :, 1].min(1) > LOOK - .8); parts.append(('bug_hive_bough', unroll(P2, N2, T2[~top], 7, 7, True), 'bug_hive_bark', gt.png(gt.bark(pk)), False, False)); parts.append(('bug_hive_moss', unroll(P2, N2, T2[top], 5, 5, True), 'bug_hive_moss', gt.png(moss_sheet()), False, False))
    G, H = bt.Mesh(), bt.Mesh(); rnd = random.Random(4)
    for k, (b, a, e, r) in enumerate(DOOR):                                                                                     # the light in each round door, honey out of every other
        p, d = on(b, a, e); s = gt.unit(np.cross(V(0, 1, 0), d)); u = np.cross(d, s); m = p - d * 1.3; ring = [tuple(m + (s * math.cos(6.283 * i / 12) + u * math.sin(6.283 * i / 12)) * r * .98) for i in range(12)]
        G.add([tuple(m)] + ring, [tuple(d)] * 13, [(.5, .5)] + [(.5 + .5 * math.cos(6.283 * i / 12), .5 + .5 * math.sin(6.283 * i / 12)) for i in range(12)], [(0, 1 + i, 1 + (i + 1) % 12) for i in range(12)])
        if k % 2 == 0:
            for q in range(3): L = rnd.uniform(2.5, 6.5); o = p + s * (q - 1) * r * .5 + d * .9 - V(0, r * .72, 0); gt.tube(H, [o - d * .8 + V(0, .3, 0), o + d * .15, o - V(0, L * .5, 0) + d * .2, o - V(0, L * .85, 0) + d * .1, o - V(0, L, 0)], [.42, .34, .2, .3, .04], 7, 3.)
    y0, x = LOOK - .1, 67.6; D0 = bt.Mesh(); D0.add([(x, y0, 0), (x, y0, 7), (x, y0 + 7, 7), (x, y0 + 7, 0)], [(1, 0, 0)] * 4, [(.1, .95), (.9, .95), (.9, .1), (.1, .1)], [(0, 2, 1), (0, 3, 2)])                                        # the way in, lit
    for k in range(13): b = rnd.choice((0, 1, 1, 2)); p, d = on(b, rnd.uniform(0, 360), rnd.uniform(-64, -42)); L = rnd.uniform(2, 5.5); gt.tube(H, [p + V(0, 1.2, 0), p - V(0, .4, 0), p - V(0, L * .6, 0), p - V(0, L * .88, 0), p - V(0, L, 0)], [.8, .5, .2, .32, .04], 7, 3.)
    y = np.linspace(0, 1, 64)[:, None, None]; g = np.broadcast_to(np.array([255, 150, 24.]) * (.62 + .5 * y), (64, 64, 3)); parts.append(('bug_hive_way_moss', D0, 'ewglow_ffa030_101', gt.png(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))), False, True))
    parts.append(('bug_hive_light_moss', G, 'ewglow_ffb040_100', gt.png(nest.honey()), False, True)); parts.append(('bug_hive_honey_moss', H, 'ewglow_ff9010_35', gt.png(nest.waxsheet()), False, False))
    B = bt.Mesh(); B.add([(-105, 0, -105), (105, 60, 105), (105, 60, 105)], [(0, 1, 0)] * 3, [(0, 0)] * 3, [(0, 1, 2)]); parts.append(('bug_hive_box_moss', B, 'bug_hive_bark2', gt.png(Image.new('RGB', (4, 4), (90, 60, 40))), False, False))   # THE BOX: nothing drawn; it keeps the trunk's middle in the model's middle, y 0 at its foot
    for n, M, *_ in parts: print(n, len(M.i) // 3)
    gt.write(os.path.join(out, 'bug_hive.glb'), 'bug_hive', parts)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
