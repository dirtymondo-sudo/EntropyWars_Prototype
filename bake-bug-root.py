#!/usr/bin/env python3
"""bake-bug-root.py — THE ROOT RAMPS of the Bug Colony's PvP map (2026-12-25; docs/areas/pvp/bug_colony.js, notes: areas-complexes.md "THE BUG COLONY, THE PVP MAP").

  python3 bake-bug-root.py <tree_rt_4.glb (the pack oak, for the bark's grain)> <out dir>   -> bug_root_ramp.glb

One root of the giant tree (bake-giant-tree.py's own bark and moss), lying over the north-west corner of a 13 x 13 board: it comes out of the ground behind the
corner, lies two levels up over the corner's seven squares, steps down one level over three more and ends in toes that run on toward the middle. The file is in the
BOARD's own frame (0, 0 = its middle, metres, box 100 x 100), so the prop stands at 0, 0; `face: 0` is the other corner's twin (`face: 180` = as it was drawn).
TOP() is the height one stands on: it must stay within 0.25 m of a level at every square's middle (the check at the end)."""
import sys, os, math, random, importlib.util
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
_sp = importlib.util.spec_from_file_location('gt', os.path.join(HERE, 'bake-giant-tree.py')); gt = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(gt)
bt, V = gt.bt, gt.V
C, L, HALF = 3.5, 1.75, 22.75
R2 = math.sqrt(2)
CELLS = {2: [(0, 0), (1, 0), (0, 1), (1, 1), (2, 1), (1, 2), (2, 2)], 1: [(3, 2), (2, 3), (3, 3)], 0: [(2, 0), (0, 2), (4, 3), (3, 4), (4, 4)]}
ease = lambda t: t * t * (3 - 2 * t)
def line(s, P):
    for (a, x), (b, y) in zip(P, P[1:]):
        if s <= b: return x + (y - x) * ease(max(0, min(1, (s - a) / (b - a))))
    return P[-1][1]
# s = squares along the diagonal from the board's corner toward its middle; behind the corner it is less than 0
top = lambda s: line(s, [(-9.6, -1.2), (-6.6, 1.9), (-3.4, 4.4), (-2.2, 4.4), (-.3, 3.5), (3.78, 3.5), (4.02, 1.75), (5.15, 1.75), (5.75, .35), (6.1, -.6)])
wid = lambda s: line(s, [(-9.6, 1.0), (-6.4, 2.3), (-3, 3.3), (-.4, 4.15), (3.5, 4.15), (4.3, 3.65), (4.95, 2.8), (5.6, 1.6), (6.1, .7)])
bend = lambda s: 1.7 * math.sin(max(0, -s - .4) * .43)                                       # behind the corner it wanders
def at(s, u):
    """the skin at s (squares) and u (-1 .. 1 across)"""
    w, h = wid(s), top(s); y = h * (1 - abs(u) ** 4.2) ** .25 if abs(u) < 1 else 0
    k = min(1, max(0, h) / 1.7); ph = s * .55 + math.sin(s * .9) * .5
    for c, d in ((-.42, .34), (.38, .3), (.02, .1)): y -= d * k * math.exp(-((u - c - .07 * math.sin(ph + c * 9)) / .045) ** 2)                         # the seams between the strands
    y += k * (.07 * math.sin(u * 23 + ph * 2) + .05 * math.sin(u * 41 - s * 3.1) + .06 * math.sin(s * 5.3 + u * 4)); y = max(y, -.7) if abs(u) < 1 else -.7
    q = w * (u + .035 * math.sin(s * 3.1 + u * 5)) * (1 + .05 * math.sin(s * 2.3 + (1 if u > 0 else -1))) + bend(s) * C / 2
    x = s * C / R2 + q / R2; z = s * C / R2 - q / R2; return V(x - HALF, y, z - HALF)
