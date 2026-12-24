#!/usr/bin/env python3
"""bake-bug-nest.py — THE WALLS AND ROOFS inside the giant tree (2026-12-24, step 4 of the Bug Colony; notes: areas-complexes.md "THE GIANT TREE, THE INSIDE").

  python3 bake-bug-nest.py <tree_rt_4.glb (the pack oak, for the bark's grain)> <dirt_3.png (the game's own earth sheet)> <out dir>   -> bug_nest.glb

Read docs/areas/bugs/nest-cells.json (node bake-bug-nest.js --cells: which squares are open, and the floor's height at each corner). One solid of earth and
wood is dug out on a 1 m grid and its skin drawn (marching cubes, needs scikit-image + scipy), so every tunnel is round and every chamber a dome:
  THE EARTH  : tunnels and chambers follow the open squares, at least a metre inside their edge; the skin wears dirt_3, darker toward the roof
  THE TRUNK  : the hall is a fluted hollow, 34 m wide at the floor, closing 62 m up; heartwood sheet, its knot holes are lit sheets (daylight)
  THE LEDGE  : a shelf of wood winds up the hall's wall, 1.2 turns, 28 m; its top end is a landing on the EAST side (step 5 opens the hive there)
  THE ROOTS  : roots come through the roofs and run down the shaft's wall
Everything faces inward; the game makes it solid by its triangles (catalogue `woodUnder`)."""
import sys, os, io, json, math, random, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('gt', os.path.join(HERE, 'bake-giant-tree.py')); gt = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(gt)
bt = gt.bt; V = bt.V
N = json.load(open(os.path.join(HERE, 'docs/areas/bugs/nest-cells.json'))); W, H, C, X0, G = N['W'], N['H'], N['C'], N['x0'], N['G']; CH, TU, RR, HIV = N['CH'], N['TU'], N['R'], N['hive']
K = np.array(N['K'], np.float32).reshape(H + 1, W + 1); OPEN = [[c or '' for c in r] for r in N['open']]
S = 1.0; nx = int(210 / S) + 1; TOP = 112.0; ny = int((TOP + 3) / S) + 1; Y0 = -3.0                     # the grid: x, z over the room, y from under the floor to over the hall
gx = X0 + np.arange(nx) * S; gy = Y0 + np.arange(ny) * S
rng = np.random.default_rng(4)
def noise3(shape, cells, sd):
    r = np.random.default_rng(sd).random([max(2, int(round(a * S / cells)) + 2) for a in shape]).astype(np.float32); z = nd.zoom(r, [a / b for a, b in zip(shape, r.shape)], order=1); return (z - .5) * 2
def region(mask, corners):
    """one storey of the nest: for each column how deep it lies inside the open squares, and its floor"""
    fine = np.kron(mask, np.ones((14, 14), bool)); fine = np.pad(fine, 8, mode='edge' if False else 'constant'); q = C / 14            # 0.25 m
    d = nd.distance_transform_edt(fine) * q - nd.distance_transform_edt(~fine) * q; d = nd.gaussian_filter(d.astype(np.float32), 1.5 / q)   # (soft corners)
    c = [(gx - X0) / q + 8 - .5] ; zz, xx = np.meshgrid(c[0], c[0], indexing='ij'); D = nd.map_coordinates(d, [zz, xx], order=1, mode='nearest')
    fz, fx = np.meshgrid((gx - X0) / C, (gx - X0) / C, indexing='ij'); F = nd.map_coordinates(corners, [np.clip(fz, 0, H), np.clip(fx, 0, W)], order=1, mode='nearest'); return D, F
def roofs(kind):
    """the roof over the floor, and how far from the wall it reaches full height, soft from one place to the next"""
    h = np.zeros((nx, nx), np.float32); w = np.zeros((nx, nx), np.float32); r = np.zeros((nx, nx), np.float32); z, x = np.meshgrid(gx, gx, indexing='ij')
    for k, c in CH.items():
        d = np.hypot(x - c['x'], z - c['z']) - c['r']; q = 1 / (np.maximum(d, 0) ** 2 + .6) ** 1.6; h += q * c['roof']; r += q * min(c['r'] * .8, 13); w += q
    for t in TU:
        d = np.full((nx, nx), 1e9, np.float32)
        for a, b in zip(t['p'][:-1], t['p'][1:]):
            dx, dz = b[0] - a[0], b[1] - a[1]; u = np.clip(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); d = np.minimum(d, np.hypot(x - a[0] - dx * u, z - a[1] - dz * u))
        q = 1 / (np.maximum(d - t['w'] / 2, 0) ** 2 + .6) ** 1.6 * .8; h += q * t['roof']; r += q * (t['w'] / 2 - .9); w += q
    return h / w, r / w

