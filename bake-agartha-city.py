#!/usr/bin/env python3
"""bake-agartha-city.py: THE DRAWN CITY OF AGARTHA AND ITS CAVERN (2026-12-24; notes: docs/notes/areas-complexes.md "AGARTHA, THE CRYSTAL CITY").
  python3 bake-agartha-city.py <out dir>   -> agartha_cave.glb (the rock), agartha_city.glb (terraces, streets, stairs, houses) + docs/areas/cavern/agartha/city.json (doors and lamps, read by bake-agartha.js)
  python3 bake-agartha-city.py <out dir> --plan pvp-plan   -> agartha_pvp_cave.glb, agartha_pvp_city.glb + pvp-city.json: the PvP map (docs/areas/cavern/agartha/pvp-plan.js; its round plaza = the PLAZA block below)
The squares come from docs/areas/cavern/agartha/plan.js (run through node). THE GRID RULE: every solid thing fills whole squares; a round wall's cut squares are out of a fight.
The crystals, columns, mushrooms, statues are the game's own models (props of the room), never drawn here."""
import sys, os, json, math, subprocess, importlib.util
import numpy as np, shapely
from shapely.geometry import Polygon, box as sbox
HERE = os.path.dirname(os.path.abspath(__file__)); sp_ = importlib.util.spec_from_file_location('kit', os.path.join(HERE, 'bake-cave-kit.py')); kit = importlib.util.module_from_spec(sp_); sp_.loader.exec_module(kit)
PLAN = sys.argv[sys.argv.index('--plan') + 1] if '--plan' in sys.argv else 'plan'
A = json.loads(subprocess.check_output(['node', '-p', 'JSON.stringify(require("%s"))' % os.path.join(HERE, 'docs/areas/cavern/agartha', PLAN + '.js')]))
W, H, C, ROCK = A['W'], A['H'], A['C'], A['ROCK']; L = np.array(A['L']); K = np.array(A['K'], dtype=object); X = lambda c: -W * C / 2 + c * C; Z = lambda c: -H * C / 2 + c * C; Y = lambda l: (l - A['ZERO']) * A['LV']
OPEN = L != ROCK; LX = kit.fill_out(L, OPEN); near = kit.nd.binary_dilation(OPEN, np.ones((3, 3), bool)); LK, E1, E2 = A['LAKE'], A['E1'], A['E2']; BRIM = Y(118)
MATS = {  # sheet, metres a sheet, tint
    'rock': ('Horror_Stone_12', 13, (.80, .86, 1.0)), 'rockd': ('Horror_Stone_12', 8, (.42, .45, .52)), 'inlay': ('Horror_Stone_12', 7, (.62, .80, 1.0)), 'marble': ('Horror_Stone_05', 7, (1.05, 1.08, 1.18)), 'white': ('Horror_Stone_05', 10.5, (1.25, 1.3, 1.42)), 'slab': ('Horror_Floor_12', 7, (1.35, 1.4, 1.5)),
    'plaza': ('Horror_Floor_12', 7, (2.2, 2.3, 2.45)),
    'cream': ('Horror_Wall_01', 5, (.86, .9, 1.05)), 'plaster': ('Horror_Wall_01', 5, (1.15, 1.05, .92)), 'verd': ('Horror_Stone_06', 9, (.85, 1.35, 1.75)), 'pave': ('Horror_Floor_11', 7, (1.05, 1.15, 1.25)), 'ashlar': ('Horror_Brick_09', 3.5, (1.05, 1.15, 1.35)), 'mint': ('Horror_Stone_03', 3.5, (.62, .8, .8)), 'moss': ('Horror_Brick_07', 6, (.55, .8, .6)), 'glow': (None, 1, (1, 1, 1))}
CY, WARM, AMB = (.45, .92, 1.0), (1.0, .62, .26), (1.0, .66, .30)
CR, _ = kit.small_model('world/props/meshy/Meshy_AI_crystal_shard_1027232226_texture.glb', 'crystal_shard', 110)   # the game's own crystal, few corners
MATS['shard'] = ('crystal_shard', 1, (1, 1, 1)); s = kit.Kit(MATS, (.075, .095, .145)); rg = np.random.default_rng(5); SPX, SPZ = [q(v) for q, v in zip((X, Z), A.get('SPIRE', (37, 24)))]; doors, lamps = [], []
def hot(x, y, z, c, I, r, real=True, tag=None):
    """a painted lamp; `real` = the room gets one like it too, for the props and the people"""
    s.lamp(x, y, z, c, I, r, tag)
    if real: lamps.append([round(x, 2), round(y, 2), round(z, 2), '%02x%02x%02x' % tuple(int(255 * q) for q in c), round(I, 2), r])
for h, I, r in ((8, .55, 60), (26, 1.15, 95), (46, 1.5, 130)): s.lamp(SPX, Y(114) + h, SPZ, CY, I, r)

def ground(x, z): i = np.clip(((x - X(0)) / C).astype(int), 0, W - 1); j = np.clip(((z - Z(0)) / C).astype(int), 0, H - 1); return (LX[j, i] - A['ZERO']) * A['LV']
def ao(P, N):
    """the corners are darker: a wall's foot, a floor beside a wall"""
    f = np.ones(len(P), np.float32); wall = np.abs(N[:, 1]) < .5; b = ground(P[:, 0] + N[:, 0] * .9, P[:, 2] + N[:, 2] * .9); f[wall] = .58 + .42 * np.clip((P[wall, 1] - b[wall]) / 3.2, 0, 1); fl = N[:, 1] > .7
    for d, k in ((.5, .74), (1.6, .9)):
        for dx, dz in ((d, 0), (-d, 0), (0, d), (0, -d)): f[fl & (ground(P[:, 0] + dx, P[:, 2] + dz) > P[:, 1] + 1.5)] *= k
    return np.clip(f, .4, 1)
s.ao = ao
inl = lambda x, y: 0 <= x < W and 0 <= y < H
lev = lambda x, y: LX[y, x]; kd = lambda x, y: K[y, x]
c1 = lambda x, y: inl(x, y) and kd(x, y) == 'c' and ((x + .5 - LK['x']) / E1['rx']) ** 2 + ((y + .5 - LK['y']) / E1['ry']) ** 2 > A.get('CUT', .72)           # cut by the quay's outer wall (else by the lake's rim)
def paving(x, y):
    k, l = kd(x, y), lev(x, y)
    if 'PLAZA' in A: return 'slab' if k == 'r' or l == 114 else ('marble' if 28 < x < 32 or 28 < y < 32 else 'inlay' if (x + y) % 9 == 0 else 'pave') if l == 118 else 'white' if (x - y) % 7 else 'inlay'
    if k == 't': return 'slab'
    if k == 'r': return 'slab'
    if l == 114: return 'pave' if k != 'b' and math.hypot((x + .5 - LK['x']) / 11.2, (y + .5 - LK['y']) / 9.8) > 1.0 else 'slab'
    if l == 118: return 'marble' if y in (23, 24, 25) or x in (36, 37, 38) else 'inlay' if (x in (19, 20, 21) and 12 < y < 37) or y in (10, 11, 12) and 20 < x < 53 else 'pave'
    if l == 126: return 'slab' if 5 <= x <= 9 or y in (23, 24, 25) else 'mint' if x < 5 else 'pave'
    if l == 134: return 'white' if (x + y) % 8 not in (0,) else 'inlay'
    return 'white' if y in (40, 41, 42) and x > 13 or 52 <= x <= 53 else 'slab'
