#!/usr/bin/env python3
"""bake-babel.py: THE TOWER OF BABEL (2026-12-24, the Ley Line / Babel rebuild, step 1): a round HOLLOW tower, 150 m, its top in the clouds.
The approved plan: /mnt/project-files/leyline-babel-rebuild/PLAN.md; notes: docs/notes/areas-complexes.md "BABEL, THE HOLLOW TOWER".
Built in metres in code (numpy, no Blender). Frame: +X east, +Z south, y up, the origin = the tower's middle on the ground = a corner of four battle squares.
  python3 bake-babel.py <dir with the wall sheets> <out dir>
     -> babel_tower.glb (0..130 m), babel_crown.glb (the unfinished top, stands at y 130), babel_clouds.glb, babel_tower_far.glb (the horizon's light copy),
        babel_kiln.glb (7 x 7 squares), babel_brick_stack.glb (3 x 2 squares)
     + docs/areas/leylines/babel-foot.json: which squares are walked, at which level, and which are solid (districts/T.js reads it)
THE GRID RULE: every square a round wall touches is solid and wears a block (a plinth at a wall's foot, a parapet at a rim); every other square is whole and level."""
import sys, os, io, math, json, struct, random
import numpy as np
from PIL import Image
C, W8 = 3.5, math.pi                                     # a square; west
R1, R2, R3, RH = 52.5, 38.5, 24.5, 17.5                  # terrace 1, terrace 2, the drum's foot, the hall
TH, Y3 = 7.0, 21.0                                       # a terrace's height; where the upper drum begins
TIERS, TOPY = 11, 130.0
DH = (TOPY - Y3) / TIERS
drumR = lambda i: 21.6 - .85 * i                         # a tier's foot radius
WALL = 1.7                                               # the drum's wall
MATS = {                                                 # sheet, metres a tile, tint
    'sand': ('Horror_Wall_12', 5.25, 0xffe8c4), 'brick': ('Horror_Wall_04', 5.25, 0xf0b890), 'trim': ('Horror_Brick_01', 5.25, 0xffe0c0), 'base': ('Horror_Brick_09', 7, 0xe8d0b0),
    'dark': ('Horror_Stone_01', 5, 0xc09a74), 'floor': ('Horror_Stone_07', 7, 0xe8d8b8), 'blue': ('Horror_Wall_12', 3.5, 0x4a88e8), 'wood': ('Horror_Metal_12', 3, 0xb08860), 'glow': (None, 1, 0xdc700e), 'fire': (None, 1, 0xdc4808)}

class Geo:
    def __init__(s): s.q = {}
    def face(s, m, pts, hint, uv=None):
        """one flat polygon (convex), turned so that it faces `hint`"""
        P = [np.asarray(p, float) for p in pts]; n = np.zeros(3)
        for k in range(len(P)): n += np.cross(P[k] - P[0], P[(k + 1) % len(P)] - P[0])
        L = np.linalg.norm(n)
        if L < 1e-9: return
        n /= L; hint = np.asarray(hint, float)
        if n @ hint < 0: P = P[::-1]; n = -n; uv = uv[::-1] if uv else None
        t = MATS[m][1]
        if uv is None:
            if abs(n[1]) > .8: uv = [(p[0], p[2]) for p in P]
            else: h = np.array([-n[2], 0, n[0]]); h /= np.linalg.norm(h); uv = [(p @ h, -p[1]) for p in P]
        M = s.q.setdefault(m, [[], [], [], []]); b = len(M[0])
        for p, w in zip(P, uv): M[0].append(p); M[1].append(n); M[2].append((w[0] / t, w[1] / t))
        for k in range(1, len(P) - 1): M[3] += [b, b + k, b + k + 1]
    def box(s, m, x, y, z, w, h, d, ang=0, bottom=False, tilt=0, top=True):
        """foot middle x, y, z; w along the turned x axis; tilt = radians about the turned z axis"""
        ca, sa, ct, st = math.cos(ang), math.sin(ang), math.cos(tilt), math.sin(tilt); X = np.array([ca * ct, st, sa * ct]); Z = np.array([-sa, 0, ca]); Y = np.array([-ca * st, ct, -sa * st]); o = np.array([x, y, z])
        c = lambda a, b, e: o + X * a * w / 2 + Y * b * h + Z * e * d / 2
        for ax, q in ((X, lambda a, b, sg: c(sg, (b + 1) / 2, a)), (Z, lambda a, b, sg: c(a, (b + 1) / 2, sg))):
            for sg in (-1, 1): s.face(m, [q(-1, -1, sg), q(1, -1, sg), q(1, 1, sg), q(-1, 1, sg)], ax * sg)
        if top: s.face(m, [c(-1, 1, -1), c(1, 1, -1), c(1, 1, 1), c(-1, 1, 1)], Y)
        if bottom: s.face(m, [c(-1, 0, -1), c(1, 0, -1), c(1, 0, 1), c(-1, 0, 1)], -Y)
    def sweep(s, m, prof, A, caps=True):
        """a profile [(r, y) …] carried round the angles A; its outside is on the right of the way it runs (up the outside, in over the top)"""
        for k in range(len(prof) - 1):
            (r0, y0), (r1, y1) = prof[k], prof[k + 1]; L = math.hypot(r1 - r0, y1 - y0)
            if L < 1e-6: continue
            for a, b in zip(A[:-1], A[1:]):
                mid = (a + b) / 2; hn = ((y1 - y0) * math.cos(mid), -(r1 - r0), (y1 - y0) * math.sin(mid)); P = [pol(r0, a, y0), pol(r0, b, y0), pol(r1, b, y1), pol(r1, a, y1)]
                rr = max(r0, r1); s.face(m, P, hn, None if abs(y1 - y0) < abs(r1 - r0) * .5 else [(a * rr, -y0), (b * rr, -y0), (b * rr, -y1), (a * rr, -y1)])
        if caps and abs(A[-1] - A[0]) < 2 * math.pi - .01:
            for a, sg in ((A[0], 1), (A[-1], -1)): s.face(m, [pol(r, a, y) for r, y in prof], (math.sin(a) * sg, 0, -math.cos(a) * sg))
    def tris(s): return sum(len(M[3]) for M in s.q.values()) // 3