def dig():
    """the hollow, positive inside"""
    y = gy[:, None, None]; f = np.full((ny, nx, nx), -9., np.float32); lump = noise3((ny, nx, nx), 3.2, 1) * .42 + noise3((ny, nx, nx), 1.6, 2) * .16; Hc, Rr = roofs(0)
    nest = np.array([[bool(c) and c != 'high' for c in r] for r in OPEN]); hi = np.array([[c == 'high' for c in r] for r in OPEN]); hi2 = hi.copy()
    m = X0 + (np.arange(W) + .5) * C; zz, xx = np.meshgrid(m, m, indexing='ij')
    hi2 |= (np.abs(xx) < 5.3) & (zz > 10) & (zz < 35); hi2 |= (np.abs(zz) < 5.3) & (xx < -10) & (xx > -28); hi2 |= np.array([[c == 'down' for c in r] for r in OPEN])
    for j, i in N['ends']:                                                                                   # the three ways out go on behind their light
        if abs(xx[j, i]) < 5.3: hi2[j, i] = True
        else: nest[j, i] = True
    hc = K.copy()
    for j in range(H + 1):
        for i in range(W + 1):
            if any(0 <= a < H and 0 <= b < W and hi[a][b] for a in (j - 1, j) for b in (i - 1, i)): hc[j, i] = G
            x, z = X0 + i * C, X0 + j * C
            if (abs(x) < 9 and 8 < z < 44) or (abs(z) < 9 and -29 < x < -8): hc[j, i] = G
    zg, xg = np.meshgrid(gx, gx, indexing='ij'); gateroof = np.where((np.abs(xg) < 9) & (zg > 12), 9.6, 7.4)
    for mask, cor, rf in ((nest, K, Hc), (hi2, hc, gateroof)):
        D, F = region(mask, cor); D = D + 1.35;   # (outside the open squares: it runs through the ring)
        q = np.clip(D / np.maximum(Rr if rf is Hc else 4.6, 1), 0, 1); arch = np.sqrt(np.clip(1 - (1 - q) ** 2.4, 0, 1)); ce = F + rf * (.30 + .70 * arch)
        a = np.minimum(D[None] + np.clip(lump * .6, -.15, .4), (ce[None] - y) * .8 + lump); a = np.minimum(a, (y - np.where((rf is not Hc) & (np.hypot(xg, zg) < 18.4), G + .06, F - 1.6)[None]) * .9); f = np.maximum(f, a)
    # THE HIVE: the three halls of comb over the earth, east of the trunk (its floor is drawn a hand over the slab and the raised ground)
    hv = np.array([[bool(c) for c in r] for r in HIV['sq']]); hv[tuple(np.array(HIV['ends']).T)] = True; hv[:, 34] |= hv[:, 35]; PL = HIV['plan']; D, F = region(hv, np.array(HIV['K'], np.float32).reshape(H + 1, W + 1)); D = D + 1.35
    hh = np.zeros((nx, nx), np.float32); hw = hh.copy()
    for k in ('guard', 'queen', 'honey'):
        d = np.hypot(xg - PL[k]['x'], zg - PL[k]['z']) - PL[k]['r']; q = 1 / (np.maximum(d, 0) ** 2 + .6) ** 1.6; hh += q * PL[k]['roof']; hw += q
    for x0, x1, z0, z1, rf in ((10, 21, -4, 7, 8.5), (47, 53, -3.5, 10.5, 9.5), (73, 80, 0, 7, 7.5), (56, 66, -13, -8, 9.5)):               # the necks between
        d = np.hypot(np.maximum(np.maximum(x0 - xg, xg - x1), 0), np.maximum(np.maximum(z0 - zg, zg - z1), 0)); q = 2.2 / (d ** 2 + .6) ** 1.6; hh += q * rf; hw += q
    hh /= hw; q = np.clip(D / np.clip(hh * .62, 3.5, 11), 0, 1); F = F + np.clip((F - nd.gaussian_filter(F, 1.6)) * 1.1, 0, .22); ce = F + hh * (.34 + .66 * np.sqrt(np.clip(1 - (1 - q) ** 2.4, 0, 1)))
    a = np.minimum(D[None] + np.clip(lump * .35, -.1, .25), (ce[None] - y) * .8 + lump * .6); a = np.minimum(a, (y - (F + .06)[None]) * .9); a[:, xg < 13.5] = -9; f = np.maximum(f, a)
    r = np.hypot(xg, zg)[None]; an = np.arctan2(zg, xg)[None]
    t = np.clip((y - G) / 62, 0, 1); hall = RR['hall'] * np.sqrt(np.clip(1 - t ** 3.2, 0, 1)) * (1 - .10 * t); tw = an + y * .012
    flute = .65 * np.sin(tw * 9) + .35 * np.sin(tw * 17 + 1.3) + .2 * np.sin(tw * 31); flute = np.minimum(flute, .55)
    h = np.minimum((hall + flute - r) * .9, (y - G - .06) * .9); f = np.maximum(f, h)
    sh = np.minimum(RR['shaft'] + .35 * np.sin(an * 7 + y * .3) + lump * .8 - r, np.minimum(y - 14, G + 1 - y)); f = np.maximum(f, sh)
    # THE GROUND'S OWN CLIFF: a rock square's edge leans 0.875 m into the open one beside it; the hollow never comes near it (else dark fins stand in the room)
    q = C / 14; c = (gx - X0) / q + 8 - .5; zz, xx = np.meshgrid(c, c, indexing='ij'); solid = np.array([[not c for c in r] for r in OPEN]) & (np.array(N['ring']) == 0); solid[tuple(np.array(N['ends']).T)] = False
    for rock, y0, y1 in ((solid, -9, 51.5), (np.array(N['hi']) > 0, -9, G - 2.4)):                                                # (and under the high way: its bank down to the chamber beside it)
        rock = nd.binary_dilation(np.pad(np.kron(rock, np.ones((14, 14), bool)), 8, constant_values=y1 > G), np.ones((3, 3), bool), 4); d = nd.distance_transform_edt(~rock) * q - nd.distance_transform_edt(rock) * q
        d = nd.map_coordinates(d, [zz, xx], order=1, mode='nearest') - .3; low = ((y > y0) & (y < y1))[:, 0, 0]; f[low] = np.minimum(f[low], d[None])
    return np.clip(f, -3, 3)

