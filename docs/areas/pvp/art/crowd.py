#!/usr/bin/env python3
"""THE COLOSSEUM'S CROWD (2026-12-25): the units' own 3D pictures side by side, three rows of people seen from the front and the same three from behind.
     python3 -I crowd.py <shots dir> <out dir>
   <shots dir> = `bake-busts.js` pictures at SIZE 256 with its two turns set to 0.15 (front, `_r`) and PI + 0.15 (back, `_l`). A row is 9.2 m of seats
   (16 places, one or two empty). Out: colosseum_crowd_<a|b|c>_<f|b>.png -> R2 Assets/world/hq/textures/ (data.js DOOR_HQ.textures `crowd_*`)."""
import sys, os
from PIL import Image, ImageEnhance
src, out = sys.argv[1], sys.argv[2]
ROWS = {
 'a': 'cowboy_male fortune_teller_female politician_male skeleton_male trucker_male priest_female wizard_male - martian_male influencer_female banker_male monk_male spy_female luchador_male farmer_male witch_female',
 'b': 'televangelist_male bunny_girl_female pirate_male zombie_male tech_ceo_male amazon_female hippie_male firefighter_male - clown_male priest_male cheerleader_female reptilian_male fortune_teller_male delivery_boy_male -',
 'c': 'knight_male streamer_male vampire_male police_officer_male emperor_male florida_man_male mummy_male weatherman_male bigfoot_male - pope_male quarterback_male mad_scientist_male barbarian_male priest_female astronaut_male'}
W, H, N = 2048, 256, 16
for k, names in ROWS.items():
    for side, f in (('r', 'f'), ('l', 'b')):
        im = Image.new('RGBA', (W, H)); seats = names.split(); assert len(seats) == N, (k, len(seats))
        order = list(enumerate(seats)); order = order[1::2] + order[0::2]
        for i, n in order:
            if n == '-': continue
            p = Image.open(os.path.join(src, '%s_%s.webp' % (n, side))).convert('RGBA'); s = 206 + (i * 37 % 5) * 9; p = p.resize((s, s), Image.LANCZOS)
            x = i * 128 + 64 - s // 2 + (i * 53 % 7 - 3) * 3
            if f == 'b': x = W - x - s                      # from behind the row runs the other way
            for dx in (-W, 0, W): im.alpha_composite(p, (max(0, x + dx), H - s), (max(0, -(x + dx)), 0)) if -s < x + dx < W else None
        al = im.getchannel('A'); rgb = ImageEnhance.Color(im.convert('RGB').point(lambda v: int(255 * (v / 255) ** 0.6))).enhance(1.45); im = rgb.convert('RGBA'); im.putalpha(al)   # small and far: lifted so dark clothes keep their colour
        a = im.getchannel('A').point(lambda v: 0 if v < 90 else 255 if v > 170 else int((v - 90) * 255 / 80)); im.putalpha(a)
        im.save(os.path.join(out, 'colosseum_crowd_%s_%s.png' % (k, f)))
