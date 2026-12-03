#!/usr/bin/env python3
"""bake-halo.py -- THE HALO PART (2026-12-03, the Stained Glass Saint; mondo: "are their wings and halos made separate? so they can be
animated better like other models are?"). Repo-only tooling.

A halo that Meshy modelled as a LOOSE ring (its own island of the mesh, floating over the head) is lifted out of that GLB (any Meshy
model of the same character: a concept model with the halo is fine), its picture cropped to the ring's own corner of the texture, and
hung over the head of a rigged body on a new bone `ewhalo` (a child of the head bone, every ring vertex wholly on it) as a further
primitive of the body's mesh with its own material. The body's bytes, names, rest pose and inverse binds are kept (the animation
retarget relies on them); the skin only gains the one joint at its end. three-renderer.js turns + bobs `ewhalo` (THE HALO) and THE
BREAKABLE BODIES cut it as its own piece.

    python3 -I bake-halo.py <body rigged.glb> <source with halo.glb> <out.glb> [--parent Head] [--ring 0.24] [--up 0.17] [--back 0.02]
        [--tilt 8] [--min-y 0.6] [--tex 512]

--ring   the ring's width in metres                    --up / --back  the ring's middle above / behind the parent bone, metres
--tilt   degrees the ring leans back                    --min-y        the ring = the loose island whose lowest point is above this
--tex    longest side of the ring's cropped picture         part of the source's height (from its foot), and the biggest such
Run it AFTER bake-wing-part.py (each adds its own bones). Upload the result under a NEW name and point sprites.js at it.
"""
import importlib.util, io, os, sys
import numpy as np

_here = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('bake_sway', os.path.join(_here, 'bake-sway.py'))
bs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(bs)


def islands(P, I):
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel()
    par = np.arange(inv.max() + 1)
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    T = inv[I]
    for a, c in ((0, 1), (1, 2)):
        for u, v in zip(T[:, a], T[:, c]):
            ru, rv = f(u), f(v)
            if ru != rv: par[ru] = rv
    return np.array([f(x) for x in T[:, 0]])