def skin(f):
    f = nd.gaussian_filter(f, .55); f[0] = f[-1] = -1; f[:, 0] = f[:, -1] = -1; f[:, :, 0] = -1; f[:, :, -1] = np.minimum(f[:, :, -1], -.2)
    p, t, n, _ = measure.marching_cubes(f, 0, allow_degenerate=False); P = np.stack([X0 + p[:, 2] * S, Y0 + p[:, 0] * S, X0 + p[:, 1] * S], 1)
    g = np.stack([nd.map_coordinates(q, p.T, order=1) for q in np.gradient(nd.gaussian_filter(f, 1.0))], 1); nn = np.stack([g[:, 2], g[:, 0], g[:, 1]], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-9   # the gradient points into the hollow
    a, b, c = (P[t[:, k]] for k in range(3)); fn = np.cross(b - a, c - a); flip = (fn * nn[t].mean(1)).sum(1) < 0; t[flip] = t[flip][:, ::-1]
    return P.astype(np.float32), nn.astype(np.float32), t

def heartwood(pack, S2=512):
    """the inside of the trunk: long upright fibres, honey brown, dark checks, old beetle galleries"""
    rg = np.random.default_rng(5); y, x = np.mgrid[0:S2, 0:S2] / S2; nz = gt.noise; w = (nz(rg, S2, 4, 3) - .5) * .06 + (nz(rg, S2, 14, 6) - .5) * .02
    fib = nz(rg, S2, 128, 5) * .5 + nz(rg, S2, 220, 9) * .3 + nz(rg, S2, 48, 4) * .2; band = .5 + .5 * np.sin((x + w) * 2 * math.pi * 7 + 3 * nz(rg, S2, 6, 3)); crack = np.abs(((x + w) * 6 + .2) % 1 - .5) * 2; crack = np.clip(crack * 9 + nz(rg, S2, 9, 7) * 1.4 - .4, 0, 1)
    v = (.30 + .56 * fib + .20 * band) * (.35 + .65 * crack); gal = np.abs(nz(rg, S2, 18, 14) - .5); v *= np.where((gal < .006) & (nz(rg, S2, 5, 5) > .52), .55, 1)
    a = np.array([98, 70, 50.])[None, None] * v[..., None] * (1.12 + .2 * (nz(rg, S2, 5, 4)[..., None] - .5)) + np.array([10, 4, 0.]); return Image.fromarray(np.clip(np.round(a / 6) * 6, 0, 255).astype(np.uint8))

def earth(dirt):
    """the game's earth sheet, four by four, its tone drifting so a long wall never shows the repeat"""
    a = np.asarray(Image.open(dirt).convert('RGB')).astype(np.float32); a = a.mean((0, 1)) + (a - a.mean((0, 1))) * .62; a = np.tile(a * np.array([1.12, .97, .84]), (4, 4, 1)); rg = np.random.default_rng(6); k = .62 + .75 * (gt.noise(rg, 512, 5, 5) * .6 + gt.noise(rg, 512, 11, 9) * .4)
    pit = np.clip((gt.noise(rg, 512, 26, 26) - .74) * 9, 0, .3); return Image.fromarray(np.clip(a * (k * (1 - pit))[..., None], 0, 255).astype(np.uint8))

def comb(S2=512, seed=3, floor=False):
    """the wax: six-sided cells, eight across a sheet (4 on the floor's are filled), rims of light wax, some capped, some full of honey"""
    rg = np.random.default_rng(seed); n = 4; m = 4; yy, xx = np.mgrid[0:S2, 0:S2] / S2; best = np.full((S2, S2), 9., np.float32); sec = best.copy(); who = np.zeros((S2, S2), int); ox = best.copy(); oy = best.copy(); as_ = .8660254 * m / n
    for j in range(-1, m + 1):
        for i in range(-1, n + 1):
            cx = (i + .5 * (j % 2) + .25) / n; cy = (j + .5) / m; dx = (xx - cx) * n; dy = (yy - cy) * m * .8660254; d = np.maximum(np.abs(dx), np.maximum(np.abs(dx * .5 + dy * .8660254), np.abs(dx * .5 - dy * .8660254)))
            k = d < best; sec = np.where(k, best, np.minimum(sec, d)); who = np.where(k, (j % m) * n + i % n, who); ox = np.where(k, dx, ox); oy = np.where(k, dy, oy); best = np.where(k, d, best)
    e = best / .5; nz = gt.noise(rg, S2, 6, 6); nf = gt.noise(rg, S2, 40, 40); kind = rg.permutation(np.array([0] * 5 + [1] * 5 + [2] * 6 if not floor else [1] * 16))[who]; r = np.hypot(ox, oy) * 2; g = lambda *c: np.array(c, np.float32)[None, None]
    deep = g(84, 38, 8) * (.45 + .75 * np.clip((oy + .5), 0, 1))[..., None]; deep = deep * (1 + .35 * np.clip((e - .55) * 2, 0, 1))[..., None]
    cap = g(178, 112, 38) * (.80 + .34 * np.clip(1 - r, 0, 1) - .22 * oy * 1.4)[..., None]; hon = g(232, 124, 14) * (.74 + .5 * nz + .35 * (np.hypot(ox + .16, oy + .18) < .13))[..., None]
    a = np.where((kind == 0)[..., None], deep, np.where((kind == 1)[..., None], cap * (.74 if floor else 1), hon)); rim = np.clip((e - (.80 if not floor else .86)) * 14, 0, 1)[..., None]; lip = g(222, 156, 62) * (.84 + .3 * nz - .16 * oy)[..., None] * (.86 if floor else 1)
    a = a * (1 - rim) + lip * rim; a *= (1 - .35 * np.clip(1 - np.abs(e - (.76 if not floor else .83)) * 16, 0, 1))[..., None]; a *= (.90 + .2 * nf)[..., None]; return Image.fromarray(np.clip(np.round(a / 6) * 6, 0, 255).astype(np.uint8))
def wax(M, L):
    """THE COMB's own shapes: rims of wax round the ways between the halls, drips off the roofs, cells of glowing honey set in the walls"""
    rnd = random.Random(12); up = lambda x, z: float(nd.map_coordinates(np.array(HIV['K'], np.float32).reshape(H + 1, W + 1), [[(z - X0) / C], [(x - X0) / C]], order=1)[0])
    air = lambda p: float(nd.map_coordinates(FIELD, [[(p[1] - Y0) / S], [(p[2] - X0) / S], [(p[0] - X0) / S]], order=1, mode='nearest')[0])
    def reach(o, d, far):
        s = 0
        while s < far and air(o + d * s) > 0: s += .25
        return s
    for x, z, ax in ((18.2, 1.75, 0), (49.5, 3.5, 0), (73.6, 3.5, 0), (61, -10.5, 2)):                                           # the doorways' rims
        y0 = up(x, z); o = V(x, y0 + 1.5, z); s = V(0, 0, 1) if ax == 0 else V(1, 0, 0); n = 17; D = [min(reach(o, s * math.cos(math.pi * k / (n - 1)) + V(0, math.sin(math.pi * k / (n - 1)), 0), 9), 9) for k in range(n)]
        for _ in range(3): D = [(D[max(0, k - 1)] + D[k] * 2 + D[min(n - 1, k + 1)]) / 4 for k in range(n)]
        pts = [o + (s * math.cos(math.pi * k / (n - 1)) + V(0, math.sin(math.pi * k / (n - 1)), 0)) * (D[k] + .1) for k in range(n)]; pts = [V(pts[0][0], y0 - .5, pts[0][2])] + pts + [V(pts[-1][0], y0 - .5, pts[-1][2])]
        gt.tube(M, pts, [1.05] + [.72 + .2 * math.sin(k * 2.3) for k in range(n)] + [1.05], 8, 5.0)
    for c in ('guard', 'queen', 'honey'):                                                                                      # a ring of wax round the dome's flat top
        q = HIV['plan'][c]; pts = []
        for k in range(25): a = 6.2832 * k / 24; o = V(q['x'] + math.cos(a) * q['r'] * CAP, 0, q['z'] + math.sin(a) * q['r'] * CAP); o[1] = up(o[0], o[2]) + 3; pts.append(o + V(0, reach(o, V(0, 1, 0), 30) + .15, 0))
        gt.tube(M, pts, [.5 + .12 * math.sin(k * 1.9) for k in range(25)], 7, 5.0)
    for c, n in (('guard', 13), ('queen', 17), ('honey', 13)):
        q = HIV['plan'][c]
        for k in range(n):
            a = k * 2.4; d = q['r'] * .82 * math.sqrt((k + .5) / n); o = V(q['x'] + math.cos(a) * d, 0, q['z'] + math.sin(a) * d); o[1] = up(o[0], o[2]) + 3; h = reach(o, V(0, 1, 0), 30); ln = min(rnd.uniform(1.2, 4.6), h - 4.5 + 3)
            if h > 29 or ln < 1: continue
            t = o + V(0, h + .5, 0); w = rnd.uniform(.28, .6); gt.tube(M, [t, t - V(0, .6, 0), t - V(0, .5 + ln * .5, 0), t - V(0, .5 + ln * .85, 0), t - V(0, .5 + ln, 0)], [w * 2.2, w * 1.2, w * .6, w * .75, .05], 7, 3.0)
    got = []
    for c, n in (('guard', 16), ('queen', 30), ('honey', 16)):                                                                # the honey cells: a rim, and the honey a little behind it
        q = HIV['plan'][c]; m = 0
        for k in range(400):
            if m >= n: break
            a = rnd.uniform(0, 6.283); y = up(q['x'], q['z']) + rnd.uniform(2.6, q['roof'] * .62); o = V(q['x'], y, q['z']); d = V(math.cos(a), rnd.uniform(-.05, .12), math.sin(a)); d /= np.linalg.norm(d); s = reach(o, d, 24); p = o + d * s
            if s > q['r'] + 2.4 or s < 5 or any(np.linalg.norm(p - e) < 3.1 for e in got): continue
            G3 = np.array([air(p + e) - air(p - e) for e in (V(.8, 0, 0), V(0, .8, 0), V(0, 0, .8))]); nn = G3 / (np.linalg.norm(G3) + 1e-6)
            if abs(nn[1]) > .6: continue
            got.append(p); m += 1; w = rnd.uniform(1.0, 1.35); si = gt.unit(np.cross(V(0, 1, 0), nn)); u = np.cross(nn, si); hx = [si * math.cos(b) + u * math.sin(b) for b in [math.pi / 6 + math.pi / 3 * i for i in range(6)]]; b = p - nn * .5; f = p + nn * .42
            for i in range(6):
                e0, e1 = hx[i], hx[(i + 1) % 6]; quad = lambda A, nrm: M.add([tuple(z) for z in A], [tuple(gt.unit(nrm))] * 4, [(0, 0), (.3, 0), (.3, .12), (0, .12)], [(0, 1, 2), (0, 2, 3)] if np.dot(np.cross(A[1] - A[0], A[2] - A[0]), nrm) > 0 else [(0, 2, 1), (0, 3, 2)])
                quad([b + e0 * w, b + e1 * w, f + e1 * w, f + e0 * w], e0 + e1); quad([f + e0 * w, f + e1 * w, f + e1 * w * .8, f + e0 * w * .8], nn); quad([f + e0 * w * .8, f + e1 * w * .8, p + e1 * w * .8, p + e0 * w * .8], -(e0 + e1))
            c0 = p + nn * .12; P = [tuple(c0 + nn * .16)] + [tuple(c0 + e * w * .82) for e in hx]; U = [(.5, .5)] + [(.5 + .5 * math.cos(1.047 * i + .52), .5 - .5 * math.sin(1.047 * i + .52)) for i in range(6)]; T = [(0, 1 + i, 1 + (i + 1) % 6) for i in range(6)]
            L.add(P, [tuple(nn)] * 7, U, [t if np.dot(np.cross(V(*P[t[1]]) - V(*P[0]), V(*P[t[2]]) - V(*P[0])), nn) > 0 else (t[0], t[2], t[1]) for t in T])
    print('honey cells', len(got))
def waxsheet(S2=128):
    rg = np.random.default_rng(4); n = gt.noise(rg, S2, 5, 3) * .6 + gt.noise(rg, S2, 20, 9) * .4; return Image.fromarray(np.clip(np.round(np.array([214, 142, 48.]) * (.62 + .6 * n)[..., None] / 6) * 6, 0, 255).astype(np.uint8))
def honey(S2=64):
    y, x = np.mgrid[0:S2, 0:S2] / (S2 - 1.); d = np.hypot(x - .5, y - .5) * 2; rg = np.random.default_rng(2); n = gt.noise(rg, S2, 4, 4); a = np.array([255, 128, 6.]) * (1.05 - .5 * d + .3 * (n - .5))[..., None] + np.array([0, 60, 60.]) * (np.hypot(x - .34, y - .3) < .12)[..., None]; return Image.fromarray(np.clip(np.round(a / 8) * 8, 0, 255).astype(np.uint8))

def part(P, Nn, T, uvf):
    """a mesh from kept triangles, split where the sheet's plane turns (three planes)"""
    M = bt.Mesh(); fn = np.abs(Nn[T].mean(1)); ax = np.argmax(fn * np.array([1, 1.15, 1]), 1); an = np.arctan2(P[T][:, :, 2], P[T][:, :, 0]); seam = ((an > 2).any(1) & (an < -2).any(1))[:, None] & (an < 0)
    key = T * 6 + ax[:, None] + 3 * seam; u, inv = np.unique(key, return_inverse=True); vi, va = u // 6, u % 6
    p = P[vi]; M.p = p; M.n = Nn[vi]; M.uv = uvf(p, va); M.i = inv.reshape(-1, 3); M.at = vi; return M
def box_uv(tile):
    def f(p, a): a = a % 3; return np.stack([np.where(a == 0, p[:, 2], p[:, 0]) / tile, np.where(a == 1, p[:, 2], -p[:, 1]) / tile], 1).astype(np.float32)
    return f
def comb_part(P, Nn, T, n_round=(8, 8, 7)):
    """the halls' walls: the sheet runs round each hall and up over its dome (whole cells round it), the dome's top a flat piece inside a ring of wax"""
    HL = [HIV['plan'][k] for k in ('guard', 'queen', 'honey')]; c = P[T].mean(1); d = np.stack([np.hypot(c[:, 0] - h['x'], c[:, 2] - h['z']) / h['r'] for h in HL], 1); w = d.argmin(1); X = np.array([h['x'] for h in HL])[w][:, None]; Z = np.array([h['z'] for h in HL])[w][:, None]; R = np.array([h['r'] for h in HL])[w][:, None]; NR = np.array(n_round)[w][:, None]
    p = P[T]; dx, dz = p[:, :, 0] - X, p[:, :, 2] - Z; r = np.hypot(dx, dz); an = np.arctan2(dz, dx); a0 = np.arctan2(c[:, 2] - Z[:, 0], c[:, 0] - X[:, 0])[:, None]; an = a0 + (an - a0 + math.pi) % (2 * math.pi) - math.pi; tile = 2 * math.pi * R / NR
    u = an / (2 * math.pi) * NR; v = -(p[:, :, 1] + np.maximum(R - r, 0) * .9) / (tile * .866); top = (d.min(1) < CAP) & (Nn[T].mean(1)[:, 1] < 0); u = np.where(top[:, None], dx / tile, u); v = np.where(top[:, None], dz / (tile * .866), v)
    key = np.stack([T.reshape(-1), np.round(u * 256).astype(np.int64).reshape(-1), np.round(v * 256).astype(np.int64).reshape(-1)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); M = bt.Mesh(); vi = T.reshape(-1)[first]; M.p = P[vi]; M.n = Nn[vi]; M.uv = np.stack([u.reshape(-1)[first], v.reshape(-1)[first]], 1).astype(np.float32); M.i = inv.reshape(-1, 3); return M
CAP = .5
def lit(P, Nn, f):
    """THE LAMPLIGHT, painted into the walls (a colour a corner; the game draws it as it stands, three-renderer.js `ewbaked_`): every lamp of the room
    (nest-cells.json `lamps`, the dressing's own), its reach, the rock between, and a low light that fails in the corners"""
    P = np.asarray(P, np.float32); Nn = np.asarray(Nn, np.float32); g = lambda q: np.stack([(q[:, 1] - Y0) / S, (q[:, 2] - X0) / S, (q[:, 0] - X0) / S]); air = nd.gaussian_filter((f > 0).astype(np.float32), 2.6)
    ao = np.clip(nd.map_coordinates(air, g(P + Nn * 1.6), order=1) * 1.55 - .12, .25, 1); col = np.zeros((len(P), 3), np.float32); hall = np.clip((P[:, 1] - G + 6) / 8, 0, 1) * (np.hypot(P[:, 0], P[:, 2]) < 24)
    base = np.array([.15, .115, .10]) * (1 - hall[:, None]) + np.array([.11, .09, .075]) * hall[:, None]; col += base * (ao * (.8 + .2 * Nn[:, 1]))[:, None]
    for x, y, z, c, I, R in N['lamps']:
        d = np.array([x, y, z], np.float32) - P; r2 = (d * d).sum(1); k = np.where(r2 < R * R * 1.9)[0]
        if not len(k): continue
        r = np.sqrt(r2[k]); u = d[k] / (r[:, None] + 1e-6); w = np.clip(.38 + .62 * (Nn[k] * u).sum(1), 0, 1); fall = np.clip(1 - r2[k] / (R * R * 1.9), 0, 1) ** 2 / (1 + r2[k] / (R * .42) ** 2)
        see = np.ones(len(k), np.float32)
        for q in (.2, .35, .5, .65, .8, .92): see = np.minimum(see, np.clip(nd.map_coordinates(f, g(P[k] + Nn[k] * .6 + d[k] * q), order=1) * 1.1 + .75, 0, 1))
        cc = (np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255], np.float32) / 255) ** 1.7; col[k] += cc * (1.7 * I * w * fall * see * (.45 + .55 * ao[k]))[:, None]
    hv = (P[:, 1] > G + 22) & (P[:, 0] > 15) & (np.hypot(P[:, 0], P[:, 2]) > 17); col[hv] = np.maximum(col[hv] - .05, .02) * np.array([.44, .37, .33])
    return np.clip((1 - np.exp(-col * 1.35)) * 1.06, 0, 1)
