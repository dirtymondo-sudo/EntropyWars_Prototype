#!/usr/bin/env python3
"""bake-melee-pack.py — THE PSX MELEE PACK (2026-11-30, mondo's upload "PSX-Melee-Pack.rar": "kinda just some random tools and weapons ...
use those and these to dress the woods").

    python3 -I bake-melee-pack.py <unpacked PSX-Melee-Pack dir> <out dir>          (no Blender, no pip: plain Python)

The pack is 24 tools / weapons, each a folder with one .obj + .fbx and its pictures (a clean one, a `_bloody` one, and for three of them a second
colour). This writes them as DECOR props (mondo: no weapons in unit outfits; these lie on tables and lean on walls), one GLB per look:
  - `mel_<name>.glb`          the tool LYING on its side: its long side along X, its flattest side down, its middle on the origin, its foot at y 0;
  - `mel_<name>_bloody.glb`   the same with the pack's bloody picture (for the horror spots only);
  - `mel_<name>_lean.glb`     (the long tools) STANDING on its heavy end, the top leaning 14 degrees to -Z, the flat of the blade facing +Z:
                              stand it with its -Z side to a wall, about a quarter of its height off it;
  - colour looks the pack ships: `mel_crowbar_blue`, `mel_broken_bottle_green`, `mel_baseball_bat_barbed` (+ their `_bloody`).
The meshes, UVs and pictures are the pack's own, UNCHANGED (the PNG bytes are copied in as they are: never repainted, never resized). The only
changes are a turn, a move and one even scale per tool to real metres (the pack's units are not metres: a hammer is 1.6 units long), the
NEAREST filter (64-256 px pictures stay crisp) and a plain material (no metal, rough 1, opaque: no picture has see-through pixels).
R2: Assets/world/packs/psx_melee/ · data.js HQ_CATALOGUE_ALL `mel_*` (group "PSX Melee pack") · notes: docs/notes/models-assets.md "THE PSX MELEE PACK"."""
import sys, os, json, struct, math

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# folder, obj, key, real length in metres (the long side), lean?, looks: [(suffix, clean picture, bloody picture)]
TOOLS = [
    ('Axe', 'Axe', 'axe', 0.75, True, [('', 'Axe.png', 'Axe_bloody.png')]),
    ('Baseball Bat', 'Baseball_Bat', 'baseball_bat', 0.84, True, [('', 'Baseball_Bat.png', 'Baseball_Bat_bloody.png'), ('_barbed', 'BARBED_Baseball_Bat.png', 'BARBED_Baseball_Bat_bloody.png')]),
    ('Bonesaw', 'Bonesaw', 'bonesaw', 0.45, False, [('', 'Bonesaw.png', 'Bonesaw_bloody.png')]),
    ('Broken Bottle', 'Broken_Bottle', 'broken_bottle', 0.24, False, [('', 'BROWN_BrokenBottle.png', 'BROWN_BrokenBottle_bloody.png'), ('_green', 'GREEN_BrokenBottle.png', 'GREEN_BrokenBottle_bloody.png')]),
    ('Chainsaw', 'Chainsaw', 'chainsaw', 0.85, False, [('', 'Chainsaw.png', 'Chainsaw_bloody.png')]),
    ('Chair Leg', 'Chair_Leg', 'chair_leg', 0.62, False, [('', 'Chair Leg.png', 'Chair Leg_bloody.png')]),
    ('Combat Knife', 'Combat_Knife', 'combat_knife', 0.31, False, [('', 'Combat_Knife.png', 'CombatKnife_bloody.png')]),
    ('Crowbar', 'Crowbar', 'crowbar', 0.76, True, [('', 'RED_Crowbar.png', 'RED_Crowbar_bloody.png'), ('_blue', 'BLUE_Crowbar.png', 'BLUE_Crowbar_bloody.png')]),
    ('Fire Axe', 'Fire_Axe', 'fire_axe', 0.9, True, [('', 'Fire_Axe.png', 'Fire_Axe_bloody.png')]),
    ('Fork', 'Fork', 'fork', 0.2, False, [('', 'Fork.png', 'Fork_bloody.png')]),
    ('Frying Pan', 'Frying_Pan', 'frying_pan', 0.5, False, [('', 'Frying Pan.png', 'Frying Pan_bloody.png')]),
    ('Glass Shard', 'Glass_Shard', 'glass_shard', 0.16, False, [('', 'Broken Shard.png', 'Broken Shard_bloody.png')]),
    ('Hammer', 'Hammer', 'hammer', 0.33, False, [('', 'Hammer.png', 'Hammer_bloody.png')]),
    ('Ice Pick', 'Ice_Pick', 'ice_pick', 0.5, False, [('', 'Ice Pick.png', 'Ice Pick_bloody.png')]),
    ('Kitchen Knife', 'Kitchen_Knife', 'kitchen_knife', 0.32, False, [('', 'KitchenKnife.png', 'KitchenKnife_bloody.png')]),
    ('Machete', 'Machete', 'machete', 0.62, False, [('', 'Machete.png', 'Machete_bloody.png')]),
    ('Meat Cleaver', 'Meat_Cleaver', 'meat_cleaver', 0.3, False, [('', 'Meat_Cleaver.png', 'Meat_Cleaver_bloody.png')]),
    ('Metal Wrench', 'Metal_Wrench', 'metal_wrench', 0.25, False, [('', 'Metal_Wrench.png', 'Metal_Wrench_bloody.png')]),
    ('Monkey Wrench', 'Monkey_Wrench', 'monkey_wrench', 0.38, False, [('', 'Monkey_Wrench.png', 'Monkey_Wrench_bloody.png')]),
    ('Pitchfork', 'Pitchfork', 'pitchfork', 1.5, True, [('', 'Pitchfork.png', 'Pitchfork_bloody.png')]),
    ('Rusty Pipe', 'Rusty_Pipe', 'rusty_pipe', 0.8, True, [('', 'Rusty_Pipe.png', 'Rusty_Pipe_bloody.png')]),
    ('Rusty Sickle', 'Sickle', 'sickle', 0.45, False, [('', 'Sickle.png', 'Sickle_bloody.png')]),
    ('Sledgehammer', 'Sledgehammer', 'sledgehammer', 0.9, True, [('', 'Sledgehammer.png', 'Sledgehammer_bloody.png')]),
    ('Spade', 'Spade', 'spade', 1.1, True, [('', 'Spade.png', 'Spade_bloody.png')]),
]
UPRIGHT = {'chainsaw', 'frying_pan'}   # these lie as the pack has them stand (the saw on its foot, the pan on its bottom): only centred + scaled
LEAN = 14


