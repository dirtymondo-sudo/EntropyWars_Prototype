#!/usr/bin/env python3
"""bake-cove-kit.py (2026-12-24): THE FROZEN SEA + PIRATES' COVE, the big shapes made to the squares (mondo's OK on the plan + mock-ups: "Build all of it",
/mnt/project-files/frozen-sea-pirates-cove/). Plain Python + numpy, no Blender:

    python3 -I bake-cove-kit.py <sheets dir> <raw Meshy dir> <out dir>

<sheets dir> = the game's own sheets off R2, never repainted (urban/WoodFlooring1a -> planks1a.png, 1b -> planks1b, WoodCladding2a -> clad2a, WoodGeneric1a ->
gen1a, WoodGeneric2a -> gen2a, WoodBeams2a -> beams2a; parchment, leather, rocks_2, ice_1). <raw Meshy dir> = berg_a.glb + berg_b.glb as Meshy made them.
Writes  galleon_stern / galleon_bow : the broken galleon (stern half = a hall of 5 x 11 squares under her decks; bow half lying in the lagoon)
        cove_cave                   : the rock over the 8 x 6 square cave
        ice_berg_west / _east       : the two halves of the Great Berg, the Meshy bergs sized to their squares, with the look-out shelf and the Kraken's hall cut out
        frozen_kraken               : the game's Kraken as it froze (no bones)
        ice_pane                    : the clear ice the Kraken stands in
+ kit.json: each piece's box, and `cover` = the squares the bergs and the bow fill (bake-beach.js makes exactly those squares solid ground, to the ice's own height).
Every curve stands inside whole 3.5 m squares or outside the ones a fight uses. A change here: rerun, `node sync-zip.js --put`, `node find-unoptimized.js --fix
--keys ...`, copy kit.json to docs/areas/beach/cove-kit.json, `node bake-beach.js`. Notes: docs/notes/areas-complexes.md "THE FROZEN SEA + PIRATES' COVE, REBUILT"."""
import io, json, math, os, random, struct, sys
import numpy as np
from PIL import Image

TEX, RAW, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
C, TM = 3.5, 1.75
random.seed(7)

# ── materials: (sheet, colour factor 0..1, glow, alpha) ──
def M(tex, tint, glow=0):
    k = max(1.0, *tint)
    return (tex, tuple(round(t / k, 3) for t in tint), glow)