def ledge(W2):
    """the winding shelf: from just past the gate, east about, up 28 m to the landing on the east side"""
    a0 = math.pi / 2 - .52; turn = 2 * math.pi + math.pi / 2 - .52; n = 150; rise = 28.0; rows = []
    rnd = random.Random(8); wob = [rnd.uniform(-.25, .25) for _ in range(n + 1)]
    for i in range(n + 1):
        t = i / n; a = a0 - turn * t; y = G + rise * min(1, t / .95) if i else G - .3; y = G + max(-.1, y - G); ro = 18.6 - 2.2 * max(0, (y - G) / 62) ** 2
        ri = 12.9 + .35 * math.sin(t * 40) + wob[i] + (-1.6 * max(0, (t - .93) / .07) if t > .93 else 0); th = .75 + .25 * math.sin(t * 23)
        q = lambda r, h: V(math.cos(a) * r, h, math.sin(a) * r); rows.append([q(ro, y), q(ri + .5, y), q(ri, y - .18), q(ri + .15, y - th), q(ro, y - th - 2.4)])
    P, Nn, U, T = [], [], [], []
    for k in range(4):
        b = len(P)
        for i, r in enumerate(rows):
            for j in (0, 1): P.append(tuple(r[k + j])); U.append((i * .11, (k + j) * (.8 if k == 0 else .3)))
        for i in range(n):
            q = b + i * 2; T += [(q, q + 1, q + 3), (q, q + 3, q + 2)]
        for i in range(n + 1):
            e = rows[min(n, i + 1)][k] - rows[max(0, i - 1)][k]; m = gt.unit(np.cross(rows[i][k + 1] - rows[i][k], e)); m = m if (k == 0 and m[1] > 0) or (k and m[1] < .3 and np.dot(m, V(rows[i][k][0], 0, rows[i][k][2])) < 0) or (k == 3 and m[1] < 0) else -m; Nn += [tuple(m)] * 2
    T2 = []
    for a, b, c in T:
        fn = np.cross(V(*P[b]) - V(*P[a]), V(*P[c]) - V(*P[a])); T2.append((a, b, c) if np.dot(fn, V(*Nn[a])) > 0 else (a, c, b))
    W2.add(P, Nn, U, T2)
    e = rows[-1]; W2.add([tuple(q) for q in e], [tuple(gt.unit(np.cross(V(0, 1, 0), V(e[0][0], 0, e[0][2]))))] * 5, [(0, 0), (1, 0), (1, .2), (1, .4), (0, .8)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 2, 1), (0, 3, 2), (0, 4, 3)])
