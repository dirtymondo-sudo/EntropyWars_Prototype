#!/usr/bin/env python3
"""THE NECKLINES (2026-12-22, mondo: "all of these heads that are all jagged at the neckline, can we diagnose and fix all of
those? ... male and female"): the last step of bake-outfit.py, on a written ewm_t2<unit>_outfit.glb (numpy + scipy, no Blender).

    python3 -I bake-necks.py --bodies charactercreation/mpfb --src <dir of outfits as bake-outfit.py wrote them> --out charactercreation/wear [--only nun,witch]

What was wrong, two faults in the same place:
  1. THE SKIN: a skin triangle with ONE hidden corner is not drawn, and every neck vertex was always shown, so the neck ended in a
     row of whole triangles. Meshy's collars are narrower than the MPFB neck, so that saw edge stood OUTSIDE the collar.
  2. THE CLOTH: the cut that took Meshy's own neck and chest out of the clothes followed whole triangles: teeth along the cloth's edge.
What this does, round the neck, chest top and shoulders only (NECK_*):
  - scraps the cut left floating go; small holes are closed in the colour beside them; teeth go; a ragged edge is cut into short
    pieces and smoothed (a clean edge keeps its corners: only where the edge turns back and forth);
  - cloth sunk in the neck comes out to just over the skin, layers kept in their order, on each of the five bodies;
  - the skin goes on under the cloth for a few rings, so its own edge is never seen.
A unit's own settings: UNITS below. A file is marked `neck` when done; run it on the unmarked file."""
import argparse, glob, io, json, os, re, struct, sys
import numpy as np
from scipy.spatial import cKDTree

BODIES = ('male', 'female', 'heavy', 'thin', 'short')
D = dict(lo=0.30, hi=0.20, halfw=0.24,         # the region: metres under / over the neck's base, half its width
         turn0=2.2, turn1=4.0, win=0.045,      # an edge is ragged when it turns more than this (radians) within `win` each way
         sigma=0.030, rounds=1, seg=0.008,     # the smoothing length, the length of an edge piece
         gap=0.005,                            # cloth over the neck's skin: the least
         rings=2, fitlo=0.15, skinlo=0.21, fitw=0.15, skinw=0.135, edge=0.08, patch=60, scrap=60, scrapsize=0.07, hole=0.22, ears=3, smooth=True, fit=True, skin=True, slivers=False, tuck=None, bare=None, sunk=None, cut=None, cutr=0.12)
UNITS = {
    'priest': dict(hole=0), 'nun': dict(tuck=(-0.06, 0.06)),
    'homosapien': dict(sigma=0.045), 'overlord': dict(sigma=0.05), 'mushroomgirl': dict(sigma=0.05, turn0=1.6, turn1=3.0), 'catgirl': dict(edge=9, sigma=0.045, fitw=0.22, skinw=0.2),
    'superherof': dict(cut=(0.055, 0.055)), 'superhero': dict(cut=(0.045, 0.06)), 'swordfighter': dict(cut=(0.0, 0.02)), 'vampire': dict(cut=(0.0, 0.015), cutr=0.135),
    'politician': dict(cut=(0.045, 0.075)),
    'professor': dict(slivers=True), 'zombie': dict(slivers=True),
    'halfdemonf': dict(sunk=(-0.145, -0.32), skinw=0.27, edge=9, skinlo=0.24, fitlo=0.32, fitw=0.21), 'necromancer': dict(edge=9, skinw=0.2, skinlo=0.24, fitlo=0.30, fitw=0.17), 'glitch': dict(skinw=0.2),
    'demoness': dict(edge=9, sunk=(-0.165, -0.255), fitlo=0.32, skinlo=0.26, skinw=0.2), 'demonprincess': dict(skinw=0.2),
    'barbarianf': dict(ears=0, smooth=False), 'cowgirl': dict(skinlo=0.09, skinw=0.1), 'cultleader': dict(bare=(0.07, -0.19)),
    'fallenangel': dict(edge=9, sunk=(-0.165, -0.27)),
    'piratef': dict(sunk=(-0.165, -0.25)),
    'kifighter': dict(fitlo=0.27, skinlo=0.24, bare=(0.036, -0.2)), 'hippief': dict(fitlo=0.23),       # (a V down to the breast bone)
}


def read_glb(path):
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]
    j = json.loads(d[20:20 + n]); b = d[28 + n:]
    return j, b
DT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; dt = np.dtype(DT[a['componentType']]); c = NC[a['type']]
    o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or dt.itemsize * c
    if st == dt.itemsize * c: return np.frombuffer(b, dt, a['count'] * c, o).reshape(-1, c).copy()
    return np.stack([np.frombuffer(b, dt, c, o + k * st) for k in range(a['count'])])


def limbs(names, weight):
    return {s: (weight(lambda n: n in (s + 'Arm', s + 'ForeArm', s + 'Hand') or n.endswith('_' + s[0].lower())), weight(lambda n: n == s + 'Shoulder')) for s in ('Left', 'Right')}
def posed(P, arm, piv, up, lift):
    """points with the arms swung `up` degrees (minus = down at the sides), the shoulders `lift`: linear skinning, as the game does it"""
    out = P.copy()
    for s, (wa, ws) in arm.items():
        sg = np.sign(piv[s + 'Arm'][0]); rot = lambda Q, c, deg: (Q - c) @ (lambda a: np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]]))(np.radians(deg) * sg) + c
        sh = rot(P, piv[s + 'Shoulder'], lift); c2 = rot(piv[s + 'Arm'][None], piv[s + 'Shoulder'], lift)[0]
        ar = rot(sh, c2, up); out += (sh - P) * ws[:, None] + (ar - P) * wa[:, None]
    return out

