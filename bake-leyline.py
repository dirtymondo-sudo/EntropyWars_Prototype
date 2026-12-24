#!/usr/bin/env python3
"""bake-leyline.py: THE LEY LINE'S STONES (2026-12-24, mondo: "Yes, build the Ley Line" = "stone gates along the line and a tall ring"), built in metres in code (numpy, no
Blender) with bake-babel.py's kit. The builders are the ones of Göbekli Tepe (mondo 11-20: "ancient right? or at least one of the early civilizations"): hewn grey stone,
T-headed pillars with arms, belts and collars, the tell's own signs (the H, the crescent, the disc). The light is the Line's gold.
Frame: the Line runs along X, y up, the origin = the foot's middle at the Line's own level. Notes: docs/notes/areas-complexes.md "THE LEY LINE, THE GATES + THE RING".
  python3 bake-leyline.py <dir with the Horror_* sheets> <out dir> [names]
THE GRID RULE: an upright, a pillar, a wall fills whole 3.5 m squares; the bed is two squares wide and a piece of it four long (districts/Y-room.js lays the same squares)."""
import sys, os, math, random, importlib.util
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); _s = importlib.util.spec_from_file_location('kit', os.path.join(HERE, 'bake-babel.py')); K = importlib.util.module_from_spec(_s); _s.loader.exec_module(K)
C, pi = 3.5, math.pi

def light_sheet():
    """the Line's light: gold streaks that run along it, white in the middle of the flow (tiles both ways)"""
    W, H = 256, 128; y, x = np.mgrid[0:H, 0:W].astype(float); rnd = random.Random(7); v = np.zeros((H, W))
    for k in range(46):
        y0, x0, l, w, a = rnd.random() * H, rnd.random() * W, rnd.uniform(40, 130), rnd.uniform(1.2, 5), rnd.uniform(.25, .7); dy = np.abs((y - y0 - 3 * np.sin(2 * pi * (x / W + k * .37)) + H / 2) % H - H / 2); dx = np.abs((x - x0 + W / 2) % W - W / 2)
        v += a * np.exp(-(dy / w) ** 2) * np.clip(1 - dx / l, 0, 1)
    v = np.clip(v, 0, 1.15)[..., None]; a, b, c = np.array([186, 112, 22.]), np.array([255, 190, 64.]), np.array([255, 244, 200.])
    return Image.fromarray(np.uint8(np.where(v < .5, a + (b - a) * v * 2, b + (c - b) * np.clip(v * 2 - 1, 0, 1))))
def beam_sheet():
    W, H = 64, 256; y, x = np.mgrid[0:H, 0:W].astype(float); u = np.abs(x - 31.5) / 32; f = np.clip(y / H, 0, 1) ** 1.2 * np.clip((H - y) / 70, .07, 1)   # (nearly clear for the first 9 m: it never hides who stands in the ring)
    al = (np.exp(-(u / .16) ** 2) * .8 + np.exp(-(u / .5) ** 2) * .32) * np.clip((1 - u) * 4, 0, 1) * f; core = np.exp(-(u / .16) ** 2)[..., None]
    return Image.fromarray(np.uint8(np.dstack([np.array([255, 190, 80.]) * (1 - core) + np.array([255, 246, 214.]) * core, 255 * np.clip(al, 0, 1)])), 'RGBA')
K.PRE = 'leyline'
K.MATS = {                                                # sheet, metres a tile, tint
    'stone': ('Horror_Stone_05', 5.25, 0xf4e6cc), 'cap': ('Horror_Stone_05', 7, 0xdcc8a8), 'base': ('Horror_Brick_09', 5.25, 0xf0dcc0), 'panel': ('Horror_Stone_07', 4, 0xe4d4b8), 'dark': ('Horror_Stone_07', 3, 0x8c7c68),
    'bed': ('Horror_Stone_07', 5.25, 0xb4a48c), 'glow': (None, 1, 0xf4a42c), 'light': (light_sheet, 7, 0xffffff)}
K.GAMMA = {'base': .6, 'stone': .85, 'cap': .85, 'panel': .8, 'dark': .9, 'bed': .8}; K.LIT = ('glow', 'light')
Geo = K.Geo

