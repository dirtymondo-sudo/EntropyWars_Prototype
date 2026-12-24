#!/usr/bin/env python3
"""bake-sculpt-head.py - THE SCULPTED LIKENESS (2026-12-22, the Music Producer; notes character-creator.md "THE SCULPTED LIKENESS").

A fine Meshy sculpt of a head (image-to-3d of one face-on picture, 100k faces) carried onto the MPFB head: the SHAPE fitted to the sculpt's
surface, the SKIN painted from the sculpt over the whole head (beard, side burns, hairline, ears, neck, not the face oval alone), and the
sculpt's own HAIR cut off as a creator hair style. bake-face.py stays the tool for the old low-poly unit heads.

  1 python3 bake-face.py unit=<sculpt scaled to metres .glb> stock=<skin> key=<key> skin=x model=<face_landmarker.task> body=mpfb_male cy=<head height> pitch=0 shapeonly=1 out=<dir>
  2 python3 bake-sculpt-head.py dir=<dir> key=<key> skin=<skin id> hair=<mh_ style id> stock=charactercreation/mpfb/looks/skin_<stock>.jpg out=<dir2> [shape=1 paint=1 hairs=1]
  Writes <key>.json, skin_<skin>.jpg (1024), hi/skin_<skin>.jpg (2048), <hair>.glb, check.jpg. LOOK at it, copy in, then node bake-custom-shape.js.
"""
import sys, json, re, io, os, importlib.util
import numpy as np
import scipy.sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, distance_transform_edt
from PIL import Image
A = dict(a.split('=', 1) for a in sys.argv[1:]); R = os.path.dirname(os.path.abspath(__file__)) + '/'; O = A['out'] + '/'; os.makedirs(O + 'hi', exist_ok=True)
rng = np.random.default_rng(1); ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
LE = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246]; RE = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]
LIN = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191]
LOUT = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185]
def glb(f):
    import struct
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
CT = {5126: ('f4', 4), 5123: ('u2', 2), 5125: ('u4', 4), 5121: ('u1', 1), 5120: ('i1', 1), 5122: ('i2', 2)}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(j, b, i):
    a = j['accessors'][i]; t, s = CT[a['componentType']]; n = NC[a['type']]; out = np.zeros((a['count'], n), t)
    if 'bufferView' in a:
        v = j['bufferViews'][a['bufferView']]; out = np.array(np.ndarray((a['count'], n), '<' + t, b, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', s * n), s)))
    if 'sparse' in a:
        q = a['sparse']; iv = j['bufferViews'][q['indices']['bufferView']]; vv = j['bufferViews'][q['values']['bufferView']]
        ix = np.frombuffer(b, '<' + CT[q['indices']['componentType']][0], q['count'], iv.get('byteOffset', 0) + q['indices'].get('byteOffset', 0))
        out[ix] = np.frombuffer(b, '<' + t, q['count'] * n, vv.get('byteOffset', 0) + q['values'].get('byteOffset', 0)).reshape(-1, n)
    return out
# ---- the MPFB head as the game rests it (the shut jaw + THE RESTING MOUTH) ----
j, b = glb(R + 'charactercreation/mpfb/%s.glb' % A.get('body', 'mpfb_male'))
m = [x for x in j['meshes'] if len(x['primitives'][0].get('targets', [])) > 10][0]; p = m['primitives'][0]; at = p['attributes']
P0 = acc(j, b, at['POSITION']).astype(float); UV = acc(j, b, at['TEXCOORD_0']).astype(float); F = acc(j, b, p['indices']).reshape(-1, 3).astype(int)
BI = acc(j, b, at[[k for k in at if 'BASE' in k][0]])[:, 0].round().astype(int)
jaw = acc(j, b, p['targets'][m['extras']['targetNames'].index('jawOpen')]['POSITION']).astype(float)
sj, sb = glb(R + 'charactercreation/mpfb/mpfb_shapes.glb'); nd = [n for n in sj['nodes'] if n.get('extras', {}).get('ewShapes')][0]
q = sj['meshes'][nd['mesh']]['primitives'][0]['attributes']; SP = acc(sj, sb, q['POSITION']).astype(float); SI = acc(sj, sb, q['_I'])[:, 0].astype(int)
HS = np.ptp(P0[:, 1]) / 1.70; X = P0 - .22 * jaw; GAIN = {'mouthWidth': 1.6, 'upperLip': 2, 'lowerLip': 1.8, 'mouthCorners': 1.5, 'mouthDepth': 1}
for k, v in {'mouthWidth': .25, 'lowerLip': -.35, 'upperLip': -.2, 'mouthCorners': .12, 'mouthDepth': -.4}.items():
    for kk, s, st, n in nd['extras']['ewShapes']:
        if kk == k and s == ('+' if v > 0 else '-'):
            full = np.zeros((max(BI.max(), SI.max()) + 1, 3)); full[SI[st:st + n]] = SP[st:st + n]; X = X + abs(v) * GAIN[k] * HS * full[BI]
ub, iv = np.unique(BI, return_inverse=True); n = len(ub); W = np.zeros((n, 3)); np.add.at(W, iv, X); W /= np.bincount(iv)[:, None]; Wp = np.zeros((n, 3)); np.add.at(Wp, iv, P0); Wp /= np.bincount(iv)[:, None]
T = iv[F]; T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; skin = ub < 13380
def vn(V, T):
    f = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V)
    for c in range(3): np.add.at(N, T[:, c], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
# ---- the sculpt: a cloud of points with colour + normal ----
D = np.load(A['dir'] + '/aligned.npz'); S, SF, SUV, SIM = D['upos'], D['uidx'], D['uuv'], D['uimg']; Pm, Pu = D['Pm'], D['Pu']
key3 = np.unique(np.round(S, 6), axis=0, return_inverse=True)[1].reshape(-1); SN = vn(np.array([S[np.unique(key3, return_index=True)[1]]])[0], key3[SF])[key3]
def cloud(count, F_=SF):
    f = np.linalg.norm(np.cross(S[F_[:, 1]] - S[F_[:, 0]], S[F_[:, 2]] - S[F_[:, 0]]), axis=1); i = rng.choice(len(F_), count, p=f / f.sum()); B = rng.dirichlet([1, 1, 1], count); t = F_[i]
    uv = (SUV[t] * B[..., None]).sum(1); C = SIM[(uv[:, 1] % 1 * (SIM.shape[0] - 1)).round().astype(int), (uv[:, 0] % 1 * (SIM.shape[1] - 1)).round().astype(int)].astype(float)
    return (S[t] * B[..., None]).sum(1), (SN[t] * B[..., None]).sum(1), C
eyeY = np.nanmean(Pm[LE + RE][:, 1]); lipY = np.nanmean(Pm[LIN][:, 1]); earZ = float(A.get('earz', .03))
def dark(C): return (C @ [.3, .59, .11]) < float(A.get('hairlum', 105))
def hairv(Q, C):   # the head's hair: dark, over the forehead or behind the side burns (the brows, the eyes and the beard stay face)
    brow = eyeY + .038; side = Q[:, 2] < np.interp(Q[:, 1], [eyeY - .06, eyeY, brow], [.012, .055, .075])
    return dark(C) & ((Q[:, 1] > brow) | ((Q[:, 1] > lipY - .02) & side))
def clothv(Q, C):   # the shirt + a chain: dark or gold under the beard, higher up at the back of the neck
    lo = (Q[:, 1] < lipY - .07) | ((Q[:, 2] < .03) & (Q[:, 1] < lipY - .025)); return lo & (dark(C) | (C[:, 0] - C[:, 2] > 75))
def poly(q, P):
    ins = np.zeros(len(q), bool); k = len(P)
    for i in range(k):
        (x0, y0), (x1, y1) = P[i], P[(i + 1) % k]; ins ^= ((y0 > q[:, 1]) != (y1 > q[:, 1])) & (q[:, 0] < (x1 - x0) * (q[:, 1] - y0) / (y1 - y0 + 1e-12) + x0)
    return ins
# the lids' linings and the mouth's inside are their own pieces of the skin sheet: never painted, and a lining goes where its eyeball goes
uk = np.unique(np.round(UV, 5), axis=0, return_inverse=True)[1].reshape(-1); ue = np.vstack([F[:, [0, 1]], F[:, [1, 2]]])
isl = sp.csgraph.connected_components(sp.coo_matrix((np.ones(len(ue)), (uk[ue[:, 0]], uk[ue[:, 1]])), shape=(uk.max() + 1,) * 2), directed=False)[1][uk]
face = isl == isl[np.argmin(np.linalg.norm(W[iv] - Pm[4], axis=1))]; own = np.zeros(len(iv), bool)
for l in np.unique(isl[skin[iv] & ~face]): own[isl == l] = W[iv[isl == l]][:, 1].min() > np.nanmean(Pm[LIN][:, 1]) - .06
innerv = np.zeros(n, bool); innerv[iv[own]] = True; innerv[iv[~own]] = False
FP = O + 'fit.npz'
if A.get('shape', '1') == '1':
    CP, CN, CC = cloud(400000); hz = hairv(CP, CC); eyb = np.zeros(len(CP), bool)
    for r in (LE, RE): eyb |= poly(CP[:, :2], Pu[r][:, :2]) & (CP[:, 2] > .08)
    ok = ~hz & ~eyb & (CP[:, 1] > S[:, 1].min() + .02) & ~clothv(CP, CC); CP, CN = CP[ok], CN[ok]; CN /= np.linalg.norm(CN, axis=1, keepdims=True); tr = cKDTree(CP)
    # start: the landmark field of bake-face.py (its offsets on the resting face)
    o0 = np.zeros((n, 3)); np.add.at(o0, iv, D['off']); o0 /= np.bincount(iv)[:, None]; Y = W + o0 * .9
    E = np.unique(np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [0, 2]]]), 1), axis=0); ew = 1 / np.maximum(np.linalg.norm(W[E[:, 0]] - W[E[:, 1]], axis=1), .001); ew /= ew.mean()
    G = sp.coo_matrix((np.r_[ew, ew], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(n, n)).tocsr(); L = sp.eye(n) - sp.diags(1 / np.maximum(np.asarray(G.sum(1)).ravel(), 1e-9)) @ G; LL = (L.T @ L).tocsr()
    lab = sp.csgraph.connected_components(G, directed=False)[1]; main = lab == lab[np.argmin(np.linalg.norm(W - Pm[4], axis=1))]
    act = main & (W[:, 1] > lipY - .20); N0 = vn(W, T)
    eyeC = [np.nanmean(Pm[r], 0) for r in (LE, RE)]; rim = np.min([np.linalg.norm((W - c) * [1, 1.4, 1], axis=1) for c in eyeC], 0)
    ear = (np.abs(W[:, 0]) > .066) & (W[:, 1] > eyeY - .06) & (W[:, 1] < eyeY + .035) & (W[:, 2] < .055)
    lipd = np.linalg.norm((W - np.nanmean(Pm[LIN], 0)) * [.55, 1, .6], axis=1)
    w = act * ss(rim, .016, .026) * np.where(ear, 0, 1) * ss(lipd, .004, .009) * ss(W[:, 1], lipY - .125, lipY - .07) * (1 - ss(W[:, 1], eyeY + .05, eyeY + .075)) * ss(N0[:, 2] * .6 + (W[:, 2] - .01) * 14, -.3, .3)
    # the lip line + the eye corners as soft landmarks
    lw = np.zeros(n); lt = W.copy(); tw = cKDTree(np.where((main & (N0[:, 2] > -.2))[:, None], W, 9))
    dl = Pu - Pm; dl[LIN, 1] = np.nanmean(dl[LIN, 1])
    for i in LOUT + LIN + [1, 2, 4, 5, 6, 168, 98, 327, 48, 278, 64, 294]:
        if np.isnan(Pm[i]).any() or np.isnan(Pu[i]).any(): continue
        d_, k = tw.query(Pm[i])
        if d_ < .006: lw[k] = 3; lt[k] = W[k] + dl[i]
    for r in (LE, RE):
        dm = np.nanmean(dl[r], 0)
        for i in r:
            d_, k = tw.query(Pm[i])
            if d_ < .006: lw[k] = 3; lt[k] = W[k] + dm + (dl[i] - dm) * float(A.get('eyefit', .6)) * [1, 1, 0]
    fx = (~act).astype(float) + act * ss(W[:, 1], lipY - .13, lipY - .17) + act * ss(W[:, 1], eyeY + .085, eyeY + .115) * 4; fx = np.where(main, fx, 1)
    for lam, md in [(30, .025), (10, .02), (4, .015), (1.5, .012), (.7, .010), (.4, .008), (.4, .008)]:
        N = vn(Y, T); d_, J = tr.query(Y, k=16, workers=4); cos = (CN[J] * N[:, None]).sum(-1); b_ = (d_ + (cos < .5)).argmin(1); r_ = np.arange(n); jj = J[r_, b_]; hit = (d_ + (cos < .5))[r_, b_] < md
        c_, nn = CP[jj], CN[jj]; ww = w * hit; M = ww[:, None, None] * (.9 * nn[:, :, None] * nn[:, None, :] + .1 * np.eye(3)); rhs = (M @ (c_ - W)[..., None])[..., 0]
        M = M + (lw + fx * 2)[:, None, None] * np.eye(3); rhs += lw[:, None] * (lt - W)
        rows = np.repeat(np.arange(3 * n).reshape(n, 3), 3, 1).ravel(); cols = np.tile(np.arange(3 * n).reshape(n, 3), (1, 3)).ravel()
        K = sp.csc_matrix((M.ravel(), (rows, cols)), shape=(3 * n, 3 * n)) + sp.kron(lam * LL, sp.eye(3), format='csc') + 1e-7 * sp.eye(3 * n, format='csc')
        Y = W + splu(K.tocsc()).solve(rhs.ravel()).reshape(n, 3); e = np.abs(((c_ - Y) * nn).sum(1))[ww > .5]; print('lam %.1f fit mean %.2f mm p95 %.2f mm' % (lam, e.mean() * 1e3, np.percentile(e, 95) * 1e3), flush=True)
    d = Y - W
    # eyeballs ride with their lids, teeth + tongue with the lips
    for l in np.unique(lab[~main]):
        g = lab == l; c = W[g].mean(0)
        if c[1] < lipY - .1 or c[2] < 0: d[g] = 0; continue
        if min(np.linalg.norm(c - e_) for e_ in eyeC) < .03:
            nr = main & (np.linalg.norm(W - c, axis=1) < .022); d[g] = d[nr].mean(0)
        else: nr = main & (np.linalg.norm(W - np.nanmean(Pm[LIN], 0), axis=1) < .014); d[g] = d[nr].mean(0) - [0, 0, .003]
    # each ball stands behind its own lids: its middle in the middle of the opening, as far forward as the lids' edge lets it; what still dips under it is laid over it
    at = {int(b_): k for k, b_ in enumerate(ub)}; fr = main & (W[:, 2] > .05)
    for e_ in json.load(open(R + '/charactercreation/mpfb/looks/lash_mesh.json'))['eyes']:
        rm = np.array([at[b_] for b_ in e_['rim'] if b_ in at]); g = lab == lab[at[e_['ball'][0]]]; b = W[g] + d[g]; c = (b.min(0) + b.max(0)) / 2; r = (b.max(0) - b.min(0)) / 2 + float(A.get('lid', .0005)); Rm = W[rm] + d[rm]
        c1 = np.r_[(Rm.min(0) + Rm.max(0))[:2] / 2 + [0, float(A.get('ballup', .0015))], 0]; over = lambda p_: r[2] * np.sqrt(np.maximum(1 - (p_[:, 0] / r[0]) ** 2 - (p_[:, 1] / r[1]) ** 2, 0)) - p_[:, 2]
        c1[2] = -np.percentile(over(Rm - c1), float(A.get('back', 75))); d[g] += c1 - c
        p = W + d - c1; push = np.where(fr & (np.hypot(p[:, 0] / r[0], p[:, 1] / r[1]) < .95) & (p[:, 2] > .004), np.maximum(0, over(p)), 0); sm = push.copy()
        for _ in range(3): sm = np.maximum(push, sm - .5 * (L @ sm))
        sm[innerv] = 0; d[main, 2] += sm[main]; ln = np.nonzero(innerv & (np.linalg.norm(W - W[g].mean(0), axis=1) < .024))[0]; dr, jr = cKDTree(W[rm]).query(W[ln]); k_ = np.exp(-(dr / .003) ** 2)[:, None]
        d[ln] = (c1 - W[g].min(0) / 2 - W[g].max(0) / 2) * (1 - k_) + d[rm][jr] * k_; print(len(ln), 'lining points; eyeball: moved %s mm, lids forward up to %.1f mm' % (((c1 - c) * 1e3).round(1), push.max() * 1e3))
    Y = W + d; o = d / HS; ks = np.nonzero(np.abs(o).max(1) > 2e-5)[0]; np.savez(FP, Y=Y, W=W)
    json.dump({'key': A['key'], 'sign': '+', 'note': 'a Meshy sculpt of the head fitted to %s (bake-sculpt-head.py)' % A.get('body', 'mpfb_male'), 'idx': [int(ub[k]) for k in ks], 'off': [round(float(x), 5) for x in o[ks].reshape(-1)]}, open(O + A['key'] + '.json', 'w'), separators=(',', ':'))
    print('shape: %d points, max %.1f mm' % (len(ks), np.linalg.norm(d, axis=1).max() * 1e3))
Y = np.load(FP)['Y']; YV = Y[iv]
if A.get('paint', '1') == '1':
    CP, CN, CC = cloud(1500000); up = CP[:, 1] > lipY - .19; CP, CN, CC = CP[up], CN[up], CC[up]; hz = hairv(CP, CC); eyb = np.zeros(len(CP), bool)
    for r in (LE, RE):
        c = np.nanmean(Pu[r][:, :2], 0); eyb |= poly(CP[:, :2], c + (Pu[r][:, :2] - c) * 1.06) & (CP[:, 2] > .08)
    cloth = clothv(CP, CC); hcol = np.median(CC[hz], 0); print('hair', hcol.round())
    good = ~eyb & ~cloth; kF = cKDTree(CP[good]); CG, HG = CC[good], hz[good]; clothTop = cKDTree(CP[cloth][::4])
    for px in (2048,):
        base = np.asarray(Image.open(A['stock']).convert('RGB').resize((px, px), Image.LANCZOS)).astype(float); Q = np.full((px, px, 3), np.nan); NQ = np.zeros((px, px, 3)); uv = UV * px; NV = vn(Y, T)[iv]
        sk = skin[iv]; ft = F[sk[F].all(1) & ~own[F].any(1) & (YV[F][:, :, 1].max(1) > lipY - .22)]
        for t in ft:
            x, y = uv[t, 0], uv[t, 1]; x0, x1, y0, y1 = int(x.min()), int(np.ceil(x.max())), int(y.min()), int(np.ceil(y.max())); dd = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
            if abs(dd) < 1e-9 or x0 < 0 or y0 < 0 or x1 >= px or y1 >= px: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / dd; b_ = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / dd; c = 1 - a - b_
            k = (a > -.03) & (b_ > -.03) & (c > -.03)
            if k.any(): yy, xx = np.nonzero(k); B = np.stack([a[k], b_[k], c[k]], 1); Q[y0 + yy, x0 + xx] = B @ YV[t]; NQ[y0 + yy, x0 + xx] = B @ NV[t]
        cov = ~np.isnan(Q[..., 0]); q = Q[cov]; dq, ii = kF.query(q, k=3, workers=4); wt = 1 / (dq + .0002); wt /= wt.sum(1, keepdims=True); col = (CG[ii] * wt[..., None]).sum(1); hh = (HG[ii] * wt).sum(1); dq = dq[:, 0]
        col = col * (1 - hh[:, None]) + (hcol * .55 + .15 * col) * hh[:, None]   # (the scalp under the hair: the hair's own brown, so no skin shines through the curls)
        # the beard a good deal darker than the photo has it: the board's sun lifts it to skin otherwise (the lips are left alone: they are red, not dark)
        lq = col @ [.3, .59, .11]; red = ss(col[:, 0] / np.maximum(col[:, 1], 1), 1.5, 1.7) * (np.linalg.norm(q - np.nanmean(Pu[LIN], 0), axis=1) < .035); ref = float(A.get('skinlum', 172))
        col = col * (1 - (1 - np.clip(lq / ref, .25, 1) ** float(A.get('beard', .85))) * (1 - ss(q[:, 1], eyeY - .035, eyeY - .022)) * (1 - red))[:, None]
        dcl = clothTop.query(q, workers=4)[0]
        # beside the ear the sculpt's own ear is a few mm off: a texel far from the sculpt keeps the stock sheet, toned
        w = np.maximum(1 - ss(dq, .006, .014), ss(hh, .3, .8)) * ss(q[:, 1], lipY - .102, lipY - .084) * ss(dcl, .004, .012)
        inner = np.min([np.linalg.norm(q - np.nanmean(Pu[LIN], 0), axis=1)], 0) < .03; w = np.where(inner & (NQ[cov][:, 2] < .05), 0, w)   # (the mouth's inside keeps its own)
        for r in (LE, RE):   # the lid's own wet edge + the socket inside
            c = np.nanmean(Pu[r], 0); w = np.where((np.linalg.norm((q - c) * [1, 1, 0], axis=1) < .02) & (q[:, 2] < c[2] - .012) & (q[:, 2] > c[2] - .04), 0, w)
        WW = np.zeros((px, px)); WW[cov] = w; C = np.zeros((px, px, 3)); C[cov] = col
        lum = C @ [.3, .59, .11]; Ym = np.where(cov, Q[..., 1], 0); src = (WW > .95) & (lum > float(A.get('srclum', 140))) & (((Ym > lipY + .02) & (Ym < eyeY - .02)) | (Ym < lipY - .06))   # (cheeks + neck: skin, no beard)
        gain = np.median(C[src], 0) / np.median(base[src], 0); print(px, 'tone', gain.round(3), int(src.sum()))
        res = base * gain
        if 'tonemax' in A:   # (2026-12-24, the point guard: a dark stock sheet lifted to a lighter face blew the palms and soles out to white: what is brighter than his skin only goes tonemax over it)
            sk_ = np.median(C[src], 0); k_ = (res @ [.3, .59, .11]) / (sk_ @ [.3, .59, .11]); tm = float(A['tonemax']); k2 = np.where(k_ > 1, 1 + tm * np.tanh((k_ - 1) / tm), k_); mx_ = np.clip((k_ - 1) / .6, 0, .8)[..., None]
            res = (res * (k2 / np.maximum(k_, 1e-3))[..., None]) * (1 - mx_) + sk_ * k2[..., None] * mx_
        res = np.clip(res, 0, 255); keep = np.zeros((px, px), bool); keep[cov] = inner & (NQ[cov][:, 2] < .05); res[keep] = base[keep]
        # bleed the paint a few texels over the islands' edges
        i_ = distance_transform_edt(~cov, return_distances=False, return_indices=True); near = distance_transform_edt(~cov) < 5 * px / 1024; C = np.where((near & ~cov)[..., None], C[i_[0], i_[1]], C); WW = np.where(near & ~cov, WW[i_[0], i_[1]], WW)
        # (no bleed onto the eyeballs', the teeth's own islands)
        oth = np.zeros((px, px), bool)
        for t in F[~sk[F].all(1)]: x, y = uv[t, 0], uv[t, 1]; oth[max(0, int(y.min())):int(y.max()) + 1, max(0, int(x.min())):int(x.max()) + 1] = True
        WW[oth & ~cov] = 0; res[oth & ~cov] = base[oth & ~cov]; res = res * (1 - WW[..., None]) + C * WW[..., None]
        im = Image.fromarray(res.clip(0, 255).astype(np.uint8)); im.save(O + 'hi/skin_%s.jpg' % A['skin'], quality=92, subsampling=0); im.resize((1024, 1024), Image.LANCZOS).save(O + 'skin_%s.jpg' % A['skin'], quality=92, subsampling=0)
if A.get('hairs', '1') == '1':
    fc = SIM[(SUV[SF].mean(1)[:, 1] % 1 * (SIM.shape[0] - 1)).round().astype(int), (SUV[SF].mean(1)[:, 0] % 1 * (SIM.shape[1] - 1)).round().astype(int)].astype(float); mid = S[SF].mean(1); hf = hairv(mid, fc + 25) | (mid[:, 1] > eyeY + .10) | ((mid[:, 1] > eyeY) & (np.abs(mid[:, 0]) > .097))   # (a darker cut than the paint's: no skin along the hem; far out from the head the curls are hair whatever their colour)
    # vote over neighbours so the cut follows the hairline without specks; one piece only
    tt = cKDTree(mid); hf = hf[tt.query(mid, k=int(A.get('vote', 40)), workers=4)[1]].mean(1) > float(A.get('voteat', .8))
    # the strip of skin the sculpt's hem carries along the temples goes
    lt = (fc @ [.3, .59, .11])[tt.query(mid, k=9, workers=4)[1]].mean(1); hf &= ~((lt > float(A.get('hemlum', 105))) & (mid[:, 1] < eyeY + .09) & (np.abs(mid[:, 0]) < .1))
    sf = key3[SF]; e = np.sort(np.vstack([sf[:, [0, 1]], sf[:, [1, 2]], sf[:, [0, 2]]]), 1); f_ = np.tile(np.arange(len(sf)), 3); od = np.lexsort(e.T[::-1]); e, f_ = e[od], f_[od]; same = (e[1:] == e[:-1]).all(1); a_, b_ = f_[:-1][same], f_[1:][same]; k = hf[a_] & hf[b_]
    lb = sp.csgraph.connected_components(sp.coo_matrix((np.ones(k.sum()), (a_[k], b_[k])), shape=(len(sf),) * 2))[1]; big = np.bincount(lb[hf]).argmax(); hf &= lb == big; print('hair faces', hf.sum())
    import bpy
    u_, inv = np.unique(key3[SF[hf]], return_inverse=True); first = np.unique(key3, return_index=True)[1]; HP = S[first[u_]]; HFc = inv.reshape(-1, 3)
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('h'); me.from_pydata(HP.tolist(), [], HFc.tolist()); ob = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    md = ob.modifiers.new('d', 'DECIMATE'); md.ratio = float(A.get('hairtris', 7000)) / len(HFc); bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    me.calc_loop_triangles(); V = np.array([v.co for v in me.vertices]); lt_ = np.array([t.loops for t in me.loop_triangles]); lv = np.array([l.vertex_index for l in me.loops]); luv = np.array([q_.uv for q_ in me.uv_layers[0].data]); HN = vn(V, lv[lt_])
    # split by (vertex, uv), then paint the sheet from the sculpt
    kk = np.unique(np.round(np.c_[lv, luv * 1e5]), axis=0, return_index=True, return_inverse=True); ix, inv = kk[1], kk[2].reshape(-1); hp, hn, hu, hi_ = V[lv[ix]], HN[lv[ix]], np.c_[luv[ix][:, 0], 1 - luv[ix][:, 1]], inv[lt_]
    CP, CN, CC = cloud(900000, SF[hf]); kF = cKDTree(CP); px = 1024; Q = np.full((px, px, 3), np.nan); uv = hu * px
    for t in hi_:
        x, y = uv[t, 0], uv[t, 1]; x0, x1, y0, y1 = max(0, int(x.min())), min(px - 1, int(np.ceil(x.max()))), max(0, int(y.min())), min(px - 1, int(np.ceil(y.max()))); dd = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(dd) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / dd; b_ = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / dd; c = 1 - a - b_; k = (a > -.05) & (b_ > -.05) & (c > -.05)
        yy, xx = np.nonzero(k); Q[y0 + yy, x0 + xx] = np.stack([a[k], b_[k], c[k]], 1) @ hp[t]
    cov = ~np.isnan(Q[..., 0]); C = np.zeros((px, px, 3)); C[cov] = CC[kF.query(Q[cov], k=6, workers=4)[1]].mean(1); i_ = distance_transform_edt(~cov, return_distances=False, return_indices=True); C = C[i_[0], i_[1]]
    # the grey smears (the photo's backdrop between the curls) take the hair's own brown
    med = np.median(CC, 0); sat = C[..., 0] - C[..., 2]; g_ = np.clip((14 - sat) / 8, 0, 1)[..., None]; C = C * (1 - g_) + med * (C @ [.3, .59, .11] / (med @ [.3, .59, .11])).clip(.4, 1.2)[..., None] * g_
    src = open(R + 'bake-mpfb.py').read(); ns = {'np': np}; exec(src[src.index('def write_hair_glb('):src.index('def bake_hair_styles(')], ns)
    hj, _ = glb(R + 'charactercreation/hair/mh/mh_afro01.glb'); ref = hj['nodes'][0]['extras']['ewHairRef']; bio = io.BytesIO(); Image.fromarray(C.clip(0, 255).astype(np.uint8)).save(bio, 'PNG')
    ns['write_hair_glb'](O + A['hair'] + '.glb', hp, hn, hu, hi_, bio.getvalue(), ref, A['hair']); print('hair', len(hp), 'vertices', len(hi_), 'triangles', os.path.getsize(O + A['hair'] + '.glb') // 1024, 'KB')
