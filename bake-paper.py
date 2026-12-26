# bake-paper.py — THE PAPER STOCK (2026-12-26): the pictures LOOSE PAPER is made of. Real CC0 paper scans (ambientCG Paper001,
# 002, 003, 005) lit from the upper left through their own normal maps, cut into sheets with folds, worn edges and a turned
# corner; the clips from bake-paper-clips.py get their shadow here; the ID card's plastic, print and foil.
#   python3 -I bake-paper.py <folder with Paper001/ Paper002/ … (2K-JPG)> <clips dir> <DOOR logo black.png> <out dir>
# Writes lp_*.webp for R2 Assets/ui/paper/ (styles-base.css `--lp-*`). Notes: docs/notes/ui-menus-audio.md "THE PAPER STOCK".
import sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
src, clips, logo, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True)
CREAM = np.array([246, 238, 217], np.float32)

def seal_im(s):
    L = Image.open(logo).convert('RGBA'); L = L.crop(L.getchannel('A').getbbox()); L.thumbnail((s, s), Image.LANCZOS); return L
def scan(name, kind): return Image.open(glob.glob(f'{src}/{name}/*_{kind}.jpg')[0]).convert('RGB')
def tiled(im, w, h, size):                      # a scan at `size` px a repeat, laid over w x h
    t = im.resize((size, size), Image.LANCZOS); o = Image.new('RGB', (w, h))
    for y in range(0, h, size):
        for x in range(0, w, size): o.paste(t, (x, y))
    return np.asarray(o, np.float32)
_c = {}
def S(name, kind):
    if (name, kind) not in _c: _c[name, kind] = scan(name, kind)
    return _c[name, kind]
def slope(name, w, h, size, off=(0, 0)):        # light from the upper left on the scan's own relief: about -1..1
    n = tiled(S(name, 'NormalGL'), w + off[0], h + off[1], size)[off[1]:, off[0]:] / 127.5 - 1
    return -n[..., 0] * .62 + n[..., 1] * .78
