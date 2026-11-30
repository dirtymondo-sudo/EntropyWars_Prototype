#!/usr/bin/env python3
"""bake-tarot.py -- THE TAROTDACTYL'S WINGS (2026-11-30, thread "Build Artist and Tarotdactyl spells").

Meshy's auto-rig reads the pterosaur as a man: the "arms" hang down inside the chest and the two wing sheets are shared out
between the arm bones (top) and the LEG bones (bottom), not even the same way on both sides, so nothing can flap. This tool
keeps Meshy's bones and file byte for byte (names, rest pose, inverse binds) and adds two bones a wing on the chest bone:
`ewwing_L` / `ewwing_R` at the shoulder and `ewwing_L1` / `ewwing_R1` half way out (the fold). A wing vertex = out to a side
(blend from `--in` to `--out` metres off the middle), above the feet, not head or crest (Meshy's head bones own those), and
not close to a leg bone; it is blended from its old weights to the wing's bones, so the flank stretches like skin. A skin
vertex left on an arm bone goes to the chest. three-renderer.js THE TAROTDACTYL (procRig `tarotBody`) makes the clips.

    python3 -I bake-tarot.py <tarotdactyl_rigged.glb> <out.glb> [--parent Spine] [--in 0.2] [--out 0.34] [--debug <dir>]

Needs numpy (+ pillow for --debug). Upload under a NEW name when it changes (assets are long-cached).
"""
import importlib.util, os, sys
import numpy as np

_here = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('bake_sway', os.path.join(_here, 'bake-sway.py'))
bs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(bs)   # the GLB read / write helpers