DECK, HULL, RIB, BEAM = M('planks1a', (1, .74, .52)), M('clad2a', (1, .74, .57)), M('gen2a', (.8, .56, .38)), M('gen2a', (1, .74, .53))
PANEL, DARK, MAST = M('beams2a', (1, .63, .43)), M('gen2a', (.4, .3, .24)), M('gen1a', (1, .67, .44))
ROPE, SAIL, GILT, LIT = M('parchment', (.55, .42, .28)), M('parchment', (.021, .019, .019)), M('parchment', (.85, .55, .18)), M('parchment', (1, .74, .34), .4)
ROCK, ROCKIN, SEAICE = M('rocks_2', (1, .92, .78)), M('rocks_2', (.8, .72, .6)), M('ice_1', (.62, .86, 1))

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
        if tex == 'ice_1': m['alphaMode'] = 'BLEND'; m['pbrMetallicRoughness']['baseColorFactor'][3] = .5       # the clear ice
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
    g = {'asset': {'version': '2.0', 'generator': 'bake-cove-kit.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': os.path.basename(path)[:-4]}],
         'meshes': [{'primitives': prims}], 'materials': mats, 'textures': texs, 'images': images, 'samplers': [{'magFilter': 9728, 'minFilter': 9986, 'wrapS': 10497, 'wrapT': 10497}],
         'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as fh: fh.write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
    return lo, hi, sum(len(p[3]) // 3 for p in part.values()), len(prims)


# ════ THE GALLEON ════ (x across, z from her stern (north) to the broken end, y 0 = the sand she stands on)
def bulge(y): return .70 + .30 * math.sin(min(1.9, .35 + y / 9 * 1.5)) if y <= 9 else .985 - (y - 9) * .028
def hull(half, top, z0, z1, n, brk, y0=0.0):
    """both sides: planking on its ribs, two wales; `brk` = the end at z1 is torn open (planks end unevenly, the ribs stand out past them)"""
    rnd = random.Random(3); dy = 1.0; W = lambda z, y: half(z) * bulge(y)
    for sd in (1, -1):
        for i in range(n):
            za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
            T = max(top(za), top(zb)); j = 0
            while y0 + j * dy < T - .01:
                ya, yb = y0 + j * dy, min(y0 + (j + 1) * dy, T); e = zb
                if brk and i >= n - 4:
                    r = ((j * 7 + 3) % 11) / 10 * 4 - (i - (n - 4)); r += .35 * ((j * 5) % 3)
                    if r <= 0: j += 1; continue
                    e = za + (zb - za) * min(1, r)
                q = [(sd * W(za, ya), ya, za), (sd * W(e, ya), ya, e), (sd * W(e, yb), yb, e), (sd * W(za, yb), yb, za)]
                if sd > 0: q = q[::-1]
                quad(HULL, q, [(p[2] / TM, p[1] * 1.1 / TM) for p in q]); j += 1
        for i in range(0, n + 1, 2):
            z = z0 + (z1 - z0) * i / n; T = top(z) + (1.6 if brk and i > n - 5 else .1); pts = []; y = y0
            if brk and i > n - 3: T -= 2.2 * ((i + (sd > 0)) % 2)
            while y < T: pts.append((sd * (W(z, y) - .16), y, z)); y += 1.5
            pts.append((sd * (W(z, T) - .16), T, z))
            for a, b in zip(pts, pts[1:]): beam(RIB, a, b, .5, .42)
        for y in (4.2, 8.6):
            pts = [(sd * (W(z0 + (z1 - z0) * i / n, y) + .1), y, z0 + (z1 - z0) * i / n) for i in range(n + 1 - (2 if brk else 0))]
            for a, b in zip(pts, pts[1:]): beam(DARK, a, b, .4, .45)
        # the rail on her sheer
        for i in range(n - (4 if brk else 0)):
            za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
            if abs(top(za) - top(zb)) < 1: beam(DARK, (sd * (W(za, top(za)) - .05), top(za) + .05, za), (sd * (W(zb, top(zb)) - .05), top(zb) + .05, zb), .6, .3)
def plank(y, z0, z1, w, m=DECK, t=.3):
    """a deck between two z lines: planks in runs a square long, so its end can be torn"""
    n = max(1, round((z1 - z0) / C))
    for i in range(n):
        a, b = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
        box(m, (0, y - t / 2, (a + b) / 2), (w(( a + b) / 2) * 2 if callable(w) else 2 * w, t, b - a))
def sail(x, y, z, w, h, seed, belly=1.5):
    rnd = random.Random(seed); nx, ny = 10, 7
    foot = [rnd.random() * h * .32 for _ in range(nx + 1)]
    def pt(i, j):
        s, t = i / nx * 2 - 1, j / ny; yy = y - t * (h - foot[i]); return (x + s * w / 2 * (1 - .06 * t), yy, z + belly * math.sin(math.pi * min(1, t * .9 + .05)) * (1 - .55 * s * s))
    for i in range(nx):
        for j in range(ny):
            if rnd.random() < (.02 + .16 * (j / ny) ** 2): continue
            q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)]; quad(SAIL, q, [(p[0] / 3, p[1] / 3) for p in q])