def roots(W2, P, Nn):
    """roots through the roofs, and the shaft's ropes of root"""
    rnd = random.Random(21); up = np.where((Nn[:, 1] < -.75) & (P[:, 1] < G - 2) & (np.hypot(P[:, 0], P[:, 2]) > 7))[0]; got = []
    rnd2 = np.random.default_rng(3); rnd2.shuffle(up)
    for i in up:
        p = V(*P[i])
        if any(np.linalg.norm(p - q) < 7.5 for q in got): continue
        got.append(p); big = rnd.random() < .3; L = rnd.uniform(1.4, 2.6) if not big else rnd.uniform(2.4, 3.6); a = rnd.uniform(0, 6.28); r = rnd.uniform(.14, .26) * (1.7 if big else 1); side = V(math.cos(a), 0, math.sin(a))
        pts = [p + V(0, .8, 0) - side * 1.2, p + V(0, -.1, 0), p + V(0, -L * .4, 0) + side * .5, p + V(0, -L * .8, 0) + side * .3 + V(rnd.uniform(-.4, .4), 0, 0), p + V(0, -L, 0) + side * .9]; gt.tube(W2, pts, [r * 1.3, r * 1.2, r * .8, r * .45, .03], 6, 3.0)
    for k in range(9):
        a = 6.283 * k / 9 + rnd.uniform(-.2, .2); pts = [V(math.cos(a) * 9.5, G + .1, math.sin(a) * 9.5), V(math.cos(a) * 7, G + .35, math.sin(a) * 7), V(math.cos(a) * 5.9, G - .6, math.sin(a) * 5.9)]
        d = 0
        while d < rnd.uniform(12, 25): d += 3.2; a += rnd.uniform(-.16, .16); pts.append(V(math.cos(a) * rnd.uniform(5.5, 6.1), G - .6 - d, math.sin(a) * rnd.uniform(5.5, 6.1)))
        pts.append(pts[-1] * V(.75, 1, .75) - V(0, 2.5, 0)); gt.tube(W2, pts, [.2, .5] + [.45 - .3 * i / len(pts) for i in range(len(pts) - 3)] + [.04], 7, 3.0)
