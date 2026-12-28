#!/usr/bin/env python3
"""THE CLIFF GRAIN (2026-12-28, weakest visuals batch F): a Meshy rock whose own picture is one flat grey gets real rock laid over it.

  python3 -I bake-cliff-grain.py <in.glb> <out.glb> <crack sheet.png> <grain sheet.png> <stain sheet.png> --height <metres> [--crack 3.5] [--k 1]

The model's shape, seams and its own colours (ivy, wet bands) stay. Each texel of its picture is found on the model, and three grey sheets the game
already has are laid through it from the three axes, measured in metres (cracks one tile per --crack metres), so the front, the sides and the back
all read as stone. Green texels (ivy) keep their own picture. Needs numpy + Pillow. Notes: docs/notes/models-assets.md "THE CLIFF GRAIN"."""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

args = sys.argv[1:]
opt = {'--height': 12.0, '--crack': 3.5, '--k': 1.0}
for k in list(opt):
    if k in args:
        i = args.index(k); opt[k] = float(args[i + 1]); del args[i:i + 2]
src, dst, *sheets = args
raw = open(src, 'rb').read()
n = struct.unpack('<I', raw[12:16])[0]
doc = json.loads(raw[20:20 + n]); blob = raw[28 + n:]


def acc(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
    c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: 'f4', 5123: 'u2', 5125: 'u4'}[a['componentType']]
    return np.frombuffer(blob, t, a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)


prim = doc['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype('f4'); U = acc(prim['attributes']['TEXCOORD_0']).astype('f4'); I = acc(prim['indices']).reshape(-1, 3)
P = P * (opt['--height'] / float(P[:, 1].max() - P[:, 1].min()))   # metres
iv = doc['bufferViews'][doc['images'][0]['bufferView']]
img = Image.open(io.BytesIO(blob[iv.get('byteOffset', 0):iv.get('byteOffset', 0) + iv['byteLength']])).convert('RGB')
W, H = img.size
pos = np.zeros((H, W, 3), 'f4'); nor = np.zeros((H, W, 3), 'f4'); hit = np.zeros((H, W), bool)
for t in I:
    uv = U[t] * (W, H); x0, y0 = np.floor(uv.min(0) - 1).astype(int); x1, y1 = np.ceil(uv.max(0) + 1).astype(int)
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    if x1 <= x0 or y1 <= y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5)
    a, b, c = uv; d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(d) < 1e-9: continue
    l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1
    e = 1.5 / max(1.0, np.sqrt(abs(d))); m = (l0 > -e) & (l1 > -e) & (l2 > -e)   # a texel and a half past the seam
    q = l0[..., None] * P[t[0]] + l1[..., None] * P[t[1]] + l2[..., None] * P[t[2]]; fn = np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]); fn = fn / (np.linalg.norm(fn) + 1e-9)
    pos[y0:y1, x0:x1][m] = q[m]; nor[y0:y1, x0:x1][m] = fn; hit[y0:y1, x0:x1] |= m
w = np.abs(nor) ** 4; w /= w.sum(-1, keepdims=True) + 1e-9


def through(path, metres):
    g = np.asarray(Image.open(path).convert('L').resize((512, 512), Image.BICUBIC), 'f4'); g = g / g.mean(); s = 512 / metres
    at = lambda u, v: g[(v * s).astype(int) % 512, (u * s).astype(int) % 512]
    return at(pos[..., 2], -pos[..., 1]) * w[..., 0] + at(pos[..., 0], pos[..., 2]) * w[..., 1] + at(pos[..., 0], -pos[..., 1]) * w[..., 2]


crack = through(sheets[0], opt['--crack']) ** 0.85; grain = through(sheets[1], 1.6) ** 0.8; stain = through(sheets[2], 7.0)
y = pos[..., 1]; top = float(P[:, 1].max()); foot = np.clip((y - P[:, 1].min()) / (opt['--height'] * .16), 0, 1)
f = np.clip(crack, .32, 1.7) * grain * (0.62 + 0.42 * stain) * (0.72 + 0.28 * foot)
f = 1 + (np.clip(f, .3, 1.75) - 1) * opt['--k']
base = np.asarray(img, 'f4'); green = np.clip((base[..., 1] - np.maximum(base[..., 0], base[..., 2])) / 24, 0, 1)
warm = np.stack([1.03 + .05 * (stain - 1), np.ones_like(stain), .95 - .06 * (stain - 1)], -1)   # a stained stone is never one hue
out = base * np.where(hit, f * (1 - green) + green * (0.8 + 0.2 * grain), 1)[..., None] * (1 + (warm - 1) * (1 - green[..., None])) * 1.08
im = Image.fromarray(np.clip(out, 0, 255).astype('u1')); buf = io.BytesIO(); im.save(buf, 'JPEG', quality=88); jpg = buf.getvalue()
idx = doc['images'][0]['bufferView']; parts = []; off = 0
for i, v in enumerate(doc['bufferViews']):
    d = jpg if i == idx else blob[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    v['byteOffset'] = off; v['byteLength'] = len(d); d += b'\0' * (-len(d) % 4); parts.append(d); off += len(d)
doc['images'][0]['mimeType'] = 'image/jpeg'; doc['buffers'][0]['byteLength'] = off
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); body = b''.join(parts)
open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(body)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(body), 0x4E4942) + body)
print(dst, W, H, 'covered', round(float(hit.mean()), 3), 'bytes', 28 + len(js) + len(body))