def mast(x, z, y0, h, yards, seed, lean=0, spread=9.6):
    top = (x + lean, y0 + h, z); at = lambda f: tuple((x, y0, z)[k] + (top[k] - (x, y0, z)[k]) * f for k in range(3))
    tube(MAST, [(x, y0, z), at(.5), top], [.62, .5, .28], 10)
    for f in (.12, .3, .48): p = at(f); cyl(DARK, p[0], p[1], p[2], .64 - f * .3, .22, 10)
    for k, (f, w, sh) in enumerate(yards):
        p = at(f); tilt = (.5 if (seed + k) % 2 else -.35)
        beam(MAST, (p[0] - w / 2, p[1] - tilt, p[2] + .55), (p[0] + w / 2, p[1] + tilt, p[2] + .55), .32, .32)
        if sh: sail(p[0], p[1] - .2, p[2] + .75, w * .9, sh, seed * 7 + k)
    p = at(.62); tube(PANEL, [(p[0], p[1], p[2]), (p[0], p[1] + .7, p[2]), (p[0], p[1] + 1.1, p[2])], [.7, 1.15, 1.2], 10)       # the top (the look-out basket)
    for sd in (1, -1):                                                                                                         # the shrouds
        a = at(.6); base = [(x + sd * spread, y0 + (1.2 if spread > 8 else 7.6), z + dz) for dz in (-1.8, 0, 1.8)]
        for b in base: tube(ROPE, [a, b], .05, 4)
        for f in (.25, .45, .65, .85): tube(ROPE, [tuple(a[k] + (base[0][k] - a[k]) * f for k in range(3)), tuple(a[k] + (base[2][k] - a[k]) * f for k in range(3))], .035, 4)

STERN = {'top': lambda z: 17 if z < 4.5 * C else 13 if z < 7 * C else 9.6 if z < 10.9 * C else 8.8, 'half': lambda z: 11.7 - 1.5 * max(0, 1 - z / 12) ** 1.4}
def galleon_stern():
    half, top, L = STERN['half'], STERN['top'], 44.4
    hull(half, top, 0, L, 26, True)
    w = lambda y: (lambda z: half(z) * bulge(y) - .15)
    plank(7.6, 0, 9 * C, w(7.6)); plank(11.6, 0, 7 * C, w(11.6)); plank(15.6, 0, 4.5 * C, w(15.6))
    # the torn end of the main deck: boards of uneven length past the last whole beam
    for i in range(24):
        x = -10.6 + i * .92; l = .6 + ((i * 7) % 11) / 10 * 5.2; box(DECK, (x, 7.45, 9 * C + l / 2), (.86, .26, l))
    # the hall's ceiling: a beam on every square line, knees at the sides, two carlings
    for u in range(1, 11):
        z = u * C; ww = half(z) * bulge(6.9) - .2; beam(BEAM, (-ww, 6.98, z), (ww, 6.98, z), .5, .55)
        for sd in (1, -1): beam(RIB, (sd * (ww - .1), 4.9, z), (sd * (ww - 2.2), 6.9, z), .4, .4)
    for x in (-3.5, 3.5): beam(BEAM, (x, 6.6, .4), (x, 6.6, 9 * C), .34, .4)
    for u in (3, 6):                                                                                                           # posts of the hall stand on square corners, thin
        for x in (-1.75, 1.75): cyl(MAST, x, 0, u * C, .16, 6.7, 8)
    # the castle fronts over the decks: panelled, five lit windows each, a rail over
    for y, z, wd in ((7.6, 7 * C, 11.2), (11.6, 4.5 * C, 10.6)):
        box(PANEL, (0, y + 2, z), (2 * wd * .98, 4, .25))
        for i in range(5):
            x = (i - 2) * 3.9; box(DARK, (x, y + 2.1, z + .1), (2.3, 2.2, .3)); box(LIT, (x, y + 2.1, z + .2), (1.8, 1.7, .2))
            for dx in (0,): box(DARK, (x, y + 2.1, z + .32), (.1, 1.7, .06)); 
            box(DARK, (x, y + 2.1, z + .32), (1.8, .1, .06))
        beam(GILT, (-wd, y + 3.7, z + .18), (wd, y + 3.7, z + .18), .16, .28)
        for i in range(17): box(RIB, (-wd + .6 + i * (2 * wd - 1.2) / 16, y + 4.55, z + .1), (.16, 1.0, .16))
        beam(DARK, (-wd, y + 5.1, z + .1), (wd, y + 5.1, z + .1), .34, .2)
    # the stern: a flat transom with two rows of windows, a carved arch, three lanterns
    for j in range(17):
        ya, yb = j, j + 1; a, b = half(0) * bulge(ya), half(0) * bulge(yb)
        q = [(a, ya, 0), (-a, ya, 0), (-b, yb, 0), (b, yb, 0)]; quad(PANEL if j > 6 else HULL, q, [(p[0] / TM, p[1] / TM) for p in q])
    for y in (9.6, 13.5):
        for i in range(5): box(DARK, ((i - 2) * 3.4, y, -.1), (2.2, 2.2, .3)); box(LIT, ((i - 2) * 3.4, y, -.22), (1.7, 1.7, .2))
    for y in (7.7, 11.6, 15.5): beam(GILT, (-9.6, y, -.2), (9.6, y, -.2), .3, .35)
    for x in (-6, 0, 6): box(DARK, (x, 18.4, -.3), (.3, 1.6, .3)); box(LIT, (x, 19.6, -.3), (.8, 1.0, .8)); box(DARK, (x, 20.25, -.3), (1.0, .25, 1.0))
    # the bulkhead at the back of the hall: panelled, a round-headed door that is nailed up
    box(PANEL, (0, 3.6, .5), (2 * 9.2, 7.2, .2)); box(DARK, (0, 1.6, .66), (2.6, 3.2, .2)); 
    for y, r in ((1.2, 14), (2.1, -11)): 
        a = math.radians(r); beam(RIB, (-1.7 * math.cos(a), y - 1.7 * math.sin(a), .85), (1.7 * math.cos(a), y + 1.7 * math.sin(a), .85), .12, .34)
    mast(0, 8.5 * C, 0, 36, ((.42, 18, 9), (.66, 13, 8)), 2); mast(0, 2.6 * C, 15.6, 21, ((.5, 13, 8),), 5, .6)
    for sd in (1, -1):                                                                                                         # guns run out through the main deck's side
        for u in (7.8, 9): z = u * C - 1; x = half(z) * bulge(8.6); tube(DARK, [(sd * (x - .4), 8.3, z), (sd * (x + 1.3), 8.25, z)], [.3, .2], 8)