WAY = bt.Mesh()
def holes(L):
    """daylight in the wall: ragged knot holes high in the hall"""
    out = []
    for a, y, s in ((-.9, 74, 2.0), (.5, 82, 1.5), (2.2, 78, 2.3), (3.6, 70, 1.6), (4.6, 86, 1.8), (1.4, 90, 1.3)):
        t = (y - G) / 62; r = RR['hall'] * math.sqrt(1 - t ** 3.2) * (1 - .1 * t) - .35; m = V(math.cos(a) * r, y, math.sin(a) * r); sd = V(-math.sin(a), 0, math.cos(a)); rn = random.Random(int(y)); P, U = [tuple(m)], [(.5, .5)]
        for k in range(14): q = 6.283 * k / 14; w = s * rn.uniform(.8, 1.1); P.append(tuple(m + sd * math.cos(q) * w * .75 + V(0, math.sin(q) * w * 1.25, 0))); U.append((.5 + .5 * math.cos(q), .5 + .5 * math.sin(q)))
        n = (-math.cos(a), 0, -math.sin(a)); T = [(0, 1 + k, 1 + (k + 1) % 14) for k in range(14)]; T = [q if np.dot(np.cross(V(*P[q[1]]) - m, V(*P[q[2]]) - m), V(*n)) > 0 else (q[0], q[2], q[1]) for q in T]; L.add(P, [n] * 15, U, T); out.append([round(float(q), 1) for q in m])
    # the ways out: daylight at the gate and the mound's top, across the whole mouth (in front of the ground's own cliff)
    for x, y, z, w, h in ((0, G - .3, 34, 6, 11), (86, G - .3, 30.5, 6, 8)): b = [(x - w, y, z), (x + w, y, z), (x + w, y + h, z), (x - w, y + h, z)]; WAY.add(b, [(0, 0, -1)] * 4, [(.1, .97), (.9, .97), (.9, .03), (.1, .03)], [(0, 2, 1), (0, 3, 2)])
    x, y, z0, z1 = 76.2, HIV['y'] + HIV['plan']['lift'] - .3, -2.5, 9.5; WAY.add([(x, y, z0), (x, y, z1), (x, y + 9, z1), (x, y + 9, z0)], [(-1, 0, 0)] * 4, [(.1, .97), (.9, .97), (.9, .03), (.1, .03)], [(0, 1, 2), (0, 2, 3)])   # the lookout's sky
    return out