pol = lambda r, a, y: np.array([r * math.cos(a), y, r * math.sin(a)])
def bay(g, wall, P, N, hw, y0, y1, w, h, sill, depth, back=None, ring=None, segs=6):
    """a wall panel (P(u, v, d): u along, v up, d into the wall; N = the way it faces) with an arched opening w x h over a sill: a niche (back) or a hole"""
    f = lambda m, uvs, d=0.0, n=N: g.face(m, [P(u, v, d) for u, v in uvs], n, [(u + SH[0], -v) for u, v in uvs])
    SH = [P(0, y0, 0) @ np.array([-N[2], 0, N[0]])] if abs(N[1]) < .1 else [0]
    a, sp, b = w / 2, y0 + sill + h - w / 2, y0 + sill
    arch = [(-a * math.cos(math.pi * k / segs), sp + a * math.sin(math.pi * k / segs)) for k in range(segs + 1)]
    f(wall, [(-hw, y0), (-a, y0), (-a, y1), (-hw, y1)]); f(wall, [(a, y0), (hw, y0), (hw, y1), (a, y1)])
    if sill > 0: f(wall, [(-a, y0), (a, y0), (a, b), (-a, b)])
    for p, q in zip(arch[:-1], arch[1:]): f(wall, [p, q, (q[0], y1), (p[0], y1)])
    out = [(-a, b)] + arch + [(a, b)]; mid = P(0, (b + sp) / 2, depth / 2)
    for p, q in zip(out, out[1:] + out[:1]): c4 = [P(p[0], p[1], 0), P(q[0], q[1], 0), P(q[0], q[1], depth), P(p[0], p[1], depth)]; g.face(ring or wall, c4, mid - sum(c4) / 4)
    if back: f(back, [(-a, b), (a, b), (a, sp), (-a, sp)], depth); f(back, arch, depth)
    if ring:
        t, e = .42, -.16; o = [(-a - t, b)] + [(u * (1 + t / a), sp + (v - sp) * (1 + t / a)) for u, v in arch] + [(a + t, b)]
        for k in range(len(out) - 1):
            f(ring, [out[k], out[k + 1], o[k + 1], o[k]], e); c4 = [P(*o[k], 0), P(*o[k + 1], 0), P(*o[k + 1], e), P(*o[k], e)]; g.face(ring, c4, sum(c4) / 4 - mid)
def round_bay(g, wall, r0, r1, am, ha, y0, y1, face, **k):
    """one facet of a round wall, r0 at its foot, r1 at its top; face 1 = seen from outside, -1 = from inside"""
    ra, tg = np.array([math.cos(am), 0, math.sin(am)]), np.array([-math.sin(am), 0, math.cos(am)]); ch, rr = math.cos(ha), lambda v: r0 + (r1 - r0) * (v - y0) / (y1 - y0)
    bay(g, wall, lambda u, v, d: ra * (rr(v) * ch - d * face) + tg * u * rr(v) / r0 + np.array([0, v, 0]), ra * face, r0 * math.sin(ha), y0, y1, **k)
def flat_bay(g, wall, x0, x1, z, y0, y1, n, **k):
    """a panel of a straight wall along x at z, facing n (+1 south, -1 north)"""
    bay(g, wall, lambda u, v, d: np.array([(x0 + x1) / 2 + u, v, z - d * n]), np.array([0, 0, float(n)]), (x1 - x0) / 2, y0, y1, **k)
def arcs(r, cuts, width):
    """the round wall without its cuts [(a0, a1) …], each stretch in whole bays of about `width` m: [[angles] …]"""
    if not cuts: n = round(2 * math.pi * r / width); return [[2 * math.pi * k / n for k in range(n + 1)]]
    cuts = sorted(cuts); out = []
    for k, c in enumerate(cuts): a, b = c[1], cuts[(k + 1) % len(cuts)][0] + (2 * math.pi if k + 1 == len(cuts) else 0); n = max(1, round((b - a) * r / width)); out.append([a + (b - a) * q / n for q in range(n + 1)])
    return out
gate_cut = lambda r: (W8 - math.asin(7 / r), W8 + math.asin(7 / r))
south_cut = lambda r: (math.acos(7 / r), math.acos(-3.5 / r))          # squares -1..1: x -3.5 .. 7
east_cut = lambda r: (math.asin(-3.5 / r), math.asin(7 / r))           # z -3.5 .. 7

# ---------------------------------------------------------------- THE SQUARES (i, j from the tower's middle)
def squares():
    LV, SOLID, KIND = {}, set(), {}
    for j in range(-18, 19):
        for i in range(-18, 19):
            cs = [math.hypot(x * C, z * C) for x in (i, i + 1) for z in (j, j + 1)]; a, b = min(cs), max(cs)
            if a >= R1 - .01: continue
            if -1 <= i <= 1 and 13 <= j <= 15: LV[i, j] = 0; KIND[i, j] = 'stair'; continue
            if 9 <= i <= 11 and -1 <= j <= 1: LV[i, j] = 4; KIND[i, j] = 'stair'; continue
            if b <= RH: LV[i, j] = 0; KIND[i, j] = 'hall'; continue
            if -2 <= j <= 1 and i < 0: LV[i, j] = 0; KIND[i, j] = 'pass'; continue
            if b <= R1 - .7 and a >= R2 + .2 and not (-16 <= i <= -14 and j in (-4, -3, 2, 3)): LV[i, j] = 4; KIND[i, j] = 't1'; continue
            if b <= R2 - .7 and a >= R3 + .2: LV[i, j] = 8; KIND[i, j] = 't2'; continue
            SOLID.add((i, j)); LV[i, j] = 0 if b > R1 or a < RH else 4 if b > R2 else 8; KIND[i, j] = 'foot' if b > R1 else 'hallrim' if a < RH else 'rim1' if b > R1 - .7 else 'in2' if b > R2 else 'rim2' if b > R2 - .7 else 'in3' if b > R3 else 'core'
    for i in (-16, -15, -14):
        for j in (-4, -3, 2, 3): SOLID.add((i, j)); LV[i, j] = 0; KIND[i, j] = 'pylon'
    for i in range(-16, -14):
        for j in range(-2, 2): LV[i, j] = 0; KIND[i, j] = 'pass'
    # a parapet square that hides no wall (whole inside, only its rim side cut) stands on its own terrace: rim1 = level 4, rim2 = level 8
    for q, k in KIND.items():
        if k == 'foot' or k == 'pylon': LV[q] = 0
        elif k in ('rim1',): LV[q] = 4
        elif k == 'rim2': LV[q] = 8
    return LV, SOLID, KIND