# ---------------------------------------------------------------- floors, stairs, faces
def poly(k, pg, y):
    if pg.is_empty: return
    for g in getattr(pg, 'geoms', [pg]):
        if g.geom_type != 'Polygon' or g.area < .02: continue
        for t in shapely.constrained_delaunay_triangles(shapely.segmentize(g, 2.6)).geoms: q = list(t.exterior.coords)[:3]; a = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); q = q[::-1] if a > 0 else q; s.tri(k, [(p[0], y, p[1]) for p in q], [(0, 1, 2)])
ELL = lambda e, d=0., n=72, a0=0., a1=2 * math.pi: [(X(LK['x']) + (e['rx'] * C + d) * math.cos(a), Z(LK['y']) + (e['ry'] * C + d) * math.sin(a)) for a in np.linspace(a0, a1, n + 1)]
P1, P2 = Polygon(ELL(E1)), Polygon(ELL(E2)); cell = lambda x, y: sbox(X(x), Z(y), X(x + 1), Z(y + 1)); flat = lambda k, x, y, h, sub=1.75: s.quad(k, (X(x), h, Z(y + 1)), (X(x + 1), h, Z(y + 1)), (X(x + 1), h, Z(y)), (X(x), h, Z(y)), sub=sub)
D4 = ((1, 0), (-1, 0), (0, 1), (0, -1)); down = {}
for x, y, dx, dy, top, n in A['STAIRS']:
    for i in range(n):
        for k in range(3): down[(x + dx * i + (k if dy else 0), y + dy * i + (k if dx else 0))] = (dx, dy)
WET = Y(114) - .75
def rail_edge(x, y, dx, dy, h):
    mx, mz = X(x + .5) + dx * (C / 2 - .22), Z(y + .5) + dy * (C / 2 - .22); tx, tz = dy, -dx; s.rail([(mx - tx * C / 2, h, mz - tz * C / 2), (mx + tx * C / 2, h, mz + tz * C / 2)])
