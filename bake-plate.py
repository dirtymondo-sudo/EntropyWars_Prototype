#!/usr/bin/env python3
"""THE PLATES (2026-11-28, mondo: "make sure it has a texture and not just plain color, maybe a different font ... sedans that
aren't sedaniel ... need a different license plate maybe a generated one"). Draws the Sedan's licence plate sheets, no Blender.
Run: python3 bake-plate.py <BarlowCondensed-Bold.ttf> <BarlowCondensed-SemiBold.ttf> <out dir>          (needs Pillow + numpy)
Out: plate_sedaniel.png  1024 x 322  SEDANIEL's own plate: DOOR, the company band with its small door, MOTOR POOL
     plate_kit.png       1024 x 768  what the game writes every other sedan's plate from (three-renderer.js THE PLATES):
                                     y   0..322  a blank Disaster City plate (no number)
                                     y 322..700  the characters 0-9 A-Z pressed out, on white (laid on by multiply), 12 a row,
                                                 a cell 85 x 126
                                     y 704..768  the frame's plastic (x 0..512), the bolts' zinc (x 512..1024)
bake-sedan-bot.py --plates <out dir> puts both in the model. The face is Barlow Condensed (OFL, drawn after road-sign and
licence-plate lettering). Notes: docs/notes/door-gun-skate-vehicles.md "THE SEDAN'S IDLES + THE PLATES"."""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

BOLD, SEMI, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
W, H = 1024, 322
CW, CH, COLS = 85, 126, 12
CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
INK = (22, 34, 88)
rng = np.random.default_rng(1128)

def noise(w, h, blur, amp):
    a = rng.normal(0, 1, (h, w)).astype(np.float32)
    im = Image.fromarray(np.uint8(np.clip(a * 40 + 128, 0, 255))).filter(ImageFilter.GaussianBlur(blur))
    b = np.asarray(im, np.float32) - 128
    return b / (np.abs(b).max() + 1e-6) * amp

def face():
    """the plate's sheet: an off-white reflective film (a faint diamond lattice), grain, mottling, road grime, scratches"""
    a = np.empty((H, W, 3), np.float32); a[:] = (238, 236, 226)
    a += noise(W, H, 0.6, 5)[..., None] + noise(W, H, 28, 5)[..., None]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    lat = np.minimum(np.abs(((xx + yy * 0.58) % 14) - 7), np.abs(((xx - yy * 0.58) % 14) - 7))
    a -= (lat < 0.8)[..., None] * 7.0                                      # the film's diamonds
    grime = np.clip((yy - H * 0.55) / (H * 0.45), 0, 1) ** 2 * (0.6 + 0.4 * (noise(W, H, 18, 1) + 1) / 2)
    edge = np.clip(1 - np.minimum(np.minimum(xx, W - xx), np.minimum(yy, H - yy)) / 46, 0, 1) ** 2
    dirt = np.clip(grime * 0.42 + edge * 0.30 + np.clip(noise(W, H, 5, 1), 0.45, 1) * 0.10 - 0.045, 0, 0.6)
    a = a * (1 - dirt[..., None]) + np.array((104, 86, 62), np.float32) * dirt[..., None]
    im = Image.fromarray(np.uint8(np.clip(a, 0, 255)))
    d = ImageDraw.Draw(im, 'RGBA')
    for i in range(26):                                                    # scratches
        x, y = rng.uniform(40, W - 40), rng.uniform(30, H - 20); ln = rng.uniform(20, 120); an = rng.uniform(-0.5, 0.5)
        c = (255, 255, 250, 70) if i % 3 else (70, 60, 50, 60)
        d.line([(x, y), (x + math.cos(an) * ln, y + math.sin(an) * ln)], fill=c, width=1)
    return im

