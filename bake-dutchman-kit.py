#!/usr/bin/env python3
"""bake-dutchman-kit.py (2026-12-24): THE FLYING DUTCHMAN BELOW DECK, the ship's own woodwork (mondo's OK on the mock-ups:
/mnt/project-files/dutchman-below-deck/). Plain Python, no Blender:

    python3 -I bake-dutchman-kit.py <sheets dir> <out dir>

<sheets dir> = the game's own small wood sheets, straight off R2 and never repainted (Assets/world/terrain/urban/: WoodFlooring1a -> planks1a.png,
WoodFlooring1b -> planks1b.png, WoodCladding2a -> clad2a.png, WoodGeneric1a -> gen1a.png, WoodGeneric2a -> gen2a.png, WoodBeams2a -> beams2a.png)
+ parchment.png + leather.png. A colour is the material's factor over the sheet, as a room's tint is.
Writes dut_<part>.glb (one mesh a part, one primitive a material) + kit.json (each part's height and where its middle stands): bake-dutchman.js reads
kit.json (committed as docs/areas/dutchman/kit.json) and stands every part from it.

THE FRAME: squares of 3.5 m, u 0..17 stern to bow (east), v 0..7 port (north) to starboard. Room metres: x = (u - 9) * 3.5, z = (v - 4) * 3.5.
Heights: the bilge floor 0, the hold 1.75, the gun deck 7, the underside of the main deck 10.5. Every curve stands OUTSIDE the squares a fight uses.
A change here: rerun, `node sync-zip.js --put`, `node find-unoptimized.js --fix --keys ...`, copy kit.json, `node bake-dutchman.js`.
Notes: docs/notes/areas-complexes.md "THE FLYING DUTCHMAN, BELOW DECK"."""
import json, math, os, random, struct, sys

TEX, OUT = sys.argv[1], sys.argv[2]
C, TM = 3.5, 1.75
HOLD, GD, TOP = 1.75, 7.0, 10.5
random.seed(7)
U = lambda u: (u - 9) * C
V = lambda v: (v - 4) * C
MID = V(3.5)                                    # the keel line

# ── materials: (sheet, colour factor 0..1, glow) ──
def M(tex, tint, glow=0):
    k = max(1.0, *tint)
    return (tex, tuple(round(t / k, 3) for t in tint), glow)
DECK2, HULL, RIB, BEAM = M('planks1b', (.86, .7, .58)), M('clad2a', (1, .74, .57)), M('gen2a', (.95, .7, .5)), M('gen2a', (1, .74, .53))
PANEL, HOLDW, HOLDR = M('beams2a', (1, .63, .43)), M('clad2a', (.6, .62, .56)), M('gen1a', (.5, .5, .43))
MAST, DARK, GILT = M('gen1a', (1, .67, .44)), M('gen2a', (.4, .3, .24)), M('parchment', (.85, .55, .18))
IRON, ROPE, CLOTH, SEAT = M('gen2a', (.11, .11, .12)), M('parchment', (.55, .42, .28)), M('parchment', (.62, .56, .44)), M('leather', (.75, .2, .16))
SEAGLOW, DECK = M('parchment', (.18, .85, .68), .8), M('planks1a', (1, .74, .52))

# ── a part = {material: [verts, normals, uvs, indices]} ──
P = None
def quad(m, pts, uvs, ns=None):
    b = P.setdefault(m, ([], [], [], []))
    a, q, r = pts[0], pts[1], pts[2]
    e, f = [q[i] - a[i] for i in range(3)], [pts[-1][i] - a[i] for i in range(3)]
    n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
    L = math.sqrt(sum(t * t for t in n)) or 1
    n = [t / L for t in n]
    i0 = len(b[0])
    for i, p in enumerate(pts):
        b[0].append(p); b[1].append(ns[i] if ns else n); b[2].append(uvs[i])
    for i in range(1, len(pts) - 1):
        b[3].extend((i0, i0 + i, i0 + i + 1))