def read_obj(path):
    V, T, N, tri = [], [], [], []
    for line in open(path, encoding='utf8', errors='replace'):
        p = line.split()
        if not p:
            continue
        if p[0] == 'v':
            V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt':
            T.append([float(p[1]), float(p[2])])
        elif p[0] == 'vn':
            N.append([float(x) for x in p[1:4]])
        elif p[0] == 'f':
            idx = []
            for c in p[1:]:
                s = (c.split('/') + ['', ''])[:3]
                idx.append(tuple(int(x) - 1 if x else -1 for x in s))
            for i in range(1, len(idx) - 1):     # a fan: the pack's faces are flat quads / polygons
                tri.append((idx[0], idx[i], idx[i + 1]))
    return V, T, N, tri


def mat_mul(a, b):
    return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]


def apply(m, v):
    return [m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2] for i in range(3)]


def bbox(P):
    return [min(p[i] for p in P) for i in range(3)], [max(p[i] for p in P) for i in range(3)]


def heavy_end(P, ax):
    """+1 if the wide end (head, blade) is at +ax, else -1: the spread of the points in the last 18 % at each end"""
    mn, mx = bbox(P)
    L = mx[ax] - mn[ax]
    o = [i for i in range(3) if i != ax]
    def spread(sel):
        if not sel:
            return 0
        return sum(max(p[i] for p in sel) - min(p[i] for p in sel) for i in o)
    lo = spread([p for p in P if p[ax] < mn[ax] + 0.18 * L]); hi = spread([p for p in P if p[ax] > mx[ax] - 0.18 * L])
    return 1 if hi >= lo else -1


def perm_to(long_ax, thin_ax):
    """a rotation (a signed permutation, det +1) taking long_ax -> X and thin_ax -> Y"""
    third = 3 - long_ax - thin_ax
    m = [[0] * 3 for _ in range(3)]
    m[0][long_ax] = 1; m[1][thin_ax] = 1; m[2][third] = 1
    det = (m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]))
    if det < 0:
        m[2][third] = -1
    return m