BOWT = (.09, .15)
def galleon_bow():
    """the bow half lying in the lagoon, her stem to the north, nose up and heeled over; y 0 = the water"""
    L = 31.0; half = lambda z: max(.12, 8.2 * math.sqrt(max(0, 1 - (max(0, z - 6) / (L - 6)) ** 2.3))); top = lambda z: 9 + z * .11
    hull(half, top, 0, L, 22, False)
    for i in range(16):
        x = -7.4 + i * .98; l = ((i * 7) % 11) / 10 * 3.6; box(DECK, (x, 7.4, 2.4 + 8 - l / 2), (.92, .26, 16 + l))
    for i in range(6): z = 2 + i * 3.4; ww = half(z) * bulge(7) - .3; beam(BEAM, (-ww, 7.05, z), (ww, 7.05, z), .45, .5)
    for i in range(12):                                                                                                        # her fo'c'sle deck, up at the stem
        z = 19.5 + i * .9; ww = half(z) * .97; box(DECK, (0, 10.6, z), (2 * ww, .25, .9))
    box(PANEL, (0, 9, 19), (2 * half(19) * .97, 3.2, .25)); box(DARK, (-2, 8.7, 18.85), (1.7, 2.6, .2))
    tube(MAST, [(0, 10.8, L - 4), (0, 16.5, L + 5), (0, 21, L + 12)], [.55, .42, .22], 9)                                      # the bowsprit
    mast(0, 11, 0, 20, ((.8, 13, 0),), 4, 1.2, 6.6)
    beam(DARK, (0, -1, L - .4), (0, 13.4, L + .2), .6, .8)
    # turn her: the stem to the north, then pitch and heel about her middle
    cp, sp, cr, sr = math.cos(BOWT[0]), math.sin(BOWT[0]), math.cos(BOWT[1]), math.sin(BOWT[1])
    def T(p, n):
        x, y, z = -p[0], p[1], -(p[2] - (L / 2 if not n else 0))
        y, z = y * cp - z * sp, y * sp + z * cp                                          # nose (−z) up
        x, y = x * cr - y * sr, x * sr + y * cr
        return (x, y - (0 if n else 3.0), z)
    for b in P.values(): b[0][:] = [T(p, 0) for p in b[0]]; b[1][:] = [T(p, 1) for p in b[1]]

