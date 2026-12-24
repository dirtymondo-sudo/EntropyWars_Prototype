#!/usr/bin/env python3
"""bake-tenochtitlan.py: TENOCHTITLAN'S BUILDINGS (2026-12-24, mondo: "Yes, build Tenochtitlan"): the painted Aztec city, built in metres in code (numpy, no Blender)
with bake-babel.py's kit. Look: /mnt/project-files/leyline-babel-rebuild/tenochtitlan_mockup.jpg; notes: docs/notes/areas-complexes.md "TENOCHTITLAN, THE PAINTED CITY".
Frame: +X east, +Z south, y up, the origin = the foot's middle. Fronts look SOUTH (+Z). Real paint (red, turquoise, ochre, cream); fire is the only light.
  python3 bake-tenochtitlan.py <dir with the Horror_* sheets> <out dir>
     -> tn_pyramid (22 x 22 squares + its stair), tn_ball_court (9 x 8), tn_star_tower (7 x 9), tn_house_* (whole squares), tn_skull_rack (5 x 1)
THE GRID RULE: every wall stands on the line of a square or fills one; every ledge is one whole square wide and two levels over the next (districts/Z.js lays the same squares)."""
import sys, os, math, random, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); _s = importlib.util.spec_from_file_location('kit', os.path.join(HERE, 'bake-babel.py')); K = importlib.util.module_from_spec(_s); _s.loader.exec_module(K)
C, pi = 3.5, math.pi
K.PRE = 'tenochtitlan'
K.MATS = {                                                # sheet, metres a tile, tint
    'cream': ('Horror_Wall_02', 7, 0xfff2dc), 'red': ('Horror_Stone_13', 5.25, 0xd4543c), 'teal': ('Horror_Stone_06', 7, 0xc8ffee), 'turq': ('Horror_Wall_01', 3.5, 0x4aa89c), 'ochre': ('Horror_Wall_12', 3.5, 0xf0b050),
    'foot': ('Horror_Brick_07', 5.25, 0xd8d0b0), 'stone': ('Horror_Stone_11', 5.25, 0xd8ccb8), 'floor': ('Horror_Wall_03', 5.25, 0xe8dcc4), 'dark': ('Horror_Stone_01', 5, 0xc8a890), 'wood': ('Horror_Metal_12', 3, 0xc09468),
    'thatch': ('Horror_Metal_08', 1.6, 0xe0b868), 'bone': ('Horror_Wall_03', 3, 0xfff6e4), 'green': ('Horror_Brick_03', 2, 0xb8ff88)}
K.GAMMA = {'dark': .7, 'floor': .8, 'bone': .7, 'green': .5, 'thatch': .7}
Geo = K.Geo

# ---------------------------------------------------------------- painted things on a wall: o = a point, n = the way it faces (one of the four), u = along it, v = up
def side(n): return np.array([-n[2], 0, n[0]], float)
def rect(g, m, o, n, u0, v0, u1, v1, d=.04):
    n = np.asarray(n, float); t = side(n); o = np.asarray(o, float) + n * d; Y = np.array([0, 1., 0]); g.face(m, [o + t * u0 + Y * v0, o + t * u1 + Y * v0, o + t * u1 + Y * v1, o + t * u0 + Y * v1], n)
def slab(g, m, o, n, u0, v0, u1, v1, d):
    """a raised panel: its face + its four edges"""
    n = np.asarray(n, float); t = side(n); o = np.asarray(o, float); Y = np.array([0, 1., 0]); P = lambda u, v, e: o + t * u + Y * v + n * e; g.face(m, [P(u0, v0, d), P(u1, v0, d), P(u1, v1, d), P(u0, v1, d)], n)
    for a, b, h in (((u0, v0), (u1, v0), -Y), ((u1, v0), (u1, v1), t), ((u1, v1), (u0, v1), Y), ((u0, v1), (u0, v0), -t)): g.face(m, [P(*a, 0), P(*b, 0), P(*b, d), P(*a, d)], h)
def disc(g, m, o, n, u, v, r, d=.12, k=10, m2=None):
    """a round stud (the Aztecs' jade discs), a painted eye in it"""
    n = np.asarray(n, float); t = side(n); Y = np.array([0, 1., 0]); c = np.asarray(o, float) + t * u + Y * v; R = [t * math.cos(2 * pi * q / k) + Y * math.sin(2 * pi * q / k) for q in range(k)]
    g.face(m, [c + q * r + n * d for q in R], n)
    for a, b in zip(R, R[1:] + R[:1]): g.face(m, [c + a * r, c + b * r, c + b * r + n * d, c + a * r + n * d], a + b)
    if m2: g.face(m2, [c + q * r * .45 + n * (d + .03) for q in R], n)
def fret(g, m, o, n, u, v, s, flip=1, d=.05):
    """the stepped fret (xicalcoliuhqui): a stair that turns into a hook; s = one step"""
    for a, b, c, e in ((0, 0, 6, 1), (0, 1, 1, 4), (1, 3, 4, 4), (3, 2, 4, 3), (2, 2, 3, 2.8), (4, 1, 5, 2), (5, 1, 6, 3)):
        x0, x1 = (u + a * s, u + c * s) if flip > 0 else (u - c * s, u - a * s); rect(g, m, o, n, x0, v + b * s, x1, v + e * s, d)