class Body:
    def __init__(self, path):
        j, b = read_glb(path); p = j['meshes'][0]['primitives'][0]; A = p['attributes']
        self.P = acc(j, b, A['POSITION']).astype(float); self.base = acc(j, b, A['_BASE_INDEX'])[:, 0].round().astype(int)
        self.F = acc(j, b, p['indices']).reshape(-1, 3).astype(int)
        J = acc(j, b, A['JOINTS_0']); W = acc(j, b, A['WEIGHTS_0']); nm = [j['nodes'][i]['name'] for i in j['skins'][0]['joints']]
        w = lambda k: (W * (J == nm.index(k))).sum(1)
        self.head, self.neck = w('Head'), w('neck')
        # the arms' joints + how much of each vertex goes with the arm / the shoulder of each side: for the poses the skin is checked in
        ib = acc(j, b, j['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4); self.piv = {n: np.linalg.inv(ib[i].T)[:3, 3] for i, n in enumerate(nm)}
        self.arm = limbs(nm, lambda g: (W * np.isin(J, [i for i, n in enumerate(nm) if g(n)])).sum(1))
        # the drawn skin only: hm08's body is indices under 13380 (the rest = eyes, teeth, tongue ..)
        self.skin = self.base < 13380
        self.F = self.F[self.skin[self.F].all(1)]
        _, self.weld = np.unique(np.round(self.P, 5), axis=0, return_inverse=True); self.weld = self.weld.reshape(-1)
        self.wskin = np.zeros(self.weld.max() + 1, bool); self.wskin[self.weld[self.F]] = True
        fn = np.cross(self.P[self.F[:, 1]] - self.P[self.F[:, 0]], self.P[self.F[:, 2]] - self.P[self.F[:, 0]])
        N = np.zeros((self.weld.max() + 1, 3))
        for k in range(3): np.add.at(N, self.weld[self.F[:, k]], fn)
        N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; self.N = N[self.weld]
        nk = (self.neck > 0.6) & (self.head < 0.3); y = self.P[nk, 1]
        self.base_y = np.percentile(y, 10); self.top_y = np.percentile(y, 98); self.cz = self.P[nk, 2].mean()
        ear = [[] for _ in range(self.weld.max() + 1)]
        self.edges = np.unique(np.sort(np.concatenate([self.weld[self.F[:, [0, 1]]], self.weld[self.F[:, [1, 2]]], self.weld[self.F[:, [2, 0]]]]), axis=1), axis=0)
        # the skin as points (each triangle cut in 10) + the triangle's smooth normals: the nearest one is close enough (3 mm)
        sel = self.F[(np.abs(self.P[self.F][:, :, 0]) < 0.42).all(1) & (self.P[self.F][:, :, 1] > self.base_y - 0.45).all(1)]
        bc = np.array([(a, c, 4 - a - c) for a in range(5) for c in range(5 - a)]) / 4.0
        self.S = np.einsum('kc,tcd->tkd', bc, self.P[sel]).reshape(-1, 3); self.SN = np.einsum('kc,tcd->tkd', bc, self.N[sel]).reshape(-1, 3)
        self.SN /= np.linalg.norm(self.SN, axis=1, keepdims=True) + 1e-12
        self.tree = cKDTree(self.S)
        # the neck as a pipe: its axis by height, its radius by height and angle (the skin that is not the head's)
        hd = np.einsum('kc,tc->tk', bc, self.head[sel]).reshape(-1) < 0.5; q = self.S[hd & (np.abs(self.S[:, 0]) < 0.12)]
        self.ys = np.arange(self.base_y - 0.03, self.top_y + 0.06, 0.01); nq = q[(q[:, 1] > self.base_y + 0.01)]; ax = []
        for y in self.ys:
            m = np.abs(nq[:, 1] - np.clip(y, self.base_y + 0.02, self.top_y - 0.03)) < 0.012; ax.append((nq[m, 2].min() + nq[m, 2].max()) / 2 if m.any() else np.nan)
        ax = np.array(ax); ax[np.isnan(ax)] = np.nanmean(ax); self.ax = np.convolve(np.pad(ax, 2, 'edge'), np.ones(5) / 5, 'valid'); nth = 36; R = np.full((len(self.ys), nth), np.nan)
        zc = np.interp(q[:, 1], self.ys, self.ax); r = np.hypot(q[:, 0], q[:, 2] - zc); th = ((np.arctan2(q[:, 0], q[:, 2] - zc) / (2 * np.pi)) % 1 * nth).astype(int) % nth
        for i, y in enumerate(self.ys):
            for k in range(nth):
                m = (np.abs(q[:, 1] - y) < 0.008) & (th == k)
                if m.any(): R[i, k] = np.percentile(r[m], 90)
        for i in range(1, len(self.ys)): R[i] = np.where(np.isnan(R[i]), R[i - 1], R[i])
        R = np.where(np.isnan(R), np.nanmedian(R), R); self.R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    def pipe(self, Q):
        """how far inside the neck's skin, sideways from its axis (+ = inside), and that direction"""
        zc = np.interp(Q[:, 1], self.ys, self.ax); v = np.stack([Q[:, 0], 0 * zc, Q[:, 2] - zc], 1); r = np.linalg.norm(v, axis=1); nth = self.R.shape[1]
        t = (np.arctan2(v[:, 0], v[:, 2]) / (2 * np.pi)) % 1 * nth - 0.5; k = np.floor(t).astype(int); a = t - k; i = np.clip(np.round((Q[:, 1] - self.ys[0]) / 0.01).astype(int), 0, len(self.ys) - 1)
        return self.R[i, k % nth] * (1 - a) + self.R[i, (k + 1) % nth] * a - r, v / (r[:, None] + 1e-6), r
    def signed(self, Q):
        """signed distance off the skin + the skin's normal there (the mean of the nearest few)"""
        d, i = self.tree.query(Q, k=6); w = 1 / (d + 0.004) ** 2; w /= w.sum(1, keepdims=True)
        n = (self.SN[i] * w[:, :, None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        p = (self.S[i] * w[:, :, None]).sum(1)
        return ((Q - p) * n).sum(1), n, d[:, 0]


class Cloth:
    """the outfit: one row a vertex, float attributes blended as rows, joints as weights over the bones"""
    def __init__(self, path):
        self.j, b = read_glb(path); self.bin = b
        pr = self.j['meshes'][0]['primitives']; assert len(pr) == 1, path
        A = pr[0]['attributes']; g = lambda k: acc(self.j, b, A[k])
        self.wear = self.j['nodes'][0]['extras']['ewWear']; self.dq = self.wear['dq']
        nb = len(self.wear['bones']); P = g('POSITION').astype(float); n = len(P)
        J = g('_J'); W = g('_W') / 255.0; M = np.zeros((n, nb)); np.add.at(M, (np.arange(n)[:, None], J), W)
        self.X = {'UV': g('TEXCOORD_0').astype(float), 'N': g('_N') / 127.0, 'W': M, 'G': g('_G') / 255.0}
        for bd in BODIES: self.X[bd] = P if bd == 'male' else P + g('_D_' + bd.upper()) * self.dq
        self.F = acc(self.j, b, pr[0]['indices']).reshape(-1, 3).astype(int)
    def colour(self, uv):
        if not hasattr(self, 'px'):
            from PIL import Image
            v = self.j['bufferViews'][self.j['images'][0]['bufferView']]; o = v.get('byteOffset', 0); self.px = np.asarray(Image.open(io.BytesIO(self.bin[o:o + v['byteLength']])).convert('RGB')).astype(float) / 255
        h, w = self.px.shape[:2]; return self.px[((uv[:, 1] % 1) * (h - 1)).astype(int), ((uv[:, 0] % 1) * (w - 1)).astype(int)]
    def weld(self, bd):
        _, w = np.unique(np.round(self.X[bd], 5), axis=0, return_inverse=True); return w.reshape(-1)
    def add(self, rows):   # rows: list of {vertex: weight}
        n0 = len(self.X['UV'])
        for k in self.X: self.X[k] = np.vstack([self.X[k], np.array([sum(self.X[k][v] * w for v, w in r.items()) for r in rows])]) if rows else self.X[k]
        return n0
    def write(self, path):
        used = np.unique(self.F); re_ = np.full(len(self.X['UV']), -1); re_[used] = np.arange(len(used)); F = re_[self.F]
        X = {k: v[used] for k, v in self.X.items()}; n = len(used)
        top = np.argsort(-X['W'], axis=1)[:, :4]; W = np.take_along_axis(X['W'], top, 1); W /= W.sum(1, keepdims=True) + 1e-12
        if top.shape[1] < 4: top = np.pad(top, ((0, 0), (0, 4 - top.shape[1]))); W = np.pad(W, ((0, 0), (0, 4 - W.shape[1])))
        wq = np.round(W * 255).astype(int); wq[:, 0] += 255 - wq.sum(1); top = np.where(wq > 0, top, 0)
        N = X['N'] / (np.linalg.norm(X['N'], axis=1, keepdims=True) + 1e-9)
        j = self.j; chunks, views, accs = [], [], []
        def view(data):
            off = sum(len(c) for c in chunks); chunks.append(data + b'\0' * (-len(data) % 4)); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}); return len(views) - 1
        def put(arr, ct, typ, mm=False):
            a = {'bufferView': view(np.ascontiguousarray(arr).tobytes()), 'componentType': ct, 'count': int(len(arr)), 'type': typ}
            if mm: a['min'] = [float(x) for x in arr.min(0)]; a['max'] = [float(x) for x in arr.max(0)]
            accs.append(a); return len(accs) - 1
        at = {'POSITION': put(X['male'].astype(np.float32), 5126, 'VEC3', True), 'TEXCOORD_0': put(X['UV'].astype(np.float32), 5126, 'VEC2'),
              '_N': put(np.clip(np.round(N * 127), -127, 127).astype(np.int8), 5120, 'VEC3'), '_J': put(top.astype(np.uint8), 5121, 'VEC4'),
              '_W': put(np.clip(wq, 0, 255).astype(np.uint8), 5121, 'VEC4'), '_G': put(np.clip(np.round(X['G'] * 255), 0, 255).astype(np.uint8), 5121, 'SCALAR')}
        for bd in BODIES[1:]: at['_D_' + bd.upper()] = put(np.clip(np.round((X[bd] - X['male']) / self.dq), -32767, 32767).astype(np.int16), 5122, 'VEC3')
        for im in j.get('images', []):
            v = j['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); im['bufferView'] = view(self.bin[o:o + v['byteLength']])
        pr = j['meshes'][0]['primitives'][0]; pr['attributes'] = at
        pr['indices'] = put(F.reshape(-1, 1).astype(np.uint16 if n < 65536 else np.uint32), 5123 if n < 65536 else 5125, 'SCALAR')
        j['accessors'], j['bufferViews'] = accs, views; blob = b''.join(chunks); j['buffers'] = [{'byteLength': len(blob)}]
        js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
        with open(path, 'wb') as fh:
            fh.write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob))); fh.write(struct.pack('<II', len(js), 0x4E4F534A)); fh.write(js)
            fh.write(struct.pack('<II', len(blob), 0x004E4942)); fh.write(blob)