# ════ THE CAVE ════ (0, 0 = the middle of its 8 x 6 squares; the mouth on the west, four squares wide)
def cove_cave():
    HX, HZ, N = 4 * C, 3 * C, 72; rnd = random.Random(11)
    jag = [[rnd.random() for _ in range(9)] for _ in range(N)]
    def R(t): c, s = abs(math.cos(t)), abs(math.sin(t)); return min(HX / c if c > 1e-6 else 1e9, HZ / s if s > 1e-6 else 1e9)
    AL = [0.0]
    for i in range(N): a, b = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N; AL.append(AL[-1] + math.hypot(R(a) * math.cos(a) - R(b) * math.cos(b), R(a) * math.sin(a) - R(b) * math.sin(b)))
    arc = lambda i: AL[i] / AL[N] * round(AL[N] / 4)
    LV = [(-.4, .3, 1), (1.6, .8, 1), (3.3, .7, 1), (4.7, -.5, 1), (5.9, -2.2, 1), (6.7, 0, .6), (7.3, 0, .3), (7.1, 0, 0)]
    def mouth(t): x = -abs(R(t) * math.cos(t)); return math.cos(t) < 0 and abs(R(t) * math.sin(t)) < 2 * C + .1 and abs(-HX - x) < .1
    def ring(k, i):
        y, o, f = LV[k]; t = 2 * math.pi * i / N; j = jag[i % N][k]; r = (R(t) + o) * f + (j * 1.0 if k < 4 else (j - .5) * 1.4 if k < 6 else 0)
        return (r * math.cos(t), y + (jag[(i * 5) % N][k] - .5) * (.7 if 0 < k < 7 else 0), r * math.sin(t))
    for k in range(len(LV) - 1):
        for i in range(N):
            tm = 2 * math.pi * (i + .5) / N
            if mouth(tm) and k < 4: continue
            q = [ring(k, i), ring(k, i + 1), ring(k + 1, i + 1), ring(k + 1, i)]; ua, ub = arc(i), arc(i + 1); uv = [(ua, q[0][1] / 4), (ub, q[1][1] / 4), (ub, q[2][1] / 4), (ua, q[3][1] / 4)]
            quad(ROCKIN, q[::-1], uv[::-1] if k < 4 else [(p[0] / 4, p[2] / 4) for p in q[::-1]])
    # the hill over it, seen from the lagoon and the cliff walk
    LO = [(4.9, 0, 1), (8.5, 1.0, 1), (11.6, .5, 1), (13.6, -2.4, 1), (14.8, 0, .62), (15.4, 0, .3), (15.2, 0, 0)]
    def outer(k, i):
        y, o, f = LO[k]; t = 2 * math.pi * i / N; j = jag[(i + 31) % N][k]; r = (R(t) + o) * f + (j - .4) * (1.2 if 0 < k < 5 else 0)
        return (r * math.cos(t), (y if not mouth(t) or k else 4.6 + 1.3 * jag[i % N][8]) + (jag[(i * 7) % N][k] - .5) * (1.0 if 0 < k < 6 else 0), r * math.sin(t))
    for k in range(len(LO) - 1):
        for i in range(N):
            q = [outer(k, i), outer(k + 1, i), outer(k + 1, i + 1), outer(k, i + 1)]
            ua, ub = arc(i), arc(i + 1); uv = [(ua, q[0][1] / 4), (ua, q[1][1] / 4), (ub, q[2][1] / 4), (ub, q[3][1] / 4)]
            quad(ROCK, q[::-1], uv[::-1] if k < 3 else [(p[0] / 4, p[2] / 4) for p in q[::-1]])
    # the lip between the two, over the mouth
    for i in range(N):
        if not mouth(2 * math.pi * (i + .5) / N): continue
        q = [ring(4, i), ring(4, i + 1), outer(0, i + 1), outer(0, i)]; quad(ROCKIN, q, [(p[2] / 3.5, p[0] / 3.5) for p in q])