def main():
    args = sys.argv[1:]
    opt = {'parent': 'Head', 'ring': 0.24, 'up': 0.17, 'back': 0.02, 'tilt': 8.0, 'min-y': 0.6, 'tex': 512}
    for k0 in list(opt):
        if '--' + k0 in args:
            k = args.index('--' + k0); v = args[k + 1]; del args[k:k + 2]
            opt[k0] = v if k0 == 'parent' else int(v) if k0 == 'tex' else float(v)
    if len(args) != 3: print(__doc__); sys.exit(1)
    src, hsrc, dst = args
    j, b = bs.read(src); jh, bh = bs.read(hsrc); G = bs.globals_(j)
    sk = j['skins'][0]; J = list(sk['joints'])
    if any(n.get('name') == 'ewhalo' for n in j['nodes']): sys.exit('already has an ewhalo bone')
    pn = next(k for k in J if j['nodes'][k]['name'] == opt['parent']); Gp = G[pn]
    # ---- the ring: the biggest loose island high on the source ----
    hp = jh['meshes'][0]['primitives'][0]
    P = bs.acc(jh, bh, hp['attributes']['POSITION']).astype(float); N = bs.acc(jh, bh, hp['attributes']['NORMAL']).astype(float)
    UV = bs.acc(jh, bh, hp['attributes']['TEXCOORD_0']).astype(float); I = bs.acc(jh, bh, hp['indices']).reshape(-1, 3).astype(int)
    roots = islands(P, I); y0, y1 = P[:, 1].min(), P[:, 1].max(); best = None
    for r in np.unique(roots):
        tri = I[roots == r]; ys = P[tri.ravel(), 1]
        if ys.min() < y0 + opt['min-y'] * (y1 - y0) or len(tri) > 0.2 * len(I): continue
        if best is None or len(tri) > len(best): best = tri
    if best is None: sys.exit('no loose ring found above --min-y')
    used = np.unique(best); remap = np.full(len(P), -1); remap[used] = np.arange(len(used))
    P, N, UV, I = P[used], N[used], UV[used], remap[best]
    mid = (P.min(0) + P.max(0)) / 2; w = max(np.ptp(P[:, 0]), np.ptp(P[:, 2]))
    a = np.radians(opt['tilt']); c, s = np.cos(a), np.sin(a); R = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    at = Gp[:3, 3] + np.array([0, opt['up'], -opt['back']])
    PP = ((P - mid) * (opt['ring'] / w)) @ R.T + at; NN = N @ R.T
    NN = NN / np.maximum(np.linalg.norm(NN, axis=1, keepdims=True), 1e-9)
    # ---- its picture: the ring's corner of the texture only ----
    from PIL import Image
    u0, v0 = np.clip(UV.min(0) - 0.01, 0, 1); u1, v1 = np.clip(UV.max(0) + 0.01, 0, 1)
    hm = jh['materials'][hp.get('material', 0)]; pbr = hm.get('pbrMetallicRoughness', {})
    def crop(ti):
        im_i = jh['textures'][ti]['source']; raw = bs.view_bytes(jh, bh, jh['images'][im_i]['bufferView'])
        im = Image.open(io.BytesIO(raw)); W, H = im.size
        im = im.crop((int(u0 * W), int(v0 * H), max(int(u1 * W), int(u0 * W) + 1), max(int(v1 * H), int(v0 * H) + 1)))
        if max(im.size) > opt['tex']: im = im.resize((max(1, im.size[0] * opt['tex'] // max(im.size)), max(1, im.size[1] * opt['tex'] // max(im.size))), Image.LANCZOS)
        out = io.BytesIO(); im.save(out, 'PNG', optimize=True); raw = out.getvalue()
        while len(b) % 4: b.append(0)
        off = len(b); b.extend(raw)
        j['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)})
        j['images'].append({'bufferView': len(j['bufferViews']) - 1, 'mimeType': 'image/png', 'name': 'ewhalo_tex%d' % ti})
        j['textures'].append({'sampler': j['textures'][0].get('sampler', 0), 'source': len(j['images']) - 1})
        return len(j['textures']) - 1
    mat = {'name': 'ewhalo_ring', 'doubleSided': True, 'pbrMetallicRoughness': {}}
    for k in ('baseColorTexture', 'metallicRoughnessTexture'):
        if k in pbr: mat['pbrMetallicRoughness'][k] = {'index': crop(pbr[k]['index'])}
    if 'normalTexture' in hm: mat['normalTexture'] = {'index': crop(hm['normalTexture']['index'])}
    j['materials'].append(mat); mi = len(j['materials']) - 1
    UU = (UV - [u0, v0]) / [max(u1 - u0, 1e-6), max(v1 - v0, 1e-6)]
    # ---- the bone ----
    Gb = Gp.copy(); Gb[:3, 3] = at; loc = np.linalg.inv(Gp) @ Gb
    j['nodes'].append({'name': 'ewhalo', 'translation': [float(v) for v in loc[:3, 3]]})
    ni = len(j['nodes']) - 1; j['nodes'][pn].setdefault('children', []).append(ni)
    IBM = bs.acc(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4)
    sk['joints'] = J + [ni]
    allIBM = np.concatenate([IBM, np.linalg.inv(Gb).T[None]], 0).reshape(-1, 16)
    sk['inverseBindMatrices'] = bs.append_acc(j, b, allIBM.astype(np.float32), 5126, 'MAT4')
    JJ = np.zeros((len(PP), 4), np.uint16); JJ[:, 0] = len(J)
    WW = np.zeros((len(PP), 4), np.float32); WW[:, 0] = 1
    pa = bs.append_acc(j, b, PP.astype(np.float32), 5126, 'VEC3', 34962)
    j['accessors'][pa]['min'] = [float(v) for v in PP.min(0)]; j['accessors'][pa]['max'] = [float(v) for v in PP.max(0)]
    prim = {'attributes': {'POSITION': pa, 'NORMAL': bs.append_acc(j, b, NN.astype(np.float32), 5126, 'VEC3', 34962),
                           'TEXCOORD_0': bs.append_acc(j, b, UU.astype(np.float32), 5126, 'VEC2', 34962),
                           'JOINTS_0': bs.append_acc(j, b, JJ, 5123, 'VEC4', 34962),
                           'WEIGHTS_0': bs.append_acc(j, b, WW, 5126, 'VEC4', 34962)},
            'indices': bs.append_acc(j, b, I.reshape(-1).astype(np.uint32), 5125, 'SCALAR', 34963), 'material': mi}
    mesh_i = next(n['mesh'] for n in j['nodes'] if 'mesh' in n and 'skin' in n)
    j['meshes'][mesh_i]['primitives'].append(prim)
    bs.write(dst, j, b)
    print('halo on', opt['parent'], 'at', np.round(at, 3).tolist(), 'tris', len(I), 'uv crop', np.round([u0, v0, u1, v1], 3).tolist(), '->', dst)


if __name__ == '__main__':
    main()
