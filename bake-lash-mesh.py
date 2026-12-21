#!/usr/bin/env python3
"""bake-lash-mesh.py - THE REAL LASHES (repo-only tooling, 2026-12-21): the creator's "Mesh lashes 1-5" as real hairs.

mondo (12-21, about the game face): "there ARE separate eyelash models in the character creator". There are: Mindfront's
MakeHuman mesh lashes (asset pack eyelashes01, CC0), ~900-1,650 modelled hairs a style. bake-mpfb.py / bake-lashes.py only
drew them FLAT on the skin sheet, where an eye is ~55 texels wide. This tool writes the hairs themselves as one small table,
and three-renderer.js THE REAL LASHES stands them on the lids of a rig whose face fills the screen (the creator's stage, the
portraits); a small rig keeps the drawn ones.

Every hair of the pack is the same shape: three-cornered rings at its root, middle and tip. The table keeps those three
points, written in the frame of the lid's own front edge (MakeHuman's hm08 rim loop, 26 vertices an eye): how far round the
loop the hair stands, then (along the rim, away from the eyeball, across) in metres. So a lash follows the face sliders, a
sculpted face and the blink.

  curl -LO https://files2.makehumancommunity.org/asset_packs/eyelashes01/eyelashes01_cc0.zip   (unzip into its own folder)
  git clone --depth 1 https://github.com/makehumancommunity/mpfb2 <mpfb2>
  python3 -I bake-lash-mesh.py <eyelashes01 folder> <mpfb2>/src/mpfb/data/3dobjs/base.obj charactercreation/mpfb/looks/lash_mesh.json

Notes: docs/notes/character-creator.md "THE REAL LASHES".
"""
import json, os, sys

import numpy as np

# hm08's upper + lower lid, front edge, the character's right eye: outer corner -> over the top -> inner corner -> back below
RIM = [4854, 4853, 4852, 4851, 4850, 4849, 4848, 4847, 4865, 4866, 4867, 4872, 4868, 4869, 4870, 4871, 4864, 4863, 4862, 4861, 4860, 4859, 4858, 4857, 4856, 4855]


def read_obj(path):
    v, f, g, groups = [], [], '', []
    for line in open(path, encoding='utf-8', errors='replace'):
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            v.append([float(x) for x in p[1:4]])
        elif p[0] == 'g':
            g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            f.append([int(a.split('/')[0]) - 1 for a in p[1:]])
            groups.append(g)
    return np.array(v), f, groups


def frames(loop, centre):
    """a frame a rim vertex: along the rim (T), away from the eyeball (R), across (B)."""
    t = np.roll(loop, -1, 0) - np.roll(loop, 1, 0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    r = loop - centre
    r -= (r * t).sum(1, keepdims=True) * t
    r /= np.linalg.norm(r, axis=1, keepdims=True)
    return t, r, np.cross(t, r)


def main():
    pack, base, out = sys.argv[1:4]
    bv, bf, bg = read_obj(base)
    bv = bv / 10.0   # hm08 is in decimetres
    mirror = lambda i: int(np.argmin(np.linalg.norm(bv[:13380] - bv[i] * [-1, 1, 1], axis=1)))
    eyes = []
    for side in ('r', 'l'):
        rim = RIM if side == 'r' else [mirror(i) for i in RIM]
        ball = sorted({i for f, g in zip(bf, bg) if g == 'helper-%s-eye' % side for i in f})
        c = (bv[ball].min(0) + bv[ball].max(0)) / 2
        r = float((bv[ball].max(0) - bv[ball].min(0))[0] / 2)
        eyes.append({'rim': rim, 'ball': ball, 'c': c, 'r': r, 'f': frames(bv[rim], c), 'p': bv[rim]})
    doc = {'note': "THE REAL LASHES: Mindfront's MakeHuman mesh lashes (eyelashes01 pack, CC0); bake-lash-mesh.py", 'unit': 1e-5,
           'eyes': [{'rim': e['rim'], 'ball': e['ball'], 'r': round(e['r'], 6)} for e in eyes], 'styles': {}}
    for d in sorted(os.listdir(os.path.join(pack, 'eyelashes'))):
        obj = [f for f in os.listdir(os.path.join(pack, 'eyelashes', d)) if f.endswith('.obj')][0]
        v, f, _g = read_obj(os.path.join(pack, 'eyelashes', d, obj))
        v = v / 10.0
        # a hair's first six faces run root -> tip over nine vertices in a row; the root's inner ring is written at the file's end
        n = len([q for q in f if len(q) == 4]) // 9
        rows = []
        for h in range(n):
            q = v[h * 9:h * 9 + 9]
            root, mid, tip = q[0:3].mean(0), q[3:6].mean(0), q[6:9].mean(0)
            assert np.linalg.norm(root - mid) < 0.012 and np.linalg.norm(mid - tip) < 0.012, (d, h)
            k = 0 if root[0] < 0 else 1
            e = eyes[k]
            best = None
            m = len(e['rim'])
            for i in range(m):
                a, b = e['p'][i], e['p'][(i + 1) % m]
                t = float(np.clip(np.dot(root - a, b - a) / np.dot(b - a, b - a), 0, 1))
                dist = float(np.linalg.norm(root - a - t * (b - a)))
                if best is None or dist < best[0]:
                    best = (dist, i, t)
            _d, i, t = best
            j = (i + 1) % m
            o = e['p'][i] * (1 - t) + e['p'][j] * t
            ax = [e['f'][x][i] * (1 - t) + e['f'][x][j] * t for x in range(3)]
            ax[0] /= np.linalg.norm(ax[0])
            ax[1] = ax[1] - ax[1].dot(ax[0]) * ax[0]
            ax[1] /= np.linalg.norm(ax[1])
            ax[2] = np.cross(ax[0], ax[1])
            loc = [int(round(float((p - o).dot(x)) / 1e-5)) for p in (root, mid, tip) for x in ax]
            rows.append((k, i, int(round(t * 100)), loc))
        doc['styles'][d] = {'n': n, 'at': [x for r in rows for x in (r[0] * 100 + r[1], r[2])], 'p': [x for r in rows for x in r[3]]}
        p = np.array(doc['styles'][d]['p']).reshape(-1, 3, 3)
        print(d, n, 'hairs; root off the rim (mm)', np.abs(p[:, 0]).max(0) / 100, 'tips (mm) min', p[:, 2].min(0) / 100, 'max', p[:, 2].max(0) / 100)
    json.dump(doc, open(out, 'w'), separators=(',', ':'))
    print(out, os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    main()