def clip(poly, r):
    """a square cut by the circle r (as a 90-sided shape)"""
    for k in range(90):
        a = 2 * math.pi * (k + .5) / 90; nx, nz, d = math.cos(a), math.sin(a), r * math.cos(math.pi / 90); out = []
        for p, q in zip(poly, poly[1:] + poly[:1]):
            sp, sq = p[0] * nx + p[1] * nz - d, q[0] * nx + q[1] * nz - d
            if sp <= 0: out.append(p)
            if sp * sq < 0: t = sp / (sp - sq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        poly = out
        if not poly: return []
    return poly
def block(g, m, poly, y0, y1, mt=None):
    if len(poly) < 3: return
    cx, cz = sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly); g.face(mt or m, [(x, y1, z) for x, z in poly], (0, 1, 0))
    for p, q in zip(poly, poly[1:] + poly[:1]): g.face(m, [(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], ((p[0] + q[0]) / 2 - cx, 0, (p[1] + q[1]) / 2 - cz))
sq4 = lambda i, j: [(i * C, j * C), ((i + 1) * C, j * C), ((i + 1) * C, (j + 1) * C), (i * C, (j + 1) * C)]

def terraces(g):
    LV, SOLID, KIND = squares(); niche = dict(w=3.4, h=4.7, sill=.9, depth=1.3, back='dark', ring='trim')
    for r, y, cuts, wall, pil in ((R1, 0, [south_cut(R1), gate_cut(R1)], 'sand', 'brick'), (R2, TH, [east_cut(R2), gate_cut(R2)], 'brick', 'sand'), (R3, 2 * TH, [], 'sand', 'brick')):
        for A in arcs(r, cuts, 7.0):
            for a, b in zip(A[:-1], A[1:]): round_bay(g, wall, r, r - .5, (a + b) / 2, (b - a) / 2, y, y + TH - .9, 1, **niche)
            for a in A[1:-1] if cuts else A[:-1]: g.box(pil, *(pol(r - .1, a, y)), 1.2, TH - .9, 1.5, a); g.box('trim', *(pol(r, a, y + TH - 1.3)), 1.5, .5, 1.9, a)
            g.sweep('blue', [(r - .5, y + TH - .9), (r - .2, y + TH - .9), (r - .2, y + TH - .3)], A); top = 1.1 if r != R3 else .35
            g.sweep('trim', [(r - .2, y + TH - .3), (r + .25, y + TH - .1), (r + .25, y + TH + .15), (r - .15, y + TH + .15), (r - .15, y + TH + top), (r - .75, y + TH + top), (r - .75, y + TH)], A)
            if r != R3:                                                                                       # merlons, a stepped pair on every other half bay
                n = max(1, round((A[-1] - A[0]) * r / 2.9))
                for k in range(n): a = A[0] + (A[-1] - A[0]) * (k + .5) / n; g.box('trim', *pol(r - .45, a, y + TH + top), .6, .55, 1.5, a); g.box('trim', *pol(r - .45, a, y + TH + top + .55), .6, .45, .8, a)
    for (i, j), k in KIND.items():
        x, z = (i + .5) * C, (j + .5) * C
        if k == 'foot' or k == 'hallrim': block(g, 'base', sq4(i, j), 0, .9, 'floor')
        elif k in ('in2', 'in3'): y = LV[i, j] / 4 * TH; block(g, 'base', sq4(i, j), y, y + .9, 'floor')
        if k in ('rim1', 'foot'): block(g, 'trim', clip(sq4(i, j), R1 - .7), TH, TH + 1.1, 'floor')
        if k in ('rim2', 'in2'): block(g, 'trim', clip(sq4(i, j), R2 - .7), 2 * TH, 2 * TH + 1.1, 'floor')
    # the terraces' floors, in runs
    for kind, lv in (('t1', 4), ('t2', 8)):
        for j in range(-16, 16):
            i = -16
            while i < 16:
                if KIND.get((i, j)) != kind: i += 1; continue
                e = i
                while KIND.get((e, j)) == kind: e += 1
                y = lv / 4 * TH + .07; g.face('floor', [(i * C, y, j * C), (e * C, y, j * C), (e * C, y, (j + 1) * C), (i * C, y, (j + 1) * C)], (0, 1, 0)); i = e
    # the drum's foot: the ledge the ramp starts on
    A = arcs(R3, [], 7.0)[0]; g.sweep('floor', [(R3 - .7, Y3), (RH, Y3)], A)
    # the flights' cuts
    for x, n in ((-3.5, 1), (7, -1)): g.face('base', [(x + .04 * n, 0, 45.5), (x + .04 * n, 0, 52.2), (x + .04 * n, TH, 52.2), (x + .04 * n, TH, 45.5)], (n, 0, 0)); g.box('trim', x - .45 * n, 0, 54.3, .9, 2.4, 3.6); g.box('trim', x - .45 * n, 2.4, 55, .9, .7, 1.2)
    for z, n in ((-3.5, 1), (7, -1)): g.face('base', [(31.5, TH, z + .04 * n), (38.2, TH, z + .04 * n), (38.2, 2 * TH, z + .04 * n), (31.5, 2 * TH, z + .04 * n)], (0, 0, n)); g.box('trim', 40.3, TH, z - .45 * n, 3.6, 2.4, .9); g.box('trim', 41, TH + 2.4, z - .45 * n, 1.2, .7, .9)
    return LV, SOLID, KIND

def ell(w, sp, rise, n=10): return [(-w / 2 * math.cos(math.pi * k / n), sp + rise * math.sin(math.pi * k / n)) for k in range(n + 1)]
def fascia(g, m, x, nx, w, sp, rise, y1, y0=None):
    """a wall across the passage at x (facing nx) with a wide low arch under it"""
    E = ell(w, sp, rise)
    for p, q in zip(E[:-1], E[1:]): g.face(m, [(x, p[1], p[0]), (x, q[1], q[0]), (x, y1, q[0]), (x, y1, p[0])], (nx, 0, 0))
def vault(g, m, x0, x1, w, sp, rise):
    E = ell(w, sp, rise)
    for p, q in zip(E[:-1], E[1:]): g.face(m, [(x0, p[1], p[0]), (x1, p[1], p[0]), (x1, q[1], q[0]), (x0, q[1], q[0])], (0, sp - (p[1] + q[1]) / 2 - .01, -(p[0] + q[0]) / 2))
def gate(g):
    """THE GREAT GATE (west): two glazed pylons, the Line's lintel, the passage under both terraces, the two crossings over it"""
    for s in (-1, 1):
        zc, x0, x1 = s * 10.5, -56.0, -45.5
        g.box('base', (x0 + x1) / 2, 0, zc, 10.5, 1.3, 7.0); g.box('blue', (x0 + x1) / 2, 1.3, zc, 9.9, 13.2, 6.4); g.box('trim', (x0 + x1) / 2, 14.5, zc, 10.5, .7, 7.0, bottom=True); g.box('sand', (x0 + x1) / 2, 15.2, zc, 9.9, 3.0, 6.4); g.box('trim', (x0 + x1) / 2, 18.2, zc, 10.9, .6, 7.4, bottom=True)
        for k in range(4): g.box('trim', x0 + 1.3 + k * 2.63, 18.8, zc - s * 0, 1.4, 1.0, 7.0); g.box('trim', x0 + 1.3 + k * 2.63, 19.8, zc, .7, .6, 7.0)
        for u in (-2.2, 0, 2.2): g.box('trim', x0 + .15, 1.3, zc + u, .5, 13.2, .8)                          # ribs on its west face, gold between
        for u in (-1.1, 1.1):
            for k in range(5): g.box('glow', x0 + .22, 3.0 + k * 2.3, zc + u, .2, .22 if k % 2 else 1.2, .9 if k % 2 else .24)
        for u in (-3.3, 0, 3.3): g.box('trim', (x0 + x1) / 2 + u, 1.3, s * 7.2, .8, 13.2, .5); 
    fascia(g, 'sand', -54.6, -1, 14.0, 9.6, 3.6, 16.0); vault(g, 'trim', -54.6, -46.9, 14.0, 9.6, 3.6); fascia(g, 'sand', -46.9, 1, 14.0, 9.6, 3.6, 16.0)
    g.box('blue', -50.75, 14.0, 0, 8.3, 1.4, 14.0, top=False); g.box('trim', -50.75, 15.9, 0, 9.0, .8, 14.0, bottom=True)
    for k in range(-2, 3): g.box('trim', -50.75, 16.7, k * 2.8, 7.6, 1.1, 1.4)
    g.box('glow', -55.0, 14.35, 0, .25, .55, 13.0); g.box('glow', -55.0, 10.9 + 2.55, 0, .3, 1.6, 1.6)
    # the passage's walls
    N = dict(sill=.9, depth=.9, back='dark', ring='trim')
    for s in (-1, 1):
        z = s * 6.95; f = -s
        flat_bay(g, 'base', -45.5, -38.5, z, 0, TH, f, w=3.0, h=4.6, **N)
        for k in range(2): flat_bay(g, 'base', -38.5 + 7 * k, -31.5 + 7 * k, z, 0, TH, f, w=3.0, h=4.6, **N); flat_bay(g, 'sand', -38.5 + 7 * k, -31.5 + 7 * k, z, TH, 13.2, f, w=3.0, h=3.9, **N)
        flat_bay(g, 'base', -24.5, -16.0, z, 0, TH, f, w=3.0, h=4.6, **N); flat_bay(g, 'sand', -24.5, -16.0, z, TH, 13.2, f, w=3.0, h=3.9, **N)
        for x in (-38.5, -31.5, -24.5, -17.2): g.box('trim', x, 0, s * 6.8, 1.1, 13.2 if x > -38 else 13.2, .7)
        for u in (-1, 1): g.box('glow', -31.0, .05, s * 0 + u * 3.3, 29.5, .06, .18)
    # crossing A (terrace 1, squares -13 -12) and crossing B (terrace 2, squares -11 … -8)
    g.box('floor', -42, TH - .5, 0, 7.0, .53, 14.0, bottom=True); fascia(g, 'trim', -45.52, -1, 14, 3.4, 2.7, TH); fascia(g, 'trim', -38.48, 1, 14, 3.4, 2.7, TH); vault(g, 'base', -45.5, -38.5, 14, 3.4, 2.7)
    g.box('trim', -45.1, TH + .03, 0, .8, 1.1, 14.0); g.box('trim', -38.1, TH + .03, 0, .8, 1.1, 14.0)
    g.box('floor', -30.6, 2 * TH - .5, 0, 14.0, .53, 14.0, bottom=True); fascia(g, 'trim', -37.6, -1, 14, 10.2, 3.0, 2 * TH + 1.1); g.box('trim', -36.3, 2 * TH + .03, 0, 2.6, 1.1, 14.0); g.box('base', -26.2, 2 * TH, 0, 3.6, .9, 14.0)
    # the way through the drum's foot
    vault(g, 'brick', -24.6, -16.0, 14, 9.6, 3.6); fascia(g, 'trim', -24.4, -1, 14, 9.6, 3.6, 2 * TH)
    for x in (-24.2, -20.4): 
        for p, q in zip(ell(13.6, 9.6, 3.4)[:-1], ell(13.6, 9.6, 3.4)[1:]): g.face('trim', [(x - .4, p[1], p[0]), (x + .4, p[1], p[0]), (x + .4, q[1], q[0]), (x - .4, q[1], q[0])], (0, -1, 0))

def hall(g):
    """THE HALL: three storeys of arches looking in, the gold running up between them, the ring the Line ends in"""
    k3 = dict(w=3.6, h=5.0, sill=.9, depth=1.6, back='dark', ring='trim')
    for s in range(3):
        y = s * TH; cuts = [gate_cut(RH)] if s < 2 else []
        for A in arcs(RH, cuts, 6.9):
            for a, b in zip(A[:-1], A[1:]): round_bay(g, 'brick' if s % 2 else 'sand', RH, RH, (a + b) / 2, (b - a) / 2, y, y + TH, -1, **k3)
            for a in A if cuts else A[:-1]: g.box('trim', *pol(RH - .1, a, y), .9, TH, 1.3, a); g.box('glow', *pol(RH - .6, a, y + 1.2), .12, TH - 1.8, .16, a)
            g.sweep('trim', [(RH - .1, y + TH - .1), (RH - .55, y + TH - .1), (RH - .55, y + TH - .55), (RH - .05, y + TH - .75)][::-1], A, caps=False)
    E = ell(14, 9.6, 3.6)                                                                                       # the arch out of the hall: from the vault up to the storey's floor
    for p, q in zip(E[:-1], E[1:]): xa, xb = -math.sqrt(RH ** 2 - p[0] ** 2) + .02, -math.sqrt(RH ** 2 - q[0] ** 2) + .02; g.face('trim', [(xa, p[1], p[0]), (xb, q[1], q[0]), (xb, 2 * TH, q[0]), (xa, 2 * TH, p[0])], (1, 0, 0))
    A = [2 * math.pi * k / 40 for k in range(41)]
    for m, r0, r1, y in (('glow', 6.6, 7.0, .06), ('trim', 4.2, 6.6, .05), ('glow', 3.7, 4.2, .06), ('glow', 1.2, 1.5, .06)): g.sweep(m, [(r1, y), (r0, y)], A)
    for k in range(8): a = k * math.pi / 4 + math.pi / 8; x, _, z = pol(5.4, a, 0); g.box('glow', x, .02, z, 1.7, .05, .22, a)

def drum(g, far=False):
    for i in range(TIERS):
        y, r = Y3 + i * DH, drumR(i); r1 = r - .35; wall = 'brick' if i % 2 == 0 else 'sand'; n = 14 if far else round(2 * math.pi * r / 5.7); A = [2 * math.pi * (k + .5 * (i % 2)) / n for k in range(n + 1)]
        if far:
            g.sweep(wall, [(r, y), (r1, y + DH)], A); g.sweep('trim', [(r1, y + DH - .7), (r1 + .5, y + DH - .5), (r1 + .5, y + DH), (r - 1.2, y + DH)], A)
            for a, b in zip(A[:-1], A[1:]): am = (a + b) / 2; hw = 1.5; ra, tg = pol(1, am, 0), np.array([-math.sin(am), 0, math.cos(am)]); q = lambda u, v: ra * ((r - .35 * v / DH) * math.cos((b - a) / 2) + .06) + tg * u + np.array([0, y + v, 0]); g.face('dark', [q(-hw, 1.5), q(hw, 1.5), q(hw, 5.6), q(0, 7.2), q(-hw, 5.6)], ra)
            continue
        for a, b in zip(A[:-1], A[1:]):
            am, ha = (a + b) / 2, (b - a) / 2; o = dict(w=2.7, h=5.9, sill=1.4, segs=6)
            round_bay(g, wall, r, r1, am, ha, y, y + DH, 1, depth=WALL, ring='trim', **o); round_bay(g, 'brick', r - WALL, r1 - WALL, am, ha, y, y + DH, -1, depth=0.01, **o)
        for a in A[:-1]: g.box('trim', *pol(r - .25, a, y), .8, DH - .8, 1.1, a)
        g.sweep('trim', [(r1 - .02, y + DH - .9), (r1 + .45, y + DH - .6), (r1 + .45, y + DH), (r - WALL - .9, y + DH)], A); g.sweep('trim', [(r - WALL - .9, y + DH), (r - WALL - .9, y + DH - .5), (r1 - WALL, y + DH - .9)], A)
        for k in range(4): a = math.pi / 4 + k * math.pi / 2; g.box('glow', *pol(r1 - WALL - .06, a, y + .2), .14, DH - .6, .34, a)
        for u in (-.9, .9): x = -(r - .15); g.box('glow', x + .1, y + .1, u, .5, DH - .2, .22)                      # the Line climbs the west face
def helix(g, far=False):
    """THE WINDING RAMP round the drum, from the ledge to two tiers under the top"""
    T, n = 4.3, 84 if far else 330; y1 = TOPY - DH * 1.2; ro = lambda y: 21.6 - .85 * max(0, (y - Y3)) / DH; w = 2.7; a0 = -.7 * math.pi; ring = []
    for k in range(n + 1):
        u = k / n; a, y = a0 + u * T * 2 * math.pi, Y3 + .1 + u * (y1 - Y3); ri = ro(y) - .7; o = ri + .7 + w
        ring.append([pol(r, a, y + dy) for r, dy in ((ri, -2.3), (o - .3, -.9), (o, -.9), (o, 1.0), (o - .5, 1.0), (o - .5, .15), (ri, .15))])
    mt = ['trim', 'trim', 'base', 'trim', 'trim', 'floor']; hs = [(0, -1), (0, -1), (1, 0), (0, 1), (-1, 0), (0, 1)]
    for k in range(n):
        u = (k + .5) / n; a = a0 + u * T * 2 * math.pi
        for s in range(6): g.face(mt[s], [ring[k][s], ring[k + 1][s], ring[k + 1][s + 1], ring[k][s + 1]], (math.cos(a) * hs[s][0], hs[s][1], math.sin(a) * hs[s][0]))
        if not far and k % 3 == 0: y = ring[k][0][1] + 2.3; g.box('trim', *pol(ro(y) + w - .27, a, y + 1.0), .55, .5, .9, a)
    for k, sg in ((0, -1), (n, 1)): a = a0 + k / n * T * 2 * math.pi; g.face('base', ring[k][:4] + ring[k][4:], (-math.sin(a) * sg, 0, math.cos(a) * sg))
def scaffold(g, a, y, r, lifts, w=5.0):
    """a builders' frame against the drum"""
    tg = np.array([-math.sin(a), 0, math.cos(a)])
    for u in (-w / 2, 0, w / 2):
        for d in (.5, 2.4): p = pol(r + d, a, y) + tg * u; g.box('wood', *p, .22, lifts * 3.2 + .8, .22, a)
    for k in range(lifts + 1):
        p = pol(r + 1.45, a, y + k * 3.2); g.box('wood', *p, 2.5, .16, w + .8, a, bottom=True)
        if k < lifts: q = pol(r + 2.5, a, y + k * 3.2 + .2) - tg * (w / 2); L = math.hypot(w, 3.0); q2 = q + tg * w / 2; g.box('wood', q2[0], q2[1] + 1.3, q2[2], L, .14, .14, a + math.pi / 2, tilt=math.atan2(3.0, w) * (1 if k % 2 else -1))

def tower():
    g = Geo(); sq = terraces(g); gate(g); hall(g); drum(g); helix(g)
    for a, i, l in ((.9, 8, 3), (2.4, 9, 2), (4.1, 7, 3), (5.5, 9, 2), (3.4, 10, 2)): scaffold(g, a, Y3 + i * DH + .2, drumR(i) + 2.2, l)
    for d in (-.9, .9): g.box('wood', 5.25 + d, 2.9, 5.25, .07, TOPY + 5 - 2.9, .07, top=False)                  # the hoist's guide ropes
    return g, sq

def crown():
    """THE UNFINISHED TOP (its foot = 130 m): the lookout's floor, a breast wall all round it, walls that stop, the hoist's frame, two cranes"""
    g = Geo(); r = drumR(TIERS); ri = r - WALL; A = [2 * math.pi * k / 14 for k in range(15)]; y = .2
    for i in range(-2, 2):
        for j in range(-2, 2):
            if (i, j) != (1, 1): block(g, 'base', sq4(i, j), -.35, y, 'floor'); g.face('dark', [(x, -.35, z) for x, z in sq4(i, j)], (0, -1, 0))
    for k in range(4):                                                                                            # the breast wall: from the floor's edge out to the round wall
        ca, sa = math.cos(k * math.pi / 2), math.sin(k * math.pi / 2); rot = lambda x, z: (x * ca - z * sa, x * sa + z * ca); H8 = .95
        out = [(math.sqrt(max(0, r * r - z * z)), z) for z in np.linspace(-7, 7, 7)]; top = [(7.0, -7.0)] + out + [(7.0, 7.0)]; g.face('floor', [(*rot(*p), 0)[0:1] + (y + H8,) + rot(*p)[1:] for p in top], (0, 1, 0)); g.face('trim', [(rot(7, -7)[0], 0, rot(7, -7)[1]), (rot(7, 7)[0], 0, rot(7, 7)[1]), (rot(7, 7)[0], y + H8, rot(7, 7)[1]), (rot(7, -7)[0], y + H8, rot(7, -7)[1])], (-ca, 0, -sa)); g.face('dark', [(rot(*p)[0], -.35, rot(*p)[1]) for p in top], (0, -1, 0))
    hs = [9.9, 9.9, 7.6, 3.4, 1.0, 1.0, 1.0, 1.0, 5.2, 9.9, 9.9, 4.6, 1.0, 6.8]                                    # what stands of each bay
    for k, h in enumerate(hs):
        am, ha = (A[k] + A[k + 1]) / 2, math.pi / 14; m = 'sand' if k % 2 else 'brick'
        if h > 9:
            o = dict(w=2.7, h=5.4, sill=2.0, segs=6); round_bay(g, m, r, r - .35, am, ha, 0, 9.9, 1, depth=WALL, ring='trim', **o); round_bay(g, m, ri, ri - .35, am, ha, 0, 9.9, -1, depth=.01, **o); g.sweep('trim', [(r - .37, 9.0), (r + .1, 9.3), (r + .1, 9.9), (ri - .4, 9.9), (ri - .4, 9.3)], [A[k], A[k + 1]])
        else:
            st = [0, .5, 1]; hh = [h, h * .82 + .18]                                                              # a broken panel: two steps
            for q in range(2): a, b = A[k] + 2 * ha * st[q], A[k] + 2 * ha * st[q + 1]; t = max(1.0, hh[q if hs[(k + 1) % 14] < h else 1 - q]); g.sweep(m, [(r, 0), (r - .3 * t / 10, t)], [a, b]); g.sweep('trim', [(r - .3 * t / 10, t), (ri, t)], [a, b]); g.sweep(m, [(ri, t), (ri, 0)], [a, b]); [g.face('trim', [pol(r, e, 0), pol(ri, e, 0), pol(ri, e, t), pol(r - .3 * t / 10, e, t)], (-math.sin(e) * sg, 0, math.cos(e) * sg)) for e, sg in ((a, -1), (b, 1))]
    for k in (0, 9): am = A[k] + math.pi / 14; round_bay(g, 'brick', r - .9, r - 1.2, am, math.pi / 14, 9.9, 17.0, 1, w=2.5, h=4.2, sill=1.0, depth=1.2, ring='trim'); round_bay(g, 'brick', r - 2.1, r - 2.4, am, math.pi / 14, 9.9, 17.0, -1, w=2.5, h=4.2, sill=1.0, depth=.01); g.sweep('trim', [(r - 1.1, 17.0), (r - 2.3, 17.0)], [A[k], A[k + 1]]); [g.face('brick', [pol(r - .9, e, 9.9), pol(r - 2.1, e, 9.9), pol(r - 2.4, e, 17), pol(r - 1.2, e, 17)], (-math.sin(e) * sg, 0, math.cos(e) * sg)) for e, sg in ((A[k], -1), (A[k + 1], 1))]
    # the hoist's frame over its square, the wheel, the drum of rope
    for x in (3.8, 6.7):
        for z in (3.8, 6.7): g.box('wood', x, y, z, .3, 6.2, .3)
    for x in (3.8, 6.7): g.box('wood', x, 6.2, 5.25, .3, .3, 3.6, bottom=True)
    g.box('wood', 5.25, 6.5, 5.25, 3.8, .35, .35, bottom=True); wheel(g, 5.25, 5.75, 5.25, .75, 0)
    for a, y0, L in ((2.0, 2.2, 13), (4.9, 5.0, 12)):                                                            # the cranes: a mast, a boom, a hung block
        x, _, z = pol(r - .9, a, 0); g.box('wood', x, y0, z, .8, 12, .8, a); g.box('wood', *pol(r - .9 + L / 2 - 2.5, a, y0 + 10.4), L, .55, .55, a, bottom=True, tilt=.24); e = pol(r - .9 + L - 2.7, a, 0); ty = y0 + 10.4 + (L - .2 - L / 2) * math.sin(.24)
        g.box('wood', e[0], ty - 7, e[2], .1, 7, .1); g.box('sand', e[0], ty - 9, e[2], 2.2, 2.0, 2.2, a, bottom=True); wheel(g, *(pol(r + .1, a, y0 + 3.0)), 1.9, a + math.pi / 2)
    for d in ((-4.8, -5.4), (-5.6, 3.6)): g.box('sand', d[0], y, d[1], 1.5, .8, 1.0, .3); g.box('sand', d[0] + .2, y + .8, d[1], .9, .5, .8, .8)
    return g
def wheel(g, x, y, z, r, ang):
    n = 12; X = np.array([math.cos(ang), 0, math.sin(ang)]); Z = np.array([-math.sin(ang), 0, math.cos(ang)]); o = np.array([x, y, z]); P = lambda a, q, d: o + (X * math.cos(a) + np.array([0, math.sin(a), 0])) * q + Z * d
    for k in range(n):
        a, b = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n; mid = P((a + b) / 2, 1, 0) - o; g.face('wood', [P(a, r, -.35), P(b, r, -.35), P(b, r, .35), P(a, r, .35)], mid); g.face('wood', [P(a, r * .84, -.35), P(b, r * .84, -.35), P(b, r * .84, .35), P(a, r * .84, .35)], -mid)
        for d in (-.35, .35): g.face('wood', [P(a, r, d), P(b, r, d), P(b, r * .84, d), P(a, r * .84, d)], Z * d)
    for k in range(3): a = k * math.pi / 3; g.face('wood', [P(a, r * .86, .1), P(a + math.pi, r * .86, .1), P(a + math.pi, r * .86, -.1), P(a, r * .86, -.1)], P(a + math.pi / 2, 1, 0) - o); g.face('wood', [P(a, r * .86, .1), P(a + math.pi, r * .86, .1), P(a + math.pi, r * .86, -.1), P(a, r * .86, -.1)], o - P(a + math.pi / 2, 1, 0))

def clouds(far=False):
    """THE CLOUDS the top stands in: soft see-through cards (three standing, turned round the puff, one lying), never inside the hollow; the material `ewcloud_*` writes no depth"""
    rnd = random.Random(1224); P, N, U, T = [], [], [], []
    def card(c, X, Y, w, h, n):
        b = len(P); fl = rnd.random() < .5
        for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(c + X * u * w + Y * v * h); N.append(np.array(n, float)); U.append(((1 - (u if fl else -u)) / 2, (1 - v) / 2))
        T.extend([b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2])                  # both sides by hand: a double-sided card's back is lit from below, grey
    for k in range(34 if far else 46):
        a = k * 2.39996; w = rnd.uniform(9, 16) * (1.25 if far else 1); d = 14 + w * .75 + (rnd.random() ** 1.4) * 20; y = 119 + rnd.uniform(-8, 5) - (d - 20) * .12; c = pol(d, a, y); up = np.array([0, 1., 0])
        for q in (0, 1.05, -1.05): t = a + q; card(c + rnd.uniform(-1, 1), np.array([-math.sin(t), 0, math.cos(t)]), up, w, w * .56, (0, 1, 0))
        if not far: card(c - up * w * .1, np.array([1., 0, 0]), np.array([0, 0, 1.]), w * .95, w * .95, (0, 1, 0))
    for k in range(0 if far else 30):                                                                             # the sea of cloud round the lookout: a ring just under the eye
        a = k * 2.39996; w = rnd.uniform(9, 14); c = pol(rnd.uniform(32, 48), a, rnd.uniform(126, 130)); up = np.array([0, 1., 0])
        for t in (a, a + 1.05, a - 1.05): card(c, np.array([-math.sin(t), 0, math.cos(t)]), up, w * .8, w * .5, (0, 1, 0))
        for h in (-.15, .1): card(c + up * w * h, np.array([1., 0, 0]), np.array([0, 0, 1.]), w * 1.1, w * 1.1, (0, 1, 0))                          # (lying ones over the cross: from the ground the cross alone is a star)
    return [P, N, U, T]
def cloud_sheet():
    W, H = 192, 128; y, x = np.mgrid[0:H, 0:W].astype(float); al = np.zeros((H, W)); lum = np.zeros((H, W))
    for cx, cy, r in ((62, 76, 34), (96, 58, 42), (132, 76, 34), (96, 82, 40), (36, 88, 22), (158, 88, 22), (80, 44, 24), (118, 46, 22)): e = np.hypot(x - cx, (y - cy) * 1.15) / r; q = np.clip(1.25 * (1 - e), 0, 1); q = q * q * (3 - 2 * q); al = 1 - (1 - al) * (1 - q); lum = np.maximum(lum, q * np.clip(1.15 - (y - cy + r) / (2.6 * r), .2, 1))
    lum = np.clip(lum / np.maximum(al, .05), 0, 1)[..., None]; rgb = np.array([188, 198, 216.]) * (1 - lum) + np.array([255, 252, 246.]) * lum; return Image.fromarray(np.dstack([rgb, al * 185]).astype(np.uint8), 'RGBA')

def far_tower():
    g = Geo()
    for r, y, m in ((R1, 0, 'sand'), (R2, TH, 'brick'), (R3, 2 * TH, 'sand')):
        n = 26; A = [2 * math.pi * k / n for k in range(n + 1)]; g.sweep(m, [(r, y), (r - .5, y + TH - .6)], A); g.sweep('trim', [(r - .5, y + TH - .6), (r + .2, y + TH - .3), (r + .2, y + TH + 1.1), (r - .8, y + TH + 1.1)], A); g.sweep('floor', [(r - .8, y + TH + 1.1), (r - 15, y + TH + 1.1)], A)
        for a, b in zip(A[:-1], A[1:]): am = (a + b) / 2; ra, tg = pol(1, am, 0), np.array([-math.sin(am), 0, math.cos(am)]); q = lambda u, v: ra * (r * math.cos((b - a) / 2) + .1) + tg * u + np.array([0, y + v, 0]); g.face('dark', [q(-1.8, .9), q(1.8, .9), q(1.8, 3.9), q(0, 5.6), q(-1.8, 3.9)], ra)
    for s in (-1, 1): g.box('blue', -50.75, 0, s * 10.5, 10.5, 15, 7.0); g.box('trim', -50.75, 15, s * 10.5, 10.9, 4.5, 7.4)
    g.box('trim', -50.75, 13.2, 0, 8.5, 4.4, 14); g.box('dark', -50.0, 0, 0, 7, 13.2, 14); g.box('glow', -53.8, 0, 0, .3, 13, 2.4); drum(g, True); helix(g, True)
    A = [2 * math.pi * k / 14 for k in range(15)]; r = drumR(TIERS)
    for k, h in enumerate([17, 9.9, 7.6, 3.4, 1.0, 1.0, 1.0, 1.0, 5.2, 17, 9.9, 4.6, 1.0, 6.8]): g.sweep('brick' if k % 2 else 'sand', [(r, TOPY), (r - .4, TOPY + h), (r - 1.7, TOPY + h), (r - 1.7, TOPY)], [A[k], A[k + 1]])
    for a, y0 in ((2.0, 2.2), (4.9, 5.0)): g.box('wood', *pol(r - .9, a, TOPY + y0), .9, 12, .9, a); g.box('wood', *pol(r + 3.1, a, TOPY + y0 + 10.4), 12.5, .7, .7, a, bottom=True, tilt=.24); g.box('sand', *pol(r + 9, a, TOPY + y0 + 3), 2.3, 2.1, 2.3, a, bottom=True)
    return g

def kiln():
    """THE KILN: a bottle kiln on a stepped base of seven squares by seven, fire in every other mouth"""
    g = Geo(); block(g, 'base', [(-12.25, -12.25), (12.25, -12.25), (12.25, 12.25), (-12.25, 12.25)], 0, 1.0, 'floor'); A = [2 * math.pi * k / 16 for k in range(17)]
    for s in (-1, 1):
        for t in (-1, 1): g.box('trim', s * 11.1, 1.0, t * 11.1, 2.2, 1.3, 2.2); g.box('trim', s * 11.1, 2.3, t * 11.1, 1.2, .6, 1.2)
    g.sweep('trim', [(11.4, 1.0), (11.4, 1.7), (10.6, 1.7)], A)
    for k in range(16): round_bay(g, 'brick', 10.6, 10.2, (A[k] + A[k + 1]) / 2, math.pi / 16, 1.7, 6.4, 1, w=2.2, h=3.0, sill=.3, depth=1.0, back='fire' if k % 2 == 0 else 'dark', ring='trim'); g.box('trim', *pol(10.5, A[k], 1.7), .8, 4.7, 1.0, A[k])
    g.sweep('trim', [(10.2, 6.4), (10.9, 6.6), (10.9, 7.1), (9.8, 7.1)], A); prof = [(9.8 * math.cos(t) ** .9 * .74 + 2.55, 7.1 + 11.4 * math.sin(t)) for t in np.linspace(0, math.pi / 2 - .02, 9)]; B = [2 * math.pi * k / 24 for k in range(25)]
    for k in range(8): g.sweep('brick' if k % 2 else 'sand', prof[k:k + 2], B)
    r, y = prof[-1]; g.sweep('trim', [(r + .1, y - .1), (r + .5, y), (r + .5, y + 1.6), (r - .4, y + 1.6), (r - .4, y + .7)], B); g.sweep('fire', [(r - .4, y + .75), (.05, y + .75)], B)
    for q in (3, 6): rr, yy = prof[q]; g.sweep('trim', [(rr + .02, yy - .35), (rr + .3, yy - .3), (rr + .25, yy + .25), (rr - .3, yy + .3)], B)
    for k in range(4): a = k * math.pi / 2 + .39; rr, yy = prof[2]; [g.box('trim', *pol(rr - .1 + 1.0 - .55 * s, a, 7.1 + s * 1.5), 1.6, 1.5, 1.4, a) for s in range(3)]
    return g
def stack():
    """A BRICK STACK of three squares by two: six piles on boards"""
    g = Geo(); rnd = random.Random(7)
    for i in range(3):
        for j in range(2):
            x, z, h = (i - 1) * 3.5, (j - .5) * 3.5, [2.6, 3.4, 1.8, 3.4, 2.6, 2.6][i * 2 + j]; g.box('wood', x, 0, z, 3.4, .22, 3.4); y = .22
            while y < h - .1: g.box('brick' if round(y / .8) % 2 else 'trim', x + rnd.uniform(-.06, .06), y, z + rnd.uniform(-.06, .06), 3.0 - .1 * (round(y / .8) % 2), .8, 3.0 - .1 * (round(y / .8 + 1) % 2)); y += .8
            g.box('sand', x + rnd.uniform(-.7, .7), y, z + rnd.uniform(-.6, .6), 1.3, .5, .9, rnd.uniform(-.3, .3))
    return g

# ---------------------------------------------------------------- the files
LIT = ('glow', 'fire')
SHEETS, PRE, GAMMA = '', 'babel', {'dark': .7, 'glow': 1, 'fire': 1, 'trim': .6}      # the sheets are dark ones: this model's copies are lifted, like the drawn parts' `gain`
def png(im): b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()
def write(path, g, half, y0, y1, extra=None):
    """one mesh a sheet; two specks in opposite corners make the model's box exactly 2·half wide and y0..y1 high, so the game never recentres or resizes it"""
    b = bytearray(); views, acc, prims, nodes, mats, tex, imgs, nt = [], [], [], [], [], [], [], 0
    def view(data, tg=None):
        while len(b) % 4: b.append(0)
        v = {'buffer': 0, 'byteOffset': len(b), 'byteLength': len(data)}; b.extend(data); v.update({'target': tg} if tg else {}); views.append(v); return len(views) - 1
    name = os.path.basename(path)[:-4]; parts = [(m, g.q[m], None) for m in MATS if g and m in g.q] + ([('cloud', extra, cloud_sheet())] if extra else []); meshes = []
    for k, (mn, (P, N, U, T), pic) in enumerate(parts):
        P, N, U, T = list(P), list(N), list(U), list(T)
        if k == 0 and half:
            for s in (-1, 1): e = len(P); y = y0 if s < 0 else y1; P += [np.array([s * half[0], y, s * half[1]]), np.array([s * (half[0] - .01), y, s * half[1]]), np.array([s * half[0], y, s * (half[1] - .01)])]; N += [np.array([0, 1, 0])] * 3; U += [(0, 0)] * 3; T += [e, e + 1, e + 2]
        p, n, u = (np.array(q, np.float32) for q in (P, N, U)); i = np.array(T, np.uint32); nt += len(i) // 3
        key = np.round(np.hstack([p, n, u]) * 1000).astype(np.int64); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); o = np.argsort(first); rank = np.empty_like(o); rank[o] = np.arange(len(o)); first = first[o]; p, n, u = p[first], n[first], u[first]; i = rank[inv.reshape(-1)[i]]; i = i.astype(np.uint16 if len(p) < 65536 else np.uint32); at = {}
        for key, arr, ty in (('POSITION', p, 'VEC3'), ('NORMAL', n, 'VEC3'), ('TEXCOORD_0', u, 'VEC2')):
            d = {'bufferView': view(arr.tobytes(), 34962), 'componentType': 5126, 'count': len(arr), 'type': ty}
            if key == 'POSITION': d.update(min=p.min(0).tolist(), max=p.max(0).tolist())
            acc.append(d); at[key] = len(acc) - 1
        acc.append({'bufferView': view(i.tobytes(), 34963), 'componentType': 5123 if i.dtype == np.uint16 else 5125, 'count': len(i), 'type': 'SCALAR'})
        meshes.append({'name': name + '_' + mn, 'primitives': [{'attributes': at, 'indices': len(acc) - 1, 'material': k}]}); nodes.append({'mesh': k, 'name': name + '_' + mn})
        if pic is None: sh, _, c = MATS[mn]; pic = sh() if callable(sh) else Image.open(os.path.join(SHEETS, sh + '.png')).convert('RGB') if sh else Image.new('RGB', (8, 8), (255, 255, 255))
        else: c = 0xffffff
        if c != 0xffffff: pic = Image.fromarray(np.uint8(255 * np.minimum(1, 1.12 * (np.asarray(pic.convert('RGB')) / 255) ** GAMMA.get(mn, .74)) * (np.array([c >> 16 & 255, c >> 8 & 255, c & 255]) / 255)))   # (the game draws a prop's sheet as it comes, never the material's colour: the tint goes into this model's own small copy)
        imgs.append({'bufferView': view(png(pic)), 'mimeType': 'image/png', 'name': PRE + '_' + mn}); tex.append({'sampler': 0, 'source': k}); lit = mn in LIT or mn == 'cloud'
        m = {'name': 'ew_' + PRE + '_' + mn, 'pbrMetallicRoughness': {'baseColorTexture': {'index': k}, 'metallicFactor': 0, 'roughnessFactor': 1}}
        if lit: m.update(emissiveTexture={'index': k}, emissiveFactor=[1, 1, 1] if mn == 'cloud' else [1, 1, 1])
        if mn == 'cloud': m.update(alphaMode='BLEND', name='ewcloud_' + PRE)
        mats.append(m)
    j = {'asset': {'version': '2.0', 'generator': 'Entropy Wars bake-%s.py' % PRE}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'textures': tex, 'images': imgs, 'samplers': [{'magFilter': 9728, 'minFilter': 9987}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
    while len(b) % 4: b.append(0)
    j['buffers'][0]['byteLength'] = len(b); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
    print('%-22s %6d triangles, %d sheets, %5d KB' % (os.path.basename(path), nt, len(parts), os.path.getsize(path) // 1024))

if __name__ == '__main__':
    SHEETS, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True); g, (LV, SOLID, KIND) = tower()
    write(os.path.join(out, 'babel_tower.glb'), g, (60, 60), -2, 132); write(os.path.join(out, 'babel_crown.glb'), crown(), (26, 26), -2, 20)
    write(os.path.join(out, 'babel_clouds.glb'), None, (64, 64), 100, 134, clouds()); write(os.path.join(out, 'babel_tower_far.glb'), far_tower(), (64, 64), -2, 152, clouds(True))
    write(os.path.join(out, 'babel_kiln.glb'), kiln(), None, 0, 0); write(os.path.join(out, 'babel_brick_stack.glb'), stack(), None, 0, 0)
    foot = {'walk': [[i, j, l] for (i, j), l in sorted(LV.items()) if (i, j) not in SOLID], 'solid': [[i, j, LV[i, j]] for i, j in sorted(SOLID)]}
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'docs/areas/leylines/babel-foot.json'), 'w').write(json.dumps(foot, separators=(',', ':')) + '\n')
    n = {}
    for q in LV: n[KIND[q] + ('' if q not in SOLID else ' (solid)')] = n.get(KIND[q] + ('' if q not in SOLID else ' (solid)'), 0) + 1
    print('squares:', n)