def ice_pane():
    """clear ice before and round the Kraken: its face (a little broken) and its two ends; 5 squares wide, 21.4 m high; x 0 = its face, looking west"""
    rnd = random.Random(5); ny, nz = 12, 14; H, W = 21.4, 5 * C; g = [[(-.35 * rnd.random() if 0 < i < nz else 0, H * j / ny, -W / 2 + W * i / nz) for i in range(nz + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nz):
            q = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]; quad(SEAICE, q, [(p[2] / 7, p[1] / 7) for p in q])

# ════ THE GREAT BERG ════ (the Meshy bergs, sized to the squares; room metres about the berg's own corner square)
def glb(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(B, t, a['count'] * k, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], k)
    p = j['meshes'][0]['primitives'][0]; at = p['attributes']; m = j['materials'][p['material']]; im = j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = j['bufferViews'][im['bufferView']]
    return acc(at['POSITION']).astype(float), acc(at['TEXCOORD_0']).astype(float), acc(p['indices']).ravel().astype(int), (im.get('mimeType', 'image/png'), B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
def carve(tris, planes):
    """take a convex room (planes: (axis, sign, at): inside = sign * v[axis] > sign * at) out of a list of triangles (3 x 5: x y z u v), cutting them on its faces"""
    out = []; rest = tris
    for ax, sg, at in planes:
        inn = []
        for t in rest:
            d = [sg * (v[ax] - at) for v in t]
            if min(d) >= 0: inn.append(t); continue
            if max(d) <= 0: out.append(t); continue
            for keep, lst in ((-1, out), (1, inn)):
                poly = []
                for i in range(3):
                    a, b, da, db = t[i], t[(i + 1) % 3], d[i] * keep, d[(i + 1) % 3] * keep
                    if da >= 0: poly.append(a)
                    if (da > 0) != (db > 0) and da != db: f = da / (da - db); poly.append(a + (b - a) * f)
                for i in range(1, len(poly) - 1): lst.append(np.array([poly[0], poly[i], poly[i + 1]]))
        rest = inn
    return out
def berg(src, sx, sy, sz, turn, cuts):
    p, uv, ix, img = glb(src); lo, hi = p.min(0), p.max(0); p = p - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]
    p = np.stack([turn * p[:, 2], p[:, 1], -turn * p[:, 0]], 1); s = p.max(0) - p.min(0); p = p * [sx / s[0], sy / s[1], sz / s[2]]
    v = np.concatenate([p, uv], 1); T = [v[ix[i:i + 3]] for i in range(0, len(ix), 3)]
    for c in cuts: T = carve(T, c)
    return T, img
def heights(T, x0, z0, nx, nz, sub=5):
    """each square: (how much of it the ice covers, the lowest top over it, the highest)"""
    g = np.full((nz * sub, nx * sub), -1.0); st = C / sub
    for t in T:
        a, b, c = t[:, :3]; xs, zs = t[:, 0], t[:, 2]; d = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2])
        if abs(d) < 1e-9: continue
        for j in range(max(0, int((zs.min() - z0) / st - .5)), min(nz * sub, int((zs.max() - z0) / st + 1.5))):
            for i in range(max(0, int((xs.min() - x0) / st - .5)), min(nx * sub, int((xs.max() - x0) / st + 1.5))):
                X, Z = x0 + (i + .5) * st, z0 + (j + .5) * st; u = ((X - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (Z - a[2])) / d; w = ((b[0] - a[0]) * (Z - a[2]) - (X - a[0]) * (b[2] - a[2])) / d
                if u >= -.001 and w >= -.001 and u + w <= 1.001: g[j, i] = max(g[j, i], a[1] + u * (b[1] - a[1]) + w * (c[1] - a[1]))
    r = []
    for z in range(nz):
        for x in range(nx): q = g[z * sub:(z + 1) * sub, x * sub:(x + 1) * sub].ravel(); k = q[q >= 0]; r.append([round(len(k) / len(q), 2), round(float(k.min()), 1) if len(k) else 0, round(float(k.max()), 1) if len(k) else 0])
    return [r[z * nx:(z + 1) * nx] for z in range(nz)]
def write_tex(path, T, img, mat='ice'):
    v = np.concatenate(T); nrm = []
    for t in T: n = np.cross(t[1, :3] - t[0, :3], t[2, :3] - t[0, :3]); n = n / (np.linalg.norm(n) or 1); nrm += [n] * 3
    # one normal a corner, shared where faces meet softly (under 40 degrees), as the source was
    key = {}; nrm = np.array(nrm)
    for i, q in enumerate(np.round(v[:, :3], 2)): key.setdefault(tuple(q), []).append(i)
    sm = nrm.copy()
    for l in key.values():
        for i in l: s = sum((nrm[k] for k in l if nrm[k] @ nrm[i] > .77), np.zeros(3)); sm[i] = s / (np.linalg.norm(s) or 1)
    full = np.round(np.concatenate([v, sm], 1), 4); u, inv = np.unique(full, axis=0, return_inverse=True); inv = inv.ravel()
    parts = [u[:, :3].astype('<f4').tobytes(), u[:, 5:8].astype('<f4').tobytes(), u[:, 3:5].astype('<f4').tobytes(), inv.astype('<u4').tobytes(), img[1]]
    buf = b''; views = []
    for i, b in enumerate(parts): buf += b'\0' * (-len(buf) % 4); views.append(dict({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(b)}, **({'target': 34963 if i == 3 else 34962} if i < 4 else {}))); buf += b
    buf += b'\0' * (-len(buf) % 4)
    g = {'asset': {'version': '2.0', 'generator': 'bake-cove-kit.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0, 'name': os.path.basename(path)[:-4]}], 'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
         'materials': [{'name': mat, 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}], 'textures': [{'source': 0, 'sampler': 0}], 'images': [{'bufferView': 4, 'mimeType': img[0]}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(u), 'type': 'VEC3', 'min': u[:, :3].min(0).tolist(), 'max': u[:, :3].max(0).tolist()}, {'bufferView': 1, 'componentType': 5126, 'count': len(u), 'type': 'VEC3'}, {'bufferView': 2, 'componentType': 5126, 'count': len(u), 'type': 'VEC2'}, {'bufferView': 3, 'componentType': 5125, 'count': len(inv), 'type': 'SCALAR'}],
         'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}
    j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(buf)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(buf), b'BIN\0') + buf)
    return u[:, :3].min(0), u[:, :3].max(0), len(T)

