#!/usr/bin/env python3
"""bake-surfaces.py (2026-12-27): THE SURFACES, the ten small near-white grain sheets that every plain-colour part wears.

  python3 -I bake-surfaces.py <folder with the source sheets> <out dir>

Each one is made from a sheet already in the game (the urban pack + the terrain sheets, those files are only read): its colour is
taken out, its large light and dark areas are levelled (so it tiles without a pattern) and its mean is brought to 0.88, so a part
keeps its own colour and gains a grain. 256 px, a few KB each. three-renderer.js THE SURFACES puts them on (`_surfDress`);
the keys are data.js DOOR_HQ.textures surf_*. Then: node sync-zip.js --put <out>/surf_X.png Assets/world/hq/textures/surf_X.png
Notes: docs/notes/models-assets.md "THE SURFACES"."""
import sys, os
import numpy as np
from PIL import Image
SRC = {  # key: (source file, how strong the grain is, how wide the levelling blur is in px of a 256 sheet)
    'metal': ('MetalGeneric1a', .085, 60), 'paint': ('MetalPanelPainted1a', .055, 40), 'cloth': ('ClothTattered1a', .10, 60),
    'velour': ('CarpetPlain1a', .045, 40), 'leather': ('PlasterWallGeneric2a', .05, 24), 'wood': ('WoodGeneric1a', .10, 40),
    'plaster': ('PlasterWallGeneric1a', .05, 50), 'plastic': ('ConcreteStucco1a', .035, 20), 'rock': ('ConcreteGeneric2a', .15, 90), 'scale': ('T_skin', .10, 40),
}
def blur(a, s):   # a wrapped gaussian by FFT: the sheet stays seamless
    f = np.fft.fftfreq(a.shape[0]); g = np.exp(-2 * (np.pi * s) ** 2 * f ** 2)
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g[:, None] * g[None, :]))
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
for k, (f, amp, wide) in SRC.items():
    im = Image.open(os.path.join(src, f + '.png')).convert('L')
    if k == 'paint': im = im.crop((im.width // 10, 0, im.width - im.width // 10, im.height))   # without its rivets
    a = np.asarray(im.resize((256, 256), Image.BICUBIC), float)
    if k == 'paint':   # the crop broke its sides: cross-fade them back into a loop
        w = 40; t = np.linspace(0, 1, w)[None, :]; left = a[:, :w].copy(); a[:, :w] = left * t + a[:, -w:] * (1 - t); a = np.asarray(Image.fromarray(a[:, :-w].astype('uint8')).resize((256, 256), Image.BICUBIC), float)
    a = a - blur(a, wide / 2); a = np.clip(a / (a.std() + 1e-6), -2.6, 1.4)
    a = .88 + a * amp; a = np.clip(a - a.mean() + .88, .3, 1)
    Image.fromarray((a * 255).astype('uint8')).convert('RGB').save(os.path.join(out, 'surf_%s.png' % k))
    print(k, round(a.mean(), 3), round(a.std(), 3))
