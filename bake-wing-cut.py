#!/usr/bin/env python3
"""bake-wing-cut.py -- THE WINGS CUT FROM THE LOOK (2026-12-03, the Stained Glass Saint). Repo-only tooling.

When Meshy will not model a wing on its own (her lone stained-glass wing came out as a lead frame full of holes, twice), the wings are
cut out of a Meshy model of the WHOLE look (the concept with its wings, unrigged) and hung on a rigged body of the same look made
WITHOUT wings (THE WING PART's body). The cut, per triangle of the look: behind the back (`--behind`, z in the look's own frame), out to
the side (`--side`, |x|), above `--low` (y), and wing-coloured in its picture (saturation over `--sat` or dark lead), then only the big
connected pieces (`--min` triangles), grown two rings into the lead lines round them. The look's body (all the rest, the halo too: the
tallest loose island is left out) is fitted onto the rigged body's own bounds (height from the feet, the middle in x and z), the wings
go with it, and each side is hung wholly on a new bone `ewwing_L` (+x) / `ewwing_R` (-x), a child of `--parent`, at that wing's
innermost point, exactly as bake-wing-part.py does (three-renderer.js _wfSplitBaked + `sway: { wings }` then beat them). The body's
bytes, rest pose and inverse binds are kept; the skin gains two joints at its end.

    python3 -I bake-wing-cut.py <body rigged.glb> <whole look.glb> <out.glb> [--parent Spine] [--behind -0.05] [--side 0.1]
        [--low -0.1] [--sat 0.3] [--min 300] [--tex 1024] [--debug <png>]
(--behind / --side / --low are in the look's own units: Meshy writes it about 1.9 tall, feet at -0.95.) Check --debug first (front +
side, wing red). Run bake-halo.py after it. Upload the result under a NEW name and point sprites.js at it.
"""
import importlib.util, io, os, sys
import numpy as np

_here = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('bake_sway', os.path.join(_here, 'bake-sway.py'))
bs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(bs)