def ss(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def main():
    args = sys.argv[1:]
    opt = {'parent': 'Spine', 'in': 0.2, 'out': 0.34, 'debug': None}
    for k0 in list(opt):
        if '--' + k0 in args:
            k = args.index('--' + k0); opt[k0] = args[k + 1] if k0 in ('parent', 'debug') else float(args[k + 1]); del args[k:k + 2]
    if len(args) != 2: print(__doc__); sys.exit(1)
    src, dst = args
    j, b = bs.read(src); G = bs.globals_(j)
    sk = j['skins'][0]; J = list(sk['joints']); names = [j['nodes'][n]['name'] for n in J]
    IBM = bs.acc(j, b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    S = G[J[0]] @ IBM[0]
    p = j['meshes'][0]['primitives'][0]
    P = bs.acc(j, b, p['attributes']['POSITION']).astype(float); P = (np.c_[P, np.ones(len(P))] @ S.T)[:, :3]
    Ji = bs.acc(j, b, p['attributes']['JOINTS_0']).astype(int); Wt = bs.acc(j, b, p['attributes']['WEIGHTS_0']).astype(float)
    Wt = Wt / np.maximum(1e-9, Wt.sum(1, keepdims=True))
    nJ = len(J); W = np.zeros((len(P), nJ + 4))
    for c in range(4): np.add.at(W, (np.arange(len(P)), Ji[:, c]), Wt[:, c])
    idx = {n: k for k, n in enumerate(names)}
    pos = {n: G[J[k]][:3, 3] for n, k in idx.items()}
    head = W[:, [idx[n] for n in ('neck', 'Head', 'head_end', 'headfront')]].sum(1)
    # how near a leg: the distance to the leg's bones (thigh, shin, foot, toe)
    dleg = np.full(len(P), 9.0)
    for sd in ('Left', 'Right'):
        ch = [pos[sd + n] for n in ('UpLeg', 'Leg', 'Foot', 'ToeBase')]
        for a, c in zip(ch[:-1], ch[1:]): dleg = np.minimum(dleg, bs.segd(P, a, c))
    xm = pos['Hips'][0]; ax = np.abs(P[:, 0] - xm)
    wing = ss(ax, opt['in'], opt['out']) * ss(dleg, 0.10, 0.17) * ss(P[:, 1], 0.2, 0.3) * (1 - ss(head, 0.25, 0.6))
    wing = np.where(ax > 0.5, np.maximum(wing, ss(P[:, 1], 0.2, 0.3) * (1 - ss(head, 0.25, 0.6))), wing)   # far out is all wing
    # the bones: the shoulder and the fold, both sides
    par = next(k for k, n in enumerate(j['nodes']) if n['name'] == opt['parent'])
    Gp = G[par]; sc = np.linalg.norm(Gp[:3, 0])
    newJ = []; newIBM = []
    def bone(name, at, parent_i, Gpar):
        T = np.eye(4); T[:3, 3] = at; L = np.linalg.inv(Gpar) @ T
        s = np.linalg.norm(Gpar[:3, 0]); R = L[:3, :3] * s
        ni = len(j['nodes'])
        j['nodes'].append({'name': name, 'translation': L[:3, 3].tolist(), 'rotation': [float(v) for v in bs.m_quat(R)]})
        j['nodes'][parent_i].setdefault('children', []).append(ni)
        Lb = np.eye(4); Lb[:3, :3] = R; Lb[:3, 3] = L[:3, 3]
        Gn = Gpar @ Lb
        newJ.append(ni); newIBM.append((np.linalg.inv(Gn) @ S).T.reshape(16))
        return ni, Gn
    for k, side in enumerate(('L', 'R')):
        sg = 1 if side == 'L' else -1
        m = (wing > 0.5) & ((P[:, 0] - xm) * sg > 0)
        Q = P[m]
        root = np.array([xm + sg * 0.17, pos['Spine'][1] - 0.04, np.median(Q[:, 2])])
        far = Q[np.abs(Q[:, 0] - xm) > 0.45]
        fold = np.array([xm + sg * 0.46, far[:, 1].mean() if len(far) else root[1] + 0.2, np.median(far[:, 2]) if len(far) else root[2]])
        n0, G0 = bone('ewwing_' + side, root, par, Gp)
        bone('ewwing_' + side + '1', fold, n0, G0)
        sel = (P[:, 0] - xm) * sg > 0
        outer = ss(np.abs(P[:, 0] - xm), 0.40, 0.56)
        w = np.where(sel, wing, 0)
        W[:, :nJ] *= (1 - w)[:, None]
        W[:, nJ + 2 * k] += w * (1 - outer); W[:, nJ + 2 * k + 1] += w * outer
        print('bake-tarot: wing %s · %d vertices · shoulder %s · fold %s' % (side, int(m.sum()), np.round(root, 3).tolist(), np.round(fold, 3).tolist()))
    # what is left on an arm bone is chest skin
    sp = idx[opt['parent']] if opt['parent'] in idx else idx['Spine']
    for sd in ('Left', 'Right'):
        for n in ('Arm', 'ForeArm', 'Hand'):
            c = idx[sd + n]; W[:, sp] += W[:, c]; W[:, c] = 0
    top = np.argsort(-W, axis=1)[:, :4]
    Wn = np.take_along_axis(W, top, 1); Wn = Wn / np.maximum(1e-9, Wn.sum(1, keepdims=True))
    top = np.where(Wn > 0, top, 0)
    sk['joints'] = J + newJ
    sk['inverseBindMatrices'] = bs.append_acc(j, b, np.vstack([IBM.transpose(0, 2, 1).reshape(-1, 16), np.array(newIBM)]), 5126, 'MAT4')
    p['attributes']['JOINTS_0'] = bs.append_acc(j, b, top, 5121, 'VEC4', 34962)
    p['attributes']['WEIGHTS_0'] = bs.append_acc(j, b, Wn, 5126, 'VEC4', 34962)
    j['asset'].setdefault('extras', {})['ewTarot'] = {'parent': opt['parent'], 'bones': ['ewwing_L', 'ewwing_L1', 'ewwing_R', 'ewwing_R1']}
    bs.write(dst, j, b)
    print('bake-tarot: %s -> %s' % (src, dst))
    if opt['debug']:
        from PIL import Image
        os.makedirs(opt['debug'], exist_ok=True); Sz = 700; s2 = (Sz - 20) / 2.1
        wl = W[:, nJ] + W[:, nJ + 2]; wo = W[:, nJ + 1] + W[:, nJ + 3]
        for nm, (a, c, order) in {'front': (0, 1, np.argsort(P[:, 2])), 'side': (2, 1, np.argsort(P[:, 0])), 'top': (0, 2, np.argsort(P[:, 1]))}.items():
            im = Image.new('RGB', (Sz, Sz), (30, 30, 30)); px = im.load()
            for k in order:
                cl = (int(90 + 165 * wl[k]), int(90 + 120 * wo[k]), int(110 * (1 - wl[k] - wo[k]) + 40))
                uu = int(Sz / 2 + P[k, a] * s2); vv = int(Sz - 10 - P[k, c] * s2) if c == 1 else int(Sz / 2 - P[k, c] * s2)
                if 0 <= uu < Sz and 0 <= vv < Sz: px[uu, vv] = cl
            im.save(os.path.join(opt['debug'], 'tarot_' + nm + '.png'))


if __name__ == '__main__':
    main()
