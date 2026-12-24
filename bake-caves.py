#!/usr/bin/env python3
"""bake-caves.py: THE DUG CAVES (2026-12-24; notes: docs/notes/areas-complexes.md "THE DUG CAVES").
  python3 bake-caves.py <key> <out dir>   reads docs/areas/cavern/caves/<key>.json (written by the room's own tool with --cells), draws cave_<key>.glb: the rock round the
  room's squares, its floors, cliffs, dripstone, mine timbers, crystals in the rock; writes caves/<key>.out.json (lamps, springs) for the tool to lay.
THE GRID RULE: the walls stand just outside the open squares, every floor is flat and whole, a dripstone fills its own square. One place = one theme (THEMES): its rock, its floor, its light."""
import sys, os, json, math, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sp_ = importlib.util.spec_from_file_location('kit', os.path.join(HERE, 'bake-cave-kit.py')); kit = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(kit)
nd = kit.nd; KEY, OUT = sys.argv[1], sys.argv[2]; DIR = os.path.join(HERE, 'docs/areas/cavern/caves'); J = json.load(open(os.path.join(DIR, KEY + '.json')))
W, H, C, X0, Z0 = J['W'], J['H'], J['C'], J['x0'], J['z0']; OP = np.array(J['open'], bool); WET = np.array(J['wet']); FL = np.array(J['floor'], np.float32); CE = np.array(J['ceil'], np.float32); HI = np.array(J['high'], np.float32); WI = np.array(J['wide'], np.float32); TH = np.array(J['theme'], object)
X = lambda c: X0 + c * C; Z = lambda c: Z0 + c * C; rg = np.random.default_rng(11)
MATS = {  # sheet, metres a sheet, tint
    'slate': ('Horror_Stone_12', 9, (.95, 1.0, 1.15)), 'slatef': ('Horror_Stone_08', 7, (.85, .85, .9)), 'flow': ('Horror_Wall_12', 8, (1.25, 1.15, 1.0)), 'flowf': ('Horror_Stone_13', 6, (1.05, .92, .8)), 'earth': ('Horror_Stone_08', 8, (1.05, .95, .85)),
    'red': ('Horror_Stone_10', 7, (1, .82, .7)), 'mud': ('Horror_Stone_08', 7, (.95, .82, .7)), 'dirt': ('Horror_Wall_05', 7, (1.0, .85, .7)), 'dirtf': ('Horror_Wall_05', 6, (.8, .68, .56)), 'basalt': ('Horror_Stone_01', 5, (1.5, 1.25, 1.2)), 'marble': ('Horror_Stone_05', 7, (1.0, 1.05, 1.15)),
    'moss': ('Horror_Brick_07', 6, (.8, 1.0, .8)), 'brick': ('Horror_Brick_09', 5, (1.05, .95, .85)), 'slab': ('Horror_Floor_11', 7, (1.05, 1.05, 1.1)), 'crys': ('Horror_Stone_12', 7, (.8, .85, 1.25)), 'jung': ('Horror_Stone_12', 8, (.95, 1.15, .75)), 'jungf': ('Horror_Stone_08', 7, (.85, 1.0, .6)),
    'ice': ('Horror_Wall_12', 11, (1.0, 1.3, 1.65)), 'wood': ('Horror_Metal_12', 3, (.95, .68, .46)), 'glow': (None, 1, (1, 1, 1)), 'shard': ('crystal_shard', 1, (1, 1, 1))}