def main():
    args = sys.argv[1:]
    opt = {'parent': 'Spine', 'behind': -0.05, 'side': 0.1, 'low': -0.1, 'sat': 0.3, 'min': 300, 'tex': 1024, 'debug': None}
    for k0 in list(opt):
        if '--' + k0 in args:
            k = args.index('--' + k0); v = args[k + 1]; del args[k:k + 2]
            opt[k0] = v if k0 in ('parent', 'debug') else int(v) if k0 in ('min', 'tex') else float(v)
    if len(args) != 3: print(__doc__); sys.exit(1)
    src, lsrc, dst = args
    from PIL import Image, ImageDraw
    j, b = bs.read(src); jl, bl = bs.read(lsrc); G = bs.globals_(j)
    sk = j['skins'][0]; J = list(sk['joints'])
    if any(n.get('name') in ('ewwing_L', 'ewwing_R') for n in j['nodes']): sys.exit('already has ewwing bones')
    pn = next(k for k in J if j['nodes'][k]['name'] == opt['parent']); Gp = G[pn]
    lp = jl['meshes'][0]['primitives'][0]
    P = bs.acc(jl, bl, lp['attributes']['POSITION']).astype(float); N = bs.acc(jl, bl, lp['attributes']['NORMAL']).astype(float)
    UV = bs.acc(jl, bl, lp['attributes']['TEXCOORD_0']).astype(float); I = bs.acc(jl, bl, lp['indices']).reshape(-1, 3).astype(int)
    lm = jl['materials'][lp.get('material', 0)]; pbr = lm.get('pbrMetallicRoughness', {})
    raw = bs.view_bytes(jl, bl, jl['images'][jl['textures'][pbr['baseColorTexture']['index']]['source']]['bufferView'])
    T = np.asarray(Image.open(io.BytesIO(raw)).convert('RGB')).astype(float) / 255; H, W, _ = T.shape
    uvc = UV[I].mean(1); px = T[np.clip((uvc[:, 1] * H).astype(int), 0, H - 1), np.clip((uvc[:, 0] * W).astype(int), 0, W - 1)]
    mx = px.max(1); sat = (mx - px.min(1)) / np.maximum(mx, 1e-6)
    C = P[I].mean(1)
    _, inv = np.unique(np.round(P, 5), axis=0, return_inverse=True); inv = inv.ravel(); Tv = inv[I]
    # ---- the cut ----
    cand = (C[:, 2] < opt['behind']) & (np.abs(C[:, 0]) > opt['side']) & (C[:, 1] > opt['low']) & ((sat > opt['sat']) | (mx < 0.3))
    idx = np.where(cand)[0]; par = {}
    def f(x):
        while par.setdefault(x, x) != x: par[x] = par[par[x]]; x = par[x]
        return x
    for k in idx:
        ra = f(Tv[k, 0])
        for v in Tv[k, 1:]:
            rv = f(v)
            if rv != ra: par[rv] = ra
    lab = np.array([f(Tv[k, 0]) for k in idx]); u, cnt = np.unique(lab, return_counts=True)
    big = set(u[cnt > opt['min']].tolist()); wing = np.zeros(len(I), bool); wing[idx[[l in big for l in lab]]] = True
    for _ in range(2):
        nb = np.isin(Tv, np.unique(Tv[wing])).any(1) & (C[:, 2] < opt['behind'] + 0.01) & (np.abs(C[:, 0]) > opt['side']) & (sat > 0.12)
        wing |= nb
    # ---- the look's body (no wings, no halo: the topmost loose island) fitted on the rigged body ----
    par2 = np.arange(inv.max() + 1)
    def g(x):
        while par2[x] != x: par2[x] = par2[par2[x]]; x = par2[x]
        return x
    for a, c in ((0, 1), (1, 2)):
        for p_, q_ in zip(Tv[:, a], Tv[:, c]):
            rp, rq = g(p_), g(q_)
            if rp != rq: par2[rp] = rq
    isl = np.array([g(x) for x in Tv[:, 0]]); top = isl[np.argmax(C[:, 1])]
    bodyT = ~wing & (isl != top) if (isl == top).sum() < 0.1 * len(I) else ~wing
    BP = P[np.unique(I[bodyT])]
    bp = j['meshes'][next(n['mesh'] for n in j['nodes'] if 'mesh' in n and 'skin' in n)]['primitives'][0]
    RP = bs.acc(j, b, bp['attributes']['POSITION']).astype(float)
    s = np.ptp(RP[:, 1]) / np.ptp(BP[:, 1])
    off = np.array([(RP[:, 0].min() + RP[:, 0].max()) / 2, RP[:, 1].min(), (RP[:, 2].min() + RP[:, 2].max()) / 2]) - \
        s * np.array([(BP[:, 0].min() + BP[:, 0].max()) / 2, BP[:, 1].min(), (BP[:, 2].min() + BP[:, 2].max()) / 2])
    print('fit: scale %.4f off %s (look body %d tris)' % (s, np.round(off, 3).tolist(), bodyT.sum()))
    if opt['debug']:
        img = Image.new('RGB', (1600, 800), 'white'); d = ImageDraw.Draw(img)
        for k in np.argsort(C[:, 2])[::-1]:
            col = (220, 30, 30) if wing[k] else (160, 160, 160)
            d.polygon([((v[0] + 1) * 400, (1 - v[1]) * 400) for v in P[I[k]]], fill=col)
            d.polygon([((v[2] + 1) * 400 + 800, (1 - v[1]) * 400) for v in P[I[k]]], fill=col)
        img.save(opt['debug'])
    # ---- the two bones + the wings ----
    IBM = bs.acc(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4)
    newJ, newIBM, parts = [], [], []
    for nm, sx in (('ewwing_L', 1.0), ('ewwing_R', -1.0)):
        tri = I[wing & (np.sign(C[:, 0]) == sx)]
        used = np.unique(tri); remap = np.full(len(P), -1); remap[used] = np.arange(len(used))
        PP = P[used] * s + off; NN = N[used]; UU = UV[used]; II = remap[tri]
        inner = np.abs(PP[:, 0] - Gp[0, 3]); near = inner < inner.min() + 0.03
        root = np.array([np.median(PP[near, 0]), np.median(PP[near, 1]), np.median(PP[near, 2])])
        Gb = Gp.copy(); Gb[:3, 3] = root; loc = np.linalg.inv(Gp) @ Gb
        j['nodes'].append({'name': nm, 'translation': [float(v) for v in loc[:3, 3]]})
        ni = len(j['nodes']) - 1; j['nodes'][pn].setdefault('children', []).append(ni)
        newJ.append(ni); newIBM.append(np.linalg.inv(Gb).T)
        parts.append((PP, NN, UU, II, len(J) + len(newJ) - 1))
        print(nm, 'root', np.round(root, 3).tolist(), 'tris', len(II))
    sk['joints'] = J + newJ
    sk['inverseBindMatrices'] = bs.append_acc(j, b, np.concatenate([IBM, np.array(newIBM)], 0).reshape(-1, 16).astype(np.float32), 5126, 'MAT4')
    tmap = {}
    def tex(ti):
        if ti in tmap: return tmap[ti]
        si = jl['textures'][ti]['source']; raw = bs.view_bytes(jl, bl, jl['images'][si]['bufferView']); mime = jl['images'][si].get('mimeType', 'image/png')
        im = Image.open(io.BytesIO(raw))
        if opt['tex'] and max(im.size) > opt['tex']: im = im.resize((opt['tex'], opt['tex'] * im.size[1] // im.size[0]), Image.LANCZOS)
        out = io.BytesIO()
        if mime == 'image/jpeg': im.convert('RGB').save(out, 'JPEG', quality=90)
        else: im.save(out, 'PNG', optimize=True)
        raw = out.getvalue()
        while len(b) % 4: b.append(0)
        o = len(b); b.extend(raw)
        j['bufferViews'].append({'buffer': 0, 'byteOffset': o, 'byteLength': len(raw)})
        j['images'].append({'bufferView': len(j['bufferViews']) - 1, 'mimeType': mime, 'name': 'ewwing_tex%d' % ti})
        j['textures'].append({'sampler': j['textures'][0].get('sampler', 0), 'source': len(j['images']) - 1})
        tmap[ti] = len(j['textures']) - 1; return tmap[ti]
    mat = {'name': 'ewwing_membrane', 'doubleSided': True, 'pbrMetallicRoughness': {}}
    for k in ('baseColorTexture', 'metallicRoughnessTexture'):
        if k in pbr: mat['pbrMetallicRoughness'][k] = {'index': tex(pbr[k]['index'])}
    if 'normalTexture' in lm: mat['normalTexture'] = {'index': tex(lm['normalTexture']['index'])}
    j['materials'].append(mat); mi = len(j['materials']) - 1
    PP = np.concatenate([q[0] for q in parts]); NN = np.concatenate([q[1] for q in parts]); UU = np.concatenate([q[2] for q in parts])
    n0 = len(parts[0][0]); II = np.concatenate([parts[0][3], parts[1][3] + n0])
    JJ = np.zeros((len(PP), 4), np.uint16); JJ[:n0, 0] = parts[0][4]; JJ[n0:, 0] = parts[1][4]
    WW = np.zeros((len(PP), 4), np.float32); WW[:, 0] = 1
    NN = NN / np.maximum(np.linalg.norm(NN, axis=1, keepdims=True), 1e-9)
    pa = bs.append_acc(j, b, PP.astype(np.float32), 5126, 'VEC3', 34962)
    j['accessors'][pa]['min'] = [float(v) for v in PP.min(0)]; j['accessors'][pa]['max'] = [float(v) for v in PP.max(0)]
    prim = {'attributes': {'POSITION': pa, 'NORMAL': bs.append_acc(j, b, NN.astype(np.float32), 5126, 'VEC3', 34962),
                           'TEXCOORD_0': bs.append_acc(j, b, UU.astype(np.float32), 5126, 'VEC2', 34962),
                           'JOINTS_0': bs.append_acc(j, b, JJ, 5123, 'VEC4', 34962),
                           'WEIGHTS_0': bs.append_acc(j, b, WW, 5126, 'VEC4', 34962)},
            'indices': bs.append_acc(j, b, II.reshape(-1).astype(np.uint32), 5125, 'SCALAR', 34963), 'material': mi}
    j['meshes'][next(n['mesh'] for n in j['nodes'] if 'mesh' in n and 'skin' in n)]['primitives'].append(prim)
    bs.write(dst, j, b)
    print('-> %s, wing tris %d' % (dst, len(II)))


if __name__ == '__main__':
    main()
