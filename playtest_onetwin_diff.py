# playtest_onetwin_diff.py — compares playtest_onetwin.js's three pictures (2026-12-21, job 03). Repo-only dev tooling.
#   python3 -I playtest_onetwin_diff.py <dir>   ->  A vs B (joined vs the old way) beside A vs C (joined twice: the noise floor)
# Writes <dir>/<race>_diff_AB.png (every differing pixel in red over the dimmed picture).
import sys
from PIL import Image, ImageChops

import glob, os

d = sys.argv[1] if len(sys.argv) > 1 else 'shots/onetwin'


def diff(x, y, tol=8):
    g = ImageChops.difference(x, y).convert('L').point(lambda v: 255 if v > tol else 0)
    return g, g.histogram()[255]


for fa in sorted(glob.glob(os.path.join(d, '*_A.png'))):
    nm = os.path.basename(fa)[:-6]
    try:
        A, B, C = [Image.open('%s/%s_%s.png' % (d, nm, k)).convert('RGB') for k in 'ABC']
    except OSError:
        continue
    n = A.size[0] * A.size[1]
    gab, ab = diff(A, B)
    gac, ac = diff(A, C)
    print('%-18s A vs B (joined vs old way): %6d px (%.4f %%)   A vs C (joined twice, the noise floor): %6d px (%.4f %%)' % (nm, ab, 100.0 * ab / n, ac, 100.0 * ac / n))
    out = A.point(lambda v: v // 3)
    out.paste((255, 0, 0), mask=gab)
    out.save('%s/%s_diff_AB.png' % (d, nm))
