#!/usr/bin/env python3
"""bake-giant-tree.py — THE GIANT TREE of the Bug Colony (2026-12-24, mondo: "a big tree that you can go into ... the big tree can be a weenie seen
from other areas of the game", then "it could a little taller/bigger": 180 m). Plan: docs/notes/areas-complexes.md "THE GIANT TREE".

Built in metres with bake-trees.py's own brushes (wood + painted leaf sprays), no Blender, no Meshy, nothing cut from a picture:
  THE TRUNK  : one fluted, slightly twisted column flaring into nine buttress roots; THE ROOT GATE is a pointed arch cut into it on the SOUTH (+Z)
               side between two roots, 11 m wide, 15 m high, a recess that ends in a dark sheet with a warm glow (the door to the inside stands there).
  THE ROOTS  : a root runs on along the ground from every buttress; three more leave the trunk higher up and arch over the ground (walk under them).
  THE BOUGHS : great boughs to round leaf masses; one low bough to the EAST (+X), 50 m up: the hive and the lookout belong to it.
  THE LEAVES : each mass is a cluster of leaf puffs in the oak's own green, three painted tones; hanging vines at the rim; moss on the trunk.
  THE LOG    : a dead bough of the same tree lying on the ground (giant_log.glb, along X): a hollow trunk you walk through, moss along its back.
  python3 bake-giant-tree.py <tree_rt_4.glb (the pack oak, for its green)> <out dir>   -> giant_tree.glb + giant_tree_far.glb (the horizon's light copy) + giant_log.glb
  THE GRASS  : a tuft of broad blades 4 m high (giant_grass_1 / _2.glb), what a lawn is to an ant; giant_fern.glb and giant_web.glb (an orb web, 7 x 6 m) go with it.
  --log writes only the log, --grass <out dir> only the grass, the fern and the web; --foot <dir> writes tree-foot.json (which squares the trunk and the roots stand on, for bake-bug-colony.js)"""