for y in range(H):
    for x in range(W):
        if not near[y, x]: continue
        k, l, h = kd(x, y) if OPEN[y, x] else 't', lev(x, y), Y(lev(x, y))
        if k == 'p': continue
        if k in ('w', 'z'): flat('rockd', x, y, WET, 3.5)
        elif k == 'c':
            up, pg = (BRIM, P1) if c1(x, y) else (Y(114), P2); flat('inlay' if c1(x, y) else 'rockd', x, y, Y(114) if c1(x, y) else WET); poly('pave' if c1(x, y) else 'inlay', cell(x, y).difference(pg), up)
        elif k == 's':
            dx, dy = down[x, y]
            for i in range(6): t = (i + .5) / 6; top = h + 1.75 * (1 - (i + .5) / 6) + .05; s.box('cream', X(x + .5) + dx * (t - .5) * C, h - .4, Z(y + .5) + dy * (t - .5) * C, C / 6 if dx else C, top - h + .4, C / 6 if dy else C, sub=9)
        else: flat(paving(x, y) if OPEN[y, x] else 'rockd', x, y, h)
        if k in ('w', 'z') or k == 'c' and not c1(x, y): continue
        if k == 'c': h = BRIM
        for dx, dy in D4:
            a, b = x + dx, y + dy
            if not inl(a, b) or not near[b, a] or k == 'c' and kd(a, b) != 's': continue
            kb = kd(a, b) if OPEN[b, a] else 't'; lb = 118 if c1(a, b) else lev(a, b); hb = Y(lb) if kb not in ('w', 'z') and not (kb == 'c' and not c1(a, b)) else WET
            if k == 's': h_ = h + 1.75 if (dx, dy) == (-down[x, y][0], -down[x, y][1]) else h
            else: h_ = h
            mx, mz = X(x + .5) + dx * C / 2, Z(y + .5) + dy * C / 2; tx, tz = (dy, -dx); e0, e1 = (mx - tx * C / 2, mz - tz * C / 2), (mx + tx * C / 2, mz + tz * C / 2)
            if kb == 's' and k != 's':                                          # the side wall of a stair, or its head
                if down[a, b] == (dx, dy): continue
                if hb < h - .1: s.quad('marble', (e0[0], hb, e0[1]), (e1[0], hb, e1[1]), (e1[0], h, e1[1]), (e0[0], h, e0[1])); rail_edge(x, y, dx, dy, h)
                continue
            if hb >= h_ - .1: continue
            if k == 's' and kb != 's':                                           # a stair's own flank over lower ground
                d = down[x, y]
                if d == (dx, dy): continue
                hi, lo = h + 1.8, h; q0, q1 = ((lo, hi) if (tx, tz) == (-d[0], -d[1]) else (hi, lo)); s.quad('marble', (e0[0], hb, e0[1]), (e1[0], hb, e1[1]), (e1[0], q1, e1[1]), (e0[0], q0, e0[1])); i = .22; s.rail([(e0[0] - dx * i, q0, e0[1] - dy * i), (e1[0] - dx * i, q1, e1[1] - dy * i)]); continue
            if k == 's': continue
            tall = h - hb; wm = 'cream' if tall < 1.5 else 'marble' if l != 124 else 'ashlar'; s.quad(wm, (e0[0], hb, e0[1]), (e1[0], hb, e1[1]), (e1[0], h, e1[1]), (e0[0], h, e0[1]))
            w, d = (.5, C) if dx else (C, .5)
            if kb in ('w', 'z') or kb == 'c' and not c1(a, b): 
                s.box('cream', mx - dx * .2, h, mz - dy * .2, w, .16, d)
                if k == 'r': rail_edge(x, y, dx, dy, h)
                continue
            s.box('cream', mx, h - .45, mz, w + .25, .47, d + .02)
            if tall > 3: rail_edge(x, y, dx, dy, h)
            if tall > 8 and OPEN[b, a] and kb not in ('b', 's') and k != 't':
                rows = int((tall - 1) // 5.2)
                for r in range(rows):
                    lit = rg.random() < .62; s.arch(mx, hb + 1.5 + r * 5.2, mz, (dx, dy), 1.25, 2.4, lit=tuple(np.array(WARM) * rg.uniform(.75, 1.05)) if lit else None, seg=5)
                    if lit and r == 0 and (x + y) % 4 == 0: s.lamp(mx + dx * 2, hb + 3, mz + dy * 2, AMB, .55, 15)
                for r in range(1, rows + 1):
                    if r * 5.2 < tall - 1.2: s.box('cream', mx + dx * .1, hb + r * 5.2 - .5, mz + dy * .1, .5 if dx else C, .35, C if dx else .5)
                if (x + y) % 3 == 0: s.box('cream', mx + dx * .12 + tx * C / 2, hb, mz + dy * .12 + tz * C / 2, .7, tall - .4, .7)
# the two round walls: the quay's outer wall with its lit arches, the lake's rim
def band(k, e, d0, y0, d1, y1, a0, a1, n=2):
    """a strip between two offsets of an ellipse"""
    def f(u, v): a = a0 + u * (a1 - a0); d = d0 + (d1 - d0) * v; return np.stack([X(LK['x']) + (e['rx'] * C + d) * np.cos(a), y0 + (y1 - y0) * v, Z(LK['y']) + (e['ry'] * C + d) * np.sin(a)], 1)
    s.grid(k, f, n, max(1, round(abs(y1 - y0) / 3.5)), flip=True)
N1 = A.get('RING', 48); q0 = Y(114)
for i in range(N1):
    a0, a1 = 2 * math.pi * i / N1, 2 * math.pi * (i + 1) / N1; am = (a0 + a1) / 2; px, pz = ELL(E1, 0, 1, am, am)[0]; sx, sy = int((px - X(0)) // C), int((pz - Z(0)) // C)
    if 'PLAZA' in A and any(kd(int((qx - X(0)) // C), int((qz - Z(0)) // C)) == 's' for qx, qz in ELL(E1, .4, 4, a0 + .01, a1 - .01)):      # beside a flight: the wall runs up to it in slices
        for j in range(10):
            b0, b1 = a0 + (a1 - a0) * j / 10, a0 + (a1 - a0) * (j + 1) / 10; qx, qz = ELL(E1, .1, 1, (b0 + b1) / 2, b1)[0]
            if kd(int((qx - X(0)) // C), int((qz - Z(0)) // C)) != 's': band('marble', E1, 0, q0, 0, BRIM, b0, b1, 1); band('cream', E1, -.22, BRIM - .5, -.22, BRIM + .04, b0, b1, 1); band('cream', E1, -.22, BRIM + .04, .45, BRIM + .04, b0, b1, 1)
    if not any(kd(int((qx - X(0)) // C), int((qz - Z(0)) // C)) in ('s',) for qx, qz in ELL(E1, .4, 4, a0 + .01, a1 - .01)):
        band('marble', E1, 0, q0, 0, BRIM, a0, a1); band('cream', E1, -.22, BRIM - .5, -.22, BRIM + .04, a0, a1); band('cream', E1, -.22, BRIM + .04, .45, BRIM + .04, a0, a1); band('cream', E1, 0, BRIM - .5, -.22, BRIM - .5, a0, a1); band('cream', E1, -.3, q0, -.3, q0 + .5, a0, a1); band('cream', E1, -.3, q0 + .5, 0, q0 + .5, a0, a1)
        e = ELL(E1, .25, 1, a0, a1); s.rail([(e[0][0], BRIM + .04, e[0][1]), (e[1][0], BRIM + .04, e[1][1])]); n = (-math.cos(am) * E1['ry'], -math.sin(am) * E1['rx']); m = math.hypot(*n); n = (n[0] / m, n[1] / m); q = ELL(E1, 0, 2, a0, a1); c = ((q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2)
        lit = i % 3 != 1; s.arch(c[0], q0 + 1.7, c[1], n, 1.7, 3.3, lit=tuple(np.array(WARM) * rg.uniform(.8, 1.05)) if lit else (.3, .72, .85))
        if i % 3 == 0: s.lamp(c[0] + n[0] * 2.5, q0 + 3, c[1] + n[1] * 2.5, AMB, .55, 16)
for i in range(72):
    a0, a1 = 2 * math.pi * i / 72, 2 * math.pi * (i + 1) / 72; px, pz = ELL(E2, 0, 1, (a0 + a1) / 2, a1)[0]
    if kd(int((px - X(0)) // C), int((pz - Z(0)) // C)) == 'r': continue
    band('cream', E2, 0, WET, 0, q0 + .16, a0, a1, 1); band('cream', E2, 0, q0 + .16, .6, q0 + .16, a0, a1, 1); band('cream', E2, .6, q0 + .16, .6, q0, a0, a1, 1)
# ---------------------------------------------------------------- THE PLAZA (the PvP map only): a round floor in the lake that holds the board
def ring_wall(k, pg, y0, y1, sub=1.75):
    """the walls round a shape, seen from outside it (its holes from inside them)"""
    for g in getattr(pg, 'geoms', [pg]):
        g = shapely.geometry.polygon.orient(g, 1)
        for r in [g.exterior] + list(g.interiors):
            c = list(r.coords)
            for a, b in zip(c[:-1], c[1:]): s.quad(k, (b[0], y0, b[1]), (a[0], y0, a[1]), (a[0], y1, a[1]), (b[0], y1, b[1]), sub=sub)
def slab(pg, y0, y1, wall='marble', top='slab', lip=.3):
    """a raised floor: walls, a pale lip round its edge, its paving"""
    ring_wall(wall, pg, y0, y1 - .34); ring_wall('cream', pg.buffer(.05, join_style=2), y1 - .34, y1); inn = pg.buffer(-lip); poly('cream', pg.buffer(.05, join_style=2).difference(inn), y1); poly(top, inn, y1)
if 'PLAZA' in A:
    PZ = A['PLAZA']; px, pz, pr, fy = X(PZ['x']), Z(PZ['y']), PZ['r'] * C, Y(114); pt = shapely.geometry.Point(px, pz); circ = lambda r, n=24: pt.buffer(r * C, quad_segs=n); BD, BU, BV, BN = A['BOARD'], A['BU'], A['BV'], A['N']
    cells = lambda chars: shapely.union_all([cell(BU + x, BV + y) for y in range(BN) for x in range(BN) if BD[y][x] in chars] or [Polygon()])
    def wedge(a, half): t = [math.radians(a + half * i / 6) for i in range(-6, 7)]; return Polygon([(px, pz)] + [(px + math.cos(q) * 80, pz + math.sin(q) * 80) for q in t])
    disc_ = circ(PZ['r']); brd = sbox(X(BU), Z(BV), X(BU + BN), Z(BV + BN)); br = shapely.union_all([sbox(X(a), Z(b), X(c + 1), Z(d + 1)) for a, b, c, d in A['BRIDGES']]); pools = cells('w'); up1, up2 = cells('12'), cells('2')
    crest = [(disc_.buffer(-.25).difference(brd).intersection(wedge(a, 34)).difference(wedge(a, 25)), disc_.buffer(-.25).difference(brd).intersection(wedge(a, 25))) for a in (225, 45)]; crs = shapely.union_all([q for c in crest for q in c])
    free = disc_.difference(shapely.union_all([br, pools, up1, crs])); done = Polygon()
    star = lambda n, r0, r1, t=0: Polygon([(px + math.cos(t + math.pi * i / n) * (r1 if i % 2 else r0) * C, pz + math.sin(t + math.pi * i / n) * (r1 if i % 2 else r0) * C) for i in range(2 * n)])
    rays = shapely.union_all([wedge(i * 22.5, 3.2) for i in range(16)])
    for k, g in (('white', star(8, 1.25, .55)), ('inlay', star(8, 2.1, .95, math.pi / 8)), ('slab', circ(2.12)), ('verd', circ(2.4)), ('white', circ(2.62)), ('plaza', circ(4.7)), ('inlay', circ(5.0)), ('white', circ(5.15)), ('marble', circ(9.0).intersection(rays)), ('plaza', circ(9.0)), ('white', circ(9.15)), ('inlay', circ(9.6)), ('cream', disc_)):
        poly(k, free.intersection(g).difference(done), fy); done = done.union(g)
    s.lathe('marble', px, WET, pz, [(pr, 0), (pr, .5)], 96); s.lathe('cream', px, WET, pz, [(pr, .5), (pr + .22, .55), (pr + .22, .76), (pr - .3, .76)], 96)          # the rim over the water
    for i in range(96):                                                       # its balustrade, open at the two bridges and behind the raised walks
        q = [(px + (pr - .15) * math.cos(a), pz + (pr - .15) * math.sin(a)) for a in (i * math.pi / 48, (i + 1) * math.pi / 48)]; m = shapely.geometry.Point((q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2)
        if not br.buffer(.3).contains(m) and not crs.buffer(.6).contains(m): s.rail([(q[0][0], fy, q[0][1]), (q[1][0], fy, q[1][1])])
    for g in getattr(pools, 'geoms', [pools]):                                 # the pools: a sunk bed, a stone edge, rounded corners laid over the water's
        poly('inlay', g, fy - .62); g_ = shapely.geometry.polygon.orient(g, 1); c = list(g_.exterior.coords)
        for a, b in zip(c[:-1], c[1:]): s.quad('verd', (a[0], fy - .62, a[1]), (b[0], fy - .62, b[1]), (b[0], fy, b[1]), (a[0], fy, a[1]))
        inn = g.buffer(-2.2).buffer(1.9, quad_segs=6); rim = g.buffer(.18).difference(inn); poly('white', rim, fy + .05); ring_wall('cream', rim, fy - .12, fy + .05); x_, z_ = g.centroid.x, g.centroid.y; s.lamp(x_, fy + 1.2, z_, CY, .5, 9)
    for g1 in getattr(up1, 'geoms', [up1]):                                     # the corner balconies, a round outer corner on each step
        soft = lambda q: q.buffer(-1.1, join_style=2).buffer(1.1, quad_segs=5).union(q.intersection(shapely.union_all(list(crs.geoms) if hasattr(crs, 'geoms') else [crs]).buffer(1.8)))
        slab(soft(g1).difference(up2), fy, fy + 1.75, 'ashlar', 'slab')
        for g2 in getattr(up2.intersection(g1), 'geoms', [up2.intersection(g1)]): slab(soft(g2), fy, fy + 3.5, 'ashlar', 'white')
    wa = math.atan2(SPZ - pz, SPX - px) % (2 * math.pi)
    for (lo, hi), a in zip(crest, (225, 45)):                                   # the raised walks behind them: a curve of the plaza's rim, a step and then the walk
        for g in getattr(lo, 'geoms', [lo]): slab(g, fy - .6, fy + 1.75, 'marble', 'pave')
        for g in getattr(hi, 'geoms', [hi]): slab(g, fy - .6, fy + 3.5, 'marble', 'slab')
        for h, d0, d1 in ((3.5, -25, 25), (1.75, -34, -25), (1.75, 25, 34)):
            n = max(2, round((d1 - d0) / 4)); q = [math.radians(a + d0 + (d1 - d0) * i / n) for i in range(n + 1)]
            for b0, b1 in zip(q[:-1], q[1:]):
                if a == 225 and h > 2 and abs((b0 + b1) / 2 - wa) < .1: continue                                  # (the way over to the Spire)
                s.rail([(px + (pr - .5) * math.cos(b), fy + h, pz + (pr - .5) * math.sin(b)) for b in (b0, b1)])
        for d in (-22, -11, 11, 22):                                          # lit arches in the walk's outer wall, seen over the water
            b = math.radians(a + d); n = (math.cos(b), math.sin(b)); s.arch(px + n[0] * (pr - .28), fy - .1, pz + n[1] * (pr - .28), n, 1.4, 2.7, lit=tuple(np.array(WARM) * .95))
    # the Spire's round island and the bridge to it, on the raised walk's level
    v = (SPX - px, SPZ - pz); m = math.hypot(*v); v = (v[0] / m, v[1] / m); IR = 3.7 * C; p0, p1 = (px + v[0] * (pr - .6), pz + v[1] * (pr - .6)), (SPX - v[0] * (IR - .6), SPZ - v[1] * (IR - .6)); way_ = shapely.LineString([p0, p1]).buffer(2.4, cap_style=2)
    isl = shapely.geometry.Point(SPX, SPZ).buffer(IR, quad_segs=16); s.lathe('marble', SPX, WET, SPZ, [(IR + .9, 0), (IR + .5, 1.0), (IR + .02, 1.1), (IR, 3.75)], 64); s.lathe('cream', SPX, WET, SPZ, [(IR, 3.7), (IR + .3, 3.8), (IR + .3, 4.25), (IR - .1, 4.25)], 64)
    isl_in = isl.buffer(-1.0); poly('white', isl.difference(isl_in), fy + 3.5); poly('inlay', isl_in.difference(isl.buffer(-2.2)), fy + 3.5); poly('slab', isl.buffer(-2.2), fy + 3.5)
    for i in range(16): b = i * math.pi / 8; n = (math.cos(b), math.sin(b)); s.arch(SPX + n[0] * IR, fy + .5, SPZ + n[1] * IR, n, 1.3, 2.2, lit=(.42, .82, .95))
    for i in range(48):
        b0, b1 = i * math.pi / 24, (i + 1) * math.pi / 24; bm = (b0 + b1) / 2
        if math.cos(bm) * -v[0] + math.sin(bm) * -v[1] < .975: s.rail([(SPX + (IR - .3) * math.cos(b), fy + 3.5, SPZ + (IR - .3) * math.sin(b)) for b in (b0, b1)])
    wy = way_.difference(isl).difference(disc_.buffer(-.25)); slab(wy, fy + 2.7, fy + 3.5, 'cream', 'slab'); poly('cream', wy, fy + 2.7); side = (-v[1], v[0]); q0_, q1_ = (px + v[0] * (pr - .3), pz + v[1] * (pr - .3)), (SPX - v[0] * (IR - .2), SPZ - v[1] * (IR - .2))
    for sg in (-1, 1): s.rail([(q0_[0] + side[0] * sg * 2.15, fy + 3.5, q0_[1] + side[1] * sg * 2.15), (q1_[0] + side[0] * sg * 2.15, fy + 3.5, q1_[1] + side[1] * sg * 2.15)])
    for i in (1, 2): u = i / 3; s.lathe('marble', q0_[0] + (q1_[0] - q0_[0]) * u, WET, q0_[1] + (q1_[1] - q0_[1]) * u, [(1.9, 0), (1.6, .8), (1.25, 2.4), (2.2, 3.5)], 16)
    # the covers: whole squares, everything on them round
    for y in range(BN):
        for x in range(BN):
            c = BD[y][x]; cx, cz = X(BU + x + .5), Z(BV + y + .5)
            if c == 'C': s.lathe('cream', cx, fy, cz, [(1.6, 0), (1.6, .3), (1.3, .34), (1.3, .7), (.02, .7)], 8, smooth=False); hot(cx, fy + 2.4, cz, CY, .75, 13)
            elif c == 'G': s.lathe('cream', cx, fy, cz, [(1.62, 0), (1.62, .8), (1.3, .8), (1.3, .66)], 24, smooth=False); s.lathe('moss', cx, fy, cz, [(1.3, .66), (.02, .8)], 24); hot(cx, fy + 2.6, cz, (.45, .95, .8), .5, 10)
            elif c == 'g' and BD[y][x - 1] != 'g': b = shapely.LineString([(cx, cz), (cx + C, cz)]).buffer(1.62, quad_segs=8); ring_wall('cream', b, fy, fy + .8); poly('cream', b.difference(b.buffer(-.32)), fy + .8); poly('moss', b.buffer(-.32), fy + .74); hot(cx + C / 2, fy + 2.8, cz, (.6, .55, 1), .6, 12)
            elif c == 'P': hot(cx, fy + 4.6, cz, AMB, .5, 11)
    for a in range(12): hot(px + math.cos(a * math.pi / 6 + .26) * pr * .93, fy + 3.0, pz + math.sin(a * math.pi / 6 + .26) * pr * .93, AMB if a % 2 else CY, .5, 15)
# ---------------------------------------------------------------- the houses
def door_side(x0, y0, x1, y1, l):
    """the side whose squares outside are all walked at the house's own level, the one that looks at the Spire first"""
    best = None
    for dx, dy in D4:
        r = [(x1 + 1 if dx > 0 else x0 - 1, y) for y in range(y0, y1 + 1)] if dx else [(x, y1 + 1 if dy > 0 else y0 - 1) for x in range(x0, x1 + 1)]; m = r[len(r) // 2]
        if not (inl(*m) and OPEN[m[1], m[0]] and kd(*m) == '' and lev(*m) == l): continue
        q = sum(inl(*c) and OPEN[c[1], c[0]] and kd(*c) == '' and lev(*c) == l for c in r) + .5 * ((dx * (LK['x'] - .5 - (x0 + x1) / 2) + dy * (LK['y'] - (y0 + y1) / 2)) / 30)
        if best is None or q > best[0]: best = (q, (dx, dy))
    return best and best[1]
def home(id_, x0, y0, x1, y1, kind):
    """a round house: three squares across = walked into (a doorway, a room), two = a tower or a small house with windows"""
    w = x1 - x0 + 1; l = lev(x0 + w // 2, y0 + w // 2) if OPEN[y0 + w // 2, x0 + w // 2] else max(L[y0:y1 + 1, x0:x1 + 1].ravel()); h = Y(l); r = w * C / 2 - .2; x, z = X((x0 + x1 + 1) / 2), Z((y0 + y1 + 1) / 2); n = door_side(x0, y0, x1, y1, l) or (1, 0); walk = kind == 'dome'
    H0 = 24 if kind == 'tower' else 4.6 if not walk else 5.2 + ((x0 * 7 + y0 * 3) % 3) * 1.9; a = math.atan2(n[1], n[0]); wm = ('marble', 'ashlar', 'mint')[(x0 + 2 * y0) % 3]; t = .5; dw = 1.7; dh = 2.6; ha = math.asin((dw / 2) / (r * .93)) if walk else 0; q = r * .93; tag = 'in:' + id_
    seg = 22 if walk else 16; ring = dict(a0=a + ha, a1=a + 2 * math.pi - ha) if walk else {}
    s.lathe('cream', x, h, z, [(r, 0), (r, .55), (q, .6)], seg, smooth=False, **ring); s.lathe(wm, x, h, z, [(q, .3), (q, H0)], seg, sub=max(1, round(H0 / 3)), **ring)
    if walk:
        s.lathe(wm, x, h, z, [(q, dh), (q, H0)], 1, a0=a - ha, a1=a + ha, sub=1); s.tag = tag; ri = q - t; ce = min(H0 - .3, 5.2); s.lathe('plaster', x, h, z, [(ri, 0), (ri, ce)], seg, inside=True, sub=3, **ring); s.lathe('plaster', x, h, z, [(ri, dh), (ri, ce)], 1, a0=a - ha, a1=a + ha, inside=True)
        s.lathe('cream', x, h, z, [(ri, ce - .5), (ri - .18, ce - .45), (ri - .18, ce - .1), (ri, ce)], seg, inside=True); s.lathe('plaster', x, h, z, [(0.02, ce + 1.1), (ri * .5, ce + .8), (ri, ce)], seg, inside=False, smooth=True); s.tri('slab', *disc(x, h + .03, z, ri, 24, 3))
        s.lamp(x, h + ce - .7, z, (1., .74, .42), 1.5, 9, tag); s.lamp(x - n[0] * 2, h + 1.6, z - n[1] * 2, (1., .62, .3), .7, 7, tag); lamps.append([round(x, 2), round(h + 3.2, 2), round(z, 2), 'ffc078', 1.1, 9]); s.tag = None
        for sg in (-1, 1):                                                       # the doorway's cheeks and its stone frame
            c, d = math.cos(a + sg * ha), math.sin(a + sg * ha); p0, p1 = (x + c * (q + .28), z + d * (q + .28)), (x + c * (ri - .05), z + d * (ri - .05)); A_ = [(p0[0], h, p0[1]), (p1[0], h, p1[1]), (p1[0], h + dh, p1[1]), (p0[0], h + dh, p0[1])]; s.quad('cream', *(A_ if sg < 0 else A_[::-1])); fx, fz = -n[1] * sg, n[0] * sg; s.box('cream', x + n[0] * (q + .06) + fx * (dw / 2 + .2), h, z + n[1] * (q + .06) + fz * (dw / 2 + .2), .5 if n[0] else .4, dh + .25, .4 if n[0] else .5)
        s.box('cream', x + n[0] * (q + .06), h + dh, z + n[1] * (q + .06), .62 if n[0] else dw + .9, .4, dw + .9 if n[0] else .62, bottom=True); s.arch(x + n[0] * (q + .02), h + dh + .4, z + n[1] * (q + .02), n, 1.5, 1.05, lit=(1., .7, .34), deep=.24); doors.append([id_, round(x + n[0] * (q - .25), 2), round(h, 2), round(z + n[1] * (q - .25), 2), {(1, 0): 90, (-1, 0): 270, (0, 1): 180, (0, -1): 0}[n], dw, dh, 0, round(x, 2), round(z, 2), round(ri, 2)])
        hot(x + n[0] * (q + 2), h + 2.9, z + n[1] * (q + 2), AMB, .7, 13)
    else: s.lamp(x + n[0] * (q + 2), h + 2.6, z + n[1] * (q + 2), AMB, .5, 12)
    s.lathe('cream', x, h + H0, z, [(q, -.1), (r, .1), (r, .55), (q - .1, .65)], seg); s.dome('verd', x, h + H0 + .6, z, r * .9, r * (.95 if kind != 'tower' else 1.5), seg, rows=6)
    for f, yy in enumerate(np.arange(1.3 if not walk else 1.5, H0 - 2.3, 4.6)):
        if f and kind == 'tower': s.lathe('cream', x, h + yy - 1.1, z, [(q, 0), (r, .12), (r, .4), (q, .5)], seg)
        for k in range(8):
            b = a + (k + .5 * (not walk)) * math.pi / 4; m = (math.cos(b), math.sin(b))
            if walk and k == 0 and f == 0: continue
            i, j = int((x + m[0] * (r + 1.2) - X(0)) // C), int((z + m[1] * (r + 1.2) - Z(0)) // C)
            if not inl(i, j) or not OPEN[j, i]: continue                       # (no window against the rock)
            s.arch(x + m[0] * q * .995, h + yy, z + m[1] * q * .995, m, .85, 1.9, lit=(1, .66, .3) if (k + f + x0) % 3 else (.35, .75, .85), deep=.2, seg=4)
    return x, z, h + H0 + .6 + r * (.95 if kind != 'tower' else 1.5)
def disc(x, y, z, r, n, m):
    P = [(x, y, z)]; I = []
    for j in range(1, m + 1): P += [(x + math.cos(6.2832 * k / n) * r * j / m, y, z + math.sin(6.2832 * k / n) * r * j / m) for k in range(n)]
    for k in range(n):
        I.append((0, 1 + (k + 1) % n, 1 + k))
        for j in range(m - 1): a, b, c, d = 1 + j * n + k, 1 + j * n + (k + 1) % n, 1 + (j + 1) * n + (k + 1) % n, 1 + (j + 1) * n + k; I += [(a, b, c), (a, c, d)]
    return P, I
def great(id_, x0, y0, x1, y1, h0, porch, dw, dh, top, side_in=1.2):
    """a long hall with its front to the south: a porch a square deep behind columns (the game's own), one room, a double door"""
    h = Y(max(L[y0:y1 + 1, x0:x1 + 1].ravel())); a, b, c, d = X(x0) + side_in, X(x1 + 1) - side_in, Z(y0) + .6, Z(y1 + 1) - porch; m = (a + b) / 2; t = .5; tag = 'in:' + id_
    s.box('cream', (a + b) / 2, h - .3, (Z(y0) + Z(y1 + 1)) / 2, X(x1 + 1) - X(x0) - .2, .34, Z(y1 + 1) - Z(y0) - .2, sub=1.75)
    def wall(k, z, y, n, w0, w1):                                               # the front with its doorway, seen from n (+1 the street, -1 the room)
        for u0, u1, v0, v1 in ((w0, m - dw / 2, 0, h0), (m + dw / 2, w1, 0, h0), (m - dw / 2, m + dw / 2, dh, h0)): q = [(u0, h + v0, z), (u1, h + v0, z), (u1, h + v1, z), (u0, h + v1, z)]; s.quad(k, *(q if n > 0 else (q[1], q[0], q[3], q[2])), sub=2.4)
    wall('marble', d, 0, 1, a, b); s.quad('marble', (b, h, d), (b, h, c), (b, h + h0, c), (b, h + h0, d)); s.quad('marble', (a, h, c), (a, h, d), (a, h + h0, d), (a, h + h0, c)); s.quad('marble', (b, h, c), (a, h, c), (a, h + h0, c), (b, h + h0, c))
    s.box('cream', m, h + h0, (Z(y0) + Z(y1 + 1)) / 2, X(x1 + 1) - X(x0) - .3, 1.1, Z(y1 + 1) - Z(y0) - .3, bottom=True); s.tag = tag; A_, B_, C_, D_ = a + t, b - t, c + t, d - t; hc = h0 - .3
    wall('plaster', D_, 0, -1, A_, B_); s.quad('plaster', (A_, h, D_), (A_, h, C_), (A_, h + hc, C_), (A_, h + hc, D_), sub=2.4); s.quad('plaster', (B_, h, C_), (B_, h, D_), (B_, h + hc, D_), (B_, h + hc, C_), sub=2.4); s.quad('plaster', (A_, h, C_), (B_, h, C_), (B_, h + hc, C_), (A_, h + hc, C_), sub=2.4); s.quad('plaster', (A_, h + hc, C_), (B_, h + hc, C_), (B_, h + hc, D_), (A_, h + hc, D_), sub=2.4)
    s.quad('marble', (A_, h + .06, D_), (B_, h + .06, D_), (B_, h + .06, C_), (A_, h + .06, C_), sub=1.75); s.box('cream', m, h + hc - .5, C_ + .1, B_ - A_, .5, .25); s.box('cream', A_ + .1, h + hc - .5, (C_ + D_) / 2, .25, .5, D_ - C_); s.box('cream', B_ - .1, h + hc - .5, (C_ + D_) / 2, .25, .5, D_ - C_)
    for i in range(3): u = A_ + (B_ - A_) * (i + .5) / 3; s.lamp(u, h + hc - 1.6, (C_ + D_) / 2, (1., .78, .5), 1.7, 14, tag); lamps.append([round(u, 2), round(h + hc - 2, 2), round((C_ + D_) / 2, 2), 'ffcf98', 1.2, 13])
    for n_, u in ((-1, A_ + .02), (1, B_ - .02)):
        for i in range(3): s.arch(u, h + 1.6, C_ + (D_ - C_) * (i + .5) / 3, (-n_, 0), 1.3, 3.6, lit=(.42, .82, .95), deep=.2)
    s.tag = None
    for sg in (-1, 1): q = [(m + sg * dw / 2, h, d + .3), (m + sg * dw / 2, h, D_ - .02), (m + sg * dw / 2, h + dh, D_ - .02), (m + sg * dw / 2, h + dh, d + .3)]; s.quad('cream', *(q if sg < 0 else q[::-1])); s.box('cream', m + sg * (dw / 2 + .3), h, d + .12, .6, dh + .3, .5)
    s.quad('cream', (m - dw / 2, h + dh, D_), (m + dw / 2, h + dh, D_), (m + dw / 2, h + dh, d), (m - dw / 2, h + dh, d)); s.quad('cream', (m - dw / 2, h + dh, d), (m + dw / 2, h + dh, d), (m + dw / 2, h + dh, D_), (m - dw / 2, h + dh, D_)); s.box('cream', m, h + dh, d + .15, dw + 1.6, .5, .6, bottom=True)
    s.arch(m, h + dh + .5, d + .02, (0, 1), 2.6, 2.4, lit=(1, .7, .34)); n = int((dw and (b - a) / 2 - 2.2) // 3); 
    for sg in (-1, 1):
        for i in range(n): s.arch(m + sg * (3.4 + i * 3), h + 1.5, d + .02, (0, 1), 1.5, 4.6, lit=(1, .64, .28) if (i + sg) % 2 else (.42, .82, .95))
    doors.append([id_, round(m, 2), round(h, 2), round(d - .25, 2), 180, dw, dh, 1, round(m, 2), round((C_ + D_) / 2, 2), round(min(B_ - A_, D_ - C_) / 2, 2), [round(v, 2) for v in (A_, C_, B_, D_)]]); hot(m, h + 3.4, Z(y1 + 1) + 1.4, AMB, 1.0, 22); top(m, h + h0 + 1.1, (c + d) / 2)
def hall_top(x, y, z):
    s.lathe('cream', x, y, z, [(6.4, 0), (6.4, 3.0), (6.7, 3.1), (6.7, 3.5), (6.2, 3.6)], 24, sub=1); s.dome('verd', x, y + 3.5, z, 6.3, 6.4, 24, rows=8)
    for i in range(12): a = i * math.pi / 6; s.arch(x + 6.4 * math.cos(a), y + .5, z + 6.4 * math.sin(a), (math.cos(a), math.sin(a)), 1.1, 2.1, lit=(.5, .9, 1), deep=.2)
def temple_top(x, y, z):
    for t in range(5): s.box('verd' if t % 2 == 0 else 'cream', x, y + t * .8, z, 19.4 - t * 3.4, .8, 12.4 - t * 2.1)
tops = {}
for id_, x0, y0, x1, y1, kind in A['B']:
    l = max(L[y0:y1 + 1, x0:x1 + 1].ravel()); h = Y(l); w, d = (x1 - x0 + 1) * C, (y1 - y0 + 1) * C; x, z = X(x0) + w / 2, Z(y0) + d / 2
    if kind in ('dome', 'small', 'tower'): tops[id_] = [round(float(q), 2) for q in home(id_, x0, y0, x1, y1, kind)]
    elif kind == 'hall': great(id_, x0, y0, x1, y1, 8.6, 3.5, 3.0, 3.3, hall_top)
    elif kind == 'temple': great(id_, x0, y0, x1, y1, 7.4, 3.5, 3.0, 3.3, temple_top)
    elif kind == 'crystal': s.lathe('cream', x, h, z, [(3.4, 0), (3.4, .7), (3.1, .8), (.02, .8)], 8, smooth=False); hot(x, h + 7, z, CY, 1.3, 42)
    elif kind == 'fountain': hot(x, h + 3, z, CY, .5, 14)
    elif kind in ('garden', 'basin'):
        t = .5; top = .85 if kind == 'garden' else .6
        for a, b, e, f in ((x, z - d / 2 + t / 2 + .08, w - .16, t), (x, z + d / 2 - t / 2 - .08, w - .16, t), (x - w / 2 + t / 2 + .08, z, t, d - .16), (x + w / 2 - t / 2 - .08, z, t, d - .16)): s.box('cream', a, h, b, e, top, f)
        s.quad('moss' if kind == 'garden' else 'rockd', (x - w / 2 + t, h + .68 - .62 * (kind == 'basin'), z + d / 2 - t), (x + w / 2 - t, h + .68 - .62 * (kind == 'basin'), z + d / 2 - t), (x + w / 2 - t, h + .68 - .62 * (kind == 'basin'), z - d / 2 + t), (x - w / 2 + t, h + .68 - .62 * (kind == 'basin'), z - d / 2 + t), sub=1.75)
        if kind == 'garden':
            for i, c in enumerate(((.3, .95, .8), (.45, .6, 1), (.75, .5, 1))): hot(x + (i - 1) * w * .3, h + 3, z + (i - 1) * d * .2, c, .4, 11, real=i == 1)
        else: hot(x, h + 3.5, z, CY, .9, 24)
# the lamp posts' light (the posts are the game's own stone lanterns: bake-agartha.js stands one at each)
POSTS = A.get('POSTS') or [(20, 22), (20, 26), (27, 22), (27, 26), (13, 35), (12, 40), (8, 36), (8, 41), (34, 14), (40, 14), (34, 33), (40, 33), (48, 22), (48, 26), (40, 38), (46, 41), (32, 41), (26, 41), (22, 14), (29, 13), (12, 5), (12, 11), (20, 10), (41, 7), (51, 6), (52, 15), (53, 30), (17, 38), (4, 22), (9, 27), (40, 11), (34, 11), (30, 37), (44, 37)]; posts = []
for px, py in POSTS:
    if not OPEN[py, px] or kd(px, py) != '': print('a lamp post on', px, py, kd(px, py)); continue
    posts.append([px, py]); hot(X(px + .5), Y(lev(px, py)) + 2.3, Z(py + .5), AMB, .55, 14)
for nm, c, I in (('camp', AMB, .5), ('bones', (.5, .7, .8), .35), ('pocket', CY, 1.2), ('kept', (.6, .7, .9), .3)):
    if nm not in A['CAVES']: continue
    x0, y0, x1, y1, l = A['CAVES'][nm]; hot(X((x0 + x1 + 1) / 2), Y(l) + 2.6, Z((y0 + y1 + 1) / 2), c, I, 15)
for x0, y0, x1, y1, l in A['WAYS']: hot(X((x0 + x1 + 1) / 2), Y(l) + 3.2, Z((y0 + y1 + 1) / 2), AMB if y0 < 30 else CY, .5, 15)

# ---------------------------------------------------------------- the cavern
S = 1.5; gx = np.arange(X(0) - 6, X(W) + 6.1, S); gz = np.arange(Z(0) - 6, Z(H) + 6.1, S); gy = np.arange(-3, 101, S); cave = np.array([[OPEN[y, x] and K[y, x] != 't' for x in range(W)] for y in range(H)]); way = OPEN & ~cave
yy = gy[:, None, None]; xg, zg = np.meshgrid(gx, gz); shape = (len(gy), len(gz), len(gx)); pts = np.stack(np.broadcast_arrays(xg[None], yy, zg[None]), -1).reshape(-1, 3); lump = (kit.noise(pts, 13, 7) * 2.6 + kit.noise(pts * [1, .5, 1], 4.6, 8) * 1.2 + np.abs(kit.noise(pts * [1, .3, 1], 3, 9)) * .9).reshape(shape); del pts
D = kit.depth_in(cave, C, X(0), Z(0), gx, gz, 2.2) + 2.2; F = kit.field(Y(kit.fill_out(L, cave)), C, X(0), Z(0), gx, gz, .8); rr = np.clip(D / 46, 0, 1); ce = np.minimum(F, 26) + 20 + (86 - np.minimum(F, 26) - 20) * np.sqrt(1 - (1 - rr) ** 2.2)
f = np.minimum(D[None] - np.clip(lump, -.6, 4) * np.clip((yy - F[None]) / 5, .25, 1), (ce[None] - yy) * .8 + lump * 1.6); f = np.minimum(f, (yy - 3) * .9)
if way.any(): Dw = kit.depth_in(way, C, X(0), Z(0), gx, gz, .8, through=True) + 1.2; Fw = kit.field(Y(kit.fill_out(np.where(way, L, 0), way)), C, X(0), Z(0), gx, gz); q = np.clip(Dw / 3.6, 0, 1); cw = Fw + 5.6 * (.42 + .58 * np.sqrt(1 - (1 - q) ** 2.2)); f = np.maximum(f, np.minimum(np.minimum(Dw[None] + np.clip(lump * .25, -.3, .5), (cw[None] - yy) * .8 + lump * .25), (yy - Fw[None] + 1.6) * .9))
falls = []
nd_at = lambda f, p: kit.nd.map_coordinates(f, [[(p[1] - gy[0]) / S], [(p[2] - gz[0]) / S], [(p[0] - gx[0]) / S]], order=1)[0]
for q in A['FALLS']:                                                           # the holes the water comes out of
    b = next(b for b in A['B'] if b[0] == q['id']); h = Y(max(L[b[2]:b[4] + 1, b[1]:b[3] + 1].ravel())); v = {270: (-1, 0), 0: (0, -1), 90: (1, 0), 180: (0, 1)}[q['face']]; x, z, y1 = X(q['x']), Z(q['y']), h + q['up']; wl = lambda yq: next((t for t in np.arange(0, 26, .5) if nd_at(f, (x + v[0] * (14 - t), yq, z + v[1] * (14 - t))) < 0), 26); ws = {yq: wl(yq) for yq in np.arange(h + 3, y1 + 6, 1)}; best = min((yq for yq in ws if yq > h + 14), key=lambda yq: ws[yq] - min(ws[k] for k in ws if k <= yq) - yq * .02); y1 = best - 1.6; lip = min(ws[k] for k in ws if k <= best) - 1.2; print('fall', q['id'], y1, ws[best], lip); x, z = x + v[0] * (14 - lip), z + v[1] * (14 - lip); u = np.clip((xg - x) * -v[0] + (zg - z) * -v[1], -3, 24); f = np.maximum(f, 4.2 - np.sqrt((xg + v[0] * u - x)[None] ** 2 + (zg + v[1] * u - z)[None] ** 2 + (yy - y1 - 1.6) ** 2) + lump * .3); falls.append([round(x, 2), round(z, 2), q['face'], round(y1, 2), round(h, 2)]); s.lamp(x + v[0] * 5, y1 + 2, z + v[1] * 5, CY, .9, 24)
r = kit.Kit(MATS, s.amb, s.gain); r.L = [l for l in s.L if l[8] is None]; P, N, T = kit.skin(f, S, gx[0], gy[0], gz[0]); c = P[T].mean(1); nn = N[T].mean(1); g = kit.field(Y(LX), C, X(0), Z(0), gx, gz); cg = ground(c[:, 0], c[:, 2]); T = T[~((nn[:, 1] > .55) & (c[:, 1] < cg + .4)) & (c[:, 1] > cg - 1.6) & (np.abs(c[:, 2]) < Z(H) + .5)]   # (nothing past the room's own walls: a tunnel's mouth stays open)
def rock_ao(P_, N_): d = kit.nd.map_coordinates(kit.nd.gaussian_filter((f > 0).astype(np.float32), 1.6), [(P_[:, 1] - gy[0] + N_[:, 1] * 1.5) / S, (P_[:, 2] - gz[0] + N_[:, 2] * 1.5) / S, (P_[:, 0] - gx[0] + N_[:, 0] * 1.5) / S], order=1); return np.clip(d * 1.5 - .1, .3, 1)
r.ao = rock_ao; r.tri('rock', P, T, N=N); far = kit.noise(P[T].reshape(-1, 3), 1, 1)[:1]                 # (one sheet, no seams: the rock is one skin)
# the city climbs the cavern's own wall: half towers growing out of the rock, lit, all well over the street
def wall_at(a, y, r0=40):
    """how far the rock is from the middle, that way, at that height"""
    t = np.arange(r0, 112, .5); v = kit.nd.map_coordinates(f, [np.full(len(t), (y - gy[0]) / S), (np.sin(a) * t - gz[0]) / S, (np.cos(a) * t - gx[0]) / S], order=1); i = np.where(v < 0)[0]; return t[i[0]] if len(i) else 112
def wtower(a, rad, H0, base):
    c, q = math.cos(a), math.sin(a); R = min(wall_at(a, base + H0 * .8), wall_at(a, base + H0 + rad * 1.3) + rad * .5, wall_at(a, base + 2) + .5) + .6; x, z = c * R, q * R; fa = math.atan2(-q, -c); o = dict(a0=fa - 1.9, a1=fa + 1.9); wm = 'marble' if rad > 3.3 else 'ashlar'
    s.lathe(wm, x, base - 3, z, [(rad * .3, -rad * 1.4), (rad * 1.05, 0), (rad, .5), (rad * .94, H0 * .5), (rad * .92, H0 + 3)], 12, **o)
    for y in np.arange(5.4, H0, 5.4): s.lathe('cream', x, base + y - .5, z, [(rad * .93, 0), (rad * 1.05, .12), (rad * 1.05, .45), (rad * .93, .6)], 12, **o)
    s.lathe('cream', x, base + H0 - .1, z, [(rad * .92, 0), (rad * 1.1, .2), (rad * 1.1, .9), (rad * .9, 1)], 12, **o); s.dome('verd', x, base + H0 + .8, z, rad * .9, rad * 1.25, 12, rows=5, **o)
    for y in np.arange(.9, H0 - 3, 5.4):
        for k in range(-2, 3):
            t = fa + k * .5; n = (math.cos(t), math.sin(t)); s.arch(x + n[0] * rad * .95, base + y, z + n[1] * rad * .95, n, 1.05 + .05 * rad, 2.6, lit=tuple(np.array(WARM) * rg.uniform(.7, 1.05)) if rg.random() < .72 else None, deep=.25, seg=4)
    s.lamp(x - c * (rad + 3), base + 3, z - q * (rad + 3), AMB, .8, 16)
FA = [math.atan2(v[1], v[0]) for v in falls]
for i in range(34):
    a = i * 2 * math.pi / 34 + rg.uniform(-.04, .04); c, q = math.cos(a), math.sin(a); R = 1 / ((abs(c) / (W * C / 2 - 10)) ** 3.2 + (abs(q) / (H * C / 2 - 11)) ** 3.2) ** (1 / 3.2)
    if any(abs((a - b + math.pi) % (2 * math.pi) - math.pi) < .16 for b in FA): continue
    i_, j_ = min(W - 1, max(0, int((c * R * .97 - X(0)) // C))), min(H - 1, max(0, int((q * R * .97 - Z(0)) // C))); wtower(a, rg.uniform(2.6, 4.4), rg.uniform(8, 19), Y(lev(i_, j_)) + rg.choice([8, 10, 13, 18, 25]))
r.L = [l for l in s.L if l[8] is None]
for i in range(130):                                                           # crystals in the roof, like stars
    a = rg.uniform(0, 6.283); q = math.sqrt(rg.uniform(.02, .92)); x, z = math.cos(a) * (W * C / 2 - 17) * q, math.sin(a) * (H * C / 2 - 18) * q; j, k = int((z - gz[0]) / S), int((x - gx[0]) / S); col = np.where(f[:, j, k] > 0)[0]
    if not len(col) or gy[col[-1]] < 55: continue
    hh = rg.uniform(1.6, 5.5) * (1.6 if rg.random() < .12 else 1); y = gy[col[-1]] + S; t = rg.uniform(-.22, .22, 2); c, d = math.cos(a * 7), math.sin(a * 7); V = CR[0] * [hh, -hh, hh]; V = np.stack([V[:, 0] * c - V[:, 2] * d + V[:, 1] * t[0] + x, V[:, 1] + y + .6, V[:, 0] * d + V[:, 2] * c + V[:, 1] * t[1] + z], 1); g = .3 + .7 * np.clip((y - V[:, 1]) / hh, 0, 1)
    r.tri('shard', V, CR[2][:, ::-1], uv=CR[1], emit=np.array([(.45, .9, 1.), (.72, .78, 1.), (.5, 1., .85)][i % 3])[None] * g[:, None] * .9)
if __name__ == '__main__':
    out = sys.argv[1]; PRE = A.get('PRE', 'agartha'); os.makedirs(out, exist_ok=True); BX = ((X(0) - 6, -3, Z(0) - 6), (X(W) + 6, 101, Z(H) + 6)); r.write(os.path.join(out, PRE + '_cave.glb'), BX, PRE + '_cave', solid=lambda k: k == 'rock'); s.write(os.path.join(out, PRE + '_city.glb'), BX, PRE + '_city', solid=lambda k: k != 'glow')
    json.dump({'about': 'written by bake-agartha-city.py, read by bake-agartha.js: doors [id, x, y, z, face, wide, high, double, the room\'s middle x, z, its half width], lamps [x, y, z, colour, strength, reach], posts (squares), falls [x, z, face, top, foot], tops of the roofs', 'doors': doors, 'lamps': lamps, 'posts': posts, 'falls': falls, 'tops': tops}, open(os.path.join(HERE, 'docs/areas/cavern/agartha', A.get('OUT', 'city.json')), 'w'), separators=(',', ':'), default=float)
    print('doors', len(doors), 'lamps', len(lamps), 'rock', len(T))