FOUR = [((0, 0, 1), 0), ((1, 0, 0), 1), ((0, 0, -1), 0), ((-1, 0, 0), 1)]
def ring(g, m, x, z, w, d, y, h, top=None, inner=0):
    g.box(m, x, y, z, w, h, d, top=top is None)
    if top: g.face(top, [(x - w / 2, y + h, z - d / 2), (x + w / 2, y + h, z - d / 2), (x + w / 2, y + h, z + d / 2), (x - w / 2, y + h, z + d / 2)], (0, 1, 0))
def merlon(g, m, x, y, z, s=1.0, ang=0): g.box(m, x, y, z, 1.3 * s, .45 * s, .5, ang); g.box(m, x, y + .45 * s, z, .7 * s, .45 * s, .5, ang)
def beam(g, m, a, b, w):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.linalg.norm(d); d /= L; s = np.cross(d, [0, 1., 0]); s = s / np.linalg.norm(s) if np.linalg.norm(s) > .01 else np.array([1., 0, 0]); u = np.cross(s, d)
    for p, q in ((s, u), (-s, u), (u, s), (-u, s)): g.face(m, [a + (p + q) * w / 2, a + (p - q) * w / 2, b + (p - q) * w / 2, b + (p + q) * w / 2], p)
    for e, k in ((a, -1), (b, 1)): g.face(m, [e + (s + u) * w / 2, e + (s - u) * w / 2, e + (-s - u) * w / 2, e + (u - s) * w / 2], d * k)

# ---------------------------------------------------------------- THE PYRAMID (origin = its middle on the ground; its stair climbs the WEST face)
HALF, STEP, N = 38.5, 3.5, 8; SW, AW = 10.5, 14.0          # the stair's half width; with its two side walls
X0, XL, XM, XT = -59.5, -38.5, -35.0, -14.0                # the stair: foot, landing, landing's end, top
def steps(g, x0, x1, y0, y1, z):
    n = round((y1 - y0) / .35); run, rise = (x1 - x0) / n, (y1 - y0) / n
    for i in range(n):
        a, y = x0 + i * run, y0 + (i + .5) * rise; b = y - (rise if i else rise / 2); g.face('red' if i % 4 == 3 else 'cream', [(a, b, -z), (a, b, z), (a, y, z), (a, y, -z)], (-1, 0, 0)); g.face('floor', [(a, y, -z), (a + run, y, -z), (a + run, y, z), (a, y, z)], (0, 1, 0))
        for q0, q1, m in ((-z, -z + .7, 'turq'), (z - .7, z, 'turq'), (-.35, .35, 'ochre')): g.face(m, [(a - .02, b, q0), (a - .02, b, q1), (a - .02, y, q1), (a - .02, y, q0)], (-1, 0, 0)); g.face(m, [(a, y + .012, q0), (a + run, y + .012, q0), (a + run, y + .012, q1), (a, y + .012, q1)], (0, 1, 0))
    g.face('cream', [(x1, y1 - rise / 2, -z), (x1, y1 - rise / 2, z), (x1, y1, z), (x1, y1, -z)], (-1, 0, 0))