def ramp(W):
    S = np.concatenate([np.linspace(-9.6, 3.6, 74), np.linspace(3.66, 4.2, 12), np.linspace(4.28, 6.1, 24)]); U = np.sin(np.linspace(-1, 1, 45) * math.pi / 2) * .5 + np.linspace(-1, 1, 45) * .5
    G = [[at(s, u) for u in U] for s in S]; P = np.array(G); du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); n = np.cross(du, dv); n[n[..., 1] < 0] *= -1; n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9)
    a = np.concatenate([np.zeros((len(S), 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), axis=1)], 1) / 5.0; b = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 22], axis=0), axis=1))]) / 5.0
    N = len(U); T = []
    for i in range(len(S) - 1):
        for k in range(N - 1): q = i * N + k; T += [(q, q + N, q + 1), (q + 1, q + N, q + N + 1)]
    A = P.reshape(-1, 3); e = T[len(T) // 2]
    if np.cross(A[e[1]] - A[e[0]], A[e[2]] - A[e[0]])[1] < 0: T = [(x, z, y) for x, y, z in T]
    W.add([tuple(q) for q in A], [tuple(q) for q in n.reshape(-1, 3)], [(a[i, k], b[i]) for i in range(len(S)) for k in range(N)], T)
def toes(W, rnd):
    """thin roots off its foot and flanks, low on the ground"""
    pt = lambda s, u, y: V(s * C / R2 + u / R2 - HALF, y, s * C / R2 - u / R2 - HALF)
    for s0, u0, s1, u1, r in ((5.3, .5, 7.0, 3.0, .55), (5.4, -.6, 7.2, -1.6, .6), (4.6, 2.6, 5.7, 6.8, .5), (4.5, -2.6, 5.5, -7.2, .5), (1.6, 3.6, 2.5, 8.2, .5), (1.0, -3.6, 2.0, -8.4, .55), (-1.6, 3.4, -1.2, 9.5, .7), (-2.0, -2.6, -2.4, -9.0, .7), (5.6, 0, 7.4, .9, .45)):
        a, b = pt(s0, u0, .22), pt(s1, u1, -.25); m = (a + b) / 2 + V(rnd.uniform(-1, 1), .25, rnd.uniform(-1, 1)); p = gt.curve(a, m, b, 9, rnd, .02); gt.tube(W, p, [r * (1 - t) ** .7 + .06 for t in np.linspace(0, 1, 10)], 8, 5.0)
def moss(M, rnd):
    for _ in range(54):
        s = rnd.uniform(-8, 5.1); u = rnd.uniform(-.85, .85); d = rnd.uniform(.8, 1.6); u0, v0, u1, v1 = bt.uv_cell(2 + rnd.randrange(2), 3); P, T = [], []
        for j in range(4):
            for i in range(4): P.append(tuple(at(s + (j / 1.5 - 1) * d / C, max(-.97, min(.97, u + (i / 1.5 - 1) * d / wid(s)))) + V(0, .07, 0)))
        for j in range(3):
            for i in range(3): q = j * 4 + i; T += [(q, q + 4, q + 1), (q + 1, q + 4, q + 5)]
        M.add(P, [(0, 1, 0)] * 16, [(u0 + (u1 - u0) * i / 3, v1 + (v0 - v1) * j / 3) for j in range(4) for i in range(4)], T, both=True)
def main(src, out):
    os.makedirs(out, exist_ok=True); pk = bt.read_glb(src); hsv = bt.green_of(pk[1]); pack = pk[0][1]; rnd = random.Random(1225); bt.ROWS = 4; bt.CELL = 256; W, M = bt.Mesh(), bt.Mesh(); ramp(W); toes(W, rnd); moss(M, rnd)
    for l, cs in CELLS.items():
        for x, y in cs:
            s = (x + y + 1) / R2; q = (x - y) / R2 * C; h = at(s, q / wid(s))[1] if abs(q) < wid(s) else 0
            if l and abs(h - l * L) > .25 or not l and h > .4: sys.exit('square %d,%d stands at %.2f m, not %.2f' % (x, y, h, l * L))
    lo = -1.0; W.p = [(x, max(lo, y), z) for x, y, z in W.p]; M.p = [(x, max(lo, y), z) for x, y, z in M.p]
    b = len(W.p); W.p += [(-50, lo, -50), (50, 9, 50), (50, 9, 50)]; W.n += [(0, 1, 0)] * 3; W.uv += [(0, 0)] * 3; W.i += [b, b + 1, b + 2]                 # THE BOX: 100 x 10 x 100 m, so the game never moves or sizes it
    gt.write(os.path.join(out, 'bug_root_ramp.glb'), 'bug_root_ramp', [('bug_root_ramp', W, 'ew_giant_tree_bark', gt.png(gt.bark(pack)), False, False), ('bug_root_ramp_moss', M, 'ewleaf_bug_root_ramp', gt.png(gt.leaves(hsv, 256)), True, False)])
if __name__ == '__main__': main(*sys.argv[1:3])