def cloud(w, h, cell, seed):                    # soft uneven ageing
    r = np.random.default_rng(seed); a = r.integers(0, 255, (max(2, h // cell + 2), max(2, w // cell + 2)), np.uint8)
    return np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC), np.float32) / 127.5 - 1
def blur(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)
def save(rgb, a, name, q=86):
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    if a is not None: im.putalpha(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)))
    p = f'{out}/lp_{name}.webp'; im.save(p, quality=q, method=6, alpha_quality=92); print(name, im.size, os.path.getsize(p) // 1024, 'KB')

def stock(w, h, seed, tint=CREAM, fibre=.16, wrinkle=.34, crumple=.05, sz=1.0):
    speck = tiled(S('Paper002', 'Color'), w, h, int(900 * sz)); speck = speck / speck.mean((0, 1))
    light = 1 + fibre * slope('Paper001', w, h, int(700 * sz)) + wrinkle * slope('Paper005', w, h, int(1100 * sz), (seed * 97 % 500, seed * 53 % 500)) \
              + crumple * slope('Paper003', w, h, int(1000 * sz), (seed * 31 % 400, seed * 71 % 400))
    rgb = tint * (speck ** 1.25) * light[..., None]
    age = cloud(w, h, 210, seed)[..., None]
    return rgb * (1 + age * np.array([.008, .014, .03]))

def edges(w, h, seed, wear=2.2, ear=0, torn=None):   # the cut of the sheet: alpha, nibbled a little; torn = one ripped side
    a = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(a); r = np.random.default_rng(seed)
    def run(n, amp, step=9):
        k = max(2, n // step); v = r.random(k) ** 9 * amp + np.interp(np.arange(k), np.arange(0, k + 9, 9), r.random(k // 9 + 2)[:len(np.arange(0, k + 9, 9))]) * amp * .3; return np.interp(np.arange(0, n, 3), np.linspace(0, n, k), v)
    def rip(n, amp):
        v = np.cumsum(r.normal(0, 1, n // 3 + 1)); v -= np.linspace(v[0], v[-1], len(v)); v = (v - v.min()) / (np.ptp(v) + 1e-6)
        return v * amp + r.random(len(v)) * amp * .16
    W, H = w * 2 - 1, h * 2 - 1; xs = np.arange(0, W, 3); ys = np.arange(0, H, 3)
    T, B = run(W, wear * 2)[:len(xs)], run(W, wear * 2)[:len(xs)]; L, R = run(H, wear * 2)[:len(ys)], run(H, wear * 2)[:len(ys)]
    if torn: R = rip(H, torn * 2)[:len(ys)]
    pts = [(x, t) for x, t in zip(xs, T)] + [(W - q, y) for y, q in zip(ys, R)] + [(x, H - b) for x, b in zip(xs[::-1], B[::-1])] + [(l, y) for y, l in zip(ys[::-1], L[::-1])]
    d.polygon(pts, fill=255)
    if ear: d.polygon([(W + 1, H + 1), (W + 1, H - ear * 2), (W - ear * 2, H + 1)], fill=0)
    return np.asarray(a.resize((w, h), Image.LANCZOS), np.float32)

def sheet(name, w, h, seed, folds=(), ear=0, ring=None, seal=None, tint=CREAM, **k):
    rgb = stock(w, h, seed, tint, **k); al = edges(w, h, seed, ear=ear)
    X, Y = np.arange(w, dtype=np.float32)[None, :], np.arange(h, dtype=np.float32)[:, None]
    for ax, at, up in folds:                        # a letter fold: one face lit, one shaded, a rubbed line down the crease
        t = (Y - at * h if ax == 'h' else X - at * w); wob = cloud(w, h, 60, seed + 5) * 1.4; t = t + wob
        rgb = rgb * (1 + up * (.055 * np.exp(-np.abs(t) / 26) * np.sign(t) * -1))[..., None]
        rgb = rgb + (np.exp(-(t / 1.5) ** 2) * (15 + 16 * cloud(w, h, 14, seed + 9)) * up)[..., None]
    inside = blur(al, 26) / 255; e = np.clip((1 - inside) * 2, 0, 1)[..., None]          # browned towards the edge
    rgb = rgb * (1 - e * np.array([.07, .115, .2])); 
    rim = al - np.roll(np.roll(al, 2, 0), 2, 1); rim2 = al - np.roll(np.roll(al, -2, 0), -2, 1)
    rgb = rgb + np.clip(rim, 0, 255)[..., None] * .1 - np.clip(rim2, 0, 255)[..., None] * .22
    if ring:                                        # where somebody put a mug down
        cx, cy, r = ring; R = np.hypot(X - cx * w, Y - cy * h) + cloud(w, h, 150, seed + 2) * 1.2; n = np.clip(.6 + .75 * cloud(w, h, 70, seed + 3), 0, 1)
        m = (np.exp(-((R - r) / 3.2) ** 2) * .8 + np.exp(-((R - r + 7) / 7) ** 2) * .26 + (R < r) * .035) * n
        rgb = rgb * (1 - m[..., None] * np.array([.2, .36, .56]))
    if seal:                                        # the Department's own seal, a worn ink print
        cx, cy, s, op = seal; L = seal_im(s); q = np.asarray(L, np.float32)
        ink = q[..., 3] / 255 * (1 - q[..., :3].mean(2) / 255); m = np.zeros((h, w), np.float32); x0, y0 = int(cx * w - L.width / 2), int(cy * h - L.height / 2)
        m[y0:y0 + L.height, x0:x0 + L.width] = ink; m *= op * np.clip(.75 + .45 * cloud(w, h, 9, seed + 4) + .3 * cloud(w, h, 60, seed), .1, 1)
        rgb = rgb * (1 - m[..., None] * np.array([.75, .62, .38]))
    if ear:                                         # the turned corner lies back on the sheet
        fl = Image.new('L', (w, h), 0); ImageDraw.Draw(fl).polygon([(w - 1, h - ear), (w - ear, h - 1), (w - ear + 2, h - ear + 4)], fill=255)
        sh = np.asarray(ImageChops.offset(fl, -4, -3).filter(ImageFilter.GaussianBlur(6)), np.float32) / 255
        rgb = rgb * (1 - .38 * sh[..., None]); m = np.asarray(fl.filter(ImageFilter.GaussianBlur(.7)), np.float32)[..., None] / 255
        d = ((w - X) + (h - Y) - ear) / ear
        rgb = rgb * (1 - m) + (stock(w, h, seed + 3, tint * .95) * (1.03 - .13 * np.clip(d, 0, 1))[..., None]) * m
    save(rgb, al, name, 80)

def tile():
    n = 640                                          # seamless: every scan repeats inside n
    speck = tiled(S('Paper002', 'Color'), n, n, n); speck = speck / speck.mean((0, 1))
    li = 1 + .17 * slope('Paper001', n, n, n) + .30 * slope('Paper005', n, n, n)
    save(CREAM * (speck ** 1.3) * li[..., None], None, 'tile', 80)

def slip(name, w, h, seed, torn):
    rgb = stock(w, h, seed, sz=.8); al = edges(w, h, seed, wear=1.4, torn=torn)
    e = np.clip((1 - blur(al, 9) / 255) * 1.9, 0, 1)[..., None]; rgb = rgb * (1 - e * np.array([.06, .1, .18]))
    core = np.clip(al - np.roll(al, -7, 1), 0, 255)[..., None] / 255   # the white core of the tear
    rgb = rgb * (1 - core * .8) + np.array([255, 253, 246]) * core * .8
    save(rgb, al, name)

def folder(w=1300, h=230):                          # manila card: the sleeve behind the team's name
    m = np.array([226, 190, 124], np.float32); rgb = stock(w, h, 11, m, fibre=.2, wrinkle=.42, crumple=.1)
    al = edges(w, h, 12, wear=1.2); c = Image.new('L', (w, h), 0); ImageDraw.Draw(c).rounded_rectangle((0, 0, w - 1, h - 1), 16, fill=255); al = np.minimum(al, np.asarray(c, np.float32))
    e = np.clip((1 - blur(al, 12) / 255) * 1.9, 0, 1)[..., None]; rgb = rgb * (1 - e * np.array([.1, .16, .26]))
    Y = np.arange(h)[:, None]
    for y in (15, h - 16):                           # scored lines, as pressed by the die
        rgb = rgb * (1 - .16 * np.exp(-((Y - y) / 1.6) ** 2) + .1 * np.exp(-((Y - y - 3) / 1.6) ** 2))[..., None]
    rim = al - np.roll(np.roll(al, 3, 0), 3, 1); rim2 = al - np.roll(np.roll(al, -3, 0), -3, 1)
    save(rgb + np.clip(rim, 0, 255)[..., None] * .14 - np.clip(rim2, 0, 255)[..., None] * .2, al, 'folder')

def tape(w=300, h=92, seed=4):
    rng = np.random.default_rng(seed); li = 1 + .5 * slope('Paper005', w, h, 420) + .5 * slope('Paper003', w, h, 360) * .4
    X = np.arange(w)[None, :]; crepe = np.interp(np.arange(w), np.arange(0, w + 4, 4), rng.normal(0, .022, w // 4 + 2)[:len(np.arange(0, w + 4, 4))])
    rgb = np.array([226, 206, 152], np.float32) * (li + crepe[None, :])[..., None]; al = np.zeros((h, w), np.float32)
    def rip(): 
        v = np.interp(np.arange(h), np.arange(0, h + 5, 5), rng.random(h // 5 + 2)[:len(np.arange(0, h + 5, 5))]); return v * 9 + rng.random(h) * 2
    l, r = rip(), w - 1 - rip(); al[(X >= l[:, None]) & (X <= r[:, None])] = 214
    save(rgb, blur(al, .6), 'tape')

def button(name, w, h, ink, seed):                  # a thick coloured card: the ink rubbed off the corners and edges down to the pale core
    m = np.array(ink, np.float32); core = np.array([232, 222, 196], np.float32); X, Y = np.arange(w)[None, :], np.arange(h)[:, None]
    speck = tiled(S('Paper002', 'Color'), w, h, 700); speck = speck / speck.mean((0, 1))
    li = 1 + .62 * slope('Paper001', w, h, 1000) + .85 * slope('Paper005', w, h, 1100, (seed * 97 % 400, seed * 53 % 400)) + .24 * slope('Paper003', w, h, 760)
    dust = np.clip(.5 + .8 * cloud(w, h, 70, seed + 6), 0, 1)[..., None] * .11   # the ink faded in patches
    rgb = (m * (1 - dust) + core * dust) * speck ** 2 * li[..., None] * (1.07 - .13 * Y / h)[..., None]
    al = edges(w, h, seed, wear=1.5); c = Image.new('L', (w * 2, h * 2), 0); ImageDraw.Draw(c).rounded_rectangle((0, 0, w * 2 - 1, h * 2 - 1), 11, fill=255)
    al = np.minimum(al, np.asarray(c.resize((w, h), Image.LANCZOS), np.float32))
    r = np.random.default_rng(seed); fine = r.random((h, w)).astype(np.float32); fine = blur(fine * 255, .8) / 255 - .5
    d = np.minimum(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y)).astype(np.float32); cd = np.hypot(np.minimum(X, w - 1 - X), np.minimum(Y, h - 1 - Y))
    rub = 1.3 + 2.6 * np.clip(cloud(w, h, 46, seed + 1), 0, 1) + 9 * np.exp(-cd / 13) * np.clip(.5 + cloud(w, h, 20, seed + 2), 0, 1) + fine * 9
    k = np.clip((rub - d) / 1.6, 0, 1)[..., None] * .82; rgb = rgb * (1 - k) + core * li[..., None] * k
    low = np.clip((Y - (h - 6)) / 3, 0, 1)[..., None]; rgb = rgb * (1 - .42 * low)            # the card's own thickness along the foot
    save(rgb, al, name, 88)

def metal(name, edge, k, crop, to):                     # clip picture + its shadow, which falls on the sheet only (below `edge`)
    im = Image.open(f'{clips}/{name}.png').convert('RGBA'); a = im.getchannel('A'); w, h = im.size
    s1 = ImageChops.offset(a, 9, 11).filter(ImageFilter.GaussianBlur(7)).point(lambda v: v * .62); s2 = ImageChops.offset(a, 3, 4).filter(ImageFilter.GaussianBlur(2)).point(lambda v: v * .5)
    sh = ImageChops.lighter(s1, s2); sh.paste(0, (0, 0, w, edge)); o = Image.new('RGBA', (w, h), (38, 24, 8, 0)); o.putalpha(sh); o.alpha_composite(im)
    o = o.crop(crop); o = o.resize((round(o.width * k), round(o.height * k)), Image.LANCZOS); o.save(f'{out}/lp_{to}.webp', quality=92, method=6); print(name, o.size)

def idcard(w=660, h=940):                           # printed plastic: security lines, a barcode; card.webp lies under the words
    rgb = np.ones((h, w, 3), np.float32) * np.array([247, 243, 232]); X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    R = np.hypot(X - w * .5, (Y - h * .74) * 1.15); A = np.arctan2(Y - h * .74, X - w * .5)
    f1 = np.sin((Y + 26 * np.sin(X / 58) + 11 * np.sin(X / 23)) / 2.6); f2 = np.sin((R + 17 * np.sin(A * 12)) / 3.1)
    ln = lambda f: np.clip((f - .55) / .4, 0, 1)
    rgb = rgb * (1 - ln(f1)[..., None] * np.array([.10, .055, .035]) - ln(f2)[..., None] * (np.exp(-(R / 330) ** 2))[..., None] * np.array([.03, .075, .10]))
    rgb = rgb * (1 + .05 * slope('Paper001', w, h, 500))[..., None]
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im); r = np.random.default_rng(64); x = 36
    while x < w - 40:                                # the barcode along the foot
        b = int(r.choice([2, 2, 3, 5, 7])); d.rectangle((x, h - 54, min(x + b, w - 37), h - 20), fill=(44, 38, 32)); x += b + int(r.choice([2, 3, 3, 5, 6])) + 1
    im.save(f'{out}/lp_card.webp', quality=84, method=6); print('card', im.size)
    # the laminate over everything: sheen, hair scratches, the clear lip round the edge, the foil seal
    white = np.zeros((h, w), np.float32); dark = np.zeros((h, w), np.float32)
    t = (X * .8 + Y) / (w * .8 + h); white += 30 * np.exp(-((t - .30) / .055) ** 2) + 17 * np.exp(-((t - .41) / .018) ** 2) + 14 * np.exp(-((t - .83) / .06) ** 2)
    sc = Image.new('L', (w * 2, h * 2), 0); ds = ImageDraw.Draw(sc)
    for _ in range(46):
        x0, y0 = r.integers(0, w * 2), r.integers(0, h * 2); an = r.normal(.6, .5); L = r.integers(30, 240); ds.line((x0, y0, x0 + L * np.cos(an), y0 + L * np.sin(an)), fill=int(r.integers(26, 90)), width=2)
    white += np.asarray(sc.resize((w, h), Image.LANCZOS), np.float32) * .55
    def ringm(i0, i1, rad):
        m = Image.new('L', (w, h), 0); q = ImageDraw.Draw(m); q.rounded_rectangle((i0, i0, w - 1 - i0, h - 1 - i0), rad, fill=255); q.rounded_rectangle((i1, i1, w - 1 - i1, h - 1 - i1), max(2, rad - (i1 - i0)), fill=0); return np.asarray(m, np.float32) / 255
    lit = np.clip(1.25 - t * 1.4, .12, 1); white += ringm(0, 3, 20) * 215 * lit + ringm(9, 11, 14) * 100 * lit; dark += ringm(0, 3, 20) * 120 * (1 - lit) + ringm(7, 9, 15) * 34
    a = np.clip(white + dark, 0, 255); col = (white / np.maximum(a, 1))[..., None] * 255
    g = np.dstack([np.repeat(col, 3, 2), a]); g = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8), 'RGBA')
    s = 108; yy, xx = np.mgrid[0:s, 0:s].astype(np.float32); rr = np.hypot(xx - s / 2 + .5, yy - s / 2 + .5); an = np.arctan2(yy - s / 2, xx - s / 2)
    hue = (an / 3.1416 * 1.5 + rr / 60) % 1; ray = .5 + .5 * np.sin(an * 36 + rr / 4)     # a stamped foil disc, its rays turning the light
    foil = np.asarray(Image.fromarray(np.dstack([hue * 255, 62 + 38 * ray, 196 + 52 * ray]).astype(np.uint8), 'HSV').convert('RGB'), np.float32)
    fa = np.clip((s / 2 - 1.5 - rr) * 255, 0, 255) * .62; edge = np.exp(-((rr - s / 2 + 5) / 1.6) ** 2)[..., None]; foil = foil * (1 - .4 * edge)
    L = seal_im(66); q = np.asarray(L, np.float32); ink = q[..., 3] / 255 * (1 - q[..., :3].mean(2) / 255); y0, x0 = (s - L.height) // 2, (s - L.width) // 2
    m = np.zeros((s, s), np.float32); m[y0:y0 + L.height, x0:x0 + L.width] = ink
    foil = foil * (1 - .72 * m[..., None]); fa = np.maximum(fa, m * 225)
    g.alpha_composite(Image.fromarray(np.dstack([foil, fa]).astype(np.uint8), 'RGBA'), (w - 50 - s, 116))
    g.save(f'{out}/lp_plastic.webp', quality=88, method=6, alpha_quality=92); print('laminate', g.size, os.path.getsize(f'{out}/lp_plastic.webp') // 1024)

tile()
sheet('sheet_site', 900, 720, 3, folds=[('v', .5, 1)], ear=54, ring=(.80, .86, 92))
sheet('sheet_wide', 900, 560, 13, folds=[('v', .5, -1)], ear=46)
sheet('sheet_tall', 900, 1440, 7, folds=[('h', .335, 1), ('h', .67, -1)], ear=0)
sheet('sheet_file', 900, 1360, 21, folds=[('h', .5, 1)], ear=60, seal=(.80, .90, 170, .34))
slip('slip', 1100, 84, 5, 16); slip('note', 1200, 300, 9, 0)
folder(); tape(); idcard()
button('btn_go', 1000, 150, (24, 122, 68), 17); button('btn_back', 480, 150, (176, 38, 42), 29)
metal('clip', 200, .62, (50, 0, 300, 780), 'paperclip'); metal('binder', 150, .62, (30, 50, 640, 760), 'binderclip')