def pyramid():
    g = Geo()
    for k in range(N):
        h, y = HALF - C * k, k * STEP; body = 'red' if k % 2 else 'cream'; band = 'ochre' if k % 2 else 'turq'
        for f, (n, ew) in enumerate(FOUR):
            spans = [(-h, h)] if n[0] != -1 else [(-h, -AW), (AW, h)]
            for a, b in spans:
                if b - a < .1: continue
                o = np.array(n, float) * h; ins = .45; aa, bb = a + (ins if a == -h else 0), b - (ins if b == h else 0); w = np.array(n, float) * (h - ins)
                rect(g, body, w, n, aa, y, bb, y + STEP - 1.0, 0); slab(g, 'foot', w, n, aa, y, bb, y + .75, ins - .02); g.face('foot', [w + side(n) * q + np.array([0, y + .75, 0]) + np.array(n, float) * e for q, e in ((aa, 0), (bb, 0), (bb, ins), (aa, ins))], (0, 1, 0))
                slab(g, 'cream', w, n, a, y + STEP - 1.0, b, y + STEP, ins); slab(g, band, w, n, aa, y + STEP - 1.42, bb, y + STEP - 1.0, .16)
                c = math.ceil(aa / C - .5 + .1); q = (c + .5) * C
                while q < bb - .9:
                    if abs(q) < h - 1: disc(g, 'turq' if k % 2 else 'red', w, n, q, y + 1.42, .55, .16, 10, 'cream')
                    q += C
        # the ledge's floor: one square wide all round (the top: the whole platform)
        a, b = h, h - C; Y = y + STEP + .012
        if k == N - 1: g.face('floor', [(-a, Y, -a), (a, Y, -a), (a, Y, a), (-a, Y, a)], (0, 1, 0))
        else:
            for x0, z0, x1, z1 in ((-a, -a, a, -b), (-a, b, a, a), (b, -b, a, b), (-a, -b, -b, -AW), (-a, AW, -b, b)):
                if z1 - z0 > .1: g.face('floor', [(x0, Y, z0), (x1, Y, z0), (x1, Y, z1), (x0, Y, z1)], (0, 1, 0))
    # THE GREAT STAIR: six squares wide, two flights of six, a landing at 14 m
    steps(g, X0, XL, 0, 14, SW); steps(g, XM, XT, 14, 28, SW); g.face('floor', [(XL, 14.012, -SW), (XM, 14.012, -SW), (XM, 14.012, SW), (XL, 14.012, SW)], (0, 1, 0)); g.face('red', [(XL + .5, 14.03, -SW + 1), (XM - .5, 14.03, -SW + 1), (XM - .5, 14.03, SW - 1), (XL + .5, 14.03, SW - 1)], (0, 1, 0))
    ln = lambda x: 0 if x < X0 else 14 * (x - X0) / (XL - X0) if x < XL else 14 if x < XM else 14 + 14 * (x - XM) / (XT - XM)
    for s in (-1, 1):                                                                                                       # its side walls: one square each, a cream coping, an upright block at each flight's head
        zi, zo = s * SW, s * AW; P = [(X0, 0), (X0, 1.0), (XL - 2.6, ln(XL - 2.6) + 1.0), (XL - 2.6, 16.3), (XM + 1.0, 16.3), (XM + 1.0, ln(XM + 1.0) + 1.0), (XT - 2.6, ln(XT - 2.6) + 1.0), (XT - 2.6, 30.0), (XT, 30.0), (XT, 0)]
        for z, d in ((zi, -s), (zo, s)):
            for (xa, ya), (xb, yb) in zip(P[1:-2], P[2:-1]):
                if xb - xa < .01: continue
                g.face('red', [(xa, 0 if d == s else max(0, ln(xa) - .6), z), (xb, 0 if d == s else max(0, ln(xb) - .6), z), (xb, yb, z), (xa, ya, z)], (0, 0, d)); e = z + d * .1
                g.face('cream', [(xa, ya - .8, e), (xb, yb - .8, e), (xb, yb, e), (xa, ya, e)], (0, 0, d)); g.face('cream', [(xa, ya - .8, z), (xb, yb - .8, z), (xb, yb - .8, e), (xa, ya - .8, e)], (0, -1, 0))
                if d == s and xa < XL: g.face('turq', [(xa, ya - 1.25, z + d * .04), (xb, yb - 1.25, z + d * .04), (xb, yb - .8, z + d * .04), (xa, ya - .8, z + d * .04)], (0, 0, d))
        for (xa, ya), (xb, yb) in zip(P[1:-1], P[2:]):
            if abs(xb - xa) > .01: g.face('cream', [(xa, ya, zi - s * .1), (xb, yb, zi - s * .1), (xb, yb, zo + s * .1), (xa, ya, zo + s * .1)], (0, 1, 0))
            elif yb > ya: g.face('cream', [(xa, ya, zi - s * .1), (xa, ya, zo + s * .1), (xa, yb, zo + s * .1), (xa, yb, zi - s * .1)], (-1, 0, 0))
            elif yb > 1: g.face('cream', [(xa, yb, zi - s * .1), (xa, yb, zo + s * .1), (xa, ya, zo + s * .1), (xa, ya, zi - s * .1)], (1, 0, 0))
        g.face('red', [(XT + .01, 28, zi), (XT + .01, 28, zo), (XT + .01, 30, zo), (XT + .01, 30, zi)], (1, 0, 0)); g.face('red', [(X0, 0, zi), (X0, 0, zo), (X0, 1, zo), (X0, 1, zi)], (-1, 0, 0))
        for x, y in ((XL - .8 + 0, 16.3), (XT - 1.3, 30.0)): zz = (zi + zo) / 2; g.box('stone', x, y, zz, 1.5, .5, 1.5); g.box('stone', x, y + .5, zz, 1.0, .5, 1.0)
        for q in range(5): x = X0 + 4 + q * 3.6; y = ln(x) - 1.6; (disc(g, 'turq', (x, 0, zo), (0, 0, s), 0, max(1.0, y * .5), .62, .16, 12, 'cream') if y > 1.4 else None)
    # THE TWO SHRINES on top, side by side: the rain god's (turquoise) and the war god's (red). Each fills 3 x 3 squares: walls a square thick, a chamber one square wide and two deep
    for z, wall, trim, comb in ((-8.75, 'teal', 'turq', 'turq'), (8.75, 'red', 'ochre', 'red')): shrine(g, 1.75, 28, z, wall, trim, comb)
    return g