def open_edges(Fw):
    """directed edges (a, b, face, corner) no other face shares, on welded ids"""
    E = np.concatenate([Fw[:, [0, 1]], Fw[:, [1, 2]], Fw[:, [2, 0]]]); f = np.tile(np.arange(len(Fw)), 3); c = np.repeat(np.arange(3), len(Fw))
    key = np.sort(E, axis=1); _, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True); o = cnt[inv.reshape(-1)] == 1
    return E[o], f[o], c[o]

def comps(Fw, n):
    p = np.arange(n)
    def fd(i):
        while p[i] != i: p[i] = p[p[i]]; i = p[i]
        return i
    for a, b, c in Fw:
        x = fd(a); p[fd(b)] = x; p[fd(c)] = x
    return np.array([fd(i) for i in range(n)])

def chains(E):
    """the open edges as runs of welded ids: a run ends where it meets a point with more than two open edges"""
    nb = {}
    for a, b in E: nb.setdefault(int(a), []).append(int(b)); nb.setdefault(int(b), []).append(int(a))
    seen, out = set(), []
    ends = [v for v in nb if len(nb[v]) != 2]
    def walk(a, b):
        r = [a, b]; seen.add(frozenset((a, b)))
        while len(nb[r[-1]]) == 2 and r[-1] != r[0]:
            c = [x for x in nb[r[-1]] if frozenset((r[-1], x)) not in seen]
            if not c: break
            seen.add(frozenset((r[-1], c[0]))); r.append(c[0])
        return r
    for v in ends:
        for b in nb[v]:
            if frozenset((v, b)) not in seen: out.append(walk(v, b))
    for v in nb:
        for b in nb[v]:
            if frozenset((v, b)) not in seen: out.append(walk(v, b))
    return out