PARTS = [('galleon_stern', galleon_stern), ('galleon_bow', galleon_bow), ('cove_cave', cove_cave), ('ice_pane', ice_pane)]

os.makedirs(OUT, exist_ok=True); info = {}
def note(name, lo, hi, tris):
    r = lambda v: round(float(v), 4)
    info[name] = {'h': r(hi[1] - lo[1]), 'w': r(hi[0] - lo[0]), 'd': r(hi[2] - lo[2]), 'x': r((lo[0] + hi[0]) / 2), 'y': r(lo[1]), 'z': r((lo[2] + hi[2]) / 2), 'tris': tris}
    print(name, info[name], os.path.getsize(os.path.join(OUT, name + '.glb')) // 1024, 'KB')
for name, fn in PARTS:
    P = {}; fn(); lo, hi, tris, n = write(os.path.join(OUT, name + '.glb'), P); note(name, lo, hi, tris)
    if name == 'galleon_bow':                                    # the squares she lies on (5 x 9 round her middle): what of her stands between the sea bed and 2 m
        T = [np.array([list(b[0][b[3][i + k]]) + [0, 0] for k in range(3)]) for b in P.values() for i in range(0, len(b[3]), 3)]
        info[name]['cover'] = heights([t for t in T if t[:, 1].min() < 2.5], -2.5 * C, -4.5 * C, 5, 9)
# the Great Berg: squares (sx, sy) of the Frozen Sea's 72 x 36; x 26 and y 4 are its corner
X = lambda c: (c - 36) * C
Z = lambda r: (r - 18) * C
for name, src, box_, h, turn, cuts in (
        ('ice_berg_west', 'berg_a', (26, 4, 36, 18), 57, 1, [((2, 1, Z(8)), (2, -1, Z(11)), (1, 1, 14.0)), ((2, 1, Z(8)), (2, -1, Z(14)), (0, 1, X(34)))]),
        ('ice_berg_east', 'berg_b', (42, 4, 50, 18), 36, 1, [((2, 1, Z(8)), (2, -1, Z(13)), (0, -1, X(46)), (1, -1, 21.6))])):
    x0, y0, x1, y1 = box_; cx, cz = (X(x0) + X(x1)) / 2, (Z(y0) + Z(y1)) / 2
    T, img = berg(os.path.join(RAW, src + '.glb'), X(x1) - X(x0), h, Z(y1) - Z(y0), turn, [[(a, s, at - (cx if a == 0 else cz if a == 2 else 0)) for a, s, at in c] for c in cuts])
    lo, hi, n = write_tex(os.path.join(OUT, name + '.glb'), T, img); lo, hi = lo + [cx, 0, cz], hi + [cx, 0, cz]; note(name, lo, hi, n)
    info[name]['cover'] = heights(T, X(x0) - cx, Z(y0) - cz, x1 - x0, y1 - y0); info[name]['box'] = box_
# ════ THE FROZEN KRAKEN ════ (the game's own Kraken, no bones: its arms trail down as they froze; the raw file = Assets/characters/races/kraken/male/Meshy_AI_kraken_v2_writhe.glb)
def frozen_kraken(src, path, size):
    b = open(src, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]
    def acc(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; t = np.dtype({5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]); k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
        return np.ndarray((a['count'], k), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', t.itemsize * k), t.itemsize)).astype(float)
    p = j['meshes'][0]['primitives'][0]; at = p['attributes']; P, uv, ix = acc(at['POSITION']), acc(at['TEXCOORD_0']), acc(p['indices']).ravel().astype(int)
    r = np.hypot(P[:, 0], P[:, 2]); a = np.arctan2(P[:, 2], P[:, 0]); o = np.clip(r - .2, 0, None) * np.clip((.95 - P[:, 1]) / .3, 0, 1)      # how far out along an arm (the body and its fins stay)
    k = 1 - .5 * o / np.maximum(r, 1e-6); P = np.stack([P[:, 0] * k + .1 * np.sin(5 * o + 2 * a) * o, P[:, 1] - o * (1.15 + .35 * np.sin(3 * a + 1)), P[:, 2] * k + .1 * np.cos(6 * o + a) * o], 1)
    P -= [0, P[:, 1].min(), 0]; P *= size / P[:, 1].max()
    im = j['images'][j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v = j['bufferViews'][im['bufferView']]
    pic = io.BytesIO(); Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB').save(pic, 'JPEG', quality=92)
    vt = np.concatenate([P, uv], 1); return write_tex(path, [vt[ix[i:i + 3]] for i in range(0, len(ix), 3)], ('image/jpeg', pic.getvalue()), 'kraken')
lo, hi, n = frozen_kraken(os.path.join(RAW, 'kraken_writhe.glb'), os.path.join(OUT, 'frozen_kraken.glb'), 18.5); note('frozen_kraken', lo, hi, n)
json.dump(info, open(os.path.join(OUT, 'kit.json'), 'w'), separators=(',', ':'))