def basis(rot):                                   # (yaw about y, pitch about x) degrees -> three axes
    ya, pa = math.radians(rot[0]), math.radians(rot[1])
    cy, sy, cp, sp = math.cos(ya), math.sin(ya), math.cos(pa), math.sin(pa)
    return ((cy, 0, -sy), (sy * sp, cp, cy * sp), (sy * cp, -sp, cy * cp))
def box(m, c, s, ax=((1, 0, 0), (0, 1, 0), (0, 0, 1)), skip=()):
    """c the middle, s the size along the three axes; the grain (the sheet's u) runs along the longest side"""
    L = max(range(3), key=lambda i: s[i]); j = random.random()
    at = lambda q: tuple(c[i] + sum(q[k] * ax[k][i] for k in range(3)) for i in range(3))
    for a in range(3):
        o = [i for i in range(3) if i != a]
        for sg in (-1, 1):
            if (a, sg) in skip: continue
            p, q = ((a + 1) % 3, (a + 2) % 3) if sg > 0 else ((a + 2) % 3, (a + 1) % 3)
            g, w = (p, q) if (p == L or (q != L and s[p] >= s[q])) else (q, p)
            pts, uv = [], []
            for dp, dq in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                l = [0, 0, 0]; l[a] = sg * s[a] / 2; l[p] = dp * s[p] / 2; l[q] = dq * s[q] / 2
                pts.append(at(l)); uv.append((l[g] / TM + j, l[w] / TM + j))
            quad(m, pts, uv)
def sub(a, b): return [a[i] - b[i] for i in range(3)]
def cross(a, b): return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
def unit(a):
    L = math.sqrt(sum(t * t for t in a)) or 1; return [t / L for t in a]
def beam(m, a, b, w, h):
    """a timber from a to b: w = its width across, h = its depth"""
    d = sub(b, a); L = math.sqrt(sum(t * t for t in d)); X = unit(d)
    up = (0, 1, 0) if abs(X[1]) < .75 else (0, 0, 1)
    Zx = unit(cross(X, up)); Y = cross(Zx, X)
    box(m, [(a[i] + b[i]) / 2 for i in range(3)], (L, h, w), (X, Y, Zx)) if abs(X[1]) < .75 else box(m, [(a[i] + b[i]) / 2 for i in range(3)], (L, h, w), (X, Y, Zx))
def tube(m, pts, r, seg=6, cap=False):
    rings = []
    for i, p in enumerate(pts):
        d = unit(sub(pts[min(i + 1, len(pts) - 1)], pts[max(i - 1, 0)]))
        up = (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)
        a = unit(cross(d, up)); b = cross(d, a)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([([p[k] + rr * (math.cos(t) * a[k] + math.sin(t) * b[k]) for k in range(3)], [math.cos(t) * a[k] + math.sin(t) * b[k] for k in range(3)]) for t in [2 * math.pi * s / seg for s in range(seg + 1)]])
    run = 0
    for i in range(len(pts) - 1):
        L = math.sqrt(sum(t * t for t in sub(pts[i + 1], pts[i])))
        for s in range(seg):
            q = [rings[i][s], rings[i + 1][s], rings[i + 1][s + 1], rings[i][s + 1]]
            rr = r[i] if isinstance(r, (list, tuple)) else r
            v0, v1 = 2 * math.pi * rr * s / seg / TM, 2 * math.pi * rr * (s + 1) / seg / TM
            quad(m, [t[0] for t in q][::-1], [(run / TM, v0), ((run + L) / TM, v0), ((run + L) / TM, v1), (run / TM, v1)][::-1], [t[1] for t in q][::-1])
        run += L
def cyl(m, x, y, z, r, h, seg=14, rt=None): tube(m, [(x, y, z), (x, y + h, z)], [r, rt or r], seg)
def sag(a, b, d, n=6):
    return [tuple(a[k] + (b[k] - a[k]) * i / n - (d * 4 * (i / n) * (1 - i / n) if k == 1 else 0) for k in range(3)) for i in range(n + 1)]
def rope(a, b, d=.2, r=.032, m=ROPE): tube(m, sag(a, b, d), r, 5)