def day(S2=64):
    y, x = np.mgrid[0:S2, 0:S2] / (S2 - 1.); d = np.hypot(x - .5, y - .5) * 2; g = np.clip(1.15 - d ** 3, 0, 1)[..., None]; a = np.array([255, 244, 206.]) * g + np.array([150, 96, 40.]) * (1 - g); return Image.fromarray(np.clip(np.round(a / 8) * 8, 0, 255).astype(np.uint8))

def main(src, dirt, out):
    global FIELD
    os.makedirs(out, exist_ok=True); pk = bt.read_glb(src)[0][1]; f = dig(); FIELD = nd.gaussian_filter(f, .55); P, Nn, T = skin(f); c = P[T].mean(1); rc = np.hypot(c[:, 0], c[:, 2])
    fl = nd.map_coordinates(K, [np.clip((c[:, 2] - X0) / C, 0, H), np.clip((c[:, 0] - X0) / C, 0, W)], order=1)
    wood = (c[:, 1] > G - 1.6) & ((rc < 21) | ((np.abs(c[:, 0]) < 10) & (c[:, 2] > 0) & (c[:, 1] > G - 2)))
    under = (Nn[T].mean(1)[:, 1] > .8) & (c[:, 1] < fl - .7) & ~((rc < 24) & (c[:, 1] > 10)); under |= wood & (Nn[T].mean(1)[:, 1] > .8) & (c[:, 1] < G - .3) & (rc > 17)          # the pan under the floor: never seen
    hive = (c[:, 1] > G + 20) & (c[:, 0] > 14) & (rc > 16.9 + .5 * (np.abs(c[:, 2] - 1.75) > 7)) & ((rc > 18.6) | (np.abs(c[:, 2] - 1.75) < 7)); hfl = nd.map_coordinates(np.array(HIV['K'], np.float32).reshape(H + 1, W + 1), [np.clip((c[:, 2] - X0) / C, 0, H), np.clip((c[:, 0] - X0) / C, 0, W)], order=1)
    wood &= ~hive; under &= ~hive; way = hive & (Nn[T].mean(1)[:, 1] > .75) & (c[:, 1] < hfl + 1.2)
    parts = []; tot = 0
    for nm, sel, tile, pic in (('earth', ~wood & ~under & ~hive, 9.0, earth(dirt)), ('wood', wood & ~under, 7.0, heartwood(pk)), ('comb', hive & ~way, 9.6, comb()), ('waxfloor', way, 6.4, comb(floor=True, seed=9))):
        t = T[sel]; ct = c[sel]; png = gt.png(pic); n0 = 0
        q = (np.floor((ct[:, 0] + 105) / 70).clip(0, 2) * 3 + np.floor((ct[:, 2] + 105) / 70).clip(0, 2)) if nm == 'earth' else np.zeros(len(t))
        for k in np.unique(q): M = comb_part(P, Nn, t[q == k]) if nm == 'comb' else part(P, Nn, t[q == k], hall_uv if nm == 'wood' else box_uv(tile)); parts.append(('bug_nest_%s_%d' % (nm, k), M, 'ewbaked_bug_nest_' + nm, png, False, False)); tot += len(M.i)
    W2 = bt.Mesh(); ledge(W2); b = len(W2.p); W2.add([(-105, -2, -105), (105, 110, 105), (105, 110, 105)], [(0, 1, 0)] * 3, [(0, 0)] * 3, [(0, 1, 2)])                # THE BOX: nothing drawn; it keeps the trunk's middle in the model's middle
    parts.append(('bug_nest_ledge', W2, 'ewbaked_bug_nest_wood', gt.png(heartwood(pk)), False, False))
    R2 = bt.Mesh(); roots(R2, P, Nn); parts.append(('bug_nest_rootmoss', R2, 'ewbaked_bug_nest_root', gt.png(gt.bark(pk).resize((256, 256), Image.LANCZOS)), False, False))
    WX, HO = bt.Mesh(), bt.Mesh(); wax(WX, HO); parts.append(('bug_nest_wax_moss', WX, 'ewbaked_bug_nest_wax', gt.png(waxsheet()), False, False)); parts.append(('bug_nest_honey_moss', HO, 'ewbaked_bug_nest_honey', gt.png(honey()), False, True))
    L = bt.Mesh(); print('knot holes', json.dumps(holes(L))); parts.append(('bug_nest_day_moss', L, 'ewbaked_bug_nest_day', gt.png(day()), False, True))
    y = np.linspace(0, 1, 64)[:, None, None]; g = np.where(y < .72, np.array([255, 240, 178.]) * (1 - y * .12), np.array([186, 206, 112.]) * (1.25 - y * .35)); g = nd.gaussian_filter1d(np.broadcast_to(g, (64, 64, 3)), 3, axis=0)
    parts.append(('bug_nest_way_moss', WAY, 'ewbaked_bug_nest_way', gt.png(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))), False, True))
    DK = bt.Mesh(); DK.add([(100.4, 13.7, 51), (100.4, 13.7, 63), (100.4, 21.5, 63), (100.4, 21.5, 51)], [(-1, 0, 0)] * 4, [(.1, .1)] * 4, [(0, 1, 2), (0, 2, 3)]); parts.append(('bug_nest_dark_moss', DK, 'ew_bug_nest_dark', gt.png(Image.new('RGB', (8, 8), (9, 6, 4))), False, False))   # the Long Tunnel goes on in the dark
    write(os.path.join(out, 'bug_nest.glb'), parts); print('skin', tot, 'ledge', len(W2.i), 'roots', len(R2.i))
