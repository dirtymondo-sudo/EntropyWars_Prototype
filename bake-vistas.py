#!/usr/bin/env python3
"""bake-vistas.py — THE VISTA KIT (2026-11-29, mondo: "How do AAA games make mountains? Why dont ours look good?")

The far mountains and hills past a room's edge, the way a studio makes them: the SHAPE is real eroded land (open elevation
data, cut from a real range), the COLOUR is one painted sheet a mountain (worked out from the land itself: height, slope,
where the water runs, how open a spot is to the sky), the MESH is a low-poly "vista" piece. Nothing here is noise pretending
to be a mountain, and no sheet of the game's is repainted: every texture is new, made by this tool.

    pip install numpy scipy pillow pyfqmr
    python3 -I bake-vistas.py <out dir> [--only key,key] [--cache <tile dir>] [--sheet <dir>]

Writes <out dir>/vista_<key>.glb (metres, y up, the piece's middle at x 0 z 0, its foot at y 0; +z is the side the eye looks
from) and, with --sheet, a contact picture of every piece's colour sheet. Upload: Assets/world/vistas/. The game's side is
three-renderer.js THE VISTAS (HQ_VISTA_KIT) and a room's `terrain.vista` row. Notes: docs/notes/maps-terrain-battle.md
"THE VISTAS".

The elevation: Mapzen / AWS Terrain Tiles (terrarium PNGs; SRTM, public domain, for every piece here; credit line in
MODEL_LIST.md). A piece = one row in KIT: where on Earth, how big a cut, which side faces the eye, which palette.
"""
import sys, os, io, math, json, struct, subprocess, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

# ── the kit ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
# lat, lon = the cut's middle; w, d = its size in km across and deep AS SEEN (after the turn); look = the compass side the eye
# stands on ('e' = seen from the east); z = tile zoom; tw, th = the sheet; tris = the mesh; base = the percentile taken as the
# plain's level; feather = how much of each edge sinks to the plain (share of the size: left/right, back, front).
KIT = {
    # the lone cone over the plain: Licancabur + Juriques, the Atacama (mondo's first picture)
    'cone':    dict(lat=-22.838, lon=-67.868, w=12.0, d=9.0, look='w', z=12, tw=2048, th=2048, tris=16000, base=12, pal='atacama', feather=(0.16, 0.16, 0.16)),
    # a long dry range with fans at its foot: the Panamint Range seen from Death Valley
    'range':   dict(lat=36.17, lon=-117.07, w=44.0, d=17.0, look='e', z=11, tw=4096, th=2048, tris=24000, base=6, pal='basin', feather=(0.10, 0.20, 0.10)),
    # low bare hills, the middle distance: the Calico Mountains, the Mojave
    'hills':   dict(lat=34.975, lon=-116.83, w=15.0, d=7.5, look='s', z=12, tw=2048, th=1024, tris=12000, base=10, pal='mojave', feather=(0.14, 0.22, 0.14)),
    # tables and buttes: Monument Valley
    'mesa':    dict(lat=36.975, lon=-110.105, w=10.0, d=6.5, look='n', z=13, tw=2048, th=1024, tris=14000, base=15, pal='redrock', beds=14, bend=0.25, feather=(0.12, 0.16, 0.12)),
    # the jagged snow massif far behind everything: Fitz Roy + Cerro Torre from the steppe (mondo's second picture)
    'massif':  dict(lat=-49.285, lon=-73.02, w=30.0, d=14.0, look='e', z=11, tw=4096, th=2048, tris=26000, base=8, pal='granite', feather=(0.12, 0.2, 0.08)),
    # the green-brown front range over a city: the San Gabriel Mountains over Los Angeles (Disaster City's north)
    'front':   dict(lat=34.262, lon=-118.03, w=40.0, d=15.0, look='s', z=11, tw=4096, th=2048, tris=24000, base=5, pal='chaparral', feather=(0.10, 0.22, 0.06)),
}