def necks(c, B, gender, o, log):
    b = B[gender]; by, top = b.base_y, b.top_y
    def region(Q): return (Q[:, 1] > by - o['lo']) & (Q[:, 1] < by + o['hi']) & (np.abs(Q[:, 0]) < o['halfw'])
    st = {}
    def drop_faces(m): c.F = c.F[~m]
    good = lambda Fw: (Fw[:, 0] != Fw[:, 1]) & (Fw[:, 1] != Fw[:, 2]) & (Fw[:, 0] != Fw[:, 2])
    w = c.weld(gender); c.F = c.F[good(w[c.F])]
    if o['slivers']:      # Meshy's own neck left needles behind: triangles a hand long and a few millimetres wide
        T = c.X[gender][c.F]; L = np.linalg.norm(T - np.roll(T, 1, 1), axis=2).max(1); high = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / L
        m = (L > 0.12) & (high < 0.09 * L) & (T[:, :, 1].max(1) > by - 0.1) & (np.abs(T[:, :, 0]).min(1) < 0.12); st['slivers'] = int(m.sum()); drop_faces(m)
    if o['tuck']:        # hair cut off at the shoulder (open, torn tops) goes in under the collar there: (dark cloth in front, height of the bend, how far)
        X0 = c.X[gender] - [0, by, b.cz]; col = c.colour(c.X['UV']); m = (col.max(1) < 0.35) & (col[:, 0] > col[:, 2] + 0.04) & (X0[:, 2] > 0.02) & (np.abs(X0[:, 0]) > 0.028) & (np.abs(X0[:, 0]) < 0.14) & (X0[:, 1] < 0.03)
        at = np.zeros(w.max() + 1, bool); at[w[m]] = True; t = np.clip((X0[:, 1] - o['tuck'][0]) / 0.05, 0, 1) * at[w]; st['tucked'] = int((t > 0).sum())
        for bd in BODIES: c.X[bd] = c.X[bd] - np.stack([0 * t, 0.015 * t, o['tuck'][1] * t], 1)
    # ---- a torn collar cut level: `cut` = (height over the neck's base at its front, at its back)
    if o['cut']:
        X0 = c.X[gender]; z = X0[:, 2] - b.cz; h = by + o['cut'][0] + (o['cut'][1] - o['cut'][0]) * np.clip(0.5 - z / 0.14, 0, 1); e_ = X0[:, 1] - h
        here = (np.hypot(X0[:, 0], np.where(z > 0, z * 0.55, z)) < o['cutr'])[c.F].any(1); up = e_[c.F] > 0; k = up.sum(1); F = c.F; nf = [F[~here | (k == 0)]]; rows, pts = [], []; n0 = len(X0)
        for f, u in zip(F[here & (k > 0) & (k < 3)], up[here & (k > 0) & (k < 3)]):
            if u.sum() == 2: r = int(np.nonzero(~u)[0][0])
            else: r = int(np.nonzero(u)[0][0])
            p0, p1, p2 = int(f[r]), int(f[(r + 1) % 3]), int(f[(r + 2) % 3]); ids = []
            for q_ in (p1, p2): t = e_[p0] / (e_[p0] - e_[q_]); ids.append(n0 + len(rows)); rows.append({p0: 1 - t, q_: t})
            pts += [(p0, ids[0], ids[1])] if u.sum() == 2 else [(ids[0], p1, p2), (ids[0], p2, ids[1])]
        st['cut'] = int((here & (k > 0)).sum()); c.add(rows); c.F = np.vstack(nf + ([np.array(pts)] if pts else [])); w = c.weld(gender); c.F = c.F[good(w[c.F])]
    # ---- the scraps: a small open sheet by itself in the region
    def scraps():
        Q = c.X[gender]; Fw = w[c.F]; lab = comps(Fw, w.max() + 1)[Fw[:, 0]]; E, f, _ = open_edges(Fw); nop = np.bincount(f, minlength=len(Fw)); m = np.zeros(len(Fw), bool); k = 0
        for l, cnt in zip(*np.unique(lab, return_counts=True)):
            if cnt >= o['scrap']: continue
            i = lab == l; q = Q[c.F[i]].reshape(-1, 3); ext = np.ptp(q, axis=0).max()
            if region(q).mean() > 0.6 and nop[i].sum() >= max(3, 0.35 * cnt) and (ext < o['scrapsize'] or cnt < 12): m |= i; k += 1
        drop_faces(m); return k
    st['scraps'] = scraps()
    if o['smooth']:
        # ---- the teeth: a face with two open edges
        nt = 0
        for _ in range(o['ears']):
            Fw = w[c.F]; E, f, _c = open_edges(Fw); two = np.bincount(f, minlength=len(Fw)) >= 2; m = two & region(c.X[gender][c.F].mean(1))
            if not m.any(): break
            nt += int(m.sum()); drop_faces(m)
        st['teeth'] = nt; st['scraps'] += scraps()
        # ---- the small holes: a short closed run is closed in the colour of the face beside it
        Fw = w[c.F]; E, f, cc = open_edges(Fw); rep = np.zeros(w.max() + 1, int); rep[w] = np.arange(len(w)); nh = 0; newF, rows = [], []
        dirn = {(int(a), int(d)): int(fi) for (a, d), fi in zip(E, f)}
        for r in chains(E):
            if r[0] != r[-1] or len(r) < 4: continue
            q = c.X[gender][rep[r]]; per = np.linalg.norm(np.diff(q, axis=0), axis=1).sum()
            if per > o['hole'] or not region(q).all(): continue
            if (r[0], r[1]) in dirn: r = r[::-1]          # (wound against its neighbours)
            r = r[:-1]; fi = dirn.get((r[1], r[0])) if (r[1], r[0]) in dirn else None
            if fi is None: continue
            fs_ = [dirn[(b_, a_)] for a_, b_ in zip(r, r[1:] + r[:1]) if (b_, a_) in dirn]; us = c.X['UV'][c.F[fs_]].mean(1); cs = c.colour(us); uv = us[np.argmin(np.abs(cs - np.median(cs, 0)).sum(1))]; base = len(c.X['UV']) + len(rows)
            for v in r: rows.append((int(rep[v]), uv))
            rows.append((tuple(int(rep[v]) for v in r), uv)); mid = base + len(r)
            for k in range(len(r)): newF.append((base + k, base + (k + 1) % len(r), mid))
            nh += 1
        if rows:
            n0 = c.add([{v: 1.0} if isinstance(v, int) else {x: 1.0 / len(v) for x in v} for v, _ in rows]); c.X['UV'][n0:] = np.array([u for _, u in rows]); c.F = np.vstack([c.F, np.array(newF)])
            w = c.weld(gender); c.F = c.F[good(w[c.F])]
        st['holes'] = nh
        # ---- short edge pieces: an open edge over `seg` in the region is cut, its face with it
        for _ in range(6):
            Fw = w[c.F]; E, f, cc = open_edges(Fw); Q = c.X[gender]; a = c.F[f, cc]; d = c.F[f, (cc + 1) % 3]
            L = np.linalg.norm(Q[a] - Q[d], axis=1); s = np.nonzero((L > o['seg'] * 1.5) & region((Q[a] + Q[d]) / 2))[0]
            _, k = np.unique(f[s], return_index=True); s = s[k]          # (one edge a face a round)
            if not len(s): break
            n0 = c.add([{int(x): 0.5, int(y): 0.5} for x, y in zip(a[s], d[s])]); e = c.F[f[s], (cc[s] + 2) % 3]; nw = n0 + np.arange(len(s))
            c.F[f[s]] = np.stack([a[s], nw, e], 1); c.F = np.vstack([c.F, np.stack([nw, d[s], e], 1)]); w = c.weld(gender); c.F = c.F[good(w[c.F])]
        # ---- the smoothing: along each run, by length; full only where the run turns back and forth
        Fw = w[c.F]; E, f, cc = open_edges(Fw); nw_ = w.max() + 1; rep = np.zeros(nw_, int); rep[w] = np.arange(len(w)); QW = {bd: c.X[bd][rep] for bd in BODIES}; mv = {bd: np.zeros((nw_, 3)) for bd in BODIES}
        fixed = np.zeros(nw_, bool); ragged = 0.0; total = 0.0
        for r in chains(E):
            r = np.array(r); q = QW[gender][r]
            if not region(q).any() or len(r) < 4: continue
            closed = r[0] == r[-1]; seg = np.linalg.norm(np.diff(q, axis=0), axis=1); s = np.concatenate([[0], np.cumsum(seg)]); tot = s[-1]
            if tot < 0.03: continue
            dv = np.diff(q, axis=0) / (seg[:, None] + 1e-9)
            if closed: t = np.arccos(np.clip((dv * np.roll(dv, 1, 0)).sum(1), -1, 1)); pos = s[:-1]; idx = r[:-1]
            else: t = np.concatenate([[0], np.arccos(np.clip((dv[1:] * dv[:-1]).sum(1), -1, 1)), [0]]); pos = s; idx = r
            dd = np.abs(pos[:, None] - pos[None]);
            if closed: dd = np.minimum(dd, tot - dd)
            turn = (t[None] * (dd < o['win'])).sum(1); a = np.clip((turn - o['turn0']) / (o['turn1'] - o['turn0']), 0, 1); a = a * a * (3 - 2 * a)
            ln = np.zeros(len(pos)); sg = seg if closed else np.concatenate([seg, [0]]); ln += sg / 2; ln += np.roll(sg, 1) / 2
            G1 = np.exp(-0.5 * (dd / 0.012) ** 2) * ln[None]; a = (G1 * a[None]).sum(1) / G1.sum(1)
            qr = QW[gender][idx]; fade = np.clip((qr[:, 1] - (by - o['lo'])) / 0.03, 0, 1) * np.clip(((by + o['hi']) - qr[:, 1]) / 0.03, 0, 1) * np.clip((o['halfw'] - np.abs(qr[:, 0])) / 0.03, 0, 1)
            a = a * fade; ragged += (a * ln).sum(); total += ln.sum()
            sig = np.full(len(pos), o['sigma'])
            if not closed: sig = np.minimum(sig, np.maximum(np.minimum(pos, tot - pos), 1e-4) / 1.5)     # (its ends stay)
            G = np.exp(-0.5 * (dd / sig[:, None]) ** 2) * ln[None]; G /= G.sum(1, keepdims=True) + 1e-12
            for bd in BODIES:
                x = QW[bd][idx]; y = G @ x; y = y + (y - G @ y) * 0.6     # (the smoothed run without its shrink)
                mv[bd][idx] = (y - x) * a[:, None]
            fixed[idx] = True
        st['ragged'] = '%.2f of %.2f m' % (ragged, total)
        # the cloth behind the edge goes with it (3 rings, less each), so no face turns over
        ed = np.unique(np.sort(np.concatenate([Fw[:, [0, 1]], Fw[:, [1, 2]], Fw[:, [2, 0]]]), axis=1), axis=0); ed = np.vstack([ed, ed[:, ::-1]])
        lv = np.full(nw_, 9); lv[fixed] = 0
        for k in range(3):
            t = ed[lv[ed[:, 0]] == k, 1]; t = t[lv[t] == 9]; lv[t] = k + 1
        free = (lv > 0) & (lv < 9); deg = np.bincount(ed[:, 0], minlength=nw_)
        for bd in BODIES:
            u = mv[bd]
            for _ in range(25):
                s_ = np.zeros_like(u); np.add.at(s_, ed[:, 0], u[ed[:, 1]]); u[free] = (s_[free] / deg[free][:, None]) * 0.97
            c.X[bd] = c.X[bd] + u[w]
        w = c.weld(gender); c.F = c.F[good(w[c.F])]
    # ---- the cloth over the neck's skin
    if o['fit']:
        w = c.weld(gender); nw_ = w.max() + 1; rep = np.zeros(nw_, int); rep[w] = np.arange(len(w)); Fw = w[c.F]; used = np.zeros(nw_, bool); used[np.unique(Fw)] = True
        ed = np.unique(np.sort(np.concatenate([Fw[:, [0, 1]], Fw[:, [1, 2]], Fw[:, [2, 0]]]), axis=1), axis=0); ed = np.vstack([ed, ed[:, ::-1]]); deg = np.maximum(np.bincount(ed[:, 0], minlength=nw_), 1)
        # (lower than the neck only the cloth near an open edge or near skin that shows need clear the body: elsewhere the skin is hidden)
        oe = np.unique(open_edges(Fw)[0]); hid0 = np.zeros(20000, bool)
        for a_, z_ in c.wear['del']: hid0[a_:z_ + 1] = True
        sv = b.skin & ~hid0[b.base] & (b.head < 0.5) & (np.abs(b.P[:, 0]) < 0.17) & (b.P[:, 1] > by - 0.3)
        for bd in BODIES:
            bb = B[bd]; Q = c.X[bd][rep]; y0 = bb.base_y; lo, hw_ = o['fitlo'], o['fitw']
            z = np.nonzero(used & (Q[:, 1] > y0 - lo) & (Q[:, 1] < bb.top_y + 0.05) & (np.abs(Q[:, 0]) < hw_))[0]
            if not len(z): continue
            d, n, far = bb.signed(Q[z]); 
            # in the neck itself (above its base) the way out is sideways from its axis: a collar far too narrow kept its round shape
            need_, dr, r = bb.pipe(Q[z]); k = np.clip((Q[z, 1] - (y0 - 0.02)) / 0.04, 0, 1) * np.clip((0.13 - r) / 0.03, 0, 1); k = k * k * (3 - 2 * k)
            d = np.where(k > 0, d * (1 - k) - need_ * k, d); n = n * (1 - k)[:, None] + dr * k[:, None]
            by_edge = np.clip((0.07 - cKDTree(Q[oe]).query(Q[z])[0]) / 0.035, 0, 1) if len(oe) else np.zeros(len(z)); by_edge = np.maximum(by_edge, k)
            if sv.any(): by_edge = np.maximum(by_edge, np.clip((0.065 - cKDTree(bb.P[sv]).query(Q[z])[0]) / 0.03, 0, 1))
            ok = d > -0.075; z, d, n, by_edge = z[ok], d[ok], n[ok], by_edge[ok]
            # what the cloth lacks here, the most of it within 2.5 cm, evened out: every layer at one place moves by the same, so
            # collars keep their shape and coats stay over shirts (a layer far over the deepest one moves less)
            t = cKDTree(Q[z]); nbr = t.query_ball_point(Q[z], 0.025); need = np.maximum(0, o['gap'] - d)
            f = np.array([need[i].max() for i in nbr]); m = np.array([d[i].min() for i in nbr])
            for _ in range(3): f = np.array([f[i].mean() for i in nbr]); n = np.array([n[i].mean(0) for i in nbr])
            n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
            f = np.maximum(f * (1 - 0.35 * np.clip((d - m) / 0.05, 0, 1)), 0)
            fade = np.clip((Q[z, 1] - (y0 - lo)) / 0.05, 0, 1) * np.clip((hw_ - np.abs(Q[z, 0])) / 0.04, 0, 1) * np.clip((bb.top_y + 0.05 - Q[z, 1]) / 0.03, 0, 1)
            fade = fade * by_edge; u = np.zeros((nw_, 3)); u[z] = n * (f * fade)[:, None]
            d2, n2, _f = bb.signed(Q[z] + u[z]); d2 = np.where(d2 < -0.012, 9, d2); u[z] += n2 * (np.maximum(0, o['gap'] - d2) * fade)[:, None]     # (what is still under the skin)
            if bd == gender: st['out'] = '%d by up to %.0f mm' % ((np.linalg.norm(u, axis=1) > 0.001).sum(), 1000 * np.linalg.norm(u, axis=1).max())
            c.X[bd] = c.X[bd] + u[w]
    # ---- the skin goes on under the cloth
    if o['skin']:
        hid = np.zeros(20000, bool)
        for a, z in c.wear['del']: hid[a:z + 1] = True
        h = hid[b.base]; nb = b.weld.max() + 1; hw = np.zeros(nb, bool); hw[b.weld[b.skin & h]] = True; rp = np.zeros(nb, int); rp[b.weld] = np.arange(len(b.weld)); q = b.P[rp]
        rg = (q[:, 1] > by - o['skinlo']) & (q[:, 1] < top + 0.05) & (np.abs(q[:, 0]) < o['skinw'])
        Q = c.X[gender]; T = Q[c.F]; cen = T.mean(1); near = (np.abs(cen[:, 0]) < 0.3) & (cen[:, 1] > by - 0.3) & (cen[:, 1] < top + 0.15); T = T[near]
        TN = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); TN /= np.linalg.norm(TN, axis=1, keepdims=True) + 1e-12
        def out(pt, n, lo, hi, front=-2):   # cloth on the line pt + d n, lo < d < hi (`front`: only cloth that looks the same way as the skin)
            e1, e2, s0 = T[:, 1] - T[:, 0], T[:, 2] - T[:, 0], pt - T[:, 0]; pv = np.cross(n, e2); det = (e1 * pv).sum(1); iv = 1 / np.where(np.abs(det) < 1e-14, 1e-14, det)
            uu = (s0 * pv).sum(1) * iv; qv = np.cross(s0, e1); vv = (n * qv).sum(1) * iv; dd = (e2 * qv).sum(1) * iv
            return ((uu > -0.01) & (vv > -0.01) & (uu + vv < 1.01) & (dd > lo) & (dd < hi) & ((TN @ n) > front)).any()
        # skin with no cloth over it is shown as far as it runs, skin under cloth for `rings` more; never skin that stands through it
        e = np.vstack([b.edges, b.edges[:, ::-1]]); cost = np.where(hw, 99, 0); shown = 0; state = {}
        for _ in range(60):
            m = hw[e[:, 1]] & ~hw[e[:, 0]] & rg[e[:, 1]]; best = {}
            for x, v in zip(e[m, 0], e[m, 1]): best[v] = min(best.get(v, 99), cost[x])
            add = []
            for v, k in best.items():
                if v not in state:
                    pt, n_ = q[v], b.N[rp[v]]; over = out(pt, n_, 0.0, 0.08)
                    state[v] = 1 if over else 2 if out(pt, n_, -0.05, 0.0, 0.4) or out(pt, n_, -0.012, 0.0) else 0
                if state[v] == 2 or k + state[v] > o['rings']: continue
                add.append((v, k + state[v]))
            if not add: break
            for v, k in add: hw[v] = False; cost[v] = k
            shown += len(add)
        # a skin triangle that comes through the cloth between its corners: the corner deepest under the cloth is hidden again.
        # Looked at as it stands, with the arms down and with them up (an idle, a cast), then on the other bodies (there only the inner ring gives way)
        FW = b.weld[b.F]; FW = FW[(rg[FW]).any(1)]; back = 0; T0, N0 = T, TN; bones = c.wear['bones']
        carm = limbs(bones, lambda g: c.X['W'][:, [i for i, n in enumerate(bones) if g(n)]].sum(1)); barm = {k: (x[0][rp], x[1][rp]) for k, x in b.arm.items()}
        for bd, up, lift in [(gender, 0, 0), (gender, -32, -5), (gender, -48, 12), (gender, 32, 6)] + [(o_, 0, 0) for o_ in BODIES if o_ != gender]:
            bb = B[bd]; qq = bb.P[rp]; CX = c.X[bd]
            if up: qq = posed(qq, barm, b.piv, up, lift); CX = posed(CX, carm, b.piv, up, lift)
            nn_ = np.zeros((nb, 3)); FA = b.weld[b.F]; fn = np.cross(qq[FA[:, 1]] - qq[FA[:, 0]], qq[FA[:, 2]] - qq[FA[:, 0]])
            for k in range(3): np.add.at(nn_, FA[:, k], fn)
            nn_ /= np.linalg.norm(nn_, axis=1, keepdims=True) + 1e-12
            T = CX[c.F][near]; TN = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); TN /= np.linalg.norm(TN, axis=1, keepdims=True) + 1e-12; least = 1 if bd == gender else 2; over = 0.003 if up else 0.0012
            for _ in range(6):
                t = FW[(cost[FW] >= least).any(1) & ~hw[FW].any(1)]; bad = []
                if up: t = t[(cost[t] > 0).all(1) | (np.abs(q[t][:, :, 0]).min(1) > o['edge'])]          # (the band that leaves the opening stays, or the opening would be jagged again)
                for tr in t:
                    p, nn = qq[tr], nn_[tr]
                    for wt in ((1/3, 1/3, 1/3), (.5, .5, 0), (0, .5, .5), (.5, 0, .5)) + (((1, 0, 0), (0, 1, 0), (0, 0, 1)) if up or bd != gender else ()):
                        pt = np.dot(wt, p); n_ = np.dot(wt, nn); n_ = n_ / (np.linalg.norm(n_) + 1e-9)
                        if out(pt, n_, -0.06, over, 0.25) and not out(pt, n_, over, 0.08): bad.append(tr[np.argmax(cost[tr])]); break
                if not bad: break
                bad = np.unique(bad); hw[bad] = True; cost[bad] = 99; back += len(bad)
        T, TN = T0, N0
        st['through'] = back
        if o['bare']:    # an opening with a stray bit of cloth deep in it: its skin is shown all the same (half its width, from, to)
            m = (np.abs(q[:, 0]) < o['bare'][0]) & (q[:, 1] > by + o['bare'][1]) & (q[:, 1] < by) & (b.N[rp][:, 2] > 0.2) & b.wskin; hw[m] = False
        if o['sunk']:    # a chest that stands far out through a flat bodice (more than the cloth can be moved): that skin is hidden, between these heights
            k = 0; win = b.wskin & (q[:, 1] > by + o['sunk'][1]) & (q[:, 1] < by + o['sunk'][0]) & (np.abs(q[:, 0]) < 0.135) & (q[:, 2] > b.cz); far = np.zeros(nb, bool)
            for v in np.nonzero(~hw & win)[0]:
                if out(q[v], b.N[rp[v]], -0.13, 0.001, 0.0) and not out(q[v], b.N[rp[v]], 0.001, 0.08): far[v] = True; k += 1
            for _ in range(2): far[e[far[e[:, 0]] & win[e[:, 1]], 1]] = True
            hw[far] = True
            st['sunk'] = k
        # a small patch of skin by itself, all round it hidden: it only ever shows as a spot beside the clothes
        vis = ~hw[b.edges].any(1); p_ = np.arange(nb)
        def fd(i):
            while p_[i] != i: p_[i] = p_[p_[i]]; i = p_[i]
            return i
        for x, y in b.edges[vis]: p_[fd(x)] = fd(y)
        rt = np.array([fd(i) for i in range(nb)]); cnt = np.bincount(rt[~hw & b.wskin], minlength=nb)
        m = ~hw & b.wskin & (cnt[rt] < o['patch']) & (q[:, 1] > by - 0.34) & (q[:, 1] < by + 0.05) & (np.abs(q[:, 0]) < 0.22); hw[m] = True; st['patches'] = int(m.sum())
        new = np.zeros(20000, bool); new[b.base[b.skin & hw[b.weld]]] = True; keep = np.ones(20000, bool); keep[b.base[b.skin & ~hw[b.weld]]] = False; idx = np.nonzero((hid & keep) | new)[0]; rr = []
        for i in idx:
            if rr and rr[-1][1] == i - 1: rr[-1][1] = int(i)
            else: rr.append([int(i), int(i)])
        c.wear['del'] = rr; st['skin shown'] = shown
    c.wear['neck'] = 1; log(st)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--bodies', required=True); ap.add_argument('--src', required=True); ap.add_argument('--out', required=True); ap.add_argument('--only', default=''); ap.add_argument('--gender', default='')
    a = ap.parse_args(); B = {b: Body(os.path.join(a.bodies, 'mpfb_%s.glb' % b)) for b in BODIES}
    fem = set(FEMALE); todo = []
    for p in sorted(glob.glob(os.path.join(a.src, 'ewm_t2*_outfit.glb'))):
        n = os.path.basename(p)[6:-11]
        if a.only and n not in a.only.split(','): continue
        todo.append((p, n, a.gender or ('female' if n in fem else 'heavy' if n == 'santa' else 'male'), a.out))
    global _B; _B = B
    import multiprocessing as mp
    with mp.get_context('fork').Pool(min(3, os.cpu_count() or 1)) as pool:
        for line in pool.imap(_one, todo): print(line, flush=True)

def _one(t):
    p, n, g, out = t; c = Cloth(p); r = []
    if c.wear.get('neck'): return '[bake-necks] %s: done before, left alone' % n
    necks(c, _B, g, dict(D, **UNITS.get(n, {})), lambda st: r.append('[bake-necks] %-16s %-6s %s' % (n, g, ', '.join('%s %s' % kv for kv in st.items()))))
    c.write(os.path.join(out, os.path.basename(p))); return r[0]

FEMALE = 'amazon angel barbarianf bunnygirl catgirl cowgirl demoness demonprincess fairy fallenangel fortunetellerf ghostf gladiatorf halfdemonf hippief icequeen kifighter knight locke marksmanf mime mummy mushroomgirl necromancer ninjaf nun orboflight piratef policeofficerf shaman spy succubus superherof swordfighter valkraye vampire witch zombie'.split()
if __name__ == '__main__': main()