# ---------------------------------------------------------------- the hewn stone
def hewn(g, m, rings, seed, jit=.1, cham=.32, cap=None, under=False):
    """a stone hewn by hand: rings of eight corners (a rectangle with its corners knocked off) from the foot up, each corner a little out of true.
    rings = [(centre x, y, centre z, wide in x, deep in z) …]"""
    r = random.Random(seed); R = []
    for k, (x, y, z, w, d) in enumerate(rings):
        a, b = w / 2, d / 2; e = min(cham, a * .6, b * .6); j = jit if 0 < k else 0; q = [(-a + e, -b), (a - e, -b), (a, -b + e), (a, b - e), (a - e, b), (-a + e, b), (-a, b - e), (-a, -b + e)]
        R.append([np.array([x + u + r.uniform(-j, 0) * np.sign(u), y + (r.uniform(-j, j) if 0 < k else 0), z + v + r.uniform(-j, 0) * np.sign(v)]) for u, v in q])
    for (A, ca), (B, cb) in zip(list(zip(R, rings))[:-1], list(zip(R, rings))[1:]):
        o = np.array([(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2, (ca[2] + cb[2]) / 2])
        for i in range(8):
            j = (i + 1) % 8; h = (A[i] + A[j] + B[i] + B[j]) / 4 - o
            for tri in ((A[i], A[j], B[j]), (A[i], B[j], B[i])): g.face(m, tri, h if abs(cb[1] - ca[1]) > .02 else [0, np.sign(cb[3] - ca[3]) * -1, 0])
    if under: g.face(m, R[0], [0, -1, 0])
    top = R[-1]; c = sum(top) / 8 + np.array([0, .06, 0])
    for i in range(8): g.face(cap or m, [c, top[i], top[(i + 1) % 8]], [0, 1, 0])
def lying(g, m, x, y, z, L, h, w, seed, jit=.1):
    """a lintel: a hewn stone L long along z, h high, w wide in x, y = its underside"""
    r = random.Random(seed); S = 6; R = []; e = .3
    for k in range(S + 1):
        t = z - L / 2 + L * k / S; f = .92 if k in (0, S) else 1; q = [(-w / 2 + e, 0), (w / 2 - e, 0), (w / 2, e), (w / 2, h - e), (w / 2 - e, h), (-w / 2 + e, h), (-w / 2, h - e), (-w / 2, e)]
        R.append([np.array([x + u * f + r.uniform(-jit, jit) * .5, y + h / 2 + (v - h / 2) * f + r.uniform(-jit, jit) * (.5 if v > h / 2 else 0), t]) for u, v in q])
    for A, B in zip(R[:-1], R[1:]):
        o = (sum(A) + sum(B)) / 16
        for i in range(8):
            j = (i + 1) % 8
            for tri in ((A[i], A[j], B[j]), (A[i], B[j], B[i])): g.face(m, tri, sum(tri) / 3 - o)
    for A, s in ((R[0], -1), (R[-1], 1)): g.face(m, A, [0, 0, s])

# ---------------------------------------------------------------- the signs: o = a point on the stone, n = the way its face looks; u along it, v up; drawn proud of a dressed panel
def frame(o, n): n = np.asarray(n, float); return np.asarray(o, float), n, np.array([-n[2], 0, n[0]])
def bar(g, m, F, u, v, w, h, d=.07, back=0):
    o, n, t = F; P = lambda a, b, e: o + t * a + np.array([0, b, 0]) + n * e; x0, x1, y0, y1 = u - w / 2, u + w / 2, v - h / 2, v + h / 2
    g.face(m, [P(x0, y0, d), P(x1, y0, d), P(x1, y1, d), P(x0, y1, d)], n)
    for a, b, q in (((x0, y0), (x1, y0), [0, -1, 0]), ((x0, y1), (x1, y1), [0, 1, 0]), ((x0, y0), (x0, y1), -t), ((x1, y0), (x1, y1), t)): g.face(m, [P(*a, back), P(*b, back), P(*b, d), P(*a, d)], q)
def ring(g, m, F, u, v, r0, r1, a0=0, a1=2 * pi, d=.08, k=16):
    o, n, t = F; P = lambda r, a: o + t * (u + r * math.cos(a)) + np.array([0, v + r * math.sin(a), 0]) + n * d; A = [a0 + (a1 - a0) * q / k for q in range(k + 1)]
    for a, b in zip(A[:-1], A[1:]): g.face(m, [P(r0, a), P(r1, a), P(r1, b), P(r0, b)] if r0 > 0 else [P(0, 0), P(r1, a), P(r1, b)], n)
def sign(g, F, kind, u, v, s=1, m='glow'):
    if kind == 'H': bar(g, m, F, u - .42 * s, v, .2 * s, 1.2 * s); bar(g, m, F, u + .42 * s, v, .2 * s, 1.2 * s); bar(g, m, F, u, v, .7 * s, .2 * s)
    elif kind == 'I': bar(g, m, F, u, v + .5 * s, 1.1 * s, .2 * s); bar(g, m, F, u, v - .5 * s, 1.1 * s, .2 * s); bar(g, m, F, u, v, .2 * s, .9 * s)
    elif kind == 'disc': ring(g, m, F, u, v, .42 * s, .62 * s); ring(g, m, F, u, v, 0, .2 * s, k=8)
    elif kind == 'moon': ring(g, m, F, u, v + .15 * s, .42 * s, .64 * s, pi * 1.05, pi * 1.95, k=10); ring(g, m, F, u, v + .22 * s, 0, .2 * s, k=8)
    elif kind == 'steps':
        for q in range(3): bar(g, m, F, u, v + (q - 1) * .42 * s, (1.2 - q * .34) * s, .18 * s)
    elif kind == 'wave':
        for q in range(4): bar(g, m, F, u + (.16 if q % 2 else -.16) * s, v + (q - 1.5) * .3 * s, .72 * s, .16 * s)
SIGNS = ['H', 'disc', 'steps', 'moon', 'wave', 'I']
def panel(g, F, w, y0, y1, first, s=1, step=1.75, lit=True):
    """a dressed strip down a rough stone with a run of signs in it, a thin line of light down either edge"""
    bar(g, 'panel', F, 0, (y0 + y1) / 2, w, y1 - y0, .06, -.35); G = (F[0] + F[1] * .06, F[1], F[2]); n = int((y1 - y0 - .3) // step)
    for k in range(n): sign(g, G, SIGNS[(first + k) % 6], 0, y0 + (y1 - y0) * (k + .5) / n, s * .82)
    if lit:
        for u in (-1, 1): bar(g, 'glow', G, u * (w / 2 - .14), (y0 + y1) / 2, .08, y1 - y0 - .3, .03)

# ---------------------------------------------------------------- the pieces
def upright(g, z, h, seed, face, first):
    """a gate's leg on its own square: a plinth that fills it, a hewn monolith, its signs on both faces and on the side that looks on the Line"""
    g.box('base', 0, -2.2, z, 3.5, 3.1, 3.5); g.box('cap', 0, .9, z, 3.3, .28, 3.3)
    hewn(g, 'stone', [(0, 1.1, z, 3.0, 3.0), (0, 3.4, z, 2.92, 2.95), (.03, 6, z, 2.75, 2.8), (0, h - 1.6, z, 2.66, 2.66), (0, h + .05, z, 2.8, 2.8)], seed)
    for s in (-1, 1): panel(g, frame((s * 1.36, 0, z), (s, 0, 0)), 1.5, 2.0, h - .9, first + (s > 0))
    panel(g, frame((0, 0, z + face * 1.36), (0, 0, face)), 1.2, 2.0, h - 1.4, first + 2, .85)
def gate(sp=5.25, h=10.5, seed=1, second=True):
    """THE GATE over the Line: two legs on the squares beside the bed, a lintel across, a second smaller stone on it; the sun disc looks both ways"""
    g = Geo(); L = 2 * sp + 3.9
    for s in (-1, 1): upright(g, s * sp, h, seed + (s > 0), -s, seed + (s > 0) * 3)
    lying(g, 'cap', 0, h, 0, L, 2.3, 3.3, seed + 5)
    if second: lying(g, 'stone', 0, h + 2.22, 0, L * .62, 1.5, 2.6, seed + 6); lying(g, 'cap', 0, h + 3.65, 0, L * .3, 1.0, 2.0, seed + 7)
    for s in (-1, 1):
        F = frame((s * 1.62, h, 0), (s, 0, 0)); ring(g, 'panel', F, 0, 1.15, 0, 1.06, d=.12, k=20); G = (F[0] + F[1] * .1, F[1], F[2]); ring(g, 'glow', G, 0, 1.15, .74, .95, k=20); ring(g, 'glow', G, 0, 1.15, 0, .3, k=10)
        for q in range(8): a = q * pi / 4; ring(g, 'glow', G, .52 * math.cos(a), 1.15 + .52 * math.sin(a), 0, .09, k=6)
        for u in (-1, 1):
            bar(g, 'glow', G, u * (sp * .5 + .55), 1.15, sp - 1.6, .12, .04)
            for k in range(int(sp // 2.4)): sign(g, G, ['moon', 'H', 'disc'][k % 3], u * (2.4 + k * 2.1), 1.15, .72)
    return g
def broken_gate():
    """a gate that lost its lintel: one leg whole, the other snapped, the stones lying at its foot on its own square"""
    g = Geo(); upright(g, -5.25, 10.5, 31, 1, 1); z = 5.25; g.box('base', 0, -2.2, z, 3.5, 3.1, 3.5); g.box('cap', 0, .9, z, 3.3, .28, 3.3)
    hewn(g, 'stone', [(0, 1.1, z, 3.0, 3.0), (0, 3.4, z, 2.9, 2.95), (.05, 5.2, z + .05, 2.6, 2.7), (.3, 6.6, z + .3, 1.7, 1.6)], 33, jit=.3)
    for s in (-1, 1): panel(g, frame((s * 1.36, 0, z), (s, 0, 0)), 1.5, 2.0, 4.9, 2 + s)
    lying(g, 'cap', 0, 10.5, -4.6, 4.6, 2.2, 3.2, 35, .3); return g
def pillar(h=13.5, seed=1):
    """A PILLAR OF THE RING: the tell's own T-pillar, giant (its foot fills one square): a T head, arms bent down its flanks to hands over a belt, a collar with the moon and
    the disc. It looks along +X, at the ring's middle"""
    g = Geo(); g.box('base', 0, -2.2, 0, 3.5, 3.1, 3.5); g.box('cap', 0, .9, 0, 3.36, .3, 3.36); t = h - 3.0
    hewn(g, 'stone', [(0, 1.15, 0, 3.1, 2.1), (0, 4, 0, 3.0, 2.02), (0, 7.5, 0, 2.86, 1.96), (0, t + .3, 0, 2.8, 1.9)], seed, .07, .22)
    hewn(g, 'cap', [(.25, t, 0, 4.2, 2.35), (.3, t + .9, 0, 5.1, 2.5), (.3, t + 2.3, 0, 5.2, 2.5), (.25, h, 0, 4.7, 2.25)], seed + 1, .09, .3, None, True)
    for s in (-1, 1):                                                                                    # the arms on its flanks: down from the shoulder, bent, the hand to the front
        o = np.array([0, 0, s * .98]); n = np.array([0, 0, s * 1.0]); X, Y = np.array([1., 0, 0]), np.array([0, 1., 0]); q = lambda pts: [o + X * a + Y * b + n * .12 for a, b in pts]
        for pts in ([(-.62, t - .5), (-.18, t - .5), (-.55, 5.1), (-1.0, 5.3)], [(-1.0, 5.3), (-.55, 5.1), (1.35, 4.0), (1.35, 4.5)]):
            P = q(pts); g.face('panel', P, n)
            for a, b in zip(P, P[1:] + P[:1]): g.face('panel', [a - n * .25, b - n * .25, b, a], (a + b) / 2 - sum(P) / 4)
        F = frame((0, 0, s * .98), n); bar(g, 'panel', F, 0, 3.1, 2.7, .75, .1, -.3); G = (F[0] + n * .1, n, F[2])
        for k in range(4): sign(g, G, 'HI'[k % 2], -.96 + k * .64, 3.1, .42)
        G = (np.array([.3, t + 1.6, s * 1.2]), n, F[2]); ring(g, 'panel', G, 0, 0, 0, 1.0, d=.08, k=20); G = (G[0] + n * .08, n, G[2]); sign(g, G, ['disc', 'moon', 'steps', 'wave'][seed % 4], 0, 0, 1.25)
    F = frame((1.38, 0, 0), (1, 0, 0)); bar(g, 'panel', F, 0, 3.1, 1.7, .75, .14, -.3); panel(g, F, 1.0, 5.6, t - 1.9, seed, .7, 1.5)
    G = (F[0], F[1], F[2]); ring(g, 'panel', G, 0, t - .9, 0, .8, d=.1, k=16); sign(g, (F[0] + F[1] * .08, F[1], F[2]), 'moon', 0, t - .9, 1.0)
    for u in (-.22, .22):
        for k in range(3): bar(g, 'panel', F, u + (k - 1) * .13, 4.3, .1, .55, .16, -.2)               # the fingers over the belt
    return g
def bed(n=4, kerb=True):
    """n SQUARES OF THE LINE: a trough of dressed slabs with the light running down it, ribs across it, a kerb of blocks down both sides inside its two squares"""
    g = Geo(); r = random.Random(5); L = n * C; X0 = -L / 2
    flat = lambda m, x0, x1, z0, z1, y: g.face(m, [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [0, 1, 0])
    flat('bed', X0, -X0, -3.1, 3.1, .03); flat('light', X0, -X0, -1.45, 1.45, .07)
    for s in (-1, 1):
        flat('glow', X0, -X0, s * 2.32 - .07, s * 2.32 + .07, .06); g.box('panel', 0, 0, s * 1.6, L, .16 if kerb else .08, .28)
        x = X0 if kerb else -X0
        while x < -X0 - .01: w = min(-X0 - x, r.choice([1.4, 1.75, 2.1])); w = -X0 - x if -X0 - x - w < .8 else w; g.box('cap' if r.random() < .4 else 'stone', x + w / 2, -.3, s * 3.22, w - .05, .3 + r.uniform(.34, .46), .54); x += w
        for k in range(n): x = X0 + C * (k + .5); g.box('glow', x, .03, s * 2.0, .5, .04, .08); g.box('glow', x, .03, s * 2.62, .5, .04, .08)
    for k in range(n): g.box('panel', X0 + C * k + .2, 0, 0, .3, .13 if kerb else .08, 3.0)
    return g
def wall(levels):
    """THE CUT'S WALL, one square of it: coursed stone against the bank, a coping at the bank's own height"""
    g = Geo(); r = random.Random(levels); h = levels * 1.75; g.box('base', 0, -.4, -.15, 3.5, h + .3, .3); x = -1.75
    while x < 1.74: w = min(1.75 - x, r.uniform(.9, 1.5)); w = 1.75 - x if 1.75 - x - w < .6 else w; g.box('cap', x + w / 2, h - .12, -.2, w - .04, .3 + r.uniform(0, .1), .56); x += w
    if levels > 1: g.box('panel', 0, 1.6, -.17, 3.5, .22, .36)
    return g
def floor():
    """THE RING'S FLOOR (nine squares across, its corners the pillars'): rings of dressed stone round the crossing, the Line through its middle, a ray to every stone"""
    g = Geo(); A = [2 * pi * k / 48 for k in range(49)]
    g.sweep('dark', [(15.5, .02), (.01, .02)], A)
    for m, r0, r1, y in (('panel', 13.7, 15.6, .05), ('glow', 13.2, 13.42, .055), ('bed', 9.2, 13.0, .035), ('panel', 8.3, 9.2, .05), ('glow', 7.85, 8.05, .055), ('bed', 3.9, 7.7, .035), ('panel', 3.0, 3.9, .07), ('light', 1.1, 3.0, .065), ('dark', 0, 1.1, .08)):
        g.sweep(m, [(r1, y), (max(r0, .01), y)], A)
    g.face('light', [(-15.75, .075, -1.0), (-3.2, .075, -1.0), (-3.2, .075, 1.0), (-15.75, .075, 1.0)], [0, 1, 0]); g.face('light', [(3.2, .075, -1.0), (15.75, .075, -1.0), (15.75, .075, 1.0), (3.2, .075, 1.0)], [0, 1, 0])
    for s in (-1, 1):
        for x0, x1 in ((-15.75, -3.7), (3.7, 15.75)): g.face('panel', [(x0, .085, s * 1.0), (x1, .085, s * 1.0), (x1, .085, s * 1.3), (x0, .085, s * 1.3)], [0, 1, 0])
    for k in range(12):
        a = pi / 12 + k * pi / 6; c, s = math.cos(a), math.sin(a); q = lambda r, w: (c * r - s * w, .075, s * r + c * w); g.face('glow', [q(4.1, -.09), q(13.2, -.09), q(13.2, .09), q(4.1, .09)], [0, 1, 0])
        for r, w in ((10.9, .55), (5.9, .4)): g.face('glow', [q(r - .1, -w), q(r + .1, -w), q(r + .1, w), q(r - .1, w)], [0, 1, 0])
    return g
def beam():
    P, N, U, T = [], [], [], []
    for a in (0, pi / 3, 2 * pi / 3):
        b = len(P); c, s = math.cos(a), math.sin(a)
        for u, v in ((-1, 0), (1, 0), (1, 1), (-1, 1)): P.append(np.array([c * u * 2.2, v * 46, s * u * 2.2])); N.append(np.array([0, 1., 0])); U.append(((u + 1) / 2, 1 - v))
        T.extend([b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2])
    return [P, N, U, T]
def tower():
    """THE WATCH TOWER: two squares by two, three levels up (5.25 m), a flight of three squares up its south side; the open top is the lookout. The origin = the tower's middle"""
    g = Geo(); H = 5.25
    hewn(g, 'base', [(0, -2, 0, 7.0, 7.0), (0, 1.75, 0, 6.98, 6.98), (0, 3.5, 0, 6.98, 6.98), (0, H - .02, 0, 6.96, 6.96)], 3, .03, .12, 'bed')
    for x, z, w, d in ((0, -3.5, 7.4, .4), (-3.5, 0, .4, 7.0), (3.5, 0, .4, 7.0)): g.box('cap', x, H - .3, z, w, 1.2, d)
    for x, z in ((-3.5, -3.5), (3.5, -3.5), (-3.5, 3.5), (3.5, 3.5)): hewn(g, 'stone', [(x, H - .4, z, .8, .8), (x, H + 1.2, z, .74, .74), (x, H + 1.7, z, .5, .5)], int(x * 7 + z + 50), .05, .15)
    n = 18
    for k in range(n): y = H * (k + 1) / n; z = 3.5 + 10.5 * (1 - (k + 1) / n); g.box('panel' if k % 6 else 'cap', 0, y - 1.2, z + 10.5 / n / 2, 6.96, 1.2, 10.5 / n + .02)
    for s in (-1, 1):                                                                                    # the flight's two sides, down to the ground
        for k in range(n): y = H * (k + 1) / n; z = 3.5 + 10.5 * (1 - (k + 1) / n); g.face('base', [(s * 3.49, -1.5, z), (s * 3.49, -1.5, z + 10.5 / n), (s * 3.49, y - .3, z + 10.5 / n), (s * 3.49, y - .3, z)], [s, 0, 0])
        panel(g, frame((s * 3.5, 0, 0), (s, 0, 0)), 2.2, .9, 4.5, 2 + s, 1.1, 1.7)
    panel(g, frame((0, 0, -3.5), (0, 0, -1)), 2.2, .9, 4.5, 0, 1.1, 1.7); return g
def niche():
    """A SHRINE in the bank: one square deep, a hewn frame round a dressed recess, a sign over it. Opens to +Z"""
    g = Geo()
    for s in (-1, 1): hewn(g, 'stone', [(s * 1.4, -.6, 0, .75, 1.7), (s * 1.38, 1.4, 0, .7, 1.6), (s * 1.38, 2.75, 0, .72, 1.6)], 60 + s, .05, .12)
    g.box('panel', 0, -.6, -.72, 2.2, 3.4, .25); g.box('bed', 0, -.2, 0, 2.2, .26, 1.5)
    hewn(g, 'cap', [(0, 2.7, 0, 3.4, 1.8), (0, 3.2, 0, 3.5, 1.9), (0, 3.55, 0, 3.2, 1.6)], 63, .06, .14, 'cap', True)
    F = frame((0, 0, -.59), (0, 0, 1)); sign(g, F, 'disc', 0, 1.7, 1.1); bar(g, 'glow', F, 0, .75, 1.5, .08, .04); return g

def rest_house():
    """THE REST HOUSE at the West Mouth, three squares by three: the tell's enclosure, a ring of coursed stone with a bench round its foot, open to the sky, its way in to the west (-X)
    between two hewn uprights under a lintel. (The room's own `wall` rows stand inside its stone and stop the walker.)"""
    g = Geo(); d = pi / 9; A = [-pi + d + (2 * pi - 2 * d) * k / 32 for k in range(33)]
    g.sweep('base', [(4.95, -.8), (4.88, 2.6), (3.72, 2.6), (3.72, -.4)], A); g.sweep('cap', [(5.05, 2.55), (5.05, 2.95), (3.6, 2.95), (3.6, 2.55)], A); g.sweep('panel', [(5.0, 1.55), (5.02, 1.85), (4.8, 1.85)], A)
    B = [-pi + 2.2 * d + (2 * pi - 4.4 * d) * k / 28 for k in range(29)]; g.sweep('cap', [(3.8, .5), (3.02, .5), (3.0, .42), (3.08, -.2)], B)
    for s in (-1, 1): hewn(g, 'stone', [(-4.35, -.8, s * 1.75, 1.7, .95), (-4.35, 1.6, s * 1.75, 1.62, .9), (-4.35, 3.0, s * 1.75, 1.6, .9)], 70 + s, .05, .12); panel(g, frame((-5.16, 0, s * 1.75), (-1, 0, 0)), .55, .4, 2.7, 1 + s, .5, 1.1)
    lying(g, 'cap', -4.35, 3.0, 0, 5.0, .95, 1.9, 77, .06)
    F = frame((-5.28, 3.0, 0), (-1, 0, 0)); sign(g, F, 'disc', 0, .48, .62); [bar(g, 'glow', F, u * 1.25, .48, 1.2, .07, .04) for u in (-1, 1)]
    return g

ALL = {'ley_gate': lambda: gate(5.25, 10.5, 11), 'ley_gate_low': lambda: gate(5.25, 8.4, 21, False), 'ley_gate_broken': broken_gate, 'ley_gate_great': lambda: gate(8.75, 11.5, 41), 'ley_pillar_a': lambda: pillar(13.5, 4),
    'ley_pillar_b': lambda: pillar(12.2, 9), 'ley_bed': bed, 'ley_bed_1': lambda: bed(1), 'ley_bed_flat': lambda: bed(4, False), 'ley_wall_1': lambda: wall(1), 'ley_wall_2': lambda: wall(2), 'ley_ring_floor': floor, 'ley_watch_tower': tower, 'ley_niche': niche, 'ley_rest_house': rest_house}
if __name__ == '__main__':
    K.SHEETS, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[3:] or list(ALL) + ['ley_beam']:
        if n == 'ley_beam': K.cloud_sheet = beam_sheet; K.write(os.path.join(out, n + '.glb'), None, (2.2, 2.2), 0, 46, beam()); continue
        g = ALL[n](); P = np.array([p for q in g.q.values() for p in q[0]]); half = np.ceil(np.abs(P).max(0)[[0, 2]] * 10 + .5) / 10; y0, y1 = math.floor(P[:, 1].min() * 10 - .5) / 10, math.ceil(P[:, 1].max() * 10 + .5) / 10   # (a box a whisker over the model: the game sets it down by its box)
        K.write(os.path.join(out, n + '.glb'), g, tuple(half), y0, y1); print('   ', n, 'h', round(y1 - y0, 2), 'y', y0)