# ── the hull's lines: half the ship's width at square line u ──
def hbdeck(u): return 3.5 * C if u <= 13 else (3.5 - 2.0 * ((u - 13) / 4.0) ** 1.5) * C
def hbhold(u, h):
    f = 1.0 if u <= 14 else 1 - .5 * ((u - 14) / 3) ** 1.5
    t = min(1, max(0, h / 4.6)); return f * (2.5 * C + C * math.sin(t * math.pi / 2) ** .8) + .05
def shell(m, fn, u0, u1, y0, y1, ny=8, ustep=.5):
    """both sides' planking, facing in: fn(u, y) = the half width there"""
    nu = int(round((u1 - u0) / ustep))
    for sd in (1, -1):
        for i in range(nu):
            for j in range(ny):
                ua, ub, ya, yb = u0 + i * ustep, u0 + (i + 1) * ustep, y0 + (y1 - y0) * j / ny, y0 + (y1 - y0) * (j + 1) / ny
                q = [(ua, ya), (ub, ya), (ub, yb), (ua, yb)]
                if sd > 0: q = q[::-1]
                quad(m, [(U(a), b, MID + sd * fn(a, b)) for a, b in q], [(U(a) / TM, b * 1.15 / TM) for a, b in q])
def wallbox(m, u0, u1, v0, v1, y0, y1, **k):
    box(m, ((U(u0) + U(u1)) / 2, (y0 + y1) / 2, (V(v0) + V(v1)) / 2), (abs(U(u1) - U(u0)), y1 - y0, abs(V(v1) - V(v0))), **k)
PORTS = (5.5, 7.5, 9.5, 11.5)

# ════ THE PARTS ════
def sides():
    """the gun deck's and the berth's planked sides, the eight gun ports, the ribs on every square line, the hanging knees"""
    hb = lambda u, y: hbdeck(u) + .1 - .10 * (y - GD)
    shell(HULL, hb, 4, 17, GD, GD + .5, 1); shell(HULL, hb, 4, 17, GD + 1.65, TOP, 3); shell(HULL, hb, 12, 17, GD + .5, GD + 1.65, 1)
    prev = 4
    for p in PORTS + (12.18,):
        a, b = prev, min(p - .18, 12)
        for sd in (1, -1):
            box(HULL, ((U(a) + U(b)) / 2, GD + 1.075, MID + sd * (3.5 * C + .05)), (U(b) - U(a), 1.15, .1))
        prev = p + .18
    for p in PORTS:
        for sd in (1, -1):
            for e in (-.18, .18): box(RIB, (U(p + e), GD + 1.07, MID + sd * (3.5 * C - .02)), (.14, 1.3, .3))
            for y in (GD + .47, GD + 1.68): box(RIB, (U(p), y, MID + sd * (3.5 * C - .02)), (1.5, .14, .3))
            box(DARK, (U(p), GD + 1.98, MID + sd * (3.5 * C + .5)), (1.2, .08, 1.0), basis((0, sd * 24)))          # the lid, triced up outside
    for u in [4.04] + list(range(5, 18)):
        for sd in (1, -1):
            w = hbdeck(min(u, 17)) - .02
            beam(RIB, (U(u), GD, MID + sd * w), (U(u), TOP, MID + sd * (w - .3)), .34, .3)
            y = w - .3; pts = [(0, 1.5), (.1, 1.0), (.38, .55), (.85, .24), (1.5, .1)]
            for a, b in zip(pts, pts[1:]): beam(RIB, (U(u), TOP - .4 - a[1], MID + sd * (y - a[0])), (U(u), TOP - .4 - b[1], MID + sd * (y - b[0])), .26, .26)
        # the stringer the ribs stand on, a dark waterway along the deck's edge
    shell(DARK, lambda u, y: hbdeck(u) - .1, 4, 17, GD, GD + .16, 1)
    # the stem: the two sides meet the bow bulkhead
    box(HULL, (U(17), (GD + TOP) / 2, MID), (.2, TOP - GD, 2 * hbdeck(17) + .3))