def hall_uv(p, a):
    """the wall unrolled round the trunk; the floor as a cut stump: the rings' lines run round, the sheet's fibres lie along them"""
    an = np.arctan2(p[:, 2], p[:, 0]) + 2 * math.pi * (a >= 3); a = a % 3; r = np.hypot(p[:, 0], p[:, 2]); u = np.where(a == 1, p[:, 0] / 6, np.where(r > 17.9, np.where(a == 0, p[:, 2], p[:, 0]) / 6, an * 18 / (2 * math.pi))); v = np.where(a == 1, p[:, 2] / 6, -p[:, 1] / 9); fl = (a == 1) & (r < 18.5) & (np.abs(p[:, 1] - G) < 1.2); u = np.where(fl, r / 5, u); v = np.where(fl, an * 6 / (2 * math.pi), v); return np.stack([u, v], 1).astype(np.float32)
def write(path, parts):
    """gt.write with one picture a material (the parts share them)"""
    import struct
    b = bytearray(); views, acc, meshes, nodes, mats, tex, imgs, seen = [], [], [], [], [], [], [], {}
    def view(d, tg=None):
        while len(b) % 4: b.append(0)
        v = {'buffer': 0, 'byteOffset': len(b), 'byteLength': len(d)}; b.extend(d); v.update({'target': tg} if tg else {}); views.append(v); return len(views) - 1
    for nm, M, mn, pic, leaf, em in parts:
        if mn not in seen:
            seen[mn] = len(mats); imgs.append({'bufferView': view(pic), 'mimeType': 'image/png', 'name': mn}); tex.append({'sampler': 0, 'source': len(imgs) - 1}); m = {'name': mn, 'doubleSided': False, 'pbrMetallicRoughness': {'baseColorTexture': {'index': len(tex) - 1}, 'metallicFactor': 0}}
            mats.append(m)
        p, n, uv = (np.array(q, np.float32) for q in (M.p, M.n, M.uv)); i = np.array(M.i).reshape(-1); i = i.astype(np.uint16 if len(p) < 65536 else np.uint32); at = {}
        for key, arr, ty in (('POSITION', p, 'VEC3'), ('NORMAL', n, 'VEC3'), ('TEXCOORD_0', uv, 'VEC2')) + ((('COLOR_0', np.concatenate([np.round(lit(p, n, FIELD) * 255) if not em else np.full((len(p), 3), 104 if 'honey' in mn else 134), np.full((len(p), 1), 255)], 1).astype(np.uint8), 'VEC4'),)):
            d = {'bufferView': view(arr.tobytes(), 34962), 'componentType': 5121 if key == 'COLOR_0' else 5126, 'count': len(arr), 'type': ty}
            if key == 'COLOR_0': d['normalized'] = True
            if key == 'POSITION': d.update(min=p.min(0).tolist(), max=p.max(0).tolist())
            acc.append(d); at[key] = len(acc) - 1
        acc.append({'bufferView': view(i.tobytes(), 34963), 'componentType': 5123 if i.dtype == np.uint16 else 5125, 'count': len(i), 'type': 'SCALAR'}); meshes.append({'name': nm, 'primitives': [{'attributes': at, 'indices': len(acc) - 1, 'material': seen[mn]}]}); nodes.append({'mesh': len(meshes) - 1, 'name': nm})
    j = {'asset': {'version': '2.0', 'generator': 'Entropy Wars bake-bug-nest.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'textures': tex, 'images': imgs, 'samplers': [{'magFilter': 9728, 'minFilter': 9987}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
    while len(b) % 4: b.append(0)
    j['buffers'][0]['byteLength'] = len(b); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
    al = np.concatenate([np.array(M.p) for _, M, *_ in parts]); print('box', al.min(0).round(2), al.max(0).round(2), len(b) // 1024, 'KB')

if __name__ == '__main__': main(*sys.argv[1:4])