def glb(path, name, pos, nrm, uv, idx, png):
    def pad(b, c=b'\0'):
        return b + c * ((4 - len(b) % 4) % 4)
    bp = b''.join(struct.pack('<3f', *p) for p in pos); bn = b''.join(struct.pack('<3f', *n) for n in nrm)
    bt = b''.join(struct.pack('<2f', *t) for t in uv)
    big = len(pos) > 65535
    bi = b''.join(struct.pack('<I' if big else '<H', i) for i in idx)
    chunks, views, off = [], [], 0
    for data, target in ((bp, 34962), (bn, 34962), (bt, 34962), (bi, 34963), (png, None)):
        d = pad(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            v['target'] = target
        views.append(v); chunks.append(d); off += len(d)
    mn, mx = bbox(pos)
    j = {'asset': {'version': '2.0', 'generator': 'bake-melee-pack.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
         'nodes': [{'mesh': 0, 'name': name}],
         'meshes': [{'name': name, 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3', 'min': mn, 'max': mx},
                       {'bufferView': 1, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3'},
                       {'bufferView': 2, 'componentType': 5126, 'count': len(pos), 'type': 'VEC2'},
                       {'bufferView': 3, 'componentType': 5125 if big else 5123, 'count': len(idx), 'type': 'SCALAR'}],
         'bufferViews': views, 'buffers': [{'byteLength': off}],
         'materials': [{'name': name, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
         'textures': [{'sampler': 0, 'source': 0}], 'images': [{'bufferView': 4, 'mimeType': 'image/png'}],
         'samplers': [{'magFilter': 9728, 'minFilter': 9984, 'wrapS': 10497, 'wrapT': 10497}]}
    js = pad(json.dumps(j, separators=(',', ':')).encode('utf8'), b' ')
    body = b''.join(chunks)
    out = b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(body)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(body)) + b'BIN\0' + body
    open(path, 'wb').write(out)


rows = []
for folder, obj, key, length, lean, looks in TOOLS:
    d = os.path.join(SRC, folder)
    V, T, N, tri = read_obj(os.path.join(d, obj + '.obj'))
    mn, mx = bbox(V)
    ext = [mx[i] - mn[i] for i in range(3)]
    long_ax = max(range(3), key=lambda i: ext[i])
    thin_ax = min(range(3), key=lambda i: ext[i])
    s = length / ext[long_ax]
    poses = {}
    if key in UPRIGHT:
        poses[''] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]] if key == 'chainsaw' else [[1, 0, 0], [0, 0, 1], [0, -1, 0]]   # pan: its Z (the bottom at 0) up
    else:
        poses[''] = perm_to(long_ax, thin_ax)
    if lean:
        # standing: the long side up, the heavy end DOWN, the flat side facing +Z, then the top tipped LEAN degrees to -Z
        he = heavy_end(V, long_ax)
        third = 3 - long_ax - thin_ax
        m = [[0] * 3 for _ in range(3)]
        m[1][long_ax] = -he          # the heavy end to -Y (the floor)
        m[2][thin_ax] = 1            # the thin side along Z: the flat of the blade faces +Z
        m[0][third] = 1
        det = (m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]))
        if det < 0:
            m[0][third] = -1
        a = math.radians(LEAN)
        rx = [[1, 0, 0], [0, math.cos(a), math.sin(a)], [0, -math.sin(a), math.cos(a)]]   # +Y tips toward -Z
        poses['_lean'] = mat_mul(rx, m)
    for pose, R in poses.items():
        P0 = [apply(R, v) for v in V]
        pmn, pmx = bbox(P0)
        c = [(pmn[0] + pmx[0]) / 2, pmn[1], (pmn[2] + pmx[2]) / 2]
        if pose == '_lean':      # the FOOT on the origin (x, z of the lowest points), so the row's x, z is where it touches the floor
            low = [p for p in P0 if p[1] < pmn[1] + 0.06 * (pmx[1] - pmn[1])]
            c = [sum(p[0] for p in low) / len(low), pmn[1], sum(p[2] for p in low) / len(low)]
        # one vertex per (v, vt, vn) corner
        pos, nrm, uv, idx, seen = [], [], [], [], {}
        for t in tri:
            for corner in t:
                if corner not in seen:
                    vi, ti, ni = corner
                    p = P0[vi]
                    pos.append([round((p[0] - c[0]) * s, 5), round((p[1] - c[1]) * s, 5), round((p[2] - c[2]) * s, 5)])
                    n = apply(R, N[ni]) if ni >= 0 else [0, 1, 0]
                    l = math.sqrt(sum(x * x for x in n)) or 1
                    nrm.append([n[0] / l, n[1] / l, n[2] / l])
                    tt = T[ti] if ti >= 0 else [0, 0]
                    uv.append([tt[0], 1 - tt[1]])
                    seen[corner] = len(pos) - 1
                idx.append(seen[corner])
        b0, b1 = bbox(pos)
        for suffix, clean, bloody in looks:
            for blood in ([False, True] if pose == '' else [False]):
                pic = bloody if blood else clean
                png = open(os.path.join(d, pic), 'rb').read()
                name = 'mel_' + key + suffix + pose + ('_bloody' if blood else '')
                glb(os.path.join(OUT, name + '.glb'), name, pos, nrm, uv, idx, png)
                rows.append(dict(key=name, w=round(b1[0] - b0[0], 3), h=round(b1[1] - b0[1], 3), d=round(b1[2] - b0[2], 3),
                                 tris=len(idx) // 3, pic=pic, bytes=os.path.getsize(os.path.join(OUT, name + '.glb'))))
json.dump(rows, open(os.path.join(OUT, '_pieces.json'), 'w'), indent=1)
for r in rows:
    print(r)
print(len(rows), 'GLBs')
