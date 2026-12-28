#!/usr/bin/env python3
"""THE NEBULA SKIES (2026-12-28): the painted clouds of colour behind the space PvP maps' stars (and the Threshold's void).
     python3 -I bake-nebula.py <out dir> [--only moon]
Writes one 1024 x 512 sheet a sky (`sky_neb_<name>.jpg`), wrapped round the whole ball: every pixel is worked out from its own direction, so there is
no seam and no pinch at the poles. three-renderer.js `ship_space` wears one by its `sky: '<name>'` option (an `open` row). Needs numpy + Pillow.
Notes: docs/notes/maps-terrain-battle.md "THE EMPTY MAPS, DRESSED"."""
import sys, os
import numpy as np
from PIL import Image, ImageFilter
W, H = 1024, 512
# base = the black it fades to; a, b = the two big colours; c = the hot thread between them; band = the tilt of the cloud band (x, y, z of its pole); at = [direction, reach, strength]: where it is brightest; cover = how much more of the sky is cloud
SKIES = {
    'mars':        dict(seed=3,  base=(10, 6, 24),  a=(196, 64, 104), b=(28, 116, 132), c=(255, 178, 112), band=(0.30, 0.84, 0.44), at=((-0.70, 0.16, -0.70), 1.1, 1.0)),
    'moon':        dict(seed=11, base=(5, 6, 20),   a=(168, 44, 156), b=(22, 112, 164), c=(255, 132, 196), band=(-0.50, 0.70, 0.50), at=((-0.70, 0.30, -0.66), 1.4, 1.1), cover=0.05),
    'saturn':      dict(seed=23, base=(4, 9, 20),   a=(18, 132, 128), b=(104, 52, 158), c=(168, 255, 226), band=(0.62, 0.66, -0.42), at=((-0.55, 0.26, -0.80), 1.5, 1.15), cover=0.09),
    'singularity': dict(seed=37, base=(8, 4, 20),   a=(110, 34, 160), b=(20, 80, 150),  c=(255, 118, 150), band=(-0.20, 0.90, 0.38), at=((-0.66, 0.34, -0.66), 1.6, 1.2), cover=0.09),
    'threshold':   dict(seed=51, base=(8, 8, 26),  a=(120, 44, 150), b=(20, 118, 132), c=(255, 170, 96),  band=(0.35, 0.82, -0.45), at=((-0.70, -0.05, -0.70), 1.7, 1.1), cover=0.08),
}
def noise3(p, seed):
    i = np.floor(p).astype(np.int64); f = p - i; u = f * f * (3 - 2 * f); out = 0
    for c in range(8):
        o = np.array([c & 1, c >> 1 & 1, c >> 2 & 1]); q = i + o
        h = (q[..., 0] * 374761393 + q[..., 1] * 668265263 + q[..., 2] * 2147483647 + seed * 1274126177) & 0xffffffff
        h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = (h ^ (h >> 16)) & 0xffff
        w = np.prod(np.where(o == 1, u, 1 - u), axis=-1); out = out + w * h / 65535.0
    return out
def fbm(p, seed, n=5):
    a, s, t = 0.5, 0, 0
    for k in range(n): s = s + a * noise3(p, seed + k); t += a; p = p * 2.03 + 3.1; a *= 0.5
    return s / t
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def bake(name, K, out):
    lon = (np.arange(W) + 0.5) / W * 2 * np.pi; lat = np.pi / 2 - (np.arange(H) + 0.5) / H * np.pi
    lon, lat = np.meshgrid(lon, lat); c = np.cos(lat)
    d = np.stack([-np.cos(lon) * c, np.sin(lat), np.sin(lon) * c], -1)          # the way three.js wraps a sheet round a SphereGeometry
    s = K['seed'] * 100; warp = np.stack([fbm(d * 1.7 + 5, s + 1), fbm(d * 1.7 + 11, s + 21), fbm(d * 1.7 + 17, s + 41)], -1) - 0.5
    q = d + warp * 1.25; cloud = fbm(q * 2.1, s + 61, 6); hue = fbm(q * 1.2 + 7, s + 81, 4); fil = 1 - np.abs(fbm(q * 2.7 + 2, s + 101, 6) * 2 - 1)
    pole = np.array(K['band']); pole = pole / np.linalg.norm(pole); band = np.exp(-((d @ pole + (warp[..., 0]) * 0.7) / 0.42) ** 2)
    at, reach, k = K['at']; at = np.array(at) / np.linalg.norm(at); near = k * np.exp(-(np.arccos(np.clip(d @ at, -1, 1)) / reach) ** 2)
    cv = K.get('cover', 0); m = ss(0.40 - cv, 0.74 - cv, cloud) * (0.22 + 0.78 * band) * (0.35 + 0.9 * near); mix = ss(0.40, 0.60, hue)[..., None]
    col = np.array(K['base'], float) * (0.7 + 0.6 * band[..., None]) + (np.array(K['a']) * mix + np.array(K['b']) * (1 - mix)) * m[..., None] * 1.05
    col += np.array(K['c']) * (ss(0.90, 0.995, fil) * ss(0.08, 0.5, m) * 0.42)[..., None]                       # the hot threads
    col *= (1 - 0.72 * ss(0.52, 0.72, fbm(q * 3.4 + 21, s + 121, 5)) * band)[..., None]                           # the dark dust lanes
    col += (np.random.default_rng(K['seed']).random(col.shape[:2]) - 0.5)[..., None] * 3                          # a grain against banding
    im = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)); im.save(os.path.join(out, 'sky_neb_%s.jpg' % name), quality=90); print(name, im.size)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else SKIES
    for n in only: bake(n, SKIES[n], out)