def overhead():
    """the underside of the main deck: planks, a beam on every square line, carlings between, the grating over the hatch"""
    def lid(u0, u1, v0, v1): wallbox(DECK2, u0, u1, v0, v1, TOP, TOP + .1)
    lid(4, 5, 2, 7); lid(5, 8.2, 0, 7); lid(8.2, 12, 0, 2.5); lid(8.2, 12, 4.5, 7); lid(12, 17.2, 0, 7)
    for u in range(5, 18):
        w = hbdeck(u) - .2; beam(BEAM, (U(u), TOP - .26, MID - w), (U(u), TOP - .26, MID + w), .42, .42)
        if u < 17:
            for v in (1.5, 5.5):
                if abs(V(v) - MID) < hbdeck(u + .5) - 1: box(RIB, (U(u + .5), TOP - .16, V(v)), (3.1, .2, .2))
    for i in range(18): box(RIB, (U(8.7) + i * .74, TOP + .02, MID), (.1, .08, 7))
    for i in range(10): box(RIB, (U(10.4), TOP + .03, MID - 3.4 + i * .75), (13, .08, .1))
    # THE COMPANION's hood: the landing's box up through the deck
    for u in (4.02, 4.98): wallbox(PANEL, u - .02, u + .02, 0, 1.2, TOP - .1, TOP + 1.6)
    wallbox(PANEL, 4, 5, -.02, .02, GD + 1.75, TOP + 1.6); wallbox(PANEL, 4, 5, 1.18, 1.22, TOP - .1, TOP + 1.6); wallbox(DECK2, 4, 5, 0, 1.2, TOP + 1.6, TOP + 1.7)
def bulkheads():
    """the panelled wall between the great cabin and the guns (its double door stands open), and the berth's plain partition"""
    H = TOP - GD
    for v0, v1 in ((0, 3), (4, 7)): box(PANEL, (U(4), GD + H / 2, V((v0 + v1) / 2)), (.2, H, (v1 - v0) * C))
    box(PANEL, (U(4), GD + 3.0, MID), (.2, 1.0, C))
    for v in (3.02, 3.98): box(GILT, (U(4), GD + 1.3, V(v)), (.36, 2.6, .24))
    box(GILT, (U(4), GD + 2.55, MID), (.36, .22, 3.6))
    for sd in (1, -1): box(PANEL, (U(4) + .8, GD + 1.25, MID + sd * 1.56), (1.5, 2.4, .09), basis((-sd * 8, 0)))
    for v0, v1 in ((0, 3), (4, 7)): box(PANEL, (U(13), GD + H / 2, V((v0 + v1) / 2)), (.16, H, (v1 - v0) * C))
    box(PANEL, (U(13), GD + 3.05, MID), (.16, .9, C))
    for v in (3.02, 3.98): box(RIB, (U(13), GD + 1.3, V(v)), (.3, 2.6, .2))
    box(RIB, (U(13), GD + 2.6, MID), (.3, .2, 3.6))