AMB, CY, TEAL, VIO, RED, SUN, COLD, PALE = (1, .62, .26), (.4, .85, 1), (.35, .95, .8), (.6, .5, 1), (1, .28, .07), (1, .88, .52), (.5, .72, 1), (1, .8, .55)
# rock, floor, how rough, light [(colour, strength, reach) ...], metres between two lights, dripstone 0..1, dress
THEMES = {
    'hall':    ('slate', 'earth', 2.1, [(AMB, .9, 24), (CY, .8, 26)], 17, .5, 'worms'), 'slate': ('slate', 'slatef', 1.0, [(COLD, .85, 17), (AMB, .8, 15)], 12, .5, ''),
    'flow':    ('flow', 'flowf', 1.2, [(PALE, .95, 17), (COLD, .7, 16)], 12, 1.0, ''), 'crystal': ('crys', 'slatef', 1.2, [(VIO, 1.5, 17), (CY, 1.4, 17)], 9, .2, 'crystals'),
    'grotto':  ('earth', 'mud', 1.3, [(TEAL, 1.0, 17), (CY, .8, 16)], 11, .5, 'worms'), 'basalt': ('basalt', 'basalt', 1.2, [(RED, 1.7, 18), ((1, .45, .15), 1.0, 15)], 10, .1, 'basalt'),
    'basaltcold': ('basalt', 'slatef', 1.2, [((1, .5, .25), 1.0, 17), (COLD, .8, 16)], 11, .1, 'basalt'),
    'jungle':  ('jung', 'jungf', 1.2, [(SUN, 1.5, 22), (SUN, .9, 18)], 10, .3, 'roots'), 'brick': ('brick', 'slab', .25, [(AMB, .9, 16), ((.6, .9, .5), .5, 14)], 12, 0, ''), 'red': ('red', 'mud', 1.0, [(AMB, .95, 16)], 11, .2, ''),
    'mine':    ('red', 'mud', .8, [(AMB, 1.1, 16)], 10, .1, 'mine'), 'ants': ('dirt', 'dirtf', .9, [((1, .55, .14), 1.3, 16)], 9, .05, 'roots'), 'agartha': ('marble', 'slab', .8, [(CY, 1.0, 17)], 10, .1, 'marble'), 'well': ('moss', 'slab', .25, [(AMB, .8, 15), (COLD, .8, 18)], 11, 0, 'ribs'),
    'icewall': ('ice', 'ice', 1.0, [(COLD, 1.2, 26), ((.85, .93, 1), 1.0, 22)], 14, .2, ''),
    'ice':     ('slate', 'slatef', 1.1, [(CY, 1.0, 20), (COLD, 1.1, 22)], 12, .6, ''), 'iron': ('slate', 'slatef', .9, [((.8, .85, 1), 1.0, 24), (AMB, 1.0, 20)], 14, .1, '')}
TN = sorted(THEMES); TI = {t: i for i, t in enumerate(TN)}; TD = kit.fill_out(np.array([[TI.get(t, 0) for t in r] for r in TH]), OP)
CR, _ = kit.small_model('world/props/meshy/Meshy_AI_crystal_shard_1027232226_texture.glb', 'crystal_shard', 60)
s = kit.Kit(MATS, (.026, .028, .037), 1.25); real = []
def hexc(c): return '%02x%02x%02x' % tuple(int(255 * min(1, q)) for q in c)
def lamp(x, y, z, c, I, r, k=.55):
    s.lamp(x, y, z, c, I, r); real.append([round(float(x), 2), round(float(y), 2), round(float(z), 2), hexc(c), round(I * k, 2), r]) if k else None

# ---------------------------------------------------------------- the hollow
big = W * H > 1800 and J['top'] > 45; S = 1.05 if W * H > 1800 else .95
gx = np.arange(X(0) - 5, X(W) + 5.1, S); gz = np.arange(Z(0) - 5, Z(H) + 5.1, S); Fopen = np.where(OP, FL, 1e4); Fmin = nd.minimum_filter(Fopen, 3); Fmin = kit.fill_out(np.where(OP, Fmin, 0), OP); gy = np.arange(-4, (float(FL[OP].max()) + 16) if J.get('sky') else float(CE[OP].max()) + 5, S)
_g = lambda c, o, n: np.clip(((c - o) / C).astype(int), 0, n - 1)
fm = nd.minimum_filter(kit.fill_out(FL, OP)[_g(gz, Z0, H)[:, None], _g(gx, X0, W)[None]], 3)                                                     # a hair under the floor beside it: never a slit under a high passage's mouth
_op = OP[_g(gz, Z0, H)[:, None], _g(gx, X0, W)[None]]; thick = nd.maximum_filter(nd.distance_transform_edt(~_op) * S, int(9 / S)); give = np.clip(thick - 1.7, 0, 2.6)     # how far a wall may be hollowed out before it breaks into the next cave
D = kit.depth_in(OP, C, X0, Z0, gx, gz, .8, through=True) + .95; near = lambda V: V[np.clip(((gz - Z0) / C).astype(int), 0, H - 1)[:, None], np.clip(((gx - X0) / C).astype(int), 0, W - 1)[None]]
sm = lambda V, k=.45: kit.field(kit.fill_out(V, OP), C, X0, Z0, gx, gz, k)
ce, hi, wi = sm(CE), sm(HI), np.maximum(sm(WI), 3.5); rough = sm(np.array([THEMES[TN[i]][2] for i in range(len(TN))])[TD]); yy = gy[:, None, None]
q = np.clip(D / (wi * .75 + .9), 0, 1); prof = np.sqrt(1 - (1 - q) ** 2.2); low = np.where(hi > 9, .30, .46); cw = np.full_like(ce, 1e3) if J.get('sky') else ce - hi + hi * (low + (1 - low) * prof)     # (`sky`: a well, open at the top)
xg, zg = np.meshgrid(gx, gz); f = np.empty((len(gy), len(gz), len(gx)), np.float32); tall = np.clip((hi - 5) / 14, 0, 1)
for i, y in enumerate(gy):                                                     # floor by floor
    p = np.stack([xg, np.full_like(xg, y), zg], -1).reshape(-1, 3); a = kit.noise(p * [1, .55, 1], 5.2, 8).reshape(xg.shape); big_ = kit.noise(p * [1, .32, 1], 8.5, 12).reshape(xg.shape); b = np.abs(kit.noise(p * [1, .3, 1], 2.5, 9)).reshape(xg.shape); up = np.clip((y - (ce - hi)) / 6, 0, 1)
    f[i] = np.minimum(np.minimum(D + np.minimum(np.clip(big_ + a * .5 - .15, 0, 2) * 2.0 * np.minimum(rough, 1.6), give) + rough * (np.clip(a * .5, -.35, .5) - b * .3) - tall * up * (np.clip(a, 0, 2) * 2.2), (cw - y) * .85 + rough * (a * .45 - b * .35) * (1 + 1.5 * tall)), (y - fm + 1.6) * .9)