def emboss(mask, depth=1.0, ink=INK):
    """a pressed-out shape, as a sheet to MULTIPLY on the face: white where nothing is, a soft shadow down-right of the shape,
    the ink inside it lit from the top-left"""
    m = np.asarray(mask, np.float32) / 255
    hgt = np.asarray(mask.filter(ImageFilter.GaussianBlur(2.2 * depth)), np.float32) / 255
    gy, gx = np.gradient(hgt)
    lit = -(gx + gy) * 5.5 * depth                                        # + on the top-left flank
    sh = np.asarray(ImageChops.offset(mask, int(4 * depth), int(5 * depth)).filter(ImageFilter.GaussianBlur(3.2 * depth)), np.float32) / 255
    out = np.ones(m.shape + (3,), np.float32) * 255
    out *= (1 - 0.34 * np.clip(sh - m, 0, 1))[..., None]                   # the shadow on the sheet
    out *= (1 + np.clip(lit, -0.22, 0.0) * (1 - m))[..., None]             # the dark flank outside the ink
    wear = 1 + np.clip(noise(m.shape[1], m.shape[0], 1.2, 1), 0.55, 1) * 0.5 - 0.27
    col = np.array(ink, np.float32)[None, None, :] * wear[..., None] * (1 + np.clip(lit, -0.5, 0.9))[..., None] + np.clip(lit, 0, 1)[..., None] * 90
    out = out * (1 - m[..., None]) + np.clip(col, 0, 255) * m[..., None]
    return Image.fromarray(np.uint8(np.clip(out, 0, 255)))

def text_mask(size, s, font, cx, cy, track=0, squeeze=None):
    """the word as a mask, centred on cx, cy; `squeeze` = the widest it may be (narrowed to fit)"""
    ws = [font.getlength(c) for c in s]; tw = sum(ws) + track * (len(s) - 1)
    a, dsc = font.getmetrics(); bb = font.getbbox('H'); cap = bb[3] - bb[1]
    tmp = Image.new('L', (int(tw) + 8, a + dsc + 8), 0); d = ImageDraw.Draw(tmp); x = 4
    for c, w in zip(s, ws): d.text((x, 4), c, 255, font=font); x += w + track
    if squeeze and tmp.width > squeeze: tmp = tmp.resize((int(squeeze), tmp.height), Image.LANCZOS)
    m = Image.new('L', size, 0); m.paste(tmp, (int(cx - tmp.width / 2), int(cy - cap / 2 - bb[1] - 4)))
    return m

def rrect(size, box, r, width=0):
    m = Image.new('L', size, 0); d = ImageDraw.Draw(m)
    if width: d.rounded_rectangle(box, r, outline=255, width=width)
    else: d.rounded_rectangle(box, r, fill=255)
    return m

def blank(band):
    im = face()
    rim = rrect((W, H), (15, 15, W - 16, H - 16), 26, 7)                   # the pressed rim
    im = ImageChops.multiply(im, emboss(rim, 0.8))
    cx = W / 2 + (band / 2 if band else 0)
    small = ImageFont.truetype(SEMI, 46)
    top = text_mask((W, H), 'DISASTER CITY', small, cx, 54, track=9)       # printed flat, a little worn
    a = np.asarray(im, np.float32); t = (np.asarray(top, np.float32) / 255 * np.clip(0.80 + noise(W, H, 1.5, 0.25), 0, 1))[..., None]
    im = Image.fromarray(np.uint8(a * (1 - t) + np.array(INK, np.float32) * t))
    d = ImageDraw.Draw(im, 'RGBA')
    for sx in (-1, 1):                                                     # the two lower bolt slots, empty
        x = cx + sx * 300; d.rounded_rectangle((x - 17, H - 50, x + 17, H - 37), 6, fill=(34, 30, 28, 255)); d.rounded_rectangle((x - 17, H - 50, x + 17, H - 47), 3, fill=(0, 0, 0, 120))
    st = Image.new('RGBA', (70, 64), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)   # the year tag: its registration ran out in 2019 (data.js, the roster note)
    sd.rounded_rectangle((2, 2, 67, 61), 7, fill=(176, 30, 26, 255), outline=(120, 16, 14, 255), width=2)
    sd.text((35, 30), '19', (250, 244, 232, 255), font=ImageFont.truetype(BOLD, 50), anchor='mm')
    st = st.rotate(-4, resample=Image.BICUBIC, expand=True); im.paste(st, (W - 122, H - 100), st)
    out = np.asarray(im, np.float32)                                       # the corners: the frame's dark shows round the sheet
    keep = np.asarray(rrect((W, H), (0, 0, W - 1, H - 1), 30).filter(ImageFilter.GaussianBlur(1)), np.float32)[..., None] / 255
    return Image.fromarray(np.uint8(out * keep + np.array((20, 20, 23), np.float32) * (1 - keep)))