def cabin():
    """THE GREAT CABIN: panelled sides, gilt cornice, and the bowed wall of leaded glass across the stern with a seat under it"""
    h, hb, N = TOP - GD, 2.5 * C, 15
    for sd in (1, -1):
        box(PANEL, (U(2), GD + h / 2, MID + sd * (hb + .1)), (4 * C, h, .2))
        for u in (1, 2, 3): box(RIB, (U(u), GD + h / 2, MID + sd * hb), (.3, h, .3))
        box(GILT, (U(2), TOP - .18, MID + sd * (hb - .12)), (4 * C, .3, .14)); box(DARK, (U(2), GD + .1, MID + sd * (hb - .06)), (4 * C, .2, .12))
    wallbox(DECK2, 0, 4, 1, 6, TOP, TOP + .1)
    for u in (1, 2, 3): beam(BEAM, (U(u), TOP - .2, MID - hb), (U(u), TOP - .2, MID + hb), .36, .36)
    def Q(i):
        t = i / N * 2 - 1; return (U(0) - 1.7 * (1 - t * t) ** .6 - .02, MID + t * hb)
    sill, head = .75, 3.1
    for i in range(N + 1):
        a = Q(i); big = i % 3 == 0
        box(GILT if big else RIB, (a[0], GD + (sill + head) / 2, a[1]), (.24 if big else .09, head - sill, .24 if big else .09))
        if i == N: break
        b = Q(i + 1); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) + .05
        ax = basis((math.degrees(math.atan2(-dz, dx)), 0))
        bx = lambda mt, y, hh, t: box(mt, (m[0], GD + y, m[1]), (L, hh, t), ax)
        bx(PANEL, sill / 2, sill, .16); bx(PANEL, (head + h) / 2, h - head, .16)
        for y in (1.55, 2.35): bx(RIB, y, .06, .08)
        for y in (sill, head): bx(GILT, y, .2, .14)
        # the seat, the bay's floor, the bay's roof
        for y, mt, f in ((.5, SEAT, 1), (h, DECK2, -1)):
            q = [(a[0], GD + y, a[1]), (b[0], GD + y, b[1]), (U(0), GD + y, b[1]), (U(0), GD + y, a[1])]
            if f < 0: q = q[::-1]
            quad(mt, q, [(t[0] / TM, t[2] / TM) for t in q])
        # the stern under the windows, falling away outside to the water
        q = [(b[0], GD + .1, b[1]), (a[0], GD + .1, a[1]), (a[0] - .5, GD - 2.2, a[1]), (b[0] - .5, GD - 2.2, b[1])]
        quad(HULL, q, [(t[2] / TM, t[1] / TM) for t in q])
    box(PANEL, (U(0), GD + .25, MID), (.1, .5, 2 * hb))
def hold():
    """THE HOLD: the ship's bottom curving up, ribs on every square line, the after bulkhead with the oiled hatch, the beams of the deck above"""
    F = lambda u, y: hbhold(u, y - HOLD)
    top = GD - .2
    shell(HOLDW, F, 6, 17, HOLD, top, 10); shell(HOLDW, lambda u, y: hbhold(u, 0), 6, 9, 0, HOLD, 1)
    for u in range(6, 18):
        for sd in (1, -1):
            prev = None
            for i in range(8):
                y = (0 if u <= 9 and i == 0 else HOLD + (top - HOLD) * max(0, i - 1) / 6); p = (U(u) + (.2 if u == 6 else 0), y, MID + sd * (F(u, y) - .12))
                if prev: beam(HOLDR, prev, p, .4, .34)
                prev = p
    box(HOLDW, (U(6) + .06, top / 2, MID), (.12, top, 7 * C))
    box(HOLDW, (U(17), (HOLD + top) / 2, MID), (.12, top - HOLD, 4.6 * C))
    box(HOLDR, (U(9) - .1, HOLD - .02, MID), (.24, .14, 5 * C)); box(HOLDW, (U(9) - .04, HOLD / 2, MID), (.08, HOLD, 5 * C))
    for u in range(7, 17):
        w = 3.35 * C if u < 15 else hbhold(u, 4.6) - .2
        for a, b in (((-w, -1.5 * C), (1.5 * C, w)) if u in (10, 11) else ((-w, w),)): beam(HOLDR, (U(u), GD - .42, MID + a), (U(u), GD - .42, MID + b), .4, .4)
    beam(HOLDR, (U(12.2), HOLD + .1, MID), (U(17), HOLD + .1, MID), .5, .2)       # the keelson
    # the frame of the hatch below the waterline
    for sd in (1, -1): box(IRON, (U(6) + .2, 1.35, MID + sd * 1.35), (.3, 2.7, .3))
    box(IRON, (U(6) + .2, 2.7, MID), (.3, .3, 3.0))