def shrine(g, x, y, z, wall, trim, comb):
    a = 5.05; H = 5.2; d = 1.55; D = 3.7                                                                                    # half its foot; the walls; the doorway's half width and height
    W = lambda m, x0, z0, x1, z1, y0, y1, n: g.face(m, [(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], n)
    x0, x1, z0, z1 = x - a, x + a, z - a, z + a
    W(wall, x0, z0, x0, z - d, y, y + H, (-1, 0, 0)); W(wall, x0, z + d, x0, z1, y, y + H, (-1, 0, 0)); W(wall, x0, z - d, x0, z + d, y + D, y + H, (-1, 0, 0)); W(wall, x1, z0, x1, z1, y, y + H, (1, 0, 0)); W(wall, x0, z0, x1, z0, y, y + H, (0, 0, -1)); W(wall, x0, z1, x1, z1, y, y + H, (0, 0, 1))
    xb = x + 1.75; W('ochre', x0, z - d, xb, z - d, y, y + D, (0, 0, 1)); W('ochre', x0, z + d, xb, z + d, y, y + D, (0, 0, -1)); W(comb, xb, z - d, xb, z + d, y, y + D, (-1, 0, 0)); g.face('wood', [(x0, y + D, z - d), (xb, y + D, z - d), (xb, y + D, z + d), (x0, y + D, z + d)], (0, -1, 0))
    for q in range(5): g.box('wood', x0 + .9 + q * 1.35, y + D - .22, z, .26, .22, 2 * d, bottom=True)                      # the chamber's roof beams
    disc(g, 'cream', (xb, 0, z), (-1, 0, 0), 0, y + 2.4, .8, .14, 14, 'dark')
    for s in (-1, 1): g.box('cream', x0 - .12, y, z + s * (d + .32), .5, D + .1, .62); g.box('turq' if comb == 'red' else 'red', x0 - .4, y + D - .9, z + s * (d + .32), .12, .5, .62)
    g.box('cream', x0 - .12, y + D, z, .6, .7, 2 * d + 1.9, bottom=True); [disc(g, comb, (x0 - .42, 0, z), (-1, 0, 0), q * .95, y + D + .35, .24, .08, 8) for q in range(-2, 3)]
    for n, _ in FOUR:                                                                                                       # the foot, the painted band, the cornice
        n = np.array(n, float); o = np.array([x, 0, z]) + n * a; t = side(n)
        for u0, u1 in ([(-a, -d - .65), (d + .65, a)] if n[0] == -1 else [(-a, a)]): slab(g, 'foot', o, n, u0, y, u1, y + .7, .12); slab(g, trim, o, n, u0, y + H - 1.0, u1, y + H - .45, .1)
        if n[0] != -1: [fret(g, 'cream', o, n, u, y + 1.5, .42, f) for u, f in ((-4.2, 1), (.4, 1))]
        else: [disc(g, trim, o, n, s * 3.7, y + 2.4, .55, .14, 10, 'cream') for s in (-1, 1)]
    g.box('cream', x, y + H - .45, z, 2 * a + .5, .9, 2 * a + .5, bottom=True)
    b0, b1, h0, h1 = 4.9, 3.9, y + H + .45, y + H + 4.4                                                                     # the high leaning roof, studs in rows
    for n, _ in FOUR:
        n = np.array(n, float); t = side(n); Q = lambda u, v: np.array([x + .5, 0, z]) + n * (b0 + (b1 - b0) * v) + t * u * (b0 + (b1 - b0) * v) + np.array([0, h0 + (h1 - h0) * v, 0]); up = np.array([0, .25, 0]); g.face(wall, [Q(-1, 0), Q(1, 0), Q(1, 1), Q(-1, 1)], n + up)
        for m, v0, v1, u in ((trim, .08, .2, 1), ('cream', .84, 1, 1), (comb if wall == 'teal' else 'cream', .3, .74, .72)): g.face(m, [Q(-u, v0) + n * .05, Q(u, v0) + n * .05, Q(u, v1) + n * .05, Q(-u, v1) + n * .05], n + up)
        for r in range(2):
            for q in range(5): c = Q(-.56 + q * .28, .42 + r * .2) + n * .08; g.box('bone' if comb == 'red' else 'cream', c[0], c[1] - .26, c[2], .52, .52, .52)
    g.box('cream', x + .5, h1, z, 2 * b1 + .5, .6, 2 * b1 + .5, bottom=True)
    top = h1 + .6; g.box(wall, x + 1.6, top, z, 1.3, 3.6, 2 * b1 - .6)                                                      # the roof comb, the god's own stripes on its face, stepped merlons over it
    for s in (-1, 1): [rect(g, comb if q % 2 == 0 else 'cream', (x + 1.6 + s * .65, 0, z), (s, 0, 0), -3.45 + q * .986, top + .3, -3.45 + (q + 1) * .986, top + 3.0, .05) for q in range(7)]
    g.box('cream', x + 1.6, top + 3.6, z, 1.6, .4, 2 * b1 - .2, bottom=True); [merlon(g, 'cream', x + 1.6, top + 4.0, z - 2.9 + q * 1.45, 1, pi / 2) for q in range(5)]

# ---------------------------------------------------------------- THE BALL COURT (origin = its middle; 9 squares x 8, sunk one level; two walls of 5 x 2)
def ball_court():
    g = Geo(); S = 1.75; L = 8.75
    A = [(-15.75, -14), (15.75, -14), (15.75, 14), (-15.75, 14)]                                                            # the sunk ground's rim: cream walls, a red line
    def wall(p, q, n, y0=-S, y1=0): g.face('cream', [(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], (n[0], 0, n[1])); o = np.array([n[0], 0, n[1]]) * .05; g.face('red', [np.array(v) + o for v in ((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y0 + .45, q[1]), (p[0], y0 + .45, p[1]))], (n[0], 0, n[1]))
    e = .06; wall((-15.75 + e, -14), (-15.75 + e, 14), (1, 0)); wall((15.75 - e, -14), (15.75 - e, 14), (-1, 0))
    for x0, x1 in ((-15.75, -L), (L, 15.75)): wall((x0, -14 + e), (x1, -14 + e), (0, 1))
    g.face('floor', [(-15.75, -S + .03, -7), (15.75, -S + .03, -7), (15.75, -S + .03, 7), (-15.75, -S + .03, 7)], (0, 1, 0))
    for x0, x1 in ((-15.75, -L), (L, 15.75)):
        for z0, z1 in ((-14, -7), (7, 14)): g.face('floor', [(x0, -S + .03, z0), (x1, -S + .03, z0), (x1, -S + .03, z1), (x0, -S + .03, z1)], (0, 1, 0))
    for m, x0, x1, z0, z1 in (('red', -15.2, 15.2, -.18, .18), ('turq', -.18, .18, -6.6, 6.6), ('red', -L - .18, -L + .18, -13.6, 13.6), ('red', L - .18, L + .18, -13.6, 13.6)): g.face(m, [(x0, -S + .05, z0), (x1, -S + .05, z0), (x1, -S + .05, z1), (x0, -S + .05, z1)], (0, 1, 0))
    for r, m in ((2.4, 'red'), (2.0, 'cream'), (1.1, 'turq')): g.face(m, [(r * math.cos(k * pi / 10), -S + .06 + (2.4 - r) * .01, r * math.sin(k * pi / 10)) for k in range(20)], (0, 1, 0))
    for s in (-1, 1):                                                                                                       # a wall: a low bench, the slope the ball runs up, the upright with its ring
        P = [(7.0, -S), (7.0, -.4), (8.0, -.4), (9.8, 1.3), (9.8, 5.2), (14.0, 5.2), (14.0, 0)]; mt = ['cream', 'ochre', 'cream', 'red', None, 'red']
        for (za, ya), (zb, yb), m in zip(P[:-1], P[1:], mt):
            if m: g.face(m, [(-L, ya, s * za), (L, ya, s * za), (L, yb, s * zb), (-L, yb, s * zb)], ((0, 1, 0) if ya == yb else (0, .5, -s) if za != zb else (0, 0, -s if za < 14 else s)))
        for x in (-L, L): g.face('cream', [(x, y, s * z) for z, y in ((7, -S), (7, -.4), (8, -.4), (9.8, 1.3), (14, 1.3), (14, -S))], (x, 0, 0)); g.face('red', [(x, y, s * z) for z, y in ((9.8, 1.3), (9.8, 5.2), (14, 5.2), (14, 1.3))], (x, 0, 0))
        g.box('cream', 0, 5.2, s * 11.9, 2 * L + .3, .55, 4.5, bottom=True); g.box('turq', 0, 4.75, s * 11.9, 2 * L + .12, .45, 4.3); g.box('foot', 0, 0, s * 12.0, 2 * L + .16, .8, 4.16)
        n = (0, 0, -s); o = (0, 0, s * 9.8)
        for q in (-6.3, -3.9, 3.9, 6.3): disc(g, 'cream', o, n, q, 3.2, .72, .12, 12, 'dark')
        for q in (-1, 1): fret(g, 'ochre', o, n, q * 1.5, 2.2, .3, q)
        for k in range(7): merlon(g, 'cream', -7.5 + k * 2.5, 5.75, s * 13.6, 1)
        for x in (-7.2, 7.2): g.box('red', x, 5.75, s * 11.4, 2.2, .5, 2.6); g.box('cream', x, 6.25, s * 11.4, 1.6, .4, 2.0)
        for k in range(14):                                                                                                 # the stone ring, upright, its hole along the court
            a, b = 2 * pi * k / 14, 2 * pi * (k + 1) / 14; c = np.array([0, 3.4, s * 8.75]); R = lambda t, r, d: c + np.array([d, r * math.sin(t), r * math.cos(t)]); m = 'turq' if k % 2 else 'stone'
            for d in (-.25, .25): g.face(m, [R(a, .55, d), R(b, .55, d), R(b, 1.15, d), R(a, 1.15, d)], (d, 0, 0))
            mid = R((a + b) / 2, 1, 0) - c; g.face('stone', [R(a, 1.15, -.25), R(b, 1.15, -.25), R(b, 1.15, .25), R(a, 1.15, .25)], mid); g.face('stone', [R(a, .55, -.25), R(b, .55, -.25), R(b, .55, .25), R(a, .55, .25)], -mid)
    return g

# ---------------------------------------------------------------- THE STAR TOWER (origin = the platform's middle; 7 x 9 squares, two levels up; the round tower 3 x 3, its lookout at level 5)
def star_tower():
    g = Geo(); H, T, Z = 3.5, 8.75, 3.5; w, d = 12.25, 15.75; R = 5.45
    for n, ew in FOUR:
        n = np.array(n, float); h, b = (w, d) if ew else (d, w); o = n * (h - .45); spans = [(-b, b)] if n[2] != -1 else [(-b, -1.75), (1.75, b)]
        for a, c in spans:
            aa, cc = a + (.45 if a == -b else 0), c - (.45 if c == b else 0); rect(g, 'cream', o, n, aa, 0, cc, H - .9, 0); slab(g, 'foot', o, n, aa, 0, cc, .7, .43); g.face('foot', [o + side(n) * q + np.array([0, .7, 0]) + n * e for q, e in ((aa, 0), (cc, 0), (cc, .43), (aa, .43))], (0, 1, 0)); slab(g, 'cream', o, n, a, H - .9, c, H, .45); slab(g, 'red', o, n, aa, H - 1.3, cc, H - .9, .14)
            q = (math.ceil(aa / C - .5 + .1) + .5) * C
            while q < cc - .8: disc(g, 'turq', o, n, q, 1.55, .5, .14, 10, 'cream'); q += C
    g.face('floor', [(-w, H + .012, -d), (w, H + .012, -d), (w, H + .012, d), (-w, H + .012, d)], (0, 1, 0))
    def flight(z0, z1, y0, y1, hw):                                                                                         # climbs south, one square wide, its side walls inside its own square
        n = round((y1 - y0) / .32); run, rise = (z1 - z0) / n, (y1 - y0) / n
        for i in range(n): z, y = z0 + i * run, y0 + (i + .5) * rise; g.face('red' if i % 3 == 2 else 'cream', [(-hw, y - rise, z), (hw, y - rise, z), (hw, y, z), (-hw, y, z)], (0, 0, -1)); g.face('floor', [(-hw, y, z), (hw, y, z), (hw, y, z + run), (-hw, y, z + run)], (0, 1, 0))
        for s in (-1, 1):
            for q, k in ((s * hw, -s), (s * 1.75, s)): g.face('red', [(q, y0, z0), (q, y0, z1), (q, y1 + .35, z1), (q, y0 + .35, z0)], (k, 0, 0))
            if s > 0: g.face('red', [(-hw, y1 - rise / 2, z1), (hw, y1 - rise / 2, z1), (hw, y1 + .012, z1), (-hw, y1 + .012, z1)], (0, 0, -1))
            g.face('cream', [(s * hw, y0 + .35, z0), (s * 1.75, y0 + .35, z0), (s * 1.75, y1 + .35, z1), (s * hw, y1 + .35, z1)], (0, 1, -.5)); g.face('cream', [(s * hw, y0, z0), (s * 1.75, y0, z0), (s * 1.75, y0 + .35, z0), (s * hw, y0 + .35, z0)], (0, 0, -1)); g.face('cream', [(s * hw, y1, z1), (s * 1.75, y1, z1), (s * 1.75, y1 + .35, z1), (s * hw, y1 + .35, z1)], (0, 0, 1))
    flight(-22.75, -15.75, 0, H, 1.45); flight(-12.25, -1.75, H, T, 1.45)
    A = [2 * pi * k / 28 for k in range(29)]; q0 = Geo()                                                                    # the drum, round, on its three squares; its corners are square buttresses
    def turn(m, prof): q0.sweep(m, prof, A)
    turn('foot', [(R + .25, H), (R + .25, H + .7), (R, H + .7)]); turn('cream', [(R, H + .7), (R - .12, T - 1.5)]); turn('red', [(R + .05, T - 1.5), (R + .05, T - .8)]); turn('cream', [(R - .1, T - .8), (R + .2, T - .55), (R + .2, T + .02), (.02, T + .02)])
    for m, (P, Nn, U, I) in q0.q.items(): M = g.q.setdefault(m, [[], [], [], []]); b = len(M[0]); M[0] += [p + np.array([0, 0, Z]) for p in P]; M[1] += Nn; M[2] += U; M[3] += [i + b for i in I]
    for k in range(12):
        a = 2 * pi * k / 12 + pi / 12; ra = np.array([math.cos(a), 0, math.sin(a)]); tg = np.array([-math.sin(a), 0, math.cos(a)])
        if ra[2] < -.8: continue
        c = np.array([0, 0, Z]) + ra * (R + .04); g.face('dark', [c + tg * u + np.array([0, v, 0]) for u, v in ((-.4, H + 1.9), (.4, H + 1.9), (.4, H + 3.1), (-.4, H + 3.1))], ra); g.box('wood', *(c + ra * .05 + np.array([0, H + 3.1, 0])), .3, .2, 1.2, a, bottom=True)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * 3.95, Z + sz * 3.95; g.box('cream', x, H, z, 2.5, T - H + .02, 2.5); g.box('foot', x, H, z, 2.62, .7, 2.62); g.box('red', x, T - 1.5, z, 2.56, .7, 2.56); g.box('cream', x, T + .02, z, 2.6, .55, 2.6); g.box('wood', x, T + .57, z, .34, 3.2, .34)
    for sx, sz, a in ((-1, 0, 0), (1, 0, 0), (0, 1, pi / 2)): x, z = sx * 5.05, Z + sz * 5.05; g.box('cream', x, T, z, .4, .6, 4.9, a); [merlon(g, 'cream', x + (0 if sx else q), T + .6, z + (q if sx else 0), .8, pi / 2 if sx else 0) for q in (-1.4, 0, 1.4)]
    e = T + 3.6; [g.box('wood', 0, e, Z + s * 3.95, 9.6, .3, .3, bottom=True) or g.box('wood', s * 3.95, e, Z, .3, .3, 9.6, bottom=True) for s in (-1, 1)]
    B = [2 * pi * k / 16 for k in range(17)]; q1 = Geo(); q1.sweep('thatch', [(6.9, e - .3), (4.2, e + 2.1), (.35, e + 5.2)], B); q1.sweep('wood', [(.05, e + 4.9), (4.2, e + 1.85), (6.9, e - .42), (6.9, e - .3)], B); q1.sweep('red', [(.55, e + 4.9), (.55, e + 5.5), (.05, e + 5.9)], B)
    for m, (P, Nn, U, I) in q1.q.items(): M = g.q.setdefault(m, [[], [], [], []]); b = len(M[0]); M[0] += [p + np.array([0, 0, Z]) for p in P]; M[1] += Nn; M[2] += U; M[3] += [i + b for i in I]
    return g

# ---------------------------------------------------------------- THE HOUSES (whole squares; the front looks south)
def house(sw, sd, h, wall, trim, seed, door=False, upper=False, garden=False, fretted=True):
    g = Geo(); rnd = random.Random(seed); w, d = sw * C / 2 - .2, sd * C / 2 - .2; t = .4; dh, dw = 2.5, .8; other = 'cream' if wall != 'cream' else 'red'
    for n, ew in FOUR:
        n = np.array(n, float); a, b = (w, d) if ew else (d, w); o = n * a; front = n[2] == 1
        if door and front: rect(g, wall, o, n, -b, 0, -dw, h, 0); rect(g, wall, o, n, dw, 0, b, h, 0); rect(g, wall, o, n, -dw, dh, dw, h, 0)
        else: rect(g, wall, o, n, -b, 0, b, h, 0)
        for u0, u1 in ([(-b, -dw - .3), (dw + .3, b)] if door and front else [(-b, b)]): slab(g, 'foot', o, n, u0, 0, u1, .45, .12); slab(g, other, o, n, u0, .45, u1, 1.25, .04)
        slab(g, trim, o, n, -b, h - .75, b, h - .35, .06)
        bays = max(1, round(2 * b / C))
        for k in range(bays):
            u = -b + (k + .5) * 2 * b / bays
            if door and front and abs(u) < 1.4: continue
            if front and fretted: fret(g, trim, o, n, u - 1.05, 1.55, .35, 1 if k % 2 else 1)
            elif (k + seed) % 2 == 0: rect(g, 'dark', o, n, u - .42, 1.9, u + .42, 2.75, .02); slab(g, 'wood', o, n, u - .7, 2.75, u + .7, 2.95, .16); slab(g, trim, o, n, u - .6, 1.72, u + .6, 1.9, .14)
            else: disc(g, trim, o, n, u, 2.2, .42, .1, 8, other)
    if door:                                                                                                                # an inside: cream walls, a beamed roof, a red skirting
        g.box('cream', 0, dh, d + .1, 2 * dw + 1.2, .32, .5, bottom=True); [g.box(trim, s * (dw + .22), 0, d + .1, .42, dh, .5) for s in (-1, 1)]; iw, idp = w - t, d - t
        for n, ew in FOUR:
            m = -np.array(n, float); a, b = (iw, idp) if ew else (idp, iw); o = -m * a; fr = n[2] == 1
            for u0, u1 in ([(-b, -dw), (dw, b)] if fr else [(-b, b)]): rect(g, 'cream', o, m, u0, 0, u1, h - .5, 0); rect(g, 'red', o, m, u0, 0, u1, .5, .02)
            if fr: rect(g, 'cream', o, m, -dw, dh, dw, h - .5, 0)
        for s in (-1, 1): g.face(trim, [(s * dw, 0, d), (s * dw, 0, d - t), (s * dw, dh, d - t), (s * dw, dh, d)], (-s, 0, 0))
        g.face('wood', [(-dw, dh, d - t), (dw, dh, d - t), (dw, dh, d), (-dw, dh, d)], (0, -1, 0)); g.face('cream', [(-iw, h - .5, -idp), (iw, h - .5, -idp), (iw, h - .5, idp), (-iw, h - .5, idp)], (0, -1, 0)); g.face('floor', [(-iw, .03, -idp), (iw, .03, -idp), (iw, .03, d), (-iw, .03, d)], (0, 1, 0))
        k = -iw + .7
        while k < iw: g.box('wood', k, h - .78, 0, .24, .28, 2 * idp, bottom=True); k += 1.3
    k = -w + .6
    while k < w - .3: g.box('wood', k, h - 1.12, 0, .24, .24, 2 * d + .7, bottom=True) if not door else [g.box('wood', k, h - 1.12, s * (d + .15), .24, .24, .5, bottom=True) for s in (-1, 1)]; k += 1.15
    g.box('cream', 0, h - .35, 0, 2 * w + .3, .35, 2 * d + .3, bottom=True); y = h
    for x, z, a, b in ((0, d - .1, 2 * w + .3, .45), (0, -d + .1, 2 * w + .3, .45), (w - .1, 0, .45, 2 * d - .6), (-w + .1, 0, .45, 2 * d - .6)): g.box('cream', x, y, z, a, .5, b)
    n = round(2 * w / 2.3); [merlon(g, 'cream', -w + (k + .5) * 2 * w / n, y + .5, s * (d - .1), .85) for k in range(n) for s in (-1, 1)]
    if upper:
        uw, ud = w * .55, d * .62; ux = -w * .32; g.box(other, ux, y, -d * .22, 2 * uw, 2.9, 2 * ud, top=False); g.box('cream', ux, y + 2.9, -d * .22, 2 * uw + .4, .4, 2 * ud + .4, bottom=True); o = (ux, 0, -d * .22 + ud)
        rect(g, 'dark', o, (0, 0, 1), -.45, y + 1.1, .45, y + 2.1, .02); slab(g, trim, o, (0, 0, 1), -uw, y + 2.4, uw, y + 2.7, .05); [merlon(g, 'cream', ux + q * uw * .62, y + 3.3, -d * .22 + ud - .1, .75) for q in (-1, 0, 1)]
        for s in (-1, 1): g.box('wood', w * .15 + .3, y, s * 1.0 + d * .1, .16, 2.3, .16); g.box('wood', w - .5, y, s * 1.0 + d * .1, .16, 2.1, .16)
        g.face('thatch', [(w * .1, y + 2.4, -1.3 + d * .1), (w - .2, y + 2.05, -1.3 + d * .1), (w - .2, y + 2.05, 1.3 + d * .1), (w * .1, y + 2.4, 1.3 + d * .1)], (0, 1, 0)); g.face('thatch', [(w * .1, y + 2.38, -1.3 + d * .1), (w - .2, y + 2.03, -1.3 + d * .1), (w - .2, y + 2.03, 1.3 + d * .1), (w * .1, y + 2.38, 1.3 + d * .1)], (0, -1, 0))
    if garden:                                                                                                              # a roof garden: beds with leaves and flowers, a jar
        for x, z, a, b in ((0, -d * .4, 2 * w - 1.6, 1.4), (-w * .55, d * .3, 1.4, d * .8)):
            g.box('foot', x, y, z, a, .45, b)
            for k in range(int(a * b * 3)):                                                                                  # a plant: seven blades, a flower on every other one
                c = np.array([x + rnd.uniform(-.42, .42) * a, y + .45, z + rnd.uniform(-.42, .42) * b]); q = rnd.uniform(.5, 1.1)
                for e in range(7): an = e * 2 * pi / 7 + rnd.random(); ra, tg = np.array([math.cos(an), 0, math.sin(an)]), np.array([-math.sin(an), 0, math.cos(an)]); T = [c - tg * .09, c + tg * .09, c + ra * q * rnd.uniform(.3, .6) + np.array([0, q, 0])]; [g.face('green', T, v) for v in (-ra, ra)]
                if k % 2: g.box(rnd.choice(['red', 'ochre', 'cream']), c[0], c[1] + q * .8, c[2], .2, .2, .2, rnd.random() * 3)
    for k in range(3):
        x, z = w * .62 - (k == 2) * .75, d * .45 - k * .7
        A = [2 * pi * q / 8 for q in range(9)]; q = Geo(); q.sweep('ochre' if k % 2 else 'red', [(.22, 0), (.38, .3), (.34, .6), (.18, .78), (.24, .92), (.02, .92)], A)
        for m, (P, Nn, U, I) in q.q.items(): M = g.q.setdefault(m, [[], [], [], []]); b = len(M[0]); M[0] += [p + np.array([x, y, z]) for p in P]; M[1] += Nn; M[2] += U; M[3] += [i + b for i in I]
    return g

# ---------------------------------------------------------------- THE SKULL RACK (5 squares x 1)
def skull(g, x, y, z, a, s=.46):
    ca, sa = math.cos(a), math.sin(a); R = lambda u, v, d: np.array([x + u * ca - d * sa, y + v, z + u * sa + d * ca]); f = np.array([-sa, 0, ca])
    g.box('bone', x, y, z, s, s * .8, s * .95, a); j = R(0, -s * .3, s * .16); g.box('bone', *j, s * .62, s * .34, s * .55, a)
    for u in (-.24, .24): g.face('dark', [R((u - .13) * s, s * .22, s * .49), R((u + .13) * s, s * .22, s * .49), R((u + .13) * s, s * .5, s * .49), R((u - .13) * s, s * .5, s * .49)], f)
    g.face('dark', [R(-.16 * s, -s * .2, s * .45), R(.16 * s, -s * .2, s * .45), R(.16 * s, -s * .12, s * .45), R(-.16 * s, -s * .12, s * .45)], f)
def skull_rack():
    g = Geo(); rnd = random.Random(3); w = 8.6; g.box('foot', 0, 0, 0, 2 * w, .5, 3.3); g.box('cream', 0, .5, 0, 2 * w - .3, .9, 3.0); g.box('red', 0, 1.4, 0, 2 * w, .25, 3.3, bottom=True)
    for n in ((0, 0, 1), (0, 0, -1)): [disc(g, 'dark' if k % 2 else 'turq', (0, 0, n[2] * 1.5), n, -7.7 + k * 1.4, .95, .3, .07, 8, 'bone') for k in range(12)]
    for k in range(8): x = -8.1 + k * 16.2 / 7; [g.box('wood', x, 1.65, z, .26, 5.6 + rnd.uniform(-.2, .3), .26) for z in (-.75, .75)]
    for r in range(5):
        y = 2.45 + r * 1.0
        for z in (-.75, .75):
            g.box('wood', 0, y + .12, z, 2 * w - .2, .1, .1, bottom=True)
            for k in range(7):
                for q in range(3): (skull(g, -8.1 + (k + (q + .5) / 3) * 16.2 / 7, y - .05, z, (0 if z > 0 else pi) + rnd.uniform(-.25, .25)) if rnd.random() > .07 else None)
    return g

OUT = {'tn_pyramid': (pyramid, (60, 40), -2, 50), 'tn_ball_court': (ball_court, (16, 14.5), -2, 8), 'tn_star_tower': (star_tower, (13, 23), -2, 20), 'tn_skull_rack': (skull_rack, None, 0, 0),
       'tn_house_cream': (lambda: house(2, 2, 4.2, 'cream', 'turq', 1), None, 0, 0), 'tn_house_red': (lambda: house(2, 2, 4.4, 'red', 'ochre', 2, upper=True), None, 0, 0), 'tn_house_garden': (lambda: house(2, 2, 3.9, 'cream', 'red', 3, garden=True), None, 0, 0),
       'tn_house_tall': (lambda: house(3, 2, 4.6, 'cream', 'red', 4, upper=True), None, 0, 0), 'tn_house_open_cream': (lambda: house(3, 2, 4.0, 'cream', 'turq', 5, door=True, garden=True), None, 0, 0), 'tn_house_open_red': (lambda: house(3, 2, 4.2, 'red', 'ochre', 6, door=True, upper=True), None, 0, 0)}
if __name__ == '__main__':
    K.SHEETS, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
    for name in (sys.argv[3].split(',') if len(sys.argv) > 3 else OUT): fn, half, y0, y1 = OUT[name]; K.write(os.path.join(out, name + '.glb'), fn(), half, y0, y1)
