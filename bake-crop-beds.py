#!/usr/bin/env python3
"""bake-crop-beds.py (2026-12-24) · THE CROP BEDS' SHEET.
The walked crop fields (data.js CROP_BEDS, three-renderer.js THE CROP BEDS) stand in rows of cards. Their picture is one sheet of three strips,
each two metres of a row that meets itself end to end: wheat, sunflowers (photographed from mondo's own Meshy models) and lavender. The strips are
Invasion Day's (mondo's other game, its CDN folder `invasion-day/world/models/farm_cards.glb` + `farm_cards_2.glb`), brought down to this game's grain.

    python3 -I bake-crop-beds.py <farm_cards.glb> <farm_cards_2.glb> <out.png>
    node sync-zip.js --put <out.png> Assets/world/nature/flora/ew_crop_beds.png
A new crop = a row in STRIPS + its `strip` in data.js CROP_BEDS.crops. Notes: docs/notes/flora.md G32."""
import io, json, struct, sys
import numpy as np
from PIL import Image

TW, TH, PAD = 512, 256, 4   # a strip on the sheet; clear lines over it, so a far copy of the picture never reads its neighbour
STRIPS = [(0, 0, 0), (0, 0, 1), (1, 0, 1)]   # (file, column, row) on the source's 2 x 2 sheet: wheat, sunflower, lavender


def picture(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); v = j['bufferViews'][j['images'][0]['bufferView']]
    at = 28 + n + v.get('byteOffset', 0)
    return Image.open(io.BytesIO(b[at:at + v['byteLength']])).convert('RGBA')


src = [picture(p) for p in sys.argv[1:3]]
sheet = np.zeros((TH * len(STRIPS), TW, 4), np.float32)
for k, (f, c, r) in enumerate(STRIPS):
    w, h = src[f].width // 2, src[f].height // 2
    a = np.asarray(src[f].crop((c * w, r * h, c * w + w, r * h + h)), np.float32) / 255
    a = a[..., :] * np.concatenate([a[..., 3:]] * 3 + [np.ones_like(a[..., 3:])], -1)   # weighed by its cover: no dark rim
    fy, fx = h // TH, w // TW
    a = a.reshape(TH, fy, TW, fx, 4).mean((1, 3))
    a[:PAD] = 0
    al = np.maximum(a[..., 3:], 1e-4); rgb = np.where(a[..., 3:] > 0.02, a[..., :3] / al, 0)
    known = a[..., 3] > 0.02
    for _ in range(40):   # clear texels take their neighbours' colour
        near = np.zeros_like(rgb); cnt = np.zeros(known.shape + (1,), np.float32)
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            kn = np.roll(known, d, ax)[..., None]; near += np.roll(rgb, d, ax) * kn; cnt += kn
        new = (~known) & (cnt[..., 0] > 0); rgb[new] = (near / np.maximum(cnt, 1))[new]; known |= new
    rgb[~known] = rgb[known].mean(0)
    sheet[k * TH:(k + 1) * TH, :, :3] = rgb; sheet[k * TH:(k + 1) * TH, :, 3] = np.clip(a[..., 3] * 1.15, 0, 1)
Image.fromarray((np.clip(sheet, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(sys.argv[3])
print('wrote', sys.argv[3], TW, 'x', TH * len(STRIPS))