def hatchway():
    """the open hatch on the gun deck: its coaming on the square lines, the posts, the ropes; the stair's rope rails; the ladder up to the deck"""
    for a, b in (((9, 2), (12, 2)), ((9, 5), (12, 5)), ((12, 2), (12, 5)), ((9, 2), (9, 4))): beam(BEAM, (U(a[0]), GD + .1, V(a[1])), (U(b[0]), GD + .1, V(b[1])), .24, .3)
    posts = [(9, 2), (10, 2), (11, 2), (12, 2), (12, 3), (12, 4), (12, 5), (11, 5), (10, 5), (9, 5), None, (9, 2), (9, 3), (9, 4)]
    for p in posts:
        if p: cyl(RIB, U(p[0]), GD, V(p[1]), .075, 1.15, 6)
    for a, b in zip(posts, posts[1:]):
        if a and b:
            for y in (1.05, .6): rope((U(a[0]), GD + y, V(a[1])), (U(b[0]), GD + y, V(b[1])), .13)
    for v in (4.05, 4.95):
        beam(RIB, (U(12), HOLD - .05, V(v)), (U(9), GD - .1, V(v)), .14, .42)
        rope((U(12), HOLD + 1, V(v)), (U(9), GD + 1.0, V(v)), .1); cyl(RIB, U(12) - .1, HOLD, V(v), .075, 1.15, 6)
    # the companion: the ladder's strings and man-ropes, the landing's post
    for u in (4.1, 4.95):
        beam(RIB, (U(u), GD - .05, V(2)), (U(u), GD + 1.7, V(1)), .14, .4); rope((U(u), GD + 1, V(2)), (U(u), GD + 2.8, V(1)), .08)
        cyl(RIB, U(u), GD, V(2), .07, 1.15, 6)
    cyl(RIB, U(4.97), GD, V(1), .1, 2.9, 6); rope((U(4.97), GD + 2.8, V(1)), (U(4.97), GD + 2.8, V(0.05)), .06); wallbox(PANEL, 4.95, 5, .02, 1, GD, GD + 1.75)
def mast():
    """the main mast, from the bilge up through both decks, iron hoops round it"""
    cyl(MAST, U(7.5), 0, V(3.5), .52, TOP + .1, 14)
    for y in (.5, 2.4, 4.6, GD + .1, GD + 1.6, GD + 2.7): cyl(IRON, U(7.5), y, V(3.5), .56, .12, 14)
    box(BEAM, (U(7.5), GD + .06, V(3.5)), (1.7, .16, 1.7)); 
def hammock():
    """one slung hammock, 3.2 m between its ropes, its canvas sagging (its own prop: hung with `y` = its lowest point)"""
    L, nx, ny = 3.2, 10, 6
    def pt(i, j):
        s, t = i / nx * 2 - 1, j / ny * 2 - 1; wd = .42 * (1 - .55 * abs(s) ** 3)
        return (s * L / 2 * .78, -.62 * (1 - s * s) + .22 * t * t * (1 - s * s), t * wd)
    for i in range(nx):
        for j in range(ny):
            q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)]; quad(CLOTH, q, [(i / 3, j / 6), (i / 3, (j + 1) / 6), ((i + 1) / 3, (j + 1) / 6), ((i + 1) / 3, j / 6)])
    for e in (-1, 1):
        for t in (-.19, 0, .19): tube(ROPE, [(e * L / 2 * .78, 0, t), (e * L / 2 * .9, .12, t / 2), (e * L / 2, .28, 0)], .018, 4)

def lashing():
    """the ropes over a deck cargo: a square's block of crates (3.5 m each way) tied down both ways to ringbolts in the deck"""
    h, e = 3.5, 1.77
    for along in (0, 1):
        for o in (-.95, 0, .95):
            j = o * .06
            q = [(-e - .16, .02, o + j), (-e, .5, o), (-e, h - .04, o), (-e + .08, h + .03, o), (0, h + .035, o - j), (e - .08, h + .03, o), (e, h - .04, o), (e, .5, o), (e + .16, .02, o + j)]
            tube(ROPE, [(a, b, c) if along == 0 else (c, b + (.05 if b > h else 0), a) for a, b, c in q], .04, 5)
            for sd in (-1, 1):
                c = (sd * (e + .16), 0, o + j); c = c if along == 0 else (c[2], 0, c[0]); cyl(IRON, c[0], 0, c[2], .09, .06, 8)
    for y in (1.2, 2.4): tube(ROPE, [(-e, y, -e), (e, y, -e), (e, y, e), (-e, y, e), (-e, y, -e)], .035, 5)