def sedaniel():
    band = 150
    im = blank(band)
    d = ImageDraw.Draw(im, 'RGBA')
    d.rounded_rectangle((27, 27, band + 6, H - 28), 14, fill=INK + (255,))  # the company band
    a = np.asarray(im, np.float32); a[:, :band + 8] += noise(band + 8, H, 0.7, 6)[..., None]; im = Image.fromarray(np.uint8(np.clip(a, 0, 255)))
    d = ImageDraw.Draw(im, 'RGBA')
    bx = (27 + band + 6) / 2; dw, dh = 54, 104; dy = 132
    d.rectangle((bx - dw / 2 - 5, dy - dh / 2 - 5, bx + dw / 2 + 5, dy + dh / 2), fill=(236, 232, 220, 255))            # a small door in its frame
    d.rectangle((bx - dw / 2, dy - dh / 2, bx + dw / 2, dy + dh / 2), fill=(206, 200, 186, 255), outline=INK + (255,), width=2)
    for (y0, y1) in ((dy - dh / 2 + 9, dy - 6), (dy + 6, dy + dh / 2 - 9)): d.rectangle((bx - dw / 2 + 9, y0, bx + dw / 2 - 9, y1), outline=INK + (255,), width=3)
    d.ellipse((bx + dw / 2 - 13, dy - 5, bx + dw / 2 - 5, dy + 5), fill=(214, 170, 60, 255))
    d.text((bx, H - 68), 'D.O.O.R.', (236, 232, 220, 255), font=ImageFont.truetype(SEMI, 30), anchor='mm')
    cx = W / 2 + band / 2
    big = ImageFont.truetype(BOLD, 236)
    im = ImageChops.multiply(im, emboss(text_mask((W, H), 'DOOR', big, cx, 176, track=26)))
    low = text_mask((W, H), 'MOTOR POOL', ImageFont.truetype(SEMI, 34), cx, H - 46, track=8)
    a = np.asarray(im, np.float32); t = (np.asarray(low, np.float32) / 255 * 0.85)[..., None]
    return Image.fromarray(np.uint8(a * (1 - t) + np.array(INK, np.float32) * t))

def kit():
    k = Image.new('RGB', (W, 768), (255, 255, 255))
    k.paste(blank(0), (0, 0))
    f = ImageFont.truetype(BOLD, 150)
    for i, c in enumerate(CHARS):
        cell = emboss(text_mask((CW + 40, CH + 40), c, f, (CW + 40) / 2, (CH + 40) / 2, squeeze=CW - 8), 0.75).crop((20, 20, 20 + CW, 20 + CH))
        k.paste(cell, ((i % COLS) * CW, 322 + (i // COLS) * CH))
    a = np.empty((64, 512, 3), np.float32); a[:] = (26, 26, 30); a += noise(512, 64, 0.8, 7)[..., None] + noise(512, 64, 9, 4)[..., None]
    a[:5] += 26; a[-6:] -= 12                                                 # the frame: moulded plastic, a lit top edge
    k.paste(Image.fromarray(np.uint8(np.clip(a, 0, 255))), (0, 704))
    b = np.empty((64, 512, 3), np.float32); b[:] = (168, 170, 172)
    b += np.repeat(noise(1, 64, 0.0, 16), 512, axis=1)[..., None] + noise(512, 64, 0.7, 8)[..., None] + noise(512, 64, 12, 10)[..., None] * np.array((1.0, 0.8, 0.5), np.float32)
    k.paste(Image.fromarray(np.uint8(np.clip(b, 0, 255))), (512, 704))        # the bolts: brushed zinc, a little rust in it
    return k

os.makedirs(OUT, exist_ok=True)
sedaniel().save(os.path.join(OUT, 'plate_sedaniel.png'))
kit().save(os.path.join(OUT, 'plate_kit.png'))
print('WROTE', OUT)