def sm(a, b, x):
    t = np.clip((x - a) / (b - a + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)

def lerp3(c0, c1, t):
    t = t[..., None]
    return np.asarray(c0, np.float32) * (1 - t) + np.asarray(c1, np.float32) * t

# ── the elevation ──────────────────────────────────────────────────────────────────────────────────────────────────────────
def tile(z, x, y, cache):
    p = os.path.join(cache, '%d_%d_%d.png' % (z, x, y))
    if not os.path.exists(p) or os.path.getsize(p) < 200:
        url = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png' % (z, x, y)
        subprocess.run(['curl', '-s', '-f', '--retry', '4', '-m', '60', '-o', p, url], check=True)
    a = np.asarray(Image.open(p).convert('RGB'), np.float64)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def dem(lat, lon, w_km, d_km, z, cache):
    """the cut, north up: heights in metres + metres a pixel"""
    n = 2 ** z
    mpp = 156543.03392 * math.cos(math.radians(lat)) / n
    fx = (lon + 180) / 360 * n * 256
    fy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256
    hw, hd = w_km * 500 / mpp, d_km * 500 / mpp
    x0, x1, y0, y1 = int(fx - hw), int(fx + hw), int(fy - hd), int(fy + hd)
    tx0, tx1, ty0, ty1 = x0 // 256, x1 // 256, y0 // 256, y1 // 256
    M = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            M[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = tile(z, tx, ty, cache)
    return M[y0 - ty0 * 256:y1 - ty0 * 256, x0 - tx0 * 256:x1 - tx0 * 256], mpp

def fbm(shape, rng, octaves, base):
    """value noise, summed: a soft field in -1..1 (used only for tone drift and fine grain, never for the shape of a range)"""
    out = np.zeros(shape, np.float32); amp = 1.0; tot = 0.0
    for o in range(octaves):
        f = base * 2 ** o
        gh, gw = max(2, int(shape[0] * f) + 2), max(2, int(shape[1] * f) + 2)
        g = rng.random((gh, gw)).astype(np.float32) * 2 - 1
        out += amp * ndi.zoom(g, (shape[0] / gh, shape[1] / gw), order=3, mode='reflect', grid_mode=True)[:shape[0], :shape[1]]
        tot += amp; amp *= 0.5
    return out / tot

def flow(h):
    """where the water runs: each cell hands its rain to its lowest neighbour (D8), from the top down"""
    H, W = h.shape
    pad = np.pad(h, 1, mode='edge')
    best = np.zeros((H, W), np.float32); to = np.full((H, W), -1, np.int64)
    idx = np.arange(H * W).reshape(H, W)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if not dy and not dx: continue
            nb = pad[1 + dy:1 + dy + H, 1 + dx:1 + dx + W]
            drop = (h - nb) / math.hypot(dx, dy)
            ny, nx = np.clip(np.arange(H)[:, None] + dy, 0, H - 1), np.clip(np.arange(W)[None, :] + dx, 0, W - 1)
            take = drop > best
            best = np.where(take, drop, best); to = np.where(take, (ny * W + nx), to)
    order = np.argsort(-h, axis=None, kind='stable')
    acc = np.ones(H * W, np.float64); tof = to.ravel()
    ol = order.tolist(); tl = tof.tolist(); al = acc.tolist()
    for i in ol:
        t = tl[i]
        if t >= 0: al[t] += al[i]
    return np.asarray(al, np.float32).reshape(H, W)

def sky_open(h, mpp, steps=(2, 4, 8, 14, 22, 34)):
    """how open a spot is to the sky (0 shut .. 1 open): the highest land seen in 8 directions"""
    occ = np.zeros_like(h)
    for dy, dx in ((0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1)):
        hz = np.zeros_like(h)
        for s in steps:
            nb = np.roll(np.roll(h, -dy * s, 0), -dx * s, 1)
            hz = np.maximum(hz, (nb - h) / (s * mpp * math.hypot(dy, dx)))
        occ += hz / np.sqrt(1 + hz * hz)
    return 1 - occ / 8

# ── the palettes ───────────────────────────────────────────────────────────────────────────────────────────────────────────
# Every palette gets the same fields (all 0..1 unless said): a = height over the plain as a share of the piece's relief,
# s = slope (rise over run), f = water (0 dry face .. 1 a channel), o = open to the sky, k = crest (1 on a ridge, 0 in a
# gully), n1 = slow tone drift, n2 = fine grain, st = the rock's beds (bands that follow the height, bent a little).
PLAIN = (0.66, 0.53, 0.36)   # the desert floor the pieces stand on (the game's sand sheet under its light, measured on screen)

def pal_atacama(F):
    a, s, f, n1, n2, st = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st']
    c = lerp3((0.78, 0.60, 0.46), (0.70, 0.48, 0.44), sm(0.05, 0.45, a + n1 * 0.12))      # pink tan -> dusty rose
    c = lerp3(c, (0.54, 0.40, 0.46), sm(0.4, 0.95, a + n1 * 0.15))[...]                    # -> the mauve cone
    c = c * (0.94 + 0.12 * st[..., None])
    c = lerp3(c, (0.60, 0.37, 0.31), sm(0.55, 1.0, s) * 0.5)                               # steep faces: rust
    c = lerp3(c, (0.78, 0.62, 0.48), sm(0.25, 0.8, f) * 0.55)                              # the washes: pale grit
    low = (1 - sm(0.0, 0.10, a)) * (1 - sm(0.05, 0.22, s))
    c = lerp3(c, PLAIN, low)
    c = lerp3(c, (0.72, 0.60, 0.30), low * sm(0.50, 0.70, n2 * 0.5 + 0.5 + n1 * 0.25) * 0.5)  # the yellow bunch grass
    return c

def pal_basin(F):
    a, s, f, n1, n2, st = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st']
    c = lerp3((0.62, 0.50, 0.40), (0.50, 0.40, 0.36), sm(0.08, 0.5, a + n1 * 0.15))        # fan tan -> brown rock
    c = lerp3(c, (0.40, 0.36, 0.38), sm(0.5, 1.0, a + n1 * 0.1))                           # -> the grey-violet crest
    c = c * (0.88 + 0.24 * st[..., None])
    c = lerp3(c, (0.36, 0.27, 0.25), sm(0.5, 1.0, s) * 0.55)
    c = lerp3(c, (0.74, 0.64, 0.52), sm(0.3, 0.85, f) * 0.6 * (1 - sm(0.5, 0.9, a)))       # the fans and washes
    c = lerp3(c, (0.86, 0.86, 0.88), sm(0.86, 0.98, a) * (1 - sm(0.5, 0.9, s)) * 0.55)     # a dusting on the top
    low = (1 - sm(0.0, 0.07, a)) * (1 - sm(0.04, 0.16, s))
    c = lerp3(c, PLAIN, low)
    return c

def pal_mojave(F):
    a, s, f, n1, n2, st = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st']
    c = lerp3((0.68, 0.53, 0.38), (0.60, 0.42, 0.32), sm(0.05, 0.6, a + n1 * 0.2))
    c = lerp3(c, (0.50, 0.33, 0.30), sm(0.5, 1.0, a + n1 * 0.2) * 0.8)
    c = c * (0.86 + 0.28 * st[..., None])
    c = lerp3(c, (0.42, 0.26, 0.22), sm(0.45, 0.95, s) * 0.5)
    c = lerp3(c, (0.80, 0.68, 0.52), sm(0.3, 0.85, f) * 0.5)
    low = (1 - sm(0.0, 0.10, a)) * (1 - sm(0.05, 0.2, s))
    c = lerp3(c, PLAIN, low)
    c = lerp3(c, (0.62, 0.55, 0.26), (1 - sm(0.1, 0.3, s)) * sm(0.55, 0.66, n2 * 0.5 + 0.5) * 0.45 * (1 - sm(0.3, 0.7, a)))
    return c

def pal_redrock(F):
    a, s, f, n1, n2, st = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st']
    wall = lerp3((0.62, 0.30, 0.20), (0.74, 0.40, 0.24), st)                               # the beds of the cliff
    wall = wall * (0.86 + 0.22 * (n2[..., None] * 0.5 + 0.5))
    talus = lerp3((0.70, 0.45, 0.30), (0.62, 0.38, 0.27), sm(-0.3, 0.3, n1))
    c = lerp3(talus, wall, sm(0.55, 1.1, s))
    c = lerp3(c, (0.66, 0.42, 0.28), (1 - sm(0.1, 0.4, s)) * sm(0.5, 0.8, a) * 0.8)       # the flat tops
    c = lerp3(c, (0.78, 0.56, 0.40), sm(0.3, 0.8, f) * 0.4)
    low = (1 - sm(0.0, 0.08, a)) * (1 - sm(0.05, 0.2, s))
    c = lerp3(c, PLAIN, low * 0.9)
    return c

def pal_granite(F):
    a, s, f, n1, n2, st, o = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st'], F['o']
    c = lerp3((0.56, 0.47, 0.34), (0.42, 0.36, 0.30), sm(0.03, 0.3, a + n1 * 0.1))         # steppe ochre -> brown foothills
    c = lerp3(c, (0.36, 0.34, 0.36), sm(0.25, 0.55, a + n1 * 0.08))                        # -> grey granite
    c = c * (0.88 + 0.22 * st[..., None])
    c = lerp3(c, (0.26, 0.24, 0.27), sm(0.7, 1.4, s) * 0.6)                                # the walls: dark
    snow = sm(0.40, 0.56, a + n1 * 0.07 + (o - 0.8) * 0.3) * (1 - sm(0.75, 1.5, s))        # snow lies where it can
    c = lerp3(c, (0.93, 0.95, 0.99), snow * 0.96)
    c = lerp3(c, (0.80, 0.86, 0.95), snow * sm(0.3, 0.8, f) * 0.5)                         # blue in the ice's folds
    low = (1 - sm(0.0, 0.05, a)) * (1 - sm(0.05, 0.2, s))
    c = lerp3(c, PLAIN, low)
    return c

def pal_chaparral(F):
    a, s, f, n1, n2, st, k = F['a'], F['s'], F['f'], F['n1'], F['n2'], F['st'], F['k']
    c = lerp3((0.50, 0.46, 0.30), (0.38, 0.40, 0.26), sm(0.05, 0.5, a + n1 * 0.2))         # dry grass -> olive brush
    c = lerp3(c, (0.34, 0.36, 0.28), sm(0.5, 1.0, a))                                      # darker, greyer up high
    c = lerp3(c, (0.24, 0.30, 0.19), sm(0.3, 0.8, f) * 0.6)                                # the canyons hold the green
    c = lerp3(c, (0.62, 0.54, 0.40), sm(0.55, 0.85, k) * sm(0.2, 0.6, s) * 0.55)           # bare tan ridge spines
    c = lerp3(c, (0.56, 0.47, 0.38), sm(0.7, 1.2, s) * 0.5)                                # slides and cuts
    c = c * (0.88 + 0.2 * (n2[..., None] * 0.5 + 0.5))
    low = (1 - sm(0.0, 0.05, a)) * (1 - sm(0.05, 0.2, s))
    c = lerp3(c, (0.50, 0.47, 0.33), low)
    return c

PALS = dict(atacama=pal_atacama, basin=pal_basin, mojave=pal_mojave, redrock=pal_redrock, granite=pal_granite, chaparral=pal_chaparral)

# ── one piece ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
def glb(path, pos, nrm, uv, idx, jpg, extras):
    def pad4(b, fill=b'\0'): return b + fill * ((4 - len(b) % 4) % 4)
    it = idx.astype(np.uint32 if len(pos) > 65535 else np.uint16)
    chunks = [pos.astype(np.float32).tobytes(), nrm.astype(np.float32).tobytes(), uv.astype(np.float32).tobytes(), it.tobytes(), jpg]
    views, off, blob = [], 0, b''
    for i, c in enumerate(chunks):
        c4 = pad4(c); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(c)}
        if i < 3: v['target'] = 34962
        elif i == 3: v['target'] = 34963
        views.append(v); blob += c4; off += len(c4)
    J = {
        'asset': {'version': '2.0', 'generator': 'bake-vistas.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'mesh': 0, 'name': extras['key'], 'extras': extras}],
        'meshes': [{'name': extras['key'], 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'name': extras['key'], 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
        'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': [{'bufferView': 4, 'mimeType': 'image/jpeg'}],
        'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
        'accessors': [
            {'bufferView': 0, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3', 'min': pos.min(0).tolist(), 'max': pos.max(0).tolist()},
            {'bufferView': 1, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3'},
            {'bufferView': 2, 'componentType': 5126, 'count': len(pos), 'type': 'VEC2'},
            {'bufferView': 3, 'componentType': 5125 if it.dtype == np.uint32 else 5123, 'count': int(it.size), 'type': 'SCALAR'},
        ],
    }
    js = pad4(json.dumps(J, separators=(',', ':')).encode(), b' ')
    with open(path, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
        fh.write(struct.pack('<II', len(js), 0x4E4F534A)); fh.write(js)
        fh.write(struct.pack('<II', len(blob), 0x004E4942)); fh.write(blob)

def bake(key, K, out, cache, sheet):
    import pyfqmr
    rng = np.random.default_rng(int(hashlib.md5(key.encode()).hexdigest()[:8], 16))
    turn = {'s': 0, 'w': 1, 'n': 2, 'e': 3}[K['look']]           # rot90 turns so the eye's side is the picture's bottom
    w_km, d_km = (K['w'], K['d']) if turn % 2 == 0 else (K['d'], K['w'])
    raw, mpp0 = dem(K['lat'], K['lon'], w_km, d_km, K['z'], cache)
    raw = np.rot90(raw, turn)
    TW, TH = K['tw'], K['th']
    h = ndi.zoom(raw, (TH / raw.shape[0], TW / raw.shape[1]), order=3, mode='nearest', grid_mode=True)[:TH, :TW].astype(np.float32)
    mpp = K['w'] * 1000 / TW
    base = np.percentile(h, K['base'])
    relief = float(h.max() - base)
    # the edges sink to the plain, so a piece can stand anywhere on flat ground
    fl, fb, ff = K['feather']
    xs, ys = np.linspace(0, 1, TW, dtype=np.float32)[None, :], np.linspace(0, 1, TH, dtype=np.float32)[:, None]
    edge = sm(0, fl, xs) * sm(0, fl, 1 - xs) * sm(0, fb, ys) * sm(0, ff, 1 - ys)
    wob = fbm((TH, TW), rng, 4, 3.0 / TW)
    edge = sm(0.0, 1.0, np.clip(edge + wob * 0.35 * edge * (1 - edge) * 4, 0, 1))
    hh = np.maximum(h - base, 0) * edge
    # fine grain the survey is too coarse to hold (a few metres, more on steep ground), so the water finds rills to run in
    gy, gx = np.gradient(ndi.gaussian_filter(hh, 1.5), mpp)
    s = np.hypot(gx, gy)
    grain = fbm((TH, TW), rng, 5, 40.0 / TW) * 1.6 + ndi.gaussian_filter(rng.random((TH, TW)).astype(np.float32) - 0.5, 0.8) * 2.4
    hd = ndi.gaussian_filter(hh, 1.0) + grain * mpp * (0.25 + sm(0.03, 0.5, s))
    acc = flow(hd)
    f = sm(1.3, 3.6, np.log10(acc * (mpp / 20.0) ** 2 + 1) + 1.0)
    f = (ndi.gaussian_filter(f, 0.9) * 1.25 + ndi.gaussian_filter(f, 3.0) * 0.5).clip(0, 1)
    o = sky_open(hh, mpp)
    crest = hh - ndi.gaussian_filter(hh, 10)
    k = sm(-0.6, 0.6, crest / (mpp * 2.2))
    n1 = fbm((TH, TW), rng, 4, 4.0 / TW); n2 = fbm((TH, TW), rng, 4, 220.0 / TW)
    nb = fbm((TH, TW), rng, 3, 10.0 / TW)
    beds = hh / max(relief, 1) * K.get('beds', 9) + n1 * K.get('bend', 2.2) + nb * K.get('bend', 2.2) * 0.4
    st = 0.5 + 0.5 * np.sin(beds * 2 * math.pi) * np.sin(beds * 0.37 * 2 * math.pi + 1.0)
    F = dict(a=hh / max(relief, 1), s=s, f=f, o=o, k=k, n1=n1, n2=n2, st=st)
    col = PALS[K['pal']](F).astype(np.float32)
    # the painted light: the sky's share (dark in gullies and under walls), crests a touch brighter, fine grain. No sun is
    # painted in: the game's own sun lights the piece, at whatever hour the room holds.
    ao = sm(0.45, 1.0, o) * 0.5 + 0.5
    cav = np.clip(1 + crest / (mpp * 14), 0.8, 1.14)
    col *= (ao * cav * (0.95 + 0.07 * n2))[..., None]
    img = Image.fromarray((np.clip(col, 0, 1) ** (1 / 1.0) * 255 + 0.5).astype(np.uint8), 'RGB')
    bio = io.BytesIO(); img.save(bio, 'JPEG', quality=90, subsampling=0); jpg = bio.getvalue()
    if sheet: img.resize((TW // 2, TH // 2), Image.LANCZOS).save(os.path.join(sheet, 'sheet_%s.jpg' % key), quality=88)
    # the mesh: a fine grid over the land, thinned to the budget where the land is plain (the ridges keep their points)
    GW = 420; GH = max(2, int(round(GW * TH / TW)))
    hm = ndi.zoom(ndi.gaussian_filter(hh, TW / GW * 0.35), (GH / TH, GW / TW), order=1, mode='nearest', grid_mode=True)[:GH, :GW]
    X, Z = np.meshgrid(np.linspace(-0.5, 0.5, GW) * K['w'] * 1000, np.linspace(-0.5, 0.5, GH) * K['d'] * 1000)
    V = np.stack([X.ravel(), hm.ravel(), Z.ravel()], 1).astype(np.float64)
    q = np.arange(GW * GH).reshape(GH, GW)
    a_, b_, c_, d_ = q[:-1, :-1].ravel(), q[:-1, 1:].ravel(), q[1:, :-1].ravel(), q[1:, 1:].ravel()
    T = np.concatenate([np.stack([a_, c_, b_], 1), np.stack([b_, c_, d_], 1)])
    keep = hm.ravel()[T].max(1) > relief * 0.004                 # the dead flat rim is not drawn at all
    T = T[keep]
    simp = pyfqmr.Simplify(); simp.setMesh(V, T)
    simp.simplify_mesh(target_count=K['tris'], aggressiveness=6, max_iterations=400, preserve_border=False, verbose=False)
    P, Fc, _ = simp.getMesh()
    P = P.astype(np.float32)
    P[:, 1] -= relief * 0.012                                    # the foot stands a little in the ground: no gap under an edge
    u = P[:, 0] / (K['w'] * 1000) + 0.5; v = P[:, 2] / (K['d'] * 1000) + 0.5
    # the normals come from the fine land, not the thinned mesh: the light falls on the real slopes
    gs = ndi.gaussian_filter(hh, 2.5); ny_, nx_ = np.gradient(gs, mpp)
    pu, pv = np.clip(u * (TW - 1), 0, TW - 1), np.clip(v * (TH - 1), 0, TH - 1)
    sx = ndi.map_coordinates(nx_, [pv, pu], order=1); sz = ndi.map_coordinates(ny_, [pv, pu], order=1)
    N = np.stack([-sx, np.ones_like(sx), -sz], 1); N /= np.linalg.norm(N, axis=1)[:, None]
    uv = np.stack([u, v], 1)
    extras = dict(key=key, widthM=K['w'] * 1000, depthM=K['d'] * 1000, heightM=round(relief, 1), source='Mapzen/AWS Terrain Tiles (SRTM), lat %.3f lon %.3f' % (K['lat'], K['lon']))
    p = os.path.join(out, 'vista_%s.glb' % key)
    glb(p, P, N, uv, np.asarray(Fc).ravel(), jpg, extras)
    print('%-7s %5.1f x %4.1f km, relief %4.0f m, %5d tris, %4d KB  %s' % (key, K['w'], K['d'], relief, len(Fc), os.path.getsize(p) // 1024, p))

def main():
    a = sys.argv[1:]
    if not a or a[0].startswith('-'): print(__doc__); sys.exit(1)
    out = a[0]; os.makedirs(out, exist_ok=True)
    opt = lambda n, d=None: a[a.index(n) + 1] if n in a else d
    cache = opt('--cache', os.path.join(out, '_tiles')); os.makedirs(cache, exist_ok=True)
    sheet = opt('--sheet');  sheet and os.makedirs(sheet, exist_ok=True)
    only = opt('--only'); keys = only.split(',') if only else list(KIT)
    for k in keys: bake(k, KIT[k], out, cache, sheet)

if __name__ == '__main__':
    main()