PARTS = [('sides', sides), ('overhead', overhead), ('bulkheads', bulkheads), ('cabin', cabin), ('hold', hold), ('hatchway', hatchway), ('mast', mast), ('hammock', hammock), ('lashing', lashing)]

def write(path, part):
    buf = bytearray(); views, acc, prims, mats, imgs, texs = [], [], [], [], [], []
    def view(b, target=None):
        while len(buf) % 4: buf.append(0)
        v = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b)}
        if target: v['target'] = target
        buf.extend(b); views.append(v); return len(views) - 1
    lo, hi = [1e9] * 3, [-1e9] * 3
    for (tex, tint, glow), (vs, ns, uv, ix) in part.items():
        if tex not in imgs:
            texs.append({'sampler': 0, 'source': len(imgs)}); imgs.append(tex)
        t = imgs.index(tex); lin = list(tint)
        m = {'name': tex, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': t}, 'baseColorFactor': lin + [1], 'metallicFactor': 0, 'roughnessFactor': 1}}
        if glow: m['emissiveTexture'] = {'index': t}; m['emissiveFactor'] = [round(c * glow, 4) for c in lin]
        mats.append(m)
        l, h = [min(p[i] for p in vs) for i in range(3)], [max(p[i] for p in vs) for i in range(3)]
        lo, hi = [min(lo[i], l[i]) for i in range(3)], [max(hi[i], h[i]) for i in range(3)]
        f = lambda rows: b''.join(struct.pack('<%df' % len(r), *r) for r in rows)
        a0 = len(acc)
        acc.append({'bufferView': view(f(vs), 34962), 'componentType': 5126, 'count': len(vs), 'type': 'VEC3', 'min': l, 'max': h})
        acc.append({'bufferView': view(f(ns), 34962), 'componentType': 5126, 'count': len(ns), 'type': 'VEC3'})
        acc.append({'bufferView': view(f(uv), 34962), 'componentType': 5126, 'count': len(uv), 'type': 'VEC2'})
        big = len(vs) > 65535
        acc.append({'bufferView': view(struct.pack('<%d%s' % (len(ix), 'I' if big else 'H'), *ix), 34963), 'componentType': 5125 if big else 5123, 'count': len(ix), 'type': 'SCALAR'})
        prims.append({'attributes': {'POSITION': a0, 'NORMAL': a0 + 1, 'TEXCOORD_0': a0 + 2}, 'indices': a0 + 3, 'material': len(mats) - 1})
    images = [{'bufferView': view(open(os.path.join(TEX, n + '.png'), 'rb').read()), 'mimeType': 'image/png', 'name': n} for n in imgs]
    while len(buf) % 4: buf.append(0)
    g = {'asset': {'version': '2.0', 'generator': 'bake-dutchman-kit.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': os.path.basename(path)[:-4]}],
         'meshes': [{'primitives': prims}], 'materials': mats, 'textures': texs, 'images': images, 'samplers': [{'magFilter': 9728, 'minFilter': 9986, 'wrapS': 10497, 'wrapT': 10497}],
         'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as fh: fh.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
    return lo, hi, sum(len(p[3]) // 3 for p in part.values()), len(prims)

os.makedirs(OUT, exist_ok=True); info = {}
for name, fn in PARTS:
    P = {}; fn(); lo, hi, tris, n = write(os.path.join(OUT, 'dut_%s.glb' % name), P)
    r = lambda v: round(v, 4)
    info['dut_' + name] = {'h': r(hi[1] - lo[1]), 'w': r(hi[0] - lo[0]), 'd': r(hi[2] - lo[2]), 'x': r((lo[0] + hi[0]) / 2), 'y': r(lo[1]), 'z': r((lo[2] + hi[2]) / 2), 'tris': tris, 'parts': n}
    print('dut_' + name, info['dut_' + name], os.path.getsize(os.path.join(OUT, 'dut_%s.glb' % name)) // 1024, 'KB')
json.dump(info, open(os.path.join(OUT, 'kit.json'), 'w'), indent=1)