import sys, os, io, math, random, json, struct, importlib.util
import numpy as np
from PIL import Image, ImageDraw
_sp = importlib.util.spec_from_file_location('bt', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake-trees.py'))
bt = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(bt)
V, unit, perp = bt.V, bt.unit, bt.perp
H, FORK, SEED = 180.0, 76.0, 1224
GATE_W, GATE_H, GATE_IN, SOUTH = 5.5, 15.0, 12.0, math.pi / 2          # half width, height, the recess's end (metres from the middle)
wrap = lambda a: math.atan2(math.sin(a), math.cos(a))
_r = random.Random(SEED)
LOBES = [(SOUTH - 0.42, 1.0), (SOUTH + 0.42, 1.0)] + [(SOUTH + 0.42 + (2 * math.pi - 0.84) * (k + 1) / 8 + _r.uniform(-.1, .1), _r.uniform(.75, 1.2)) for k in range(7)]

def rad(y, a):
    """the trunk's skin at a height and an angle"""
    y = max(0.0, y); t = max(0.0, 1 - y / 46.0); b = wrap(a); f = 0.0
    r = 19.0 * (1 - 0.2 * min(1, y / FORK)) + 4.5 * t * t + 2.2 * max(0, (y - 60) / 20) ** 2
    for c, s in LOBES:
        tw = 0.30 * (y / FORK) * min(1, y / 20.0); d = abs(wrap(b - c - tw)); f += s * math.exp(-(d / 0.19) ** 2) * (2.0 + 17 * t ** 3.4)
    fl = b - 0.30 * (y / FORK)
    return r + f + 0.55 * math.sin(fl * 27 + 1.1 * math.sin(y * .13)) + 0.3 * math.sin(fl * 61 + y * .1) + 0.8 * math.sin(y * .16 + fl * 3) * (y / FORK)

def gate_half(y):
    """the arch's half width at a height (0 above it)"""
    return GATE_W * (1 - (max(0, y) / GATE_H) ** 2.4) if y < GATE_H else 0.0

def trunk(W, far):
    ys = [-2.0] + [GATE_H * k / (4 if far else 14) for k in range((4 if far else 14) + 1)]; n = 7 if far else 26
    ys += [GATE_H + 0.05] + [GATE_H + (FORK + 8 - GATE_H) * ((k + 1) / n) ** 1.1 for k in range(n)]
    S0 = 0.40; no = 34 if far else 168; ne = 2 if far else 9; ni = 2 if far else 6; grid = []
    for y in ys:
        g = gate_half(max(0, y)); row = []; r0 = rad(y, SOUTH); ga = max(0.004, math.asin(min(.9, g / r0))); cut = y < GATE_H
        A = [(SOUTH + S0 + (2 * math.pi - 2 * S0) * k / no, 0) for k in range(no + 1)]                          # round the back, east side last
        A += [(SOUTH - S0 + (S0 - ga) * (k + 1) / ne, 0) for k in range(ne)]                                    # up to the arch's edge
        A += [(SOUTH - ga + 2 * ga * k / ni, 1) for k in range(ni + 1)]                                         # the recess's end wall
        A += [(SOUTH + ga + (S0 - ga) * k / ne, 0) for k in range(ne + 1)]                                      # the other edge, back to the start
        for a, inn in A:
            r = rad(y, a)
            if inn and cut: x = r0 * math.sin(ga) * (wrap(SOUTH - a) / ga); row.append(V(x, y, GATE_IN)); continue
            row.append(V(r * math.cos(a), y, r * math.sin(a)))
        grid.append(row)
    add_grid(W, grid, 8.0, round_u=True)

def add_grid(M, grid, tile, round_u=False):
    """rows x columns of points -> a smooth sheet, one picture every `tile` metres"""
    R, C = len(grid), len(grid[0]); P = np.array(grid); N = np.zeros_like(P); T = []
    for k in range(R - 1):
        a, b, c, d = P[k, :-1], P[k, 1:], P[k + 1, :-1], P[k + 1, 1:]
        n1 = np.cross(c - a, b - a); n2 = np.cross(c - b, d - b)
        for nn, idx in ((n1, ((k, 0), (k + 1, 0), (k, 1))), (n2, ((k, 1), (k + 1, 0), (k + 1, 1)))):
            for rr, cc in idx: N[rr, cc:cc + C - 1] += nn
        for s in range(C - 1): i = k * C + s; T += [(i, i + C, i + 1), (i + 1, i + C, i + C + 1)]
    if round_u: e = N[:, 0] + N[:, -1]; N[:, 0] = e; N[:, -1] = e
    mid = P.mean((0, 1)); flat = N.reshape(-1, 3); ln = np.linalg.norm(flat, axis=1, keepdims=True); flat = flat / np.maximum(ln, 1e-9)
    if round_u and np.einsum('ij,ij->i', flat, (P - V(0, 1, 0) * P[..., 1:2]).reshape(-1, 3)).mean() < 0: flat = -flat; T = [(a, c, b) for a, b, c in T]
    U = []; cu = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[min(R - 1, R // 2)], axis=0), axis=1))]); tot = max(1, round(cu[-1] / tile)) if round_u else cu[-1] / tile
    dv = np.concatenate([np.zeros((1, C)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), axis=0)]) if R > 1 else np.zeros((1, C))
    for k in range(R):
        for s in range(C): U.append((cu[s] / max(cu[-1], 1e-6) * tot, -dv[k, s] / tile))
    M.add([tuple(q) for q in P.reshape(-1, 3)], [tuple(q) for q in flat], U, T)

def tube(M, pts, rs, sides, tile=8.0):
    """a limb along pts (radius a point), its ring carried along so it never twists"""
    grid = []; u = None
    for k, p in enumerate(pts):
        t = unit(pts[min(k + 1, len(pts) - 1)] - pts[max(k - 1, 0)])
        u = perp(t)[0] if u is None else unit(u - t * np.dot(u, t)); w = np.cross(t, u)
        grid.append([(p, u, w, rs[k], 2 * math.pi * s / sides) for s in range(sides + 1)])
    P, N, U, T = [], [], [], []; reps = max(1, round(2 * math.pi * rs[0] / tile)); dist = 0
    for k, row in enumerate(grid):
        if k: dist += np.linalg.norm(pts[k] - pts[k - 1])
        for s, (p, u_, w_, r, a) in enumerate(row):
            d = u_ * math.cos(a) + w_ * math.sin(a); P.append(tuple(p + d * r)); N.append(tuple(d)); U.append((s / sides * reps, dist / tile))
    for k in range(len(grid) - 1):
        for s in range(sides): a = k * (sides + 1) + s; b = a + sides + 1; T += [(a, a + 1, b), (a + 1, b + 1, b)]
    M.add(P, N, U, T)

def curve(a, m, b, n, rnd, wob=0.0):
    """a bend from a by m to b, n pieces"""
    L = np.linalg.norm(b - a); out = []
    for k in range(n + 1):
        t = k / n; p = a * (1 - t) ** 2 + m * 2 * t * (1 - t) + b * t * t
        if 0 < k < n: p = p + V(rnd.uniform(-1, 1), rnd.uniform(-.6, .6), rnd.uniform(-1, 1)) * wob * L
        out.append(p)
    return out

def roots(W, far, rnd):
    for c, s in LOBES:                                                       # the buttress runs on along the ground
        reach = rnd.uniform(56, 66) * (0.9 if s < .85 else 1); bend = rnd.uniform(-.22, .22) if abs(wrap(c - SOUTH)) > .6 else (.10 if wrap(c - SOUTH) > 0 else -.10)
        r1 = rad(3, c) - 13; p = [V(math.cos(c + bend * t * t) * (r1 + (reach - r1) * t), (3.4 * (1 - t) ** 1.5 - 1.1 * t + (0 if far else .5 * math.sin(t * 9 + c * 5)) * (1 - t)), math.sin(c + bend * t * t) * (r1 + (reach - r1) * t)) for t in np.linspace(0, 1, 4 if far else 10)]
        tube(W, p, [min(1, .35 + t * 3.2) * 3.5 * s * (1 - t) ** .8 + .35 for t in np.linspace(0, 1, len(p))], 5 if far else 9)
        if far: continue
        for sg in (-1, 1):                                                  # its two forks
            k = rnd.choice((5, 6, 7)); b = c + sg * rnd.uniform(.5, .8); q = p[k]; ln = rnd.uniform(10, 17)
            if abs(wrap(c - SOUTH)) < .6 and sg * wrap(SOUTH - c) > 0: continue                              # nothing across the way in
            e = q + V(math.cos(b) * ln, -q[1] - 1.2, math.sin(b) * ln); tube(W, curve(q, (q + e) / 2 + V(0, .6, 0), e, 5, rnd, .02), [1.5 * s * (1 - t) + .2 for t in np.linspace(0, 1, 6)], 7)
    if far: return
    for c in (LOBES[3][0] + .33, LOBES[5][0] + .34, LOBES[7][0] + .3):          # the arches: off the trunk 13 m up, over your head, into the ground
        d = V(math.cos(c), 0, math.sin(c)); a = d * (rad(13, c) - 2.5) + V(0, 13, 0); e = d * rnd.uniform(56, 62) + V(0, -2, 0)
        p = curve(a, d * 45 + V(0, 23, 0), e, 12, rnd, .008); tube(W, p, [2.6 - 1.2 * t for t in np.linspace(0, 1, 13)], 9)

def crown(W, L, far, rnd):
    mass = []
    for n, r0, y0, mr, off in ((11, 63, 112, 19, .1), (9, 43, 136, 20, .45), (6, 21, 153, 19, .2), (5, 57, 90, 13, .75)):
        for k in range(n): a = off + k * 2 * math.pi / n + rnd.uniform(-.13, .13); q = r0 * rnd.uniform(.9, 1.06); mass.append((V(math.cos(a) * q, y0 + rnd.uniform(-7, 6), math.sin(a) * q), mr * rnd.uniform(.88, 1.12), a, n))
    mass.append((V(2, 163, -3), 18, 0, 1)); mid = V(0, 112, 0)
    for i, (c, r, a, n) in enumerate(mass):
        y0 = {11: 68, 9: 74, 6: 80, 1: 82, 5: 62}[n] + rnd.uniform(-5, 3); st = V(math.cos(a) * (9 if n > 1 else 1), y0, math.sin(a) * (9 if n > 1 else 1)); e = c - V(0, r * .35, 0)
        m = V(math.cos(a) * math.hypot(e[0], e[2]) * .5, y0 + (e[1] - y0) * (.75 if n in (11, 5) else .4), math.sin(a) * math.hypot(e[0], e[2]) * .5)
        br = {11: 5.6, 9: 5.0, 6: 4.6, 1: 5.0, 5: 3.6}[n]; p = curve(st, m, e, 4 if far else 9, rnd, .012 if not far else 0)
        tube(W, p, [br * (1 - .82 * t) for t in np.linspace(0, 1, len(p))], 5 if far else 9)
        leaf_mass(W, L, c, r, p, mid, far, rnd, 5 if far else 25)
    # the low bough to the east: the hive hangs from it, the lookout stands on it
    p = curve(V(12, 48, 2), V(38, 47, 3), V(66, 61, 9), 4 if far else 9, rnd, .008); tube(W, p, [4.4 * (1 - .75 * t) for t in np.linspace(0, 1, len(p))], 5 if far else 9)
    for c, r in ((V(70, 66, 10), 10), (V(60, 65, -3), 7.5)): leaf_mass(W, L, c, r, p, V(40, 40, 0), far, rnd, 2 if far else 7)
    if far: return
    low = [m for m in mass if m[3] in (11, 5)]
    for k in range(42):                                                     # the vines, off the undersides of the low masses
        c, r, a, _ = low[k % len(low)]; b = rnd.uniform(0, 6.28); q = r * rnd.uniform(.2, .75); x, z = c[0] + math.cos(b) * q, c[2] + math.sin(b) * q; top = c[1] - r * .12; ln = rnd.uniform(12, 27); w = rnd.uniform(2.6, 4.2); u0, v0, u1, v1 = bt.uv_cell(rnd.randrange(2), 3)
        for d in (V(math.cos(a), 0, math.sin(a)), V(-math.sin(a), 0, math.cos(a))):
            P = [V(x, top - ln, z) - d * w, V(x, top - ln, z) + d * w, V(x, top, z) + d * w, V(x, top, z) - d * w]; L.add([tuple(e) for e in P], [(0, 1, 0)] * 4, [(u0, v1), (u1, v1), (u1, v0), (u0, v0)], [(0, 1, 2), (0, 2, 3)], both=True)

def leaf_mass(W, L, c, r, bough, mid, far, rnd, n):
    """a round cloud of leaves: small puffs over a flattened ball, a twig to the ones you see from below"""
    ga = math.pi * (3 - math.sqrt(5)); off = rnd.uniform(0, 6.28); shade = c * .62 + mid * .38
    for k in range(n):
        y = 1 - 2 * (k + .5) / n; y = y * .84 + .12; rr = math.sqrt(max(0, 1 - y * y)); a = k * ga + off; q = r * rnd.uniform(.62, .84)
        p = c + V(rr * math.cos(a) * q, y * q * .66, rr * math.sin(a) * q); pr = r * (.66 if far else .41) * rnd.uniform(.85, 1.12)
        if not far and y < .3:
            s = bough[rnd.choice((-1, -2, -3))]; tube(W, curve(s, (s + p) / 2 - V(0, r * .06, 0), p, 3, rnd), [r * .045, r * .035, r * .025, r * .012], 5)
        bt.puff(L, p, pr, rnd, 7 if far else 10, shade, 56, squash=.72)

def moss(L, rnd):
    """moss sheets laid on the trunk's own skin, thick at the foot and on the north side"""
    k = 0
    while k < 95:
        a = rnd.uniform(-math.pi, math.pi); y = 1 + 38 * rnd.random() ** 1.8; s = rnd.uniform(3.2, 6.0) * (1.15 - y / 60)
        if abs(wrap(a - SOUTH)) < .5 and y < 21: continue
        if y > 16 and math.sin(a) > -.1 and rnd.random() < .6: continue
        k += 1; u0, v0, u1, v1 = bt.uv_cell(2 + rnd.randrange(2), 3); da = s / rad(y, a); P, N, U, T = [], [], [], []
        for j in range(4):
            for i in range(4):
                yy = y + (j / 1.5 - 1) * s; aa = a + (i / 1.5 - 1) * da; r = rad(yy, aa) + .28; P.append((r * math.cos(aa), yy, r * math.sin(aa))); N.append(tuple(unit(V(math.cos(aa), .5, math.sin(aa))))); U.append((u0 + (u1 - u0) * i / 3, v1 + (v0 - v1) * j / 3))
        for j in range(3):
            for i in range(3): q = j * 4 + i; T += [(q, q + 4, q + 1), (q + 1, q + 4, q + 5)]
        L.add(P, N, U, T, both=True)

# ---------------------------------------------------------------- the pictures
def noise(rng, S, cx, cy):
    """soft noise that tiles: cx x cy cells over the sheet"""
    g = rng.random((cy, cx)); y = np.arange(S) * cy / S; x = np.arange(S) * cx / S; iy = y.astype(int); ix = x.astype(int); fy = y - iy; fx = x - ix; fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = g[iy % cy][:, ix % cx]; b = g[iy % cy][:, (ix + 1) % cx]; c = g[(iy + 1) % cy][:, ix % cx]; d = g[(iy + 1) % cy][:, (ix + 1) % cx]; fx = fx[None]; fy = fy[:, None]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def bark(pack, S=512):
    """old furrowed bark: long upright plates split by deep dark cracks and cross checks, the pack oak's own bark as the grain on them, a little lichen; it tiles both ways"""
    gr = np.asarray(Image.open(io.BytesIO(pack)).convert('L').resize((256, 256), Image.LANCZOS)).astype(np.float32); gr = np.tile(gr / gr.mean(), (2, 2))
    rng = np.random.default_rng(11); x = np.arange(S)[None] / S; warp = (noise(rng, S, 5, 3) - .5) * .09 + (noise(rng, S, 16, 11) - .5) * .06 + (noise(rng, S, 60, 40) - .5) * .022
    f = lambda n, ph: np.abs(((x + warp) * n + ph) % 1 - .5) * 2                                             # 0 in a crack's middle .. 1 on a plate
    plate = np.minimum(f(8, 0), .4 + f(15, .3) * .9); brk = np.abs(noise(rng, S, 9, 13) - .5) * 2 + (noise(rng, S, 70, 70) - .5) * .12; plate = plate * (.45 + .55 * np.clip(brk * 6, 0, 1))
    h = np.clip(plate * 1.25, 0, 1) ** .7; fine = noise(rng, S, 90, 20) * .5 + noise(rng, S, 170, 60) * .5; v = .20 + .62 * h * (.72 + .5 * fine) * np.clip(.35 + .65 * gr, .4, 1.7) + .10 * (noise(rng, S, 4, 4) - .5)
    lit = np.clip((h - np.roll(h, 3, 1)) * 2.2, -.16, .22); v = np.clip(v + lit, .08, 1)[..., None]
    col = np.array([118, 88, 62.]) * (1 - .25 * noise(rng, S, 6, 5)[..., None]) + np.array([26, 24, 20.]) * noise(rng, S, 9, 9)[..., None]; a = col * v * 1.38
    g = np.clip((noise(rng, S, 8, 6) * .6 + noise(rng, S, 40, 40) * .4 - .60) * 5, 0, .55)[..., None] * h[..., None]; a = a * (1 - g) + np.array([104, 116, 62.]) * v * 1.25 * g
    a = np.round(np.clip(a, 0, 255) / 6) * 6; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def leaves(hsv, cell):
    """the leaf sheet: 4 sprays x 3 tones (many small leaves: a sheet is a whole bough end here), then a row of two vines and two moss patches"""
    SS = 3; S = cell * SS; im = Image.new('RGBA', (4 * S, 4 * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); T = bt.tones(hsv)
    for col in range(4):
        for row in range(3):
            rnd = random.Random(900 + col); ox, oy = col * S, row * S; c = S / 2; t = T[row]; ln0 = S * .066; blobs = [(rnd.uniform(0, 6.28), rnd.uniform(.12, .3) * S, rnd.uniform(.13, .2) * S) for _ in range(9)] + [(0, 0, S * .24)]
            pts = []
            for k in range(620):
                ba, bd, br = rnd.choice(blobs); a = rnd.uniform(0, 6.28); q = br * math.sqrt(rnd.random()); pts.append((c + bd * math.cos(ba) + q * math.cos(a), c + bd * math.sin(ba) + q * math.sin(a), q / br))
            for x, y, q in pts[:240]: ln = ln0 * 1.2; d.polygon(bt.leaf_poly(ox + x, oy + y, rnd.uniform(0, 6.28), ln, ln * .6), fill=t[2])
            for k, (x, y, q) in enumerate(sorted(pts[240:], key=lambda e: e[1] * .5 + e[2] * S * .1)):
                ln = ln0 * rnd.uniform(.75, 1.2); an = math.atan2(y - c, x - c) + rnd.uniform(-1.2, 1.2); up = (c - y) / S; f = t[1] if up + rnd.uniform(-.25, .25) > .22 else (t[0] if k % 4 else t[2]); d.polygon(bt.leaf_poly(ox + x, oy + y, an, ln, ln * .55), fill=f)
    for col in range(2):                                                    # vines
        rnd = random.Random(40 + col); ox, oy = col * S, 3 * S
        for s in range(6):
            x0 = S * (.12 + .15 * s); ln = S * rnd.uniform(.55, .97); px = ox + x0
            for k in range(int(ln / (S * .022))):
                y = oy + k * S * .022; x = ox + x0 + math.sin(k * .22 + s) * S * .035; d.line([(px, y - S * .022), (x, y)], fill=T[2][2], width=S // 70); px = x; l = S * .07 * rnd.uniform(.8, 1.3); d.polygon(bt.leaf_poly(x, y, math.pi / 2 + (1 if k % 2 else -1) * rnd.uniform(.5, 1.2), l, l * .6), fill=T[2 if k % 3 else 1][0])
    for col in range(2, 4):                                                 # moss
        rnd = random.Random(60 + col); ox, oy = col * S, 3 * S; cols = [(58, 74, 32, 255), (74, 90, 38, 255), (44, 58, 27, 255), (92, 104, 48, 255)]
        for k in range(2600):
            a = rnd.uniform(0, 6.28); q = S * .46 * rnd.random() ** .62 * (.72 + .28 * math.sin(a * 5 + col) * math.sin(a * 3)); r = S * rnd.uniform(.006, .02); x = ox + S / 2 + q * math.cos(a); y = oy + S / 2 + q * math.sin(a); d.ellipse([x - r, y - r * 1.4, x + r, y + r * 1.4], fill=cols[(k // 3) % 4 if k > 900 else 2])
    a = np.asarray(im).astype(np.float32).reshape(4 * cell, SS, 4 * cell, SS, 4); al = a[..., 3].mean((1, 3)); w = a[..., 3:4] / 255; rgb = (a[..., :3] * w).sum((1, 3)) / np.maximum(w.sum((1, 3)), 1e-6); cut = al > 96
    for r in range(4):                                                      # the clear pixels take their own row's colour, so a mip never pulls another tone into an edge
        sl = slice(r * cell, (r + 1) * cell); rgb[sl][~cut[sl]] = rgb[sl][cut[sl]].mean(0)
    return Image.fromarray(np.dstack([rgb, np.where(cut, 255, 0)]).astype(np.uint8), 'RGBA')

def glow(S=64):
    """the recess's end: dark wood, a warm light low in the middle"""
    y, x = np.mgrid[0:S, 0:S] / (S - 1.0); g = np.clip(1 - np.hypot((x - .5) * 1.7, (y - 1.02) * 1.15), 0, 1) ** 1.5; a = np.array([20, 13, 8.]) + g[..., None] * np.array([178, 104, 34.]); return Image.fromarray(np.clip(np.round(a / 8) * 8, 0, 255).astype(np.uint8))

def png(im): b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()
def write(path, name, parts):
    """parts = [(node name, mesh, material name, png, leaf?, glow?)]"""
    b = bytearray(); views, acc, meshes, nodes, mats, tex, imgs = [], [], [], [], [], [], []
    def view(data, tg=None):
        while len(b) % 4: b.append(0)
        v = {'buffer': 0, 'byteOffset': len(b), 'byteLength': len(data)}; b.extend(data); v.update({'target': tg} if tg else {}); views.append(v); return len(views) - 1
    for k, (nm, M, mn, pic, leaf, em) in enumerate(parts):
        p, n, uv = (np.array(q, np.float32) for q in (M.p, M.n, M.uv)); i = np.array(M.i, np.uint16 if len(p) < 65536 else np.uint32); at = {}
        for key, arr, ty in (('POSITION', p, 'VEC3'), ('NORMAL', n, 'VEC3'), ('TEXCOORD_0', uv, 'VEC2')):
            d = {'bufferView': view(arr.tobytes(), 34962), 'componentType': 5126, 'count': len(arr), 'type': ty}
            if key == 'POSITION': d.update(min=p.min(0).tolist(), max=p.max(0).tolist())
            acc.append(d); at[key] = len(acc) - 1
        acc.append({'bufferView': view(i.tobytes(), 34963), 'componentType': 5123 if i.dtype == np.uint16 else 5125, 'count': len(i), 'type': 'SCALAR'})
        meshes.append({'name': nm, 'primitives': [{'attributes': at, 'indices': len(acc) - 1, 'material': k}]}); nodes.append({'mesh': k, 'name': nm}); imgs.append({'bufferView': view(pic), 'mimeType': 'image/png', 'name': mn}); tex.append({'sampler': 1 if leaf else 0, 'source': k})
        m = {'name': mn, 'doubleSided': False, 'pbrMetallicRoughness': {'baseColorTexture': {'index': k}, 'metallicFactor': 0}}
        if leaf: m.update(alphaMode='MASK', alphaCutoff=.5)
        if em: m.update(emissiveTexture={'index': k}, emissiveFactor=[1, 1, 1])
        mats.append(m)
    j = {'asset': {'version': '2.0', 'generator': 'Entropy Wars bake-giant-tree.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'textures': tex, 'images': imgs,
         'samplers': [{'magFilter': 9728, 'minFilter': 9987}, {'magFilter': 9728, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
    while len(b) % 4: b.append(0)
    j['buffers'][0]['byteLength'] = len(b); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(b)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(b), 0x004E4942) + bytes(b))
    print('%-22s %5.1f m high, %5.1f m across · wood %d + leaves %d triangles · %d KB' % (os.path.basename(path), max(q[1] for M in (parts[0][1], parts[-1][1]) for q in M.p), 2 * max(abs(q[0]) for q in parts[-1][1].p), len(parts[0][1].i) // 3, len(parts[-1][1].i) // 3, os.path.getsize(path) // 1024))

def bake(out, far, hsv, pack):
    rnd = random.Random(SEED); bt.ROWS = 4; bt.CELL = 64 if far else 256; W, L, G = bt.Mesh(), bt.Mesh(), bt.Mesh()
    trunk(W, far); roots(W, far, rnd); crown(W, L, far, rnd)
    P = []; U = []; T = []
    for k in range(9): y = GATE_H * k / 8 * .999; g = gate_half(y) + .02; P += [(-g, y, GATE_IN + .06), (g, y, GATE_IN + .06)]; U += [(.5 - g / 11, 1 - k / 8), (.5 + g / 11, 1 - k / 8)]
    for k in range(8): a = k * 2; T += [(a, a + 1, a + 3), (a, a + 3, a + 2)]
    G.add(P, [(0, 0, 1)] * len(P), U, T)
    if not far: moss(L, rnd)
    for M in (W, L): M.p = [(min(90, max(-90, x)), min(H, max(-2.0, y)), min(90, max(-90, z))) for x, y, z in M.p]                # nothing past the box
    b = len(W.p); W.p += [(-90, -2, -90), (90, H, 90), (90, H, 90)]; W.n += [(0, 1, 0)] * 3; W.uv += [(0, 0)] * 3; W.i += [b, b + 1, b + 2]     # THE BOX: nothing drawn; both files measure 180 x 182 x 180 m with the trunk in the middle, so the game centres and sizes them alike
    nm = 'giant_tree_far' if far else 'giant_tree'; parts = [(nm, W, 'ew_giant_tree_bark', png(bark(pack).resize((128, 128), Image.BOX) if far else bark(pack)), False, False)]
    if not far: parts.append((nm + '_gate', G, 'ew_giant_tree_gate', png(glow()), False, True))
    parts.append((nm + '_leaves', L, 'ewleaf_' + nm, png(leaves(hsv, 64 if far else 256)), True, False)); write(os.path.join(out, nm + '.glb'), nm, parts)

LOG_L, LOG_R, LOG_T, LOG_Y = 26.0, 3.9, 0.7, 2.75                    # its length, its radius, the wall, the middle's height (the floor inside lies on the ground)
def log(out, hsv, pack):
    """the hollow log: an outer skin, an inner skin, jagged ends, a split along its back that lets the light in, moss on top"""
    rnd = random.Random(77); bt.ROWS = 4; bt.CELL = 256; W, L = bt.Mesh(), bt.Mesh(); nx, na = 22, 30
    skin = lambda x, a, r: r * (1 + .05 * math.sin(a * 5 + x * .3) + .035 * math.sin(a * 11 - x * .7)) * (1 + .16 * (abs(x) / (LOG_L / 2)) ** 3 * (1 if x < 0 else .2)) * (1.04 - .010 * x)
    mid = lambda x: V(x, LOG_Y + .12 * math.sin(x * .22), .9 * math.sin(x * .13))
    end = {(s, k): rnd.uniform(-1.5, .9) for s in (-1, 1) for k in range(na)}
    def at(i, k, r):
        t = i / nx * 2 - 1; a = 2 * math.pi * k / na; x = t * LOG_L / 2 + (end[(-1 if t < 0 else 1), k % na] * (1 if t > 0 else -1) * max(0, abs(t) - .8) / .2); m = mid(x); q = skin(x, a, r)
        return m + V(0, math.sin(a) * q, math.cos(a) * q)
    hole = lambda i, k: 9 <= i <= 14 and abs(k - na * .29) < (1.2 + 1.3 * math.sin((i - 8.5) / 6 * math.pi))       # the split in its back
    outer = [[at(i, k, LOG_R) for k in range(na + 1)] for i in range(nx + 1)]; inner = [[at(i, k, LOG_R - LOG_T) for k in range(na + 1)] for i in range(nx + 1)]
    def add(quad, tile=4.0):
        a, b, c, d = quad; n = unit(np.cross(b - a, d - a)); u = np.linalg.norm(b - a) / tile; v = np.linalg.norm(d - a) / tile
        W.add([tuple(q) for q in quad], [tuple(n)] * 4, [(0, 0), (0, u), (v, u), (v, 0)], [(0, 1, 2), (0, 2, 3)])
    def sheet(G, flip):
        P = [p for row in G for p in row]; C = na + 1; N = []
        for i in range(nx + 1):
            for k in range(C): d = G[i][k] - mid(G[i][k][0]); d = V(0, d[1], d[2]); N.append(tuple(unit(d) * (-1 if flip else 1)))
        U = [(k / na * (6 if not flip else 5), i * LOG_L / nx / 4.0) for i in range(nx + 1) for k in range(C)]; T = []
        for i in range(nx):
            for k in range(na):
                if hole(i, k): continue
                a, b, c, d = i * C + k, i * C + k + 1, (i + 1) * C + k + 1, (i + 1) * C + k; T += [(a, b, c), (a, c, d)] if not flip else [(a, c, b), (a, d, c)]
        W.add([tuple(p) for p in P], N, U, T)
    sheet(outer, False); sheet(inner, True)
    for k in range(na):                                                     # the ends' broken rims
        add((outer[0][k + 1], outer[0][k], inner[0][k], inner[0][k + 1])); add((outer[nx][k], outer[nx][k + 1], inner[nx][k + 1], inner[nx][k]))
    for i in range(nx):                                                     # the split's edges
        for k in range(na):
            if not hole(i, k): continue
            if not hole(i, k - 1): add((outer[i + 1][k], outer[i][k], inner[i][k], inner[i + 1][k]))
            if not hole(i, k + 1): add((outer[i][k + 1], outer[i + 1][k + 1], inner[i + 1][k + 1], inner[i][k + 1]))
            if not hole(i - 1, k): add((outer[i][k], outer[i][k + 1], inner[i][k + 1], inner[i][k]))
            if not hole(i + 1, k): add((outer[i + 1][k + 1], outer[i + 1][k], inner[i + 1][k], inner[i + 1][k + 1]))
    for x, a, ln in ((-7, 1.0, 4.5), (5, 2.3, 3.6), (9, .55, 3.0)):         # broken stubs of boughs
        m = mid(x); d = V(.25, math.sin(a), math.cos(a)); tube(W, [m + d * (LOG_R - .4), m + d * (LOG_R + ln * .5), m + d * (LOG_R + ln) + V(.6, .3, 0)], [1.0, .75, .35], 7, 4.0)
    for _ in range(34):                                                     # the moss on its back
        x = rnd.uniform(-12, 12); a = math.pi / 2 + rnd.uniform(-1.0, 1.0); s = rnd.uniform(.9, 1.7)
        if -3.5 < x < 5.5 and abs(a - 1.82) < .8: continue
        u0, v0, u1, v1 = bt.uv_cell(2 + rnd.randrange(2), 3); P, N, U, T = [], [], [], []
        for j in range(3):
            for i in range(3):
                xx = x + (i - 1) * s; aa = a + (j - 1) * s / LOG_R; q = skin(xx, aa, LOG_R) + .1; m = mid(xx); P.append(tuple(m + V(0, math.sin(aa) * q, math.cos(aa) * q))); N.append((0, 1, 0)); U.append((u0 + (u1 - u0) * i / 2, v1 + (v0 - v1) * j / 2))
        for j in range(2):
            for i in range(2): q = j * 3 + i; T += [(q, q + 3, q + 1), (q + 1, q + 3, q + 4)]
        L.add(P, N, U, T, both=True)
    write(os.path.join(out, 'giant_log.glb'), 'giant_log', [('giant_log', W, 'ew_giant_tree_bark', png(bark(pack)), False, False), ('giant_log_moss', L, 'ewleaf_giant_log', png(leaves(hsv, 256)), True, False)])

def blade_sheet(S=64, T=256):
    """one blade of grass, root at the bottom: a pale midrib, long veins, three painted greens, the tip going straw"""
    rg = np.random.RandomState(5); y, x = np.mgrid[0:T, 0:S]; u = np.abs((x + .5) / S * 2 - 1); v = 1 - (y + .5) / T
    veins = np.repeat(rg.uniform(-1, 1, S // 4), 4)[None, :] * .5 + rg.uniform(-1, 1, (T // 8, S // 4)).repeat(8, 0).repeat(4, 1) * .28
    tone = np.clip(np.floor((.35 + .5 * v + .22 * veins - .18 * (u > .8)) * 4) / 4, 0, 1)[..., None]
    c = np.array([38, 74, 26]) * (1 - tone) + np.array([126, 168, 58]) * tone; rib = (u < .09)[..., None]; c = c * (1 - rib * .55) + np.array([176, 200, 104]) * rib * .55
    dry = np.clip((v - .86) / .14, 0, 1)[..., None]; c = c * (1 - dry * .6) + np.array([184, 168, 92]) * dry * .6
    return Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB')

def grass(out):
    """a tuft of grass the size it is to an ant: nine broad folded blades, 4 m, each bent over by its own weight"""
    for nm, seed, n in (('giant_grass_1', 31, 9), ('giant_grass_2', 58, 6)):
        rnd = random.Random(seed); M = bt.Mesh(); K = 7
        for b in range(n):
            a = 2 * math.pi * (b + rnd.uniform(-.3, .3)) / n; d = V(math.cos(a), 0, math.sin(a)); s = V(-d[2], 0, d[0]); h = rnd.uniform(2.7, 4.0) * (1 if b % 3 else .72); lean = rnd.uniform(.5, 1.5); w = rnd.uniform(.17, .25); p0 = d * rnd.uniform(.05, .32)
            P, N, U, T = [], [], [], []
            for k in range(K + 1):
                t = k / K; c = p0 + d * (lean * t ** 2.3) + V(0, h * (t - .22 * t ** 3 * lean), 0); ww = w * (1 - t) ** .55 * (.75 + .5 * min(1, t * 4) * .5) + (.004 if k == K else 0); nn = unit(V(0, 1.1, 0) + d * -.35)
                for q, (o, fold) in enumerate(((-1, 1), (0, 0), (1, 1))): P.append(tuple(c + s * (o * ww) - d * (fold * ww * .45))); N.append(tuple(unit(nn + s * (-o * .5)))); U.append(((o + 1) / 2 * .96 + .02, 1 - t * .99))
            for k in range(K):
                for q in range(2): i = k * 3 + q; T += [(i, i + 1, i + 4), (i, i + 4, i + 3)]
            M.add(P, N, U, T, both=True)
        write(os.path.join(out, nm + '.glb'), nm, [(nm, M, 'ew_giant_grass', png(blade_sheet()), False, False)])

def frond_sheet(S=192, T=512):
    """one fern frond, root at the bottom: leaflets in pairs down a rib, long in its middle, each in two painted greens"""
    im = Image.new('RGBA', (S, T), (58, 96, 34, 0)); d = ImageDraw.Draw(im); rnd = random.Random(8); n = 26; c = S / 2
    for k in range(n):
        t = (k + .5) / n; y = T * (1 - .06 - t * .92); ln = c * .97 * math.sin(math.pi * min(1, .16 + t * .84)) ** .7 * (1 if t < .9 else .7); th = T / n * .82
        for s in (-1, 1):
            up = ln * .42; tone = rnd.uniform(.82, 1.16) * (.8 + .35 * t); g = tuple(int(min(255, q * tone)) for q in (74, 122, 42)); g2 = tuple(int(min(255, q * tone)) for q in (112, 158, 60))
            d.polygon([(c, y + th * .5), (c + s * ln * .55, y - up * .5 + th * .55), (c + s * ln, y - up), (c + s * ln * .5, y - up * .5 - th * .35), (c, y - th * .4)], fill=g + (255,))
            d.polygon([(c, y - th * .05), (c + s * ln, y - up), (c + s * ln * .5, y - up * .5 - th * .35), (c, y - th * .4)], fill=g2 + (255,))
    d.line([(c, T), (c, T * .04)], fill=(120, 104, 52, 255), width=5); return im

def fern(out):
    """a fern as an ant sees one: eleven fronds 3 m long, rising and bending out and down"""
    for nm, seed, n in (('giant_fern', 12, 11),):
        rnd = random.Random(seed); M = bt.Mesh(); K = 8
        for b in range(n):
            a = 2 * math.pi * (b + rnd.uniform(-.25, .25)) / n; d = V(math.cos(a), 0, math.sin(a)); s = V(-d[2], 0, d[0]); L = rnd.uniform(2.9, 3.7) * (1 if b % 3 else .72); e = rnd.uniform(1.12, 1.4); w = L * .2; c = d * .08; P, N, U, T = [], [], [], []
            for k in range(K + 1):
                t = k / K; g = e - 2.0 * t ** 1.5; dr = d * math.cos(g) + V(0, math.sin(g), 0); nn = unit(np.cross(s, dr)); nn = nn if nn[1] >= 0 else -nn
                for q, o in enumerate((-1, 0, 1)): P.append(tuple(c + s * (o * w) - V(0, .1 * w * abs(o), 0))); N.append(tuple(unit(nn + V(0, .8, 0)))); U.append(((o + 1) / 2, 1 - t))
                c = c + dr * (L / K)
            for k in range(K):
                for q in range(2): i = k * 3 + q; T += [(i, i + 1, i + 4), (i, i + 4, i + 3)]
            M.add(P, N, U, T, both=True)
        write(os.path.join(out, nm + '.glb'), nm, [(nm, M, 'ewleaf_giant_fern', png(frond_sheet()), True, False)])

def web(out, S=1024):
    """a spider's orb web strung between two trunks, 7 m across, sagging a hand toward you: seventeen spokes, the thread wound out between them, four long stays"""
    rnd = random.Random(4); im = Image.new('RGBA', (S, S), (226, 232, 236, 0)); d = ImageDraw.Draw(im); n = 17; c = (S * .5, S * .47); A = [2 * math.pi * (k + rnd.uniform(-.22, .22)) / n for k in range(n)]; R = [S * rnd.uniform(.39, .47) for _ in A]
    pt = lambda k, f: (c[0] + math.cos(A[k % n]) * R[k % n] * f, c[1] + math.sin(A[k % n]) * R[k % n] * f); ink = (232, 238, 242, 255)
    for x, y in ((0, 0), (S, 0), (0, S), (S, S)): d.line([(x, y), min((pt(k, 1) for k in range(n)), key=lambda q: math.hypot(q[0] - x, q[1] - y))], fill=ink, width=6)
    for k in range(n): d.line([c, pt(k, 1.0)], fill=ink, width=5); d.line([pt(k, 1), pt(k + 1, 1)], fill=ink, width=5)
    f = .06; k = 0
    while f < .97:                                                           # the thread, wound outward, each length sagging toward the middle; a torn place low on one side
        a, b = pt(k, f), pt(k + 1, f + .055 / n); m = ((a[0] + b[0]) / 2 * .965 + c[0] * .035, (a[1] + b[1]) / 2 * .965 + c[1] * .035)
        if not (k % n in (4, 5) and .5 < f < .8): d.line([a, m, b], fill=ink, width=4)
        f += .055 / n; k += 1
    d.ellipse([c[0] - 16, c[1] - 16, c[0] + 16, c[1] + 16], fill=ink); M = bt.Mesh(); K = 6; P, N, U, T = [], [], [], []
    for j in range(K + 1):
        for i in range(K + 1): x, y = i / K * 2 - 1, j / K * 2 - 1; P.append((x * 3.5, (y + 1) * 3.0, .45 * (1 - x * x) * (1 - y * y))); N.append((0, .5, .87)); U.append((i / K, 1 - j / K))
    for j in range(K):
        for i in range(K): q = j * (K + 1) + i; T += [(q, q + 1, q + K + 2), (q, q + K + 2, q + K + 1)]
    M.add(P, N, U, T, both=True); write(os.path.join(out, 'giant_web.glb'), 'giant_web', [('giant_web', M, 'ewleaf_giant_web', png(im), True, False)])

def foot(out):
    """THE FOOT, for the room's tool (bake-bug-colony.js): the 60 x 60 squares of 3.5 m round the trunk, a letter each: '#' wholly inside the trunk, 'r' a root or the
    trunk's skin stands on it under 3 m, 'a' a root arches over it higher up, '.' free; the way in is left free"""
    rnd = random.Random(SEED); W, L = bt.Mesh(), bt.Mesh(); trunk(W, False); roots(W, False, rnd); S = 3.5; n = 60; g = [['.'] * n for _ in range(n)]; P = np.array(W.p)
    for a, b, c in np.array(W.i).reshape(-1, 3):
        A, B, C = P[a], P[b], P[c]
        if min(A[1], B[1], C[1]) > 24: continue
        m = max(2, int(max(np.linalg.norm(B - A), np.linalg.norm(C - A)) / .8))
        for i in range(m + 1):
            for j in range(m + 1 - i):
                q = A + (B - A) * i / m + (C - A) * j / m; x, z = int((q[0] + 105) // S), int((q[2] + 105) // S)
                if not (0 <= x < n and 0 <= z < n) or q[1] < .15 or q[1] > 24: continue
                if q[1] < 3: g[z][x] = 'r'
                elif g[z][x] == '.': g[z][x] = 'a'
    for z in range(n):
        for x in range(n):
            cs = [((x + i) * S - 105, (z + j) * S - 105) for i in (0, 1) for j in (0, 1)]
            if all(math.hypot(*q) < rad(0, math.atan2(q[1], q[0])) - .6 for q in cs): g[z][x] = '#'
            if x in (29, 30) and z >= 34 and g[z][x] == '#': g[z][x] = '.'
    os.makedirs(out, exist_ok=True); json.dump({'about': 'the foot of the giant tree, square by square (python3 bake-giant-tree.py --foot <this dir>)', 'rows': [''.join(r) for r in g]}, open(os.path.join(out, 'tree-foot.json'), 'w'), indent=1)
    print('\n'.join(''.join(r) for r in g))

if __name__ == '__main__':
    if '--foot' in sys.argv: foot(sys.argv[2]); sys.exit()
    if '--grass' in sys.argv: os.makedirs(sys.argv[2], exist_ok=True); grass(sys.argv[2]); fern(sys.argv[2]); web(sys.argv[2]); sys.exit()
    ONLY = '--log' in sys.argv; sys.argv = [a for a in sys.argv if a != '--log']; src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); pk = bt.read_glb(src); hsv = bt.green_of(pk[1]); pack = pk[0][1]
    log(out, hsv, pack); grass(out); fern(out); web(out)
    if not ONLY:
        for far in (False, True): bake(out, far, hsv, pack)