door = np.zeros((H, W), bool)                                                  # the room's edge is rock but for its doors
for x, y in J['doors']: door[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
edge = np.minimum(np.minimum(xg - X(0), X(W) - xg), np.minimum(zg - Z(0), Z(H) - zg)); f = np.where(near(door)[None], f, np.minimum(f, edge[None] + .7))
at = lambda P: nd.map_coordinates(f, [(P[:, 1] - gy[0]) / S, (P[:, 2] - gz[0]) / S, (P[:, 0] - gx[0]) / S], order=1, mode='nearest')
springs = []
for e in J['extras']:                                                          # a spring: the hole the water comes out of, over a pool
    if e['t'] != 'spring': continue
    d = e['dir']; t = np.arange(0, 40, .4); wall = {}
    for h in np.arange(3, e['up'] + 8, 1.): v = at(np.stack([e['x'] + d[0] * t, np.full(len(t), e['y'] + h), e['z'] + d[1] * t], 1)); wall[h] = t[np.argmax(v < 0)] if (v < 0).any() else 40
    ks = [h for h in wall if h >= e['up'] - 4 and h <= e['up'] + 4]; h0 = min(ks, key=lambda h: wall[h] + abs(h - e['up']) * .15); lip = min(wall[h] for h in wall if h <= h0) - .7; x, z, y1 = e['x'] + d[0] * lip, e['z'] + d[1] * lip, e['y'] + h0
    u = np.clip((xg - x) * d[0] + (zg - z) * d[1], -2, 14); f = np.maximum(f, e['w'] * .62 - np.sqrt((xg - d[0] * u - x)[None] ** 2 + (zg - d[1] * u - z)[None] ** 2 + (yy - y1 - 1.2) ** 2)); springs.append([round(x, 2), round(z, 2), 0 if d[1] > 0 else 180 if d[1] < 0 else 270 if d[0] > 0 else 90, round(y1 - .3, 2), e['y'], e['w']]); lamp(x - d[0] * 4, y1 + 1, z - d[1] * 4, CY, 1.3, 26); lamp(x - d[0] * 4, e['y'] + 3, z - d[1] * 4, CY, 1.2, 22); print('spring', springs[-1])

# ---------------------------------------------------------------- the floors: half squares, run a little into the rock
G = np.kron(FL, np.ones((2, 2), np.float32)); M = np.kron(OP, np.ones((2, 2), bool)); GG = kit.fill_out(G, M); MM = nd.binary_dilation(M, np.ones((3, 3), bool)); h2 = C / 2
CFILL, FFILL = kit.fill_out(CE, OP), kit.fill_out(FL, OP)
def floor_at(x, z): return GG[np.clip(((z - Z0) / h2).astype(int), 0, 2 * H - 1), np.clip(((x - X0) / h2).astype(int), 0, 2 * W - 1)]
def theme_at(x, z, warp=1.5):
    """the place a point belongs to, the borders ragged"""
    p = np.stack([x, np.zeros_like(x), z], 1); sq = lambda a, b: (np.clip(((b - Z0) / C).astype(int), 0, H - 1), np.clip(((a - X0) / C).astype(int), 0, W - 1))
    A, B = sq(x + kit.noise(p, 2.4, 3) * warp, z + kit.noise(p, 2.4, 4) * warp), sq(x, z); far = np.abs(CFILL[A] - CFILL[B]) + np.abs(FFILL[A] - FFILL[B]) > 5; return np.where(OP[A] & ~far, TD[A], TD[B])
def cells(jj, ii, q):
    jj, ii = np.asarray(jj), np.asarray(ii)
    if not len(jj): return
    x, z = X0 + ii * q, Z0 + jj * q; y = floor_at(x + q / 2, z + q / 2); t = theme_at(x + q / 2, z + q / 2)
    for k in np.unique(t):
        m = np.where(t == k)[0]; a, b, c = x[m], z[m], y[m]; P = np.stack([np.stack([a, c, b], 1), np.stack([a + q, c, b], 1), np.stack([a + q, c, b + q], 1), np.stack([a, c, b + q], 1)], 1).reshape(-1, 3); o = np.arange(len(m)) * 4; s.tri(THEMES[TN[k]][1], P, np.concatenate([np.stack([o, o + 2, o + 1], 1), np.stack([o, o + 3, o + 2], 1)]))
FM = nd.binary_dilation(M, np.ones((3, 3), bool), iterations=2); jj, ii = np.where(FM & ~M if J.get('ownFloor') else FM); tt = np.stack([theme_at(X0 + (ii + a) * h2, Z0 + (jj + b) * h2) for a in (.1, .9) for b in (.1, .9)]); mix = (tt != tt[0]).any(0); cells(jj[~mix], ii[~mix], h2)
cells(np.concatenate([jj[mix] * 2 + b for b in (0, 1) for a in (0, 1)]), np.concatenate([ii[mix] * 2 + a for b in (0, 1) for a in (0, 1)]), h2 / 2)
CLIMB = J.get('climbs', []); BANDS = J.get('bands')
def cliff(x0, z0, tx, tz, n, dx, dz, lo, hi_):
    """a rock face n half squares long under a floor's edge, facing (dx, dz), bulging a little"""
    L = n * h2
    if BANDS and hi_ - lo > 4:                                                 # a tall face of a well: a piece a stone
        cuts = [lo] + [b[0] for b in BANDS[:-1] if lo + 1 < b[0] < hi_ - 1] + [hi_]
        if len(cuts) > 2: return [cliff(x0, z0, tx, tz, n, dx, dz, a, b) for a, b in zip(cuts, cuts[1:])]
    k = THEMES[next(b[1] for b in BANDS if (lo + hi_) / 2 < b[0]) if BANDS else TN[int(theme_at(np.array([x0 + tx * n * h2 / 2 - dx]), np.array([z0 + tz * n * h2 / 2 - dz]), 0)[0])]]
    def g(u, v):
        P = np.stack([x0 + tx * u * L, lo + (hi_ - lo) * v, z0 + tz * u * L], 1); d = np.abs(kit.noise(P, 1.9, 6)) * .5 * np.minimum(1, k[2]) * np.sin(np.pi * np.clip(v, 0, 1)) ** .6 * np.clip(np.minimum(u, 1 - u) * L / .9, 0, 1); 
        for cx, cz in CLIMB: d = d * np.clip((np.hypot(P[:, 0] - cx, P[:, 2] - cz) - .7) / 1.4, 0, 1)      # flat behind a ladder
        d = d + (.06 if J.get('ownFloor') else 0); P[:, 0] += dx * d; P[:, 2] += dz * d; return P
    s.grid(k[0], g, max(1, n * 2), max(2, int((hi_ - lo) / 1.0)), flip=(tx * dz - tz * dx) > 0)
for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
    Q = np.full_like(GG, 1e4); sl = np.roll(GG, (-dz, -dx), (0, 1)); ms = np.roll(MM, (-dz, -dx), (0, 1)); ok = MM & ms & (GG - sl > .05)
    if dx: ok[:, -1 if dx > 0 else 0] = False
    else: ok[-1 if dz > 0 else 0] = False
    done = np.zeros_like(ok)
    for j, i in zip(*np.where(ok)):
        if done[j, i]: continue
        a, b = (0, 1) if dx else (1, 0); n = 0                                  # (a, b) = the step along the edge in (column, row)
        while j + b * n < 2 * H and i + a * n < 2 * W and ok[j + b * n, i + a * n] and not done[j + b * n, i + a * n] and GG[j + b * n, i + a * n] == GG[j, i] and sl[j + b * n, i + a * n] == sl[j, i]: done[j + b * n, i + a * n] = True; n += 1
        cliff(X0 + (i + (1 if dx > 0 else 0)) * h2, Z0 + (j + (1 if dz > 0 else 0)) * h2, a, b, n, dx, dz, float(sl[j, i]) - .1, float(GG[j, i]))
        ex, ez = X0 + (i + (1 if dx > 0 else 0)) * h2, Z0 + (j + (1 if dz > 0 else 0)) * h2; lo_, hi2 = float(sl[j, i]) - .1, float(GG[j, i])      # and its two ends, turned back into the rock
        for e_, sg in ((0, -1), (n, 1)): cliff(ex + a * e_ * h2, ez + b * e_ * h2, -dx, -dz, 2, a * sg, b * sg, lo_, hi2)

def band(t, y, x, z):
    """`bands` [[up to this height, theme], ...]: a deep well wears its stone by height, the borders ragged"""
    if not BANDS: return t
    v = y + kit.noise(np.stack([x, y * .3, z], 1), 7, 21) * 3; o = np.full(len(y), TI[BANDS[-1][1]])
    for top, nm in reversed(BANDS[:-1]): o[v < top] = TI[nm]
    return o

# ---------------------------------------------------------------- the lights: each place its own, spread by hand's length; the props' own flames
for x, y, z, c, I, r in J['lamps']: s.lamp(x, y, z, c, I, r) if c[2] < .5 else lamp(x, y, z, c, I, r, .6)
pts = [(x, y) for y in range(H) for x in range(W) if OP[y, x]]; rg.shuffle(pts); got = []
for x, y in pts:
    t = THEMES[TN[TD[y, x]]]; px, pz = X(x + .5), Z(y + .5)
    if any((px - a) ** 2 + (pz - b) ** 2 < max(t[4], q_) ** 2 and abs(FL[y, x] - e) < 9 for a, b, e, q_ in got): continue
    got.append((px, pz, FL[y, x], t[4])); c, I, r = t[3][len(got) % len(t[3])]; up = min(HI[y, x] * .55, 2.7 if HI[y, x] < 9 else 5.5); lamp(px, FL[y, x] + up, pz, c, I, r * (1.35 if HI[y, x] > 9 else 1))
for x, y, z, c, I, r in J.get('glows') or []: s.lamp(x, y, z, c, I, r)
if J.get('sky'):
    for h, I in ((2, 1.6), (-24, 1.0), (-52, .6)): s.lamp(0, float(gy[-1]) + h, 0, COLD, I, 60)
    s.lamp(0, 5, 0, RED, 1.5, 44); s.lamp(0, 22, 0, AMB, .8, 40)
for y, x in zip(*np.where(WET == 2)): lamp(X(x + .5), FL[y, x] + 2.4, Z(y + .5), RED, 1.6, 17, .3)

# ---------------------------------------------------------------- the skin of the rock
P, N, T = kit.skin(f, S, gx[0], gy[0], gz[0]); c = P[T].mean(1); cg = floor_at(c[:, 0], c[:, 2]); nn = N[T].mean(1); inside = nd.map_coordinates(D, [(c[:, 2] - gz[0]) / S, (c[:, 0] - gx[0]) / S], order=1) > 1.6
T = T[(c[:, 1] > cg - .5) & ~((nn[:, 1] > .5) & (c[:, 1] < cg + .6)) & ~(inside & (c[:, 1] < cg + 1.4)) & (np.abs(c[:, 2] - (Z(0) + Z(H)) / 2) < H * C / 2 + .5) & (np.abs(c[:, 0] - (X(0) + X(W)) / 2) < W * C / 2 + .5)]
blur = nd.gaussian_filter((f > 0).astype(np.float32), 1.5)
def ao(P_, N_): return np.clip(nd.map_coordinates(blur, [(P_[:, 1] - gy[0] + N_[:, 1] * 1.3) / S, (P_[:, 2] - gz[0] + N_[:, 2] * 1.3) / S, (P_[:, 0] - gx[0] + N_[:, 0] * 1.3) / S], order=1, mode='nearest') * 1.55 - .1, .34, 1)
c = P[T].mean(1); nn = N[T].mean(1) * [1, 0, 1]; CF = kit.fill_out(CE, OP); t = theme_at(c[:, 0], c[:, 2], 1.6); e = c + nn * 2.2; e = e + np.stack([kit.noise(c, 2.4, 3), c[:, 1] * 0, kit.noise(c, 2.4, 4)], 1) * 1.1
_y, _x = np.where(OP); qx, qz, qc, qf, qt = X(_x + .5), Z(_y + .5), CE[_y, _x], FL[_y, _x], TD[_y, _x]                                                   # a wall wears the stone of the nearest room that is as high as the wall
for i in range(0, len(c), 4000):
    m = slice(i, i + 4000); d = np.maximum(np.abs(e[m, 0, None] - qx) - C / 2, 0) ** 2 + np.maximum(np.abs(e[m, 2, None] - qz) - C / 2, 0) ** 2 + 30 * np.maximum(0, c[m, 1, None] - qc - 1.5) + 30 * np.maximum(0, qf - 2.5 - c[m, 1, None]); t[m] = qt[d.argmin(1)]
t = band(t, c[:, 1], c[:, 0], c[:, 2])
from scipy.spatial import cKDTree
_mn, _mx = np.full(len(P), 99), np.full(len(P), -1); np.minimum.at(_mn, T.reshape(-1), np.repeat(t, 3)); np.maximum.at(_mx, T.reshape(-1), np.repeat(t, 3)); seam = P[_mx > _mn]; ST = cKDTree(seam) if len(seam) else None
s.ao = lambda P_, N_: ao(P_, N_) * (1 if ST is None else .3 + .7 * np.clip(ST.query(P_, distance_upper_bound=3)[0] / 2.2, 0, 1))                # where two stones meet the wall is dark: no saw-tooth seam
for k in np.unique(t):
    I = T[t == k]; u, inv = np.unique(I, return_inverse=True); s.tri(THEMES[TN[k]][0], P[u], inv.reshape(-1, 3), N=N[u])
s.ao = ao

# ---------------------------------------------------------------- what grows in the rock
def roof(x, z):
    j, i = int(round((z - gz[0]) / S)), int(round((x - gx[0]) / S)); y0 = float(floor_at(np.array([x]), np.array([z]))[0]); col = f[:, j, i]; k = int((y0 + 1.5 - gy[0]) / S) + 1
    while k < len(gy) - 1 and col[k] > 0: k += 1
    return gy[k], y0
def drip(k, x, y, z, prof, seg=9, wob=.14, seed=0, emit=None):
    pr = np.array(prof, float); n = len(pr) - 1
    def g(u, v): i = v * n; r = np.interp(i, range(n + 1), pr[:, 0]); h = np.interp(i, range(n + 1), pr[:, 1]); a = -u * 2 * np.pi; m = 1 + wob * kit.noise(np.stack([np.cos(a) * 2 + x, h * .5 + y, np.sin(a) * 2 + z], 1), 2.2, seed); return np.stack([x + np.cos(a) * r * m, y + h, z + np.sin(a) * r * m], 1)
    s.grid(k, g, seg, n, flip=True, emit=emit)
def shard(x, y, z, v, h, col, g=.9):
    v = np.array(v, float); v /= np.linalg.norm(v); a = np.cross(v, [.21, .3, 1]); a /= np.linalg.norm(a); b = np.cross(a, v); V = CR[0]; I = CR[2].reshape(-1); Q = (np.array([x, y, z]) + (V[:, :1] * a * .8 + V[:, 1:2] * v + V[:, 2:] * b * .8) * h)[I]; n = np.cross(Q[1::3] - Q[::3], Q[2::3] - Q[::3]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; e = np.repeat(.22 + .78 * np.clip(n @ np.array([.45, .55, .7]) * .5 + .5, 0, 1) ** 1.8, 3)   # (each face its own shade: a cut stone)
    s.tri('shard', Q, np.arange(len(Q)), uv=CR[1][I], emit=np.array(col)[None] * (e * (.55 + .45 * np.clip(V[I, 1], 0, 1)) * g)[:, None])
def gone(x, z): j, i = int((z - Z0) // C), int((x - X0) // C); return not (0 <= i < W and 0 <= j < H and OP[j, i])
VC = [(.62, .55, 1), (.45, .82, 1), (.85, .5, 1), (.5, 1, .92)]; closed = nd.binary_dilation(OP, np.ones((3, 3), bool)) & ~OP
for y in range(H):
    for x in range(W):
        if not OP[y, x]: continue
        t = THEMES[TN[TD[y, x]]]; hh = HI[y, x]; k = t[0]; cx, cz = X(x + .5), Z(y + .5)
        for _ in range(0 if J.get('sky') else 3):                              # stalactites
            if rg.random() > t[5] * .55: continue
            a, b = cx + rg.uniform(-1.6, 1.6), cz + rg.uniform(-1.6, 1.6); yr, y0 = roof(a, b); L = min(yr - y0 - 2.7, rg.uniform(.5, 1.9) * (1 + max(0, hh - 6) * .09)); r = rg.uniform(.1, .2) + L * .06
            if L > .4: drip(k, a, yr + .5, b, [(.02, -L - .5), (r * .5, -L * .6), (r, -L * .25), (r * 2.4, .1)], 6, seed=x)
        if t[6] == 'worms' and rg.random() < .75:
            for _ in range(3 if hh > 9 else 5): a, b = cx + rg.uniform(-1.7, 1.7), cz + rg.uniform(-1.7, 1.7); yr, y0 = roof(a, b); L = rg.uniform(.12, .5); s.box('glow', a, yr - L - .1, b, .07 + hh * .003, L, .07 + hh * .003, emit=(.25, .95, .8))
        if t[6] == 'roots' and rg.random() < .5: a, b = cx + rg.uniform(-1.6, 1.6), cz + rg.uniform(-1.6, 1.6); yr, y0 = roof(a, b); L = min(yr - y0 - 2.5, rg.uniform(1, 3)); (drip('dirtf', a, yr + .4, b, [(.02, -L), (.05, -L * .6), (.1, 0)], 5, wob=.5, seed=y) if L > .5 else None)
        if t[6] == 'crystals':
            for _ in range(5):                                                 # out of the roof and the walls' tops, never into the walk
                a, b = cx + rg.uniform(-1.7, 1.7), cz + rg.uniform(-1.7, 1.7); yr, y0 = roof(a, b); hs = min(rg.uniform(.7, 2.6), (yr - y0 - 2.6) * .95)
                if hs > .4: shard(a, yr + .3, b, (rg.uniform(-.5, .5), -1, rg.uniform(-.5, .5)), hs, VC[rg.integers(4)])
SIDES = [(1, 0), (-1, 0), (0, 1), (0, -1)]; isop = lambda x, y: 0 <= x < W and 0 <= y < H and OP[y, x]
for y in range(H):                                                             # the walls' feet: outside the square's line
    for x in range(W):
        if not OP[y, x] or WET[y, x]: continue
        t = THEMES[TN[TD[y, x]]]; h0 = float(FL[y, x])
        for dx, dz in SIDES:
            if isop(x + dx, y + dz) or not (0 <= x + dx < W and 0 <= y + dz < H): continue
            for _ in range(2):
                u = rg.uniform(-1.6, 1.6); o = rg.uniform(.35, .8); a, b = X(x + .5) + dx * (C / 2 + o) + (u if dz else 0), Z(y + .5) + dz * (C / 2 + o) + (u if dx else 0)
                if t[6] == 'basalt': r = rg.uniform(.3, .5); hh = rg.uniform(.6, 3.6); ang = rg.uniform(0, 1); s.lathe('basalt', a + dx * .15, h0 - .2, b + dz * .15, [(r, 0), (r, hh), (0, hh + .08)], 6, smooth=False)
                elif t[6] == 'crystals' and rg.random() < .7: shard(a, h0 - .1, b, (-dx * .35 + rg.uniform(-.3, .3), 1, -dz * .35 + rg.uniform(-.3, .3)), rg.uniform(.8, 2.6), VC[rg.integers(4)])
                elif rg.random() < t[5] * .45: hh = rg.uniform(.5, 1.9); drip(t[0], a, h0 - .1, b, [(.16 + hh * .16, 0), (.1 + hh * .08, hh * .35), (.02, hh)], 7, seed=x + y)
        # mine timbers, brick ribs, the old road's marble gates: across a passage two squares wide, their posts outside it
        if t[6] in ('mine', 'ribs', 'marble') and HI[y, x] < 9:
            for dx, dz in ((1, 0), (0, 1)):
                if (y if dx else x) % (2 if t[6] == 'mine' else 3): continue
                if not isop(x + dx, y + dz) or isop(x - dx, y - dz) or isop(x + 2 * dx, y + 2 * dz) or FL[y + dz, x + dx] != h0 or WET[y + dz, x + dx]: continue
                mx, mz = X(x + .5 + dx * .5), Z(y + .5 + dz * .5); hw = C + .22; ry = 0 if dx else math.pi / 2; wd = {'mine': (.34, 'wood', 3.7), 'ribs': (.7, 'brick', 4.0), 'marble': (.75, 'marble', 4.1)}[t[6]]
                for sg in (-1, 1): s.box(wd[1], mx + dx * sg * hw, h0, mz + dz * sg * hw, wd[0], wd[2], wd[0], ry + (.05 * sg if t[6] == 'mine' else 0), sub=1.75)
                s.box(wd[1], mx, h0 + wd[2], mz, hw * 2 + .7, wd[0] * 1.05, wd[0] * 1.1, ry, sub=1.75, bottom=True)
                if t[6] == 'mine' and (x + y) % 4 < 2: lx, lz = mx + dx * hw * .7, mz + dz * hw * .7; s.box('glow', lx, h0 + 2.95, lz, .24, .38, .24, emit=(1, .72, .3), bottom=True); s.box('wood', lx, h0 + 3.33, lz, .06, .4, .06); lamp(lx - dx * .4, h0 + 2.7, lz - dz * .4, AMB, 1.0, 14)
                if t[6] == 'marble':
                    for sg in (-1, 1): shard(mx + dx * sg * (hw - .1), h0 + wd[2] - .15, mz + dz * sg * (hw - .1), (-dx * sg * .3, 1, -dz * sg * .3), .1, VC[1])
def deco(e):
    x, y, z = e['x'], e['y'], e['z']; j, i = int((z - Z0) // C), int((x - X0) // C); k = THEMES[TN[TD[j, i]]][0]
    if e['t'] == 'mite':
        h, r = e['h'], e['r']; drip(k, x, y - .1, z, [(r * 1.12, 0), (r * .8, h * .1), (r * .62, h * .25), (r * .5, h * .5), (r * .3, h * .78), (.04, h)], 12, seed=i)
        for a in range(4): t = a * 1.7 + i; hh = h * rg.uniform(.2, .45); drip(k, x + math.cos(t) * r * .95, y - .1, z + math.sin(t) * r * .95, [(.34, 0), (.22, hh * .4), (.03, hh)], 7, seed=a)
        yr, _ = roof(x, z); L = min(yr - y - h - .5, h * .7); (drip(k, x, yr + .6, z, [(.03, -L), (r * .28, -L * .6), (r * .5, -L * .2), (r * 1.3, .2)], 9, seed=j) if L > .6 else None)
    if e['t'] == 'needle':                                                     # dripstone from the floor to the roof, 3 x 3 squares at its foot
        yr, _ = roof(x, z); T_ = yr - y + 1.5; pr = [(1.0, -.3), (.8, .3), (.72, .9), (.74, 2), (.55, 4), (.6, 5.4), (.4, 8), (.46, 10), (.32, 14)]; r = e['r']; m = T_ - 14
        pr += [(.39, 14 + m * .08), (.29, 14 + m * .25), (.35, 14 + m * .42), (.3, 14 + m * .55), (.46, 14 + m * .72), (.55, 14 + m * .82), (.9, 14 + m * .93), (1.5, T_)]; drip('flow', x, y, z, [(a * r, b) for a, b in pr], 30, .15, 2)
        for a in range(10): t = a * .628 + .3; q_ = rg.uniform(4.1, 4.6); hh = rg.uniform(1.6, 3.8); drip('flow', x + math.cos(t) * q_, y - .1, z + math.sin(t) * q_, [(.5, 0), (.32, hh * .45), (.05, hh)], 8, seed=a)
        for hh, col in ((9, AMB), (20, COLD), (31, CY)): s.lamp(x + 7, y + hh, z + 6, col, 1.3, 30); s.lamp(x - 8, y + hh, z - 5, col, 1.0, 30)
for e in J['extras']: deco(e) if e['t'] != 'spring' else None

os.makedirs(OUT, exist_ok=True); y0, y1 = -4, float(gy[-1]) + 1; m = max(abs(X(0)), 1); BX = ((X(0) - 6, y0, Z(0) - 6), (X(W) + 6, y1, Z(H) + 6)); s.write(os.path.join(OUT, 'cave_%s.glb' % KEY), BX, 'cave_' + KEY, solid=lambda k: k not in ('glow', 'shard'))
json.dump({'about': 'written by bake-caves.py: lamps [x, y, z, colour, strength, reach], springs [x, z, face, top, foot, wide], y0 / h = where the model stands and how high it is', 'y0': y0, 'h': round(y1 - y0, 2), 'lamps': real, 'springs': springs}, open(os.path.join(DIR, KEY + '.out.json'), 'w'), separators=(',', ':'), default=float)
print('lamps', len(real), 'rock', len(T), 'h', round(y1 - y0, 2), {k: sum(len(q[0]) for q in v) // 3 for (k, _), v in s.q.items()})
